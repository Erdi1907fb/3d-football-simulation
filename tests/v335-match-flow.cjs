'use strict';
const assert=require('node:assert/strict');
const Match=require('../assets/match');
const Competition=require('../assets/competition-engine');
const Loose=require('../assets/loose-play');
const Subs=require('../assets/substitutions');
const registry=require('../assets/club-rosters-v75.json');

const ball={x:46,y:.11,z:2};
const striker={id:9,team:0,x:44,z:2,vx:0,vz:0};
const defender={id:13,team:1,x:46.35,z:2,vx:-2,vz:0};
assert.equal(Loose.firstTouch([striker,defender],ball,p=>p),defender);
assert.equal(Loose.firstTouch([striker,defender],{...ball,y:1.4},p=>p),null);
assert.equal(Loose.firstArrival([striker,defender],ball,{x:-2,z:0}),defender);
const cut={substitutions:[{minute:75},{minute:75}],substitutionStart:10,sequenceStart:18.4,start:23};
assert(Math.abs(Subs.at(cut,12.999).age-2.999)<1e-8);
assert.equal(Math.abs(Subs.at(cut,14.2).age)<1e-8,true);
assert.equal(Subs.at(cut,18.4),null);
assert.equal(Subs.at(cut,22),null);

const sides=['887','432'].map(id=>Competition.entry(registry,id));
const summaries=[];
for (const [seed,targetScore] of [[19,[0,1]],[81,[1,0]]]){
 const input=Competition.analysePair(...sides,seed);
 const match=Match.create(seed,{...input,fixture:{...input.fixture,date:'2026-12-08'},mode:'official',targetScore,presentationRevision:107});
 assert.deepEqual(match.sample(match.duration).score,targetScore);
 const changes=match.events.filter(e=>e.type==='substitution');
 assert(changes.length>0);
 for(const e of changes){
  for(const age of [.05,1.25,4.05]){
   const t=e.at+age,video=match.toVideoTime(t),clock=match.fromVideoTime(video),frame=match.sample(clock);
   assert(Math.abs(clock-t)<1e-6);
   assert.equal(frame.substitution?.incoming.id,e.inId);
   assert.deepEqual(frame.officials[3].board,{out:e.outNumber,in:e.inNumber});
   assert(frame.players[frame.substitution.team*11+frame.substitution.slot].substitutionHidden);
  }
 }
 for(const event of match.events.filter(e=>e.type==='throwIn')){
  assert.equal(match.sample(event.at+.02).minute,event.minute);
 }
 for(const chance of match.chances.filter(c=>c.followUpGoal&&c.physicalPlay)){
  assert(chance.resolution.contact<=2.65&&chance.resolution.kickAt<=3.3);
 }
 summaries.push({seed,targetScore,changes:changes.length,physical:match.chances.filter(c=>c.physicalPlay).length,throws:match.events.filter(e=>e.type==='throwIn').length,posts:match.events.filter(e=>e.type==='post').length});
}
console.log(JSON.stringify({pass:true,summaries}));
