const assert=require('node:assert/strict'),M=global.SekmeMatch=require('../assets/match'),P=require('../assets/predict-engine'),V=require('../assets/predict-video');
require('../assets/predict-replay-runtime');
const lineups=require('./fixtures/lineup-turkey-belgium-202611.json');
for(const decider of ['penalties','extra-time']){
 const replay={fixture:{id:'test',date:'2026-11-12',competitionId:'uel',videoTie:{prior:[0,0],decider,maxChanges:6,history:[[],[]],players:{}}},seed:2356,targetScore:[1,1],expectedGoals:{home:1.6,away:1.2},animationProfile:'expanded-v2'};
 const s=Next90ReplayRuntime.build(replay,M.teams,lineups);
 assert.deepEqual(P.scoreAt(s,s.endMinute),[1,1]);
 assert.equal(s.post.extraTime,decider==='extra-time');
 if(decider==='penalties')assert(s.post.shootout.length>=6);
 assert(s.post.shootout.every(k=>k.player));
 const m={home:'A',away:'B',id:'test',league:{name:'UEFA Europa League'}};
 s.momentum=P.predictionMomentum(m,replay.expectedGoals,s);
 const p=P.predict(m,null,s);
 const v=V.createShow({preds:[p],layout:'single'});
 const many=V.createShow({preds:[p,p],layout:'multiple'});
 assert(many.duration>V.createShow({preds:[{...p,story:{...s,post:null}}]}).duration);
 const printed=[],ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*10}),fillText:s=>printed.push(s)},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))});
 many.draw(ctx,many.duration);
 assert(!printed.some(x=>/NaN|undefined|null/.test(x)));
 v.draw(ctx,v.duration);
 if(decider==='penalties'){
   v.draw(ctx,v.cues.find(c=>c.kind==='whistleRestart'&&c.t>v.sections.halfTime[1]+10).t+.1);
   assert(printed.includes(s.post.shootout[0].player));
 }
 console.log(decider,s.post.events.map(e=>e.type),s.post.goals.length,s.post.shootout.length,v.duration,many.duration);
}
