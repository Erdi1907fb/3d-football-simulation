// Compare the compact studio replay to a full 3D build, including the shootout.
const assert=require('node:assert/strict');
const M=require('../assets/match'),lineups=require('./fixtures/lineup-turkey-belgium-202611.json');
require('../assets/predict-replay-runtime');
const R=global.Next90ReplayRuntime;
const replay={fixture:{id:'test',date:'2026-11-12',competitionId:'en.1',videoTie:{prior:[0,0],decider:'penalties',history:[[],[]],players:{}}},seed:2356,targetScore:[1,1],expectedGoals:{home:1.6,away:1.2},animationProfile:'expanded-v2'};
assert(R.needsFeet(replay));
assert(!R.needsFeet({...replay,targetScore:[3,0]}));
assert(!R.dependencies.some(d=>d.includes('preferred-foot')));
global.SekmeMatch={...M,create(seed,options){
 const m=M.create(seed,options);
 const chances=(m.regulation||m).chances;
 assert(chances.length>1&&chances.slice(0,-1).every(c=>!c.frames));
 return m;
}};
const compact=R.build(replay,M.teams,lineups);
assert(compact.post.shootout);
global.SekmeMatch={...M,create:(seed,options)=>M.create(seed,{...options,summaryOnly:false})};
assert.deepEqual(compact,R.build(replay,M.teams,lineups));
console.log('Compact and 3D stories identical including penalties');
