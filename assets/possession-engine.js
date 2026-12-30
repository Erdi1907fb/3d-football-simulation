/* Deterministic, state-driven possession simulation. Selected decision/steering
 * algorithms are Apache-2.0 Open Football ports; see OPEN-FOOTBALL-v94.md.
 * No catalogue of play clips: actions are evaluated against live geometry.
 * Published scoring events remain the responsibility of the terminal solver. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./open-football-adapter.js'),require('./football-physics.js'),require('./player-motion.js'),require('./openengine-adapter.js'),require('./formation-coordinator.js'),require('./steering.js'),require('./collective-play.js'),require('./football-intent.js'),require('./football-intelligence.js'));else r.Next90Possession=f(r.Next90OpenFootball,r.SekmeFootballPhysics,r.SekmePlayerMotion,r.Next90OpenEngine,r.Next90Formation,r.Next90Steering,r.Next90Collective,r.Next90FootballIntent,r.Next90Intelligence);})(typeof globalThis!=='undefined'?globalThis:this,function(OF,Physics,Motion,OE,Formation,Steering,Collective,Intent,Intelligence){'use strict';
const DT=1/60,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),lerp=(a,b,u)=>a+(b-a)*u;
// Bounded preference in log-utility space. Inputs missing on either side
// are neutral. Fixture xG already reflects much of team quality.
function attackContext(teams,model,fixture){
 const number=x=>typeof x==='number'||typeof x==='string'&&x.trim()?Number(x):NaN;
 return [0,1].map(i=>{
  const read=src=>number(Array.isArray(src)?src[i]:src?.[i?'away':'home']);
  const xg=[read(model),read(fixture)].find(x=>Number.isFinite(x)&&x>=0);
  const a=teams?.[i],b=teams?.[1-i],attack=number(a?.attack??a?.strength),defence=number(b?.defense??b?.strength);
  const edge=attack>0&&attack<=100&&defence>0&&defence<=100?clamp((attack-defence)/24,-1,1):0;
  return xg==null?.12*edge:.16*Math.tanh((xg-1.35)/1.2)+.05*edge;
 });
}
function attackOptions(opts,me,dir,profile,sq,pressure,bias){
 const skill=clamp(profile.finishing??profile.traits?.shooting??.55,0,1);
 const passing=clamp(profile.passing??.55,0,1),crowded=clamp(pressure,0,1);
 const lane=clamp((sq.angle-.20)/.32,0,1)/(1+sq.blockers);
 for(const o of opts){
  if(o.type==='shot'){
   const range=clamp((29-sq.d)/12,0,1);
   o.weight*=Math.exp(bias+.36*(skill-.55)+.34*range*lane-.18*crowded-.19*Math.min(2,sq.blockers));
  }else if(o.friend&&!o.friend.keeper){
   const receiver=relative(o.friend,dir),gain=clamp((receiver.x-me.x)/10,-1,1);
   const inside=clamp((Math.abs(me.z)-Math.abs(receiver.z))/9,0,1);
   const cutback=me.x>35&&receiver.x>32&&Math.abs(receiver.z)<11;
   const safe=1-clamp(o.risk??.35,0,1);
   const progress=cutback?Math.max(gain,inside):Math.max(0,gain);
   o.weight*=Math.exp(safe*progress*(.23+bias+.25*(passing-.5))+(cutback?.32*inside:0)+crowded*(safe-.5)*.40);
  }else if(o.type==='carry'){
   o.weight*=Math.exp(-.35*crowded-.24*lane*clamp((23-sq.d)/10,0,1));
  }
 }
}
function random(seed){let x=seed>>>0;return()=>{x+=0x6d2b79f5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const relative=(p,dir)=>({...p,x:p.x*dir,z:p.z*dir,vx:(p.vx||0)*dir,vz:(p.vz||0)*dir});
function choose(r,items){const sum=items.reduce((n,a)=>n+a.weight,0);let pick=r()*sum;for(const a of items){pick-=a.weight;if(pick<=0)return a;}return items.at(-1);}
function laneRisk(a,b,opponents){return Intelligence.passWindow(a,b,opponents,{speed:15}).risk;}
function simulate(c,initial,foot,attempt){
 const free=c.simulationMode==='free',freeSeconds=clamp(Number(c.freeSeconds)||90,15,180),freeScore=[0,0];let restartPlan=null;
 const rng=random(c.ai.seed^Math.imul(attempt+1,0x9e3779b1)),profiles=c.ai.profiles,
 E=Intelligence.Emergent,randomness=E.runtime(c.ai.seed+'|'+attempt),decisionRng=randomness.stream('decision'),executionRng=randomness.stream('execution'),direction=side=>side===c.team?1:-1,initialTeam=attempt>=4?c.team:rng()<.60?c.team:1-c.team,shift=free?0:c.liveGeometry&&attempt>=10?2+rng()*4:initialTeam===c.team?3+rng()*(attempt>=4?12:23):20+rng()*24,players=initial.map(p=>({...p,x:p.keeper?p.x:clamp(p.x-shift,-47,48),z:p.keeper||free?p.z:clamp(p.z+(rng()-.5)*5,-30,30),vx:0,vz:0,speed:0})),
 pool=players.filter(p=>p.team===initialTeam&&!p.keeper&&!p.dismissed&&!['CB'].includes(profiles[p.id].role)),
 starting=(c.liveGeometry&&attempt>=9?players[c.team*11+(c.finisher??9)]:null)||pool[Math.floor(rng()*pool.length)]||players.find(p=>p.team===initialTeam&&!p.keeper&&!p.dismissed);
 if(!starting)return null;
 let owner=starting.id,ball=foot(starting,0),flight=null,loose=null,control=null,nextDecision=.12+rng()*.20,carryAim=null,lastPossession=initialTeam,turnoverAt=-Infinity,duelAt=-Infinity,previousPrimary=null,world=null,lastTackle=null,giveAndGo=null;
 const frames=[],events=[],actions=[],minimum=free?freeSeconds:3.5+rng()*2.5,maximum=free?freeSeconds:minimum+(c.openingReady?9:5.5);let horizon=maximum,finished=false,openFinish=false;
 const trace=(type,t,data={})=>events.push({type,at:t,minute:free?t/60:c.minute,stage:'procedural',...data}),action=(type,t,data={})=>actions.push({type,at:t,...data});
 trace('attack',0,{team:initialTeam,pattern:'attack'});
 /* V317 (11v11): some attacks restart from a throw-in (short to feet, medium to chest/head, long into the box), and an
  * attack that starts with the opponents' ball ends in a natural loss (misplaced pass, tackle, heavy touch) and a counter.
  * Own random stream: the existing draws (and every other opening) stay as they were. */
 const setRng=random((c.ai.seed^0x5e7a11)+Math.imul(attempt+1,0x2545f491));let throwPlan=null,lossPlan=null;const poised=(initial[c.team*11+(c.finisher??9)]?.x??0)>40;/* the finisher is already on the goal: keep the immediate finish */
 if(!free&&!poised&&initialTeam===c.team&&attempt<8&&setRng()<.22){const s=setRng()<.5?1:-1,long=setRng()<.30,x=long?25+setRng()*8:-6+setRng()*31,spot={x,z:s*33.9},mates=players.filter(p=>p.team===c.team&&!p.keeper&&!p.dismissed),taker=mates.slice().sort((a,b)=>gap(a,spot)-gap(b,spot))[0];
  if(taker&&mates.length>3){const kind=long?'long':setRng()<.5?'short':'medium',others=mates.filter(p=>p.id!==taker.id),
   want=kind==='long'?{x:Math.min(40.5,x+4+setRng()*5),z:s*(11+setRng()*6)}:kind==='medium'?{x:clamp(x+5+setRng()*7,-20,40),z:s*(19+setRng()*4)}:{x:clamp(x-3+setRng()*6,-25,44),z:s*(26.5+setRng()*2.5)},
   rec=others.slice().sort((a,b)=>gap(a,want)-gap(b,want))[0];
   taker.x=x;taker.z=s*34.12;taker.vx=taker.vz=0;taker.heading=Math.atan2(0,-s);rec.x=want.x;rec.z=want.z;
   const mark=players.filter(p=>p.team!==c.team&&!p.keeper&&!p.dismissed).sort((a,b)=>gap(a,want)-gap(b,want))[0];if(mark){mark.x=clamp(want.x+1.6+setRng()*1.2,-48,48);mark.z=want.z-s*(.6+setRng()*1.4);}
   for(const p of players)if(p.id!==taker.id&&p.id!==rec.id&&p.id!==mark?.id&&!p.keeper&&gap(p,rec)<2.2){p.z=clamp(p.z-s*2.6,-30,30);}
   throwPlan={kind,taker:taker.id,receiver:rec.id,side:s,readyAt:1.05+setRng()*.45,releaseAt:null};
   restartPlan={kind:'throw_in',spot:{x:taker.x,z:taker.z},readyAt:throwPlan.readyAt,taker:taker.id,throwIn:true};owner=null;ball={x:taker.x,y:2.18,z:taker.z};
   trace('throwIn',.04,{team:c.team,actor:taker.id,throwKind:kind});}}
 if(!free&&!poised&&initialTeam!==c.team)lossPlan={at:1.5+setRng()*2.3,kind:['intercept','intercept','tackle','heavyTouch'][Math.floor(setRng()*4)],done:false};
 function gain(p,t,cause){const prior=lastPossession;p.receivedAt=t;p.receivePoint={...ball};control={from:{...ball},at:t,...Intent.control(p,ball,profiles[p.id],players.filter(o=>o.team!==p.team),direction(p.team),flight?.type==='pass'?gap(flight.from,flight.to)/(flight.end-flight.start):0)};p.receiveFoot=control.foot;world=null;owner=p.id;flight=null;loose=null;carryAim=null;nextDecision=t+.18+rng()*.28;
  if(p.team!==prior){turnoverAt=t;trace('interception',t,{team:p.team,actor:p.id,lossKind:cause});trace('ball_secured',t+.02,{team:p.team,actor:p.id});action('recovery',t,{actor:p.id,cause,x:ball.x,z:ball.z});}
  lastPossession=p.team;
 }
 function release(p,target,t,kind,receiver,origin=null,arrive=null){const from=origin||(free?{...ball}:foot(p,t));p.kickFoot=profiles[p.id].traits?.foot==='left'?'left':'right';p.strikePoint={...from};p.strikeAt=t;const d=gap(from,target),ground=kind!=='loft'&&kind!=='cross',pace=12+d*.12,weatherPace=free&&ground?(c.weather==='rain'?1.08:c.weather==='snow'?.86:1):1,duration=c.liveGeometry?clamp(d/(pace*weatherPace),.32,3.3):clamp(d/OF.passPace(d),.28,2.15),opponents=players.filter(o=>o.team!==p.team&&!o.dismissed),pressure=OF.pressureIntensity(p,opponents),quality=profiles[p.id].passing;
  const error=E.execute('pass',p,profiles[p.id].traits||E.character(p,profiles[p.id]),executionRng,{distance:d,pressure,fatigue:p.fatigue||0}),aim=E.applyAim(from,{...target,y:.11},error);if(arrive!=null)aim.y=arrive;
  if(kind==='through'){const line=opponents.map(o=>o.x*direction(p.team)).sort((a,b)=>b-a)[1]??52.5;aim.x=Math.min(aim.x*direction(p.team),Math.max(from.x*direction(p.team),line)-.65)*direction(p.team);}
  const arc=kind==='cross'?2.3:kind==='loft'?1.8:.08;giveAndGo={actor:p.id,receiver,at:t,target:Intent.runAfterPass(p,players[receiver],ball,direction(p.team),profiles[p.id].role)};
  flight={type:'pass',from,to:aim,start:t,end:t+duration,arc,receiver,passer:p.id,team:p.team,kind,completed:false};owner=null;control=null;
  if(free&&kind==='cross')for(let u=.5;u<1;u+=.02){const b=Physics.pass(from,aim,u,duration,arc);if(b.y<1.85){flight.meet={x:b.x,z:b.z};break;}}/* V267: the runner attacks the ball where it drops to head height */
  trace('pass',t,{team:p.team,actor:p.id,receiver,completed:false,actionKind:kind});flight.event=events.at(-1);action(kind,t,{actor:p.id,receiver,x:from.x,z:from.z,target:{x:aim.x,z:aim.z}});
 }

 // V267 free play: chance quality (angle + distance, blockers in the shooting cone) drives the shot choice.
 function shotQuality(me,opponents){const dx=52.5-me.x,dz=me.z,d=Math.hypot(dx,dz),angle=Math.max(0,Math.atan2(7.32*dx,dx*dx+dz*dz-13.4)),blockers=opponents.filter(o=>!o.keeper&&!o.dismissed&&o.x>me.x+.5&&Math.abs(o.z-(me.z+(0-me.z)*(o.x-me.x)/Math.max(1,dx)))<1.1+(o.x-me.x)*.12).length;return{d,angle,blockers,xg:1/(1+Math.exp(-(-1.1+1.5*angle-.09*d)))};}
 function gauss(r){return clamp(Math.sqrt(-2*Math.log(Math.max(1e-9,r())))*Math.cos(2*Math.PI*r()),-3,3);}
 function shoot(p,t,technique,pressure=0,incoming=null){const dir=direction(p.team),profile=profiles[p.id],traits=profile.traits||E.character(p,profile),enemies=players.filter(o=>o.team!==p.team&&!o.dismissed),keeper=enemies.find(o=>o.keeper),opponents=enemies.map(o=>relative(o,dir)),origin=relative(ball,dir),start={x:origin.x,y:origin.y,z:origin.z},defenders=opponents.filter(o=>!o.keeper),k=relative(keeper,dir),d=Math.hypot(52.5-origin.x,origin.z),out=52.5-k.x,opening=Intelligence.finishingOpportunity(origin,{x:52.5,z:0,width:7.32},opponents),
  header=technique==='header',volley=technique==='volley',sd=(.2+.03*d)*(1.35-traits.shooting)*(1+clamp(pressure,0,2)*.35)*(header?1.35:volley?1.2:1),side=executionRng()<.5?-1:1,chip=!technique&&!opening.empty&&out>5&&d<18&&executionRng()<.35,
  target={z:side*(1.4+executionRng()*1.9)+gauss(executionRng)*sd,y:clamp((header?.25+executionRng()*.9:.2+executionRng()*1.6)+gauss(executionRng)*sd*.7,.1,4)},power=header?13+traits.shooting*5:volley?20+profile.strength*6:chip?14:22+profile.strength*8;
  p.strikePoint={...ball};p.strikeAt=t;p.kickFoot=traits.foot==='left'?'left':'right';
  if(opening.clear&&opening.target){target.z=opening.target.z+(gauss(executionRng)*sd)*(opening.empty?.45:.72);if(opening.empty)target.y=clamp(target.y,.20,1.20);}
  if(incoming)target.z+=clamp(incoming.z*dir*.035*(1.25-traits.shooting),-.55,.55);
  const finish=technique||(chip?'chip':!opening.empty&&d>10&&Math.abs(origin.z)>4&&executionRng()<.40?'curl':!opening.empty&&d>12&&executionRng()<.43?'driven':'placed');
  if(finish==='driven')target.y=clamp(target.y*.54,.14,1.05);
  const along=Math.max(.5,52.65-start.x),slant=along/Math.hypot(along,target.z-start.z);
  const shot=Physics.shot({start,target,power:power*slant*(finish==='driven'?1.08:finish==='curl'?.94:1),keeper:k,defenders,reaction:profiles[keeper.id].reaction,reach:1.5,finish,surface:c.weather,backspin:finish==='chip'?19:finish==='driven'?-10:0,spin:finish==='curl'?Math.sign(origin.z||1)*19:0,oneOnOne:out>4&&d<14});
  horizon=freeSeconds;flight={type:'shot',start:t,end:t+Math.min(shot.impact+.45,2.4),shot,dir,passer:p.id,team:p.team,reported:false,technique:finish};owner=null;control=null;loose=null;
  trace('shot',t,{team:p.team,actor:p.id,xg:+shotQuality(origin,opponents).xg.toFixed(3),technique:flight.technique,onTarget:shot.result==='save'||shot.result==='goal'||shot.result==='post'});action('shot',t,{actor:p.id,outcome:shot.result,technique:flight.technique,x:p.x,z:p.z});}
 function decide(p,t){const dir=direction(p.team),me=relative(p,dir),friends=players.filter(o=>o.team===p.team&&o.id!==p.id&&!o.dismissed),enemies=players.filter(o=>o.team!==p.team&&!o.dismissed),opponents=enemies.map(o=>relative(o,dir)),pressure=OF.pressureIntensity(me,opponents),opts=[],profile=profiles[p.id];
  // V171 switch of play: a lofted diagonal to a free wide player on the far side.
  for(const friend of friends){const d=gap(p,friend);if(friend.keeper||d<24||d>44||Math.abs(friend.z-p.z)<20)continue;const f=relative(friend,dir);if(f.x<me.x-6)continue;const room=1-OF.pressureIntensity(f,opponents),alone=opponents.reduce((m,o)=>Math.min(m,gap(o,f)),99);if(room>.82&&alone>5.5){const line=opponents.filter(o=>!o.dismissed).map(o=>o.x).sort((a,b)=>b-a)[1]??52.5;if(f.x>0&&f.x>Math.max(me.x,line)-.55)continue;const safety=Intelligence.passWindow(me,f,opponents,{speed:18,profiles}).safety;opts.push({type:'loft',friend,weight:(.55+pressure*1.55+Math.min(1,(alone-5.5)/6)*.65)*(.35+safety*.65)});}}
  for(const friend of friends){if(c.liveGeometry){const line=opponents.map(o=>o.x).sort((a,b)=>b-a)[1]??52.5;if(friend.x*dir>0&&friend.x*dir>Math.max(me.x,line)-.65)continue;}const d=gap(p,friend);if(d<3||d>(c.liveGeometry?(p.keeper?44:Math.abs(me.z)>21?32:25):(p.keeper?74:43))||friend.keeper&&pressure<.5)continue;const f=relative(friend,dir),window=Intelligence.passWindow(me,f,opponents,{speed:c.liveGeometry?12+d*.12:OF.passPace(d),profiles}),risk=window.risk,safety=OF.passSafety(me,f,opponents),progress=(f.x-me.x)/30,space=1-OF.pressureIntensity(f,opponents);
   let weight=Math.exp(clamp(progress*.65+safety*.45+space*.5-risk*(c.liveGeometry?1.8:1.6)-d/(c.liveGeometry?13:70),-3,2));if(!free&&friend.id===c.team*11+(c.finisher??9)&&p.team===c.team)weight*=c.liveGeometry?1.15+clamp((t-minimum+2)/4,0,1)*2.1:1.1;
   if(c.ai.openEngine){const link=world?.network?.[p.id]?.find(n=>n.actor===friend.id);weight*=(.3+window.safety*.9);weight*=(.45+OE.passValue(me,f,opponents,profile,profiles)*1.1)*(link?1+link.weight*.25:.95);}
   if(giveAndGo?.receiver===p.id&&giveAndGo.actor===friend.id&&t-giveAndGo.at<2.0&&risk<.45)weight*=2.25;
   opts.push({risk,type:(p.keeper&&d>25||risk>.6&&d>17)?'loft':Math.abs(me.z)>20&&f.x>31&&Math.abs(f.z)<17?'cross':'pass',friend,weight});
   const through=OF.throughBall(me,f,opponents,profiles[friend.id].pace,profile.passing);if(through&&(!c.liveGeometry||gap(me,through)<28))opts.push({type:'through',friend,aim:{x:through.x*dir,z:through.z*dir},weight:(1.3+through.value*2.6)*(free?1.7:1)});
  }
  // V267 free play: wide in the final third, deliver into the box toward a team-mate (header/volley chances).
  if(free&&!p.keeper&&me.x>27&&Math.abs(me.z)>11){const box=friends.filter(f=>!f.keeper).map(f=>({f,q:relative(f,dir)})).filter(o=>o.q.x>33&&o.q.x<50&&Math.abs(o.q.z)<12);if(box.length){const pick=box[Math.floor(rng()*box.length)],lead={x:clamp(pick.q.x+1.5,37,48),z:pick.q.z*.8},ext={x:lead.x+(lead.x-me.x)*.30,z:lead.z+(lead.z-me.z)*.30};opts.push({type:'cross',friend:pick.f,aim:{x:clamp(ext.x,30,51.5)*dir,z:clamp(ext.z,-20,20)*dir},weight:(.7+box.length*.45)*(Math.abs(me.z)>18?1.6:1)});}}
  const nearest=enemies.filter(o=>!o.keeper).sort((a,b)=>gap(p,a)-gap(p,b))[0],beat=nearest?OF.duelEstimate(profile,profiles[nearest.id],{running:p.speed>3,wide:Math.abs(p.z)>18,cover:enemies.filter(o=>gap(p,o)<5).length>1}):.8,
  space=OF.dribbleSpace(me,opponents,{x:me.x+5,z:me.z});
  // V188: with an open lane toward goal (no opponent in the forward cone) the carrier drives on: carrying
  // is favoured and square/backward recycling passes lose weight, unless a team-mate ahead already has a
  // clear finishing chance (then the release stays first). Probabilistic choice is kept.
  const releaseClear=friends.some(f=>{const q=relative(f,dir);return !f.keeper&&q.x>me.x+2&&Intelligence.finishingOpportunity(q,{x:52.5,z:0,width:7.32},opponents).clear;}),openFront=!releaseClear&&!p.keeper&&me.x<30&&!opponents.some(o=>{if(o.dismissed)return false;const along=o.x-me.x,side=Math.abs(o.z-me.z);return along>-.5&&along<10&&side<along*.55+1.6;});
  if(openFront)for(const o of opts)if(o.friend&&['pass','loft'].includes(o.type)&&relative(o.friend,dir).x<me.x+2)o.weight*=.55;
  const sq=free?shotQuality(me,opponents):null;opts.push({type:'carry',weight:(.7+beat*2.4+(space?.value||0)*.5-pressure*.25)*(openFront?1.8:1)*(sq&&sq.d<10?.2:sq&&sq.d<14?.55:1)*(c.liveGeometry&&attempt>=10&&p.id===c.team*11+(c.finisher??9)?5:1)});
  const front=nearest&&relative(nearest,dir),blocked=front&&gap(me,front)<3.2&&front.x>me.x-.5;// V188: shield only against a goal-side presser; with an open front the carrier drives on.
  if(pressure>.2&&blocked)opts.push({type:'shield',weight:.2+(1-beat)*pressure});
  if(free){if(sq.d<32&&Math.abs(me.z)<24&&sq.angle>.2)opts.push({type:'shot',weight:.25+sq.xg*18*(sq.blockers?.55:1)+(sq.d>16&&sq.d<28&&!sq.blockers?.9*(profile.traits?.shooting??.6):0)});}else if(me.x>27&&Math.abs(me.z)<23)opts.push({type:'shot',weight:.65+(me.x-27)/11});
  if(free&&!p.keeper)attackOptions(opts,me,dir,profile,sq,pressure,c.attackBias?.[p.team]??0);
  const opportunity=Intelligence.finishingOpportunity(me,{x:52.5,z:0,width:7.32},opponents);if(free&&!p.keeper&&ball.y<.5&&gap(p,ball)<.85&&
    (opportunity.clear&&opportunity.empty||sq.d<11.5&&sq.angle>.52&&!sq.blockers&&me.x>41)){shoot(p,t,null,pressure);return;}const viable=opportunity.clear?opts.filter(o=>o.type==='shot'||o.type==='pass'&&o.friend.x*dir>me.x+1&&Math.abs(o.friend.z)<3):opts;const selected=E.choose((viable.length?viable:opts).map(o=>({...o,creative:o.type==='through'?.9:o.type==='loft'?.4:0,utility:Math.log(Math.max(.0001,o.weight))})),profile.traits||E.character(p,profile),decisionRng,{pressure,fatigue:p.fatigue||0});nextDecision=t+((c.liveGeometry?.42:.35)+rng()*(c.liveGeometry?.75:.55))*(c.ai.tactics[p.team].style?.patience||1)*(free&&sq.d<20?.45:1);/* V267: decisive in the box */
  if(['pass','loft','cross','through'].includes(selected.type)){const f=selected.friend,target=selected.aim||Intent.lead(p,f,c.liveGeometry?14:18);release(p,target,t,selected.type,f.id);return;}
  if(selected.type==='shot'){
   // Extra chances may fail, rebound or turn into a counter; new goals are
   // reserved for the existing score-constrained terminal solver.
   const keeper=enemies.find(o=>o.keeper),origin=relative(ball,dir),start={x:origin.x,y:origin.y,z:origin.z},defenders=opponents.filter(o=>!o.keeper);let shot;p.strikePoint={...ball};p.strikeAt=t;p.kickFoot=profile.traits?.foot==='left'?'left':'right';
   if(free){shoot(p,t,null,pressure);return;}
   for(let n=0;n<4;n++){const target=free?{z:(executionRng()<.5?-1:1)*(1.4+executionRng()*1.9),y:.2+executionRng()*1.8}:{z:n<2?relative(keeper,dir).z+(rng()-.5)*1.2:(rng()-.5)*11,y:n<2?.45+rng()*.6:.2+rng()*2.5};shot=Physics.shot({start,target,power:22+profile.strength*8,keeper:relative(keeper,dir),defenders,reaction:profiles[keeper.id].reaction,reach:1.65});if(shot.result!=='goal')break;}
   if(free||shot.result!=='goal'){horizon=free?freeSeconds:Math.min(17,Math.max(horizon,t+8.0));flight={type:'shot',start:t,end:t+Math.min(shot.impact+.45,2.4),shot,dir,passer:p.id,team:p.team,reported:false};owner=null;control=null;trace('shot',t,{team:p.team,actor:p.id,xg:.10,onTarget:shot.result==='save'||shot.result==='block'});action('shot',t,{actor:p.id,outcome:shot.result,x:p.x,z:p.z});return;}
  }
  const probe=Collective.carry(p,enemies,profile,dir),forward=probe?relative(probe,dir):space||{x:me.x+3,z:me.z},side=selected.type==='shield'?-1:1;
  const presser=selected.type==='shield'&&enemies.filter(o=>!o.keeper).sort((a,b)=>gap(p,a)-gap(p,b))[0],away=presser&&relative(presser,dir),ax=away?me.x-away.x:-1,az=away?me.z-away.z:0,al=Math.hypot(ax,az)||1;
   // V188: a shield turns the body away from the presser (short protective step), not a long retreat toward the own goal.
   carryAim=selected.type==='shield'?{x:clamp((me.x+ax/al*1.6)*dir,-49,49),z:clamp((me.z+az/al*1.6)*dir,-31,31)}:{x:clamp((me.x+(forward.x-me.x)*side*2)*dir,-49,49),z:clamp((me.z+(forward.z-me.z)*2)*dir,-31,31)};
  action(selected.type==='shield'?'shield':'carry',t,{actor:p.id,x:p.x,z:p.z,target:{...carryAim}});
 }
 for(let tick=0;tick<=Math.ceil((free?freeSeconds:17)/DT);tick++){
  const t=tick*DT;if(t>horizon)break;const old=players.map(p=>({...p}));let readyFinish=false;
  if(!free&&owner!=null){const carrier=players[owner],dir=direction(carrier.team),chance=Intelligence.finishingOpportunity(relative(carrier,dir),{x:52.5,z:0,width:7.32},players.filter(q=>q.team!==carrier.team).map(q=>relative(q,dir)));if(chance.clear){if(owner!==c.team*11+(c.finisher??9)||chance.empty&&chance.distance<10&&c.result!=='goal'&&!c.dynamicResult)return null;if(frames.length>1){finished=true;openFinish=true;break;}readyFinish=true;}}if(lossPlan&&!lossPlan.done&&t>=lossPlan.at&&owner!=null&&players[owner].team!==c.team&&!players[owner].keeper&&!flight&&t>(control?.at??-1)+.25){const p=players[owner],dir=direction(p.team),rivals=players.filter(o=>o.team===c.team&&!o.keeper&&!o.dismissed),ahead=rivals.filter(o=>(o.x-p.x)*dir>2&&gap(o,p)>5&&gap(o,p)<17).sort((a,b)=>gap(a,p)-gap(b,p)),close=rivals.filter(o=>gap(o,p)<3.6).sort((a,b)=>gap(a,p)-gap(b,p))[0];let kind=lossPlan.kind;if(kind==='tackle'&&!close)kind='heavyTouch';if(kind==='intercept'&&!ahead.length)kind=close?'tackle':'heavyTouch';lossPlan.done=true;lossPlan.used=kind;horizon=Math.min(17,Math.max(horizon,t+12));
   if(kind==='tackle'){gain(close,t,'tackle');lastTackle={at:t,actor:close.id,victim:p.id};action('tackle',t,{actor:close.id,victim:p.id,x:ball.x,z:ball.z});}
   else if(kind==='intercept'){const cut=ahead[0],mate=players.filter(o=>o.team===p.team&&o.id!==p.id&&!o.keeper&&!o.dismissed).sort((a,b)=>gap(a,cut)-gap(b,cut))[0];release(p,{x:cut.x+(p.x-cut.x)*.08,z:cut.z+(p.z-cut.z)*.08},t,'pass',mate?.id??cut.id);}
   else{const near=rivals.sort((a,b)=>gap(a,p)-gap(b,p))[0],dx=near.x-ball.x,dz=near.z-ball.z,d=Math.hypot(dx,dz)||1,v=Math.min(6.5,2.2+d*.55),off=Math.min(1.05,d*.5);loose={...ball,x:ball.x+dx/d*off,z:ball.z+dz/d*off,vx:dx/d*v,vy:.25,vz:dz/d*v};ball={x:loose.x,y:ball.y,z:loose.z};/* the touch runs away from him: he cannot simply take it back */owner=null;control=null;action('heavyTouch',t,{actor:p.id,x:ball.x,z:ball.z});}}
  if(owner!=null&&!readyFinish&&!restartPlan&&t>=nextDecision)decide(players[owner],t);
  if(tick%12===0||!world||owner!=null&&world.side!==players[owner].team){const side=owner!=null?players[owner].team:flight?.team??lastPossession,dir=direction(side),ps=players.map(p=>relative(p,dir)),b={...relative(ball,dir),vx:loose?.vx||0,vz:loose?.vz||0},att=ps.filter(p=>p.team===side),def=ps.filter(p=>p.team!==side),phase=OF.phase(false,-b.x,t-turnoverAt,.5,c.ai.tactics[1-side].press);
   world={oeOffsets:{},network:c.ai.openEngine?OE.supportNetwork(ps,side):null,side,dir,ps,b,attackers:att,defenders:def,plan:OF.defensivePlan(def,att,b,profiles,phase,previousPrimary,{press:c.ai.tactics[1-side].press})};world.collective=Collective.targets(players,ball,side,dir,profiles,c.ai.tactics,world.plan.primary,owner,{time:t,turnoverAt,flight,lastPass:giveAndGo});previousPrimary=world.plan.primary;
  }
  const sprint=new Set();const goals=players.map(p=>{const profile=profiles[p.id],role=profile.role,dir=world.dir,canon=relative(p,dir),isAttack=p.team===world.side,home=relative(initial[p.id],dir),b=world.b;let q;
   if(restartPlan){return p.id===restartPlan.taker?restartPlan.spot:restartPlan.throwIn?(p.id===throwPlan?.receiver||free&&p.team===players[restartPlan.taker].team&&!p.keeper&&gap(p,ball)<24&&gap(p,ball)>7?{x:p.x+(ball.x-p.x)*.04,z:p.z+(ball.z-p.z)*.04}:{x:p.x,z:p.z}):{x:initial[p.id].x,z:initial[p.id].z};}
   if(p.keeper){const ownDir=direction(p.team);if(!free){q={x:-ownDir*49.6,z:clamp(ball.z*.12,-2.4,2.4)};return q;}if(owner===p.id)return{x:p.x,z:p.z};
    /* V267: on the line between goal centre and ball, further out as the ball nears; a carrier in the box is closed down */const gx=-ownDir*52.5,bx=ball.x-gx,bz=ball.z,dist=Math.hypot(bx,bz)||1,carrier=owner!=null&&players[owner].team!==p.team?players[owner]:null,cd=carrier?Math.hypot(carrier.x-gx,carrier.z):99;let off=clamp(1.1+dist*.06,1.1,3.6);if(carrier&&cd<17&&Math.abs(carrier.z)<15)off=clamp(cd-2.2,1.1,11);else if(!carrier&&!flight&&dist<14&&Math.abs(bz)<12)off=clamp(dist,1.1,12);return{x:gx+bx/dist*off,z:clamp(bz/dist*off,-9,9)};}
   if(owner===p.id){
    const forward=direction(p.team);
    q=readyFinish?{x:p.x,z:p.z}:carryAim||{x:p.x+forward*2,z:p.z};
    if(free&&p.x*forward>42&&Math.min(Math.abs(p.z),Math.abs(q.z))<14){
     const stop=clamp((p.vx*forward)**2/18,0,2.5);
     q={...q,x:Math.min(q.x*forward,46.7-stop)*forward};
     if(!p.keeper&&p.x*forward>44&&Math.abs(p.z)<10)nextDecision=Math.min(nextDecision,t+.14);
     // Recover a playable angle before cutting across the face of goal.
     if(p.x*forward>49&&Math.abs(p.z)>9)q.z=p.z;
    }
   }
   else if(isAttack){if(flight?.type==='pass'&&flight.receiver===p.id)q=flight.meet||{x:flight.to.x,z:flight.to.z};
    else{const roleDepth=role==='CB'?24:role==='DM'?14:['LB','RB'].includes(role)?11:['ST','LW','RW'].includes(role)?-6:3,
      anchor={x:clamp(b.x-roleDepth,-44,46),z:clamp(home.z*.75+b.z*.20,-29,29)},offer=OF.supportOffer(canon,b,world.defenders)||anchor;
      const target=role==='CB'||role==='DM'?anchor:{x:anchor.x*.6+offer.x*.4,z:anchor.z*.6+offer.z*.4},evaded=OF.evadeMarker(canon,target,b,world.defenders,profile,profiles,t);
      q={x:evaded.x*dir,z:evaded.z*dir};}
   }else{const duty=world.plan.duties[p.id];if(duty?.target)q={x:duty.target.x*dir,z:duty.target.z*dir};else{const x=clamp(b.x+(['CB','LB','RB'].includes(role)?11:role==='DM'?4:-4),-40,47);q={x:x*dir,z:clamp(home.z*.72+b.z*.25,-29,29)*dir};}}
   // V188: the presser and the cover defender (kademe) keep their duty point; block shaping, positional
   // offsets and collective blending no longer pull them back into the line.
   const duty=!isAttack&&world.plan.duties[p.id],dutyLocked=duty&&(['primary','cover'].includes(duty.mode)||duty.mode==='trackRunner'&&world.b.x>8)&&owner!=null;
   if(c.ai.formation99&&owner!==p.id&&!dutyLocked&&!(flight?.type==='pass'&&flight.receiver===p.id))q=Formation.target(c,p,q,old,ball,world.side,direction(p.team),[world.plan.primary,world.plan.cover]);
   if(c.ai.openEngine&&owner!==p.id&&!dutyLocked&&!(flight?.type==='pass'&&flight.receiver===p.id)){if(!world.oeOffsets[p.id]){const shaped=OE.shape(p,q,old,ball,profile,c.ai.tactics[p.team],isAttack,direction(p.team));world.oeOffsets[p.id]={x:shaped.x-q.x,z:shaped.z-q.z};}const d=world.oeOffsets[p.id];q={x:q.x+d.x,z:q.z+d.z};}
   if(giveAndGo?.actor===p.id&&giveAndGo.target&&p.team===world.side&&t-giveAndGo.at<1.8&&owner!==p.id){const r=giveAndGo.target;q={x:r.x,z:r.z};}
   const collective=!dutyLocked&&world.collective[p.id];if(collective&&!(giveAndGo?.actor===p.id&&giveAndGo.target&&t-giveAndGo.at<1.8)&&owner!==p.id&&!(flight?.type==='pass'&&flight.receiver===p.id)){const w=collective.blend;q={x:q.x+(collective.x-q.x)*w,z:q.z+(collective.z-q.z)*w};}
   if(owner==null&&!flight){const contenders=players.filter(a=>a.team===p.team&&!a.keeper&&!a.dismissed).sort((a,b)=>Intelligence.arrival(a,ball,{speed:profiles[a.id].pace,acceleration:profiles[a.id].acceleration})-Intelligence.arrival(b,ball,{speed:profiles[b.id].pace,acceleration:profiles[b.id].acceleration}));if(contenders[0]?.id===p.id||!c.ai.formation99&&contenders[1]?.id===p.id){const v={x:loose?.vx||0,z:loose?.vz||0};q=OF.pursuit(p,ball,v,profile.pace);}}
   if(isAttack&&owner!==p.id&&!(flight?.type==='pass'&&flight.receiver===p.id)){const line=world.defenders.filter(o=>!o.dismissed).map(o=>o.x).sort((a,b)=>b-a)[1]??52.5;const onside=Math.max(world.b.x,line)-4.0;if(q.x*dir>0)q.x=Math.min(q.x*dir,Math.max(0,onside))*dir;}
   // V267: a beaten back-line/holding player sprints back goal-side of the ball instead of jogging into shape.
   if(free&&!isAttack&&!p.keeper&&owner!=null&&!(duty&&['primary','cover'].includes(duty.mode))&&['CB','LB','RB','DM','CM'].includes(role)&&world.b.x>0&&canon.x<world.b.x+1.5){const x=Math.min(49,world.b.x+(52.5-world.b.x)*.42),z=world.b.z*.5+home.z*.25;q={x:x*dir,z:z*dir};sprint.add(p.id);}
   /* V317 counter: once the ball is won back, the striker and the wide forwards break forward at once */
   if(!free&&lossPlan?.done&&isAttack&&p.team===c.team&&!p.keeper&&owner!==p.id&&flight?.receiver!==p.id&&t-turnoverAt<7&&(p.id===c.team*11+(c.finisher??9)||['ST','CF','LW','RW','AM','LM','RM'].includes(role))){const striker=p.id===c.team*11+(c.finisher??9),x=Math.min(striker?38:32,Math.max(canon.x+6,world.b.x+(striker?12:7))),z=striker?clamp(canon.z*.45,-9,9):clamp(canon.z,-26,26);q={x:x*dir,z:z*dir};sprint.add(p.id);}
   // Close the inside lane before challenging. The cover stays deeper,
   // and tracks lateral runs instead of following the first defender.
   if(dutyLocked&&(duty.mode==='primary'||duty.mode==='cover')&&!restartPlan){
    const runner=old[owner],dist=gap(p,runner),cover=duty.mode==='cover';
    const along=clamp((runner.vx||0)*dir,0,7),looseTouch=clamp((gap(runner,ball)-.55)/.42,0,1);
    const depth=cover?3.6+.20*along:clamp(.72+.14*along-.54*looseTouch,.33,1.65);
    const anticipate=cover?.24:clamp(.09+dist*.023,.10,.32);
    const lane=clamp(runner.z/8,-1,1)*(cover?2.15:.36);
    const follow=clamp((16-dist)/9,0,1);
    q={x:lerp(q.x,clamp(runner.x*dir+depth,-50,50.4)*dir,follow),
       z:lerp(q.z,runner.z+(runner.vz||0)*anticipate-lane,follow)};
   }
   return{x:clamp(q.x,-50.5,51.5),z:clamp(q.z,-32.8,32.8)};
  });
  for(const p of players){if(p.dismissed)continue;E.workload(p,profiles[p.id].traits||E.character(p,profiles[p.id]),DT);const o=old[p.id],profile=profiles[p.id],q=goals[p.id],urgent=owner===p.id||flight?.receiver===p.id,shape=Steering.support(c,o,q,ball,world.side,world.dir),/* V171 tempo: only players involved in the phase sprint; the rest hold shape at a jog, and a dribbler is slower than a free runner */chasing=owner==null&&!flight&&gap(o,ball)<14,pressing=world.plan.primary===p.id||world.plan.cover===p.id,away=gap(o,ball),adrift=gap(o,q),effort=p.keeper||flight?.receiver===p.id||chasing||pressing||sprint.has(p.id)?1:owner===p.id?(()=>{const near=players.reduce((m,e)=>e.team!==p.team&&!e.keeper&&!e.dismissed?Math.min(m,gap(o,e)):m,99);return .80+.20*clamp((near-3)/5,0,1);})():Math.max(clamp(1.10-away/40,.50,1),adrift>13?.84:adrift>7?.68:0),desired=p.keeper||urgent?OF.arrive(o,q,profile.pace*effort,owner===p.id?.55:1.0):Steering.desired(o,shape,{...profile,pace:profile.pace*effort},old,false);
   for(const other of old){if(other.id===p.id||other.dismissed)continue;const d=gap(o,other);if(d<.92&&d>.001){desired.x+=(o.x-other.x)/d*(.92-d)*6;desired.z+=(o.z-other.z)/d*(.92-d)*6;}}
   const planned=Steering.avoid(o,old,desired),v=Motion.velocity(o,planned,profile,.9,DT);p.x=clamp(p.x+v.x*DT,-51,51.8);p.z=clamp(p.z+v.z*DT,-33.3,33.3);p.vx=v.x;p.vz=v.z;p.speed=Math.hypot(v.x,v.z);p.travel+=p.speed*DT;
   if(free){
    p.accel=clamp((p.speed-(o.speed||0))/DT,-9,9);
    const stride=clamp(.42+.2*p.speed,.6,2.1)*(1-.18*clamp(Math.abs(p.accel)/4,0,1)*clamp(p.speed/1.5,0,1));
    p.gaitSteps=(o.gaitSteps||0)+p.speed*DT/stride;
   }
   p.imbalance=(p.imbalance||0)*Math.exp(-DT*4);p.bodyLean=Motion.turnLean(p,o,DT);p.heading=Intent.facing(p,ball,p.team===world.side,owner,DT);
   if(free){const d=p.heading-o.heading;p.turnRate=.8*(o.turnRate||0)+.2*clamp(Math.atan2(Math.sin(d),Math.cos(d))/DT,-4,4);}
  }
  Motion.resolveBodies(players,DT);let kick=null;
  if(restartPlan?.throwIn&&free&&throwPlan.heldAt==null&&gap(players[restartPlan.taker],restartPlan.spot)>.9){ball={x:restartPlan.spot.x,y:.11,z:clamp(restartPlan.spot.z,-33.9,33.9)};}
  else if(restartPlan?.throwIn){const tk=players[restartPlan.taker];if(throwPlan.heldAt==null){throwPlan.heldAt=t;if(free)throwPlan.readyAt=restartPlan.readyAt=Math.max(restartPlan.readyAt,t+.95);}
   if(throwPlan.receiver==null||players[throwPlan.receiver].dismissed){const dir=direction(tk.team),mates=players.filter(p=>p.team===tk.team&&p.id!==tk.id&&!p.keeper&&!p.dismissed),opp=players.filter(p=>p.team!==tk.team&&!p.dismissed),free2=m=>opp.reduce((d,o)=>Math.min(d,gap(o,m)),9),score=m=>{const d=gap(tk,m);return(d<4||d>30?99:Math.abs(d-11))-free2(m)*1.2-(m.x-tk.x)*dir*.08;},best=mates.slice().sort((a,b)=>score(a)-score(b))[0]||mates[0],dd=best?gap(tk,best):10;throwPlan.receiver=best?.id??null;throwPlan.kind=dd>20&&(best.x*dir)>30?'long':dd>11?'medium':'short';}
   if(throwPlan.receiver==null){restartPlan.throwIn=false;}else{
   const w=clamp((t-(restartPlan.readyAt-.55))/.55,0,1);throwPlan.line=Math.abs(restartPlan.spot.z);tk.x=restartPlan.spot.x;tk.z=restartPlan.spot.z;tk.vx=tk.vz=0;tk.speed=0;tk.heading=Math.atan2(players[throwPlan.receiver].x-tk.x,players[throwPlan.receiver].z-tk.z);ball={x:tk.x-Math.sin(tk.heading)*.17*w,y:2.16-.16*w,z:clamp(tk.z-Math.cos(tk.heading)*.17*w,-33.9,33.9)};/* hands just over the line */
   if(t>=restartPlan.readyAt){const rec=players[throwPlan.receiver],lead=throwPlan.kind==='short'?.6:throwPlan.kind==='medium'?1.0:1.4,target={x:rec.x+lead*direction(tk.team),z:rec.z};restartPlan=null;owner=tk.id;throwPlan.releaseAt=t;release(tk,target,t,throwPlan.kind==='short'?'pass':'loft',rec.id,{x:ball.x,y:2.10,z:clamp(ball.z,-33.9,33.9)},throwPlan.kind==='short'?.38:throwPlan.kind==='medium'?1.28:1.52);flight.throwIn=throwPlan.kind;if(free)throwPlan.done=t+.6;{const d=gap(flight.from,flight.to);flight.end=flight.start+(throwPlan.kind==='short'?Math.max(.42,d/11):throwPlan.kind==='medium'?Math.max(.6,d/14):Math.max(.9,d/19.5));}/* real throws: ~11-19 m/s, long throws flat (apex ~3.5-4 m) */}}}
  else if(restartPlan){ball={...restartPlan.spot,y:.11};if(t>=restartPlan.readyAt&&gap(players[restartPlan.taker],ball)<1.1){const taker=players[restartPlan.taker],friends=players.filter(p=>p.team===taker.team&&p.id!==taker.id&&!p.keeper).sort((a,b)=>gap(taker,a)-gap(taker,b)),receiver=friends[0];trace(restartPlan.kind,t,{team:taker.team,actor:taker.id});restartPlan=null;owner=taker.id;if(receiver)release(taker,receiver,t,'pass',receiver.id);}}
  else if(owner!=null){const p=players[owner];if(free){const near=players.reduce((d,q)=>q.team!==p.team&&!q.dismissed?Math.min(d,gap(p,q)):d,4);p.carryPressure=clamp(1-near/4,0,1);}const anchor=foot(p,t),held=free&&!p.keeper?Motion.runningTouch(p,anchor,p.gaitSteps,p.carryPressure,p.turnRate,1):anchor,controlAge=control?t-control.at:1,blend=control?clamp(controlAge/control.duration,0,1):1;if(control&&controlAge<control.duration){const touch=Math.sin(Math.PI*blend)*(1-blend);held.x+=control.offset.x*touch;held.z+=control.offset.z*touch;}ball={x:lerp(control?.from.x??held.x,held.x,blend),y:lerp(control?.from.y??held.y,held.y,blend),z:lerp(control?.from.z??held.z,held.z,blend)};
   const nearby=players.filter(o=>o.team!==p.team&&!o.keeper&&!o.dismissed&&gap(o,ball)<1.20),marker=c.ai.openEngine?OE.weighted(OE.markers(ball,nearby,profiles),rng):null,defender=marker?players[marker.actor]:nearby.sort((a,b)=>Intelligence.arrival(a,ball,{speed:profiles[a.id].pace,acceleration:profiles[a.id].acceleration})-Intelligence.arrival(b,ball,{speed:profiles[b.id].pace,acceleration:profiles[b.id].acceleration}))[0];
   const gk=free&&players.find(o=>o.keeper&&o.team!==p.team&&!o.dismissed&&gap(o,ball)<1.05);if(gk&&t-duelAt>.35&&t>(control?.at??-1)+.15){duelAt=t;if(rng()<.42+.3*(profiles[gk.id].reaction<.2?1:0)){gain(gk,t,'keeperClaim');trace('claim',t,{team:gk.team,actor:gk.id});action('smother',t,{actor:gk.id,victim:p.id,x:ball.x,z:ball.z});}}
   else if(defender&&t-duelAt>.65&&t>(control?.at??-1)+.2){duelAt=t;const inBox=free&&(()=>{const q=relative(p,direction(p.team));return q.x>36&&Math.abs(q.z)<20;})();const beat=OF.duelEstimate(profiles[p.id],profiles[defender.id],{running:p.speed>3,wide:!inBox&&Math.abs(p.z)>18,squared:inBox/* V267: defenders stand up in their own box */,cover:players.filter(o=>o.team!==p.team&&!o.keeper&&gap(o,p)<4).length>1});
    const facing=Math.cos(Intent.angle(defender.heading,Math.atan2(ball.x-defender.x,ball.z-defender.z))),ballFirst=!free||gap(defender,ball)<gap(defender,p)+.04&&gap(defender,ball)<.80&&facing>-.10;
    if(ballFirst&&rng()>beat){gain(defender,t,'tackle');lastTackle={at:t,actor:defender.id,victim:p.id};action('tackle',t,{actor:defender.id,victim:p.id,x:ball.x,z:ball.z});}
    else if(rng()>(profiles[p.id].control+.12)){loose={...ball,vx:p.vx*1.3+direction(p.team)*2,vy:.3,vz:p.vz*1.3+(rng()-.5)*2};owner=null;control=null;action('heavyTouch',t,{actor:p.id,x:ball.x,z:ball.z});}
   }
  }else if(flight){if(flight.type==='pass'){const u=clamp((t-flight.start)/(flight.end-flight.start),0,1);ball=Physics.pass(flight.from,flight.to,u,flight.end-flight.start,flight.arc);kick={id:flight.passer,at:flight.start};
     const aerial=!!flight.throwIn||free&&['cross','loft'].includes(flight.kind),near=players.filter(p=>p.id!==flight.passer&&!p.dismissed&&gap(p,ball)<(aerial&&ball.y>1.2?1.0:.82)&&ball.y<(aerial?(p.keeper?2.7:2.5):1.65)&&(t-flight.start>.12)).sort((a,b)=>Intelligence.arrival(a,ball,{speed:profiles[a.id].pace,acceleration:profiles[a.id].acceleration})-Intelligence.arrival(b,ball,{speed:profiles[b.id].pace,acceleration:profiles[b.id].acceleration}))[0];
     const box=near&&(()=>{const q=relative(near,direction(near.team));return q.x>36&&Math.abs(q.z)<13;})();
     const before=aerial?Physics.pass(flight.from,flight.to,Math.max(0,u-DT/(flight.end-flight.start)),flight.end-flight.start,flight.arc):null,contact=near&&before?Intent.aerialContact(near,ball,(ball.y-before.y)/DT):null;
     if(free&&near&&aerial&&near.team===flight.team&&!near.keeper&&box&&contact&&rng()<.8){flight.event.completed=true;flight.event.completedAt=t;flight.event.receiver=near.id;lastPossession=near.team;shoot(near,t,contact,OF.pressureIntensity(relative(near,direction(near.team)),players.filter(o=>o.team!==near.team&&!o.dismissed).map(o=>relative(o,direction(near.team)))));}
     else if(near&&free&&!aerial&&near.team===flight.team&&!near.keeper&&ball.y<.9&&(()=>{const q=relative(near,direction(near.team));return q.x>38&&Math.abs(q.z)<11&&Math.abs(q.z)<(52.5-q.x)*1.1;})()&&gap(near,ball)<.76&&rng()<.5){const incoming={z:(flight.to.z-flight.from.z)/(flight.end-flight.start)};flight.event.completed=true;flight.event.completedAt=t;flight.event.receiver=near.id;lastPossession=near.team;shoot(near,t,'first',OF.pressureIntensity(relative(near,direction(near.team)),players.filter(o=>o.team!==near.team&&!o.dismissed).map(o=>relative(o,direction(near.team)))),incoming);}/* One-touch finish retains a bounded part of the incoming lateral velocity. */
     else if(near&&(!aerial||near.keeper||ball.y<1.25||contact==='header'&&near.team!==flight.team)){flight.event.completed=near.team===flight.team;flight.event.completedAt=t;flight.event.receiver=near.id;gain(near,t,near.team===flight.team?'reception':'passIntercept');}
     else if(t>=flight.end){const dx=flight.to.x-flight.from.x,dz=flight.to.z-flight.from.z,d=Math.hypot(dx,dz),speed=OF.passPace(d)*.55;loose={...ball,surface:free?c.weather:undefined,vx:dx/Math.max(.1,d)*speed,vy:0,vz:dz/Math.max(.1,d)*speed};flight=null;}
    }else{const f=flight,age=t-f.start,raw=Physics.at(f.shot.trajectory,age);ball={x:raw.x*f.dir,y:raw.y,z:raw.z*f.dir};kick={id:f.passer,at:f.start};if(!f.reported&&age>=f.shot.impact){f.reported=true;trace(f.shot.result==='block'?'block':f.shot.result,t,{team:f.team,actor:f.passer,physical:true,point:{...ball}});if(free&&f.shot.result==='goal')freeScore[f.team]++;}
     if(t>=f.end){if(free&&f.shot.result==='goal'){const conceding=1-f.team,taker=players.filter(p=>p.team===conceding&&!p.keeper).sort((a,b)=>gap(a,{x:0,z:0})-gap(b,{x:0,z:0}))[0];restartPlan={kind:'kickoff',spot:{x:0,z:0},readyAt:t+1.5,taker:taker.id};trace('restart_setup',t,{team:conceding,kind:'kickoff'});flight=null;loose=null;}else{const next=Physics.at(f.shot.trajectory,age+.01);loose={...ball,surface:free?c.weather:undefined,lastTouchTeam:['save','block'].includes(f.shot.result)?1-f.team:f.team,vx:(next.x*f.dir-ball.x)/.01,vy:(next.y-ball.y)/.01,vz:(next.z*f.dir-ball.z)/.01};flight=null;}}
    }
  }else if(loose){Physics.advance(loose,DT);ball={x:loose.x,y:loose.y,z:loose.z};const p=players.filter(p=>!p.dismissed&&gap(p,ball)<.85&&ball.y<1.7).sort((a,b)=>Intelligence.arrival(a,ball,{speed:profiles[a.id].pace,acceleration:profiles[a.id].acceleration})-Intelligence.arrival(b,ball,{speed:profiles[b.id].pace,acceleration:profiles[b.id].acceleration}))[0];if(p)gain(p,t,'looseBall');}
  if((Math.abs(ball.z)>34||Math.abs(ball.x)>52.65)&&!restartPlan&&!(free&&flight?.type==='shot')){
   // A real miss/out is shown. Reject this branch for a continuous highlight
   // rather than teleport a throw-in or silently add a scoring event.
   if(!free)break;
   const lastTeam=flight?.team??loose?.lastTouchTeam??lastPossession,goalLine=Math.abs(ball.x)>52.65,goalSign=Math.sign(ball.x)||1,defending=direction(0)===goalSign?1:0;
   const kind=!goalLine?'throw_in':lastTeam===defending?'corner':'goalKick',team=goalLine?(kind==='corner'?1-defending:defending):1-lastTeam;
   const side=Math.sign(ball.z)||1,spot=goalLine?{x:(kind==='corner'?51.8:47)*goalSign,z:(kind==='corner'?33.3:4)*side}:{x:clamp(ball.x,-50,50),z:clamp(ball.z,-33.5,33.5)};
   const candidates=players.filter(p=>p.team===team&&!p.dismissed),taker=kind==='goalKick'?candidates.find(p=>p.keeper)||candidates[0]:candidates.filter(p=>!p.keeper).sort((a,b)=>gap(a,spot)-gap(b,spot))[0];
   restartPlan={kind,spot,readyAt:t+1,taker:taker.id};if(Math.abs(ball.z)>34&&Math.abs(ball.x)<=52.65){/* V317: over the touchline = a real throw-in (hands over the head), the taker walks to the line first */const sg=Math.sign(ball.z)||1;restartPlan.spot={x:spot.x,z:sg*34.12};restartPlan.throwIn=true;throwPlan={kind:null,taker:taker.id,receiver:null,side:sg,readyAt:restartPlan.readyAt,releaseAt:null,heldAt:null};}trace('ball_out',t,{team,point:{...ball}});trace('restart_setup',t,{team,kind,spot:restartPlan.spot});owner=null;flight=null;loose=null;
  }
  frames.push({players:players.map(p=>({...p})),ball:{...ball},owner,kick:flight?.throwIn?null:kick,throwIn:throwPlan&&throwPlan.heldAt!=null&&!(throwPlan.releaseAt!=null&&(t>throwPlan.releaseAt+.6||!flight?.throwIn&&kick?.id===throwPlan.taker))?{actor:throwPlan.taker,readyAt:throwPlan.readyAt,at:throwPlan.releaseAt,kind:throwPlan.kind}:null,flight:flight?.type||null,possession:lastPossession,tackle:lastTackle,score:freeScore.slice(),restart:restartPlan?{...restartPlan}:null,shot:flight?.type==='shot'?{at:flight.start,impact:flight.shot.impact,team:flight.team,result:flight.shot.result,style:flight.shot.saveStyle,contact:flight.shot.contact,dir:flight.dir,actor:flight.passer,technique:flight.technique||null,point:players[flight.passer].strikePoint}:null});
  if(throwPlan?.releaseAt!=null&&t>throwPlan.releaseAt&&t<throwPlan.releaseAt+.7){/* V441: the thrower steps back onto the pitch, he used to appear 80 cm further inside one frame after the throw */const q=frames.at(-1).players[throwPlan.taker],u=clamp((t-throwPlan.releaseAt)/.7,0,1);q.z+=throwPlan.side*Math.max(0,Math.min(1,(throwPlan.line??33.9)-33.3))*(1-u*u*(3-2*u));}
  const striker=players[c.team*11+(c.finisher??9)];const defenceLine=players.filter(p=>p.team!==c.team&&!p.dismissed).map(p=>p.x).sort((a,b)=>b-a)[1]??52.5,
 onside=c.liveGeometry?(owner===striker.id||striker.x<=0||striker.x<=Math.max(ball.x,defenceLine)-.65):players.filter(p=>p.team===c.team&&!p.keeper&&!p.dismissed).every(p=>p.x<=0||p.x<=Math.max(ball.x,defenceLine)-1.0);
  if(!free&&c.openingReady){/* V441: a rare scene waits for a moment it can grow out of */if(t>=minimum&&owner!=null&&players[owner].team===c.team&&!players[owner].keeper&&ball.x>12&&t>(control?.at??-1)+.25&&frames.length%6===0&&c.openingReady(players,owner)){finished=true;break;}}
  else if(!free&&onside&&t>=minimum&&owner!=null&&players[owner].team===c.team&&!players[owner].keeper&&striker.x>16&&Math.abs(striker.z)<29&&gap(players[owner],striker)<(c.liveGeometry?17:43)&&t>(control?.at??-1)+.25){finished=true;break;}
 }
 if(free)finished=frames.length>2;if(!finished||frames.length<(openFinish?2:180))return null;
 const duration=(frames.length-1)*DT,end=frames.at(-1);return{frames,events,actions,duration,endPlayers:end.players.map(p=>({...p})),owner:end.owner,endBall:{...end.ball},score:freeScore,initialTeam,procedural:true,kind:'live-possession',attempt,openFinish};
}
function create(c,initial,foot){
 if(!c.proceduralBuildUp||!c.ai||c.pre||(!c.liveGeometry&&c.substitutions?.length)||c.review||c.contactFoul||['corner','freeKick','penalty'].includes(c.pattern))return null;
 for(let attempt=0;attempt<(c.liveGeometry?14:10);attempt++){const run=simulate(c,initial,foot,attempt);if(!run)continue;
  run.sample=time=>{const f=clamp(time/DT,0,run.frames.length-1),i=Math.min(run.frames.length-2,Math.floor(f)),u=f-i,a=run.frames[i],b=run.frames[i+1];return{players:a.players.map((p,id)=>{const q=b.players[id],angle=Math.atan2(Math.sin(q.heading-p.heading),Math.cos(q.heading-p.heading));return{...p,x:lerp(p.x,q.x,u),z:lerp(p.z,q.z,u),vx:lerp(p.vx,q.vx,u),vz:lerp(p.vz,q.vz,u),speed:lerp(p.speed,q.speed,u),travel:lerp(p.travel,q.travel,u),...(p.steps!=null&&q.steps!=null?{steps:lerp(p.steps,q.steps,u)}:{}),heading:p.heading+angle*u};}),ball:{x:lerp(a.ball.x,b.ball.x,u),y:lerp(a.ball.y,b.ball.y,u),z:lerp(a.ball.z,b.ball.z,u)},owner:u<.5?a.owner:b.owner,possession:a.possession,shot:a.shot,tackle:a.tackle,kick:a.kick,throwIn:a.throwIn,velocity:{x:(b.ball.x-a.ball.x)/DT,y:(b.ball.y-a.ball.y)/DT,z:(b.ball.z-a.ball.z)/DT}};};
  Object.defineProperty(run,'sample',{enumerable:false});return run;
 }return null;
}
function createFree(c,initial,foot){const run=simulate({...c,simulationMode:'free'},initial,foot,0);if(!run)throw Error('Free simulation failed');run.sample=time=>{const index=clamp(Math.floor(time/DT),0,run.frames.length-1);return run.frames[index];};return run;}
return{create,createFree,attackContext,attackOptions,version:'receive-support-facing-v105'};
});
