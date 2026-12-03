'use strict';
const assert = require('node:assert/strict');
const A = require('../assets/ball-aero');
const I = require('../assets/football-intelligence');
const Intent = require('../assets/football-intent');
const Physics = require('../assets/football-physics');

const p = { x: 42, z: 0, vx: 5, vz: 0, heading: Math.PI / 2, team: 0, active: true };
const goal = { x: 52.5, z: 0, nx: 1, nz: 0, width: 7.32 };
const beatenKeeper = { x: 40, z: 0, team: 1, keeper: true, active: true };
const chance = I.finishingOpportunity(p, goal, [beatenKeeper]);
assert(chance.clear && chance.empty);
assert.equal(chance.target.z, 0);
assert.equal(I.arenaDecision(p, goal, [p, beatenKeeper], () => 0, () => .95, { layout: { count: 2 } }).kind, 'shot');
assert(!I.finishingOpportunity(p, goal, [{ x: 42.8, z: 0, active: true }, beatenKeeper]).clear);
assert(!I.finishingOpportunity(p, goal, [{ ...beatenKeeper, x: 52 }]).empty);

const skill = { control: .8 };
const ball = { x: 42.3, y: .11, z: -.22 };
const space = Intent.control(p, ball, skill, [], 1, 13);
const crowded = Intent.control(p, ball, skill, [{ x: 42.8, z: 0 }], 1, 13);
assert.equal(space.foot, 'left');
assert.equal(Intent.contactFoot(p, { ...ball, z: .22 }), 'right');
assert(Math.hypot(crowded.offset.x, crowded.offset.z) < Math.hypot(space.offset.x, space.offset.z));
assert(Intent.control(p, ball, skill, [], 1, 19).duration > Intent.control(p, ball, skill, [], 1, 5).duration);

assert.equal(Intent.aerialContact(p, { ...ball, y: 1.84 }, -2), 'header');
assert.equal(Intent.aerialContact(p, { ...ball, y: 1.84 }, 3), null);
assert.equal(Intent.aerialContact(p, { ...ball, y: 2.22 }, -2), null);
assert.equal(Intent.aerialContact(p, { ...ball, y: 1.03 }, -2), 'volley');

const initial = { x: 0, y: .13, z: 0 };
function bounce(surface, spin) {
  const b = A.state(initial, { x: 9, y: -4, z: 0 }, { x: spin, z: 0 }, { surface, groundSpin: true });
  assert.equal(A.step(b, 1/120)?.type, 'ground');
  return b;
}
assert.equal(bounce(A.SURFACES.rain, 0).surface, A.SURFACES.rain);
assert(bounce('rain', 0).vy < bounce('clear', 0).vy);
assert(bounce('clear', 16).vz > 0 && bounce('clear', -16).vz < 0);
const roll = surface => Physics.advance({ x: 0, y: .11, z: 0, vx: 9, vy: 0, vz: 0, surface }).vx;
assert(roll('rain') > roll('clear') && roll('clear') > roll('snow'));
console.log(JSON.stringify({ pass: true, clearGoal: true, pressuredTouch: true, contactFoot: true, spinAndWeather: true }));
