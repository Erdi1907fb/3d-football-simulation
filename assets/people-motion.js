/* V441 people around the football.
 *
 * Between the actions a football match is full of people who do nothing special: they walk back after conceding, stand with their
 * hands on their hips, throw their arms up on the way to the corner, embrace after the final whistle. The game used to draw those
 * moments with written joint angles on two stiff legs, so everybody looked like a shop-window dummy.
 *
 * This layer dresses the actors in captured manners (100STYLE, assets/mocap-people.js):
 *   stand()  a whole standing person, feet on the grass, weight shifting as captured;
 *   upper()  trunk, head and arms of a walking or running manner, read at the step the legs of the game are taking;
 *   living() a written gesture (heart hands, a salute, a fist pump) worn by a living body instead of a frozen one;
 *   leap(), spring() jumps with a crouch, a flight and a landing, and a beat that comes out of the knees.
 * It only draws. Positions, results and clocks belong to the engine and every pose depends on the instant alone (no history). */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./vendor/three.min.js'),require('./football-clips.js'),require('./player-acts.js'),require('./football-animation.js'),require('./body-proportions.js'));else r.Next90People=f(r.THREE,r.SekmeFootballClips,r.Next90Acts,r.SekmeFootballAnimation,r.Next90Proportions);})(typeof globalThis!=='undefined'?globalThis:this,function(T,Clips,Acts,Motion,P){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const u=clamp((x-a)/((b-a)||1e-9));return u*u*(3-2*u);},V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),ONE=Q(),UP=V(0,1,0),HIPS=.15,SOLE=.003;
const clip=name=>name&&Clips?.raw?.('people/'+name)||null,ready=()=>!!clip('calm'),cyc=(t,d)=>((t%d)+d)%d,noise=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const sole=l=>{const e=l.sole.matrixWorld.elements;return e[13]-Math.hypot(e[1],e[5],e[9]);},floorOf=a=>a.root.matrixWorld.elements[13];
const clock=(a,state)=>(state?.presentationTime??state?.time??state?.t??0)+(a.index||0)*1.73+(a.team||0)*.61;
/* ------------------------------------------------------------------ feet */
const feet=a=>{a.root.updateMatrixWorld(true);return a.legs.map(l=>({at:l.boot.getWorldPosition(V()),turn:l.boot.getWorldQuaternion(Q())}));};
/* bring the boots back to where they stood after hips or trunk have moved */
function replant(a,list,w=1){a.root.updateWorldMatrix(true,true);list.forEach((f,k)=>{if(!f)return;const l=a.legs[k],was=w<1?[l.hip.quaternion.clone(),l.knee.quaternion.clone(),l.boot.quaternion.clone()]:null;Motion.solveLeg(a,k,a.waist.worldToLocal(f.at.clone()),1);l.hip.updateWorldMatrix(true,true);l.boot.quaternion.copy(l.knee.getWorldQuaternion(Q()).invert().multiply(f.turn));if(was)['hip','knee','boot'].forEach((n,i)=>l[n].quaternion.copy(was[i].slerp(l[n].quaternion.clone(),w)));l.hip.updateWorldMatrix(true,true);});}
/* both boots flat on the grass: height from the sole, tilt out of the captured ankle */
function settle(a,w=1){a.root.updateMatrixWorld(true);const y0=floorOf(a),k=a.root.matrixWorld.elements[5]||1,low=Math.min(...a.legs.map(sole))-y0;a.body.position.y+=(SOLE-low)/k*w;a.root.updateMatrixWorld(true);
 const plan=a.legs.map(l=>{const h=sole(l)-y0,q=l.boot.getWorldQuaternion(Q()),f=V(0,0,1).applyQuaternion(q);if(h>.10)return null;const flat=Q().setFromAxisAngle(UP,Math.atan2(f.x,f.z)),at=l.boot.getWorldPosition(V());return{at,turn:q.clone().slerp(flat,1-smooth(.03,.10,h)),h};});
 /* a flat boot reaches less deep than a tilted one: the hips come down by what a stretched leg is missing */
 for(let pass=0;pass<3;pass++){replant(a,plan,w);a.root.updateMatrixWorld(true);let up=Infinity;a.legs.forEach((l,i)=>{const h=sole(l)-y0-SOLE,f=plan[i],on=f?1-smooth(.03,.10,f.h):0;if(on>.5)up=Math.min(up,h);if(f)f.at.y-=h*on;});if(up<Infinity&&up>.0004)a.body.position.y-=up/k*w;}replant(a,plan,w);}
/* ------------------------------------------------------------------ trunk */
/* turn the trunk about the hips to a wanted orientation in the actor's frame; the legs stay where they are */
function trunkTo(a,q,w=1,keep=true){if(w<=.001)return;const stood=keep?feet(a):null,body=a.body.quaternion.clone().invert(),old=a.waist.quaternion.clone(),hip=V(0,-HIPS,0).applyQuaternion(old).add(a.waist.position);
 a.waist.quaternion.slerp(body.multiply(q),w);const back=a.waist.quaternion.clone().invert().multiply(old);for(const l of a.legs)l.hip.quaternion.premultiply(back);a.waist.position.copy(hip.sub(V(0,-HIPS,0).applyQuaternion(a.waist.quaternion)));if(stood)replant(a,stood);}
const trunkOf=a=>a.body.quaternion.clone().multiply(a.waist.quaternion);
/* ------------------------------------------------------------------ captured people */
function stand(a,name,t,w=1,o={}){const c=clip(name);if(!c||w<=.001)return false;const s=Acts.capture(a,c,cyc(t,c.duration),!!o.mirrored),k=Acts.reach(a);Acts.lay(a,s,w,0,{x:s.path.x*k,y:s.hip,z:s.path.z*k});settle(a,w);if(HANDS[name])HANDS[name](a,w);return true;}
/* u: gait cycles (0 = the left foot touches the ground) */
function upper(a,name,u,w=1,o={}){const c=clip(name);if(!c||w<=.001)return false;const s=Acts.capture(a,c,cyc(o.mirrored?u+.5:u,c.duration),!!o.mirrored),trunk=s.body.clone().multiply(s.spine);
 trunkTo(a,trunk,w*(o.trunk??1));a.head.quaternion.slerp(s.head,w*(o.head??1));for(let k=0;k<2;k++){a.arms[k].shoulder.quaternion.slerp(s.arms[k].shoulder,w);a.arms[k].elbow.quaternion.slerp(s.arms[k].elbow,w);}if(HANDS[name])HANDS[name](a,w);return true;}
const HANDS={
 /* both hands on the head, elbows out: he cannot believe it */
 head(a,w,t=0){a.head.quaternion.slerp(Q().setFromEuler(new T.Euler(.22+.07*Math.sin(t*1.9),.16*Math.sin(t*.9+1),0)),w);for(let k=0;k<2;k++)Motion.solveArm(a,k,[(k?1:-1)*.085,.875,.045],w);},
 /* bent over, hands on the knees, looking up */
 knees(a,w,t=0){const breath=Math.sin(t*2.7)*.045+Math.sin(t*1.1+1)*.02;/* V453 out of breath, not a statue */const f=feet(a),k=Math.abs(a.root.matrixWorld.elements[5])||1;a.body.position.y-=.085*w/k;a.body.position.z-=.10*w/k;replant(a,f);trunkTo(a,Q().setFromAxisAngle(V(1,0,0),.66+breath),w);a.head.quaternion.slerp(Q().setFromAxisAngle(V(1,0,0),-.42+.12*Math.sin(t*.8)),w);a.root.updateMatrixWorld(true);
  for(let i=0;i<2;i++){const l=a.legs[i],p=l.hip.getWorldPosition(V()).lerp(l.knee.getWorldPosition(V()),.93),to=a.waist.worldToLocal(p.add(V(i?.02:-.02,.045,.055).applyQuaternion(a.root.getWorldQuaternion(Q()))));Motion.solveArm(a,i,to.toArray(),w);}}};
HANDS.thighs=(a,w)=>{a.head.quaternion.slerp(Q().setFromAxisAngle(V(1,0,0),.50),w);a.root.updateMatrixWorld(true);const yaw=a.root.getWorldQuaternion(Q());for(let i=0;i<2;i++){const l=a.legs[i],p=l.hip.getWorldPosition(V()).lerp(l.knee.getWorldPosition(V()),.62),to=a.waist.worldToLocal(p.add(V(i?.03:-.03,.085,.02).applyQuaternion(yaw)));Motion.solveArm(a,i,to.toArray(),w);}};
/* V448 on both knees: the shins lie on the grass, the hips sink towards the heels, the trunk falls forward. w 0..1 is the way down */
function kneel(a,w,n=.5){if(w<.002)return;const was=w<.999?Motion.begin(a,'kneel'):null,deep=.25+.75*n,hip=-mix(.30,1.18,deep),lean=mix(.10,.42,noise(n*9.1))+.10*Math.sin(Math.PI*w);
 a.body.quaternion.identity();a.body.position.set(0,0,0);a.waist.quaternion.identity();a.waist.position.set(0,P.waist(.923),0);
 a.legs.forEach((l,k)=>{const s=k?1:-1;l.hip.quaternion.setFromEuler(new T.Euler(hip,s*.10,s*.05,'YXZ'));l.knee.quaternion.setFromAxisAngle(V(1,0,0),Math.PI/2-hip-.04);l.boot.quaternion.setFromAxisAngle(V(1,0,0),1.05);});
 trunkTo(a,Q().setFromEuler(new T.Euler(lean,(n-.5)*.24,0)),1,false);if(was)Motion.blend(was,w);
 /* whatever is lowest, a sole or a knee, rests on the grass */for(let i=0;i<2;i++){a.root.updateMatrixWorld(true);const y0=floorOf(a),k=a.root.matrixWorld.elements[5]||1,low=Math.min(...a.legs.map(l=>Math.min(sole(l),l.knee.matrixWorld.elements[13]-.062*k)))-y0;a.body.position.y+=(SOLE-low)/k;}a.root.updateMatrixWorld(true);}
/* V449 he picks the ball up on the run: a deep lunge, one boot beside the ball, the other behind him on its toes, the trunk bent over it.
   (He used to drop on both knees and sit down on the grass.) w 0 standing or running .. 1 hands on the grass */
function scoop(a,w){if(w<.002)return;a.root.updateMatrixWorld(true);const k=Math.abs(a.root.matrixWorld.elements[5])||1,y0=floorOf(a),yaw=a.root.getWorldQuaternion(Q()),from=feet(a),hips=a.legs[0].hip.getWorldPosition(V()).add(a.legs[1].hip.getWorldPosition(V())).multiplyScalar(.5),here=a.root.getWorldPosition(V());
 const goal=[V(-.13,0,.20),V(.15,0,-.47)].map((v,i)=>{const at=v.multiplyScalar(k).applyQuaternion(yaw).add(here);at.y=y0+(i?.155:.080)*k;return at;}),turn=[0,1].map(i=>yaw.clone().multiply(rx(i?.88:0)));
 const plan=from.map((f,i)=>({at:f.at.clone().lerp(goal[i],w).setY(mix(f.at.y,goal[i].y,w)+.05*Math.sin(Math.PI*w)*(i?0:1)),turn:f.turn.clone().slerp(turn[i],w)})),want=V(0,0,-.13).multiplyScalar(k).applyQuaternion(yaw).add(here);want.y=y0+.50*k;
 const shift=want.sub(hips).multiplyScalar(w);a.root.worldToLocal(shift.add(here));a.body.position.add(shift);a.root.updateMatrixWorld(true);replant(a,plan);/* knees first, while the trunk still says where ahead is */trunkTo(a,Q().setFromEuler(new T.Euler(1.02,.10,0,'YXZ')),w,false);a.root.updateMatrixWorld(true);}
/* V448 the ball out of the net: both hands take it from the grass, then it sits under the left arm of the runner */
function carry(a,p,state){const g=p.gather,c=clamp(p.carry||0),reach=clamp(g?.prepare||0);scoop(a,reach*(1-clamp(g?.lift||0)));if(reach<.003&&c<.003)return;a.root.updateWorldMatrix(true,true);const side=a.waist.localToWorld(V(.262,.115,.085)),s0=state.ball,at=V(mix(s0.x,side.x,c),mix(s0.y,side.y,c),mix(s0.z,side.z,c));state.heldBall={x:at.x,y:at.y,z:at.z};const ball=a.waist.worldToLocal(at.clone());
 if(c<.999&&reach>0)Motion.solveArm(a,0,[ball.x-.105,ball.y,ball.z+.01],reach*(1-c));Motion.solveArm(a,1,[ball.x+.105*(1-c)+.055*c,ball.y-.095*c,ball.z+.01+.045*c],Math.max(reach*(1-c),c));if(reach>0)a.head.quaternion.slerp(Q().setFromAxisAngle(V(1,0,0),.42),reach*(1-c)*.8);a.root.updateWorldMatrix(true,true);}
/* ------------------------------------------------------------------ alive on the spot */
const X=V(1,0,0),rx=v=>Q().setFromAxisAngle(X,v),G=9.81,mean=new Map();
/* the average of a recorded stance: only what differs from it (breathing, weight shifts, hands that never rest) is added to a written pose */
function average(a,name,mirrored){const key=name+(mirrored?'m':'');if(mean.has(key))return mean.get(key);const c=clip(name),N=10,sum=[];for(let i=0;i<N;i++){const s=Acts.capture(a,c,c.duration*i/N,mirrored);[s.body.clone().multiply(s.spine),s.head,...s.arms.flatMap(m=>[m.shoulder,m.elbow])].forEach((q,j)=>{if(!i)sum[j]=q.clone();else sum[j].slerp(q,1/(i+1));});}mean.set(key,sum);return sum;}
/* metres of the hips over the standing height; up: knees push, flight at 9.81, soft landing; down: a beat out of the knees */
function jumping(t,h=.22,rest=.05){const v=Math.sqrt(2*G*h),fly=2*v/G,load=.30,land=.26,T=load+fly+land+rest;let x=cyc(t,T);if(x<load){const u=x/load;return(u*u*u-u*u)*load*v;}x-=load;if(x<fly)return v*x-.5*G*x*x;x-=fly;if(x<land){const u=x/land;return-(u*u*u-2*u*u+u)*land*v;}return 0;}
const pulse=(t,depth=.035,period=.62)=>-depth*.5*(1-Math.cos(2*Math.PI*t/period));
function hop(a,y){if(!y||Math.abs(y)<1e-4)return;a.root.updateMatrixWorld(true);const k=Math.abs(a.root.matrixWorld.elements[5])||1;if(y<0){const f=feet(a);a.body.position.y+=y/k;replant(a,f);return;}
 const s=smooth(0,.14,y);a.body.position.y+=y/k;for(const l of a.legs){l.hip.quaternion.multiply(rx(-.12*s));l.knee.quaternion.multiply(rx(.26*s));l.boot.quaternion.multiply(rx(.46*s));}a.root.updateMatrixWorld(true);}
/* a written gesture worn by a living body: its arms, head and trunk on top of a recorded stance with both feet on the grass */
function living(a,base,t,o={}){if(!clip(base))return false;const m=!!o.mirrored,wrote={arms:a.arms.map(k=>[k.shoulder.quaternion.clone(),k.elbow.quaternion.clone()]),head:a.head.quaternion.clone(),trunk:trunkOf(a)},was=o.w!=null&&o.w<.999?Motion.begin(a,'living'):null,c=clip(base),s=Acts.capture(a,c,cyc(t,c.duration),m),av=average(a,base,m),k=o.sway??1,diff=(q,r)=>Q().slerp(r.clone().invert().multiply(q),k);
 a.body.quaternion.identity();a.body.position.set(0,0,0);a.waist.quaternion.identity();const r=Acts.reach(a);Acts.lay(a,s,1,0,{x:s.path.x*r,y:s.hip,z:s.path.z*r});settle(a);
 trunkTo(a,wrote.trunk.multiply(Q().slerp(trunkOf(a),o.trunk??1)));a.head.quaternion.copy(wrote.head).multiply(diff(s.head,av[1]));
 a.arms.forEach((arm,i)=>{arm.shoulder.quaternion.copy(wrote.arms[i][0]).multiply(diff(s.arms[i].shoulder,av[2+i*2]));arm.elbow.quaternion.copy(wrote.arms[i][1]).multiply(diff(s.arms[i].elbow,av[3+i*2]));});
 if(o.y)hop(a,o.y);if(was)Motion.blend(was,o.w);return true;}
/* ------------------------------------------------------------------ manners: how somebody stands, walks and runs when nothing happens */
/* p.manner={stand,walk,run,w,at,mirrored,y}: names of recordings, weight, own clock offset */
function wear(a,p,state){const m=p.manner;delete a.root.userData.manner;if(!m||!ready())return false;const w=m.w??1;if(w<.004)return false;const v=p.speed||0,t=clock(a,state)+(m.at||0),moving=smooth(.12,.7,v),running=smooth(2.2,3.6,v),motion=a.root.userData.athleteMotion,u=motion?.source==='mocap'?motion.u:null,o={mirrored:!!m.mirrored};
 if(m.stand&&moving<.999)stand(a,m.stand,t,w*(1-moving),o);
 if(u!=null&&moving>.001){if(m.walk&&running<.999)upper(a,m.walk,u,w*moving*(1-running),{...o,trunk:m.walk==='walkBent'?.45:.8});if(m.run&&running>.001)upper(a,m.run,u,w*running,{...o,trunk:.35});}
 if(m.kneel>0)kneel(a,w*m.kneel*(1-moving),noise((m.at||0)*3.7+1.3));
 if(m.hands&&moving<.999)(HANDS[m.hands]||(()=>{}))(a,w*(m.grip??1)*(1-moving),t);if(m.jump&&moving<.5)hop(a,jumping(m.since||0,m.jump)*w*(1-moving*2));
 a.root.userData.manner={stand:m.stand,walk:m.walk,run:m.run,weight:w,moving};return true;}
/* ------------------------------------------------------------------ arms around each other */
/* p.hug=[{arm:0|1,who:actor index,at:[x,y,z] in the mate's trunk,w}]; needs the finished poses of everybody */
function embrace(state,actors){for(const [i,p]of(state.players||[]).entries()){if(!p?.hug||p.dismissed)continue;const a=actors[i];if(!a?.root.visible)continue;for(const h of p.hug){const mate=actors[h.who];if(!mate?.root.visible||!(h.w>.003))continue;mate.root.updateMatrixWorld(true);a.root.updateMatrixWorld(true);
  const to=a.waist.worldToLocal(mate.waist.localToWorld(V(...h.at))),arm=a.arms[h.arm],from=arm.shoulder.position,d=to.clone().sub(from),far=d.length(),max=P.UPPER_ARM+P.HAND-.02,w=h.w*(1-smooth(max*1.25,max*1.9,far));if(w<.003)continue;if(far>max)to.copy(from).addScaledVector(d,max/far);
  /* the hand lies on the shirt from above, the elbow stays outside and below */Motion.solveArm(a,h.arm,to.toArray(),w);}}}
/* ------------------------------------------------------------------ one continuous body */
/* V449 A pose may change its owner in one frame (goal scored: hands up; a gesture begins; an act takes over) and the body used to snap there.
   Every joint is watched: as long as it moves like a person nothing is touched, bit for bit. When it jumps, the difference to the last drawn
   pose is kept and fades out within a quarter of a second (inertialization). Root, ball, contacts and times never change. */
const JUMP={body:2.6,waist:3.4,head:11,arm:19,elbow:21},FADE={body:.30,waist:.30,head:.26,arm:.28,elbow:.26},FOOTJUMP=8.5,FOOTFADE=.20,HIPJUMP=2.4,memo=new WeakMap();
const turnOf=q=>{const k=q.w<0?-1:1,s=Math.hypot(q.x,q.y,q.z),a=2*Math.atan2(s,q.w*k);return s<1e-7?V():V(q.x,q.y,q.z).multiplyScalar(k*a/s);};
const seat=a=>a.waist.position.clone().add(a.body.position);
function flow(a,p,state){const t=state?.presentationTime??state?.time??state?.t;if(!Number.isFinite(t))return;
 const list=[['body',a.body],['waist',a.waist],['head',a.head],['arm',a.arms[0].shoulder],['arm',a.arms[1].shoulder],['elbow',a.arms[0].elbow],['elbow',a.arms[1].elbow]],id=p.playerId??p.id,play=state.chance?.start,old=memo.get(a),at=a.root.position,dt=old?t-old.t:0;
 a.root.updateMatrixWorld(true);const inv=a.root.matrixWorld.clone().invert(),rootQ=a.root.getWorldQuaternion(Q()),rootInv=rootQ.clone().invert(),feetNow=a.legs.map(l=>({at:l.boot.getWorldPosition(V()).applyMatrix4(inv),turn:rootInv.clone().multiply(l.boot.getWorldQuaternion(Q()))}));
 const fresh=()=>memo.set(a,{t,id,play,x:at.x,z:at.z,replay:!!state.replay,joints:list.map(([,n])=>({raw:n.quaternion.clone(),out:n.quaternion.clone(),w:null,off:null,age:0})),feet:feetNow.map(f=>({raw:f.at.clone(),out:f.at.clone(),turn:f.turn.clone(),w:null,off:null,age:0})),hip:{raw:seat(a),out:seat(a),w:null,off:null,age:0}});
 if(!old||dt<0||dt>.09||old.id!==id||old.play!==play||old.replay!==!!state.replay||Math.hypot(at.x-old.x,at.z-old.z)>.25+11*dt)return void fresh();if(dt<1e-5)dt===0&&memo.delete(a);if(dt<1e-5)return;
 const k=Math.sqrt(Math.max(.3,dt*30)),ball=state.ball,near=ball?Math.hypot(ball.x-at.x,ball.z-at.z):9,touch=p.gather||p.carry||p.cradle||p.throwIn||p.keeper&&(p.saveReach>.02||p.dive>.02||p.keeperGather||p.keeperHold),doing=a.root.userData.act,striking=doing?.kind==='kick'&&doing.weight>.02,lying=p.dive>.02||p.fall>.02||p.tackle>.02||doing&&doing.weight>.35;let moved=false;/* V453 a stride is no jump: a foot leaves the grass from a standstill and passes the body at twice its speed. In the faster forecast films that crossed the limit on every step and the standing foot was carried along for a fifth of a second. */const am=a.root.userData.athleteMotion,strides=!!am&&am.weight>.85&&!(doing?.weight>.05),stepping=strides&&old.strides;
 list.forEach(([kind,n],j)=>{const m=old.joints[j],q=n.quaternion.clone(),w=turnOf(q.clone().multiply(m.raw.clone().invert())).divideScalar(dt),hand=kind==='arm'||kind==='elbow',hold=hand?touch:(kind==='body'||kind==='waist')&&lying/* the captured dive or fall is one movement already */,jump=!hold&&m.w&&w.distanceTo(m.w)>JUMP[kind]*k*((kind==='body'||kind==='waist')&&(p.kicking||p.headingBall)?1.5:1);
  if(jump){m.off=m.out.clone().multiply(q.clone().invert());m.age=0;}else m.w=w;m.w??=w;m.raw.copy(q);
  if(m.off){m.age+=dt*(hold?2.6:1);const f=1-smooth(0,FADE[kind],m.age);if(f<.004)m.off=null;else{n.quaternion.copy(ONE.clone().slerp(m.off,f).multiply(q));moved=true;}}m.out.copy(n.quaternion);});
 const h=old.hip,y=seat(a),hv=y.clone().sub(h.raw).divideScalar(dt);if(h.w&&hv.distanceTo(h.w)>HIPJUMP*k&&!lying){h.off=h.out.clone().sub(y);h.age=0;}else h.w=hv;h.w??=hv;h.raw=y;if(h.off){h.age+=dt;const f=1-smooth(0,.28,h.age);if(f<.004)h.off=null;else{a.waist.position.addScaledVector(h.off,f);moved=true;}}h.out=seat(a);
 const free=near<1.1&&ball.y<1.2?smooth(.35,.95,near):1/* a boot at the ball stays exactly where the contact needs it */;let step=false;
 const want=feetNow.map((f,j)=>{const m=old.feet[j],v=f.at.clone().sub(m.raw).divideScalar(dt),jump=m.w&&v.distanceTo(m.w)>FOOTJUMP*k&&!stepping&&!striking/* the swing through the ball is meant to be fast */;if(jump){m.off={at:m.out.clone().sub(f.at),turn:m.turn.clone().multiply(f.turn.clone().invert())};m.age=0;}else m.w=v;m.w??=v;m.raw.copy(f.at);const o={at:f.at.clone(),turn:f.turn.clone()};
  if(m.off){m.age+=dt;if(stepping)m.age+=dt*.6;const g=(1-smooth(0,FOOTFADE,m.age))*free;if(m.age>=FOOTFADE)m.off=null;else if(g>.004){o.at.addScaledVector(m.off.at,g);o.turn.premultiply(ONE.clone().slerp(m.off.turn,g));o.at.y=Math.max(o.at.y,Math.min(f.at.y,m.out.y));step=true;}}m.out.copy(o.at);m.turn.copy(o.turn);return o;});
 if(moved||step){a.root.updateMatrixWorld(true);replant(a,want.map(o=>({at:o.at.applyMatrix4(a.root.matrixWorld),turn:rootQ.clone().multiply(o.turn)})));}
 old.strides=strides;old.t=t;old.x=at.x;old.z=at.z;}
return{kneel,scoop,carry,flow,ready,living,hop,jumping,pulse,wear,embrace,stand,upper,trunkTo,trunkOf,feet,replant,settle,clip,clock,noise};});
