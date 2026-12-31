/* Next90 V441 team shape in open play. The decided story of an attack (who has the ball, every pass, the shot, the save) stays exactly as
 * the engine baked it; the players without a part in it used to be left behind, so shots were taken with nobody between ball and goal and
 * with an empty box. Here both teams stand and move together around that story: a back line that drops and slides with the ball, a second
 * line in front of it, one man pressing and one covering, runners at the near post, the spot and the far post, two or three staying back.
 * Everybody runs at human speed, keeps off the path of the ball and stays onside. Attack frame: c.team plays towards +x. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90TeamShape=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const DT=1/60,STEP=3,H=STEP*DT,TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x);},hyp=Math.hypot,turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const BACK=new Set(['CB','LB','RB','LWB','RWB']),FRONT=new Set(['ST','LW','RW','CF']);
/* how deep the last line stands (metres from the middle line towards its goal) for a ball at the same measure */
const LINE=[[-52,2],[-30,7],[-10,16],[0,22],[10,28],[20,34],[30,40],[38,44],[45,46.5],[53,47.5]];
const table=(rows,x)=>{let i=1;while(i<rows.length-1&&rows[i][0]<x)i++;const a=rows[i-1],b=rows[i];return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])));};
/* V453 they look after each other. When a man of the last line steps out to the ball he leaves a door open: the two beside him close in and drop a
 * step, the next ones follow half as far, and the nearest man of the second line falls into his place until he is back.
 * backs: {u: towards their own goal, z, out: 0..1 how far he has left his place, tied: 0..1 held by an opponent}; spare: the second line. */
function shelter(backs,spare,keep=null){const move=new Map(),line=backs.slice().sort((a,b)=>a.z-b.z),add=(p,u,z,w)=>{const m=move.get(p.i)||{u:0,z:0,w:1};m.u+=u*w;m.z+=z*w;move.set(p.i,m);};let plug=null;
 line.forEach((h,at)=>{if(!(h.out>.05))return;for(const way of[-1,1]){let k=0,s=0;for(let j=at+way;j>=0&&j<line.length;j+=way){const b=line[j];if(b.out>.5)continue;if(!k){const gap=Math.abs(h.z-b.z),alone=at===0||at===line.length-1;s=Math.min(4.2,gap*(alone?.50:.40));}else s*=.5;k++;add(b,.75/k,-way*s,h.out*(1-.75*(b.tied||0)));if(k>2)break;}}
  if(h.u<6)return;let best=null,g=13;for(const m of spare){if(plug&&plug.i===m.i)continue;const q=hyp(m.u-h.u+1.3,m.z-h.z)+5*(m.tied||0)-(m.i===keep?2.6:0);if(q<g){g=q;best=m;}}
  if(best){plug={i:best.i};move.set(best.i,{to:{u:h.u-1.3,z:h.z*.92},w:.92*h.out*(1-.4*(best.tied||0))});}});
 return{move,plug:plug?plug.i:null};}
/* o: roles[22], team, core (ids of the attack), passes [[from,to,start,end]], holds [[id,from,to]] in seconds of the chance, shot, impact,
 * end (last second drawn from these frames), ballAt(t) -> {ball,owner}, skip {from,to} (a stretch that is not shown), breakaway */
function refine(c,o,round=0){
 const open=c.proceduralOpening?.frames||[],O=Math.max(0,open.length-1),N=c.frames.length,K=O+N,T=k=>(k-O)*DT,at=t=>clamp(Math.round(t/DT)+O,0,K-1);
 const live=[];for(let k=0;k<K;k++){const t=T(k);if(!(o.skip&&t>o.skip.from+1e-6&&t<o.skip.to-1e-6))live.push(k);}
 const M=live.length,X=new Float32Array(M*22),Z=new Float32Array(M*22),head=new Float32Array(M*22),B=new Float32Array(M*3),own=new Int8Array(M).fill(-1),pin=new Uint8Array(M*22),row=k=>k<O?open[k].players:null;
 for(let m=0;m<M;m++){const k=live[m],ps=row(k),f=ps?null:c.frames[k-O];for(let i=0;i<22;i++){X[m*22+i]=ps?ps[i].x:f[i*7];Z[m*22+i]=ps?ps[i].z:f[i*7+1];head[m*22+i]=ps?ps[i].heading:f[i*7+4];}
  if(ps){const q=open[k];B.set([q.ball.x,q.ball.y,q.ball.z],m*3);if(q.owner!=null)own[m]=q.owner;if(q.kick)pin[m*22+q.kick.id]=1;if(q.tackle){pin[m*22+q.tackle.actor]=1;if(q.tackle.victim!=null)pin[m*22+q.tackle.victim]=1;}}
  else{const q=o.ballAt(T(k));B.set([q.ball.x,q.ball.y,q.ball.z],m*3);if(q.owner!=null)own[m]=q.owner;}}
 const mOf=new Int32Array(K);{let m=0;for(let k=0;k<K;k++){while(m<M-1&&live[m+1]<=k)m++;mOf[k]=m;}}
 const span=(id,a,b)=>{for(let m=mOf[at(a)];m<=mOf[at(b)];m++)pin[m*22+id]=1;},shot=mOf[at(o.shot)],impact=mOf[at(o.impact)],start=mOf[O];
 /* everybody with a part in the story keeps his own way */
 for(let m=0;m<M;m++){if(own[m]>=0)pin[m*22+own[m]]=1;for(let i=0;i<22;i++){const d=hyp(X[m*22+i]-B[m*3],Z[m*22+i]-B[m*3+2]);if(m<start&&d<1.1&&B[m*3+1]<2.4)pin[m*22+i]=1;if(i%11===0||o.dismissed?.includes(i))pin[m*22+i]=1;}}
 for(const id of o.core)for(let m=start;m<M;m++)pin[m*22+id]=1;for(const[a,b,s,e]of o.passes){span(a,s-.5,s+.4);span(b,Math.max(0,s-.3),e+.4);}for(const[id,a,b]of o.holds)span(id,a,b);
 /* a man with only a moment between two parts of his keeps his own run; away[] = seconds to his nearest part, next[] = where it begins again */
 const away=new Float32Array(M*22).fill(99),next=new Int32Array(M*22).fill(-1);for(let i=0;i<22;i++){let last=-1;for(let m=0;m<M;m++)if(pin[m*22+i]){if(last>=0&&m-last<44)for(let k=last+1;k<m;k++)pin[k*22+i]=1;last=m;}let r=99;for(let m=0;m<M;m++){r=pin[m*22+i]?0:r+DT;away[m*22+i]=r;}r=99;let n=-1;for(let m=M-1;m>=0;m--){if(pin[m*22+i]){r=0;n=m;}else r+=DT;away[m*22+i]=Math.min(away[m*22+i],r);next[m*22+i]=n;}}
 /* the fastest moment of a natural run from here to the place and speed he needs at that moment */
 const back=(x,z,ux,uz,m,i)=>{const n=next[m*22+i];if(n<0||n<=m)return null;const e=n*22+i,f=Math.min(M-1,n+4)*22+i,w=Math.max(1,Math.min(M-1,n+4)-n)*DT,T=(n-m)*DT,dx=X[e]-x,dz=Z[e]-z,Vx=(X[f]-X[e])/w,Vz=(Z[f]-Z[e])/w,l=hyp(dx,dz)||1e-6;return{T,x:X[e],z:Z[e],Vx,Vz,peak:1.5*l/T-.25*((ux+Vx)*dx+(uz+Vz)*dz)/l};};
 const side=new Int8Array(M);{let s=-1;for(let m=M-1;m>=0;m--){if(own[m]>=0)s=Math.floor(own[m]/11);side[m]=s<0?o.team:s;}}
 const free=[];for(let i=0;i<22;i++)if(!o.dismissed?.includes(i)&&i%11)free.push(i);
 const lines=[0,1].map(t=>{const men=free.filter(i=>Math.floor(i/11)===t),mean=i=>{let z=0;for(let m=0;m<M;m+=12)z+=Z[m*22+i];return z;},sort=a=>a.sort((x,y)=>mean(x)-mean(y));return{back:sort(men.filter(i=>BACK.has(o.roles[i]))),front:sort(men.filter(i=>FRONT.has(o.roles[i]))),middle:sort(men.filter(i=>!BACK.has(o.roles[i])&&!FRONT.has(o.roles[i])))};});
 const px=new Float32Array(22),pz=new Float32Array(22),vx=new Float32Array(22),vz=new Float32Array(22),wx=new Float32Array(22),wz=new Float32Array(22);
 const brk=o.breakaway?mOf[at(o.breakaway)]:Infinity,S=Math.ceil((M-1)/STEP)+1,outX=new Float32Array(S*22),outZ=new Float32Array(S*22);
 /* where everybody would like to be with the ball as it is at moment m */
/* V450 the man on the ball is fought: {i: presser, j: carrier, vx, vz: the run he has to match} */
 let duel=null,presser=-1,plug=null;const held=new Float32Array(22);const duelSide=new Int8Array(22),front=new Uint8Array(22);
 function plan(m){duel=null;const s=side[m],d=s===o.team?1:-1,n=Math.min(M-1,m+15),bu=B[n*3]*d,bz=B[n*3+2],att=lines[s],def=lines[1-s],late=s===o.team&&m>impact+6;
  /* the line drops before the ball is there: what counts is where the attack will be in a second */
  const far=Math.min(Math.max(shot,m),M-1,m+54),deep0=s===side[far]?Math.max(bu,mix(bu,B[far*3]*d,.85)):bu,L=table(LINE,deep0),slide=clamp(bz*.42,-11,11),tight=mix(8.4,5.6,clamp((L-26)/20)),set=(i,u,z)=>{wx[i]=clamp(u,-51,50.5)*d;wz[i]=clamp(z,-32.5,32.5);};
  const beaten=s===o.team&&m>=brk;
  if(beaten){/* the ball is through: the defenders chase it from both sides, the rest run back */const cu=B[n*3]*d,cz=bz,rows=[...def.back,...def.middle].map(i=>({i,g:hyp(px[i]*d-cu,pz[i]-cz)})).sort((a,b)=>a.g-b.g);rows.forEach(({i},j)=>{const q=Math.sign(pz[i]-cz)||1,f=[[-.9,2.5],[-1.6,-3.4],[-3.6,6.0],[-4.4,-7.2],[-8,3],[-9,-4],[-11,9],[-13,-10]][Math.min(7,j)];set(i,Math.min(46,cu+f[0]),mix(cz,0,.15)+Math.abs(f[1])*(j<2?q*(j&&Math.sign(pz[rows[0].i]-cz)===q?-1:1):Math.sign(f[1])));});def.front.forEach((i,j)=>set(i,Math.min(18,bu-18),(j-(def.front.length-1)/2)*14+bz*.2));}
  else{
   def.back.forEach((i,j)=>{const k=def.back.length;set(i,L-Math.abs(j-(k-1)/2)*.25,slide+(j-(k-1)/2)*tight);});
   const Mu=clamp(deep0+3,L-15,Math.min(L-6.2,41));def.middle.forEach((i,j)=>{const k=def.middle.length;set(i,Mu,clamp(bz*.5,-14,14)+(j-(k-1)/2)*(k>4?7:8.6));});
   def.front.forEach((i,j)=>{const k=def.front.length;set(i,Math.min(bu-(k>1&&j%2?11:6),24),bz*.4+(j-(k-1)/2)*11);});
   /* nearest opponent in his zone is marked goal-side */
   held.fill(0);const taken=new Set();for(const i of[...def.back,...def.middle]){let best=-1,g=6.5+3.5*smooth((bu-22)/12);for(const a of free){if(Math.floor(a/11)!==s||taken.has(a))continue;const au=px[a]*d,q=hyp(au-wx[i]*d,pz[a]-wz[i]);if(q<g&&au>8){g=q;best=a;}}if(best<0)continue;taken.add(best);const au=px[best]*d,az=pz[best],gx=52.5-au,gz=-az,l=hyp(gx,gz)||1,w=mix(.62,.92,smooth((au-33)/6))*smooth((au-14)/14);held[i]=w*smooth((au-28)/8);set(i,mix(wx[i]*d,Math.max(au+gx/l*1.35,L-mix(4.5,9,smooth((au-33)/6))),w),mix(wz[i],az+gz/l*1.35,w));}
   const slots=def.back.map(i=>({i,u:wx[i]*d,z:wz[i],tied:held[i]}));
   /* one closes the ball down, one covers behind him */
   const gx=52.5-bu,gz=-bz,l=hyp(gx,gz)||1,near=(u,z,skip,keep=-1)=>{let b=-1,g=1e9;for(const i of[...def.back,...def.middle,...def.front]){if(i===skip||away[m*22+i]<.35)continue;const q=hyp(px[i]*d-u,pz[i]-z)+(def.front.includes(i)?4:0)-(i===keep?1.6:0);if(q<g){g=q;b=i;}}return{b,g};},fixed=free.some(i=>Math.floor(i/11)!==s&&away[m*22+i]<.35&&hyp(X[m*22+i]*d-bu,Z[m*22+i]-bz)<3.2&&X[m*22+i]*d>bu-.4);
   let first=-1;if(!fixed&&bu>-30&&m<shot-6){
    /* who has it, or who gets it next: his man leaves early enough to be there with the ball */
    let j=own[m]>=0&&own[Math.min(M-1,m+9)]===own[m]?own[m]:-1,n0=m;if(j<0)for(let e=m+3;e<=Math.min(M-1,shot,m+75);e+=3)if(own[e]>=0&&own[e]!==own[m]&&Math.floor(own[e]/11)===s){j=own[e];n0=e;break;}
    const has=j>=0&&j%11,cx=has?X[n0*22+j]:B[m*3],cz=has?Z[n0*22+j]:B[m*3+2],hx=52.5*d-cx,hz=-cz,hl=hyp(hx,hz)||1,e0=has?1.18:2,p=near((cx+hx/hl*e0)*d,cz+hz/hl*e0,-1,presser);
    if(p.b>=0&&p.g<20){first=presser=p.b;set(first,(cx+hx/hl*e0)*d,cz+hz/hl*e0);
     if(has&&n0===m){const a=Math.max(0,m-4),b=Math.min(M-1,m+8),w=(b-a)*DT,ux=(X[b*22+j]-X[a*22+j])/w,uz=(Z[b*22+j]-Z[a*22+j])/w,v=hyp(ux,uz),fx=v>1.8?ux/v:hx/hl,fz=v>1.8?uz/v:hz/hl,rx=px[first]-cx,rz=pz[first]-cz,ahead=rx*fx+rz*fz,lat=rx*fz-rz*fx;if(!duelSide[first]||Math.abs(lat)>.35)duelSide[first]=lat>=0?1:-1;const q=duelSide[first];
      /* beside him: shoulder to shoulder; in front of him: contained; standing: tight on the goal side */
      let tx,tz;if(v>1.8&&ahead<(front[first]?.35:1.1)){front[first]=0;tx=cx+fz*q*.64+fx*.08;tz=cz-fx*q*.64+fz*.08;}else if(v>1.8){front[first]=1;tx=cx+fx*2.0+fz*q*.4;tz=cz+fz*2.0-fx*q*.4;}else{front[first]=0;tx=cx+hx/hl*1.18+hz/hl*q*.2;tz=cz+hz/hl*1.18-hx/hl*q*.2;}
      wx[first]=clamp(tx,-51.5,51.5);wz[first]=clamp(tz,-33.2,33.2);duel={i:first,j,vx:ux,vz:uz};}
     else if(has)duel={i:first,j,vx:0,vz:0};}}
   let second=-1;if(bu>-10){const e=Math.min(7.5,l*.45),p=near(bu+gx/l*e,bz+gz/l*e,first);if(p.b>=0&&p.g<9)second=p.b,set(p.b,mix(wx[p.b]*d,bu+gx/l*e,.7),mix(wz[p.b],bz+gz/l*e,.7));}
   for(const p of slots)p.out=p.i===first||p.i===second||away[m*22+p.i]<.35?smooth((hyp(wx[p.i]*d-p.u,wz[p.i]-p.z)-1.2)/4):0;
   const cover=shelter(slots,def.middle.filter(i=>i!==first&&i!==second&&away[m*22+i]>.5).map(i=>({i,u:wx[i]*d,z:wz[i],tied:held[i]})),plug);plug=cover.plug;for(const[i,v]of cover.move)if(i!==first&&i!==second)v.to?set(i,mix(wx[i]*d,v.to.u,v.w),mix(wz[i],v.to.z,v.w)):set(i,Math.min(wx[i]*d+v.u,49),wz[i]+v.z);
  }
  /* the side with the ball: two or three stay behind it, others offer a short pass, the front runs into the box */
  const q=Math.sign(bz)||1,box=smooth((bu-22)/12),deep=[...def.back,...def.middle,...def.front].map(i=>px[i]*d),keeper=X[m*22+(1-s)*11]*d;deep.push(keeper);deep.sort((a,b)=>b-a);const onside=Math.max(bu,deep[1]??50,0)-.75;
  att.back.forEach((i,j)=>{const k=att.back.length,wide=k>3&&(j===0||j===k-1),ball=wide&&Math.sign(j-(k-1)/2)===q;set(i,wide?(ball?bu-7:Math.min(bu-11,30)):Math.min(bu-20,14),wide?(ball?clamp(bz*1.05,-29,29)*(Math.abs(bz)>12?.8:1.6):-q*19):bz*.25+(j-(k-1)/2)*11);});
  const spots=[[34,-q*5],[bu-8,bz*.62],[mix(bu+3,36,box),q*9],[bu-12,-q*10],[33,q*2]];att.middle.forEach((i,j)=>{let b=0,g=1e9;spots.forEach((p,e)=>{if(!p)return;const h=hyp(px[i]*d-p[0],pz[i]-p[1]);if(h<g){g=h;b=e;}});const p=spots[b]||[bu-8,0];spots[b]=null;set(i,mix(Math.min(p[0],bu+8),p[0],box),p[1]);});
  const runs=[[46.6,q*2.9],[42.4,-q*.8],[46.2,-q*6.4],[38.5,-q*13]],line=[[bu+11,q*1],[bu+9,q*18],[bu+9,-q*19],[bu+6,-q*4]];const used=new Set();for(const i of o.core)if(s===o.team&&m>=start){let b=0,g=1e9;runs.forEach((p,e)=>{const h=hyp(X[Math.min(shot,M-1)*22+i]-p[0],Z[Math.min(shot,M-1)*22+i]-p[1]);if(!used.has(e)&&h<g){g=h;b=e;}});if(g<7)used.add(b);}
  for(const i of att.front){if(s===o.team&&o.core.includes(i)&&m>=start)continue;let b=-1,g=1e9;runs.forEach((p,e)=>{if(used.has(e))return;const h=hyp(px[i]*d-p[0],pz[i]-p[1]);if(h<g){g=h;b=e;}});if(b<0)b=3;used.add(b);const p=runs[b],a=line[b];set(i,Math.min(onside,mix(a[0],p[0],box)),mix(a[1],p[1],box));}
  if(late)for(const i of free){wx[i]=mix(px[i],wx[i],.12);wz[i]=mix(pz[i],wz[i],.12);}
 }
 const bound=new Int32Array(22).fill(-1),fixed=(m,i)=>away[m*22+i]===0;
 for(const i of free){px[i]=X[i];pz[i]=Z[i];}
 /* the scene opens on a cut: both teams already stand where this attack has brought them */
 for(let it=0;it<6;it++){plan(0);for(const i of free){if(fixed(0,i)){px[i]=X[i];pz[i]=Z[i];continue;}px[i]=wx[i];pz[i]=wz[i];const b=back(px[i],pz[i],0,0,0,i);if(b){const r=Math.max(0,4.1*b.T-.8),dx=wx[i]-b.x,dz=wz[i]-b.z,l=hyp(dx,dz)||1,k=Math.min(1,r/l);px[i]=b.x+dx*k;pz[i]=b.z+dz*k;}}
  for(let e=0;e<4;e++)for(const i of free)for(const j of free)if(i<j){const dx=px[i]-px[j],dz=pz[i]-pz[j],l=hyp(dx,dz)||1e-3;if(l<((i<11)===(j<11)?2.3:1.6)){const p=(((i<11)===(j<11)?2.3:1.6)-l)/2;if(!fixed(0,i)){px[i]+=dx/l*p;pz[i]+=dz/l*p;}if(!fixed(0,j)){px[j]-=dx/l*p;pz[j]-=dz/l*p;}}}}
 {const a=0,b=Math.min(M-1,12);const x0=Float32Array.from(wx),z0=Float32Array.from(wz);plan(b);for(const i of free){vx[i]=clamp((wx[i]-x0[i])/(b*DT),-3.5,3.5);vz[i]=clamp((wz[i]-z0[i])/(b*DT),-3.5,3.5);}}
 for(let i=0;i<22;i++){outX[i]=free.includes(i)?px[i]:X[i];outZ[i]=free.includes(i)?pz[i]:Z[i];}
 const sx=B[shot*3],sz=B[shot*3+2],ex=B[impact*3],ez=B[impact*3+2];
 for(let s=1;s<S;s++){const m=Math.min(M-1,s*STEP),prev=Math.min(M-1,(s-1)*STEP);plan(prev);const f=Math.min(M-1,m+9);
  const nx=[],nz=[],guided=[];
  for(const i of free){if(fixed(m,i)&&fixed(prev,i)){nx[i]=X[m*22+i];nz[i]=Z[m*22+i];continue;}
   {const b=back(px[i],pz[i],vx[i],vz[i],prev,i);if(b&&(bound[i]===next[prev*22+i]||b.peak>5.2||b.T<.6||b.T<1.2&&b.peak>4.2)){bound[i]=next[prev*22+i];/* on his way to his part: one even curve that ends in his own run */
     const h=Math.min(1,(m-prev)*DT/b.T),h2=h*h,h3=h2*h;nx[i]=(2*h3-3*h2+1)*px[i]+(h3-2*h2+h)*b.T*vx[i]+(3*h2-2*h3)*b.x+(h3-h2)*b.T*b.Vx;nz[i]=(2*h3-3*h2+1)*pz[i]+(h3-2*h2+h)*b.T*vz[i]+(3*h2-2*h3)*b.z+(h3-h2)*b.T*b.Vz;const w=(6*h2-6*h)/b.T,a=3*h2-4*h+1,g=3*h2-2*h;guided[i]=1;vx[i]=w*(px[i]-b.x)+a*vx[i]+g*b.Vx;vz[i]=w*(pz[i]-b.z)+a*vz[i]+g*b.Vz;if(fixed(m,i)){nx[i]=X[m*22+i];nz[i]=Z[m*22+i];}continue;}}
   const gx=wx[i],gz=wz[i];
   const dx=gx-px[i],dz=gz-pz[i],l=hyp(dx,dz)||1e-3,pace=l<.35?l*1.6:Math.min(l>7?5.6:mix(1.5,5.5,smooth(l/7)),l*1.9);let ax=dx/l*pace,az=dz/l*pace;const mine=duel&&duel.i===i;if(mine){/* he runs with him instead of after him */const k=Math.min(3.2,5.4/Math.max(1,l));ax=duel.vx*.97+dx*k;az=duel.vz*.97+dz*k;}
   /* keep off the ball and off everybody else */
   const shun=(x,z,r,g)=>{const ux=px[i]-x,uz=pz[i]-z,q=hyp(ux,uz)||1e-3;if(q<r){ax+=ux/q*(r-q)*g;az+=uz/q*(r-q)*g;}};
   for(const e of[6,14,22,30]){const n=Math.min(M-1,prev+e);if(B[n*3+1]<2.3&&!(mine&&own[n]===duel.j))shun(B[n*3],B[n*3+2],own[n]>=0?1.5:1.3,3.4);}
   if(prev>shot-50&&prev<=impact){const lx=ex-sx,lz=ez-sz,ll=lx*lx+lz*lz,u=clamp(((px[i]-sx)*lx+(pz[i]-sz)*lz)/ll);shun(sx+lx*u,sz+lz*u,1.15,6);}
   for(let j=0;j<22;j++){if(j===i||o.dismissed?.includes(j)||mine&&j===duel.j)continue;const mate=(j<11)===(i<11),part=fixed(prev,j)||j%11===0;if(part){const n=Math.min(M-1,prev+16);shun(X[n*22+j],Z[n*22+j],mate?2.4:1.35,3);shun(X[prev*22+j],Z[prev*22+j],mate?2:1.15,4);}else shun(px[j],pz[j],mate?3.2:1.1,mate?2.6:3.5)/* V456 team-mates share the grass out */;}
   const v=hyp(ax,az),cap=mine?7.3:5.8;if(v>cap){ax*=cap/v;az*=cap/v;}const qx=ax-vx[i],qz=az-vz[i],q=hyp(qx,qz),k=Math.min(1,(mine?9.5:6.2)*H/Math.max(1e-6,q));vx[i]+=qx*k;vz[i]+=qz*k;const lim=Math.max(33.4,Math.abs(pz[i]));nx[i]=clamp(px[i]+vx[i]*H,-51,51.5);nz[i]=clamp(pz[i]+vz[i]*H,-lim,lim);}
  /* nobody stands in anybody */
  for(let e=0;e<2;e++)for(const i of free){if(away[m*22+i]<.3)continue;for(let j=0;j<22;j++){if(j===i||o.dismissed?.includes(j))continue;const jx=nx[j]??X[m*22+j],jz=nz[j]??Z[m*22+j],dx=nx[i]-jx,dz=nz[i]-jz,l=hyp(dx,dz)||1e-3,room=duel&&duel.i===i&&duel.j===j?.58:.85;if(l<room){const p=Math.min(guided[i]?.03:.09,room-l);nx[i]+=dx/l*p;nz[i]+=dz/l*p;}}}
  for(const i of free){if(!guided[i]){vx[i]=(nx[i]-px[i])/H;vz[i]=(nz[i]-pz[i])/H;}px[i]=nx[i];pz[i]=nz[i];}
  for(let i=0;i<22;i++){outX[s*22+i]=free.includes(i)?px[i]:X[m*22+i];outZ[s*22+i]=free.includes(i)?pz[i]:Z[m*22+i];}
 }
 /* smooth curves through the steps, then speed, direction and distance from the drawn way itself */
 const curve=(P,i,m)=>{const f=Math.min(S-1.0001,m/STEP),a=Math.floor(f),u=f-a,g=e=>P[clamp(e,0,S-1)*22+i],p0=g(a-1),p1=g(a),p2=g(a+1),p3=g(a+2);return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u);};
 const FX=new Float32Array(M*22),FZ=new Float32Array(M*22),offset=[];
 for(let m=0;m<M;m++)for(let i=0;i<22;i++){const e=m*22+i,w=smooth(away[e]/.09);FX[e]=w?mix(X[e],curve(outX,i,m),w):X[e];FZ[e]=w?mix(Z[e],curve(outZ,i,m),w):Z[e];}
 /* nobody may become offside through the new places: if the line stepped up too far at a pass, the men who held it there keep their own run */
 if(round<4){const asked=[...o.passes.map(([a,b,s])=>[a,b,mOf[at(s)]])];{let a=-1,left=0;for(let m=0;m<M;m++)if(own[m]>=0){if(a>=0&&own[m]!==a&&Math.floor(own[m]/11)===Math.floor(a/11))asked.push([a,own[m],left]);a=own[m];left=m;}}
  const more=[],place=(P,m,i)=>P[m*22+i];for(const[a,b,m]of asked){const s=Math.floor(a/11);if(Math.floor(b/11)!==s||a===b)continue;const d=s===o.team?1:-1,foes=[];for(let i=0;i<22;i++)if(Math.floor(i/11)!==s&&!o.dismissed?.includes(i))foes.push(i);
   const line=P=>{const xs=foes.map(i=>({i,x:place(P,m,i)*d})).sort((p,q)=>q.x-p.x);return xs;},now=line(FX),was=line(X),limit=l=>Math.max(l[1].x,B[m*3]*d,0),man=place(FX,m,b)*d;
   if(man>limit(now)+.05&&man<=limit(was)+.4)for(const{i,x}of was.slice(0,3))if(i%11&&x>=man-.5&&!pin[m*22+i])more.push([i,(live[m]-O)*DT-.35,(live[m]-O)*DT+.12]);
   else if(man>limit(now)+.05&&free.includes(b)&&!pin[m*22+b])more.push([b,(live[m]-O)*DT-.35,(live[m]-O)*DT+.12]);}
  if(more.length)return refine(c,{...o,holds:[...o.holds,...more]},round+1);}
 for(const i of free){let moved=0,h=0,dist=0;for(let m=0;m<M;m++)moved=Math.max(moved,hyp(FX[m*22+i]-X[m*22+i],FZ[m*22+i]-Z[m*22+i]));if(moved<.02)continue;const first=row(live[0])?row(live[0])[i].travel:c.frames[live[0]-O][i*7+5];
  for(let m=0;m<M;m++){const e=m*22+i,a=Math.max(0,m-2),b=Math.min(M-1,m+2),sp=1/((b-a)*DT),ux=(FX[b*22+i]-FX[a*22+i])*sp,uz=(FZ[b*22+i]-FZ[a*22+i])*sp,v=hyp(ux,uz);if(m)dist+=hyp(FX[e]-FX[e-22],FZ[e]-FZ[e-22]);
   const toBall=Math.atan2(B[m*3]-FX[e],B[m*3+2]-FZ[e]),run=v>.2?Math.atan2(ux,uz):toBall,off=Math.abs(turn(toBall,run)),w=Math.max(smooth((v-1.7)/1.5),off<.7?smooth(v/.8):0);let want=toBall+turn(toBall,run)*w;const mine=smooth(away[e]/.7);want=head[e]+turn(head[e],want)*mine;
   h=m?h+clamp(turn(h,want)*Math.min(1,.16+(1-mine)*.84),-.12-(1-mine)*3,.12+(1-mine)*3):want;const heading=mine<.002?head[e]:h;if(mine<.002)h=head[e];
   for(let k=live[m];k<(m<M-1?live[m+1]:K);k++){if(k<O){const p=open[k].players[i];p.x=FX[e];p.z=FZ[e];p.vx=ux;p.vz=uz;p.speed=v;p.heading=heading;p.travel=first+dist;if(mine>.5){p.bodyLean=0;p.imbalance=0;}}else{const f=c.frames[k-O],n=i*7;f[n]=FX[e];f[n+1]=FZ[e];f[n+2]=ux;f[n+3]=uz;f[n+4]=heading;f[n+5]=first+dist;f[n+6]=v;}}}
  const z=mOf[at(o.end)];offset[i]={x:FX[z*22+i]-X[z*22+i],z:FZ[z*22+i]-Z[z*22+i],travel:first+dist};}
 /* the last frame of the opening is the first of the attack */
 if(open.length){const f=c.frames[0];for(const list of[open.at(-1).players,c.proceduralOpening.endPlayers||[]])for(const i of free){const p=list[i],n=i*7;if(!p||!offset[i])continue;p.x=f[n];p.z=f[n+1];p.vx=f[n+2];p.vz=f[n+3];p.heading=f[n+4];p.travel=f[n+5];p.speed=f[n+6];}}
 calm();
 return offset;
 /* V442: how people really move between two touches. The baked runs stopped and started within a few steps and the shoulders went there and
    back in half a second. Away from the ball every way is evened out (more, the further the next touch is) and nobody turns round for less
    than half a second; at a touch, on the ball, in a duel and at both ends of the record nothing changes. */
 function calm(){
  const P=k=>k<O?null:(k-O),end=mOf[at(o.end)],x=new Float32Array(M*22),z=new Float32Array(M*22),h=new Float32Array(M*22),tr=new Float32Array(22);
  for(let m=0;m<M;m++){const k=live[m],ps=row(k),f=ps?null:c.frames[P(k)];for(let i=0;i<22;i++){const e=m*22+i;x[e]=ps?ps[i].x:f[i*7];z[e]=ps?ps[i].z:f[i*7+1];const q=ps?ps[i].heading:f[i*7+4];h[e]=m?h[e-22]+turn(h[e-22],q):q;if(!m)tr[i]=ps?ps[i].travel:f[i*7+5];}}
  const hot=new Uint8Array(M*22),warm=(id,m)=>{if(id!=null&&id>=0&&id<22&&m>=0&&m<M)hot[m*22+id]=1;};
  for(let m=0;m<M;m++){const k=live[m];if(own[m]>=0)warm(own[m],m);for(let i=0;i<22;i++)if(m>=end||hyp(x[m*22+i]-B[m*3],z[m*22+i]-B[m*3+2])<1.25&&B[m*3+1]<2.5)warm(i,m);if(k<O){const q=open[k];if(q.kick)warm(q.kick.id,m);if(q.tackle){warm(q.tackle.actor,m);warm(q.tackle.victim,m);}}}
  for(const[a,b,s,e]of o.passes){warm(a,mOf[at(s)]);warm(b,mOf[at(e)]);}for(const id of o.core){warm(id,shot);warm(id,impact);}
  const asked=o.passes.map(([a,b,s])=>[a,b,mOf[at(s)]]);{let a=-1,left=0;for(let m=0;m<M;m++)if(own[m]>=0){if(a>=0&&own[m]!==a&&Math.floor(own[m]/11)===Math.floor(a/11))asked.push([a,own[m],left]);a=own[m];left=m;}}
  const over=(X1,m,b)=>{const s=Math.floor(b/11),d=s===o.team?1:-1,xs=[];for(let i=0;i<22;i++)if(Math.floor(i/11)!==s&&!o.dismissed?.includes(i))xs.push(X1[m*22+i]*d);xs.sort((p,q)=>q-p);return X1[m*22+b]*d-Math.max(xs[1],B[m*3]*d,0);};
  const nx=new Float32Array(M*22),nz=new Float32Array(M*22),far=new Float32Array(M*22);
  for(let round=0;round<5;round++){nx.set(x);nz.set(z);
   for(let i=0;i<22;i++){if(i%11===0||o.dismissed?.includes(i))continue;let r=99;for(let m=0;m<M;m++){r=hot[m*22+i]?0:r+DT;far[m*22+i]=r;}r=99;for(let m=M-1;m>=0;m--){r=hot[m*22+i]?0:r+DT;far[m*22+i]=Math.min(far[m*22+i],r);}
    for(let m=0;m<M;m++){const e=m*22+i,sg=Math.min(.34,far[e]*.40)/DT;if(sg<1)continue;const n=Math.ceil(2.2*sg);let X1=0,Z1=0,w=0;for(let q=-n;q<=n;q+=2){/* mirrored at the first and last frame: the pace there stays */const j=m+q,g=Math.exp(-q*q/(2*sg*sg)),y=j<0?-j:j>M-1?2*(M-1)-j:j;if(y<0||y>M-1)continue;const u=y*22+i,s=y===j?0:1,b=(j<0?0:M-1)*22+i;X1+=g*(s?2*x[b]-x[u]:x[u]);Z1+=g*(s?2*z[b]-z[u]:z[u]);w+=g;}nx[e]=X1/w;nz[e]=Z1/w;}}
   let again=false;for(const[a,b,m]of asked){if(Math.floor(a/11)!==Math.floor(b/11)||a===b)continue;if(over(nx,m,b)>.03&&over(nx,m,b)>over(x,m,b)+.02){const s=Math.floor(b/11);warm(b,m);for(let i=0;i<22;i++)if(Math.floor(i/11)!==s&&Math.abs(x[m*22+i]-x[m*22+b])<6)warm(i,m);again=true;}}
   if(!again)break;if(round===4){nx.set(x);nz.set(z);}}
  const W=Math.round(.48/DT),S1=.075/DT,R1=Math.ceil(2.5*S1),mid=[],col=new Float32Array(M);
  for(let i=0;i<22;i++){if(o.dismissed?.includes(i))continue;const keeper=i%11===0;
   if(!keeper){/* a turn that is taken back within half a second is left out (running median), then the rest starts and stops softly */
    for(let m=0;m<M;m++){const n=Math.min(W,m,M-1-m);mid.length=0;for(let q=-n;q<=n;q+=4)mid.push(h[(m+q)*22+i]);if(!mid.length||n<4){col[m]=h[m*22+i];continue;}mid.sort((p,q)=>p-q);col[m]=mid[mid.length>>1];}
    for(let m=0;m<M;m++){let v=0,w=0;for(let q=-R1;q<=R1;q++){const j=clamp(m+q,0,M-1),g=Math.exp(-q*q/(2*S1*S1));v+=col[j]*g;w+=g;}const e=m*22+i,k=smooth((far[e]-.05)/.30);h[e]=mix(h[e],v/w,k);}}
   let dist=0;for(let m=0;m<M;m++){const e=m*22+i;if(m)dist+=hyp(nx[e]-nx[e-22],nz[e]-nz[e-22]);const a=Math.max(0,m-2),b=Math.min(M-1,m+2),sp=1/((b-a)*DT),same=far[e]<.03||keeper;for(let k=live[m];k<(m<M-1?live[m+1]:K);k++){if(k<O){const p=open[k].players[i];p.heading=h[e];if(!keeper){p.x=nx[e];p.z=nz[e];p.travel=tr[i]+dist;if(!same){p.vx=(nx[b*22+i]-nx[a*22+i])*sp;p.vz=(nz[b*22+i]-nz[a*22+i])*sp;p.speed=hyp(p.vx,p.vz);}}}
     else{const f=c.frames[k-O],n=i*7;f[n+4]=h[e];if(!keeper){f[n]=nx[e];f[n+1]=nz[e];f[n+5]=tr[i]+dist;if(!same){f[n+2]=(nx[b*22+i]-nx[a*22+i])*sp;f[n+3]=(nz[b*22+i]-nz[a*22+i])*sp;f[n+6]=hyp(f[n+2],f[n+3]);}}}}}
   if(offset[i]){const z1=c.frames[Math.min(N-1,Math.max(0,live[end]-O))];offset[i].travel=z1[i*7+5];}
   if(open.length&&!keeper){const f=c.frames[0],n=i*7;for(const list of[open.at(-1).players,c.proceduralOpening.endPlayers||[]]){const p=list[i];if(!p)continue;p.x=f[n];p.z=f[n+1];p.vx=f[n+2];p.vz=f[n+3];p.heading=f[n+4];p.travel=f[n+5];p.speed=f[n+6];}}}}
}
/* the seconds after a save, a post or a block come from another record: whoever has no part in them carries his place over and closes up slowly */
/* V453 he brings his pace along as well as his place. Only the place was carried: at one save in the tested films fourteen men turned round within a single picture. */
function carry(frames,offset,rate,from=0){offset.forEach((d,i)=>{if(!d||hyp(d.x,d.z)<.03&&hyp(d.vx||0,d.vz||0)<.25)return;const n=i*7,dvx=d.vx||0,dvz=d.vz||0;
  const face=(f,look,first,back)=>{const to=!back&&f[n+6]>1.6?Math.atan2(f[n+2],f[n+3]):f[n+4],turn=Math.atan2(Math.sin(to-look),Math.cos(to-look));return first?look:look+clamp(turn,-5.2*rate,5.2*rate);};
  if(d.within!=null){/* he has a ball to meet: back on his path before that */if(from||d.within<.3)return;let look=d.heading;for(let j=0;j<frames.length;j++){const f=frames[j],s=j*rate/d.within,back=s>=1;if(!back){const a=2*s*s*s-3*s*s+1,b=d.within*(s*s*s-2*s*s+s),a1=(6*s*s-6*s)/d.within,b1=3*s*s-4*s+1;f[n]+=d.x*a+dvx*b;f[n+1]+=d.z*a+dvz*b;f[n+2]+=d.x*a1+dvx*b1;f[n+3]+=d.z*a1+dvz*b1;f[n+6]=hyp(f[n+2],f[n+3]);}if(look==null)continue;const to=f[n+4];look=face(f,look,!j,back);if(back&&Math.abs(Math.atan2(Math.sin(to-look),Math.cos(to-look)))<.02)look=null;else f[n+4]=look;}return;}
  /* the others run after their own path with the legs of a footballer: limited push, limited pace */
  let x,z,vx,vz,look;if(from&&d.trace){const k=clamp(from,0,d.trace.length-1),a=d.trace[Math.floor(k)],b=d.trace[Math.min(d.trace.length-1,Math.floor(k)+1)],u=k-Math.floor(k);[x,z,vx,vz]=[0,1,2,3].map(q=>mix(a[q],b[q],u));look=a[4];}else{const f=frames[0];x=f[n]+d.x;z=f[n+1]+d.z;vx=f[n+2]+dvx;vz=f[n+3]+dvz;look=d.heading;}
  const W=2.4,top=Math.max(7.3,hyp(vx,vz)),trace=[];for(let j=0;j<frames.length;j++){const f=frames[j];if(j){let ax=W*W*(f[n]-x-vx*rate)+2*W*(f[n+2]-vx),az=W*W*(f[n+1]-z-vz*rate)+2*W*(f[n+3]-vz);const l=hyp(ax,az);if(l>9){ax*=9/l;az*=9/l;}vx+=ax*rate;vz+=az*rate;const v=hyp(vx,vz);if(v>top){vx*=top/v;vz*=top/v;}x=clamp(x+vx*rate,-51,51.8);z=clamp(z+vz*rate,-33.5,33.5);}
   const back=hyp(f[n]-x,f[n+1]-z)<.15&&hyp(f[n+2]-vx,f[n+3]-vz)<.4;f[n]=x;f[n+1]=z;f[n+2]=vx;f[n+3]=vz;f[n+6]=hyp(vx,vz);if(look!=null)f[n+4]=look=face(f,look,!j,back);trace.push([x,z,vx,vz,look]);}
  if(!from)d.trace=trace;});}
return{refine,carry,shelter};
});
