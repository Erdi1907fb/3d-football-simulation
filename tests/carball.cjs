'use strict';
// V271 Car football: arena scaling, fairness, physics sanity, goals and rules.
const A=require('node:assert/strict'),C=require('../assets/carball-engine.js');
const {whistleCue}=require('../assets/carball-audio.js');
const presentation=require('../assets/carball-presentation.js');
let prev=null;for(const n of[1,2,3,4,5]){const a=C.arenaFor(n);if(prev){A(a.L>prev.L&&a.W>prev.W&&a.goalW>prev.goalW&&a.ballR>prev.ballR,'arena, goal and ball grow with the format');}prev=a;}
const wins=[0,0];let goals=0,games=0,kickoffs=0,overtimes=0;
for(const n of[1,2,3]){for(let s=1;s<=4;s++){const m=C.create({seed:s*17+n,perSide:n,seconds:60});games++;goals+=m.goals.length;A.equal(m.cars.length,2*n);A.equal(m.goals.filter(g=>g.team===0).length,m.score[0]);A.equal(m.goals.filter(g=>g.team===1).length,m.score[1]);if(m.winner!=null)wins[m.winner]++;
 const timeline=presentation.timeline(m,{track:false});
 const starts=m.events.filter(e=>e.type==='kickoff');
 const finals=m.events.filter(e=>e.type==='fulltime');
 kickoffs+=starts.length;
 overtimes+=m.events.filter(e=>e.type==='overtime').length;
 A.equal(starts[0].at,0,'one opening kickoff');
 A.equal(finals.length,1,'exactly one full-time cue in regulation or overtime');
 for(const e of starts){
  const cue=whistleCue({...e,at:timeline.toVideo(e.at)});
  A.equal(cue.audioKey,'whistleStart');A.equal(cue.type,'kickoff');
  A(Math.abs(cue.at-timeline.toVideo(e.at+e.wait-.1))<1e-7,'whistle plays at the end of the live countdown');
 }
 A.equal(whistleCue(finals[0]).audioKey,'whistleFull');
 A.equal(whistleCue({type:'goal',at:1}),null,'the goal itself does not play a kickoff whistle');
 const Ar=m.arena;for(let t=0;t<m.duration;t+=.25){const f=m.frameAt(t);for(const v of[f.ball.x,f.ball.y,f.ball.z])A(Number.isFinite(v));A(f.ball.y>=Ar.ballR-.05,'ball above the floor');A(Math.abs(f.ball.z)<=Ar.W/2+.1,'ball inside the side walls');A(Math.abs(f.ball.x)<=Ar.L/2+Ar.goalD+.1,'ball inside the arena or goal');for(const c of f.cars){A(Math.abs(c.z)<=Ar.W/2+.2&&(Math.abs(c.x)<=Ar.L/2+.2||(Math.abs(c.z)<Ar.goalW/2&&Math.abs(c.x)<=Ar.L/2+Ar.goalD+.2)),'cars stay in the arena (a car may defend inside its goal)');A(c.speed<=34,'speed limit');}}
 for(const g of m.goals){const f=m.frameAt(g.at);A(Math.abs(f.ball.x)>Ar.L/2,'goal only beyond the line');A(Math.abs(f.ball.z)<Ar.goalW/2);}}}
A(kickoffs>games&&overtimes>0,'covers restarts and overtime');
A(goals/games>.8&&goals/games<12,'goals per game '+goals/games);A(wins[0]>0&&wins[1]>0,'both sides can win');
// V272 wall driving: cars climb the shell and, while on it, sit on the surface
{let wall=0,climbs=0,tilted=0;for(let s=1;s<=4;s++){const m=C.create({seed:s*7+2,perSide:2,seconds:90}),Ar=m.arena;climbs+=m.events.filter(e=>e.type==='wall').length;for(let t=0;t<m.duration;t+=.1){for(const c of m.frameAt(t).cars)if(c.onWall){wall++;A(Math.abs(C.shellSDF(Ar,c.x,c.y,c.z))<.45,'a wall car stays on the wall surface');if(c.up.y<.97)tilted++;}}}A(climbs>0&&wall>0,'cars drive on the walls');A(tilted/wall>.85,'on a wall the car is tilted with it '+tilted/wall);}
const det=C.create({seed:5,perSide:2,seconds:30}),again=C.create({seed:5,perSide:2,seconds:30});A.deepEqual(det.score,again.score);A.equal(det.duration,again.duration);
console.log(JSON.stringify({pass:true,games,goalsPerGame:+(goals/games).toFixed(2),wins}));
