/* Next90 V453 human pace. The records of an attack hold runs that start, stop and turn within two or three pictures (40-90 m/s2; a good
 * footballer manages 6-10). Every way is therefore drawn again as the nearest one legs can run: least squares on place, with a price on
 * acceleration that rises only where a picture asks for too much. Whoever touches the ball, and everybody who decides an offside line,
 * keeps his place at that moment; score, passes, shots and saves are the ones that were decided. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90HumanPace=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const hyp=Math.hypot,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/* (W + D'UD) p = W x with D the second difference: five diagonals, solved for both axes at once */
function solve(x,z,w,u,n){const d=new Float64Array(n),e=new Float64Array(n),f=new Float64Array(n),px=new Float64Array(n),pz=new Float64Array(n);
 for(let i=0;i<n;i++){const a=u[i-1]||0,b=u[i]||0,c=u[i+1]||0;d[i]=w[i]+a+4*b+c;e[i]=i+1<n?-2*b-2*c:0;f[i]=i+2<n?c:0;px[i]=w[i]*x[i];pz[i]=w[i]*z[i];}
 for(let i=0;i<n;i++){const l=e[i]/d[i],m=f[i]/d[i];if(i+1<n){d[i+1]-=l*e[i];e[i+1]-=l*f[i];px[i+1]-=l*px[i];pz[i+1]-=l*pz[i];}if(i+2<n){d[i+2]-=m*f[i];px[i+2]-=m*px[i];pz[i+2]-=m*pz[i];}e[i]=l;f[i]=m;px[i]/=d[i];pz[i]/=d[i];}
 for(let i=n-2;i>=0;i--){px[i]-=e[i]*px[i+1]+(i+2<n?f[i]*px[i+2]:0);pz[i]-=e[i]*pz[i+1]+(i+2<n?f[i]*pz[i+2]:0);}return[px,pz];}
/* x, z: one man's places at even steps dt; hold: how firmly each place is kept (1 free, 1e5 fixed). Returns the new ones, or null when
 * nothing asked for too much. */
function ease(x,z,hold,dt,limit=9){const n=x.length;if(n<5)return null;const u=new Float64Array(n);let X=x,Z=z,out=null,g=1/(dt*dt);
 for(let round=0;round<16;round++){let bad=0;const raise=new Float32Array(n);for(let i=1;i<n-1;i++){const a=hyp(X[i-1]-2*X[i]+X[i+1],Z[i-1]-2*Z[i]+Z[i+1])*g,l=limit*(hold[i]>1e4?1.8:1);if(a>l){bad++;const s=Math.min(3,a/l);for(let q=-9;q<=9;q++){const j=i+q;if(j>0&&j<n-1)raise[j]=Math.max(raise[j],s*(1-Math.abs(q)/12));}}}
  if(!bad)break;for(let i=1;i<n-1;i++)if(raise[i])u[i]=Math.min(6e4,Math.max(4,u[i]*(1+1.6*raise[i])));out=solve(x,z,hold,u,n);X=out[0];Z=out[1];}
 return out;}
/* tracks: {x,z} per man, hold per man. Nobody is pushed into somebody else: where two would overlap, both keep their old ways more firmly. */
function team(tracks,hold,dt,skip,limit){const n=tracks[0].x.length,now=tracks.map(t=>({x:t.x,z:t.z,moved:false}));let todo=tracks.map((_,i)=>i).filter(i=>!skip?.includes(i));
 for(let round=0;round<4&&todo.length;round++){for(const i of todo){const r=ease(tracks[i].x,tracks[i].z,hold[i],dt,limit);now[i]=r?{x:r[0],z:r[1],moved:true}:{x:tracks[i].x,z:tracks[i].z,moved:false};}
  const again=new Set();for(let i=0;i<22;i++)for(let j=i+1;j<22;j++){if(!now[i].moved&&!now[j].moved||skip?.includes(i)||skip?.includes(j))continue;for(let k=0;k<n;k+=2){const d=hyp(now[i].x[k]-now[j].x[k],now[i].z[k]-now[j].z[k]);if(d>=.62)continue;const was=hyp(tracks[i].x[k]-tracks[j].x[k],tracks[i].z[k]-tracks[j].z[k]);if(d>was-.06)continue;for(const p of[i,j])if(now[p].moved){again.add(p);for(let q=Math.max(0,k-6);q<Math.min(n,k+7);q++)hold[p][q]=Math.min(3e4,Math.max(hold[p][q],hold[p][q]*3));}}}
  todo=[...again];}
 return now;}
/* a record that ends while the film still runs: they slow down to a walk instead of freezing in the middle of a stride */
function runOut(frames,seconds,dt){const last=frames.at(-1),back=frames[Math.max(0,frames.length-4)],m=Math.min(3,frames.length-1)||1,v=[];for(let i=0;i<22;i++){const k=i*7;v.push([(last[k]-back[k])/(m*dt),(last[k+1]-back[k+1])/(m*dt)]);}
 let f=last;for(let t=dt;t<=seconds+1e-9;t+=dt){const q=f.slice();for(let i=0;i<22;i++){const k=i*7,s=hyp(v[i][0],v[i][1]),to=i%11?Math.min(s,1.15):0,next=Math.max(to,s-(1.6+s*.55)*dt),g=s>1e-4?next/s:0;v[i][0]*=g;v[i][1]*=g;q[k]=clamp(f[k]+v[i][0]*dt,-53,53);q[k+1]=clamp(f[k+1]+v[i][1]*dt,-35,35);q[k+2]=v[i][0];q[k+3]=v[i][1];q[k+5]=f[k+5]+next*dt;q[k+6]=next;}frames.push(q);f=q;}}
/* where two rivals run into each other or lean on each other: when, which way it sends each of them (unit vector, the engine's own
 * axes) and how hard. at(t,id) gives {x,z,vx,vz}. Nothing is moved: the picture shows what the meeting does to the two bodies. */
function bumps(at,from,until,seed=0,skip){const out=[],last=new Float64Array(22).fill(-9),was=new Map(),step=1/30,rnd=v=>{const s=Math.sin(v*12.9898+seed*7.77)*43758.5453;return s-Math.floor(s);};
 for(let t=from;t<until;t+=step){const P=[];for(let i=0;i<22;i++)P.push(i%11?{...at(t,i)}:null);for(let i=1;i<11;i++)for(let j=12;j<22;j++){const a=P[i],b=P[j],key=i*22+j,dx=a.x-b.x,dz=a.z-b.z,d=hyp(dx,dz);if(!(d<.80)||d<.05){was.delete(key);continue;}
   const nx=dx/d,nz=dz/d,closing=-((a.vx-b.vx)*nx+(a.vz-b.vz)*nz),va=hyp(a.vx,a.vz),vb=hyp(b.vx,b.vz),fresh=!was.has(key),hit=fresh?Math.max(closing,.0):0;if(fresh)was.set(key,t-.2);if(Math.max(va,vb)<1.4||t-was.get(key)<(fresh?0:.72+.5*rnd(key+Math.floor(t*3))))continue;
   if(fresh&&hit<.35&&Math.min(va,vb)<2)continue;was.set(key,t);const power=clamp(.28+hit*.24+Math.max(va,vb)*.045+(rnd(key+t)-.5)*.2,.25,1),share=.62+.38*rnd(key*3+t),first=rnd(key*5+t)<.5;
   for(const[n,sx,size]of[[i,1,power*(first?1:share)],[j,-1,power*(first?share:1)]]){if(t-last[n]<.62||skip?.(n,t))continue;last[n]=t;out.push({id:n,at:t,x:nx*sx,z:nz*sx,size});}}}
 return out;}
return{solve,ease,team,runOut,bumps};});
