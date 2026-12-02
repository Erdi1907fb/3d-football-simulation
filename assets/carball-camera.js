/* Action cameras: plan once in match time, so seeking and exporting share smooth framing. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90CarBallCamera=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function create(c,options={}){const aspect=options.aspect||9/16;const A=c.arena,n=A.n,dt=.1,raw=[],plans={},radius=12+n*.6;
 for(let t=0;t<=c.duration+dt;t+=dt){const f=c.frameAt(Math.min(t,c.duration)),b=f.ball,near=f.cars.map((a,i)=>({a,i,d:Math.hypot(a.x-b.x,a.z-b.z)})).sort((a,b)=>a.d-b.d),focus=near.filter((q,k)=>k===0||(k<Math.min(4,n+1)&&q.d<radius)),points=[[b.x,b.y,b.z,A.ballR]],ids=[];let sx=b.x*3,sz=b.z*3,w=3;
  for(const q of focus){const a=q.a,k=clamp((radius+6-q.d)/8,0,1);sx+=a.x*k;sz+=a.z*k;w+=k;points.push([lerp(b.x,a.x,k),lerp(b.y,a.y+.8,k),lerp(b.z,a.z,k),1.8*k]);if(k>.95)ids.push(q.i);}
  // Include the target mouth only during a nearby attack, never the distant defending goal.
  if(Math.abs(b.x)>A.L/2-11&&Math.abs(b.z)<A.goalW/2+4&&b.y<A.goalH+4){points.push([Math.sign(b.x)*A.L/2,A.goalH*.5,clamp(b.z,-A.goalW/2,A.goalW/2),1.2]);}
  raw.push({aim:[sx/w,Math.max(.6,Math.min(7,b.y*.55)),sz/w],points,ids});}
 const count=raw.length;
 for(const choice of['broadcast','side','high']){const base=choice==='side'?[-6,17+n*.45,24+n*.6]:choice==='high'?[-9,29+n*.9,5]:[-24-n*.55,17+n*.65,7],back=unit(base),forward=mul(back,-1),right=unit(cross(forward,[0,1,0])),up=cross(right,forward),fov=choice==='high'?50:54,tan=Math.tan(fov*Math.PI/360),frames=[];
  for(let i=0;i<count;i++){let aim=[0,0,0],w=0;for(let j=Math.max(0,i-4);j<=Math.min(count-1,i+4);j++){const k=5-Math.abs(i-j);aim=add(aim,mul(raw[j].aim,k));w+=k;}aim=mul(aim,1/w);let distance=Math.hypot(...base);
   for(const p of raw[i].points){const d=sub(p.slice(0,3),aim),z=dot(d,forward),x=dot(d,right),y=dot(d,up),r=p[3];distance=Math.max(distance,(Math.abs(x)+r)/(tan*aspect*.70)-z,(Math.abs(y)+r)/(tan*(y>=0?.43:.54))-z);}
   frames.push({aim,distance,ids:raw[i].ids});}
  // Anticipate the largest nearby view, then smooth it without frame-history dependence.
  const envelope=frames.map((f,i)=>{let d=f.distance;for(let j=Math.max(0,i-5);j<=Math.min(count-1,i+5);j++)d=Math.max(d,frames[j].distance);return d;});
  plans[choice]=frames.map((f,i)=>{let d=0,w=0;for(let j=Math.max(0,i-3);j<=Math.min(count-1,i+3);j++){const k=4-Math.abs(i-j);d+=envelope[j]*k;w+=k;}return{aim:f.aim,distance:d/w,ids:f.ids};});
  plans[choice].back=back;plans[choice].fov=fov;}
 return{at(t,choice='broadcast'){const plan=plans[choice]||plans.broadcast,x=clamp(t/dt,0,count-1),i=Math.floor(x),a=plan[i],b=plan[Math.min(count-1,i+1)],u=x-i,aim=a.aim.map((v,k)=>lerp(v,b.aim[k],u)),distance=lerp(a.distance,b.distance,u)*1.06;return{position:add(aim,mul(plan.back,distance)),aim,fov:plan.fov,action:true,focusIds:[...new Set([...a.ids,...b.ids])],distance};}};
}
return{create};});
