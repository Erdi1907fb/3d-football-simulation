'use strict';
// V269 Crossbar Challenge and One-on-One Shootout: rules, formats, physics consistency and continuity.
const A=require('node:assert/strict'),root=require('path').resolve(__dirname,'..'),F=require(root+'/assets/freekick-engine.js'),S=require(root+'/assets/shootout-engine.js'),Aero=require(root+'/assets/ball-aero.js'),R=require(root+'/assets/club-rosters-v75.json').teams;
const L=[R['436'].team,R['432'].team],res={bar:0,n:0},out={goal:0,n:0},kinds=new Set();
for(let seed=1;seed<=14;seed++)for(const mode of['team','duel']){
 const c=F.create({seed,lineups:L,variant:'crossbar',mode});A.equal(c.variant,'crossbar');A.equal(c.rounds,5);
 for(const k of c.kicks){res.n++;if(k.crossbarResult==='bar'){res.bar++;A(k.barHit&&k.outcome==='goal','a crossbar hit scores');}else A.notEqual(k.outcome,'goal','only the crossbar scores');A(Math.abs(k.ball.x-(Aero.GOAL_X-21.2))<1e-9,'struck from just behind the arc');A.equal(k.wall.none,true);const f=c.sample(k.start+2);A.equal(f.wall.length,0,'no wall');A(f.goalkeeper.x>100,'no goalkeeper');}
 A(c.score[c.winner]>c.score[1-c.winner]);
 const s=S.create({seed,lineups:L,mode});A.equal(s.variant,'shootout');
 for(const k of s.kicks){out.n++;if(k.outcome==='goal')out.goal++;kinds.add(k.kind);A(k.contactAge<=S.timing.GO+S.timing.LIMIT+.01||k.timeout,'finish inside the 5 s limit');A(Math.abs(52.5-k.ball.x-26)<1e-9,'starts 26 m out');
  if(k.shot){A(['goal','save','wide','post'].includes(k.outcome));const end=s.sample(k.start+k.resolvedAge+.3);A(Number.isFinite(end.ball.x));}
  let prev=null;for(let a=0;a<k.length;a+=1/20){const f=s.sample(k.start+a);for(const v of[f.ball.x,f.ball.y,f.ball.z,f.shooter.x,f.shooter.z,f.goalkeeper.x,f.goalkeeper.z])A(Number.isFinite(v));if(prev&&!f.replay&&!prev.replay)A(Math.hypot(f.ball.x-prev.ball.x,f.ball.z-prev.ball.z)<3,'ball continuity');if(a>S.timing.GO+.3&&a<k.actAge-.15&&!k.heavy&&!k.roundCut)A(Math.hypot(f.ball.x-f.shooter.x,f.ball.z-f.shooter.z)<2.4,'ball stays at the dribbler');prev=f;}}
 A(s.score[s.winner]>s.score[1-s.winner]);}
const duo=F.create({seed:3,lineups:L,variant:'crossbar',mode:'duel',partners:[L[0].players[9],L[1].players[9]]}),sduo=S.create({seed:3,lineups:L,mode:'duel',partners:[L[0].players[9],L[1].players[9]]});A.equal(duo.rounds,4,'a pair takes four (two each)');A.equal(sduo.rounds,4);
// V270: team mode continues down the order (6th taker is not the 1st again); attacker and keeper never overlap.
for(const make of [seed=>F.create({seed,lineups:L,variant:'crossbar',mode:'team'}),seed=>S.create({seed,lineups:L,mode:'team'})]){let checked=0;for(let seed=1;seed<=60&&checked<3;seed++){const c=make(seed),t0=c.kicks.filter(k=>k.team===0);if(t0.length<6)continue;checked++;A.notEqual(String(t0[5].shooter.id),String(t0[0].shooter.id),'6th taker continues the order');A.equal(new Set(t0.slice(0,Math.min(t0.length,c.eligible[0].length)).map(k=>String(k.shooter.id))).size,Math.min(t0.length,c.eligible[0].length));}A(checked>0,'sudden death reached');}
for(let seed=1;seed<=10;seed++){const s=S.create({seed,lineups:L,mode:'team'});for(const k of s.kicks)for(let a=0;a<k.length;a+=1/30){const f=s.sample(k.start+a);A(Math.hypot(f.shooter.x-f.goalkeeper.x,f.shooter.z-f.goalkeeper.z)>.9,'attacker never passes through the keeper');}}
const rate=res.bar/res.n,goal=out.goal/out.n;A(rate>.15&&rate<.38,'crossbar hit rate '+rate);A(goal>.35&&goal<.65,'shootout conversion '+goal);A(kinds.size>=8,'varied finishes and failures');
console.log(JSON.stringify({pass:true,crossbarRate:+rate.toFixed(3),shootoutGoal:+goal.toFixed(3),kinds:[...kinds]}));
