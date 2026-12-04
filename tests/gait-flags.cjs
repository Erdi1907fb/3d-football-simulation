// V303/V304: moving players never lose their gait to a pose flag (celebration run, missed, askPass, organize, float
// jump residue, keeper running); authored knee/belly/side slides stay authored; the celebration target is always on
// the scoring end.
'use strict';
const assert=require('node:assert/strict'),path=require('path'),root=path.resolve(__dirname,'..');
const AM=require(root+'/assets/athlete-motion.js'),S=require(root+'/assets/scene.js'),Cat=require(root+'/assets/catalog.js'),Cel=require(root+'/assets/celebration.js');
const teams=Cat.pair('Fenerbahçe','Liverpool'),a=S.createPlayer(0,5,false,teams,{id:'t',name:'T'}),k=S.createPlayer(0,0,false,teams,{id:'k',name:'K'});
const run=(actor,extra,state={})=>{const p={speed:4.2,heading:0,vx:0,vz:4.2,gait:12,...extra};AM.apply(actor,p,{time:1,...state});return actor.root.userData.athleteMotion?.mode||null;};
const cases={plainRun:run(a,{}),celebrationRun:run(a,{celebrate:true,celebrationStage:'run'},{celebration:{}}),opponentWalkAway:run(a,{disappointed:true,speed:1.4,vz:1.4},{celebration:{}}),missedJog:run(a,{missed:.8}),missedShooter:run(a,{missed:.3,goalScorer:true}),askPassRun:run(a,{askPass:true}),organizeRun:run(a,{organize:true}),jumpResidue:run(a,{jump:3.9e-17}),keeperRun:run(k,{keeper:true,speed:3.5,vz:3.5})};
for(const[k_,v]of Object.entries(cases))assert.ok(v,k_+' keeps a gait');
assert.equal(run(a,{celebrate:true,goalScorer:true,celebrationStage:'run',celebrationTime:6,celebrationSlideEnd:7}),null,'scorer slide window stays authored');
assert.equal(run(a,{celebrate:true,celebrationStage:'group'},{celebration:{}}),null,'group huddle stays authored');
assert.equal(run(a,{askPass:true,speed:.2,vz:.2}),null,'standing ask-pass pose stays');
assert.equal(run(k,{keeper:true,speed:3.5,vz:3.5,dive:.6}),null,'diving keeper stays authored');
// Celebration end: scorer near each goal, both halves, both teams -> target on that end.
const players=[];for(let t=0;t<2;t++)for(let i=0;i<11;i++)players.push({id:t*11+i,team:t,keeper:i===0,x:i===0?-50:(i-5)*3,z:(i%5-2)*6,heading:0});
for(const dir of[1,-1])for(const team of[0,1]){const ps=players.map(p=>({...p}));const sc=ps.find(p=>p.team===team&&p.id%11===9);sc.x=48;sc.z=4;const c=Cel.create({players:ps,team,dir,flank:1,venue:{host:null},scorerId:sc.id,variant:0});assert.equal(Math.sign(c.target.x),dir,'celebration on the scoring end');}
console.log(JSON.stringify({PASS:true,cases:Object.keys(cases).length+4,celebrationEnds:4}));
