'use strict';
const assert = require('node:assert/strict');
const stock = require('../assets/mocap-gaits.js');
const catalog = require('../assets/catalog.js');

const gait = structuredClone(stock.gaits.run);
gait.curves.lswing = gait.curves.lswing.map(x => x * .8);
globalThis.Next90PrivateMotion = process.env.NEXT90_MOCAP_PROFILE
  ? require(process.env.NEXT90_MOCAP_PROFILE)
  : { schema: 1, samples: stock.samples, gaits: { run: gait }, jumpBalance: {
      lean: Array(17).fill(.12), arms: Array(17).fill(.65),
    }};
const motion = require('../assets/athlete-motion.js');
const roster = catalog.pair('Fenerbahçe', 'Liverpool');
const actor = require('../assets/scene.js').createPlayer(0, 5, false, roster, { id: 'profile-test', name: 'Test' });
assert(motion.privateProfile);
const root = actor.root.position.clone();
const ball = { x: .7, y: .11, z: 1.1 };
const snapshot = { ...ball };
const state = { time: 1, ball };
motion.apply(actor, { speed: 3, heading: 0, vx: 0, vz: 3, gait: 1.7, gaitSteps: 1.1 }, state);
assert.equal(actor.root.userData.athleteMotion.capture, 'lafan1');
motion.apply(actor, { speed: 1.15, heading: 0, vx: 1.15, vz: 0, gait: 2.4, gaitSteps: 1.8 }, state);
assert.equal(actor.root.userData.athleteMotion.capture, null);
assert.equal(actor.root.userData.athleteMotion.mode, 'shuffle');

for (const pose of [{ kicking: true, kickPhase: .43 }, { headingBall: true, headingAge: .03 }, { fvMove: 'volley', fvMovePhase: .55 }, { rodAngle: 1.3 }]) {
  const leg = actor.legs[0].hip.quaternion.clone();
  motion.capturedBalance(actor, pose, state);
  assert.equal(actor.root.userData.captureBalance.source, 'lafan1');
  assert(Number.isFinite(actor.arms[0].shoulder.rotation.z));
  assert(leg.equals(actor.legs[0].hip.quaternion));
}
motion.capturedBalance(actor, { keeper: true, dive: 1, kicking: true, kickPhase: .4 }, state);
assert.equal(actor.root.userData.captureBalance, undefined);
assert(root.equals(actor.root.position));
assert.deepEqual(ball, snapshot);
console.log(JSON.stringify({ pass: true, runProfile: true, stableShuffle: true, upperBodyOnly: true, contactAndRootUnchanged: true }));
