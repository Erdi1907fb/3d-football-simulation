'use strict';
// Both 11s must inherit the touch behaviour without moving the two contacts.
const A=require('node:assert/strict'),M=require('../assets/player-motion'),Athlete=require('../assets/athlete-motion'),Scene=require('../assets/scene'),Catalog=require('../assets/catalog');
const p={id:9,team:0,x:0,z:0,vx:6,vz:0,speed:6,heading:Math.PI/2};
const b={x:.42,y:.11,z:0},rival={...p,id:14,team:1,x:1.7,z:.64,vx:0};
const near=M.contest(p,[p,rival]),clear=M.contest(p,[p,{...rival,x:-2,z:0}]);
A(near.pressure>clear.pressure);A(near.shield>0);
A.deepEqual(M.contest(p,[p,{...rival,dismissed:true}]),{pressure:0,shield:0});
const touch=(s,d,w=1,t=0)=>M.rollingTouch(p,b,s,d.pressure,t,w,false,d.shield);
A.equal(touch(2,near,0),b);A.equal(touch(1,clear,0),b);
A(touch(2.58,clear).x>1.5);A(touch(2.58,near).x<.6);
A(touch(2.58,near).z<0);A(touch(2.58,clear,1,2).x<touch(2.58,clear).x);
for(let i=1;i<=400;i++){
 const a=touch((i-1)/100,near),v=touch(i/100,near);
 A.equal(v.y,b.y);A(Math.hypot(v.x-a.x,v.z-a.z)<.05);
}
for(const [d,T] of [[5,.4],[18,1.3],[28,2.4]]){
 let last=0,delta=1;
 for(let i=1;i<=120;i++){const v=M.passProgress(i/120,T,d);A(v>last&&v-last<delta);delta=v-last;last=v;}
 A.equal(last,1);
}
const teams=Catalog.pair('Arsenal','Chelsea'),players=Array.from({length:22},(_,id)=>({...p,id,team:Math.floor(id/11),x:30}));
players[9]=p;players[14]=rival;
const s={players,owner:9,chance:{},ball:b,physicsTime:3.8};
for(const item of [p,rival,{...rival,tackle:.9,reachPoint:b,tackleAge:.12},{...p,kicking:true,kickPhase:.65},{...p,receiving:true,receiveContact:3.8}]){
 const a=Scene.createPlayer(item.team,item.id%11,false,teams,{id:'test',name:'Test'});
 const root=a.root.position.clone();Athlete.action(a,item,s);
 A.deepEqual(root,a.root.position);
 for(const n of [a.body,a.waist,a.head])A(n.quaternion.toArray().every(Number.isFinite));
}
console.log('V458 XI: press, shield, touch intervals, ground friction and poses OK');
