// V318 car football: chosen final score, touch intent (shot / pass / cross / clear), steadier AI, and the studio ends a level match as a draw: no golden goal, no winners' celebration; a winner still
// gets the full-time celebration (donuts in front of their fans, drivers out of the cars).
const A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), C = require(root + '/assets/carball-engine.js'), P = require(root + '/assets/carball-presentation.js');
let draw = null, win = null;
for (let seed = 1; seed < 40 && (!draw || !win); seed++) {
  const c = C.create({ seed, perSide: 2, seconds: 60, allowDraw: true });
  if (c.score[0] === c.score[1] && !draw) draw = c; else if (c.score[0] !== c.score[1] && !win) win = c;
}
A(draw && win, 'found a draw and a win');
A.equal(draw.winner, null);
A(!draw.events.some(e => e.type === 'overtime' || e.type === 'celebrate'), 'draw: no golden goal, no celebration');
const ft = draw.events.find(e => e.type === 'fulltime');
A(ft && ft.draw && draw.duration - ft.at < 4, 'draw: ends shortly after the buzzer');
const tl = P.timeline(draw, { track: false });
A(tl.total < draw.duration + 60, 'timeline ends');
A(win.winner === (win.score[0] > win.score[1] ? 0 : 1) && win.events.some(e => e.type === 'celebrate'), 'a winner still celebrates');
A(/sides,allowDraw:true\}/.test(fs.readFileSync(root + '/assets/carball-ui.js', 'utf8')), 'studio allows draws');

// Chosen score: the studio's search lands exactly on it with goals spread over the match; out-of-reach totals refused.
for (const [sec, per, tg] of [[60, 2, [3, 1]], [60, 2, [0, 0]], [90, 3, [2, 2]], [60, 1, [1, 2]]]) {
  const c = C.scripted({ seed: 4242, perSide: per, seconds: sec }, tg);
  A(c, 'scripted ' + tg); A.deepEqual(c.score, tg);
  A(!c.events.some(e => e.type === 'overtime'));
  if (c.goals.length > 1) A(c.goals[c.goals.length - 1].clock - c.goals[0].clock > sec * .25, 'goals spread ' + c.goals.map(g => g.clock.toFixed(0)));
  A.equal(c.winner, tg[0] === tg[1] ? null : tg[0] > tg[1] ? 0 : 1);
}
A.equal(C.scripted({ seed: 1, perSide: 2, seconds: 60 }, [9, 9]), null, 'too many goals for a minute');
// Play: deliberate touches happen, cars do not swap chase/defend every few frames, no long backwards drives.
let intents = {}, flips = 0, play = 0, longRev = 0;
for (let seed = 1; seed <= 6; seed++) {
  const c = C.create({ seed, perSide: 2, seconds: 60, allowDraw: true, debug: true }), F = c.debugFrames, since = [], prev = [], run = [0, 0, 0, 0];
  for (const e of c.events) if (e.type === 'intent') intents[e.kind] = (intents[e.kind] || 0) + 1;
  for (let i = 0; i < F.length; i += 3) { if (F[i].phase !== 'play') continue; const t = i * c.dt; play += 3 * c.dt;
    F[i].plans.forEach((pk, k) => { const att = pk.endsWith(':attack'); if (prev[k] != null && prev[k] !== att) { if (t - since[k] < 1) flips++; since[k] = t; } prev[k] = att; });
    const f = c.frameAt(t), g = c.frameAt(t + .05); f.cars.forEach((car, k) => { const vx = g.cars[k].x - car.x, vz = g.cars[k].z - car.z; const back = Math.hypot(vx, vz) > .15 && car.onGround && (vx * Math.cos(car.yaw) + vz * Math.sin(car.yaw)) < 0; run[k] = back ? run[k] + 3 * c.dt : 0; if (run[k] > 1.5) longRev += 3 * c.dt; }); }
}
A(intents.shot > 20 && intents.clear > 10 && (intents.cross || 0) + (intents.pass || 0) > 2, 'deliberate touches ' + JSON.stringify(intents));
A(flips / play * 60 < 12, 'role flips per minute ' + (flips / play * 60).toFixed(1));
A(longRev / play * 60 < 8, 'long reversing per minute ' + (longRev / play * 60).toFixed(1));
const ui = fs.readFileSync(root + '/assets/carball-ui.js', 'utf8'), html = fs.readFileSync(root + '/carball.html', 'utf8');
A(/C\.scriptSearch\(base,target\)/.test(ui) && /id="cbScoreMode"/.test(html) && /id="cbGoals0"/.test(html), 'studio score picker');
console.log(JSON.stringify({ pass: true, draw: draw.score, win: win.score, intents }));
