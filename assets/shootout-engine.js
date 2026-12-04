/* V269 One-on-one shootout (MLS / NASL style "35-yard shootout", adapted): the attacker starts behind the arc,
 * dribbles at the goalkeeper and has five seconds after the whistle to finish. One attempt only: the attempt ends
 * as soon as the shot is taken and resolved, the keeper wins or touches the ball, or the ball leaves play.
 * Shots are physical (ball-aero via the free-kick simulator: drag, spin, keeper reach, woodwork, net); the dribble,
 * the keeper's rush and the finishing choice are a seeded entertainment model, not observed statistics.
 * The contest object has the same shape as Next90FreeKicks.create so the studio UI, kits, crowd and MP4 path are shared. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./ball-aero.js'),require('./freekick-engine.js'),require('./preferred-foot.js'));else r.Next90Shootout=f(r.Next90BallAero,r.Next90FreeKicks,r.Next90PreferredFoot);})(typeof globalThis!=='undefined'?globalThis:this,function(Aero,FK,Feet){'use strict';
const INTRO=0,FINAL=9.5,WHISTLE=1.25,GO=1.55,LIMIT=5,START_DISTANCE=26,R=Aero.R,GOAL_X=Aero.GOAL_X,REPLAY_RATE=.55,FPS=60;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},lerp=(a,b,t)=>a+(b-a)*t;
const natural=p=>p?.naturalRoles?.length?p.naturalRoles:p?.roles||[p?.position];
function random(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
function pickWeighted(rng,table){const total=table.reduce((a,[,w])=>a+w,0);let r=rng()*total;for(const [k,w] of table){r-=w;if(r<=0)return k;}return table[table.length-1][0];}
function keeperQuality(p){const gk=natural(p).includes('GK');return gk?.66+Math.min(.12,(Number(p?.scoringWeight)||0)*0):.42;}
// Finishing labels shown on screen (TR / EN).
const KIND={placed:['KÖŞEYE PLASE','PLACED IN THE CORNER'],chip:['AŞIRTMA','CHIPPED OVER'],round:['KALECİYİ ÇALIMLADI','ROUND THE KEEPER'],early:['ERKEN SERT ŞUT','EARLY DRIVE'],
 save:['KALECİ KURTARDI','SAVED'],smother:['KALECİ AYAĞINDAN ALDI','KEEPER WINS IT AT THE FEET'],heavy:['TOP UZUN KAÇTI','HEAVY TOUCH · KEEPER CLAIMS'],wide:['AUTA GİTTİ','WIDE'],over:['ÜSTTEN GİTTİ','OVER THE BAR'],post:['DİREK','OFF THE POST'],timeout:['SÜRE DOLDU','TIME RAN OUT']};
const TECH=Object.fromEntries(Object.entries(KIND).map(([k,label])=>[k,{label}]));

function create(options){
 const rng=random(options.seed),rosters=options.lineups,duel=options.mode==='duel';if(!Array.isArray(rosters)||rosters.length!==2)throw Error('Choose both sides');
 const eligible=rosters.map((t,i)=>FK.orderedTakers(t,options.orders?.[i])),squads=rosters.map(t=>FK.completeEleven(t));if(eligible.some(t=>t.length<4))throw Error('Each side needs at least four outfield players');
 const keepers=options.keepers||squads.map(ps=>ps.find(p=>natural(p).includes('GK'))||ps[0]);if(keepers.some(p=>!p?.id))throw Error('Choose both goalkeepers');
 const shooters=options.shooters||eligible.map(t=>t[0]);if(shooters.some(p=>!p?.id))throw Error('Choose both shooters');
 if(!duel&&options.shooters)eligible.forEach((list,i)=>{const at=list.findIndex(p=>String(p.id)===String(shooters[i].id));if(at>0)list.unshift(list.splice(at,1)[0]);else if(at<0)list.unshift(shooters[i]);});
 const partners=duel&&Array.isArray(options.partners)&&options.partners.every(p=>p?.id)?options.partners:null,rounds=partners?4:5;
 const kicks=[],score=[0,0],taken=[0,0];let winner=null,cursor=INTRO;
 for(let k=0;k<80&&winner===null;k++){
  const team=k%2,turn=taken[team],p=duel?(partners&&turn%2===1?partners[team]:shooters[team]):eligible[team][turn%eligible[team].length]/* V270: continue down the order */,keeper=keepers[1-team];
  const kick=attempt(rng,p,keeper,team,turn,k,options);kick.start=cursor;kick.scoreBefore=score.slice();kick.round=turn+1;kick.suddenDeath=turn>=rounds;
  kick.whistleAt=kick.start+WHISTLE;kick.contactAt=kick.start+kick.contactAge;kick.resolvedAt=kick.start+kick.resolvedAge;kick.replay=kick.outcome==='goal';
  kick.replayFrom=kick.resolvedAge+1.25;kick.replayLength=kick.replay?Math.min(3.4,(kick.resolvedAge-(kick.contactAge-1.1))/REPLAY_RATE+.3):0;kick.length=kick.replay?kick.replayFrom+kick.replayLength+.4:kick.resolvedAge+1.9;
  cursor+=kick.length;kicks.push(kick);taken[team]++;if(kick.outcome==='goal')score[team]++;kick.scoreAfter=score.slice();
  if(taken[0]<=rounds&&taken[1]<=rounds){if(score[0]>score[1]+rounds-taken[1])winner=0;else if(score[1]>score[0]+rounds-taken[0])winner=1;}
  if(taken[0]===taken[1]&&taken[0]>=rounds&&score[0]!==score[1])winner=score[0]>score[1]?0:1;
 }
 if(winner===null)throw Error('Shootout exceeded safety limit; choose another scenario');
 const finaleAt=cursor,duration=finaleAt+FINAL;
 function sample(time){time=clamp(time,0,duration);let i=0;while(i+1<kicks.length&&time>=kicks[i+1].start-1e-9)i++;const kick=kicks[i],age=clamp(time-kick.start,0,kick.length),finished=time>=finaleAt;let replay=null,physicsAge=age;
  if(!finished&&kick.replay&&age>=kick.replayFrom&&age<kick.replayFrom+kick.replayLength){const r=age-kick.replayFrom;physicsAge=kick.contactAge-1.1+r*REPLAY_RATE;replay={age:r,physicsAge,rate:REPLAY_RATE};}
  else if(!finished&&kick.replay&&age>=kick.replayFrom+kick.replayLength)physicsAge=kick.resolvedAge+1.2;
  const fr=frameAt(kick,physicsAge),reactionAge=age-kick.resolvedAge-.12,reaction=!replay&&reactionAge>=0&&!finished?{type:kick.outcome==='goal'?'goal':'miss',team:kick.team,age:reactionAge}:null;
  return{time,intro:time<INTRO,finished,kick,age,physicsAge,replay,...fr,reaction,score:finished?score.slice():time>=kick.resolvedAt?kick.scoreAfter.slice():kick.scoreBefore.slice(),winner:finished?winner:null,finale:finished?{winner,loser:1-winner,age:time-finaleAt,mode:duel?'duel':'team'}:null,revealed:kicks.filter(k=>time>=k.resolvedAt)};}
 return{variant:'shootout',seed:options.seed>>>0,weather:options.weather||'clear',mode:duel?'duel':'team',format:'five',rounds,kicks,score,winner,duration,finaleAt,sample,keepers,shooters,partners,eligible,squads,
  timing:{INTRO,FINAL,WHISTLE,GO,LIMIT,CONTACT:GO+2.4,REPLAY_FROM:4,START_DISTANCE},rules:{startDistance:START_DISTANCE,limitSeconds:LIMIT,singleAttempt:true},analysis:{basis:'seeded-1v1-model-with-physical-shots',physicalShots:kicks.filter(k=>k.shot).length}};
}

// ---------------------------------------------------------------- one attempt
function attempt(rng,p,keeperPlayer,team,turn,index,options){
 const q=FK.skill(p),kq=keeperQuality(keeperPlayer),pressure=turn>=5?.04:0,footInfo=Feet.resolve(p),raw=footInfo.foot,foot=['left','l'].includes(raw)?'left':['both','b'].includes(raw)?(rng()<.5?'left':'right'):'right',fs=foot==='left'?-1:1;
 const pGoal=clamp(.50+(q.value-.68)*.55-(kq-.62)*.45-pressure+(q.specialist?.03:0),.32,.74),goal=rng()<pGoal;
 const kind=goal?pickWeighted(rng,[['placed',.36],['chip',.22],['round',.30],['early',.07+(q.value>.78?.05:0)]]):pickWeighted(rng,[['save',.38],['smother',.24],['wide',.13],['over',.06],['post',.07],['heavy',.08],['timeout',.04]]);
 const startZ=(rng()*2-1)*3.2,start={x:GOAL_X-START_DISTANCE,y:R,z:startZ};
 // Where the decisive action happens (distance from goal) and the lateral lane taken.
 const actDist={placed:[12.5,16.5],chip:[11.5,15.5],round:[10,12.5],early:[18.5,22],save:[11.5,16.5],smother:[9.5,12.5],wide:[12,18],over:[13,19],post:[12,17],heavy:[12,15],timeout:[9,12]}[kind],dAct=lerp(actDist[0],actDist[1],rng()),side=rng()<.5?-1:1;
 const lane=clamp(startZ*.45+side*(.6+rng()*1.8),-6,6),act={x:GOAL_X-Math.sqrt(Math.max(1,dAct*dAct-lane*lane)),z:lane};
 // Attacker path: accelerate to dribbling pace, a mid-way bend, then the action point.
 const vmax=4.4+q.value*1.0+rng()*.4,acc=3.6,bend={x:lerp(start.x,act.x,.5),z:lerp(start.z,act.z,.5)+(rng()*2-1)*1.4};
 const path=[start,bend,act],seg=[Math.hypot(bend.x-start.x,bend.z-start.z),Math.hypot(act.x-bend.x,act.z-bend.z)],L=seg[0]+seg[1];
 const tAccel=vmax/acc,dAccel=.5*acc*tAccel*tAccel,runTime=L<=dAccel?Math.sqrt(2*L/acc):tAccel+(L-dAccel)/vmax,settle=kind==='timeout'?LIMIT-.25:.18+rng()*.12;
 let contactAge=GO+runTime+settle;const wasted=kind==='timeout'?1:0;if(contactAge>GO+LIMIT-.35&&kind!=='timeout'){const scale=(LIMIT-.6)/(runTime+settle);contactAge=GO+(runTime+settle)*scale;}
 const runScale=kind==='timeout'?1:Math.min(1,(contactAge-GO-settle)/runTime);
 /* V306: brake into the action point instead of arriving at full pace and freezing for the settle time: the same total time,
  * a linear braking phase that ends at the action point with vEnd, so the shot is struck on the move. */
 const vEnd=kind==='timeout'?0:Math.min(vmax*.45,1.8),total=runTime+settle,tScale=(contactAge-GO)/total,tBrake=kind==='timeout'?0:settle*2*vmax/Math.max(.5,vmax-vEnd),dBrake=(vmax+vEnd)/2*tBrake,brakeOk=kind!=='timeout'&&L>dAccel+dBrake&&tScale<=1+1e-9;
 const along=brakeOk?age=>{const t=clamp((age-GO)/tScale,0,total),tc=total-tBrake;if(t<tAccel)return .5*acc*t*t;if(t<tc)return dAccel+(t-tAccel)*vmax;const u=t-tc,dec=(vmax-vEnd)/tBrake;return Math.min(L,L-dBrake+vmax*u-.5*dec*u*u);}:age=>{const t=clamp((age-GO)/runScale,0,runTime);return t<tAccel?.5*acc*t*t:dAccel+(t-tAccel)*vmax;};
 const posAt=d=>{d=clamp(d,0,L);if(d<=seg[0]){const u=d/Math.max(1e-6,seg[0]);return{x:lerp(start.x,bend.x,u),z:lerp(start.z,bend.z,u)};}const u=(d-seg[0])/Math.max(1e-6,seg[1]);return{x:lerp(bend.x,act.x,u),z:lerp(bend.z,act.z,u)};};
 const kick={variant:'shootout',index,team,shooter:p,keeper:keeperPlayer,skill:q,keeperSkill:kq,foot,footEvidence:footInfo,kind,technique:kind,desired:goal?'goal':kind,ball:{...start},start:0,distance:START_DISTANCE,wall:{none:true,count:0,players:[],nearSign:side},spin:{x:0,y:0,z:0},
  path:{start,bend,act,L,vmax,acc,runTime,runScale,settle,vEnd:brakeOk?vEnd/tScale:0},timeLimitAt:GO+LIMIT};
 // Touch schedule while running (ball pushed ahead, the runner catches it); the last touch sets the ball for the action.
 const touches=[];{let t=GO+.08;while(t<contactAge-.32){touches.push(t);const v=Math.min(vmax,acc*Math.max(.2,(t-GO)/runScale));t+=clamp(.34+v*.028+(rng()-.5)*.06,.3,.6);}touches.push(Math.max(GO+.05,contactAge-.3));}
 kick.touches=touches;kick.alongAt=along;kick.runnerAt=age=>posAt(along(age));kick.actAge=contactAge;
 if(kind==='heavy'){/* the last touch is too long: the ball runs on toward the keeper */const lt=touches.at(-1),from=dribbleBall(kick,lt),r0=posAt(along(lt-.05)),r1=posAt(along(lt+.05)),l=Math.hypot(r1.x-r0.x,r1.z-r0.z)||1;kick.heavy={at:lt,from,to:{x:Math.min(GOAL_X-1,from.x+(r1.x-r0.x)/l*4.4),z:from.z+(r1.z-r0.z)/l*4.4}};}
 // Keeper rush: leaves the line on the whistle, closes the angle on the goal-centre→ball line; brakes ("sets")
 // at a scenario distance from the ball. Recorded at 60 Hz with speed/acceleration limits.
 const setGap={placed:4.6+rng()*1.4,chip:2.3+rng()*.9,round:.9,early:3.4,save:3.6+rng()*1.2,smother:0,wide:4.5,over:4.8,post:4.2,heavy:0,timeout:5}[kind],kSpeed=natural(keeperPlayer).includes('GK')?5.6:4.6,react=GO+.12+rng()*.16+(1-kq)*.2;
 const keeperFrames=[],kState={x:GOAL_X-.45,z:0,vx:0,vz:0};
 const ballAt=age=>dribbleBall(kick,kind==='heavy'?age:Math.min(age,contactAge)),contactPos=ballAt(contactAge);kick.contactPoint=contactPos;
 for(let i=0,n=Math.ceil((contactAge+3)*FPS);i<=n;i++){const age=i/FPS,b=kind==='heavy'||age<=contactAge?ballAt(age):contactPos,toB={x:b.x-GOAL_X,z:b.z},d=Math.hypot(toB.x,toB.z)||1;let target={x:GOAL_X-.45,z:0};
  if(age>=react&&age<=contactAge+.05){const dist=Math.max(.6,d-setGap),out=clamp(dist,.45,kind==='early'?4.2:15);target={x:GOAL_X+toB.x/d*out,z:toB.z/d*out};if(kind==='smother')target={x:b.x+(kState.x-b.x)*.15,z:b.z};if(kind==='heavy')target=age>=kick.heavy.at?{x:dribbleBall(kick,age+.25).x,z:dribbleBall(kick,age+.25).z}:target;}
  else if(age>contactAge+.05)target={x:kState.x,z:kState.z};
  const dx=target.x-kState.x,dz=target.z-kState.z,dist=Math.hypot(dx,dz),want=dist>.05?Math.min(kSpeed,dist*3.2):0,ux=dist>1e-6?dx/dist:0,uz=dist>1e-6?dz/dist:0,dt=1/FPS,accK=9;
  kState.vx+=clamp(ux*want-kState.vx,-accK*dt,accK*dt);kState.vz+=clamp(uz*want-kState.vz,-accK*dt,accK*dt);kState.x+=kState.vx*dt;kState.z+=kState.vz*dt;kState.x=Math.min(kState.x,GOAL_X-.2);{/* V270: the keeper always stays goal-side of the attacker */const r=kick.runnerAt(Math.min(age,contactAge));if(kState.x<r.x+.75){kState.x=r.x+.75;kState.vx=Math.max(0,kState.vx);}}keeperFrames.push({t:age,x:kState.x,z:kState.z,vx:kState.vx,vz:kState.vz});}
 kick.keeperFrames=keeperFrames;const kAt=age=>{const i=clamp(Math.round(age*FPS),0,keeperFrames.length-1);return keeperFrames[i];};kick.keeperAt=kAt;
 const k0=kAt(contactAge);kick.keeperAtContact={x:k0.x,z:k0.z};
 // ---------------- resolution
 let shot=null,resolvedAge,roundCut=null;
 if(kind==='smother'||kind==='heavy'){
  // Keeper reaches the ball: a low dive at the feet (smother) or a standing gather after a heavy touch.
  const reach=keeperFrames.findIndex(f=>f.t>(kind==='heavy'?kick.heavy.at:contactAge-.35)&&Math.hypot(f.x-ballAt(f.t).x,f.z-ballAt(f.t).z)<1.15);
  resolvedAge=reach>=0?Math.max(contactAge-.1,keeperFrames[reach].t+.12):contactAge+.1;kick.claim={age:resolvedAge,point:{...ballAt(resolvedAge),y:R},style:kind==='heavy'?'gather':'smother'};
  kick.outcome='save';kick.saveKind=kind==='heavy'?'smother':'smother';
 }else if(kind==='timeout'){resolvedAge=GO+LIMIT;kick.outcome='wide';kick.timeout=true;}
 else{
  let from={...contactPos,y:R},shotAge=contactAge,kx=k0.x,kz=k0.z,keeperModel={x:kx,z:kz,reaction:.16+(1-kq)*.12,reach:natural(keeperPlayer).includes('GK')?2.35:1.8,diveSpeed:5.2};
  if(kind==='round'){
   // The keeper commits toward the ball; a sideways touch takes it round him, then an empty-net finish.
   const cutSide=Math.sign(contactPos.z-kz)||side,cut={x:contactPos.x+2.2,z:contactPos.z+cutSide*3.0};roundCut={at:contactAge,from:{...contactPos},to:cut,side:cutSide,diveAt:contactAge+.08};
   shotAge=contactAge+.72;from={x:cut.x+.35,y:R,z:cut.z+cutSide*.15};keeperModel={x:999,z:0,reaction:9,reach:0,diveSpeed:0,absent:true};
  }
  const desired=goal?'goal':kind==='save'?'save':kind==='post'?'post':kind==='over'?'over':'wide';
  const wall={none:true,nearSign:side,normal:{x:1,z:0},lateral:{x:0,z:1},edge:{x:from.x,z:from.z},players:[{lateral:999,height:0,x:999,z:999}],lier:null};
  let chosen=null,sim=null;
  for(let a=0;a<140;a++){const c=shotCandidate(rng,from,kind,desired,keeperModel,fs);const s=FK.simulate(from,c.v,c.w,c.opt,wall,keeperModel);const ok=desired==='over'?s.result==='over'||(s.result==='wide'&&(s.contact?.point?.y||0)>Aero.BAR_Y):desired==='post'?s.result==='post':desired==='goal'?s.result==='goal'&&(!s.crossing||s.crossing.distance>1.15||keeperModel.absent):s.result===desired;if(!chosen||ok){chosen=c;sim=s;}if(ok)break;}
  shot={from,launch:chosen.v,spin:chosen.w,target:chosen.target,frames:sim.frames,result:sim.result,contact:sim.contact,netContact:sim.netContact,woodwork:sim.woodwork,keeperTouch:sim.keeperTouch,crossing:sim.crossing,age:shotAge,keeperModel,technique:chosen.technique};
  kick.outcome=sim.result==='over'?'wide':sim.result;kick.shot=shot;kick.launch=chosen.v;kick.spin=chosen.w;kick.target=chosen.target;kick.contact=sim.contact;kick.woodwork=sim.woodwork;kick.netContact=sim.netContact;kick.keeperTouch=sim.keeperTouch;kick.crossing=sim.crossing;kick.saveKind=kick.outcome==='save'?sim.contact?.style:null;
  kick.flight=sim.contact?.time??1;kick.speedKmh=Aero.speedKmh(chosen.v);resolvedAge=shotAge+kick.flight;kick.shotAge=shotAge;
  if(kick.outcome!=='goal'&&goal){kick.kind=kick.outcome==='save'?'save':kick.outcome==='post'?'post':'wide';}/* physics wins */
  if(kick.outcome==='goal'&&!goal)kick.kind=kind==='save'?'placed':kind;
 }
 kick.contactAge=kick.shotAge??contactAge;kick.actAge=contactAge;kick.roundCut=roundCut;kick.resolvedAge=Math.max(resolvedAge,contactAge+.05);kick.flight=kick.flight??(kick.resolvedAge-contactAge);kick.speedKmh=kick.speedKmh??0;kick.launch=kick.launch||{x:1,y:0,z:0};
 kick.goalKind=kick.outcome==='goal'?kick.kind:null;kick.physical=!!kick.shot;
 return kick;
}
// Shot candidates: placed low corner (inside foot), chip (soft lob with backspin over an advancing keeper),
// early drive, empty-net finish after rounding the keeper, and the matching misses.
function shotCandidate(rng,from,kind,desired,keeper,fs){
 const d=Math.hypot(GOAL_X-from.x,from.z);let y,z,speed,w,technique;
 const away=keeper.absent?(rng()<.5?-1:1):(Math.sign(-keeper.z)||(rng()<.5?-1:1)),far=rng()<.7?away:-away;
 if(kind==='chip'||(desired!=='goal'&&kind==='over'&&rng()<.3)){technique='chip';y=desired==='over'?Aero.BAR_Y+.3+rng()*.8:1.0+rng()*1.1;z=(rng()*2-1)*2.4;speed=10.5+d*.38+rng()*2;w={x:0,y:fs*(rng()*6),z:8+rng()*14};}
 else if(kind==='round'){technique='inside';y=.15+rng()*.5;z=(rng()*2-1)*2.4;speed=12+rng()*5;w={x:0,y:fs*(10+rng()*12),z:-4};}
 else if(kind==='early'){technique='drive';y=desired==='goal'?1.4+rng()*.85:.8+rng()*1.4;z=far*(2.3+rng()*1.0);speed=26+rng()*4;w={x:0,y:fs*(4+rng()*10),z:-10-rng()*10};}
 else{technique=rng()<.6?'inside':'drive';y=.14+rng()*(technique==='inside'?.55:1.3);z=far*(2.2+rng()*1.1);speed=technique==='inside'?17.5+rng()*4.5:22+rng()*5;w={x:0,y:fs*(technique==='inside'?26+rng()*18:4+rng()*8),z:technique==='inside'?-6-rng()*8:-12-rng()*8};}
 if(desired==='save'){z=keeper.z+(rng()*2-1)*1.3;y=.25+rng()*1.3;}
 if(desired==='wide'){z=(rng()<.5?-1:1)*(Aero.POST_Z+.35+rng()*1.6);y=.2+rng()*1.4;}
 if(desired==='over'&&technique!=='chip'){y=Aero.BAR_Y+.35+rng()*1.2;z=(rng()*2-1)*3.2;}
 if(desired==='post'){z=(rng()<.5?-1:1)*(Aero.POST_Z-(rng()-.4)*.1);y=.3+rng()*1.7;}
 const target={x:GOAL_X,y,z},horizontal=Math.hypot(target.x-from.x,target.z-from.z),time=horizontal/(speed*.86),opt={knuckle:false,seed:Math.floor(rng()*1e6),r1:rng(),r2:rng(),surface:'clear'};
 return{target,v:Aero.solve(from,target,time,w,opt),w,time,opt,technique};
}
// Dribble: each touch sends the ball ahead with a decelerating roll; the runner catches it at the next touch.
function dribbleBall(kick,age){const P=kick.path,ts=kick.touches;if(age<=GO)return{...P.start,y:R};if(kick.heavy&&age>=kick.heavy.at){const h=kick.heavy,u=clamp((age-h.at)/1.4,0,1),e=1-(1-u)*(1-u);return{x:lerp(h.from.x,h.to.x,e),y:R,z:lerp(h.from.z,h.to.z,e)};}const run=kick.runnerAt,fwd=a=>{const p0=run(a-.03),p1=run(a+.03),l=Math.hypot(p1.x-p0.x,p1.z-p0.z);return l>1e-4?{x:(p1.x-p0.x)/l,z:(p1.z-p0.z)/l}:{x:1,z:0};};
 const footAt=a=>{const p=run(a),f=fwd(a),s=kick.foot==='left'?-1:1;return{x:p.x+f.x*.42-f.z*.12*s,z:p.z+f.z*.42+f.x*.12*s};};
 let i=-1;for(let j=0;j<ts.length;j++)if(ts[j]<=age)i=j;if(i<0){const a=footAt(ts[0]),u=smooth((age-GO)/Math.max(.01,ts[0]-GO));return{x:lerp(P.start.x,a.x,u),y:R,z:lerp(P.start.z,a.z,u)};}
 const t0=ts[i],t1=i+1<ts.length?ts[i+1]:Math.max(t0+.3,kick.actAge??t0+.3),a=footAt(t0),b=footAt(t1);if(age>=t1&&i===ts.length-1)return{...footAt(Math.min(age,kick.actAge??age)),y:R};
 const u=clamp((age-t0)/Math.max(.01,t1-t0),0,1),e=1-(1-u)*(1-u)*(1-u)*.85-.15*(1-u);/* fast off the foot, slowing as the runner closes */return{x:lerp(a.x,b.x,e),y:R+Math.max(0,Math.sin(u*Math.PI))*.02,z:lerp(a.z,b.z,e)};}
// ---------------------------------------------------------------- per-frame pose
function frameAt(kick,age){const ball=ballAt(kick,age),shooter=shooterAt(kick,age),goalkeeper=keeperAt(kick,age,ball);separate(shooter,goalkeeper);return{ball,shooter,goalkeeper,wall:[]};}
/* V270: bodies never pass through each other: a diving/lying keeper holds his spot and the attacker is kept clear; otherwise the keeper gives way */
function separate(s,k){const dx=s.x-k.x,dz=s.z-k.z,d=Math.hypot(dx,dz),min=(k.dive||0)>.25?1.25:.95;if(d>=min)return;const ux=d>1e-4?dx/d:-1,uz=d>1e-4?dz/d:0,push=min-d;if((k.dive||0)>.25||k.keeperHold){s.x+=ux*push;s.z+=uz*push;}else{k.x-=ux*push;k.z-=uz*push;}}
function ballAt(kick,age){
 if(kick.claim&&age>=kick.claim.age){const k=kick.keeperAt(Math.min(age,kick.claim.age+2)),h=smooth((age-kick.claim.age)/.9);return{x:lerp(kick.claim.point.x,k.x-.3,h),y:lerp(R,kick.claim.style==='gather'?1.05:.35,h),z:lerp(kick.claim.point.z,k.z,h)};}
 if(kick.roundCut&&age>=kick.roundCut.at&&age<kick.contactAge){const c=kick.roundCut,u=smooth((age-c.at)/(kick.contactAge-c.at));return{x:lerp(c.from.x,kick.shot.from.x,u),y:R,z:lerp(c.from.z,kick.shot.from.z,u)};}
 if(kick.shot&&age>=kick.contactAge){const p=Aero.at(kick.shot.frames,age-kick.contactAge);return{x:p.x,y:Math.max(R,p.y),z:p.z};}
 if(kick.timeout&&age>kick.actAge)return{...dribbleBall(kick,kick.actAge),y:R};
 return dribbleBall(kick,kick.heavy?age:Math.min(age,kick.actAge));}
function shooterAt(kick,age){const P=kick.path,run=kick.runnerAt;let pos=run(age),p0=run(age-.05),p1=run(age+.05),speed=Math.hypot(p1.x-p0.x,p1.z-p0.z)/.1;
 if(age<GO){const back=smooth((age-.2)/.8);pos={x:P.start.x-.9*back-.35,z:P.start.z};speed=age>.2&&age<1?1.1:0;}
 if(kick.roundCut&&age>=kick.roundCut.at){const c=kick.roundCut,u=smooth((age-c.at)/(kick.contactAge-c.at+.05));pos={x:lerp(c.from.x-.35,kick.shot.from.x-.45,u),z:lerp(c.from.z,kick.shot.from.z-c.side*.15,u)};speed=4.2*(1-u*.5);}
 const toGoal=Math.atan2(GOAL_X-pos.x,0-pos.z),dir=Math.hypot(p1.x-p0.x,p1.z-p0.z)>.02?Math.atan2(p1.x-p0.x,p1.z-p0.z):toGoal;const c=kick.contactAge,follow=smooth((age-c-.05)/.5),strike=kick.shot?.launch,heading=age>=c-.25&&strike?Math.atan2(strike.x,strike.z):age<GO?Math.PI/2:dir;
 if(age>c){const f=kick.shot?.launch,carry=(P.vEnd||0)*.16*(1-Math.exp(-(age-c)/.16));if(f){const l=Math.hypot(f.x,f.z)||1;pos={x:pos.x+f.x/l*(.6*follow+carry),z:pos.z+f.z/l*(.6*follow+carry)};}speed=Math.max((P.vEnd||0)*Math.exp(-(age-c)/.16),speed*(1-follow));}
 if(kick.claim&&age>kick.claim.age-.2){const k=kick.claim;pos=run(Math.min(age,k.age-.1));speed=Math.max(0,4*(1-smooth((age-k.age)/.5)));}
 const technique=kick.shot?.technique,finish=technique==='chip'?'chip':technique==='drive'?'driven':'curl';
 return{x:pos.x,z:pos.z,heading,speed,gait:kick.alongAt(age)*2*Math.PI/2.15+(age<GO&&age>.2&&age<1?age*6:0),kicking:!!kick.shot&&age>c-.22&&age<c+.32,kickPhase:clamp((age-c+.22)/.54,0,1),bodyLean:0,plantWeight:smooth((age-c+.2)/.2),runStyle:'dribble',strikeStyle:technique==='chip'?'chip':technique==='inside'?'inside-foot':'power-rise',finish,preferredFoot:kick.foot,kickFoot:kick.foot,strikePoint:kick.shot?{...kick.shot.from}:null,setPiece:age<GO,dribbling:age>=GO&&age<c&&!kick.claim,gesture:age<GO&&age>1?'focus':null,gestureTime:age};}
function keeperAt(kick,age,ball){const k=kick.keeperAt(age),c=kick.contactAge,face=Math.atan2(ball.x-k.x,ball.z-k.z),heading=-Math.PI/2+clamp(Math.atan2(Math.sin(face+Math.PI/2),Math.cos(face+Math.PI/2)),-.55,.55)/* V270: square to the attacker, never twisted (dive poses assume a keeper facing out of goal) */,speed=Math.hypot(k.vx,k.vz),pose={x:k.x,z:k.z,heading,keeper:true,speed,gait:age*2.4+speed*age*.6,keeperSet:speed<.6&&age>GO,dive:0,diveSide:0,saveStyle:'reflex',penaltyDive:false,keeperGrounded:true,diveLift:0,saveReach:0,saveContact:false,saveHeight:1,keeperSaveAt:null,keeperContactPoint:null};
 if(kick.claim){const cl=kick.claim,u=smooth((age-cl.age+.3)/.3);if(cl.style==='smother'&&age>cl.age-.3){Object.assign(pose,{heading:-Math.PI/2,dive:u*(1-smooth((age-cl.age-1.4)/.9)),diveSide:Math.sign(cl.point.z-k.z)||1,saveStyle:'collapse',saveHeight:.35,penaltyDive:true,keeperSaveAt:cl.age,keeperContactPoint:null,saveReach:0});}
  if(age>cl.age){Object.assign(pose,{keeperHold:1,keeperHolding:true,keeperHoldAt:cl.age,saveReach:1,keeperSet:false,holdBlend:smooth((age-cl.age)/.9)});if(cl.style==='gather')Object.assign(pose,{keeperGather:{prepare:1,lift:smooth((age-cl.age)/.9),height:.2},dive:0});}return pose;}
 if(kick.roundCut&&age>=kick.roundCut.diveAt){/* committed: sprawls to the side the ball was, stays down */const rc=kick.roundCut,u=smooth((age-rc.diveAt)/.35),down=1-smooth((age-rc.diveAt-2.2)/.8);Object.assign(pose,{heading:-Math.PI/2,dive:u*down,diveSide:-rc.side,saveStyle:'collapse',saveHeight:.35,penaltyDive:true,keeperSaveAt:rc.diveAt+.3,saveReach:0});return pose;}
 if(!kick.shot||age<c)return pose;
 const touch=kick.outcome==='save'?kick.contact:kick.keeperTouch,aim=touch?.point||kick.crossing?.point||kick.contact?.point||{y:1,z:k.z},contactAge=c+(touch?.time??kick.crossing?.time??kick.flight),react=c+(kick.shot.keeperModel.reaction||.18),reach=smooth((age-react)/Math.max(.1,contactAge-react)),dz=aim.z-k.z,side=Math.abs(dz)<.35?0:Math.sign(dz),rise=smooth((age-contactAge-.6)/.9),chip=kick.shot.technique==='chip';
 Object.assign(pose,{heading:-Math.PI/2,dive:(side===0?.3:1)*reach*(1-rise)*(chip&&!touch?.6:1),diveSide:side,saveStyle:kick.saveKind||(aim.y>1.6?'tipOver':side===0?'reflex':'parryWide'),penaltyDive:true,diveLift:chip?Math.max(0,Math.sin(clamp((age-react)/.6,0,1)*Math.PI))*.35:0,keeperSaveAt:contactAge,keeperContactPoint:touch?.point||null,saveHeight:aim.y,saveReach:touch?smooth((age-contactAge+.2)/.2)*(1-smooth((age-contactAge-.03)/.18)):0,saveContact:!!touch&&Math.abs(age-contactAge)<.06,keeperSet:age<react});
 if(kick.saveKind==='smother'&&age>contactAge){pose.keeperHold=1;pose.keeperHolding=true;pose.keeperHoldAt=contactAge;pose.saveReach=1;pose.holdBlend=smooth((age-contactAge)/1);}
 return pose;}
return{create,TECH,KIND,timing:{INTRO,FINAL,WHISTLE,GO,LIMIT,START_DISTANCE}};
});
