'use strict';
// V449: bodies flow instead of snapping, the foot goes through the ball, men keep running after a goal, the defence stays goal-side and marks its box.
const A=require('node:assert/strict'),fs=require('fs'),root=__dirname+'/../',need=f=>require(root+'assets/'+f+'.js'),T=require(root+'assets/vendor/three.min.js');
const People=need('people-motion'),BP=need('body-proportions'),M=need('match'),C=need('catalog'),Real=need('real-match'),Sum=need('match-summary');
// ---- One continuous body
function man(){const o=(p,x,y,z)=>{const n=new T.Object3D();n.position.set(x,y,z);p?.add(n);return n;},r=o(null,0,0,0),body=o(r,0,0,0),waist=o(body,0,BP.waist(.923),0),head=o(waist,0,.76,.01);
 const arms=[-1,1].map(s=>{const shoulder=o(waist,s*.2,.5,0);return{shoulder,elbow:o(shoulder,0,-.3,0)};}),legs=[-1,1].map(s=>{const hip=o(waist,s*.1,-.15,0),knee=o(hip,0,-BP.THIGH,0),boot=o(knee,0,-BP.SHIN,0);return{hip,knee,boot,sole:o(boot,0,-.05,.05)};});return{root:r,body,waist,head,arms,legs};}
const run=(pose,frames=40,state={})=>{const out=[];const a=man();for(let i=0;i<frames;i++){pose(a,i);const want=a.arms[0].shoulder.quaternion.clone();People.flow(a,{id:3,speed:3},{time:5+i/30,ball:{x:20,y:.1,z:0},...state});out.push({want,got:a.arms[0].shoulder.quaternion.clone(),foot:a.legs[0].boot.getWorldPosition(new T.Vector3())});}return out;};
const reset=a=>{a.waist.position.set(0,BP.waist(.923),0);for(const n of[a.body,a.waist,a.head])n.quaternion.identity();for(const l of a.legs){l.hip.quaternion.identity();l.knee.quaternion.identity();l.boot.quaternion.identity();}a.arms.forEach(m=>m.elbow.quaternion.identity());};
for(const s of run((a,i)=>{reset(a);a.arms[0].shoulder.rotation.set(.9*Math.sin(i*.55),0,.1);}))A.ok(s.want.angleTo(s.got)<1e-6,'a normal swing is left alone');
{const o=run((a,i)=>{reset(a);a.arms[0].shoulder.rotation.set(i<12?.2:-2.4,0,.1);});let top=0;for(let i=1;i<o.length;i++)top=Math.max(top,o[i].got.angleTo(o[i-1].got));A.ok(top<.75,'an arm never snaps: '+top.toFixed(2));A.ok(o[25].got.angleTo(o[25].want)<.01,'and it does arrive');}
// ---- The foot travels through the ball; nothing smooths a strike away
const acts=fs.readFileSync(root+'assets/player-acts.js','utf8'),people=fs.readFileSync(root+'assets/people-motion.js','utf8');A.match(acts,/v\*Math\.max\(-\.03,act\.u\)/);A.match(acts,/drive:clamp\(x\.speed\*\.62/);A.match(people,/!striking/);
// ---- After a goal the legs run with the way he covers, and a shot from the left rings the post it struck
A.match(fs.readFileSync(root+'assets/real-match.js','utf8'),/gaitSteps:undefined/);A.match(fs.readFileSync(root+'assets/match.js','utf8'),/if\(celebrating\)for\(const p of players\)\{p\.gaitSteps=undefined/);
A.match(fs.readFileSync(root+'assets/predict-video.js','utf8'),/s\.side\?1-s\.gy:s\.gy/);
// ---- Defending together: goal-side of the ball, and nobody alone in the box
const behind=[],marks=[];for(const d of require('./fixtures/match-summary.json')){const m=Real.create({...Sum.base(M,d,C.pair(d.fixture.home,d.fixture.away)),seed:d.seed},Sum.build(d));
 for(const c of m.chapters){const r=c.run;if(!r.ledger||r.ch.still||r.shotAt==null||['corner','penalty','freeKick'].includes(r.ch.pattern))continue;for(let u=.4;u<r.shotAt;u+=.4){const b=r.ballAt(u),men=t=>[...Array(10).keys()].map(e=>t*11+e+1).filter(i=>!c.gone.includes(i)).map(i=>({...r.at(u,i)})),D=men(r.def);behind.push(D.filter(p=>p.x>b.x).length);
  if(b.x>28)for(const p of men(r.att))if(p.x>36&&Math.abs(p.z)<20&&Math.hypot(p.x-b.x,p.z-b.z)>2)marks.push(Math.min(...D.map(q=>Math.hypot(q.x-p.x,q.z-p.z))));}}}
const at=(a,q)=>a.sort((x,y)=>x-y)[Math.floor(q*(a.length-1))];A.ok(at(behind,.5)>=4,'defenders behind the ball '+at(behind,.5));A.ok(at(marks,.5)<4&&at(marks,.9)<9,'box marking '+[at(marks,.5),at(marks,.9)]);
console.log('V449 body flow, strikes and team shape OK',at(behind,.5),at(marks,.5).toFixed(1),at(marks,.9).toFixed(1));
