(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./stadium-layout.js'));else root.SekmeCelebration=factory(root.SekmeStadiumLayout);})(typeof globalThis!=='undefined'?globalThis:this,function(Layout){
'use strict';
const STEP=1/30,HOLD=3.8,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const destination=(team,dir,venue,variant=0)=>Layout.destination(team,dir,venue,variant);
function curve(a,b,c,u){const v=1-u;return{x:v*v*a.x+2*v*u*b.x+u*u*c.x,z:v*v*a.z+2*v*u*b.z+u*u*c.z};}
function path(a,b,c,obstacles){
 const clear=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;return obstacles.every(o=>{const u=clamp(((o.x-a.x)*dx+(o.z-a.z)*dz)/Math.max(.001,len),0,1),d=Math.hypot(a.x+dx*u-o.x,a.z+dz*u-o.z);return d>=(o.radius||.96)||u<1e-5&&gap(a,o)<(o.radius||.96)&&gap(b,o)>gap(a,o);});};
 let points=Array.from({length:41},(_,i)=>curve(a,b,c,i/40));
 if(points.some((p,i)=>i&&!clear(points[i-1],p))){
  const nodes=[a,b];for(const o of obstacles)for(let k=0;k<8;k++){const p={x:o.x+Math.cos(k*Math.PI/4)*((o.radius||.96)+.46),z:o.z+Math.sin(k*Math.PI/4)*((o.radius||.96)+.46)};if(obstacles.every(o=>gap(p,o)>(o.radius||.96)+.04))nodes.push(p);}
  const costs=nodes.map(()=>Infinity),previous=nodes.map(()=>-1),visited=new Set();costs[0]=0;
  while(visited.size<nodes.length){let best=-1;for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(best<0||costs[i]<costs[best]))best=i;if(best<0||!Number.isFinite(costs[best])||best===1)break;visited.add(best);for(let i=1;i<nodes.length;i++)if(!visited.has(i)&&clear(nodes[best],nodes[i])){const cost=costs[best]+gap(nodes[best],nodes[i]);if(cost<costs[i]){costs[i]=cost;previous[i]=best;}}}
  if(Number.isFinite(costs[1])){const route=[];for(let i=1;i>=0;i=previous[i]){route.push(nodes[i]);if(i===0)break;}points=route.reverse().concat(c);}else points=[a,{x:(a.x+b.x)/2,z:Math.sign(b.z||1)*35},b,c];
 }
 let length=0;points=points.map((p,i)=>{if(i)length+=gap(p,points[i-1]);return {...p,d:length};});
 return{length,at(q){const d=clamp(q,0,1)*length;let i=1;while(i<points.length-1&&points[i].d<d)i++;const a=points[i-1],b=points[i],u=(d-a.d)/Math.max(.001,b.d-a.d);return{x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u};}};
}
/* V304: the celebration always heads to the end where the goal was scored (the attacking end, sign of dir). A supporter
   corner on the far end was only ever chosen when it was within 4 m of the nearest corner, but nothing guaranteed it;
   now a target on the wrong half is mirrored onto the scoring end. */
function sameEnd(target,dir,origin,venue,team){if(Math.sign(target.x)===Math.sign(dir)||Math.abs(target.x)<1)return target;const z=Math.abs(target.z)>30?target.z:(Math.sign(origin.z||target.z||1))*20,media={x:dir*56.9,z},owner=Layout.supporterTeam?.(media,venue);return{...target,x:dir*54.25,z,normal:{x:Math.sign(dir),z:0},media,side:'goal-side',supporterTeam:owner??target.supporterTeam,supporters:owner===undefined?target.supporters:owner===team,mirrored:true};}
/* ---- V441: the celebration at the speed of people ----
   The way to the supporters is up to 30 m and the picture has about two seconds for it, so the whole way used to be covered at
   70 km/h. Now everybody runs as a person does: the first strides are shown, the picture cuts, and the scorer comes in on the last
   metres. The length of the celebration does not change. All times here are seconds of video, all speeds metres per second of video. */
const LIVE=1.5,GAIN=5.4,TOP=7.1,BRAKE=5.6,LEAD=.75;
const gained=(v,v0,top)=>{const t=Math.max(0,(top-v0)/GAIN);return v<t?v0*v+.5*GAIN*v*v:v0*t+.5*GAIN*t*t+Math.max(v0,top)*(v-t);};
const left=(w,top)=>{const t=top/BRAKE;return w<=0?0:w<t?.5*BRAKE*w*w:.5*BRAKE*t*t+top*(w-t);};
function clockOf(rates,soloStart,soloEnd){const run=soloStart/rates.run,solo=(soloEnd-soloStart)/rates.solo;return{run,video:t=>t<=soloStart?t/rates.run:t<=soloEnd?run+(t-soloStart)/rates.solo:run+solo+(t-soloEnd)/rates.join};}
function runPlan(length,arrival,v0,cut,top){const at=v=>length-Math.min(length,left(arrival-v,top)),lead=at(cut),free=Math.min(length,gained(cut,v0,top)),jump=lead-free>.6;return{jump,at:v=>v>=cut?at(v):jump?Math.min(length,gained(v,v0,top)):lead*Math.max(0,v)/cut};}
/* one simulation for everybody, by the clock of the picture; the old engine units (speed at the live rate) are written */
function drive({runners,routes,plans,cut,statics,from,to,step,face,emit}){
 const base=runners.map(p=>p.travel||0);
 for(let v=from,first=true;v<to-1e-6;first=false){const dt=Math.min(step(v),to-v),next=v+dt,crossing=v<cut&&next>=cut,old=runners.map(p=>({...p}));
  runners.forEach((p,i)=>{const o=old[i],route=routes[i],q=plans[i],goal=u=>route.at(clamp(q.at(u)/Math.max(.001,route.length),0,1)),b=goal(next);
   if(crossing&&q.jump){const c=goal(next+.05),d=gap(b,c);Object.assign(p,{x:b.x,z:b.z});if(d>.004){const w=Math.min(TOP,d/.05);p.wx=(c.x-b.x)/d*w;p.wz=(c.z-b.z)/d*w;p.heading=Math.atan2(p.wx,p.wz);}p.leap=true;return;}
   const a=goal(v),ax=(b.x-a.x)/dt+(a.x-o.x)*5,az=(b.z-a.z)/dt+(a.z-o.z)*5;let vx=ax,vz=az;
   for(const e of[...old,...statics]){if(e.id!==undefined&&e.id===p.id)continue;const d=gap(o,e),r=(e.radius||1.02)+.2;if(d<r&&d>.001){const f=(r-d)*7;vx+=(o.x-e.x)/d*f;vz+=(o.z-e.z)/d*f;}}
   const sp=Math.hypot(vx,vz),cap=Math.min(1,7.8/Math.max(.001,sp));vx*=cap;vz*=cap;const cx=vx-o.wx,cz=vz-o.wz,f=Math.min(1,16*dt/Math.max(.001,Math.hypot(cx,cz)));p.wx=o.wx+cx*f;p.wz=o.wz+cz*f;p.x=o.x+p.wx*dt;p.z=o.z+p.wz*dt;});
  for(let pass=0;pass<3;pass++)for(let i=0;i<runners.length;i++){const a=runners[i];for(const b of[...runners.slice(0,i),...statics]){const d=gap(a,b),r=b.radius||.9;if(d<r&&d>.001){const push=r-d,nx=(a.x-b.x)/d,nz=(a.z-b.z)/d,moving=runners.includes(b);a.x+=nx*push*(moving?.5:1);a.z+=nz*push*(moving?.5:1);if(moving){b.x-=nx*push*.5;b.z-=nz*push*.5;}}}}
  runners.forEach((p,i)=>{const o=old[i];if(!p.leap){const d=gap(p,o),max=8*dt;if(d>max){p.x=o.x+(p.x-o.x)*max/d;p.z=o.z+(p.z-o.z)*max/d;}base[i]+=Math.min(d,max);}
   const sp=p.leap?Math.hypot(p.wx,p.wz):gap(p,o)/dt,want=sp>.45?(p.leap?Math.atan2(p.wx,p.wz):Math.atan2(p.x-o.x,p.z-o.z)):face(p);p.leap=false;p.heading+=clamp(turn(p.heading,want),-8*dt,8*dt);p.travel=base[i];p.speed=(first?sp:p.shown+(sp-p.shown)*Math.min(1,dt/.05));p.shown=p.speed;p.speed/=LIVE;p.vx=p.wx/LIVE;p.vz=p.wz/LIVE;});
  v=next;emit(v,crossing);}
}
/* between the ball in the net and the celebration: the scorer turns away and runs, the others slow down */
function wheel({players,stops,team,dir,flank,venue,scorerId,variant=0,dismissed=[],seconds,step}){
 const world=p=>({x:p.x*dir,z:p.z*dir*flank}),origin=world(players.find(p=>p.id===scorerId)),target=sameEnd(Layout.nearbyDestination(team,dir,venue,variant,origin),dir,origin,venue,team),cast=company(players,team,scorerId,dismissed,world,origin);
 const statics=[...players.filter(p=>!cast.some(q=>q.id===p.id)&&!dismissed.includes(p.id)).map(p=>({x:stops[p.id].x,z:stops[p.id].z,radius:.88,id:p.id})),...Layout.obstacles().map(p=>({...world(p),radius:p.radius}))],ends=placed(cast,scorerId,target,world);
 const routes=cast.map(p=>wayTo(p,ends.get(p.id),target,statics,world)),rows=[];
 for(const p of cast){p.wx=(p.vx||0)*LIVE;p.wz=(p.vz||0)*LIVE;p.shown=(p.speed||0)*LIVE;}
 const plans=cast.map((p,i)=>{const wait=p.id===scorerId?.05:.24+.09*i,v0=0;return{jump:false,at:v=>gained(Math.max(0,v-wait),v0,p.id===scorerId?TOP:6.2)};});
 drive({runners:cast,routes,plans,cut:Infinity,statics,from:0,to:seconds,step:()=>step,face:p=>p.heading,emit:()=>rows.push(cast.map(p=>({id:p.id,x:p.x,z:p.z,vx:p.vx,vz:p.vz,heading:p.heading,travel:p.travel,speed:p.speed})))});
 return{target,rows,ids:cast.map(p=>p.id)};}
function company(players,team,scorerId,dismissed,world,origin){return players.filter(p=>p.team===team&&!p.keeper&&!dismissed.includes(p.id)).sort((a,b)=>gap(world(a),origin)-gap(world(b),origin)).slice(0,6).map(p=>({...p}));}
function placed(runners,scorerId,target,world){const slots=Layout.groupSlots(target).slice(0,runners.length),scorer=runners.find(p=>p.id===scorerId)||runners[0],map=new Map([[scorer.id,slots[0]]]),free=slots.slice(1);for(const p of runners.filter(p=>p!==scorer).sort((a,b)=>world(a).z-world(b).z)){let k=0;for(let i=1;i<free.length;i++)if(gap(world(p),free[i])<gap(world(p),free[k]))k=i;map.set(p.id,free.splice(k,1)[0]);}return map;}
function wayTo(p,end,target,statics,world){const start=world(p),gate=target.side==='goal-side'?{x:Math.sign(target.x)*49,z:end.z}:{x:end.x,z:-29},obs=statics.map(o=>({...world(o),radius:o.radius})).filter(o=>o.x>=Math.min(start.x,gate.x,end.x)-3&&o.x<=Math.max(start.x,gate.x,end.x)+3&&o.z>=Math.min(start.z,gate.z,end.z)-3&&o.z<=Math.max(start.z,gate.z,end.z)+3),route=path(start,gate,end,obs);return{length:route.length,at:q=>world(route.at(q))};}
/* V441: the last seconds belong to the team. The mates used to stand two metres apart, each with a dance of his own; now they come in and
   hold each other. Places seen from the scorer, who keeps facing the supporters: [along the line, behind him, turned in], metres and radians.
   Order from one side to the other, so nobody crosses anybody. */
const FORMATION={tight:[[-.61,.10,.42],[-.37,.62,.16],[0,1.06,0],[.37,.62,-.16],[.61,.10,-.42]],open:[[-1.12,.30,.75],[-.86,1.18,.45],[0,1.55,0],[.86,1.18,-.45],[1.12,.30,-.75]]};
const TIGHT=new Set(['huddle','pileOn','jumpTogether','armsLinked','liftScorer','slideTogether']),pace=u=>u*u*(3-2*u);
/* who holds whom, in the trunk of the other: arm 0 right, 1 left; everybody faces the same way, his left side is the negative side of the line */
function holds(place,at){const back=.46,top=.525,out=[],who=k=>at[k];if(place===0){out.push([0,'s',[-.05,back,-.135]]);}if(place===4)out.push([1,'s',[.05,back,-.135]]);
 if(place===1)out.push([0,'s',[.165,top,-.03]],[1,0,[-.165,top,-.03]]);if(place===3)out.push([1,'s',[-.165,top,-.03]],[0,4,[.165,top,-.03]]);if(place===2)out.push([1,1,[-.165,top,-.03]],[0,3,[.165,top,-.03]]);
 if(place==='s')out.push([1,0,[-.02,back,-.135]],[0,4,[.02,back,-.135]]);return out.filter(h=>who(h[1])!==undefined).map(h=>({arm:h[0],who:who(h[1]),at:h[2]}));}
function gathering({runners,scorer,target,routine,world,local}){const n=target.normal,t={x:-n.z,z:n.x},c=world(scorer),kind=TIGHT.has(routine)?'tight':'open',mates=runners.filter(p=>p!==scorer),off=p=>{const w=world(p);return(w.x-c.x)*t.x+(w.z-c.z)*t.z;},seats=(mates.length===5?[0,1,2,3,4]:mates.length===4?[0,1,3,4]:mates.length===3?[0,2,4]:mates.length===2?[0,4]:[4]).slice(0,mates.length),at={s:scorer.id},plan=new Map(),face=Math.atan2(local(n).x,local(n).z),mirror=Math.sign(Math.sin(Math.atan2(local(t).x,local(t).z)-face))||1;
 mates.sort((a,b)=>off(a)-off(b)).forEach((p,i)=>{const seat=seats[i],[along,behind,turned]=FORMATION[kind][seat],w={x:c.x+t.x*along-n.x*behind,z:c.z+t.z*along-n.z*behind},end=local(w),length=gap(p,end);at[seat]=p.id;plan.set(p.id,{seat,from:{x:p.x,z:p.z,heading:p.heading,travel:p.travel||0},end,length,start:.04+.07*i,time:Math.max(.55,length/2.7),heading:face+turned*mirror});});
 plan.set(scorer.id,{seat:'s',from:{x:scorer.x,z:scorer.z,heading:scorer.heading,travel:scorer.travel||0},end:{x:scorer.x,z:scorer.z},length:0,start:0,time:.5,heading:face});
 /* seconds of video after the mates have come together */
 return{kind,routine,sample(id,v){const g=plan.get(id);if(!g)return null;const u=clamp((v-g.start)/g.time,0,1),q=pace(u),speed=g.length*6*u*(1-u)/g.time,way=g.length>.05?Math.atan2(g.end.x-g.from.x,g.end.z-g.from.z):g.heading,turnIn=pace(clamp((v-g.start)/(g.time*.45),0,1)),out=pace(clamp((v-g.start-g.time*.5)/(g.time*.6),0,1)),toWay=g.from.heading+turn(g.from.heading,way)*turnIn*(g.length>.5?1:0),heading=toWay+turn(toWay,g.heading)*out;
  return{x:g.from.x+(g.end.x-g.from.x)*q,z:g.from.z+(g.end.z-g.from.z)*q,vx:Math.sin(way)*speed/LIVE,vz:Math.cos(way)*speed/LIVE,heading,travel:g.from.travel+g.length*q,speed:speed/LIVE,stroll:speed>.05,groupSeat:g.seat,groupKind:kind,groupNear:pace(clamp((v-g.start-g.time*.55)/(g.time*.6),0,1)),hug:kind==='tight'?holds(g.seat,at).map(h=>({...h,w:Math.min(pace(clamp((v-g.start-g.time*.6)/.4,0,1)),arrived(h.who,v))})):null};}};
 function arrived(id,v){const g=plan.get(id);return g?pace(clamp((v-g.start-g.time*.6)/.4,0,1)):0;}}
function create({players,team,dir,flank,venue,scorerId,variant=0,holdSeconds=HOLD,soloSeconds=2.7,dismissed=[],rates=null,spot=null,cast=null,routine=null}){
 const hold=clamp(holdSeconds,2,8),world=p=>({x:p.x*dir,z:p.z*dir*flank}),local=world,origin=world(players.find(p=>p.id===scorerId)||players.find(p=>p.team===team&&!p.keeper)),target=spot||sameEnd(Layout.nearbyDestination(team,dir,venue,variant,origin),dir,origin,venue,team);
 const runners=(cast?cast.map(id=>players.find(p=>p.id===id)):players.filter(p=>p.team===team&&!p.keeper&&!dismissed.includes(p.id)).sort((a,b)=>gap(world(a),origin)-gap(world(b),origin)).slice(0,6)).map(p=>({...p,vx:0,vz:0})),scorer=runners.find(p=>p.id===scorerId)||runners[0],slots=Layout.groupSlots(target).slice(0,runners.length),assignment=new Map([[scorer.id,slots[0]]]),available=slots.slice(1);
 for(const p of runners.filter(p=>p!==scorer).sort((a,b)=>world(a).z-world(b).z)){let k=0;for(let i=1;i<available.length;i++)if(gap(world(p),available[i])<gap(world(p),available[k]))k=i;assignment.set(p.id,available.splice(k,1)[0]);}
 const fixedPlayers=players.filter(p=>(p.team!==team||p.keeper)&&!dismissed.includes(p.id)),allObstacles=[...fixedPlayers.map(p=>({...world(p),radius:.88,id:p.id})),...Layout.obstacles()];
 const routes=runners.map(p=>{const start=world(p),end=assignment.get(p.id),gate=target.side==='goal-side'?{x:Math.sign(target.x)*49,z:end.z}:{x:end.x,z:-29};
  const obs=allObstacles.filter(o=>o.x>=Math.min(start.x,gate.x,end.x)-3&&o.x<=Math.max(start.x,gate.x,end.x)+3&&o.z>=Math.min(start.z,gate.z,end.z)-3&&o.z<=Math.max(start.z,gate.z,end.z)+3);
  const route=path(start,gate,end,obs);return{length:route.length,end:local(end),at:q=>local(route.at(q))};
 });
 const scorerIndex=runners.indexOf(scorer),scorerTime=routes[scorerIndex].length/4.1+1.6,soloStart=scorerTime,soloEnd=soloStart+clamp(soloSeconds,2.7,4),joinAt=.65,teamTime=Math.max(0,...routes.filter((_,i)=>i!==scorerIndex).map(r=>r.length/4.2+1.8));
 let cutRow=-1,runDuration=Math.ceil(Math.max(soloEnd+.8,Math.min(joinAt+teamTime+1.1,soloEnd+3))/STEP)*STEP;const maxRun=runDuration,frames=[],staticLocal=allObstacles.map(p=>({...local(p),radius:p.radius||.88}));
 const record=()=>{const frame=new Float32Array(runners.length*7);runners.forEach((p,i)=>frame.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel||0,p.speed||0],i*7));frames.push(frame);};record();
 if(rates){const clock=clockOf(rates,soloStart,soloEnd),V=clock.run,cut=Math.max(V*.42,V-.95),order=runners.map((p,i)=>i).filter(i=>i!==scorerIndex).sort((a,b)=>routes[a].length-routes[b].length),media=local(target.media);
  runners.forEach((p,i)=>{const now=players.find(q=>q.id===p.id);p.vx=now.vx||0;p.vz=now.vz||0;p.wx=p.vx*LIVE;p.wz=p.vz*LIVE;p.speed=now.speed||0;p.shown=p.speed*LIVE;});frames.length=0;record();
  const plans=runners.map((p,i)=>{const k=order.indexOf(i),v0=Math.min(TOP,Math.hypot(p.wx,p.wz));return i===scorerIndex?runPlan(routes[i].length,V+.25,v0,cut,TOP):runPlan(routes[i].length,V+.8+.36*k,Math.min(6.4,v0),cut,6.4);}),ends=Math.round(runDuration/STEP);
  let tick=0;drive({runners,routes,plans,cut,statics:staticLocal,from:0,to:clock.video(ends*STEP),step:()=>clock.video((tick+1)*STEP)-clock.video(tick*STEP),face:p=>Math.atan2(media.x-p.x,media.z-p.z),emit:(v,crossing)=>{tick++;if(crossing&&plans.some(q=>q.jump))cutRow=tick-1;runners.forEach(p=>{const w=world(p);w.x=clamp(w.x,-55.02,55.02);w.z=clamp(w.z,-34.75,34.75);Object.assign(p,local(w));});record();}});while(frames.length<=ends)record();
  const cutAt=cutRow>=0?cutRow*STEP:null,crowd=routine?gathering({runners,scorer,target,routine,world,local}):null,base=make(runners.map(p=>p.id));if(crowd){const first=base.sample;base.sample=time=>time<runDuration?first(time):first(time).map(p=>({...p,...crowd.sample(p.id,(time-runDuration)/LIVE)}));base.gathering=crowd.kind;}
  /* the poses of the run use the clock of the picture too: arms used to wave and slides to last a quarter of their time */
  return{...base,cutAt,slideLead:LEAD,clock:t=>t<soloStart?soloStart-V+clock.video(t):t};}
 for(let tick=1;tick<=Math.round(runDuration/STEP);tick++){
  const t=tick*STEP,old=runners.map(p=>({...p}));
  runners.forEach((p,i)=>{const o=old[i],isScorer=p.id===scorer.id,start=isScorer?0:joinAt,travelTime=isScorer?scorerTime:routes[i].length/4.2+1.8,age=Math.max(0,t-start),q=clamp(age/travelTime,0,1),smooth=q*q*(3-2*q),aim=routes[i].at(smooth);let vx=t<start?0:(aim.x-o.x)*5.5,vz=t<start?0:(aim.z-o.z)*5.5;
   for(const b of [...old,...staticLocal]){if(b.id===p.id)continue;const d=gap(o,b),r=b.radius||1.02;if(d<r+.20&&d>.001){const force=(r+.20-d)*7;vx+=(o.x-b.x)/d*force;vz+=(o.z-b.z)/d*force;}}
   const speed=Math.hypot(vx,vz),cap=Math.min(1,6.2/Math.max(.001,speed));vx*=cap;vz*=cap;const ax=vx-o.vx,az=vz-o.vz,acc=Math.hypot(ax,az),f=Math.min(1,9*STEP/Math.max(.001,acc));p.vx=o.vx+ax*f;p.vz=o.vz+az*f;p.x=o.x+p.vx*STEP;p.z=o.z+p.vz*STEP;
  });
  for(let pass=0;pass<3;pass++)for(let i=0;i<runners.length;i++){const a=runners[i];for(const b of [...runners.slice(0,i),...staticLocal]){const d=gap(a,b),r=b.radius||.90;if(d<r&&d>.001){const push=r-d,nx=(a.x-b.x)/d,nz=(a.z-b.z)/d,moving=runners.includes(b);a.x+=nx*push*(moving?.5:1);a.z+=nz*push*(moving?.5:1);if(moving){b.x-=nx*push*.5;b.z-=nz*push*.5;}}}}
  runners.forEach((p,i)=>{const o=old[i],w=world(p);w.x=clamp(w.x,-55.02,55.02);w.z=clamp(w.z,-34.75,34.75);Object.assign(p,local(w));const d=gap(p,o),max=6.65*STEP;if(d>max){p.x=o.x+(p.x-o.x)*max/d;p.z=o.z+(p.z-o.z)*max/d;}p.vx=(p.x-o.x)/STEP;p.vz=(p.z-o.z)/STEP;p.speed=Math.hypot(p.vx,p.vz);p.travel=(o.travel||0)+gap(p,o);const desired=p.speed>.18?Math.atan2(p.vx,p.vz):Math.atan2(local(target.media).x-p.x,local(target.media).z-p.z);p.heading=o.heading+clamp(turn(o.heading,desired),-4.7*STEP,4.7*STEP);});
  record();if(tick===Math.round(runDuration/STEP)&&runDuration<maxRun&&runners.some((p,i)=>gap(p,routes[i].end)>.35))runDuration+=1;
 }
 return make(runners.map(p=>p.id));
 function make(ids){const scorerArrival=soloStart,row=cutRow;return{target,scorer:scorer.id,scorerArrival,leadDelay:joinAt,soloStart,soloEnd,runDuration,duration:runDuration+hold,hold,frames,ids,stageAt(time){return time<soloStart?'run':time<soloEnd?'solo':time<runDuration?'join':'group';},sample(time){const t=clamp(time/STEP,0,frames.length-1),i=Math.min(frames.length-2,Math.floor(t+1e-6)),q=i===row?1:Math.max(0,t-i),a=frames[i],b=frames[i+1];return ids.map((id,j)=>{const k=j*7;return{id,x:a[k]+(b[k]-a[k])*q,z:a[k+1]+(b[k+1]-a[k+1])*q,vx:a[k+2]+(b[k+2]-a[k+2])*q,vz:a[k+3]+(b[k+3]-a[k+3])*q,heading:a[k+4]+turn(a[k+4],b[k+4])*q,travel:a[k+5]+(b[k+5]-a[k+5])*q,speed:time>=runDuration?0:a[k+6]+(b[k+6]-a[k+6])*q};});}};}
}
// V109: 85% of goals draw from the 100-celebration pack; the rest keep the original clip styles.
const Pack=(typeof globalThis!=='undefined'&&globalThis.Next90CelebrationPack)||(typeof module==='object'&&module.exports?require('./celebration-pack.js'):null);
function plan(seed,index){const n0=(Math.imul((seed||91)^0x51ed27,2246822519)+index*7919)>>>0;if(Pack&&n0%100<85){const c=Pack.pick(seed||91,index);return{style:c.style,variant:c.variant,soloSeconds:c.soloSeconds,teamRoutine:c.team,packId:c.id,slides:['kneeSlide','bellySlide','sideSlide'].includes(c.arrival)};}return legacyPlan(seed,index);}
function legacyPlan(seed,index){const n=(Math.imul((seed||91)^0x736576,1664525)>>>0),styles=['armsWide','heart','salute','airplane','clapCrowd','pointToCrowd','doublePump','earCup','skyPoint','crowdConductor'];const teamRoutine=Pack?Pack.teamRoutines[(n+index*3)%Pack.teamRoutines.length]:null;return{teamRoutine,style:index%2===0?((Math.floor(index/2)+(n%2))%2?'packDance':'packCheer'):styles[(Math.floor(index/2)+n)%styles.length],variant:(n+index*5)%6,soloSeconds:3.2};}
return{create,wheel,destination,HOLD,STEP,plan,TIGHT,FORMATION};
});
