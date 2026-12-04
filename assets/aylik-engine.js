/* Headers and Volleys / Aylık. Seeded rules around the shared BallAero solver.
 * No target score, forced winner or searched-for shot outcome. Months belong to a person,
 * not a goalkeeper slot. Ball contacts and full goal-line crossings decide the result. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./ball-aero'),require('./open-football-adapter'));else r.Next90Aylik=f(r.Next90BallAero,r.Next90OpenFootball);})(typeof globalThis!=='undefined'?globalThis:this,function(Aero,Open){'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,DT=1/120,R=.11;
const FIELD={minX:29,maxX:52.5,halfZ:13,goalW:7.32,goalH:2.44};
const DEFAULTS={limit:9,header:3,volley:5,bicycle:9,foot:1,bonus:0,bonusCap:5,catchSwap:true,outSwap:true,postSaves:false,selfLift:true,airOnly:true,missPenalty:0,keeperOutPenalty:0,nextKeeper:'least',firstKeeper:0,seconds:180,weather:'clear'};
function rules(options={}){const o={...DEFAULTS,...options};for(const k of['header','volley','bicycle','foot','bonus','bonusCap','missPenalty','keeperOutPenalty'])o[k]=clamp(Math.round(Number(o[k])||0),0,30);o.limit=clamp(Math.round(Number(o.limit)||9),1,30);o.seconds=clamp(Number(o.seconds)||180,30,600);for(const k of['catchSwap','outSwap','postSaves','selfLift','airOnly'])o[k]=!!o[k];return o;}
function seedOf(s){if(typeof s==='number'&&Number.isFinite(s))return s>>>0;let h=2166136261;for(const c of String(s||'AYLIK'))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function rngOf(seed){let s=seed||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
// Independent pure ruling is also used by regression fixtures. Last shot != last touch.
function ruling(r,e){if(e.kind==='goal'){if(!e.shot||r.airOnly&&!e.shot.air||!e.shot.allowed)return{type:'invalid',swap:e.shot?.actor??e.lastTouch,points:r.missPenalty};return{type:'goal',swap:null,points:r[e.shot.style]+Math.min(r.bonusCap,r.bonus*(e.shot.chain||0))};}if(e.kind==='catch')return{type:e.clean?'catch':'gather',swap:e.clean&&r.catchSwap?e.shot?.actor:null,points:0};return{type:'out',swap:r.outSwap&&!(e.post&&r.postSaves)?e.lastTouch:null,points:r.missPenalty};}
function create(options={}){
 const opts=rules(options),seed=seedOf(options.seed),rng=rngOf(seed),identities=(options.players||[]).slice(0,10);if(identities.length<3)throw Error('Aylık requires 3–10 players');if(new Set(identities.map(p=>String(p.id))).size!==identities.length)throw Error('Duplicate player');
 const n=identities.length,people=identities.map((p,i)=>({id:i,identity:p,x:0,z:0,vx:0,vz:0,jump:0,jv:0,yaw:Math.PI/2,months:0,active:true,turns:0,goals:0,shots:0,catches:0,touches:0,cool:0,action:'idle',actionAt:-10,target:null,skill:clamp((Number(p.rating)||Number(p.overall)||76)*(Number(p.rating)>0&&Number(p.rating)<=10?10:1)/100,.55,.97)}));
 let keeper=opts.firstKeeper==='random'?Math.floor(rng()*n):clamp(Number(opts.firstKeeper)||0,0,n-1),holder=keeper,phase='serve',until=1.4,t=0,live=0,rally=0,lastTouch=keeper,lastShot=null,lastGround=-99,chain=0,lastContact=-99,post=false,decision=null,gatherFrom=null,winner=null,phaseAt=0,receiver=null,planAt=-1,playAt=0;
 let ball=Aero.state({x:51.1,y:1.25,z:0},{x:0,y:0,z:0},null,{seed,surface:opts.weather});const events=[],frames=[];people[keeper].turns++;
 const alive=()=>people.filter(p=>p.active),home=p=>p.id===keeper?{x:51.25,z:0}:{x:40+(p.id%3)*1.7,z:((p.id/(n-1))*2-1)*9};people.forEach(p=>Object.assign(p,home(p)));
 const event=(type,data={})=>{const e={type,at:t,clock:live,rally,keeper,...data};events.push(e);return e;};
 function nextGK(){const a=alive();if(opts.nextKeeper==='random')return a[Math.floor(rng()*a.length)].id;if(opts.nextKeeper==='rotation'){for(let k=1;k<=n;k++){const i=(keeper+k)%n;if(people[i].active)return i;}}return a.slice().sort((a,b)=>a.months-b.months||a.turns-b.turns||a.id-b.id)[0].id;}
 function penalize(id,points){const p=people[id];if(!p?.active||points<=0)return;p.months+=points;if(p.months>=opts.limit){p.active=false;event('eliminated',{actor:id,months:p.months});}if(alive().length===1){winner=alive()[0].id;phase='final';phaseAt=t;until=t+6;event('winner',{actor:winner});}}
 function change(id){if(phase==='final')return;if(!people[id]?.active)id=nextGK();if(id!==keeper){const old=keeper;keeper=id;people[id].turns++;event('keeper',{actor:id,previous:old});}}
 function decide(kind,extra={}){if(phase!=='play')return;const q=ruling(opts,{kind,shot:lastShot,lastTouch,post,...extra});if(q.type==='goal'){people[lastShot.actor].goals++;event('goal',{actor:lastShot.actor,conceded:keeper,points:q.points,style:lastShot.style,chain:lastShot.chain});penalize(keeper,q.points);}else{event(q.type,{actor:kind==='catch'?keeper:lastTouch,shooter:lastShot?.actor,clean:!!extra.clean});if(kind==='out'&&lastTouch===keeper){penalize(keeper,opts.keeperOutPenalty);q.swap=null;}else if(q.points)penalize(q.swap??keeper,q.points);}
  if(phase==='final')return;const old=keeper;if(!people[keeper].active)change(nextGK());else if(q.swap!=null&&q.swap!==keeper)change(q.swap);
  decision={...q,old};phase=holder!=null?'change':'retrieve';phaseAt=t;until=t+.65;receiver=null;
 }
 function throwBall(p){const a=alive().filter(q=>q.id!==keeper&&q.id!==p.id),c=a.length?a[Math.floor(rng()*a.length)]:alive().find(q=>q.id!==keeper);if(!c)return;const target={x:clamp(c.x+(rng()-.5)*1.5,36,44),y:1.45,z:clamp(c.z+(rng()-.5)*1.5,-10,10)},v=Aero.solve(ball,target,1.15,null,{seed,surface:opts.weather});Object.assign(ball,{vx:v.x,vy:v.y,vz:v.z,wx:0,wy:0,wz:0});p.action='throw';p.actionAt=t;holder=null;phase='play';phaseAt=t;playAt=t;rally++;lastTouch=p.id;lastShot=null;lastGround=-99;chain=0;lastContact=t;post=false;planAt=-1;event('throw',{actor:p.id,target:c.id});}
 function launch(p,style,target,time,shot){const air=ball.y>R+.16,allowed=opts.selfLift||lastTouch!==p.id||alive().length===2,chainBefore=lastTouch===p.id?chain:0,v=Aero.solve(ball,target,time,{x:0,y:(rng()-.5)*7,z:0},{seed,surface:opts.weather});Object.assign(ball,{vx:v.x,vy:v.y,vz:v.z,wx:0,wy:(rng()-.5)*4,wz:0});p.cool=t+.3;p.action=style;p.actionAt=t;p.contact={x:ball.x,y:ball.y,z:ball.z};p.touches++;lastTouch=p.id;lastContact=t;post=false;chain=style==='lift'?chainBefore+1:0;if(shot){lastShot={actor:p.id,style,air,allowed,chain:chainBefore};p.shots++;event('shot',{actor:p.id,style,air,point:{...p.contact},speed:Math.round(Math.hypot(v.x,v.y,v.z)*3.6)});}else{lastShot=null;event(style==='lift'?'keepup':'pass',{actor:p.id});}receiver=null;planAt=-1;}
 function predict(){const b={...ball},candidates=[];for(let j=1;j<=50;j++){Aero.step(b,.025);if(b.x>52.7||b.x<29||Math.abs(b.z)>13)break;if(b.y<.18||b.y>2.9)continue;const future=j*.025;for(const p of alive())if(p.id!==keeper&&t>p.cool&&!(p.id===lastTouch&&future<.3)){const d=Math.hypot(b.x-p.x,b.z-p.z),reach=(5.1+p.skill)*future+.55;if(d<=reach)candidates.push({id:p.id,x:b.x,z:b.z,y:b.y,at:t+future,cost:future+d*.045+(p.id===lastTouch?.22:0)});}}
  candidates.sort((a,b)=>a.cost-b.cost||a.id-b.id);receiver=candidates[0]||null;planAt=t+.12;}
 function move(p,target,speed){const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),v=Math.min(speed,d*4),tx=d?dx/d*v:0,tz=d?dz/d*v:0,a=Math.min(1,DT*9);p.vx=mix(p.vx,tx,a);p.vz=mix(p.vz,tz,a);p.x+=p.vx*DT;p.z+=p.vz*DT;p.travel=(p.travel||0)+Math.hypot(p.vx,p.vz)*DT;if(Math.hypot(p.vx,p.vz)>.12)p.yaw=Math.atan2(p.vx,p.vz);if(p.jump>0||p.jv>0){p.jv-=Aero.G*DT;p.jump=Math.max(0,p.jump+p.jv*DT);if(!p.jump)p.jv=0;}}
 function saveFrame(){frames.push({time:t,clock:live,phase,phaseAt,keeper,holder,winner,ball:{x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz},people:people.map(p=>({x:p.x,z:p.z,yaw:p.yaw,jump:p.jump,travel:p.travel||0,speed:Math.hypot(p.vx,p.vz),months:p.months,active:p.active,action:p.action,actionAt:p.actionAt,contact:p.contact}))});}
 saveFrame();event('start',{actor:keeper});const maxWall=opts.seconds*4+60;let step=0;
 while(true){t+=DT;step++;if(phase==='final'&&t>=until)break;if(t>=maxWall&&phase!=='final'){phase='final';phaseAt=t;until=t+6;event('safety_limit');}
  if(phase==='play')live+=DT;if(live>=opts.seconds&&phase!=='final'){phase='final';phaseAt=t;until=t+6;event('time_limit');}
  // A single held-ball owner, otherwise shared aerodynamic integration including ground and woodwork.
  if(holder==null){const prev={x:ball.x,y:ball.y,z:ball.z},ground=Aero.step(ball,DT);if(ground){lastGround=t;chain=0;}const wood=Aero.woodwork(ball);if(wood){post=true;event('post',{actor:lastTouch});}Open.outerNet(prev,ball);if(phase!=='play'&&decision?.type==='goal')Open.containNet(ball,DT);
   if(phase==='play'){
    if(prev.x-R<=52.5&&ball.x-R>52.5){const u=clamp((52.5+R-prev.x)/(ball.x-prev.x),0,1),z=mix(prev.z,ball.z,u),y=mix(prev.y,ball.y,u);if(Math.abs(z)+R<3.66&&y+R<2.44){decide('goal');}else decide('out');}
    if(phase==='play'&&(ball.x+R<29||ball.x-R>52.5||Math.abs(ball.z)-R>13))decide('out');
    // No artificial scoring wall: runoff boards act only AFTER the ball is out of play.
    if(phase==='play'&&t-playAt>12&&Math.hypot(ball.vx,ball.vy,ball.vz)<.35){event('dead_ball',{actor:lastTouch});decide('out');}
   }
   if(phase!=='play'){for(const [key,vkey,min,max]of[['x','vx',26,55.5],['z','vz',-17,17]]){if(ball[key]<min+R){ball[key]=min+R;ball[vkey]=Math.abs(ball[vkey])*.3;}if(ball[key]>max-R){ball[key]=max-R;ball[vkey]=-Math.abs(ball[vkey])*.3;}}}
  }
  if(phase==='play'&&t>=planAt)predict();
  for(const p of people){let target=home(p),speed=5.4;
   if(!p.active){target={x:31+p.id*1.6,z:15.3};speed=2.7;}
   else if(phase==='final'){target={x:p.x,z:p.z};}
   else if(p.id===keeper){target={x:51.1,z:phase==='play'?clamp(ball.z*.8,-3.1,3.1):0};speed=3.5;if(phase==='retrieve'){target={x:ball.x,z:ball.z};speed=6;}else if(holder===p.id){target={x:50.8,z:0};}}
   else if(holder===p.id){target={x:48.5,z:clamp(p.z,-5,5)};speed=4;}
   else if(phase==='play'){if(receiver?.id===p.id){target={x:clamp(receiver.x,29.3,49.5),z:clamp(receiver.z,-12.6,12.6)};if(receiver.y>1.9&&receiver.at-t<.35&&p.jump===0)p.jv=4.1;}else{target={x:clamp(ball.x-2.3-(p.id%2)*2,34,46),z:clamp(home(p).z*.65+ball.z*.25,-10.8,10.8)};}}
   move(p,target,speed);
  }
  if(holder!=null){const p=people[holder];const gather=p.action==='gather'?clamp((t-p.actionAt)/.45,0,1):1;ball.x=p.x+mix(gatherFrom?.x??.28,.28,gather);ball.z=p.z+mix(gatherFrom?.z??0,0,gather);ball.y=mix(gatherFrom?.y??1.25,1.25,gather);ball.vx=p.vx;ball.vz=p.vz;ball.vy=0;}
  if(phase==='play'){
   const g=people[keeper],d=Math.hypot(ball.x-g.x,ball.z-g.z),height=ball.y-g.jump;
   if(ball.x>47.7&&d<.82&&height>.25&&height<2.2&&t-lastContact>.2&&t-playAt>.3){const clean=lastShot&&lastGround<events.filter(e=>e.type==='shot').at(-1)?.at;const catchSpeed=Math.hypot(ball.vx,ball.vy,ball.vz);if(catchSpeed<23&&height<1.9){gatherFrom={x:ball.x-g.x,y:ball.y,z:ball.z-g.z};holder=keeper;g.action='gather';g.actionAt=t;g.catches++;decide('catch',{clean:!!clean});}else{ball.vx=-Math.abs(ball.vx)*.4;ball.vz+=(rng()-.5)*5;ball.vy=Math.max(1,Math.abs(ball.vy)*.3);lastTouch=keeper;lastGround=t;g.action='save';g.actionAt=t;lastContact=t;event('parry',{actor:keeper});}}
   if(phase==='play')for(const p of alive()){if(p.id===keeper||t<p.cool||t-lastContact<.19)continue;const dx=ball.x-p.x,dz=ball.z-p.z,d=Math.hypot(dx,dz),h=ball.y-p.jump;if(d>.7||h<.05||h>2.03)continue;
    const canShoot=ball.x>36&&(h>.38||!opts.airOnly)&&h<2.03&&(lastTouch!==p.id||opts.selfLift||alive().length===2),choice=rng();
    if(canShoot&&choice<.72){const style=h<.38?'foot':h>1.42?'header':h>1.05&&rng()<.32?'bicycle':'volley',error=(1-p.skill)*5+.18,target={x:53,y:clamp(.8+(rng()-.5)*(.9+error),.22,3.2),z:(rng()-.5)*(6.4+error*2)},time=clamp((53-ball.x)/(15+p.skill*8),.4,1.3);launch(p,style,target,time,true);}
    else{const mates=alive().filter(q=>q.id!==p.id&&q.id!==keeper),self=opts.selfLift||!mates.length;const mate=mates.length?mates[Math.floor(rng()*mates.length)]:p,who=self&&rng()<.42?p:mate;const target={x:clamp(who.x+(who===p?.7:0),35,46),y:1.55+(who===p?.15:0),z:clamp(who.z,-10.5,10.5)};launch(p,who===p?'lift':'pass',target,who===p?.65:clamp(d/12+.9,.9,1.25),false);}
    break;
   }
  }else if(phase==='retrieve'&&t>until&&holder==null){const g=people[keeper];if(Math.hypot(ball.x-g.x,ball.z-g.z)<.7&&ball.y<1.7){gatherFrom={x:ball.x-g.x,y:ball.y,z:ball.z-g.z};holder=keeper;g.action='gather';g.actionAt=t;phase='change';phaseAt=t;until=t+.6;event('pickup',{actor:keeper});}}
  else if(phase==='change'&&holder!=null&&t>until){const g=people[keeper];if(Math.hypot(g.x-51.1,g.z)<1.1){phase='serve';phaseAt=t;until=t+.65;}}
  else if(phase==='serve'&&t>until&&holder!=null)throwBall(people[holder]);
  if(step%4===0)saveFrame();
 }
 if(phase!=='final'){phase='final';phaseAt=t;event('safety_limit');}saveFrame();const duration=t;
 function frameAt(time){time=clamp(Number(time)||0,0,duration);const q=clamp(time*30,0,frames.length-1),i=Math.floor(q),a=frames[i],b=frames[Math.min(i+1,frames.length-1)],u=clamp((time-a.time)/Math.max(.0001,b.time-a.time),0,1);return{...a,time,clock:a.phase==='play'?mix(a.clock,b.clock,u):a.clock,ball:{...a.ball,x:mix(a.ball.x,b.ball.x,u),y:mix(a.ball.y,b.ball.y,u),z:mix(a.ball.z,b.ball.z,u)},people:a.people.map((p,j)=>{const z=b.people[j],delta=Math.atan2(Math.sin(z.yaw-p.yaw),Math.cos(z.yaw-p.yaw));return{...p,x:mix(p.x,z.x,u),z:mix(p.z,z.z,u),jump:mix(p.jump,z.jump,u),travel:mix(p.travel,z.travel,u),yaw:p.yaw+delta*u};})};}
 return{seed,rules:opts,players:identities,people,events,frames,duration,clock:live,winner,complete:winner!=null,field:FIELD,frameAt};
}
return{create,rules,ruling,seedOf,DEFAULTS,FIELD};});
