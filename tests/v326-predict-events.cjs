// V326: prediction timeline events (cards, second yellow, subs, goal kinds) and per-side Monte Carlo luck.
const assert = require('assert/strict'), path = require('path'), root = path.resolve(__dirname, '..');
const P = require(root + '/assets/predict-engine.js'), MC = require(root + '/assets/monte-carlo.js');
const iq = { style: { home: { firstHalfShare: 0.7, penaltyRate: 0.4, setPieceWeight: 0.3, scorers: [{ name: 'A. Striker', w: 0.6 }] }, away: { firstHalfShare: 0.3, penaltyRate: 0.05 } },
  home: { cards: { yellow: 2.6, red: 0.3 }, squad: { topScorers: [{ name: 'A. Striker', goals: 9 }] } }, away: { cards: { yellow: 2.1, red: 0.15 } }, model: { lambda: { home: 1.6, away: 1.1 } } };
const types = new Set(), kinds = new Set(); const scorers = new Set(); let second = 0, straight = 0, subs = 0, n = 0;
for (let i = 0; i < 300; i++) {
  const m = { id: 'v326-' + i, home: 'Ev', away: 'Dep' };
  const t = P.timeline(m, 2, 1, 1.6, 1.1, iq);
  assert.deepEqual(JSON.stringify(t), JSON.stringify(P.timeline(m, 2, 1, 1.6, 1.1, iq)), 'deterministic');
  assert.equal(t.goals.length, 3);
  for (const g of t.goals) { assert(g.min >= 1 && g.min <= 90); kinds.add(g.kind); if (g.side === 0 && g.scorer) scorers.add(g.scorer.name || g.scorer); }
  const reds = {};
  for (const e of t.events) {
    types.add(e.type); assert(e.min >= 1 && e.min <= 90, 'event minute'); assert(e.side === 'home' || e.side === 'away' || e.side === 0 || e.side === 1, 'side');
    if (e.type === 'second-yellow' || e.type === 'secondYellow') second++;
    if (e.type === 'red') straight++;
    if (e.type === 'sub') { subs++; assert(e.min >= 46, 'subs after the break'); }
    if (/red|second/i.test(e.type)) { reds[e.side] = (reds[e.side] || 0) + 1; assert(reds[e.side] <= 1, 'one red per side'); }
  }
  assert(Array.isArray(t.momentum) && t.momentum.length > 10 && t.momentum.every(Number.isFinite), 'momentum');
  n++;
}
assert(types.has('yellow') && subs > 0 && second + straight > 0, 'yellow, red and subs appear: ' + [...types]);
assert(scorers.size > 0, 'scorer drawn from iddaa top scorers');
assert(kinds.has('open') && kinds.has('penalty'), 'goal kinds ' + [...kinds]);
const sample = { match: { id:'single-v340', stats:{insight:iq} }, info: {lh:1.6,la:1.1},
  story: P.timeline({ id:'single-v340',home:'Ev',away:'Dep' }, 4, 1, 1.6, 1.1, iq) };
const numbers = P.singleStats(sample);
assert.deepEqual(numbers, P.singleStats(sample));
assert.equal(numbers.length,91);
assert.equal(numbers[90][0].expected,1.6);
assert.deepEqual(P.scoreAt(sample.story,90),[4,1]);
for (const [minute, sides] of numbers.entries()) {
  assert.equal(sides[0].possession+sides[1].possession,100);
  assert(sides.every((s,side)=>s.shots>=s.onTarget&&s.onTarget>=P.scoreAt(sample.story,minute)[side]));
}
assert(P.timeline({ id: 'x', home: 'a', away: 'b' }, 0, 0, 1, 1, null).goals.length === 0, 'no insight still works');
// Monte Carlo: options from the 11v11 payload, per-side luck stays deterministic.
assert.deepEqual(MC.options({ analysis: { iddaa: { volatility: { home: 0.12, away: 0.27 } } } }), { luckHome: 0.12, luckAway: 0.27 });
assert.deepEqual(MC.options({}), {});
const a = MC.run(1.5, 1.1, { runs: 20000, seed: 7, luckHome: 0.12, luckAway: 0.27 }), b = MC.run(1.5, 1.1, { runs: 20000, seed: 7, luckHome: 0.12, luckAway: 0.27 });
assert.deepEqual(JSON.stringify(a), JSON.stringify(b));
console.log('v326 predict events ok · runs', n, '· types', [...types].join(','), '· kinds', [...kinds].join(','), '· second yellow', second, '· straight red', straight, '· subs', subs);


// An official replay can score twice in the same stoppage minute. Both advances must be visible.
const V = require(root + '/assets/predict-video.js');
const stoppageStory = { endMinute:94, momentum:Array(95).fill(0), events:[],
  stats:Array(95).fill([{expected:0},{expected:0}]),
  goals:[{min:8, side:1},{min:94, tick:93.7,side:0},{min:94,tick:93.9,side:0}] };
assert.deepEqual(P.scoreAt(stoppageStory,90),[0,1]);
assert.deepEqual(P.scoreAt(stoppageStory,93.8),[1,1]);
assert.deepEqual(P.scoreAt(stoppageStory,94),[2,1]);
for (const layout of ['single','multi','mixed']) {
  const video=V.createShow({layout,preds:[{match:{home:'Ev',away:'Dep',league:{name:'UEFA Avrupa Ligi'}},story:stoppageStory}]});
  const goals=video.cues.filter(cue=>cue.kind==='goal');
  assert.deepEqual(video.addedTime,[0,4]);
  assert.deepEqual(goals.map(cue=>cue.side),[1,0,0]);
  assert(goals[1].t<goals[2].t && goals[2].t<video.sections.ft[0]);
}
