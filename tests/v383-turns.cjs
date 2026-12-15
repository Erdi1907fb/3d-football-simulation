// Measure planted boot velocity through a complete circle, not just root travel.
'use strict';
const assert=require('node:assert/strict'),S=require('../assets/scene'),C=require('../assets/catalog'),
 T=require('../assets/vendor/three.min'),M=require('../assets/athlete-motion'),I=require('../assets/football-intent');
const runs=[];
for(const speed of [1.8,3.5,5.4]){
 const a=S.createPlayer(0,5,false,C.pair('Fenerbahçe','Liverpool'),{id:'t',name:'T'});
 const last=[],samples=[];
 for(let i=0;i<=360;i++){
  const t=i/60,yaw=t*Math.PI/3,r=speed/(Math.PI/3);
  a.root.position.set(-r*Math.cos(yaw),0,r*Math.sin(yaw));
  a.root.rotation.y=yaw;
  const p={id:5,x:a.root.position.x,z:a.root.position.z,speed,vx:speed*Math.sin(yaw),vz:speed*Math.cos(yaw),
   heading:yaw,gait:t*speed*2*Math.PI/2.15,gaitSteps:t*speed/(.42+.2*speed),turnRate:Math.PI/3};
  const next=I.facing(p,p,true,5,1/60);
  assert(Math.abs(next-yaw)<1e-6);
  M.apply(a,p,{time:t});
  a.root.updateMatrixWorld(true);
  a.legs.forEach((leg,k)=>{
   const pt=leg.boot.getWorldPosition(new T.Vector3());
   if(a.root.userData.athleteMotion.feet[k].stance){
    if(last[k])samples.push(Math.hypot(pt.x-last[k].x,pt.z-last[k].z)*60);
    last[k]=pt;
   }else last[k]=null;
  });
 }
 assert(samples.length>60);
 const peak=Math.max(...samples);
 assert(peak<.25,'stance slip at '+speed+': '+peak);
 runs.push({speed,peak});
}
console.log({runs});
// Rotation through the angle wrap must not change the local touch.
const motion=require('../assets/player-motion'),tactics=require('../assets/japon-tactics');
for(const sign of [-1,1]){
 let prior;
 for(let i=0;i<=360;i++){
  const yaw=sign*i*Math.PI/180;
  const p={id:9,x:0,z:0,heading:Math.atan2(Math.sin(yaw),Math.cos(yaw)),vx:4*Math.sin(yaw),vz:4*Math.cos(yaw)};
  const touch=motion.runningTouch(p,motion.ballAtFoot(p),.71,.4,sign*2,1);
  assert(Math.hypot(touch.x,touch.z)<.8);
  if(prior)assert(Math.hypot(prior.x-touch.x,prior.z-touch.z)<.02);
  prior=touch;
 }
 const goal={x:sign*14,z:0,nx:sign,nz:0},runner={x:sign*7,z:0,vx:sign*4,vz:2};
 const defender={x:sign*10,z:0};
 const target=tactics.defend(defender,runner,goal,true,0,[],true);
 assert(target.x*sign>7&&target.x*sign<10&&target.z>0);
}
