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
    if (sel.st != null) return iddaaLabel(sel, match, lang, false);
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
  const IDD_TIERS = {
    low: { key: 'low', minP: 0.66, minOdds: 1.15, maxOdds: 1.65, minTotal: 1.5, maxTotal: 2.9, minLegs: 2, maxLegs: 4,
      families: ['result', 'goals', 'btts', 'half', 'corners', 'stats'], score: s => s.p * 2 - Math.abs(Math.log(s.odds / 1.33)) * 1.6 + clarity(s) },
    medium: { key: 'medium', minP: 0.40, minOdds: 1.45, maxOdds: 2.6, minTotal: 3.5, maxTotal: 10, minLegs: 2, maxLegs: 4,
      families: ['result', 'goals', 'btts', 'half', 'corners', 'stats', 'combo', 'player'], score: s => s.p + Math.log(s.odds) * 0.35 - Math.abs(Math.log(s.odds / 1.85)) * 0.4 + clarity(s) },
    high: { key: 'high', minP: 0.10, minOdds: 2.0, maxOdds: 9.5, minTotal: 15, maxTotal: 90, minLegs: 3, maxLegs: 6,
      families: ['result', 'goals', 'btts', 'half', 'corners', 'stats', 'combo', 'player', 'score'],
      score: s => s.p * 0.8 - Math.abs(Math.log(s.odds / 2.9)) * 0.45 + (s.family === 'score' || s.family === 'player' || s.family === 'combo' ? 0.06 : 0) + clarity(s) },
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
        const p = clamp(exact ? inv[i] * target / sum : inv[i] / (LIST.has(mk.st) ? M * 1.07 : M), 0.001, 0.97);
        out.push({
          matchId: match.id, market: 'iddaa', st: mk.st, family, marketName: mk.name, outcome: o.name, line: mk.line, odds: o.odds,
          pModel: null, pMarket: p, p, edge: 0, mbs: mk.mbs || 1, rank: order.indexOf(i) + 1, of: mk.outcomes.length,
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

  function iddaaLabel(sel, match, lang, short) {
    const tr = lang !== 'en';
    const H = match.home, A = match.away, o = sel.outcome, l = num(sel.line);
    const side = x => (x === '1' ? H : x === '2' ? A : null);
    const au = x => (x === 'Üst' ? (tr ? 'Üst' : 'Over') : x === 'Alt' ? (tr ? 'Alt' : 'Under') : x);
    const vy = x => (x === 'Var' || x === 'Evet' ? (tr ? 'Var' : 'Yes') : x === 'Yok' || x === 'Hayır' ? (tr ? 'Yok' : 'No') : x);
    const ou = (pre, x) => (tr ? pre + l + ' ' + au(x) : au(x) + ' ' + l + (pre ? ' ' + pre.trim() : ''));
    const [P, n] = playerSplit(o);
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
      case 84: case 85: { const t = sel.st === 84 ? H : A; return tr ? t + ' en çok golü ' + (o === 'Eşit' ? 'iki yarıda eşit' : o + ' yarıda') + ' atar' : t + ' highest scoring half: ' + o; }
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
      case 912: return o + (tr ? ' şut' : ' shots');
      case 913: return o + (tr ? ' isabetli şut' : ' shots on target');
      case 914: return o + (tr ? ' faul' : ' fouls');
      case 915: return o + (tr ? ' ofsayt' : ' offsides');
      case 917: return o + (tr ? ' taç' : ' throw-ins');
      case 918: return o + (tr ? ' kale vuruşu' : ' goal kicks');
      default: return (sel.marketName || '') + ': ' + o;
    }
  }

  /* One short, human sentence: the price, what it means, and where the pick sits in its market. */
  function iddaaReason(sel, match, lang) {
    const tr = lang !== 'en';
    const pc = tr ? '%' + Math.round(sel.p * 100) : Math.round(sel.p * 100) + '%';
    const head = tr ? 'Oran ' + sel.odds.toFixed(2) + ': marj çıkınca ihtimal yaklaşık ' + pc + '.' : 'Odds ' + sel.odds.toFixed(2) + ': about ' + pc + ' once the margin is removed.';
    let tail = '';
    if (sel.family === 'player' && sel.rank <= 3) tail = tr ? ' Bu listede en olası ' + sel.rank + '. isim.' : ' #' + sel.rank + ' most likely name on this list.';
    else if (sel.family === 'score') tail = sel.rank === 1 ? (tr ? ' iddaa\'ya göre en olası skor.' : ' The most likely score on the board.') : (tr ? ' En olası ' + sel.rank + '. skor.' : ' #' + sel.rank + ' most likely score.');
    else if (sel.rank === 1 && sel.of > 1) tail = tr ? ' Bu pazarın favorisi.' : ' Favourite in this market.';
    else if (sel.of > 2 && sel.rank >= 3) tail = tr ? ' Sürpriz seçenek.' : ' An outside pick.';
    return head + tail;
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
    legs.sort((a, b) => a.match.kickoff.localeCompare(b.match.kickoff) || a.match.id - b.match.id);
    const totalOdds = round2(legs.reduce((v, c) => v * c.sel.odds, 1));
    return { tier: tierKey, legs: legs.map(c => ({ match: c.match, selection: c.sel })), totalOdds, hitChance: legs.reduce((v, c) => v * c.sel.p, 1), reachedTarget: true, allMatches: true };
  }

  /* iddaa builder: one pick per match, market families spread out (the same family again costs score, score/player
   * picks are capped), every pick playable in a coupon of this size (iddaa MBS ≤ number of legs). */
  function iddaaOptions(tier, m, oddsByEvent, excluded, maxMbs, inBandOnly) {
    const all = iddaaSelections(m, oddsByEvent[String(m.id)]).filter(s => !excluded.has(s.key) && s.mbs <= maxMbs && s.odds >= 1.1 && s.odds <= 12 && s.p >= 0.06);
    const band = all.filter(s => tier.families.includes(s.family) && s.p >= tier.minP && s.odds >= tier.minOdds && s.odds <= tier.maxOdds);
    return inBandOnly ? band : { band, all };
  }
  function familyPenalty(sel, counts) {
    const n = counts[sel.family] || 0;
    if (FAMILY_CAP[sel.family] != null && n >= FAMILY_CAP[sel.family]) return Infinity;
    return n * 0.6;
  }
  function finish(tierKey, legs, extra) {
    legs.sort((a, b) => a.match.kickoff.localeCompare(b.match.kickoff) || a.match.id - b.match.id);
    const totalOdds = round2(legs.reduce((v, c) => v * c.sel.odds, 1));
    return Object.assign({ tier: tierKey, source: 'iddaa', legs: legs.map(c => ({ match: c.match, selection: c.sel })), totalOdds, hitChance: legs.reduce((v, c) => v * c.sel.p, 1) }, extra);
  }
  const ICENTER = { low: 1.35, medium: 1.9, high: 3.2 };
  function iddaaBuildAll(tierKey, matches, oddsByEvent, opts) {
    const tier = IDD_TIERS[tierKey], excluded = opts.excluded || new Set();
    const counts = {}, legs = [];
    const ms = matches.slice().sort((a, b) => a.kickoff.localeCompare(b.kickoff) || a.id - b.id);
    for (const m of ms) {
      const { band, all } = iddaaOptions(tier, m, oddsByEvent, excluded, ms.length, false);
      const rank = band.length ? s => tier.score(s) - familyPenalty(s, counts)
        : s => -Math.abs(Math.log(s.odds / ICENTER[tierKey])) + s.p * 0.2 - familyPenalty(s, counts);
      const list = (band.length ? band : all).filter(s => tier.families.includes(s.family) || !band.length);
      let best = null, bestR = -Infinity;
      for (const s of list) { const r = rank(s); if (r > bestR || (r === bestR && best && s.key < best.key)) { best = s; bestR = r; } }
      if (!best || bestR === -Infinity) continue;
      legs.push({ match: m, sel: best }); counts[best.family] = (counts[best.family] || 0) + 1;
    }
    return legs.length ? finish(tierKey, legs, { reachedTarget: true, allMatches: true }) : null;
  }
  function iddaaBuildTier(tierKey, matches, oddsByEvent, opts) {
    if (opts.allMatches) return iddaaBuildAll(tierKey, matches, oddsByEvent, opts);
    const tier = IDD_TIERS[tierKey], excluded = opts.excluded || new Set(), used = opts.usedMatches || new Set();
    const single = matches.length === 1;
    const maxMbs = single ? 1 : Math.min(tier.minLegs, matches.length);
    const pool = matches.map(m => ({ match: m, options: iddaaOptions(tier, m, oddsByEvent, excluded, maxMbs, true) })).filter(c => c.options.length);
    const minLegs = single ? 1 : Math.min(tier.minLegs, pool.length);
    const counts = {}, legs = [];
    let total = 1;
    while (pool.length && legs.length < tier.maxLegs) {
      let best = null, bestR = -Infinity, bi = -1;
      pool.forEach((c, i) => {
        for (const s of c.options) {
          if (legs.length && total * s.odds > tier.maxTotal) continue;
          const r = tier.score(s) - familyPenalty(s, counts) - (used.has(c.match.id) ? 0.25 : 0);
          if (r > bestR || (r === bestR && best && s.key < best.sel.key)) { best = { match: c.match, sel: s }; bestR = r; bi = i; }
        }
      });
      if (!best || bestR === -Infinity) break;
      legs.push(best); pool.splice(bi, 1);
      counts[best.sel.family] = (counts[best.sel.family] || 0) + 1;
      total *= best.sel.odds;
      if (single || (total >= tier.minTotal && legs.length >= minLegs)) break;
    }
    if (!legs.length) return null;
    const c = finish(tierKey, legs, {});
    c.reachedTarget = c.totalOdds >= tier.minTotal;
    return c;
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
    legs.sort((a, b) => a.match.kickoff.localeCompare(b.match.kickoff) || a.match.id - b.match.id);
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
    for (const key of ORDER) {
      const c = buildTier(key, priced, oddsByEvent, { excluded: opts.excluded, usedMatches: used, allMatches: !!opts.allMatches, iddaa });
      coupons[key] = c;
      if (c) for (const l of c.legs) used.add(l.match.id);
    }
    return { coupons, pricedMatches: priced.length };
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
      low: tr ? 'En olası sonuçlar, düşük oranlar' : 'The most likely outcomes, short odds',
      medium: tr ? 'Dengeli oran ve olasılık' : 'Balanced odds and probability',
      high: tr ? 'Yüksek oran, düşük ihtimal' : 'High odds, low probability',
    }[key];
  }

  /* Text post for Instagram / YouTube. No bookmaker names, no calls to bet. */
  function caption(coupon, lang, info) {
    if (Array.isArray(coupon)) {
      const list = coupon.filter(Boolean);
      if (list.length <= 1) return caption(list[0], lang, info);
      return captionMany(list, lang, info);
    }
    if (!coupon) return '';
    const tr = lang !== 'en';
    const lines = [];
    const multi = spansDays(coupon);
    lines.push((multi ? (tr ? '📊 Haftanın maç analizi · ' : '📊 Match analysis of the week · ') : (tr ? '📊 Günün maç analizi · ' : '📊 Match analysis of the day · ')) + tierName(coupon.tier, lang) + (info && info.dateLabel ? ' · ' + info.dateLabel : ''));
    lines.push('');
    coupon.legs.forEach((l, i) => {
      lines.push((i + 1) + '. ' + l.match.home + ' – ' + l.match.away + (info && info.time ? ' · ' + info.time(l.match) : ''));
      lines.push('   ' + label(l.selection, l.match, lang) + ' · ' + l.selection.odds.toFixed(2));
    });
    lines.push('');
    lines.push((tr ? 'Toplam oran: ' : 'Total odds: ') + coupon.totalOdds.toFixed(2) + ' · ' + (tr ? 'Tahmini tutma ihtimali: ' + fmtPctTr(coupon.hitChance) : 'Estimated hit chance: ' + fmtPct(coupon.hitChance)));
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
    const lines = [(multi ? (tr ? '📊 Haftanın maç analizi' : '📊 Match analysis of the week') : (tr ? '📊 Günün maç analizi' : '📊 Match analysis of the day')) + ' · ' + list.map(c => tierName(c.tier, lang)).join(' / ') + (info && info.dateLabel ? ' · ' + info.dateLabel : '')];
    for (const c of list) {
      lines.push('', '▪️ ' + tierName(c.tier, lang).toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR'));
      c.legs.forEach((l, i) => {
        lines.push((i + 1) + '. ' + l.match.home + ' – ' + l.match.away + (info && info.time ? ' · ' + info.time(l.match) : ''));
        lines.push('   ' + label(l.selection, l.match, lang) + ' · ' + l.selection.odds.toFixed(2));
      });
      lines.push((tr ? 'Toplam oran: ' : 'Total odds: ') + c.totalOdds.toFixed(2) + ' · ' + (tr ? 'Tahmini tutma ihtimali: ' + fmtPctTr(c.hitChance) : 'Estimated hit chance: ' + fmtPct(c.hitChance)));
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

  return { spansDays, oddsNote, IDD_TIERS, FAMILY, iddaaSelections, TIERS, ORDER, selections, build, buildTier, label, shortLabel, reason, tierName, tierNote, caption, fairProbabilities, modelProbability };
});
