'use strict';
const assert=require('node:assert/strict'), {substitutionRoute}=require('../assets/scene');
function sample(points,t){
 const k=points.findIndex(p=>p[0]>=t);
 if(k===0)return points[0].slice(1);
 const [a,x,z]=points[k-1],[b,u,v]=points[k],s=(t-a)/(b-a);
 return [x+(u-x)*s,z+(v-z)*s];
}
for(const side of [0,1]){
 const path=substitutionRoute(side,false,4.2),incoming=substitutionRoute(side,true,4.2);
 for(let i=0;i<=4200;i++){
  const [x,z]=sample(path,i/1000),[u,v]=sample(incoming,i/1000);
  assert(Math.hypot(x+3.35,z-35.55)>.95);
  assert(Math.hypot(Math.max(0,Math.abs(x)-.675),Math.max(0,Math.abs(z-35.8)-.325))>.85);
  assert(Math.hypot(x-u,z-v)>.58);
 }
 assert.equal(path.at(-1)[1],side?9.7:-9.7);
}
console.log('8402 points clear of official, monitor and incoming player');
