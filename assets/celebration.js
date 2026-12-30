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
const CAST=8/* V451 the scorer and seven: two more jump onto the group from behind */,LIVE=1.5,GAIN=5.4,TOP=7.1,BRAKE=5.6,LEAD=.75;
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
   for(const e of[...old,...statics]){if(e.id!==undefined&&e.id===p.id||e.guest&&!p.guest)continue;const d=gap(o,e),r=(e.radius||1.02)+.2;if(d<r&&d>.001){const f=(r-d)*7;vx+=(o.x-e.x)/d*f;vz+=(o.z-e.z)/d*f;}}
   const sp=Math.hypot(vx,vz),cap=Math.min(1,7.8/Math.max(.001,sp));vx*=cap;vz*=cap;const cx=vx-o.wx,cz=vz-o.wz,f=Math.min(1,16*dt/Math.max(.001,Math.hypot(cx,cz)));p.wx=o.wx+cx*f;p.wz=o.wz+cz*f;p.x=o.x+p.wx*dt;p.z=o.z+p.wz*dt;});
  for(let pass=0;pass<3;pass++)for(let i=0;i<runners.length;i++){const a=runners[i];for(const b of[...runners.slice(0,i),...statics]){if(b.id!==undefined&&b.id===a.id)continue;const d=gap(a,b),r=b.radius||.9;if(d<r&&d>.001){const push=Math.min(r-d,.75*dt/* who starts beside somebody is not thrown aside */),nx=(a.x-b.x)/d,nz=(a.z-b.z)/d,moving=runners.includes(b)&&!(a.guest&&!b.guest);a.x+=nx*push*(moving?.5:1);a.z+=nz*push*(moving?.5:1);if(moving){b.x-=nx*push*.5;b.z-=nz*push*.5;}}}}
  runners.forEach((p,i)=>{const o=old[i];if(!p.leap){const d=gap(p,o),max=8*dt;if(d>max){p.x=o.x+(p.x-o.x)*max/d;p.z=o.z+(p.z-o.z)*max/d;}base[i]+=Math.min(d,max);}
   const sp=p.leap?Math.hypot(p.wx,p.wz):gap(p,o)/dt,want=sp>.45?(p.leap?Math.atan2(p.wx,p.wz):Math.atan2(p.x-o.x,p.z-o.z)):face(p);p.leap=false;p.heading+=clamp(turn(p.heading,want),-8*dt,8*dt);p.travel=base[i];p.speed=(first?sp:p.shown+(sp-p.shown)*Math.min(1,dt/.05));p.shown=p.speed;p.speed/=LIVE;p.vx=p.wx/LIVE;p.vz=p.wz/LIVE;});
  v=next;emit(v,crossing);}
}
/* V453 the runs to the corner give way to each other in small shoves; seen at 60 pictures a second that was a twitch. The same ways are drawn
   once more with the legs of people (human-pace.js), in the seconds of the film; start, slide and arrival stay. */
const Pace=globalThis.Next90HumanPace||(typeof require==='function'?require('./human-pace.js'):null);
function softened(rows,count,film,cut=-1){if(!Pace)return;const H=1/60,part=(from,to)=>{const t0=film(from),n=Math.round((film(to)-t0)/H)+1;if(n<12)return;const T=[],hold=[];let k=from;const at=[];for(let m=0;m<n;m++){const t=t0+m*H;while(k<to-1&&film(k+1)<=t)k++;const a=film(k),b=film(k+1);at.push([k,clamp((t-a)/Math.max(1e-9,b-a),0,1)]);}
  for(let i=0;i<22;i++){const x=new Float64Array(n),z=new Float64Array(n),h=new Float32Array(n).fill(1);if(i<count)for(let m=0;m<n;m++){const[q,u]=at[m],a=rows[q],b=rows[Math.min(to,q+1)],e=i*7;x[m]=a[e]+(b[e]-a[e])*u;z[m]=a[e+1]+(b[e+1]-a[e+1])*u;}else{x.fill(900+i*9);z.fill(900);}h[0]=h[1]=h[n-1]=1e5;T.push({x,z});hold.push(h);}
  const done=Pace.team(T,hold,H,null,9.5);for(let i=0;i<count;i++){if(!done[i].moved)continue;const e=i*7;let way=0,last=null;for(let j=from;j<=to;j++){const f=clamp((film(j)-t0)/H,0,n-1),m=Math.min(n-2,Math.floor(f)),u=f-m,r=rows[j],D=(P,q)=>P[m]+(P[m+1]-P[m])*u;r[e]+=D(done[i].x)-D(T[i].x);r[e+1]+=D(done[i].z)-D(T[i].z);
    const a=Math.max(0,m-1),b=Math.min(n-1,m+2),s=1/((b-a)*H),vx=(done[i].x[b]-done[i].x[a])*s,vz=(done[i].z[b]-done[i].z[a])*s;r[e+2]=vx/LIVE;r[e+3]=vz/LIVE;r[e+6]=Math.hypot(vx,vz)/LIVE;if(last)way+=Math.hypot(r[e]-last[0],r[e+1]-last[1]);else way=r[e+5];last=[r[e],r[e+1]];r[e+5]=way;}}};
 const end=rows.length-1;if(cut>=0){part(0,cut);part(cut+1,end);}else part(0,end);}
/* between the ball in the net and the celebration: the scorer turns away and runs, the others slow down */
function wheel({players,stops,team,dir,flank,venue,scorerId,variant=0,dismissed=[],seconds,step}){
 const world=p=>({x:p.x*dir,z:p.z*dir*flank}),origin=world(players.find(p=>p.id===scorerId)),target=sameEnd(Layout.nearbyDestination(team,dir,venue,variant,origin),dir,origin,venue,team),cast=company(players,team,scorerId,dismissed,world,origin);
 cast.forEach((p,i)=>{p.guest=i>=6;});/* the last two make way; the way of the others, and with it the length of the scene, stays */
 const statics=[...players.filter(p=>!cast.some(q=>q.id===p.id&&!q.guest)&&!dismissed.includes(p.id)).map(p=>({x:stops[p.id].x,z:stops[p.id].z,radius:.88,id:p.id})),...Layout.obstacles().map(p=>({...world(p),radius:p.radius}))],ends=placed(cast,scorerId,target,world);
 const routes=cast.map(p=>wayTo(p,ends.get(p.id),target,statics,world)),rows=[];
 for(const p of cast){p.wx=(p.vx||0)*LIVE;p.wz=(p.vz||0)*LIVE;p.shown=(p.speed||0)*LIVE;}
 const plans=cast.map((p,i)=>{const wait=p.id===scorerId?.05:.24+.09*i,v0=0;return{jump:false,at:v=>gained(Math.max(0,v-wait),v0,p.id===scorerId?TOP:6.2)};});
 drive({runners:cast,routes,plans,cut:Infinity,statics,from:0,to:seconds,step:()=>step,face:p=>p.heading,emit:()=>rows.push(cast.map(p=>({id:p.id,x:p.x,z:p.z,vx:p.vx,vz:p.vz,heading:p.heading,travel:p.travel,speed:p.speed})))});
 return{target,rows,ids:cast.map(p=>p.id)};}
function company(players,team,scorerId,dismissed,world,origin){return players.filter(p=>p.team===team&&!p.keeper&&!dismissed.includes(p.id)).sort((a,b)=>gap(world(a),origin)-gap(world(b),origin)).slice(0,CAST).map(p=>({...p}));}
function placed(runners,scorerId,target,world){const slots=Layout.groupSlots(target).slice(0,runners.length),scorer=runners.find(p=>p.id===scorerId)||runners[0],map=new Map([[scorer.id,slots[0]]]),free=slots.slice(1,6);for(const p of [...runners.slice(0,6).filter(p=>p!==scorer).sort((a,b)=>world(a).z-world(b).z),...runners.slice(6)]){if(!free.length)free.push(...slots.slice(6));let k=0;for(let i=1;i<free.length;i++)if(gap(world(p),free[i])<gap(world(p),free[k]))k=i;map.set(p.id,free.splice(k,1)[0]);}return map;}
function wayTo(p,end,target,statics,world){const start=world(p),gate=target.side==='goal-side'?{x:Math.sign(target.x)*49,z:end.z}:{x:end.x,z:-29},obs=statics.map(o=>({...world(o),radius:o.radius})).filter(o=>o.x>=Math.min(start.x,gate.x,end.x)-3&&o.x<=Math.max(start.x,gate.x,end.x)+3&&o.z>=Math.min(start.z,gate.z,end.z)-3&&o.z<=Math.max(start.z,gate.z,end.z)+3),route=path(start,gate,end,obs);return{length:route.length,at:q=>world(route.at(q))};}
/* V441: the last seconds belong to the team. The mates used to stand two metres apart, each with a dance of his own; now they come in and
   hold each other. Places seen from the scorer, who keeps facing the supporters: [along the line, behind him, turned in], metres and radians.
   Order from one side to the other, so nobody crosses anybody. */
const FORMATION={tight:[[-.61,.10,.42],[-.37,.62,.16],[0,1.06,0],[.37,.62,-.16],[.61,.10,-.42],[-.73,1.21,.34],[.73,1.21,-.34]],open:[[-1.12,.30,.75],[-.86,1.18,.45],[0,1.55,0],[.86,1.18,-.45],[1.12,.30,-.75],[-1.62,1.86,.40],[1.62,1.86,-.40]]};
const TIGHT=new Set(['huddle','pileOn','jumpTogether','armsLinked','liftScorer','slideTogether']),pace=u=>u*u*(3-2*u);
/* who holds whom, in the trunk of the other: arm 0 right, 1 left; everybody faces the same way, his left side is the negative side of the line */
function holds(place,at){const back=.46,top=.525,out=[],who=k=>at[k];if(place===0){out.push([0,'s',[-.05,back,-.135]]);}if(place===4)out.push([1,'s',[.05,back,-.135]]);
 if(place===1)out.push([0,'s',[.165,top,-.03]],[1,0,[-.165,top,-.03]]);if(place===3)out.push([1,'s',[-.165,top,-.03]],[0,4,[.165,top,-.03]]);if(place===2)out.push([1,1,[-.165,top,-.03]],[0,3,[.165,top,-.03]]);if(place===5)out.push([1,1,[-.06,top-.02,-.13]],[0,2,[-.12,top-.02,-.12]]);if(place===6)out.push([0,3,[.06,top-.02,-.13]],[1,2,[.12,top-.02,-.12]]);
 if(place==='s')out.push([1,0,[-.02,back,-.135]],[0,4,[.02,back,-.135]]);return out.filter(h=>who(h[1])!==undefined).map(h=>({arm:h[0],who:who(h[1]),at:h[2]}));}
function gathering({runners,scorer,target,routine,world,local}){const n=target.normal,t={x:-n.z,z:n.x},c=world(scorer),kind=TIGHT.has(routine)||(scorer.id*7+String(routine).length*3+Math.round(Math.abs(target.z)))%5<3/* V451 mostly one heap of people */?'tight':'open',all=runners.filter(p=>p!==scorer),late=[...all].sort((a,b)=>gap(b,scorer)-gap(a,scorer)).slice(0,Math.max(0,all.length-5)),mates=all.filter(p=>!late.includes(p)),off=p=>{const w=world(p);return(w.x-c.x)*t.x+(w.z-c.z)*t.z;},seats=(mates.length===5?[0,1,2,3,4]:mates.length===4?[0,1,3,4]:mates.length===3?[0,2,4]:mates.length===2?[0,4]:[4]).slice(0,mates.length),at={s:scorer.id},plan=new Map(),face=Math.atan2(local(n).x,local(n).z),mirror=Math.sign(Math.sin(Math.atan2(local(t).x,local(t).z)-face))||1;
 late.sort((a,b)=>off(a)-off(b));const order=mates.sort((a,b)=>off(a)-off(b)).map((p,i)=>[p,seats[i],.04+.07*i]).concat(late.map((p,i)=>[p,late.length===1?(off(p)<0?5:6):5+i,.34+.14*i]));
 order.forEach(([p,seat,start])=>{const [along,behind,turned]=FORMATION[kind][seat],w={x:c.x+t.x*along-n.x*behind,z:c.z+t.z*along-n.z*behind},end=local(w),length=gap(p,end);at[seat]=p.id;plan.set(p.id,{seat,from:{x:p.x,z:p.z,heading:p.heading,travel:p.travel||0},end,length,start,time:Math.max(.55,length/2.7),heading:face+turned*mirror});});
 plan.set(scorer.id,{seat:'s',from:{x:scorer.x,z:scorer.z,heading:scorer.heading,travel:scorer.travel||0},end:{x:scorer.x,z:scorer.z},length:0,start:0,time:.5,heading:face});
 /* seconds of video after the mates have come together */
 return{kind,routine,sample(id,v){const g=plan.get(id);if(!g)return null;const u=clamp((v-g.start)/g.time,0,1),q=pace(u),speed=g.length*6*u*(1-u)/g.time,way=g.length>.05?Math.atan2(g.end.x-g.from.x,g.end.z-g.from.z):g.heading,turnIn=pace(clamp((v-g.start)/(g.time*.45),0,1)),out=pace(clamp((v-g.start-g.time*.5)/(g.time*.6),0,1)),toWay=g.from.heading+turn(g.from.heading,way)*turnIn*(g.length>.5?1:0),heading=toWay+turn(toWay,g.heading)*out;
  return{x:g.from.x+(g.end.x-g.from.x)*q,z:g.from.z+(g.end.z-g.from.z)*q,vx:Math.sin(way)*speed/LIVE,vz:Math.cos(way)*speed/LIVE,heading,travel:g.from.travel+g.length*q,speed:speed/LIVE,stroll:speed>.05,groupSeat:g.seat,groupKind:kind,groupNear:pace(clamp((v-g.start-g.time*.55)/(g.time*.6),0,1)),hug:kind==='tight'?holds(g.seat,at).map(h=>({...h,w:Math.min(pace(clamp((v-g.start-g.time*.6)/.4,0,1)),arrived(h.who,v))})):null};}};
 function arrived(id,v){const g=plan.get(id);return g?pace(clamp((v-g.start-g.time*.6)/.4,0,1)):0;}}
function create({players,team,dir,flank,venue,scorerId,variant=0,holdSeconds=HOLD,soloSeconds=2.7,dismissed=[],rates=null,spot=null,cast=null,routine=null,heap=null/* V451 the short celebration of a summary: seconds of film until everybody hangs on the scorer */}){
 const hold=clamp(holdSeconds,2,8),world=p=>({x:p.x*dir,z:p.z*dir*flank}),local=world,origin=world(players.find(p=>p.id===scorerId)||players.find(p=>p.team===team&&!p.keeper)),target=spot||sameEnd(Layout.nearbyDestination(team,dir,venue,variant,origin),dir,origin,venue,team);
 const runners=(cast?cast.map(id=>players.find(p=>p.id===id)):players.filter(p=>p.team===team&&!p.keeper&&!dismissed.includes(p.id)).sort((a,b)=>gap(world(a),origin)-gap(world(b),origin)).slice(0,rates?CAST:6)).map(p=>({...p,vx:0,vz:0})),scorer=runners.find(p=>p.id===scorerId)||runners[0],slots=Layout.groupSlots(target).slice(0,runners.length),assignment=new Map([[scorer.id,slots[0]]]),available=slots.slice(1,6),later=runners.slice(6);
 for(const p of [...runners.slice(0,6).filter(p=>p!==scorer).sort((a,b)=>world(a).z-world(b).z),...later]){if(!available.length)available.push(...slots.slice(6));let k=0;for(let i=1;i<available.length;i++)if(gap(world(p),available[i])<gap(world(p),available[k]))k=i;assignment.set(p.id,available.splice(k,1)[0]);}
 const fixedPlayers=players.filter(p=>(p.team!==team||p.keeper)&&!dismissed.includes(p.id)),allObstacles=[...fixedPlayers.map(p=>({...world(p),radius:.88,id:p.id})),...Layout.obstacles()];
 const routes=runners.map(p=>{const start=world(p),end=assignment.get(p.id),gate=target.side==='goal-side'?{x:Math.sign(target.x)*49,z:end.z}:{x:end.x,z:-29};
  const obs=allObstacles.filter(o=>o.x>=Math.min(start.x,gate.x,end.x)-3&&o.x<=Math.max(start.x,gate.x,end.x)+3&&o.z>=Math.min(start.z,gate.z,end.z)-3&&o.z<=Math.max(start.z,gate.z,end.z)+3);
  const route=path(start,gate,end,obs);return{length:route.length,end:local(end),at:q=>local(route.at(q))};
 });
 const scorerIndex=runners.indexOf(scorer),scorerTime=routes[scorerIndex].length/4.1+1.6,soloStart=scorerTime,soloEnd=soloStart+(heap?Math.max(.6,heap-soloStart/rates.run):clamp(soloSeconds,2.7,4)),joinAt=.65,teamTime=Math.max(0,...routes.filter((_,i)=>i!==scorerIndex&&i<6/* the length of the scene stays */).map(r=>r.length/4.2+1.8));
 let cutRow=-1,runDuration=heap?Math.ceil(soloEnd/STEP)*STEP:Math.ceil(Math.max(soloEnd+.8,Math.min(joinAt+teamTime+1.1,soloEnd+3))/STEP)*STEP;const maxRun=runDuration,frames=[],staticLocal=allObstacles.map(p=>({...local(p),radius:p.radius||.88}));
 const record=()=>{const frame=new Float32Array(runners.length*7);runners.forEach((p,i)=>frame.set([p.x,p.z,p.vx,p.vz,p.heading,p.travel||0,p.speed||0],i*7));frames.push(frame);};record();
 if(rates){const clock=clockOf(rates,soloStart,soloEnd),V=clock.run,cut=Math.max(V*.42,V-.95),order=runners.map((p,i)=>i).filter(i=>i!==scorerIndex).sort((a,b)=>routes[a].length-routes[b].length),media=local(target.media);
  runners.forEach((p,i)=>{const now=players.find(q=>q.id===p.id);p.vx=now.vx||0;p.vz=now.vz||0;p.wx=p.vx*LIVE;p.wz=p.vz*LIVE;p.speed=now.speed||0;p.shown=p.speed*LIVE;});frames.length=0;record();
  const plans=runners.map((p,i)=>{const k=order.indexOf(i),v0=Math.min(TOP,Math.hypot(p.wx,p.wz));return i===scorerIndex?runPlan(routes[i].length,V+.25,v0,cut,TOP):runPlan(routes[i].length,heap?Math.max(V+.35,heap-.42+.07*k):V+.8+.36*Math.min(k,4)+.12*Math.max(0,k-4),Math.min(6.4,v0),cut,6.4);}),ends=Math.round(runDuration/STEP);
  let tick=0;drive({runners,routes,plans,cut,statics:staticLocal,from:0,to:clock.video(ends*STEP),step:()=>clock.video((tick+1)*STEP)-clock.video(tick*STEP),face:p=>Math.atan2(media.x-p.x,media.z-p.z),emit:(v,crossing)=>{tick++;if(crossing&&plans.some(q=>q.jump))cutRow=tick-1;runners.forEach(p=>{const w=world(p);w.x=clamp(w.x,-55.02,55.02);w.z=clamp(w.z,-34.75,34.75);Object.assign(p,local(w));});record();}});while(frames.length<=ends)record();softened(frames,runners.length,k=>clock.video(k*STEP),cutRow);
  const cutAt=cutRow>=0?cutRow*STEP:null,crowd=routine?gathering({runners,scorer,target,routine,world,local}):null,base=make(runners.map(p=>p.id));if(crowd){const first=base.sample;base.sample=time=>time<runDuration?first(time):first(time).map(p=>({...p,...crowd.sample(p.id,(time-runDuration)/(heap?1:LIVE))}));base.gathering=crowd.kind;}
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
/* V448: a side that is still behind in the last minutes does not dance. The scorer goes into the goal, takes the ball out of the net and
   runs with it to the centre spot; two mates run out with him, everybody else hurries back. The scene lasts exactly as long as the
   celebration it replaces. Frame of the attack (+x is the goal), metres and seconds of film; positions leave in the units of the run
   above (speed at the live rate). `ball`: where it lies in the net. Returns null when nobody can get it out in time. */
const LATE=75,PICK=.48;
const chasing=(minute,score,team)=>minute>=LATE&&score[team]<score[1-team]&&score[1-team]-score[team]<=2;
/* the goal that takes the match away: late and decisive, or the third one of difference in the last half hour */
const crushing=(minute,before,team)=>{const mine=before[team]+1,other=before[1-team];return minute>=80&&(mine===other||mine===other+1)||mine-other===3&&minute>=55;};
function grab({players,team,scorerId,dismissed=[],ball,seconds,notBefore=0}){
 const free=players.filter(p=>p.team===team&&!p.keeper&&!dismissed.includes(p.id)),lie={x:clamp(ball.x,52.75,54.1),y:Math.max(.11,Math.min(ball.y??.11,.11)),z:clamp(ball.z,-3.05,3.05)},mouth={x:51.9,z:clamp(lie.z,-2.6,2.6)},statics=players.filter(p=>!dismissed.includes(p.id)&&(p.team!==team||p.keeper)).map(p=>{const v=Math.hypot(p.vx||0,p.vz||0)*LIVE,k=v>.1?Math.min(1.1,v*.22)/v*LIVE:0;return{id:p.id,x:p.x+(p.vx||0)*k,z:p.z+(p.vz||0)*k,radius:p.keeper?1.05:.92};});
 const far=p=>gap(p,mouth)+gap(mouth,lie),scorer=free.find(p=>p.id===scorerId),byWay=[...free].sort((a,b)=>far(a)-far(b)),reach=p=>far(p)/6.1+.75,latest=seconds-1.45;let who=scorer&&reach(scorer)<=latest?scorer:byWay.find(p=>reach(p)<=latest);if(!who)return null;
 const mates=free.filter(p=>p!==who&&p.x>18).sort((a,b)=>gap(a,mouth)-gap(b,mouth)).slice(0,2),cast=[who,...mates],DTS=1/60,N=Math.ceil(seconds/DTS)+2,rows=[],now=cast.map(p=>({x:p.x,z:p.z,vx:(p.vx||0)*LIVE,vz:(p.vz||0)*LIVE,h:p.heading||0,travel:p.travel||0}));
 /* the way in goes round the men in front of the goal and between the posts, the way out to the centre spot likewise */
 const inside=who.x>51.6,wayIn=inside?null:path({x:who.x,z:who.z},{x:(who.x+mouth.x)/2,z:(who.z+mouth.z)/2},mouth,statics),wayOut=path(mouth,{x:24,z:mouth.z*.5},{x:.6,z:0},statics.filter(o=>o.x>-1));
 let phase=0,done=0,picked=null,out=0,along=0;
 for(let k=0;k<N;k++){const t=k*DTS;rows.push(now.map(q=>[q.x,q.z,q.vx,q.vz,q.h,q.travel]));const old=now.map(q=>({...q}));
  now.forEach((q,i)=>{let aim,top,stop=Infinity,look=null;
   if(i===0){if(phase===0){/* pure pursuit along the way, then the last strides over the line */if(wayIn){while(along<wayIn.length&&gap(q,wayIn.at(along/wayIn.length))<1.1)along+=.08;}const near=!wayIn||along>=wayIn.length-.05;if(near){const dx=q.x-lie.x,dz=q.z-lie.z,l=Math.hypot(dx,dz)||1;aim={x:lie.x+dx/l*.46,z:lie.z+dz/l*.46};}else aim=wayIn.at(along/wayIn.length);stop=near?gap(q,aim):gap(q,mouth)+gap(mouth,lie);top=TOP;look=near&&stop<1.2?lie:null;if(near&&stop<.16&&t>=notBefore){phase=1;picked=t;}}
     else if(phase===1){aim={x:q.x,z:q.z};stop=0;top=0;look=lie;if(t>=picked+PICK)phase=2;}
     else{const L=wayOut.length;while(out<L&&gap(q,wayOut.at(out/L))<1.5)out+=.08;aim=wayOut.at(out/L);top=TOP;stop=gap(q,aim)+(L-out);}}
   else{const side=(old[i].z-(i===1?old[2]?.z??0:old[1].z))>=0?1:-1,lead=old[0];if(phase<2||lead.x>47.5){/* waits for him at the edge of the area and waves him out */aim={x:40.5-1.2*i,z:clamp(mouth.z*.6+side*2.3,-9,9)};top=5.2;stop=gap(q,aim);look=stop<.8?lie:null;}else{const v=Math.hypot(lead.vx,lead.vz)||1;aim={x:lead.x-1.1+lead.vx*.35-.4*i,z:lead.z+side*1.75+lead.vz*.35};top=7.0;stop=gap(q,aim)+1.4;}}
   const dx=aim.x-q.x,dz=aim.z-q.z,l=Math.hypot(dx,dz)||1,want=Math.min(top,Math.sqrt(2*BRAKE*Math.max(0,stop-.04)),l<.05?0:99);let wx=dx/l*want,wz=dz/l*want;
   for(const o of[...statics,...old.filter((_,j)=>j!==i)]){const ox=q.x-o.x,oz=q.z-o.z,d=Math.hypot(ox,oz),r=(o.radius||1.0)+.15;if(d<r&&d>.01&&!(i===0&&phase===1)){wx+=ox/d*(r-d)*6;wz+=oz/d*(r-d)*6;}}
   const ax=wx-q.vx,az=wz-q.vz,m=Math.min(1,(phase===1&&i===0?11:8.5)*DTS/Math.max(1e-6,Math.hypot(ax,az)));q.vx+=ax*m;q.vz+=az*m;q.x+=q.vx*DTS;q.z+=q.vz*DTS;
   /* nobody runs through a post or the side netting */if(q.x>52.2){q.z=clamp(q.z,-3.25,3.25);q.x=Math.min(q.x,53.75);}else if(q.x>51.9&&Math.abs(Math.abs(q.z)-3.66)<.42)q.z=Math.sign(q.z)*(Math.abs(q.z)<3.66?3.24:4.08);
   const v=Math.hypot(q.vx,q.vz),h=look&&v<2.4?Math.atan2(look.x-q.x,look.z-q.z):v>.35?Math.atan2(q.vx,q.vz):q.h;q.h+=clamp(turn(q.h,h),-7.5*DTS,7.5*DTS);q.travel+=v*DTS;});
  if(phase<2&&t>seconds-1.0)return null;}
 if(picked==null)return null;
 const pickAt=picked+.14,at=(v,i)=>{const x=clamp(v/DTS,0,N-1.001),f=Math.floor(x),u=x-f,a=rows[f][i],b=rows[f+1][i];return a.map((n,k)=>k===4?n+turn(n,b[k])*u:n+(b[k]-n)*u);},ids=cast.map(p=>p.id),q3=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 return{fetcher:who.id,byScorer:who.id===scorerId,ids,picked,pickAt,seconds,lie,
  sample(v){return ids.map((id,i)=>{const[x,z,vx,vz,heading,travel]=at(v,i),speed=Math.hypot(vx,vz);return{id,x,z,vx:vx/LIVE,vz:vz/LIVE,heading,travel,speed:speed/LIVE,...(i===0?{gather:v>picked-.32&&v<picked+PICK+.25?{prepare:q3((v-picked+.32)/.36)*(1-q3((v-picked-.30)/.45)),lift:q3((v-pickAt)/.42)}:null,carry:q3((v-pickAt-.12)/.34)}:{manner:{stand:'up',walk:'walkUp',run:'runUp',w:.85*q3((v-picked+.2)/.5),at:i*1.7,mirrored:i===2}}),stroll:true};});},
  ballAt(v,from){const[x,z,,,h]=at(v,0),u=q3((v-pickAt)/.38),start=from||lie,hold={x:x+Math.sin(h)*.10+Math.cos(h)*.275,y:.98,z:z+Math.cos(h)*.10-Math.sin(h)*.275};return u<=0?{...start}:{x:start.x+(hold.x-start.x)*u,y:start.y+(hold.y-start.y)*u,z:start.z+(hold.z-start.z)*u};}};
}
// V109: 85% of goals draw from the 100-celebration pack; the rest keep the original clip styles.
const Pack=(typeof globalThis!=='undefined'&&globalThis.Next90CelebrationPack)||(typeof module==='object'&&module.exports?require('./celebration-pack.js'):null);
function plan(seed,index){const n0=(Math.imul((seed||91)^0x51ed27,2246822519)+index*7919)>>>0;if(Pack&&n0%100<85){const c=Pack.pick(seed||91,index);return{style:c.style,variant:c.variant,soloSeconds:c.soloSeconds,teamRoutine:c.team,packId:c.id,slides:['kneeSlide','bellySlide','sideSlide'].includes(c.arrival)};}return legacyPlan(seed,index);}
function legacyPlan(seed,index){const n=(Math.imul((seed||91)^0x736576,1664525)>>>0),styles=['armsWide','heart','salute','airplane','clapCrowd','pointToCrowd','doublePump','earCup','skyPoint','crowdConductor'];const teamRoutine=Pack?Pack.teamRoutines[(n+index*3)%Pack.teamRoutines.length]:null;return{teamRoutine,style:index%2===0?((Math.floor(index/2)+(n%2))%2?'packDance':'packCheer'):styles[(Math.floor(index/2)+n)%styles.length],variant:(n+index*5)%6,soloSeconds:3.2};}
return{create,wheel,grab,chasing,crushing,destination,HOLD,STEP,plan,TIGHT,FORMATION};
});
