/* Metres, seconds. Shared deterministic movement: acceleration, braking and turn radius. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.SekmePlayerMotion=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function velocity(p,desired,profile,energy,dt){const vx=p.vx||0,vz=p.vz||0,speed=Math.hypot(vx,vz),want=Math.hypot(desired.x,desired.z),pace=(profile?.pace|| (p.keeper?4.7:6.4))*(.83+.17*energy);let x=desired.x,z=desired.z;if(want>pace){x*=pace/want;z*=pace/want;}
 const base=(profile?.acceleration||8.5)*energy;if(speed<.2){const d=Math.hypot(x-vx,z-vz),k=d?Math.min(1,base*dt/d):0;return{x:vx+(x-vx)*k,z:vz+(z-vz)*k};}
 const nx=vx/speed,nz=vz/speed,forward=(x-vx)*nx+(z-vz)*nz,side=-(x-vx)*nz+(z-vz)*nx,accel=base*(1-.28*clamp(speed/Math.max(1,pace),0,1)),brake=base*1.22,lateral=base*(.70-.22*clamp(speed/Math.max(1,pace),0,1)),a=clamp(forward,-brake*dt,accel*dt),b=clamp(side,-lateral*dt,lateral*dt);let ax=nx*a-nz*b,az=nz*a+nx*b;
 const max=base*1.22*dt,n=Math.hypot(ax,az);if(n>max){ax*=max/n;az*=max/n;}const out={x:vx+ax,z:vz+az},v=Math.hypot(out.x,out.z);if(v>pace){out.x*=pace/v;out.z*=pace/v;}return out;}
// Optional dribble between fixed receive and release contacts. Phase comes
// from distance travelled, so seeks and slow motion need no mutable clock.
function runningTouch(p,anchor,steps,pressure,turn,weight){
 const speed=Math.hypot(p.vx,p.vz),h=p.heading,f=Math.sin(h),g=Math.cos(h);
 const forward=f*p.vx+g*p.vz,run=clamp(forward/6,0,1);
 if(!run||!weight)return anchor;
 const phase=steps*.5-Math.floor(steps*.5),room=(1-.78*pressure)*(1-.55*Math.min(1,Math.abs(turn)/3));
 // Short push, longer roll back into reach. Smooth at each end of stride.
 const u=phase<.32?phase/.32:(1-phase)/.68,pulse=u*u*(3-2*u);
 // Keep the ball on the inside of a cut. Ease the push down as the hips
 // turn away from the velocity vector, including across the +/- pi seam.
 const cut=Math.tanh(turn*.47),alignment=clamp(forward/speed,0,1);
 const reach=.29+run*(.09+room*.60*pulse)*alignment,side=.072*Math.cos(Math.PI*steps)*(p.id%2?1:-1)+.115*cut*run;
 const blend=.34-.21*Math.abs(cut),x=f+(p.vx/speed-f)*blend,z=g+(p.vz/speed-g)*blend,w=weight*Math.min(1,forward/1.6);
 return{x:anchor.x+w*(p.x+x*reach+g*side-anchor.x),z:anchor.z+w*(p.z+z*reach-f*side-anchor.z),y:anchor.y};
}
/* V453 the 11v11 run with the ball. Between two touches nobody holds the ball: it leaves the boot faster than the man, loses that pace on the
   grass and he catches it up, a parabola seen from him. Under pressure a short push every second step, in open grass a long one every fourth;
   the touch is the moment the same boot (right, for some the left) comes down in front, so the drawn foot is there. `mirror`: the picture is mirrored. */
// Anticipate a closing opponent by up to 180 ms. A beaten marker behind
// the runner no longer pins the ball to his boot. Keep the side signal
// continuous when two defenders exchange roles; it is in pitch coordinates.
function contest(p,opponents){
 const speed=Math.hypot(p.vx,p.vz),ux=p.vx/(speed||1),uz=p.vz/(speed||1);
 let pressure=0,side=0,total=0;
 for(const d of opponents){
  if(d.team===p.team||d.dismissed||d.off)continue;
  const x=d.x-p.x,z=d.z-p.z,r=Math.hypot(x,z);
  if(r>7)continue;
  const ahead=x*ux+z*uz,closing=clamp(((p.vx-(d.vx||0))*x+(p.vz-(d.vz||0))*z)/(r||1),0,8);
  const risk=clamp((4-r+.18*closing)/3,0,1)*(1-.78*clamp((-.25-ahead)/1.6,0,1));
  pressure=Math.max(pressure,risk);
  side+=risk*risk*Math.tanh((z*ux-x*uz)*1.8);total+=risk;
 }
 return {pressure,shield:side/Math.max(1,total)};
}
// A rolling pass loses speed with turf resistance. Preserve the exact two
// contacts and time of flight, including in reverse playback.
function passProgress(u,duration,d){
 const decel=clamp(1.65+.013*(d/duration)**2,1.65,6);
 return u+u*(1-u)*clamp(.5*decel*duration*duration/Math.max(.1,d),0,.44);
}
function rollingTouch(p,anchor,steps,pressure,turn,weight,mirror=false,shield=0){
 const speed=Math.hypot(p.vx,p.vz),h=p.heading,f=Math.sin(h),g=Math.cos(h),forward=f*p.vx+g*p.vz,run=clamp(forward/6,0,1);if(!run||!weight)return anchor;
 const left=p.id%4===1,s=steps+(left?0:1)-.58/* the drawn boot is furthest forward more than half a step after the count */,near=s*.5-Math.floor(s*.5),far=s*.25-Math.floor(s*.25),q=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},calm=1-.55*Math.min(1,Math.abs(turn)/3),open=q((.50-pressure)/.32)*q((run-.5)/.3)*calm;
 // Contact is phase zero. The push decays under friction while the player
 // catches up. Take shorter touches before a cut, longer ones on the exit.
 const pulse=u=>4*u*(1-u)*(1.15-.30*u),cut=Math.tanh(turn*.47);
 const push=(1-open)*(.085+.31*(1-pressure))*calm*pulse(near)+open*1.21*pulse(far),alignment=clamp(forward/speed,0,1);
 // Cushion the stride and move the ball away from the pressing shoulder.
 const brace=pressure*run*alignment,roll=brace*pulse(near);
 const reach=.30+run*(.31-.12*pressure+push)*alignment-.047*roll,side=(left?1:-1)*(mirror?-1:1)*.075*(1-.5*open)+.16*cut*run+(.19+.087*brace)*shield+.045*roll*cut,blend=.34-.21*Math.abs(cut),x=f+(p.vx/speed-f)*blend,z=g+(p.vz/speed-g)*blend,w=weight*Math.min(1,forward/1.6);
 return{x:anchor.x+w*(p.x+x*reach+g*side-anchor.x),z:anchor.z+w*(p.z+z*reach-f*side-anchor.z),y:anchor.y};
}
function ballAtFoot(p){const speed=Math.hypot(p.vx||0,p.vz||0),moving=clamp(speed/5,0,1),cycle=((p.travel||0)/1.85)%1,release=.5-.5*Math.cos(cycle*Math.PI*2),reach=.28+moving*(.12+.38*release)*(1-.64*clamp(p.carryPressure||0,0,1)),heading=p.heading||0,foot=Math.sin(cycle*Math.PI*2+(p.id||0)*Math.PI)*(.045+moving*.025);return{x:p.x+Math.sin(heading)*reach+Math.cos(heading)*foot,z:p.z+Math.cos(heading)*reach-Math.sin(heading)*foot,y:.11};}
function turnLean(p,prior,dt=.08){const speed=Math.hypot(p.vx||0,p.vz||0);if(speed<.5||!prior)return 0;const ax=(p.vx-prior.vx)/dt,az=(p.vz-prior.vz)/dt;return clamp((p.vx*az-p.vz*ax)/Math.max(.5,speed)/9.81,-.18,.18);}
// Capsule-width positional constraint supplements predictive steering only
// after integration. Bounded correction prevents overlapping bodies without
// teleporting the carrier or moving the authoritative ball.
function resolveBodies(players,dt=1/60){let contacts=0;const max=.045*(dt*60);for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){const a=players[i],b=players[j];if(a.dismissed||b.dismissed)continue;let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>=.56)continue;if(d<1e-5){const q=(a.id+1)*2.399963;dx=Math.cos(q)*.0001;dz=Math.sin(q)*.0001;d=.0001;}const nx=dx/d,nz=dz/d,push=Math.min(max,(.56-Math.min(d,.56))*.5);a.x-=nx*push;a.z-=nz*push;b.x+=nx*push;b.z+=nz*push;const relative=((a.vx||0)-(b.vx||0))*nx+((a.vz||0)-(b.vz||0))*nz;if(relative>0){a.imbalance=clamp((a.imbalance||0)+relative*.04*(1-(a.traits?.balance??.6)*.5),0,.5);b.imbalance=clamp((b.imbalance||0)+relative*.04*(1-(b.traits?.balance??.6)*.5),0,.5);a.vx-=nx*relative*.18;a.vz-=nz*relative*.18;b.vx+=nx*relative*.18;b.vz+=nz*relative*.18;}a.speed=Math.hypot(a.vx||0,a.vz||0);b.speed=Math.hypot(b.vx||0,b.vz||0);contacts++;}return contacts;}
// V446: how far a caught ball has come up to the keeper's chest (0..1), from the ball itself so seeks stay exact.
function gathered(p,ball){const q=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};return q((ball.y-.55)/.42)*(1-q((Math.hypot(ball.x-p.x,ball.z-p.z)-.50)/.35));}
return{contest,passProgress,gathered,runningTouch,rollingTouch,resolveBodies,velocity,ballAtFoot,turnLean,version:'capsule-and-athletic-touch-v104'};
});
