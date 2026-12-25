'use strict';
// V320: per-risk-level match counts and options to hide the chance texts (video + caption).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const C = require('../assets/coupon-engine.js');

const api = require('./fixtures/coupon-iddaa-api-20261205.json'), stats = require('./fixtures/coupon-iddaa-stats-api-20261205.json');
const matches = api.day.matches.map(m => Object.assign({}, m, { stats: stats[String(m.id)] })), events = api.odds.events;
const order = matches.map(m => m.id).reverse();
const N = C.build(matches, events, {}).coupons.low.legs.length;
assert.ok(N >= 6, 'fixture has enough matches: ' + N);
const all = C.build(matches, events, { order });
const sized = C.build(matches, events, { order, counts: { low: 3, medium: 5, high: 0 } });
for (const k of C.ORDER) if (all.coupons[k]) assert.strictEqual(all.coupons[k].legs.length, N, k + ' uses every match by default');
if (sized.coupons.low) {
  assert.strictEqual(sized.coupons.low.legs.length, 3, 'low coupon has 3 matches');
  assert.deepStrictEqual(sized.coupons.low.legs.map(l => String(l.match.id)).sort(), order.slice(0, 3).map(String).sort(), 'first ticked matches go in');
}
if (sized.coupons.medium) assert.strictEqual(sized.coupons.medium.legs.length, 5, 'medium coupon has 5 matches');
if (sized.coupons.high) assert.strictEqual(sized.coupons.high.legs.length, N, 'blank count = every match');
assert.ok(sized.coupons.low || sized.coupons.medium, 'coupons are still built with counts');

// Caption can drop the hit chance.
const c = sized.coupons.low || sized.coupons.medium;
assert.ok(/ihtimal/.test(C.caption(c, 'tr', {})), 'caption shows the chance by default');
assert.ok(!/tutma ihtimali/i.test(C.caption(c, 'tr', { couponChance: false })), 'caption hides the hit chance');
assert.ok(!/hit chance/i.test(C.caption([sized.coupons.low, sized.coupons.medium].filter(Boolean), 'en', { couponChance: false })), 'multi caption hides the hit chance');

// UI + video wiring.
const html = fs.readFileSync(path.join(root, 'kupon.html'), 'utf8');
const ui = fs.readFileSync(path.join(root, 'assets/coupon-ui.js'), 'utf8');
const vid = fs.readFileSync(path.join(root, 'assets/coupon-video.js'), 'utf8');
for (const id of ['kpTierSets', 'kpTierList', 'kpLegChance', 'kpCouponChance']) assert.ok(html.includes('id="' + id + '"'), id + ' in page');
assert.ok(/sets: tierSets\(\)/.test(ui) && /function renderTierSets/.test(ui), 'per-coupon match lists passed to the engine');
// V322: explicit match list per coupon.
const ids = order.filter(id => events[String(id)]).map(String);
const per = C.build(matches, events, { order, sets: { low: ids.slice(0, 2), medium: ids.slice(1, 5), high: [] } });
assert.deepStrictEqual(per.coupons.low.legs.map(l => String(l.match.id)).sort(), ids.slice(0, 2).sort(), 'low uses its own matches');
assert.deepStrictEqual(per.coupons.medium.legs.map(l => String(l.match.id)).sort(), ids.slice(1, 5).sort(), 'medium uses its own matches');
assert.strictEqual(per.coupons.high, null, 'empty list leaves the coupon out');
assert.ok(/legChance: \$\('kpLegChance'\)\.checked, couponChance: \$\('kpCouponChance'\)\.checked/.test(ui), 'flags passed to the video');
assert.ok(/return Share\.socialCopy\(/.test(ui), 'the caption is the shared social text, which carries no chance at all');
assert.ok(/spec\.legChance !== false/.test(vid) && /spec\.couponChance !== false/.test(vid) && /spec\.couponChance === false/.test(vid), 'video honours the flags');
assert.ok(/if \(legChance\) wrap\(ctx, C\.reason/.test(vid) && /plain \? 870 : 1090/.test(vid), 'analysis text dropped and slip shortened with chances hidden');
console.log('v320 coupon options ok');
