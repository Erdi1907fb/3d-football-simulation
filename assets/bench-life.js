/* V441 life beside the pitch: substitutes, coach, warm-up, stewards, the substitution walk and the officials between their signals.
 *
 * The bench used to jump up and down on stiff legs in one beat and the coach slid along the line. Now every one of them has a path in
 * metres and seconds, walks and runs with the captured gait of the players and stands like a person (people-motion.js).
 *
 * A goal: the bench of the scoring side bursts up in a wave, sprints to the touchline, jumps, two embrace, the coach runs off along the
 * line; the other bench sinks into itself. For goals that change the state of the match the film shows it for a moment (shot()), as
 * television does, with the pictures of the instant of the goal. Everything depends on the instant alone; nothing changes the length
 * of the film, the score or the players on the pitch. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./people-motion.js'),require('./football-animation.js'),require('./body-proportions.js'),require('./vendor/three.min.js'));else r.Next90Bench=f(r.Next90People,r.SekmeFootballAnimation,r.Next90Proportions,r.THREE);})(typeof globalThis!=='undefined'?globalThis:this,function(People,Motion,P,T){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const u=clamp((x-a)/((b-a)||1e-9));return u*u*(3-2*u);},noise=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);},turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const covered=(t,ramp)=>{const u=clamp(t/ramp);return t<=0?0:t<ramp?ramp*(u*u*u-u*u*u*u/2):ramp/2+(t-ramp);};
const SHOT=1.3,RISE=.34,FEET=.42,GAIT=2*Math.PI/2.15,PITCH=Math.PI;
/* a way in the plane: accelerates, holds the pace, brakes in front of the end */
function way(ax,az,bx,bz,t,pace,ramp=.4){const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<.02)return{x:bx,z:bz,speed:0,done:t>0?1:0,dir:null,length:0,far:0};let d=pace*covered(t,ramp),v=t<=0?0:pace*smooth(0,ramp,t);const brake=Math.min(l,pace*.30),q=l-brake;if(d>q){const u=d-q;v*=Math.exp(-u/brake);d=q+brake*(1-Math.exp(-u/brake));}return{x:ax+dx/l*d,z:az+dz/l*d,speed:v,done:d/l,dir:Math.atan2(dx,dz),length:l,far:d};}
const face=(from,to,q)=>from+turn(from,to)*q;
/* ------------------------------------------------------------------ the bench of the side that scored */
const HUGS=new Set([0,1,4,5]);
function burst(item,t,o){const n=k=>noise(item.seat*5.13+item.team*17.7+k*3.31),{base,seat}=item,front=seat<8,delay=.05+.17*n(1)+(front?.02*seat:.12),up=smooth(delay,delay+RISE,t),z0=base.z-FEET*up,end=o.until+1.4*n(2);
 const stand={x:base.x,z:z0,heading:PITCH,speed:0,travel:0,seat:1-up,stroll:true,manner:{stand:n(3)<.55?'up':'wild',walk:'walkCalm',run:'runJoy',mirrored:n(4)>.5,at:n(5)*7,w:up,jump:front&&HUGS.has(seat)?0:.20+.10*n(6),since:Math.max(0,t-delay-RISE)}};
 if(!front){/* the second row has no way out: it jumps where it stands */const down=smooth(end,end+.7,t);return{...stand,z:base.z-FEET*up*(1-down),seat:Math.max(1-up,down),manner:{...stand.manner,w:up*(1-down)}};}
 const mid=item.cx+(base.x-item.cx)*.62,pair=HUGS.has(seat)?(seat%2?-1:1):0,mateX=pair?item.cx+(base.x+pair*.75-item.cx)*.62:0,goal=pair?{x:mateX-pair*.21,z:35.15+.5*noise(Math.floor(seat/2)*7.7+item.team)+pair*.085}:{x:mid,z:34.75+.9*n(7)},go=delay+RISE*.72,A={x:base.x,z:base.z-FEET},out=way(A.x,A.z,goal.x,goal.z,t-go,3.5+.8*n(8),.32),look=pair?(pair>0?Math.PI/2:-Math.PI/2):Math.atan2(o.goal.x-goal.x,o.goal.z-goal.z);
 if(t>end){/* back to the seat, turns round, sits down */const back=way(goal.x,goal.z,A.x,A.z,t-end,1.35+.2*n(9),.5),arrive=end+back.length/1.35+.45,sit=smooth(arrive+.35,arrive+1.05,t);let h=face(look,back.dir??PITCH,smooth(end-.1,end+.5,t));h=face(h,PITCH,smooth(arrive-.25,arrive+.45,t));return{...stand,x:back.x,z:mix(back.z,base.z,sit),heading:h,speed:back.speed,travel:out.length+back.far,seat:sit,manner:{...stand.manner,stand:'calm',w:1-sit,jump:0}};}
 const near=smooth(.62,.96,out.done),hug=pair&&near>.02?[{arm:0,who:pair>0?seat+1:seat-1,at:[-.05,.40,-.135],w:near},{arm:1,who:pair>0?seat+1:seat-1,at:[.03,.50,-.135],w:near}]:null;
 return{...stand,x:t>go?out.x:base.x,z:t>go?out.z:z0,heading:face(face(PITCH,out.dir??PITCH,smooth(go-.05,go+.3,t)),look,near),speed:out.speed,travel:out.far,seat:1-up,hug,manner:{...stand.manner,stand:pair?'joy':stand.manner.stand,jump:pair?.16*near:stand.manner.jump*near,since:pair?Math.max(0,t-1.0):Math.max(0,t-go-out.length/3.6)}};}
function seated(item){return{x:item.base.x,z:item.base.z,heading:PITCH,speed:0,travel:0,seat:1,stroll:true,manner:null};}
/* how a waiting substitute sits: 0 elbows on the knees, 1 leaning back with folded arms, 2 hands on the thighs, 3 watching with the chin on a hand;
   grief 0..1 pulls the head into the hands */
function sit(a,item,t,w,grief=0){if(w<.003)return;const was=w<.999?Motion.begin(a,'seat'):null,n=k=>noise(item.seat*3.17+item.team*11.3+k*2.71),kind=Math.floor(n(1)*4),slow=Math.sin(t*(.45+.3*n(2))+n(3)*6),slower=Math.sin(t*(.21+.1*n(4))+n(5)*6),Q=()=>new T.Quaternion(),X=(x,y=0,z=0)=>new T.Euler(x,y,z),lean=[.50,-.12,.16,.42][kind]*(1-grief)+.66*grief+.02*slow,wide=[.20,.10,.13,.16][kind];
 a.body.position.set(0,0,0);a.body.quaternion.identity();a.waist.quaternion.setFromEuler(X(lean,.05*slower,.02*slow));a.waist.position.set(0,P.waist(.61),0);
 const knee=a.legs.map((l,k)=>{const s=k?1:-1,foot=.10*(n(6+k)-.3);l.hip.quaternion.copy(a.waist.quaternion).invert().multiply(Q().setFromEuler(X(-Math.PI/2+.05,s*wide*1.3,0,'YXZ')));l.knee.quaternion.setFromEuler(X(Math.PI/2-.05+foot,0,0));l.boot.quaternion.setFromEuler(X(-foot,0,0));return l;});
 a.head.quaternion.setFromEuler(X(-lean*.72+.05+.45*grief,.30*slower*(1-grief),0));a.root.updateMatrixWorld(true);
 const thigh=(k,f,up=.05)=>{const l=knee[k],p=l.hip.getWorldPosition(new T.Vector3()).lerp(l.knee.getWorldPosition(new T.Vector3()),f);p.y+=up;return a.waist.worldToLocal(p).toArray();},arm=(k,at)=>Motion.solveArm(a,k,at,1),chest=(x,y,z)=>[x,y,z];
 if(grief>.5){arm(0,chest(-.055,.80,.13));arm(1,chest(.055,.80,.13));}
 else if(kind===0){const m=thigh(0,1.02).map((v,i)=>(v+thigh(1,1.02)[i])/2);arm(0,[m[0]-.03,m[1]+.03,m[2]+.10]);arm(1,[m[0]+.03,m[1]+.05,m[2]+.10]);}
 else if(kind===1){arm(0,chest(.13,.30,.21));arm(1,chest(-.13,.35,.22));}
 else if(kind===2){arm(0,thigh(0,.80));arm(1,thigh(1,.80));}
 else{arm(0,thigh(0,.95));arm(1,chest(.02,.665,.135));}
 if(was)Motion.blend(was,w);}
/* ------------------------------------------------------------------ the coach */
/* stands, walks two metres, stands: never slides. s is the clock of the film */
function patrol(item,s,ball){const n=k=>noise(item.team*23.1+k*4.7),period=8.5,q=s/period+n(1),i=Math.floor(q),u=(q-i)*period,spot=k=>item.base.x+(noise(k*3.3+item.team*9.1)-.5)*2.7,a=spot(i),b=spot(i+1),w=way(a,item.base.z,b,item.base.z,u-5.2,1.15,.5),watch=Math.atan2(ball.x-w.x,ball.z-w.z),walk=smooth(4.75,5.3,u)*(1-smooth(.80,1,w.done)),dir=w.dir??watch,kinds=['folded','hips','calm','behind'];let travel=0;for(let k=Math.max(0,i-3);k<i;k++)travel+=Math.abs(spot(k+1)-spot(k));
 return{x:w.x,z:w.z,heading:face(watch,dir,walk),speed:w.speed,travel:travel+w.far,stroll:true,manner:{stand:kinds[Math.floor(noise(i*1.9+item.team*5.3)*4)],walk:'walkCalm',w:.96,mirrored:n(2)>.5,at:n(3)*8}};}
function joyfulCoach(item,t,o,s){const sign=item.team?1:-1,home=patrol(item,s,o.goal),line={x:item.base.x+sign*6.6,z:34.9},go=.22,out=way(item.base.x,item.base.z,line.x,line.z,t-go,4.1,.45),look=Math.atan2(o.goal.x-line.x,o.goal.z-line.z),end=o.until-.6,near=smooth(.72,.98,out.done);
 if(t>end){const back=way(line.x,line.z,item.base.x,item.base.z,t-end,1.5,.5),rest=smooth(end+back.length/1.5,end+back.length/1.5+3.5,t);return{x:mix(back.x,home.x,rest),z:mix(back.z,home.z,rest),heading:face(face(look,back.dir,smooth(end-.1,end+.5,t)),home.heading,rest),speed:mix(back.speed,home.speed,rest),travel:out.length+back.far,stroll:true,manner:{stand:'calm',walk:'walkProud',w:1}};}
 return{x:out.x,z:out.z,heading:face(face(home.heading,out.dir,smooth(.10,go+.32,t)),look,near),speed:out.speed,travel:out.far,stroll:true,manner:{stand:'wild',walk:'walkUp',run:'runUp',w:smooth(.05,.3,t),jump:.13*near,since:Math.max(0,t-1.9)}};}
/* ------------------------------------------------------------------ warm-up: V446 three men in single file round a flat ring between the shelter and the photographers.
   The old oval ran through the kneeling photographer at x=44 (28 cm) and the men came within 42 cm of each other. x 27.2..41.2, z 36.45..38.05, one steady pace. */
const RING={x:34.2,half:6.2,z:37.25,r:.8,pace:2.35,gap:2.6};
function ringAt(d){const L=RING.half*2,A=Math.PI*RING.r,all=2*(L+A);d=((d%all)+all)%all;if(d<L)return{x:-RING.half+d,z:-RING.r,dir:0};d-=L;if(d<A){const w=d/RING.r;return{x:RING.half+Math.sin(w)*RING.r,z:-Math.cos(w)*RING.r,dir:w};}d-=A;if(d<L)return{x:RING.half-d,z:RING.r,dir:Math.PI};d-=L;const w=d/RING.r;return{x:-RING.half-Math.sin(w)*RING.r,z:Math.cos(w)*RING.r,dir:Math.PI+w};}
/* ctx.joy = seconds since the own goal: they slow to a stop where they are, cheer towards the goal and jog on */
function warmup(item,s,ctx={}){const sign=item.team?1:-1,joy=ctx.joy,halt=Number.isFinite(joy)&&joy>=0,from=s-(halt?joy:0),run=t=>t*RING.pace,stop=1.1,slow=halt?joy<stop?joy-joy*joy/(2*stop):stop/2:0,d=run(from+slow)+item.warmupSlot*RING.gap,q=ringAt(d),v=halt?RING.pace*Math.max(0,1-joy/stop):RING.pace,ahead=Math.PI/2-q.dir,x=sign*(RING.x+q.x*sign*sign),z=RING.z+q.z,way=sign>0?ahead:-ahead;
 const look=ctx.goal?Math.atan2(ctx.goal.x-x,ctx.goal.z-z):Math.PI,near=halt?smooth(.5,1.2,joy):0;return{x,z,heading:near?face(way,look,near):way,speed:v,travel:d,stroll:true,manner:halt?{stand:joy>5.5?'calm':noise(item.seat*2.9+item.team)<.55?'up':'wild',walk:'walkUp',run:'runUp',w:smooth(.05,.5,joy),jump:.15*near*(1-smooth(4.6,5.5,joy)),since:Math.max(0,joy-stop),at:noise(item.seat*5.1)*7}:null};}
/* where somebody is and how he carries himself. ctx={age,cheer,sad,until,clock,ball,goal,warm} */
function place(item,ctx){const q=item.kind==='coach'?ctx.cheer?joyfulCoach(item,ctx.age,ctx,ctx.clock):{...patrol(item,ctx.clock,ctx.ball)}:item.kind==='substitute'?ctx.warm?warmup(item,ctx.clock,{joy:ctx.joy,goal:ctx.goal}):ctx.cheer?burst(item,ctx.age,ctx):seated(item):null;if(!q)return null;
 if(item.kind==='coach'&&ctx.sad){const w=smooth(.5,1.4,ctx.age)*(1-smooth(6,7.5,ctx.age));if(w>.5)q.manner={stand:noise(item.team+ctx.seed*.37)<.5?'low':'hips',hands:noise(item.team+ctx.seed*.61)<.45?'head':null,walk:'walkLow',w:1};}
 q.gait=(q.travel||0)*GAIT;q.moving=q.speed>.2;q.lookAngle=0;return q;}
/* after poseActor: the seat */
function finish(a,item,q,ctx){if(item.kind==='substitute'&&q.seat>0){const grief=ctx.sad&&noise(item.seat*2.3+item.team+ctx.seed*.19)<.45?smooth(.5,1.1,ctx.age)*(1-smooth(7,8.5,ctx.age)):0;sit(a,item,ctx.clock,q.seat,grief);}}
/* ------------------------------------------------------------------ the short look at the bench */
/* the last moment of the group celebration, only when the goal turned the match and the bench has people */
function shot(state,atmosphere){const c=state.celebration;if(!c||c.stage!=='group'||!(c.left<SHOT)||!(c.beat+c.left>=2.2)||c.left<0||state.review||state.replay)return null;if(!['lead','late-lead','equaliser'].includes(atmosphere?.kind)||c.crushed&&c.beat+c.left<SHOT+1.35+1.1)return null;const bench=state.lineups?.[c.team]?.bench;if(!Array.isArray(bench)||bench.length<5)return null;return{team:c.team,age:SHOT-c.left,length:SHOT};}
function camera(cam,s,aspect){const sign=s.team?1:-1,cx=sign*16.5,narrow=aspect<1,u=smooth(0,s.length,s.age),from=narrow?{x:cx-sign*(4.9-.5*u),y:1.62,z:31.7+.5*u}:{x:cx-sign*(3.2-.6*u),y:1.7,z:30.6+.6*u},aim=new T.Vector3(cx-sign*(narrow?.4:0),1.16,mix(37.4,36.2,u));cam.fov=narrow?47:40;cam.position.set(from.x,from.y,from.z);cam.lookAt(aim);cam.userData.framingAim=aim;}
/* V448 the other side of a goal that decides the match: the beaten men on their knees. Shown instead of the bench, before it in a big match */
const SORROW=1.35;
function sorrow(state,atmosphere){const c=state.celebration;if(!c?.crushed||c.grab||!(c.left>=0)||state.review||state.replay)return null;const both=c.beat+c.left>=SHOT+SORROW+1.1&&shot({...state,celebration:{...c,left:SHOT-.01,beat:c.beat+c.left}},atmosphere),from=both?SHOT:0;if(c.stage!=='group'&&c.beat!==0||c.left<from||c.left>=from+SORROW)return null;
 const men=state.players.filter(p=>p.team!==c.team&&!p.dismissed),down=men.filter(p=>p.manner?.kneel>.2);if(!down.length)return null;const near=q=>men.filter(p=>p!==q).map(p=>({p,d:Math.hypot(p.x-q.x,p.z-q.z)})).filter(o=>o.d<7.5).sort((a,b)=>a.d-b.d),best=down.map(q=>({q,n:near(q)})).sort((a,b)=>b.n.filter(o=>o.p.manner?.kneel>.2).length*3+Math.min(3,b.n.length)-a.n.filter(o=>o.p.manner?.kneel>.2).length*3-Math.min(3,a.n.length)||a.q.id-b.q.id)[0];
 return{team:1-c.team,age:from+SORROW-c.left,length:SORROW,lead:best.q.id,ids:[best.q.id,...best.n.slice(0,2).map(o=>o.p.id)]};}
/* ------------------------------------------------------------------ somebody follows a list of [time,x,z]: corners are rounded, the pace is real */
function follow(keys,t,idle){const at=u=>{u=clamp(u,keys[0][0],keys.at(-1)[0]);let k=0;while(k<keys.length-2&&u>keys[k+1][0])k++;const[t0,x0,z0]=keys[k],[t1,x1,z1]=keys[k+1],f=t1>t0?clamp((u-t0)/(t1-t0)):1;return[x0+(x1-x0)*f,z0+(z1-z0)*f];},soft=u=>{let x=0,z=0,s=0;for(let i=-3;i<=3;i++){const w=4-Math.abs(i),p=at(u+i*.05);x+=p[0]*w;z+=p[1]*w;s+=w;}return[x/s,z/s];};
 const p=soft(t),a=soft(t-.03),b=soft(t+.03),vx=(b[0]-a[0])/.06,vz=(b[1]-a[1])/.06,speed=Math.hypot(vx,vz);let travel=0,last=null;for(let u=keys[0][0];u<=t+1e-6;u+=.1){const q=at(u);if(last)travel+=Math.hypot(q[0]-last[0],q[1]-last[1]);last=q;}if(last)travel+=Math.hypot(p[0]-last[0],p[1]-last[1]);const walk=smooth(.12,.6,speed);
 return{x:p[0],z:p[1],vx,vz,speed,heading:face(idle,speed>.05?Math.atan2(vx,vz):idle,walk),travel,gait:travel*GAIT,stroll:true,moving:speed>.2,lookAngle:0};}
/* officials between their signals: real legs when they move, a real stance when they wait */
const WAITING=new Set(['run','assistant',undefined,null]);
function official(p,i){if(!p)return p;const v=p.speed||0,back=Number.isFinite(p.vx)&&v>.4&&Math.sin(p.heading||0)*p.vx+Math.cos(p.heading||0)*p.vz<-.25*v;return{...p,stroll:true,backpedal:!!back,manner:WAITING.has(p.pose)&&!p.board&&v<.7?{stand:i===3?'behind':'calm',w:1,at:i*2.3}:null};}
return{SORROW,sorrow,place,finish,sit,shot,camera,follow,official,patrol,warmup,burst,RING,SHOT};});
