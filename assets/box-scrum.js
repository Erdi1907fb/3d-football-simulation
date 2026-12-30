/* V451 the crowded box: what the men in front of goal do while a corner or a wide free kick is taken. Before, sixteen of them stood like statues
   until the ball was in the air. Now every attacker has his marker: they push, hold and change places while the taker gets ready; just before the
   ball leaves they burst to the near post, the far post, the spot or in front of the keeper, and the markers are dragged along a step late.
   Pure function of the time: who, where and with whom. Goals, scorers, touches and the ball belong to the engines; anybody they need elsewhere
   is simply left out of the list. Pitch metres, attack towards +x, goal line at 52.5. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90BoxScrum=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const GOAL=52.5,ARM=.62,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,q)=>a+(b-a)*q,ease=u=>{u=clamp(u);return u*u*(3-2*u);},hash=v=>{const s=Math.sin(v*12.9898+78.233)*43758.5453;return s-Math.floor(s);};
/* attackers, defenders: [{id,x,z}] where they wait; kick, meet: seconds; from, drop: where the ball starts and where it is met; solo: ids whose own way is known (they only push while they wait) */
function create({attackers,defenders,kick,meet,from,drop,seed=1,solo=[]}){
 const q=Math.sign(from.z)||1,men=new Map(),taken=new Set(),alone=new Set(solo),close=a=>a.x>34&&Math.abs(a.z)<20;
 const zones=[{x:GOAL-3.4,z:q*3.6},{x:GOAL-1.6,z:q*.9},{x:GOAL-4.8,z:-q*5.4},{x:GOAL-9.6,z:-q*1.2},{x:GOAL-10.6,z:q*5.2},{x:GOAL-12.8,z:-q*7.5}].filter(z=>Math.hypot(z.x-drop.x,z.z-drop.z)>2.1);
 const inside=attackers.filter(close).sort((a,b)=>a.id-b.id),free=inside.filter(a=>!alone.has(a.id)),pool=zones.slice();
 /* nobody crosses the whole box: the nearest free zone, the most distant man chooses last */
 for(const a of free.slice().sort((a,b)=>b.x-a.x)){let k=-1,g=8.5;pool.forEach((z,i)=>{const d=Math.hypot(z.x-a.x,z.z-a.z);if(d<g&&d>1.2){g=d;k=i;}});const z=k>=0?pool.splice(k,1)[0]:{x:mix(a.x,drop.x,.25),z:mix(a.z,drop.z,.25)};a.zone=z;}
 for(const a of inside)men.set(a.id,{kind:'attack',home:{x:a.x,z:a.z},zone:a.zone||null,h:hash(a.id*3.1+seed*.37),k:hash(a.id*7.7+seed*.91)});
 /* one marker each, the nearest; who is left keeps the zone at the near post and in front of goal */
 for(const a of inside.slice().sort((x,y)=>y.x-x.x)){let b=null,g=11;for(const d of defenders){if(taken.has(d.id)||alone.has(d.id))continue;const c=Math.hypot(d.x-a.x,d.z-a.z);if(c<g){g=c;b=d;}}if(b){taken.add(b.id);men.get(a.id).mate=b.id;men.set(b.id,{kind:'mark',of:a.id,side:hash(b.id*5.3+seed)<.5?-1:1,h:hash(b.id*2.3+seed*.53)});}}
 for(const d of defenders)if(!taken.has(d.id)&&!alone.has(d.id)&&close(d))men.set(d.id,{kind:'zone',home:{x:d.x,z:d.z},h:hash(d.id*4.1+seed*.29),k:hash(d.id*1.7+seed)});
 /* somebody with a job of his own at a known moment only shuffles on his place until then */for(const d of defenders)if(alone.has(d.id)&&close(d))men.set(d.id,{kind:'sway',home:{x:d.x,z:d.z},h:hash(d.id*4.1+seed*.29),k:hash(d.id*1.7+seed)});
 const wait=m=>t=>{/* short steps against a body: a push, a step away, back again */const u=t*(2.3+.9*m.h)+m.k*6.3,v=t*(1.5+.7*m.k)+m.h*6.3;return{x:.46*Math.sin(u)+.22*Math.sin(v*1.9),z:.50*Math.sin(v)+.24*Math.sin(u*1.3+1)};};
 const start=m=>kick-.42+.42*m.h,reach=m=>{const z=m.zone,d=Math.hypot(z.x-m.home.x,z.z-m.home.z);return Math.max(.95,Math.min(d/3.6+.25,Math.max(1,meet-start(m)+.12)));};
 function attack(m,t){const w=wait(m),calm=1-ease((t-start(m))/.7)*.8,j=w(t),p={x:m.home.x+j.x*calm,z:m.home.z+j.z*calm};if(!m.zone)return p;
  /* a check the wrong way first, then the run */const u=(t-start(m))/reach(m),r=ease(u),dx=m.zone.x-m.home.x,dz=m.zone.z-m.home.z,l=Math.hypot(dx,dz)||1,back=.55*Math.max(0,Math.sin(Math.PI*clamp((t-start(m)+.62)/.72)))*(u<.12?1:0);
  return{x:p.x+dx*r-dx/l*back,z:p.z+dz*r-dz/l*back};}
 function at(id,t){const m=men.get(id);if(!m)return null;let p;
  if(m.kind==='attack')p=attack(m,t);
  else if(m.kind==='mark'){const o=men.get(m.of),late=.13+.13*m.h,a=attack(o,t-late),n={x:GOAL-a.x,z:-a.z*.9},l=Math.hypot(n.x,n.z)||1,w=.85*m.side+.35*Math.sin(t*1.7+m.h*6.3),c=Math.cos(w),s=Math.sin(w),e={x:(n.x*c-n.z*s)/l,z:(n.z*c+n.x*s)/l},deep=a.x+e.x*ARM>GOAL-1?-1:1;p={x:a.x+e.x*ARM*deep,z:a.z+e.z*ARM};}
  else if(m.kind==='sway'){const j=wait(m)(t*.8);p={x:m.home.x+j.x*.7,z:m.home.z+j.z*.7};}
  else{const j=wait(m)(t*.8),k=ease((t-kick-.35)/Math.max(.6,meet-kick-.3)),d=Math.hypot(drop.x-m.home.x,drop.z-m.home.z),far=Math.min(2.4,Math.max(0,d-1.6)*.5)*k;p={x:m.home.x+j.x*.7+(drop.x-m.home.x)/Math.max(.1,d)*far,z:m.home.z+j.z*.7+(drop.z-m.home.z)/Math.max(.1,d)*far};}
  p.x=Math.min(p.x,GOAL-.75);return p;}
 /* with the speed he should have: the engines steer towards the point and the speed together */
 const aim=(id,t)=>{const p=at(id,t);if(!p)return null;const a=at(id,t-.05),b=at(id,t+.05),vx=(b.x-a.x)*10,vz=(b.z-a.z)*10,v=Math.hypot(vx,vz),k=Math.min(1,6.4/Math.max(.01,v));return{...p,vx:vx*k,vz:vz*k};};
 const mate=id=>{const m=men.get(id);return m?m.of??m.mate??null:null;};
 /* how firmly they hold each other: all the time while they wait, letting go as the ball comes down */
 const grip=t=>1-ease((t-meet+.42)/.4);
 return{at,aim,mate,grip,kick,meet,has:id=>men.has(id),ids:[...men.keys()],kind:id=>men.get(id)?.kind||null};}
/* hands on each other, read from where the two stand in the finished picture: the near hand on the other's shirt, the defender's second one on his back */
const ramp=(a,b,x)=>ease((x-a)/(b-a));
function dress(players,scrum,t){if(!scrum)return;const hold=scrum.grip(t);if(hold<.01)return;for(const id of scrum.ids){const p=players[id];if(!p||p.dismissed||p.keeper||p.kicking||p.headingBall||p.hug)continue;const m=scrum.mate(id),q=m!=null?players[m]:null,kind=scrum.kind(id);if(!q||q.dismissed){if(kind==='attack'||kind==='zone')p.scrum={w:hold*.6,lat:0,fwd:0,kind,push:0};continue;}
 const rel=(a,b)=>{const h=a.heading||0,dx=b.x-a.x,dz=b.z-a.z;return{lat:dx*Math.cos(h)-dz*Math.sin(h),fwd:dx*Math.sin(h)+dz*Math.cos(h)};},r=rel(p,q),o=rel(q,p),d=Math.hypot(r.lat,r.fwd),w=hold*ramp(1.05,.78,d);if(w<.02)continue;const beat=t*(2.1+hash(id)*1.2)+hash(id*3.3)*6.3,push=.5+.5*Math.sin(beat),l=Math.max(.1,d),on=(x,y)=>[x+o.lat/l*.15,y,o.fwd/l*.135],near=r.lat>0?1:0;
 p.scrum={w,lat:r.lat/l,fwd:r.fwd/l,kind,push};p.hug=kind==='mark'?[{arm:near,who:q.id,at:on(0,.44),w:w*(.65+.35*push)},{arm:1-near,who:q.id,at:on(r.lat>0?-.06:.06,.30),w:w*.75*ramp(-.35,.25,r.fwd)}]:[{arm:near,who:q.id,at:on(0,.36),w:w*(.45+.5*(1-push))}];p.hug=p.hug.filter(h=>h.w>.02);}}
/* the seconds after a shot that did not go in. Everybody used to stop where he stood: now the man who missed holds his head or bends over his knees,
   some mates throw their arms down, one claps for him; in front of the goal somebody shakes a fist at the save, one claps, one waves the line out.
   Only how they stand and walk; whoever runs, plays the ball or has a job goes on with it. t: seconds since the ball was stopped or went wide. */
const LOW=[['low','walkLow',38,'head'],['low','walkBent',22,'knees'],['low','walkLow',22],['hips','walkHips',18]],MATE=[['low','walkLow',22,'head'],['hips','walkHips',26],['low','walkLow',18],[null,null,34,null,'clap']],GLAD=[[null,null,30,null,'clap'],[null,null,18,null,'wave'],[null,null,5,null,'fist'],['calm','walkCalm',32]];
const pick=(list,n)=>{let x=n*list.reduce((s,r)=>s+r[2],0);for(const r of list){x-=r[2];if(x<=0)return r;}return list[0];};
function react(players,{t,team,shooter,hero=null,goal,seed=1,hold=2.1}){if(!(t>0))return;const s=players[shooter];if(!s)return;const n=(id,k)=>hash(id*5.71+k*3.13+seed*.77);let glad=hero;
 if(glad==null){let g=14;for(const p of players)if(p.team!==team&&!p.keeper&&!p.dismissed){const d=Math.hypot(p.x-goal.x,p.z-goal.z);if(d<g){g=d;glad=p.id;}}}
 for(const p of players){if(p.dismissed||p.keeper||p.kicking||p.headingBall||p.tackle||p.fall||p.receiving||p.manner||p.celebrate||p.hug?.length||p.blocking>.05)continue;const mine=p.team===team,main=p.id===shooter,far=mine?Math.hypot(p.x-s.x,p.z-s.z):Math.hypot(p.x-goal.x,p.z-goal.z);if(!main&&p.id!==glad&&(far>(mine?24:21)||n(p.id,1)<.36))continue;
  const from=main?.26:.22+.55*n(p.id,2),a=t-from,w=ease(a/.42)*(1-ease((a-hold*(.8+.4*n(p.id,3)))/.7));if(w<.004)continue;const r=main?pick(LOW,n(p.id,4)):mine?pick(MATE,n(p.id,4)):p.id===glad?[null,null,1,null,'fist']:pick(GLAD,n(p.id,4));
  p.disappointed=false;p.askPass=false;p.organize=false;if(r[4])p.after={kind:r[4],w,age:a,at:n(p.id,5),side:n(p.id,6)>.5?1:-1};else p.manner={stand:r[0],walk:r[1],run:null,hands:r[3]||null,mirrored:n(p.id,6)>.5,at:n(p.id,5)*9,w};}}
/* the picture of the man who missed: a still camera a few metres in front of him, on the side where nobody stands in the way.
   man, others: where they are in the middle of the shot; returns the camera at `a` seconds of `length`, or null when he cannot be seen */
function portrait(man,others,aspect,length,where=()=>man){const h=man.heading||0,tall=aspect<.95,d=tall?6.4:6.0;let best=null;for(const w of[.35,-.35,.62,-.62,.05,.95,-.95,1.3,-1.3]){const x=man.x+Math.sin(h+w)*d,z=man.z+Math.cos(h+w)*d;if(Math.abs(x)>57||Math.abs(z)>39)continue;let cost=Math.abs(w)*.5;
  for(const [px,pz] of[...others.map(p=>[p.x,p.z]),...[-52.5,52.5].flatMap(g=>[-3.66,3.66].map(q=>[g,q]))]){const ux=(man.x-x)/d,uz=(man.z-z)/d,f=(px-x)*ux+(pz-z)*uz,o=Math.abs((px-x)*-uz+(pz-z)*ux);if(f>-.6&&f<d-.35)cost+=2.2*Math.max(0,1-o/1.15);}if(Math.abs(x)>52&&Math.abs(z)<5)cost+=3;
  if(!best||cost<best.cost)best={x,z,cost};}if(!best||best.cost>1.9)return null;
 return a=>{const q=ease(a/length)*.13,m=where(a);/* he walks: the camera turns with him */return{position:{x:mix(best.x,man.x,q),y:1.72,z:mix(best.z,man.z,q)},aim:{x:m.x,y:1.22,z:m.z},fov:tall?31:26,near:true};};}
return{create,dress,react,portrait,ARM};});
