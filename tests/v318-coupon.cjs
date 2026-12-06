// V318 coupons: re-analysis of the legs the user marks (new market, same level) and mixed coupons (analysis + own picks,
// priced, risk-rated, shown with chances in the video and the caption).
const A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), C = require(root + '/assets/coupon-engine.js'), V = require(root + '/assets/coupon-video.js');
const api = require('./fixtures/coupon-iddaa-api-20261205.json'), stats = require('./fixtures/coupon-iddaa-stats-api-20261205.json');
const ms = api.day.matches.map(m => Object.assign({}, m, { stats: stats[String(m.id)] })), ev = api.odds.events;
const r = C.build(ms, ev, {});
for (const t of C.ORDER) {
  const b = r.coupons[t], target = Math.max(b.target, b.totalOdds * 0.92);
  let c = b; const avoid = new Set(), sw = [b.legs[0].match.id, b.legs[2].match.id], seen = new Set(b.legs.filter(l => sw.includes(l.match.id)).map(l => l.selection.key));
  for (let k = 1; k <= 4; k++) {
    const n = C.reanalyse(c, sw, ms, ev, { avoid, seed: k, target });
    A.equal(n.legs.length, b.legs.length, t + ': every match keeps one pick');
    for (const l of n.legs) if (!sw.includes(l.match.id)) A.equal(l.selection.key, b.legs.find(x => x.match.id === l.match.id).selection.key, t + ': unmarked legs untouched');
    for (const l of n.legs.filter(l => sw.includes(l.match.id))) { A(!seen.has(l.selection.key), t + ': a turned-down pick is not offered again'); seen.add(l.selection.key); }
    A(n.totalOdds >= target - 0.01 && n.totalOdds <= target * 1.25, t + ': level kept ' + n.totalOdds + ' vs ' + target.toFixed(2));
    A.equal(n.tier, t); A(n.hitChance > 0 && n.hitChance < 1);
    for (const l of c.legs) if (sw.includes(l.match.id)) avoid.add(l.selection.key);
    c = n;
  }
  // All legs at once, and fixed picks re-applied after a rebuild.
  const all = C.reanalyse(b, ms.map(m => m.id), ms, ev, { seed: 7 });
  A(all.legs.every(l => l.selection.key !== b.legs.find(x => x.match.id === l.match.id).selection.key), t + ': all legs re-analysed');
  const picks = new Map(all.legs.map(l => [l.match.id, l.selection.key])), again = C.withPicks(b, picks, ms, ev, {});
  A.equal(again.totalOdds, all.totalOdds, t + ': withPicks restores the re-analysed coupon');
}
// Mixed coupon: priced like analysis picks, risk level from the total, title / caption / video carry it.
const own = C.marketList(ms[0], ev[String(ms[0].id)]).find(m => m.family === 'other' || m.family === 'player');
const legs = r.coupons.low.legs.slice(1).concat([{ match: ms[0], selection: C.priceSelection(ms[0], ev[String(ms[0].id)], own.outcomes[0].sel.key) }]);
const mx = C.mixCoupon(legs, 1, '');
A(mx && mx.mix && mx.legs.every(l => l.selection.p > 0 && l.selection.p < 1), 'mixed legs priced');
A.equal(mx.tier, C.riskLevel(mx.legs.length, mx.totalOdds));
A.equal(C.riskLevel(6, 2.2), 'low'); A.equal(C.riskLevel(6, 15), 'medium'); A.equal(C.riskLevel(6, 160), 'high');
A.equal(C.title(mx, 'tr'), C.tierName(mx.tier, 'tr'), 'no "Karma" label'); A(!/Karma|Mix/.test(C.caption([mx], 'tr', {}) + C.caption([mx], 'en', {})));
A(C.caption([mx], 'tr', {}).includes('ihtimali'));
const re = C.reanalyse(mx, [legs[0].match.id], ms, ev, { seed: 3, target: mx.totalOdds * 0.95 });
A(re.mix && re.legs.length === mx.legs.length && C.ORDER.includes(re.tier), 'mixed coupon re-analysed, risk recomputed');
const show = V.createShow({ coupons: [mx], coupon: mx, lang: 'tr', crests: {}, pace: 'short', dateLabel: 'x', timeOf: () => '' });
A(show.duration > 5 && show.cues.some(c => c.kind === 'prob'), 'mixed video shows chances');
// Page wiring.
const ui = fs.readFileSync(root + '/assets/coupon-ui.js', 'utf8'), html = fs.readFileSync(root + '/kupon.html', 'utf8');
A(/C\.reanalyse\(c, marks\[key\]/.test(ui) && /C\.withPicks\(base\.coupons\[k\]/.test(ui) && /mixMode\(\) \? mixCoupons\(\)/.test(ui));
// V319: a re-analysis (or any coupon change) drops an already exported MP4 and its Save link, so the old coupon can't be downloaded.
{ const i = ui.indexOf('function prepareVideo()'), body = ui.slice(i, i + 700); A(/URL\.revokeObjectURL\(url\)/.test(body) && /produced = null/.test(body) && /kpDownload'\)\.hidden = /.test(body) && /reanalyseTier[\s\S]*?rebuild\(\)/.test(ui), 'stale export cleared after re-analysis'); }
A(/id="kpMix"/.test(html) && /value="mix"/.test(html));
console.log(JSON.stringify({ pass: true, mix: { tier: mx.tier, total: mx.totalOdds } }));
