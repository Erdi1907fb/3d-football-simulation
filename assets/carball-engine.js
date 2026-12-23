/* V274 Car football ("Araba Futbolu"): an original arena car-soccer simulation. Deterministic, seeded, 60 Hz.
 * Enclosed arena with rounded walls and an open-mouthed goal at each end; arena, goal and ball scale with the
 * number of cars per side (1v1 … 5v5), the cars keep one size. Ball: gravity, drag, bounce, rolling friction,
 * spin-free. Cars: throttle/steer with speed-dependent turning and lateral grip, boost (pads refill it), jump,
 * second-jump dodge, aerial boost. Contacts: oriented-box car hitbox vs ball (with a hit "punch" so shots are
 * strong), car vs car bumps, car/ball vs arena SDF, posts and crossbar. AI drivers take roles each tick
 * (attack / support / last man), predict the ball and choose shots, clears, saves and aerials. Driving skill
 * comes from the chosen player's data (role/rating/team strength) — an entertainment model, not statistics. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./carball-celebration'));else r.Next90CarBall=f(r.Next90CarBallCelebration);})(typeof globalThis!=='undefined'?globalThis:this,function(Celebration){'use strict';
const DT=1/60,G_BALL=8.6,G_CAR=13,CAR={len:3.3,wid:2.05,hgt:1.15,mass:3.2},VMAX=21,VBOOST=31,ACC=15,BOOST_ACC=19,BOOST_USE=36,JUMP=7.4,DODGE=8.5;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),len2=(x,z)=>Math.hypot(x,z);
function random(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
// ---------------------------------------------------------------- arena
function arenaFor(n){n=clamp(Math.round(n)||2,1,5);const k=n-1;return{n,L:54+k*12.5,W:38+k*7.5,H:15+k*1.2,corner:7+k*.8,fillet:3.2,goalW:10.5+k*2.5,goalH:4.4+k*.42,goalD:4.6+k*.5,postR:.24,ballR:1.0+k*.09,ballMass:1};}
// rounded-box signed distance (inside negative) for the arena shell
function shellSDF(A,x,y,z){const hx=A.L/2,hy=A.H/2,hz=A.W/2,r=A.fillet,qx=Math.abs(x)-(hx-r),qy=Math.abs(y-hy)-(hy-r),qz=Math.abs(z)-(hz-r);let out=Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-r;
 // vertical corners rounded with a larger radius
 const cr=A.corner,cx=Math.abs(x)-(hx-cr),cz=Math.abs(z)-(hz-cr);if(cx>0&&cz>0)out=Math.max(out,Math.hypot(cx,cz)-cr);return out;}
function shellNormal(A,x,y,z){const e=.02,d=shellSDF(A,x,y,z);const nx=shellSDF(A,x+e,y,z)-d,ny=shellSDF(A,x,y+e,z)-d,nz=shellSDF(A,x,y,z+e)-d,l=Math.hypot(nx,ny,nz)||1;return{x:nx/l,y:ny/l,z:nz/l};}
// collide a sphere (ball, or a car's body sphere) with arena + goals; returns contact info
function collideWorld(A,p,v,rad,rest,fric,onTouch){let hit=null;const gw=A.goalW/2,inMouth=Math.abs(p.z)<gw-rad*.2&&p.y<A.goalH-rad*.2;
 if(!inMouth||Math.abs(p.x)<A.L/2-A.fillet-rad*2){const d=shellSDF(A,p.x,p.y,p.z)+rad;if(d>0){const nrm=shellNormal(A,p.x,p.y,p.z);p.x-=nrm.x*d;p.y-=nrm.y*d;p.z-=nrm.z*d;hit=bounce(v,{x:-nrm.x,y:-nrm.y,z:-nrm.z},rest,fric);}}
 else{// inside the goal mouth / goal box: floor, side nets, roof net, back net
  if(p.y<rad){p.y=rad;hit=bounce(v,{x:0,y:1,z:0},rest,fric)||hit;}
  const sx=Math.sign(p.x)||1,ax=Math.abs(p.x);if(ax>A.L/2){if(ax>A.L/2+A.goalD-rad){p.x=sx*(A.L/2+A.goalD-rad);hit=bounce(v,{x:-sx,y:0,z:0},.25,.6,true)||hit;}if(Math.abs(p.z)>gw-rad){const sz=Math.sign(p.z);p.z=sz*(gw-rad);hit=bounce(v,{x:0,y:0,z:-sz},.3,.5,true)||hit;}if(p.y>A.goalH-rad){p.y=A.goalH-rad;hit=bounce(v,{x:0,y:-1,z:0},.3,.5,true)||hit;}}
  if(p.y>A.H-rad){p.y=A.H-rad;hit=bounce(v,{x:0,y:-1,z:0},rest,fric)||hit;}}
 // posts and crossbar (cylinders) at both ends
 for(const sx of[-1,1]){const gx=sx*A.L/2;for(const sz of[-1,1]){const dx=p.x-gx,dz=p.z-sz*gw,d=Math.hypot(dx,dz);if(p.y<A.goalH&&d<rad+A.postR&&d>1e-6){const nx=dx/d,nz=dz/d,pen=rad+A.postR-d;p.x+=nx*pen;p.z+=nz*pen;hit=bounce(v,{x:nx,y:0,z:nz},rest*1.05,.1)||hit;if(hit)hit.post=true;}}
  if(Math.abs(p.z)<gw){const dx=p.x-gx,dy=p.y-A.goalH,d=Math.hypot(dx,dy);if(d<rad+A.postR&&d>1e-6){const nx=dx/d,ny=dy/d,pen=rad+A.postR-d;p.x+=nx*pen;p.y+=ny*pen;hit=bounce(v,{x:nx,y:ny,z:0},rest*1.05,.1)||hit;if(hit)hit.post=true;}}}
 if(hit&&onTouch)onTouch(hit);return hit;}
function bounce(v,n,rest,fric,net=false){const vn=v.x*n.x+v.y*n.y+v.z*n.z;if(vn>=0)return null;const tx=v.x-vn*n.x,ty=v.y-vn*n.y,tz=v.z-vn*n.z,keep=1-fric*Math.min(1,Math.abs(vn)/12);v.x=tx*keep-vn*rest*n.x;v.y=ty*keep-vn*rest*n.y;v.z=tz*keep-vn*rest*n.z;return{speed:-vn,normal:n,net};}
// ---------------------------------------------------------------- ball
function stepBall(A,b,dt,touch){b.vy-=G_BALL*dt;const sp=Math.hypot(b.vx,b.vy,b.vz),drag=1-Math.min(.02,.0016*sp*dt*60/60);b.vx*=drag;b.vy*=drag;b.vz*=drag;
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const v={x:b.vx,y:b.vy,z:b.vz},hit=collideWorld(A,b,v,A.ballR,.62,.18,touch);b.vx=v.x;b.vy=v.y;b.vz=v.z;
 if(b.y<=A.ballR+.02&&Math.abs(b.vy)<1.2){b.y=A.ballR;b.vy=0;const roll=1-.32*dt;b.vx*=roll;b.vz*=roll;}
 const s=Math.hypot(b.vx,b.vy,b.vz);if(s>60){b.vx*=60/s;b.vy*=60/s;b.vz*=60/s;}return hit;}
// ---------------------------------------------------------------- cars
function carAxes(c){return{f:{x:Math.cos(c.yaw),z:Math.sin(c.yaw)},r:{x:-Math.sin(c.yaw),z:Math.cos(c.yaw)}};}

// ---- V272 wall driving: the car's floor becomes the arena shell; it climbs from the floor fillet, drives on the
// walls and the rounded corners, slows under gravity, and leaves the wall when too slow, when it jumps, near the
// roof or at a goal mouth. Position = contact point on the shell, up = inward shell normal, fwd = tangent heading.
const v3=(x,y,z)=>({x,y,z}),dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,cross=(a,b)=>v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x),nrm=a=>{const l=Math.hypot(a.x,a.y,a.z)||1;return v3(a.x/l,a.y/l,a.z/l);};
function rotateAbout(v,axis,ang){const c=Math.cos(ang),s=Math.sin(ang),d=dot(axis,v),x=cross(axis,v);return v3(v.x*c+x.x*s+axis.x*d*(1-c),v.y*c+x.y*s+axis.y*d*(1-c),v.z*c+x.z*s+axis.z*d*(1-c));}
function nearMouth(A,p){return Math.abs(p.z)<A.goalW/2+1.6&&p.y<A.goalH+1.8&&Math.abs(p.x)>A.L/2-A.fillet-2.5;}
function attachWall(A,c,inward){const up=nrm(inward),f0=v3(Math.cos(c.yaw),0,Math.sin(c.yaw)),upT=nrm(v3(-up.x*up.y,1-up.y*up.y,-up.z*up.y)),side=nrm(cross(up,upT)),into=Math.max(.35,-dot(f0,up)),f=nrm(v3(upT.x*into+side.x*dot(f0,side),upT.y*into+side.y*dot(f0,side),upT.z*into+side.z*dot(f0,side))),sp=Math.max(6,c.speed*.92);
 c.onWall=true;c.onGround=false;c.wallTime=0;c.up=up;c.fwd=f;c.vx=f.x*sp;c.vy=f.y*sp;c.vz=f.z*sp;c.canDodge=false;c.events.push('wall');}
function stepWall(A,c,input,dt){let up=c.up,f=nrm(v3(c.fwd.x-up.x*dot(c.fwd,up),c.fwd.y-up.y*dot(c.fwd,up),c.fwd.z-up.z*dot(c.fwd,up)));
 let v=v3(c.vx,c.vy,c.vz),sp=dot(v,f);const turn=lerp(2.6,1.2,clamp(Math.abs(sp)/VBOOST,0,1))*clamp(Math.abs(sp)/3,0,1);f=nrm(rotateAbout(f,up,-input.steer*turn*dt));
 const want=input.throttle;if(want>0&&sp<VMAX)sp=Math.min(VMAX,sp+ACC*want*dt);else if(want<0)sp=Math.max(-8,sp-ACC*-want*dt);let boosting=false;if(input.boost&&c.boost>0&&sp>=0){sp=Math.min(VBOOST,sp+BOOST_ACC*dt);c.boost=Math.max(0,c.boost-BOOST_USE*dt);boosting=true;}
 const g=v3(0,-G_CAR,0),gn=dot(g,up),gt=v3(g.x-up.x*gn,g.y-up.y*gn,g.z-up.z*gn);sp=clamp(sp+dot(gt,f)*dt,-10,VBOOST+3);const side=cross(up,f),lat=dot(v,side)*Math.max(0,1-8*dt)+dot(gt,side)*dt;
 v=v3(f.x*sp+side.x*lat,f.y*sp+side.y*lat,f.z*sp+side.z*lat);let p=v3(c.x+v.x*dt,c.y+v.y*dt,c.z+v.z*dt);
 // stick to the shell surface (contact point), refresh the normal
 for(let k=0;k<2;k++){const d=shellSDF(A,p.x,p.y,p.z),n=shellNormal(A,p.x,p.y,p.z);p=v3(p.x-n.x*d,p.y-n.y*d,p.z-n.z*d);up=v3(-n.x,-n.y,-n.z);}
 c.x=p.x;c.y=Math.max(0,p.y);c.z=p.z;c.up=up;c.fwd=nrm(v3(f.x-up.x*dot(f,up),f.y-up.y*dot(f,up),f.z-up.z*dot(f,up)));c.vx=v.x;c.vy=v.y;c.vz=v.z;c.boosting=boosting;c.speed=Math.abs(sp);c.wheel+=sp*dt/.42;
 c.wallTime=(c.wallTime||0)+dt;if(up.y>.96&&c.y<.35&&(v.y<=0||c.wallTime>.25)){/* back on the floor */c.wallTime=0;c.onWall=false;c.onGround=true;c.y=0;c.vy=0;c.yaw=Math.atan2(c.fwd.z,c.fwd.x);c.up=v3(0,1,0);return boosting;}
 const tooSlow=Math.abs(sp)<4.5&&up.y<.55,roof=up.y<-.25,mouth=nearMouth(A,p);
 if(input.jump||tooSlow||roof||mouth){c.onWall=false;c.onGround=false;const push=input.jump?JUMP*.85:1.2;c.vx+=up.x*push;c.vy+=up.y*push;c.vz+=up.z*push;c.x+=up.x*.3;c.y+=up.y*.3;c.z+=up.z*.3;c.airTime=0;c.canDodge=!!input.jump;c.yaw=Math.atan2(c.fwd.z,c.fwd.x);c.pitch=Math.asin(clamp(c.fwd.y,-1,1));if(input.jump)c.events.push('jump');}
 return boosting;}
function stepCar(A,c,input,dt,rng){if(c.onWall){const b=stepWall(A,c,input,dt);return b;}const ax=carAxes(c),speedF=c.vx*ax.f.x+c.vz*ax.f.z,speedR=c.vx*ax.r.x+c.vz*ax.r.z;let boosting=false;
 if(c.onGround){
  // Preserve a fraction of lateral inertia when the chassis turns under braking.
  const turn=lerp(3.35,input.handbrake?2.65:1.45,clamp(Math.abs(speedF)/VBOOST,0,1))*(speedF>=0?1:-1)*clamp(Math.abs(speedF)/3,0,1);c.yaw=wrap(c.yaw+input.steer*turn*dt);
  let f=speedF;const want=input.throttle;if(want>0&&f<VMAX)f=Math.min(VMAX,f+ACC*want*dt);else if(want<0)f=Math.max(-10,f+(f>0?-30:-ACC)*-want*dt);else f*=1-1.1*dt;
  if(input.boost&&c.boost>0&&f>=0){f=Math.min(VBOOST,f+BOOST_ACC*dt);c.boost=Math.max(0,c.boost-BOOST_USE*dt);boosting=true;}else if(f>VMAX)f=Math.max(VMAX,f-6*dt);
  const ax2=carAxes(c),slip=input.handbrake?clamp(Math.abs(speedF)/14,0,1)*.42:0;
  const lateral=speedR+(c.vx*ax2.r.x+c.vz*ax2.r.z-speedR)*slip;
  const side=lateral*Math.max(0,1-(input.handbrake?4.8:10)*dt);
  if(slip&&Math.abs(side)>Math.abs(speedR))f=Math.sign(f)*Math.sqrt(Math.max(0,f*f+speedR*speedR-side*side));c.vx=ax2.f.x*f+ax2.r.x*side;c.vz=ax2.f.z*f+ax2.r.z*side;c.vy=0;c.y=0;c.pitch*=.8;c.roll*=.8;
  if(input.jump&&c.jumpReady<=0){c.onGround=false;c.vy=JUMP;c.airTime=0;c.canDodge=true;c.jumpReady=.35;c.events.push('jump');}
 }else{
  c.airTime+=dt;c.vy-=G_CAR*dt;
  if(input.boost&&c.boost>0){const d=input.aim||{x:ax.f.x*.7,y:.7,z:ax.f.z*.7},l=Math.hypot(d.x,d.y,d.z)||1;c.vx+=d.x/l*BOOST_ACC*dt;c.vy+=d.y/l*BOOST_ACC*dt;c.vz+=d.z/l*BOOST_ACC*dt;c.boost=Math.max(0,c.boost-BOOST_USE*dt);boosting=true;c.pitch=lerp(c.pitch,Math.atan2(d.y/l,Math.hypot(d.x,d.z)/l),.15);if(Math.hypot(d.x,d.z)>.1)c.yaw=wrap(c.yaw+wrap(Math.atan2(d.z,d.x)-c.yaw)*.12);}
  if(input.dodge&&c.canDodge&&c.airTime<1.4){c.canDodge=false;const dir=input.dodgeDir||{x:ax.f.x,z:ax.f.z},l=Math.hypot(dir.x,dir.z)||1;c.vx+=dir.x/l*DODGE;c.vz+=dir.z/l*DODGE;c.vy=Math.max(c.vy*.3,1.2);c.flip=.62;c.flipAxis={x:dir.x/l,z:dir.z/l};c.events.push('dodge');}
  if(c.flip>0)c.flip=Math.max(0,c.flip-dt);else c.pitch=lerp(c.pitch,clamp(Math.atan2(c.vy,Math.max(4,Math.hypot(c.vx,c.vz)))*.6,-.6,.6),.05);
  const hs=Math.hypot(c.vx,c.vz);if(hs>VBOOST+4){c.vx*=(VBOOST+4)/hs;c.vz*=(VBOOST+4)/hs;}
 }
 c.jumpReady=Math.max(0,c.jumpReady-dt);c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;
 if(!c.onGround&&c.y<=0){c.y=0;c.vy=0;c.onGround=true;c.flip=0;c.pitch=0;c.roll=0;}
 // arena walls for the car body (a sphere at body height); cars stay on the floor plane
 const body={x:c.x,y:Math.max(1.5,c.y+1.5),z:c.z},/* V272: body sphere clear of the floor so wall contacts are seen as walls */v={x:c.vx,y:c.vy,z:c.vz},preSpeed=Math.hypot(c.vx,c.vz),f0={x:Math.cos(c.yaw),y:0,z:Math.sin(c.yaw)};const hit=collideWorld(A,body,v,1.45,.25,.3);
 {const hl=Math.hypot(hit?.normal?.x||0,hit?.normal?.z||0),hn=hl>1e-3?{x:hit.normal.x/hl,y:0,z:hit.normal.z/hl}:null;if(hit&&hn&&c.onGround&&hit.normal.y<.99&&preSpeed>7.5&&-(f0.x*hn.x+f0.z*hn.z)>.3&&!nearMouth(A,body)&&input.wallOk!==false){/* V272 climb: carried up the floor fillet onto the wall */c.speed=preSpeed;attachWall(A,c,hn);c.y=.9;stepWall(A,c,input,dt);return c.boosting;}}if(hit){c.x=body.x;c.z=body.z;c.vx=v.x;c.vz=v.z;if(!c.onGround){c.y=Math.max(0,body.y-1.5);c.vy=v.y;}if(hit.normal&&Math.abs(hit.normal.x)>.3&&c.onGround&&Math.hypot(c.vx,c.vz)>3)c.yaw=wrap(c.yaw+wrap(Math.atan2(c.vz,c.vx)-c.yaw)*.25);}
 const hs=Math.hypot(c.vx,c.vz);if(hs>VBOOST+3){c.vx*=(VBOOST+3)/hs;c.vz*=(VBOOST+3)/hs;}c.boosting=boosting;c.speed=Math.hypot(c.vx,c.vz);c.wheel+=(c.vx*Math.cos(c.yaw)+c.vz*Math.sin(c.yaw))*dt/.42;c.up={x:-Math.cos(c.yaw)*Math.sin(c.pitch),y:Math.cos(c.pitch),z:-Math.sin(c.yaw)*Math.sin(c.pitch)};c.fwd={x:Math.cos(c.yaw)*Math.cos(c.pitch),y:Math.sin(c.pitch),z:Math.sin(c.yaw)*Math.cos(c.pitch)};return boosting;}
// closest point on a car's oriented box to p
function carBoxContact(c,p){if((c.onWall||!c.onGround)&&c.up){const u=c.up,f=c.fwd,r=cross(u,f),o={x:c.x+u.x*CAR.hgt*.5,y:c.y+u.y*CAR.hgt*.5,z:c.z+u.z*CAR.hgt*.5},d={x:p.x-o.x,y:p.y-o.y,z:p.z-o.z},qf=clamp(dot(d,f),-CAR.len/2,CAR.len/2),qr=clamp(dot(d,r),-CAR.wid/2,CAR.wid/2),qu=clamp(dot(d,u),-CAR.hgt/2,CAR.hgt/2);return{x:o.x+f.x*qf+r.x*qr+u.x*qu,y:o.y+f.y*qf+r.y*qr+u.y*qu,z:o.z+f.z*qf+r.z*qr+u.z*qu,front:qf>CAR.len/2-.05};}
 const ax=carAxes(c),cy=c.y+CAR.hgt*.5,dx=p.x-c.x,dy=p.y-cy,dz=p.z-c.z,lf=dx*ax.f.x+dz*ax.f.z,lr=dx*ax.r.x+dz*ax.r.z,qf=clamp(lf,-CAR.len/2,CAR.len/2),qr=clamp(lr,-CAR.wid/2,CAR.wid/2),qy=clamp(dy,-CAR.hgt/2,CAR.hgt/2);
 return{x:c.x+ax.f.x*qf+ax.r.x*qr,y:cy+qy,z:c.z+ax.f.z*qf+ax.r.z*qr,front:qf>CAR.len/2-.05};}
// ---------------------------------------------------------------- boost pads
function padsFor(A){const L=A.L,W=A.W,big=[[-L/2+6,-W/2+5],[-L/2+6,W/2-5],[L/2-6,-W/2+5],[L/2-6,W/2-5],[0,-W/2+3.5],[0,W/2-3.5]],small=[];for(const fx of[-.32,0,.32])for(const fz of[-.28,.28])small.push([fx*L,fz*W]);for(const fx of[-.16,.16])small.push([fx*L,0]);
 return[...big.map(([x,z])=>({x,z,big:true,amount:100,respawn:10,ready:0})),...small.map(([x,z])=>({x,z,big:false,amount:12,respawn:4,ready:0}))];}
// ---------------------------------------------------------------- skill from player data
function skillOf(p,teamStrength){const roles=p?.naturalRoles?.length?p.naturalRoles:p?.roles||[p?.position];let base=roles?.some(r=>['ST','LW','RW','AM','CF'].includes(r))?.72:roles?.some(r=>['CM','DM','LM','RM'].includes(r))?.68:roles?.includes('GK')?.6:.64;const rating=Number(p?.rating);if(Number.isFinite(rating))base=clamp(rating>10?(rating-45)/55:(rating-4)/6,.35,.95);
 base+=clamp(((Number(teamStrength)||75)-75)/200,-.08,.08);return{drive:clamp(base,.3,.95),aim:clamp(base+.04,.3,.96),aerial:clamp(base-.06+(roles?.includes('GK')?.05:0),.25,.92),defend:clamp(base+(roles?.some(r=>['CB','LB','RB','DM','GK'].includes(r))?.06:0),.3,.95)};}

// ---------------------------------------------------------------- match
function create(options={}){
 const n=clamp(Math.round(options.perSide)||2,1,5),A=arenaFor(n),rng=(()=>{let g=random(options.seed);const f=()=>g();f.reseed=v=>{g=random(v);};return f;})(),open=(()=>{const r=random((options.seed>>>0)^0x5bd1e995),a=r();/* match character: tight (.7) … open end-to-end (1.9) */return a<.22?.7+r()*.25:a<.5?.95+r()*.3:1.3+r()*.8;})(),seconds=clamp(Number(options.seconds)||120,30,300),sides=options.sides||[{},{}];/* V318 scripted score: the studio asks for a final score; the AI plays it out (see need()) and the studio keeps the seed that lands on it exactly */const script=Array.isArray(options.script)&&options.script.length===2&&options.script.every(v=>Number.isFinite(Number(v)))?options.script.map(v=>clamp(Math.round(Number(v)),0,12)):null;
 const teams=[0,1].map(t=>({name:sides[t].name||('Team '+(t+1)),strength:sides[t].strength,players:(sides[t].players||[]).slice(0,n)}));
 const cars=[];for(let t=0;t<2;t++)for(let i=0;i<n;i++){const p=teams[t].players[i]||{id:t+'-'+i,name:(teams[t].name||'')+' '+(i+1)},sk=skillOf(p,teams[t].strength);cars.push({id:cars.length,team:t,slot:i,player:p,skill:sk,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,flip:0,flipAxis:null,onGround:true,onWall:false,up:{x:0,y:1,z:0},fwd:{x:1,y:0,z:0},airTime:0,canDodge:false,jumpReady:0,boost:33,boosting:false,wheel:0,speed:0,events:[],ai:{role:'support',react:.05+(1-sk.drive)*.2,next:0,plan:null,noise:{x:0,z:0}}});}
 const ball={x:0,y:A.ballR,z:0,vx:0,vy:0,vz:0},pads=padsFor(A),score=[0,0],events=[],frames=[],touches=[];let clock=0,phase='kickoff',phaseT=0,overtime=false,lastTouch=null,prevTouch=null,winner=null;
 const dirOf=t=>t===0?1:-1;const need=t=>script?script[t]-score[t]:null;const pressOf=t=>script?clamp(need(t)/Math.max(.3,(seconds-clock)/seconds*(script[0]+script[1]+1)*.8),0,2):0;/* team 0 attacks +x */
 function kickoffPositions(){ball.x=0;ball.y=A.ballR;ball.z=0;ball.vx=ball.vy=ball.vz=0;const flipZ=rng()<.5?1:-1,D=Math.min(A.L*.36,15+n*1.5);
  // slot 0 takes the kickoff head-on, slot 1/2 diagonal, slot 3 last man, slot 4 wide back; the other team is the point mirror
  const spots=[[D,0],[D*1.05,A.W*.3],[D*1.05,-A.W*.3],[A.L*.44,0],[A.L*.3,A.W*.36]];
  for(const c of cars){const s=spots[c.slot]||spots[0],d=dirOf(c.team);c.x=-d*s[0];c.z=-d*s[1]*flipZ;c.yaw=Math.atan2(0-c.z,0-c.x);c.vx=c.vz=c.vy=0;c.y=0;c.onGround=true;c.onWall=false;c.up={x:0,y:1,z:0};c.boost=33;c.speed=0;c.flip=0;c.pitch=0;c.roll=0;c.flipAxis=null;c.canDodge=false;c.jumpReady=0;c.airTime=0;c.fwd={x:Math.cos(c.yaw),y:0,z:Math.sin(c.yaw)};c.ai.dodgeAt=null;c.ai.plan=null;c.ai.progress=null;c.ai.recoverUntil=0;c.ai.reverse=false;c.ai.flight=null;c.ai.airCooldown=0;}
  for(const p of pads)p.ready=0;lastTouch=null;prevTouch=null;}
 kickoffPositions();
 const predict=(steps=150,stride=3)=>{const b={...ball},out=[];for(let i=0;i<steps;i++){for(let k=0;k<stride;k++)stepBall(A,b,DT,null);out.push({t:(i+1)*stride*DT,x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz});}return out;};
 // ---------------- AI
 function think(time,pred){for(const t of[0,1]){const mine=cars.filter(c=>c.team===t),d=dirOf(t),ownGoal={x:-d*A.L/2,z:0};
   // roles: closest sensible attacker first, the car nearest own goal is the last man
   const rank=mine.map(c=>({c,score:Math.hypot(c.x-ball.x,c.z-ball.z)+(Math.sign(ball.x-c.x)!==d?7:0)-c.boost*.02+(c.ai.recoverUntil>time?25:0)+(Math.abs(c.x)>A.L/2?20:0)+(n>1&&lastTouch?.car===c.id?Math.max(0,1-(time-lastTouch.t)/1.0)*4.5:0)})).sort((a,b)=>a.score-b.score);
   /* V318 role hysteresis: the current attacker keeps the ball unless a team-mate is clearly better placed — no two cars swapping chase/defend every few frames */
   {const cur=rank.findIndex(r=>r.c.ai.role==='attack'&&r.c.ai.recoverUntil<=time);if(cur>0&&rank[cur].score<rank[0].score+4.5&&time-(rank[cur].c.ai.roleAt||0)<6){rank.unshift(...rank.splice(cur,1));}}
   const flyer=mine.find(c=>c.ai.flight&&!c.onGround);if(flyer){const k=rank.findIndex(r=>r.c===flyer);rank.unshift(...rank.splice(k,1));}
   const last=(n>1?rank.slice(1).map(r=>r.c):mine).slice().sort((a,b)=>Math.hypot(a.x-ownGoal.x,a.z)-Math.hypot(b.x-ownGoal.x,b.z))[0];
   rank.forEach((r,i)=>{const nr=i===0?'attack':(r.c===last&&n>1?'last':'support');if(nr==='attack'&&r.c.ai.role!=='attack')r.c.ai.roleAt=time;r.c.ai.role=nr;});if(n===1){const c=rank[0].c,opp=cars.find(o=>o.team!==t),mineD=Math.hypot(c.x-ball.x,c.z-ball.z),oppD=Math.hypot(opp.x-ball.x,opp.z-ball.z),ownHalf=Math.sign(ball.x)===-d;c.ai.role=oppD+2<mineD&&(ownHalf||Math.sign(ball.vx)===-d)&&Math.sign(c.x-ball.x)===d?'last':'attack';}
   /* the closest car of the team that is beaten (goal-side of nobody) recovers to goal instead of chasing from behind */for(const r of rank)if(r.c.ai.role==='attack'&&Math.sign(ball.x-r.c.x)===-d&&Math.abs(ball.x-r.c.x)>6&&n>1)r.c.ai.role='support';if(!mine.some(c=>c.ai.role==='attack'))rank[0].c.ai.role='attack';}
  for(const c of cars){const sk=c.skill,d=dirOf(c.team),oppGoal={x:d*A.L/2,z:0},ownGoal={x:-d*A.L/2,z:0},role=c.ai.role;let plan;
   if(role==='attack'){// earliest reachable predicted ball point, approached from behind (relative to the target)
    let target=null;for(const p of pred){const reach=Math.hypot(p.x-c.x,p.z-c.z)-A.ballR-1.2,timeNeed=reach/Math.max(12,Math.min(VBOOST,(c.speed+VMAX)/2+(c.boost>15?6:0)))+.15;if(Math.abs(p.x)<A.L/2-.8&&p.y<A.ballR+3.2+sk.aerial*2.5&&timeNeed<=p.t){target=p;break;}}target=target||pred[Math.min(pred.length-1,12)];
    const danger=Math.abs(target.x-ownGoal.x)<A.L*.32&&Math.sign(ball.vx)===-d;const aimAt=danger?{x:target.x,z:Math.sign(target.z||1)*A.W*.48}:(()=>{/* V287: aim at the corner away from the nearest defender (a centred shot is an easy save) */const opp=cars.filter(o=>o.team!==c.team).sort((a,b)=>Math.hypot(a.x-oppGoal.x,a.z)-Math.hypot(b.x-oppGoal.x,b.z))[0],side=opp&&Math.abs(opp.x-oppGoal.x)<A.L*.25?(opp.z>0?-1:1):(target.z>0?-1:1);return{x:oppGoal.x,z:clamp(side*A.goalW*(.30+.08*sk.aim)+(rng()-.5)*A.goalW*(1-sk.aim)*.35,-A.goalW*.4,A.goalW*.4)};})();
    const ux=target.x-aimAt.x,uz=target.z-aimAt.z,ul=Math.hypot(ux,uz)||1,off=A.ballR+CAR.len*.55;plan={kind:'hit',x:target.x+ux/ul*off,z:target.z+uz/ul*off,ball:target,aim:aimAt,t:target.t};}
   else if(role==='last'&&n>1&&open>1.3&&Math.sign(ball.x)===d&&Math.abs(ball.x)>A.L*.18){plan={kind:'support',x:clamp(ball.x-d*A.L*.22,-A.L*.37,A.L*.37),z:clamp(ball.z*.4,-A.W*.3,A.W*.3)};}
   else if(role==='last'){const back=(.8+.15*(1-sk.defend))*open*(1+.9*Math.min(1.5,pressOf(1-c.team)))/* scripted: a side chasing goals pins the defence further out */,gx=ownGoal.x+d*A.L*.08*back,gz=clamp(ball.z*.35,-A.goalW*.45,A.goalW*.45);plan={kind:'guard',x:gx,z:gz};const shot=pred.find(p=>Math.sign(p.x-ownGoal.x)===d&&Math.abs(p.x-ownGoal.x)<A.L*.18);if(shot&&Math.abs(shot.z)<A.goalW*.7)plan={kind:'save',x:shot.x,z:shot.z+(script&&need(1-c.team)<=0?0:(rng()-.5)*A.goalW*(.3*Math.max(0,open-.9)+(script?.4*Math.min(1,pressOf(1-c.team)):0))*(1.15-sk.defend)),ball:shot,t:shot.t};/* open matches: keepers read shots less cleanly */}
   else{/* V287: one support car runs ahead to the far post for rebounds and crosses, the others hold behind the ball */const runner=n>1&&c.slot%2===1&&Math.sign(ball.x)===d,sx=runner?clamp(ball.x+d*A.L*.14,-A.L*.37,A.L*.37):clamp(ball.x-d*(7+c.slot*1.2)/open,-A.L*.37,A.L*.37),sz=runner?clamp(-Math.sign(ball.z||1)*A.goalW*.45,-A.W*.42,A.W*.42):clamp(ball.z*.35+(c.slot%2?1:-1)*A.W*.22,-A.W*.42,A.W*.42);plan={kind:'support',x:sx,z:sz};const pad=pads.filter(p=>p.ready<=time&&p.big).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];if(c.boost<40&&pad&&Math.hypot(pad.x-c.x,pad.z-c.z)<A.L*.3)plan={kind:'pad',x:pad.x,z:pad.z};}
   /* V287 detour: a car that is goal-side of the opponents' end (ball between it and its own goal) never drives
      straight through the ball — it swings past the side of the ball first, so it stops knocking it into its own net */
   {const ahead0=(c.x-ball.x)*d;if(ahead0>-.5&&Math.abs(ball.x-ownGoal.x)<A.L*.3&&role!=='support')plan={kind:'recover',x:clamp(ball.x-d*(A.ballR+CAR.len*.9),-A.L/2+3.4,A.L/2-3.4),z:ball.z};/* beaten near our goal: get goal-side of the ball first */}
   {const ahead=(c.x-ball.x)*d,tx=plan.x-c.x,tz=plan.z-c.z,tl=Math.hypot(tx,tz)||1,bx=ball.x-c.x,bz=ball.z-c.z,along=(bx*tx+bz*tz)/tl,perp=Math.abs(bx*tz-bz*tx)/tl,clear=A.ballR+CAR.wid*.75+.6;
    if(ahead>-.5&&along>0&&along<tl+1&&perp<clear&&ball.y<A.ballR+2.2&&Math.hypot(bx,bz)<26){const side=Math.sign(c.z-ball.z)||(ball.z>0?-1:1);plan={...plan,x:ball.x-d*.5,z:clamp(ball.z+side*(clear+1.6),-A.W/2+3.4,A.W/2-3.4),detour:true};}}
   /* V318: support and guard cars shadow the play instead of parking: a slow drift around their spot */
   if(plan.kind==='support'||plan.kind==='guard'){const w=time*.55+c.id*1.9;plan.x+=Math.sin(w)*(plan.kind==='guard'?1.2:2.4);plan.z+=Math.cos(w*.8)*(plan.kind==='guard'?2:3.2);}
   // aim noise (execution) shrinks with skill
   const e=(1-sk.drive)*(role==='attack'?.7:1.4);c.ai.noise={x:(rng()-.5)*e,z:(rng()-.5)*e};plan.x=clamp(plan.x,-A.L/2+3.4,A.L/2-3.4);plan.z=clamp(plan.z,-A.W/2+3.4,A.W/2-3.4);if((role==='attack'||role==='last'&&plan.kind==='save')&&c.onGround&&c.boost>26&&!mineFlying(c.team)&&time>(c.ai.airCooldown||0)){const air=airIntercept(c,pred,A,time);if(air)plan.air=air;}c.ai.plan=plan;}
  /* V334 keeper read: when the predicted path ends in our net, the team-mate who can get there first (goal-side, in time)
     drops everything and attacks the ball on that path — a real save attempt, not a car parked off the line. */
  for(const t of[0,1]){const d=dirOf(t),goalLine=-d*A.L/2,entry=pred.findIndex(q=>(q.x-goalLine)*d<0&&Math.abs(q.z)<A.goalW/2+A.ballR&&q.y<A.goalH+A.ballR);if(entry<0)continue;
   const path=pred.slice(0,entry+1).filter(q=>Math.abs(q.x-goalLine)<A.L*.3);if(!path.length)continue;let best=null;
   for(const c of cars){if(c.team!==t||c.ai.flight&&!c.onGround)continue;const sk=c.skill;for(const q of path){const gap=(q.x-c.x)*d;/* must come from the goal side (a car arriving from upfield would knock it in) */if(gap<.6)continue;const reach=Math.hypot(q.x-c.x,q.z-c.z)-A.ballR-1,need=Math.max(0,reach)/Math.max(14,Math.min(VBOOST,(c.speed+VMAX)/2+(c.boost>10?5:0)))+.12+(1-sk.defend)*.12;if(need<=q.t&&q.y<A.ballR+2.6+sk.aerial*2.2){if(!best||need-q.t<best.slack)best={c,q,slack:need-q.t};break;}}}
   if(!best){/* nobody in time: the nearest car to goal still sprints to the line under the ball */const q=pred[entry],c=cars.filter(o=>o.team===t&&(o.x-goalLine)*d<(q.x-goalLine)*d+A.L*.12&&(q.x-o.x)*d>-1).sort((a,b)=>Math.hypot(a.x-goalLine,a.z-q.z)-Math.hypot(b.x-goalLine,b.z-q.z))[0];if(c&&!(c.ai.flight&&!c.onGround))best={c,q:{...q,x:goalLine+d*1.5},slack:1};}
   if(!best)continue;const c=best.c,q=best.q,loose=script&&need(1-t)>0?(rng()-.5)*A.goalW*.5*Math.min(1,pressOf(1-t)):(rng()-.5)*A.goalW*.12*(1-c.skill.defend);
   const out={x:-d*A.L*.5,z:0},ax=out.x-q.x,az=q.z*3-out.z;c.ai.plan={kind:'save',x:clamp(q.x-d*(A.ballR*.4),-A.L/2+2.2,A.L/2-2.2),z:clamp(q.z+loose,-A.W/2+3.4,A.W/2-3.4),ball:q,t:q.t,aim:{x:d*A.L*.3,z:Math.sign(q.z||1)*A.W*.45}/* clear to the side wall */};c.ai.role=c.ai.role==='attack'?'attack':'last';if(c.onGround&&q.y>A.ballR+2.4&&c.boost>20&&!mineFlying(t)&&time>(c.ai.airCooldown||0)){const air=airIntercept(c,pred,A,time);if(air)c.ai.plan.air=air;}}}
 function sk_(c){return c.skill.aim;}
 function mineFlying(team){return cars.some(c=>c.team===team&&c.ai.flight&&!c.onGround);}
 function airIntercept(c,pred,A,time){const d=dirOf(c.team),sk=c.skill;if(ball.y<A.ballR+1.5&&ball.vy<3)return null;let best=null;
  for(const b of pred){if(b.t<.55)continue;if(b.t>1.35)break;if(b.y<A.ballR+2.4||b.y>7+sk.aerial*4||Math.abs(b.x)>A.L/2-2.5||Math.abs(b.z)>A.W/2-3)continue;const behind=A.ballR+CAR.len*.35,px=b.x-d*behind,pz=b.z,dx=px-c.x,dz=pz-c.z,dist=Math.hypot(dx,dz),angle=Math.abs(wrap(Math.atan2(dz,dx)-c.yaw)),maxRise=JUMP*b.t+.5*(BOOST_ACC-G_CAR)*b.t*b.t,need=Math.max(0,b.y-.65-c.y);
   if(angle>.72||dist>c.speed*b.t+4*b.t*b.t+4||dist>24||need>maxRise+.3||c.boost/BOOST_USE<b.t*.60)continue;
   if((b.x-c.x)*d<-2&&c.ai.role!=='last')continue;const merit=b.t+angle*.25+Math.abs(dist-c.speed*b.t)*.025;if(!best||merit<best.merit)best={x:px,y:b.y-.65,z:pz,arrival:time+b.t,launch:time,merit};}
  return best;}
 function flightInput(c,time){const a=c.ai,flight=a.flight,remaining=Math.max(.16,flight.arrival-time),b=pred[Math.min(pred.length-1,Math.max(0,Math.round(remaining/.05)-1))],d=dirOf(c.team);
  if(b&&remaining>.18){flight.x=lerp(flight.x,b.x-d*(A.ballR+CAR.len*.3),.09);flight.y=lerp(flight.y,b.y-.65,.09);flight.z=lerp(flight.z,b.z,.09);}
  const gain=2/(remaining*remaining),aim={x:(flight.x-c.x-c.vx*remaining)*gain,y:(flight.y-c.y-c.vy*remaining)*gain+G_CAR,z:(flight.z-c.z-c.vz*remaining)*gain},past=time-flight.arrival,close=Math.hypot(ball.x-c.x,ball.y-c.y-.6,ball.z-c.z);
  const boost=time-flight.launch<1.65&&past<.22&&c.boost>0&&c.y<A.H-3&&aim.y>-.5,inp={throttle:0,steer:0,boost,jump:false,dodge:false,aim};
  if(close<A.ballR+2.1&&c.canDodge&&past>-.22&&ball.y<c.y+2&&Math.abs(wrap(Math.atan2(ball.z-c.z,ball.x-c.x)-c.yaw))<.65){inp.dodge=true;inp.dodgeDir={x:ball.x-c.x+d*1.4,z:ball.z-c.z};}
  return inp;}
 function control(c,time){let p=c.ai.plan;if(c.ai.sideFlip&&c.onGround&&!c.ai.dodgeAt&&c.jumpReady<=0)c.ai.sideFlip=null;const flight=c.ai.flight;if(flight){if(c.onGround&&time-flight.launch>.12){c.ai.flight=null;c.ai.airCooldown=time+1.3;}else if(!c.onGround&&!c.onWall)return flightInput(c,time);}

  // A goal is a temporary drive-through space, never a parking/target point. Exit through its mouth first.
  if(!c.onWall&&Math.abs(c.x)>A.L/2-1.5){const sign=Math.sign(c.x),mouth=A.goalW/2-2.0;p={kind:'exit',x:sign*(A.L/2-7),z:0};}
  const a=c.ai;if(!a.progress)a.progress={at:time,x:c.x,z:c.z};if(time-a.progress.at>=1.1){const moved=Math.hypot(c.x-a.progress.x,c.z-a.progress.z),wanted=p&&Math.hypot(p.x-c.x,p.z-c.z)>3.5;if(moved<.6&&wanted&&!c.onWall&&c.onGround){a.recoverUntil=time+1.35;a.escapeSign=Math.abs(c.z)>A.W*.25?-Math.sign(c.z):c.slot%2?1:-1;}a.progress={at:time,x:c.x,z:c.z};}
  if(a.recoverUntil>time&&c.onGround&&!c.onWall&&p?.kind!=='exit'){const ax=carAxes(c),back=(A.L/2-Math.abs(c.x)<5&&Math.sign(ax.f.x)===Math.sign(c.x))||Math.abs(c.z)>A.W/2-4&&Math.sign(ax.f.z)===Math.sign(c.z);return{throttle:back?-1:1,steer:a.escapeSign*.65,boost:false,jump:false,dodge:false,wallOk:false};}
if(!p)return{throttle:0,steer:0};if(c.onWall){const u=c.up,f=c.fwd,tgt={x:p.x-c.x,y:(p.kind==='hit'?ball.y:0)-c.y,z:p.z-c.z},tp={x:tgt.x-u.x*dot(tgt,u),y:tgt.y-u.y*dot(tgt,u),z:tgt.z-u.z*dot(tgt,u)},ang=Math.atan2(dot(cross(f,nrm(tp)),u),dot(f,nrm(tp))),bd=Math.hypot(ball.x-c.x,ball.y-c.y,ball.z-c.z);return{throttle:1,steer:clamp(-ang*2.4,-1,1),boost:c.boost>10&&Math.abs(ang)<.4,jump:bd<A.ballR+4.5&&p.kind!=='pad',dodge:false};}let tx=p.x+c.ai.noise.x,tz=p.z+c.ai.noise.z;
  /* V272: never drive through the ball toward your own goal — when the ball lies on the straight path and we are on its wrong side, go round it on our side */
  {const d=c.team===0?1:-1,wrongSide=(c.x-ball.x)*d>-.5,sx=tx-c.x,sz=tz-c.z,l2=sx*sx+sz*sz||1,u=clamp(((ball.x-c.x)*sx+(ball.z-c.z)*sz)/l2,0,1),px=c.x+sx*u-ball.x,pz=c.z+sz*u-ball.z,clear=A.ballR+2.4;
   if(wrongSide&&u>0&&u<1&&Math.hypot(px,pz)<clear&&ball.y<A.ballR+2.5){const side=Math.sign(c.z-ball.z)||(c.slot%2?1:-1),wz=clamp(ball.z+side*(A.ballR+4.2),-A.W/2+2.2,A.W/2-2.2);tx=ball.x-d*1.2;tz=Math.abs(wz-ball.z)<A.ballR+3?ball.z-side*(A.ballR+4.2):wz;c.ai.detour=true;}else c.ai.detour=false;}
  if(p.kind==='hit'&&Math.hypot(tx-c.x,tz-c.z)<4.5&&(ball.x-c.x)*dirOf(c.team)>.2&&Math.abs(wrap(Math.atan2(ball.z-c.z,ball.x-c.x)-c.yaw))<.55){tx=ball.x+(p.aim.x-ball.x)*.28;tz=ball.z+(p.aim.z-ball.z)*.28;}
  /* V318 shot line: line up behind the ball on the ball→aim line (a staging point further back when the approach angle is
     wrong, so the car arrives straight) and drive through it when lined up — no orbiting, no side-swipes. */
  if(p.kind==='hit'&&!c.ai.detour&&c.onGround&&p.aim&&ball.y<A.ballR+2.2){const bx=ball.x-c.x,bz=ball.z-c.z,bd=Math.hypot(bx,bz)||1,ax=p.aim.x-ball.x,az=p.aim.z-ball.z,al=Math.hypot(ax,az)||1,ux=ax/al,uz=az/al,mis=Math.acos(clamp((bx*ux+bz*uz)/bd,-1,1));
   if(mis<.42&&bd<11){tx=ball.x+ux*2;tz=ball.z+uz*2;c.ai.direct=true;}
   else if(mis<1.6&&bd>3.5&&bd<22){const back=A.ballR+CAR.len*.55+clamp(bd*.45,2,9)*Math.min(1,mis/.9);tx=clamp(ball.x-ux*back,-A.L/2+3.4,A.L/2-3.4);tz=clamp(ball.z-uz*back,-A.W/2+3.4,A.W/2-3.4);c.ai.direct=false;}
   else c.ai.direct=false;}
  /* V334 commit: the ball is right in front and a touch now would not send it back toward our own goal — take the touch.
     Drive at the contact point on the far side from where we want it to go (bent toward the aim as much as the angle
     allows) instead of steering for a staging point and sliding past the ball. */
  c.ai.commit=false;if((p.kind==='hit'||p.kind==='save'||p.kind==='recover'||p.kind==='guard')&&c.onGround&&!c.onWall&&ball.y<A.ballR+1.6){const d=dirOf(c.team),bx=ball.x-c.x,bz=ball.z-c.z,bd=Math.hypot(bx,bz)||1,toB=Math.abs(wrap(Math.atan2(bz,bx)-c.yaw)),push=(bx/bd)*d,ownDist=Math.abs(ball.x+d*A.L/2),nearOwn=ownDist<A.L*.3;
   const reach=A.ballR+CAR.len*.5+Math.max(3.5,c.speed*.38);
   if(bd<reach&&toB<.75&&(push>-.05||!nearOwn&&push>-.45&&Math.abs(ball.z)>A.goalW*.3)){let ux=bx/bd,uz=bz/bd;if(p.aim&&push>.1){const ax=p.aim.x-ball.x,az=p.aim.z-ball.z,al=Math.hypot(ax,az)||1,mix=clamp(.35+.4*sk_(c),0,.75);ux=ux*(1-mix)+ax/al*mix;uz=uz*(1-mix)+az/al*mix;const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;}
    tx=ball.x-ux*A.ballR*.55;tz=ball.z-uz*A.ballR*.55;c.ai.commit=true;c.ai.detour=false;}}
  const dx=tx-c.x,dz=tz-c.z,dist=Math.hypot(dx,dz),ang=wrap(Math.atan2(dz,dx)-c.yaw),sk=c.skill,inp={throttle:1,steer:clamp(ang*2.6,-1,1),boost:false,jump:false,dodge:false};
  /* V318: reverse only for a short back-up (≤1.1 s, close target), never long backwards drives across the pitch */{const free=p.kind==='exit'||Math.abs(c.x)>A.L/2-6;if(!a.reverse&&Math.abs(ang)>(p.kind==='exit'&&c.speed<3?1.0:2.2)/* V334: pinned on a post inside the goal: back out */&&(dist<9||free&&dist<14)&&(free||time>(a.reverseBan||0))){a.reverse=true;a.reverseAt=time;}else if(a.reverse&&(Math.abs(ang)<1.15||dist>(free?18:12)||!free&&time-a.reverseAt>1.1)){if(!free&&time-a.reverseAt>1.1)a.reverseBan=time+1.5;a.reverse=false;}}if(a.reverse){inp.throttle=-1;inp.steer=clamp(-wrap(ang+Math.PI)*2.6,-1,1);}else if(Math.abs(ang)>1.2)inp.throttle=.55;
  if(p.kind==='guard'||p.kind==='support'){if(dist<2.5){inp.throttle=0;}else if(dist<7)inp.throttle=.5;}
  inp.wallOk=p.kind==='hit'&&Math.abs(ball.x)<A.L/2-5;inp.handbrake=Math.abs(ang)>.8&&c.speed>9;
  if(c.ai.commit){a.reverse=false;inp.throttle=1;inp.steer=clamp(ang*3.2,-1,1);inp.handbrake=Math.abs(ang)>.9&&c.speed>12;}
  /* V334 side touch: the ball is alongside (not in front) and a touch would not go toward our goal — slide the car round onto it
     (handbrake), and when it is within reach, side-flip into it rather than driving past it. */
  if(!c.ai.commit&&!a.reverse&&c.onGround&&!c.onWall&&(p.kind==='hit'||p.kind==='save'||p.kind==='recover')&&ball.y<A.ballR+1.4){const d=dirOf(c.team),bx=ball.x-c.x,bz=ball.z-c.z,bd=Math.hypot(bx,bz)||1,rel=wrap(Math.atan2(bz,bx)-c.yaw),push=bx/bd*d;
   const nearOwnS=Math.abs(ball.x+d*A.L/2)<A.L*.35;if(Math.abs(rel)>.75&&Math.abs(rel)<2.1&&push>(nearOwnS?.25:-.1)&&bd<A.ballR+CAR.wid*.5+5){inp.steer=Math.sign(rel);inp.handbrake=c.speed>7;inp.throttle=c.speed>14?.2:.8;inp.boost=false;
    if(bd<A.ballR+CAR.wid*.5+2.3&&c.jumpReady<=0&&!c.ai.sideFlip){inp.jump=true;c.ai.dodgeAt=time+.07;c.ai.sideFlip={x:bx,z:bz};}}}

  /* V318: ball close but behind the shoulder: slow down and pivot (handbrake) instead of a wide loop around it */
  if(p.kind==='hit'&&!a.reverse&&Math.hypot(ball.x-c.x,ball.z-c.z)<8&&Math.abs(ang)>1.2&&c.speed>5){inp.throttle=.3;inp.handbrake=true;}
  const urgent=(p.kind==='hit'||p.kind==='save')&&!c.ai.detour;if(urgent&&Math.abs(ang)<.35&&dist>6&&c.boost>8&&c.onGround)inp.boost=rng()<.55+sk.drive*.4;if(p.kind==='pad'&&Math.abs(ang)<.3)inp.boost=false;
  // contact moves: jump/aerial at a high ball, dodge into a low ball when close and lined up
  const b=ball,bd=Math.hypot(b.x-c.x,b.z-c.z),toBall=wrap(Math.atan2(b.z-c.z,b.x-c.x)-c.yaw);
  if(urgent&&c.onGround&&bd<4.6+A.ballR&&Math.abs(toBall)<.5&&b.y<A.ballR+1.4&&c.jumpReady<=0&&rng()<.18+sk.aim*.35){inp.jump=true;c.ai.dodgeAt=time+.08;}
  /* V318: a defender on the shot line jumps to block a ball coming at bonnet/roof height instead of letting it fly past */
  if((p.kind==='save'||p.kind==='guard')&&c.onGround&&c.jumpReady<=0){const rx=ball.x-c.x,rz=ball.z-c.z,rd=Math.hypot(rx,rz),closing=-(rx*ball.vx+rz*ball.vz)/(rd||1);if(rd<7.5&&closing>6&&ball.y>A.ballR+.7&&ball.y<A.ballR+4.2&&rd/closing<.55){inp.jump=true;if(ball.y>A.ballR+2)c.ai.dodgeAt=null;}}
  if(p.air&&c.onGround&&c.jumpReady<=0&&!mineFlying(c.team)&&time>(c.ai.airCooldown||0)){inp.jump=true;inp.boost=true;c.ai.flight={...p.air};events.push({type:'aerial',at:time,car:c.id,team:c.team,arrival:p.air.arrival,target:{x:p.air.x,y:p.air.y,z:p.air.z}});}
  if(!c.onGround){if(c.ai.dodgeAt&&time>=c.ai.dodgeAt&&c.canDodge){inp.dodge=true;const aim=p.aim||{x:b.x+(b.x-c.x),z:b.z+(b.z-c.z)};inp.dodgeDir=c.ai.sideFlip?{x:b.x-c.x,z:b.z-c.z}:{x:b.x-c.x+(aim.x-b.x)*.15,z:b.z-c.z+(aim.z-b.z)*.15};c.ai.dodgeAt=null;c.ai.sideFlip=null;}
   }
  return inp;}
 // ---------------- contacts
 function carBall(c,time,quiet=false){const q=carBoxContact(c,ball);let dx=ball.x-q.x,dy=ball.y-q.y,dz=ball.z-q.z,d=Math.hypot(dx,dy,dz);if(d>=A.ballR)return false;
  if(d<1e-3){/* ball centre inside the hitbox (deep, fast contact): push out through the nearest face along car→ball */dx=ball.x-c.x;dz=ball.z-c.z;dy=.3;d=Math.hypot(dx,dy,dz)||1;dx/=d;dy/=d;dz/=d;d=1e-3;const q2={x:ball.x-dx*A.ballR,y:ball.y-dy*A.ballR,z:ball.z-dz*A.ballR};dx=ball.x-q2.x;dy=ball.y-q2.y;dz=ball.z-q2.z;d=Math.hypot(dx,dy,dz)||1;}
  const nx=dx/d,ny=dy/d,nz=dz/d,pen=Math.max(0,A.ballR-d);ball.x+=nx*pen;ball.y+=ny*pen;ball.z+=nz*pen;const rvx=ball.vx-c.vx,rvy=ball.vy-c.vy,rvz=ball.vz-c.vz,vn=rvx*nx+rvy*ny+rvz*nz;if(vn<0){const m=A.ballMass,M=CAR.mass,j=-(1.55)*vn/(1/m+1/M);ball.vx+=j*nx/m;ball.vy+=j*ny/m;ball.vz+=j*nz/m;c.vx-=j*nx/M*.35;c.vz-=j*nz/M*.35;}
  // "punch": an extra impulse along car→ball (flattened), stronger with relative speed — gives shots their pop
  const rel=Math.hypot(rvx,rvy,rvz),px=ball.x-c.x,pz=ball.z-c.z,py=(ball.y-(c.y+CAR.hgt*.4))*(c.onGround?.35:.8),pl=Math.hypot(px,py,pz)||1,punch=clamp(rel,0,46)*.30*(.9+.25*open)*(c.flip>0?1.3:1);
  if(!quiet&&(!c.lastHit||time-c.lastHit>.12)){ball.vx+=px/pl*punch;ball.vy+=Math.max(0,py/pl*punch)+(c.flip>0?1.5:0);ball.vz+=pz/pl*punch;c.lastHit=time;const speed=Math.hypot(ball.vx,ball.vy,ball.vz);touches.push({t:time,car:c.id,team:c.team,speed});if(lastTouch?.car!==c.id)prevTouch=lastTouch;lastTouch={car:c.id,team:c.team,t:time};events.push({type:'touch',at:time,car:c.id,team:c.team,speed:+speed.toFixed(1),x:ball.x,y:ball.y,z:ball.z,airborne:!c.onGround&&!c.onWall,aerial:!!c.ai.flight,carY:c.y,power:speed>26?'shot':speed>14?'hit':'touch'});}
   if(!quiet&&c.lastHit===time)intentTouch(c,time);
  return true;}
 /* V318 touch intent: a player directs a clean touch (skill-limited, never more than a plausible correction of the
    physical bounce): a shot at the chosen corner, a pass into a team-mate's run, a lofted cross from the byline into
    the box, or a clearance to the side wall. Contested, aerial-wild and weak touches stay purely physical. */
 function intentTouch(c,time){const d=dirOf(c.team),sk=c.skill,hs=Math.hypot(ball.vx,ball.vz);if(hs<9||c.onWall||!c.ai.plan)return;
  const opp=cars.filter(o=>o.team!==c.team),mates=cars.filter(o=>o.team===c.team&&o!==c);
  if(opp.some(o=>Math.hypot(o.x-ball.x,o.z-ball.z)<3.2&&Math.abs(o.y-ball.y)<2.5))return;/* 50-50: pure physics */
  const fwd=ball.x*d,laneFree=(tx,tz)=>!opp.some(o=>{const sx=tx-ball.x,sz=tz-ball.z,l2=sx*sx+sz*sz||1,u=clamp(((o.x-ball.x)*sx+(o.z-ball.z)*sz)/l2,0,1);return Math.hypot(ball.x+sx*u-o.x,ball.z+sz*u-o.z)<2.6;});
  let kind=null,tx=0,tz=0,loft=0;
  const wide=Math.abs(ball.z)>A.goalW*.62&&fwd>A.L*.27,goalX=d*A.L/2;
  const mate=mates.map(m=>({m,ahead:(m.x-ball.x)*d,dist:Math.hypot(m.x-ball.x,m.z-ball.z)})).filter(o=>o.ahead>-(wide?10:3)&&o.dist>5&&o.dist<35&&Math.abs(o.m.x)<A.L/2-2).sort((a,b)=>(b.m.x*d)-(a.m.x*d))[0];
  if(wide&&(mate||rng()<.7)){kind='cross';tx=goalX-d*(5+rng()*4);tz=mate?clamp(mate.m.z+mate.m.vz*.36,-A.goalW*.42,A.goalW*.42):(rng()-.5)*A.goalW*.6;loft=6+rng()*4;}
  else if(mate&&fwd>-A.L*.15&&rng()<(fwd>A.L*.25&&Math.abs(ball.z)<A.goalW*.8?.15:.55)){const lead=clamp(mate.dist/Math.max(hs,12),.18,.76);tx=mate.m.x+mate.m.vx*lead+d*2;tz=mate.m.z+mate.m.vz*lead;if(laneFree(tx,tz))kind='pass';}
  if(!kind&&fwd>-A.L*.05&&c.ai.plan.aim){kind='shot';tx=c.ai.plan.aim.x;tz=c.ai.plan.aim.z;}
  if(!kind&&fwd<=-A.L*.05){kind='clear';tx=d*A.L*.3;tz=Math.sign(ball.z||(rng()-.5))*A.W*.4;}
  if(!kind)return;
  const cur=Math.atan2(ball.vz,ball.vx),want=Math.atan2(tz-ball.z,tx-ball.x),delta=wrap(want-cur);if(Math.abs(delta)>(kind==='shot'&&script?1.15+.3*Math.min(1,pressOf(c.team)):1.15))return;/* not physically reachable from this contact */
  const press=script&&kind==='shot'?pressOf(c.team):0,maxTurn=(kind==='shot'?.32+.38*sk.aim+.4*Math.min(1.5,press):kind==='clear'?.6:.45+.3*sk.aim),err=(rng()-.5)*.22*(1.1-sk.aim)*(1-.5*Math.min(1,press)),turn=clamp(delta,-maxTurn,maxTurn)+err,a=cur+turn;
  let sp=hs;if(kind==='pass'){const dist=Math.hypot(tx-ball.x,tz-ball.z);sp=clamp(Math.min(hs,dist*1.15+9),12,hs);}if(kind==='cross')sp=clamp(hs,16,26);if(kind==='shot'&&press>.6)sp=Math.max(sp,24);
  ball.vx=Math.cos(a)*sp;ball.vz=Math.sin(a)*sp;if(loft)ball.vy=Math.max(ball.vy,loft);
  events.push({type:'intent',at:time,car:c.id,team:c.team,kind});}
 function carCar(a,b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=2.25;if(d>=min||d<1e-6||Math.abs(a.y-b.y)>1.6)return;const nx=dx/d,nz=dz/d,pen=(min-d)/2;a.x-=nx*pen;a.z-=nz*pen;b.x+=nx*pen;b.z+=nz*pen;const rv=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(rv<0){const j=-rv*.9/2;a.vx-=j*nx;a.vz-=j*nz;b.vx+=j*nx;b.vz+=j*nz;}}
 // After a goal/full-time, release boost and let airborne cars land under the same physics.
 function settleCars(time){for(const c of cars){c.ai.flight=null;c.events.length=0;stepCar(A,c,{throttle:0,steer:0,boost:false,jump:c.onWall,wallOk:false},DT,rng);}for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)carCar(cars[i],cars[j]);for(const c of cars)carBall(c,time,true);}
 // ---------------- loop
 const record=()=>{const f=new Float32Array(6+cars.length*25);f[0]=clock;f[1]=ball.x;f[2]=ball.y;f[3]=ball.z;f[4]=score[0];f[5]=score[1];let k=6;for(const c of cars){f[k++]=c.x;f[k++]=c.y;f[k++]=c.z;f[k++]=c.yaw;f[k++]=c.pitch;f[k++]=c.flip>0?1-c.flip/.62:0;f[k++]=c.flipAxis?Math.atan2(c.flipAxis.z,c.flipAxis.x):0;f[k++]=c.boosting?1:0;f[k++]=c.boost;f[k++]=c.wheel;f[k++]=c.speed;f[k++]=c.onGround?1:0;const U=c.up||{x:0,y:1,z:0},F=c.fwd||{x:Math.cos(c.yaw),y:0,z:Math.sin(c.yaw)};f[k++]=U.x;f[k++]=U.y;f[k++]=U.z;f[k++]=F.x;f[k++]=F.y;f[k++]=F.z;f[k++]=c.onWall?1:0;f[k++]=c.drift||0;f[k++]=c.driverOut||0;f[k++]=c.driver?.x??c.x;f[k++]=c.driver?.z??c.z;f[k++]=c.driver?.yaw??0;f[k++]=c.ai.flight?1:0;}frames.push(options.debug?{f,phase,overtime,plans:cars.map(c=>(c.ai.recoverUntil>time?'esc:':'')+(c.ai.plan?c.ai.plan.kind+(c.ai.plan.detour?'*':''):'-')+':'+c.ai.role)}:{f,phase,overtime});};

 // V272 full-time celebration: the winners drive to their own fans' end and drift donuts (tyre smoke), then the
 // drivers climb out and jump with their supporters; the losers roll to a stop and stay in their cars.
 const CELEB=Celebration.DURATION;function celebrate(t){Celebration.move(cars,A,n,winner,t,DT);
  ball.vx*=.98;ball.vz*=.98;stepBall(A,ball,DT,null);}
 let groundedFor=0,pred=predict(),time=0,goalPause=0,halt=false;/* V287: no 3-2-1 countdown — the video opens on BAŞLA and play starts at once */let KICKOFF_WAIT=.6;const GOAL_WAIT=4.2,SAFETY=seconds+120;events.push({type:'kickoff',at:0,wait:KICKOFF_WAIT});
 while(time<SAFETY+180){
  if(phase==='kickoff'){phaseT+=DT;if(phaseT>=KICKOFF_WAIT){phase='play';phaseT=0;}}
  else if(phase==='goal'){phaseT+=DT;stepBall(A,ball,DT,null);settleCars(time);if(phaseT>=GOAL_WAIT){if(options.allowDraw===true&&clock>=seconds){winner=score[0]===score[1]?null:score[0]>score[1]?0:1;phase='end';phaseT=0;events.push({type:'fulltime',at:time,score:score.slice(),draw:winner==null});}else if(winner!==null){phase='end';phaseT=0;events.push({type:'fulltime',at:time,score:score.slice()});}else if(clock>=seconds&&!overtime&&score[0]!==score[1]){/* V334: a goal on the buzzer decides it */winner=score[0]>score[1]?0:1;phase='end';phaseT=0;events.push({type:'fulltime',at:time,score:score.slice()});}else{if(clock>=seconds&&!overtime&&options.allowDraw!==true){/* V334: level after a buzzer goal: straight into overtime (no one-frame restart) */overtime=true;events.push({type:'overtime',at:time});}phase='kickoff';phaseT=0;/* V318: each kickoff can start its own random stream (scripted score search picks segment by segment) */{const k=events.filter(e=>e.type==='goal').length;if(Array.isArray(options.kickSeeds)&&options.kickSeeds[k]!=null)rng.reseed(options.kickSeeds[k]);}kickoffPositions();pred=predict();KICKOFF_WAIT=1.2;events.push({wait:1.2,type:'kickoff',at:time});}}}
  else if(phase==='end'){phaseT+=DT;settleCars(time);groundedFor=cars.every(c=>c.onGround&&!c.onWall&&c.y<.1)?groundedFor+DT:0;if(winner!=null&&phaseT>.35&&groundedFor>=.08){phase='celebrate';phaseT=0;events.push({type:'celebrate',at:time,team:winner});}else if(winner==null&&phaseT>3)break;}
  else if(phase==='celebrate'){phaseT+=DT;celebrate(phaseT);if(phaseT>CELEB)break;}
  if(phase==='play'){clock+=DT;
   if(Math.round(time*60)%6===0){pred=predict();think(time,pred);}
   for(const c of cars){c.events.length=0;const inp=control(c,time);stepCar(A,c,inp,DT,rng);for(const p of pads)if(p.ready<=time&&Math.hypot(p.x-c.x,p.z-c.z)<(p.big?2.2:1.4)&&c.boost<100&&c.onGround){c.boost=Math.min(100,c.boost+p.amount);p.ready=time+p.respawn;events.push({type:'pad',at:time,car:c.id,big:p.big});}for(const e of c.events)events.push({type:e,at:time,car:c.id});}
   for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)carCar(cars[i],cars[j]);
   {const order=(Math.round(time*60)%2)?cars.slice().reverse():cars;for(const c of order)carBall(c,time);}if(options.onStep)options.onStep(time,cars,ball,A);/* fair: no team always resolves last */
   const hit=stepBall(A,ball,DT,null);if(hit&&hit.speed>4)events.push({type:hit.post?'post':hit.net?'net':'bounce',at:time,speed:+hit.speed.toFixed(1),x:ball.x,y:ball.y,z:ball.z});
   // goal: the whole ball over the line inside the mouth
   if(Math.abs(ball.x)>A.L/2+A.ballR&&Math.abs(ball.z)<A.goalW/2&&ball.y<A.goalH){const scoredOn=ball.x>0?1:0,team=1-scoredOn;score[team]++;const credit=touches.slice().reverse().find(t=>t.team===team&&time-t.t<4)/* V272: a shot deflected in by a defender is credited to the shooter */,scorer=credit?cars[credit.car]:null,own=!credit&&lastTouch&&lastTouch.team!==team?cars[lastTouch.car]:null,assist=scorer&&prevTouch&&prevTouch.team===team&&prevTouch.car!==scorer.id&&time-prevTouch.t<6?cars[prevTouch.car]:null,shotSpeed=Math.hypot(ball.vx,ball.vy,ball.vz);
    events.push({type:'goal',at:time,clock,team,scorer:scorer?.id??null,scorerName:scorer?.player?.name||null,own:!!own,ownBy:own?.id??null,assist:assist?.id??null,assistName:assist?.player?.name||null,speed:+(shotSpeed*3.6).toFixed(0),score:score.slice(),overtime});
    phase='goal';phaseT=0;if(overtime)winner=team;if(options.haltAtGoal&&events.filter(e=>e.type==='goal').length>=options.haltAtGoal)halt=true;}
   if(clock>=seconds&&!overtime&&phase==='play'){if(Math.abs(ball.y)<A.ballR+.5||clock>=seconds+3){/* buzzer when the ball is grounded or after 3 s of grace */if(score[0]!==score[1]){winner=score[0]>score[1]?0:1;phase='end';phaseT=0;events.push({type:'fulltime',at:time,score:score.slice()});}else if(options.allowDraw===true){phase='end';phaseT=0;events.push({type:'fulltime',at:time,score:score.slice(),draw:true});}else{overtime=true;events.push({type:'overtime',at:time});phase='kickoff';phaseT=0;kickoffPositions();pred=predict();events.push({type:'kickoff',at:time,wait:KICKOFF_WAIT});}}}
   if(overtime&&clock>=SAFETY&&phase==='play'){phase='end';phaseT=0;events.push({type:'fulltime',at:time,score:score.slice(),draw:true});}}
  record();time+=DT;if(halt)break;}
 if(winner===null&&score[0]!==score[1])winner=score[0]>score[1]?0:1;
 const duration=(frames.length-1)*DT;
 function frameAt(t){const x=clamp(t/DT,0,frames.length-1),i=Math.min(frames.length-2,Math.floor(x)),u=x-i,a=frames[i].f,b=frames[i+1].f,L=(k)=>a[k]+(b[k]-a[k])*u,Ly=k=>a[k]+wrap(b[k]-a[k])*u;
  const out={time:t,clock:frames[i].phase===frames[i+1].phase?L(0):a[0]/* V334: no clock creep across a phase change */,ball:{x:L(1),y:Math.max(A.ballR,L(2))/* V318: a whistle mid-bounce froze the ball inside the floor */,z:L(3)},score:[a[4],a[5]],phase:frames[i].phase,overtime:frames[i].overtime,cars:[]};let k=6;for(const c of cars){out.cars.push({id:c.id,team:c.team,slot:c.slot,player:c.player,x:L(k),y:L(k+1),z:L(k+2),yaw:Ly(k+3),pitch:L(k+4),flip:a[k+5]>0&&b[k+5]>0?L(k+5):a[k+5],flipDir:a[k+6],boosting:a[k+7]>.5,boost:a[k+8],wheel:L(k+9),speed:L(k+10),onGround:a[k+11]>.5,up:{x:L(k+12),y:L(k+13),z:L(k+14)},fwd:{x:L(k+15),y:L(k+16),z:L(k+17)},onWall:a[k+18]>.5,drift:L(k+19),driverOut:L(k+20),driver:{x:L(k+21),z:L(k+22),yaw:a[k+23]},aerialFlight:a[k+24]>.5});k+=25;}return out;}
 const goals=events.filter(e=>e.type==='goal');
 return{debugFrames:options.debug?frames:undefined,version:'carball-v274',seed:options.seed>>>0,perSide:n,arena:A,pads,teams,cars:cars.map(c=>({id:c.id,team:c.team,slot:c.slot,player:c.player,skill:c.skill})),seconds,score:score.slice(),winner,duration,events,goals,touches,frameAt,dt:DT,carSize:CAR,
  analysis:{basis:'seeded-physics-with-ai-drivers',shots:events.filter(e=>e.type==='touch'&&e.power==='shot').length,touches:touches.length,overtime:events.some(e=>e.type==='overtime')}};
}
/* V318 scripted score. A match is a chain of kickoff segments (every kickoff resets cars, ball, boost and pads), so the
   search picks, segment by segment, a random stream whose play ends in a goal for a side that still needs one, at a
   sensible time (goals spread over the match), and finally a last segment that runs to the buzzer without a goal.
   Everything on screen is the normal physics and AI; only the choice of streams is searched. Yields progress; returns
   the options for create() (or null when the score is out of reach in this time). */
function* scriptSearch(base,target,limits){const t=target.map(v=>Math.max(0,Math.round(Number(v)||0))),G=t[0]+t[1],seconds=clamp(Number(base.seconds)||120,30,300),per=(limits&&limits.perSegment)||24;
 const r=random(((base.seed>>>0)^0x2545f491)||7),seeds=[],out={...base,allowDraw:true,script:t};delete out.kickSeeds;let seed0=base.seed>>>0,prevClock=0,tries=0;
 if(G>maxGoals(seconds))return null;
 for(let i=0;i<=G;i++){let ok=false;
  for(let k=0;k<per&&!ok;k++){tries++;const cand=Math.floor(r()*4294967295)>>>0||1;const o={...out,seed:i===0?cand:seed0,kickSeeds:i===0?[]:seeds.concat(i>0?[]:[])};if(i>0){o.kickSeeds=seeds.slice();o.kickSeeds[i]=cand;}
   if(i<G)o.haltAtGoal=i+1;const c=create(o);yield{tries,goal:i,of:G};
   if(i<G){const g=c.goals[i];if(!g||g.overtime)continue;const sc=g.score,ideal=seconds*(i+1)/(G+1),sp=seconds/(G+1),strict=k<per*.6;
    if(sc[0]>t[0]||sc[1]>t[1])continue;if(g.clock<prevClock+2||g.clock>seconds-(G-i-1)*5-3)continue;if(strict&&Math.abs(g.clock-ideal)>sp*.6)continue;
    ok=true;prevClock=g.clock;if(i===0)seed0=cand;else seeds[i]=cand;}
   else{if(c.score[0]===t[0]&&c.score[1]===t[1]){ok=true;if(i===0)seed0=cand;else seeds[i]=cand;}}}
  if(!ok)return null;}
 return{...out,seed:seed0,kickSeeds:seeds};}
function maxGoals(seconds){return Math.max(2,Math.floor(seconds/9));}
function scripted(base,target,limits){const it=scriptSearch(base,target,limits);let v=it.next();while(!v.done)v=it.next();return v.value?create(v.value):null;}
return{create,scriptSearch,scripted,maxGoals,arenaFor,skillOf,shellSDF,CAR,version:'carball-v274'};
});
