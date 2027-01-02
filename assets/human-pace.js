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
/* Refine only the supporting runs, in metres and match seconds. Work from
 * the complete play so that a camera cut or reverse seek cannot change it.
 * T already has physical acceleration limits. Solve for a smooth offset,
 * leaving every recorded contact and the offside line at release alone. */
function supportRuns(T,hold,dt,skip,{owners,attack,stop=owners.length}){
 const n=owners.length,active=T.map((_,i)=>i).filter(i=>!skip?.includes(i));
 if(n<6||!owners.some(o=>o>=0&&o%11))return T;
 const step=Math.max(1,Math.round(.066/dt)),span=Math.max(1,Math.round(.15/dt));
 const D=T.map(()=>({x:new Float64Array(n),z:new Float64Array(n)}));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 let last=-1,marker=-1,side=0;
 for(let k=0;k<stop;k+=step){
  const o=owners[k];
  if(o<0||!(o%11)||!active.includes(o)){last=marker=-1;continue;}
  const a=Math.max(0,k-span),b=Math.min(n-1,k+span),elapsed=(b-a)*dt;
  const team=Math.floor(o/11),dir=team===attack?1:-1,X=T[o].x[k],Z=T[o].z[k];
  const vx=(T[o].x[b]-T[o].x[a])/elapsed,vz=(T[o].z[b]-T[o].z[a])/elapsed,v=hyp(vx,vz);
  const ux=v>.7?vx/v:dir,uz=v>.7?vz/v:0,rivals=[],mates=[];
  let best=Infinity,first=null;
  for(const i of active){
   if(i===o||!(i%11))continue;
   const x=T[i].x[k]-X,z=T[i].z[k]-Z,d=hyp(x,z),ahead=x*ux+z*uz,l=z*ux-x*uz;
   const q={i,x,z,d,ahead,l};
   if(Math.floor(i/11)===team){mates.push(q);continue;}
   rivals.push(q);
   const cost=d+.65*clamp(-ahead-.3,0,3)-(last===o&&i===marker?.48:0);
   if(cost<best){first=q;best=cost;}
  }
  if(!first)continue;
  const put=(i,dx,dz,weight)=>{
   const w=clamp(weight)/Math.max(1,hyp(dx,dz)/(i%11?1.85:.55));
   for(let j=k;j<Math.min(n,k+step);j++){D[i].x[j]=dx*w;D[i].z[j]=dz*w;}
  };
  if(last!==o||marker!==first.i||Math.abs(first.l)>1.05){
   const look=Math.min(n-1,k+span*3),lane=(T[first.i].z[look]-T[o].z[look])*ux-(T[first.i].x[look]-T[o].x[look])*uz;
   side=Math.sign(Math.abs(first.l)>.34?first.l:Math.abs(lane)>.15?lane:-Z*ux)||1;
  }
  last=o;marker=first.i;
  const threat=smooth((X*dir+10)/48),pressure=smooth((6-first.d)/4);
  for(const q of rivals){
   const {i,x,z,d,ahead,l}=q,p=T[i];
   if(d>25)continue;
   if(i===marker){
    // Sprint alongside, jockey on a frontal approach and release a beaten man.
    const along=((p.x[b]-p.x[a])*ux+(p.z[b]-p.z[a])*uz)/elapsed;
    const race=smooth((v-1.8)/2)*smooth((along-.6)/2)*smooth((ahead+.85)/.85)*smooth((3.65-d)/1.6);
    const bend=Math.abs(clamp(((T[o].z[b]-Z)*ux-(T[o].x[b]-X)*uz)/elapsed,-1,1));
    const lead=.08+.26*clamp(ahead/2)-.35*bend,width=side*(.65+.15*bend);
    const check=smooth((d-1.1)/1.8)*smooth((6-d)/2)*(1-race);
    put(i,((lead-ahead)*ux-(width-l)*uz)*race+(.98*dir-x)*.33*check,
          ((lead-ahead)*uz+(width-l)*ux)*race+(-.32*Math.sign(Z)-z)*.33*check,1);
   }else{
    // Cover the inside pass. Farther out, track a runner from goal side.
    let man=null,dist=10;
    for(const m of mates){const gap=hyp(m.x-x,m.z-z);if(gap<dist){dist=gap;man=m;}}
    const cover=smooth((9-d)/5)*(1-smooth((x*dir-5)/4));
    const mx=man?(man.x+dir*(1.15+.7*(1-threat))-x)*.32:0;
    const mz=man?(man.z*.88-.12*Z-z)*.34:0;
    put(i,mx*(1-cover)+(3.2*dir-x)*.42*cover,mz*(1-cover)+(-Z*.21-z)*.4*cover,smooth((d-1)/1.7)*smooth((25-d)/8));
   }
  }
  for(const m of mates){
   const {i,x,z,d}=m;if(d>32||d<1.3)continue;
   // Step out of the passing shadow, check short or break to the far post.
   let shade=0,escape=0;
   for(const r of rivals){
    const t=(r.x*x+r.z*z)/(d*d);if(t<=0||t>=1)continue;
    const cross=(z*r.x-x*r.z)/d,w=smooth((1.9-Math.abs(cross))/1.6)*t;
    if(w>shade){shade=w;escape=Math.sign(cross)||1;}
   }
   const wing=Math.sign(z||Z||1),run=smooth((x*dir+2)/6),box=smooth((T[i].x[k]*dir-32)/12);
   const width=wing*(1-box)*smooth((14-Math.abs(z))/8),post=clamp(-T[i].z[k]*.16,-1.4,1.4);
   put(i,dir*(run*(1.1-.85*box)-.78*pressure*(1-run))-z/d*escape*shade*1.6,
    width*(.54+pressure*.68)+box*post+x/d*escape*shade*1.6,smooth((32-d)/12)*smooth((d-1.3)/2));
  }
  const g=(1-team)*11;
  if(active.includes(g)){
   const depth=clamp(52.5-dir*X,1,105),advance=clamp(1.1+(18-depth)*.18,1.1,3.6);
   const near=clamp((Z+vz*.13)*advance/depth,-2.95,2.95);
   put(g,(52.5-advance)*dir-T[g].x[k],near-T[g].z[k],smooth((34-depth)/15)*.68);
  }
 }
 const u=new Float64Array(n).fill((.19/dt)**4);u[0]=u[n-1]=0;
 for(const i of active){
  const w=new Float64Array(n).fill(1);
  for(let k=0;k<n;k++)if(owners[k]===i||hold[i][k]>=1e4||k<2||k>=Math.min(stop,n-2)){
   w[k]=1e6;D[i].x[k]=D[i].z[k]=0;
  }
  [D[i].x,D[i].z]=solve(D[i].x,D[i].z,w,u,n);
  for(let k=0;k<n;k++)if(w[k]>1)D[i].x[k]=D[i].z[k]=0;
 }
 // Attenuate both paths around potential overlaps, including intervening
 // points when players would exchange sides. Never displace a fixed touch.
 const scale=T.map(()=>new Float32Array(n).fill(1)),radius=Math.ceil(.62/dt);
 const reduce=(i,k,r)=>{
  for(let j=Math.max(0,k-radius);j<=Math.min(n-1,k+radius);j++)
   scale[i][j]=Math.min(scale[i][j],r+(1-r)*smooth(Math.abs(j-k)/radius));
 };
 for(let k=0;k<stop;k+=2)for(const i of active)for(const j of active){
  if(j<=i)continue;
  const x=T[i].x[k]-T[j].x[k],z=T[i].z[k]-T[j].z[k];
  if(Math.abs(x)>5||Math.abs(z)>5)continue;
  const dx=D[i].x[k]-D[j].x[k],dz=D[i].z[k]-D[j].z[k],dot=x*dx+z*dz;
  if(dot>=0)continue;
  const len=dx*dx+dz*dz,gap=.57,t=Math.min(1,-dot/len);
  if((x+t*dx)**2+(z+t*dz)**2>=gap*gap)continue;
  const safe=clamp((-dot-Math.sqrt(Math.max(0,dot*dot-len*(x*x+z*z-gap*gap))))/len);
  reduce(i,k,safe);reduce(j,k,safe);
 }
 // Enforce the speed limit on actual displacement, not on the reported
 // speed. Interpolate towards the already solved run for the whole segment.
 return T.map((p,i)=>{
  if(!active.includes(i))return p;
  const {x:dx,z:dz}=D[i],x=p.x.slice(),z=p.z.slice();
  let gain=1;
  for(let k=1;k<n;k++){
   dx[k]*=scale[i][k];dz[k]*=scale[i][k];
   const a=x[k]-x[k-1],b=z[k]-z[k-1],h=dx[k]-dx[k-1],j=dz[k]-dz[k-1];
   const cap=Math.max((i%11?9.6:7.3)*dt,hyp(a,b));
   if(hyp(a+h,b+j)>cap){
    const dot=a*h+b*j,r=h*h+j*j;
    if(r>1e-10)gain=Math.min(gain,clamp((Math.sqrt(Math.max(0,dot*dot+r*(cap*cap-a*a-b*b)))-dot)/r));
   }
  }
  for(let k=0;k<n;k++){
   x[k]+=clamp(dx[k]*gain,Math.min(0,-52.3-x[k]),Math.max(0,52.3-x[k]));
   z[k]+=clamp(dz[k]*gain,Math.min(0,-33.8-z[k]),Math.max(0,33.8-z[k]));
  }
  return{x,z,moved:true};
 });
}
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
/* V454 who takes the man on while he carries the ball, when and how: a leg at the ball ('reach', it ends short of it) or a shoulder when the two
 * run side by side. Before, rivals ran within a stride of the ball for seconds and never tried to win it. at(t) gives {players,owner,ball};
 * nothing is moved and nothing is won: path, ball and result are the ones that were decided. */
function tries(at,from,until,seed=0,busy=()=>false){const out=[],last=new Map(),hash=v=>{const s=Math.sin(v*12.9898+4.1414)*43758.5453;return s-Math.floor(s);};let after=-9;
 for(let t=from;t<until;t+=.05){if(t<after)continue;const b=at(t),o=b.owner==null?null:b.players[b.owner];if(!o||b.owner%11===0||b.ball.y>.4)continue;if(at(Math.max(from,t-.2)).owner!==b.owner||at(Math.min(until,t+.26)).owner!==b.owner)continue;
  const w=at(Math.max(from,t-.15)).players,step=Math.max(.05,t-Math.max(from,t-.15)),vx=(o.x-w[b.owner].x)/step,vz=(o.z-w[b.owner].z)/step,v=hyp(vx,vz);if(v<1.5)continue;const ux=vx/v,uz=vz/v;let best=null;
  for(let n=0;n<22;n++){const p=b.players[n];if(n%11===0||Math.floor(n/11)===Math.floor(b.owner/11)||p.dismissed||busy(t,n)||t-(last.get(n)??-9)<1.05)continue;const dx=p.x-o.x,dz=p.z-o.z,body=hyp(dx,dz),d=hyp(p.x-b.ball.x,p.z-b.ball.z),ahead=dx*ux+dz*uz,lat=dx*uz-dz*ux,own=hyp(p.x-w[n].x,p.z-w[n].z)/step;if(body<.42)continue;
   const side=Math.abs(ahead)<.62&&Math.abs(lat)<1.02&&own>1.8,leg=d>.4&&d<1.55&&(ahead>-.6||Math.abs(lat)>.6);if(!side&&!leg)continue;const k=hash(n*1.7+t*3.1+seed),kind=side&&(!leg||k<.42)?'shoulder':'reach',rank=d+(kind==='reach'?0:.05);if(!best||rank<best.rank)best={rank,kind,p,n,d,k,nx:-dx/body,nz:-dz/body};}
  if(!best)continue;const{p,n,d,k}=best;if(k>.93){after=t+.25;continue;}last.set(n,t);after=t+.70+.40*k;
  if(best.kind==='reach'){const r=clamp(d-.20,.25,1.10);out.push({kind:'reach',id:n,on:b.owner,at:t,x:p.x+(b.ball.x-p.x)/d*r,z:p.z+(b.ball.z-p.z)/d*r});}else out.push({kind:'shoulder',id:n,on:b.owner,at:t,x:best.nx,z:best.nz,size:.55+.30*k});}
 return out;}
/* Plan once per attack in match time. Seeking or changing cameras must not reset
 * recovery. Only a defender whose recorded path actually slows can go to ground. */
function challenges(attempts,playerAt,end,opening=[]){
 const ready=new Map(),slid=new Set(),out=[];
 function reserve(f){if(f.mode==='slide')slid.add(f.id);ready.set(f.id,f.at+(f.mode==='slide'?3:1.6));}
 for(const f of opening)if(f.mode)reserve(f);
 for(const f of [...attempts].sort((a,b)=>a.at-b.at)){
  if(f.kind&&f.kind!=='reach'){out.push(f);continue;}
  const n=f.id,t=f.at;
  if(t<(ready.get(n)??-Infinity))continue;
  let slide=f.how==='slide';
  if(playerAt&&f.on!=null&&!slid.has(n)&&t>=.3&&t+1.2<=end){
   const p=playerAt(t,n),before=playerAt(t-.3,n),step=playerAt(t+.36,n),after=playerAt(t+1.2,n);
   const distance=q=>hyp(q.x-p.x,q.z-p.z);
   slide=distance(before)>.3*3.6&&distance(step)<1.15&&distance(after)<3.2;
  }
  const attempt={...f,mode:slide&&!slid.has(n)?'slide':'standing'};
  reserve(attempt);out.push(attempt);
 }
 return out;
}
return{solve,ease,supportRuns,team,runOut,bumps,tries,challenges};});
