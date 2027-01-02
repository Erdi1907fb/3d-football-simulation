/* V441 captured actions for the 11v11 match and the match summary.
 *
 * The clip library (GameplayFootball, Unlicense; soccerviewer conversion, MIT) holds complete football actions: strikes,
 * passes at every angle, goalkeeper dives and catches, headers, slide tackles, falls and getting up. The old adapter turned
 * the pelvis track about the point between the feet, ignored the root track and faded every clip out at the very moment of
 * ball contact; dives and tackles therefore looked like a tilting board and strikes like a stiff leg swing.
 *
 * This layer plays them as captured: the pelvis turns about the hips, follows the captured height, and the whole action is
 * laid on the pitch so that the captured contact (foot, glove, forehead) meets the ball the engine already moved. It only
 * draws: positions, ball, results and identities stay with the match engine, and the pose of any instant depends on that
 * instant alone (no frame history), so seeking, replays and video export agree. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./vendor/three.min.js'),require('./football-clips.js'),require('./football-animation.js'),require('./body-proportions.js'));else r.Next90Acts=f(r.THREE,r.SekmeFootballClips,r.SekmeFootballAnimation,r.Next90Proportions);})(typeof globalThis!=='undefined'?globalThis:this,function(T,Clips,Motion,P){'use strict';
const TAU=Math.PI*2,DEG=Math.PI/180,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const u=clamp((x-a)/((b-a)||1e-9));return u*u*(3-2*u);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),noise=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),UP=V(0,1,0);
/* ------------------------------------------------------------------ clips
   foot: the kicking foot of the capture; at: contact inside the clip (s), measured where the kicking toe passes the
   standing foot at full swing; aim: ball direction relative to the start heading (deg, + = to the player's left). */
const KICKS=[
 {clip:'shot/walk/010_short',at:.172,aim:6,use:'shot',v:3.6},
 {clip:'shot/walk/010_short_bit_longer',at:.250,aim:6,use:'shot',v:4.1},
 {clip:'shot/sprint/010_close',at:.170,aim:6,use:'shot',v:5.2},
 {clip:'shot/sprint/010_short_bit_longer',at:.262,aim:6,use:'shot',v:5.3},
 {clip:'shot/sprint/030',at:.165,aim:16,use:'shot',v:5.6},
 {clip:'shot/walk/090_2step',at:.300,aim:-62,use:'shot',v:4.0},
 {clip:'shot/idle/020',at:.272,aim:20,use:'shot',v:1.6},
 {clip:'mocap/mShot',at:.895,aim:-4,use:'shot',v:0,still:true},
 {clip:'shot/idle/090',at:.285,aim:60,foot:'R',use:'shot',v:0},
 {clip:'pass/walk/000',at:.262,aim:0,use:'pass',v:3.6},
 {clip:'pass/walk/045',at:.258,aim:-45,use:'pass',v:3.7},
 {clip:'pass/walk/090',at:.262,aim:-82,use:'pass',v:3.4},
 {clip:'pass/walk/135',at:.372,aim:108,foot:'R',use:'pass',v:3.6},
 {clip:'pass/sprint/000',at:.272,aim:0,use:'pass',v:5.4},
 {clip:'pass/sprint/045',at:.266,aim:-45,use:'pass',v:5.4},
 {clip:'pass/sprint/090',at:.262,aim:-82,use:'pass',v:5.2},
 {clip:'pass/walk/000_short',at:.075,aim:8,foot:'R',use:'pass',v:4.2,quick:true},
 {clip:'mocap/mPass',at:.700,aim:4,foot:'R',use:'pass',v:0,still:true},
 {clip:'highpass/idle/000_long',at:.578,aim:14,use:'loft',v:2.4},
 {clip:'highpass/dribble/000',at:.278,aim:14,use:'loft',v:3.0},
 {clip:'highpass/walk/000_long',at:.226,aim:0,use:'loft',v:4.6},
 {clip:'highpass/sprint/090',at:.300,aim:-84,use:'loft',v:5.0}
];
const PENALTY={clip:'mocap/mPenalty',at:.950,aim:0,foot:'R',use:'shot',v:0,still:true};
/* side: the side the captured dive goes to (+1 = the keeper's left); hold: the ball is kept */
const SAVES={
 kneel:{clip:'deflect/idle/000_ground_holdball',at:.330,hold:true},
 knee:{clip:'deflect/idle/000_kneeheight_holdball',at:.130,hold:true},
 trunk:{clip:'deflect/idle/000_trunk_holdball',at:.085,hold:true},
 high:{clip:'deflect/idle/000_high_holdball',at:.125,hold:true,side:1},
 /* both fists through a high ball that comes straight at him */
 punch:{clip:'deflect/idle/000_high_holdball',at:.125,side:1},
 tip:{clip:'deflect/idle/000_high_deflect_far',at:.250},
 lowHold:{clip:'deflect/idle/090_ground_holdball_close',at:.335,side:1,hold:true,dive:true},
 low:{clip:'deflect/idle/090_ground_deflect_far',at:.360,side:1,dive:true},
 midHold:{clip:'deflect/idle/090_midheight_holdball_close',at:.215,side:-1,hold:true,dive:true},
 mid:{clip:'deflect/idle/090_midheight_deflect_far',at:.370,side:-1,dive:true},
 upper:{clip:'deflect/idle/090_trunk_deflect_far',at:.310,side:-1,dive:true},
 top:{clip:'deflect/idle/090_high_deflect_far',at:.320,side:-1,dive:true},
 rush:{clip:'deflect/sprint/000_ground_holdball',at:.300,hold:true,dive:true,front:true}
};
const HEADERS=[
 {clip:'pass/idle/nonbase/000_header_jump_forwards',at:.345,v:1.4,jump:true},
 {clip:'pass/sprint/nonbase/000_header_jump',at:.235,v:4.4,jump:true},
 {clip:'pass/idle/nonbase/000_header',at:.200,v:.4},
 {clip:'shot/sprint/000_headerdive',at:.330,v:5.0,dive:true}
];
/* challenges: at = the moment the reaching foot is on the ball; slides end lying (rise) or stand up inside the clip */
const TACKLES=[
 {clip:'interfere/idle/000_front',at:.120,aim:0,foot:'R',v:1.0},
 {clip:'interfere/idle/000_side',at:.160,aim:-88,foot:'R',v:.8},
 {clip:'interfere/walk/000_stretch',at:.090,aim:0,foot:'R',v:3.0},
 {clip:'interfere/walk/000_decel_side_behind',at:.070,aim:0,foot:'R',v:3.4},
 {clip:'interfere/sprint/000_reach',at:.160,aim:0,foot:'R',v:6.0},
 {clip:'sliding/sprint/000_ballside',at:.330,aim:0,foot:'R',v:5.4,slide:true},
 {clip:'sliding/walk/000',at:.370,aim:0,foot:'R',v:4.0,slide:true,rise:true},
 {clip:'sliding/idle/000',at:.360,aim:0,foot:'L',v:2.2,slide:true,rise:true}
];
/* falls: at = the leg is caught */
const FALLS={side:{clip:'trip/trip_t2/sprint/side_behind',at:.10,side:1},front:{clip:'trip/trip_t3/sprint/000',at:.10},slow:{clip:'trip/trip_t3/walk/000_000',at:.10},back:{clip:'trip/trip_t2/idle/000_180',at:.06}};
const RISE_BACK='movement_special/idle/special/000_stand_up_from_back',RISE_FRONT='movement_special/idle/special/000_stand_up_from_front';
/* ------------------------------------------------------------------ retarget */
const C=Q().setFromAxisAngle(V(1,0,0),-Math.PI/2),CI=C.clone().invert(),HIP=.96/* hip height of the capture rig */,HIPS=.15/* hip centre below the waist joint, both rigs */;
const other=n=>n.startsWith('left_')?'right_'+n.slice(5):n.startsWith('right_')?'left_'+n.slice(6):n;
function vector(track,t){if(!track)return[0,0,0];const n=track.times.length;let i=0;while(i<n-2&&track.times[i+1]<t)i++;const u=clamp((t-track.times[i])/((track.times[i+1]-track.times[i])||1)),v=track.values;return[0,1,2].map(k=>v[i*3+k]*(1-u)+v[i*3+3+k]*u);}
function turn(clip,name,t,mirrored){const track=clip.tracks[(mirrored?other(name):name)+'.rotation'],q=Q();if(!track)return q;const n=track.times.length;let i=0;while(i<n-2&&track.times[i+1]<t)i++;const u=clamp((t-track.times[i])/((track.times[i+1]-track.times[i])||1));q.fromArray(track.values,i*4).slerp(Q().fromArray(track.values,Math.min(n-1,i+1)*4),u).normalize();if(mirrored)q.set(q.x,-q.y,-q.z,q.w);return q.premultiply(C).multiply(CI);}
/* the captured root path in metres on the grass (x = left, z = forward) and the hip height relative to standing */
function path(clip,t,mirrored){const v=vector(clip.tracks['player.translation'],clamp(t,0,clip.duration));let drop=0;if(clip.hips&&clip.fps){const x=clamp(t*clip.fps,0,clip.hips.length-1.001),i=Math.floor(x);drop=clip.hips[i]+(clip.hips[i+1]-clip.hips[i])*(x-i);}return{x:(mirrored?-1:1)*v[0],y:v[2]+drop,z:-v[1]};}
const standing=()=>P.waist(.923),legs=a=>(P.THIGH+P.SHIN+.05)*Math.abs(a.body.scale.y)/HIP;
/* complete captured skeleton at time t: local joint rotations plus the hip height in metres */
function capture(a,clip,t,mirrored){const s={t,body:turn(clip,'body',t,mirrored),spine:turn(clip,'middle',t,mirrored),head:turn(clip,'neck',t,mirrored),arms:[],legs:[]},inverse=s.spine.clone().invert();for(const side of['right','left']){s.arms.push({shoulder:turn(clip,side+'_shoulder',t,mirrored),elbow:turn(clip,side+'_elbow',t,mirrored)});/* the full-body captures hang the thighs on the pelvis, this rig and the football captures on the trunk */const thigh=turn(clip,side+'_thigh',t,mirrored);s.legs.push({hip:clip.mocap&&!clip.pelvis?thigh:inverse.clone().multiply(thigh),knee:turn(clip,side+'_knee',t,mirrored),boot:turn(clip,side+'_ankle',t,mirrored)});}const v=path(clip,t,mirrored);s.path=v;s.hip=(HIP+v.y)*legs(a);return s;}
const hipCentre=a=>V(0,-HIPS,0).applyQuaternion(a.waist.quaternion).add(a.waist.position).multiply(a.body.scale).applyQuaternion(a.body.quaternion).add(a.body.position);
/* w: weight of the captured pose; yaw: heading of the action relative to the actor; at: hip position in the actor frame */
function lay(a,s,w,yaw,at){if(w<=.0005)return;const from=hipCentre(a),q=Q().setFromAxisAngle(UP,yaw).multiply(s.body),to=V(at.x,at.y,at.z);
 a.body.quaternion.slerp(q,w);a.waist.quaternion.slerp(s.spine,w);a.head.quaternion.slerp(s.head,w);
 a.waist.position.lerp(V(0,standing(),0).add(V(0,-HIPS,0)).sub(V(0,-HIPS,0).applyQuaternion(a.waist.quaternion)),w);
 for(let k=0;k<2;k++){a.arms[k].shoulder.quaternion.slerp(s.arms[k].shoulder,w);a.arms[k].elbow.quaternion.slerp(s.arms[k].elbow,w);a.legs[k].hip.quaternion.slerp(s.legs[k].hip,w);a.legs[k].knee.quaternion.slerp(s.legs[k].knee,w);a.legs[k].boot.quaternion.slerp(s.legs[k].boot,w);}
 const now=hipCentre(a),goal=from.lerp(to,w);a.body.position.add(goal.sub(now));}
/* ------------------------------------------------------------------ reference points of a clip on this body (cached) */
const marks=new Map();
function ghost(a){const k=a.body.scale,o=(p,x,y,z)=>{const n=new T.Object3D();n.position.set(x,y,z);p&&p.add(n);return n;},root=o(null,0,0,0),body=o(root,0,0,0);body.scale.copy(k);const waist=o(body,0,standing(),0),head=o(waist,a.head.position.x,a.head.position.y,a.head.position.z);
 const arms=a.arms.map(m=>{const shoulder=o(waist,...m.shoulder.position.toArray()),elbow=o(shoulder,...m.elbow.position.toArray());return{shoulder,elbow};}),l=a.legs.map(m=>{const hip=o(waist,...m.hip.position.toArray()),knee=o(hip,...m.knee.position.toArray()),boot=o(knee,...m.boot.position.toArray()),sole=o(boot,...m.sole.position.toArray());sole.scale.copy(m.sole.scale);return{hip,knee,boot,sole};});return{root,body,waist,head,arms,legs:l};}
const point=(o,x,y,z)=>V(x,y,z).applyMatrix4(o.matrixWorld),soleHeight=l=>{const e=l.sole.matrixWorld.elements;return e[13]-Math.hypot(e[1],e[5],e[9]);};
function mark(a,name,t,mirrored){const clip=Clips.raw(name);if(!clip)return null;const key=`${name}|${t.toFixed(3)}|${mirrored?1:0}|${a.body.scale.x.toFixed(3)}|${a.body.scale.y.toFixed(3)}`;let m=marks.get(key);if(m)return m;if(marks.size>1500)marks.clear();
 const g=ghost(a),s=capture(g,clip,t,mirrored);lay(g,s,1,0,{x:0,y:s.hip,z:0});g.root.updateMatrixWorld(true);
 m={path:s.path,hip:s.hip,feet:g.legs.map(l=>point(l.boot,0,-.02,.13)),ankles:g.legs.map(l=>point(l.boot,0,0,0)),soles:g.legs.map(soleHeight),hands:g.arms.map(x=>point(x.elbow,0,-P.HAND,.005)),face:point(g.head,0,.19,.07),low:0};marks.set(key,m);return m;}
/* ------------------------------------------------------------------ what happens when: probed from the match itself */
const books=new WeakMap(),STEP=.15,SPAN=4,PRE=.22,LEN=.52;
const book=sample=>{let b=books.get(sample);if(!b)books.set(sample,b={seen:new Set(),acts:[],probes:new Map()});return b;};
const kickAge=p=>p.kickPhase*LEN-PRE;
function note(b,kind,p,s,t,at,sample){const index=s.index??0;for(const x of b.acts)if((x.as||x.kind)===kind&&x.id===p.id&&x.index===index&&Math.abs((x.noted??x.at)-at)<.16)return x;const x={kind,id:p.id,index,at,ready:false,time:Number.isFinite(s.actStart)?s.actStart+at:t+(at-s.physicsTime)};b.acts.push(x);x.fill=()=>{x.ready=true;delete x.fill;const c=sample(Math.max(0,x.time));if(!c?.players?.[p.id]||(c.index??0)!==index||Math.abs(c.physicsTime-at)>.05){x.dead=true;return;}describe(x,c,sample);contest(b,x,c,sample);};return x;}
/* V453 a beaten goalkeeper dives at the ball while it goes by him. The engine names the moment it crosses the goal line, metres behind him: he was still
   on his feet when the shot passed and threw himself down after it. */
function passing(x,c,sample){const p=c.players[x.id],step=.03,past=(c.ball.x-p.x)*Math.sin(p.heading||0)+(c.ball.z-p.z)*Math.cos(p.heading||0);/* a defender stopped the shot metres in front: he holds his ground instead of diving at nothing */if(past>2.3&&c.chance?.blocked){x.dead=x.stay=true;return;}if(past>-.7)return;let last=null;x.noted=x.at;for(let k=0;k<=24;k++){const s=sample(Math.max(0,x.time-k*step)),q=s?.players?.[x.id];if(!q||(s.index??0)!==x.index||!s.ball)return;const h=q.heading||0,ahead=(s.ball.x-q.x)*Math.sin(h)+(s.ball.z-q.z)*Math.cos(h);if(ahead>.28){if(k<2)return;const g=last&&ahead!==last.ahead?clamp((ahead-.28)/(ahead-last.ahead)):0,at=x.at-(k-g)*step,time=x.time-(k-g)*step,now=sample(Math.max(0,time)),r=now?.players?.[x.id];if(!r||now.ball.y>2.5)return;x.at=at;x.time=time;x.player=r;x.root={x:r.x,z:r.z,heading:r.heading||0,speed:r.speed||0};x.passed={x:now.ball.x,y:now.ball.y,z:now.ball.z};return;}last={ahead};}}
function describe(x,c,sample){const p=c.players[x.id],b=c.ball;x.player=p;x.team=p.team;x.root={x:p.x,z:p.z,heading:p.heading||0,speed:p.speed||0};x.ball={x:b.x,y:b.y,z:b.z};x.seed=x.id*13.7+Math.round(x.at*10)*3.1+x.index*7.7;
 if(x.kind==='kick'){const n=sample(x.time+.07),m=sample(x.time+.2),q=n?.ball,far=m?.ball;if(p.strikePoint&&Math.hypot(p.strikePoint.x-p.x,p.strikePoint.z-p.z)<1.7)x.ball={x:p.strikePoint.x,y:p.strikePoint.y,z:p.strikePoint.z};if(!q||!far||(m.index??0)!==x.index){x.dead=true;return;}
  const dx=far.x-b.x,dz=far.z-b.z,d=Math.hypot(dx,dz),v=Math.hypot(q.x-b.x,q.z-b.z)/.07,vy=(q.y-b.y)/.07;x.aim=d>.12?Math.atan2(dx,dz):p.heading||0;x.speed=v;x.lift=vy;x.gap=Math.hypot(x.ball.x-p.x,x.ball.z-p.z);{/* the engine's heading around the strike, unwrapped (every .15 s of match time) */const go=dir=>{const out=[0];let h=x.root.heading,sum=0;for(let i=1;i<=9;i++){const e=sample(Math.max(0,x.time+dir*i*.15)),r=e?.players?.[x.id];if(r&&(e.index??0)===x.index&&!e.replay===!c.replay){sum+=wrap((r.heading||0)-h);h=r.heading||0;}out.push(sum);}return out;};x.ahead=go(1);x.behind=go(-1);x.then=x.root.heading+x.ahead[3];}x.until=c.chance?.result==='goal'&&x.at<4.5&&x.at>3.2?4.5-x.at:99;/* the celebration takes the pose over at the goal */x.shot=Math.abs(x.at-3.8)<.03||c.chance?.type==='penalty'&&Math.abs(x.at-(c.chance.penaltyContact??3.8))<.05;x.penalty=x.shot&&c.chance?.pattern==='penalty';x.finish=x.shot?p.finish:null;x.style=p.strikeStyle||null;if(x.gap>1.7||x.ball.y>(p.volleyMax??1.35))x.dead=true;}
 if(x.kind==='save'&&!p.saveAim)passing(x,c,sample);/* goals, shots just wide, shots onto the frame */
 if(x.kind==='save'){const e=sample(Math.max(0,x.time-.62)),q=e?.players?.[x.id];x.quick=!!p.quickRise;x.start=q&&(e.index??0)===x.index?{x:q.x,z:q.z,heading:q.heading||0}:{...x.root};const k=x.passed||p.saveAim||p.keeperContactPoint||b;x.ball={x:k.x,y:k.y,z:k.z};x.style=p.saveStyle;x.beaten=c.chance?.result==='goal'||!!x.passed;if(x.beaten&&!p.saveAim){/* a goal: the hands arrive short of the ball */const d=Math.hypot(k.x-x.start.x,k.z-x.start.z)||1,short=Math.min(d*.8,.30+.40*noise(x.seed+5));x.ball.x-=(k.x-x.start.x)/d*short;x.ball.z-=(k.z-x.start.z)/d*short;}const later=sample(x.time+.75);x.hold=!!later&&(later.index??0)===x.index&&(later.owner===x.id||!!later.players[x.id].keeperHolding);
  /* V450 low and close to him there is no time to go down: the leg shoots out (a captured stretched leg, played by the goalkeeper) */
  if(!x.hold&&!x.beaten&&x.ball.y<.44){const h=x.start.heading,dx=x.ball.x-x.root.x,dz=x.ball.z-x.root.z,far=Math.abs((x.ball.x-x.start.x)*Math.cos(h)-(x.ball.z-x.start.z)*Math.sin(h)),gap=Math.hypot(dx,dz);if(far>.24&&far<1.25&&gap>.2&&gap<1.35&&noise(x.seed+11)<.72){x.as='save';x.kind='tackle';x.footSave=true;x.aim=Math.atan2(dx,dz);x.gap=gap;x.run=0;x.stops=true;}}}
 if(x.kind==='tackle'&&!x.footSave){/* V450 a leg that comes too late: it ends short of the ball */if(p.reachPoint){x.ball={...p.reachPoint};x.late=true;}const dx=x.ball.x-p.x,dz=x.ball.z-p.z,later=sample(x.time+.36),q=later?.players?.[x.id],far=sample(x.time+1.2)?.players?.[x.id];x.aim=Math.hypot(dx,dz)>.15?Math.atan2(dx,dz):p.heading||0;x.gap=Math.hypot(dx,dz);const e=sample(Math.max(0,x.time-.3))?.players?.[x.id];x.run=e?Math.hypot(p.x-e.x,p.z-e.z)/.3:x.root.speed;x.stops=!!q&&!!far&&Math.hypot(far.x-p.x,far.z-p.z)<3.2&&Math.hypot(q.x-p.x,q.z-p.z)<1.15;if(x.gap>1.9||x.ball.y>.9)x.dead=true;}
 if(x.kind==='foul'){const v=c.players[c.incident.victim];x.aim=Math.atan2(v.x-p.x,v.z-p.z);x.run=p.speed||4.6;x.stops=true;x.gap=1;x.ball={x:v.x-Math.sin(x.aim)*.06,y:.13,z:v.z-Math.cos(x.aim)*.06};}
 if(x.kind==='fall'){x.direction=p.fallDirection||null;const e=sample(Math.max(0,x.time-.2))?.players?.[x.id];x.run=e?Math.hypot(p.x-e.x,p.z-e.z)/.2:0;const o=x.incident?c.players[c.incident.actor]:null,h=x.root.heading;x.from=o?Math.sign((o.x-p.x)*Math.cos(h)-(o.z-p.z)*Math.sin(h))||1:noise(x.seed)>.5?1:-1;}
 if(x.kind==='head'){const n=sample(x.time-.45),q=n?.players?.[x.id];x.run=q&&(n.index??0)===x.index?Math.hypot(p.x-q.x,p.z-q.z)/.45:x.root.speed;const m=sample(x.time+.15);x.aim=m?.ball?Math.atan2(m.ball.x-b.x,m.ball.z-b.z):x.root.heading;}}
/* V453 a high ball is fought for: whoever stands next to the man who heads it goes up as well, a touch later and not as high. Before, one man jumped
   and the others watched him. He lands where he stood; ball, touch and score are the engine's. */
function contest(b,x,c,sample){if(x.kind!=='head'||x.dead||x.ball.y<1.72)return;const near=[];for(const p of c.players){if(!p||p.id===x.id||p.keeper||p.dismissed||p.kicking||p.headingBall||p.receiving||p.fall>.02||p.tackle>.02||p.celebrate)continue;const d=Math.hypot(p.x-x.root.x,p.z-x.root.z),mate=p.team===x.team;if(d<.52||d>(mate?1.5:2.1))continue;near.push({p,d:d+(mate?1.2:0),mate});}
 near.sort((m,n)=>m.d-n.d);let rivals=0;for(const{p,mate}of near.slice(0,3)){const seed=x.seed+p.id*5.9;if(mate&&(rivals===0||noise(seed)<.5))continue;if(b.acts.some(k=>k.id===p.id&&k.index===x.index&&!k.dead&&Math.abs(k.at-x.at)<1.1))continue;const late=.02+.10*noise(seed+1),to=Math.atan2(x.ball.x-p.x,x.ball.z-p.z),e=sample(Math.max(0,x.time-.45))?.players?.[p.id],low=.10+.16*noise(seed+2)+(mate?.08:0);
  b.acts.push({kind:'head',contest:true,id:p.id,index:x.index,at:x.at+late,time:x.time+late,ready:true,player:p,team:p.team,seed,root:{x:p.x,z:p.z,heading:p.heading||0,speed:p.speed||0},run:e?Math.hypot(p.x-e.x,p.z-e.z)/.45:0,aim:to,ball:{x:p.x+Math.sin(to)*.16,y:clamp(x.ball.y-low,1.74,2.34),z:p.z+Math.cos(to)*.16}});if(!mate)rivals++;}}
function read(b,s,t,sample){if(!s?.players||s.actsOff||s.pregame||s.endSequence||s.kickoff||s.substitution||!Number.isFinite(s.physicsTime)||s.celebration)return;
 if(s.incident){const i=s.incident,index=s.index??0;for(const[kind,id]of[['foul',i.actor],['fall',i.victim]]){if(b.acts.some(x=>x.kind===kind&&x.id===id&&x.index===index&&x.incident))continue;const x={kind,id,index,at:i.at,incident:true,time:t+(i.at-i.local),ready:false};b.acts.push(x);x.fill=()=>{x.ready=true;delete x.fill;const c=sample(Math.max(0,x.time));if(!c?.incident||(c.index??0)!==index){x.dead=true;return;}describe(x,c,sample);};}return;}
 for(const p of s.players){if(!p||p.dismissed||p.celebrate)continue;
  if(p.kicking&&Number.isFinite(p.kickPhase)&&p.kickPhase>0&&p.kickPhase<1&&!p.headingBall)note(b,'kick',p,s,t,s.physicsTime-(Number.isFinite(p.kickAge)?p.kickAge:kickAge(p)),sample);
  if(p.headingBall)note(b,'head',p,s,t,Number.isFinite(p.headingContact)?p.headingContact:3.8,sample);
  if(p.tackle>.02&&Number.isFinite(p.tackleAge))note(b,'tackle',p,s,t,s.physicsTime-p.tackleAge+.06,sample);
  if(p.fall>.02&&Number.isFinite(p.fallAge))note(b,'fall',p,s,t,s.physicsTime-p.fallAge,sample);
  if(p.keeper&&p.saveStyle!=='foot'&&(p.saveReach>.05||p.dive>.05)){const at=Motion.keeperContactTime(p,s);if(Number.isFinite(at))note(b,'save',p,s,t,at,sample);}
 }}
function prepare(sample,t){const b=book(sample),from=Math.floor((t-2.4)/(STEP*SPAN)),to=Math.floor((t+1.05)/(STEP*SPAN));for(let k=Math.max(0,from);k<=to;k++){if(b.seen.has(k))continue;b.seen.add(k);for(let i=0;i<SPAN;i++){const n=k*SPAN+i,u=n*STEP,s=sample(u);read(b,s,u,sample);keep(b,n,s);}}return b;}
/* ------------------------------------------------------------------ running posture from the path itself
   The engine's frame-to-frame acceleration jumps between -9 and +9 m/s2 inside a tenth of a second and rocked every runner
   forwards and backwards. A person leans with the trend of the run: a local quadratic fit of the travelled path. */
function keep(b,n,s){if(!s?.players){b.probes.delete(n);return;}const v=new Float32Array(s.players.length*2);s.players.forEach((p,i)=>{v[i*2]=p.x;v[i*2+1]=p.z;});b.probes.set(n,{index:s.index??0,at:s.physicsTime,live:!s.actsOff&&!s.celebration&&!s.pregame&&!s.endSequence,v});if(b.probes.size>4000)b.probes.delete(b.probes.keys().next().value);}
const WIDE=.68;
function trends(state,sample){if(!sample||!Number.isFinite(state.time)||!state.players||state.pregame||state.endSequence||state.celebration)return;const b=books.get(sample);if(!b)return;const t=state.time,index=state.index??0,cut=!state.replay&&state.chance?.quickRelease,gap=cut?cut.to-cut.from:0,from=Math.ceil((t-WIDE-gap)/STEP),to=Math.floor((t+WIDE+gap)/STEP),use=[],now=content(state,state.physicsTime);let total=0;
 for(let n=from;n<=to;n++){const o=b.probes.get(n);if(!o||!o.live||o.index!==index||Math.abs((o.at-state.physicsTime)-(n*STEP-t))>.03||cut&&o.at>cut.from&&o.at<cut.to)continue;const d=cut?content(state,o.at)-now:n*STEP-t;if(Math.abs(d)>=WIDE)continue;const q=1-(d/WIDE)**2,w=q*q;use.push([d,w,o.v]);total+=w;}
 if(use.length<4){for(const p of state.players)if(p&&!p.dismissed)p.trend=split({wx:0,wz:0,speed:p.speed||0,going:p.speed||0},p.heading||0);return;}const cover=smooth(1.0,2.2,total);let s0=0,s1=0,s2=0,s3=0,s4=0;for(const[d,w]of use){s0+=w;s1+=w*d;s2+=w*d*d;s3+=w*d*d*d;s4+=w*d*d*d*d;}
 const det=s0*(s2*s4-s3*s3)-s1*(s1*s4-s3*s2)+s2*(s1*s3-s2*s2);if(Math.abs(det)<1e-9)return;
 for(let i=0;i<state.players.length;i++){const p=state.players[i];if(!p||p.dismissed)continue;let a0=0,a1=0,a2=0,c0=0,c1=0,c2=0;for(const[d,w,v]of use){const x=v[i*2]-v[i*2]*0,z=v[i*2+1];a0+=w*x;a1+=w*x*d;a2+=w*x*d*d;c0+=w*z;c1+=w*z*d;c2+=w*z*d*d;}
  const vx=(s0*(a1*s4-a2*s3)-a0*(s1*s4-s3*s2)+s2*(s1*a2-s2*a1))/det,vz=(s0*(c1*s4-c2*s3)-c0*(s1*s4-s3*s2)+s2*(s1*c2-s2*c1))/det,ax=2*(s0*(s2*a2-s3*a1)-s1*(s1*a2-s2*a1)+a0*(s1*s3-s2*s2))/det,az=2*(s0*(s2*c2-s3*c1)-s1*(s1*c2-s2*c1)+c0*(s1*s3-s2*s2))/det,sp=Math.hypot(vx,vz);
  /* one lean vector in the world, towards the push of the feet; its parts along and across the body follow from the way the
     player faces, so a turn on the spot no longer throws him from one side to the other */
  const strong=Math.min(1,4.6/(Math.hypot(ax,az)||1)),wx=ax*strong*cover,wz=az*strong*cover,pace=.5*(Math.hypot(vx+wx*.3,vz+wz*.3)+Math.hypot(vx-wx*.3,vz-wz*.3));p.trend=split({wx,wz,speed:pace,going:sp},p.heading||0);}}
function split(t,heading){const s=Math.sin(heading),c=Math.cos(heading),side=(t.wx*c-t.wz*s)*smooth(.5,2.2,t.speed);return{...t,accel:t.wx*s+t.wz*c,side,turn:clamp(side/Math.max(1.2,t.going),-3,3)};}

/* ------------------------------------------------------------------ choosing the capture */
const turns=new Map();
function facing(name,at){let v=turns.get(name);if(v)return v;const clip=Clips.raw(name),yaw=t=>{const f=V(0,0,1).applyQuaternion(turn(clip,'body',t,false));return Math.atan2(f.x,f.z);};v={contact:yaw(at),end:yaw(Math.min(clip.duration,at+.30))};turns.set(name,v);return v;}
const opening=v=>mix(2.35,1.40,smooth(2.5,6.5,v));/* rad: how far a player at this pace opens his body before he strikes */
const habit=x=>{const id=String(x.player?.playerId??x.player?.id??x.id);let h=7;for(let i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))%9973;return h;};
function chooseKick(x,foot){if(x.plan)return x.plan;const v=x.root.speed,use=x.penalty?'shot':x.shot?(x.finish==='chip'?'loft':'shot'):x.lift>3.2?'loft':x.speed>19?'shot':'pass',list=KICKS.filter(k=>k.use===use);let best=null;
 for(const k of x.penalty&&v<1.4?[PENALTY]:list){const clip=Clips.raw(k.clip);if(!clip)continue;const own=k.foot||'L';for(const mirrored of[false,true]){const f=mirrored?(own==='L'?'R':'L'):own,aim=(mirrored?-1:1)*k.aim*DEG,off=Math.abs(wrap(x.aim-x.root.heading-aim)),pace=Math.abs(k.v-v*(x.rate||1.5)*.72),body=facing(k.clip,k.at),swing=(mirrored?-1:1)*body.end,settle=Math.abs(wrap(x.aim-aim+swing-x.then)),later=wrap(x.then-x.root.heading),against=Math.abs(swing)>.9&&Math.abs(later)>.6&&swing*later<0?1:0,brisk=smooth(3,6,v),spin=Math.max(0,Math.abs(wrap(x.aim-aim+(mirrored?-1:1)*body.contact-x.root.heading))-opening(v)),cost=off*1.15+spin*1.6+(settle*.45+against)*(1-.75*brisk)+pace*.22+(f===foot?0:x.shot?3.2:1.7)+(k.still&&v>1.2?3:0)+noise(x.seed+k.at*97+k.v)*.16+/* his own favourite technique */noise(habit(x)+k.at*31+k.v)*.34;if(!best||cost<best.cost)best={k,clip,mirrored,foot:f,aim,cost};}}
 if(best){/* the last part of a pass played backwards comes from the leg, not from a pirouette */const g=best.mirrored?-1:1,f=facing(best.k.clip,best.k.at),face=x.aim-best.aim,at=wrap(face+g*f.contact-x.root.heading),most=opening(v),kept=clamp(at,-most,most);best.face=wrap(face-(at-kept));best.open={at:kept,end:clamp(kept+g*wrap(f.end-f.contact),-Math.max(most,Math.abs(kept)),Math.max(most,Math.abs(kept)))};}
 return x.plan=best;}
function chooseTackle(x){if(x.plan)return x.plan;const v=x.run*(x.rate||1.5)*.72;let best=null;for(const k of TACKLES){const clip=Clips.raw(k.clip);if(!clip)continue;if(k.slide&&!(x.kind==='foul'||x.player?.tackleMode!=='standing'&&x.stops&&v>3.1))continue;if(x.kind==='foul'&&!k.slide)continue;if(k.rise&&x.kind!=='foul'&&v>4.2)continue;for(const mirrored of[false,true]){const own=k.foot,f=mirrored?(own==='L'?'R':'L'):own,aim=(mirrored?-1:1)*k.aim*DEG,off=Math.abs(wrap(x.aim-x.root.heading-aim)),cost=off*1.1+Math.abs(k.v-v)*.28-(k.slide&&x.kind!=='foul'?.55:0)+noise(x.seed+k.at*97+k.v+(mirrored?.7:0))*.22;if(!best||cost<best.cost)best={k,clip,mirrored,foot:f,aim,cost};}}return x.plan=best;}
function chooseFall(x){if(x.plan)return x.plan;const v=x.run*(x.rate||1.5)*.72,key=x.direction==='backward'||v<.9&&x.direction!=='forward'?'back':v>2.4?(noise(x.seed+2)>.38?'side':'front'):'slow',k=FALLS[key];/* a leg taken from the left sends the body to the right */return x.plan={k,key,clip:Clips.raw(k.clip),mirrored:k.side?x.from*k.side>0:noise(x.seed+3)>.5};}
function chooseSave(x,a){if(x.plan)return x.plan;const h=x.start.heading,dx=x.ball.x-x.start.x,dz=x.ball.z-x.start.z,side=dx*Math.cos(h)-dz*Math.sin(h),front=dx*Math.sin(h)+dz*Math.cos(h),far=Math.abs(side),y=x.ball.y;let key;
 if(front>1.5&&y<.7&&far<1)key='rush';
 else if(!x.hold&&!x.beaten&&y>1.30&&far<.72&&noise(x.seed+7)<.75)key='punch';
 /* V455 a goal: he never stands there with closed hands while the ball goes through him; he goes down late, on the side of the ball */
 else if(x.beaten&&far<.62)key=y<.5?'low':y<1.15?'mid':y<1.75?'upper':'top';
 else if(far<.52)key=y>1.95?(x.hold?'high':'tip'):y>1.5?'high':y>.95?'trunk':y>.42?'knee':'kneel';
 else if(x.hold)key=y<.48?'lowHold':y<1.35||far>1.05?'midHold':'high';
 else key=y<.45?'low':y<1.05?'mid':y<1.75?'upper':'top';
 const k=SAVES[key],clip=Clips.raw(k.clip);return x.plan={k,key,clip,mirrored:(k.side||1)*(side<0?-1:1)<0&&!!k.side,side,front};}
/* ------------------------------------------------------------------ playing one act on the pose the engine drew */
const local=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,h=p.heading||0;return{x:dx*Math.cos(h)-dz*Math.sin(h),z:dx*Math.sin(h)+dz*Math.cos(h)};};
const limit=(o,m)=>{const d=Math.hypot(o.x,o.z);if(d>m){const k=(m+(d-m)*.0)/d;o.x*=k;o.z*=k;}return o;};
/* V446: a hard strike has a longer swing than the short captured ones: heel up behind him, the leg through and up after the ball; nothing changes at contact */
function swing(a,x,u,index,w){const own=globalThis.Next90AthleteMotion?.runStyle?.(a).strike;if(own){/* V453 every man strikes in his own way: how far the arm goes out for balance, how he lays himself over or behind the ball */const near=smooth(-.30,-.06,u)*(1-smooth(.16,.46,u))*w*(x.shot?1:.5),arm=a.arms[1-index],s=index?-1:1;arm.shoulder.rotateZ((own.arms-1)*.42*near*(1-index?1:-1));a.waist.rotateX(own.lean*near);a.waist.rotateZ(s*own.lean*.5*near);}
 if(!x.shot||x.finish==='chip')return;const power=(.45+.55*smooth(10,22,x.speed))*(own?.power??1),back=smooth(-.34,-.17,u)*(1-smooth(-.13,-.035,u))*power*w,on=smooth(.02,.15,u)*(1-smooth(.22,Math.max(.30,Math.min(.50,x.until/x.rate)),u))*power;if(back+on<.002)return;const l=a.legs[index];l.hip.rotateX(.20*back-.72*on);l.knee.rotateX(.55*back-.04*on);a.waist.rotateX(-.05*back+.09*on);}
function kick(a,p,x,u,foot,room){const plan=chooseKick(x,foot);if(!plan)return null;const{k,clip,mirrored}=plan,before=Math.min(k.at+.12,k.still?.42:.42,room),after=Math.min(clip.duration-k.at,k.still?.50:.48),reach=smooth(-.62,-.12,u)*(1-smooth(.12,Math.min(.72,x.until/x.rate),u)),w=smooth(-before,-before*.32,u)*(1-smooth(after*.30,after,u));if(reach<.002&&w<.001)return null;
 const index=plan.foot==='L'?1:0,m=mark(a,k.clip,k.at,mirrored),face=plan.face,cos=Math.cos(face),sin=Math.sin(face),scale=legs(a);
 /* where the ball lies relative to the captured hips at contact: the kicking toe plus most of a ball radius along the strike */
 const toe=m.feet[index],dir=wrap(x.aim-face),bx=toe.x+Math.sin(dir)*.10,bz=toe.z+Math.cos(dir)*.10,shift=limit({x:x.ball.x-(bx*cos+bz*sin)-x.root.x,z:x.ball.z-(-bx*sin+bz*cos)-x.root.z},.95);/* engine hips -> captured hips at contact */
 let ox=shift.x*reach,oz=shift.z*reach;const base=local(p,p.x+ox,p.z+oz);a.body.position.x+=base.x;a.body.position.z+=base.z;
 const out={kind:'kick',weight:w,foot:plan.foot,index,u,clip:k.clip,mirrored,face,ball:x.ball,aim:x.aim,drive:clamp(x.speed*.62,5,x.shot?15:11),lift:x.shot?1:.45};{const open=Math.abs(wrap(x.aim-(p.heading||0))),fit=k.still?0:(1-smooth(.75,1.35,open))*(1-smooth(.34,.62,x.ball.y));if(fit>.01)out.strike={fit,power:x.finish==='chip'?.45:x.shot?.35+.65*smooth(11,21,x.speed):x.lift>3.2?.55+.3*smooth(14,24,x.speed):.45*smooth(13,24,x.speed),inside:1-smooth(.6,1.1,open),until:Math.min(.6,x.until/x.rate),hips:{x:x.root.x+shift.x,z:x.root.z+shift.z}};}if(w<.001){swing(a,x,u,index,0);return out;}
 const s=capture(a,clip,clamp(k.at+u,0,clip.duration),mirrored);if(!k.still){/* around contact the standing foot must not slide: the captured path leads, the engine's run takes over away from it */const lead=u<0?1-smooth(.09,.30,-u):1-smooth(.11,.34,u),dx=(s.path.x-m.path.x)*scale,dz=(s.path.z-m.path.z)*scale;ox+=(dx*cos+dz*sin-(p.x-x.root.x))*lead;oz+=(-dx*sin+dz*cos-(p.z-x.root.z))*lead;}else{const lead=smooth(.26,.06,Math.abs(u));ox-=(p.x-x.root.x)*lead;oz-=(p.z-x.root.z)*lead;}
 const o=limit(local(p,p.x+ox,p.z+oz),1.25),ground=m.soles[1-index]*(1-smooth(.06,.24,Math.abs(u)));
 lay(a,s,w,wrap(face-(p.heading||0)),{x:o.x,y:s.hip-ground,z:o.z});
 swing(a,x,u,index,w);
 return out;}
function save(a,p,x,u,room){const plan=chooseSave(x,a),{k,clip,mirrored}=plan;if(!clip)return null;const before=Math.min(k.at+.30,k.dive?.60:.50,room),rest=clip.duration-k.at,/* V453 the ball is still in play: he is up again at once */live=k.dive&&!x.hold&&!x.beaten,haste=live?1.30:1,rise=k.dive?x.beaten?.95:live?.05:x.quick?.12:.42:0,total=rest+(k.dive?rise+(Clips.raw(RISE_FRONT)?.duration||.7)/haste+.36:.45);if(u<-before||u>total)return null;const m=mark(a,k.clip,k.at,mirrored),face=x.start.heading,cos=Math.cos(face),sin=Math.sin(face),scale=legs(a);
 const near=k.dive&&!k.front?(mirrored===((k.side||1)>0)?0:1):null,hand=near==null||k.hold?m.hands[0].clone().add(m.hands[1]).multiplyScalar(.5):m.hands[near],gx=x.ball.x-(hand.x*cos+hand.z*sin),gz=x.ball.z-(-hand.x*sin+hand.z*cos);
 let s,w=smooth(-before,-before*.26,u),hx,hz,hy;const t=clamp(k.at+u,0,clip.duration);s=capture(a,clip,t,mirrored);const dx=(s.path.x-m.path.x)*scale,dz=(s.path.z-m.path.z)*scale;hx=gx+dx*cos+dz*sin;hz=gz-dx*sin+dz*cos;hy=s.hip+(x.ball.y-hand.y)*(k.dive?smooth(-.24,0,u)*(1-smooth(.02,.24,u)):0)*.8;
 if(u>rest&&k.dive){/* lies for a moment, then gets up the captured way */const name=RISE_FRONT,c=Clips.raw(name),r=(u-rest-rise)*haste;if(r>0&&c){const q=capture(a,c,clamp(r,0,c.duration),mirrored),g=smooth(0,.30,r);blend(s,q,g);hy=mix(hy,q.hip,g);w*=1-smooth(c.duration-.20,c.duration+.34,r);}}
 else if(!k.dive)w*=1-smooth(rest-.05,rest+.45,u);if(k.hold&&!x.hold&&!k.dive)w*=1-smooth(.14,.52,u);/* V451 he only parried it: the hands do not close around nothing */
 const o=limit(local(p,hx,hz),1.9);lay(a,s,w,wrap(face-(p.heading||0)),{x:o.x,y:hy,z:o.z});return{kind:'save',weight:w,u,key:plan.key,dive:!!k.dive,hold:x.hold,owns:true,near,ball:x.ball,face:wrap(face-(p.heading||0)),clip:k.clip,mirrored};}
/* a challenge: like a strike, but a slide keeps the captured path until the player is up again */
function tackle(a,p,x,u,room){const plan=chooseTackle(x);if(!plan)return null;const{k,clip,mirrored}=plan,before=Math.min(k.at,k.slide?.33:.26,room),rest=clip.duration-k.at,up=k.rise?Clips.raw(RISE_BACK):null,lie=.10,after=k.slide?rest+(up?lie+up.duration:0):Math.min(rest,.30),end=k.slide?.55:.40;if(u<-before-.1||u>after+end)return null;
 const index=plan.foot==='L'?1:0,m=mark(a,k.clip,k.at,mirrored),bend=wrap(x.aim-plan.aim-x.root.heading),face=x.root.heading+clamp(bend,-1.05,1.05),cos=Math.cos(face),sin=Math.sin(face),scale=legs(a),toe=m.feet[index],dir=wrap(x.aim-face),bx=toe.x+Math.sin(dir)*.10,bz=toe.z+Math.cos(dir)*.10;
 const shift=limit({x:x.ball.x-(bx*cos+bz*sin)-x.root.x,z:x.ball.z-(-bx*sin+bz*cos)-x.root.z},k.slide?1.4:.95);
 // A long, missed standing lunge takes longer to retract. Keep the
 // contact, slide and stand-up times from the original capture.
 const load=!k.slide&&x.late?smooth(.50,1.1,x.gap):0;
 const retract=u>0?u*(1-.33*load*(1-smooth(.02,.32,u))):u;
 const t=clamp(k.at+Math.min(retract,after),0,clip.duration),s=capture(a,clip,t,mirrored),dx=(s.path.x-m.path.x)*scale,dz=(s.path.z-m.path.z)*scale;let hx=x.root.x+shift.x+dx*cos+dz*sin,hz=x.root.z+shift.z-dx*sin+dz*cos,hy=s.hip;
 if(up&&u>rest+lie){const r=clamp(u-rest-lie,0,up.duration),q=capture(a,up,r,mirrored),g=smooth(0,.16,r);blend(s,q,g);hy=mix(hy,q.hip,g);}
 /* on the way in the run leads and closes the gap; afterwards the rest of the gap is run off, never slid off */
 const lead=u<0?smooth(-before-.1,-.03,u):1-smooth(k.slide?after-.02:.10,k.slide?after+end:.42,u),w=smooth(-before,-before*.45,u)*(1-(k.slide?smooth(after-.14,after+.04,u):smooth(after*(.45+.16*load),after,u)));
 // A planted lunge must not pull a sprinting defender back to the
 // capture origin. Retain the stride and borrow only the short jab.
 const running=!k.slide&&x.player?.tackleMode==='standing'?smooth(2.4,5.5,x.run):0;
 const ox=(hx-p.x)*lead,oz=(hz-p.z)*lead,o=limit(local(p,p.x+ox,p.z+oz),k.slide?3.2:mix(1.2,.13,running));
 const share=w*(1-.54*running);
 if(running){const fade=1-smooth(.04,.26,Math.abs(u));o.x*=mix(1,fade,running);o.z*=mix(1,fade,running);}
 const out={kind:x.kind,weight:share,foot:plan.foot,index,u,clip:k.clip,mirrored,face,ball:x.ball,aim:x.aim,owns:!!k.slide&&w>.3,slide:!!k.slide};
 if(w<.001){a.body.position.x+=o.x;a.body.position.z+=o.z;return out;}
 const stay=hipCentre(a);lay(a,s,share,wrap(face-(p.heading||0)),{x:mix(stay.x+o.x,o.x,share),y:hy-(k.slide?0:Math.min(0,m.soles[1-index])),z:mix(stay.z+o.z,o.z,share)});return out;}
/* a fall: caught leg, the ground, a moment lying, and (only while the game is stopped) getting up again */
function fall(a,p,x,u,state){const plan=chooseFall(x),{k,clip,mirrored}=plan;if(!clip||u<-.11)return null;const m=mark(a,k.clip,k.at,mirrored),face=x.root.heading,cos=Math.cos(face),sin=Math.sin(face),scale=legs(a),rest=clip.duration-k.at,lie=x.incident?.45+.4*noise(x.seed+9)+.35*smooth(66,92,state?.minute||0):99,t=clamp(k.at+u,0,clip.duration),s=capture(a,clip,t,mirrored);
 const dx=(s.path.x-m.path.x)*scale,dz=(s.path.z-m.path.z)*scale;let hx=x.root.x+dx*cos+dz*sin,hz=x.root.z-dx*sin+dz*cos,hy=s.hip,w=smooth(-.11,.01,u);
 const r=u-rest-lie;if(r>0){const chest=V(0,0,1).applyQuaternion(s.spine).applyQuaternion(s.body),up=Clips.raw(chest.y>0?RISE_BACK:RISE_FRONT);if(up){const q=capture(a,up,clamp(r,0,up.duration),mirrored),g=smooth(0,.30,r);/* turn with the lying body, not with the clip */const keepYaw=Q().setFromAxisAngle(UP,plan.yaw??=lying(s,q));q.body.premultiply(keepYaw);blend(s,q,g);hy=mix(hy,q.hip,g);w*=1-smooth(up.duration-.10,up.duration+.25,r)*0;}}
 const o=local(p,hx,hz);lay(a,s,w,wrap(face-(p.heading||0)),{x:o.x,y:hy,z:o.z});return{kind:'fall',weight:w,u,clip:k.clip,mirrored,owns:true};}
/* yaw between two lying poses: the line from the hips to the head seen from above */
function lying(s,q){const up=z=>{const v=V(0,1,0).applyQuaternion(z.spine).applyQuaternion(z.body);return Math.hypot(v.x,v.z)>.2?Math.atan2(v.x,v.z):null;},a=up(s),b=up(q);return a==null||b==null?0:wrap(a-b);}
function chooseHead(x){if(x.plan)return x.plan;const y=x.ball.y,v=x.run*(x.rate||1.5)*.72;let best=null;for(const k of HEADERS){if(k.dive&&(y>1.35||v<2.2))continue;if(!k.dive&&!k.jump&&y>1.98)continue;const cost=Math.abs(k.v-v)*.3+(k.dive?0:k.jump?Math.max(0,1.72-y)*3:Math.max(0,y-1.78)*4);if(!best||cost<best.cost)best={k,clip:Clips.raw(k.clip),cost,mirrored:noise(x.seed)>.5};}return x.plan=best;}
function head(a,p,x,u,room){const plan=chooseHead(x),{k,clip,mirrored}=plan||{};if(!clip)return null;const before=Math.min(k.at+.18,.48,room),after=Math.min(clip.duration-k.at,k.dive?.45:.55);if(u<-before||u>after+(k.dive?1.2:0))return null;let w=smooth(-before,-before*.34,u)*(1-smooth(after*.38,after,u));if(k.dive)w=smooth(-before,-before*.34,u)*(1-smooth(after+.8,after+1.15,u));if(w<.001)return null;
 const m=mark(a,k.clip,k.at,mirrored),face=k.dive?x.root.heading:x.root.heading+wrap(x.aim-x.root.heading)*.35,cos=Math.cos(face),sin=Math.sin(face),scale=legs(a),dir=wrap(x.aim-face),bx=m.face.x+Math.sin(dir)*.11,bz=m.face.z+Math.cos(dir)*.11,rx=x.ball.x-(bx*cos+bz*sin),rz=x.ball.z-(-bx*sin+bz*cos);let s=capture(a,clip,clamp(k.at+u,0,clip.duration),mirrored);
 const dx=(s.path.x-m.path.x)*scale,dz=(s.path.z-m.path.z)*scale,extra=x.ball.y-m.face.y,air=k.jump?Math.max(0,1-(u/.30)**2):smooth(-.25,0,u)*(1-smooth(0,.3,u));let hy=s.hip+extra*air;
 if(k.dive&&u>after){const c=Clips.raw(RISE_FRONT),r=u-after-.25;if(r>0&&c){const q=capture(a,c,clamp(r,0,c.duration),mirrored),g=smooth(0,.16,r);blend(s,q,g);hy=mix(hy,q.hip,g);}}
 const o=limit(local(p,rx+dx*cos+dz*sin,rz-dx*sin+dz*cos),1.1);lay(a,s,w,wrap(face-(p.heading||0)),{x:o.x,y:hy,z:o.z});return{kind:'head',weight:w,u,clip:k.clip,mirrored,owns:true,ball:x.ball,ground:true};}
function blend(s,q,g){for(const n of['body','spine','head'])s[n].slerp(q[n],g);for(let i=0;i<2;i++){s.arms[i].shoulder.slerp(q.arms[i].shoulder,g);s.arms[i].elbow.slerp(q.arms[i].elbow,g);for(const n of['hip','knee','boot'])s.legs[i][n].slerp(q.legs[i][n],g);}}
/* the lowest point of the drawn body stays on the grass (lying, sliding, landing) */
function rest(a){a.root.updateMatrixWorld(true);const k=Math.abs(a.body.scale.y)||1;let low=Infinity;const at=(o,r,x,y,z)=>{const v=V(x,y,z).applyMatrix4(o.matrixWorld);low=Math.min(low,v.y-r*k);};at(a.waist,.125,0,-.06,0);at(a.waist,.12,0,.22,0);at(a.waist,.125,0,.42,0);at(a.head,.12,0,.12,.01);for(const m of a.arms){at(m.shoulder,.055,0,0,0);at(m.elbow,.045,0,0,0);at(m.elbow,.035,0,-P.HAND,0);}for(const l of a.legs){at(l.knee,.06,0,0,0);low=Math.min(low,soleHeight(l));}return low;}
const RATE=1.5;
/* the live picture leaves out the wait of a settled finisher: one continuous clock on both sides of that cut */
function content(state,at){const q=state.chance?.quickRelease;if(!q||state.replay)return at;return at<=q.from?at:at>=q.to?at-(q.to-q.from):q.from;}
/* V442: the goalkeeper who was beaten stays on the grass while the others celebrate and gets up slowly; he used to stand up within one picture */
const beatenKeeper=(p,state)=>!!p.keeper&&p.team!==state.celebration.team&&Number.isFinite(state.celebration.clock)&&Number.isFinite(state.celebration.from);
const usable=(p,state,sample)=>!!sample&&!state.actsOff&&!p.noAct&&!p.fvMove&&!!Clips.raw('shot/walk/010_short')&&!state.pregame&&!state.endSequence&&!state.kickoff&&(!state.celebration||beatenKeeper(p,state))&&!state.substitution&&!p.celebrate&&!p.photoPose&&!p.dismissed&&Number.isFinite(state.physicsTime);
const TAIL={kick:.86,save:3.4,head:1.7,tackle:2.4,foul:2.6,fall:30};
/* the acts of a player at this instant, earliest first: the next one grows out of the pose of the one before */
function active(p,state,sample){if(!usable(p,state,sample))return null;const b=book(sample),rate=state.clockRate||RATE,index=state.index??0,list=[],joy=state.celebration;
 for(const x of b.acts){if(x.id!==p.id||x.index!==index||x.dead||!!x.incident!==!!state.incident)continue;if(joy&&x.kind!=='save')continue;const u=(x.incident?state.incident.clock-x.at:content(state,joy?joy.from:state.physicsTime)-content(state,x.at))/rate+(joy?joy.clock:0);if(u<-.64||u>TAIL[x.kind])continue;if(x.fill)x.fill();if(x.dead)continue;x.rate=rate;list.push({x,u});}
 if(!list.length)return null;list.sort((m,n)=>n.u-m.u);/* the ball won and played on in one movement is one action */
 for(let i=list.length-2;i>=0;i--){const m=list[i],n=list[i+1];if(m.x.kind==='tackle'&&(n.x.kind==='kick'||n.x.kind==='tackle')&&m.u-n.u<.24)list.splice(i,1);}
 while(list.length>2){let k=0;for(let i=1;i<list.length;i++)if(Math.abs(list[i].u)>Math.abs(list[k].u))k=i;list.splice(k,1);}return list;}
/* the engine's old strike, dive and header poses are not drawn under a captured action: the base is the plain run */
function plain(p,state,sample,feet){const now=active(p,state,sample);let q=p;if(now){q={...p,act:now};lead(q,now,feet);if(q.trend&&q.heading!==p.heading)q.trend=split(q.trend,q.heading);for(const{x}of now){if(x.kind==='kick'){q.kicking=false;q.kickPhase=0;}if(x.kind==='head'){q.headingBall=false;q.jump=0;}if(x.kind==='tackle'||x.kind==='foul')q.tackle=0;if(x.footSave)quiet(q);if(x.kind==='fall'){q.fall=0;q.shirtTug=0;q.imbalance=0;}if(x.kind==='save')quiet(q);}}
 if(p.keeper&&usable(p,state,sample))q=ready(q===p?{...p}:q,p,state,sample,now);
 if(!now&&p.keeper&&(p.dive||p.saveReach)&&usable(p,state,sample)&&book(sample).acts.some(x=>x.kind==='save'&&x.id===p.id&&x.index===(state.index??0)&&(!x.dead||x.stay)))quiet(q);return q;}
/* the set position: low, hands out, from before the shot until the dive begins (it used to end at the strike, upright) */
function ready(q,p,state,sample,now){const shot=state.chance?.penaltyContact??3.8,t=content(state,state.physicsTime),mine=state.chance&&p.team!==state.chance.team;if(!mine||state.incident||!(t>shot-1.1&&t<shot+1.2)){if(q.keeperSet&&mine)q.readiness=0;/* V453 the ball is still alive after a save, a post or a block: back in the set position, hands ready for the second one */if(mine&&!state.incident&&t>=shot+1.2&&state.phase==='playing'&&!p.cradle&&!p.keeperHands&&p.handThrow==null){const b=state.ball,live=Math.abs(b.x)<52.4&&Math.abs(b.z)<34&&state.resolution?.stage!=='out'&&!state.outOfPlay,act=now?.find(m=>m.x.kind==='save'||m.x.footSave),w=live?(1-smooth(20,30,Math.hypot(b.x-p.x,b.z-p.z)))*(1-smooth(2.4,4.4,p.speed||0))*(act?smooth(.95,1.40,act.u):smooth(shot+1.1,shot+1.6,t)):0;if(w>.02){q.keeperSet=true;q.readiness=w*.85;q.setLoad=w*.45;}}return q;}const act=now?.find(m=>m.x.kind==='save'||m.x.footSave);let w=smooth(shot-1.0,shot-.5,t)*(act?1:1-smooth(3.2,5.5,p.speed||0));w*=act?1-smooth(-.15,-.02,act.u):1-smooth(shot+.45,shot+1.1,t);q.keeperSet=w>.001;q.readiness=w;q.setLoad=w*smooth(shot-.45,shot-.05,t)*.8;return q;}
/* the body opens towards a pass before the strike and stays there while the run catches up: the engine turns only after it */
const footOf=(x,p,feet)=>x.foot??=(x.player?.kickFoot||feet?.resolve?.(x.player||p)?.foot||'right');
function lead(q,now,feet){let best=null;for(const m of now)if(m.x.kind==='kick'&&(!best||Math.abs(m.u)<Math.abs(best.u)))best=m;if(!best)return;const{x,u}=best,plan=chooseKick(x,footOf(x,q,feet)==='left'?'L':'R');if(!plan)return;const open=plan.open;
 const turned=(list,v)=>{const n=Math.min(8.999,v*x.rate/.15),i=Math.floor(n);return mix(list[i],list[i+1],n-i);},time=(d,least,most)=>clamp(Math.abs(d)/6,least,most)/* about 9 rad/s at most */,slope=(list,v)=>clamp((turned(list,v+.03)-turned(list,Math.max(0,v-.03)))/(v<.03?.03+v:.06),-9,9);let to;
 /* always the shorter way round: from the run into the strike, and from the strike into the run that follows */
 if(u<0){const span=time(wrap(open.at-turned(x.behind,.40)),.34,.58),from=-.06-span;if(u<=from)return;if(u>-.06)to=open.at;else{const s=(u-from)/span,h=turned(x.behind,-from),v=-slope(x.behind,-from);to=h+span*v*(s*(1-s)*(1-s))+wrap(open.at-h)*s*s*(3-2*s);}}
 else{const last=x.until/x.rate,from=Math.min(.12,last-.36),span=Math.min(time(wrap(open.end-turned(x.ahead,.46)),.46,.72),last-from);if(u>=from+span)return;to=mix(open.at,open.end,smooth(0,.3,u));if(u>from){const s=(u-from)/span,h=turned(x.ahead,from+span),v=slope(x.ahead,from+span);to+=wrap(h-open.end)*s*s*(3-2*s)+span*v*(s*s*(s-1));}}
 q.heading=x.root.heading+to;}
const takesOver=p=>!!p.act?.some(m=>m.x.kind!=='kick');
function quiet(q){q.dive=0;q.saveReach=0;q.diveLift=0;q.keeperContactPoint=null;q.saveQuiet=true;}
/* p: the player as the engine gives him; feet: the preferred-foot table; returns the act drawn or null */
function pose(a,p,state,sample,feet){delete a.root.userData.act;const list=p.act;if(!list)return null;const parts=[];let top=null;
 list.forEach(({x,u},i)=>{const room=i?Math.max(.06,(list[i-1].u-u)*.92):9,foot=footOf(x,p,feet),out=x.kind==='kick'?kick(a,p,x,u,foot==='left'?'L':'R',room):x.kind==='save'?save(a,p,x,u,room):x.kind==='head'?head(a,p,x,u,room):x.kind==='fall'?fall(a,p,x,u,state):tackle(a,p,x,u,room);if(!out)return;parts.push(out);if(!top||out.weight>=top.weight*.6)top=out;});
 if(!top)return null;const owns=!!top.owns;if(owns){const low=rest(a);if(low<.004){a.body.position.y+=.004-low;a.root.updateMatrixWorld(true);}}
 a.root.userData.act={kind:top.kind,weight:+top.weight.toFixed(3),clip:top.clip,mirrored:!!top.mirrored,u:+top.u.toFixed(3)};return{owns,foot:top.foot,kind:top.kind,weight:top.weight,parts};}
/* V446: a caught ball rests on the chest between both gloves; it used to hang in the air beside a keeper with lowered arms */
function cradle(a,p,state,act){const c=clamp(p.cradle||0),busy=act?.kind==='save'?clamp(act.weight):0,w=c*(1-busy),grip=c*smooth(0,.22,1-busy);if(w<.002)return;a.root.updateWorldMatrix(true,true);const b=a.waist.localToWorld(V(0,.235,.255)),s0=state.heldBall||state.ball,at=V(mix(s0.x,b.x,w),mix(s0.y,b.y,w),mix(s0.z,b.z,w));state.heldBall={x:at.x,y:at.y,z:at.z};const hold=a.waist.worldToLocal(at.clone());for(let i=0;i<2;i++)Motion.solveArm(a,i,[hold.x+(i?1:-1)*.118,hold.y-.02,hold.z+.02],grip);a.head.rotateX(.10*w);a.root.updateWorldMatrix(true,true);}
/* V450 how a ball is really struck. The captured strikes put the standing foot half a metre behind the ball and the hips behind that foot:
   the player seemed to sit down and poke at the ball. Measured kicks (instep and side-foot, seconds around contact): the standing foot lands
   beside the ball and stays there, the hips come over it, the kicking thigh goes back with the heel up, leads, stops, and the shank whips
   through. Arms, shoulders and the way in and out stay captured. Angles: thigh forward +, knee flexion. */
const SWING={drive:[[-.40,2,40],[-.28,-16,66],[-.17,-31,92],[-.105,-21,108],[-.05,0,88],[0,21,44],[.04,43,19],[.09,64,9],[.16,74,17],[.26,56,44],[.38,24,46],[.52,4,30]],push:[[-.36,4,30],[-.22,-13,48],[-.13,-17,64],[-.055,-1,50],[0,13,29],[.05,27,14],[.12,35,12],[.22,25,26],[.36,8,26],[.52,2,22]]};
const curve=(K,u,c)=>{const n=K.length;if(u<=K[0][0])return K[0][c];if(u>=K[n-1][0])return K[n-1][c];let i=0;while(K[i+1][0]<u)i++;const slope=j=>j<=0||j>=n-1?0:(K[j+1][c]-K[j-1][c])/(K[j+1][0]-K[j-1][0]),h=K[i+1][0]-K[i][0],q=(u-K[i][0])/h,q2=q*q,q3=q2*q;return(2*q3-3*q2+1)*K[i][c]+(q3-2*q2+q)*h*slope(i)+(3*q2-2*q3)*K[i+1][c]+(q3-q2)*h*slope(i+1);};
function strike(a,act){const S=act.strike;if(!S)return;const u=act.u,index=act.index,sup=1-index,out=index?1:-1,b=act.ball,f=V(Math.sin(act.aim),0,Math.cos(act.aim)),left=V(f.z,0,-f.x),w=smooth(-.46,-.16,u)*(1-smooth(.20,Math.min(.56,S.until),u))*S.fit;if(w<.002)return;
 const L=(a.legs[0].knee.position.length()+a.legs[0].boot.position.length())*Math.abs(a.body.scale.y),power=S.power;a.root.updateWorldMatrix(true,true);
 /* 1. the hips: over the standing foot at contact, tall enough for a nearly straight standing leg */
 const plant=V(b.x,0,b.z).addScaledVector(f,-.17-.05*power).addScaledVector(left,-out*(.235+.02*power)),hips=plant.clone().addScaledVector(f,-.085+.04*(1-power)).addScaledVector(left,out*.085),shift=limit({x:hips.x-S.hips.x,z:hips.z-S.hips.z},.62),low=V(0,-HIPS,0),now=a.root.localToWorld(hipCentre(a)),tall=.075+L*(.952-.02*power),level=smooth(-.38,-.12,u)*(1-smooth(.14,.42,u))*S.fit;
 const to=V(now.x+shift.x*w,mix(now.y,Math.max(now.y,tall),level),now.z+shift.z*w);
 /* 2. the trunk: tall while the leg goes back, over the ball at contact, leaning to the side of the standing foot */
 {const q=a.waist.getWorldQuaternion(Q()),up=V(0,1,0).applyQuaternion(q),fore=mix(.20,mix(.02,.20,smooth(-.16,.02,u)),power)+.10*power*smooth(.03,.16,u),side=(.05+.15*power)*smooth(-.22,-.03,u)*(1-smooth(.10,.34,u)),aim=V(0,1,0).addScaledVector(f,Math.tan(fore)).addScaledVector(left,-out*Math.tan(side)).normalize(),r=Q().setFromUnitVectors(up,aim),k=.72*level;a.waist.quaternion.copy(a.body.getWorldQuaternion(Q()).invert().multiply(Q().slerp(r,k)).multiply(q));a.head.quaternion.premultiply(Q().slerp(Q().setFromAxisAngle(V(1,0,0),.16),level));}
 {const at=a.root.localToWorld(hipCentre(a)),d=a.root.worldToLocal(to.clone()).sub(a.root.worldToLocal(at));a.body.position.add(d);a.root.updateWorldMatrix(true,true);}
 /* 3. the standing foot: lands beside the ball, stays, and only the heel comes up as the body goes on */
 {const l=a.legs[sup],k=smooth(-.33,-.14,u)*(1-smooth(.15,.30,u))*S.fit;if(k>.002){const tip=.62*smooth(.05,.24,u),flat=l.boot.getWorldPosition(V()),goal=plant.clone();goal.y=.070+.085*Math.sin(Math.min(1,tip));goal.addScaledVector(f,.03*Math.sin(tip));goal.y+=.10*smooth(-.34,-.24,u)*(1-smooth(-.24,-.13,u));const was=l.boot.getWorldQuaternion(Q());for(let n=0;n<2;n++){Motion.solveLeg(a,sup,a.waist.worldToLocal(flat.clone().lerp(goal,k)),1);a.root.updateWorldMatrix(true,true);const foot=Q().setFromAxisAngle(UP,act.aim+out*-.06).multiply(Q().setFromAxisAngle(V(1,0,0),tip));l.boot.quaternion.copy(l.knee.getWorldQuaternion(Q()).invert().multiply(was.clone().slerp(foot,k)));a.root.updateWorldMatrix(true,true);const lowest=soleHeight(l);if(lowest<.003||k>.95)goal.y+=(.003-lowest)/Math.max(.3,k);else break;}}}
 /* 4. the kicking leg, as one whip from the hip down */
 {const l=a.legs[index],k=smooth(-.40,-.24,u)*(1-smooth(.24,Math.min(.50,S.until),u))*S.fit;if(k>.002){// Quicker instep through contact, longer follow-through under power.
   // A short pass is checked earlier. Both curves still hit the boot at u=0.
   const swing=u*(1+(power-.5)*(.32-.61*smooth(0,.15,u)));
   const th=mix(curve(SWING.push,swing,1),curve(SWING.drive,swing,1),power)*DEG,kn=mix(curve(SWING.push,swing,2),curve(SWING.drive,swing,2),power)*DEG,sc=Math.abs(a.body.scale.y),l1=l.knee.position.length()*sc,l2=l.boot.position.length()*sc,wide=(.10+.05*power)*smooth(-.36,-.18,u)*(1-smooth(-.10,.02,u))-.10*power*smooth(.05,.18,u),hip=l.hip.getWorldPosition(V()),dir=t=>f.clone().multiplyScalar(Math.sin(t)).add(V(0,-Math.cos(t),0)),goal=hip.clone().addScaledVector(dir(th),l1).addScaledVector(dir(th-kn),l2).addScaledVector(left,out*wide),from=l.boot.getWorldPosition(V()),turnOut=(1-power)*S.inside*smooth(-.20,-.05,u)*(1-smooth(.10,.30,u)),before=l.boot.quaternion.clone();
   Motion.solveLeg(a,index,a.waist.worldToLocal(from.lerp(goal,k)),1);a.root.updateWorldMatrix(true,true);
   if(turnOut>.01){/* side of the foot: knee and toes turn out about the line from the hip to the ankle */const h=l.hip.getWorldPosition(V()),axis=l.boot.getWorldPosition(V()).sub(h).normalize(),q=Q().setFromAxisAngle(axis,-out*.62*turnOut*k),parent=a.waist.getWorldQuaternion(Q());l.hip.quaternion.copy(parent.clone().invert().multiply(q).multiply(parent).multiply(l.hip.quaternion));}
   const point=mix(.05,.58,power),boot=Q().setFromAxisAngle(V(0,1,0),out*.62*turnOut).multiply(Q().setFromAxisAngle(V(1,0,0),point*(1-turnOut)-.12*turnOut));l.boot.quaternion.copy(before.slerp(boot,k));}}
 /* 5. the arms answer the legs: the far arm up and back with the wind-up, across the body with the leg; the near arm goes back */
 {const e=(.45+.55*power)*S.fit,open=smooth(-.34,-.18,u)*(1-smooth(-.06,.07,u))*e,cross=smooth(0,.10,u)*(1-smooth(.20,Math.min(.52,S.until),u))*e,far=a.arms[sup],near=a.arms[index],bend=(arm,x,z,elbow,k)=>{if(k<.002)return;arm.shoulder.quaternion.slerp(Q().setFromEuler(new T.Euler(x,0,z)),k);arm.elbow.quaternion.slerp(Q().setFromEuler(new T.Euler(elbow,0,0)),k);};bend(far,-.35,-out*1.18,-.32,open*.75);bend(near,.75,out*.38,-.55,open*.5);bend(far,-.80,out*.10,-.60,cross*.8);bend(near,.62,out*.42,-.40,cross*.85);a.root.updateWorldMatrix(true,true);}
}
/* V450 the backheel: the standing foot past the ball, the other one swings over it and sends it back with the heel; he looks over his shoulder.
   p.heel {u seconds around the touch, point, foot} */
function heel(a,p){const h=p.heel;delete a.root.userData.heel;if(!h||p.fall||p.tackle||a.official)return;const u=h.u,w=smooth(-.36,-.20,u)*(1-smooth(.05,.23,u));if(w<.004)return;const index=h.foot==='left'?1:0,out=index?1:-1,l=a.legs[index],f=V(Math.sin(p.heading),0,Math.cos(p.heading)),left=V(f.z,0,-f.x),b=h.point;
 a.waist.rotation.x+=.06*w;a.waist.position.y-=P.drop(.045*w);a.waist.rotation.y+=out*.16*w;a.head.rotation.y+=out*.55*w;a.head.rotation.x+=.16*w;a.arms.forEach((m,k)=>{const o=k?1:-1;m.shoulder.rotation.z=mix(m.shoulder.rotation.z,o*(k===index?.45:.78),.7*w);m.shoulder.rotation.x=mix(m.shoulder.rotation.x,k===index?.25:-.35,.6*w);m.elbow.rotation.x=mix(m.elbow.rotation.x,-.7,.6*w);});a.root.updateWorldMatrix(true,true);
 /* the ankle: forward over the ball, then down and back through it; at the touch the heel is on the ball */
 const over=smooth(-.36,-.17,u)*(1-smooth(-.17,.015,u)),after=smooth(0,.13,u),from=l.boot.getWorldPosition(V()),goal=V(b.x,0,b.z).addScaledVector(f,.20+.30*over-.34*after).addScaledVector(left,out*.02);goal.y=.105+.13*over+.24*after;/* he runs on: the foot follows him instead of staying at the spot */{const hip=l.hip.getWorldPosition(V()),back=(goal.x-hip.x)*f.x+(goal.z-hip.z)*f.z;if(back<-.40)goal.addScaledVector(f,-.40-back);}const was=l.boot.quaternion.clone();
 for(let n=0;n<2;n++)Motion.solveLeg(a,index,a.waist.worldToLocal(from.clone().lerp(goal,w)),1),a.root.updateWorldMatrix(true,true);
 l.boot.quaternion.copy(was.slerp(Q().setFromEuler(new T.Euler(-.30*over+.42*after-.12,0,0)),w));a.root.updateWorldMatrix(true,true);const low=soleHeight(l);if(low<.004){const up=l.boot.getWorldPosition(V());up.y+=.004-low;Motion.solveLeg(a,index,a.waist.worldToLocal(up),1);a.root.updateWorldMatrix(true,true);}
 a.root.userData.heel={foot:index?'left':'right',weight:+w.toFixed(3)};}
/* last touch: the foot or the gloves meet the ball exactly at the captured contact */
function finish(a,p,state,all){for(const act of all.parts){if(act.kind==='kick')strike(a,act);touch(a,p,state,act);}}
function touch(a,p,state,act){if(act.kind==='fall'||act.kind==='head')return;a.root.updateWorldMatrix(true,true);const b=act.ball;
 if(act.index!==undefined){/* V449 the foot goes THROUGH the ball: it used to be held on the spot of the contact for a tenth of a second and every strike looked dead. At contact (u = 0) nothing changes. */const v=act.drive||0,through=v?(act.u<0?v*Math.max(-.03,act.u):v*.075*(1-Math.exp(-act.u/.075))):0,w=smooth(-.075,-.02,act.u)*(1-(act.strike?smooth(mix(.03,.010,act.strike.fit),mix(.12,.055,act.strike.fit),act.u):smooth(v?.03:.025,v?.12:.09,act.u)))*act.weight;if(w<.002)return;const l=a.legs[act.index],toe=point(l.boot,0,-.02,.13),d=V(b.x+Math.sin(act.aim)*(through-.10),(act.slide?Math.max(.17,b.y):Math.max(.05,b.y-.035))+(through>0?through*through*(act.lift||0):0),b.z+Math.cos(act.aim)*(through-.10)).sub(toe),n=d.length();a.root.userData.act.miss=+n.toFixed(3);if(n>.5)d.multiplyScalar(.5/n);const goal=l.boot.getWorldPosition(V()).add(d);Motion.solveLeg(a,act.index,a.waist.worldToLocal(goal),w);a.root.updateWorldMatrix(true,true);return;}
 const fists=act.key==='punch';if(fists&&act.u>-.24&&act.u<.36&&act.weight>.4)a.root.userData.grip=1;
 if(act.kind==='save'){const w=smooth(-.16,-.02,act.u)*(act.hold?1-smooth(1.0,1.3,act.u):1-smooth(fists?.10:.03,fists?.26:.13,act.u))*act.weight;const drawn=act.hold&&act.u>0;let ball=V(b.x,b.y,b.z);if(drawn){const mid=point(a.arms[0].elbow,0,-P.HAND,.005).add(point(a.arms[1].elbow,0,-P.HAND,.005)).multiplyScalar(.5);ball.lerp(mid,smooth(0,.10,act.u));ball.y=Math.max(.115,ball.y);}
  if(w>.002){const side=point(a.arms[1].shoulder,0,0,0).sub(point(a.arms[0].shoulder,0,0,0)).normalize();for(let i=0;i<2;i++){if(!act.hold&&act.near!=null&&i!==act.near)continue;const goal=ball.clone().addScaledVector(side,(i?1:-1)*(act.hold?.125:fists?.075:.05));if(fists){/* drawn back before the ball, straight through it afterwards */const f=point(a.root,Math.sin(act.face||0),0,Math.cos(act.face||0)).sub(point(a.root,0,0,0));goal.addScaledVector(f,-.22*smooth(-.24,-.10,act.u)*(1-smooth(-.09,-.01,act.u))+.20*smooth(0,.09,act.u));goal.y+=.10*smooth(0,.10,act.u);}Motion.solveArm(a,i,a.waist.worldToLocal(goal).toArray(),w);}a.root.updateWorldMatrix(true,true);}
  if(drawn&&act.weight>.02){const k=act.weight,s0=state.ball;state.heldBall={x:mix(s0.x,ball.x,k),y:mix(s0.y,ball.y,k),z:mix(s0.z,ball.z,k)};}}
}
/* V451 a set piece (penalty, free kick, one against one): the goalkeeper who does not touch the ball dives where his mode sent him, never
   magically at the ball; the one who saves it gets up sooner. p = the goalkeeper, ball = the ball at this instant */
function goalie(p,ball,saved,touched,reach=.98){if(!p)return p;if(saved)p.quickRise=true;if(p.keeperHold)p.cradle=smooth(.45,.95,p.holdBlend??1);if(touched||p.keeperHold||p.keeperHolding)return p;const side=Math.abs(p.diveSide||0)<.01?0:Math.sign(p.diveSide),out=Math.sin(p.heading||0),y=clamp(p.saveHeight??1,.24,2.05),aim=side?{x:p.x+out*.12,y,z:p.z+side*reach}:{x:p.x+out*.34,y:clamp(y,.5,1.35),z:p.z};if(ball){const d=Math.hypot(aim.y-ball.y,aim.z-ball.z);if(d<.42&&Math.abs(ball.x-aim.x)<2.5){if(side)aim.z=ball.z-side*.44;else aim.y=ball.y>1?ball.y-.45:ball.y+.45;}}p.saveAim=aim;p.saveStyle=side?'parryWide':'reflex';return p;}
/* V451 the state of another mode in the terms of the 11v11 film: `index` = the action (kick, rally), one clock for picture and ball */
function frame(s,index=0,off=false,start=null){s.players?.forEach((p,i)=>{if(p.id!==i){p.playerId??=p.id;p.id=i;}});/* the slot, as in the match */s.index=index;if(start!=null)s.actStart=start;s.clockRate=1;s.actsOff=!!off;s.incident=null;s.kickoff=null;s.pregame=null;s.endSequence=null;s.substitution=null;if(s.chance)s.chance.quickRelease=null;return s;}
function begin(state,sample){delete state.heldBall;if(!sample||!Number.isFinite(state.time)||state.pregame||state.endSequence)return;prepare(sample,state.time);trends(state,sample);}
return{frame,goalie,heel,cradle,pose,plain,active,takesOver,begin,finish,trends,capture,lay,mark,path,rest,hipCentre,reach:legs,prepare,KICKS,SAVES,HEADERS,TACKLES,FALLS,RATE,inspect:sample=>book(sample).acts.map(({kind,id,index,at,dead,plan})=>({kind,id,index,at,dead:!!dead,clip:plan?.k?.clip,mirrored:plan?.mirrored}))};});
