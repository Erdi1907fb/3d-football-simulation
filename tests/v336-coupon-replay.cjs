'use strict';
const assert = require('node:assert/strict');
const C = require('../assets/coupon-engine');
const R = require('../assets/coupon-results');
const V = require('../assets/coupon-video');

const match = { id: 1001, homeId: 31, awayId: 32, home: 'Aston Villa', away: 'Paris Saint Germain',
  kickoff: '2026-12-08T23:00:00+03:00', league: { id: 82, name: 'UEFA Şampiyonlar Ligi' } };
const selection = { st: 913, market: 'iddaa', marketName: 'İY İsabetli Şut',
  outcome: 'İY Paris Saint Germain 4+', odds: 2.16, p: .42678, key: 'match-one' };
const coupon = { tier: 'medium', source: 'iddaa', totalOdds: 2.16, hitChance: .42678, legs: [{ match, selection }] };
const options = { speed: 1.6, quality: '1440', audio: false, pace: 'short', legChance: true, couponChance: true };
const saved = R.unpack(JSON.stringify(R.pack([coupon], C, { lang: 'en', video: options })));
const replay = R.restore(saved.coupons[0], 0);
assert.deepEqual(saved.video, options);
assert.equal(replay.hitChance, coupon.hitChance);
assert.equal(replay.totalOdds, coupon.totalOdds);
assert.equal(replay.legs[0].selection.odds, 2.16);
assert.equal(replay.legs[0].selection.p, .42678);
assert.equal(replay.legs[0].selection.key, selection.key);
assert.equal(C.reason(replay.legs[0].selection, match, 'en'), C.reason(selection, match, 'en'));
assert.equal(C.leagueLabel(match.league, 'en'), 'UEFA Champions League');
assert.equal(C.leagueLabel({ name: 'UEFA Europa League' }, 'tr'), 'UEFA Avrupa Ligi');
assert.equal(C.label({ ...selection, st: 999 }, match, 'en'), '1st half Shots on target: 1st half Paris Saint Germain 4+');

const old = { format: 'next90-coupon', version: 1, lang: 'en', coupons: [{ tier: 'medium', totalOdds: 5.4, hitChance: .1815,
  legs: [ { match, pick: { st: 913, outcome: 'İY Paris Saint Germain 4+', odds: 2.16, p: .426, label: { en: 'İY Paris Saint Germain 4+ shots on target' } } },
    { match: { ...match, id: 1000, home: 'Villarreal' }, pick: { st: 101, line: 2.5, outcome: 'Üst', odds: 2.5, p: .426 } } ] }] };
const oldReplay = R.restore(R.unpack(old).coupons[0], 0);
assert.deepEqual(oldReplay.legs.map(l => l.match.id), [1001, 1000]);
assert.equal(oldReplay.totalOdds, 5.4);
assert.equal(C.label(oldReplay.legs[0].selection, match, 'en'), '1st half Paris Saint Germain 4+ shots on target');
assert.match(C.label(oldReplay.legs[0].selection, match, 'tr'), /^İY /);
assert.throws(() => R.unpack({ format: 'next90-coupon', coupons: [null] }), /bad-format/);
assert.throws(() => R.unpack({ ...old, coupons: [{ legs: [null] }] }), /bad-format/);
assert.equal(V.createShow({ coupons: [replay], lang: 'en', pace: 'short' }).duration,
  V.createShow({ coupons: [coupon], lang: 'en', pace: 'short' }).duration);
console.log(JSON.stringify({ pass: true, legacy: true, oddsAndChances: true, options, translatedPeriodAndLeague: true }));
