// V317 (11v11): counters after a turnover, throw-in openings (short / medium / long, hands over the head), set-piece
// referee spot, run-ups and shots carried through the ball, half-volley pose, no repeated goal build-up in a match.
// Presentation only: every published score is unchanged (match.js enforces the score invariant itself).
const A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), M = require(root + '/assets/match.js'), E = require(root + '/assets/competition-engine.js'), R = require(root + '/assets/club-rosters-v75.json');
const en = ['432', '436'].map(id => E.entry(R, id));
const throwKinds = {}, losses = {}, counterResults = {};
let openings = 0, counters = 0, throws = 0, repeats = 0, shots = 0, stops = 0, pen = null, fk = null;
for (let seed = 11; seed < 19; seed++) {
  const S = seed * 7717, m = M.create(S, { ...E.analysePair(...en, S), mode: 'official' });
  const seen = new Set();
  for (const c of m.chances) {
    if (c.result === 'goal' && !['penalty', 'freeKick', 'corner'].includes(c.pattern)) { if (seen.has(c.pattern)) repeats++; seen.add(c.pattern); }
    const o = c.opening;
    if (o?.procedural) {
      openings++;
      const f = o.frames.find(x => x.throwIn);
      if (f) {
        throws++; throwKinds[f.throwIn.kind] = (throwKinds[f.throwIn.kind] || 0) + 1;
        const held = o.frames.filter(x => x.throwIn && x.throwIn.at == null);
        A(held.every(x => x.ball.y > 1.9 && Math.abs(x.ball.z) <= 33.9 + 1e-9), 'ball held over the head, just inside the line');
        A(o.frames.every(x => !(x.kick && x.kick.id === f.throwIn.actor && x.throwIn)), 'a throw is never drawn as a kick');
        A(o.events.some(e => e.type === 'throwIn'), 'throw-in event (TAÇ banner)');
      }
      if (o.initialTeam !== c.team) { counters++; const r = o.actions.find(a => a.type === 'recovery'); losses[r?.cause] = (losses[r?.cause] || 0) + 1; counterResults[c.result] = (counterResults[c.result] || 0) + 1; }
    }
    if (c.pattern === 'penalty' && !pen) pen = { m, c };
    if (c.pattern === 'freeKick' && !fk) fk = { m, c };
    // Shooter keeps running through an open-play strike.
    if (shots < 18 && !['penalty', 'freeKick', 'corner'].includes(c.pattern) && !c.aerial) {
      const id = c.team * 11 + (c.finisher ?? 9); let kt = null;
      for (let t = c.start + 2; t < c.start + (c.length || 20); t += .05) { const s = m.sample(t); if (s.players?.[id]?.kicking && s.phase === 'playing') { kt = t; break; } }
      if (kt != null) { shots++; const v0 = m.sample(kt + .2).players[id].speed, v4 = m.sample(kt + .6).players[id].speed; if (v0 > 2.5 && v4 < .8) stops++; }
    }
  }
}
A.equal(repeats, 0, 'no two goals of a match share a build-up');
A(throws >= 4 && Object.keys(throwKinds).length >= 2, 'throw-in openings ' + JSON.stringify(throwKinds));
A(counters >= 6, 'counters after a turnover ' + JSON.stringify(losses));
A(Object.keys(counterResults).length >= 2, 'counters end in varied results ' + JSON.stringify(counterResults));
A(shots >= 10 && stops === 0, `no dead stop after a strike (${stops}/${shots})`);

// Set pieces: the referee stands still, side-on, at his spot when the ball is struck; the taker reaches it running.
for (const x of [pen, fk].filter(Boolean)) {
  const { m, c } = x; let kick = null;
  for (let t = c.start; t < c.start + c.length; t += .05) { const s = m.sample(t); if (s.phase === 'playing' && Math.hypot(s.ball.x) > 0 && s.players[c.team * 11 + (c.finisher ?? 9)].kicking) { kick = t; break; } }
  A(kick != null, 'set-piece kick found');
  const s = m.sample(kick), ref = s.officials[0], b = s.ball, taker = m.sample(kick - .1).players[c.team * 11 + (c.finisher ?? 9)];
  A(ref.speed < .05 && ref.sideOn, c.pattern + ': referee still and side-on');
  const rd = Math.hypot(ref.x - b.x, ref.z - b.z);
  // V318: on a penalty the referee stands inside the box, diagonally behind the spot (not out on the box line).
  if (c.pattern === 'penalty') A(rd > 2.5 && rd < 6 && Math.abs(ref.x) > 36.2 && Math.abs(ref.x) < Math.abs(b.x) && Math.abs(ref.z - b.z) > 2.5, 'penalty: referee inside the box on the taker\'s diagonal ' + ref.x.toFixed(1) + ',' + ref.z.toFixed(1));
  else A(rd > 8, c.pattern + ': referee clear of the ball');
  A(taker.speed > 2.4, c.pattern + ': run-up through the ball ' + taker.speed.toFixed(2));
}

// Renderer: throw-in and half-volley poses.
const scene = fs.readFileSync(root + '/assets/scene.js', 'utf8');
A(/Number\.isFinite\(p\.throwIn\)/.test(scene) && /p\.finish==='halfVolley'/.test(scene), 'throw-in / half-volley poses');
A(/throwIn:v\.throwIn\?\.actor===i/.test(fs.readFileSync(root + '/assets/transition-play.js', 'utf8')), 'opening state carries the throw');

// Free 11v11: a ball over the touchline is thrown in with the hands.
const free = M.create(3, { simulationMode: 'free', freeSeconds: 150, presentationRevision: 107, animationProfile: 'expanded-v2' });
let freeThrow = false; for (let t = 0; t < free.duration && !freeThrow; t += .1) freeThrow = free.sample(t).players.some(p => Number.isFinite(p.throwIn));
const freeThrows = free.events.filter(e => e.type === 'throw_in').length;
A(!freeThrows || freeThrow, 'free play throw-in drawn with the hands');
console.log(JSON.stringify({ pass: true, openings, counters, losses, counterResults, throws, throwKinds, shots, freeThrows }));
