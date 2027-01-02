/* SEKME3D05: fixed-step team steering, contact-timed ball flights and explicit refereeing.
 * Highlight direction is authored; this is not a calibrated match predictor. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./passing-engine.js'),require('./celebration.js'),require('./player-runtime.js'),require('./football-ai.js'),require('./football-physics.js'),require('./forecast-physics.js'),require('./pregame.js'),require('./end-sequence.js'),require('./substitutions.js'),require('./loose-play.js'),require('./ball-boundary.js'),require('./match-presentation.js'),require('./player-motion.js'),require('./transition-play.js'),require('./possession-engine.js'),require('./recovery-decision.js'),require('./free-football.js'),require('./knockout-replay.js'),require('./team-shape.js'));else root.SekmeMatch=factory(root.PulsePassing,root.SekmeCelebration,root.SekmePlayers,root.SekmeFootballAI,root.SekmeFootballPhysics,root.SekmeForecastPhysics,root.SekmePregame,root.SekmeEndSequence,root.SekmeSubstitutions,root.SekmeLoosePlay,root.SekmeBallBoundary,root.SekmeMatchPresentation,root.SekmePlayerMotion,root.SekmeTransitionPlay,root.Next90Possession,root.Next90RecoveryDecision,root.Next90FreeFootball,root.Next90KnockoutReplay,root.Next90TeamShape);})(typeof globalThis!=='undefined'?globalThis:this,function(Passing,Celebration,Players,AI,Physics,ForecastPhysics,Pregame,End,Subs,Loose,Boundary,Presentation,PlayerMotion,TransitionPlay,Possession,Recovery,FreeFootball,Knockout,Shape){
'use strict';
const PLAYBACK_RATE=1.5,CELEBRATION_RATE=4;
const Pace=globalThis.Next90HumanPace||(typeof require==='function'?require('./human-pace.js'):null);
const Scrum=globalThis.Next90BoxScrum||(typeof require==='function'?require('./box-scrum.js'):null);
const Proportions=typeof Next90Proportions!=='undefined'?Next90Proportions:typeof require==='function'?require('./body-proportions.js'):globalThis.Next90Proportions;
const INTRO=3,HOLD=4.5,HALF_HOLD=2,END_HOLD=End.DURATION,DT=1/60,BASE=6.1,SHOT=3.8,IMPACT=4.5,REVIEW=3.0,PRE=4.4,REPLAY=1.5,BALL=.11;
const teams=[{name:'Trabzonspor',short:'TS',strength:76,logo:'assets/trabzonspor.png',primary:0x5a0e27,secondary:0x75b7e5,kit:{style:'stripes',shirt:0x5a0e27,stripe:0x75b7e5,shorts:0x5a0e27,socks:0x5a0e27,number:0xffffff,keeper:0xe4ae33}},{name:'Beşiktaş',short:'BJK',strength:78,logo:'assets/besiktas.png',primary:0xf4f2ed,secondary:0x15191e,kit:{style:'stripes',shirt:0xf4f2ed,stripe:0x15191e,shorts:0x15191e,socks:0xf4f2ed,number:0x15191e,keeper:0x398d8a}}];
const defaultTeams=teams;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)},point=(x,z,y=BALL)=>({x,z,y}),mix=(a,b,q)=>({x:lerp(a.x,b.x,q),z:lerp(a.z,b.z,q),y:lerp(a.y||0,b.y||0,q)}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// At kick-off the referee stands clear of the centre circle, on the free spot farthest from every player.
function matchClearOfficial(ref,players){const spots=[[9,-11],[-9,-11],[9,11],[-9,11],[0,-12.5],[0,12.5]];let best=null,score=-1;for(const [x,z] of spots){const d=Math.min(...players.map(p=>Math.hypot(p.x-x,p.z-z)));if(d>score){score=d;best={x,z};}}return{...ref,x:best.x,z:best.z,heading:Math.atan2(-best.x,-best.z),speed:0,gait:0,pose:'run'};}
function rngOf(seed){let n=(seed^0x919c3f17)>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
/* V317: the finisher's path keeps its pace through the strike: Catmull-Rom tangents at inner keys (positions at the keys,
 * and so the shot geometry, are unchanged) and a run-through after the last key instead of a dead stop at the ball. */
function flowRoute(keys,t){
 const k=keys.slice();if(k.length>=2&&k.at(-1)[0]<=3.81){const a=k.at(-2),b=k.at(-1),dt=b[0]-a[0]||1,vx=(b[1]-a[1])/dt,vz=(b[2]-a[2])/dt,v=Math.hypot(vx,vz)||1,run=Math.min(2.6,v*.55);k.push([b[0]+1.1,b[1]+vx/v*run,b[2]+vz/v*run]);}
 if(t<=k[0][0])return point(k[0][1],k[0][2]);if(t>=k.at(-1)[0])return point(k.at(-1)[1],k.at(-1)[2]);
 let i=1;while(t>k[i][0])i++;const a=k[i-1],b=k[i],h=b[0]-a[0],u=(t-a[0])/h,tan=(j,d)=>j<=0||j>=k.length-1?0:(k[j+1][d]-k[j-1][d])/(k[j+1][0]-k[j-1][0])*h;
 const h00=2*u*u*u-3*u*u+1,h10=u*u*u-2*u*u+u,h01=-2*u*u*u+3*u*u,h11=u*u*u-u*u;
 return point(h00*a[1]+h10*tan(i-1,1)+h01*b[1]+h11*tan(i,1),h00*a[2]+h10*tan(i-1,2)+h01*b[2]+h11*tan(i,2));
}
function route(keys,t){if(t<=keys[0][0])return point(keys[0][1],keys[0][2]);for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const a=keys[i-1],b=keys[i],q=smooth((t-a[0])/(b[0]-a[0]));return point(lerp(a[1],b[1],q),lerp(a[2],b[2],q));}return point(keys.at(-1)[1],keys.at(-1)[2]);}
function chooseAttack(random,attack,defence){
 const possession=clamp((attack-defence)/30,-.5,.5),weights=[['oneTwo',16+possession*5],['through',16],['tikiTaka',12+possession*6],['thirdMan',6],['cross',11],['earlyCross',5],['overlapCross',9],['overlap',5],['switch',6],['counter',10-possession*4],['dribble',6],['longShot',5],['turnover',3],['keeperError',.6]];
 let n=random()*weights.reduce((a,b)=>a+b[1],0);for(const [name,w]of weights){n-=w;if(n<=0)return name;}return'oneTwo';
}
const richProfile=p=>p==='expanded-v2'||p==='expanded-v3';
function definitions(seed,options={}){
 const list=[
  {minute:8,team:0,pattern:'oneTwo',result:'save',target:1.7,xg:.16},
  {minute:19,team:1,pattern:'counter',result:'goal',target:-2.5,xg:.29},
  {minute:31,team:0,pattern:'cross',result:'post',target:3.65,xg:.17},
  {minute:45,team:0,pattern:'cutback',result:'goal',target:-2.2,xg:.25,review:'disallowed',reason:'foul',contactFoul:true},
  {minute:56,team:0,pattern:'corner',result:'goal',target:2.2,xg:.14},
  {minute:69,team:1,pattern:'freeKick',result:'save',target:2.1,xg:.08},
  {minute:81,team:1,pattern:'penalty',result:'goal',target:-2.7,xg:.76,penaltyReview:true,reason:'trip'},
  {minute:94,team:0,pattern:'switch',result:'wide',target:-5.6,xg:.12}
 ];
 if(options.extraPeriod)for(let i=list.length-1;i>=0;i--)if([8,45,69].includes(list[i].minute))list.splice(i,1);
 if(seed){const random=rngOf(seed);for(const c of list){const u=random(),goalChance=c.pattern==='penalty'?.76:clamp(c.xg*(options.expectedGoals?Math.max(.35,Number(options.expectedGoals[c.team===0?'home':'away'])||1.2)/1.2:1)*1.5,.04,.65);c.result=u<goalChance?'goal':u<.65?'save':u<.82?'wide':'post';c.target=c.result==='post'?(random()<.5?-3.65:3.65):c.result==='wide'?(random()<.5?-5.8:5.8):(random()-.5)*5.8;c.review=c.result==='goal'&&c.pattern==='cutback'&&random()<.4?'disallowed':null;if(!['penalty','corner','freeKick','cutback'].includes(c.pattern))c.pattern=chooseAttack(random,options.teams?.[c.team]?.attack||77,options.teams?.[1-c.team]?.defense||77);} }
 if(options.fixture&&seed){const random=rngOf(seed^0x12a93);const pen=list.find(c=>c.pattern==='penalty');/* V298: ~0.3 penalties a match (top leagues 0.25-0.32); .16 left penalties at 2% of goals against ~10% */const sides=options.playProfile?.sides;
 if(random()>(sides?clamp(sides[0].penalties+sides[1].penalties,.14,.48):.30)){pen.pattern='through';if(sides)pen.xg=.16;pen.penaltyReview=false;pen.reason=null;}const dis=list.find(c=>c.review==='disallowed');if(dis&&random()>.3){dis.review=null;dis.contactFoul=false;dis.reason=null;}/* V169: not every match has the same set-piece menu — some swap the free kick or corner for open play */const vary=rngOf(seed^0x5e7a11),fk=list.find(c=>c.pattern==='freeKick'),co=list.find(c=>c.pattern==='corner');/* V298: direct free-kick goals are ~3% of goals; keeping the routine in 55% of matches made them 7% */if(fk&&vary()<.72)fk.pattern=chooseAttack(vary,options.teams?.[fk.team]?.attack||77,options.teams?.[1-fk.team]?.defense||77);if(co&&vary()<.3)co.pattern=chooseAttack(vary,options.teams?.[co.team]?.attack||77,options.teams?.[1-co.team]?.defense||77);}
 if(seed){const r=rngOf(seed^0x83fa);for(const c of list)if(['corner','freeKick','penalty'].includes(c.pattern))c.team=r()<.5?0:1;}
 const target=options.targetScore;if(Array.isArray(target)&&target.length===2){const wanted=target.map(n=>Math.round(clamp(Number(n)||0,0,10))),random=rngOf(seed||91);for(const c of list)if(c.review!=='disallowed'){c.result=random()<.65?'save':random()<.5?'post':'wide';c.review=null;c.contactFoul=false;c.reason=null;}
  const eligible=list.filter(c=>c.review!=='disallowed');while(eligible.length<wanted[0]+wanted[1]){const c={minute:0,team:0,pattern:'through',result:'save',target:1.5,xg:.2};list.push(c);eligible.push(c);}
  const shuffled=eligible.map(c=>({c,r:random()*(c.pattern==='penalty'?(options.playProfile?clamp(.08+options.playProfile.sides.reduce((sum,p)=>sum+p.missed,0)/Math.max(.1,options.playProfile.sides.reduce((sum,p)=>sum+p.penalties,0)),.16,.53):.3):1)/* V298: penalties convert ~76%, far above an open-play chance */})).sort((a,b)=>a.r-b.r).map(x=>x.c);let k=0;for(let team=0;team<2;team++)for(let n=0;n<wanted[team];n++){const c=shuffled[k++];c.team=team;c.result='goal';c.target=(random()-.5)*5.5;}
  if(list.length>8)list.forEach((c,i)=>c.minute=Math.round(5+i*89/(list.length-1)));list.sort((a,b)=>a.minute-b.minute);
 }
 if(seed){const random=rngOf(seed^0x791a);for(const c of list)if(c.result==='goal'&&!c.review&&c.pattern!=='penalty'&&random()<.18){c.review='allowed';c.reason='offside';}}
 let goals=[0,0];for(const c of list){const attack=options.teams?.[c.team]?.strength||77,defence=options.teams?.[1-c.team]?.defense||77;c.tactics={press:clamp((defence-65)/40,.2,.9),risk:goals[c.team]<goals[1-c.team]?1:0,width:clamp((attack-defence)/25,-1,1)};if(c.result==='goal'&&c.review!=='disallowed')goals[c.team]++;if(c.result==='post')c.target=Math.sign(c.target||1)*3.65;if(c.result==='wide'&&Math.abs(c.target)<4.5)c.target=Math.sign(c.target||1)*(5+rngOf(seed+c.minute+27)()*1.1);if(c.review!=='disallowed')c.contactFoul=false;c.routineFoul=c.pattern==='freeKick';c.replay=c.result==='goal'&&c.review!=='disallowed';c.finish=finishFor(c.pattern,rngOf(seed+c.minute+81)(),rngOf(seed+c.minute+83)());c.flank=seed&&rngOf(seed+c.minute)()<.5?-1:1;if(seed){const r=rngOf(seed^Math.imul(c.minute+11,0x45d9f3b));c.recipe={lane:Math.floor(r()*5)-2,depth:Math.floor(r()*5)-2,width:[.88,.94,1,1.06,1.12][Math.floor(r()*5)],support:['balanced','thirdMan','overlap','underlap'][Math.floor(r()*4)],rhythm:Math.floor(r()*4),defence:Math.floor(r()*3)};c.recipe.key=[c.pattern,c.flank,...Object.values(c.recipe)].join('|');}c.retain=c.result==='save'&&Math.abs(c.target)<.9;c.saveStyle=c.result==='save'?(Math.abs(c.target)<.85?'smother':Math.abs(c.target)>2?'fullStretch':'collapse'):'attempt';}
 // Frozen analysis keeps its score; presentation can still use the richer play library.
 if((options.engineVersion!=='classic'&&!options.preservePresentation)||['expanded-v1','expanded-v2','expanded-v3'].includes(options.animationProfile)){for(const c of list)c.recipe??={lane:0,depth:0,width:1,support:'balanced',rhythm:1,defence:1};expandAttacks(list,seed||91,options);}
 // Presentation upgrades also apply to frozen forecasts; their score allocation is unchanged.
 const celebrations=['kneeSlide','armsWide','fistPump','leapPunch','pointToCrowd','heart','salute','kneelPoint','doublePump','badgeKiss','airplane','clapCrowd','bow','dance','earCup','skyPoint','spin','powerStance','kneeFist','crowdConductor'];
 let lastStyle=-1;
 for(const c of list){const r=rngOf(seed+c.minute*317+117),n=Math.floor(r()*celebrations.length),pick=n===lastStyle?(n+1)%celebrations.length:n;c.celebrationStyle=celebrations[pick];c.celebrationVariant=Math.floor(r()*6);if(c.result==='goal'&&c.review!=='disallowed')lastStyle=pick;
  // Direct shots have no pass receiver whose offside can be checked. A direct corner is also exempt.
  if(c.review==='allowed'&&['freeKick','penalty','corner','longShot'].includes(c.pattern)){c.review=null;c.reason=null;}
 }
 if(richProfile(options.animationProfile)){
  const r=rngOf(seed^0x26ca4d),booked=new Set(),sent=new Set();
  for(const c of list){if(!c.routineFoul&&c.pattern!=='penalty')continue;
   if(!(c.routineFoul||c.pattern==='penalty'))continue;
   const team=1-c.team,actor=team*11+3;if(sent.has(actor))continue;
   const discipline=options.playProfile?.sides?.[team];
   const severe=r()<clamp((discipline?.red??.1)*.55,.02,.17),second=booked.has(actor)&&r()<.24,booking=severe||second||r()<clamp((discipline?.yellow??2)*.33,.32,.9);
   c.card=severe||second?'red':booking?'yellow':null;c.secondYellow=second;c.cardActor=actor;
   if(c.card==='yellow')booked.add(actor);if(c.card==='red')sent.add(actor);
  }
 }
 rareScenes(list,seed,options);
 const generated=options.mode==='personal'&&!Array.isArray(options.targetScore)&&options.engineVersion!=='classic'?AI.generate(seed,options):list;if(generated!==list&&options.engineVersion!=='classic'&&!options.preservePresentation){for(const c of generated)c.recipe??={lane:0,depth:0,width:1,support:'balanced',rhythm:1,defence:1};expandAttacks(generated,seed||91,options);}if(options.proceduralPossession===false||options.openFootball===false)TransitionPlay.assign(generated,seed,options);return generated;
}
/* V441 rare scenes in forecast matches. The shares are measured on finished matches, not guessed (docs/ai/research/
 * rare-scenes-v441.md): 2.4% of goals are own goals (a quarter of them headed), 6% are finished into an empty net, one
 * match in five has a shot cleared off the line and one in 22 an open goal missed. The published score never changes:
 * an own goal takes the place of one of the winning side's goals, the other scenes take an existing chance. */
const RARE={own:.024,open:.06,line:.20,openMiss:.045,ownHeader:.25};
function rareScenes(list,seed,options){
 if(options.animationProfile!=='expanded-v3'||options.engineVersion==='classic'||options.preservePresentation||options.extraPeriod||options.simulationMode==='free'||!Array.isArray(options.targetScore))return;
 /* about one goal scene in eight cannot be played from its opening and falls back: asked for that much more often */const share={own:RARE.own*1.14,open:RARE.open*1.14,line:RARE.line*1.08,openMiss:RARE.openMiss,ownHeader:RARE.ownHeader,...options.rareShares},r=rngOf((seed||91)^0x441a7),live=c=>!c.review&&!['penalty','freeKick','corner'].includes(c.pattern),goals=list.filter(c=>c.result==='goal'&&c.review!=='disallowed'),plain=goals.filter(live);
 const mark=(c,kind)=>{
  const {family,pattern,aerial,finish,result,target,retain,saveStyle,followUpGoal,initialResult,followUpTarget,followUpFinish}=c,head=kind==='own'&&r()<share.ownHeader;
  c.scene={kind,head,mix:[r(),r(),r(),r()],original:{family,pattern,aerial,finish,result,target,retain,saveStyle,followUpGoal,initialResult,followUpTarget,followUpFinish}};
  Object.assign(c,{family:'scene',pattern:head?'cross':'cutback',aerial:head,finish:head?'header':'placed',result:['own','open'].includes(kind)?'goal':kind==='line'?'save':'wide',target:followUpTarget??target,retain:false,saveStyle:'fullStretch',followUpGoal:false,initialResult:null,followUpTarget:undefined,followUpFinish:false});
 };
 for(const c of plain){const u=r()*plain.length/goals.length;if(u<share.own)mark(c,'own');else if(u<share.own+share.open)mark(c,'open');}
 for(const kind of['line','openMiss'])if(r()<share[kind]){const free=list.filter(c=>c.result!=='goal'&&!c.scene&&live(c));if(free.length)mark(free[Math.floor(r()*free.length)],kind);}
}
// A scene that cannot be played from this opening gives its chance back unchanged.
function dropScene(c){const {again,cast}=c.scene;Object.assign(c,c.scene.original,cast);c.scene=null;delete c.openingReady;c.decisionPlan=null;possessionCache.delete(c);for(const key of['physicalShot','resolution','boundaryBall','offsideIncident','passAudits','physicsSearch','keeperSaveOrigin'])c[key]=null;c.blocked=c.reboundAttempt=false;if(c.ai){c.ai.states=Array(22).fill(null);c.ai.lastTick=-Infinity;c.ai.frames=[];}again?.();}
function sceneFault(message){const e=Error('Scene: '+message);e.code='scene';return e;}
const strikerId=c=>c.scene?.kind==='own'?c.scene.actor:c.team*11+Players.index(c,9);
// Timed run through given points. It starts with the speed the player already has, so the cut from open play stays smooth;
// a run the player's own pace and acceleration do not allow is refused.
function sceneTrack(c,p,keys,end=1){
 const k=[{t:0,x:p.x,z:p.z},...keys],n=k.length-1,v=(i,a)=>(k[i][a]-k[i-1][a])/(k[i].t-k[i-1].t);
 k.forEach((q,i)=>{for(const a of['x','z']){const h0=i?q.t-k[i-1].t:0,h1=i<n?k[i+1].t-q.t:0;q['m'+a]=i===0?clamp(p['v'+a]||0,-7,7):i===n?v(n,a)*end:q.stop?0:(v(i,a)*h1+v(i+1,a)*h0)/(h0+h1);}});
 const track={keys:k,end:k[n].t},own=c.ai?.profiles[p.id],top=(p.keeper?5:own?.pace??6.5)+.35;let last=null;
 for(let t=0;t<track.end-.05;t+=.1){const a=trackAt(track,t),b=trackAt(track,t+.1),vel=point((b.x-a.x)/.1,(b.z-a.z)/.1);if(Math.hypot(vel.x,vel.z)>top||last&&Math.hypot(vel.x-last.x,vel.z-last.z)>1.45)return null;last=vel;}
 return track;
}
function trackAt(track,t){
 const k=track.keys;if(t<=0)return point(k[0].x,k[0].z);if(t>=track.end)return point(k.at(-1).x,k.at(-1).z);
 let i=1;while(t>k[i].t)i++;const a=k[i-1],b=k[i],h=b.t-a.t,u=(t-a.t)/h,u2=u*u,u3=u2*u,f=x=>(2*u3-3*u2+1)*a[x]+(u3-2*u2+u)*h*a['m'+x]+(3*u2-2*u3)*b[x]+(u3-u2)*h*b['m'+x];return point(f('x'),f('z'));
}
/* One low delivery from the side of the box, four endings. Whoever can really get there plays each part: the provider who
 * is nearest to a crossing position, the finisher the forecast chose, the defender who can reach the ball or the line. */
function sceneTake(c,players,owner,P,side,[a,b,d,e]){
 const s=c.scene,base=c.team*11,own=s.kind==='own',line=s.kind==='line',far=-side,on=players.filter(p=>!p.dismissed&&!p.keeper),mates=on.filter(p=>p.team===c.team&&p.id!==P.id),foes=on.filter(p=>p.team!==c.team),K=players[(1-c.team)*11],tracks={};
 const feed=P.id===owner?0:distance(players[owner],P),lane=feed?Math.min(...foes.map(p=>{const q=players[owner],u=clamp(((p.x-q.x)*(P.x-q.x)+(p.z-q.z)*(P.z-q.z))/(feed*feed));return distance(p,mix(q,P,u));})):9,feedArc=lane<1.1?2.2:.08;
 if(feed&&(feed<3||feed>30||feedArc>1&&feed<9))return null;
 const receive=feed?.30+Math.max(feedArc>1?.85:.42,feed/(13+feed*.12)):0,spot=point(clamp(P.x+9+6*d,38.5+2*a,46.2),side*(9.3+5.7*b));
 // Where the last touch happens: own goals and tap-ins 1-5 m from the line, a cleared shot 5-8 m out (measured spots).
 const contact=own?point(47.9+2.4*d,far*(-1.1+3.2*e)):line?point(44.8+2.1*d,far*(1.2+2.5*e)):point(48.4+1.7*d,far*(1+2*e));
 const length=distance(spot,contact),flightTime=s.head?Math.max(1.0,length/14):Math.max(.62,length/(13+length*.12)),release=SHOT-flightTime;
 if(receive>release-.45)return null;
 if(!(tracks[P.id]=sceneTrack(c,P,[{t:release,...spot},{t:SHOT+.2,x:Math.min(49.6,spot.x+1.6),z:spot.z*.93}],0)))return null;
 // The finisher waits behind the ball until the delivery, so he is always onside, then attacks the far side.
 const meet=own?point(contact.x-1.15,contact.z+far*.95):contact,hold=point(Math.min(spot.x-.9,meet.x-3.4),meet.z+far*(.5+1.4*a)),planned=base+Players.index(c,9);
 let finisher=null;
 for(const q of(s.kind==='open'?[]:mates.slice().sort((x,y)=>distance(x,hold)-distance(y,hold))).reduce((l,q)=>q.id===planned||!['CB','DM'].includes(Players.role(c,c.team,q.id%11))?[...l,q]:l,[players[planned]])){if(q.id===P.id||q.dismissed)continue;const run=sceneTrack(c,q,[{t:release,...hold},{t:SHOT,...meet}]);if(run){finisher=q.id;tracks[q.id]=run;break;}}
 if(finisher==null)return null;
 const role=p=>Players.role(c,1-c.team,p.id%11)||['GK','LB','CB','CB','RB','DM','CM','LW','AM','ST','RW'][p.id%11],near=q=>foes.slice().sort((x,y)=>distance(x,q)+(role(x)==='CB'?0:3)-distance(y,q)-(role(y)==='CB'?0:3)),take={finisher,provider:P.id,side,release};
 if(own){
  // He runs back towards his own goal, stretches in front of the striker and turns the ball in past his keeper.
  const aim=far*(d<.6?2.1:-2.2),way=Math.hypot(52.6-contact.x,aim-contact.z),n=point((52.6-contact.x)/way,(aim-contact.z)/way),stand=s.head?contact:point(contact.x-n.x*.5,contact.z-n.z*.5);
  for(const D of near(contact)){const run=sceneTrack(c,D,[{t:release,x:contact.x-2.9,z:contact.z+side*1.3},{t:SHOT,...stand},{t:SHOT+.8,x:Math.min(51.6,stand.x+(s.head?.9:1.5)),z:stand.z+n.z*.6}],0);if(run){take.actor=D.id;tracks[D.id]=run;break;}}
  if(take.actor==null)return null;take.aim=aim;
 }else{
  // The keeper goes for the delivery and misses it: he ends up on the ground beside the near post.
  const u=clamp((Math.abs(spot.z)-3.1)/Math.max(1,Math.abs(spot.z)+Math.abs(contact.z))),down=point(clamp(lerp(spot.x,contact.x,u)+1.15,46.8,50.6),side*1.75),at=release+flightTime*u,first=sceneTrack(c,K,[{t:Math.max(.9,release-.35),x:50.3,z:side*1.0},{t:at+.10,...down}],0);
  if(!first)return null;first.keys.push({t:BASE,...down,mx:0,mz:0});first.end=BASE;tracks[K.id]=first;take.dive={at:at-.14,side};
  if(line){const z=clamp(contact.z*.42+(b-.5)*1.4,-2.5,2.5),mark=point(51.75,z);for(const L of near(mark)){const run=sceneTrack(c,L,[{t:release+.15,x:47.6,z:z+side*.9},{t:IMPACT-.08,...mark},{t:IMPACT+.6,x:51.95,z:z+far*.3}],0);if(run){take.actor=L.id;tracks[L.id]=run;break;}}if(take.actor==null)return null;}
 }
 const at=id=>id%11,plan=[];if(P.id!==owner)plan.push([at(owner),at(P.id),.30,receive,feedArc]);plan.push([at(P.id),own?11+at(take.actor):at(finisher),release,SHOT,s.head?2.4:.08]);
 return{...take,tracks,plan};
}
function sceneSearch(c,players,owner,tries){
 const s=c.scene,O=players[owner],line=players.filter(p=>p.team!==c.team&&!p.dismissed).map(p=>p.x).sort((x,y)=>y-x)[1]??52.5,planned=c.team*11+Players.index(c,9),wide=p=>['LW','RW','LM','RM','LB','RB','LWB','RWB'].includes(Players.role(c,c.team,p.id%11))?0:2.5,list=[];
 for(const P of players)if(P.team===c.team&&!P.keeper&&!P.dismissed&&!(P.id===planned&&s.kind==='open')&&(P.id===owner||P.x<=Math.max(line,O.x)-.3))for(const side of[-1,1])list.push({P,side,cost:distance(P,point(clamp(P.x+12,39,45),side*12))+wide(P)+(P.id===owner?0:distance(P,O)*.25)+(P.id===planned?5:0)});
 list.sort((a,b)=>a.cost-b.cost);const r=rngOf(Math.floor(s.mix[0]*0x7fffffff));
 for(let i=0;i<tries;i++){const mixes=i?[r(),r(),r(),r()]:s.mix;for(const{P,side}of list.slice(0,6)){const take=sceneTake(c,players,owner,P,side,mixes);if(take)return take;}}
 return null;
}
function stageScene(c,players){
 const s=c.scene,take=sceneSearch(c,players,c.proceduralOwner??c.team*11+Players.index(c,5),24);if(!take)throw sceneFault('cannot be staged from this opening');
 const {plan,...cast}=take,slot=cast.finisher%11,before=Players.index(c,9);Object.assign(s,cast);
 if(slot!==before){const map=(c.actorMap||Array.from({length:11},(_,i)=>i)).slice(),other=map.indexOf(slot);if(other>=0)map[other]=before;map[9]=slot;c.actorMap=map;c.finisher=slot;c.midActor=map[5];c.wideActor=map[7];}
 if(s.aim!=null)c.target=s.aim;c.liveDeliveryAerial=s.head;c.decisionPlan=plan;c.decisionSource='rare-scene-v441';possessionCache.delete(c);
}
// Authored support around a staged scene: the crossing side, the near support and a far-side runner.
function sceneLead(c,t){
 const s=c.scene,k=s.tracks,f=s.side||(s.mix[1]<.5?-1:1),mid=route([[0,19,3*f],[3.8,34,4*f],[6.1,36,3*f]],t),wide=k&&s.provider%11===Players.index(c,7)?trackAt(k[s.provider],t):k?route([[0,28,-20*f],[3.8,41,-12*f],[6.1,43,-10*f]],t):route([[0,30,19*f],[3.8,42,13*f]],t),striker=k?trackAt(k[s.finisher],t):route([[0,33,-2*f],[3.8,46,-3*f]],t);
 return{mid,wide,striker,guide:!(t>=s.release)?mid:mix(wide,striker,smooth((t-s.release)/(SHOT-s.release||1))),cross:false,set:false};
}
// Nobody else may stand in the lane of the delivery or of the shot: they step aside in time, on their own feet.
function shiftPath(frames,id,from,to,dx,dz){const k=id*7;for(let i=0;i<frames.length;i++){const q=smooth((i*DT-from)/(to-from));frames[i][k]+=dx*q;frames[i][k+1]+=dz*q;}for(let i=0;i<frames.length;i++){const p=frames[Math.max(0,i-1)],n=frames[Math.min(frames.length-1,i+1)],h=DT*(i===0||i===frames.length-1?1:2);frames[i][k+2]=(n[k]-p[k])/h;frames[i][k+3]=(n[k+1]-p[k+1])/h;frames[i][k+6]=Math.hypot(frames[i][k+2],frames[i][k+3]);if(i)frames[i][k+5]=p[k+5]+Math.hypot(frames[i][k]-p[k],frames[i][k+1]-p[k+1]);}}
function settleScene(c){
 const s=c.scene,free=Array.from({length:22},(_,i)=>i).filter(i=>i%11&&!s.tracks[i]&&!c.dismissed?.includes(i));c.finish=s.head?'header':'placed';
 const strike=foot(agentsAt(c.frames,SHOT)[strikerId(c)],SHOT),goal=s.kind==='own'?point(52.5,s.aim):s.kind==='line'?point(51.75,agentsAt(c.frames,IMPACT)[s.actor].z):point(52.5,strike.z*.6);
 for(let round=0;round<4;round++){let moved=false;for(let t=s.release+.08;t<IMPACT;t+=.05){const b=t<SHOT?ballAt(c,c.frames,t).ball:mix(strike,goal,(t-SHOT)/(IMPACT-SHOT));if(b.y>1.9)continue;const n=agentsAt(c.frames,t);for(const id of free){const p=n[id],gap=distance(p,b),room=t<SHOT?.95:.85;if(gap>=room)continue;const dx=t<SHOT?p.x-b.x:0,dz=t<SHOT?p.z-b.z:p.z-b.z||1,size=Math.hypot(dx,dz)||1,push=room-gap+.12;shiftPath(c.frames,id,Math.max(0,t-1.5),t-.04,dx/size*push,dz/size*push);moved=true;}}if(!moved)break;}
 // The defender turns towards his own goal for the touch; the body never spins on the spot.
 if(s.kind==='own'){const k=s.actor*7;for(let i=0;i<c.frames.length;i++){const t=i*DT,w=smooth((t-(SHOT-.55))/.4)*(1-smooth((t-SHOT-.2)/.5)),f=c.frames[i];if(w>0)f[k+4]+=angleDelta(f[k+4],Math.atan2(52.5-f[k],s.aim-f[k+1]))*w;}}
}
function scenePose(c,players,t,flank){
 const s=c.scene,arc=(at,before,after)=>t<at-before||t>at+after?0:t<at?smooth((t-at+before)/before):1-smooth((t-at)/after),still=p=>{p.kicking=p.receiving=p.headingBall=p.pressing=false;p.blocking=0;};
 if(s.kind==='own'){const p=players[s.actor];if(Math.abs(t-SHOT)<1){still(p);if(s.head){p.headingBall=t>SHOT-.34&&t<SHOT+.22;p.headingAge=p.headerAge=t-SHOT;const u=(p.headerAge+.34)/.56;p.jump=u>0&&u<1?.312*4*u*(1-u):0;}else p.tackle=.9*arc(SHOT,.34,.72);}}
 else{const k=players[(1-c.team)*11];if(t>s.dive.at-.2){k.dive=smooth((t-s.dive.at)/.34)*(1-smooth((t-SHOT-1.5)/.8));k.diveSide=s.dive.side*flank;k.saveStyle='fullStretch';k.saveReach=0;k.keeperSet=false;k.saveHeight=.35;}
  if(s.kind==='line'){const p=players[s.actor];if(Math.abs(t-IMPACT)<1){still(p);p.tackle=.9*arc(IMPACT,.36,.62);}}
  else{const p=players[s.finisher];if(t>SHOT-.22&&t<SHOT+.30&&!p.tackle){p.kicking=true;p.kickPhase=clamp((t-SHOT+.22)/.52);}}}
}
// Authored, weighted football families combine with lanes, tempos, finishes and defensive schemes.
const attackFamilies=[['oneTwo','oneTwo',15],['through','through',14],['tikiTaka','tikiTaka',11],['thirdMan','thirdMan',6],['cross','cross',10],['earlyCross','earlyCross',5],['overlapCross','overlapCross',8],['counter','counter',9],['dribble','dribble',6],['longShot','longShot',5],['turnover','turnover',3],['keeperError','keeperError',.5],['wallPass','oneTwo',5],['underlap','through',5],['diagonal','switch',5],['farPost','cross',4],['lowCross','cutback',6],['reversePass','through',4],['falseNine','tikiTaka',3],['counterPress','turnover',3],['secondBall','through',2],['soloRun','dribble',3],['recycledCross','cross',3],['cutInside','dribble',5],['lateCutback','cutback',5],['wideSwitch','switch',4],['layoffStrike','longShot',4],['channelRun','through',5],['pressBait','turnover',3],['nearPost','earlyCross',3],['deepCross','earlyCross',3],['backPostTapIn','cutback',4],['delayedCutback','oneTwo',4]];
function attackEvidenceWeight(family,c,options){
 const own=options.teams?.[c.team]||{},opp=options.teams?.[1-c.team]||{},p=own.passingProfile,observed=p&&p.sampleMatches>=3&&p.attemptsPer90>=150&&p.attemptsPer90<=950&&p.completion>=.55&&p.completion<=.98;let weight=1;
 if(observed){const possession=clamp((p.attemptsPer90-430)/200,-.6,.8),precision=clamp((p.completion-.82)*4,-.5,.5);if(['tikiTaka','oneTwo','wallPass','thirdMan','falseNine'].includes(family))weight*=1+possession*.28+precision*.22;if(['counter','counterPress','earlyCross','longShot'].includes(family))weight*=1-possession*.20;}
 const difference=clamp(((own.attack||75)-(opp.defense||75))/30,-.6,.6);if(['counter','turnover'].includes(family))weight*=1-difference*.22;if(['dribble','underlap'].includes(family))weight*=1+difference*.18;return clamp(weight,.55,1.65);
}
function expandAttacks(list,seed,options){const random=rngOf(seed^0x295f),seen=new Map();let lastPattern=null;for(const c of list){c.expanded=true;if(!['penalty','freeKick','corner'].includes(c.pattern)&&c.review!=='disallowed'){const weights=attackFamilies.map(f=>[...f.slice(0,2),f[2]*(f[0]==='tikiTaka'&&c.tactics.width>0?1.25:1)*attackEvidenceWeight(f[0],c,options)*(seen.has(f[0])?.035:1)*(lastPattern===f[1]?.25:1)]);let n=random()*weights.reduce((a,f)=>a+f[2],0),pick=weights.at(-1);for(const f of weights){n-=f[2];if(n<=0){pick=f;break;}}[c.family,c.pattern]=pick;seen.set(c.family,(seen.get(c.family)||0)+1);lastPattern=c.pattern;}else c.family=c.pattern==='corner'&&random()<.24?'corner':c.pattern;
 c.aerial=['farPost','recycledCross','shortCorner'].includes(c.family)||['cross','corner','overlapCross','earlyCross'].includes(c.pattern);if(c.family==='lowCross')c.aerial=false;
 c.defenceMode=['compact','balanced','highPress','wideTrap','manCover'][Math.floor(random()*5)];c.recipe={...c.recipe,defenceMode:c.defenceMode,tempo:Math.floor(random()*4),finish:Math.floor(random()*4)};c.recipe.key=[c.family,c.flank,c.defenceMode,c.recipe.lane,c.recipe.depth,c.recipe.width,c.recipe.support,c.recipe.rhythm,c.recipe.finish].join('|');
 if(c.aerial)c.finish=random()<.72?'header':'volley';else if(!['penalty','freeKick'].includes(c.pattern))c.finish=['placed','driven','curl',['through','counter','turnover','keeperError'].includes(c.pattern)?'chip':c.pattern==='longShot'?'curl':'driven'][c.recipe.finish];/* V316: one placed slot in four (was two); fast breaks may chip */
 if(c.expanded&&c.pattern==='through'&&random()<.12)c.finish='chip';
 c.presentationVersion='football-sequences-v88';c.celebrationStyle=['armsWide','fistPump','kneeSlide','leapPunch','pointToCrowd'][Math.floor(random()*5)];
 // A rebound finish consumes an existing goal in the fixed target, never adds a goal to it.
 if(c.result==='goal'&&!c.review&&!['penalty','freeKick','corner'].includes(c.pattern)&&random()<.20){c.followUpGoal=true;c.initialResult=random()<.76?'save':'post';c.followUpTarget=c.target;c.target=c.initialResult==='post'?(random()<.5?-3.65:3.65):(random()<.5?-1:1)*(1.3+random()*1.1);c.retain=false;c.finish='driven';c.saveStyle='fullStretch';c.followUpFinish=true;}
 }}
/* V316 finishing variety: 45% of goals were the same low side-foot "placed" finish. Every finish here has its own
 * ball flight and strike motion; results, scorers and minutes are unchanged (presentation-only choice). */
function finishFor(pattern,u,v){
 if(['cross','corner','overlapCross','earlyCross'].includes(pattern))return u<.3?'volley':'header';
 if(pattern==='freeKick')return'curl';
 if(pattern==='penalty')return'placed';
 if(pattern==='longShot')return u<.55?'curl':'driven';
 if(['counter','turnover','keeperError'].includes(pattern))return v<.24?'chip':u<.6?'driven':'placed';
 if(pattern==='through')return v<.24?'chip':u<.4?'driven':'placed';/* V298 */
 if(pattern==='cutback')return u<.42?'driven':u<.7?'placed':'curl';
 return u<.4?'placed':u<.7?'driven':'curl';
}
// Rebuild the presentation only after the original role-aware scorer has been cast.
function remixPresentation(c,seed,options,usedGoals){
 if((options.presentationRevision??99)<95||options.engineVersion==='classic'||['penalty','freeKick','corner'].includes(c.pattern)||c.review==='disallowed')return;
 if(c.scene){Object.defineProperty(c.scene,'again',{value:()=>remixPresentation(c,seed,options,usedGoals),enumerable:false});c.presentationVersion='live-football-v96';c.liveGeometry=(options.presentationRevision??99)>=96;return;}
 const random=rngOf(seed^Math.imul(c.minute+1,0x195f)^((options.presentationRevision??99)>=96?0x964273:0)),pool=attackFamilies.filter(f=>f[0]!==c.family&&f[1]!==c.pattern);let n=random()*pool.reduce((a,f)=>a+f[2]*attackEvidenceWeight(f[0],c,options),0),pick=pool.at(-1);
 for(const f of pool){n-=f[2]*attackEvidenceWeight(f[0],c,options);if(n<=0){pick=f;break;}}
 /* V317: two goals in one match never share the same build-up; only a repeat is re-drawn, other goals keep their pick */
 if(c.result==='goal'&&usedGoals?.has(pick[1])){const rest=pool.filter(f=>!usedGoals.has(f[1]));if(rest.length){let m=random()*rest.reduce((a,f)=>a+f[2]*attackEvidenceWeight(f[0],c,options),0);pick=rest.at(-1);for(const f of rest){m-=f[2]*attackEvidenceWeight(f[0],c,options);if(m<=0){pick=f;break;}}}}
 if(c.result==='goal')usedGoals?.add(pick[1]);
 [c.family,c.pattern]=pick;c.aerial=['cross','earlyCross','overlapCross'].includes(c.pattern)&&c.family!=='lowCross';c.finish=c.aerial?(random()<.72?'header':'volley'):finishFor(c.pattern,random(),random());/* V316: pattern-aware finish mix */
 c.defenceMode=['compact','balanced','highPress','wideTrap','manCover'][Math.floor(random()*5)];c.recipe={...c.recipe,lane:Math.floor(random()*5)-2,depth:Math.floor(random()*5)-2,width:.88+random()*.24,rhythm:Math.floor(random()*4),defenceMode:c.defenceMode};c.recipe.key=[c.family,c.flank,...Object.values(c.recipe)].join('|');c.presentationVersion='live-football-v96';c.liveGeometry=(options.presentationRevision??99)>=96;if(c.liveGeometry&&c.result==='goal'){const target=(random()<.5?-1:1)*(.65+random()*2.55);if(c.followUpGoal)c.followUpTarget=target;else c.target=target;}
}
function freezeGoalActor(c,ledger,lineups){
 if(c.result!=='goal'||c.review==='disallowed')return;const e=ledger?.find(e=>e.team===c.team&&e.minute===c.minute);if(!e||e.ownGoal||c.scene?.kind==='own')return;
 const active=c.lineups||lineups,slot=e.playerId!=null?active?.[c.team]?.players.findIndex(p=>String(p.id)===String(e.playerId)):e.actor%11;if(!(slot>=0&&slot<11))throw Error('Frozen goal scorer unavailable');
 const previous=Players.index(c,9),map=c.actorMap||Array.from({length:11},(_,i)=>i),other=map.indexOf(slot);if(other>=0)map[other]=previous;map[9]=slot;c.actorMap=map;c.finisher=slot;c.midActor=map[5];c.wideActor=map[7];c.namedGoalActor=c.team*11+slot;
}
function adjudicate(i){if(!i||i.actorTeam===i.victimTeam||i.gap>1.25||i.ballFirst)return'play_on';if(i.actorTeam===i.attackingTeam)return'attacking_foul';return Math.abs(i.x)>36&&Math.abs(i.z)<20.16?'penalty':'free_kick';}
function venueConfig(mode='home'){
 mode=['home','away','neutral'].includes(mode)?mode:'home';const host=mode==='neutral'?null:mode==='away'?1:0;
 return{mode,host,shares:host===null?[.5,.5]:host===0?[13608/14304,696/14304]:[696/14304,13608/14304]};
}
function bounceHeight(y,vy,t,e=.45){
 for(let i=0;i<8;i++){const hit=(vy+Math.sqrt(vy*vy+2*9.81*Math.max(0,y-BALL)))/9.81;if(t<=hit)return Math.max(BALL,y+vy*t-4.905*t*t);t-=hit;vy=(9.81*hit-vy)*e;y=BALL;if(vy<.12)return BALL;}return BALL;
}
const formations={attack:[[-42,0],[-7,-24],[-13,-8],[-13,8],[-7,24],[12,3],[15,-8],[23,-18],[25,10],[33,-1],[27,23]],defend:[[50,0],[34,-17],[34,-5.5],[34,5.5],[34,17],[24,-20],[24,-7],[24,7],[24,20],[13,-8],[13,8]]};
function leadTargets(c,t){
 if(c.scene)return sceneLead(c,t);
 const cross=['cross','corner','overlapCross','earlyCross'].includes(c.pattern),set=c.pattern==='freeKick'||c.pattern==='penalty';
 let mid=route([[0,13,3],[1.2,19,3],[3.8,27,5],[6.1,31,4]],t),wide=route([[0,22,-18],[1.8,29,-17],[3.8,36,-12],[6.1,40,-9]],t),striker=flowRoute([[0,31,-2],[2,35,-1],[3.8,40,.3],[6.1,43,1]],t);
 if(c.pattern==='oneTwo'){mid=route([[0,19,2],[1.5,24,0],[2.8,29,-1],[6.1,34,2]],t);wide=route([[0,26,-8],[2,30,-7],[3.8,36,-5],[6.1,39,-4]],t);striker=flowRoute([[0,30,4],[2,34,3],[3.8,40,1],[6.1,43,1]],t);}
 if(c.pattern==='switch'){mid=route([[0,18,17],[2,24,13],[6.1,31,9]],t);wide=route([[0,25,-24],[2,31,-22],[3.8,38,-13],[6.1,42,-9]],t);striker=flowRoute([[0,30,-3],[2,35,-1],[3.8,41,1],[6.1,44,1]],t);}
 if(c.pattern==='overlap'){wide=route([[0,24,21],[2,32,23],[3.8,40,16],[6.1,44,11]],t);striker=flowRoute([[0,30,7],[2,35,6],[3.8,41,3],[6.1,44,2]],t);}
 if(c.pattern==='counter'){mid=route([[0,3,-2],[1.2,10,-1],[3.8,24,2],[6.1,29,3]],t);wide=route([[0,19,11],[2,28,10],[3.8,36,7],[6.1,41,8]],t);striker=flowRoute([[0,28,-5],[2,34,-3],[3.8,41,-1],[6.1,44,-1]],t);}
 if(c.pattern==='counter'&&c.transitionProfile){const p=c.transitionProfile,x=p.kind==='finalThirdLoss'?3:p.x,z=p.kind==='finalThirdLoss'?-5:p.z,advanced=clamp(x+24,12,31),wing=clamp(x+17,0,26);
  mid=route([[0,x,z],[1.2,x+5,z*.9],[3.8,Math.min(35,x+19),z*.65],[6.1,Math.min(42,x+26),z*.5]],t);
  wide=route([[0,wing,z>0?-17:17],[1.8,wing+8,z>0?-14:14],[3.8,Math.min(42,wing+17),z>0?-8:8]],t);
  striker=flowRoute([[0,advanced,z*.18],[2,Math.min(40,advanced+9),z*.10],[3.8,Math.min(46,advanced+16),z*.04]],t);
 }
 if(c.pattern==='cutback'){wide=route([[0,29,20],[2,37,19],[3.8,44,13],[6.1,45,10]],t);striker=flowRoute([[0,34,6],[2,38,5],[3.8,43,3],[6.1,45,0]],t);}
 if(cross){wide=c.pattern==='corner'?point(52,33.5):route([[0,29,-23],[2.2,37,-22],[3.8,41,-16],[6.1,42,-11]],t);striker=flowRoute([[0,37,-6],[2,40,-3],[3.8,44,1],[6.1,45,2]],t);}
 if(c.pattern==='tikiTaka'){mid=route([[0,25,2],[1.4,28,1],[2.5,31,2],[3.8,34,3]],t);wide=route([[0,29,-5],[2.0,33,-4],[3.8,37,-3]],t);striker=flowRoute([[0,32,5],[2.4,36,4],[3.8,41,1]],t);}
 if(c.pattern==='thirdMan'){mid=route([[0,23,2],[1.5,27,3],[3.8,32,2]],t);wide=route([[0,28,-7],[2.0,32,-5],[3.8,37,-3]],t);striker=flowRoute([[0,32,5],[2.1,35,4],[3.8,41,1]],t);}
 if(c.pattern==='earlyCross'){mid=route([[0,22,4],[1.4,26,3],[3.8,32,2]],t);wide=route([[0,29,-25],[1.4,34,-24],[3.8,39,-20]],t);striker=flowRoute([[0,36,-5],[1.5,38,-2],[3.8,44,2]],t);}
 if(c.pattern==='longShot'){striker=flowRoute([[0,24,4],[2,26,3],[3.8,29,1]],t);}
 if(c.pattern==='dribble'){wide=route([[0,29,-20],[1.5,33,-18],[2.1,35,-15],[2.8,38,-17],[3.8,41,-12]],t);striker=flowRoute([[0,34,-7],[2.5,39,-8],[3.8,44,-5]],t);}
 if(['turnover','keeperError'].includes(c.pattern)){mid=route([[0,23,4],[1.2,26,3],[3.8,34,1]],t);wide=route([[0,30,-9],[2,35,-7],[3.8,40,-5]],t);striker=flowRoute([[0,36,5],[2.5,40,3],[3.8,44,1]],t);}
 if(set){const bx=c.pattern==='penalty'?41.5:31.5,bz=c.pattern==='penalty'?0:5;striker=route([[0,bx-5.2,bz-1.5],[1.55,bx-5.2,bz-1.5],[4.43,bx+1.6,bz+.45],[6.1,bx+1.6,bz+.45]],t);/* V317: one eased run-up through the ball (~3.3 m/s at contact, then a follow-through step); a key at contact used to stop him on the ball */mid=point(bx-10,12);wide=point(bx-6,-15);}
 if(c.expanded){const f=c.family;
 if(['wallPass','falseNine'].includes(f)){mid=route([[0,22,2],[1.6,27,-1],[3.8,33,1]],t);striker=flowRoute([[0,33,3],[1.0,30,2],[2,33,4],[3.8,42,1]],t);}
 if(['underlap','reversePass'].includes(f)){wide=route([[0,26,-23],[1.8,32,-19],[3.8,39,-13]],t);striker=route([[0,31,-3],[1.8,34,-5],[3.8,43,-2]],t);}
 if(['diagonal','farPost','recycledCross'].includes(f)){wide=route([[0,25,-23],[2,32,-23],[3.8,40,-18]],t);striker=route([[0,33,9],[1.5,36,8],[3.8,44,3]],t);}
 if(f==='lowCross'){wide=route([[0,29,-22],[2,37,-20],[3.8,46,-16]],t);striker=route([[0,34,5],[2,38,4],[3.8,44,.3]],t);}
 if(f==='soloRun'){striker=route([[0,28,-10],[1.4,32,-10],[2.1,35,-13],[2.8,38,-8],[3.8,43,-5]],t);}
 if(f==='cutInside'){mid=route([[0,22,8],[1.4,27,6],[3.8,33,7]],t);wide=route([[0,27,-24],[1.2,31,-21],[2.3,35,-15],[3.8,39,-9]],t);striker=route([[0,32,2],[1.4,34,-2],[2.5,37,-4],[3.8,42,-2]],t);}
 if(f==='backPostTapIn'){mid=route([[0,23,-4],[1.4,28,-6],[3.8,36,-8]],t);wide=route([[0,29,-23],[1.6,36,-23],[3.8,47,-13]],t);striker=route([[0,35,9],[1.4,38,9],[2.6,43,7],[3.8,48,3]],t);}
 if(f==='delayedCutback'){mid=route([[0,20,4],[1.4,26,2],[3.8,33,5]],t);wide=route([[0,28,-20],[1.4,35,-19],[3.8,46,-12]],t);striker=route([[0,32,7],[1.5,37,7],[2.5,38,3],[3.2,40,3],[3.8,42,-1]],t);}
 if(f==='lateCutback'){mid=route([[0,22,6],[1.5,28,8],[3.8,36,3]],t);wide=route([[0,31,25],[1.6,37,24],[2.8,44,18],[3.8,47,13]],t);striker=route([[0,29,-5],[1.4,31,-4],[2.4,35,-1],[3.8,42,3]],t);}
 if(f==='wideSwitch'){mid=route([[0,16,16],[1.3,22,14],[3.8,31,12]],t);wide=route([[0,27,-27],[2.0,32,-26],[3.8,41,-18]],t);striker=route([[0,31,7],[1.5,35,5],[3.8,44,1]],t);}
 if(f==='layoffStrike'){mid=route([[0,18,1],[1.4,24,-1],[3.8,28,2]],t);wide=route([[0,27,-9],[1.4,31,-8],[3.8,36,-11]],t);striker=route([[0,24,7],[1.6,27,4],[2.7,29,1],[3.8,30,-2]],t);}
 if(f==='channelRun'){wide=route([[0,25,-22],[1.4,31,-20],[3.8,39,-14]],t);striker=route([[0,29,10],[1.3,32,8],[2.4,38,5],[3.8,44,1]],t);}
 if(f==='pressBait'){mid=route([[0,10,4],[1.2,17,3],[3.8,28,2]],t);wide=route([[0,24,-15],[1.4,29,-14],[3.8,37,-8]],t);striker=route([[0,30,7],[1.8,35,5],[3.8,43,2]],t);}
 if(f==='nearPost'){wide=route([[0,27,-25],[1.6,33,-24],[3.8,41,-20]],t);striker=route([[0,36,-10],[1.3,39,-8],[3.8,46,-4]],t);}
 if(f==='deepCross'){wide=route([[0,20,-25],[1.6,27,-24],[3.8,34,-23]],t);striker=route([[0,35,8],[1.6,38,7],[3.8,45,3]],t);}
 if(f==='shortCorner'){wide=route([[0,52,33.5],[1.0,49,30],[3.8,44,22]],t);mid=route([[0,45,28],[1.4,46,27],[3.8,40,15]],t);striker=route([[0,38,5],[2,40,4],[3.8,44,1]],t);}
 }
 if(c.recipe&&!set&&c.pattern!=='corner'){const r=c.recipe;mid=point(mid.x+r.depth*.4,mid.z+r.lane*.8);wide=point(wide.x+r.depth*.6,wide.z*r.width+r.lane*.45);striker=point(striker.x+r.depth*.4,striker.z+r.lane*.3);}
 let guide;
 if(c.pattern==='corner')guide=t<1?wide:mix(wide,striker,smooth((t-1)/2.8));
 else if(set)guide=striker;
 else if(c.pattern==='switch')guide=t<.5?mid:t<2.1?mix(mid,wide,smooth((t-.5)/1.6)):t<2.45?wide:mix(wide,striker,smooth((t-2.45)/1.35));
 else if(c.pattern==='oneTwo'&&t>=1.5&&t<2.45)guide=t<1.92?mix(wide,mid,smooth((t-1.5)/.42)):mix(mid,wide,smooth((t-1.92)/.53));
 else guide=t<.55?mid:t<1.5?mix(mid,wide,smooth((t-.55)/.95)):t<2.45?wide:mix(wide,striker,smooth((t-2.45)/1.35));
 return{mid,wide,striker,guide,cross,set};
}
function initial(c,shape){const list=[];for(let team=0;team<2;team++)for(let i=0;i<11;i++){const att=team===c.team;let p=point(...formations[att?'attack':'defend'][i]);if(att){if(i===Players.index(c,5))p=shape.mid;if(i===Players.index(c,7))p=shape.wide;if(i===Players.index(c,9))p=shape.striker;if(c.pattern==='overlapCross'&&i===1)p=point(shape.wide.x,shape.wide.z-2);if(c.pattern==='overlapCross'&&i===Players.index(c,7))p=point(shape.wide.x-3,shape.wide.z+5);}if(c.pattern==='penalty'&&i>0&&!(att&&i===Players.index(c,9))){p.x=Math.min(p.x,35.3);if(Math.abs(p.z)<10)p.z=Math.sign(p.z||i%2-.5)*11;}const anchor=Players.anchor(c,team,i,att);if(anchor){p=anchor;if(att){if(i===Players.index(c,5))p=shape.mid;if(i===Players.index(c,7))p=shape.wide;if(i===Players.index(c,9))p=shape.striker;}}list.push({id:team*11+i,team,number:i+1,keeper:i===0,dismissed:!!c.dismissed?.includes(team*11+i),x:p.x,z:p.z,vx:0,vz:0,heading:att?Math.PI/2:-Math.PI/2,travel:(i*.17+team*.4),speed:0});}return list;}
function targets(c,t,players){
 const lead=leadTargets(c,Math.min(t,SHOT)),g=c.ai?AI.readBall(c,t,players,lead.guide):lead.guide,progress=clamp(g.x/45),out=[];let presser=-1,best=Infinity;
 // Time to engage, with turning cost and protection for the centre-back line.
 const pressCost=p=>{const d=distance(p,g),i=p.id%11,cb=['CB'].includes(c.lineups?.[p.team]?.players[i]?.slot?.role)||[2,3].includes(i),toward=Math.atan2(g.x-p.x,g.z-p.z),turn=Math.abs(angleDelta(p.heading,toward));return d/5.8+turn*.14+(cb&&g.x<35&&d>3?1.8:0);};
 for(const p of players)if(p.team!==c.team&&!p.keeper&&!p.dismissed){const cost=pressCost(p);if(cost<best){best=cost;presser=p.id;}}
 const previousPresser=players.find(p=>p.id===c.activePresser&&!p.dismissed);if(previousPresser&&pressCost(previousPresser)<best+.24)presser=previousPresser.id;c.activePresser=presser;
 const cover=players.filter(p=>p.team!==c.team&&!p.keeper&&!p.dismissed&&p.id!==presser&&![2,3].includes(p.id%11)).sort((a,b)=>distance(a,g)-distance(b,g))[0];c.coverDefender=cover?.id;if(c.ai){AI.refresh(c,t,players,g);presser=c.activePresser;}
 for(const p of players){const i=p.id%11,att=p.team===c.team;let q;
  if(att){const a=formations.attack[i],shift=(progress-.35)*15;q=point(a[0]+shift*(i<5?.55:1),a[1]+g.z*(i<5?.14:.22));if(i===Players.index(c,5))q=lead.mid;if(i===Players.index(c,7))q=lead.wide;if(i===Players.index(c,9))q=lead.striker;
   const ballSide=Math.sign(lead.wide.z)||1,forward=smooth((t-1.25)/2.5),isWide=['cross','earlyCross','overlap','overlapCross','cutback','switch','corner','dribble'].includes(c.pattern)||c.recipe?.support==='overlap';
   if(i===0)q=point(clamp(g.x-88,-49,-39),g.z*.065);
   if(i===2||i===3)q=point(g.x-29,(i===2?-8:8)+g.z*.22);
   if(i===1||i===4){const side=i===1?-1:1,overlap=side===ballSide&&isWide;q=point(g.x-(overlap?lerp(18,1,forward):20),side*(overlap?27:22)+g.z*.08);}
   if(c.pattern==='overlapCross'){if(i===1)q=point(lead.wide.x,lead.wide.z-2);if(i===Players.index(c,7))q=point(lead.wide.x-3,lead.wide.z+5);}
   if(i===6)q=point(g.x-10+forward*1.6,g.z*.45-ballSide*(7+c.tactics.width));
   if(i===8)q=point(lerp(g.x-5,Math.min(45,g.x+5+c.tactics.risk*2),forward),g.z*.18+ballSide*(7+c.tactics.width)*(1-forward*.65));
   if(c.recipe?.support==='thirdMan'&&i===8)q=point(Math.min(44,g.x+5*forward),g.z*.2+ballSide*3.7);
   if(c.recipe?.support==='underlap'&&i===6)q=point(g.x-4+forward*6,g.z*.5);
   if(c.expanded&&i===6&&['underlap','reversePass'].includes(c.family))q=point(g.x+forward*7,g.z*.5-2);if(c.expanded&&i===8&&['falseNine','diagonal'].includes(c.family))q=point(g.x+2+forward*5,6-forward*4);
   if(i===10)q=point(isWide?lerp(g.x+1,44,forward):g.x+3+forward*2,-ballSide*lerp(21,7,isWide?forward:forward*.4));

  }else{
   const compact=(1-clamp((g.x-28)/22)*.22)*(c.defenceMode==='compact'?.85:1),trap=c.review==='disallowed'&&c.reason==='offside'&&t<2.8,line=trap?34.5:clamp(g.x+(c.defenceMode==='compact'?11:c.defenceMode==='highPress'?6.5:9),c.defenceMode==='highPress'?28:32,45.5),side=g.z*.35;
   if(i===0)q=point(c.pattern==='penalty'?52.45:50.2,clamp(g.z*2.3/Math.max(5,52.5-g.x),-2.6,2.6));
   else if(i<=4)q=point(line,[-17,-5.5,5.5,17][i-1]*compact+side);
   else if(i<=8)q=point(line-8.7,[-20,-7,7,20][i-5]*compact+g.z*.42);
   else q=point(line-21,(i===Players.index(c,9)?-9:9)+g.z*.35);
   if([1,4].includes(i)&&!lead.set){const flank=i===1?-1:1;q.z=Math.sign(g.z)===flank?lerp(q.z,g.z*.85,.5):q.z*.80;}
   if(p.id===presser&&i!==0&&!lead.set&&!trap&&t<SHOT){
    const gap=distance(p,g),close=clamp((4-gap)/3),inside=clamp(g.z/9,-1,1);
    q=point(g.x+1.48-c.tactics.press*.42+close*.32,g.z-inside*(.38+.22*close));
   }
   // The second defender protects the passing lane instead of following the same carrier.
   if(i===6&&p.id!==presser&&!lead.set&&!trap)q=point(g.x+4.5,g.z*.58+Math.sign(g.z||1)*3.2);if(i===Players.index(c,7)&&p.id!==presser&&!lead.set&&!trap)q=point(g.x+1.5,g.z*.4-Math.sign(g.z||1)*5.5);
   if(i===2&&!lead.set&&!trap)q=point(line+1,lead.striker.z-2.6);
   // A covering centre back follows the striker while the remaining line stays compact.
   if(i===3&&!lead.set)q=point(Math.min(47,lead.striker.x+(trap?-2.8:1.8)),lead.striker.z+1.8);
   if(i>=1&&i<=4&&!lead.set&&!trap&&p.id!==presser){const id=c.marking?.[i],threat=id==null?null:players[id];if(threat){const blend=c.defenceMode==='manCover'?.58:[.24,.35,.48][c.recipe?.defence??1];q=point(lerp(q.x,Math.min(47,threat.x+1.6),blend),lerp(q.z,threat.z+Math.sign(g.z-threat.z)*.65,blend));}}
   if(c.contactFoul&&i===3&&t>1.1&&t<2.7)q=point(lead.striker.x+.2,lead.striker.z+.72);
   if(c.pattern==='freeKick'&&i>=5&&i<=8)q=point(40,5+(i-6.5)*.9);
   if(i===0&&t>SHOT){const reaction=c.result==='goal'?.18:.12,u=clamp((t-SHOT-reaction)/.52);q.z=lerp(q.z,c.pattern==='penalty'&&c.result==='goal'?-c.target*.72:c.target*.64,u);q.x=c.pattern==='penalty'?52.48-.34*u:c.result==='save'?49.9:50.4;/* V314 laws 14: on a penalty the keeper keeps a foot on (or level with) the goal line until the kick; the dive goes sideways along the line, as in the penalty studio, not 2 m off it */}
  }
  const roleTarget=Players.target(c,p,lead,g,t);if(roleTarget)q=roleTarget;
  if(c.pattern==='penalty'&&i>0&&!(att&&i===Players.index(c,9))&&t<SHOT+.08){q.x=Math.min(q.x,35.3);if(Math.abs(q.z)<10)q.z=Math.sign(q.z||i%2-.5)*11;}
  if(c.contactFoul&&!att&&i===3&&t>=2.65)q=point(p.x,p.z);
  if(t>IMPACT&&(['save','post'].includes(c.result)||c.followUpGoal)&&!p.keeper){
   const age=t-IMPACT,rx=(c.followUpGoal?c.initialResult:c.result)==='save'?49.9-3.8*(1-Math.exp(-2.5*age)):52.5-6.5*(1-Math.exp(-2.1*age)),rz=c.target+((c.followUpGoal?c.initialResult:c.result)==='post'?-1:1)*Math.sign(c.target||1)*((c.followUpGoal?c.initialResult:c.result)==='post'?1.7:3)*(1-Math.exp(-age*2));
   if(att&&[8,9].includes(i)||!att&&[2,3].includes(i))q=point(rx+(att?-1:1.1),rz+(i%2?-.75:.75));
  }
  if(c.defenceMode==='wideTrap'&&!att&&[1,4,6,7].includes(i)&&Math.abs(g.z)>12&&t<SHOT){q.z=lerp(q.z,g.z,.28);q.x=lerp(q.x,g.x+3,.18);}
  if(t>IMPACT&&c.result==='goal'&&!c.followUpGoal&&!p.keeper)q=point(p.x,p.z);
  if(c.ai)q=AI.target(c,p,q,g,t,players);q=coordinatedTarget(c,p,q,t,players);if(c.ai)q=AI.openTarget(c,p,q,t,players);q=deadBallTarget(c,p,q,t);out.push({x:clamp(q.x,-50.5,c.pattern==='penalty'&&!att&&i===0?52.48:52),z:clamp(q.z,-33.5,c.pattern==='corner'&&att&&i===Players.index(c,7)?35.5:33.5)});
 }
 return out;
}
function bake(c){
 // Keep the authored combination instead of replacing every family with the same
 // adaptive two-pass plan. Genuine possession losses retain the receiver-aware AI plan.
 possessionCache.delete(c);c.activePresser=-1;c.quickRelease=null;const lead=leadTargets(c,0),players=initial(c,lead),frames=[],end=BASE;
 if(c.proceduralBuildUp){if(c.scene&&!c.proceduralOpening)Object.defineProperty(c,'openingReady',{value:(state,owner)=>!!sceneSearch(c,state,owner,2),enumerable:false,configurable:true});c.proceduralOpening??=Possession.create(c,players,foot);if(c.proceduralOpening)Object.defineProperty(c,'proceduralOpening',{enumerable:false});if(c.proceduralOpening){players.forEach((p,i)=>Object.assign(p,c.proceduralOpening.endPlayers[i]));c.proceduralOwner=c.proceduralOpening.owner;}}
 if(c.scene)stageScene(c,players);
 else if(c.ai&&!['freeKick','penalty','corner'].includes(c.pattern)){if((!c.liveGeometry||!c.proceduralOpening)&&c.transitionProfile&&c.transitionProfile.kind!=='finalThirdLoss'){const profile=c.transitionProfile;for(const p of players){if(p.team===c.team||p.keeper||p.dismissed)continue;const role=c.ai.profiles[p.id].role;
 p.x=clamp(profile.x+(role==='CB'?22:['LB','RB'].includes(role)?12:['ST','LW','RW'].includes(role)?-7:3),-47,46);
 p.z=clamp(p.z*.72+profile.z*.28,-30,30);}}
 if(!c.proceduralBuildUp&&(['counter','turnover'].includes(c.pattern)||c.family==='counterPress')){const winner=players[c.team*11+(c.midActor??5)],kind=c.transitionProfile?.kind,loser=AI.lossActor(c,players.filter(p=>p.team!==c.team),winner);
 if(loser&&!loser.keeper&&kind!=='finalThirdLoss'){const pass=['passIntercept','badBackpass'].includes(kind);loser.x=winner.x+(pass?(kind==='badBackpass'?-6.5:6.5):1.0);loser.z=winner.z+(pass?4.0:1.1)*(Math.sign(winner.z)||1);}}const adaptive=AI.plan(c,players,c.ai.seed),authored=c.expanded&&!c.transitionOrigin&&!c.liveGeometry?buildPossessionPlan({...c,decisionPlan:null}):null;c.decisionPlan=AI.adaptPlan(c,players,authored?.length?authored:adaptive);c.decisionSource=authored?.length?'football-family-v88':c.liveGeometry?'live-geometry-v96':'adaptive-role-plan';}
 // Allow the camera to cut to an already formed dead-ball setup, never run a wall into place at superhuman speed.
 if(c.contactFoul){const p=players[(1-c.team)*11+3];p.x=lead.striker.x+.2;p.z=lead.striker.z+1.0;}
 if(c.pattern==='corner'){const setup=targets(c,0,players);players.forEach((p,i)=>{p.x=setup[i].x;p.z=setup[i].z;p.heading=Math.atan2(44-p.x,1-p.z);});}
 if(c.pattern==='freeKick'){freeKickWall(c);const setup=targets(c,0,players);players.forEach((p,i)=>{p.x=setup[i].x;p.z=setup[i].z;});}
 // A turnover highlight joins an attack already in motion. Starting this scene
 // from rest forced the preceding possession sequence to brake to a standstill.
 if(c.transitionStory&&c.transitionOrigin)for(const p of players){if(p.keeper||p.dismissed)continue;const losing=p.team!==c.team,actor=p.id===c.transitionOrigin.actor,winner=p.id===c.transitionOrigin.winner,speed=actor?3.7:winner?3.2:losing?2.65:2.4;const vector=losing?(c.transitionProfile?.losingDirection||{x:-1,z:0}):{x:.92,z:-Math.sign(c.transitionProfile?.z||1)*.25};p.vx=vector.x*speed;p.vz=vector.z*speed;p.speed=Math.hypot(p.vx,p.vz);p.heading=Math.atan2(p.vx,p.vz);}
 for(let tick=0;tick<=Math.ceil(end/DT);tick++){
  // The source clock keeps the shared strike contract; an inert setup interval is omitted from video.
  // Every actor holds identical state across that interval: no accelerated runs or position jumps.
  const t=tick*DT;if(c.quickRelease&&t>c.quickRelease.from&&t<c.quickRelease.to){frames.push(frames.at(-1).slice());continue;}if(tick===0&&c.proceduralOpening){const snapshot=new Float32Array(22*7);players.forEach((p,j)=>snapshot.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],j*7));frames.push(snapshot);continue;}if(tick%15===0){const threats=[9,7,8,10].map(i=>players[c.team*11+i]),available=new Set(threats.map(p=>p.id));c.marking={};for(const i of[2,3,1,4]){const d=players[(1-c.team)*11+i];let best=null,cost=Infinity;for(const id of available){const a=players[id],v=distance(d,a)+(c.priorMarking?.[i]===id?-2:0);if(v<cost){best=id;cost=v;}}if(best!==null){c.marking[i]=best;available.delete(best);}}c.priorMarking={...c.marking};}const qs=targets(c,t,players),old=players.map(p=>({...p}));if(c.ai&&!c.scene&&!c.quickRelease&&c.proceduralOpening&&!c.pre&&!c.review&&!c.contactFoul&&!c.followUpGoal&&t<SHOT-.40){const carrier=AI.readBall(c,t,players,lead.guide),id=c.team*11+Players.index(c,9),p=players[id];if(carrier.owner===id&&AI.finishingOpportunity?.(p,{x:52.5,z:0,width:7.32},players.filter(q=>q.team!==p.team&&!q.dismissed)).clear)c.quickRelease={readyAt:t,from:t+.12,to:SHOT-.22};}
  for(let j=0;j<22;j++){
   const p=players[j],o=old[j],q=qs[j];if(p.dismissed){p.speed=p.vx=p.vz=0;continue;}const desired=c.ai?AI.steer(c,o,q,t):{x:(q.x-o.x)*2.4,z:(q.z-o.z)*2.4};let dx=desired.x,dz=desired.z;
   // Short-range separation is applied to opponents and teammates alike.
   for(let k=0;k<22;k++)if(k!==j&&!old[k].dismissed){const b=old[k],x=o.x-b.x,z=o.z-b.z,d=Math.hypot(x,z);if(d<1.02&&d>.001){const force=(1.02-d)*5.5;dx+=x/d*force;dz+=z/d*force;}}
   const attr=c.ai?.profiles[j],energy=attr?AI.energy(c,j):1,vmax=attr?attr.pace*(.83+.17*energy):p.keeper?4.7:5.6+(j%4)*.37,mag=Math.hypot(dx,dz);if(mag>vmax){dx*=vmax/mag;dz*=vmax/mag;}
   const velocity=PlayerMotion.velocity(o,{x:dx,z:dz},attr,energy,DT);let ax=velocity.x-o.vx,az=velocity.z-o.vz;
   if(t>SHOT&&t<IMPACT&&p.team===c.team&&p.id%11===Players.index(c,9)){const sp=Math.hypot(o.vx,o.vz),dec=sp>.01?Math.min(1,3.6*DT/sp):1;ax=-o.vx*dec;az=-o.vz*dec;}/* V317: the shooter runs through his strike (~3.6 m/s^2, two or three steps); a 7/s decay stopped him dead on the ball */
   p.vx=o.vx+ax;p.vz=o.vz+az;const track=c.scene?.tracks?.[j];if(track&&t<=track.end+1e-6){const a=trackAt(track,t-DT),n=trackAt(track,t);p.vx=(n.x-a.x)/DT;p.vz=(n.z-a.z)/DT;o.x=n.x-p.vx*DT;o.z=n.z-p.vz*DT;}p.x=clamp(o.x+p.vx*DT,-51,c.pattern==='penalty'&&p.keeper&&p.team!==c.team?52.48:52);p.z=clamp(o.z+p.vz*DT,-33.7,c.pattern==='corner'&&p.team===c.team&&p.id%11===Players.index(c,7)?35.5:33.7);p.speed=Math.hypot(p.vx,p.vz);p.travel+=p.speed*DT;
   let aimed=false,facing=p.speed>.45?Math.atan2(p.vx,p.vz):Math.atan2(lead.guide.x-p.x,lead.guide.z-p.z);if(p.team===c.team){const contact=j%11===Players.index(c,9)?SHOT:j%11===Players.index(c,7)?2.45:.55;if([5,7,9].includes(j%11)&&!(c.scene&&(j%11!==Players.index(c,9)||c.scene.kind==='own'))&&t>contact-.35&&t<contact+.32){aimed=true;const aim=j%11===Players.index(c,9)?point(52.5,c.target):j%11===Players.index(c,7)?lead.striker:lead.wide;facing=Math.atan2(aim.x-p.x,aim.z-p.z);}}else if(p.keeper&&t>SHOT-.4)facing=-Math.PI/2;else if(p.team!==c.team&&j%11<=8&&p.id!==c.activePresser&&t<SHOT){const toBall=Math.atan2(lead.guide.x-p.x,lead.guide.z-p.z);facing=toBall;if(p.speed>.45){/* V314: a recovering defender only jockeys (faces the ball while backpedalling/side-stepping) at jockey speed. Running back at 4-7 m/s still facing the carrier played a shuffle/backpedal cycle that cannot cover the ground, so 2-3 tracking defenders slid across midfield without running. Above ~2.6 m/s, when the ball is behind the run direction, the body turns into the run (the head keeps looking at the ball). */const run=Math.atan2(p.vx,p.vz),off=Math.abs(angleDelta(run,toBall)),w=Math.max(0,Math.min(1,(p.speed-2.6)/1.1))*Math.max(0,Math.min(1,(off-.9)/.5));if(w>0)facing=toBall+angleDelta(toBall,run)*w;}}const plan=possessionPlan(c);if(plan)for(const [from,to,at]of plan){const actorId=(from<11?c.team*11:(1-c.team)*11)+from%11,receiverId=(to<11?c.team*11:(1-c.team)*11)+to%11;if(j===actorId&&Math.abs(t-at)<.3){const aim=old[receiverId];aimed=true;facing=Math.atan2(aim.x-p.x,aim.z-p.z);}}if(c.pattern==='penalty'&&p.team===c.team&&j%11===Players.index(c,9)&&t<SHOT)facing=Math.atan2(52.5-p.x,0-p.z);/* V314: the penalty taker stands square to the goal behind the ball and runs straight in; standing still he used to face the generic guide point, side-on (~90 deg) to the goal for 2-3 s */if(c.pattern==='corner'&&p.team===c.team&&j%11===Players.index(c,7)&&t<1.3)facing=Math.atan2(lead.striker.x-p.x,lead.striker.z-p.z);const turnLimit=p.keeper||aimed?Math.min(4.7,1.9+5/(p.speed+1)):3.2+4.1*smooth(1-p.speed/5);p.heading=o.heading+clamp(angleDelta(o.heading,facing),-turnLimit*DT,turnLimit*DT);if(!p.keeper&&!aimed&&p.speed>1.6){/* V314: the turn-rate limit let the body lag 40-90 deg behind an accelerating run, so 4-6 m/s players moved side-on and the renderer played a shuffle/backpedal that cannot cover the ground (off-ball players 'sliding'). At pace the trunk follows the run: max offset 90 deg at 1.6 m/s down to 26 deg from 3.4 m/s; the head (lookAngle) still tracks the ball. */const mv=Math.atan2(p.vx,p.vz),lim=Math.PI/2-(Math.PI/2-.45)*Math.min(1,(p.speed-1.6)/1.8),d=angleDelta(mv,p.heading);if(Math.abs(d)>lim)p.heading=mv+Math.sign(d)*lim;}
  }
  for(let pass=0;pass<3;pass++)for(let i=0;i<22;i++)for(let j=0;j<i;j++){const a=players[i],b=players[j];if(a.dismissed||b.dismissed)continue;const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz);if(d<.72){const nx=d>.0001?dx/d:Math.cos((i+j)*1.91),nz=d>.0001?dz/d:Math.sin((i+j)*1.91),push=(.72-d)*.5;a.x+=nx*push;a.z+=nz*push;b.x-=nx*push;b.z-=nz*push;}}
  const packed=new Float32Array(22*7);players.forEach((p,j)=>packed.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],j*7));frames.push(packed);
 }
 return frames;
}
// Authored shirt pull: the defender is in front, the trailing attacker grips
// his upper back, then overtakes as the defender loses balance backwards.
// The attacker's trajectory and every published shot/outcome remain unchanged.
function bakeShirtPull(c){
 if(!c.contactFoul)return;
 const actor=c.team*11+Players.index(c,9),victim=(1-c.team)*11+3,at=2.65,k=actor*7,v=victim*7;
 const grip=agentsAt(c.frames,at)[actor],anchor={x:grip.x+.62,z:grip.z+.38};let travel=0,previous=null;
 c.pullIncident={actor,victim,at,start:1.85,grip:2.35,release:2.98};
 c.frames.forEach((f,i)=>{const t=i*DT,q=smooth((t-at)/.60);f[v]=t<=at?f[k]+.62:anchor.x-.48*q;f[v+1]=t<=at?f[k+1]+.38:anchor.z;
  const dx=previous?(f[v]-previous.x)/DT:f[k+2],dz=previous?(f[v+1]-previous.z)/DT:f[k+3];travel+=Math.hypot(dx,dz)*DT;f[v+2]=dx;f[v+3]=dz;f[v+4]=Math.PI/2;f[v+5]=travel;f[v+6]=Math.hypot(dx,dz);previous={x:f[v],z:f[v+1]};
  const face=smooth((t-1.8)/.50)*(1-smooth((t-2.95)/.45));f[k+4]+=angleDelta(f[k+4],Math.PI/2)*face;
 });
}
function agentsAt(frames,t){
 const x=clamp(t/DT,0,frames.length-1),i=Math.min(frames.length-2,Math.floor(x)),q=x-i,a=frames[i],b=frames[i+1],out=[];
 for(let j=0;j<22;j++){const k=j*7;out.push({id:j,team:Math.floor(j/11),number:j%11+1,keeper:j%11===0,x:lerp(a[k],b[k],q),z:lerp(a[k+1],b[k+1],q),vx:lerp(a[k+2],b[k+2],q),vz:lerp(a[k+3],b[k+3],q),heading:a[k+4]+angleDelta(a[k+4],b[k+4])*q,travel:lerp(a[k+5],b[k+5],q),speed:lerp(a[k+6],b[k+6],q)});}return out;
}
/* V441: when a run changes from facing the ball to facing the way it goes, the baked heading turned by 60-130 degrees between
   two frames, about sixty times a match: players spun round like puppets. The drawn heading never turns faster than a player
   can (7.5 rad/s of match time) and starts the turn a little earlier; where the baked heading is already smooth nothing
   changes. The ball at a dribbler's foot turns with him. Presentation only: paths, kicks and results are untouched. */
const steadyTurns=new WeakMap(),TURN=7.5;
function steady(frames){let out=steadyTurns.get(frames);if(out)return out;const n=frames.length;out=new Float32Array(n*22);const h=new Float32Array(n),up=new Float32Array(n),low=new Float32Array(n),step=TURN*DT;
 for(let j=0;j<22;j++){const k=j*7+4;h[0]=frames[0][k];let quiet=true;for(let i=1;i<n;i++){const d=angleDelta(frames[i-1][k],frames[i][k]);if(Math.abs(d)>step)quiet=false;h[i]=h[i-1]+d;}
  if(!quiet){up[0]=low[0]=h[0];for(let i=1;i<n;i++){up[i]=Math.min(h[i],up[i-1]+step);low[i]=Math.max(h[i],low[i-1]-step);}for(let i=n-2;i>=0;i--){up[i]=Math.min(up[i],up[i+1]+step);low[i]=Math.max(low[i],low[i+1]-step);}}
  for(let i=0;i<n;i++){if(quiet){out[i*22+j]=0;continue;}let sum=0,w=0;for(let q=-4;q<=4;q++){const m=clamp(i+q,0,n-1),g=5-Math.abs(q);sum+=(up[m]+low[m])*.5*g;w+=g;}const near=Math.abs((up[i]+low[i])*.5-h[i]),mean=sum/w;out[i*22+j]=near<.004&&Math.abs(mean-h[i])<.03?0:mean-h[i];}}
 steadyTurns.set(frames,out);return out;}
function steadyHeadings(frames,t,players,b){if(!frames?.length)return;const v=steady(frames),x=clamp(t/DT,0,frames.length-1),i=Math.min(frames.length-2,Math.floor(x)),q=x-i;for(const p of players){const d=lerp(v[i*22+p.id],v[(i+1)*22+p.id],q);if(!d)continue;p.heading+=d;if(b?.ball&&b.owner===p.id){const c=Math.cos(d),s=Math.sin(d),dx=b.ball.x-p.x,dz=b.ball.z-p.z;b.ball={...b.ball,x:p.x+dx*c+dz*s,z:p.z-dx*s+dz*c};}}}
const visualTravel=new WeakMap();
/* V259 presentation step phase: cumulative steps with a speed-dependent step length (0.42+0.20 v m, 0.6-2.1 m), cached
   per frames like travel, so cadence is real (walk ~2, jog ~2.9, sprint ~3.9 steps/s) and rewind/export stay identical. */
const visualSteps=new WeakMap(),stepLength=(v,acc=0)=>Proportions.stride(v,acc)/* V262: shorter, quicker steps while accelerating or braking (same central 0.2 s window as p.accel); V441 measured law, shared with the drawn feet */;
const visualStill=new WeakMap();
function groundMotion(frames,t,id){let travel=visualTravel.get(frames);if(!travel){travel=[];frames.forEach((f,i)=>{const row=new Float32Array(22);for(let j=0;j<22;j++){const k=j*7;row[j]=i?travel[i-1][j]+Math.hypot(f[k]-frames[i-1][k],f[k+1]-frames[i-1][k+1]):f[k+5];}travel.push(row);});visualTravel.set(frames,travel);}
 let steps=visualSteps.get(frames);if(!steps){steps=[];frames.forEach((f,i)=>{const row=new Float64Array(22);for(let j=0;j<22;j++){const k=j*7;if(!i){row[j]=frames.stepBase?.[j]??f[k+5]/1.42;continue;}const d=Math.hypot(f[k]-frames[i-1][k],f[k+1]-frames[i-1][k+1]),W=12,i0=Math.max(0,i-W),i2=Math.min(frames.length-1,i+W),va=Math.hypot(frames[i2][k]-f[k],frames[i2][k+1]-f[k+1])/Math.max(DT,(i2-i)*DT),vb=Math.hypot(f[k]-frames[i0][k],f[k+1]-frames[i0][k+1])/Math.max(DT,(i-i0)*DT);row[j]=steps[i-1][j]+d/stepLength(d/DT,Math.max(-9,Math.min(9,(va-vb)/(W*DT))));}steps.push(row);});visualSteps.set(frames,steps);}/* V453 a stretch the film leaves out (quickRelease) is not a standstill: the pace is read on this side of it */let still=visualStill.get(frames);if(still===undefined){let i0=-1,i1=-1;for(let i=1;i<frames.length;i++){let same=true;for(let j=0;j<22&&same;j++)same=travel[i][j]===travel[i-1][j];if(same){if(i0<0)i0=i-1;i1=i;}else if(i0>=0)break;}still=i1-i0>2?[i0*DT,i1*DT]:null;visualStill.set(frames,still);}const mid=still?(still[0]+still[1])/2:0,end=(frames.length-1)*DT,from=Math.max(still&&t>mid?Math.min(still[1],t-.02):0,t-.08),to=Math.min(still&&t<=mid?Math.max(still[0],t+.02):end,t+.08),sample=at=>{const x=Math.max(0,Math.min(frames.length-1,at/DT)),i=Math.min(frames.length-2,Math.floor(x)),u=x-i,k=id*7;return{x:lerp(frames[i][k],frames[i+1][k],u),z:lerp(frames[i][k+1],frames[i+1][k+1],u)};},a=sample(from),b=sample(to),at=Math.max(0,Math.min(frames.length-1,t/DT)),i=Math.min(frames.length-2,Math.floor(at)),q=at-i;/* V258 presentation-only turn rate and acceleration, history-free from the same frames (rewind/export identical) *//* V441: the first and last 0.2 s have less than a full window; dividing by .2 there read as a hard start/stop */const d0=Math.max(DT,Math.min(.2,t)),d1=Math.max(DT,Math.min(.2,end-t)),s1=sample(t),s0=sample(Math.max(0,t-d0)),s2=sample(Math.min(end,t+d1)),head=t>DT,tail=end-t>DT,vb={x:(s1.x-s0.x)/d0,z:(s1.z-s0.z)/d0},va={x:(s2.x-s1.x)/d1,z:(s2.z-s1.z)/d1},v1x=(head?vb:va).x,v1z=(head?vb:va).z,v2x=(tail?va:vb).x,v2z=(tail?va:vb).z,sp1=Math.hypot(v1x,v1z),sp2=Math.hypot(v2x,v2z),span=(d0+d1)/2;let turnRate=0;if(sp1>.8&&sp2>.8){let d=Math.atan2(v2x,v2z)-Math.atan2(v1x,v1z);d=Math.atan2(Math.sin(d),Math.cos(d));turnRate=Math.max(-4,Math.min(4,d/span));}
 return{vx:(frames[i+1][id*7]-frames[i][id*7])/DT,vz:(frames[i+1][id*7+1]-frames[i][id*7+1])/DT,speed:Math.hypot(b.x-a.x,b.z-a.z)/Math.max(.001,to-from),travel:lerp(travel[i][id],travel[i+1][id],q),steps:lerp(steps[i][id],steps[i+1][id],q),turnRate,accel:Math.max(-9,Math.min(9,(sp2-sp1)/span))};}
/* V441: from the ball in the net to the celebration. The attack ran on for a second and a half as if nothing had happened and the
   scorer then set off from a standstill. He turns away at once now, his team-mates go after him, the others slow down and stop.
   Nothing after the goal is decided here: the frames before the ball crosses the line stay as they are. */
function afterGoal(c,dir,venue,scorerId,chase=null){const impact=c.goalImpact??IMPACT,from=Math.ceil((impact+.2)/DT),to=Math.round(BASE/DT);if(c.followUpGoal||c.resolution||to-from<20||to>=c.frames.length)return null;
 const gone=c.dismissed||[],start=agentsAt(c.frames,from*DT),slow=start.map(p=>({...p})),tracks=[];
 for(let k=from+1;k<=to;k++)tracks.push(slow.map(p=>{const s=Math.max(0,p.speed-(4.6-1.2*(p.id%3)/2)*DT),d=Math.hypot(p.vx,p.vz)||1,look=p.team===c.team?start[scorerId]:{x:52.5,z:0},want=Math.atan2(look.x-p.x,look.z-p.z),t=angleDelta(p.heading,want),rate=p.speed>2.2?0:1.5*(1-p.speed/2.2);p.vx*=s/d;p.vz*=s/d;p.speed=s;p.x+=p.vx*DT;p.z+=p.vz*DT;p.travel+=s*DT;p.heading+=Math.max(-rate*DT,Math.min(rate*DT,t));return{...p};}));
 if(chase!=null){const v0=(to-from)*DT/PLAYBACK_RATE,plan=Celebration.grab({players:start,team:c.team,scorerId,dismissed:gone,ball:ballAt(c,c.frames,to*DT).ball,seconds:v0+chase,notBefore:v0+.12});if(!plan)return null;const cast=new Set(plan.ids);
  for(let k=from+1;k<c.frames.length;k++){const row=c.frames[k];if(k<=to){for(const p of tracks[k-from-1])if(!p.keeper&&!gone.includes(p.id)&&!cast.has(p.id))row.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],p.id*7);for(const p of plan.sample((k-from)*DT/PLAYBACK_RATE))row.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],p.id*7);}else for(let i=0;i<22;i++)if(i%11&&!gone.includes(i)){row.set(c.frames[to].subarray(i*7,i*7+7),i*7);row[i*7+2]=row[i*7+3]=row[i*7+6]=0;}}
  visualTravel.delete(c.frames);visualSteps.delete(c.frames);steadyTurns.delete(c.frames);return{plan,v0};}
 const wheel=c.review||gone.includes(scorerId)?null:Celebration.wheel({players:start,stops:slow,team:c.team,dir,flank:c.flank,venue,scorerId,variant:c.celebrationVariant,dismissed:gone,seconds:(to-from)*DT/PLAYBACK_RATE,step:DT/PLAYBACK_RATE}),cast=new Set(wheel?.ids);
 for(let k=from+1;k<=to;k++){const row=c.frames[k];for(const p of tracks[k-from-1])if(!p.keeper&&!gone.includes(p.id)&&!cast.has(p.id))row.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],p.id*7);for(const p of wheel?.rows[Math.min(wheel.rows.length-1,k-from-1)]||[])row.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],p.id*7);}
 for(let k=to+1;k<c.frames.length;k++)for(let i=0;i<22;i++)if(i%11&&!gone.includes(i)){c.frames[k].set(c.frames[to].subarray(i*7,i*7+7),i*7);c.frames[k][i*7+2]=c.frames[k][i*7+3]=c.frames[k][i*7+6]=0;}
 visualTravel.delete(c.frames);visualSteps.delete(c.frames);steadyTurns.delete(c.frames);return wheel?{spot:wheel.target,cast:wheel.ids}:null;}
/* V448: a goal that still leaves the scorers behind in the last minutes: the celebration of the same length becomes the run with the ball
   out of the net (celebration.js grab). The clock of the film, the score, the scorer and the minutes do not move. */
function chaseBall(c,dir,venue,scorerId,untouched){const x=c.celebration,film=x.soloStart/CELEBRATION_RATE+(x.soloEnd-x.soloStart)+(x.runDuration-x.soloEnd)/CELEBRATION_RATE+(x.duration-x.runDuration)/PLAYBACK_RATE;c.grab=null;
 if(c.followUpGoal||c.resolution){const r=c.resolution,end=resolutionStart(c)+r.length,plan=Celebration.grab({players:resolutionPlayers(c,r.length),team:c.team,scorerId,dismissed:c.dismissed||[],ball:ballAt(c,c.frames,end).ball,seconds:film,notBefore:.1});if(plan)c.grab={plan,v0:0};return;}
 const now=c.frames.map(f=>f.slice());untouched.forEach((f,k)=>c.frames[k].set(f));const g=afterGoal(c,dir,venue,scorerId,film);if(g)c.grab=g;else{now.forEach((f,k)=>c.frames[k].set(f));visualTravel.delete(c.frames);visualSteps.delete(c.frames);steadyTurns.delete(c.frames);}}
function foot(p,t){return PlayerMotion.ballAtFoot(p);}
function flight(a,b,u,apex=0,curve=0){u=clamp(u);if(apex<=.25)u=1.12*u-.12*u*u;return{x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u)+curve*Math.sin(Math.PI*u),y:lerp(a.y,b.y,u)+4*apex*u*(1-u)};}
function detectInterception(c){if(c.scene||!c.physicalPlay||c.offsideIncident||c.lockedOutcome?.result==='goal')return;const passes=authoredPasses(c);for(const pass of passes){const [from,,start,end]=pass;if(from>=11)continue;for(let t=start+.12;t<end-.10;t+=.04){const ps=agentsAt(c.frames,t),b=ballAt(c,c.frames,t).ball;if(b.y>1.7)continue;const p=ps.find(p=>p.team!==c.team&&!p.keeper&&!c.dismissed?.includes(p.id)&&Math.hypot(p.x-b.x,p.z-b.z)<.48);if(p){c.interception={at:t,actor:p.id,ball:{...b},team:p.team};c.result='turnover';c.replay=false;return;}}}}
/* V446: the men behind a result, for the line under the scoreboard: shooter, keeper, blocker; second for a rebound shot */
function creditOf(c,lineups){const active=c.lineups||lineups;if(!active)return null;const name=id=>{const p=id==null?null:active[Math.floor(id/11)]?.players?.[id%11];return p?p.shortName||p.name||null:null;},keeper=name((1-c.team)*11),r=c.resolution;return{shooter:name(c.scene?.kind==='own'?c.scene.actor:c.team*11+Players.index(c,9)),keeper,blocker:name(c.physicalShot?.result==='block'?c.physicalShot.contact?.actor:null),second:r?.secondaryShot?{shooter:name(r.actor),keeper,blocker:name(r.secondaryShot.result==='block'?r.secondaryShot.contact?.actor:null)}:null};}
/* V446: nobody misses from an empty pitch. When no defender is within two metres of an open-play shot that does not go in,
   the man who can get there bends his run over the last seconds and arrives goal side of the shooter. His pace stays human,
   he crosses no pass and runs through nobody; the shot is then solved by the same physics with him there. */
function closeDown(c){c.closing=null;if(c.lockedOutcome?.result==='goal'||c.scene||c.review||c.contactFoul||c.pre||c.quickRelease||c.offsideIncident||['penalty','freeKick','corner'].includes(c.pattern))return;
 const f=c.frames,S=Math.round(SHOT/DT),shooter=c.team*11+Players.index(c,9),ps=agentsAt(f,SHOT),me=ps[shooter],ball=foot(me,SHOT),others=ps.filter(p=>p.team!==c.team&&!p.keeper&&!c.dismissed?.includes(p.id)).map(p=>({p,d:distance(p,ball)})).sort((a,b)=>a.d-b.d);if(!others.length||others[0].d<2.1)return;
 const gx=52.5-ball.x,gz=-ball.z,L=Math.hypot(gx,gz)||1,nx=gx/L,nz=gz/L,passes=authoredPasses(c),flight=[];for(const p of passes)for(let t=p[2]+.1;t<Math.min(p[3],SHOT)-.06;t+=.05){const b=ballAt(c,f,t).ball;if(b.y<1.9)flight.push([Math.round(t/DT),b.x,b.z]);}
 const ease=u=>{u=clamp(u);return u*u*(3-2*u);};
 for(const share of[1,.8,.6,.42])for(const{p,d}of others.slice(0,4)){const id=p.id,k=id*7,side=(p.x-ball.x)*-nz+(p.z-ball.z)*nx>=0?1:-1;
  for(const[ahead,beside]of[[1.35,.95*side],[1.0,1.25*side],[1.35,-.95*side],[.3,1.55*side]]){const dx=(clamp(ball.x+nx*ahead-nz*beside,-51,51.2)-p.x)*share,dz=(ball.z+nz*ahead+nx*beside-p.z)*share;if(share<1&&Math.hypot(p.x+dx-ball.x,p.z+dz-ball.z)>d-.8)continue;
   for(const span of[1.5,2.2,3.0,3.7]){const from=Math.max(2,S-Math.round(span/DT)),at=i=>{const q=ease((i-from)/(S-from));return[f[i][k]+dx*q,f[i][k+1]+dz*q];};let fine=true,prev=at(from);
    for(let i=from+3;i<=S&&fine;i+=3){const n=at(i),v=Math.hypot(n[0]-prev[0],n[1]-prev[1])/(3*DT);if(v>7.5)fine=false;for(let j=0;j<22&&fine;j++)if(j!==id&&!c.dismissed?.includes(j)&&Math.hypot(f[i][j*7]-n[0],f[i][j*7+1]-n[1])<.82&&Math.hypot(f[i][j*7]-f[i][k],f[i][j*7+1]-f[i][k+1])>=.82)fine=false;prev=n;}
    if(fine)for(const[i,x,z]of flight)if(i>=from){const n=at(i);if(Math.hypot(n[0]-x,n[1]-z)<.95){fine=false;break;}}
    if(!fine)continue;
    let travel=f[from][k+5],px=f[from][k],pz=f[from][k+1],ux=0,uz=0;for(let i=from+1;i<f.length;i++){let n;if(i<=S)n=at(i);else{/* after the shot he brakes where he is, turns with the ball and leaves room for everybody else */const u=Math.hypot(ux,uz),keep=u>.01?Math.max(0,u-4.6*DT)/u:0;ux*=keep;uz*=keep;for(let j=0;j<22;j++){if(j===id||c.dismissed?.includes(j))continue;const wx=px-f[i][j*7],wz=pz-f[i][j*7+1],w=Math.hypot(wx,wz);if(w<1.5&&w>.01){const push=(1.5-w)*34*DT;ux+=wx/w*push;uz+=wz/w*push;}}const cap=Math.hypot(ux,uz);if(cap>5.2){ux*=5.2/cap;uz*=5.2/cap;}n=[clamp(px+ux*DT,-51,51.8),clamp(pz+uz*DT,-33.7,33.7)];}
     const vx=(n[0]-px)/DT,vz=(n[1]-pz)/DT,v=Math.hypot(vx,vz),was=f[i][k+4],ball2=i<=S?me:ball,run=v>2.4?Math.atan2(vx,vz):Math.atan2(ball2.x-n[0],ball2.z-n[1]);if(i<=S){ux=vx;uz=vz;}travel+=v*DT;f[i][k]=n[0];f[i][k+1]=n[1];f[i][k+2]=vx;f[i][k+3]=vz;f[i][k+6]=v;f[i][k+5]=travel;f[i][k+4]=i<=S?was+angleDelta(was,run)*ease((i-from)/24):f[i-1][k+4]+clamp(angleDelta(f[i-1][k+4],run),-.09,.09);px=n[0];pz=n[1];}
    visualTravel.delete(f);visualSteps.delete(f);steadyTurns.delete(f);c.closing={id,from:from*DT};return;}}}}
const possessionCache=new WeakMap();
function possessionPlan(c){if(possessionCache.has(c))return possessionCache.get(c);const plan=buildPossessionPlan(c);possessionCache.set(c,plan);return plan;}
function secureForecastPasses(c){
 if(c.scene||c.lockedOutcome?.result!=='goal'||!c.decisionPlan)return;
 let lifted=0;
 for(const pass of c.decisionPlan){if(pass[0]>=11)continue;for(let t=pass[2]+.10;t<pass[3]-.08;t+=.04){const ps=agentsAt(c.frames,t),ball=ballAt(c,c.frames,t).ball;if(ball.y>1.8)continue;
  if(ps.some(p=>p.team!==c.team&&!p.keeper&&!c.dismissed?.includes(p.id)&&Math.hypot(p.x-ball.x,p.z-ball.z)<.66)){pass[4]=Math.max(pass[4]||0,2.4);lifted++;break;}
 }}c.protectedPassLifts=lifted;
}
function freeKickWall(c){
 if(c.wallIds)return c.wallIds;const team=1-c.team,roles=c.lineups?.[team]?.players;
 const rank=r=>['CM','AM','DM','ST','LW','RW','LM','RM','LB','RB','CB'].indexOf(r);
 const available=Array.from({length:10},(_,i)=>i+1).filter(i=>!c.dismissed?.includes(team*11+i));
 available.sort((a,b)=>roles?(rank(roles[a].slot.role)-rank(roles[b].slot.role)):Math.abs(a-6.5)-Math.abs(b-6.5));
 return c.wallIds=available.slice(0,4).map(i=>team*11+i);
}
// Canonical coordinates: attacking goal at +X, corner on +Z before flank transform.
function coordinatedTarget(c,p,q,t,players){
 const own=p.team===c.team,i=p.id%11,role=Players.role(c,p.team,i)||['GK','LB','CB','CB','RB','DM','CM','LW','AM','ST','RW'][i],cross=['cross','earlyCross','overlapCross','cutback'].includes(c.pattern);
 if(c.pattern==='corner'&&t<SHOT+.3){
  const taker=Players.index(c,7),finisher=Players.index(c,9),a=Array.from({length:10},(_,j)=>j+1).filter(j=>j!==taker&&!c.dismissed?.includes(c.team*11+j)),backs=a.filter(j=>['LB','RB','LWB','RWB','DM'].includes(Players.role(c,c.team,j)||['GK','LB','CB','CB','RB','DM','CM','LW','AM','ST','RW'][j])&&j!==finisher).slice(0,2),box=a.filter(j=>!backs.includes(j)).sort((a,b)=>Number(b===finisher)-Number(a===finisher)),run=smooth((t-.7)/3.1);
  const attack=j=>j===taker?point(51.95,34.12+1.25*(1-smooth(t/.8))):backs.includes(j)?point(19,backs.indexOf(j)?10:-10):j===finisher?leadTargets(c,t).striker:point(39.4+box.indexOf(j)*.65+run*2.6,[-6,7,-10,11,-2,3,15][box.indexOf(j)]??0);
  if(p.keeper)return own?point(-44,0):point(50.6,1.0);
  if(own)return attack(i);
  const defenders=Array.from({length:10},(_,j)=>j+1).filter(j=>!c.dismissed?.includes((1-c.team)*11+j)),markers=defenders.slice(0,box.length),m=markers.indexOf(i);
  if(m>=0){const mark=attack(box[m]),u=run;return point(Math.min(49,mark.x+1.05),mark.z+(m%2?.8:-.8)+Math.sin(u*Math.PI)*.25);}
  const spare=defenders.filter(j=>!markers.includes(j)).indexOf(i);return spare===0?point(48,2):spare===1?point(36,12):point(20+(spare-2)*3,-8+(spare-2)*12);
 }
 if(!cross||t>SHOT+.25||p.keeper)return q;
 const lead=leadTargets(c,Math.min(t,SHOT)),u=smooth((t-1.1)/2.6),actors=[Players.index(c,5),Players.index(c,7),Players.index(c,9)];
 if(own){if(actors.includes(i)||['CB','LB','RB','LWB','RWB','DM'].includes(role))return q;const candidates=Array.from({length:10},(_,j)=>j+1).filter(j=>!actors.includes(j)&&!['CB','LB','RB','LWB','RWB','DM'].includes(Players.role(c,c.team,j)||['GK','LB','CB','CB','RB','DM','CM','LW','AM','ST','RW'][j])),k=candidates.indexOf(i);if(k>=0){const z=[-6,7,12][k%3],x=40.5+k*.8;return point(lerp(q.x,x,u),lerp(q.z,z,u));}return q;}
 // Four backs protect the six-yard corridor; midfielders recover into the box.
 if(['CB','LB','RB','LWB','RWB'].includes(role)){const threat=lead.striker,near=Math.abs(q.z-threat.z)<9;return point(lerp(q.x,near?Math.min(48,threat.x+1.15):44,u*.6),lerp(q.z,near?threat.z+((i%2)?1.4:-1.4):q.z*.68,u*.65));}
 if(['DM','CM','AM','LW','RW','LM','RM'].includes(role))return point(lerp(q.x,38+(i%3)*1.6,u*.8),lerp(q.z,(i%5-2)*4,u*.75));return q;
}
function deadBallTarget(c,p,q,t){
 if(c.pattern!=='freeKick'||t>IMPACT+.15)return q;
 const ids=freeKickWall(c),i=ids.indexOf(p.id),bx=31.5,bz=5,len=Math.hypot(21,-5),nx=21/len,nz=-5/len;
 if(i>=0){const side=(i-(ids.length-1)/2)*.80;return point(bx+nx*9.65-nz*side,bz+nz*9.65+nx*side);}
 if(p.team!==c.team){const d=Math.hypot(q.x-bx,q.z-bz);if(d<9.4){const a=Math.atan2(q.z-bz,q.x-bx);q=point(bx+Math.cos(a)*9.4,bz+Math.sin(a)*9.4);}}
 if(p.team===c.team&&p.id%11!==Players.index(c,9))for(let j=0;j<ids.length;j++){const side=(j-(ids.length-1)/2)*.8,wx=bx+nx*9.65-nz*side,wz=bz+nz*9.65+nx*side,dx=q.x-wx,dz=q.z-wz,d=Math.hypot(dx,dz);if(d<1.25)q=point(wx+(d>.001?dx/d:-1)*1.25,wz+(d>.001?dz/d:0)*1.25);}
 return q;
}
function authoredPasses(c){
 const plan=possessionPlan(c);if(plan)return plan.filter((p,i)=>!(i===0&&c.transitionOrigin?.touch)).map(p=>p.slice());
 const idx=i=>Players.index(c,i);if(['freeKick','penalty'].includes(c.pattern))return[];
 if(c.pattern==='corner')return[[idx(7),idx(9),1,SHOT,3.2,'corner']];
 if(c.pattern==='oneTwo')return[[idx(5),idx(7),.55,1.5],[idx(7),idx(5),1.5,1.92],[idx(5),idx(7),1.92,2.45],[idx(7),idx(9),2.45,SHOT]];
 return[[idx(5),idx(7),c.pattern==='switch'?.5:.55,c.pattern==='switch'?2.1:1.5],[idx(7),idx(9),2.45,SHOT]];
}
function passSnapshot(c,pass){
 const [from,to,at,end,,exempt]=pass,ps=agentsAt(c.frames,at),team=from<11?c.team:1-c.team,receiver=ps[(to<11?c.team:1-c.team)*11+to%11],passer=ps[team*11+from%11],b=foot(passer,at),line=ps.filter(p=>p.team!==team&&!c.dismissed?.includes(p.id)).map(p=>p.x).sort((a,b)=>b-a)[1]??52.5,margin=receiver.x-Math.max(line,b.x);
 return {at,end,from:passer.id,receiverId:receiver.id,receiver:{x:receiver.x,z:receiver.z},ball:b,line,margin,offside:team===c.team&&receiver.team===team&&receiver.x>0&&margin>.15&&exempt!=='corner',exempt:exempt||null};
}
// Repair an offside delivery by changing the release, not by moving the
// opening's players backwards at the cut. No new scoring event is introduced.
function repairLiveDelivery(c){
 if(c.scene||!c.proceduralOpening||!c.decisionPlan?.length)return;
 if(c.liveGeometry){c.planRepair='preserve-live-route';return;}
 possessionCache.delete(c);const passes=authoredPasses(c);if(!passes.some(p=>passSnapshot(c,p).offside))return;
 const owner=c.proceduralOwner%11,finisher=c.finisher??9;if(owner===finisher){c.decisionPlan=[];possessionCache.delete(c);c.planRepair='carryToStrike';return;}
 for(let at=3.18;at>=.10;at-=.04){const pass=[owner,finisher,at,SHOT,.08];if(!passSnapshot(c,pass).offside){c.decisionPlan=[pass];possessionCache.delete(c);c.planRepair='legalEarlyRelease';return;}}
}
function adjudicatePasses(c){
 const passes=authoredPasses(c);if(!passes.length){c.passAudits=[];return;}
 // Before a protected goal, correct the run rather than change the published prediction.
 // A visibly offside non-scoring reception is instead stopped and shown with the flag.
 const final=passes.length-1,changed=new Set();
 for(let round=0;round<3;round++)for(let i=0;i<passes.length;i++){
  const a=passSnapshot(c,passes[i]);if(!a.offside||((c.result!=='goal'||c.dynamicResult)&&i===final))continue;
  if(c.review==='disallowed'&&c.reason==='offside'&&i===final)continue;
  if(c.proceduralOpening)(c.onsideCorrections??=[]).push({at:a.at,margin:a.margin,receiver:a.receiverId});const shift=a.margin+.48,slot=a.receiverId*7,fade=Math.max(1.4,shift/3.2);
  for(let j=0;j<c.frames.length;j++){const t=j*DT,weight=t<=a.at?1:1-smooth((t-a.at)/fade);c.frames[j][slot]-=shift*weight;}
  changed.add(a.receiverId);
 }
 for(const id of changed)for(let j=0;j<c.frames.length;j++){const slot=id*7,a=c.frames[Math.max(0,j-1)],b=c.frames[Math.min(c.frames.length-1,j+1)],den=j===0||j===c.frames.length-1?DT:2*DT,frame=c.frames[j];frame[slot+2]=(b[slot]-a[slot])/den;frame[slot+3]=(b[slot+1]-a[slot+1])/den;frame[slot+6]=Math.hypot(frame[slot+2],frame[slot+3]);}
 c.passAudits=passes.map(p=>passSnapshot(c,p));const illegal=c.passAudits.find(a=>a.offside);if(illegal&&c.scene)throw sceneFault('offside');
 if(illegal&&(c.result!=='goal'||c.dynamicResult)){if(c.dynamicResult){c.result='offside';c.replay=false;}c.offsideIncident={...illegal,stopAt:Math.max(illegal.at+.12,illegal.end-.06),restartTeam:1-c.team};}
}
function buildPossessionPlan(c){
 if(c.decisionPlan)return c.decisionPlan;let plan=null;
 const families={backPostTapIn:[[5,7,.3,1.3],[7,9,2.5,SHOT,.06]],delayedCutback:[[5,7,.3,1.25],[7,8,1.55,2.45,.1],[8,9,2.7,3.35,.05]],cutInside:[[5,7,.35,1.2],[7,9,2.55,SHOT,.08]],lateCutback:[[5,7,.35,1.25],[7,9,2.85,SHOT,.04]],wideSwitch:[[5,7,.3,2.05,3.4],[7,9,2.6,SHOT,.12]],layoffStrike:[[5,8,.35,1.25],[8,9,1.6,2.55,.08]],channelRun:[[5,8,.3,1.2],[8,9,2.3,SHOT,.12]],nearPost:[[5,7,.35,1.25],[7,9,2.0,SHOT,2.3]],deepCross:[[5,7,.3,1.1],[7,9,1.4,SHOT,3.6]],wallPass:[[5,9,.25,.9],[9,5,1.0,1.55],[5,7,1.7,2.45],[7,9,2.65,SHOT]],underlap:[[5,7,.3,1.1],[7,6,1.35,2.25],[6,9,2.55,SHOT]],diagonal:[[5,10,.35,1.55,.4],[10,8,1.7,2.55],[8,9,2.7,SHOT]],farPost:[[5,7,.4,1.3],[7,10,1.5,2.6,.2],[10,9,2.8,SHOT,2.8]],lowCross:[[5,7,.4,1.25],[7,1,1.5,2.6],[1,9,2.8,SHOT,.12]],reversePass:[[5,8,.4,1.3],[8,7,1.45,2.25],[7,9,2.6,SHOT]],falseNine:[[5,9,.3,1.1],[9,8,1.3,2.15],[8,9,2.55,SHOT]],counterPress:[[17,6,.35,.85],[6,8,1,1.85],[8,9,2.25,SHOT]],secondBall:[[5,8,.4,1.7,2.0],[8,9,2,SHOT,.2]],soloRun:[[5,9,.4,1.4]],shortCorner:[[7,5,.35,1],[5,7,1.3,2.3],[7,9,2.55,SHOT,2.5]],recycledCross:[[5,7,.25,.9],[7,5,1.05,1.65],[5,10,1.8,2.65],[10,9,2.85,SHOT,2.6]]};
 if(c.expanded&&families[c.family]){const bias=(c.recipe?.tempo??1)*.025-.04;return families[c.family].map(([from,to,start,end,arc])=>[from<11?Players.index(c,from):from,to<11?Players.index(c,to):to,start+bias,end===SHOT?SHOT:end+bias,arc??.1]);}
 if(c.pattern==='thirdMan')plan=[[5,8,.40,1.15,.08],[8,7,1.3,2.05,.08],[7,9,2.35,SHOT,.1]];
 else if(c.pattern==='earlyCross')plan=[[5,7,.40,1.2,.14],[7,9,1.55,SHOT,3.0]];
 else if(c.pattern==='tikiTaka')plan=[[5,7,.25,.82],[7,5,.92,1.4],[5,8,1.48,2.0],[8,7,2.08,2.55],[7,9,2.65,SHOT]];
 else if(c.pattern==='overlapCross')plan=[[5,7,.4,1.2],[7,1,1.4,2.25],[1,9,2.45,SHOT,2.8]];
 else if(c.pattern==='dribble')plan=[[5,7,.35,1.15],[7,9,2.95,SHOT]];
 else if(c.pattern==='longShot')plan=[[5,7,.45,1.35],[7,9,2.2,3.0]];
 else if(c.pattern==='turnover')plan=[[17,5,.45,.9],[5,7,1.05,1.75],[7,9,2.35,SHOT]];
 else if(c.pattern==='keeperError')plan=[[11,5,.4,1.1],[5,7,1.2,1.95],[7,9,2.45,SHOT]];
 else if(c.recipe&&!['penalty','freeKick','corner'].includes(c.pattern)){
  if(c.pattern==='oneTwo')plan=[[5,7,.55,1.5,.16],[7,5,1.5,1.92,.08],[5,7,1.92,2.45,.08],[7,9,2.45,SHOT]];
  else if(c.pattern==='switch')plan=[[5,7,.5,2.1,4.1],[7,9,2.45,SHOT]];
  else plan=[[5,7,.55,1.5,.16],[7,9,2.45,SHOT,c.pattern==='cross'?2.5:.1]];
 }
 if(plan){const bias=c.recipe?(c.recipe.rhythm-1.5)*.04:0;return plan.map(([from,to,start,end,arc])=>[from<11?Players.index(c,from):from,to<11?Players.index(c,to):to,start+bias,end===SHOT?SHOT:end+bias,arc]);}
 return plan;
}

/* V453 half of the long balls that come to a man with time are taken down with the chest and drop in front of his boot */
function chestOf(c,plan,frames){if(c.chests)return c.chests;const out=c.chests=new Map(),base=c.team*11,other=(1-c.team)*11,id=n=>n<11?base+n:other+n-11;if(!c.physicalPlay||!c.ai)return out;
 plan.forEach((p,i)=>{const next=plan[i+1];if(!(p[4]>2.2)||p[3]-p[2]<1.05||!next||next[0]!==p[1]||next[2]-p[3]<.62||p[1]%11===0||c.interception&&c.interception.at<=p[3]+.7)return;const a=agentsAt(frames,p[2])[id(p[0])],b=agentsAt(frames,p[3])[id(p[1])],s=Math.sin((c.minute||0)*3.1+i*7.7+p[1])*43758.5453;if(distance(a,b)>18&&s-Math.floor(s)<.55)out.set(i,b.id);});return out;}
const chestPoint=p=>({x:p.x+Math.sin(p.heading)*.27,y:1.32,z:p.z+Math.cos(p.heading)*.27});
function hopFlight(a,b,u,T,curve){u=clamp(u);const g=9.81,L=.80,ease=.60,share=L/(L+(1-L)*ease),tl=T*L,rest=T-tl,R=.11,t=u*T,e=t-tl,v1=(R-a.y)/tl+g*tl/2,v2=(b.y-R)/rest+g*rest/2,s=u<L?share*(1.10*(u/L)-.10*(u/L)**2):share+(1-share)*((u-L)/(1-L));return{x:a.x+(b.x-a.x)*s,z:a.z+(b.z-a.z)*s+curve*Math.sin(Math.PI*u),y:Math.max(R,e<0?a.y+v1*t-g*t*t/2:R+v2*e-g*e*e/2)};}
function playedPass(a,b,u,T,arc,curve){
 const p=Physics.pass(a,b,u,T,arc,curve);
 if(arc>.22||curve||T<=0||a.y>.25||b.y>.25||u<=0||u>=1)return p;
 const q=PlayerMotion.passProgress(u,T,distance(a,b));
 return {x:lerp(a.x,b.x,q),z:lerp(a.z,b.z,q),y:p.y};
}
function ballAt(c,frames,t){
 if(c.boundaryBall&&t>=c.boundaryBall.start)return{ball:Physics.at(c.boundaryBall.frames,t-c.boundaryBall.start),owner:null,kick:null};
 if(c.resolution&&t>resolutionStart(c))return resolutionBall(c,t-resolutionStart(c));if(c.interception&&t>=c.interception.at){const p=agentsAt(frames,Math.min(t,BASE))[c.interception.actor];return{ball:mix(c.interception.ball,foot(p,t),smooth((t-c.interception.at)/.25)),owner:t>=c.interception.at+.25?p.id:null,kick:null};}
 const passFlight=(a,b,u,arc=0,curve=0,duration=1)=>/* V450 a long ball that is taken on the ground comes down earlier and skips on */c.physicalPlay&&arc>2.2&&b.y<.36&&duration>1.05&&Math.hypot(b.x-a.x,b.z-a.z)>18?hopFlight(a,b,u,duration,curve):c.physicalPlay?playedPass(a,b,u,duration,arc,curve):flight(a,b,u,arc,curve);
 if(c.physicalShot&&t>=SHOT){const ball=Physics.at(c.physicalShot.frames,t-SHOT);if(c.retain&&t>IMPACT){const p=agentsAt(frames,Math.min(t,BASE))[(1-c.team)*11];return{ball:mix(ball,point(p.x-.42,p.z,1.08),smooth((t-IMPACT)/.4)),owner:t>IMPACT+.4?p.id:null,kick:null};}return{ball,owner:null,kick:{id:strikerId(c),at:SHOT}};}

 const outcome=c.followUpGoal?c.initialResult:c.result;const cache=new Map(),frame=time=>{if(!cache.has(time))cache.set(time,agentsAt(frames,time));return cache.get(time)},actors=frame(Math.min(t,BASE)),idx=c.team*11,at=(i,time)=>frame(time)[idx+Players.index(c,i)],isCross=['cross','corner','overlapCross','earlyCross'].includes(c.pattern),dead=['freeKick','penalty'].includes(c.pattern);
 let ball,owner=null,kick=null;
 const plan=possessionPlan(c),actor=(id,time)=>frame(time)[(id<11?idx:((1-c.team)*11))+id%11];
 if(plan&&plan.length===0&&c.proceduralOwner!=null&&t<SHOT){ball=foot(actors[c.proceduralOwner],t);owner=c.proceduralOwner;}
 else if(plan?.length&&t<SHOT){let held=plan[0][0],row=-1;const chest=chestOf(c,plan,frames);for(const [from,to,start,end,arc=0.1]of plan){row++;if(t<start){ball=foot(actor(held,t),t);if(chest.has(row-1)){const s=t-plan[row-1][3],a=chestPoint(actor(held,plan[row-1][3])),q=smooth(s/.55);if(s<.62)ball={x:lerp(a.x,ball.x,q),z:lerp(a.z,ball.z,q),y:Math.max(.11,a.y+.75*s-4.905*s*s)};}owner=actor(held,t).id;kick=c.transitionOrigin?.touch&&from>=11?null:{id:actor(from,start).id,at:start};break;}if(t<end){const receiver=actor(to,end),dest=arc>1&&end===SHOT&&['header','volley','halfVolley'].includes(c.finish)?point(receiver.x,receiver.z,c.finish==='volley'?.8:c.finish==='halfVolley'?.40:2.02):chest.has(row)?chestPoint(receiver):foot(receiver,end);const origin=foot(actor(from,start),start),span=end-start,u=(t-start)/span;
  ball=passFlight(origin,dest,u,arc,0,span);
  // Inswing toward the goal on wide deliveries, perpendicular to the pass.
  // Both the foot and head contact points stay locked.
  if(isCross&&arc>1&&end===SHOT&&span>.5){
   const dx=dest.x-origin.x,dz=dest.z-origin.z,d=Math.hypot(dx,dz);
   if(d>6){const bend=Math.sin(Math.PI*u)*Math.min(.95,.038*d,.52*span*span)*Math.sign(-dz)/d;
    ball.x-=dz*bend;ball.z+=dx*bend;}
  }kick=c.transitionOrigin?.touch&&from>=11?null:{id:actor(from,start).id,at:start};break;}held=to;}if(!ball){ball=foot(actor(held,t),t);owner=actor(held,t).id;kick={id:idx+Players.index(c,9),at:SHOT};}}
 else if(dead){ball=point(c.pattern==='penalty'?41.5:31.5,c.pattern==='penalty'?0:5);owner=idx+Players.index(c,9);kick={id:idx+Players.index(c,9),at:SHOT};}
 else if(c.pattern==='corner'){
  if(t<1){ball=point(52,33.5);owner=idx+Players.index(c,7);}else{const end=at(9,SHOT);ball=passFlight(point(52,33.5),point(end.x,end.z,c.finish==='volley'?.8:c.finish==='halfVolley'?.40:2.02),(t-1)/(SHOT-1),3.2);}kick={id:idx+Players.index(c,7),at:1};
 }else if(c.pattern==='switch'&&t<SHOT){if(t<.5){ball=foot(actors[idx+Players.index(c,5)]);owner=idx+Players.index(c,5);kick={id:idx+Players.index(c,5),at:.5};}else if(t<2.1){ball=passFlight(foot(at(5,.5)),foot(at(7,2.1)),(t-.5)/1.6,4.1,1.0);kick={id:idx+Players.index(c,5),at:.5};}else if(t<2.45){ball=foot(actors[idx+Players.index(c,7)]);owner=idx+Players.index(c,7);kick={id:idx+Players.index(c,7),at:2.45};}else{ball=passFlight(foot(at(7,2.45)),foot(at(9,SHOT)),(t-2.45)/(SHOT-2.45),.1);kick={id:idx+Players.index(c,7),at:2.45};}}
 else if(c.pattern==='oneTwo'&&t>=1.5&&t<2.45){if(t<1.92){ball=passFlight(foot(at(7,1.5)),foot(at(5,1.92)),(t-1.5)/.42,.08);kick={id:idx+Players.index(c,7),at:1.5};}else{ball=passFlight(foot(at(5,1.92)),foot(at(7,2.45)),(t-1.92)/.53,.08);kick={id:idx+Players.index(c,5),at:1.92};}}
 else if(t<.55){ball=foot(actors[idx+Players.index(c,5)],t);owner=idx+Players.index(c,5);kick={id:idx+Players.index(c,5),at:.55};}
 else if(t<1.5){ball=passFlight(foot(at(5,.55),.55),foot(at(7,1.5),1.5),(t-.55)/.95,c.pattern==='switch'?3.5:.16,c.pattern==='switch'?1.1:0);kick={id:idx+Players.index(c,5),at:.55};}
 else if(t<2.45){ball=foot(actors[idx+Players.index(c,7)],t);owner=idx+Players.index(c,7);kick={id:idx+Players.index(c,7),at:2.45};}
 else if(t<SHOT){const end=at(9,SHOT),target=isCross?point(end.x,end.z,c.finish==='volley'?.8:c.finish==='halfVolley'?.40:2.02):foot(end,SHOT);ball=passFlight(foot(at(7,2.45),2.45),target,(t-2.45)/(SHOT-2.45),isCross?2.5:.1,isCross?-1.15:c.pattern==='overlap'?.45:0);kick={id:idx+Players.index(c,7),at:2.45};}
 else ball=foot(at(9,SHOT),SHOT);
 const shooter=at(9,SHOT),start=dead?point(c.pattern==='penalty'?41.5:31.5,c.pattern==='penalty'?0:5):isCross?point(shooter.x,shooter.z,c.finish==='volley'?.8:c.finish==='halfVolley'?.40:2.02):foot(shooter,SHOT);
 const finishY=c.finish==='chip'?1.82:c.finish==='curl'?1.7:c.finish==='driven'?.32:isCross?1.1:.65;const target=outcome==='save'?point(49.9,c.target,1.0):point(outcome==='post'?52.5:52.82,c.target,finishY);
 if(t>=SHOT){ball=passFlight(start,target,(t-SHOT)/(IMPACT-SHOT),c.finish==='chip'?1.6:c.finish==='curl'?1.1:c.finish==='driven'?.08:.22,c.finish==='curl'?.7:0);kick={id:idx+Players.index(c,9),at:SHOT};owner=null;}
 if(t>IMPACT){const age=t-IMPACT;if(outcome==='goal'){const touch=.17;const x=age<touch?lerp(52.82,54.47,age/touch):54.47-.78*(1-Math.exp(-(age-touch)*4));ball=point(x,c.target,bounceHeight(target.y,-.5,age,.35));}
  else if(outcome==='save'&&c.retain){const keeper=actors[(1-c.team)*11];ball=mix(target,point(keeper.x-.42,keeper.z,1.08),smooth(age/.5));owner=age>=.5?keeper.id:null;}
  else if(outcome==='save'){ball=point(49.9-3.8*(1-Math.exp(-2.5*age)),c.target+Math.sign(c.target||1)*3*(1-Math.exp(-2.5*age)),bounceHeight(target.y,1,age));}
  else if(outcome==='post'){ball=point(52.5-6.5*(1-Math.exp(-2.1*age)),c.target-Math.sign(c.target)*1.7*(1-Math.exp(-age*2)),bounceHeight(target.y,1.4,age));}
  else{ball=point(52.82+5*(1-Math.exp(-2*age)),c.target,bounceHeight(target.y,.4,age));}}
 // Only in live possession. Keep the solver's exact contact before a kick
 // and after a reception, including the published replay's first frame.
 if(owner!=null&&!dead&&c.physicalPlay&&t<SHOT&&c.pattern!=='corner'&&!actors[owner].keeper){
  const carrier=actors[owner],motion=groundMotion(frames,t,owner);
  let since=t+(c.carriedIn===owner?1:0),until=(kick?.at??SHOT)-t;
  if(plan)for(const pass of plan){if(pass[3]<=t)since=Math.min(since,t-pass[3]);}
  else if(t>=1.5)since=t-(c.pattern==='switch'?2.1:1.5);
  const duel=PlayerMotion.contest(carrier,c.dismissed?.length?actors.filter(q=>!c.dismissed.includes(q.id)):actors);
  const weight=smooth(since/.20)*smooth(until/.24);
  ball=PlayerMotion.rollingTouch(carrier,ball,motion.steps,duel.pressure,motion.turnRate,weight,c.flank<0,duel.shield);
 }
 return{ball,kick,owner};
}
// Follow a rebound until somebody owns it or a real clearance crosses the touchline.
// Start an allocated rebound finish at the actual first deflection. A nearby
// teammate may collect and lay off; the chosen scorer has to run to the ball.
function bakeGoalRebound(c){
 const step=1/30,start=IMPACT+.02,players=agentsAt(c.frames,start),atBase=agentsAt(c.frames,BASE),initialBall=Physics.at(c.physicalShot.frames,start-SHOT),baseBall=Physics.at(c.physicalShot.frames,BASE-SHOT),shotPlayers=agentsAt(c.frames,SHOT),shotBall=foot(shotPlayers[c.team*11+Players.index(c,9)],SHOT),line=shotPlayers.filter(p=>p.team!==c.team).map(p=>p.x).sort((a,b)=>b-a)[1],eligible=atBase.filter(p=>p.team===c.team&&p.id%11!==0&&!c.dismissed?.includes(p.id)&&shotPlayers[p.id].x<=Math.max(shotBall.x,line)+.03),chosen=Number.isInteger(c.namedGoalActor)?c.namedGoalActor:eligible.slice().sort((a,b)=>distance(a,baseBall)-distance(b,baseBall))[0]?.id,recoverer=players[chosen],frames=[],balls=[],owners=[],touches=[],anchors=players.map(p=>({...p}));if(!recoverer||!eligible.some(p=>p.id===recoverer.id))throw Error('Unresolved rebound');anchors.ball={...initialBall};players.forEach(p=>p.dismissed=!!c.dismissed?.includes(p.id));
 let contact=null,contactBall=null,kickAt=null,kickBall=null,clearTarget=null,length=9,relay=null,relayAt=null,pass=null,lastBall=initialBall;
 const pack=(b,owner)=>{const a=new Float32Array(154);players.forEach((p,i)=>a.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],i*7));frames.push(a);balls.push({...b});owners.push(owner);};pack(initialBall,null);
 const drive=(id,q,old,dt,face)=>{const p=players[id],o=old[id];let vx=(q.x-o.x)*3,vz=(q.z-o.z)*3;for(const b of old){if(b.id===id||b.dismissed)continue;const d=distance(o,b);if(d<.93&&d>.001){vx+=(o.x-b.x)/d*(.93-d)*8;vz+=(o.z-b.z)/d*(.93-d)*8;}}const speed=Math.hypot(vx,vz),cap=Math.min(1,6.2/Math.max(.001,speed));vx*=cap;vz*=cap;const acc=Math.hypot(vx-o.vx,vz-o.vz),u=Math.min(1,9*dt/Math.max(.001,acc));p.vx=o.vx+(vx-o.vx)*u;p.vz=o.vz+(vz-o.vz)*u;p.x=clamp(o.x+p.vx*dt,-50.8,51.5);p.z=clamp(o.z+p.vz*dt,-33.2,33.2);p.speed=Math.hypot(p.vx,p.vz);p.travel=o.travel+distance(o,p);const aim=face||q,heading=Math.atan2(aim.x-p.x,aim.z-p.z);p.heading=o.heading+clamp(angleDelta(o.heading,heading),-4.7*dt,4.7*dt);};
 for(let tick=1;tick<=Math.ceil(length/step);tick++){
  const t=tick*step,old=players.map(p=>({...p})),loose=Physics.at(c.physicalShot.frames,start+t-SHOT);let b=loose,owner=null;
  if(contact===null){
   const arriving=pass?Physics.pass(pass.from,pass.to,clamp((t-pass.at)/pass.duration),pass.duration,.10):loose;
   if(t>2.65||Boundary.outside(arriving))throw Error('Unresolved rebound');
   if(relay===null||pass&&t-pass.at>.12){
    const first=Loose.firstTouch(players,arriving,p=>foot(p,start+t),p=>p.team!==c.team||eligible.some(a=>a.id===p.id));
    if(first&&first.team!==c.team)throw Error('Unresolved rebound');
    if(first&&relay===null){relay=first.id;relayAt=t;touches.push({actor:relay,at:t,kind:'control'});if(relay===recoverer.id){contact=t;contactBall={...loose};}}
   }
  }
  if(contact!==null){const age=t-contact;clearTarget??=point(52.82,c.followUpTarget,.48);drive(recoverer.id,point(old[recoverer.id].x+(kickAt===null?.55:0),old[recoverer.id].z),old,step,clearTarget);b=mix(contactBall,foot(recoverer,start+t),smooth(age/.20));owner=recoverer.id;
   if(kickAt===null&&t>3.3)throw Error('Unresolved rebound');
   if(kickAt===null&&age>=.26&&Math.abs(angleDelta(recoverer.heading,Math.atan2(clearTarget.x-recoverer.x,clearTarget.z-recoverer.z)))<.35){kickAt=t;kickBall=foot(recoverer,start+t);b={...kickBall};owner=null;length=t+.7+1.1;touches.push({actor:recoverer.id,at:t,kind:'shot'});}
   else if(kickAt!==null){b=flight(kickBall,clearTarget,(t-kickAt)/.7,.16);owner=null;}
  }else if(pass){drive(recoverer.id,point(pass.to.x-.44,pass.to.z),old,step,point(52.82,c.followUpTarget));const u=clamp((t-pass.at)/pass.duration);b=Physics.pass(pass.from,pass.to,u,pass.duration,.10);if(u>=1&&distance(foot(recoverer,start+t),b)<1.05){contact=t;contactBall={...b};owner=recoverer.id;touches.push({actor:recoverer.id,at:t,kind:'receive'});}}
  else if(relay!==null){const p=players[relay],side=Math.sign(p.z-recoverer.z)||1,release=point(p.x+.9,p.z+side*1.25),receiverAim=point(Math.min(48,p.x+2.1),p.z-side*2.0);drive(relay,release,old,step,recoverer);drive(recoverer.id,receiverAim,old,step,point(52.82,c.followUpTarget));b=mix(loose,foot(p,start+t),smooth((t-relayAt)/.16));owner=relay;
   if(t-relayAt>.18&&distance(p,recoverer)<7.5){const from=foot(p,start+t),to=foot(recoverer,start+t),duration=clamp(distance(from,to)/14,.24,.46);pass={at:t,from:{...from},to:{...to},duration,actor:relay,receiver:recoverer.id};touches.push({actor:relay,at:t,kind:'pass',receiver:recoverer.id});b={...from};owner=null;}
  }else drive(recoverer.id,point(loose.x-.25,loose.z),old,step,loose);
  const velocity={x:(b.x-lastBall.x)/step,z:(b.z-lastBall.z)/step},carrier=owner??recoverer.id,aims=Loose.targets(old,anchors,b,{team:c.team,actor:carrier,owned:owner!==null,out:false,velocity});Loose.step(players,aims,step,{actor:recoverer.id,protectedIds:relay!==null&&relay!==recoverer.id&&contact===null?[relay]:[],contested:owner!==null});lastBall={...b};pack(b,owner);
 }
 if(contact===null||kickAt===null)throw Error('Unresolved rebound');return{start,frames,balls,owners,touches,relay:pass,actor:recoverer.id,attack:true,keeper:false,contact,contactBall,kickAt,kickBall,clearTarget,length,initialBall,goal:true,flight:.7};
}
function resolutionStart(c){return c.resolution?.start??BASE;}

function bakeResolution(c){
 if(c.followUpGoal&&c.physicalPlay)return bakeGoalRebound(c);
 const start=IMPACT+.04,step=1/30,players=agentsAt(c.frames,start),initialBall=ballAt(c,c.frames,start).ball,defenders=players.filter(p=>p.team!==c.team);
 const shotPlayers=c.followUpGoal||c.physicalPlay?agentsAt(c.frames,SHOT):null,shotBall=shotPlayers?foot(shotPlayers[c.team*11+Players.index(c,9)],SHOT):null,offsideLine=shotPlayers?shotPlayers.filter(p=>p.team!==c.team).map(p=>p.x).sort((a,b)=>b-a)[1]:0;
 const candidates=c.physicalPlay&&!c.followUpGoal?players.filter(p=>!c.dismissed?.includes(p.id)&&(p.team!==c.team||!p.keeper&&shotPlayers[p.id].x<=Math.max(shotBall.x,offsideLine)+.03)):c.followUpGoal?players.filter(p=>p.team===c.team&&!c.dismissed?.includes(p.id)&&[8,9,10].includes(p.id%11)&&shotPlayers[p.id].x<=Math.max(shotBall.x,offsideLine)+.03):defenders.filter(p=>!p.keeper||c.result==='post'),frames=[];let recoverer=candidates.slice().sort((a,b)=>distance(a,initialBall)-distance(b,initialBall))[0];
 const anchors=players.map(p=>({...p}));anchors.ball={...initialBall};players.forEach(p=>p.dismissed=!!c.dismissed?.includes(p.id));let lastLive=initialBall;
 let contact=null,contactBall=null,kickAt=null,kickBall=null,length=12,clearTarget=null,recoveryPlan=null,receivedAt=null,flightTime=1.5;const balls=[],owners=[];
 const pack=(ball=initialBall,owner=null)=>{balls.push({...ball});owners.push(owner);const a=new Float32Array(154);players.forEach((p,i)=>a.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],i*7));frames.push(a);};pack();
 for(let tick=1;tick<=Math.ceil(length/step);tick++){
  const t=tick*step,loose=ballAt(c,c.frames,start+t).ball,old=players.map(p=>({...p}));
  if(contact===null){
   const first=Loose.firstTouch(candidates,loose,p=>foot(p,start+t));
   if(first)recoverer=first;
   else if(tick%5===0)recoverer=Loose.firstArrival(candidates,loose,{x:(loose.x-lastLive.x)/step,z:(loose.z-lastLive.z)/step})??recoverer;
  }
  if(contact===null&&distance(foot(recoverer,start+t),loose)<.80&&loose.y<.80){contact=t;contactBall={...loose};kickAt=contact+(!recoverer.keeper&&recoverer.team!==c.team?.20+(recoverer.id%3)*.025:.28);
   const crowded=players.some(p=>p.team!==recoverer.team&&!p.dismissed&&!p.keeper&&distance(p,loose)<2.1);
   const badAngle=loose.x>46&&Math.abs(loose.z)>Math.max(3.5,(52.5-loose.x)*1.25);
   if(!recoverer.keeper&&!c.followUpGoal&&(recoverer.team!==c.team||crowded||badAngle)){recoveryPlan=Recovery.choose(recoverer,players,recoverer.team===c.team?1:-1);clearTarget={...recoveryPlan.target};flightTime=recoveryPlan.flight||1.5;if(recoveryPlan.kind==='carry'){kickAt=contact+recoveryPlan.duration;length=kickAt+.15;}else length=kickAt+flightTime+.55;}
   else{clearTarget=c.physicalPlay&&recoverer.team===c.team?point(52.82,c.target*.65,.5):c.followUpGoal?point(52.82,c.followUpTarget,.48):point(Math.max(22,recoverer.x-14),Math.sign(recoverer.z||c.target||1)*35.2,.18);length=contact+(recoverer.keeper?1.0:kickAt-contact+(c.followUpGoal?.58:1.5)+(c.followUpGoal?1:.35));}}

  // The recovering player controls the ball; both teams keep reacting around him.
  let liveBall=contact===null?loose:recoverer.keeper?point(recoverer.x-.3,recoverer.z,1.05):recoveryPlan?.kind==='carry'||t<kickAt?foot(recoverer,start+t):flight(kickBall||foot(recoverer,start+t),clearTarget,(t-kickAt)/(c.followUpGoal?.58:flightTime),recoveryPlan?.arc??2.5),velocity={x:(liveBall.x-lastLive.x)/step,z:(liveBall.z-lastLive.z)/step};lastLive=liveBall;
  const aims=Loose.targets(old,anchors,liveBall,{team:c.team,actor:recoverer.id,owned:contact!==null&&(recoverer.keeper||t<kickAt),out:Boundary.outside(liveBall),velocity});
  {const p=recoverer,o=old[p.id],q=contact===null?point(loose.x-.25,loose.z):recoveryPlan?.kind==='carry'?recoveryPlan.target:point(p.x,p.z);let vx=(q.x-p.x)*3,vz=(q.z-p.z)*3;
   for(const b of old)if(b.id!==p.id&&!b.dismissed){const d=distance(p,b);if(d<1&&d>.001){vx+=(p.x-b.x)/d*(1-d)*7;vz+=(p.z-b.z)/d*(1-d)*7;}}
   const cap=p.keeper?4.7:6.2,mag=Math.hypot(vx,vz),f=Math.min(1,cap/Math.max(.001,mag));vx*=f;vz*=f;const ax=vx-o.vx,az=vz-o.vz,acc=Math.hypot(ax,az),g=Math.min(1,9*step/Math.max(.001,acc));p.vx=o.vx+ax*g;p.vz=o.vz+az*g;p.x+=p.vx*step;p.z+=p.vz*step;p.speed=Math.hypot(p.vx,p.vz);p.travel+=p.speed*step;
   const aim=contact!==null&&!p.keeper?clearTarget:loose,look=Math.atan2(aim.x-p.x,aim.z-p.z),facing=p.speed>3.1&&contact===null?Math.atan2(p.vx,p.vz):look;p.heading=o.heading+clamp(angleDelta(o.heading,facing),-4.7*step,4.7*step);
  }
  if(recoveryPlan?.receiver!=null)aims[recoveryPlan.receiver]={x:clearTarget.x,z:clearTarget.z};Loose.step(players,aims,step,{actor:recoverer.id});
  if(contact!==null&&!recoverer.keeper&&recoveryPlan?.kind!=='carry'&&kickBall===null&&t>=kickAt){kickAt=t;kickBall=foot(recoverer,start+t);length=kickAt+(c.followUpGoal?.58:flightTime)+(c.followUpGoal?1:.55);}
  let owner=contact!==null&&(recoverer.keeper||recoveryPlan?.kind==='carry'||t<kickAt)?recoverer.id:null;
  if(recoveryPlan?.kind==='carry')liveBall=mix(contactBall,foot(recoverer,start+t),smooth((t-contact)/.22));
  if(recoveryPlan?.receiver!=null&&t>=kickAt+flightTime){const receiver=players[recoveryPlan.receiver];if(receivedAt===null&&distance(foot(receiver,start+t),liveBall)<.9)receivedAt=t;if(receivedAt!==null){owner=receiver.id;liveBall=mix(clearTarget,foot(receiver,start+t),smooth((t-receivedAt)/.22));}}
  pack(liveBall,owner);
 }
 if(contact===null){const e=Error('Unresolved rebound');e.chance={minute:c.minute,pattern:c.pattern,result:c.result,followUp:c.followUpGoal,saveStyle:c.saveStyle,exit:c.physicalShot?.exit};throw e;}
 return{start,frames,balls:recoveryPlan?balls:undefined,owners:recoveryPlan?owners:undefined,recoveryPlan,receivedAt,actor:recoverer.id,attack:c.physicalPlay&&recoverer.team===c.team&&!recoveryPlan,keeper:recoverer.keeper,contact,contactBall,kickAt,kickBall,clearTarget,length,initialBall,goal:!!c.followUpGoal,flight:c.followUpGoal?.58:flightTime};
}
function resolutionPlayers(c,t){const r=c.resolution;if(r.tail&&t>=r.tail.start)return agentsAt(r.tail.frames,(t-r.tail.start)*.5);return agentsAt(r.frames,t*.5);}
/* V441 one run of frames across the save, block, post or miss: the players after it come from another record (30 a second, no turn rate, no
   steps), so bodies snapped upright and the legs restarted there. */
const aftermath=new WeakMap();
function afterFrames(c){const r=c.resolution;let j=aftermath.get(r);if(j)return j;const start=resolutionStart(c),back=Math.min(36,Math.floor(start/DT)),frames=[];for(let k=back;k>0;k--){const row=new Float32Array(154);for(const p of agentsAt(c.frames,start-k*DT))row.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],p.id*7);frames.push(row);}
 const long=r.tail?r.tail.start+r.tail.frames.length/30:r.frames.length/30,n=Math.max(2,Math.round(long/DT));for(let k=0;k<=n;k++){const row=new Float32Array(154);for(const p of resolutionPlayers(c,k*DT))row.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],p.id*7);frames.push(row);}
 j={frames,from:start-back*DT};aftermath.set(r,j);return j;}
function resolutionBall(c,t){
 const r=c.resolution,ps=resolutionPlayers(c,t),p=ps[r.actor];let ball,owner=null,kick=null;
 if(r.recoveryPlan&&r.balls){const x=clamp(t*30,0,r.balls.length-1),i=Math.min(r.balls.length-2,Math.floor(x)),u=x-i;return{ball:mix(r.balls[i],r.balls[i+1],u),owner:r.owners[Math.floor(x)],kick:r.recoveryPlan.kind!=='carry'&&t>=r.kickAt&&t<r.kickAt+r.flight?{id:r.actor,at:resolutionStart(c)+r.kickAt}:null};}
 if(r.tail&&t>=r.tail.start){const x=clamp((t-r.tail.start)*30,0,r.tail.balls.length-1),i=Math.min(r.tail.balls.length-2,Math.floor(x)),u=x-i;return{ball:mix(r.tail.balls[i],r.tail.balls[i+1],u),owner:t-r.tail.start>=r.tail.contact&&(r.tail.kickAt==null||t-r.tail.start<r.tail.kickAt)?r.tail.actor:null,kick:r.tail.kickAt!=null?{id:r.tail.actor,at:resolutionStart(c)+r.tail.start+r.tail.kickAt}:null};}
 if(r.balls&&t<r.kickAt){const x=clamp(t*30,0,r.balls.length-1),i=Math.min(r.balls.length-2,Math.floor(x)),u=x-i;return{ball:mix(r.balls[i],r.balls[i+1],u),owner:r.owners[Math.floor(x)],kick:r.relay&&t>=r.relay.at&&t<r.relay.at+r.relay.duration?{id:r.relay.actor,at:resolutionStart(c)+r.relay.at}:t>=r.contact?{id:r.actor,at:resolutionStart(c)+r.kickAt}:null};}
 if(r.secondaryShot&&t>=r.kickAt)return{ball:Physics.at(r.secondaryShot.frames,t-r.kickAt),owner:null,kick:{id:r.actor,at:resolutionStart(c)+r.kickAt}};
 if(t<r.contact){const age=resolutionStart(c)+t-IMPACT;ball=c.physicalShot?Physics.at(c.physicalShot.frames,resolutionStart(c)+t-SHOT):(c.followUpGoal?c.initialResult:c.result)==='post'?point(52.5-6.5*(1-Math.exp(-2.1*age)),c.target-Math.sign(c.target)*1.7*(1-Math.exp(-age*2)),bounceHeight(c.finish==='chip'?1.82:c.finish==='curl'?1.7:c.finish==='driven'?.32:['cross','corner','overlapCross','earlyCross'].includes(c.pattern)?1.1:.65,1.4,age)):point(49.9-3.8*(1-Math.exp(-2.5*age)),c.target+Math.sign(c.target||1)*3*(1-Math.exp(-2.5*age)),bounceHeight(1,1,age));}
 else if(r.keeper){ball=mix(r.contactBall,point(p.x-.42,p.z,1.08),smooth((t-r.contact)/.4));owner=r.actor;}
 else if(t<r.kickAt){ball=mix(r.contactBall,foot(p,BASE+t),smooth((t-r.contact)/(r.kickAt-r.contact)));owner=r.actor;kick={id:r.actor,at:resolutionStart(c)+r.kickAt};}
 else{const u=clamp((t-r.kickAt)/r.flight);ball=flight(r.kickBall,r.clearTarget,u,r.goal?.16:2.5);if(r.goal&&t>r.kickAt+r.flight){const age=t-r.kickAt-r.flight;ball=point(52.82+1.35*(1-Math.exp(-age*8)),r.clearTarget.z,bounceHeight(r.clearTarget.y,-.4,age,.3));}kick={id:r.actor,at:resolutionStart(c)+r.kickAt};}
 return{ball,owner,kick};
}
function completeLooseBall(c,r){
 const start=r.kickAt+.72,players=agentsAt(r.frames,start*.5),ballAt=t=>Physics.at(r.secondaryShot.frames,.72+t),first=ballAt(0),defenders=players.filter(p=>p.team!==c.team&&!c.dismissed?.includes(p.id)),actor=r.secondaryShot.result==='save'?(1-c.team)*11:defenders.slice().sort((a,b)=>distance(a,first)-distance(b,first))[0].id,keeper=actor%11===0,frames=[],balls=[];let contact=null,kickAt=null,kickBall=null,clearTarget=null,length=12,outAt=null,recoveryPlan=null;
 const anchors=players.map(p=>({...p}));anchors.ball={...first};players.forEach(p=>p.dismissed=!!c.dismissed?.includes(p.id));let lastLive=first;
 for(let tick=0;tick<=Math.ceil(length*30);tick++){const t=tick/30,p=players[actor],loose=ballAt(t);let b=loose;
  if(outAt===null&&(Math.abs(loose.x)>52.5+BALL||Math.abs(loose.z)>34+BALL)){outAt=t;length=t+.25;}
  if(contact===null&&outAt===null){const aim=point(loose.x-.35,loose.z),d=distance(p,aim),step=Math.min(d,6.2/30);if(d>.001){p.vx=(aim.x-p.x)/d*step*30;p.vz=(aim.z-p.z)/d*step*30;p.x+=p.vx/30;p.z+=p.vz/30;p.heading=Math.atan2(p.vx,p.vz);p.travel+=step;p.speed=step*30;}if(distance(p,loose)<(keeper?1.7:.65)&&loose.y<(keeper?2.3:.8)){contact=t;length=t+(keeper?.85:2.05);kickAt=keeper?null:t+.28;recoveryPlan=keeper?null:Recovery.choose(p,players,-1);clearTarget=recoveryPlan?.target||point(Math.max(20,p.x-15),p.z*.65,.12);if(recoveryPlan?.kind==='carry'){kickAt=null;length=t+1.65;}}}
  if(contact!==null){p.speed=0;p.vx=p.vz=0;b=mix(loose,keeper?point(p.x-.3,p.z,1.05):foot(p,BASE+start+t),smooth((t-contact)/.25));if(kickAt!=null&&t>=kickAt){if(!kickBall)kickBall={...b};b=flight(kickBall,clearTarget,(t-kickAt)/1.5,2.3);p.heading=Math.atan2(clearTarget.x-p.x,clearTarget.z-p.z);}}
  if(tick){const velocity={x:(b.x-lastLive.x)*30,z:(b.z-lastLive.z)*30},aims=Loose.targets(players,anchors,b,{team:c.team,actor,owned:contact!==null&&(keeper||t<kickAt),out:outAt!==null||Boundary.outside(b),velocity});Loose.step(players,aims,1/30,{actor});}lastLive={...b};
  const frame=new Float32Array(154);players.forEach((p,j)=>frame.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],j*7));frames.push(frame);balls.push(b);
 }
 if(contact===null&&outAt===null)throw Error('Secondary rebound unresolved');/* V453 the man who goes for it starts from the run he was in, he used to be at full pace the other way in one picture */{const was=agentsAt(r.frames,start*.5)[actor],row=frames[Math.min(2,frames.length-1)],n=actor*7,within=(outAt??contact)*.92;if(Shape&&within>.3){const seam=[];seam[actor]={x:0,z:0,vx:was.vx-row[n+2],vz:was.vz-row[n+3],within,heading:was.heading};Shape.carry(frames,seam,1/30);}}r.tail={start,frames,balls,actor,contact:outAt===null?contact:Infinity,kickAt,keeper:outAt===null&&keeper,out:outAt!==null,outAt,recoveryPlan};r.length=start+length;
}
function attachRebound(c){const r=c.resolution;if(!c.physicalPlay||!r.attack)return;const ps=resolutionPlayers(c,r.kickAt+.7),second=c.lockedOutcome?ForecastPhysics.rebound(c,r.kickBall,ps,r.actor):AI.rebound(c,r.kickBall,ps,r.actor);r.secondaryShot=second.physical;r.flight=.7;c.secondaryXg=second.xg;c.reboundAttempt=true;
 if(second.physical.result==='goal'){c.initialResult=c.followUpGoal?c.initialResult:c.result;c.result='goal';c.followUpGoal=true;c.followUpTarget=second.physical.contact.z;c.replay=true;r.goal=true;r.length=r.kickAt+.7+1.1;r.clearTarget=point(52.82,c.followUpTarget,.5);}
 else if(second.physical.result==='post'||second.physical.result==='save'||second.physical.result==='block')completeLooseBall(c,r);
 else r.length=r.kickAt+.7+1.1;
}
function resolutionState(c,t,replaying){if(c.offsideIncident||c.interception||replaying||t<=IMPACT||!['save','post','wide'].includes(c.result))return null;const r=c.resolution,done=t>=c.terminalAt;if(r?.secondaryShot){let stage=t<resolutionStart(c)+r.contact?'chase':t<resolutionStart(c)+r.kickAt?'control':t<resolutionStart(c)+r.kickAt+.7?'shot':'out',actor=r.actor;if(r.tail&&t>=resolutionStart(c)+r.tail.start){const age=t-resolutionStart(c)-r.tail.start;stage=r.tail.out&&age>=r.tail.outAt?'out':age<r.tail.contact?'chase':r.tail.keeper?'hold':r.tail.recoveryPlan?.kind==='carry'?'control':age<r.tail.kickAt?'control':age<r.tail.kickAt+1.5?'clearance':'out';actor=r.tail.actor;}return{ending:c.ending,done,actor,stage};}return{ending:c.ending,done,actor:r?.actor??(c.retain?(1-c.team)*11:null),stage:r&&t>resolutionStart(c)?(t-resolutionStart(c)<r.contact?'chase':r.keeper?'hold':r.recoveryPlan?.kind==='carry'?'control':t-resolutionStart(c)<r.kickAt?'control':t-resolutionStart(c)<r.kickAt+r.flight?'clearance':'out'):c.retain?'hold':c.result==='wide'?'out':'rebound'};}
function bakeOfficials(c){
 const frames=[],first=leadTargets(c,0).guide,ref=c.pattern==='freeKick'?{x:34.5,z:12.5,vx:0,vz:0,travel:0,heading:Math.PI/2}:c.pattern==='penalty'?{x:36.6,z:-5.2,vx:0,vz:0,travel:0,heading:Math.PI/2}:{x:first.x-6,z:first.z+(first.z>0?-8:8),vx:0,vz:0,travel:0,heading:Math.PI/2},/* V317: set pieces start the referee two steps from his spot */assist=[34,-13],assistantTravel=[0,0];
 /* V441: nobody runs through the referee and he through nobody: he sees every player's next third of a second and steps aside */
 const giveWay=(ps,push)=>{for(const p of ps){if(c.dismissed?.includes(p.id))continue;for(const[w,r,g]of[[0,2.2,3.2],[.35,2,4]]){const x=ref.x-p.x-(p.vx||0)*w+(ref.vx||0)*w*.5,z=ref.z-p.z-(p.vz||0)*w+(ref.vz||0)*w*.5,d=Math.hypot(x,z);if(d<r&&d>.01)push(x/d*(r-d)*g,z/d*(r-d)*g);}}},clear=ps=>{for(const p of ps){if(c.dismissed?.includes(p.id))continue;const x=ref.x-p.x,z=ref.z-p.z,d=Math.hypot(x,z);if(d<1.25&&d>.01){const k=Math.min(.085,1.25-d);ref.x+=x/d*k;ref.z+=z/d*k;}}};
 /* the live opening has its own running referee; he used to stand still until the attack began */
 const open=c.proceduralOpening?.frames;if(open?.length>1){const slow={x:open[0].ball.x,z:open[0].ball.z};let way=open[0].possession===c.team||open[0].owner!=null&&Math.floor(open[0].owner/11)===c.team?1:-1,wing=slow.z>0?-1:1;ref.x=clamp(slow.x-way*7,-44,44);ref.z=clamp(slow.z+wing*8,-24,24);
  for(let e=0;e<30;e++)giveWay(open[0].players,(x,z)=>{ref.x+=x*.05;ref.z+=z*.05;});c.openingRefs=open.slice(0,-1).map(q=>{const side=q.owner!=null?(Math.floor(q.owner/11)===c.team?1:-1):way;way+=(side-way)*.02;slow.x+=(q.ball.x-slow.x)*.05;slow.z+=(q.ball.z-slow.z)*.05;if(Math.abs(slow.z)>9)wing=slow.z>0?-1:1;let dx=(clamp(slow.x-way*7,-44,44)-ref.x)*1.5,dz=(clamp(slow.z+wing*8,-24,24)-ref.z)*1.5;
   giveWay(q.players,(x,z)=>{dx+=x;dz+=z;});const mag=Math.hypot(dx,dz),f=Math.min(1,(mag<.7?0:5.6)/Math.max(mag,.001),1);dx*=f;dz*=f;const ax=dx-ref.vx,az=dz-ref.vz,acc=Math.hypot(ax,az),k=Math.min(1,7*DT/Math.max(acc,.001));ref.vx+=ax*k;ref.vz+=az*k;const ox=ref.x,oz=ref.z;ref.x+=ref.vx*DT;ref.z+=ref.vz*DT;clear(q.players);ref.speed=Math.hypot(ref.vx,ref.vz);ref.travel+=Math.hypot(ref.x-ox,ref.z-oz);
   const look=Math.atan2(q.ball.x-ref.x,q.ball.z-ref.z),want=ref.speed>1.4?Math.atan2(ref.vx,ref.vz):look;ref.heading+=clamp(Math.atan2(Math.sin(want-ref.heading),Math.cos(want-ref.heading)),-.11,.11);
   const lines=[q.players.filter(p=>p.team!==c.team).map(p=>p.x).sort((a,b)=>b-a)[1],q.players.filter(p=>p.team===c.team).map(p=>p.x).sort((a,b)=>a-b)[1]],speeds=[];assist.forEach((v,i)=>{const goal=i?clamp(Math.min(lines[1],q.ball.x),-52.5,0):clamp(Math.max(lines[0],q.ball.x),0,52.5),step=clamp(goal-v,-6*DT,6*DT);assist[i]+=step;assistantTravel[i]+=Math.abs(step);speeds[i]=Math.abs(step)/DT;});
   return[{...ref},...assist.map((x,i)=>({x,z:i?-35.4:35.4,heading:i?0:Math.PI,speed:speeds[i],travel:assistantTravel[i]}))];});}
 /* after a save, a post or a block he keeps following the ball with the men who are really on the pitch then */
 const after=c.resolution?resolutionStart(c):Infinity,seen=t=>t>=after?resolutionPlayers(c,t-after):agentsAt(c.frames,t),drawn=t=>t>after?resolutionBall(c,t-after).ball:ballAt(c,c.frames,t).ball,total=Math.max(c.frames.length,c.resolution?Math.ceil((after+c.resolution.length)/DT)+1:0);let trail=null;
 /* a set-piece spot nobody runs across */
 const free=spot=>{const way=[[0,0],[1.4,1.2],[-1.4,1.4],[2.4,-1],[-2.2,2.6],[3,2.6]].map(([x,z])=>point(spot.x+x,spot.z+z*(Math.sign(spot.z)||1)));let best=way[0],room=-1;for(const q of way){let near=9;for(let t=0;t<SHOT+.5;t+=.1)for(const p of agentsAt(c.frames,t))if(!c.dismissed?.includes(p.id))near=Math.min(near,distance(p,q));if(near>1.5)return q;if(near>room){room=near;best=q;}}return best;};let setAt=null;
 const crowd=[];for(let tick=0;tick<total;tick++){
  const t=tick*DT,framePlayers=seen(t);crowd.push(framePlayers);const live=t>IMPACT+.2?drawn(t):null,g=live?(trail=trail?point(lerp(trail.x,live.x,.05),lerp(trail.z,live.z,.05)):{...leadTargets(c,SHOT).guide}):leadTargets(c,Math.min(t,SHOT)).guide,side=c.pattern==='cutback'?-1:Math.sign(-g.z||1),target=point(g.x-6,clamp(g.z+side*8,-24,24));let dx=(target.x-ref.x)*1.8,dz=(target.z-ref.z)*1.8;
  /* V317: penalty / free kick -- the referee walks to one spot (penalty: inside the box on the taker's left diagonal; free kick:
   * level with the wall, out of the shooting lane), then stands still side-on between taker and goal, head on the ball.
   * He used to chase a moving guide target and fidget/turn on the spot while the kick was taken. */
  const setSpot=['penalty','freeKick'].includes(c.pattern)&&t<SHOT+.45;
  if(setSpot){const bx=c.pattern==='penalty'?41.5:31.5,bz=c.pattern==='penalty'?0:5,spot=setAt??=free(c.pattern==='penalty'?point(bx-2.2,-3.4)/* V318: inside the box on the taker's left diagonal, ~2 m behind and ~3.5 m beside the spot (where referees actually stand), not out on the box line */:point(bx+5,bz+8.5)),ex=spot.x-ref.x,ez=spot.z-ref.z,e=Math.hypot(ex,ez);
   if(e>.35){const v=Math.min(2.6,e*1.6);ref.vx=ex/e*v;ref.vz=ez/e*v;ref.x+=ref.vx*DT;ref.z+=ref.vz*DT;ref.speed=v;ref.travel+=v*DT;ref.heading=Math.atan2(ex,ez);delete ref.sideOn;delete ref.lookAngle;delete ref.idle;}
   else{ref.vx=ref.vz=0;ref.speed=0;ref.x+=ex*.2;ref.z+=ez*.2;const tx=bx-5.2,tz=bz-1.5,ux=tx-ref.x,uz=tz-ref.z,wx=52.5-ref.x,wz=-ref.z,lu=Math.hypot(ux,uz)||1,lw=Math.hypot(wx,wz)||1;ref.heading=Math.atan2(ux/lu+wx/lw,uz/lu+wz/lw);let look=Math.atan2(bx-ref.x,bz-ref.z)-ref.heading;while(look>Math.PI)look-=2*Math.PI;while(look<-Math.PI)look+=2*Math.PI;ref.sideOn=true;ref.lookAngle=look;ref.idle=t;}
  }else{delete ref.sideOn;delete ref.lookAngle;delete ref.idle;
  giveWay(framePlayers,(x,z)=>{dx+=x;dz+=z;});
  const mag=Math.hypot(dx,dz),factor=Math.min(1,6/Math.max(mag,.001));dx*=factor;dz*=factor;const ax=dx-ref.vx,az=dz-ref.vz,acc=Math.hypot(ax,az),q=Math.min(1,8*DT/Math.max(acc,.001));ref.vx+=ax*q;ref.vz+=az*q;ref.x+=ref.vx*DT;ref.z+=ref.vz*DT;clear(framePlayers);ref.speed=Math.hypot(ref.vx,ref.vz);ref.travel+=ref.speed*DT;const want=ref.speed>.9?Math.atan2(ref.vx,ref.vz):Math.atan2(g.x-ref.x,g.z-ref.z);ref.heading+=clamp(Math.atan2(Math.sin(want-ref.heading),Math.cos(want-ref.heading)),-.13,.13);}
  const ball=drawn(t),lines=[framePlayers.filter(p=>p.team!==c.team).map(p=>p.x).sort((a,b)=>b-a)[1],framePlayers.filter(p=>p.team===c.team).map(p=>p.x).sort((a,b)=>a-b)[1]],speeds=[];assist.forEach((v,i)=>{const target=i?clamp(Math.min(lines[1],ball.x),-52.5,0):clamp(Math.max(lines[0],ball.x),0,52.5),step=clamp(target-v,-6*DT,6*DT);assist[i]+=step;assistantTravel[i]+=Math.abs(step);speeds[i]=Math.abs(step)/DT;});frames.push([{...ref},...assist.map((x,i)=>({x,z:i?-35.4:35.4,heading:i?0:Math.PI,speed:speeds[i],travel:assistantTravel[i]}))]);
 }
 sideStep(c,frames,crowd);return frames;
}
/* V446: a defender closing in at a sprint can still reach the referee: that crossing becomes one smooth side-step, planned from its start */
function sideStep(c,frames,crowd){
 const n=frames.length,NEAR=1.35,RAMP=54,ease=u=>{u=clamp(u);return u*u*(3-2*u);},ref=i=>frames[i][0],gap=(i,p,x=0,z=0)=>Math.hypot(ref(i).x+x-p.x,ref(i).z+z-p.z),there=p=>!c.dismissed?.includes(p.id);
 for(let pass=0;pass<8;pass++){let worst=null;for(let i=0;i<n;i++)for(const p of crowd[i])if(there(p)){const d=gap(i,p);if(d<1&&(!worst||d<worst.d))worst={i,id:p.id,d};}if(!worst)break;
  const of=i=>crowd[i].find(p=>p.id===worst.id);let a=worst.i,b=worst.i;while(a>0&&gap(a-1,of(a-1))<NEAR)a--;while(b<n-1&&gap(b+1,of(b+1))<NEAR)b++;
  const A=Math.max(0,a-RAMP),B=Math.min(n-1,b+RAMP),w=i=>i<a?ease((i-A)/Math.max(1,a-A)):i>b?ease((b+RAMP-i)/RAMP):1;let best=null;
  for(let q=0;q<16;q++)for(const m of[.6,1,1.4,1.9,2.4]){const x=Math.cos(q*Math.PI/8)*m,z=Math.sin(q*Math.PI/8)*m;let cost=m*.35;for(let i=A;i<=B&&(!best||cost<best.cost);i+=3){const f=w(i);for(const p of crowd[i])if(there(p)){const d=gap(i,p,x*f,z*f);if(d<NEAR)cost+=(NEAR-d)*(NEAR-d)*4;}}if(!best||cost<best.cost)best={cost,x,z};}
  let heading=ref(A).heading;const was=[];for(let i=A;i<=B;i++)was.push({x:ref(i).x,z:ref(i).z});for(let i=A;i<=B;i++){const f=w(i);ref(i).x+=best.x*f;ref(i).z+=best.z*f;}
  let travel=ref(A).travel,extra=0;for(let i=A+1;i<=B;i++){const o=ref(i),q=ref(i-1),u=was[i-A],v=was[i-A-1],step=Math.hypot(o.x-q.x,o.z-q.z);o.vx=(o.x-q.x)/DT;o.vz=(o.z-q.z)/DT;const old=Math.hypot(u.x-v.x,u.z-v.z);o.speed=step/DT;travel+=step;extra=travel-o.travel;o.travel=travel;if(o.speed>1.4&&step>old*.5&&Math.hypot(o.x-u.x,o.z-u.z)>.02){const want=Math.atan2(o.vx,o.vz);heading+=clamp(angleDelta(heading,want),-.09,.09);}else heading+=clamp(angleDelta(heading,o.heading),-.09,.09);o.heading=heading;}
  for(let i=B+1;i<n;i++){ref(i).travel+=extra;heading+=clamp(angleDelta(heading,ref(i).heading),-.09,.09);ref(i).heading=heading;}}
}
function officialAt(frames,t){const x=clamp(t/DT,0,frames.length-1),i=Math.min(frames.length-2,Math.floor(x)),q=x-i;return frames[i].map((p,j)=>({...p,x:lerp(p.x,frames[i+1][j].x,q),z:lerp(p.z,frames[i+1][j].z,q),travel:lerp(p.travel,frames[i+1][j].travel,q),speed:lerp(p.speed,frames[i+1][j].speed,q)}));}
function bakeRoll(c){const frames=[];let prev=ballAt(c,c.frames,0).ball,rx=0,rz=0;for(let i=0;i<c.frames.length;i++){const b=ballAt(c,c.frames,i*DT).ball;rx+=(b.z-prev.z)/BALL;rz-=(b.x-prev.x)/BALL;frames.push({x:rx,z:rz});prev=b;}return frames;}
function rollAt(c,t){if(c.boundaryBall&&t>=c.boundaryBall.start){const a=c.boundaryBall.exit,b=Physics.at(c.boundaryBall.frames,t-c.boundaryBall.start),r=rollAt(c,c.boundaryBall.start-.00001);return{x:r.x+(b.z-a.z)/BALL,z:r.z-(b.x-a.x)/BALL};}if(c.resolution&&t>resolutionStart(c)){const end=rollAt(c,resolutionStart(c)-.00001),b=resolutionBall(c,t-resolutionStart(c)).ball,a=c.resolution.initialBall;return{x:end.x+(b.z-a.z)/BALL,z:end.z-(b.x-a.x)/BALL};}const f=clamp(t/DT,0,c.rollFrames.length-1),i=Math.min(c.rollFrames.length-2,Math.floor(f)),q=f-i;return{x:lerp(c.rollFrames[i].x,c.rollFrames[i+1].x,q),z:lerp(c.rollFrames[i].z,c.rollFrames[i+1].z,q)};}
// Build both personal and shared replays from the same decisions and physics.
// A published goal may use a different valid finishing route, but is never
// represented by a score override or a trajectory that failed the kernel.
/* A rare scene is staged on the live opening. When this opening cannot carry it (nobody can get there in time, the lane
 * stays closed, the physics refuses), the chance is played as an ordinary attack: same team, minute and result. */
function bakePlay(c){
 if(c.scene){const {finisher,actorMap,midActor,wideActor}=c;c.scene.cast={finisher,actorMap:actorMap?.slice(),midActor,wideActor};}
 if(c.scene)try{return bakeTake(c);}catch(error){if(!['scene','forecast-physics'].includes(error.code)&&error.message!=='Unresolved rebound')throw error;(c.sceneNotes??=[]).push(c.scene.kind+': '+error.message);dropScene(c);}
 return bakeTake(c);
}
function bakeTake(c){
 c.physicalPlay=!!c.ai;
 if(c.physicalPlay&&!c.dynamicResult)c.lockedOutcome={result:c.result,review:c.review,initialResult:c.initialResult,followUpGoal:!!c.followUpGoal,target:c.target};
 for(let attempt=0;attempt<2;attempt++){
  if(attempt){
   c.replannedFollowUp=true;c.followUpGoal=false;c.initialResult=null;c.result='goal';c.target=c.followUpTarget??c.lockedOutcome.target;c.retain=false;c.resolution=null;c.reboundAttempt=false;c.blocked=false;c.physicalShot=null;c.goalImpact=null;
   c.ai.states=Array(22).fill(null);c.ai.lastTick=-Infinity;c.ai.frames=[];
  }
  try{
   c.frames=bake(c);if(c.ai)AI.prepareFinish(c,c.frames,agentsAt);if(c.scene)settleScene(c);
   if(c.lockedOutcome){repairLiveDelivery(c);adjudicatePasses(c);secureForecastPasses(c);closeDown(c);ForecastPhysics.resolve(c,c.frames,agentsAt,foot);}
   else{repairLiveDelivery(c);adjudicatePasses(c);if(c.dynamicResult){AI.resolve(c,c.frames,agentsAt,foot);if(c.offsideIncident){c.result='offside';c.replay=false;}}}
   detectInterception(c);c.playEnd=BASE;if(c.physicalShot?.exit&&!c.resolution?.recoveryPlan&&!c.followUpGoal)c.playEnd=Math.max(BASE,IMPACT+c.physicalShot.exit.time-c.physicalShot.impact+.25);
   if(['save','post'].includes(c.result)&&!c.physicalShot?.exit&&!c.retain&&!c.offsideIncident&&!c.interception){c.resolution=bakeResolution(c);attachRebound(c);}
   if(c.followUpGoal&&c.physicalShot?.exit){const e=Error('Allocated rebound cannot follow an out-of-play save');e.code='forecast-physics';throw e;}if(c.followUpGoal&&!c.resolution){c.resolution=bakeResolution(c);attachRebound(c);}
   if(c.resolution)c.playEnd=resolutionStart(c)+c.resolution.length;
   if(c.followUpGoal)c.goalImpact=resolutionStart(c)+c.resolution.kickAt+c.resolution.flight;
   if(c.result!=='goal'&&!c.offsideIncident&&!c.interception){c.boundaryBall=Boundary.bake(t=>ballAt(c,c.frames,t).ball,c.playEnd);if(c.boundaryBall&&c.physicalShot?.exit&&Math.abs(c.boundaryBall.start-(IMPACT+c.physicalShot.exit.time-c.physicalShot.impact))<.06)c.boundaryBall.kind=c.physicalShot.exit.kind;}
   if(c.physicsSearch)c.physicsSearch.replannedFollowUp=!!c.replannedFollowUp;
   shapeTeams(c);settlePace(c);keeperAfter(c);handOut(c);rollOpening(c);return;
  }catch(error){if(!attempt&&(error.code==='forecast-physics'||error.message==='Unresolved rebound')&&c.lockedOutcome?.result==='goal'&&c.followUpGoal)continue;throw error;}
 }
}
/* V453: every way of the whole attack - live opening, attack, what follows a save - is drawn again as one a footballer's legs can run
   (human-pace.js). Events stay where and when they are: who touches the ball, takes a duel or holds an offside line keeps his place then. */
function settlePace(c,until=null){
 if(!Pace||!c.ai)return;const r=until==null?c.resolution:null,open=c.proceduralOpening?.frames||[],O=Math.max(0,open.length-1),stop=until!=null?until:r?resolutionStart(c):c.result==='goal'?(c.goalImpact??IMPACT)+.7:(c.frames.length-1)*DT,q=c.quickRelease,rows=[],base=c.team*11,other=(1-c.team)*11,id=n=>n<11?base+n:other+n-11,after=!r?0:(r.tail?r.tail.start+(r.tail.frames.length-1)/30:(r.frames.length-1)/30);
 for(let k=0;k<O;k++)rows.push({open:k,t:(k-O)*DT});for(let k=0;k<c.frames.length&&k*DT<=stop+1e-6;k++){const t=k*DT;if(q&&t>q.from+1e-6&&t<q.to-1e-6)continue;rows.push({k,t});}if(r)for(let t=(Math.floor(stop/DT)+1)*DT;t<=stop+after;t+=DT)rows.push({after:t-stop,t});
 const n=rows.length,T=Array.from({length:22},()=>({x:new Float64Array(n),z:new Float64Array(n)})),hold=T.map(()=>new Float32Array(n).fill(1)),keep=(i,m,w)=>{if(i!=null&&i>=0&&i<22&&m>=0&&m<n)hold[i][m]=Math.max(hold[i][m],w);},FIX=1e5;let gapAt=-1;const owners=new Int8Array(n).fill(-1),near=T.map(()=>[]);
 for(let m=0;m<n;m++){const w=rows[m],ps=w.open!=null?open[w.open].players:w.after!=null?resolutionPlayers(c,w.after):agentsAt(c.frames,w.t);let b,own,o=null;if(w.open!=null){o=open[w.open];b=o.ball;own=o.owner;}else{const g=w.after!=null?resolutionBall(c,w.after):ballAt(c,c.frames,w.t);b=g.ball;own=g.owner;if(g.kick&&Math.abs(w.t-g.kick.at)<.05)keep(g.kick.id,m,FIX);}
  if(own!=null&&b.y<.6&&!o?.throwIn&&w.t<SHOT&&w.after==null)owners[m]=own;
  for(let i=0;i<22;i++){T[i].x[m]=ps[i].x;T[i].z[m]=ps[i].z;const d=Math.hypot(ps[i].x-b.x,ps[i].z-b.z);if(d<1.3&&b.y<2.6){keep(i,m,i===own?120:30);near[i].push([m,d]);}if(i%11===0&&Math.abs(w.t-IMPACT)<.22)keep(i,m,FIX);}
  if(o?.kick)keep(o.kick.id,m,FIX);if(o?.tackle){keep(o.tackle.actor,m,FIX);keep(o.tackle.victim,m,FIX);}
  if(q&&gapAt<0&&w.t>=q.to-1e-6&&w.t>0){gapAt=m;for(let i=0;i<22;i++)keep(i,m,FIX);}}
 const running=until==null&&!c.pre&&!c.contactFoul&&!c.offsideIncident&&!c.incident&&!c.pullIncident&&!['penalty','freeKick','corner'].includes(c.pattern);
 /* in every stretch beside the ball the closest moment is the one that counts */for(let i=0;i<22;i++){let best=null;for(let e=0;e<near[i].length;e++){const p=near[i][e];if(!best||p[1]<best[1])best=p;if(!near[i][e+1]||near[i][e+1][0]>p[0]+1){if(!running||owners[best[0]]<0||owners[best[0]]===i||!(i%11))keep(i,best[0],FIX);best=null;}}}
 const at=t=>{let m=0;while(m<n-1&&rows[m+1].t<=t+1e-9)m++;return m;},firm=(i,t,span=.05)=>{if(!Number.isFinite(t))return;for(let e=t-span;e<=t+span+1e-9;e+=DT)keep(i,at(e),FIX);};
 /* the moments a decision was read from: both ends of every pass, the shot, the men who hold the line, duels and fouls */
 const plan=(possessionPlan(c)||[]).map(p=>[id(p[0]),id(p[1]),p[2],p[3]]);for(const[a,b,s0,e0]of plan){firm(a,s0);firm(b,e0);const m=at(s0),foes=[];keep(b,m,FIX);for(let i=0;i<22;i++)if(Math.floor(i/11)!==Math.floor(a/11)&&!c.dismissed?.includes(i))foes.push(i);foes.sort((i,j)=>T[j].x[m]-T[i].x[m]);for(const i of foes.slice(0,3))keep(i,m,FIX);}
 {let a=-1,left=0;for(let m=0;m<n;m++)if(rows[m].open!=null&&open[rows[m].open].owner!=null){const o=open[rows[m].open].owner;if(a>=0&&o!==a&&Math.floor(o/11)===Math.floor(a/11)){const d=Math.floor(a/11)===c.team?1:-1,foes=[];keep(o,left,FIX);for(let i=0;i<22;i++)if(Math.floor(i/11)!==Math.floor(a/11))foes.push(i);foes.sort((i,j)=>(T[j].x[left]-T[i].x[left])*d);for(const i of foes.slice(0,3))keep(i,left,FIX);}a=o;left=m;}}
 const man=base+Players.index(c,9);firm(man,SHOT,.12);if(c.physicalShot?.contact?.actor!=null)firm(c.physicalShot.contact.actor,IMPACT,.12);if(c.interception)firm(c.interception.actor,c.interception.at,.1);if(c.transitionOrigin)for(const x of[c.transitionOrigin.actor,c.transitionOrigin.winner])firm(x,c.transitionOrigin.at,.15);if(c.contactFoul||c.offsideIncident||c.pullIncident||c.incident)for(let i=0;i<22;i++)for(let m=0;m<n;m++)if(rows[m].t>0)if(c.offsideIncident?Math.abs(rows[m].t-c.offsideIncident.at)<.06:c.contactFoul&&[c.contactFoul.actor,c.contactFoul.victim].includes(i)||c.incident&&[c.incident.actor,c.incident.victim].includes(i)||c.pullIncident&&[c.pullIncident.actor,c.pullIncident.victim].includes(i))keep(i,m,FIX);
 if(r){for(const[x,t]of[[r.actor,r.contact],[r.actor,r.kickAt],[r.relay?.actor,r.relay?.at],[r.relay?.receiver,r.relay&&r.relay.at+r.relay.duration],[r.recoveryPlan?.receiver,r.receivedAt],[r.tail?.actor,r.tail&&r.tail.start+(r.tail.contact??0)]])if(x!=null&&t!=null)firm(x,stop+t,.08);}
 for(const h of hold)for(const m of[0,1,n-1])h[m]=Math.max(h[m],m<2?40:1);if(until!=null)for(const h of hold)for(let m=n-5;m<n;m++)h[m]=FIX;
 const baseRuns=Pace.team(T,hold,DT,c.dismissed,6.5);
 const done=running?Pace.supportRuns(baseRuns,hold,DT,c.dismissed,{owners,attack:c.team,stop:at(SHOT-.1)}):baseRuns,X=(i,m)=>done[i].x[clamp(m,0,n-1)],Z=(i,m)=>done[i].z[clamp(m,0,n-1)];
 const put=(i,m,f,set)=>{const a=Math.max(0,m-1),b=Math.min(n-1,m+1),d=(rows[b].t-rows[a].t>0&&!(q&&(b===gapAt||a===gapAt-1&&m===gapAt)))?(b-a)*DT:(b-a)*DT,vx=(X(i,b)-X(i,a))/d,vz=(Z(i,b)-Z(i,a))/d,ox=(T[i].x[b]-T[i].x[a])/d,oz=(T[i].z[b]-T[i].z[a])/d,v=Math.hypot(vx,vz),o=Math.hypot(ox,oz),k=smooth((Math.min(v,o)-1.6)/1.6);set(X(i,m),Z(i,m),vx,vz,k?angleDelta(Math.atan2(ox,oz),Math.atan2(vx,vz))*k*(hold[i][m]>1e4?0:1):0,v);};
 for(let i=0;i<22;i++){if(!done[i].moved)continue;let dist=null,base0=0;for(let m=0;m<n;m++){const w=rows[m];if(m)dist+=Math.hypot(X(i,m)-X(i,m-1),Z(i,m)-Z(i,m-1));
   if(w.open!=null)put(i,m,0,(x,z,vx,vz,dh,v)=>{const p=open[w.open].players[i];if(m===0)base0=p.travel||0;p.x=x;p.z=z;p.vx=vx;p.vz=vz;p.speed=v;p.heading+=dh;p.travel=base0+dist;});
   else if(w.k!=null){put(i,m,0,(x,z,vx,vz,dh,v)=>{const f=c.frames[w.k],e=i*7;if(m===0)base0=f[e+5];f[e]=x;f[e+1]=z;f[e+2]=vx;f[e+3]=vz;f[e+4]+=dh;f[e+5]=base0+dist;f[e+6]=v;});const nx=rows[m+1];if(q&&nx&&nx.k!=null)for(let k=w.k+1;k<nx.k;k++)for(let e=i*7;e<i*7+7;e++)c.frames[k][e]=c.frames[w.k][e];}}
  if(r){const from=rows.findIndex(w=>w.after!=null);for(let m=from;m<Math.min(n,from+3);m++){const f=c.frames[Math.round(rows[m].t/DT)],e=i*7;if(f)put(i,m,0,(x,z,vx,vz,dh,v)=>{f[e]=x;f[e+1]=z;f[e+2]=vx;f[e+3]=vz;f[e+4]+=dh;f[e+6]=v;});}const grab=(list,t0)=>list.forEach((f,j)=>{const t=t0+j/30;if(t<0||t>after+1e-6)return;const u=from+(t-rows[from].after)/DT,a=Math.floor(u),g=u-a,cr=P=>{const p0=P(i,a-1),p1=P(i,a),p2=P(i,a+1),p3=P(i,a+2);return .5*(2*p1+(p2-p0)*g+(2*p0-5*p1+4*p2-p3)*g*g+(3*p1-p0-3*p2+p3)*g*g*g);},e=i*7,x=cr(X),z=cr(Z),m=clamp(Math.round(u),1,n-2),vx=(X(i,m+1)-X(i,m-1))/(2*DT),vz=(Z(i,m+1)-Z(i,m-1))/(2*DT);if(Math.hypot(x-f[e],z-f[e+1])<.002&&hold[i][m]>1e4)return;f[e]=x;f[e+1]=z;f[e+2]=vx;f[e+3]=vz;f[e+6]=Math.hypot(vx,vz);});grab(r.frames,0);if(r.tail)grab(r.tail.frames,r.tail.start);}
 }
 if(open.length){const f=c.frames[0];for(const list of[open.at(-1).players,c.proceduralOpening.endPlayers||[]])for(let i=0;i<22;i++){const p=list[i],e=i*7;if(!p||!done[i].moved)continue;p.x=f[e];p.z=f[e+1];p.vx=f[e+2];p.vz=f[e+3];p.heading=f[e+4];p.travel=f[e+5];p.speed=f[e+6];}}
 if(until==null&&c.result!=='goal'&&!c.offsideIncident){if(!r)Pace.runOut(c.frames,3,DT);else{const last=r.tail||r;Pace.runOut(last.frames,3,1/30);}}
 for(const cache of[visualTravel,visualSteps,visualStill,steadyTurns])for(const f of[c.frames,r?.frames,r?.tail?.frames])if(f)cache.delete(f);if(r)aftermath.delete(r);
}
/* V453 the save is not the end of his work: a goalkeeper who parried stood where he landed for the rest of the scene. He stays down as long as the
   picture shows him down, gets up and goes back to the place that closes the goal for wherever the ball is now, facing it. */
function keeperAfter(c){
 if(c.result!=='save'||c.retain||c.blocked||c.followUpGoal||!c.ai||c.offsideIncident||c.review)return;const r=c.resolution,gk=(1-c.team)*11;if(r&&(r.secondaryShot||r.keeper||r.actor===gk||r.recoveryPlan?.receiver===gk||[r.relay?.actor,r.relay?.receiver].includes(gk)||r.tail&&(r.tail.keeper||r.tail.actor===gk||r.tail.recoveryPlan?.receiver===gk)||(r.owners||[]).includes(gk)))return;
 const from=IMPACT+.12,start=r?resolutionStart(c):Infinity,last=r?start+(r.tail?r.tail.start+(r.tail.frames.length-1)/30:(r.frames.length-1)/30):(c.frames.length-1)*DT,way=[],e=gk*7,first=agentsAt(c.frames,from)[gk];let{x,z,vx,vz,heading:h,travel}=first;
 for(let t=from;t<=last+DT;t+=DT){const b=(t>start?resolutionBall(c,t-start):ballAt(c,c.frames,t)).ball,out=Math.abs(b.z)>34.1||b.x>52.6,u=t-IMPACT,gx=52.5-b.x,gz=-b.z,l=Math.hypot(gx,gz)||1,k=clamp(l*.13,1.1,5),down=1-smooth((u-1.30)/.35),tx=52.5-gx/l*k,tz=clamp(-gz/l*k*.95,-3.4,3.4);
  let ax=(tx-x)*5.5-vx*4.4,az=(tz-z)*5.5-vz*4.4;ax=ax*(1-down)-vx*6*down;az=az*(1-down)-vz*6*down;const a=Math.hypot(ax,az),lim=down>.5?9:5.5;if(a>lim){ax*=lim/a;az*=lim/a;}vx+=ax*DT;vz+=az*DT;const v=Math.hypot(vx,vz),top=out?1.5:4.6;if(v>top){const q=1-Math.min(1-top/v,6*DT/v);vx*=q;vz*=q;}
  x+=vx*DT;z+=vz*DT;travel+=Math.hypot(vx,vz)*DT;h+=clamp(angleDelta(h,Math.atan2(b.x-x,b.z-z)),-4.2*DT,4.2*DT)*(1-down);way.push([x,z,vx,vz,h,travel,Math.hypot(vx,vz)]);}
 const at=t=>{const q=clamp((t-from)/DT,0,way.length-1.001),i=Math.floor(q),g=q-i;return way[i].map((n,j)=>lerp(n,way[i+1][j],g));},put=(f,t)=>{if(t>=from)f.set?f.set(at(t),e):at(t).forEach((n,j)=>{f[e+j]=n;});};
 c.frames.forEach((f,k)=>put(f,k*DT));if(r){r.frames.forEach((f,k)=>put(f,start+k/30));r.tail?.frames.forEach((f,k)=>put(f,start+r.tail.start+k/30));aftermath.delete(r);}
 for(const cache of[visualTravel,visualSteps,visualStill,steadyTurns])for(const f of[c.frames,r?.frames,r?.tail?.frames])if(f)cache.delete(f);
}
/* V453 a ball he holds is not the end either: up from the grass, a few strides forward, a look for the free man and the long throw out to him while
   his side pours forward and the attackers run back. The picture leaves with the ball on its way: result, minute and names are as decided. */
const HAND={up:.55,at:1.95,wind:.62,length:2.65};
function handOut(c){
 if(!c.retain||c.result!=='save'||c.resolution||c.boundaryBall||c.offsideIncident||c.interception||c.review||c.scene||!c.ai||!c.physicalShot)return;const start=BASE-.10,gk=(1-c.team)*11,step=1/30,ps=agentsAt(c.frames,start).map(p=>({...p})),k=ps[gk],off=i=>!!c.dismissed?.includes(i),frames=[],balls=[],owners=[],b0=ballAt(c,c.frames,start).ball;
 const near=(p,t)=>Math.min(9,...ps.filter(q=>q.team===t&&!off(q.id)).map(q=>distance(p,q))),to=ps.filter(p=>p.team!==c.team&&!p.keeper&&!off(p.id)).map(p=>({p,d:Math.hypot(p.x-7-k.x,p.z*1.2-k.z)})).filter(q=>q.d>12&&q.d<34).sort((a,b)=>(near(b.p,c.team)*1.2-Math.abs(b.d-20)*.25+Math.abs(b.p.z)*.08)-(near(a.p,c.team)*1.2-Math.abs(a.d-20)*.25+Math.abs(a.p.z)*.08))[0]?.p;if(!to)return;
 const home=ps.map(p=>({x:p.x,z:p.z})),aim=ps.map(p=>p.keeper?null:p.team===c.team?{x:p.x-9-(p.x-20)*.16,z:p.z*.92}:{x:p.x-8-(p===to?1.5:0),z:clamp(p.z*1.22+(p===to?Math.sign(p.z||1)*2.5:0),-32,32)}),run={x:Math.min(k.x,44.5),z:k.z*.7};let rel=null,T=1;/* nobody may stand in the way of a keeper who holds the ball: the attackers near his path clear it to their side */const side=ps.map(p=>Math.sign(p.z-k.z)||(p.id%2?1:-1));for(const p of ps)if(p.team===c.team&&!p.keeper&&Math.abs(p.z-lerp(k.z,run.z,.5))<4.5&&p.x>run.x-14)aim[p.id].z+=side[p.id]*(4.5-Math.abs(p.z-lerp(k.z,run.z,.5)));
 for(let n=0;n<=Math.ceil(HAND.length*30);n++){const t=n*step;if(n)for(const p of ps){if(off(p.id))continue;const me=p===k,g=me?run:aim[p.id];if(!g)continue;const go=me?smooth((t-HAND.up)/.4)*(1-smooth((t-HAND.at+.1)/.5)):smooth(t/.7),dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz)||1,want=me?Math.min(3.9,Math.max(1.2,d*1.8)):Math.min(p===to?4.6:4.1,d*1.1);let ax=(dx/d*want*go-p.vx)*3,az=(dz/d*want*go-p.vz)*3;
    if(!me)for(const q of ps)if(q!==p&&!off(q.id)){const e=distance(p,q);if(e<1.7&&e>.01){ax+=(p.x-q.x)/e*(1.7-e)*7;az+=(p.z-q.z)/e*(1.7-e)*7;}}
    if(!me&&p.team===c.team&&!p.keeper){const e=distance(p,k);if(e<3.4){const w=(3.4-e)*smooth(t/.35);ax+=(p.x-k.x)/(e||1)*w*3;az+=side[p.id]*w*7;}}
    const a=Math.hypot(ax,az),lim=me?5.5:4.6;if(a>lim){ax*=lim/a;az*=lim/a;}p.vx+=ax*step;p.vz+=az*step;p.x+=p.vx*step;p.z+=p.vz*step;p.speed=Math.hypot(p.vx,p.vz);p.travel+=p.speed*step;
    const look=me||p===to||p.speed<1.6?Math.atan2((me?to:k).x-p.x,(me?to:k).z-p.z):Math.atan2(p.vx,p.vz),turn=me&&t<HAND.up-.2?0:p===to?3:3.6;p.heading+=clamp(angleDelta(p.heading,look),-turn*step,turn*step);}
  const f=new Float32Array(154);ps.forEach((p,i)=>f.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel,p.speed],i*7));frames.push(f);
  let b;const s=t-HAND.at,hx=Math.sin(k.heading),hz=Math.cos(k.heading);if(s<=0){const w=Math.sin(Math.PI*smooth((s+HAND.wind)/HAND.wind)),e=smooth(t/.5),fwd=.36-.50*w;b=mix(b0,point(k.x+hx*fwd,k.z+hz*fwd,1.12+.62*w+.42*smooth((s+.3)/.3)),e);rel={...b};}
  else{if(s<=step+1e-9)T=clamp(distance(rel,to)/16.5,.8,1.9);const u=Math.min(1,s/T),q=point(to.x-hx*.3+to.vx*.3*(1-u),to.z-hz*.3+to.vz*.3*(1-u),.16);b={x:lerp(rel.x,q.x,u),z:lerp(rel.z,q.z,u),y:lerp(rel.y,q.y,u)+.5*9.81*T*T*u*(1-u)*.62};}
  balls.push(b);owners.push(s<=0?gk:null);}
 c.resolution={start,frames,balls,owners,recoveryPlan:{kind:'carry',receiver:to.id},receivedAt:null,actor:gk,keeper:true,contact:0,contactBall:b0,kickAt:null,kickBall:null,clearTarget:null,length:HAND.length,initialBall:b0,goal:false,flight:1,handOut:HAND.at};c.playEnd=start+HAND.length;
}
/* V453 the build-up before the attack: every man's steps are counted once and the ball rolls ahead of the carrier's boot by the same law as in the attack.
   Who has it, when it is played and where it is received stay as decided. */
function rollOpening(c){
 const open=c.proceduralOpening?.frames;if(!open?.length||!c.ai)return;const n=open.length,own=f=>f.owner!=null&&f.owner%11&&!f.throwIn&&f.ball.y<.2?f.owner:null;
 for(let k=0;k<n;k++)open[k].players.forEach((p,i)=>{const o=k?open[k-1].players[i]:null,a=open[Math.max(0,k-12)].players[i],b=open[Math.min(n-1,k+12)].players[i],m=Math.min(n-1,k+12)-Math.max(0,k-12);p.steps=o?o.steps+Math.hypot(p.x-o.x,p.z-o.z)/stepLength(Math.hypot(p.x-o.x,p.z-o.z)/DT,clamp(((b.speed||0)-(a.speed||0))/Math.max(DT,m*DT),-9,9)):(p.travel||0)/1.42;});
 c.frames.stepBase=open[n-1].players.map(p=>p.steps);const first=ballAt(c,c.frames,.001),last=own(open[n-1]);c.carriedIn=last!=null&&first.owner===last&&!['corner','freeKick','penalty'].includes(c.pattern)&&c.physicalPlay?last:null;
 for(let k=0;k<n;){const o=own(open[k]);if(o==null){k++;continue;}let e=k;while(e+1<n&&own(open[e+1])===o)e++;const runs=e===n-1&&c.carriedIn===o,starts=k===0;
  for(let m=k;m<=e;m++){const f=open[m],p=f.players[o],w=(starts?1:smooth((m-k)*DT/.24))*(runs?1:smooth((e-m)*DT/.26));if(w<=0)continue;const duel=PlayerMotion.contest(p,f.players);const a=open[Math.max(0,m-12)].players[o],b=open[Math.min(n-1,m+12)].players[o],ha=Math.atan2(a.vx,a.vz),hb=Math.atan2(b.vx,b.vz),turn=Math.min(a.speed||0,b.speed||0)>.8?clamp(angleDelta(ha,hb)/((Math.min(n-1,m+12)-Math.max(0,m-12))*DT),-4,4):0,q=PlayerMotion.rollingTouch(p,f.ball,p.steps,duel.pressure,turn,w,c.flank<0,duel.shield);f.ball.x=q.x;f.ball.z=q.z;}
  k=e+1;}
 visualSteps.delete(c.frames);
}
/* V441: once the attack is decided, the players without a part in it take up a real team shape around it. No event is touched. */
function shapeTeams(c){
 if(!Shape||!c.ai||c.scene||c.pre||c.review||c.contactFoul||c.offsideIncident||['penalty','freeKick','corner'].includes(c.pattern))return;
 const base=c.team*11,other=(1-c.team)*11,id=n=>n<11?base+n:other+n-11,plan=(possessionPlan(c)||[]).map(p=>[id(p[0]),id(p[1]),p[2],p[3]]),finisher=base+Players.index(c,9),core=new Set([finisher,base+Players.index(c,7),base+Players.index(c,5)]),holds=[],r=c.resolution,end=r?resolutionStart(c):(c.frames.length-1)*DT;for(const[a,b]of plan)for(const x of[a,b])if(Math.floor(x/11)===c.team)core.add(x);
 if(c.physicalShot?.contact?.actor!=null)holds.push([c.physicalShot.contact.actor,SHOT-.8,IMPACT+.9]);if(c.closing)holds.push([c.closing.id,c.closing.from-.3,9]);if(c.interception)holds.push([c.interception.actor,c.interception.at-1.4,9]);if(c.transitionOrigin)for(const x of[c.transitionOrigin.actor,c.transitionOrigin.winner])if(x!=null)holds.push([x,-1,c.transitionOrigin.at+.6]);
 if(r){const busy=new Set([r.actor,r.relay?.actor,r.relay?.receiver,r.recoveryPlan?.receiver,r.tail?.actor,r.tail?.recoveryPlan?.receiver,...(r.owners||[])]);for(const x of busy)if(x!=null&&x>=0)holds.push([x,end-.25,9]);}
 const ps=agentsAt(c.frames,SHOT),f=ps[finisher],behind=ps.filter(p=>p.team!==c.team&&!p.keeper&&!c.dismissed?.includes(p.id)&&p.x>f.x+.5).length,last=plan.filter(p=>p[1]===finisher).at(-1),breakaway=behind<=1&&(c.oneOnOne||['through','counter'].includes(c.pattern))?Math.max(.05,Math.min(last?last[2]:1.6,SHOT-.6)):null;
 const offset=Shape.refine(c,{roles:c.ai.profiles.map(p=>p?.role||'CM'),team:c.team,dismissed:c.dismissed,core:[...core],passes:plan,holds,shot:SHOT,impact:IMPACT,end,breakaway,skip:c.quickRelease,ballAt:t=>ballAt(c,c.frames,t)});
 if(r&&offset){const seam=agentsAt(c.frames,end),row=r.frames[0];offset.forEach((d,i)=>{if(!d)return;d.vx=seam[i].vx-row[i*7+2];d.vz=seam[i].vz-row[i*7+3];d.heading=seam[i].heading;if(i===r.actor)d.within=Math.min(1.2,r.contact*.92);else if(r.relay&&(i===r.relay.actor||i===r.relay.receiver))d.within=Math.min(1.2,r.relay.at*.92);else if(i===r.tail?.actor)d.within=Math.min(1.2,r.tail.start*.92);});Shape.carry(r.frames,offset,1/30);if(r.tail)Shape.carry(r.tail.frames,offset,1/30,r.tail.start*30);}
}
/* V450 presentation of the defending: a leg that comes too late at a pass or a shot, legs and turned backs across the way of a shot.
   Read from the finished frames; no path, touch, time or result depends on it. */
function strugglesOf(c){if(c.struggles)return c.struggles;const out=c.struggles=[];if(c.scene||c.pre||c.contactFoul||c.offsideIncident||['penalty','freeKick','corner'].includes(c.pattern)||!c.frames)return out;
 const base=c.team*11,other=(1-c.team)*11,id=n=>n<11?base+n:other+n-11,hash=v=>{const s=Math.sin(v*12.9898+4.1414)*43758.5453;return s-Math.floor(s);},key=(c.minute||0)*3.7+c.team*11+(c.start||0)*.13,end=c.resolution?resolutionStart(c):9,taken=new Map(),skip=new Set([c.physicalShot?.contact?.actor,c.interception?.actor,c.transitionOrigin?.winner]),free=(p,t)=>p.team!==c.team&&!p.keeper&&!c.dismissed?.includes(p.id)&&!skip.has(p.id)&&Math.abs((taken.get(p.id)??-9)-t)>1.05;
 const strikes=[...(possessionPlan(c)||[]).filter(p=>Math.floor(id(p[0])/11)===c.team).map(p=>p[2]),SHOT];
 strikes.forEach((at,i)=>{const t=at+.10;if(t>=end)return;const b=ballAt(c,c.frames,t).ball;if(b.y>.9)return;const near=agentsAt(c.frames,t).filter(p=>free(p,t)).map(p=>({p,d:distance(p,b)})).filter(x=>x.d>.42&&x.d<1.8).sort((x,y)=>x.d-y.d)[0];if(!near||hash(i*5.3+near.p.id+key)>(at===SHOT?.92:.66))return;const r=clamp(near.d-.24,.25,.95);taken.set(near.p.id,t);out.push({kind:'reach',id:near.p.id,at:t,x:near.p.x+(b.x-near.p.x)/near.d*r,z:near.p.z+(b.z-near.p.z)/near.d*r});});
 const best=new Map();for(let t=SHOT+.06;t<Math.min(end,IMPACT)-.03;t+=.02){const b=ballAt(c,c.frames,t).ball;for(const p of agentsAt(c.frames,t)){if(!free(p,t))continue;const d=distance(p,b),o=best.get(p.id);if(!o||d<o.d)best.set(p.id,{p,d,t,b:{...b}});}}
 for(const[n,x]of best){if(x.d<.45||x.d>2||hash(n*2.9+key)>.88)continue;taken.set(n,x.t);if(x.b.y<.85&&x.d<1.75){const r=clamp(x.d-.26,.25,1);out.push({kind:'reach',id:n,at:x.t,x:x.p.x+(x.b.x-x.p.x)/x.d*r,z:x.p.z+(x.b.z-x.p.z)/x.d*r});}else if(x.b.y<2.5)out.push({kind:'cut',id:n,at:x.t,style:x.b.y>.95?'turn':'leg',bx:x.b.x,bz:x.b.z});}
 /* V454 he takes the man on while the ball is being carried as well (human-pace.js) */if(Pace?.tries)for(const x of Pace.tries(t=>{const b=ballAt(c,c.frames,t);return{players:agentsAt(c.frames,t),owner:b.owner!=null&&Math.floor(b.owner/11)===c.team?b.owner:null,ball:b.ball};},.05,Math.min(SHOT-.34,end-.3),key,(t,n)=>!free({id:n,team:Math.floor(n/11),keeper:n%11===0},t)))out.push(x);
 if(Pace?.challenges){
  const prior=c.opening?TransitionPlay.contested(c.opening).map(f=>({...f,at:f.at-c.opening.duration})):[];
  c.struggles=Pace.challenges(out,(t,n)=>agentsAt(c.frames,t)[n],Math.min(end,SHOT),prior);
 }
 return c.struggles;}
/* V450 backheels: a short pass back against the run. He used to spin round for it; now he runs on and leaves it with the heel. Path, touch and time stay. */
function heelsOf(c){if(c.heels)return c.heels;const out=c.heels=[];if(c.scene||c.pre||c.contactFoul||c.offsideIncident||['penalty','freeKick','corner'].includes(c.pattern)||!c.frames)return out;
 const base=c.team*11,other=(1-c.team)*11,end=c.resolution?resolutionStart(c):9,hash=v=>{const s=Math.sin(v*12.9898+4.1414)*43758.5453;return s-Math.floor(s);};
 for(const [from,to,at]of possessionPlan(c)||[]){const id=from<11?base+from:other+from-11;if(at<.62||at>=SHOT-.25||at+.3>end||id%11===0)continue;const t=ballAt(c,c.frames,at).ball,n=ballAt(c,c.frames,at+.14).ball,dx=n.x-t.x,dz=n.z-t.z,l=Math.hypot(dx,dz),a=agentsAt(c.frames,at-.34)[id],b=agentsAt(c.frames,at-.04)[id],q=agentsAt(c.frames,at)[id],vx=(b.x-a.x)/.30,vz=(b.z-a.z)/.30,v=Math.hypot(vx,vz);
  if(l<.5||v<1.4||t.y>.35||n.y>.75)continue;const ux=dx/l,uz=dz/l,cos=(vx*ux+vz*uz)/v,ahead=(t.x-q.x)*ux+(t.z-q.z)*uz;if(cos>-.5||ahead<-.32||ahead>.75||hash(at*7.7+id+(c.minute||0)*1.9)>.85)continue;/* a ball still in front of him: one more stride takes him past it */const step=Math.max(0,.34-ahead);const hx=vx/v,hz=vz/v;
  out.push({id,at,heading:Math.atan2(hx-ux*.6,hz-uz*.6),point:{x:t.x,y:t.y,z:t.z},left:hash(id*3.3+at)<.25,sx:-ux*step,sz:-uz*step});}
 return out;}
/* V450 a man who carries the ball past somebody shows him one shoulder first; the beaten one has to catch his step. Read from the finished frames. */
/* V453 bodies that meet: see human-pace.js */
function bumpsOf(c){if(c.bumps)return c.bumps;if(c.scene||!c.frames||!Pace?.bumps)return c.bumps=[];const list=possessionPlan(c)||[];let when=null,row=null;return c.bumps=Pace.bumps((t,i)=>{if(when!==t){when=t;row=agentsAt(c.frames,t);}return row[i];},0,Math.min(BASE,(c.frames.length-1)*DT)-.05,c.minute||0,(n,t)=>n===strikerId(c)&&Math.abs(t-SHOT)<.7||list.some(q=>c.team*11+q[0]===n&&Math.abs(t-q[2])<.3));}
function feintsOf(c){if(c.feints)return c.feints;const out=c.feints=[];if(c.scene||c.pre||c.contactFoul||c.offsideIncident||['penalty','freeKick','corner'].includes(c.pattern)||!c.frames)return out;
 const end=Math.min(SHOT-.55,c.resolution?resolutionStart(c)-.4:9),touches=(possessionPlan(c)||[]).flatMap(p=>[p[2],p[3]]).concat(SHOT),near=new Map();let last=-9;
 for(let t=.1;t<end;t+=.05){const b=ballAt(c,c.frames,t);if(b.owner==null||b.owner%11===0||Math.floor(b.owner/11)!==c.team){near.clear();continue;}const ps=agentsAt(c.frames,t),o=ps[b.owner],w=agentsAt(c.frames,t-.1)[b.owner],vx=(o.x-w.x)*10,vz=(o.z-w.z)*10,v=Math.hypot(vx,vz);if(v<2.2)continue;
  for(const p of ps){if(p.team===o.team||p.keeper||c.dismissed?.includes(p.id))continue;const dx=p.x-o.x,dz=p.z-o.z,f=(dx*vx+dz*vz)/v,s=(dx*vz-dz*vx)/v,was=near.get(p.id);near.set(p.id,f);if(was>0&&f<=0&&Math.abs(s)<2.1&&Math.abs(s)>.35&&t-last>1.4&&!touches.some(x=>Math.abs(x-t)<.32)){last=t;out.push({id:o.id,rival:p.id,at:t-.12,side:s>0?-1:1});}}}
 return out;}
/* V451 the crowded box (box-scrum.js): written over the finished frames, after everything is decided. The taker, the keeper, the ball and every
   event stay; when the ball is met everybody stands exactly where the engine has him, so shot, save, block and rebound cannot change. */
function crowdBox(c){
 if(!Scrum||!c.frames||!c.ai||c.scene||c.pre||c.contactFoul||c.offsideIncident||c.interception||c.quickRelease||!['corner','freeKick'].includes(c.pattern))return;
 const corner=c.pattern==='corner',base=c.team*11,taker=base+Players.index(c,corner?7:9),finisher=base+Players.index(c,9),N=Math.min(c.frames.length-1,Math.round(SHOT/DT)),wall=new Set(corner?[]:freeKickWall(c)),first=agentsAt(c.frames,0),last=agentsAt(c.frames,SHOT),on=p=>!p.keeper&&p.id!==taker&&!wall.has(p.id)&&!c.dismissed?.includes(p.id),at=p=>({id:p.id,x:p.x,z:p.z});
 const s=last[finisher],kick=corner?1:SHOT,meet=corner?SHOT:SHOT+.5,scrum=Scrum.create({attackers:first.filter(p=>on(p)&&p.team===c.team).map(at),defenders:first.filter(p=>on(p)&&p.team!==c.team).map(at),kick,meet,from:corner?{x:52,z:33.5}:{x:31.5,z:5},drop:{x:s.x,z:s.z},seed:(c.minute||0)*13+c.team,solo:corner?[finisher]:first.filter(p=>p.team===c.team).map(p=>p.id)}),ids=scrum.ids;if(ids.length<4)return;
 const back=(id,t)=>corner?id===finisher?smooth((t-.55)/.9):smooth((t-1.75)/(SHOT-.12-1.75)):smooth((t-SHOT+1.25)/1.1),frames=c.frames.map((f,i)=>i<N?f.slice():f),pos=new Map(ids.map(id=>[id,null])),rows=[];
 for(let i=0;i<=N;i++){const t=i*DT,f=c.frames[i],row=Array.from({length:22},(_,j)=>({x:f[j*7],z:f[j*7+1],w:0}));for(const id of ids){const g=scrum.at(id,t),k=back(id,t),q=row[id];q.w=1-k;q.x=lerp(g.x,q.x,k);q.z=lerp(g.z,q.z,k);}
  for(let pass=0;pass<4;pass++)for(const a of ids)for(let b=0;b<22;b++){if(a===b||c.dismissed?.includes(b)||scrum.has(b)&&b<a)continue;const p=row[a],q=row[b],w=p.w+q.w;if(w<.001)continue;const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz),need=(scrum.mate(a)===b||scrum.mate(b)===a?.57:.74)*Math.min(1,w*4);if(d<need&&d>1e-4){const m=(need-d)/w;p.x+=dx/d*m*p.w;p.z+=dz/d*m*p.w;q.x-=dx/d*m*q.w;q.z-=dz/d*m*q.w;}}
  rows.push(row);}
 /* bodies have weight: no step of the arithmetic may be seen */
 for(const id of ids){const n=rows.length,W=9,x=rows.map(r=>r[id].x),z=rows.map(r=>r[id].z),soft=(v,i)=>{const w=Math.min(W,i,n-1-i);let s=0,m=0;for(let k=-w;k<=w;k++){const g=w+1-Math.abs(k);s+=v[i+k]*g;m+=g;}return s/m;};for(let i=0;i<n;i++){rows[i][id].x=soft(x,i);rows[i][id].z=soft(z,i);}}
 for(const id of ids){const k=id*7;let h=null,far=0;const seg=[];for(let i=0;i<N;i++)seg.push(Math.hypot(rows[i+1][id].x-rows[i][id].x,rows[i+1][id].z-rows[i][id].z));const total=seg.reduce((a,b)=>a+b,0),end=c.frames[N][k+5];
  for(let i=0;i<N;i++){const t=i*DT,f=frames[i],p=rows[i][id],q=rows[i+1][id],o=rows[Math.max(0,i-1)][id],n=i?2:1,vx=(q.x-o.x)/(n*DT),vz=(q.z-o.z)/(n*DT),v=Math.hypot(vx,vz),b=ballAt(c,c.frames,t).ball,see=Math.atan2(b.x-p.x,b.z-p.z),run=Math.atan2(vx,vz),want=see+angleDelta(see,run)*smooth((v-1.5)/1.6)*.85;if(h===null)h=want;h+=clamp(angleDelta(h,want),-6.5*DT,6.5*DT);
   const m=smooth(1-(N-i)*DT/.45);f[k]=p.x;f[k+1]=p.z;f[k+2]=vx;f[k+3]=vz;f[k+4]=h+angleDelta(h,c.frames[i][k+4])*m;f[k+5]=end-total+far;f[k+6]=v;far+=seg[i];}}
 c.frames=frames;c.scrum=scrum;}
function presentation(c,seed){
 // Presentation windows never mutate a published result or add scoring events.
 c.ruleReplay=null;c.reviewTimeline=null;
 if(c.offsideIncident){c.ruleReplay={kind:'offside',start:c.pre+c.playEnd,duration:2.4,from:Math.max(0,c.offsideIncident.at-.28),to:c.offsideIncident.at};c.length=c.ruleReplay.start+c.ruleReplay.duration;}
 if(c.review&&!c.offsideIncident){
  const impact=c.goalImpact??IMPACT,start=impact+.95,checkEnd=impact+REVIEW;
  c.reviewTimeline={impact,initial:impact+.65,start,checkEnd,replayStart:checkEnd,replayEnd:checkEnd+REPLAY,signalStart:checkEnd+REPLAY+.08,decision:checkEnd+REPLAY+1.38,initialAllowed:c.review==='disallowed'||((seed+c.minute+c.team)%3!==0)};
  c.celebrationStart=c.pre+Math.max(c.playEnd,c.reviewTimeline.decision+1.05);
  c.replay=false;c.replayStart=c.celebrationStart+(c.celebration?.duration||0);c.length=c.replayStart+.25;
 }
}
/* V441 the foul before a free kick or penalty: the carrier runs at 4.3 m/s, the defender arrives diagonally from the side,
 * slides and catches the leg at .72 s; both keep their momentum (seconds and metres of the match clock). */
const FOUL={at:.72,run:4.3,slide:4.6,glide:1.45,reach:.98,angle:2.72,fall:2.55};
function settleContact(players,c,t,preIncident,incidentAge,transform){
 for(const p of players){
  if(p.fall>0&&!(c.pullIncident&&!preIncident&&p.id===c.pullIncident.victim)){const age=preIncident?Math.max(0,incidentAge-.72):Math.max(0,t-2.65),id=p.id,anchor=preIncident?transform(point(c.routineFoul?31.9:41.3,c.routineFoul?5:2.2)):transform(agentsAt(c.frames,2.65)[id]),slide=preIncident?FOUL.fall*(1-Math.exp(-age/.62)):.32*(1-Math.exp(-age*6)),dir=(c.team===0?1:-1)*(c.minute>45?-1:1);p.x=anchor.x+dir*slide;p.z=anchor.z;p.fall=smooth(age/.42);p.fallAge=age;if(preIncident)p.fallDirection='forward';p.speed=0;p.gait=0;p.moving=false;p.kicking=false;p.receiving=false;p.headingBall=false;}
  const second=c.resolution?.secondaryShot,impact=second&&t>=resolutionStart(c)+c.resolution.kickAt?resolutionStart(c)+c.resolution.kickAt+.7:IMPACT,shot=second&&t>=resolutionStart(c)+c.resolution.kickAt?second:c.physicalShot;
  if(shot?.result==='block'&&shot.contact?.actor===p.id&&Math.abs(t-impact)<.24){p.blocking=1-Math.abs(t-impact)/.24;p.blockHeight=shot.contact.y;p.kicking=false;p.receiving=false;}
 }
}
// Include untelevised play between highlights. Never manufacture goals or change the goal ledger.
function fullClock(seed,options,events,frames,keys){
 if(!options.fixture||options.extraPeriod||!Array.isArray(options.targetScore))return;
 const p=options.playProfile?.sides||[{},{}],r=rngOf(seed^0x3913bc);
 const x=[Number(options.expectedGoals?.home)||1.5,Number(options.expectedGoals?.away)||1.2];
 const bias=clamp((x[0]-x[1])*.085+(options.targetScore[0]-options.targetScore[1])*.018,-.25,.25);
 const share=clamp(.5+((p[0].possession??52)-(p[1].possession??48))*.005+bias*.36,.27,.73);
 const rows=[0,1].map((i)=>{
  const h=p[i],push=i?-bias:bias,flow=1+push;
  const sample=(mean,spread,max)=>clamp(Math.round(mean+(r()+r()+r()-1.5)*spread),0,max);
  const shown=events.filter(e=>e.team===i),count=k=>shown.filter(e=>e.type===k).length;
  const shots=sample((h.shots??(i?11.4:13.6))*flow,6,40);
  const extra=Math.max(0,shots-count('shot'));
  const on=clamp(sample((h.onTarget??4.3)*flow,2.8,20)-shown.filter(e=>e.type==='shot'&&e.onTarget).length,0,extra);
  const targetXg=clamp(.68*x[i]+.32*(h.expected??x[i]),.15,5);
  const seen=shown.reduce((sum,e)=>sum+(e.type==='shot'?(e.xg??.14):0),0);
  const additions={
   corners:sample((h.corners??(i?4.4:5.3))*(1+push*.85)+(shots-(h.shots??12)*flow)*.18,3.6,18)-count('corner'),
   fouls:sample((h.fouls??12)*(1-push*.3),5.5,32)-count('foul'),
   offsides:sample((h.offsides??1.7)*flow,2.4,10)-count('offside'),
   on,wide:extra-on
  };
  const ticks=Array.from({length:95},()=>({shots:0,on:0,fouls:0,offsides:0,corners:0,xg:0}));
  for(const [key,n] of Object.entries(additions))for(let j=0;j<n;j++){
   const t=ticks[1+Math.floor(r()*93)];
   if(key==='wide'||key==='on'){
    t.shots++;if(key==='on')t.on++;
    t.xg+=clamp((targetXg-seen)/extra,.025,.17);
   }else t[key]++;
  }
  for(let j=1;j<95;j++)for(const k in ticks[j])ticks[j][k]+=ticks[j-1][k];
  const at=k=>(5640*2+i)*keys.length+keys.indexOf(k);
  const ball=i?1-share:share;
  const f=frames[at('passes')],pFactor=f?clamp((.25*f+.75*(h.passes??440)*(.5+ball))/f,.62,1.65):1;
  const duration=frames[at('possession')],total=duration+frames[at('possession')+(i?-1:1)*keys.length];
  return {ticks,pFactor,ballFactor:duration?total*ball/duration:1};
 });
 return (stats,minute)=>{
  for(const [i,s] of stats.entries()){
   const {ticks,pFactor,ballFactor}=rows[i],add=ticks[clamp(Math.floor(minute),0,94)];
   for(const k in add)s[k]+=add[k];
   s.on=clamp(s.on,0,s.shots);s.fouls=Math.max(s.fouls,s.yellow+s.red);

   s.possession*=ballFactor;
   for(const k of ['completedPasses','failedPasses','shortPasses'])s[k]=Math.round(s[k]*pFactor);
   s.passes=s.completedPasses+s.failedPasses;s.shortPasses=Math.min(s.shortPasses,s.passes);
   s.longPasses=s.passes-s.shortPasses;s.accuracy=s.passes?Math.round(s.completedPasses*100/s.passes):0;
  }
 };
}
function scorerLineups(lineups,profile){
 if(!lineups||!profile?.scorers)return lineups;
 const clean=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
 const keys=p=>[p.name,p.shortName,...(p.aliases||[])].filter(Boolean).map(clean);
 return lineups.map((team,i)=>{
  if(!team||!profile.scorers[i]?.length)return team;
  return {...team,players:team.players.map(p=>{
   const names=keys(p),matches=profile.scorers[i].filter(s=>names.includes(clean(s.name)));
   const name=clean(matches[0]?.name);
   if(!name||matches.length!==1||team.players.filter(a=>keys(a).includes(name)).length!==1)return p;
   const {goals,apps}=matches[0];
   const factor=1+Math.min(.24,.36*goals/(apps+6));
   return {...p,scoringWeight:(Number(p.scoringWeight)||1)*factor};
  })};
 });
}
function build(seed=0,options={}){
 options={...options,engineVersion:options.engineVersion||(typeof globalThis!=='undefined'&&globalThis.SEKME_ENGINE_MODE)||'football-ai-v3'};
 const teams=options.teams||defaultTeams,venue=venueConfig(options.venue),lineups=Players.prepare(options.lineups,options.fixture),chances=options.templateOnly?definitions(seed,options).slice(0,1):definitions(seed,options),preMatchPlan=options.extraPeriod?{total:0,intro:0,lineup:0,ceremony:0,extended:false}:Pregame.plan(options.preMatchDuration),introAt=preMatchPlan.intro*PLAYBACK_RATE,OPEN=preMatchPlan.total*PLAYBACK_RATE,matchPresentation=Presentation.profile(options.fixture,teams),venueInfo=options.lineups?.venue||options.fixture?.stadium||null,KICKOFF=3,openingTeam=rngOf((seed||91)^0x6b1f)()<.5?0:1;const substitutionPlan=Subs.prepare(lineups,chances,{...options,substitutions:options.substitutions?.map(s=>({...s}))},seed);const sentOff=[...(options.initialDismissed||[])],usedGoals=new Set();for(const c of chances){Players.cast(c,scorerLineups(c.activeLineups||lineups,options.playProfile),seed,sentOff,options.fixture);remixPresentation(c,seed,options,usedGoals);freezeGoalActor(c,options.goalLedger,lineups);if(c.card==='red'&&c.cardActor!=null)sentOff.push(c.cardActor);}const runningScore=[0,0];let celebrationIndex=0;let cursor=OPEN+KICKOFF;for(const c of chances){c.scoreBefore=runningScore.slice();c.proceduralBuildUp=options.proceduralPossession!==false&&options.openFootball!==false&&options.engineVersion!=='classic';if(options.engineVersion!=='classic')AI.attach(c,teams,c.lineups||lineups,(options.presentationRevision??99)>=96?seed^0x41963:seed,options);c.substitutionStart=cursor;c.start=cursor+Subs.DURATION*(c.substitutions?.length||0);c.cardAt=c.penaltyReview?4.05:1.9;c.pre=c.pattern==='penalty'?PRE+(c.penaltyReview&&c.card?2.7:0):c.routineFoul?4.3:0;c.incidentReplay=/* V455 a booking has the time to itself: the replay of the foul ran over it and nobody saw the card */!c.card&&(c.routineFoul||c.pattern==='penalty'&&!c.penaltyReview)?{start:1.15,end:3.05,kind:'foul'}:null;c.celebrationStart=c.pre+BASE+(c.review?REVIEW:0);c.replayStart=c.celebrationStart;c.replayDuration=['post','wide'].includes(c.result)?1.8:REPLAY;c.length=c.replayStart+(c.replay?c.replayDuration:0);c.penaltyIncident=c.penaltyReview?{type:'trip',actorTeam:1-c.team,victimTeam:c.team,attackingTeam:c.team,gap:.9,x:41.2,z:2.2,ballFirst:false}:null;if(c.penaltyIncident)c.penaltyIncident.decision=adjudicate(c.penaltyIncident);bakePlay(c);bakeShirtPull(c);c.celebrationStart=c.pre+c.playEnd+(c.review?REVIEW:0);c.replayStart=c.celebrationStart;if(c.followUpGoal)c.replayDuration=2;c.length=c.replayStart+(c.replay?c.replayDuration:0);if(c.pre){const incident={...c,pattern:c.routineFoul?'longShot':'through',contactFoul:false,result:'save',recipe:null};if(c.ai)AI.attach(incident,teams,c.lineups||lineups,seed^0x34a9,options);c.incidentFrames=bake(incident);}if(c.result==='goal'&&c.review!=='disallowed'){const presentation=Celebration.plan(seed,celebrationIndex++);c.celebrationStyle=presentation.style;c.celebrationVariant=presentation.variant;c.celebrationTeamRoutine=presentation.teamRoutine||null;const dir=(c.team===0?1:-1)*(c.minute>45?-1:1),scorerId=c.followUpGoal?c.resolution.actor:c.scene?.kind==='own'?c.scene.provider:c.team*11+Players.index(c,9),scoredNow=c.scoreBefore.map((n,t)=>n+(t===c.team?1:0)),chased=!options.summaryOnly&&!c.review&&Celebration.chasing(c.minute,scoredNow,c.team),untouched=chased?c.frames.map(f=>f.slice()):null,away=options.summaryOnly?null:afterGoal(c,dir,venue,scorerId);c.celebrationSlides=!!presentation.slides;c.celebration=Celebration.create({players:c.followUpGoal?resolutionPlayers(c,c.resolution.length):agentsAt(c.frames,BASE),team:c.team,dir,flank:c.flank,venue,variant:c.celebrationVariant,holdSeconds:matchPresentation.big?6.5:undefined,soloSeconds:presentation.soloSeconds,dismissed:c.dismissed,scorerId,routine:presentation.teamRoutine||'jumpTogether',rates:{run:CELEBRATION_RATE,solo:1,join:CELEBRATION_RATE},...away});if(chased)chaseBall(c,dir,venue,scorerId,untouched);c.replayStart+=c.celebration.duration;c.length=c.replayStart+(c.replay?c.replayDuration:0);}if(c.contactFoul){const ps=agentsAt(c.frames,2.65),a=ps[c.team*11+Players.index(c,9)],v=ps[(1-c.team)*11+3];c.incident={at:2.65,type:'shirt_pull',actor:a.id,victim:v.id,actorTeam:c.team,victimTeam:1-c.team,attackingTeam:c.team,gap:distance(a,v),x:v.x,z:v.z,ballFirst:false};c.incident.decision=adjudicate(c.incident);}
 if(!options.summaryOnly||c===chances.at(-1)){c.rollFrames=bakeRoll(c);c.refFrames=bakeOfficials(c);}const finalPass=possessionPlan(c)?.at(-1);c.passRelease=c.passAudits?.at(-1)?.at??finalPass?.[2]??2.45;c.passFrom=finalPass?.[0]??Players.index(c,7);const release=agentsAt(c.frames,c.passRelease),receiver=release[c.passAudits?.at(-1)?.receiverId??c.team*11+Players.index(c,9)],passer=foot(release[c.team*11+c.passFrom],c.passRelease),backLine=release.filter(p=>p.team!==c.team&&!c.dismissed?.includes(p.id)).map(p=>p.x).sort((a,b)=>b-a)[1];c.offsideSnapshot={receiver:{x:receiver.x,z:receiver.z},ball:{x:passer.x,z:passer.z},line:backLine,offside:receiver.x>Math.max(backLine,passer.x)+.15};c.offsideSnapshot.receiverId=receiver.id;c.offsideSnapshot.margin=receiver.x-Math.max(backLine,passer.x);if(c.passAudits?.length)c.offsideSnapshot={...c.passAudits.at(-1)};
 if(c.review==='allowed'&&c.reason==='offside'&&(!finalPass||Math.abs(c.offsideSnapshot.margin)>1.1||c.offsideSnapshot.offside||c.pattern==='freeKick')){c.review=null;c.reason=null;c.celebrationStart-=REVIEW;c.replayStart-=REVIEW;c.length-=REVIEW;}
 c.credit=creditOf(c,lineups);c.reviewEvidence=c.review?{kind:c.reason,actor:c.reason==='offside'?receiver.id:c.incident?.actor,passAt:c.passRelease,line:backLine,margin:c.offsideSnapshot.margin,incident:c.incident||null}:null;if(c.interception){c.playEnd=c.interception.at+.95;c.celebrationStart=c.pre+c.playEnd;c.replayStart=c.celebrationStart;c.length=c.replayStart;}if(c.offsideIncident){c.playEnd=c.offsideIncident.stopAt+.90;c.celebrationStart=c.pre+c.playEnd;c.replayStart=c.celebrationStart;c.length=c.replayStart;}if(c.replay&&c.result!=='goal')c.length+=.6;if(c.result==='goal'&&c.review!=='disallowed'&&!c.offsideIncident)runningScore[c.team]++;presentation(c,seed||91);c.sequenceStart=c.start;c.opening=c.proceduralOpening||TransitionPlay.create(c,agentsAt(c.frames,0),ballAt(c,c.frames,0).ball,foot);if(c.opening)Object.defineProperty(c,'opening',{enumerable:false});if(c.opening)c.start+=c.opening.duration;cursor=c.start+c.length;const next=chances[chances.indexOf(c)+1];if(next&&c.minute<=45&&next.minute>45){c.halfTimeStart=cursor;cursor+=END_HOLD+HALF_HOLD+KICKOFF;}
 if(!options.summaryOnly){crowdBox(c);if(c.scrum)settlePace(c,SHOT+.6);}
 // The score video consumes only events, minute stats and the terminal sample
 // (for extra time and shootouts). Never retain earlier 3D frame buffers.
 if(options.summaryOnly && next){
   c.frames=c.rollFrames=c.refFrames=c.openingRefs=null;
   if(c.celebration){const {soloStart,soloEnd,runDuration}=c.celebration;c.celebration={soloStart,soloEnd,runDuration};}
 }
 }
 const duration=cursor+END_HOLD+HOLD,events=[{type:'kickoff',at:OPEN,minute:0}],segments=[];let videoCursor=0;
 const segment=(start,end,rate)=>{if(end<=start)return;const length=(end-start)/rate;segments.push({start,end,rate,videoStart:videoCursor,videoEnd:videoCursor+length});videoCursor+=length;};
 segment(0,introAt,PLAYBACK_RATE);segment(introAt,OPEN,PLAYBACK_RATE);segment(OPEN,OPEN+KICKOFF,PLAYBACK_RATE);for(const c of chances){if(c.substitutions?.length)segment(c.substitutionStart,c.sequenceStart,1);if(c.opening)segment(c.sequenceStart,c.start,PLAYBACK_RATE);if(c.quickRelease){segment(c.start,c.start+Math.min(c.quickRelease.from,c.celebrationStart),PLAYBACK_RATE);segment(c.start+c.quickRelease.to,c.start+c.celebrationStart,PLAYBACK_RATE);}else segment(c.start,c.start+c.celebrationStart,PLAYBACK_RATE);if(c.celebration){const begin=c.start+c.celebrationStart;segment(begin,begin+c.celebration.soloStart,CELEBRATION_RATE);segment(begin+c.celebration.soloStart,begin+c.celebration.soloEnd,1);segment(begin+c.celebration.soloEnd,begin+c.celebration.runDuration,CELEBRATION_RATE);segment(c.start+c.celebrationStart+c.celebration.runDuration,c.start+c.replayStart,PLAYBACK_RATE);}segment(c.start+c.replayStart,c.start+c.length,PLAYBACK_RATE);if(c.halfTimeStart!==undefined){segment(c.halfTimeStart,c.halfTimeStart+END_HOLD,1);segment(c.halfTimeStart+END_HOLD,c.halfTimeStart+END_HOLD+HALF_HOLD,1);segment(c.halfTimeStart+END_HOLD+HALF_HOLD,c.halfTimeStart+END_HOLD+HALF_HOLD+KICKOFF,PLAYBACK_RATE);}}
 const activeVideoDuration=videoCursor;segment(cursor,duration,1);const videoDuration=videoCursor;
 function toVideoTime(t){t=clamp(t,0,duration);const s=segments.find(s=>t<s.end)||segments.at(-1);return s.videoStart+(Math.max(t,s.start)-s.start)/s.rate;}
 function fromVideoTime(t){t=clamp(t,0,videoDuration);const s=segments.find(s=>t<s.videoEnd)||segments.at(-1);return s.start+(t-s.videoStart)*s.rate;}

 for(const c of chances){const emit=(type,at,extra={})=>events.push({type,at:c.start+at,team:c.team,minute:c.minute,pattern:c.pattern,...(['goal','goal_pending','goal_disallowed'].includes(type)?Players.scorer(c,c.lineups||lineups):{}),...extra}),live=(type,at,extra={})=>emit(type,c.pre+at,extra);for(let i=0;i<(c.substitutions?.length||0);i++){const sub=c.substitutions[i];events.push({type:'substitution',at:c.substitutionStart+i*Subs.DURATION,minute:sub.minute,team:sub.team,outId:sub.out.id,inId:sub.incoming.id,outNumber:sub.out.number,inNumber:sub.incoming.number,outName:sub.out.name,inName:sub.incoming.name,outRole:sub.out.slot?.role,inRole:sub.incoming.slot?.role,simulated:sub.simulated});}if(c.resolution?.relay){const r=c.resolution,p=r.relay;live('pass',resolutionStart(c)+p.at,{actor:p.actor,receiver:p.receiver,team:c.team,completed:true,stage:'rebound'});}if(c.opening?.procedural){for(const e of c.opening.events)events.push({...e,at:c.sequenceStart+e.at,minute:c.minute});}else if(c.opening){events.push({type:'attack',at:c.sequenceStart+.08,minute:c.minute,team:1-c.team,pattern:'tikiTaka',stage:'buildUp'});if(!c.opening.dribble)events.push({type:'pass',at:c.sequenceStart+c.opening.release,minute:c.minute,team:1-c.team,actor:c.opening.passer,receiver:c.opening.loser,completed:true,stage:c.opening.dribble?'dribbleBuildUp':'buildUp'});}if(c.transitionOrigin){const offset=c.opening?.recoveryAt!=null?c.sequenceStart+c.opening.recoveryAt-c.start:c.pre+c.transitionOrigin.at;emit('interception',offset,{actor:c.transitionOrigin.winner,team:c.team,stage:'counterRecovery',lossKind:c.transitionOrigin.kind});emit('ball_secured',offset+.03,{actor:c.transitionOrigin.winner,team:c.team,stage:'counterRecovery'});for(const pass of c.opening?.passes||[])events.push({type:'pass',at:c.sequenceStart+pass.start,minute:c.minute,team:c.team,actor:pass.from,receiver:pass.to,completed:true,stage:'counterBreakout'});}emit('attack',c.transitionOrigin?c.pre+c.transitionOrigin.at+.05:.08,{pattern:c.penaltyReview?'penalty_incident':c.pattern});for(const pass of c.passAudits||[]){if(c.offsideIncident&&pass.at>c.offsideIncident.stopAt||c.interception&&pass.at>c.interception.at)continue;live('pass',pass.at,{actor:pass.from,receiver:pass.receiverId,team:Math.floor(pass.from/11),completed:Math.floor(pass.from/11)===Math.floor(pass.receiverId/11)&&!pass.offside&&!(c.interception&&c.interception.at>=pass.at&&c.interception.at<pass.end)});}
  if(c.pre){emit('foul',.72,{team:1-c.team,victimTeam:c.team,reason:'trip',actor:(1-c.team)*11+3,victim:c.team*11+Players.index(c,9)});emit('foul_whistle',.88,{team:1-c.team});}if(c.contactFoul)live('contact',2.65,{team:c.team,actor:c.team*11+Players.index(c,9),victim:(1-c.team)*11+3,reason:'attacking_foul'});
  if(c.penaltyReview){emit('penalty_incident',.72);emit('var_start',1.35,{reviewType:'penalty',reason:'trip'});emit('var_decision',3.8,{reviewType:'penalty',allowed:true,reason:'trip'});emit('penalty_awarded',4.05);}
  if(['corner','freeKick','penalty'].includes(c.pattern))live(c.pattern,.1);if(c.card){if(c.secondYellow)emit('yellow',c.cardAt-.12,{team:1-c.team,actor:c.cardActor});emit(c.card,c.cardAt,{team:1-c.team,actor:c.cardActor,secondYellow:!!c.secondYellow});}else if(c.pattern==='freeKick'&&!richProfile(options.animationProfile))live('yellow',.12,{team:1-c.team,actor:(1-c.team)*11+3});
  if(c.offsideIncident){live('offside',c.offsideIncident.stopAt,{actor:c.offsideIncident.receiverId,passAt:c.offsideIncident.at,margin:c.offsideIncident.margin});live('foul_whistle',c.offsideIncident.stopAt+.06,{reason:'offside'});c.ending='offside';c.terminalAt=c.offsideIncident.stopAt;live('attack_end',c.terminalAt,{ending:'offside'});}else if(c.interception){live('interception',c.interception.at,{actor:c.interception.actor,team:c.interception.team});live('ball_secured',c.interception.at+.3,{actor:c.interception.actor,team:c.interception.team});c.ending='interception';c.terminalAt=c.interception.at+.3;live('attack_end',c.terminalAt,{ending:'interception'});}else{if(c.scene?.kind==='own')live('own_touch',SHOT,{team:1-c.team,actor:c.scene.actor,audioKey:'shot'});else live('shot',SHOT,{xg:c.xg,finish:c.finish,actor:c.team*11+Players.index(c,9),onTarget:c.blocked?false:['goal','save'].includes(c.followUpGoal?c.initialResult:c.result)});if(c.followUpGoal){live(c.blocked?'block':c.initialResult,IMPACT,{actor:c.blocked?c.physicalShot.contact?.actor:c.initialResult==='save'?(1-c.team)*11:undefined});live('shot',resolutionStart(c)+c.resolution.kickAt,{actor:c.resolution.actor,finish:'placed',stage:'followUp',xg:c.secondaryXg??.42,onTarget:true});}if(c.result==='goal'){if(c.review){const q=c.reviewTimeline;live('goal_pending',q.impact);live('onfield_decision',q.initial,{allowed:q.initialAllowed,reason:c.reason});if(!q.initialAllowed)live('foul_whistle',q.initial+.02,{reason:c.reason});live('var_start',q.start,{reviewType:'goal',reason:c.reason});live('review_replay',q.replayStart,{reason:c.reason});live('var_decision',q.decision,{reviewType:'goal',allowed:c.review==='allowed',reason:c.reason});live(c.review==='allowed'?'goal':'goal_disallowed',q.decision+.02,{reason:c.reason});if(c.review==='disallowed')live('foul_whistle',q.decision+.06,{reason:c.reason});if(c.review==='disallowed'&&c.contactFoul)live('foul',q.decision+.03,{team:c.team,actor:c.incident?.actor,victim:c.incident?.victim,reason:'attacking_foul'});}else live('goal',c.goalImpact??IMPACT);}else live(c.blocked?'block':c.result,IMPACT,{...(c.scene?.kind==='line'?{line:true}:{}),actor:c.blocked?c.physicalShot.contact?.actor:c.result==='save'?(1-c.team)*11:undefined});if(c.reboundAttempt&&!c.followUpGoal){live('shot',resolutionStart(c)+c.resolution.kickAt,{actor:c.resolution.actor,stage:'followUp',finish:'placed',xg:c.secondaryXg,onTarget:['goal','save'].includes(c.resolution.secondaryShot.result)});live(c.resolution.secondaryShot.result==='block'?'block':c.resolution.secondaryShot.result,resolutionStart(c)+c.resolution.kickAt+.7,{actor:c.resolution.secondaryShot.result==='save'?(1-c.team)*11:c.resolution.secondaryShot.result==='block'?c.resolution.secondaryShot.contact?.actor:c.resolution.actor,stage:'followUp'});}
  const ending=c.result==='goal'?(c.review==='disallowed'?'foul':'goal'):c.result==='wide'?'out':c.retain||c.resolution?.keeper?'keeper_hold':c.resolution?.recoveryPlan&&!c.resolution.recoveryPlan.out?'possession_recovered':'clearance_out';c.ending=ending;c.terminalAt=c.result==='goal'?(c.reviewTimeline?c.reviewTimeline.decision+.03:c.goalImpact??IMPACT):c.result==='wide'?IMPACT+.1:c.retain?IMPACT+.6:c.playEnd-.30;
  if(c.reboundAttempt&&!c.followUpGoal){const r=c.resolution;c.ending=r.tail?.out?'out':r.tail?.keeper?'keeper_hold':r.tail?.recoveryPlan&&!r.tail.recoveryPlan.out?'possession_recovered':r.tail?'clearance_out':'out';c.terminalAt=r.tail?resolutionStart(c)+r.tail.start+(r.tail.out?r.tail.outAt:r.tail.keeper?r.tail.contact+.4:r.tail.recoveryPlan?.kind==='carry'?r.tail.contact+1.3:r.tail.kickAt+1.5):resolutionStart(c)+r.kickAt+.8;}if(c.physicalShot?.exit&&!c.resolution?.recoveryPlan&&!c.followUpGoal&&!c.interception&&!c.offsideIncident){const exit=c.physicalShot.exit;c.ending=exit.kind;c.terminalAt=IMPACT+exit.time-c.physicalShot.impact;}live('attack_end',c.terminalAt,{ending:c.ending});
  if(c.reboundAttempt&&!c.followUpGoal){const r=c.resolution;if(r.tail?.out)live('ball_out',c.terminalAt);else if(r.tail){live(r.tail.keeper||r.tail.recoveryPlan?.kind==='carry'?'ball_secured':'clearance',resolutionStart(c)+r.tail.start+(r.tail.keeper?r.tail.contact:r.tail.kickAt),{actor:r.tail.actor,team:1-c.team});if(!r.tail.keeper&&(!r.tail.recoveryPlan||r.tail.recoveryPlan.out))live('ball_out',c.playEnd-.25);}else live('ball_out',c.playEnd-.3);}
  if(c.physicalShot?.exit&&!c.resolution?.recoveryPlan&&!c.followUpGoal&&!c.interception&&!c.offsideIncident){const exit=c.physicalShot.exit,at=IMPACT+exit.time-c.physicalShot.impact;live('ball_out',at,{restart:exit.kind});live(exit.kind,at+.12,{team:exit.kind==='corner'?c.team:1-c.team});c.ending=exit.kind;c.terminalAt=at;}
  if(c.retain)live('ball_secured',IMPACT+.6,{team:1-c.team});
  if(c.resolution&&c.resolution.handOut==null&&!c.followUpGoal&&!c.reboundAttempt){const r=c.resolution,plan=r.recoveryPlan,held=r.keeper||plan?.kind==='carry';live(held?'ball_secured':plan?.receiver!=null?'pass':'clearance',resolutionStart(c)+(held?r.contact+.2:r.kickAt),{team:Math.floor(r.actor/11),actor:r.actor,receiver:plan?.receiver,completed:r.receivedAt!=null,actionKind:plan?.kind});if(!r.keeper&&(!plan||plan.out))live('ball_out',c.playEnd-.35);}
  if(c.replay)emit('replay',c.replayStart);if(c.ruleReplay)emit('rule_replay',c.ruleReplay.start,{reason:c.ruleReplay.kind});if(c.incidentReplay)emit('rule_replay',c.incidentReplay.start,{reason:'foul'});}
  if(c.halfTimeStart!==undefined){events.push({type:'half',at:c.halfTimeStart+End.WHISTLE_AT,minute:45,endSequenceStart:c.halfTimeStart,panelAt:c.halfTimeStart+END_HOLD});if(KICKOFF)events.push({type:'kickoff',at:c.halfTimeStart+END_HOLD+HALF_HOLD,minute:45,half:2});}
 }
 // Bookings outside highlights stay in the same player/event ledger as the 11v11 replay.
 if(options.playProfile&&lineups&&!options.extraPeriod){
  const r=rngOf(seed^0x391be);
  for(const team of [0,1]){
   const used=new Set(events.filter(e=>e.team===team&&['yellow','red'].includes(e.type)).map(e=>e.actor));
   const need=clamp(Math.round(options.playProfile.sides[team].yellow+(r()+r()-1)*2.5),0,6)-used.size;
   for(let j=0;j<need;j++){
    const c=chances[Math.floor(r()*chances.length)];
    const available=[2,3,4,5,6,7,8,9,10].map(n=>team*11+n).filter(a=>!used.has(a));
    if(!available.length)break;
    const actor=available[Math.floor(r()*available.length)];used.add(actor);
    events.push({type:'yellow',team,actor,minute:c.minute,at:c.start+.05,background:true});
   }
  }
 }
 events.push({type:'fulltime',at:cursor+End.WHISTLE_AT,minute:94,endSequenceStart:cursor,panelAt:cursor+END_HOLD});if(Array.isArray(options.targetScore)){const actual=[0,0];for(const e of events)if(e.type==='goal')actual[e.team]++;const expected=options.targetScore.map(n=>Math.round(clamp(Number(n)||0,0,10)));if(actual.some((n,i)=>n!==expected[i])){const error=Error('Published score invariant failed');error.code='forecast-score';throw error;}}events.sort((a,b)=>a.at-b.at);events.forEach(e=>{e.videoAt=toVideoTime(e.at);if(e.actor!=null&&lineups){const context=chances.find(c=>e.at>=(c.sequenceStart??c.start)&&e.at<=c.start+c.length),active=context?.lineups||lineups,p=active[Math.floor(e.actor/11)]?.players[e.actor%11];if(p){e.playerId=p.id;e.playerName=p.name||p.shortName;e.number=p.number;e.role=p.slot.role;}}});{/* V446: who missed, who hit the post */let shot=null;for(const e of events){if(e.type==='shot')shot=e;else if(['wide','post','save','block'].includes(e.type)&&shot&&shot.team===e.team&&e.at-shot.at<6)e.shooterName=shot.playerName;}}
 // Full-clock individual pass sequences; no rescaling of the seven/eight visible highlights.
 const passing=Passing.create({home:teams[0],away:teams[1],seed:seed||22702,context:{venue:venue.mode}}),passKeys=Object.keys(passing.stats[0]),passFrames=new Float32Array(5641*2*passKeys.length),markers=events.filter(e=>['goal','corner','freeKick','penalty','half'].includes(e.type)).map(e=>({...e,time:e.minute*60})).sort((a,b)=>a.time-b.time);
 for(let second=0;second<=94*60;second++){passing.advance(second,markers);for(let side=0;side<2;side++)passKeys.forEach((key,k)=>passFrames[(second*2+side)*passKeys.length+k]=passing.stats[side][key]);}
 const supplement=fullClock(seed,options,events,passFrames,passKeys);
 function matchStatistics(played,minute){
  const stats=[0,1].map(()=>({shots:0,on:0,xg:0,corners:0,offsides:0,saves:0,fouls:0,yellow:0,red:0}));for(const e of played){if(e.type==='shot'){const chance=chances.find(a=>Math.abs(a.start+a.pre+(e.stage==='followUp'?resolutionStart(a)+(a.resolution?.kickAt??Infinity):SHOT)-e.at)<.01);stats[e.team].shots++;stats[e.team].xg+=e.xg??chance.xg;if(e.onTarget??(e.stage==='followUp'||['save','goal'].includes(chance.followUpGoal?chance.initialResult:chance.result)))stats[e.team].on++;}if(e.type==='goal_disallowed'){const chance=chances.find(a=>a.minute===e.minute&&a.team===e.team);stats[e.team].shots--;stats[e.team].on--;stats[e.team].xg=Math.max(0,stats[e.team].xg-chance.xg);}if(e.type==='foul')stats[e.team].fouls++;if(e.type==='red')stats[e.team].red++;if(e.type==='yellow'){stats[e.team].yellow=(stats[e.team].yellow||0)+1;}if(e.type==='corner')stats[e.team].corners++;if(e.type==='offside')stats[e.team].offsides++;if(e.type==='save')stats[1-e.team].saves++;}
  const ps=Math.min(5640,Math.floor(minute*60));
  stats.forEach((s,i)=>{passKeys.forEach((key,k)=>s[key]=passFrames[(ps*2+i)*passKeys.length+k]);s.accuracy=s.passes?Math.round(s.completedPasses/s.passes*100):0;});
  if(supplement){
   supplement(stats,minute);
   for(const [i,s] of stats.entries()){
    const scored=played.filter(e=>e.type==='goal'&&e.team!==i&&!e.ownGoal).length;
    s.saves=Math.max(0,stats[1-i].on-scored);
   }
  }
  return stats;
 }
 function statsAtMinute(minute, exactClock=false){
  const end=exactClock?clamp(minute,0,94):minute>=90?94:Math.max(0,minute);
  return matchStatistics(events.filter(e=>e.minute<=end),end);
 }
 /* V441: the wait of a settled finisher (up to 1.1 s) is left out of the picture. He and the ball stand still in it, but the
    other 21 kept moving and jumped on the first frame after it; they now cover that distance during the last second before. */
 function bridgeRelease(c,players,t){const q=c.quickRelease,span=1,soft=.16;if(q.to>=c.celebrationStart||t<q.from-span||t>q.to+soft)return;const id=c.team*11+Players.index(c,9);
  if(t<q.from){const k=smooth((t-q.from+span)/span),rate=6*((t-q.from+span)/span)*(1-(t-q.from+span)/span)/span,a=agentsAt(c.frames,q.from),b=agentsAt(c.frames,q.to);for(let i=0;i<22;i++){if(i===id)continue;const dx=b[i].x-a[i].x,dz=b[i].z-a[i].z,p=players[i];if(Math.hypot(dx,dz)<.02)continue;p.x+=dx*k;p.z+=dz*k;const vx=(p.vx||0)+dx*rate,vz=(p.vz||0)+dz*rate;p.vx=vx;p.vz=vz;p.speed=Math.hypot(vx,vz);p.travel=(p.travel||0)+Math.hypot(dx,dz)*k;}}
  if(t>q.from-soft&&t<=q.from||t>=q.to){const u=t<=q.from?(t-q.from+soft)/(2*soft):.5+(t-q.to)/(2*soft),v0=agentsAt(c.frames,q.from-soft)[id].speed,v1=agentsAt(c.frames,q.to+soft)[id].speed,p=players[id],v=lerp(v0,v1,u),h=Math.hypot(p.vx||0,p.vz||0);if(h>.2){p.vx*=v/h;p.vz*=v/h;}p.speed=v;}}
 /* V455 the players who celebrate ran through the referee: he steps aside once, to where nobody comes by */
 function refYield(c,time,local){if(c.refYield!==undefined)return c.refYield;c.refYield=null;const t0=time-(local-c.celebrationStart),D=Math.max(0,(c.celebration?.duration||0)-.05),rows=[];for(let s=0;s<=D;s+=.14){const q=sample(t0+s),r=q.officials[0];if(q.celebration)rows.push({w:(k=>k*k*(3-2*k))(clamp(s/1.4)),x:r.x,z:r.z,ps:q.players.filter(p=>!p.dismissed)});}
  const cost=(x,z)=>{let sum=0;for(const r of rows)for(const p of r.ps){const d=Math.hypot(r.x+x*r.w-p.x,r.z+z*r.w-p.z);if(d<1.5)sum+=(1.5-d)*(1.5-d)*4;}return sum;};if(cost(0,0)<1)return null;let best=null;for(let i=0;i<16;i++)for(const m of[1,1.7,2.5,3.5,5,7]){const x=Math.cos(i*Math.PI/8)*m,z=Math.sin(i*Math.PI/8)*m,v=cost(x,z)+m*.3;if(!best||v<best.v)best={v,x,z};}return c.refYield=best;}
 function sample(time){
  time=clamp(time,0,duration);const finished=time>=cursor-1e-8,activeTime=Math.min(time,cursor),halfChance=chances.find(c=>c.halfTimeStart!==undefined&&activeTime>=c.halfTimeStart&&activeTime<c.halfTimeStart+END_HOLD+HALF_HOLD),halftime=!!halfChance;let index=halftime?chances.indexOf(halfChance):chances.findIndex(c=>activeTime<c.start+c.length-1e-8);if(index<0)index=chances.length-1;
  const selectedChance=chances[index];if(selectedChance.opening&&activeTime>=selectedChance.sequenceStart&&activeTime<selectedChance.start){const base=sample(selectedChance.start);const state=TransitionPlay.state(base,selectedChance.opening,activeTime-selectedChance.sequenceStart,time,toVideoTime(time)),refs=selectedChance.openingRefs;
   if(refs?.length&&state.officials){const raw=officialAt(refs,activeTime-selectedChance.sequenceStart),dir=base.dir,flank=base.flank,r=raw[0];state.officials=state.officials.map((o,i)=>{if(i===0)return{...o,x:r.x*dir,z:r.z*dir*flank,heading:(flank<0?Math.PI-r.heading:r.heading)+(dir<0?Math.PI:0),travel:r.travel,gait:r.travel*5,speed:r.speed,pose:'run',lookAngle:undefined};if(i>2)return o;const a=raw[(dir>0?i-1:2-i)+1];return{...o,x:a.x*dir,travel:a.travel,gait:a.travel*5,speed:a.speed};});}return state;}
  const c=chances[index],local=clamp(activeTime-c.start,0,c.length),liveLocal=Math.max(0,local-c.pre),preReview=!!c.penaltyReview&&local<c.pre,preFoul=!!c.routineFoul&&local<c.pre,preIncident=local<c.pre,incidentReplaying=!!c.incidentReplay&&local>=c.incidentReplay.start&&local<c.incidentReplay.end,ruleReplaying=!!c.ruleReplay&&local>=c.ruleReplay.start&&local<c.ruleReplay.start+c.ruleReplay.duration,reviewTimeline=c.reviewTimeline,reviewReplaying=!!reviewTimeline&&liveLocal>=reviewTimeline.replayStart&&liveLocal<reviewTimeline.replayEnd,incidentAge=incidentReplaying?lerp(.35,1.12,clamp((local-c.incidentReplay.start)/(c.incidentReplay.end-c.incidentReplay.start))):Math.min(local,1.16),/* V441: the foul keeps its own clock; it used to stop at 1.16 and left the fallen player frozen in mid-air */incidentClock=incidentReplaying?incidentAge:local,penaltyChecking=preReview&&local>=1.35&&local<3.8,varAge=liveLocal-(reviewTimeline?.impact??IMPACT),goalChecking=!!reviewTimeline&&liveLocal>=reviewTimeline.start&&liveLocal<reviewTimeline.checkEnd,reviewing=penaltyChecking||goalChecking,replaying=(reviewReplaying||!!c.replay&&local>=c.replayStart-1e-8&&local<c.replayStart+c.replayDuration-1e-8)&&!finished,approved=c.result==='goal'&&(!c.review?liveLocal>=(c.goalImpact??IMPACT):liveLocal>=reviewTimeline.decision+.02&&c.review==='allowed'),pausedReview=c.review&&liveLocal>IMPACT;
  const physicsTime=ruleReplaying?lerp(c.ruleReplay.from,c.ruleReplay.to,clamp((local-c.ruleReplay.start)/1.15)):reviewReplaying&&c.reason==='offside'?lerp(Math.max(0,c.passRelease-.14),c.passRelease,clamp((liveLocal-reviewTimeline.replayStart)/.6)):reviewReplaying?lerp(c.reason==='foul'?1.75:Math.max(SHOT-.3,(c.goalImpact??IMPACT)-1.05),c.reason==='foul'?3.55:(c.goalImpact??IMPACT)+.6,clamp((liveLocal-reviewTimeline.replayStart)/REPLAY)):goalChecking&&c.reason==='offside'?c.passRelease:goalChecking&&c.reason==='foul'?2.85:replaying?lerp(c.followUpGoal?resolutionStart(c)+c.resolution.kickAt-.4:c.scene?Math.max(2.6,c.scene.release-.1):Math.max(3.45,c.quickRelease?.to||0),c.followUpGoal?c.goalImpact+.5:4.9,clamp((local-c.replayStart)/c.replayDuration)):pausedReview?Math.min((c.goalImpact??IMPACT)+.65,liveLocal):Math.min(liveLocal,c.offsideIncident?c.offsideIncident.stopAt:c.playEnd),canonical=agentsAt(preIncident?c.incidentFrames:c.frames,preIncident?incidentAge:physicsTime),b=ballAt(c,c.frames,physicsTime),secondHalf=c.minute>45,dir=(c.team===0?1:-1)*(secondHalf?-1:1),flank=c.flank,transform=p=>({x:p.x*dir,z:p.z*dir*flank,y:p.y||0});
  const joint=!preIncident&&c.resolution&&physicsTime>resolutionStart(c)?afterFrames(c):null;if(!preIncident&&!joint)steadyHeadings(c.frames,physicsTime,canonical,b);if(c.quickRelease&&!preIncident&&!replaying)bridgeRelease(c,canonical,physicsTime);
  /* V287 presentation: direction the kicker sends the ball (ball .10 s after contact vs at contact), so the body can use a turning-pass clip before contact. Read-only. */
  let kickAim=null;if(b.kick&&Number.isFinite(b.kick.at)){try{const b0=ballAt(c,c.frames,b.kick.at).ball,b1=ballAt(c,c.frames,b.kick.at+.10).ball,ax=(b1.x-b0.x)*dir,az=(b1.z-b0.z)*dir*flank;if(Math.hypot(ax,az)>.12)kickAim=Math.atan2(ax,az);}catch{}}
  if(c.resolution&&physicsTime>resolutionStart(c)){const ps=resolutionPlayers(c,physicsTime-resolutionStart(c));for(let i=0;i<22;i++)Object.assign(canonical[i],ps[i]);if(joint)steadyHeadings(joint.frames,physicsTime-joint.from,canonical,b);}
  const initialDecision=reviewTimeline&&liveLocal>=reviewTimeline.initial&&liveLocal<reviewTimeline.decision?{allowed:reviewTimeline.initialAllowed,reason:c.reason}:null;const pending=c.result==='goal'&&!!c.review&&varAge>=0&&varAge<.65;const celebrating=!!c.celebration&&local>=c.celebrationStart&&(local<c.replayStart||finished),celebrationAge=celebrating?Math.max(0,local-c.celebrationStart):0,celebrationStage=celebrating?c.celebration.stageAt(celebrationAge):null,groupAge=celebrating?Math.max(0,celebrationAge-c.celebration.runDuration):0;
  const chase=celebrating&&!finished?c.grab:null;
  if(celebrating){const seen=finished?0:Math.max(0,toVideoTime(activeTime)-toVideoTime(c.start+c.celebrationStart)),group=chase?chase.plan.sample(chase.v0+seen):c.celebration.sample(celebrationAge),runners=new Set(group.map(p=>p.id));if(chase)b.ball=chase.plan.ballAt(chase.v0+seen,b.ball);
   /* the last instant of the play, once per goal: from there everybody else slows down, turns and walks */
   c.eve??=sample(Math.max(0,c.start+c.celebrationStart-.004)).players.map(p=>{const h=p.heading-(dir<0?Math.PI:0),vx=(p.vx||0)*dir,vz=(p.vz||0)*dir*flank;return{id:p.id,team:p.team,keeper:p.keeper,dismissed:p.dismissed,x:p.x*dir,z:p.z*dir*flank,vx,vz,speed:p.speed||0,heading:flank<0?Math.PI-h:h};});
   for(const p of canonical){if(!runners.has(p.id))Object.assign(p,c.eve[p.id]);p.speed=runners.has(p.id)?0:p.speed;}
   c.rest??=(()=>{const v0=toVideoTime(c.start+c.celebrationStart),last=c.replayStart-c.celebrationStart;return End.aftermath(c.eve,{team:c.team,seed:seed+index*31,rate:PLAYBACK_RATE,runners,length:toVideoTime(c.start+c.replayStart)-v0,mood:c.grab?'chase':Celebration.crushing(c.minute,c.scoreBefore,c.team)?'crushed':null,group:a=>c.grab?c.grab.plan.sample(c.grab.v0+a):c.celebration.sample(Math.max(0,Math.min(last,fromVideoTime(v0+a)-c.start-c.celebrationStart))),target:{x:c.celebration.target.x*dir,z:c.celebration.target.z*dir*flank}});})();
   for(const p of [...group,...c.rest(seen)])Object.assign(canonical[p.id],p);}
  if(preIncident){const t=incidentClock,a=canonical[c.team*11+Players.index(c,9)],d=canonical[(1-c.team)*11+3],bx=preFoul?30.8:40.2,bz=preFoul?5:2.2,run=FOUL.run*Math.min(t,FOUL.at),left=FOUL.at-Math.min(t,FOUL.at),after=Math.max(0,t-FOUL.at),glide=FOUL.glide*(1-Math.exp(-after*FOUL.slide/FOUL.glide)),hx=Math.sin(FOUL.angle),hz=Math.cos(FOUL.angle);
   Object.assign(a,{x:bx+1.1-FOUL.run*left,z:bz,vx:t<FOUL.at?FOUL.run:0,vz:0,heading:Math.PI/2,speed:t<FOUL.at?FOUL.run:0,travel:run});Object.assign(d,{x:bx+1.1-FOUL.reach*hx+hx*(glide-FOUL.slide*left),z:bz-FOUL.reach*hz+hz*(glide-FOUL.slide*left),vx:hx*(after?0:FOUL.slide),vz:hz*(after?0:FOUL.slide),heading:FOUL.angle,speed:after?0:FOUL.slide,travel:FOUL.slide*Math.min(t,FOUL.at)+glide});
   b.ball=t<FOUL.at?foot(a,t):point(bx+1.65+2.4*(1-Math.exp(-after*1.35)),bz-.3-.5*(1-Math.exp(-after*1.35)),BALL);b.kick=null;b.owner=t<FOUL.at?a.id:null;for(const p of canonical)if(p!==a&&p!==d&&incidentAge>.88)p.speed*=1-clamp((incidentAge-.88)/.28);}

  const receipts=possessionPlan(c)||[],r=c.resolution,secondShot=!!r?.secondaryShot&&physicsTime>=resolutionStart(c)+r.kickAt,keeperShot=secondShot?resolutionStart(c)+r.kickAt:SHOT,keeperPhysical=secondShot?r.secondaryShot:c.physicalShot,keeperImpact=keeperShot+(keeperPhysical?.keeperTouch?.time!=null?.7*keeperPhysical.keeperTouch.time/keeperPhysical.impact:.7),saveKind=secondShot?r.secondaryShot.result:c.followUpGoal?c.initialResult:c.result,savePoint=keeperPhysical?.keeperTouch||(secondShot?r.secondaryShot.contact:c.physicalShot?.contact),saveOrigin=secondShot?(r.keeperSaveOrigin??=resolutionPlayers(c,r.kickAt)[(1-c.team)*11]):(c.keeperSaveOrigin??=agentsAt(c.frames,IMPACT)[(1-c.team)*11]),saveTarget=c.physicalPlay&&savePoint?savePoint.z-saveOrigin.z:c.target,keeperBlocked=secondShot?r.secondaryShot.result==='block':c.blocked,keeperHolding=c.retain&&physicsTime>=IMPACT||r?.keeper&&physicsTime>=resolutionStart(c)+r.contact||r?.tail?.keeper&&physicsTime>=resolutionStart(c)+r.tail.start+r.tail.contact;
  let players=canonical.map(p=>{const own=p.team===c.team,i=p.id%11,visualTime=physicsTime,celebrate=own&&(approved||pending)&&!replaying&&!halftime&&i!==0,elapsedKick=physicsTime-(b.kick?.at||0),dive= !own&&p.keeper&&!keeperBlocked?clamp((visualTime-keeperShot-.16)/.54)*clamp((keeperImpact+1.6-visualTime)/.85):0;return{...p,...transform(p),vx:(p.vx||0)*dir,vz:(p.vz||0)*dir*flank,decision:AI.decision(c,p.id,physicsTime)?.mode||null,energy:c.ai?AI.energy(c,p.id):1,backpedal:p.speed>.5&&Math.sin(p.heading)*p.vx+Math.cos(p.heading)*p.vz<-.4,finish:c.finish,saveStyle:c.saveStyle,saveHeight:savePoint?.y??(c.result==='save'?1:c.finish==='chip'?1.82:c.finish==='curl'?1.7:.65),goalScorer:p.id===(c.celebration?.scorer??c.team*11+Players.index(c,9)),celebrationStyle:c.celebrationStyle||'armsWide',celebrationVariant:c.celebrationVariant||0,celebrationRun:c.celebration?.runDuration||0,celebrationSlideEnd:c.celebration?.scorerArrival||0,celebrationSlideLead:c.celebration?.clock?(c.celebrationSlides?c.celebration.slideLead:0):undefined,celebrationSoloStart:c.celebration?.soloStart||0,celebrationSoloEnd:c.celebration?.soloEnd||0,celebrationStage:celebrating?(celebrationStage==='join'?'run':celebrationStage):'reaction',keeperSet:!own&&p.keeper&&visualTime>SHOT-.7&&visualTime<SHOT+.18,saveReach:!own&&p.keeper&&!keeperBlocked&&keeperHolding?1:!own&&p.keeper&&(saveKind==='save'||keeperPhysical?.keeperTouch)?clamp(1-Math.abs(visualTime-keeperImpact)/.36):0,bodyLean:(c.pattern==='dribble'&&own&&i===Players.index(c,7)?Math.sin(p.travel*2*Math.PI/2.15)*.025*clamp(p.speed/3):0)+clamp(p.speed/6)*Math.sin(angleDelta(p.heading,Math.atan2(p.vx,p.vz)))*.15,heading:(flank<0?Math.PI-p.heading:p.heading)+(dir<0?Math.PI:0),speed:reviewing||!replaying&&c.review==='disallowed'&&liveLocal>(reviewTimeline?.decision??IMPACT)?0:p.speed,gait:p.travel*2*Math.PI/2.15,lookAngle:clamp(angleDelta(p.heading,Math.atan2(b.ball.x-p.x,b.ball.z-p.z)),-.65,.65)*(flank<0?-1:1),receiveContact:Number.isFinite(p.receivedAt)?p.receivedAt:null,receiveFoot:flank<0&&p.receiveFoot?(p.receiveFoot==='left'?'right':'left'):p.receiveFoot,receivePoint:p.receivePoint?{x:p.receivePoint.x*dir,y:p.receivePoint.y,z:p.receivePoint.z*dir*flank}:null,receiving:Number.isFinite(p.receivedAt)?Math.abs(physicsTime-p.receivedAt)<.18:own&&(receipts.length?receipts.some(pass=>pass[1]===i&&(pass[4]??.1)<1&&Math.abs(physicsTime-pass[3])<.16):i===Players.index(c,7)&&Math.abs(physicsTime-(c.pattern==='switch'?2.1:1.5))<.18),pressing:!own&&!p.keeper&&distance(p,b.ball)<4,moving:p.speed>.25,kickAim:b.kick?.id===p.id?kickAim:null,kicking:b.kick?.id===p.id&&elapsedKick>-.22&&elapsedKick<.30&&!(i===Players.index(c,9)&&c.finish==='header'&&visualTime<SHOT+.3),strikePoint:b.kick?.id===p.id&&p.strikePoint&&Math.abs((p.strikeAt??-100)-b.kick.at)<.001?{x:p.strikePoint.x*dir,y:p.strikePoint.y,z:p.strikePoint.z*dir*flank}:null,kickPhase:clamp((elapsedKick+.22)/.52),headingBall:own&&i===Players.index(c,9)&&c.finish==='header'&&visualTime>SHOT-.34&&visualTime<SHOT+.22,wallSet:!own&&c.pattern==='freeKick'&&c.wallIds?.includes(p.id)&&visualTime<SHOT+.6,wallJump:!own&&c.wallIds?.includes(p.id)&&c.pattern==='freeKick'?Math.sin(clamp((visualTime-SHOT-.08)/.55)*Math.PI)*.20:0,aerialContest:!own&&i===3&&['cross','corner','overlapCross','earlyCross'].includes(c.pattern)&&distance(p,canonical[c.team*11+Players.index(c,9)])<3?Math.sin(clamp((visualTime-SHOT+.24)/.50)*Math.PI)*.22:0,jump:own&&i===Players.index(c,9)&&['cross','corner','overlapCross','earlyCross'].includes(c.pattern)?Math.max(0,Math.sin(clamp((visualTime-SHOT+.34)/.56)*Math.PI))*.32:0,celebrate,celebrationTime:celebrating?(c.celebration.clock?.(celebrationAge)??celebrationAge):pending?varAge:approved?Math.max(0,liveLocal-IMPACT-(c.review?REVIEW:0)):0,push:c.contactFoul&&own&&i===Players.index(c,9)?Math.sin(clamp((physicsTime-2.4)/.4)*Math.PI):0,fall:c.contactFoul&&!own&&i===3&&physicsTime>=2.65?clamp((physicsTime-2.65)/.24):preIncident&&own&&i===Players.index(c,9)?clamp((incidentClock-.72)/.28):0,tackleMode:preIncident?'slide':'standing',tackle:c.pattern==='turnover'&&own&&i===Players.index(c,5)?Math.sin(clamp((visualTime-.3)/1)*Math.PI)*.65:preIncident&&!own&&i===3?Math.sin(clamp((incidentClock-.35)/1.2)*Math.PI):0,dive,diveSide:flank*(c.pattern==='penalty'&&c.keeperDecision?.mode==='guess'?c.keeperDecision.side:Math.sign(c.pattern==='penalty'&&c.result==='goal'&&!c.physicalPlay?-saveTarget:saveTarget)),disappointed:(!own&&approved||own&&c.review==='disallowed'&&liveLocal>(reviewTimeline?.decision??IMPACT+REVIEW))&&!p.keeper};});
  for(const p of players){const own=p.team===c.team,d=distance(canonical[p.id],b.ball),next=receipts.find(pass=>pass[1]===p.id%11&&pass[2]>physicsTime&&pass[2]-physicsTime<.7);
   const visualMotion=!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.keeper&&!p.fall?joint?groundMotion(joint.frames,physicsTime-joint.from,p.id):groundMotion(c.frames,physicsTime,p.id):null;if(visualMotion){p.gaitSteps=visualMotion.steps;p.gait=visualMotion.travel*2*Math.PI/2.15;p.vx=visualMotion.vx*dir;p.vz=visualMotion.vz*dir*flank;p.backpedal=p.speed>.5&&Math.sin(p.heading)*p.vx+Math.cos(p.heading)*p.vz<-.4;}
   if(own&&!p.keeper&&!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.fall){for(const h of heelsOf(c)){const u=physicsTime-h.at;if(h.id!==p.id||u<-.62||u>.62)continue;const x=(dir<0?Math.PI:0)+(flank<0?Math.PI-h.heading:h.heading),k=smooth((u+.62)/.30)*(1-smooth((u-.22)/.40));p.heading+=Math.atan2(Math.sin(x-p.heading),Math.cos(x-p.heading))*k;p.backpedal=false;const g=smooth((u+.6)/.52)*(1-smooth(u/.6));p.x+=h.sx*g*dir;p.z+=h.sz*g*dir*flank;p.heel={u,point:{...transform({x:h.point.x,z:h.point.z}),y:h.point.y},foot:h.left!==(flank<0)?'left':'right'};p.kicking=false;break;}for(const f of feintsOf(c)){const u=physicsTime-f.at;if(f.id===p.id&&u>-.6&&u<.7){p.feint={u,side:f.side*flank};break;}}}
   if(!own&&!p.keeper&&!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.fall)for(const f of feintsOf(c)){const u=physicsTime-f.at-.08;if(f.rival===p.id&&u>0&&u<.9){p.stumble={age:u,side:-f.side*flank,size:.9};break;}}
   if(!p.keeper&&!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.fall&&!p.tackle&&physicsTime>0)for(const f of strugglesOf(c)){const u=physicsTime-f.at,hit=f.kind==='shoulder',me=f.on===p.id;if(f.on==null||u<=0||u>1.05||!(me||hit&&f.id===p.id)||p.kicking)continue;const g=me?1:-1;if(!hit)continue;p.jolt={age:u,x:f.x*g*dir,z:f.z*g*dir*flank,size:f.size*(me?1:.85)};break;}
   if(!p.keeper&&!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.fall&&!p.tackle&&!p.stumble&&!p.jolt&&physicsTime>0)for(const f of bumpsOf(c)){const u=physicsTime-f.at;if(f.id===p.id&&u>0&&u<1.05){p.jolt={age:u,x:f.x*dir,z:f.z*dir*flank,size:f.size};if(f.size>.82&&u<.9)p.stumble={age:u,side:(p.jolt.x*Math.cos(p.heading)-p.jolt.z*Math.sin(p.heading))>0?1:-1,size:.6};break;}}
   if(c.transitionOrigin?.winner===p.id){const age=physicsTime-c.transitionOrigin.at;if(age>-.28&&age<.20){p.tackle=Math.sin((age+.28)/.48*Math.PI)*(c.transitionOrigin.touch ? .45 : .20);if(c.transitionOrigin.touch)p.tackleAge=age;}}
   if(!own&&!p.keeper&&!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.tackle&&!p.blocking&&!p.fall)for(const f of strugglesOf(c)){if(f.kind==='shoulder'||f.id!==p.id||Math.abs(physicsTime-f.at)>.6)continue;const u=physicsTime-f.at;if(f.kind==='reach'){p.tackle=.9*(1-smooth((Math.abs(u)-.09)/.5));p.tackleAge=u+.06;p.tackleMode=f.mode;p.reachPoint={...transform({x:f.x,z:f.z}),y:.12};}else{const b=transform({x:f.bx,z:f.bz});p.blocking=1-smooth((Math.abs(u)-.15)/.45);p.blockStyle=f.style;p.blockSide=(b.x-p.x)*Math.cos(p.heading)-(b.z-p.z)*Math.sin(p.heading)>=0?1:-1;}break;}
   if(p.tackle&&!preIncident&&!Number.isFinite(p.tackleAge)&&distance(p,transform(b.ball))>1.9)p.tackle=0;/* V441: the turnover pose played on a defender 15-25 m away from the ball: a slide tackle at nobody */
   if(chase){p.celebrate=false;p.photoPose=false;if(!chase.plan.ids.includes(p.id))p.gather=p.carry=undefined;}
   if(celebrating&&!chase&&p.goalScorer&&celebrationStage==='solo'){p.photoPose=false;p.photoVariant=c.celebrationVariant%4;p.heading=Math.atan2(c.celebration.target.media.x-p.x,c.celebration.target.media.z-p.z);}
   if(celebrating&&p.celebrate&&celebrationStage==='group'&&!p.goalScorer&&!p.groupKind&&!p.manner&&p.id%3!==0){const lead=players.find(q=>q.goalScorer);p.heading=Math.atan2(lead.x-p.x,lead.z-p.z);}
   if(r&&physicsTime>resolutionStart(c)&&!replaying){const carrier=r.tail&&physicsTime>=resolutionStart(c)+r.tail.start?r.tail.actor:r.actor,opponent=p.team!==players[carrier].team;p.pressing=opponent&&!p.keeper&&distance(p,transform(b.ball))<7;p.decision=p.pressing?'counterPress':opponent?'cover':'support';}
   if(r?.touches&&!replaying){const age=physicsTime-resolutionStart(c);p.receiving=p.receiving||r.touches.some(a=>a.actor===p.id&&['control','receive'].includes(a.kind)&&Math.abs(age-a.at)<.16);}
   if(!preIncident&&!celebrating&&!p.keeper&&physicsTime>.08){const prior=agentsAt(c.frames,Math.max(0,physicsTime-.08))[p.id];p.bodyLean+=PlayerMotion.turnLean(canonical[p.id],prior)*flank;}
   p.pressWeight=p.pressing?smooth(((r&&physicsTime>resolutionStart(c)&&!replaying?7:4)-distance(p,transform(b.ball)))/1.5):0;
   p.askPass=own&&!p.keeper&&!!next&&d>5&&d<32&&!preIncident&&physicsTime<SHOT;
   p.askPassWeight=p.askPass?smooth((.7-(next[2]-physicsTime))/.18)*smooth((next[2]-physicsTime)/.18):0;
   const scanPass=own&&['DM','CM','AM'].includes(c.ai?.profiles[p.id]?.role)?receipts.find(pass=>pass[1]===p.id%11&&physicsTime>pass[3]-.65&&physicsTime<pass[3]-.25):null;p.scan=scanPass?Math.sin((physicsTime-scanPass[3]+.65)/.4*Math.PI)**2*.42*(p.id%2?1:-1):0;
   p.missed=own&&p.id%11===Players.index(c,9)&&['wide','post','save'].includes(c.result)&&physicsTime>IMPACT+.22&&!c.followUpGoal&&!c.retain&&!replaying?Math.sin(clamp((physicsTime-IMPACT-.22)/1.8)*Math.PI):0;
   if(!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.fall&&!p.tackle){
    if(p.headingBall){p.headingAge=p.headerAge=physicsTime-SHOT;const u=(p.headerAge+.34)/.56;p.jump=.312*4*u*(1-u);}
    if(p.keeperSet&&!p.dive)p.setLoad=smooth((physicsTime-SHOT+.34)/.26)*smooth((SHOT+.16-physicsTime)/.18);
    if(visualMotion&&b.owner===p.id&&!p.keeper&&!p.kicking&&!p.receiving&&!p.headingBall&&!['corner','freeKick','penalty'].includes(c.pattern)&&physicsTime<SHOT)
     p.carryBalance=clamp(visualMotion.speed/5)*Math.sin(Math.PI*visualMotion.steps);
   }
   if(p.keeper&&p.saveStyle==='foot')p.saveReach=0;
   if(p.keeper&&p.team!==c.team&&!preIncident&&!reviewing&&!celebrating&&!halftime&&physicsTime>IMPACT){const held=c.retain?c.result==='save':(x=>x?.stage==='hold'&&x.actor===p.id)(resolutionState(c,physicsTime,replaying));const hand=c.resolution?.handOut!=null?physicsTime-c.resolution.start-c.resolution.handOut:null;if(held&&!(hand>-HAND.wind+.1))p.cradle=PlayerMotion.gathered(canonical[p.id],b.ball);if(hand>-HAND.wind&&hand<.5){p.handThrow=hand/.5;if(hand<0)p.keeperHands=true;}}
   p.organize=p.keeper&&!own&&['corner','freeKick'].includes(c.pattern)&&physicsTime<.7;p.organizeWeight=p.organize?smooth(physicsTime/.15)*smooth((.7-physicsTime)/.22):0;
   if(!preIncident&&!reviewing&&!celebrating&&!halftime&&!p.keeper&&!p.kicking&&!p.receiving&&!p.headingBall&&!p.fall&&!p.tackle){const motion=visualMotion||groundMotion(c.frames,physicsTime,p.id);p.speed=motion.speed;p.turnRate=(motion.turnRate||0)*flank;p.accel=motion.accel||0;p.moving=p.speed>.25;}
   const near=canonical.reduce((d,q)=>q.id===p.id||q.dismissed?d:Math.min(d,distance(q,canonical[p.id])),Infinity);p.balance=!p.keeper&&!p.fall&&!p.kicking?.045*smooth((.94-near)/.22)*smooth((p.speed-1)/1.5):0;
  }if(celebrating)for(const p of players){p.gaitSteps=undefined;if(p.manner){p.gait=0;p.backpedal=false;p.lookAngle=0;}for(const key of ['kicking','headingBall','receiving','pressing','keeperSet','wallSet','askPass','organize','disappointed'])p[key]=false;for(const key of ['kickPhase','blocking','wallJump','aerialContest','jump','fall','tackle','dive','saveReach','push','balance','missed','bodyLean'])p[key]=0;}
  /* V453 the mates who reach the scorer first do not stand behind him with hanging arms: they clap, punch the air and hop until the arms go round him */
  if(celebrating&&!replaying)for(const p of players){if(!p.celebrate||p.goalScorer||p.manner||p.hug?.length||p.keeper||p.gather)continue;const n=k=>{const x=Math.sin(p.id*12.9898+(c.minute||0)*4.137+k*78.233)*43758.5453;return x-Math.floor(x);},still=1-smooth((p.speed-.5)/1.5);if(still<.01)continue;const kind=n(1);p.manner={stand:kind<.42?'up':'wild',walk:null,run:null,w:still*.96,mirrored:n(2)>.5,at:n(3)*7,jump:kind>.7?.10+.10*n(4):0,since:(p.celebrationTime||0)*.62+n(5)};}
  if(c.pullIncident&&!preIncident&&!celebrating){const f=c.pullIncident,a=players[f.actor],v=players[f.victim];a.push=0;a.tackle=0;a.shirtPull=smooth((physicsTime-f.start)/(f.grip-f.start))*(1-smooth((physicsTime-2.70)/(f.release-2.70)));a.foulVictimId=f.victim;v.fall=smooth((physicsTime-f.at)/.52);v.fallAge=Math.max(0,physicsTime-f.at);v.fallDirection='backward';v.shirtTug=a.shirtPull;if(v.fall){v.kicking=false;v.receiving=false;v.gait=0;v.moving=false;}}
  players=players.map(p=>Players.decorate(p,c.lineups||lineups));if(c.scrum&&!preIncident&&!reviewing&&!celebrating&&!halftime&&physicsTime<SHOT+.4)Scrum.dress(players,c.scrum,physicsTime);if(Scrum&&!options.summaryOnly&&c.result!=='goal'&&!preIncident&&!reviewing&&!celebrating&&!halftime&&!c.offsideIncident&&!c.review&&physicsTime>IMPACT)Scrum.react(players,{t:(physicsTime-IMPACT)/PLAYBACK_RATE,team:c.team,shooter:c.team*11+Players.index(c,9),hero:c.result==='block'?(c.blockerId??null):null,goal:{x:52.5*dir,z:0},seed:(c.minute||0)*7+index});if(c.scene&&!celebrating&&!halftime)scenePose(c,players,physicsTime,flank);settleContact(players,c,physicsTime,preIncident,incidentClock,transform);const pregame=Pregame.at(time,introAt,PLAYBACK_RATE,preMatchPlan);let kickoff=null;if(KICKOFF){const second=chances.find(a=>a.halfTimeStart!==undefined),start2=second?second.halfTimeStart+END_HOLD+HALF_HOLD:Infinity,half=time>=OPEN&&time<OPEN+KICKOFF?1:time>=start2&&time<start2+KICKOFF?2:0;if(half)kickoff=Players.kickoff(lineups,half,time-(half===1?OPEN:start2),openingTeam);}if(kickoff)players=kickoff.players;if(pregame){players=Players.kickoff(lineups,1,0,openingTeam).players;if(pregame.ceremony)for(const team of[0,1]){const side=team?1:-1,group=players.filter(p=>p.team===team).sort((a,b)=>Number(b.isCaptain)-Number(a.isCaptain)||Number(b.keeper)-Number(a.keeper)||a.id-b.id);group.forEach((p,i)=>{p.x=side*(4.4+i*1.8);p.z=13.8;p.heading=0;p.speed=0;p.moving=false;p.kicking=false;p.receiving=false;p.ceremony=true;});}}const offsideStopped=!!c.offsideIncident&&liveLocal>=c.offsideIncident.stopAt;if(offsideStopped&&!ruleReplaying){for(const p of players){p.kicking=false;p.headingBall=false;p.speed=0;p.moving=false;}}
  const played=events.filter(e=>e.at<=time+1e-8),score=[0,0];
  for(const e of played)if(e.type==='goal')score[e.team]++;
  const previous=c.substitutions?.length&&time>=c.substitutionStart&&time<c.sequenceStart?Subs.at(c,time).minute/* V331: the clock shows the substitution minute while the change is made */:index?Math.max(chances[index-1].minute,c.minute>45?45:0):0,minute=kickoff?(kickoff.half===1?0:45):time<OPEN?0:finished?94:halftime?45:c.opening&&activeTime>=c.start?c.minute:lerp(previous,c.minute,clamp(c.pre?local/(c.pre+IMPACT):liveLocal/IMPACT));
  const stats=matchStatistics(played,minute);
  const dismissed=new Set(played.filter(e=>e.type==='red').map(e=>e.actor));
  for(const id of dismissed){const missing=players[id];missing.dismissed=true;for(const p of players)if(p.team===missing.team&&!p.keeper&&p.id!==id&&!dismissed.has(p.id)&&!celebrating){const gap=Math.hypot(p.x-missing.x,p.z-missing.z);if(gap<16){const cover=.12*(1-gap/16);p.x+=(missing.x-p.x)*cover;p.z+=(missing.z-p.z)*cover;}}}
  const rawOfficials=officialAt(c.refFrames,physicsTime),ref={...rawOfficials[0],...transform(rawOfficials[0]),heading:(flank<0?Math.PI-rawOfficials[0].heading:rawOfficials[0].heading)+(dir<0?Math.PI:0),lookAngle:Number.isFinite(rawOfficials[0].lookAngle)?(flank<0?-1:1)*rawOfficials[0].lookAngle:undefined,y:0,gait:rawOfficials[0].travel*5,speed:reviewing||finished?0:rawOfficials[0].speed,pose:reviewing?'review':initialDecision?.allowed===false&&!replaying?'disallow':c.penaltyReview&&local>=3.8&&local<PRE+.6?'penalty':reviewTimeline&&liveLocal>=reviewTimeline.signalStart&&liveLocal<reviewTimeline.decision?'screenSignal':reviewTimeline&&liveLocal>=reviewTimeline.decision?(c.review==='allowed'?'confirm':'disallow'):c.pattern==='freeKick'&&liveLocal<.9&&!c.card&&!richProfile(options.animationProfile)/* V455 no card without a booking */?'yellow':'run'};
  if(c.card&&preIncident&&local>=c.cardAt){ref.pose=c.card;ref.cardActor=c.cardActor;}
  if(preIncident&&!penaltyChecking){const victim=players[c.team*11+Players.index(c,9)];ref.x=victim.x-5*dir;ref.z=victim.z+5;ref.speed=0;ref.pose=c.card&&local>=c.cardAt?c.card:local>.88?(preFoul?'confirm':'penalty'):'run';ref.heading=Math.atan2(victim.x-ref.x,victim.z-ref.z);}
  const reviewAge=penaltyChecking?local-1.35:liveLocal-(reviewTimeline?.start??IMPACT+.9),monitorCut=(penaltyChecking||goalChecking&&c.reason==='foul')&&reviewAge>.75;if(monitorCut){ref.x=0;ref.z=34.4;ref.heading=0;ref.pose=reviewAge<1.65?'monitor':'screenSignal';}
  const decisionAge=reviewTimeline?liveLocal-reviewTimeline.decision:Infinity,signalAge=reviewTimeline?liveLocal-reviewTimeline.signalStart:Infinity;
  const cardPlayer=c.cardActor!=null?players[c.cardActor]:null,cardCut=c.card&&cardPlayer&&!pregame&&!kickoff&&!replaying&&preIncident&&local>=c.cardAt&&local<c.cardAt+3?{type:c.card,actor:c.cardActor,team:cardPlayer.team,playerId:cardPlayer.playerId,playerName:cardPlayer.playerName,number:cardPlayer.number,age:(local-c.cardAt)/PLAYBACK_RATE,duration:Math.min(2,(Math.min(c.cardAt+3,c.pre)-c.cardAt)/PLAYBACK_RATE),secondYellow:!!c.secondYellow}:null;
  const refereeCut=!!reviewTimeline&&!replaying&&((goalChecking&&reviewAge<.72)||(signalAge>=0&&decisionAge<1.05));
  if(refereeCut){ref.speed=0;ref.gait=0;ref.signalProgress=clamp(signalAge/1.3);ref.decisionAge=Math.max(0,decisionAge);ref.heading=Math.atan2(-ref.x,-ref.z);if(goalChecking)ref.pose='review';}
  if(!c.review&&c.result==='goal'&&liveLocal>=(c.goalImpact??IMPACT)&&liveLocal<(c.goalImpact??IMPACT)+1.1&&!replaying){ref.pose='confirm';ref.speed=0;ref.heading=Math.atan2(-ref.x,-ref.z);}
  if(cardCut){{const q=cardCut.type==='red'?clamp((cardCut.age-.35)/.4):0;cardPlayer.manner={stand:'calm',hands:q>0?'head':null,grip:q*q*(3-2*q),w:1};}/* the others keep out of this picture */for(const p of players){if(p===cardPlayer||p.dismissed)continue;const x=p.x-cardPlayer.x+.9*dir,z=p.z-cardPlayer.z-.6,d=Math.hypot(x,z)||1,least=p.fall||p.id===c.team*11+Players.index(c,9)?1.9:4.4;if(d<least){p.x+=x/d*(least-d);p.z+=z/d*(least-d);}if(d<10&&least>3){/* nobody stands exactly behind one of the two */const ax=-.757*dir,az=.653,k=(p.x-cardPlayer.x)*ax+(p.z-cardPlayer.z)*az,to=Math.abs(k)<1?(k<0?-1:.95):Math.abs(k-1.91)<1?(k>1.91?2.95:.95):k;p.x+=ax*(to-k);p.z+=az*(to-k);}}cardPlayer.gait=0;cardPlayer.noAct=true;cardPlayer.fall=0;cardPlayer.tackle=0;cardPlayer.push=0;cardPlayer.dismissed=false;cardPlayer.speed=0;cardPlayer.moving=false;cardPlayer.kicking=false;cardPlayer.celebrate=false;ref.x=cardPlayer.x-1.45*dir;ref.z=cardPlayer.z+1.25;ref.speed=0;ref.gait=0;ref.pose=cardCut.type;ref.heading=Math.atan2(cardPlayer.x-ref.x,cardPlayer.z-ref.z);cardPlayer.heading=Math.atan2(ref.x-cardPlayer.x,ref.z-cardPlayer.z);}
  if(celebrating&&!replaying&&!finished&&!halftime){const y=refYield(c,time,local);if(y){const s=clamp((local-c.celebrationStart)/1.4),q=s*s*(3-2*s),v=s<1?6*s*(1-s)/1.4*Math.hypot(y.x,y.z):0;ref.x+=y.x*q;ref.z+=y.z*q;ref.travel+=Math.hypot(y.x,y.z)*q;ref.gait=ref.travel*5;if(v>.5&&ref.speed<v){ref.speed=v;ref.heading+=angleDelta(ref.heading,Math.atan2(y.x,y.z))*Math.min(1,v);}}}
  const assistants=[0,1].map(i=>{const source=rawOfficials[(dir>0?i:1-i)+1];return{...source,x:source.x*dir,z:i?-35.4:35.4,y:0,heading:i?0:Math.PI,gait:source.travel*5,pose:'assistant',speed:reviewing||finished?0:source.speed};});
  if(offsideStopped){ref.pose='indirect';ref.speed=0;const assistant=assistants.find(a=>Math.sign(a.x||dir)===dir)||assistants[0];assistant.pose='offside';assistant.speed=0;assistant.x=c.offsideIncident.receiver.x*dir;}const substitution=Subs.at(c,activeTime);if(substitution){for(const p of players){p.speed=0;p.moving=false;p.kicking=false;p.celebrate=false;}players[substitution.team*11+substitution.slot].substitutionHidden=true;}const fourth={x:substitution?-3.35:-3.6,z:substitution?35.55:36.8,y:0,heading:Math.PI,gait:0,speed:0,pose:'fourth',board:substitution?{out:substitution.out.number,in:substitution.incoming.number}:minute>90?'+4':minute>=45&&minute<46?'+2':null};
  if(pregame?.ceremony){[ref,...assistants].forEach((p,i)=>Object.assign(p,{x:i===0?0:i===1?-1.7:1.7,z:13.8,y:0,heading:0,speed:0,gait:0,pose:'ceremony'}));}const prior=ballAt(c,c.frames,Math.max(0,physicsTime-.012)),velocity=preIncident?{x:0,y:0,z:0}:{x:(b.ball.x-prior.ball.x)/.012*dir,y:(b.ball.y-prior.ball.y)/.012,z:(b.ball.z-prior.ball.z)/.012*dir*flank},ballSpeed=Math.hypot(velocity.x,velocity.y,velocity.z);
  const ballTrace=!preIncident&&!reviewing&&((physicsTime>=SHOT&&physicsTime<IMPACT+1)||(c.resolution&&!c.resolution.keeper&&physicsTime>resolutionStart(c)+c.resolution.kickAt&&physicsTime<resolutionStart(c)+c.resolution.kickAt+c.resolution.flight))?Array.from({length:5},(_,i)=>transform(ballAt(c,c.frames,Math.max(SHOT,physicsTime-(4-i)*.026)).ball)):[];const state={offsideEvidence:!!(c.reason==='offside'&&(goalChecking||reviewReplaying)),refereeCut,cardCut,matchPresentation,preMatchPlan,outOfPlay:c.boundaryBall&&physicsTime>=c.boundaryBall.start?{kind:c.boundaryBall.kind,age:physicsTime-c.boundaryBall.start,exit:transform(c.boundaryBall.exit)}:null,substitution,pregame,venueInfo,initialDecision,ruleReplay:ruleReplaying?{kind:'offside',snapshot:c.offsideIncident,progress:(local-c.ruleReplay.start)/c.ruleReplay.duration}:incidentReplaying?{kind:'foul',progress:(local-c.incidentReplay.start)/(c.incidentReplay.end-c.incidentReplay.start)}:null,offside:offsideStopped?{...c.offsideIncident}:null,resolution:resolutionState(c,physicsTime,replaying),lineups:c.lineups||lineups,kickoff,ballTrace: kickoff||pregame?[]:ballTrace,time,duration,presentationTime:toVideoTime(activeTime),activeVideoDuration,goalCelebration:approved&&!finished&&!halftime,celebration:celebrating?{team:c.team,crushed:!c.grab&&Celebration.crushing(c.minute,c.scoreBefore,c.team),grab:chase?{carrier:chase.plan.fetcher,mates:chase.plan.ids.slice(1),age:chase.v0+Math.max(0,toVideoTime(activeTime)-toVideoTime(c.start+c.celebrationStart)),pickAt:chase.plan.pickAt,dir}:null,stage:celebrationStage,age:celebrationAge,arriving:celebrationStage==='run'&&c.celebration.cutAt!=null&&celebrationAge>=c.celebration.cutAt-1e-6,groupAge,clock:c.celebrationStart!=null&&!finished?Math.max(0,toVideoTime(activeTime)-toVideoTime(c.start+c.celebrationStart)):undefined,from:physicsTime,beat:finished?0:Math.max(0,toVideoTime(activeTime)-toVideoTime(c.start+c.celebrationStart+c.celebration.runDuration)),left:finished?0:toVideoTime(c.start+c.replayStart)-toVideoTime(activeTime),target:c.celebration.target,scorer:c.celebration.scorer}:null,teams,fixture:options.fixture||null,mode:options.mode||'demo',venue,minute,index,local,chance:c,score,stats,events:played,players,ball:kickoff?kickoff.ball:pregame?{x:0,y:BALL,z:0}:transform(b.ball),ballSpeed,ballVelocity:velocity,ballRoll:preIncident?{x:0,z:0}:(()=>{const r=rollAt(c,physicsTime);return{x:r.x*dir*flank,z:r.z*dir}})(),dir,focus:transform(point(b.ball.x*.5+canonical[c.team*11+Players.index(c,9)].x*.5,b.ball.z*.6)),phase:substitution?'substitution':pregame?(pregame.ceremony?'ceremony':'lineup'):kickoff?'kickoff':finished?'finished':halftime?'halftime':ruleReplaying||incidentReplaying?'ruleReplay':time<introAt?'intro':reviewing?'var':replaying?'replay':celebrating?'celebration':preIncident?'incident':c.interception&&liveLocal>=c.interception.at?'interception':offsideStopped?'offside':approved?'goal':reviewTimeline&&liveLocal>=reviewTimeline.decision&&c.review==='disallowed'?'disallowed':initialDecision?.allowed===false?'initialDecision':'playing',review:reviewing?{evidence:penaltyChecking?{kind:'trip',actor:(1-c.team)*11+3,victim:c.team*11+Players.index(c,9),incident:c.penaltyIncident}:c.reviewEvidence,age:reviewAge,monitor:monitorCut,type:penaltyChecking?'penalty':'goal',reason:c.reason}:null,replay:replaying?{progress:reviewReplaying?(liveLocal-reviewTimeline.replayStart)/REPLAY:(local-c.replayStart)/c.replayDuration,review:reviewReplaying}:null,physicsTime,preReview:preIncident,incident:preIncident?{clock:incidentClock,local,at:FOUL.at,victim:c.team*11+Players.index(c,9),actor:(1-c.team)*11+3}:null,flank,officials:[kickoff||pregame&&!pregame.ceremony?matchClearOfficial(ref,players):ref,...assistants,fourth],kick:b.kick?{actor:b.kick.id,age:physicsTime-b.kick.at,at:b.kick.at}:null,owner:b.owner,seed,transition:pregame||kickoff||ruleReplaying||incidentReplaying||replaying||reviewing||finished||halftime?0:time<introAt?1-clamp(time/.5):c.pre&&Math.abs(local-c.pre)<.09?.65*(1-Math.abs(local-c.pre)/.09):local>c.length-.16?clamp((local-c.length+.16)/.16):local<.12?1-local/.12:0};
  if(finished||halftime){const endStart=finished?cursor:halfChance.halfTimeStart,age=time-endStart,kind=finished?'full':'half',end=End.sample({kind,age,players,officials:state.officials,score,seed,rate:PLAYBACK_RATE});Object.assign(state,{players:end.players,officials:end.officials,ball:end.ball,ballSpeed:0,ballVelocity:{x:0,y:0,z:0},ballTrace:[],ballRoll:{x:0,z:0},owner:null,focus:end.focus,endSequence:{kind,age,duration:END_HOLD,ballHeld:end.ballHeld,whistleAt:End.WHISTLE_AT},replay:null,ruleReplay:null,offside:null,review:null,initialDecision:null,resolution:null,celebration:null,goalCelebration:false,preReview:false,transition:0,phase:age<END_HOLD?'endWhistle':finished?'finished':'halftime',resultAge:Math.max(0,age-END_HOLD)});}
  return state;
 }
 const individualStats={};for(const e of events){if(e.playerId){const p=individualStats[e.playerId]??={playerId:e.playerId,name:e.playerName,team:Math.floor(e.actor/11),goals:0,assists:0,shots:0,passes:0,completedPasses:0,saves:0,yellow:0,red:0};if(e.type==='goal'&&!e.ownGoal)p.goals++;if(e.type==='shot')p.shots++;if(e.type==='pass'){p.passes++;if(e.completed)p.completedPasses++;}if(['save','yellow','red'].includes(e.type))p[e.type==='save'?'saves':e.type]++;}if(e.type==='goal'&&e.assistPlayerId){const p=individualStats[e.assistPlayerId]??={playerId:e.assistPlayerId,name:e.assistPlayerName,team:e.team,goals:0,assists:0,shots:0,passes:0,completedPasses:0,saves:0,yellow:0,red:0};p.assists++;}}
 return{matchPresentation,preMatchPlan,preMatchDuration:preMatchPlan.total,substitutionPlan,initialKickoffAt:OPEN,venueInfo,individualStats:Object.values(individualStats),lineups,engineVersion:options.engineVersion==='classic'?'classic':chances.some(c=>c.ai?.openEngine)?'openengine-context-v98':'football-ai-v3',goalLedger:events.filter(e=>e.type==='goal').map(({team,minute,actor,playerId,playerName,ownGoal})=>({team,minute,actor,playerId,playerName,...(ownGoal?{ownGoal}:{})})),gameplayVersion:options.engineVersion==='classic'||options.openFootball===false?'continuous-transition-v86':(options.presentationRevision??99)>=104?'receive-support-football-v105':(options.presentationRevision??99)>=99?'coordinated-blocks-v99':(options.presentationRevision??99)>=98?'openengine-context-v98':(options.presentationRevision??99)>=95?'live-football-v96':'open-football-gameplay-v94',openingTeam,animationProfile:options.animationProfile||'classic',sample,statsAtMinute,duration,videoDuration,activeVideoDuration,toVideoTime,fromVideoTime,segments,chances,events,seed,venue,teams,fixture:options.fixture||null};
}
const labels={substitution:['OYUNCU DEĞİŞİKLİĞİ','SUBSTITUTION'],goalKick:['AUT ATIŞI','GOAL KICK'],throwIn:['TAÇ','THROW-IN'],interception:['PAS ARASI','INTERCEPTION'],block:['SAVUNMA ENGELLEDİ','BLOCKED'],offside:['OFSAYT','OFFSIDE'],red:['KIRMIZI KART','RED CARD'],foul_whistle:['DÜDÜK','WHISTLE'],tikiTaka:['KOMBİNASYON','COMBINATION'],overlapCross:['KANAT ORTASI','CROSS'],longShot:['ŞUT','SHOT'],dribble:['ATAK','ATTACK'],turnover:['ATAK','ATTACK'],keeperError:['ATAK','ATTACK'],foul:['HÜCUMDA MÜDAHALE','CHALLENGE IN BUILD-UP'],oneTwo:['VERKAÇ','GIVE AND GO'],switch:['TERS KANADA UZUN TOP','SWITCH OF PLAY'],overlap:['BİNDİRME','OVERLAPPING RUN'],penalty_incident:['CEZA ALANINDA MÜDAHALE','CHALLENGE IN THE BOX'],penalty_awarded:['VAR · PENALTI KARARI','VAR · PENALTY AWARDED'],replay:['GOL TEKRARI','GOAL REPLAY'],through:['ARA PASI','THROUGH BALL'],cutback:['GERİYE ÇEVRİLEN TOP','CUTBACK'],cross:['KANAT ORTASI','CROSS'],counter:['KONTRA ATAK','COUNTERATTACK'],corner:['KORNER','CORNER'],freeKick:['SERBEST VURUŞ','FREE KICK'],penalty:['PENALTI','PENALTY'],yellow:['SARI KART','YELLOW CARD'],attack:['ATAK','ATTACK'],shot:['ŞUT','SHOT'],goal:['GOL','GOAL'],goal_pending:['GOL · KONTROL BEKLENİYOR','GOAL · CHECK PENDING'],goal_disallowed:['GOL İPTAL · OFSAYT','GOAL DISALLOWED · OFFSIDE'],var_start:['VAR İNCELEMESİ','VAR REVIEW'],var_decision:['VAR KARARI','VAR DECISION'],save:['KALECİ KURTARDI','SAVED'],post:['DİREKTEN DÖNDÜ','OFF THE POST'],wide:['AZ FARKLA DIŞARI','JUST WIDE'],half:['İLK YARI SONU','HALF TIME'],fulltime:['MAÇ BİTTİ','FULL TIME']};
function clock(minute){const whole=Math.floor(minute),second=Math.floor((minute-whole)*60+1e-6);return minute>90?'90+'+Math.min(4,Math.ceil(minute-90))+'′':String(whole).padStart(2,'0')+':'+String(second).padStart(2,'0');}
function label(key,lang='tr'){return labels[key]?.[lang==='en'?1:0]||key;}
const competitionNames={
 'tr.1':['Trendyol Süper Lig','Trendyol Super Lig','Süper Lig','Turkish Super Lig','Super Lig'],
 'en.1':['Premier Lig','Premier League','English Premier League'],
 'es.1':['LALIGA EA SPORTS','LALIGA EA SPORTS','La Liga','LaLiga'],
 'de.1':['Bundesliga','Bundesliga'],
 'pt.1':['Liga Portugal','Liga Portugal','Portekiz Premier Lig'],
 'fr.1':["Ligue 1 McDonald’s","Ligue 1 McDonald’s",'Ligue 1'],
 'it.1':['Serie A Enilive','Serie A Enilive','Serie A'],
 ucl:['UEFA Şampiyonlar Ligi','UEFA Champions League','Şampiyonlar Ligi'],
 uel:['UEFA Avrupa Ligi','UEFA Europa League','Avrupa Ligi'],
 uecl:['UEFA Konferans Ligi','UEFA Conference League','Konferans Ligi'],
 unl:['UEFA Uluslar Ligi','UEFA Nations League','Uluslar Ligi','Nations League'],
 intl:['Uluslararası Hazırlık Maçı','International Friendly','Hazırlık Maçı','International Friendlies','Friendly'],
 concept:['Özel Konsept Maçlar','Concept Matches'],
 world:['Dünya Kupası','FIFA World Cup']
};
for(const [id,c] of Object.entries((typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{})))competitionNames[id]=[c.tr,c.en,...c.aliases];
function competitionKey(fixture){
 const name=typeof fixture==='string'?fixture:fixture?.competition||'',id=typeof fixture==='object'?fixture?.competitionId:fixture;
 return id&&competitionNames[id]?id:Object.keys(competitionNames).find(k=>competitionNames[k].some(n=>n.toLocaleLowerCase('tr-TR').replace(/^(uefa|fifa)\s+/,'')===name.trim().toLocaleLowerCase('tr-TR').replace(/^(uefa|fifa)\s+/,'')))||null;
}
function competitionName(fixture,lang='tr'){const key=competitionKey(fixture);return key?competitionNames[key][lang==='en'?1:0]:typeof fixture==='string'?fixture:fixture?.competition||'';}
function competitionLogo(fixture,thumbnail=false){const key=competitionKey(fixture);if(key==='pt.1')return 'assets/competitions/'+key+'.png';if(key==='concept')return 'assets/concept/trophy.png?v=79';if(!key||key==='world')return null;if(key&&(typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{})[key])return 'assets/competitions/'+key+'.png?v=380';const path='assets/competitions/'+(thumbnail?'thumbs/':'')+key+'.png';return (typeof window!=='undefined'&&window.SEKME_COMPETITION_LOGOS?.[path])||path+'?v=126';}
const goalLedgerCache=new Map();
function safeBuild(seed,options={}){
 if(options.simulationMode==='free'){const base=safeBuild(seed,{...options,simulationMode:'analysis',targetScore:[0,0],goalLedger:undefined});return FreeFootball.create(seed,options,base);}
 if((options.presentationRevision??99)>=95&&options.engineVersion!=='classic'&&Array.isArray(options.targetScore)&&!options.goalLedger){
  const key=JSON.stringify([seed,options.fixture?.id,options.targetScore,options.expectedGoals,options.playProfile,options.venue,options.mode,options.animationProfile,options.lineups]);let ledger=goalLedgerCache.get(key);
  if(!ledger){ledger=safeBuild(seed,{...options,presentationRevision:94,summaryOnly:true}).goalLedger;goalLedgerCache.set(key,ledger);if(goalLedgerCache.size>8)goalLedgerCache.delete(goalLedgerCache.keys().next().value);}options={...options,goalLedger:ledger};
 }try{return build(seed,options);}catch(error){const choreography=error.code==='forecast-physics'||/^(Unresolved rebound|Secondary rebound unresolved|Allocated rebound)/.test(error.message||'');if(!choreography||options.engineVersion==='classic')throw error;const recovered=build(seed,{...options,engineVersion:'classic'});const actual=recovered.sample(recovered.duration).score;if(Array.isArray(options.targetScore)&&actual.some((n,i)=>n!==Number(options.targetScore[i])))throw error;recovered.recovery={stage:'choreography',reason:error.message,scorePreserved:true};return recovered;}}
function createMatch(seed,options={}){
 const base=safeBuild(seed,options);
 return options.mode==='official'&&options.simulationMode!=='free'&&options.fixture?.videoTie&&Knockout
   ? Knockout.extend(base,options,safeBuild) : base;
}
const sharedCompetitions=new Set([...Object.keys(typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{}),'tr.1','en.1','es.1','de.1','it.1','pt.1','fr.1','ucl','uel','uecl']);
function isSharedReplay(fixture){return sharedCompetitions.has(fixture?.competitionId);}
function officialReplayOptions(replay,teams,lineups,preMatchDuration=10){
 const fixture=replay.fixture,locked=Players.applyFixtureLock(lineups,fixture);
 if(locked?.teams?.filter(t=>t?.players?.length===11).length!==2)throw Error('Shared starting XIs unavailable');
 return {mode:'official',simulationMode:'analysis',presentationRevision:107,fixture,teams,lineups:locked,
  preMatchDuration,venue:fixture.neutral?'neutral':'home',targetScore:replay.targetScore,goalLedger:replay.goalLedger,
  playProfile:replay.forecastLearning?.play,expectedGoals:replay.expectedGoals,animationProfile:replay.animationProfile||'classic'};
}
let defaultMatch;const api={build:99,isSharedReplay,officialReplayOptions,competitionName,competitionKey,competitionLogo,create:createMatch,describeChances:definitions,teams,PLAYBACK_RATE,CELEBRATION_RATE,INTRO,HOLD,SHOT,IMPACT,REVIEW,BASE,DT,PRE,REPLAY,BALL,venueConfig,adjudicate,clock,label,get defaultInitialized(){return !!defaultMatch}};for(const key of ['sample','duration','chances','events','seed','venue','fixture'])Object.defineProperty(api,key,{enumerable:true,get(){return (defaultMatch||(defaultMatch=build(0)))[key];}});return api;
});
