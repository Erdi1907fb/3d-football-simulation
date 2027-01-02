var Next90BP=typeof Next90Proportions!=='undefined'?Next90Proportions:typeof require==='function'?require('./body-proportions.js'):null;/* V260 realistic proportions */
/* Distance-driven gait + contact IK. swingArc adapted from Pablo Mesquida's
 * three-procedural-locomotion (MIT); notice/source in vendor/procedural-locomotion.
 * Root position, ball, match time and outcomes are never changed here. */
(function(r,f){if(typeof module==='object'&&module.exports){let g=null,x=null;try{g=require('./mocap-gaits.js');}catch{}try{x=require('./mocap-transitions.js');}catch{}module.exports=f(require('./vendor/three.min.js'),require('./football-animation.js'),g,x);}else r.Next90AthleteMotion=f(r.THREE,r.SekmeFootballAnimation,r.Next90MocapGaits,r.Next90MocapTransitions);})(typeof globalThis!=='undefined'?globalThis:this,function(T,M,GAITS,TRANS){'use strict';
/* V288 measured transitions (100STYLE StartStop/TR1, CC BY 4.0): per-bin medians, read with linear interpolation and the
 * zero-input value removed so steady running is unchanged. Inputs are clamped to the captured range. */
const curve=(table,x)=>{const t=(table||[]).filter(b=>b[1]!=null);if(!t.length)return 0;if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const a=t[i-1],b=t[i],q=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*q;}return t[t.length-1][1];};
const response=(key,x,lo,hi)=>TRANS?curve(TRANS[key],Math.max(lo,Math.min(hi,x)))-curve(TRANS[key],0):0;
function transition(p,speed){const acc=p.trend?p.trend.accel:Number.isFinite(p.accel)?p.accel:0,turn=p.trend?p.trend.turn:Number.isFinite(p.turnRate)?p.turnRate:0;/* V441 p.trend: posture follows the fitted run, not the frame noise of the engine */
 /* football players accelerate harder than the capture (peak 2.6 m/s2); beyond it the response saturates */
 /* beyond the captured braking (-2.65 m/s2) a hard football stop needs the whole body behind the planted feet: the centre of mass must lean back by atan(a/g) */const hard=Math.min(0,acc+2.65);/* V292: posture follows the trend, not every stop-go of the steering: the extra hard-stop lean only exists at running speed and is capped (~8 deg), the start lean is capped (~13 deg). Before, 5v5 reversals rocked the body 21 deg back then 16 deg forward within half a second (penguin rocking). *//* V441: the binned capture jumps up and down on the braking side (+2, -4, +2 deg between -1.2 and -2.8 m/s2), so the trunk nodded through every stop; same end values, one smooth monotone curve */
 return{pitch:(TRANS?acc>0?.17*smooth((acc-.35)/3.3)/* V442: .27 put a starting player 25 degrees forward together with the running trunk, which read as falling */:-.065*(1-Math.exp(acc/1.5)):0)+Math.max(-.14,Math.atan(hard/9.81)*.75)*smooth((speed-2)/3),drop:Math.max(0,response('dropByAccel',acc,-3.75,3.75)),headLead:response('headLeadByYawRate',turn,-2.375,2.375)*Math.min(1,speed/2.5),acc,turn};}
const PITCH=new T.Vector3(1,0,0),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
function swingArc(t,walk=1){const peak=.5+(.25-.5)*walk;if(t>=peak)return 1-smooth((t-peak)/(1-peak));return mix(Math.sin(Math.PI/2*t/peak),smooth(t/peak),walk);}
function footCycle(phase,speed){const run=smooth((speed-2)/3.5),duty=mix(.60,.29,run),u=((phase%1)+1)%1,half=mix(.24,.40,run)*smooth(speed/.65);if(u<duty){const q=u/duty;return{forward:half*(1-2*q),height:0,roll:mix(-.12,.28,smooth((q-.7)/.3)),stance:true};}const q=(u-duty)/(1-duty);return{forward:mix(-half,half,smooth(q)),height:mix(.075,.23,run)*swingArc(q,1-run),roll:mix(.28,-.12,smooth(q)),stance:false};}
/* V256 motion-capture gait: phase-aligned curves from real recordings (100STYLE Neutral walk/jog/back/side, CC BY 4.0;
 * CMU subjects 9/35 running). The engine keeps root motion, phase and contacts; feet still land through IK on the
 * same stride, but their path, roll and the pelvis/trunk/arm motion follow a real person instead of sine waves. */
const stock=GAITS?.gaits||null,GN=GAITS?.samples||64;
let balance=null,hasBalance=false,G=stock;
const finiteCurve=(values,n)=>Array.isArray(values)&&values.length===n&&values.every(v=>Number.isFinite(v)&&Math.abs(v)<=8);
const captured={},ALONG=k=>k.length===3&&k[1]==='b';
/* V441: ball of the foot (two thirds of the way from ankle to toe tip) from toe path and foot pitch, for profiles recorded without it */
function ballCurves(c,stride,H){const out={},half=stride/2,rest=.32*.2225*H,centre=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return a.map(v=>v-m);};for(const n of ['l','r']){const y=c[n+'ty'].map((v,i)=>v*H-rest*Math.sin(c[n+'pitch'][i])),low=Math.min(...y);out[n+'bx']=c[n+'tx'];out[n+'by']=y.map(v=>(v-low)/H);out[n+'bz']=centre(c[n+'tz'].map((v,i)=>v*half-rest*Math.cos(c[n+'pitch'][i]))).map(v=>v/half);}return out;}
function adoptProfile(profile){
if(profile?.schema===1&&profile.samples===GN&&stock)for(const key of ['run','sprint']){
 const gait=profile.gaits?.[key],curves=gait?.curves,named=Object.keys(stock[key].curves).filter(k=>!ALONG(k));
 if(curves&&named.every(k=>finiteCurve(curves[k],GN)))captured[key]={...stock[key],curves:{...Object.fromEntries(named.map(k=>[k,curves[k]])),...ballCurves(curves,gait.stride||stock[key].stride,gait.hipHeight||stock[key].hipHeight)}};
}
balance=profile?.jumpBalance;hasBalance=finiteCurve(balance?.lean,17)&&finiteCurve(balance?.arms,17);
if(stock)G={...stock,...captured};
updateAmplitude();
}
const MIRROR={lbx:'rbx',rbx:'lbx',lby:'rby',rby:'lby',lbz:'rbz',rbz:'lbz',ltx:'rtx',rtx:'ltx',lty:'rty',rty:'lty',ltz:'rtz',rtz:'ltz',lpitch:'rpitch',rpitch:'lpitch',lswing:'rswing',rswing:'lswing',labd:'rabd',rabd:'labd',lelbow:'relbow',relbow:'lelbow'},NEG=new Set(['lbx','rbx','ltx','rtx','sway','pyaw','proll','tilt','tyaw']);
/* Sum one gait's curves into out (metres/radians). Forward/back curves store foot z in steps and x in hip heights; side
   curves the other way round (they were mirrored to "moving to the actor's right"); mirror=true flips them to the left. */
function sample(key,u,out,w,scale,mirror=false){const c=G?.[key]?.curves;if(!c||w<=0)return;const across=key.startsWith('side'),seat=across?SHUFFLE.seat:G[key].ball||stock[key].ball;out.ballX+=(seat?.x??.08)*w;out.ballZ+=(seat?.z??.05)*w;out['_w_'+key]=(out['_w_'+key]||0)+w;const x=(((u%1)+1)%1)*GN,i=Math.floor(x)%GN,j=(i+1)%GN,t=x-Math.floor(x);for(const k in c){if(across&&(ALONG(k)||k==='lpitch'||k==='rpitch'))continue;const v=(c[k][i]+(c[k][j]-c[k][i])*t)*(ALONG(k)?scale[k[2]]:1),dst=mirror?(MIRROR[k]||k):k;const add=(mirror&&NEG.has(k)?-v:v)*w;out[dst]=(out[dst]||0)+add;if(k[1]==='b'&&k.length===3){const part=k[2]==='z'?(key.startsWith('back')?'_b':'_f'):0;if(part)out[dst[0]+part]=(out[dst[0]+part]||0)+add;}}}
/* half range of the upper-arm swing in each recording */
const AMP={};function updateAmplitude(){if(G)for(const k in G){const c=G[k].curves,a=x=>(Math.max(...c[x])-Math.min(...c[x]))/2||.01;AMP[k]=(a('lswing')+a('rswing'))/2;}}
adoptProfile(globalThis.Next90PrivateMotion);
const privateReady=typeof document!=='undefined'&&/(?:^|; *)next90_motion_enabled=1(?:;|$)/.test(document.cookie||'')&&typeof fetch==='function'
 ?fetch('mocap-profile.php?profile=1',{credentials:'same-origin',cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(5000)}).then(r=>r.ok?r.json():null).then(p=>{if(p)adoptProfile(p);}).catch(()=>{})
 :Promise.resolve();
const SWING_MEAN=(g,s0)=>{let s=0,w=0;for(const k in G){const c=G[k].curves[s0+'swing'];s+=(c.reduce((a,b)=>a+b,0)/c.length)*(g['_w_'+k]||0);w+=g['_w_'+k]||0;}return w?s/w:0;},HEAD_MEAN=g=>{let s=0,w=0;for(const k in G){const c=G[k].curves.hpitch;s+=(c.reduce((a,b)=>a+b,0)/c.length)*(g['_w_'+k]||0);w+=g['_w_'+k]||0;}return w?s/w:(g.hpitch||0);},ramp=(v,a,b)=>clamp((v-a)/(b-a)),REST_PITCH=-.495/* captured ankle-to-toe angle of a foot flat on the ground, the same in every recording */;
/* V258 personal running style from the player's body profile (mass m, upper-body u, lower-body l in -1..1) plus a small
   stable per-player variation, so two players never run with the identical averaged gait. Presentation only. */
/* V453 what a position makes of a runner: quick (short fast steps, high knees, pumping arms), heavy (long flat stride, arms away from the body,
   shoulders that roll), neat (upright, head up, quiet low arms). Build and the man's own quirks come on top. */
const TRAITS={LW:[.9,-.4,.3],RW:[.9,-.4,.3],LM:[.7,-.2,.3],RM:[.7,-.2,.3],LB:[.5,0,0],RB:[.5,0,0],LWB:[.7,-.1,.1],RWB:[.7,-.1,.1],ST:[.3,.35,0],CF:[.3,.2,.3],SS:[.4,-.1,.6],AM:[.2,-.3,1],CAM:[.2,-.3,1],CM:[0,0,.6],DM:[-.2,.35,.35],CDM:[-.2,.35,.35],CB:[-.7,.9,-.1],LCB:[-.7,.9,-.1],RCB:[-.7,.9,-.1],GK:[-.3,.4,0]};
function runStyle(a){const role=String(a.identity?.role||''),b=a.characterRig?.profile?.build||{},m=+b.m||0,u=+b.u||0,l=+b.l||0,key=(a.root.userData.playerId??'')+'|'+role+'|'+m+'|'+u+'|'+l,c=a.root.userData.runStyle;if(c&&c.key===key)return c;const id=String(a.root.userData.playerId||a.index||0);let h=2166136261;for(const ch of id)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;let g=Math.imul(h^(h>>>13),1540483477)>>>0;g^=g>>>15;const r=k=>(((h>>>(k*5))&31)/31-.5)*2,o=k=>(((g>>>(k*5))&31)/31-.5)*2;
 const[Q,H,N]=TRAITS[role]||[0,0,0],quick=clamp(Q+.30*l-.35*m,-1.2,1.2),heavy=clamp(H+.45*m+.2*u,-1.1,1.4),neat=clamp(N-.15*m,-.4,1.2);
 const st={key,arm:clamp(1+.22*u-.08*m+.10*quick-.16*neat+.12*r(0),.62,1.40),lift:clamp(1+.28*l-.12*m+.12*quick-.08*heavy+.08*r(1),.72,1.42),lean:clamp(1+.18*l+.06*m+.14*quick-.30*neat+.10*r(2),.55,1.40),bob:1+.12*l-.18*m+.10*quick+.08*r(3),elbow:clamp(.10*u+.16*quick-.12*heavy-.06*neat+.10*r(4),-.32,.34),
  stride:clamp(1-.045*quick+.03*heavy-.035*neat+.02*o(0),.92,1.07),wide:clamp(.065*heavy+.035*neat-.03*quick+.035*o(1),-.04,.13),roll:clamp(.030*heavy-.012*neat+.014*o(2),0,.055),chin:.055*neat-.03*quick+.03*o(3),toe:.05+.075*o(4),uneven:.13*r(5)/* one arm works harder than the other */,strike:{power:clamp(1+.16*heavy+.10*quick-.10*neat+.10*o(5),.78,1.30),lean:.05*o(1)+.03*heavy,arms:1+.30*o(2)+.15*heavy}};a.root.userData.runStyle=st;return st;}
/* the length of this man's steps against the average one: his legs and his way of running; every reader of the step count uses the same number */
const paceOf=a=>Math.max(.85,Math.min(1.15,a.root.userData.physique?.heightScale||1))*runStyle(a).stride;
/* Ball-of-foot path in metres: along the run the captured curve is in steps, across it in hip heights. ballX/ballZ = where the foot works
   relative to the hips (runners land under the body, walkers a hand in front of it). */
/* V453 the side step. The recorded one was walked with the feet passing each other, its standing foot moved with the player as often as against
   him: 1-2 m/s of sliding, seen most on keepers and on the last defender. This is the defender's shuffle: the leading foot reaches out, the
   other closes behind it, never past it; two of them in the time of two running steps, so nobody has to do the splits. */
const SHUFFLE={seat:{x:.20,z:.045},duty:.58,late:.23};
function shuffle(out,u,step,w,left){if(w<=0)return;const v=u*2,D=SHUFFLE.duty,far=step*D;for(const f of['l','r']){const lead=(f==='l')===left,t=(((v-(lead?0:SHUFFLE.late))%1)+1)%1;let at,up=0,tip=0;if(t<D){at=far*(.5-t/D);tip=.30*smooth((t/D-.72)/.28);}else{const q=(t-D)/(1-D),s=q*q*(3-2*q);
   /* it leaves and lands at the speed of the grass */const m=-step*(1-D);at=(2*q**3-3*q*q+1)*(-far/2)+(q**3-2*q*q+q)*m+(-2*q**3+3*q*q)*(far/2)+(q**3-q*q)*m;up=Math.sin(Math.PI*q)**1.3*(.040+.045*Math.min(1,step));tip=.30*(1-smooth(q/.45));}
  out[f+'_s']=(out[f+'_s']||0)+at*w;out[f+'by']=(out[f+'by']||0)+up*w;out[f+'pitch']=(out[f+'pitch']||0)+(REST_PITCH-tip)*w;}}
const HIPM=.95/* hip joint above the grass, metres */;
function gaitPose(speed,forward,lateral,u,stepScale,hipM,plantStep=0){const side=smooth(ramp(Math.abs(lateral),.50,.72)),back=(1-side)*smooth(ramp(-forward,.1,.5)),fwd=1-side-back,out={ballX:0,ballZ:0},step=plantStep||stepScale,along=()=>({z:step,x:hipM,y:hipM}),across=()=>({z:hipM,x:step,y:hipM}),left=lateral>0;
 const walkRun=ramp(speed,1.5,2.5),jogSprint=ramp(speed,1.9,3.9)/* V441: the jog was recorded at 1.4 m/s, half of it on both feet; from 3 m/s on people fly between steps */;
 sample('walk',u,out,fwd*(1-walkRun),along('walk'));sample('run',u,out,fwd*walkRun*(1-jogSprint),along('run'));sample('sprint',u,out,fwd*walkRun*jogSprint,along('sprint'));
 const br=ramp(speed,1.0,2.4);sample('backWalk',u,out,back*(1-br),along('backWalk'));sample('backRun',u,out,back*br,along('backRun'));
 const sr=ramp(speed,.9,2.2);sample('sideWalk',u,out,side*(1-sr),across('sideWalk'),left);sample('sideRun',u,out,side*sr,across('sideRun'),left);shuffle(out,u,step,side,left);
 /* V453: a foot on the ground travels against the player's own direction, at his own speed. The recordings are straight ahead, straight back and
    straight across; on every direction in between each gave only its share along its own axis, the sum was shorter than the way the body
    made, and the standing foot was dragged over the grass. The way along is added up as one number and laid on the travelled line. */
 for(const f of['l','r']){const fz=out[f+'_f']||0,bz=out[f+'_b']||0,sx=out[f+'_s']||0,len=Math.hypot(lateral,forward)||1,way=fz-bz+sx;out[f+'bz']=(out[f+'bz']||0)-fz-bz+way*forward/len;out[f+'bx']=(out[f+'bx']||0)+way*lateral/len;}
 out.ballZ-=fwd*(1-walkRun)*clamp((speed-.73)*.085,0,.07);/* faster walkers reach less far ahead of the hips than the slow recorded one, and push off further behind */out.side=side;out.back=back;out.fwd=fwd;out.pace=ramp(speed,1.4,4);return out;}
// Sampled player velocities and heading both use scene coordinates. Preserve zero components.
function movement(p,s){const speed=clamp(p.speed||0,0,10),heading=p.heading||0,vx=Number.isFinite(p.vx)?p.vx:Math.sin(heading)*speed,vz=Number.isFinite(p.vz)?p.vz:Math.cos(heading)*speed;return{speed,vx,vz,forward:clamp((Math.sin(heading)*vx+Math.cos(heading)*vz)/Math.max(.1,speed),-1,1),lateral:clamp((Math.cos(heading)*vx-Math.sin(heading)*vz)/Math.max(.1,speed),-1,1)};}
/* V262 turning on the spot: a player who rotates while (almost) standing steps round instead of spinning on planted
   feet. Phase comes from the heading itself (one two-step cycle per 90 deg), so the stance foot keeps its world yaw
   exactly; the heading rate (only to fade the stepping in/out) is a short presentation memo per actor. */
function turnStep(a,p,s,speed){const ud=a.root.userData,t=Number(s.presentationTime??s.time??s.physicsTime)||0,h=p.heading||0,m=ud.turnMemo;let rate=0;if(m&&t>m.t&&t-m.t<.25){let d=h-m.h;d=Math.atan2(Math.sin(d),Math.cos(d));rate=m.r*.5+.5*d/(t-m.t);}else if(m&&t===m.t)rate=m.r;ud.turnMemo={t,h,r:rate};
 const w=smooth((Math.abs(rate)-.5)/1.5)*(1-smooth((speed-.05)/.13));if(w<.01||p.kicking||p.receiving||p.headingBall||p.keeper&&!p.arenaKeeper)return;
 const snap=M.begin(a,'turnStep'),u=h/(Math.PI/2),feet=[];a.waist.position.y-=Next90BP.drop(.015);
 for(let k=0;k<2;k++){const leg=a.legs[k],phi=((u+k*.5)%1+1)%1,stance=phi<.5,delta=Math.PI/2*(stance?.25-phi:phi-.75),lift=stance?0:.055*Math.sin(Math.PI*(phi-.5)/.5),x0=leg.hip.position.x,z0=.02,c=Math.cos(delta),sn=Math.sin(delta);
  M.solveLeg(a,k,new T.Vector3(x0*c+z0*sn,.075+lift-a.waist.position.y,-x0*sn+z0*c),1);leg.boot.quaternion.copy(leg.knee.quaternion).premultiply(leg.hip.quaternion).invert();leg.boot.rotation.y+=delta;feet.push({stance,height:lift,yaw:delta});}
 a.waist.rotation.y+=clamp(rate*.06,-.12,.12);M.blend(snap,w);ud.athleteMotion={build:262,source:'turn-step',mode:'turn',weight:w,feet};}
/* V303: during a goal celebration the team-mates running to the corner and the opponents walking away still need a real
   gait. Skipping every celebrating/disappointed player left them on the short procedural stride, whose feet never
   planted at 4-5 m/s (skating for 2-3 s). Only the scorer's solo moment, the group huddle and slow movement keep their
   authored poses. */
function celebrationLocomotion(p){return (p.speed||0)>.6&&!p.dive&&!p.fall&&p.celebrationStage!=='group'&&!(p.goalScorer&&p.celebrate&&(p.celebrationStage==='solo'||(p.celebrationTime||0)>(p.celebrationSlideEnd||0)-(p.celebrationSlideLead??1.8)));/* knee/belly/side slides stay exactly as authored */}
/* V303: a keeper running back or out at pace (not diving, not set) uses the real gait too. */
function pace(p){return p.trend?p.trend.speed:p.speed||0;}
function keeperRun(p){return pace(p)>.7&&!p.dive&&!p.fall&&!p.keeperHold;/* V449: the ready keeper too. He glided across his goal at 2-4 m/s in a frozen crouch because `keeperSet` switched his legs off */}
function gate(p){const v=pace(p);let k=1;if(p.askPass||p.organize)k*=smooth((v-.25)/.65);/* V303: arm-only gestures never freeze a running player's legs */if(p.blocking)k*=mix(1,smooth((v-1.1)/.9),Math.min(1,p.blocking*4));/* V306: a block made on the run keeps the real gait (arms only) */if(p.keeper&&!p.arenaKeeper)k*=smooth((v-.7)/.9);return k;}
/* V441: the lean of the run belongs to the fitted pace, not to the first metre covered. At a standing start the gait fades in within
   two frames; the trunk used to fall forward 12 degrees with it. The part the gait does not carry yet is added here. */
function leanOf(p,style){const t=p.trend,tr=transition(p,t.speed);return{x:smooth((t.speed-.15)/1.7)*(TRANS?tr.pitch*.85:clamp(t.accel/9.81,-.6,.4)*.35)*style,z:-clamp(Math.atan(t.side/9.81)*.55,-.24,.24)*smooth(t.speed/2.5)};}
function settle(a,p,w){if(!p.trend||w<.001)return;const l=leanOf(p,runStyle(a).lean);a.body.rotation.x+=l.x*w;a.body.rotation.z+=l.z*w;a.waist.rotation.z-=l.z*.25*w;a.head.rotation.x-=l.x*.92*w;}
/* V441: the walks and jogs were recorded at an easy pace (0.7 and 1.4 m/s) with almost still arms; at match pace that looked like carrying a
   tray. Range of the upper arm by speed from gait literature (half range, radians). */
const SWING=[[0,.09],[.8,.14],[1.3,.235],[1.8,.30],[2.6,.40],[3.5,.50],[5,.62],[7,.74],[10,.80]];
function armWave(g,speed){let have=0,w=0;for(const k in G){const v=g['_w_'+k]||0;if(!v||k.startsWith('back')||k.startsWith('side'))continue;have+=v*AMP[k];w+=v;}if(!w)return .9;let i=1;while(i<SWING.length-1&&SWING[i][0]<speed)i++;const a=SWING[i-1],b=SWING[i],want=a[1]+(b[1]-a[1])*clamp((speed-a[0])/(b[0]-a[0]));return mix(.9,clamp(want/(have/w),.8,4),g.fwd);}
/* V441 the step itself. The captured point is the ball of the foot, the part a person really stands on: the heel lands first, the foot rolls
   over it, the heel lifts and the toes stay down until they push off. Hips come down only as far as the longer steps of a match need, the
   trailing heel rises for the rest. Positions are metres in the actor frame, so the lean of the body never tilts the planted foot. */
const TREAD={y:-.041,z:.080},HEELBACK=.152,XAXIS=new T.Vector3(1,0,0),YAXIS=new T.Vector3(0,1,0);
function stepFeet(a,g,locks,hsc,style){
 a.root.updateWorldMatrix(true,false);a.body.updateWorldMatrix(false,false);a.waist.updateWorldMatrix(false,false);
 const root=a.root.matrixWorld,k3=a.body.scale,turned=a.root.getWorldQuaternion(new T.Quaternion()),waistQ=turned.clone().multiply(a.body.quaternion).multiply(a.waist.quaternion),size=Math.abs(k3.y)*Math.hypot(root.elements[4],root.elements[5],root.elements[6]),plans=[];
 if(size<1e-4)return[0,1].map(()=>({stance:false,height:0,tip:0,yaw:0,contact:0}));
 for(let k=0;k<2;k++){const n=k?'l':'r',side=k?1:-1,leg=a.legs[k],by=Math.max(0,g[n+'by']||0)*style.lift*hsc,yaw=side*(mix(.10,.03,g.pace)+style.toe*(1-.45*g.pace))*g.fwd,tip=clamp(REST_PITCH-(g[n+'pitch']??REST_PITCH),-.42,1.25),low=tip<0?by+HEELBACK*Math.sin(tip):by,ball=new T.Vector3(side*g.ballX*hsc+(g[n+'bx']||0),0,g.ballZ*hsc+(g[n+'bz']||0)).applyMatrix4(root),L=locks[k];
  /* V293 stance lock, now on the ball of the foot: it keeps its world place from touch-down to toe-off, whatever speed changes, curves and
     blends do to the average path; at lift-off the rest fades out with the height of the foot. */
  if(low<(L?.on?.022:.012)/* once down it stays down until it clearly lifts */){if(!L?.on)locks[k]={on:true,x:ball.x,z:ball.z};else{const dx=ball.x-L.x,dz=ball.z-L.z,d=Math.hypot(dx,dz),limit=.26*hsc;if(d>limit){const y=(d-limit)/d;L.x+=dx*y;L.z+=dz*y;}ball.x=L.x;ball.z=L.z;}}
  else if(L){if(L.on){L.dx=L.x-ball.x;L.dz=L.z-ball.z;L.on=false;}const keep=1-smooth((by-.012)/.055);if(keep<.01)locks[k]=null;else{ball.x+=L.dx*keep;ball.z+=L.dz*keep;}}
  ball.y=root.elements[13]+.003+by;plans.push({leg,ball,tip,yaw,height:by,contact:1-smooth((low-.008)/.026),reach:(leg.knee.position.length()+leg.boot.position.length())*size*.992,behind:(g.ballZ*hsc+(g[n+'bz']||0))<-.04});}
 const foot=new T.Quaternion(),off=new T.Vector3(),node=(q,tip)=>{foot.copy(turned).multiply(new T.Quaternion().setFromAxisAngle(YAXIS,q.yaw)).multiply(new T.Quaternion().setFromAxisAngle(XAXIS,tip));return off.set(0,TREAD.y*size,TREAD.z*size).applyQuaternion(foot).negate().add(q.ball).clone();};
 let drop=0;for(const q of plans){const hip=q.leg.hip.position.clone().applyMatrix4(a.waist.matrixWorld);q.at=node(q,q.tip);let far=hip.distanceTo(q.at);
  if(far>q.reach&&q.behind&&q.tip<1.15){let lo=q.tip,hi=1.15;for(let i=0;i<7;i++){const m=(lo+hi)/2;if(hip.distanceTo(node(q,m))>q.reach)lo=m;else hi=m;}q.tip=hi;q.at=node(q,hi);far=hip.distanceTo(q.at);}
  if(far>q.reach){const h2=(hip.x-q.at.x)**2+(hip.z-q.at.z)**2;drop=Math.max(drop,(hip.y-q.at.y-Math.sqrt(Math.max(.25,q.reach*q.reach-h2)))*q.contact);}}
 if(drop>0){a.waist.position.y-=Math.min(.085,drop)/Math.abs(k3.y);a.waist.updateWorldMatrix(false,false);}
 plans.forEach((q,k)=>{const leg=q.leg,target=a.waist.worldToLocal(q.at.clone()),d=target.clone().sub(leg.hip.position),max=(leg.knee.position.length()+leg.boot.position.length())*.997;if(d.length()>max)target.copy(leg.hip.position).addScaledVector(d.normalize(),max);M.solveLeg(a,k,target,1);node(q,q.tip);leg.goal={at:q.at.clone(),turn:foot.clone()};leg.boot.quaternion.copy(waistQ).multiply(leg.hip.quaternion).multiply(leg.knee.quaternion).invert().multiply(foot);});
 return plans.map(q=>({stance:q.contact>.5,height:q.height,tip:q.tip,yaw:q.yaw,contact:q.contact}));}
function apply(a,p,s){delete a.root.userData.athleteMotion;if(!p.stroll&&(a.official||p.keeper&&!p.arenaKeeper&&!keeperRun(p)||s.pregame||s.endSequence||s.review||(s.celebration||p.celebrate||p.disappointed||p.missed)&&!celebrationLocomotion(p)||p.photoPose||p.wallSet||p.headingBall||p.jump>.02||p.fall||p.tackle||p.dive||p.shirtPull||p.shirtTug))return;/* V441 stroll: walking and running people outside the play (the group coming in, half-time, officials, substitutes) have the same legs */
 let soft=p.stroll?1:gate(p);if(soft<.01)return;/* V441: gestures, blocks and a walking keeper used to switch the gait on and off at one speed value; the pose jumped 10-15 cm there */
 const guard=p.keeper&&!p.arenaKeeper&&p.keeperSet&&!p.stroll&&!s.celebration?M.readyWeight(p,s):0,hands=guard>.01?a.arms.map(m=>[m.shoulder.quaternion.clone(),m.elbow.quaternion.clone()]):null,crouch=a.waist.position.y,mask=p.stroll?1:M.clipMask(guard?{...p,keeperSet:false}:p,s),speed=clamp(p.speed||0,0,10);if(mask<.01)return;soft*=mask;/* V441: fades with the action above it (first touch, keeper set...), it used to drop out at once */if(speed<.18){turnStep(a,p,s,speed);settle(a,p,soft);return;}const run=smooth((speed-2)/3.5),travel=(p.gait||0)*2.15/(2*Math.PI),hsc=paceOf(a),phase=(a.root.userData.locomotionBlend?.cycles??(Number.isFinite(p.gaitSteps)?p.gaitSteps/hsc:travel/(1.42*hsc)))/2,direction=movement(p,s),forward=direction.forward,lateral=direction.lateral,cycle=phase*Math.PI*2,weight=smooth(speed/(G?.45:.8));
 if(G){const snap=M.begin(a,'athleticLocomotion'),u=phase+.5/* right-foot contact at engine phase 0, as before */,hipH=.87*Next90BP.LEG,step=(p.step??Next90BP.stride(speed,p.accel))*hsc,half=mix(.24,.40,run)*smooth(speed/.65)/Next90BP.SCALE,counted=Number.isFinite(p.gaitSteps),plantStep=counted?step:half*Next90BP.SCALE/* metres */,g=gaitPose(speed,forward,lateral,u,half,HIPM,plantStep),cross=smooth((speed-3.2)/1.0)*smooth((Math.abs(lateral)-.5)/.3);
  /* V288 cross-over run (100STYLE CrossOver SR, CC BY 4.0): above ~3.5 m/s sideways a player stops shuffling, opens the hips and
   * runs along the travel line while the upper body keeps facing play. The forward-run foot path is rotated onto the travel
   * direction (body frame: x = left, z = forward) and blended over the side-step curves. */
  if(cross>.001){const r=gaitPose(speed,1,0,u,half,HIPM,plantStep),len=Math.hypot(lateral,forward)||1,sn=lateral/len,cs=forward/len;for(const s0 of['l','r']){const x=r[s0+'bx']||0,z=r[s0+'bz']||0;g[s0+'bx']=mix(g[s0+'bx']||0,x*cs+z*sn,cross);g[s0+'bz']=mix(g[s0+'bz']||0,-x*sn+z*cs,cross);g[s0+'by']=mix(g[s0+'by']||0,r[s0+'by']||0,cross);g[s0+'pitch']=mix(g[s0+'pitch']||0,r[s0+'pitch']||0,cross);}g.ballX=mix(g.ballX,r.ballX,cross);g.ballZ=mix(g.ballZ,r.ballZ,cross);g.pyaw=mix(g.pyaw||0,Math.atan2(sn,Math.max(.2,cs))*.35,cross);g.crossover=cross;}
  a.waist.position.y=Next90BP.waist(mix(mix(.930,.915,smooth((speed-1.5)/1.3)),.889,run))/* V452: a walker's standing leg is nearly straight */+(g.bob||0)*hipH*.9;/* real mid-stance knee flexion (~18 deg walking, ~40 deg running); the old .868/.818 crouched every runner at 57-71 deg */a.waist.position.x=(g.sway||0)*hipH;
  /* V441: the shoulders turn against the leading leg (captured trunk yaw), the pelvis goes with it; the one-piece trunk used to turn with the leg, which reads as a robot. `hipTwist` turns the pelvis of the full body back under it. */
  const twistK=1+.6*(1-smooth((speed-3.5)/2.5)),shoulders=(g.tyaw||0)*twistK*g.fwd+(g.pyaw||0)*(1-g.fwd)+(g.crossover?(g.pyaw||0)*g.crossover*.6:0);a.waist.rotation.y=shoulders;const hipTwist=clamp(((g.pyaw||0)*(1+.5*(1-run))-shoulders)*g.fwd,-.32,.32);
  a.waist.rotation.z=(g.proll||0)*.28+a.body.rotation.z*.16;/* V292: the captured value is the pelvis drop of each step; the trunk above it counter-balances and stays nearly level (.8 waddled the torso ~8 deg per step at 6 m/s: penguin gait) */a.body.rotation.x=0;const trunk=(g.lean||0)*mix(.45,.7,run)*(1-.6*g.back)+g.back*.03;/* V441: the captured value is the angle of the trunk; turning the whole body about the feet with it swung the hips 10 cm to and fro on every step */a.waist.position.y-=Math.abs(lateral)*.025;a.head.rotation.x=-a.body.rotation.x*.92+((g.hpitch||0)-HEAD_MEAN(g))*.5;/* V257: runners keep their gaze level; the recorded head angle includes a standing offset, so only its nod (mean removed) is used. Before this the head sank into the collar (white kits read as headless) */a.head.rotation.z=-a.waist.rotation.z*.45;
  const style=runStyle(a),turn=p.trend?p.trend.turn:Number.isFinite(p.turnRate)?p.turnRate:0,acc=p.trend?p.trend.accel:Number.isFinite(p.accel)?p.accel:0,at=pace(p),bank=clamp(Math.atan((p.trend?p.trend.side:speed*turn)/9.81)*.55,-.24,.24)*smooth(at/2.5);/* V292 .8/.32 -> .55/.24: captured trunk roll is ~.13 rad at 3 m/s2 centripetal; arena players curve almost constantly *//* V258: bank into turns (centripetal lean), lean back when braking, forward when accelerating */a.body.rotation.z=a.body.rotation.z*.25-bank;/* V292: the clip layer under the mocap gait (dribble/jog captures) rolls the whole body per step; the gait owns locomotion here, so only a trace of it is kept */a.waist.rotation.z+=bank*.25;const tr=transition(p,at);a.body.rotation.x+=smooth((at-.15)/1.7)*(TRANS?tr.pitch*.85:clamp(acc/9.81,-.6,.4)*.35)*(p.trend||forward>0?1:mix(1,-.35,clamp(-forward/.6)));/* V441: the start lean points where the player goes, a back-pedalling defender no longer falls forward */a.waist.rotation.x=a.waist.rotation.x*(s.owner===p.id?.50:.20)+(g.lean||0)*.12*run*(1-g.back)+trunk*style.lean;/* V441: the jog/walk clips were captured with the ball at the feet, so everybody off the ball ran around bent ~10 deg over an imaginary ball (trunk 18 deg jogging, 12 deg walking; real 6-8 and 3) *//* V288: real start lean (~19 deg at 3.75 m/s2) and an almost upright stop; braking and driving both sit lower (up to 7% of hip height) */a.waist.position.y-=tr.drop*hipH*.8;a.waist.position.y+=((g.bob||0)*hipH)*(style.bob-1);a.body.rotation.x*=style.lean;a.waist.rotation.z+=Math.sin(phase*Math.PI*2)*style.roll*run*g.fwd;a.head.rotation.x=-style.chin*g.fwd-(a.body.rotation.x+trunk*style.lean)*.92+((g.hpitch||0)-HEAD_MEAN(g))*.5;
  /* Preserve planted feet while damping the upper-body oscillation in slow side-on movement. */
  const sideLoad=smooth(ramp(Math.abs(lateral),.32,.82))*(1-smooth(ramp(speed,2,4.2)));
  a.body.rotation.z*=1-.32*sideLoad;a.waist.rotation.z*=1-.28*sideLoad;
  // In a cut, a planted boot must not re-anchor mid-step. Drop anchors
  // across seeks, substitutions and camera cuts to another play.
  const prior=a.root.userData.footLock,clock=s.presentationTime??s.time;
  const continuous=prior&&travel>=prior.travel&&travel-prior.travel<.8&&
   prior.id===(p.playerId??p.id)&&prior.play===s.chance?.start&&
   (!Number.isFinite(clock)||clock>=prior.clock&&clock-prior.clock<.15);
  const FL=a.root.userData.footLock={travel,clock,id:p.playerId??p.id,play:s.chance?.start,k:continuous?prior.k:[null,null]};
  const feet=stepFeet(a,g,FL.k,hsc,style);
  for(let k=0;k<2;k++){const s0=k?'l':'r',side=k?1:-1,arm=a.arms[k],sw=g[s0+'swing']||0,mean=SWING_MEAN(g,s0),wave=armWave(g,speed);arm.shoulder.rotation.set(-((sw-mean)*wave*style.arm*(1+side*style.uneven)+mean*mix(.45,.55,run)),0,side*(.05+style.wide*(.35+.65*run)+(g[s0+'abd']||0)*.45+Math.abs(lateral)*.10));/* V257: keep the real swing but not its full backward offset/abduction: on our skin those raised the shoulder skin to the jaw and hid heads from the broadcast camera */arm.elbow.rotation.x=-Math.max((g[s0+'elbow']||0)+.16*g.fwd*(1-smooth((speed-1.2)/1.2))+style.elbow*Math.min(1,run+.3)+(sw-mean)*(wave-1)*.35,(1-g.fwd)*smooth(ramp(speed,1.4,3.6))*(1.18+style.elbow));/* V441: arms stay bent when shuffling, crossing over or back-pedalling at pace (captured walkers hang them straight) */}
  const share=weight*soft;M.blend(snap,share);if(hands){/* the legs shuffle, the hands and the low hips of the ready position stay */for(let k=0;k<2;k++){a.arms[k].shoulder.quaternion.slerp(hands[k][0],guard*.85);a.arms[k].elbow.quaternion.slerp(hands[k][1],guard*.85);}const low=Math.max(-.05,Math.min(0,crouch-a.waist.position.y))*guard*share;if(low<-.002){const stood=a.legs.map(l=>l.boot.getWorldPosition(new T.Vector3()).clone()),turn=a.legs.map(l=>l.boot.getWorldQuaternion(new T.Quaternion()));a.waist.position.y+=low;a.waist.updateWorldMatrix(true,true);for(let k=0;k<2;k++){M.solveLeg(a,k,a.waist.worldToLocal(stood[k]),1);a.legs[k].knee.updateWorldMatrix(true,false);a.legs[k].boot.quaternion.copy(a.legs[k].knee.getWorldQuaternion(new T.Quaternion()).invert().multiply(turn[k]));}}}settle(a,p,soft*(1-weight));a.root.userData.hipTwist=hipTwist*share;for(let k=0;k<2;k++)a.legs[k].tread={w:share,tip:feet[k].tip,yaw:feet[k].yaw,contact:feet[k].contact};
  a.root.userData.athleteMotion={build:441,source:'mocap',u,weight:share,capture:captured.run&&g.fwd>.2&&speed>1.4?'lafan1':null,transition:TRANS?{pitch:+transition(p,speed).pitch.toFixed(3),drop:+transition(p,speed).drop.toFixed(3)}:null,mode:(g.crossover||0)>.5?'crossover':Math.abs(lateral)>.55?'shuffle':forward<-.25?'backpedal':run>.6?'run':'jog',feet};return;}
 const snap=M.begin(a,'athleticLocomotion');a.waist.position.y=Next90BP.waist(mix(.868,.818,run))+Math.cos(cycle*2)*mix(.008,.018,run);a.waist.position.x=Math.sin(cycle)*mix(.014,.024,run);a.waist.rotation.y=Math.sin(cycle)*mix(.055,.10,run)*forward;a.waist.rotation.z=-Math.sin(cycle)*.025+a.body.rotation.z*.16;a.body.rotation.x=mix(.025,.15,run)*Math.max(0,forward)+Math.max(0,-forward)*.045;a.waist.position.y-=Math.abs(lateral)*.025;a.head.rotation.x=-.025*run;a.head.rotation.z=-a.waist.rotation.z*.45;
 const feet=[];for(let k=0;k<2;k++){const f=footCycle(phase+k*.5,speed),leg=a.legs[k],side=k?1:-1,x=leg.hip.position.x+f.forward*lateral*.7,z=f.forward*forward,y=.080+f.height-a.waist.position.y;M.solveLeg(a,k,new T.Vector3(x,y,z),1);leg.boot.quaternion.copy(leg.knee.quaternion).premultiply(leg.hip.quaternion).invert();leg.boot.rotation.x+=f.roll*(f.stance?.25:.6);const arm=a.arms[k];arm.shoulder.rotation.set(-Math.sin(cycle+k*Math.PI)*mix(.25,.62,run),0,side*(.10+Math.abs(lateral)*.12));arm.elbow.rotation.x=-mix(.45,1.15,run)-Math.max(0,Math.cos(cycle+k*Math.PI))*.14;feet.push({stance:f.stance,height:f.height});}
 M.blend(snap,weight*soft);a.root.userData.athleteMotion={build:105,mode:Math.abs(lateral)>.55?'shuffle':forward<-.25?'backpedal':run>.6?'run':'jog',feet};}
// Only a playing XI. Layer torso and balance cues before contact IK, without
// changing the planted feet, the collision solution, the clock or the replay.
function matchBalance(a,p,s,speed){
 if(s.players?.length!==22||!s.chance||p.keeper||p.headingBall||p.dive||p.dismissed||p.heel||p.handThrow!=null||s.review||s.kickoff||s.celebration||s.substitution||s.cardCut)return;
 const lean=(forward,side,open)=>{
  a.body.rotation.x+=forward;a.body.rotation.z+=side;
  a.head.rotation.z-=side*.65;
  a.arms[0].shoulder.rotation.z-=open;a.arms[1].shoulder.rotation.z+=open;
 };
 if(p.kicking){
  const q=clamp(p.kickPhase||0),side=p.kickFoot==='left'?-1:1;
  const wind=Math.sin(Math.PI*clamp(q/.423)),through=Math.sin(Math.PI*clamp((q-.423)/.577));
  const strike=p.strikeStyle==='drive'||Math.abs((s.physicsTime||0)-3.8)<.31;
  const power=strike?1:.46;
  // Load the support side, then let the opposite arm brake the follow-through.
  const support=side>0?0:1,brace=(.18*wind+.11*through)*power;
  a.arms[support].shoulder.rotation.x+=brace;
  a.arms[1-support].shoulder.rotation.x-=brace*.64;
  a.head.rotation.x+=.085*wind*power;
  lean((.14*through-.05*wind)*power,.08*side*power*(wind-through),.20*power*(wind+through));
  a.waist.rotation.y+=side*(.13*through-.10*wind)*power;return;
 }
 if(p.receiving){const w=M.receiveWeight(p,s);lean(.06*w,0,.085*w);return;}
 if(p.tackle&&p.reachPoint&&Number.isFinite(p.tackleAge)){
  const dx=p.reachPoint.x-p.x,dz=p.reachPoint.z-p.z,side=Math.tanh(3*(dx*Math.cos(p.heading)-dz*Math.sin(p.heading)));
  const load=p.tackle,back=smooth((p.tackleAge-.06)/.24);
  lean(load*(.15-.12*back),side*load*(.11-.20*back),.21*load);return;
 }
 const runner=s.players[s.owner];if(!runner||runner.keeper||!s.ball||s.ball.y>.55||p.tackle||p.stumble||p.jolt)return;
 const close=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const active=1-smooth((close(runner,s.ball)-1.6)/.65);
 // Match shoulders only in parallel strides. Frontal approaches use
 // a low, square stance. Leave strikes, falls and contact clips alone.
 const shoulder=q=>{
  const x=q.x-p.x,z=q.z-p.z,d=Math.hypot(x,z);
  if(d>1.36||d<.1||q.keeper||q.dismissed||q.fall||q.tackle)return 0;
  const v=Math.hypot(q.vx,q.vz);
  if(!(v>1&&speed>1))return 0;
  const sync=((p.vx||0)*q.vx+(p.vz||0)*q.vz)/(v*speed);
  const across=(x*Math.cos(p.heading)-z*Math.sin(p.heading))/d;
  return across*smooth((sync-.42)/.48)*smooth((1.36-d)/.68)*smooth((Math.min(v,speed)-1)/2)*active;
 };
 let contact=0;
 if(p.team===runner.team){
  if(p.id!==runner.id)return;
  for(const q of s.players)if(q.team!==p.team)contact+=shoulder(q);
 }else contact=shoulder(runner);
 contact=clamp(contact,-1,1);
 if(contact){
  const load=Math.abs(contact);
  lean(.063*load,-.165*contact,.073*load);
  a.waist.rotation.y+=contact*.16;
  a.waist.position.y-=Next90BP.drop(.025*load);
  a.arms[contact>0?1:0].elbow.rotation.x-=.29*load;
 }
 if(p.id===runner.id){
  let side=0,stress=0;
  for(const d of s.players)if(d.team!==p.team&&!d.dismissed){
   const w=1-smooth((close(d,p)-.75)/2.5);
   side+=w*Math.tanh(((d.x-p.x)*Math.cos(p.heading)-(d.z-p.z)*Math.sin(p.heading))*1.5);stress=Math.max(stress,w);
  }
  const w=active*stress;
  lean(.07*w+.035*active*smooth((speed-3)/3),.115*active*Math.tanh(side)*(1-Math.abs(contact)),.18*w);
  a.waist.rotation.y-=.14*active*Math.tanh(side);
 }else if(p.team!==runner.team){
  const d=close(p,s.ball),face=((s.ball.x-p.x)*Math.sin(p.heading)+(s.ball.z-p.z)*Math.cos(p.heading))/(d||1);
  const w=active*(1-smooth((d-1.3)/2.1))*smooth((face+.1)/.8)*(1-smooth((speed-4)/2));
  const turn=Math.atan2(s.ball.x-p.x,s.ball.z-p.z)-p.heading;
  a.waist.rotation.y+=.24*clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-1,1)*w;
  lean(.12*w,0,.2*w);
  a.waist.position.y-=Next90BP.drop(.027*w);
 }
}
function action(a,p,s){if(a.official||s.pregame||s.endSequence||p.celebrate||p.fall||p.photoPose)return;
 delete a.root.userData.arenaSkill;delete a.root.userData.arenaDefence;delete a.root.userData.dribbleContact;
 const speed=Math.hypot(p.vx||0,p.vz||0)||p.speed||0,heading=p.heading||0,sideways=speed>.2?movement(p,s).lateral:0;
 if(!p.kicking&&!p.receiving&&!p.dive&&!p.headingBall){const scan=s.ball?Math.atan2(s.ball.x-p.x,s.ball.z-p.z)-heading:0;a.head.rotation.y=clamp(Math.atan2(Math.sin(scan),Math.cos(scan)),-.55,.55)*.60;a.waist.rotation.z-=sideways*.065*clamp(speed/6);a.head.rotation.z+=sideways*.025;}
 if(p.imbalance>0&&!p.dive&&!p.fall){const wobble=clamp(p.imbalance,0,.5);a.body.rotation.x+=wobble*.16;a.body.rotation.z+=wobble*.12*Math.sign(p.bodyLean||.1);a.arms.forEach((arm,i)=>arm.shoulder.rotation.z+=(i?1:-1)*wobble*.18);}
 if(p.arenaSkill&&!p.kicking&&!p.keeper){const k=p.arenaSkill,w=Math.sin(Math.PI*k.phase),side=k.side;a.body.rotation.z+=k.lean;a.waist.rotation.y+=k.type==='roulette'?Math.sin(k.phase*Math.PI*2)*.55:k.lateral*.20;a.arms.forEach((arm,i)=>arm.shoulder.rotation.z+=(i?1:-1)*w*.18);if(k.type==='step-over'){a.legs[side>0?1:0].hip.rotation.y+=k.foot*.5;a.legs[side>0?1:0].knee.rotation.x+=w*.2;}if(k.type==='drag-back'){a.legs[0].hip.rotation.x-=w*.25;a.body.rotation.x-=w*.12;}if(k.type==='elastico'){const leg=a.legs[side>0?1:0];leg.hip.rotation.z+=(side>0?-1:1)*Math.sin(k.phase*Math.PI*2)*.35;leg.knee.rotation.x+=w*.25;}if(k.type==='chop'){a.waist.rotation.y+=side*w*.6;a.body.rotation.x+=w*.10;a.legs[side>0?0:1].hip.rotation.x-=w*.3;}if(k.type==='nutmeg'){a.body.rotation.x+=w*.14;a.legs[side>0?1:0].hip.rotation.x-=w*.35;}a.root.userData.arenaSkill={type:k.type,phase:k.phase};}
 if(p.arenaRelease&&p.arenaRelease.method!=='feet'){const q=p.arenaRelease.phase,w=1-smooth(q),throwing=p.arenaRelease.method==='throw';a.arms[0].shoulder.rotation.x-=w*(throwing?1.7:.7);a.arms[0].elbow.rotation.x-=w*.3;a.body.rotation.x+=w*(throwing?-.06:.22);a.root.userData.keeperTechnique=throwing?'hand-throw':'underarm-roll';}
 if(p.arenaTouch&&!p.kicking&&!p.keeper){const w=Math.sin(Math.PI*p.arenaTouch.phase),foot=p.arenaTouch.foot==='left'?1:0;a.legs[foot].boot.rotation.x-=w*.13;a.legs[foot].hip.rotation.x-=w*.10;a.arms[1-foot].shoulder.rotation.z+=(foot?-1:1)*w*.08;if(p.arenaTouch.point&&w>.001){const ball=p.arenaTouch.point,target=new T.Vector3(ball.x-Math.sin(heading)*.07,ball.y+.015,ball.z-Math.cos(heading)*.07);a.root.updateWorldMatrix(true,true);const error=M.solveLeg(a,foot,a.waist.worldToLocal(target),w*.65);a.root.userData.dribbleContact={foot,error,weight:w*.65};}}
 if(p.arenaChallenge&&!p.keeper){const w=Math.sin(Math.PI*p.arenaChallenge.phase);a.legs[0].hip.rotation.x-=w*.22;a.legs[0].knee.rotation.x-=w*.12;a.body.rotation.x+=w*.035;}
 if(p.arenaJockey&&!p.kicking&&!p.keeper){{const C=globalThis.SekmeFootballClips,c=C?.mocapClip?.('mDefend1');if(c)C.mocapPose(a,'mDefend1',(((s.presentationTime??s.time??0)+a.index*.37)%c.duration),.5,{upperOnly:true,preserveRoot:true});/* V264 captured defending arms/head */}a.waist.position.y-=Next90BP.drop(.045);a.legs.forEach(l=>l.knee.rotation.x+=.12);a.arms.forEach((arm,i)=>arm.shoulder.rotation.z+=(i?1:-1)*.12);a.root.userData.arenaDefence='jockey-and-interpose';}
 if(p.receiving){const w=M.receiveWeight(p,s),foot=p.kickFoot==='left'?1:0;a.waist.rotation.y+=(foot?1:-1)*.10*w;a.body.rotation.x+=.045*w;a.arms[1-foot].shoulder.rotation.z+=(foot?-1:1)*.15*w;}

 matchBalance(a,p,s,speed);
 // Upper body follows the ball independently of defensive shuffle/backpedal.
 if(!p.keeper&&!p.kicking&&!p.headingBall&&!p.dive&&!p.receiving&&s.ball){const view=Math.atan2(s.ball.x-p.x,s.ball.z-p.z)-heading,look=Math.atan2(Math.sin(view),Math.cos(view)),watch=clamp((5-speed)/4,0,1);a.waist.rotation.y+=clamp(look,-.65,.65)*watch*.16;a.head.rotation.y=clamp(look-a.waist.rotation.y,-.72,.72)*.72;if(TRANS&&speed>1){/* V288: runners look into a turn before the body follows (captured head lead) */const lead=transition(p,speed).headLead*(1-watch*.5);a.head.rotation.y=clamp(a.head.rotation.y+lead,-.95,.95);}if(!Number.isFinite(p.turnRate)&&!p.trend)a.body.rotation.z+=clamp(p.bodyLean||0,-.16,.16)*.45;/* V292: the engine's per-tick lean flips sign in one frame (+-.18); when the windowed turn rate exists the locomotion bank already leans into the curve */}
 // Cushion the receiving foot only within reachable ground contact. This is
 // pose-only: authoritative ball and root positions never move.


 if(p.keeper&&p.keeperSet&&!p.dive&&s.players?.length===22&&s.ball&&!p.keeperGather&&!p.kicking){
  // Read ball height and close the angle before the dive solver takes over.
  const dx=s.ball.x-p.x,dz=s.ball.z-p.z,dist=Math.hypot(dx,dz);
  const load=clamp(p.setLoad??smooth((18-dist)/12)),low=1-smooth((s.ball.y-.25)/1.25);
  const side=clamp((dx*Math.cos(heading)-dz*Math.sin(heading))/Math.max(2,dist*.6),-1,1);
  a.waist.rotation.y+=side*.20*load;
  a.waist.position.y-=Next90BP.drop(.044*low*load);
  a.body.rotation.z-=.072*side*load;
  for(let k=0;k<2;k++){
   const sign=k?1:-1;
   a.legs[k].knee.rotation.x+=(.09+sign*.046*side)*load;
   a.arms[k].shoulder.rotation.z+=sign*(.11+.09*low)*load;
  }
 }
 if(p.keeper&&p.keeperSet&&!p.dive){const set=Number.isFinite(p.readiness)?p.readiness:1;a.waist.position.y-=Next90BP.drop(.015*set);a.body.rotation.x+=.045*set;a.arms.forEach((arm,k)=>{arm.shoulder.rotation.x-=.08*set;arm.elbow.rotation.x-=.10*set;});const shot=s.chance?.penaltyContact??s.chance?.shot??3.8,at=s.physicsTime||0,load=(p.arenaKeeper?(p.guardThreat?1:.25):1-smooth((shot-at)/.32))*set,bounce=Math.sin(Math.PI*clamp((shot-at+.12)/.38))*.014*set;a.body.position.y+=Math.max(0,bounce);a.waist.position.y-=Next90BP.drop(.025*load);for(let k=0;k<2;k++){a.legs[k].hip.rotation.z+=(k?1:-1)*.035*set;a.legs[k].knee.rotation.x+=.08*load;}a.root.userData.keeperTechnique='split-step-load-and-push';}
 if(p.keeper&&p.dive){const q=clamp(p.dive),high=clamp(((p.saveHeight||.8)-.65)/1.7),side=p.diveSide||1,push=smooth(q/.28),extend=smooth((q-.12)/.48),recover=smooth((q-.82)/.18);for(let k=0;k<2;k++){const lead=(side>0?k===1:k===0),l=a.legs[k];l.hip.rotation.x+=lead?-.30*extend:.34*push*(1-recover);l.hip.rotation.z+=(k?1:-1)*(lead?.10:.22)*extend;l.knee.rotation.x+=lead?.12*extend:(.62+.22*high)*push*(1-recover);l.boot.rotation.x-=.12*extend;}const touch=M.keeperContactTime(p,s),age=(s.physicsTime||0)-touch,impact=smooth((age-.10)/.30)*(1-smooth((age-.46)/.35));a.body.rotation.x+=.12*impact;a.body.position.y-=.055*impact;a.arms[side>0?1:0].elbow.rotation.x-=.20*impact;a.head.rotation.z*=.70;a.root.userData.keeperTechnique=high>.6?'high-extension':p.saveStyle==='smother'?'ground-gather':'lateral-push-and-recovery';}
 if(p.kicking&&!p.headingBall){const q=clamp(p.kickPhase||0),follow=smooth((q-.43)/.35)*(1-smooth((q-.88)/.12)),left=p.kickFoot==='left',sign=left?-1:1;a.waist.rotation.y+=sign*.075*follow;a.body.rotation.x+=.035*follow;a.arms[left?1:0].shoulder.rotation.z-=sign*.10*follow;a.head.rotation.x+=.045*follow;const leg=a.legs[left?1:0],style=p.strikeStyle;/* V294: +hip yaw turns the toe toward actor-left. For the right foot that is an internal rotation, so the old signs
 * showed the OUTSIDE of the boot on every side-foot finish (and the instep on outside-foot ones). Side-foot placement opens
 * the foot ~35 deg (hip external rotation + ankle). */if(['inside-foot','disguised','placed','side-netting','roll'].includes(style)){leg.hip.rotation.y+=(left?1:-1)*.36*follow;leg.boot.rotation.y+=(left?1:-1)*.22*follow;}if(style==='outside-foot'){leg.hip.rotation.y+=(left?-1:1)*.26*follow;leg.boot.rotation.y+=(left?-1:1)*.20*follow;leg.boot.rotation.z+=(left?-1:1)*.12*follow;a.body.rotation.z+=sign*.08*follow;}if(style==='knuckle'){leg.boot.rotation.x-=.10*follow;leg.hip.rotation.x-=.08*follow;}if(style==='low-driven'){a.body.rotation.x+=.06*follow;leg.boot.rotation.x-=.12*follow;}if(style==='chip'){leg.knee.rotation.x+=.22*follow;leg.boot.rotation.x-=.24*follow;a.body.rotation.x-=.10*follow;}if(style==='power-rise'){a.body.rotation.x-=.075*follow;leg.hip.rotation.x-=.11*follow;}a.root.userData.strikeTechnique=style||'plant-rotate-follow-through';}}
/* V293: engines that only report travelled metres (11v11, set pieces) get a step count integrated at the real step length
 * of the current speed, the same law the arena motion table uses. The gait then scales its recorded foot path to that
 * step, so phase and ground speed agree and the stance foot stays planted. A seek/replay cut restarts the count. */
/* V441 one step count per body. Every source of positions (build-up, attack, after a save, celebration, walk back) counts from its own zero, and
   the legs jumped to another part of the stride whenever one took over. The body goes on from its own last step; a difference to the engine's
   count (the dribble touches follow it) is worked off a little with every stride, only while he moves. */
/* V453 the last word on a standing foot. The defender's crouch, the shoulder duel, a tired back or the way into a tackle are laid over the finished
   stride; they bent the standing leg too and pushed its foot over the grass. It goes back to the place where it was put down. */
function plant(a,p,s,act){delete a.root.userData.planted;const m=a.root.userData.athleteMotion;if(!m||!G||p.fall||p.tackle||p.dive||p.jump>.02||p.headingBall||p.celebrate||s.celebration||s.endSequence)return;const busy=act?clamp(act.weight??1):0,out=[0,0];
 for(let k=0;k<2;k++){const leg=a.legs[k],g=leg.goal,t=leg.tread;if(!g||!t)continue;const w=smooth((t.contact-.15)/.6)*smooth((t.w-.35)/.4)*(1-busy);if(w<.01)continue;a.root.updateWorldMatrix(true,false);a.waist.updateWorldMatrix(true,false);
  const target=a.waist.worldToLocal(g.at.clone()),d=target.clone().sub(leg.hip.position),max=(leg.knee.position.length()+leg.boot.position.length())*.997;if(d.length()>max)target.copy(leg.hip.position).addScaledVector(d.normalize(),max);
  const boot=leg.boot.quaternion.clone();M.solveLeg(a,k,target,w);leg.knee.updateWorldMatrix(true,false);leg.boot.quaternion.copy(boot).slerp(leg.knee.getWorldQuaternion(new T.Quaternion()).invert().multiply(g.turn),w);out[k]=w;}
 if(out[0]||out[1])a.root.userData.planted=out;}
/* V453 the man who runs with the ball: his boot has to be in front when the ball is there to be pushed, so he takes exactly the steps the ball counts */
function steps(a,p,ball=false){const m=a.root.userData.stepCount,x=p.x||0,z=p.z||0,travel=(p.gait||0)*2.15/(2*Math.PI),speed=clamp(p.speed||0,0,10),len=Next90BP.stride(speed,Number.isFinite(p.accel)?p.accel:0),engine=Number.isFinite(p.gaitSteps)&&p.gaitSteps!==m?.steps?p.gaitSteps:null,hsc=paceOf(a),moved=m?Math.hypot(x-m.x,z-m.z):Infinity;
 let n=engine??travel/len;if(m&&m.who===p.playerId&&moved<1.2){const de=engine!=null&&m.engine!=null?engine-m.engine:NaN,dt=travel-m.travel;let d=de>-.02&&de<1.2?de:dt>-.01&&dt<1.2&&!(p.stroll&&engine==null)?dt/len:moved/len;d=clamp(d,0,moved/len*1.5+.04);if(ball)d*=hsc;n=m.steps+d;if(engine!=null){const period=2*hsc,off=(ball?engine*hsc:engine)-n,gap=off-period*Math.round(off/period),most=d*(ball?.5:p.carryPressure!=null||p.kicking?.34:.14);n+=clamp(gap,-most,most);}}
 a.root.userData.stepCount={who:p.playerId,x,z,travel,engine,steps:n};return n;}
function capturedBalance(a,p,s){
 delete a.root.userData.captureBalance;
 if(!hasBalance||a.official||p.keeper||p.dive||p.fall||s?.pregame||s?.endSequence||p.celebrate||p.photoPose)return;
 const mounted=Number.isFinite(p.rodAngle),netMove=p.fvMove&&Number.isFinite(p.fvMovePhase)&&p.fvMovePhase>0;
 const jump=p.headingBall||p.jump>.04||netMove,kick=p.kicking&&Number.isFinite(p.kickPhase);
 if(!mounted&&!jump&&!kick)return;
 const phase=mounted?.5+.46*Math.sin(p.rodAngle):
  p.headingBall?clamp(.5+(p.headingAge||0)):
  netMove?clamp(p.fvMovePhase):
  kick?clamp(p.kickPhase):.5;
 const x=phase*16,i=Math.min(15,Math.floor(x)),q=x-i,sample=k=>mix(balance[k][i],balance[k][i+1],q);
 const jumpFade=!p.headingBall&&!netMove&&!kick?smooth((p.jump-.04)/.18):1;
 const weight=mounted?Math.abs(Math.sin(p.rodAngle))*.32:Math.sin(Math.PI*phase)*(jump?.56*jumpFade:.29);
 if(weight<.002)return;
 // Layer only upper-body balance while preserving engine-owned feet, contact targets and mount.
 for(let k=0;k<a.arms.length;k++)a.arms[k].shoulder.rotation.z+=(k?1:-1)*clamp(sample('arms')-.25,-.20,.45)*weight;
 if(!mounted)a.body.rotation.x+=clamp(sample('lean'),-.16,.20)*weight;
 a.root.userData.captureBalance={source:'lafan1',phase};
}
return{runStyle,paceOf,apply,action,movement,footCycle,swingArc,steps,plant,capturedBalance,privateReady,get privateProfile(){return hasBalance||!!captured.run;}};});
