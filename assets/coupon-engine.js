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

  /* All priced selections for one match, with probabilities. */
  function selections(match, odds) {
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

  /* Greedy, deterministic coupon for one tier. */
  function buildTier(tierKey, matches, oddsByEvent, opts) {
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
    const priced = (matches || []).filter(m => oddsByEvent && oddsByEvent[String(m.id)] && (oddsByEvent[String(m.id)].lines || []).length);
    const used = new Set();
    const coupons = {};
    for (const key of ORDER) {
      const c = buildTier(key, priced, oddsByEvent, { excluded: opts.excluded, usedMatches: used, allMatches: !!opts.allMatches });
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
      low: tr ? 'Modele göre en olası sonuçlar' : 'The most likely outcomes by the model',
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
    lines.push(tr ? 'Oranlar piyasa ortalamasıdır.' : 'Average market odds.');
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
    lines.push('', tr ? 'Oranlar piyasa ortalamasıdır.' : 'Average market odds.');
    lines.push(tr ? 'Bu içerik istatistiksel analizdir, bahis tavsiyesi değildir. +18' : 'Statistical analysis, not betting advice. 18+');
    lines.push('', tr ? '#futbol #maçanalizi #next90sim' : '#football #matchanalysis #next90sim');
    return lines.join('\n');
  }

  /* True when the coupon's matches are on different Istanbul calendar days. */
  function spansDays(coupon) {
    if (!coupon) return false;
    const days = new Set(coupon.legs.map(l => new Date(new Date(l.match.kickoff).getTime() + 3 * 3600000).toISOString().slice(0, 10)));
    return days.size > 1;
  }

  return { spansDays, TIERS, ORDER, selections, build, buildTier, label, shortLabel, reason, tierName, tierNote, caption, fairProbabilities, modelProbability };
});
