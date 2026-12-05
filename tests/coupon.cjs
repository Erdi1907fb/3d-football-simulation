// V306 Günün Kuponu: engine (probabilities, tiers, determinism, wording) and video layout (safe area, timing).
const assert = require('assert');
const C = require('../assets/coupon-engine.js');
const V = require('../assets/coupon-video.js');
const fx = require('./fixtures/coupon-bsd-20261206.json');

// Rebuild the public shapes the PHP endpoint returns from the raw fixture.
const pct = v => (typeof v === 'number' ? v : null);
const matches = fx.predictions.results.filter(r => fx.odds[r.event.id]).map(r => {
  const m = r.markets;
  return {
    id: r.event.id, kickoff: r.event.event_date, league: { id: r.event.league_id, name: r.event.league_name }, siteLeague: true,
    home: r.event.home_team, away: r.event.away_team,
    prediction: {
      home: pct(m.match_result.prob_home), draw: pct(m.match_result.prob_draw), away: pct(m.match_result.prob_away),
      xgHome: m.expected_goals.home, xgAway: m.expected_goals.away,
      over15: m.over_under.prob_over_15, over25: m.over_under.prob_over_25, over35: m.over_under.prob_over_35,
      bttsYes: m.btts.prob_yes, score: m.score.most_likely,
      corners85: m.corners && m.corners.prob_over_85, corners95: m.corners && m.corners.prob_over_95, corners105: m.corners && m.corners.prob_over_105,
    },
  };
});
const odds = {};
for (const [id, d] of Object.entries(fx.odds)) odds[id] = { lines: d.results.filter(r => r.market !== 'over_under_05').map(r => ({ market: r.market, outcome: r.outcome, line: r.line, odds: Math.round(r.decimal_odds * 100) / 100 })) };
assert.strictEqual(matches.length, 8);

// Fair probabilities: margin removed per market group.
for (const id of Object.keys(odds)) {
  const fair = C.fairProbabilities(odds[id].lines);
  const g = k => Object.entries(fair).filter(([key]) => key.startsWith(k)).reduce((a, [, v]) => a + v, 0);
  assert(Math.abs(g('1x2|') - 1) < 0.02, '1x2 sums to 1');
  assert(Math.abs(g('double_chance|') - 2) < 0.03, 'double chance sums to 2');
  assert(Math.abs(g('btts|') - 1) < 0.02, 'btts sums to 1');
}

// Selections: model + market blend, one row per priced outcome.
let total = 0;
for (const m of matches) {
  const s = C.selections(m, odds[m.id]);
  total += s.length;
  for (const x of s) {
    assert(x.p > 0 && x.p < 1 && x.odds > 1, 'valid selection');
    assert(Math.abs(x.p - (x.pModel + x.pMarket) / 2) < 1e-9 || x.p === 0.01 || x.p === 0.99, 'blend');
    assert(Math.abs(x.edge - (x.p * x.odds - 1)) < 1e-9, 'edge');
  }
}
assert(total > 8 * 10, 'enough selections');

// Three tiers, ordered by risk.
const r = C.build(matches, odds);
const { low, medium, high } = r.coupons;
assert(low && medium && high, 'three coupons');
assert(low.hitChance > medium.hitChance && medium.hitChance > high.hitChance, 'hit chance decreases with risk');
assert(low.totalOdds < medium.totalOdds && medium.totalOdds < high.totalOdds, 'total odds increase with risk');
for (const c of [low, medium, high]) {
  const ids = c.legs.map(l => l.match.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'one pick per match');
  const prod = Math.round(c.legs.reduce((v, l) => v * l.selection.odds, 1) * 100) / 100;
  assert.strictEqual(c.totalOdds, prod, 'total odds is the product');
  const tier = C.TIERS[c.tier];
  for (const l of c.legs) assert(l.selection.p >= tier.minP && l.selection.odds >= tier.minOdds && l.selection.odds <= tier.maxOdds, 'tier limits ' + c.tier);
  assert(c.legs.length <= tier.maxLegs);
}
assert(low.hitChance > 0.4, 'low risk is the most likely coupon (' + low.hitChance.toFixed(2) + ')');

// Deterministic and independent of input order.
const r2 = C.build(matches.slice().reverse(), odds);
assert.deepStrictEqual(C.ORDER.map(k => r2.coupons[k].legs.map(l => l.selection.key)), C.ORDER.map(k => r.coupons[k].legs.map(l => l.selection.key)));

// Excluding a pick removes it and rebuilds.
const gone = low.legs[0].selection.key;
const r3 = C.build(matches, odds, { excluded: new Set([gone]) });
assert(!C.ORDER.some(k => r3.coupons[k] && r3.coupons[k].legs.some(l => l.selection.key === gone)), 'excluded pick gone');

// One match: single-pick coupons, never two legs from the same match.
const one = C.build(matches.slice(0, 1), odds);
for (const k of C.ORDER) if (one.coupons[k]) assert.strictEqual(one.coupons[k].legs.length, 1);
// No odds: nothing.
assert.deepStrictEqual(Object.values(C.build(matches, {}).coupons), [null, null, null]);

// Wording: both languages, no certainty words, no bookmaker names.
const banned = /kesin kazan|banko|garanti|guarantee|sure win|lock\b|bet365|1xbet|iddaa|misli|nesine|bilyoner/i;
for (const lang of ['tr', 'en']) {
  for (const k of C.ORDER) {
    const c = r.coupons[k];
    const cap = C.caption(c, lang, { asOf: '04.12.2026 14:00', dateLabel: 'x', time: () => '20:00' });
    assert(!banned.test(cap), 'caption wording ' + lang);
    assert(lang === 'tr' ? /bahis tavsiyesi değildir/.test(cap) && /\+18/.test(cap) : /not betting advice/.test(cap) && /18\+/.test(cap), 'disclaimer ' + lang);
    for (const l of c.legs) {
      const t = C.label(l.selection, l.match, lang) + ' ' + C.reason(l.selection, l.match, lang);
      assert(t.length > 8 && !banned.test(t) && !/undefined|NaN|null/.test(t), 'text ' + t);
    }
  }
}
// Most likely score never contradicts the pick.
const draw = { id: 1, home: 'A', away: 'B', prediction: { home: 40, draw: 30, away: 30, score: '1-1', xgHome: 1.2, xgAway: 1 } };
assert(!/1-1/.test(C.reason({ market: 'double_chance', outcome: '12', pModel: .7, pMarket: .7, p: .7 }, draw, 'tr')));
assert(/1-1/.test(C.reason({ market: 'double_chance', outcome: '1X', pModel: .7, pMarket: .7, p: .7 }, draw, 'tr')));
assert(/en fazla 3 gol/.test(C.reason({ market: 'over_under_35', outcome: 'under', pModel: .6, pMarket: .6, p: .6 }, draw, 'tr')));

// Video: timing and safe-area layout with a recording context.
function mockCtx() {
  let size = 20, align = 'left', tx = 0;
  const texts = [], stack = [];
  const g = { addColorStop() {} };
  const ctx = {
    canvas: { width: 1080, height: 1920 }, texts,
    set font(f) { size = Number(/(\d+)px/.exec(f)[1]); }, get font() { return size + 'px'; },
    set textAlign(a) { align = a; }, get textAlign() { return align; },
    measureText: t => ({ width: String(t).length * size * 0.56 }),
    fillText(t, x) { const w = String(t).length * size * 0.56; const x0 = tx + (align === 'center' ? x - w / 2 : align === 'right' ? x - w : x); texts.push({ t: String(t), x0, x1: x0 + w }); },
    // Translation is tracked (rotation/scale are small and ignored) so text placed inside a moved group is measured.
    translate(x) { tx += x; }, save() { stack.push(tx); }, restore() { tx = stack.length ? stack.pop() : 0; }, setTransform() { tx = 0; },
    createLinearGradient: () => g, createRadialGradient: () => g,
  };
  for (const k of ['fillRect', 'beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'closePath', 'fill', 'stroke', 'arc', 'drawImage', 'rotate', 'scale']) ctx[k] = () => {};
  return ctx;
}
for (const lang of ['tr', 'en']) for (const k of C.ORDER) {
  const v = V.create({ coupon: r.coupons[k], lang, dateLabel: '6 Aralık Pazar', asOfLabel: '04.12.2026 14:00', timeOf: () => '20:00 TSİ' });
  const T = V.timing;
  assert(Math.abs(v.duration - (T.T_INTRO + r.coupons[k].legs.length * T.T_LEG + T.T_SUMMARY + T.T_OUTRO)) < 1e-9);
  assert(v.duration >= 15 && v.duration <= 50, 'reels length');
  for (let t = 0; t <= v.duration; t += 0.25) {
    const ctx = mockCtx();
    v.draw(ctx, t);
    for (const x of ctx.texts) {
      assert(!/undefined|NaN/.test(x.t), 'text value at ' + t + ': ' + x.t);
      // Allow the slide-in/out (translated) leg cards; static text must stay in the safe band.
      const inLeg = t >= v.sections.legs[0] && t < v.sections.legs[1];
      if (!inLeg) assert(x.x0 >= V.SAFE.x0 - 1 && x.x1 <= V.SAFE.x1 + 1, 'safe area ' + lang + ' ' + k + ' t=' + t + ' "' + x.t + '" ' + x.x0.toFixed(0) + '–' + x.x1.toFixed(0));
    }
  }
  // At rest (middle of each leg card) the card text is inside the safe band too.
  for (let i = 0; i < r.coupons[k].legs.length; i++) {
    const ctx = mockCtx();
    v.draw(ctx, v.sections.legs[0] + i * T.T_LEG + 2.5);
    for (const x of ctx.texts) assert(x.x0 >= V.SAFE.x0 - 1 && x.x1 <= V.SAFE.x1 + 1, 'leg safe area "' + x.t + '"');
  }
}
// Multi-day selection: every selected match goes into every coupon; the video/caption switch to the weekly title.
{
  const ms = matches.slice(0, 8);
  const all = C.build(ms, odds, { allMatches: true });
  const pricedIds = ms.filter(m => odds[String(m.id)] && odds[String(m.id)].lines.length).map(m => m.id).sort();
  for (const k of C.ORDER) {
    const c = all.coupons[k];
    assert(c, 'allMatches coupon ' + k);
    assert.deepStrictEqual(c.legs.map(l => l.match.id).sort(), pricedIds, 'every priced match in ' + k);
    for (const l of c.legs) assert(l.selection.p >= 0.2 && l.selection.odds >= 1.1, 'sane pick');
  }
  assert(!C.spansDays(all.coupons.low) || new Set(ms.map(m => m.kickoff.slice(0, 10))).size > 1);
  const shifted = ms.map((m, i) => i % 2 ? Object.assign({}, m, { kickoff: new Date(Date.parse(m.kickoff) + 86400000 * 2).toISOString() }) : m);
  const shiftedOdds = odds;
  const multi = C.build(shifted, shiftedOdds, { allMatches: true });
  assert(C.spansDays(multi.coupons.medium), 'spansDays');
  const cap = C.caption(multi.coupons.medium, 'tr', { dateLabel: '6 – 8 Aralık', asOf: 'x', time: () => '20:00 TSİ' });
  assert(/Haftanın maç analizi/.test(cap), 'weekly caption title');
  const v = V.create({ coupon: multi.coupons.medium, lang: 'tr', dateLabel: '6 – 8 Aralık', asOfLabel: 'x', timeOf: () => 'Paz 6 Ara 20:00 TSİ' });
  const ctx = mockCtx(); v.draw(ctx, 1.6);
  assert(ctx.texts.some(x => /6 – 8 Aralık · \d+ maç/.test(x.t)), 'V308 hook note on the first match card names the date range');
  for (let t = 0; t <= v.duration; t += 0.5) { const c2 = mockCtx(); v.draw(c2, t); const inLeg = t >= v.sections.legs[0] && t < v.sections.legs[1]; if (!inLeg) for (const x of c2.texts) assert(x.x0 >= V.SAFE.x0 - 1 && x.x1 <= V.SAFE.x1 + 1, 'multi safe "' + x.t + '"'); }
}
// Video composition: any subset/order of the three coupons in one video, length presets, no "as of" timestamp anywhere.
{
  const T = V.timing;
  const order = [['low'], ['high'], ['high', 'medium'], ['low', 'medium', 'high'], ['high', 'medium', 'low']];
  for (const lang of ['tr', 'en']) for (const tiers of order) for (const pace of ['short', 'normal', 'long']) {
    const coupons = tiers.map(k => r.coupons[k]);
    const v = V.createShow({ coupons, lang, pace, dateLabel: '6 Aralık Pazar', asOfLabel: '04.12.2026 14:00', timeOf: () => '20:00 TSİ' });
    const P = V.PACE[pace];
    const body = c => T.T_TIER + c.legs.length * T.T_LEG * P.leg + T.T_SUMMARY * P.summary;
    const want = coupons.length === 1 ? T.T_INTRO + coupons[0].legs.length * T.T_LEG * P.leg + T.T_SUMMARY * P.summary + T.T_OUTRO
      : T.T_INTRO + coupons.reduce((s, c) => s + body(c), 0) + T.T_COMPARE + T.T_OUTRO;
    assert(Math.abs(v.duration - want) < 1e-9, 'duration ' + tiers + ' ' + pace);
    const seen = new Set();
    for (let t = 0; t <= v.duration; t += 0.2) {
      const ctx = mockCtx(); v.draw(ctx, t);
      for (const x of ctx.texts) {
        seen.add(x.t);
        assert(!/undefined|NaN|itibarıyla|as of|14:00/.test(x.t), 'text "' + x.t + '"');
        const inLeg = ctx.texts.some(y => / \/ \d+$/.test(y.t) && /^\d+ \/ \d+$/.test(y.t));
        if (!inLeg) assert(x.x0 >= V.SAFE.x0 - 1 && x.x1 <= V.SAFE.x1 + 1, 'show safe area ' + tiers + ' "' + x.t + '"');
      }
    }
    for (const k of tiers) assert([...seen].some(x => x === C.tierName(k, lang).toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR')), 'tier shown ' + k);
    if (tiers.length > 1) assert(seen.has(lang === 'tr' ? 'KARŞILAŞTIRMA' : 'COMPARISON'), 'comparison slide');
    // Soundtrack cues: inside the video, ordered per kind, one card cue per leg (+ summary), tier timeline starts at 0.
    const KINDS = new Set(['intro', 'tier', 'pill', 'card', 'odds', 'prob', 'tick', 'count', 'chime', 'outro']);
    assert(v.cues.length && v.cues.every(c => KINDS.has(c.kind) && c.t >= 0 && c.t < v.duration && (c.until == null || c.until <= v.duration)), 'cues in range ' + tiers);
    assert(v.cues.filter(c => c.kind === 'odds').length === coupons.reduce((s, c) => s + c.legs.length, 0), 'odds cue per leg ' + tiers);
    assert(v.cues.filter(c => c.kind === 'outro').length === 1 && v.cues.filter(c => c.kind === 'intro').length === 1, 'intro/outro cue ' + tiers);
    assert(v.tiers[0].t === 0 && v.tiers.every((x, i) => i === 0 || x.t >= v.tiers[i - 1].t), 'tier timeline ' + tiers);
  }
  const cap = C.caption([r.coupons.high, r.coupons.low], 'tr', { dateLabel: 'x', asOf: '04.12.2026 14:00', time: () => '20:00 TSİ' });
  assert(/Yüksek Risk \/ Düşük Risk/.test(cap) && cap.indexOf('YÜKSEK RİSK') >= 0 && cap.indexOf('YÜKSEK') < cap.indexOf('DÜŞÜK RİSK'), 'multi caption order');
  assert(!/itibarıyla|14:00/.test(cap) && !/itibarıyla/.test(C.caption(r.coupons.low, 'tr', { asOf: '04.12.2026 14:00' })), 'no as-of in captions');
  assert(V.createShow({ coupons: [], lang: 'tr' }) === null);
}
// V307 iddaa source: real markets, margin-free chances, family spread, MBS, labels in both languages, video text.
{
  const api = require('./fixtures/coupon-iddaa-api-20261205.json');
  const ms = api.day.matches, ev = api.odds.events;
  assert(ms.length === 6 && Object.keys(ev).length === 6, 'iddaa fixture');
  const sels = C.iddaaSelections(ms[0], ev[String(ms[0].id)]);
  assert(sels.length > 150, 'many priced outcomes per match (' + sels.length + ')');
  const fams = new Set(sels.map(s => s.family));
  for (const f of ['result', 'goals', 'btts', 'half', 'score', 'player', 'corners']) assert(fams.has(f), 'family ' + f);
  // Exclusive markets: chances of one market add up to 1 (double chance: 2) after the margin is removed.
  for (const st of [1, 101, 86, 92]) {
    const g = {}; for (const s of sels.filter(x => x.st === st)) (g[s.line] = g[s.line] || []).push(s);
    for (const list of Object.values(g).filter(l => l.length > 1)) { const sum = list.reduce((a, s) => a + s.p, 0); assert(Math.abs(sum - (st === 92 ? 2 : 1)) < 0.03, 'fair sum st ' + st + ' = ' + sum.toFixed(3)); }
  }
  for (const s of sels) { assert(s.p > 0 && s.p < 1 && s.p < 1 / s.odds + 0.02, 'chance below the raw price ' + s.key); assert(s.pModel === null && Math.abs(s.edge - (s.p * s.odds - 1)) < 1e-9, 'no statistics: iddaa price only'); }
  // V308: every match in every coupon, one pick each; low risk reaches total odds 2.00; totals rise with the risk.
  const checkTiers = (r2, n, tag) => {
    let prev = 1;
    for (const k of C.ORDER) {
      const c = r2.coupons[k];
      assert(c && c.source === 'iddaa' && c.legs.length === n, tag + ' every match in ' + k);
      assert.strictEqual(new Set(c.legs.map(l => l.match.id)).size, n, tag + ' one pick per match ' + k);
      const T = C.IDD_TIERS[k], famCount = {};
      for (const l of c.legs) {
        const s = l.selection;
        assert(s.mbs <= c.legs.length, 'MBS respected ' + s.key);
        famCount[s.family] = (famCount[s.family] || 0) + 1;
        for (const lang of ['tr', 'en']) {
          const lab = C.label(s, l.match, lang), sh = C.shortLabel(s, l.match, lang), why = C.reason(s, l.match, lang);
          assert(lab && sh && why && !/undefined|NaN|\{|null/.test(lab + sh + why), 'label ' + lang + ' ' + lab + ' / ' + sh + ' / ' + why);
        }
      }
      assert((famCount.score || 0) <= 1 && (famCount.player || 0) <= 2, k + ' score/player caps ' + JSON.stringify(famCount));
      if (k === 'low') for (const l of c.legs) assert(T.families.includes(l.selection.family), 'low uses plain markets ' + l.selection.family);
      assert(c.totalOdds >= T.target(n, prev) - 0.01 || !c.reachedTarget, tag + ' ' + k + ' reaches its target');
      assert(c.totalOdds > prev - 1e-9, tag + ' totals rise ' + k);
      prev = c.totalOdds;
    }
    if (n >= 2) assert(r2.coupons.low.totalOdds >= 2, tag + ' low total at least 2.00 (' + r2.coupons.low.totalOdds + ')');
    assert(r2.coupons.low.hitChance > r2.coupons.medium.hitChance && r2.coupons.medium.hitChance > r2.coupons.high.hitChance, tag + ' chance falls with risk');
  };
  const r2 = C.build(ms, ev, {});
  checkTiers(r2, ms.length, 'plain');
  for (const n of [2, 3, 5]) checkTiers(C.build(ms.slice(0, n), ev, {}), n, n + ' matches');
  // The low coupon is the likeliest way to reach 2.00: no single pick can be swapped for a likelier one and stay ≥ 2.00.
  {
    const low = r2.coupons.low;
    for (const [i, l] of low.legs.entries()) for (const s of C.iddaaSelections(l.match, ev[String(l.match.id)])) {
      if (!C.IDD_TIERS.low.families.includes(s.family) || s.odds < C.IDD_TIERS.low.legMin || s.odds > C.IDD_TIERS.low.legMax || s.mbs > low.legs.length || s.p < C.IDD_TIERS.low.minP) continue;
      if (s.p > l.selection.p + 1e-9 && low.totalOdds * s.odds / l.selection.odds >= 2 && low.legs.filter((x, j) => j !== i && x.selection.family === s.family).length === 0 && s.family === l.selection.family)
        assert.fail('likelier swap left on the table ' + s.key);
    }
  }
  // iddaa statistics (table, recent results, head-to-head) feed a second opinion; the chance blends 65/35.
  const stats = require('./fixtures/coupon-iddaa-stats-api-20261205.json');
  const sm = ms.map(m => Object.assign({}, m, { stats: stats[String(m.id)] }));
  const withStats = C.iddaaSelections(sm[0], ev[String(sm[0].id)]);
  const modelled = withStats.filter(s => s.pModel != null);
  assert(modelled.length > 40, 'statistics price the goal markets (' + modelled.length + ')');
  for (const s of modelled) assert(Math.abs(s.p - (0.65 * s.pMarket + 0.35 * s.pModel)) < 1e-9 || s.p === 0.001 || s.p === 0.97, 'blend ' + s.key);
  for (const st of [1, 89]) { const sum = modelled.filter(s => s.st === st).reduce((a, s) => a + s.pModel, 0); assert(Math.abs(sum - 1) < 0.01, 'analysis sums to 1 for st ' + st + ' (' + sum + ')'); }
  const rs = C.build(sm, ev, {});
  checkTiers(rs, sm.length, 'stats');
  const why = rs.coupons.low.legs.map(l => C.reason(l.selection, l.match, 'tr')).join(' ');
  assert(/analiz %\d+/.test(why) && /(Sıra|Son 5|Gol \(attı)/.test(why), 'reason quotes the iddaa statistics: ' + why);
  assert(!/BSD|xG|model/.test(why), 'no other provider named');
  // Every label of every outcome reads cleanly (no template leftovers) in both languages.
  for (const m of ms) for (const s of C.iddaaSelections(m, ev[String(m.id)])) for (const lang of ['tr', 'en']) assert(!/undefined|\{|NaN/.test(C.label(s, m, lang) + C.shortLabel(s, m, lang)), 'label ' + s.key);
  // Single match: single pick playable on its own (MBS 1).
  const one = C.build(ms.slice(0, 1), ev, {});
  for (const k of C.ORDER) if (one.coupons[k]) assert(one.coupons[k].legs.length === 1 && one.coupons[k].legs[0].selection.mbs === 1, 'single ' + k);
  // Captions and the video name the source.
  const cap2 = C.caption([r2.coupons.low, r2.coupons.high], 'tr', { dateLabel: 'x', time: () => '20:00 TSİ' });
  assert(/iddaa bülteninden/.test(cap2) && !/piyasa ortalaması/.test(cap2), 'iddaa caption');
  const v2 = V.createShow({ coupons: [rs.coupons.low, rs.coupons.medium, rs.coupons.high], lang: 'tr', dateLabel: '5 Aralık Cumartesi', timeOf: () => '20:00 TSİ' });
  const seen2 = new Set();
  for (let t = 0; t <= v2.duration; t += 0.2) { const ctx = mockCtx(); v2.draw(ctx, t); for (const x of ctx.texts) seen2.add(x.t); }
  assert(seen2.has('İDDAA ORANI') && [...seen2].some(x => /iddaa bülteninden/.test(x)), 'video names iddaa odds');
  // V308 video: no title slip — frame 0 is already the first match with the hook note; later coupons open with "Sıradaki";
  // the footer warning ends with "!"; the outro carries the brand name.
  { const c0 = mockCtx(); v2.draw(c0, 0.6); const t0 = c0.texts.map(x => x.t);
    assert(t0.includes('1 / ' + rs.coupons.low.legs.length) && t0.some(x => /^5 Aralık Cumartesi · \d+ maç, 3 kupon$/.test(x)) && t0.some(x => /^1\. kupon Düşük Risk · toplam oran /.test(x)), 'hook on the first frame: ' + t0.join(' | '));
    assert(!t0.some(x => /MAÇ ANALİZİ|KUPON ÖZETİ/.test(x)), 'no title slip'); }
  assert([...seen2].some(x => /^Sıradaki: Orta Risk$/.test(x)) && [...seen2].some(x => /^Aynı \d+ maç · toplam oran /.test(x)), 'next coupon hook');
  assert(seen2.has('+18 · İSTATİSTİKSEL ANALİZ · BAHİS TAVSİYESİ DEĞİLDİR!'), 'footer ends with !');
  assert(seen2.has('next90sim') && seen2.has('Sorumlu oyna.'), 'outro brand');
  assert(v2.cues[0].t === 0 && v2.cues[0].kind === 'intro' && v2.cues.filter(c => c.kind === 'pill').length === 0, 'music starts on the first match');
  // V312: legs follow the tick order (opts.order); the picks themselves do not change.
  { const order = sm.map(m => m.id).reverse(), ro = C.build(sm, ev, { order });
    for (const k of C.ORDER) {
      assert.deepStrictEqual(ro.coupons[k].legs.map(l => l.match.id), order, 'tick order ' + k);
      assert.deepStrictEqual(ro.coupons[k].legs.map(l => l.selection.key).sort(), rs.coupons[k].legs.map(l => l.selection.key).sort(), 'same picks ' + k);
      assert.strictEqual(ro.coupons[k].totalOdds, rs.coupons[k].totalOdds, 'same total ' + k);
    } }
  // V312 custom coupons: every bulletin market is offered (also ones the analysis never uses); no chance, no risk level.
  { const all = C.marketList(ms[0], ev[String(ms[0].id)]);
    assert.strictEqual(all.length, ev[String(ms[0].id)].markets.length, 'every market listed');
    assert(all.some(m => m.family === 'other') && all.some(m => m.st === 12) && all.some(m => m.st === 863), 'cards/odd-even, player and handicap markets');
    for (const mk of all) for (const o of mk.outcomes) for (const lang of ['tr', 'en']) assert(!/undefined|\{|NaN/.test(C.label(o.sel, ms[0], lang) + C.shortLabel(o.sel, ms[0], lang)), 'custom label ' + o.sel.key);
    const pickOf = (m, st, i) => { const L = C.marketList(m, ev[String(m.id)]), mk = L.find(x => x.st === st) || L[0]; return { match: m, selection: mk.outcomes[Math.min(i || 0, mk.outcomes.length - 1)].sel }; };
    const legs1 = [pickOf(ms[2], 101, 1), pickOf(ms[0], 658), pickOf(ms[1], 12)];
    const c1 = C.customCoupon(legs1, 1, ''), c2 = C.customCoupon([pickOf(ms[3], 863)], 2, 'Gece kuponu');
    assert(c1.custom && c1.tier === 'c1' && c1.hitChance === undefined, 'custom coupon carries no chance');
    assert.deepStrictEqual(c1.legs.map(l => l.match.id), [ms[2].id, ms[0].id, ms[1].id], 'custom keeps the user order');
    assert.strictEqual(c1.totalOdds, Math.round(legs1.reduce((v, l) => v * l.selection.odds, 1) * 100) / 100, 'custom total');
    assert.strictEqual(C.customName(c1, 'tr'), 'Kupon 1'); assert.strictEqual(C.customName(c1, 'en'), 'Coupon 1'); assert.strictEqual(C.customName(c2, 'tr'), 'Gece kuponu');
    assert.strictEqual(C.customCoupon([], 1, ''), null, 'empty custom coupon');
    const cap = C.caption([c1, c2], 'tr', { dateLabel: 'x', time: () => '20:00 TSİ' });
    assert(/Toplam oran: /.test(cap) && /GECE KUPONU/.test(cap) && !/ihtimal|Risk|analiz/i.test(cap), 'custom caption: ' + cap);
    const vc = V.createShow({ coupons: [c1, c2], lang: 'tr', dateLabel: '5 Aralık Cumartesi', timeOf: () => '20:00 TSİ' });
    const seen = new Set();
    for (let t = 0; t <= vc.duration; t += 0.2) { const ctx = mockCtx(); vc.draw(ctx, t); for (const x of ctx.texts) seen.add(x.t); }
    const txt = [...seen].join(' | ');
    assert(!/%|ihtimal|Risk|RİSK|analiz|ANALİZ/.test(txt), 'custom video shows no chance, risk or analysis: ' + txt);
    assert(seen.has('KUPONLARIM') && seen.has('TOPLAM ORAN') && seen.has(c1.totalOdds.toFixed(2)) && seen.has(c2.totalOdds.toFixed(2)), 'custom totals');
    assert([...seen].some(x => /^Sıradaki: Gece kuponu$/.test(x)) && seen.has('+18 · BAHİS TAVSİYESİ DEĞİLDİR!') && ![...seen].some(x => /Pazar:|kişisel/i.test(x)), 'custom hook and footer');
    assert(!vc.cues.some(c => c.kind === 'prob'), 'no chance cue');
    const ve = V.createShow({ coupons: [c1], lang: 'en', dateLabel: 'Saturday 5 December', timeOf: () => '20:00' });
    const seenE = new Set(); for (let t = 0; t <= ve.duration; t += 0.2) { const ctx = mockCtx(); ve.draw(ctx, t); for (const x of ctx.texts) seenE.add(x.t); }
    assert(!/%|hit chance|~|Risk|RISK|analysis|ANALYSIS/.test([...seenE].join('|')) && seenE.has('COUPON 1'), 'custom EN video: ' + [...seenE].join(' | ')); }
}
// V310: iddaa club names -> catalog crests. Every club of the six top flights resolves; reserves, women, other
// countries' namesakes and lower-tier namesakes never borrow a crest.
{
  const Cat = require('../assets/catalog.js'), Match = require('../assets/club-name-match.js');
  const fx = JSON.parse(require('fs').readFileSync(__dirname + '/fixtures/iddaa-club-names-20261205.json', 'utf8'));
  const miss = fx.topLeagues.filter(([n, l]) => { const t = Match.resolve(Cat, n, l); return !t || !t.logo; });
  assert(!miss.length, 'top-flight crests resolve: ' + JSON.stringify(miss));
  for (const [n, l, id] of fx.expected) { const t = Match.resolve(Cat, n, l); assert(t && t.id === id, n + ' -> ' + id + ' got ' + (t && t.id)); }
  for (const [n, l] of fx.mustNotMatch) assert(!Match.resolve(Cat, n, l), n + ' (' + l + ') must not borrow a crest');
  const ids = new Set(Cat.all.map(t => t.id));
  assert(Object.values(Match.EXONYMS).every(v => v === null || ids.has(v)), 'exonym ids exist');
  for (const t of Cat.all.filter(t => t.logo && !/Millî/.test(t.league))) assert(Match.resolve(Cat, t.name, null) === t, 'catalog name resolves to itself: ' + t.name);
}
console.log('coupon.cjs: OK · low ' + low.totalOdds + ' (~' + Math.round(low.hitChance * 100) + '%) · medium ' + medium.totalOdds + ' (~' + Math.round(medium.hitChance * 100) + '%) · high ' + high.totalOdds + ' (~' + Math.round(high.hitChance * 100) + '%)');
