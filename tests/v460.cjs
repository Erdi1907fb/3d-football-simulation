'use strict';
// Same play in both directions. All distances in metres.
const A=require('node:assert/strict'),P=require('../assets/human-pace'),motion=require('../assets/player-motion');
const dt=1/60,n=361,mid=180;
function plan(team,mirror){
 const own=team*11,opp=11-own,runner=own+9,marker=opp+4,cover=opp+2,wing=own+7;
 const owners=new Int8Array(n).fill(runner);
 const hold=Array.from({length:22},()=>new Float32Array(n).fill(1));
 const T=hold.map((_,i)=>({x:new Float64Array(n).fill(mirror*(-30+(i+own)%22)),z:new Float64Array(n).fill(mirror*(-31+(i+own)%22))}));
 const at=(i,k,x,z)=>{T[i].x[k]=mirror*x;T[i].z[k]=mirror*z;};
 for(let k=0;k<n;k++){
  const x=5+k*dt*6;
  at(runner,k,x,7);at(marker,k,x+1.8,7.18);at(wing,k,x+3,14);
  at(cover,k,x+4,4);at(opp,k,52,0);
 }
 hold[marker][285]=1e5;
 const old=structuredClone(T),out=P.supportRuns(T,hold,dt,[opp+1],{owners,attack:0,stop:330});
 A.deepEqual(T,old);A.deepEqual(out[opp+1],T[opp+1]);
 for(const key of ['x','z']){
  A.deepEqual(out[runner][key],T[runner][key]);
  A.equal(T[marker][key][285],out[marker][key][285]);
  for(let i=0;i<22;i++)A(out[i][key].every((v,k)=>k<330||v===T[i][key][k]));
 }
 for(const p of out)for(let j=1;j<n;j++)A(Math.hypot(p.x[j]-p.x[j-1],p.z[j]-p.z[j-1])<=9.61*dt);
 const gap=(i,k)=>[mirror*(out[i].x[k]-T[runner].x[k]),mirror*(out[i].z[k]-T[runner].z[k])];
 const [lead,lane]=gap(marker,mid);
 A(Math.abs(lead)<.47&&lane>.55&&lane<.85,'parallel run '+[lead,lane]);
 A(gap(cover,mid)[0]>lead+2&&gap(cover,mid)[1]>-3,'inside cover');
 A(gap(wing,mid)[1]>7,'angle for pass');
 A(out[opp].z[255]*mirror>0&&gap(opp,255)[0]<52-T[runner].x[255]*mirror,'narrow shot angle');
 return [marker,wing,cover,opp].map(i=>gap(i,mid));
}
A.deepEqual(plan(0,1),plan(0,1));
A.deepEqual(plan(0,1),plan(1,-1));
const p={id:9,x:0,z:0,vx:7,vz:0,heading:Math.PI/2},b={x:.5,y:.11,z:0};
A.equal(motion.rollingTouch(p,b,1.58,1,0,0,false,1),b);
const side=d=>motion.rollingTouch(p,b,1.58,1,0,1,false,d);
A(side(1).z<-.16&&side(-1).z>.16);
console.log('V460 mirrored runs, shoulder lane, cover, free runner, keeper, speed, locks, dismissal and shield OK');
// The outside defender used to run nearly two metres ahead and jab at air.
const M=require('../assets/match'),C=require('../assets/catalog');
const m=M.create(4410,{teams:C.pair('Galatasaray','Fenerbahçe'),targetScore:[2,1],mode:'official',simulationMode:'analysis',animationProfile:'expanded-v2'});
function relative(t){
 const s=m.sample(t),a=s.players[10],p=s.players[15],v=Math.hypot(a.vx,a.vz);
 A.equal(s.owner,10);A.notEqual(p.tackleMode,'slide');
 const x=p.x-a.x,z=p.z-a.z;
 return [(x*a.vx+z*a.vz)/v,(z*a.vx-x*a.vz)/v];
}
const times=Array.from({length:21},(_,i)=>31.5+i/10),run=times.map(relative);
A.deepEqual(times.slice().reverse().map(relative).reverse(),run);
A(run.filter(([lead,lane])=>Math.abs(lead)<.60&&Math.abs(lane)>.5&&Math.abs(lane)<.95).length>=18);
A.deepEqual(m.events.filter(e=>['pass','shot','goal'].includes(e.type)).slice(0,4).map(e=>[e.type,e.actor,e.minute]),[['pass',4,8],['pass',10,8],['shot',9,8],['goal',9,8]]);
A.deepEqual(m.sample(m.duration).score,[2,1]);
console.log('V460 derby, reverse seek, finish and timeline OK');
