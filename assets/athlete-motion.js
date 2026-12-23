var Next90BP=typeof Next90Proportions!=='undefined'?Next90Proportions:typeof require==='function'?require('./body-proportions.js'):null;/* V260 realistic proportions */
/* Distance-driven gait + contact IK. swingArc adapted from Pablo Mesquida's
 * three-procedural-locomotion (MIT); notice/source in vendor/procedural-locomotion.
 * Root position, ball, match time and outcomes are never changed here. */
(function(r,f){if(typeof module==='object'&&module.exports){let g=null,x=null;try{g=require('./mocap-gaits.js');}catch{}try{x=require('./mocap-transitions.js');}catch{}module.exports=f(require('./vendor/three.min.js'),require('./football-animation.js'),g,x);}else r.Next90AthleteMotion=f(r.THREE,r.SekmeFootballAnimation,r.Next90MocapGaits,r.Next90MocapTransitions);})(typeof globalThis!=='undefined'?globalThis:this,function(T,M,GAITS,TRANS){'use strict';
/* V288 measured transitions (100STYLE StartStop/TR1, CC BY 4.0): per-bin medians, read with linear interpolation and the
 * zero-input value removed so steady running is unchanged. Inputs are clamped to the captured range. */
const curve=(table,x)=>{const t=(table||[]).filter(b=>b[1]!=null);if(!t.length)return 0;if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const a=t[i-1],b=t[i],q=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*q;}return t[t.length-1][1];};
const response=(key,x,lo,hi)=>TRANS?curve(TRANS[key],Math.max(lo,Math.min(hi,x)))-curve(TRANS[key],0):0;
function transition(p,speed){const acc=Number.isFinite(p.accel)?p.accel:0,turn=Number.isFinite(p.turnRate)?p.turnRate:0;
 /* football players accelerate harder than the capture (peak 2.6 m/s2); beyond it the response saturates */
 /* beyond the captured braking (-2.65 m/s2) a hard football stop needs the whole body behind the planted feet: the centre of mass must lean back by atan(a/g) */const hard=Math.min(0,acc+2.65);/* V292: posture follows the trend, not every stop-go of the steering: the extra hard-stop lean only exists at running speed and is capped (~8 deg), the start lean is capped (~13 deg). Before, 5v5 reversals rocked the body 21 deg back then 16 deg forward within half a second (penguin rocking). */return{pitch:clamp(response('pitchByAccel',acc,-3.75,3.75),-.08,.26)+Math.max(-.14,Math.atan(hard/9.81)*.75)*smooth((speed-2)/3),drop:Math.max(0,response('dropByAccel',acc,-3.75,3.75)),headLead:response('headLeadByYawRate',turn,-2.375,2.375)*Math.min(1,speed/2.5),acc,turn};}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
function swingArc(t,walk=1){const peak=.5+(.25-.5)*walk;if(t>=peak)return 1-smooth((t-peak)/(1-peak));return mix(Math.sin(Math.PI/2*t/peak),smooth(t/peak),walk);}
function footCycle(phase,speed){const run=smooth((speed-2)/3.5),duty=mix(.60,.29,run),u=((phase%1)+1)%1,half=mix(.24,.40,run)*smooth(speed/.65);if(u<duty){const q=u/duty;return{forward:half*(1-2*q),height:0,roll:mix(-.12,.28,smooth((q-.7)/.3)),stance:true};}const q=(u-duty)/(1-duty);return{forward:mix(-half,half,smooth(q)),height:mix(.075,.23,run)*swingArc(q,1-run),roll:mix(.28,-.12,smooth(q)),stance:false};}
/* V256 motion-capture gait: phase-aligned curves from real recordings (100STYLE Neutral walk/jog/back/side, CC BY 4.0;
 * CMU subjects 9/35 running). The engine keeps root motion, phase and contacts; feet still land through IK on the
 * same stride, but their path, roll and the pelvis/trunk/arm motion follow a real person instead of sine waves. */
const stock=GAITS?.gaits||null,GN=GAITS?.samples||64;
let balance=null,hasBalance=false,G=stock;
const finiteCurve=(values,n)=>Array.isArray(values)&&values.length===n&&values.every(v=>Number.isFinite(v)&&Math.abs(v)<=8);
const captured={};
function adoptProfile(profile){
if(profile?.schema===1&&profile.samples===GN&&stock)for(const key of ['run','sprint']){
 const gait=profile.gaits?.[key],curves=gait?.curves;
 if(curves&&Object.keys(stock[key].curves).every(k=>finiteCurve(curves[k],GN)))captured[key]={...stock[key],curves:Object.fromEntries(Object.keys(stock[key].curves).map(k=>[k,curves[k]]))};
}
balance=profile?.jumpBalance;hasBalance=finiteCurve(balance?.lean,17)&&finiteCurve(balance?.arms,17);
if(stock)G={...stock,...captured};
updateAmplitude();
}
const MIRROR={ltx:'rtx',rtx:'ltx',lty:'rty',rty:'lty',ltz:'rtz',rtz:'ltz',lpitch:'rpitch',rpitch:'lpitch',lswing:'rswing',rswing:'lswing',labd:'rabd',rabd:'labd',lelbow:'relbow',relbow:'lelbow'},NEG=new Set(['ltx','rtx','sway','pyaw','proll','tilt','tyaw']);
/* Sum one gait's curves into out (metres/radians). Forward/back curves store foot z in steps and x in hip heights; side
   curves the other way round (they were mirrored to "moving to the actor's right"); mirror=true flips them to the left. */
function sample(key,u,out,w,scale,mirror=false){const c=G?.[key]?.curves;if(!c||w<=0)return;out['_w_'+key]=(out['_w_'+key]||0)+w;const x=(((u%1)+1)%1)*GN,i=Math.floor(x)%GN,j=(i+1)%GN,t=x-Math.floor(x);for(const k in c){const v=(c[k][i]+(c[k][j]-c[k][i])*t)*(scale[k[2]]&&k.length===3?scale[k[2]]:1),dst=mirror?(MIRROR[k]||k):k;out[dst]=(out[dst]||0)+(mirror&&NEG.has(k)?-v:v)*w;}}
/* Each recording has its own foot sweep relative to the pelvis; normalise it so the sweep always equals the engine's
   stride amplitude (same planted-foot speed as before), keeping only the shape of the real motion. */
const AMP={};function updateAmplitude(){if(G)for(const k in G){const c=G[k].curves,a=x=>(Math.max(...c[x])-Math.min(...c[x]))/2||1;AMP[k]={z:(a('ltz')+a('rtz'))/2,x:(a('ltx')+a('rtx'))/2};}}
adoptProfile(globalThis.Next90PrivateMotion);
const privateReady=typeof document!=='undefined'&&/(?:^|; *)next90_motion_enabled=1(?:;|$)/.test(document.cookie||'')&&typeof fetch==='function'
 ?fetch('mocap-profile.php?profile=1',{credentials:'same-origin',cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(5000)}).then(r=>r.ok?r.json():null).then(p=>{if(p)adoptProfile(p);}).catch(()=>{})
 :Promise.resolve();
const SWING_MEAN=(g,s0)=>{let s=0,w=0;for(const k in G){const c=G[k].curves[s0+'swing'];s+=(c.reduce((a,b)=>a+b,0)/c.length)*(g['_w_'+k]||0);w+=g['_w_'+k]||0;}return w?s/w:0;},HEAD_MEAN=g=>{let s=0,w=0;for(const k in G){const c=G[k].curves.hpitch;s+=(c.reduce((a,b)=>a+b,0)/c.length)*(g['_w_'+k]||0);w+=g['_w_'+k]||0;}return w?s/w:(g.hpitch||0);},ramp=(v,a,b)=>clamp((v-a)/(b-a)),REST_PITCH=G?.walk?(G.walk.curves.lpitch[0]+G.walk.curves.rpitch[GN>>1])/2:0;
/* V258 personal running style from the player's body profile (mass m, upper-body u, lower-body l in -1..1) plus a small
   stable per-player variation, so two players never run with the identical averaged gait. Presentation only. */
function runStyle(a){const c=a.root.userData.runStyle;if(c&&c.key===a.root.userData.playerId)return c;const b=a.characterRig?.profile?.build||{},m=+b.m||0,u=+b.u||0,l=+b.l||0,id=String(a.root.userData.playerId||a.index||0);let h=2166136261;for(const ch of id)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;const r=k=>(((h>>>(k*5))&31)/31-.5)*2;
 const st={key:a.root.userData.playerId,arm:1+.22*u-.08*m+.08*r(0),lift:1+.28*l-.12*m+.08*r(1),lean:1+.18*l+.06*m+.06*r(2),bob:1+.12*l-.18*m+.08*r(3),elbow:.10*u+.05*r(4)};a.root.userData.runStyle=st;return st;}
function gaitPose(speed,forward,lateral,u,stepScale,hipH,plantStep=0){const side=smooth(ramp(Math.abs(lateral),.35,.75)),back=(1-side)*smooth(ramp(-forward,.1,.5)),fwd=1-side-back,out={},along=k=>({z:plantStep||stepScale/(AMP[k]?.z||1),x:hipH,y:hipH}),across=k=>({z:hipH,x:plantStep||stepScale/(AMP[k]?.x||1),y:hipH}),left=lateral>0;/* V259: with real step lengths the recorded foot path (in steps) is scaled by the current step -> planted stance foot */
 const walkRun=ramp(speed,1.4,2.6),jogSprint=ramp(speed,3.2,5.2);
 sample('walk',u,out,fwd*(1-walkRun),along('walk'));sample('run',u,out,fwd*walkRun*(1-jogSprint),along('run'));sample('sprint',u,out,fwd*walkRun*jogSprint,along('sprint'));
 const br=ramp(speed,1.0,2.4);sample('backWalk',u,out,back*(1-br),along('backWalk'));sample('backRun',u,out,back*br,along('backRun'));
 const sr=ramp(speed,.9,2.2);sample('sideWalk',u,out,side*(1-sr),across('sideWalk'),left);sample('sideRun',u,out,side*sr,across('sideRun'),left);
 out.side=side;out.back=back;out.fwd=fwd;return out;}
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
function celebrationLocomotion(p){return (p.speed||0)>.6&&!p.dive&&!p.fall&&p.celebrationStage!=='group'&&!(p.goalScorer&&p.celebrate&&(p.celebrationStage==='solo'||(p.celebrationTime||0)>(p.celebrationSlideEnd||0)-1.8));/* knee/belly/side slides stay exactly as authored */}
/* V303: a keeper running back or out at pace (not diving, not set) uses the real gait too. */
function keeperRun(p){return (p.speed||0)>1.2&&!p.dive&&!p.keeperSet&&!p.fall&&!p.keeperHold;}
function apply(a,p,s){delete a.root.userData.athleteMotion;if(a.official||p.keeper&&!p.arenaKeeper&&!keeperRun(p)||s.pregame||s.endSequence||s.review||(s.celebration||p.celebrate||p.disappointed||p.missed)&&!celebrationLocomotion(p)||p.photoPose||p.wallSet||p.askPass&&(p.speed||0)<.6||p.organize&&(p.speed||0)<.6/* V303: arm-only gestures never freeze a running player's legs */||p.headingBall||p.jump>.02||p.fall||p.tackle||(p.blocking&&(p.speed||0)<1.6)/* V306: a block made on the run keeps the real gait (arms only) */||p.dive||p.shirtPull||p.shirtTug)return;
 const mask=M.clipMask(p,s),speed=clamp(p.speed||0,0,10);if(mask<.995)return;if(speed<.18){turnStep(a,p,s,speed);return;}const run=smooth((speed-2)/3.5),travel=(p.gait||0)*2.15/(2*Math.PI),hsc=Math.max(.85,Math.min(1.15,a.root.userData.physique?.heightScale||1)),phase=(a.root.userData.locomotionBlend?.cycles??(Number.isFinite(p.gaitSteps)?p.gaitSteps/hsc:travel/(1.42*hsc)))/2,direction=movement(p,s),forward=direction.forward,lateral=direction.lateral,cycle=phase*Math.PI*2,weight=smooth(speed/.8);
 if(G){const snap=M.begin(a,'athleticLocomotion'),u=phase+.5/* right-foot contact at engine phase 0, as before */,hipH=.87*Next90BP.LEG,half=mix(.24,.40,run)*smooth(speed/.65)/Next90BP.SCALE,plantStep=Number.isFinite(p.gaitSteps)?Math.max(.6,Math.min(2.1,.42+.2*speed))*(1-.18*Math.min(1,Math.abs(Number.isFinite(p.accel)?p.accel:0)/4)*Math.min(1,speed/1.5))*hsc/Next90BP.SCALE:0/* V260: rig units -> metres through the body scale */,g=gaitPose(speed,forward,lateral,u,half,hipH,plantStep),cross=smooth((speed-3.2)/1.0)*smooth((Math.abs(lateral)-.5)/.3);
  /* V288 cross-over run (100STYLE CrossOver SR, CC BY 4.0): above ~3.5 m/s sideways a player stops shuffling, opens the hips and
   * runs along the travel line while the upper body keeps facing play. The forward-run foot path is rotated onto the travel
   * direction (body frame: x = left, z = forward) and blended over the side-step curves. */
  if(cross>.001){const r=gaitPose(speed,1,0,u,half,hipH,plantStep),len=Math.hypot(lateral,forward)||1,sn=lateral/len,cs=forward/len;for(const s0 of['l','r']){const x=r[s0+'tx']||0,z=r[s0+'tz']||0;g[s0+'tx']=mix(g[s0+'tx']||0,x*cs+z*sn,cross);g[s0+'tz']=mix(g[s0+'tz']||0,-x*sn+z*cs,cross);g[s0+'ty']=mix(g[s0+'ty']||0,r[s0+'ty']||0,cross);g[s0+'pitch']=mix(g[s0+'pitch']||0,r[s0+'pitch']||0,cross);}g.pyaw=mix(g.pyaw||0,Math.atan2(sn,Math.max(.2,cs))*.35,cross);g.crossover=cross;}
  a.waist.position.y=Next90BP.waist(mix(.915,.885,run))+(g.bob||0)*hipH;/* V262 measured: raising the pelvis toward real mid-stance knee flexion (41/56/65 deg walk/jog/sprint) makes the stance foot unreachable and slide (3 m/s 1.09 -> 1.50 m/s at +3 cm), so the height stays *//* real mid-stance knee flexion (~18 deg walking, ~40 deg running); the old .868/.818 crouched every runner at 57-71 deg */a.waist.position.x=(g.sway||0)*hipH;a.waist.rotation.y=(g.pyaw||0)*.9;a.waist.rotation.z=(g.proll||0)*.28+a.body.rotation.z*.16;/* V292: the captured value is the pelvis drop of each step; the trunk above it counter-balances and stays nearly level (.8 waddled the torso ~8 deg per step at 6 m/s: penguin gait) */a.body.rotation.x=(g.lean||0)*mix(.45,.7,run)*(1-.6*g.back)+g.back*.03;a.waist.position.y-=Math.abs(lateral)*.025;a.head.rotation.x=-a.body.rotation.x*.92+((g.hpitch||0)-HEAD_MEAN(g))*.5;/* V257: runners keep their gaze level; the recorded head angle includes a standing offset, so only its nod (mean removed) is used. Before this the head sank into the collar (white kits read as headless) */a.head.rotation.z=-a.waist.rotation.z*.45;
  const style=runStyle(a),turn=Number.isFinite(p.turnRate)?p.turnRate:0,acc=Number.isFinite(p.accel)?p.accel:0,bank=clamp(Math.atan(speed*turn/9.81)*.55,-.24,.24)*smooth(speed/2.5);/* V292 .8/.32 -> .55/.24: captured trunk roll is ~.13 rad at 3 m/s2 centripetal; arena players curve almost constantly *//* V258: bank into turns (centripetal lean), lean back when braking, forward when accelerating */a.body.rotation.z=a.body.rotation.z*.25-bank;/* V292: the clip layer under the mocap gait (dribble/jog captures) rolls the whole body per step; the gait owns locomotion here, so only a trace of it is kept */a.waist.rotation.z+=bank*.25;const tr=transition(p,speed);a.body.rotation.x+=TRANS?tr.pitch*.85:clamp(acc/9.81,-.6,.4)*.35;/* V288: real start lean (~19 deg at 3.75 m/s2) and an almost upright stop; braking and driving both sit lower (up to 7% of hip height) */a.waist.position.y-=tr.drop*hipH*.8;a.waist.position.y+=((g.bob||0)*hipH)*(style.bob-1);a.body.rotation.x*=style.lean;a.head.rotation.x=-a.body.rotation.x*.92+((g.hpitch||0)-HEAD_MEAN(g))*.5;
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
  a.root.updateMatrixWorld(true);
  const feet=[];for(let k=0;k<2;k++){const s0=k?'l':'r',leg=a.legs[k],side=k?1:-1,fy=Math.max(0,g[s0+'ty']||0)*style.lift,x=leg.hip.position.x+(g[s0+'tx']||0),heel=Math.max(0,-((g[s0+'pitch']||0)-REST_PITCH))*.17/* heel rises as the foot rolls onto the toes at push-off (ankle above the toe), keeping the stance foot within reach */,y=.080+fy+heel-a.waist.position.y;let z=g[s0+'tz']||0;{const reach=(leg.knee.position.length()+leg.boot.position.length())*.97,dy=y-leg.hip.position.y,dx=x-leg.hip.position.x,zmax=Math.sqrt(Math.max(.0001,reach*reach-dy*dy-dx*dx));if(Math.abs(z)>zmax)z=Math.sign(z)*zmax;/* never ask the IK for a foot the leg cannot reach (floating feet) */}let target=new T.Vector3(x,y,z);
   /* V293 stance lock: the gait path is only right on average (speed changes, curved runs, crossover blending), and every
    * error showed up as a skating stance foot (11v11 median 1.2 m/s). The planted foot now keeps its world x/z from touch-down
    * to toe-off; at lift-off the remaining offset fades out over the first 6 cm of swing height instead of popping. */
   if(leg.hip.parent){
    const P=leg.hip.parent,L=FL.k[k],w=P.localToWorld(target.clone());
    if(fy<.012){
     if(!L?.on)FL.k[k]={on:true,x:w.x,z:w.z};
     else{
      // Yield progressively near the reach limit, never reset to a new
      // contact while the foot is still on the ground.
      const dx=w.x-L.x,dz=w.z-L.z,d=Math.hypot(dx,dz),limit=.30*hsc;
      if(d>limit){const yieldBy=(d-limit)/d;L.x+=dx*yieldBy;L.z+=dz*yieldBy;}
      target=P.worldToLocal(new T.Vector3(L.x,w.y,L.z));
     }
    }else if(L){
     if(L.on){L.dx=L.x-w.x;L.dz=L.z-w.z;L.on=false;}
     const keep=1-smooth((fy-.012)/.065);
     if(keep<.01)FL.k[k]=null;
     else target=P.worldToLocal(new T.Vector3(w.x+L.dx*keep,w.y,w.z+L.dz*keep));
    }
   }
   {const reach=(leg.knee.position.length()+leg.boot.position.length())*.995,d=target.clone().sub(leg.hip.position);if(d.length()>reach)target=leg.hip.position.clone().addScaledVector(d.normalize(),reach);}M.solveLeg(a,k,target,1);leg.boot.quaternion.copy(leg.knee.quaternion).premultiply(leg.hip.quaternion).invert();leg.boot.rotation.x+=-((g[s0+'pitch']||0)-REST_PITCH)*.75;
   const arm=a.arms[k];const sw=g[s0+'swing']||0,mean=SWING_MEAN(g,s0);arm.shoulder.rotation.set(-((sw-mean)*.9*style.arm+mean*.35),0,side*(.05+(g[s0+'abd']||0)*.45+Math.abs(lateral)*.10));/* V257: keep the real swing but not its full backward offset/abduction: on our skin those raised the shoulder skin to the jaw and hid heads from the broadcast camera */arm.elbow.rotation.x=-((g[s0+'elbow']||0)+style.elbow*Math.min(1,run+.3));feet.push({stance:fy<.012,height:fy});}
  M.blend(snap,weight);a.root.userData.athleteMotion={build:300,source:'mocap',capture:captured.run&&g.fwd>.2&&speed>1.4?'lafan1':null,transition:TRANS?{pitch:+transition(p,speed).pitch.toFixed(3),drop:+transition(p,speed).drop.toFixed(3)}:null,mode:(g.crossover||0)>.5?'crossover':Math.abs(lateral)>.55?'shuffle':forward<-.25?'backpedal':run>.6?'run':'jog',feet};return;}
 const snap=M.begin(a,'athleticLocomotion');a.waist.position.y=Next90BP.waist(mix(.868,.818,run))+Math.cos(cycle*2)*mix(.008,.018,run);a.waist.position.x=Math.sin(cycle)*mix(.014,.024,run);a.waist.rotation.y=Math.sin(cycle)*mix(.055,.10,run)*forward;a.waist.rotation.z=-Math.sin(cycle)*.025+a.body.rotation.z*.16;a.body.rotation.x=mix(.025,.15,run)*Math.max(0,forward)+Math.max(0,-forward)*.045;a.waist.position.y-=Math.abs(lateral)*.025;a.head.rotation.x=-.025*run;a.head.rotation.z=-a.waist.rotation.z*.45;
 const feet=[];for(let k=0;k<2;k++){const f=footCycle(phase+k*.5,speed),leg=a.legs[k],side=k?1:-1,x=leg.hip.position.x+f.forward*lateral*.7,z=f.forward*forward,y=.080+f.height-a.waist.position.y;M.solveLeg(a,k,new T.Vector3(x,y,z),1);leg.boot.quaternion.copy(leg.knee.quaternion).premultiply(leg.hip.quaternion).invert();leg.boot.rotation.x+=f.roll*(f.stance?.25:.6);const arm=a.arms[k];arm.shoulder.rotation.set(-Math.sin(cycle+k*Math.PI)*mix(.25,.62,run),0,side*(.10+Math.abs(lateral)*.12));arm.elbow.rotation.x=-mix(.45,1.15,run)-Math.max(0,Math.cos(cycle+k*Math.PI))*.14;feet.push({stance:f.stance,height:f.height});}
 M.blend(snap,weight);a.root.userData.athleteMotion={build:105,mode:Math.abs(lateral)>.55?'shuffle':forward<-.25?'backpedal':run>.6?'run':'jog',feet};}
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

 // Upper body follows the ball independently of defensive shuffle/backpedal.
 if(!p.keeper&&!p.kicking&&!p.headingBall&&!p.dive&&!p.receiving&&s.ball){const view=Math.atan2(s.ball.x-p.x,s.ball.z-p.z)-heading,look=Math.atan2(Math.sin(view),Math.cos(view)),watch=clamp((5-speed)/4,0,1);a.waist.rotation.y+=clamp(look,-.65,.65)*watch*.16;a.head.rotation.y=clamp(look-a.waist.rotation.y,-.72,.72)*.72;if(TRANS&&speed>1){/* V288: runners look into a turn before the body follows (captured head lead) */const lead=transition(p,speed).headLead*(1-watch*.5);a.head.rotation.y=clamp(a.head.rotation.y+lead,-.95,.95);}if(!Number.isFinite(p.turnRate))a.body.rotation.z+=clamp(p.bodyLean||0,-.16,.16)*.45;/* V292: the engine's per-tick lean flips sign in one frame (+-.18); when the windowed turn rate exists the locomotion bank already leans into the curve */}
 // Cushion the receiving foot only within reachable ground contact. This is
 // pose-only: authoritative ball and root positions never move.


 if(p.keeper&&p.keeperSet&&!p.dive){a.waist.position.y-=Next90BP.drop(.015);a.body.rotation.x+=.045;a.arms.forEach((arm,k)=>{arm.shoulder.rotation.x-=.08;arm.elbow.rotation.x-=.10;});const shot=s.chance?.penaltyContact??s.chance?.shot??3.8,at=s.physicsTime||0,load=p.arenaKeeper?(p.guardThreat?1:.25):1-smooth((shot-at)/.32),bounce=Math.sin(Math.PI*clamp((shot-at+.12)/.38))*.014;a.body.position.y+=Math.max(0,bounce);a.waist.position.y-=Next90BP.drop(.025*load);for(let k=0;k<2;k++){a.legs[k].hip.rotation.z+=(k?1:-1)*.035;a.legs[k].knee.rotation.x+=.08*load;}a.root.userData.keeperTechnique='split-step-load-and-push';}
 if(p.keeper&&p.dive){const q=clamp(p.dive),high=clamp(((p.saveHeight||.8)-.65)/1.7),side=p.diveSide||1,push=smooth(q/.28),extend=smooth((q-.12)/.48),recover=smooth((q-.82)/.18);for(let k=0;k<2;k++){const lead=(side>0?k===1:k===0),l=a.legs[k];l.hip.rotation.x+=lead?-.30*extend:.34*push*(1-recover);l.hip.rotation.z+=(k?1:-1)*(lead?.10:.22)*extend;l.knee.rotation.x+=lead?.12*extend:(.62+.22*high)*push*(1-recover);l.boot.rotation.x-=.12*extend;}const touch=M.keeperContactTime(p,s),age=(s.physicsTime||0)-touch,impact=smooth((age-.10)/.30)*(1-smooth((age-.46)/.35));a.body.rotation.x+=.12*impact;a.body.position.y-=.055*impact;a.arms[side>0?1:0].elbow.rotation.x-=.20*impact;a.head.rotation.z*=.70;a.root.userData.keeperTechnique=high>.6?'high-extension':p.saveStyle==='smother'?'ground-gather':'lateral-push-and-recovery';}
 if(p.kicking&&!p.headingBall){const q=clamp(p.kickPhase||0),follow=smooth((q-.43)/.35)*(1-smooth((q-.88)/.12)),left=p.kickFoot==='left',sign=left?-1:1;a.waist.rotation.y+=sign*.075*follow;a.body.rotation.x+=.035*follow;a.arms[left?1:0].shoulder.rotation.z-=sign*.10*follow;a.head.rotation.x+=.045*follow;const leg=a.legs[left?1:0],style=p.strikeStyle;/* V294: +hip yaw turns the toe toward actor-left. For the right foot that is an internal rotation, so the old signs
 * showed the OUTSIDE of the boot on every side-foot finish (and the instep on outside-foot ones). Side-foot placement opens
 * the foot ~35 deg (hip external rotation + ankle). */if(['inside-foot','disguised','placed','side-netting','roll'].includes(style)){leg.hip.rotation.y+=(left?1:-1)*.36*follow;leg.boot.rotation.y+=(left?1:-1)*.22*follow;}if(style==='outside-foot'){leg.hip.rotation.y+=(left?-1:1)*.26*follow;leg.boot.rotation.y+=(left?-1:1)*.20*follow;leg.boot.rotation.z+=(left?-1:1)*.12*follow;a.body.rotation.z+=sign*.08*follow;}if(style==='knuckle'){leg.boot.rotation.x-=.10*follow;leg.hip.rotation.x-=.08*follow;}if(style==='low-driven'){a.body.rotation.x+=.06*follow;leg.boot.rotation.x-=.12*follow;}if(style==='chip'){leg.knee.rotation.x+=.22*follow;leg.boot.rotation.x-=.24*follow;a.body.rotation.x-=.10*follow;}if(style==='power-rise'){a.body.rotation.x-=.075*follow;leg.hip.rotation.x-=.11*follow;}a.root.userData.strikeTechnique=style||'plant-rotate-follow-through';}}
/* V293: engines that only report travelled metres (11v11, set pieces) get a step count integrated at the real step length
 * of the current speed, the same law the arena motion table uses. The gait then scales its recorded foot path to that
 * step, so phase and ground speed agree and the stance foot stays planted. A seek/replay cut restarts the count. */
function steps(a,p){const travel=(p.gait||0)*2.15/(2*Math.PI),speed=clamp(p.speed||0,0,10),acc=Number.isFinite(p.accel)?p.accel:0,len=Math.max(.6,Math.min(2.1,.42+.2*speed))*(1-.18*Math.min(1,Math.abs(acc)/4)*Math.min(1,speed/1.5)),m=a.root.userData.stepCount,d=m?travel-m.travel:NaN;const n=Number.isFinite(d)&&d>-.01&&d<1.2?m.steps+Math.max(0,d)/len:travel/len;a.root.userData.stepCount={travel,steps:n};return n;}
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
return{apply,action,movement,footCycle,swingArc,steps,capturedBalance,privateReady,get privateProfile(){return hasBalance||!!captured.run;}};});
