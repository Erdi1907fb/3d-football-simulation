/*
 * V306 Günün Kuponu — coupon engine (pure, deterministic, Node + browser).
 * Inputs: matches from kupon-api.php?action=day and odds from ?action=odds.
 * Every selection carries the model probability (BSD forecast), the fair market
 * probability (consensus odds with the margin removed) and a blended estimate.
 * Coupons are built per risk tier, one selection per match (legs of the same match
 * are correlated and are never combined). Combined hit chance assumes independent
 * matches and is labelled as an estimate.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90Coupon = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MODEL_WEIGHT = 0.5; // blend of model and market; the market is a strong prior

  const TIERS = {
    low: {
      key: 'low', minP: 0.72, minOdds: 1.15, maxOdds: 1.75, minTotal: 1.5, maxTotal: 2.8, minLegs: 2, maxLegs: 4,
      score: s => s.p * 2 + Math.min(s.edge, 0.08) * 0.5,
    },
    medium: {
      key: 'medium', minP: 0.50, minOdds: 1.40, maxOdds: 2.40, minTotal: 3.5, maxTotal: 9, minLegs: 2, maxLegs: 4,
      score: s => s.p + Math.log(s.odds) * 0.35 + Math.min(s.edge, 0.15) * 1.2,
    },
    high: {
      key: 'high', minP: 0.27, minOdds: 1.85, maxOdds: 6.0, minTotal: 15, maxTotal: 120, minLegs: 3, maxLegs: 6,
      score: s => s.p * 0.6 + Math.min(s.edge, 0.3) * 1.5 + Math.log(s.odds) * 0.15,
    },
  };
  const ORDER = ['low', 'medium', 'high'];

  const pct = v => (typeof v === 'number' && isFinite(v) ? v / 100 : null);
  const round2 = v => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* V312: legs follow the order in which the user ticked the matches (opts.order = match ids); kick-off order otherwise. */
  function sortLegs(legs, opts) {
    const order = opts && Array.isArray(opts.order) ? opts.order.map(Number) : null;
    const at = m => { const i = order ? order.indexOf(Number(m.id)) : -1; return i < 0 ? 1e9 : i; };
    legs.sort((a, b) => at(a.match) - at(b.match) || a.match.kickoff.localeCompare(b.match.kickoff) || a.match.id - b.match.id);
    return legs;
  }

  function lineKey(market, outcome, line) {
    return market + '|' + outcome + '|' + (line == null ? '' : Number(line).toFixed(1));
  }

  /* Remove the bookmaker margin inside one market group. */
  function fairProbabilities(lines) {
    const groups = {};
    for (const l of lines) {
      const g = l.market === 'total_corners' || /^over_under/.test(l.market) ? l.market + '|' + l.line : l.market;
      (groups[g] = groups[g] || []).push(l);
    }
    const out = {};
    for (const g of Object.keys(groups)) {
      const list = groups[g];
      const inv = list.map(l => 1 / l.odds);
      const sum = inv.reduce((a, b) => a + b, 0);
      // Double chance outcomes cover the result twice: they sum to 2 when fair.
      const target = list[0].market === 'double_chance' ? 2 : 1;
      const complete = list[0].market === 'double_chance' ? list.length === 3 : list[0].market === '1x2' ? list.length === 3 : list.length === 2;
      list.forEach((l, i) => {
        out[lineKey(l.market, l.outcome, l.line)] = complete && sum > 0 ? clamp(inv[i] * target / sum, 0.01, 0.99) : null;
      });
    }
    return out;
  }

  function modelProbability(pred, market, outcome, line) {
    if (!pred) return null;
    const h = pct(pred.home), d = pct(pred.draw), a = pct(pred.away);
    switch (market) {
      case '1x2':
        return outcome === 'HOME' ? h : outcome === 'DRAW' ? d : outcome === 'AWAY' ? a : null;
      case 'double_chance':
        if (h == null || d == null || a == null) return null;
        return outcome === '1X' ? h + d : outcome === 'X2' ? d + a : outcome === '12' ? h + a : null;
      case 'over_under_15': case 'over_under_25': case 'over_under_35': {
        const o = pct(pred['over' + market.slice(-2)]);
        if (o == null) return null;
        return outcome === 'over' ? o : outcome === 'under' ? 1 - o : null;
      }
      case 'btts': {
        const y = pct(pred.bttsYes);
        if (y == null) return null;
        return outcome === 'yes' ? y : outcome === 'no' ? 1 - y : null;
      }
      case 'total_corners': {
        const k = { 8.5: 'corners85', 9.5: 'corners95', 10.5: 'corners105' }[line];
        const o = k ? pct(pred[k]) : null;
        if (o == null) return null;
        return outcome === 'over' ? o : outcome === 'under' ? 1 - o : null;
      }
      default: return null;
    }
  }

  function goalLine(market) { return { over_under_15: '1.5', over_under_25: '2.5', over_under_35: '3.5' }[market]; }

  /* Market name shown in the video and the page. */
  function label(sel, match, lang) {
    if (sel.st === 0 && sel.labels?.[lang]) return lang === 'en' ? englishMarket(sel.labels.en) : sel.labels.tr;
    if (sel.st != null) {
      if (lang !== 'en' && sel.labels?.tr) return sel.labels.tr;
      return iddaaLabel(sel, match, lang, false);
    }
    if (sel.labels?.[lang]) return sel.labels[lang];
    const tr = lang !== 'en';
    const H = match.home, A = match.away;
    switch (sel.market) {
      case '1x2':
        if (sel.outcome === 'HOME') return tr ? 'MS 1 · ' + H + ' kazanır' : H + ' to win';
        if (sel.outcome === 'AWAY') return tr ? 'MS 2 · ' + A + ' kazanır' : A + ' to win';
        return tr ? 'MS X · Beraberlik' : 'Draw';
      case 'double_chance':
        if (sel.outcome === '1X') return tr ? 'ÇŞ 1X · ' + H + ' kaybetmez' : 'Double chance 1X · ' + H + ' or draw';
        if (sel.outcome === 'X2') return tr ? 'ÇŞ X2 · ' + A + ' kaybetmez' : 'Double chance X2 · ' + A + ' or draw';
        return tr ? 'ÇŞ 12 · Beraberlik olmaz' : 'Double chance 12 · No draw';
      case 'over_under_15': case 'over_under_25': case 'over_under_35': {
        const l = goalLine(sel.market);
        return sel.outcome === 'over' ? (tr ? l + ' Üst gol' : 'Over ' + l + ' goals') : (tr ? l + ' Alt gol' : 'Under ' + l + ' goals');
      }
      case 'btts':
        return sel.outcome === 'yes' ? (tr ? 'Karşılıklı gol: Var' : 'Both teams to score: Yes') : (tr ? 'Karşılıklı gol: Yok' : 'Both teams to score: No');
      case 'total_corners': {
        const l = Number(sel.line).toFixed(1);
        return sel.outcome === 'over' ? (tr ? 'Korner ' + l + ' Üst' : 'Over ' + l + ' corners') : (tr ? 'Korner ' + l + ' Alt' : 'Under ' + l + ' corners');
      }
      default: return sel.market;
    }
  }

  /* Short market name for compact lists. */
  function shortLabel(sel, match, lang) {
    if (sel.st != null) return iddaaLabel(sel, match, lang, true);
    const tr = lang !== 'en';
    switch (sel.market) {
      case '1x2': return sel.outcome === 'HOME' ? (tr ? 'MS 1' : 'Home win') : sel.outcome === 'AWAY' ? (tr ? 'MS 2' : 'Away win') : (tr ? 'MS X' : 'Draw');
      case 'double_chance': return (tr ? 'ÇŞ ' : 'DC ') + sel.outcome;
      case 'over_under_15': case 'over_under_25': case 'over_under_35':
        return (sel.outcome === 'over' ? (tr ? 'Üst ' : 'Over ') : (tr ? 'Alt ' : 'Under ')) + goalLine(sel.market);
      case 'btts': return sel.outcome === 'yes' ? (tr ? 'KG Var' : 'BTTS Yes') : (tr ? 'KG Yok' : 'BTTS No');
      case 'total_corners': return (tr ? 'Korner ' : 'Corners ') + (sel.outcome === 'over' ? (tr ? 'Üst ' : 'O ') : (tr ? 'Alt ' : 'U ')) + Number(sel.line).toFixed(1);
      default: return sel.market;
    }
  }

  const fmtPct = p => Math.round(p * 100) + '%';
  const fmtPctTr = p => '%' + Math.round(p * 100);

  /* One factual sentence built only from the forecast numbers. */
  function reason(sel, match, lang) {
    if (sel.reasons) return sel.reasons[lang] || '';
    if (sel.st != null) return iddaaReason(sel, match, lang);
    const tr = lang !== 'en';
    const P = match.prediction || {};
    const xh = P.xgHome, xa = P.xgAway;
    const hasXg = typeof xh === 'number' && typeof xa === 'number';
    const xgTxt = hasXg ? xh.toFixed(2) + ' – ' + xa.toFixed(2) : null;
    const total = hasXg ? (xh + xa).toFixed(2) : null;
    const m = sel.pModel != null ? (tr ? fmtPctTr(sel.pModel) : fmtPct(sel.pModel)) : null;
    const k = sel.pMarket != null ? (tr ? fmtPctTr(sel.pMarket) : fmtPct(sel.pMarket)) : null;
    const tail = m && k ? (tr ? ' Model ' + m + ', piyasa ' + k + '.' : ' Model ' + m + ', market ' + k + '.') : m ? (tr ? ' Model ' + m + '.' : ' Model ' + m + '.') : '';
    switch (sel.market) {
      case 'over_under_15': case 'over_under_25': case 'over_under_35': {
        const l = goalLine(sel.market);
        if (sel.outcome === 'over') return (tr ? (total ? 'Beklenen toplam gol ' + total + '; ' + l + ' üst bekleniyor.' : l + ' üst bekleniyor.') : (total ? 'Expected goals total ' + total + '; over ' + l + ' expected.' : 'Over ' + l + ' expected.')) + tail;
        const maxGoals = Math.floor(Number(l));
        return (tr ? (total ? 'Beklenen toplam gol ' + total + '; ' + l + ' alt (en fazla ' + maxGoals + ' gol) bekleniyor.' : l + ' alt bekleniyor.') : (total ? 'Expected goals total ' + total + '; under ' + l + ' (' + maxGoals + ' goals or fewer) expected.' : 'Under ' + l + ' expected.')) + tail;
      }
      case 'btts':
        if (sel.outcome === 'yes') return (tr ? (xgTxt ? 'İki takımın da gol beklentisi var (xG ' + xgTxt + ').' : 'İki takımın da gol bulması bekleniyor.') : (xgTxt ? 'Both sides expected to score (xG ' + xgTxt + ').' : 'Both sides expected to score.')) + tail;
        return (tr ? (xgTxt ? 'Bir takımın gol beklentisi düşük (xG ' + xgTxt + ').' : 'En az bir takımın gol atamaması bekleniyor.') : (xgTxt ? 'One side has a low scoring outlook (xG ' + xgTxt + ').' : 'At least one side expected to blank.')) + tail;
      case '1x2': case 'double_chance': {
        const H = match.home, A = match.away;
        const xg = xgTxt ? ' (xG ' + xgTxt + ')' : '';
        const pm = sel.pModel != null ? sel.pModel : sel.p;
        const pp = tr ? fmtPctTr(pm) : fmtPct(pm);
        // Most likely score only when it agrees with the pick.
        let sc = '';
        if (typeof P.score === 'string' && /^\d+-\d+$/.test(P.score)) {
          const [a, b] = P.score.split('-').map(Number);
          const res = a > b ? 'H' : a < b ? 'A' : 'D';
          const ok = { HOME: ['H'], AWAY: ['A'], DRAW: ['D'], '1X': ['H', 'D'], X2: ['D', 'A'], '12': ['H', 'A'] }[sel.outcome] || [];
          if (ok.includes(res)) sc = tr ? ' En olası skor ' + P.score + '.' : ' Most likely score ' + P.score + '.';
        }
        let head;
        if (sel.outcome === 'HOME') head = tr ? H + ' kazanma ihtimali ' + pp + xg + '.' : H + ' win chance: ' + pp + xg + '.';
        else if (sel.outcome === 'AWAY') head = tr ? A + ' kazanma ihtimali ' + pp + xg + '.' : A + ' win chance: ' + pp + xg + '.';
        else if (sel.outcome === 'DRAW') head = tr ? 'Beraberlik ihtimali ' + pp + xg + '.' : 'Draw chance: ' + pp + xg + '.';
        else if (sel.outcome === '1X') head = tr ? H + ' kaybetmeme ihtimali ' + pp + xg + '.' : 'Chance ' + H + ' avoid defeat: ' + pp + xg + '.';
        else if (sel.outcome === 'X2') head = tr ? A + ' kaybetmeme ihtimali ' + pp + xg + '.' : 'Chance ' + A + ' avoid defeat: ' + pp + xg + '.';
        else head = tr ? 'Bir kazanan çıkma ihtimali ' + pp + xg + '.' : 'Chance of a winner: ' + pp + xg + '.';
        const mk = sel.pMarket != null ? (tr ? ' Piyasa ' + fmtPctTr(sel.pMarket) + '.' : ' Market ' + fmtPct(sel.pMarket) + '.') : '';
        return head + sc + mk;
      }
      case 'total_corners':
        return (sel.pModel != null && sel.pMarket != null && sel.pModel > sel.pMarket + 0.02
          ? (tr ? 'Model korner ihtimalini piyasadan yüksek görüyor.' : 'The model rates this corner line above the market.')
          : (tr ? 'Korner modeli bu çizgiyi destekliyor.' : 'The corner model supports this line.')) + tail;
      default: return tail.trim();
    }
  }

  // ---------------------------------------------------------------------------------------------------------------
  // V307 iddaa markets. odds.events[id] = { markets: [{ id, st, name, line, mbs, outcomes: [{ name, odds }] }] }.
  // No model here: the probability is iddaa's own price with its margin removed (exclusive markets exactly; yes/no
  // ladders such as player or team-stat lists with the match margin plus a prop surcharge). "edge" is 0 by design.
  const FAMILY = {};
  const fam = (f, list) => list.forEach(st => { FAMILY[st] = f; });
  fam('result', [1, 92, 100, 11, 87]);
  fam('goals', [101, 4, 6, 603, 604, 861, 862]);
  fam('btts', [89, 720, 821, 698, 700]);
  fam('half', [88, 36, 60, 77, 90, 699, 722, 723, 724, 727, 728, 69, 72, 84, 85]);
  fam('combo', [7]);
  fam('score', [86, 717]);
  fam('player', [12, 3, 942, 791, 792, 859, 797, 852, 799, 798, 788, 855, 890]);
  fam('corners', [48, 49, 822, 823, 52, 53, 56, 67, 68, 863, 864]);
  fam('stats', [912, 913, 914, 915, 917, 918]);
  /* Yes/no ladders: outcomes are independent bets. */
  const LIST = new Set([3, 12, 788, 791, 792, 797, 798, 799, 852, 855, 859, 890, 912, 913, 914, 915, 917, 918, 942]);
  const DOUBLE = new Set([92, 77]);
  /* V308: every selected match is in every coupon (one pick each). The tiers differ by the total they aim for and the
   * markets they may use: low = the most likely picks that still reach total odds 2.00 (from two matches up), medium
   * and high step the total up from there. legMin/legMax bound a single pick. */
  const IDD_TIERS = {
    low: { key: 'low', minP: 0.45, legMin: 1.12, legMax: 2.2, families: ['result', 'goals', 'btts', 'half', 'corners'],
      target: (n) => (n >= 2 ? 2.0 : 1.5) },
    medium: { key: 'medium', minP: 0.25, legMin: 1.25, legMax: 3.6, families: ['result', 'goals', 'btts', 'half', 'corners', 'stats', 'combo', 'player'],
      target: (n, prev) => Math.max(prev * 1.8, n === 1 ? 2.0 : 3.0, Math.pow(1.55, n)) },
    high: { key: 'high', minP: 0.06, legMin: 1.5, legMax: 15, families: ['result', 'goals', 'btts', 'half', 'corners', 'stats', 'combo', 'player', 'score'],
      target: (n, prev) => Math.max(prev * 2.5, n === 1 ? 4.0 : 8.0, Math.pow(2.3, n)) },
  };
  const FAMILY_CAP = { score: 1, player: 2 };
  /* Markets a viewer reads at a glance are preferred; niche ones (half-by-half yes/no, offsides, throw-ins) only win
   * when they are clearly better. */
  const CORE = new Set([1, 92, 100, 101, 89, 603, 604, 48, 88, 86, 12, 3, 859, 7, 698, 4, 11, 87, 60, 912, 913, 914, 52, 90]);
  const NICHE = new Set([6, 49, 53, 56, 68, 69, 72, 77, 84, 85, 699, 720, 722, 723, 724, 727, 728, 788, 821, 822, 823, 855, 861, 862, 864, 890, 915, 917, 918]);
  const clarity = s => (CORE.has(s.st) ? 0.1 : NICHE.has(s.st) ? -0.15 : 0);

  function matchMargin(markets) {
    const ms = markets.find(m => m.st === 1 && m.outcomes.length === 3);
    const s = ms ? ms.outcomes.reduce((a, o) => a + 1 / o.odds, 0) : 0;
    return s > 1 && s < 1.3 ? s : 1.1;
  }

  /* V308 analysis from iddaa's own statistics (match.stats, see server/coupon-analysis.php): goal rates per team come
   * from the league table (goals for/against per game against the league average, home edge 8 %) blended 60/40 with
   * the last eight results of each team. A Poisson score grid with a small low-score (Dixon–Coles) correction then
   * prices every goal-based iddaa outcome. Final chance = 65 % iddaa price (margin removed) + 35 % this analysis;
   * without statistics the iddaa price alone is used. */
  const IDD_MODEL_WEIGHT = 0.35, HOME_EDGE = 1.08, RHO = -0.08;
  function poissonGrid(lh, la, shared = false) {
    const N = shared ? 18 : 10, rho = shared ? 0 : RHO, f = [1];
    for (let k = 1; k <= N; k++) f[k] = f[k - 1] * k;
    const ph = [], pa = [];
    for (let k = 0; k <= N; k++) { ph[k] = Math.exp(-lh) * Math.pow(lh, k) / f[k]; pa[k] = Math.exp(-la) * Math.pow(la, k) / f[k]; }
    const tau = (h, a) => (h === 0 && a === 0 ? 1 - lh * la * rho : h === 0 && a === 1 ? 1 + lh * rho : h === 1 && a === 0 ? 1 + la * rho : h === 1 && a === 1 ? 1 - rho : 1);
    const g = [];
    let sum = 0;
    for (let h = 0; h <= N; h++) { g[h] = []; for (let a = 0; a <= N; a++) { g[h][a] = Math.max(0, ph[h] * pa[a] * tau(h, a)); sum += g[h][a]; } }
    for (let h = 0; h <= N; h++) for (let a = 0; a <= N; a++) g[h][a] /= sum;
    return g;
  }
  function gridP(g, fn) { let s = 0; for (let h = 0; h < g.length; h++) for (let a = 0; a < g[h].length; a++) if (fn(h, a)) s += g[h][a]; return s; }
  function recentAvg(list) {
    const r = (list || []).slice(0, 8);
    if (r.length < 3) return null;
    const n = r.length, pts = r.reduce((v, x) => v + (x.res === 'W' ? 3 : x.res === 'D' ? 1 : 0), 0);
    return { n, gf: r.reduce((v, x) => v + x.gf, 0) / n, ga: r.reduce((v, x) => v + x.ga, 0) / n, ppg: pts / n };
  }
  function matchModel(match) {
    if (match.__model !== undefined) return match.__model;
    const st = match.stats;
    let out = null;
    if (st && st.home && st.away) {
      const th = st.home.table, ta = st.away.table, avg = st.league && st.league.goalsPerTeamGame;
      const rh = recentAvg(st.home.recent), ra = recentAvg(st.away.recent);
      let lt = null, lr = null;
      if (th && ta && th.p >= 4 && ta.p >= 4 && avg > 0.3) {
        const att = t => (t.gf / t.p) / avg, def = t => (t.ga / t.p) / avg;
        lt = [avg * att(th) * def(ta) * HOME_EDGE, avg * att(ta) * def(th) / HOME_EDGE];
      }
      if (rh && ra) lr = [(rh.gf + ra.ga) / 2 * Math.sqrt(HOME_EDGE), (ra.gf + rh.ga) / 2 / Math.sqrt(HOME_EDGE)];
      let l = lt && lr ? [0.6 * lt[0] + 0.4 * lr[0], 0.6 * lt[1] + 0.4 * lr[1]] : lt || lr;
      /* V326: the deep iddaa insight (server/iddaa-insight.php: venue tables, half-time split form, morale, motivation,
       * probable XI, head-to-head bogey side) is the statistics model when the server sent it. */
      const iq = st.insight && st.insight.model && st.insight.model.lambda;
      if (iq && iq.home > 0 && iq.away > 0) l = [iq.home, iq.away];
      const published = st.forecast?.expectedGoals;
      if (published?.home > 0 && published?.away > 0) {
        l = [published.home, published.away];
      } else if (l && st.reviewCalibration) {
        l = l.map((v, i) => v * (st.reviewCalibration[i ? 'away' : 'home'] || 1));
      }
      if (l) {
        const shared = published?.home > 0 && published?.away > 0;
        const lh = shared ? l[0] : clamp(l[0], 0.25, 3.5), la = shared ? l[1] : clamp(l[1], 0.2, 3.2);
        out = { grid: poissonGrid(lh, la, shared), lh, la, th, ta, rh, ra, h2h: st.h2h || [] };
      }
    }
    Object.defineProperty(match, '__model', { value: out, enumerable: false, configurable: true, writable: true });
    return out;
  }
  /* Model probability of one iddaa outcome, or null when the model does not price that market. */
  function iddaaModelP(sel, match) {
    const md = matchModel(match);
    if (!md) return null;
    const o = sel.outcome, l = sel.line;
    const both = fn => gridP(md.grid, fn);
    const res = r => (r === '1' ? (h, a) => h > a : r === '2' ? (h, a) => h < a : (h, a) => h === a);
    const over = x => x === 'Üst', yes = x => x === 'Var' || x === 'Evet';
    switch (sel.st) {
      case 1: return both(res(o));
      case 92: {
        const k = { '1 ve 0': ['1', '0'], '0 ve 2': ['0', '2'], '1 ve 2': ['1', '2'] }[o];
        if (!k) return null;
        return both((h, a) => k.some(r => res(r)(h, a)));
      }
      case 101: if (l == null || (o !== 'Üst' && o !== 'Alt')) return null; return both((h, a) => (over(o) ? h + a > l : h + a < l));
      case 603: if (l == null) return null; return both((h) => (over(o) ? h > l : h < l));
      case 604: if (l == null) return null; return both((h, a) => (over(o) ? a > l : a < l));
      case 89: return both((h, a) => (h > 0 && a > 0) === yes(o));
      case 86: { const m = /^(\d+):(\d+)$/.exec(o); if (!m) return null; return both((h, a) => h === +m[1] && a === +m[2]); }
      case 7: { const [r, x] = o.split(' ve '); if (l == null || !x) return null; return both((h, a) => res(r)(h, a) && (over(x) ? h + a > l : h + a < l)); }
      case 698: { const [r, k] = o.split(' ve '); if (!k) return null; return both((h, a) => res(r)(h, a) && ((h > 0 && a > 0) === yes(k))); }
      case 700: { const [x, k] = o.split(' ve '); if (l == null || !k) return null; return both((h, a) => (over(x) ? h + a > l : h + a < l) && ((h > 0 && a > 0) === yes(k))); }
      case 4: { const m = /^(\d+)(?:-(\d+)|\+)/.exec(o); if (!m) return null; const lo = +m[1], hi = m[2] != null ? +m[2] : 99; return both((h, a) => h + a >= lo && h + a <= hi); }
      case 87: { const t = md.lh + md.la, p0 = gridP(md.grid, (h, a) => h + a === 0); if (o === 'Gol Olmaz') return p0; return o === '1' ? (1 - p0) * md.lh / t : o === '2' ? (1 - p0) * md.la / t : null; }
      default: return null;
    }
  }

  function iddaaSelections(match, ev) {
    const markets = (ev && ev.markets) || [];
    const M = matchMargin(markets);
    const out = [];
    for (const mk of markets) {
      const family = FAMILY[mk.st];
      if (!family || !mk.outcomes || !mk.outcomes.length) continue;
      const inv = mk.outcomes.map(o => 1 / o.odds);
      const sum = inv.reduce((a, b) => a + b, 0);
      const target = DOUBLE.has(mk.st) ? 2 : 1;
      const exact = !LIST.has(mk.st) && mk.outcomes.length > 1 && sum / target > 1 && sum / target < 1.6;
      const order = mk.outcomes.map((o, i) => i).sort((a, b) => mk.outcomes[a].odds - mk.outcomes[b].odds);
      mk.outcomes.forEach((o, i) => {
        const pMarket = clamp(exact ? inv[i] * target / sum : inv[i] / (LIST.has(mk.st) ? M * 1.07 : M), 0.001, 0.97);
        const pModel = iddaaModelP({ st: mk.st, outcome: o.name, line: mk.line }, match);
        const p = pModel == null ? pMarket : clamp((1 - IDD_MODEL_WEIGHT) * pMarket + IDD_MODEL_WEIGHT * pModel, 0.001, 0.97);
        out.push({
          matchId: match.id, market: 'iddaa', st: mk.st, family, marketName: mk.name, outcome: o.name, line: mk.line, odds: o.odds,
          pModel, pMarket, p, edge: p * o.odds - 1, mbs: mk.mbs || 1, rank: order.indexOf(i) + 1, of: mk.outcomes.length,
          key: match.id + '|' + mk.st + '|' + (mk.line == null ? '' : mk.line) + '|' + o.name,
        });
      });
    }
    return out;
  }

  const num = v => (v == null ? '' : String(Number(v)));
  const hcap = l => (l < 0 ? '0:' + Math.abs(l) : Math.abs(l) + ':0');
  /* Player outcome "Name 3+" -> ["Name", "3+"]. */
  function playerSplit(s) { const m = /^(.*\S)\s+(\d+\+)$/.exec(s); return m ? [m[1], m[2]] : [s, '']; }

  const englishPeriod = value => String(value || '')
    .replace(/(^|[\s·(/])(?:İY|IY|1Y|İLK YARI|1\.?\s*YARI)(?=$|[\s·):/])/giu, (_, boundary) => boundary + '1st half')
    .replace(/(^|[\s·(/])(?:2Y|İKİNCİ YARI|2\.?\s*YARI)(?=$|[\s·):/])/giu, (_, boundary) => boundary + '2nd half')
    .replace(/(^|[\s·(/])MS(?=$|[\s·):/])/gu, '$1FT');
  function englishMarket(value) {
    return englishPeriod(value)
      .replace(/İlk Golü Atan Takım/giu, 'Team to score first')
      .replace(/En Çok Gol Atılan Yarı/giu, 'Highest scoring half')
      .replace(/Gol Olmaz/giu, 'No goal')
      .replace(/Karşılıklı Gol/giu, 'Both teams to score')
      .replace(/İsabetli Şut/giu, 'Shots on target')
      .replace(/Kale Vuruşu/giu, 'Goal kicks')
      .replace(/Kırmızı Kart/giu, 'Red card')
      .replace(/Sarı Kart/giu, 'Yellow cards')
      .replace(/Maç Sonucu/giu, 'Match result')
      .replace(/Toplam/giu, 'Total')
      .replace(/(?<![\p{L}])(Üst|Alt|Var|Yok|Evet|Hayır|Eşit|Beraberlik|Tek|Çift|Korner|Handikap|Şut|Faul|Ofsayt|Taç|Kart|Gol|Kurtarış)(?![\p{L}])/giu,
        word => ({üst:'Over',alt:'Under',var:'Yes',yok:'No',evet:'Yes',hayır:'No',eşit:'Equal',beraberlik:'Draw',tek:'Odd',çift:'Even',korner:'Corners',handikap:'Handicap',şut:'Shots',faul:'Fouls',ofsayt:'Offsides',taç:'Throw-ins',kart:'Cards',gol:'Goals',kurtarış:'Saves'})[word.toLocaleLowerCase('tr-TR')] || word);
  }
  function leagueLabel(league, lang) {
    if (!league?.name) return '';
    const name = league.name;
    const names = [
      ['UEFA Şampiyonlar Ligi', 'UEFA Champions League'], ['UEFA Konferans Ligi', 'UEFA Conference League'],
      ['UEFA Avrupa Ligi', 'UEFA Europa League'], ['UEFA Uluslar Ligi', 'UEFA Nations League'],
      ['Şampiyonlar Ligi', 'Champions League'], ['Konferans Ligi', 'Conference League'], ['Avrupa Ligi', 'Europa League'],
      ['Premier Lig', 'Premier League'], ['İngiltere', 'England'], ['İskoçya', 'Scotland'],
      ['İspanya', 'Spain'], ['Almanya', 'Germany'], ['Fransa', 'France'], ['İtalya', 'Italy'], ['Hollanda', 'Netherlands'],
      ['Portekiz', 'Portugal'], ['Belçika', 'Belgium'], ['Yunanistan', 'Greece'], ['Avrupa', 'Europe'],
      ['Kuzey', 'North'], ['Güney', 'South'], ['Amatör', 'Amateur'], ['Ligi', 'League'], ['Kupası', 'Cup'],
      ['Eleme', 'Qualifying'], ['Kadınlar', 'Women'], ['Erkekler', 'Men'], ['Hazırlık Maçları', 'Friendlies'],
    ];
    if (lang !== 'en') {
      const known = names.slice(0, 8).find(([, english]) => english.toLowerCase() === name.toLowerCase());
      return known ? known[0] : name;
    }
    if (league.nameEn) return league.nameEn;
    return names.reduce((out, [tr, english]) => out.replace(new RegExp('(?<![\\p{L}])' + tr + '(?![\\p{L}])', 'giu'), english), name);
  }

  function iddaaLabel(sel, match, lang, short) {
    const tr = lang !== 'en';
    const H = match.home, A = match.away, o = sel.outcome, l = num(sel.line);
    const op = tr ? o : englishPeriod(o);
    const side = x => (x === '1' ? H : x === '2' ? A : null);
    const au = x => (x === 'Üst' ? (tr ? 'Üst' : 'Over') : x === 'Alt' ? (tr ? 'Alt' : 'Under') : x);
    const vy = x => (x === 'Var' || x === 'Evet' ? (tr ? 'Var' : 'Yes') : x === 'Yok' || x === 'Hayır' ? (tr ? 'Yok' : 'No') : x);
    const ou = (pre, x) => (tr ? pre + l + ' ' + au(x) : au(x) + ' ' + l + (pre ? ' ' + pre.trim() : ''));
    const [P, n] = playerSplit(op);
    switch (sel.st) {
      case 1:
        if (o === '0') return tr ? 'MS X · Beraberlik' : 'Draw';
        return short ? (tr ? 'MS ' + o : (o === '1' ? 'Home win' : 'Away win')) : tr ? 'MS ' + o + ' · ' + side(o) + ' kazanır' : side(o) + ' to win';
      case 92: {
        const k = { '1 ve 0': '1X', '0 ve 2': 'X2', '1 ve 2': '12' }[o] || o;
        if (short) return (tr ? 'ÇŞ ' : 'DC ') + k;
        if (k === '1X') return tr ? 'ÇŞ 1X · ' + H + ' kaybetmez' : 'Double chance 1X · ' + H + ' or draw';
        if (k === 'X2') return tr ? 'ÇŞ X2 · ' + A + ' kaybetmez' : 'Double chance X2 · ' + A + ' or draw';
        return tr ? 'ÇŞ 12 · Beraberlik olmaz' : 'Double chance 12 · No draw';
      }
      case 100: {
        const who = o === '0' ? (tr ? 'Beraberlik' : 'Draw') : side(o);
        return short ? (tr ? 'HMS ' : 'HC ') + hcap(sel.line) + ' ' + o : (tr ? 'Handikaplı MS ' : 'Handicap ') + hcap(sel.line) + ' · ' + who;
      }
      case 11: {
        if (o === '0') return tr ? 'Beraberlik (fark yok)' : 'Draw (no margin)';
        const m = /^(Ev|Dep)\s+(\d\+?)$/.exec(o);
        if (!m) return o;
        const t = m[1] === 'Ev' ? H : A;
        return tr ? t + ' ' + m[2] + ' farkla kazanır' : t + ' win by ' + m[2];
      }
      case 87: return o === 'Gol Olmaz' ? (tr ? 'Maçta gol olmaz' : 'No goal') : (tr ? 'İlk golü ' + side(o) + ' atar' : side(o) + ' score first');
      case 101: return tr ? l + ' ' + au(o) + (short ? '' : ' gol') : au(o) + ' ' + l + (short ? '' : ' goals');
      case 603: case 604: { const t = sel.st === 603 ? H : A; return tr ? t + ' ' + l + ' ' + au(o) + (short ? '' : ' gol') : t + ' ' + au(o).toLowerCase() + ' ' + l + ' goals'; }
      case 4: return tr ? 'Toplam gol ' + o.replace(' gol', '') : 'Total goals ' + o.replace(' gol', '');
      case 6: return tr ? 'En çok gol: ' + (o === 'Eşit' ? 'eşit' : o + ' yarı') : 'Highest scoring half: ' + (o === 'Eşit' ? 'equal' : o === '1.' ? '1st' : '2nd');
      case 861: case 862: { const t = sel.st === 861 ? H : A; return tr ? t + ' iki yarıda da gol atar: ' + vy(o) : t + ' to score in both halves: ' + vy(o); }
      case 89: return short ? (tr ? 'KG ' : 'BTTS ') + vy(o) : (tr ? 'Karşılıklı gol: ' : 'Both teams to score: ') + vy(o);
      case 720: return (tr ? 'İY karşılıklı gol: ' : '1st half BTTS: ') + vy(o);
      case 821: return (tr ? '2. yarı karşılıklı gol: ' : '2nd half BTTS: ') + vy(o);
      case 698: { const [r, k] = o.split(' ve '); return tr ? 'MS ' + (r === '0' ? 'X' : r) + ' & KG ' + k : (r === '0' ? 'Draw' : side(r) + ' win') + ' & BTTS ' + vy(k); }
      case 700: { const [x, k] = o.split(' ve '); return tr ? l + ' ' + x + ' & KG ' + k : au(x) + ' ' + l + ' & BTTS ' + vy(k); }
      case 7: { const [r, x] = o.split(' ve '); return tr ? 'MS ' + (r === '0' ? 'X' : r) + ' & ' + l + ' ' + x : (r === '0' ? 'Draw' : side(r) + ' win') + ' & ' + au(x).toLowerCase() + ' ' + l; }
      case 88: case 36: {
        const h = sel.st === 88 ? (tr ? 'İY' : '1st half') : (tr ? '2Y' : '2nd half');
        if (short || o === '0') return h + ' ' + (o === '0' ? (tr ? 'X' : 'draw') : o);
        return tr ? h + ' ' + o + ' · ' + side(o) + (sel.st === 88 ? ' önde kapatır' : ' kazanır') : h + ' · ' + side(o);
      }
      case 60: return tr ? 'İY ' + l + ' ' + au(o) : '1st half ' + au(o).toLowerCase() + ' ' + l;
      case 722: case 723: { const t = sel.st === 722 ? H : A; return tr ? t + ' İY ' + l + ' ' + au(o) : t + ' 1st half ' + au(o).toLowerCase() + ' ' + l; }
      case 77: { const k = { '1 ve 0': '1X', '0 ve 2': 'X2', '1 ve 2': '12' }[o] || o; return (tr ? 'İY ÇŞ ' : '1st half DC ') + k; }
      case 90: return (tr ? 'İY/MS ' : 'HT/FT ') + o.replace(/0/g, 'X');
      case 699: { const [r, k] = o.split(' ve '); return tr ? 'İY ' + (r === '0' ? 'X' : r) + ' & İY KG ' + k : '1st half ' + (r === '0' ? 'draw' : side(r)) + ' & BTTS ' + vy(k); }
      case 724: { const [r, x] = o.split(' ve '); return tr ? 'İY ' + (r === '0' ? 'X' : r) + ' & İY ' + l + ' ' + x : '1st half ' + (r === '0' ? 'draw' : side(r)) + ' & ' + au(x).toLowerCase() + ' ' + l; }
      case 727: case 728: { const t = sel.st === 727 ? H : A; return tr ? t + ' en az bir yarıyı kazanır: ' + vy(o) : t + ' to win either half: ' + vy(o); }
      case 69: case 72: { const t = sel.st === 69 ? H : A; return tr ? t + ' iki yarıyı da kazanır: ' + vy(o) : t + ' to win both halves: ' + vy(o); }
      case 84: case 85: { const t = sel.st === 84 ? H : A; return tr ? t + ' en çok golü ' + (o === 'Eşit' ? 'iki yarıda eşit' : o + ' yarıda') + ' atar' : t + ' highest scoring half: ' + (o === 'Eşit' ? 'equal' : o === '1.' ? '1st' : o === '2.' ? '2nd' : englishPeriod(o)); }
      case 86: return (tr ? 'Maç skoru ' : 'Correct score ') + o.replace(':', '-');
      case 717: return (tr ? 'İY skoru ' : 'HT score ') + o.replace(':', '-');
      case 12: return tr ? P + ' gol atar' : P + ' to score';
      case 3: return tr ? P + ' ilk golü atar' : P + ' to score first';
      case 942: return tr ? P + ' 2+ gol atar' : P + ' 2+ goals';
      case 791: return tr ? P + ' kafayla gol atar' : P + ' header goal';
      case 792: return tr ? P + ' ceza sahası dışından gol atar' : P + ' goal from outside the box';
      case 859: return tr ? P + ' gol veya asist yapar' : P + ' to score or assist';
      case 798: return tr ? P + ' gol ve asist yapar' : P + ' to score and assist';
      case 788: return tr ? P + ' iki yarıda da gol atar' : P + ' to score in both halves';
      case 797: return tr ? P + ' ' + n + ' asist' : P + ' ' + n + ' assists';
      case 852: return tr ? P + ' ' + n + ' şut' : P + ' ' + n + ' shots';
      case 799: return tr ? P + ' ' + n + ' isabetli şut' : P + ' ' + n + ' shots on target';
      case 855: return tr ? P + ' ' + n + ' ofsayt' : P + ' ' + n + ' offsides';
      case 890: return tr ? P + ' ' + n + ' kurtarış' : P + ' ' + n + ' saves';
      case 48: return tr ? 'Korner ' + l + ' ' + au(o) : au(o) + ' ' + l + ' corners';
      case 49: return tr ? 'İY korner ' + l + ' ' + au(o) : '1st half ' + au(o).toLowerCase() + ' ' + l + ' corners';
      case 822: case 823: { const t = sel.st === 822 ? H : A; return tr ? t + ' korner ' + l + ' ' + au(o) : t + ' ' + au(o).toLowerCase() + ' ' + l + ' corners'; }
      case 52: case 53: { const h = sel.st === 53 ? (tr ? 'İY ' : '1st half ') : ''; return o === '0' ? h + (tr ? 'Korner sayısı eşit' : 'Equal corners') : tr ? h + 'Daha çok korner: ' + side(o) : h + 'More corners: ' + side(o); }
      case 56: return o === 'Olmaz' ? (tr ? 'Korner olmaz' : 'No corner') : (tr ? 'İlk korner: ' + side(o) : 'First corner: ' + side(o));
      case 67: return (tr ? 'Toplam korner ' : 'Total corners ') + o;
      case 68: return (tr ? 'İY toplam korner ' : '1st half corners ') + o;
      case 863: case 864: return (sel.st === 864 ? (tr ? 'İY ' : '1st half ') : '') + (tr ? 'Korner handikap ' : 'Corner handicap ') + l + ' · ' + side(o);
      case 912: return op + (tr ? ' şut' : ' shots');
      case 913: return op + (tr ? ' isabetli şut' : ' shots on target');
      case 914: return op + (tr ? ' faul' : ' fouls');
      case 915: return op + (tr ? ' ofsayt' : ' offsides');
      case 917: return op + (tr ? ' taç' : ' throw-ins');
      case 918: return op + (tr ? ' kale vuruşu' : ' goal kicks');
      /* V312: markets outside the analysis families (custom coupons can use every market on the bulletin). */
      case 91: case 719: case 737: { const h = sel.st === 719 ? (tr ? 'İY ' : '1st half ') : sel.st === 737 ? (tr ? 'Korner ' : 'Corners ') : (tr ? 'Gol ' : 'Goals '); return h + (o === 'Tek' ? (tr ? 'tek' : 'odd') : o === 'Çift' ? (tr ? 'çift' : 'even') : o); }
      case 658: return tr ? 'Kart ' + l + ' ' + au(o) : au(o) + ' ' + l + ' cards';
      case 865: return tr ? 'İY kart ' + l + ' ' + au(o) : '1st half ' + au(o).toLowerCase() + ' ' + l + ' cards';
      case 824: return o === '0' ? (tr ? 'Kart sayısı eşit' : 'Equal cards') : tr ? 'Daha çok kart: ' + side(o) : 'More cards: ' + side(o);
      case 17: return (tr ? 'Kırmızı kart: ' : 'Red card: ') + vy(o);
      case 802: return (tr ? 'Penaltı: ' : 'Penalty: ') + vy(o);
      case 729: return (tr ? 'İki yarıda da 1.5 alt: ' : 'Under 1.5 in both halves: ') + vy(o);
      case 730: return (tr ? 'İki yarıda da 1.5 üst: ' : 'Over 1.5 in both halves: ') + vy(o);
      case 866: return (tr ? 'İY / 2Y KG: ' : 'BTTS 1st / 2nd half: ') + o.split(' / ').map(vy).join(' / ');
      case 937: return (tr ? 'Kombo: ' : 'Combo: ') + o.replace(/Gol/g, tr ? 'Gol' : 'Goals').replace(/Korner/g, tr ? 'Korner' : 'Corners');
      case 718: return (tr ? 'İY/MS skoru ' : 'HT/FT score ') + o.replace(' ', ' / ');
      default: return tr ? [sel.marketName, o].filter(Boolean).join(': ') : [englishMarket(sel.marketName), englishMarket(o)].filter(Boolean).join(': ');
    }
  }

  /* One or two short, human sentences: the chance (iddaa vs model when there is one) and what the recent results say. */
  const FORM_TR = { W: 'G', D: 'B', L: 'M' };
  function formTxt(list, tr) { return (list || []).slice(0, 5).map(x => (tr ? FORM_TR[x.res] : x.res)).join(''); }
  const shortName = s => { const w = String(s).replace(/\b(FC|FK|SK|JK|AFC|CF|SC|AC|AŞ)\b/g, '').trim().split(/\s+/); return w[0].length >= 4 || w.length === 1 ? w[0] : w.slice(0, 2).join(' '); };
  /* V326: one extra fact from the deep iddaa insight that fits the pick (corners, cards, scorer, streak, bogey side). */
  function insightTail(sel, match, tr) {
    const iq = match.stats && match.stats.insight;
    if (!iq) return '';
    const H = shortName(match.home), A = shortName(match.away), n1 = v => (v == null ? '–' : Number(v).toFixed(1));
    const c = [iq.home && iq.home.cards, iq.away && iq.away.cards];
    if (sel.family === 'corners' && c[0] && c[1]) return tr ? ' Korner ort.: ' + H + ' ' + n1(c[0].cornersFor) + ', ' + A + ' ' + n1(c[1].cornersFor) + '.' : ' Corners avg: ' + H + ' ' + n1(c[0].cornersFor) + ', ' + A + ' ' + n1(c[1].cornersFor) + '.';
    if ([658, 865, 824, 17].includes(sel.st) && c[0] && c[1]) return tr ? ' Sarı kart ort.: ' + H + ' ' + n1(c[0].yellow) + ', ' + A + ' ' + n1(c[1].yellow) + '.' : ' Yellow cards avg: ' + H + ' ' + n1(c[0].yellow) + ', ' + A + ' ' + n1(c[1].yellow) + '.';
    if (sel.family === 'player') {
      const sur = String(sel.outcome || '').toLowerCase().split(/[\s.]+/).filter(w => w.length > 2).pop();
      for (const side of ['home', 'away']) for (const p of ((iq[side] || {}).squad || {}).topScorers || []) if (sur && String(p.name).toLowerCase().includes(sur)) return tr ? ' Bu sezon ' + p.goals + ' gol (' + p.apps + ' maç).' : ' ' + p.goals + ' goals in ' + p.apps + ' apps this season.';
      return '';
    }
    const f = (iq.facts || []).find(x => x.kind === 'bogey') || (iq.facts || []).find(x => x.kind === 'streak');
    return f ? ' ' + (tr ? f.tr : f.en) + '.' : '';
  }
  function iddaaReason(sel, match, lang) {
    const tr = lang !== 'en';
    const P = v => (tr ? '%' + Math.round(v * 100) : Math.round(v * 100) + '%');
    const md = sel.pModel != null ? matchModel(match) : null;
    const H = shortName(match.home), A = shortName(match.away);
    if (md) {
      const head = (tr ? 'iddaa ' + P(sel.pMarket) + ' · analiz ' + P(sel.pModel) + '.' : 'iddaa ' + P(sel.pMarket) + ' · analysis ' + P(sel.pModel) + '.');
      const goalsy = ['goals', 'btts', 'score', 'combo'].includes(sel.family) || [87].includes(sel.st);
      let tail;
      if (goalsy) {
        const g = (r, t) => (t && t.p ? (t.gf / t.p).toFixed(1) + '/' + (t.ga / t.p).toFixed(1) : r ? r.gf.toFixed(1) + '/' + r.ga.toFixed(1) : '–');
        tail = tr ? ' Gol (attı/yedi, maç başı): ' + H + ' ' + g(md.rh, md.th) + ', ' + A + ' ' + g(md.ra, md.ta) + '. Beklenen skor ~' + md.lh.toFixed(1) + '–' + md.la.toFixed(1) + '.'
          : ' Goals (for/against per game): ' + H + ' ' + g(md.rh, md.th) + ', ' + A + ' ' + g(md.ra, md.ta) + '. Expected ~' + md.lh.toFixed(1) + '–' + md.la.toFixed(1) + '.';
      } else {
        const rank = md.th && md.ta && md.th.rank && md.ta.rank ? (tr ? ' Sıra: ' + H + ' ' + md.th.rank + '., ' + A + ' ' + md.ta.rank + '.' : ' Table: ' + H + ' ' + md.th.rank + ', ' + A + ' ' + md.ta.rank + '.') : '';
        const st = match.stats;
        const fh = formTxt(st.home.recent, tr), fa = formTxt(st.away.recent, tr);
        tail = rank + (fh && fa ? (tr ? ' Son 5: ' + fh + ' / ' + fa + '.' : ' Last 5: ' + fh + ' / ' + fa + '.') : '');
      }
      return head + tail + insightTail(sel, match, tr);
    }
    const head = tr ? 'Oran ' + sel.odds.toFixed(2) + ': marj çıkınca ihtimal yaklaşık ' + P(sel.p) + '.' : 'Odds ' + sel.odds.toFixed(2) + ': about ' + P(sel.p) + ' once the margin is removed.';
    let tail = '';
    if (sel.family === 'player' && sel.rank <= 3) tail = tr ? ' Bu listede en olası ' + sel.rank + '. isim.' : ' #' + sel.rank + ' most likely name on this list.';
    else if (sel.family === 'score') tail = sel.rank === 1 ? (tr ? ' iddaa\'ya göre en olası skor.' : ' The most likely score on the board.') : (tr ? ' En olası ' + sel.rank + '. skor.' : ' #' + sel.rank + ' most likely score.');
    else if (sel.rank === 1 && sel.of > 1) tail = tr ? ' Bu pazarın favorisi.' : ' Favourite in this market.';
    else if (sel.of > 2 && sel.rank >= 3) tail = tr ? ' Sürpriz seçenek.' : ' An outside pick.';
    return head + tail + insightTail(sel, match, tr);
  }

  /* All priced selections for one match, with probabilities. */
  function selections(match, odds) {
    if (odds && odds.markets) return iddaaSelections(match, odds);
    const lines = (odds && odds.lines) || [];
    const fair = fairProbabilities(lines);
    const out = [];
    for (const l of lines) {
      if (l.market === 'over_under_05') continue;
      const pModel = modelProbability(match.prediction, l.market, l.outcome, l.line);
      const pMarket = fair[lineKey(l.market, l.outcome, l.line)];
      if (pModel == null && pMarket == null) continue;
      // Corners: model only would be too thin; require both sources everywhere.
      if (pModel == null || pMarket == null) continue;
      const p = clamp(MODEL_WEIGHT * pModel + (1 - MODEL_WEIGHT) * pMarket, 0.01, 0.99);
      out.push({
        matchId: match.id, market: l.market, outcome: l.outcome, line: l.line, odds: l.odds,
        pModel, pMarket, p, edge: p * l.odds - 1,
        key: match.id + '|' + lineKey(l.market, l.outcome, l.line),
      });
    }
    return out;
  }

  function candidates(tier, matches, oddsByEvent, excluded) {
    const best = [];
    for (const m of matches) {
      const list = selections(m, oddsByEvent[String(m.id)])
        .filter(s => !excluded.has(s.key) && s.p >= tier.minP && s.odds >= tier.minOdds && s.odds <= tier.maxOdds && s.edge > -0.12);
      if (!list.length) continue;
      list.sort((a, b) => tier.score(b) - tier.score(a) || a.key.localeCompare(b.key));
      best.push({ match: m, options: list });
    }
    return best;
  }

  /* Every selected match in the coupon: the pick that best fits the tier for each match (limits relaxed when a match has
   * nothing inside the tier band: the closest sensible price is used instead). */
  const CENTER = { low: 1.3, medium: 1.8, high: 2.6 };
  function buildAll(tierKey, matches, oddsByEvent, opts) {
    const tier = TIERS[tierKey];
    const excluded = opts.excluded || new Set();
    const legs = [];
    for (const m of matches) {
      const all = selections(m, oddsByEvent[String(m.id)]).filter(s => !excluded.has(s.key) && s.p >= 0.2 && s.odds >= 1.1 && s.odds <= 8);
      if (!all.length) continue;
      const inBand = all.filter(s => s.p >= tier.minP && s.odds >= tier.minOdds && s.odds <= tier.maxOdds && s.edge > -0.12);
      let pick;
      if (inBand.length) pick = inBand.slice().sort((a, b) => tier.score(b) - tier.score(a) || a.key.localeCompare(b.key))[0];
      else pick = all.slice().sort((a, b) => Math.abs(Math.log(a.odds / CENTER[tierKey])) - Math.abs(Math.log(b.odds / CENTER[tierKey])) || b.p - a.p || a.key.localeCompare(b.key))[0];
      legs.push({ match: m, sel: pick });
    }
    if (!legs.length) return null;
    sortLegs(legs, opts);
    const totalOdds = round2(legs.reduce((v, c) => v * c.sel.odds, 1));
    return { tier: tierKey, legs: legs.map(c => ({ match: c.match, selection: c.sel })), totalOdds, hitChance: legs.reduce((v, c) => v * c.sel.p, 1), reachedTarget: true, allMatches: true };
  }

  /* V308 iddaa builder. Every selected match gets exactly one pick. For a target total T the coupon maximises the
   * summed log-chance subject to Σ log(odds) ≥ log T: each match takes the pick maximising
   *   log p + λ·log(odds) + clarity − family repeat penalty,
   * and λ (the price of risk) is raised by bisection until the total reaches T — the most likely coupon that still pays
   * T. Picks are playable together (iddaa MBS ≤ number of legs). */
  function familyPenalty(sel, counts) {
    const n = counts[sel.family] || 0;
    if (FAMILY_CAP[sel.family] != null && n >= FAMILY_CAP[sel.family]) return Infinity;
    return n * 0.35;
  }
  function finish(tierKey, legs, extra, opts) {
    sortLegs(legs, opts);
    const totalOdds = round2(legs.reduce((v, c) => v * c.sel.odds, 1));
    return Object.assign({ tier: tierKey, source: 'iddaa', legs: legs.map(c => ({ match: c.match, selection: c.sel })), totalOdds, hitChance: legs.reduce((v, c) => v * c.sel.p, 1) }, extra);
  }
  function iddaaPool(tier, ms, oddsByEvent, excluded) {
    const n = ms.length;
    return ms.map(m => {
      const all = iddaaSelections(m, oddsByEvent[String(m.id)]).filter(s => !excluded.has(s.key) && s.mbs <= n && s.odds >= 1.1 && s.odds <= 15 && s.p >= 0.04);
      let opts = all.filter(s => tier.families.includes(s.family) && s.p >= tier.minP && s.odds >= tier.legMin && s.odds <= tier.legMax);
      if (!opts.length) opts = all.filter(s => tier.families.includes(s.family));
      if (!opts.length) opts = all;
      return { match: m, options: opts };
    }).filter(c => c.options.length);
  }
  function choose(pool, lambda, ctx) {
    const counts = Object.assign({}, ctx && ctx.counts), legs = [], bias = (ctx && ctx.bias) || (() => 0);
    let logTotal = 0;
    for (const c of pool) {
      let best = null, bestR = -Infinity;
      for (const s of c.options) {
        const r = Math.log(s.p) + lambda * Math.log(s.odds) + 0.25 * clarity(s) + bias(s) - familyPenalty(s, counts);
        if (r > bestR || (r === bestR && best && s.key < best.key)) { best = s; bestR = r; }
      }
      if (!best || bestR === -Infinity) { best = c.options.slice().sort((x, y) => y.p - x.p || (x.key < y.key ? -1 : 1))[0]; }
      legs.push({ match: c.match, sel: best });
      counts[best.family] = (counts[best.family] || 0) + 1;
      logTotal += Math.log(best.odds);
    }
    return { legs, total: Math.exp(logTotal) };
  }
  /* Bisection lands on a discrete jump and can overshoot the target; trade single picks back to likelier ones while the
   * total stays at or above the target (largest chance gain first). */
  function refine(pool, pick, target, ctx) {
    const bias = (ctx && ctx.bias) || (() => 0);
    for (let guard = 0; guard < 60; guard++) {
      let best = null, gain = 1e-9;
      pick.legs.forEach((leg, i) => {
        const counts = Object.assign({}, ctx && ctx.counts);
        pick.legs.forEach((l, j) => { if (j !== i) counts[l.sel.family] = (counts[l.sel.family] || 0) + 1; });
        for (const s of pool[i].options) {
          if (s === leg.sel || s.p <= leg.sel.p) continue;
          if (pick.total * s.odds / leg.sel.odds < target - 1e-9) continue;
          if (familyPenalty(s, counts) === Infinity) continue;
          const g = Math.log(s.p) - Math.log(leg.sel.p) + 0.25 * (clarity(s) - clarity(leg.sel)) + bias(s) - bias(leg.sel) - 0.35 * ((counts[s.family] || 0) - (counts[leg.sel.family] || 0));
          if (g > gain) { gain = g; best = { i, s }; }
        }
      });
      if (!best) return;
      pick.total = pick.total * best.s.odds / pick.legs[best.i].sel.odds;
      pick.legs[best.i] = { match: pick.legs[best.i].match, sel: best.s };
    }
  }
  function iddaaBuildTier(tierKey, matches, oddsByEvent, opts) {
    const tier = IDD_TIERS[tierKey], excluded = opts.excluded || new Set();
    const ms = matches.slice().sort((a, b) => a.kickoff.localeCompare(b.kickoff) || a.id - b.id);
    const pool = iddaaPool(tier, ms, oddsByEvent, excluded);
    if (!pool.length) return null;
    const target = tier.target(pool.length, opts.prevTotal || 1);
    let pick = choose(pool, 0);
    if (pick.total < target) {
      let lo = 0, hi = 1;
      let top = choose(pool, hi);
      while (top.total < target && hi < 64) { lo = hi; hi *= 2; top = choose(pool, hi); }
      pick = top;
      if (top.total >= target) {
        for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2, c = choose(pool, mid); if (c.total >= target) { hi = mid; pick = c; } else lo = mid; }
      }
    }
    refine(pool, pick, target);
    const c = finish(tierKey, pick.legs, { target: round2(target), allMatches: true }, opts);
    c.reachedTarget = c.totalOdds >= round2(target) - 1e-9;
    return c;
  }

  /* V318 re-analysis ("beğenmediklerimi değiştir"). The user marks legs of a coupon; those matches get a new pick from
   * a different market while the coupon keeps its level: the kept legs stay as they are and the new picks are chosen
   * with the same "most likely coupon that still pays the target" rule, the target being the original coupon's total
   * (the tier target at least). Picks the user already turned down (opts.avoid) are not offered again; markets of the
   * same type as a turned-down pick and a small seeded jitter make every press a different, still sensible scenario. */
  function seeded(seed, key) {
    let h = 2166136261 ^ (seed >>> 0);
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 10007) / 10007;
  }
  function selKey(matchId, st, line, outcome) { return matchId + '|' + st + '|' + (line == null ? '' : line) + '|' + outcome; }
  /* Priced selection for any bulletin outcome (the analysis families via iddaaSelections, other markets margin-free). */
  function priceSelection(match, ev, key) {
    const hit = iddaaSelections(match, ev).find(s => s.key === key);
    if (hit) return hit;
    const markets = (ev && ev.markets) || [], M = matchMargin(markets);
    for (const mk of markets) for (const o of mk.outcomes || []) {
      if (selKey(match.id, mk.st, mk.line, o.name) !== key || !(Number(o.odds) > 1)) continue;
      const odds = Number(o.odds), sum = mk.outcomes.reduce((a, x) => a + 1 / x.odds, 0), exact = mk.outcomes.length > 1 && sum > 1 && sum < 1.6;
      const p = clamp(exact ? (1 / odds) / sum : 1 / odds / (M * 1.07), 0.001, 0.97);
      const order = mk.outcomes.map((x, i) => i).sort((a, b) => mk.outcomes[a].odds - mk.outcomes[b].odds);
      return { matchId: match.id, market: 'iddaa', st: mk.st, family: FAMILY[mk.st] || 'other', marketName: mk.name, outcome: o.name, line: mk.line, odds,
        pModel: null, pMarket: p, p, edge: p * odds - 1, mbs: mk.mbs || 1, rank: order.indexOf(mk.outcomes.indexOf(o)) + 1, of: mk.outcomes.length, key };
    }
    return null;
  }
  function reanalyse(coupon, swapIds, matches, oddsByEvent, opts) {
    opts = opts || {};
    if (!coupon) return null;
    const swap = new Set([...(swapIds || [])].map(Number));
    const tierKey = IDD_TIERS[coupon.tier] ? coupon.tier : 'medium', tier = IDD_TIERS[tierKey];
    const byId = new Map((matches || []).map(m => [Number(m.id), m]));
    const kept = coupon.legs.filter(l => !swap.has(Number(l.match.id))).map(l => ({ match: l.match, sel: l.selection }));
    const current = new Map(coupon.legs.map(l => [Number(l.match.id), l.selection]));
    const swapMs = [...swap].map(id => byId.get(id)).filter(m => m && oddsByEvent[String(m.id)]);
    if (!swapMs.length) return coupon;
    const n = kept.length + swapMs.length, excluded = opts.excluded || new Set(), avoid = new Set(opts.avoid || []);
    for (const id of swap) if (current.has(id)) avoid.add(current.get(id).key);
    const avoidSt = new Map();
    for (const k of avoid) { const [mid, st] = k.split('|'); if (!avoidSt.has(mid)) avoidSt.set(mid, new Set()); avoidSt.get(mid).add(st); }
    const pool = swapMs.map(m => {
      const all = iddaaSelections(m, oddsByEvent[String(m.id)]).filter(s => !excluded.has(s.key) && s.mbs <= n && s.odds >= 1.1 && s.odds <= 15 && s.p >= 0.04);
      const fresh = all.filter(s => !avoid.has(s.key));
      const cur = current.get(Number(m.id));
      const base = fresh.length ? fresh : all.filter(s => !cur || s.key !== cur.key);
      let o = base.filter(s => tier.families.includes(s.family) && s.p >= tier.minP && s.odds >= tier.legMin && s.odds <= tier.legMax);
      if (!o.length) o = base.filter(s => tier.families.includes(s.family));
      if (!o.length) o = base;
      return { match: m, options: o };
    }).filter(c => c.options.length);
    if (!pool.length) return coupon;
    const seed = Number(opts.seed) || 1;
    const bias = s => -(avoidSt.get(String(s.matchId)) && avoidSt.get(String(s.matchId)).has(String(s.st)) ? 0.6 : 0) + (seeded(seed, s.key) - 0.5) * 0.3;
    const counts = {};
    for (const l of kept) counts[l.sel.family] = (counts[l.sel.family] || 0) + 1;
    const target = Number(opts.target) > 0 ? Number(opts.target) : Math.max(coupon.target || 0, coupon.totalOdds * 0.92);
    const keptTotal = kept.reduce((v, l) => v * l.sel.odds, 1), sub = target / keptTotal;
    const ctx = { counts, bias };
    let pick = choose(pool, 0, ctx);
    if (pick.total < sub) {
      let lo = 0, hi = 1, top = choose(pool, hi, ctx);
      while (top.total < sub && hi < 64) { lo = hi; hi *= 2; top = choose(pool, hi, ctx); }
      pick = top;
      if (top.total >= sub) for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2, c = choose(pool, mid, ctx); if (c.total >= sub) { hi = mid; pick = c; } else lo = mid; }
    }
    refine(pool, pick, sub, ctx);
    /* Keep the level: a discrete jump can overshoot the target; bring the total back towards it (≤ +20 %). */
    for (let guard = 0; guard < 12 && pick.total > sub * 1.2; guard++) {
      let best = null, bestM = Infinity;
      pick.legs.forEach((leg, i) => {
        for (const s of pool[i].options) {
          const nt = pick.total * s.odds / leg.sel.odds;
          if (s === leg.sel || nt < sub - 1e-9 || nt >= pick.total) continue;
          const m = Math.abs(Math.log(nt / sub)) - 0.5 * (Math.log(s.p) - Math.log(leg.sel.p)) - bias(s);
          if (m < bestM) { bestM = m; best = { i, s, nt }; }
        }
      });
      if (!best) break;
      pick.legs[best.i] = { match: pick.legs[best.i].match, sel: best.s }; pick.total = best.nt;
    }
    const out = finish(tierKey, kept.concat(pick.legs), { target: round2(target), allMatches: coupon.allMatches !== false }, opts);
    out.reachedTarget = out.totalOdds >= round2(target) - 1e-9;
    out.changed = pick.legs.map(l => Number(l.match.id));
    for (const k of ['mix', 'name', 'index']) if (coupon[k] != null) out[k] = coupon[k];
    if (coupon.mix) { out.tier = riskLevel(out.legs.length, out.totalOdds); out.minMbs = Math.max(1, ...out.legs.map(l => l.selection.mbs || 1)); }
    return out;
  }
  /* A coupon with some legs replaced by fixed picks (matchId -> selection key), e.g. after a re-analysis. */
  function withPicks(coupon, picks, matches, oddsByEvent, opts) {
    if (!coupon || !picks || !picks.size) return coupon;
    const excluded = (opts && opts.excluded) || new Set();
    const legs = coupon.legs.map(l => {
      const k = picks.get(Number(l.match.id));
      const s = k && !excluded.has(k) ? priceSelection(l.match, oddsByEvent[String(l.match.id)], k) : null;
      return { match: l.match, sel: s || l.selection };
    });
    const out = finish(coupon.tier, legs, { target: coupon.target, allMatches: coupon.allMatches }, opts);
    out.reachedTarget = coupon.target == null || out.totalOdds >= coupon.target - 1e-9;
    return out;
  }
  /* Risk level of any coupon from its size and total, against the analysis targets for that many matches. */
  function riskLevel(n, total) {
    const t1 = IDD_TIERS.low.target(n), t2 = IDD_TIERS.medium.target(n, t1), t3 = IDD_TIERS.high.target(n, t2);
    return total < Math.sqrt(t1 * t2) ? 'low' : total < Math.sqrt(t2 * t3) ? 'medium' : 'high';
  }
  /* V318 mixed coupon ("Karma kupon"): analysis picks and the user's own picks together. Every leg is priced like an
   * analysis pick (chance, reason) and the coupon gets the risk level its total implies. legs: [{match, selection}]. */
  function mixCoupon(legs, index, name) {
    const list = (legs || []).filter(l => l && l.match && l.selection && Number(l.selection.odds) > 1 && l.selection.p > 0);
    if (!list.length) return null;
    const totalOdds = round2(list.reduce((v, l) => v * l.selection.odds, 1));
    return { mix: true, tier: riskLevel(list.length, totalOdds), index: index || 1, name: String(name || '').trim(), source: 'iddaa', legs: list, totalOdds,
      hitChance: list.reduce((v, l) => v * l.selection.p, 1), minMbs: Math.max(1, ...list.map(l => l.selection.mbs || 1)), allMatches: false };
  }
  /* Title of a coupon in the page, the video and the caption. */
  function title(coupon, lang) {
    if (!coupon) return '';
    if (coupon.titles?.[lang]) return coupon.titles[lang];
    if (coupon.custom) return customName(coupon, lang);
    /* V318: a mixed coupon is shown by its risk level only (its own name if the user typed one); no "mix" label. */
    if (coupon.mix) return (coupon.name ? coupon.name + ' · ' : '') + tierName(coupon.tier, lang);
    return tierName(coupon.tier, lang);
  }

  /* Greedy, deterministic coupon for one tier. */
  function buildTier(tierKey, matches, oddsByEvent, opts) {
    if (opts.iddaa) return iddaaBuildTier(tierKey, matches, oddsByEvent, opts);
    if (opts.allMatches) return buildAll(tierKey, matches, oddsByEvent, opts);
    const tier = TIERS[tierKey];
    const excluded = opts.excluded || new Set();
    const usedMatches = opts.usedMatches || new Set();
    const pool = candidates(tier, matches, oddsByEvent, excluded).map(c => {
      const s = c.options[0];
      // Spread the three coupons over different matches when there is enough choice.
      const penalty = usedMatches.has(c.match.id) ? 0.25 : 0;
      return { match: c.match, sel: s, rank: tier.score(s) - penalty };
    });
    pool.sort((a, b) => b.rank - a.rank || a.match.id - b.match.id);
    const legs = [];
    let total = 1;
    const singleMatch = matches.length === 1;
    const minLegs = singleMatch ? 1 : Math.min(tier.minLegs, pool.length);
    for (const c of pool) {
      if (legs.length >= tier.maxLegs) break;
      if (total * c.sel.odds > tier.maxTotal && legs.length >= minLegs) continue;
      legs.push(c);
      total *= c.sel.odds;
      if (total >= tier.minTotal && legs.length >= minLegs) break;
      if (singleMatch) break;
    }
    if (!legs.length) return null;
    sortLegs(legs, opts);
    const totalOdds = round2(legs.reduce((v, c) => v * c.sel.odds, 1));
    const hit = legs.reduce((v, c) => v * c.sel.p, 1);
    return {
      tier: tierKey,
      legs: legs.map(c => ({ match: c.match, selection: c.sel })),
      totalOdds,
      hitChance: hit,
      reachedTarget: totalOdds >= tier.minTotal,
    };
  }

  /* The three coupons. opts.excluded: Set of selection keys removed by the user. */
  function build(matches, oddsByEvent, opts) {
    opts = opts || {};
    const ev = m => oddsByEvent && oddsByEvent[String(m.id)];
    const priced = (matches || []).filter(m => ev(m) && ((ev(m).lines || []).length || (ev(m).markets || []).length));
    const iddaa = priced.some(m => ev(m).markets);
    const used = new Set();
    const coupons = {};
    let prevTotal = 1;
    /* V320: optional match count per risk level (e.g. low 4, medium 7, high 10); blank/0 = every selected match.
     * The first n matches in the selection order go into that coupon. */
    const counts = opts.counts || {};
    const ord = (opts.order || []).map(String);
    const ordered = ord.length
      ? priced.slice().sort((x, y) => { const ix = ord.indexOf(String(x.id)), iy = ord.indexOf(String(y.id)); return (ix < 0 ? 1e9 : ix) - (iy < 0 ? 1e9 : iy); })
      : priced;
    for (const key of ORDER) {
      const n = Math.floor(Number(counts[key]) || 0);
      let pool = n > 0 && n < ordered.length ? ordered.slice(0, n) : priced;
      /* V322: an explicit match list per coupon (ids); an empty list leaves that coupon out. */
      if (opts.sets && Array.isArray(opts.sets[key])) {
        const ids = new Set(opts.sets[key].map(String));
        pool = ordered.filter(m => ids.has(String(m.id)));
        if (!pool.length) { coupons[key] = null; continue; }
      }
      /* V308: on the iddaa source every selected match goes into every coupon (the unused BSD fallback keeps its own). */
      const c = buildTier(key, pool, oddsByEvent, { excluded: opts.excluded, usedMatches: used, allMatches: iddaa || !!opts.allMatches, iddaa, prevTotal, order: opts.order });
      coupons[key] = c;
      if (c) prevTotal = c.totalOdds;
      if (c) for (const l of c.legs) used.add(l.match.id);
    }
    return { coupons, pricedMatches: priced.length };
  }

  /* V312 custom coupons ("Kendi kuponun"): every market and outcome iddaa prices for a match, as plain picks. No chance,
   * no risk level, no analysis: the user chooses, the coupon only multiplies the odds. */
  function marketList(match, ev) {
    const out = [];
    for (const mk of (ev && ev.markets) || []) {
      if (!mk || !mk.outcomes || !mk.outcomes.length) continue;
      const id = mk.st + '|' + (mk.line == null ? '' : mk.line) + '|' + (mk.name || '');
      const outcomes = mk.outcomes.filter(o => o && Number(o.odds) > 1).map(o => ({
        name: o.name, odds: Number(o.odds),
        sel: { matchId: match.id, market: 'iddaa', st: mk.st, family: FAMILY[mk.st] || 'other', marketName: mk.name, outcome: o.name, line: mk.line, odds: Number(o.odds), mbs: mk.mbs || 1, custom: true,
          key: match.id + '|' + mk.st + '|' + (mk.line == null ? '' : mk.line) + '|' + o.name },
      }));
      if (outcomes.length) out.push({ id, st: mk.st, name: mk.name || String(mk.st), line: mk.line, mbs: mk.mbs || 1, family: FAMILY[mk.st] || 'other', outcomes });
    }
    /* Bulletin order is kept inside a family; the main markets come first. */
    const rank = { result: 0, goals: 1, btts: 2, half: 3, combo: 4, corners: 5, stats: 6, player: 7, score: 8, other: 9 };
    return out.map((m, i) => [m, i]).sort((a, b) => rank[a[0].family] - rank[b[0].family] || a[1] - b[1]).map(x => x[0]);
  }
  /* legs: [{match, selection}] in the order the user wants them shown. index: 1..3. */
  function customCoupon(legs, index, name) {
    const list = (legs || []).filter(l => l && l.match && l.selection && Number(l.selection.odds) > 1);
    if (!list.length) return null;
    return { custom: true, tier: 'c' + (index || 1), index: index || 1, name: String(name || '').trim(), source: 'iddaa', legs: list,
      totalOdds: round2(list.reduce((v, l) => v * l.selection.odds, 1)), minMbs: Math.max(1, ...list.map(l => l.selection.mbs || 1)) };
  }
  function customName(coupon, lang) {
    if (!coupon) return '';
    return coupon.titles?.[lang] || coupon.name || (lang === 'en' ? 'Coupon ' : 'Kupon ') + (coupon.index || 1);
  }
  /* Caption for custom coupons: picks, odds and totals only. */
  function customCaption(list, lang, info) {
    const tr = lang !== 'en';
    list = (list || []).filter(Boolean);
    if (!list.length) return '';
    const lines = [(list.length > 1 ? (tr ? '🎟️ Kuponlar' : '🎟️ Coupons') : (tr ? '🎟️ Kupon' : '🎟️ Coupon')) + (info && info.dateLabel ? ' · ' + info.dateLabel : '')];
    for (const c of list) {
      if (list.length > 1) lines.push('', '▪️ ' + customName(c, lang).toLocaleUpperCase(tr ? 'tr-TR' : 'en-GB'));
      else lines.push('');
      c.legs.forEach((l, i) => {
        lines.push((i + 1) + '. ' + l.match.home + ' – ' + l.match.away + (info && info.time ? ' · ' + info.time(l.match) : ''));
        lines.push('   ' + label(l.selection, l.match, lang) + ' · ' + l.selection.odds.toFixed(2));
      });
      lines.push((tr ? 'Toplam oran: ' : 'Total odds: ') + c.totalOdds.toFixed(2));
    }
    lines.push('', oddsNote(list[0], lang));
    lines.push(tr ? 'Bahis tavsiyesi değildir. +18' : 'Not betting advice. 18+');
    lines.push('', tr ? '#futbol #kupon #next90sim' : '#football #coupon #next90sim');
    return lines.join('\n');
  }

  function tierName(key, lang) {
    const tr = lang !== 'en';
    return {
      low: tr ? 'Düşük Risk' : 'Low Risk',
      medium: tr ? 'Orta Risk' : 'Medium Risk',
      high: tr ? 'Yüksek Risk' : 'High Risk',
    }[key];
  }

  function tierNote(key, lang) {
    const tr = lang !== 'en';
    return {
      low: tr ? 'En olası tahminler, toplam oran 2+' : 'The most likely picks, total odds 2+',
      medium: tr ? 'Dengeli oran ve ihtimal' : 'Balanced odds and chance',
      high: tr ? 'Yüksek oran, düşük ihtimal' : 'High odds, low chance',
    }[key];
  }

  /* Text post for Instagram / YouTube. No bookmaker names, no calls to bet. */
  function caption(coupon, lang, info) {
    if (Array.isArray(coupon) ? coupon.some(c => c && c.custom) : coupon && coupon.custom) return customCaption([].concat(coupon), lang, info);
    if (Array.isArray(coupon)) {
      const list = coupon.filter(Boolean);
      if (list.length <= 1) return caption(list[0], lang, info);
      return captionMany(list, lang, info);
    }
    if (!coupon) return '';
    const tr = lang !== 'en';
    const lines = [];
    const multi = spansDays(coupon);
    lines.push((multi ? (tr ? '📊 Haftanın maç analizi · ' : '📊 Match analysis of the week · ') : (tr ? '📊 Günün maç analizi · ' : '📊 Match analysis of the day · ')) + title(coupon, lang) + (info && info.dateLabel ? ' · ' + info.dateLabel : ''));
    lines.push('');
    coupon.legs.forEach((l, i) => {
      lines.push((i + 1) + '. ' + l.match.home + ' – ' + l.match.away + (info && info.time ? ' · ' + info.time(l.match) : ''));
      lines.push('   ' + label(l.selection, l.match, lang) + ' · ' + l.selection.odds.toFixed(2));
    });
    lines.push('');
    lines.push((tr ? 'Toplam oran: ' : 'Total odds: ') + coupon.totalOdds.toFixed(2) + ((info && info.couponChance === false) || !Number.isFinite(coupon.hitChance) ? '' : ' · ' + (tr ? 'Tahmini tutma ihtimali: ' + fmtPctTr(coupon.hitChance) : 'Estimated hit chance: ' + fmtPct(coupon.hitChance))));
    lines.push(oddsNote(coupon, lang));
    lines.push(tr ? 'Bu içerik istatistiksel analizdir, bahis tavsiyesi değildir. +18' : 'Statistical analysis, not betting advice. 18+');
    lines.push('');
    lines.push(tr ? '#futbol #maçanalizi #next90sim' : '#football #matchanalysis #next90sim');
    return lines.join('\n');
  }

  /* Caption for one video holding several coupons (in the chosen order). */
  function captionMany(list, lang, info) {
    const tr = lang !== 'en';
    const multi = list.some(spansDays);
    const lines = [(multi ? (tr ? '📊 Haftanın maç analizi' : '📊 Match analysis of the week') : (tr ? '📊 Günün maç analizi' : '📊 Match analysis of the day')) + ' · ' + list.map(c => title(c, lang)).join(' / ') + (info && info.dateLabel ? ' · ' + info.dateLabel : '')];
    for (const c of list) {
      lines.push('', '▪️ ' + title(c, lang).toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR'));
      c.legs.forEach((l, i) => {
        lines.push((i + 1) + '. ' + l.match.home + ' – ' + l.match.away + (info && info.time ? ' · ' + info.time(l.match) : ''));
        lines.push('   ' + label(l.selection, l.match, lang) + ' · ' + l.selection.odds.toFixed(2));
      });
      lines.push((tr ? 'Toplam oran: ' : 'Total odds: ') + c.totalOdds.toFixed(2) + ((info && info.couponChance === false) || !Number.isFinite(c.hitChance) ? '' : ' · ' + (tr ? 'Tahmini tutma ihtimali: ' + fmtPctTr(c.hitChance) : 'Estimated hit chance: ' + fmtPct(c.hitChance))));
    }
    lines.push('', oddsNote(list[0], lang));
    lines.push(tr ? 'Bu içerik istatistiksel analizdir, bahis tavsiyesi değildir. +18' : 'Statistical analysis, not betting advice. 18+');
    lines.push('', tr ? '#futbol #maçanalizi #next90sim' : '#football #matchanalysis #next90sim');
    return lines.join('\n');
  }

  /* Where the prices come from (iddaa bulletin or the BSD market average). */
  function oddsNote(coupon, lang) {
    const tr = lang !== 'en';
    if (coupon && coupon.source === 'iddaa') return tr ? 'Oranlar iddaa bülteninden; maç saatine kadar değişebilir.' : 'Odds from the iddaa bulletin; they can change before kick-off.';
    return tr ? 'Oranlar piyasa ortalamasıdır.' : 'Average market odds.';
  }

  /* True when the coupon's matches are on different Istanbul calendar days. */
  function spansDays(coupon) {
    if (!coupon) return false;
    const days = new Set(coupon.legs.map(l => new Date(new Date(l.match.kickoff).getTime() + 3 * 3600000).toISOString().slice(0, 10)));
    return days.size > 1;
  }

  return { leagueLabel, matchModel, poissonGrid, gridP, reanalyse, withPicks, priceSelection, riskLevel, mixCoupon, title, spansDays, oddsNote, marketList, customCoupon, customName, customCaption, sortLegs, IDD_TIERS, FAMILY, iddaaSelections, TIERS, ORDER, selections, build, buildTier, label, shortLabel, reason, tierName, tierNote, caption, fairProbabilities, modelProbability };
});
