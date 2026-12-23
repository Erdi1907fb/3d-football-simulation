/* Pure, frame-rate independent geometry. No score RNG or published event writes. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90FootballIntent=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function facing(p,ball,attacking,owner,dt){const speed=Math.hypot(p.vx||0,p.vz||0),run=Math.atan2(p.vx||0,p.vz||0),watch=Math.atan2(ball.x-p.x,ball.z-p.z),gap=Math.hypot(ball.x-p.x,ball.z-p.z),track=owner!==p.id&&gap<32,weight=track?(attacking?clamp((3.4-speed)/3.4,0,.7):clamp((6-speed)/5,.12,.96)):0;
 // A stationary carrier must not turn to chase the ball attached to his foot.
 const carrying=owner===p.id,target=speed>.22?run+angle(run,watch)*weight:carrying?p.heading:watch;
 const limit=(carrying?7.6-4.2*clamp(speed/6,0,1):5.5-2.3*clamp((speed-3)/2,0,1))*dt;return p.heading+clamp(angle(p.heading,target),-limit,limit);}
function lead(p,receiver,pace=14){let t=.2,q={x:receiver.x,z:receiver.z};for(let i=0;i<3;i++){t=clamp(Math.hypot(q.x-p.x,q.z-p.z)/pace,.15,1.35);q={x:receiver.x+(receiver.vx||0)*t*.72,z:receiver.z+(receiver.vz||0)*t*.72};}return{x:clamp(q.x,-50,50),z:clamp(q.z,-32,32),arrival:t};}
function contactFoot(p,ball){const lateral=(ball.x-p.x)*Math.cos(p.heading||0)-(ball.z-p.z)*Math.sin(p.heading||0);return lateral>.025?'left':lateral<-.025?'right':null;}
function control(p,ball,profile,enemies,dir,incoming=0){let close=null,distance=4;
 for(const o of enemies){if(o.dismissed||o.active===false||o.keeper)continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<distance){distance=d;close=o;}}
 const skill=clamp(profile?.control??.65,.1,1),speed=Math.hypot(p.vx||0,p.vz||0),progress=Math.atan2(p.vz||0,(p.vx||0)+dir*1.5),away=close?Math.atan2(p.z-close.z,p.x-close.x):progress,pressure=1-distance/4;
 const heading=progress+angle(progress,away)*pressure*.85,reach=(.24+(1-skill)*.24+clamp(speed/7,0,1)*.25)*(1-.58*pressure);
 return{duration:clamp(.16+(1-skill)*.18+clamp(incoming/24,0,1)*.075,.16,.36),offset:{x:Math.cos(heading)*reach,z:Math.sin(heading)*reach},pressure,skill,foot:contactFoot(p,ball)};}
function aerialContact(p,ball,vY){
 const d=Math.hypot(p.x-ball.x,p.z-ball.z);
 if(vY>1||d>.80)return null;
 if(ball.y>=1.35&&ball.y<=2.10&&d<=.73)return 'header';
 if(ball.y>=.72&&ball.y<=1.24)return 'volley';
 return null;
}
function runAfterPass(p,receiver,ball,dir,role){if(['CB','GK'].includes(role))return null;const dx=receiver.x-p.x,dz=receiver.z-p.z,d=Math.hypot(dx,dz);if(d<4||d>20)return null;return{x:clamp(p.x+dir*(role==='DM'?3:6),-49,49),z:clamp(p.z+(Math.abs(dz)<2?(p.id%2?1:-1)*3:-Math.sign(dz)*2),-30,30)};}
return{facing,lead,control,contactFoot,aerialContact,runAfterPass,angle};});
