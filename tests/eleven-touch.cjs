'use strict';
const assert=require('node:assert/strict'),Motion=require('../assets/player-motion'),Match=require('../assets/match');
const runner={x:0,z:0,vx:0,vz:6,heading:0,id:7},anchor=Motion.ballAtFoot(runner);
const touch=(pressure,turn,w=1)=>Motion.runningTouch(runner,anchor,.64,pressure,turn,w);
assert.deepEqual(touch(0,0,0),anchor);
assert(touch(0,0).z>touch(1,0).z && touch(0,0).z>touch(0,3).z);
assert(touch(0,0).z<1);
// V383: the early delivery in seed 47 now stays low. Seed 19 has an aerial cross.
const m=Match.create(19),c=m.chances.find(c=>c.finish==='header');
assert(c);
const sample=t=>m.sample(c.start+c.pre+t);
const contact=sample(Match.SHOT);
const striker=contact.players.find(p=>p.headingBall);
assert(striker.jump>.25 && Math.abs(striker.headerAge)<1e-6);
assert(contact.players.some(p=>p.keeper&&p.setLoad>0));
assert(Math.abs(contact.ball.y-2.02)<.02);
let last=null,carried=0;
for(let i=0;i<=228;i++){
 const s=sample(i/60);
 assert(Number.isFinite(s.ball.x+s.ball.z+s.ball.y));
 if(last)assert(Math.hypot(s.ball.x-last.x,s.ball.z-last.z,s.ball.y-last.y)<1,'jump '+i);
 last=s.ball;
 carried+=s.players.filter(p=>Math.abs(p.carryBalance)>0).length;
}
assert(carried>0);
assert.deepEqual(sample(Match.SHOT).ball,contact.ball);
console.log({carried,contact:striker.jump});
