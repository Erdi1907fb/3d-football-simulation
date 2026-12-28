/* 11v11 summary of a finished match (V439).
 * Known ball touches, shot points, keeper positions, minutes and line-ups come from the
 * source. Everybody else is steered around those facts: team shape, marking, pressing,
 * offside line, keeper angle. Speeds and accelerations stay within human limits. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./celebration.js'),require('./end-sequence.js'));else r.Next90RealMatch=f(r.SekmeCelebration,r.SekmeEndSequence);})(typeof globalThis!=='undefined'?globalThis:this,function(Celebration,End){'use strict';
const RUSH=4,LIVE=1.5/* the clocks of celebration.js: run and engine seconds per second of film */,CARD=1.0,STEP=1/60,SHOT=3.8,G=9.81,GOAL=52.5,R=.11,PRE=3;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot,mix=(a,b,q)=>a+(b-a)*q,smooth=q=>{q=clamp(q);return q*q*(3-2*q);},turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/* Source points: [distance from the attacked goal line %, attacker's left-to-right 100..0, height m]. */
/* source frame: distance from the goal, and across the pitch from the attack's left (0) to its right (100) */
const world=p=>({x:GOAL-p[0]*1.05,z:(p[1]-50)*.68,y:p[2]??R});
const norm=(x,z)=>{const l=hyp(x,z)||1;return{x:x/l,z:z/l};};

/* ---------- ball ---------- */
function flightTime(d,f){if(f.T)return f.T;if(f.speed)return d/f.speed;return f.loft?clamp(.55+d/21,.7,2.7):clamp(d/(11+d*.16),.28,2.2);}
function flight(a,b,T,f){const d=hyp(b.x-a.x,b.z-a.z),u=norm(b.x-a.x,b.z-a.z),k=f.loft||f.shot?.10:.30,g=f.shot?G*.72:G,vy=(b.y-a.y)/T+g*T/2,roll=!f.loft&&!f.shot&&a.y<.3&&b.y<.3;
 return t=>{const q=clamp(t/T),s=(1+k)*q-k*q*q,c=(f.curl||0)*4*q*(1-q);return{x:a.x+(b.x-a.x)*s-u.z*c,z:a.z+(b.z-a.z)*s+u.x*c,y:roll?R:f.hands?Math.max(R,a.y-(a.y-R)*(t/.42)**2):Math.max(R,a.y+vy*t-g*t*t/2),d};};}
/* After the net, a post or a parry the ball obeys gravity, bounce and rolling friction. */
function loose(p,v,opts={}){const pts=[{...p}],q={...p},w={...v},dt=1/120;let n=0;while(n<120*6){w.y-=G*dt;q.x+=w.x*dt;q.y+=w.y*dt;q.z+=w.z*dt;if(q.y<R){q.y=R;if(w.y<-.6)w.y*=-.48;else w.y=0;w.x*=.90;w.z*=.90;}if(q.y<=R+.002){const s=hyp(w.x,w.z),k=Math.max(0,s-(opts.friction||2.6)*dt)/(s||1);w.x*=k;w.z*=k;}
  if(opts.net){if(q.x>opts.depth){q.x=opts.depth;w.x*=-.10;w.z*=.3;}if(q.x<GOAL+.22){q.x=GOAL+.22;w.x=Math.abs(w.x)*.2;}if(Math.abs(q.z)>3.45){q.z=3.45*Math.sign(q.z);w.z*=-.2;}}
  else if(q.x>57.4){q.x=57.4;w.x*=-.25;w.z*=.5;}
  pts.push({...q});n++;}
 return t=>{const f=clamp(t*120,0,pts.length-1.001),i=Math.floor(f),a=pts[i],b=pts[i+1],m=f-i;return{x:mix(a.x,b.x,m),y:mix(a.y,b.y,m),z:mix(a.z,b.z,m)};};}

/* V441 offside. The source gives where a pass is played and where it is received, not where the receiver stood when it left the foot, and
   steering him to the receiving point too early put him metres behind the defence (Odegaard to Havertz, 5.7 m). The real goal stood, so he
   was onside: he starts level with the last man and runs on to the pass; if the pass is too quick for that, the back line stood deeper.
   Known touches never move. */
const LEVEL=.45,RUN=6.6;
function offsides(run,ctx,ch){const out=[],L=run.ledger,off=ctx.off||[];for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(a.auto||b.auto||a.kind==='shot'||a.actor===b.actor||Math.floor(a.actor/11)!==run.att||Math.floor(b.actor/11)!==run.att||ch.touches[i].hands||i===0&&['corner','throwIn','goalKick'].includes(ch.pattern))continue;
  const p=run.at(a.at,b.actor),rivals=[];for(let q=0;q<11;q++)if(!off[run.def]?.includes(q))rivals.push(run.at(a.at,run.def*11+q).x);rivals.sort((x,y)=>y-x);const line=Math.max(rivals[1]??GOAL,a.from.x,0);if(p.x<=Math.max(line-.10,0))continue;
  const meet=run.keysOf(b.actor)?.find(k=>k.t>a.at+.05&&!k.level),when=Math.min(b.at,meet?.t??b.at),to=meet||run.at(b.at,b.actor);out.push({pass:i,at:a.at,id:b.actor,p:{x:p.x,z:p.z},to:{x:to.x,z:to.z},T:when-a.at,last:rivals[1],line,over:p.x-line});}return out;}
function compile(ch,ctx){let run=solve(ch,ctx),plan=null;if(ch.still)return run;for(let round=0;round<5;round++){const bad=offsides(run,ctx,ch);if(!bad.length)break;plan??=new Map();for(const o of bad){const old=plan.get(o.pass),slack=(old?.slack||0)+(old?o.over+.12:0),reach=Math.max(.4,RUN*o.T-.35),dz=clamp(o.p.z-o.to.z,-.4*reach,.4*reach),far=o.to.x-Math.sqrt(reach*reach-dz*dz);
   /* level with the last man if his run allows it, otherwise as far back as he can still come from */
   const before=run.ledger.filter(l=>l.actor===o.id&&!l.auto&&l.at<o.at-.05).at(-1),from=before&&run.at(before.at,o.id),r=before?6*(o.at-before.at)+.3:99,back=before?from.x-Math.sqrt(Math.max(0,r*r-(o.to.z+dz-from.z)**2)):-60;/* after his own touch he can only drop as far as he can run */
   const x=Math.min(o.p.x,Math.max(o.line-LEVEL-slack,far,back)),deep=Math.max(o.last,x+LEVEL+slack);plan.set(o.pass,{at:o.at,id:o.id,to:o.to,x,z:o.to.z+dz,deep:deep>Math.max(o.line,o.last)-.2&&x>o.line-LEVEL-slack+.01?deep:null,slack});}
  run=solve(ch,ctx,plan);}return run;}
function solve(ch,ctx,onside){
 const att=ch.team,def=1-att,id=(who)=>{if(who==null)return null;if(typeof who==='number')return who;const [side,name]=who.includes(':')?who.split(':'):['A',who],team=side==='A'?att:def,i=ctx.slot(team,name);if(i<0)throw Error('oyuncu yok: '+who+' ('+ch.minute+')');return team*11+i;};
 /* 1. Ball script → timed segments. */
 const segs=[],keys=new Map(),kicks=[],heads=[],keeper=[],marksAt=[],key=(who,t,x,z,extra={})=>{const n=id(who);if(!keys.has(n))keys.set(n,[]);keys.get(n).push({t,x,z,...extra});};
 let t=0,at=world(ch.start||ch.touches[0]?.p||ch.spot),owner=null,arrive=null;const T0=ch.touches;let shotAt=null,impactAt=null,goalAt=null,outcome=null,ledger=[],mainEnd=false;
 const push=(kind,T,fn,o={})=>{segs.push({kind,start:t,end:t+T,fn,...o});t+=T;};
 /* a stopped scene (a sending-off): the ball lies still and the booked player waits in front of the referee */
 if(ch.still){const p=world(ch.spot);for(let u=-PRE+.05;u<ch.still+1;u+=.4)key(ch.focus,u,p.x,p.z,{});{/* the ball rests behind the two, inside the frame */const s=Math.sign(p.z||1)>0?1:-1;at={...world(ch.spot),x:p.x-1,z:p.z+s*2.7};}push('still',ch.still,()=>({...at}));}
 for(let i=0;i<T0.length;i++){const f=T0[i],who=id(f.a),p=world(f.p||[(GOAL-at.x)/1.05,50+at.z/.68,at.y]),next=T0[i+1];
  /* carry or control between receiving and playing the ball */
  if(f.auto)at={...p,y:f.y??at.y};/* a rebound leaves at once, nobody controls it */
  else if(f.p||i===0||f.hold){const d=hyp(p.x-at.x,p.z-at.z),hold=Math.max(f.hold??(i===0?.35:f.first?0:.55),d/(f.pace||5.6)*(d>1?1:0));
   if(hold>0){const a={...at},b={...p},cu=f.bend||0,u=norm(b.x-a.x,b.z-a.z),fn=q=>{const s=smooth(q)*.35+q*.65,c=cu*4*s*(1-s);return{x:mix(a.x,b.x,s)-u.z*c,z:mix(a.z,b.z,s)+u.x*c};};
    const aimAt=world(f.to),toThrow=norm(aimAt.x-b.x,aimAt.z-b.z);push(f.hands?'hands':'carry',hold,s=>{const q=fn(s/hold);if(f.hands){const w=Math.sin(Math.PI*smooth((s-hold+.62)/.62)),e=toThrow;return{x:q.x-e.x*.50*w,z:q.z-e.z*.50*w,y:mix(a.y,f.hands,smooth(s/.35))+.62*w+.42*smooth((s-hold+.3)/.3)};}return{...q,y:Math.max(R,a.y+(R-a.y)*smooth(s/.28))};},{owner:who,path:fn,hold,far:d>1.2,arrive});}
   else at={...p,y:at.y};}
  const from={x:p.x,z:p.z,y:f.y??(f.head?1.95:f.hands?f.hands+.42:f.volley?.55:R)},to=world(f.to),dir=norm(to.x-from.x,to.z-from.z);
  const T=flightTime(hyp(to.x-from.x,to.z-from.z),f);
  /* player at the ball for this touch */
  if(f.head)heads.push({id:who,at:t,point:{...from}});else if(!f.auto)kicks.push({id:who,at:t,point:{...from},style:f.style||'inside-foot',foot:f.foot||'right',dir,hands:!!f.hands,shot:!!f.shot});
  if(!f.auto){const side=(f.foot==='left'?-1:1)*.13,back=f.head?.18:f.hands?.35:.46;key(who,t,from.x-dir.x*back+dir.z*side,from.z-dir.z*back-dir.x*side,{touch:true,face:Math.atan2(dir.x,dir.z),lunge:f.lunge});}
  ledger.push({at:t,actor:who,auto:!!f.auto,kind:f.shot?'shot':f.head?'header':f.auto?'deflect':'pass',from,to,end:f.end||'receive'});
  if(f.shot&&(f.main||shotAt==null)){shotAt=t;}
  if(f.gk){const k=world(f.gk);key('D:0',t-.05,k.x,k.z,{face:null});}
  const end=f.end||'receive',fn=flight(from,to,T,f),begin=t;push('flight',T,s=>fn(s),{from:who,to:next?id(next.a):null,shot:!!f.shot,loft:!!f.loft});arrive=dir;
  at={...to};
  if(next&&end==='receive'&&!next.auto&&!next.head&&!next.hands){const n=T0[i+1],q=n.p?world(n.p):to,move=hyp(q.x-to.x,q.z-to.z)>1.2?norm(q.x-to.x,q.z-to.z):{x:-dir.x,z:-dir.z},b=hyp(q.x-to.x,q.z-to.z)>1.2?.5:.42;
   if(!n.first)key(n.a,t,to.x-move.x*b,to.z-move.z*b,{receive:true,face:Math.atan2(-dir.x,-dir.z)});}
  if(next?.hands){key(next.a,t,to.x-.3,to.z,{gather:true});keeper.push({id:id(next.a),at:t,point:{...to},kind:'gather'});}
  if(['save','parry','hold'].includes(end)){const k=norm(to.x-from.x,to.z-from.z),reach=f.reach??clamp(Math.abs(to.y-1.1)*.5+.45,.35,1.15),gz=f.gk?world(f.gk).z:0,sd=Math.sign(to.z-gz)||1;key('D:0',t,to.x+.18,to.z-sd*reach,{dive:sd,face:Math.atan2(from.x-to.x,from.z-to.z)});keeper.push({id:id('D:0'),at:t,point:{...to},kind:end,side:sd,reach});}
  if(end==='net'){goalAt=begin+T*clamp((GOAL+R-from.x)/Math.max(.1,to.x-from.x),0,1);if(f.curl)for(let q=0;q<=1;q+=.01){const b=fn(T*q);if(b.x>=GOAL+R&&Math.abs(b.z)<3.66){goalAt=begin+T*q;break;}}const v=fn(T),w=fn(T-.02),vel={x:(v.x-w.x)/.02*.06,y:Math.min(1.2,(v.y-w.y)/.02*.15),z:(v.z-w.z)/.02*.10},roll=loose(to,vel,{net:true,depth:54.32});impactAt=t;outcome='goal';push('net',ch.tail??1.2,s=>roll(s),{});
   if(f.gk&&f.beaten!==false){/* a beaten keeper goes the right way but never through the ball: short of a wide one, too late for a close one */
    const g=world(f.gk),k=world([0,f.to[1],f.to[2]]),Tt=goalAt-begin,q=clamp((g.x+.35-from.x)/Math.max(.1,to.x-from.x),0,1),pass=fn(T*q),close=Math.abs(pass.z-g.z)<1.7,sd=Math.sign((close?pass.z:k.z)-g.z)||1,shift=close?.25:clamp(Math.abs(k.z-g.z)-1.80,0,Math.min(1.9,Tt*3.6)),when=close?begin+T*q+.22:goalAt,gx=Math.min(GOAL-.55,g.x+(close?.05:.35));
    key('D:0',when,gx,g.z+sd*shift,{dive:sd,face:Math.atan2(from.x-gx,from.z-g.z)});/* a diving keeper does not spin round after the ball */keeper.push({id:id('D:0'),at:when,point:{x:Math.min(GOAL-.5,gx),y:Math.min(1.7,Math.max(.35,close?pass.y:f.to[2])),z:g.z+sd*(shift+1.35)},kind:'beaten',side:sd});}}
  else if(end==='wide'||end==='dead'||end==='over'){const v=fn(T),w=fn(T-.02),roll=loose(to,{x:(v.x-w.x)/.02*.85,y:(v.y-w.y)/.02*.85,z:(v.z-w.z)/.02*.85},{friction:4});impactAt??=t;if(end!=='dead'&&(!mainEnd||f.main)){outcome='wide';if(f.main){mainEnd=true;impactAt=t;}}push('loose',ch.tail??1.5,s=>roll(s),{});}
  else if(end==='hold'){impactAt=t;outcome='save';const b=world([f.to[0]+.6,f.to[1],1.0]);push('held',ch.tail??1.6,s=>{const q=smooth(s/.9);return{x:mix(to.x,b.x,q),y:mix(to.y,1.02,q),z:mix(to.z,b.z,q)};},{owner:id('D:0')});}
  else if(end==='block'||end==='line'||end==='parry'||end==='deflect'||end==='post'){if(impactAt==null||f.main)impactAt=t;if(!mainEnd||f.main)outcome=end==='parry'?'save':end;if(f.main)mainEnd=true;}
 }
 const length=t;
 for(const c of ch.cues||[]){const T=c.touch!=null?ledger[c.touch].at+(c.after||0):c.t;const p=world(c.p);key(c.who,T,p.x,p.z,{pose:c.pose,face:c.face,lunge:c.lunge});}
 for(const f of ch.blocks||[]){const L=ledger[f.touch],s=segs.find(s=>s.kind==='flight'&&Math.abs(s.start-L.at)<1e-6),e=s.end,d=norm(L.to.x-L.from.x,L.to.z-L.from.z);if(!f.head)key(f.who,e,L.to.x+d.x*(f.back??.35),L.to.z+d.z*(f.back??.35),{block:true,face:Math.atan2(-d.x,-d.z)});marksAt.push({id:id(f.who),at:e,kind:f.kind||'block',y:L.to.y});}
 for(const o of onside?.values()||[]){const list=keys.get(o.id);if(!list?.some(k=>Math.abs(k.t-o.at)<.15))key(o.id,o.at,o.x,o.z,{level:true});}
 const wall=new Set((ch.wall||[]).map(w=>id(w.who)));for(const w of ch.wall||[]){const p=world(w.p),b=world(ch.touches[0].p),face=Math.atan2(b.x-p.x,b.z-p.z);key(w.who,-1,p.x,p.z,{face});key(w.who,ledger[0].at+.5,p.x,p.z,{face});}
 for(const list of keys.values()){list.sort((a,b)=>a.t-b.t);for(let i=list.length-1;i>0;i--)if(list[i].t-list[i-1].t<.12){if(list[i].touch||list[i].dive)list.splice(i-1,1);else list.splice(i,1);}}
 const segAt=u=>{if(u<=0)return segs[0];for(const s of segs)if(u<s.end)return s;return segs.at(-1);};
 const ballAt=u=>{const s=segAt(u);if(u<0){const b=s.fn(0),v=ch.lead?world(ch.lead):null;if(!v)return b;const q=clamp(-u/PRE);return{x:mix(b.x,v.x,q),y:b.y,z:mix(b.z,v.z,q)};}
  const p=s.fn(Math.min(u,s.end)-s.start);if(s.kind==='carry'&&s.far){const n=Math.max(1,Math.round(s.hold/.62)),q=clamp((u-s.start)/s.hold),e=.02,a=s.path(q),b=s.path(Math.min(1,q+e)),d=norm(b.x-a.x,b.z-a.z),o=.42*Math.sin(Math.PI*((q*n)%1))*Math.min(1,s.hold);p.x+=d.x*o;p.z+=d.z*o;}return p;};

 /* 2. Everyone: shape + marking + pressing, solved at 60 Hz from three seconds before the clip. */
 const base=ctx.shape,agents=Array.from({length:22},(_,n)=>{const team=n<11?0:1,i=n%11,b=base[team][i],own=team===att;return{n,team,i,own,gk:i===0,bx:(b[0]/100*105-52.5),bz:-(b[1]-50)*.68,role:ctx.role(team,i),off:!!ctx.off?.[team]?.includes(i),keys:keys.get(n)||[],k:0};});
 const D=agents.filter(a=>!a.own&&!a.gk&&!a.off),A=agents.filter(a=>a.own&&!a.gk&&!a.off);
 /* the man who keeps him onside: a defender with nothing else to do at that moment */
 for(const o of onside?.values()||[])if(o.deep!=null){const x=Math.min(o.deep+.15,51.8),lo=Math.min(o.z,o.to.z)-3,hi=Math.max(o.z,o.to.z)+3,spot=d=>{let z=clamp(-d.bz*.448+o.z*.2,-24,24);if(z>lo&&z<hi)z=z-lo<hi-z&&lo>-30||hi>30?lo:hi;/* clear of the run */return z;},fits=d=>{const z=spot(d);return d.keys.every(k=>Math.abs(k.t-o.at)>.9&&hyp(k.x-x,k.z-z)<5.2*Math.abs(k.t-o.at));};
  const open=D.filter(fits),pick=(open.some(d=>d.role==='D')?open.filter(d=>d.role==='D'):open).sort((a,b)=>Math.abs(spot(a)-o.z)-Math.abs(spot(b)-o.z))[0];if(pick){o.who=pick.n;pick.keys=[...pick.keys,{t:o.at,x,z:spot(pick),line:true}].sort((a,b)=>a.t-b.t);}}
 const setUntil=ch.setup?(ledger.filter(l=>!l.auto).at(ch.pattern==='penalty'||ch.pattern==='freeKick'?0:-1).at+.35):0,holds=u=>{let team=att;for(const l of ledger)if(l.at-(l.lead||.2)<=u+.0&&!l.auto)team=l.actor<11?0:1;const s=segAt(u);if(s.owner!=null)team=s.owner<11?0:1;return team;};let poss=att;
 function shape(a,ball,u){const bx=clamp(ball.x,-50,52),bz=clamp(ball.z,-32,32),S=ch.setup?.[a.own?'attack':'defend'];
  if(ch.setup&&a.hold&&(a.keys[0].t>u||wall.has(a.n)&&u<ledger[0].at+.5))return{...a.hold};
  if(ch.setup&&S&&u<setUntil){const weight=p=>p.role==='F'?(p.own?0:3):p.role==='D'?(p.i===1||p.i===4?(p.own?4:1):.5):p.role==='M'?1:2,rank=(a.own?A:D).filter(p=>!p.keys.length).sort((x,y)=>weight(x)-weight(y)||x.n-y.n).indexOf(a);if(rank>=0&&S[rank]){const p=world(S[rank]),drop=ledger[0].to,q=smooth((u-ledger[0].at-.35)/1.0),d=hyp(drop.x-p.x,drop.z-p.z),m=!ch.wall&&d<14&&p.x>40?Math.min(2.6,d*.42)*q:0,n=norm(drop.x-p.x,drop.z-p.z);return{x:p.x+n.x*m,z:p.z+n.z*m};}}
  if(a.gk){if(a.own)return{x:clamp(-50+ (bx+50)*.24,-50,-22),z:bz*.10};const d=hyp(GOAL-bx,bz),out=ch.keeperOut??clamp(d*.115,1.1,d>45?13:5.2),n=norm(bx-GOAL,bz);return{x:GOAL+n.x*out,z:n.z*out*.95};}
  if(a.own&&poss!==att){const x=.50*a.bx+.62*bx-7;return{x:clamp(Math.min(x,bx-1.5),-50,44),z:clamp(a.bz*.72+bz*.32,-32,32)};}
  if(a.own){const lim=(ctxLine-.55),x=.74*a.bx+.70*bx-3.5,front=['F','W'].includes(a.role);let z=a.bz*(bx>22?.86:1)+bz*.10;let tx=x;if(front&&bx>5)tx=Math.max(tx,Math.min(lim,bx+ (a.role==='F'?11:7)));if(bx>26&&front)z=z*.72;return{x:clamp(Math.min(tx,Math.max(lim,bx-.5)),-50,49.5),z:clamp(z,-32.5,32.5)};}
  let x=-.55*a.bx+.60*bx+10.5;const deep=a.role==='D'?47.6:a.role==='M'?43:34;if(a.role==='D')for(const o of onside?.values()||[])if(o.deep!=null){const w=u<o.at?smooth((u-o.at+2.6)/1.6):1-smooth((u-o.at-.15)/1.1);if(w>0)x=mix(x,Math.max(x,o.deep-(o.who===a.n?0:1.3)),w);}return{x:clamp(x,-24,Math.max(deep,...[...(onside?.values()||[])].filter(o=>o.who===a.n).map(o=>o.deep))),z:clamp(a.bz*-1*.56+bz*.44,-31,31)};}
 let ctxLine=30;const marks=new Map();
 function assign(ball){marks.clear();if(ball.x<14)return;const free=D.filter(d=>d.role!=='F'),threats=A.filter(a=>a.x>ball.x-14&&a.x>20).sort((a,b)=>b.x-a.x);for(const m of threats){let best=null,cost=13;for(const d of free){if([...marks.values()].includes(m))break;if(marks.has(d))continue;const c=hyp(d.x-m.x,d.z-m.z)+(d.role==='D'?0:3);if(c<cost){cost=c;best=d;}}if(best)marks.set(best,m);}}
 const start=ballAt(-PRE);poss=holds(-PRE);for(const a of agents){if(a.off){Object.assign(a,{x:-70,z:62,vx:0,vz:0,heading:0,travel:0,seg:null});continue;}ctxLine=clamp(-.55*-18+.60*start.x+10.5,-10,47);const p=shape(a,start,-PRE);const k=a.keys[0];if(k?.level&&k.t<2.2){const nx=a.keys[1],d=nx?norm(nx.x-k.x,nx.z-k.z):{x:1,z:0},b=Math.min(9,(k.t+PRE-.6)*2.4);p.x=k.x-d.x*b*.8;p.z=k.z-d.z*b*.8;a.hold={x:p.x,z:p.z};}else if(k&&k.t<7){const back=ch.setup&&k.t<1?2.6:(k.t+(ch.setup?.2:PRE*.6))*3.4,g=norm(p.x-k.x,p.z-k.z),d=Math.min(back,hyp(p.x-k.x,p.z-k.z));p.x=k.x+g.x*d;p.z=k.z+g.z*d;if(ch.runup&&k.touch&&a.own&&a.n===ledger[0].actor)Object.assign(p,{x:world(ch.runup).x,z:world(ch.runup).z});a.hold=wall.has(a.n)?{x:k.x,z:k.z}:{x:p.x,z:p.z};if(wall.has(a.n)){p.x=k.x;p.z=k.z;}}Object.assign(a,{x:p.x,z:p.z,vx:0,vz:0,heading:a.own?Math.PI/2:-Math.PI/2,travel:a.n*.37,seg:null});}
 for(let pass=0;pass<30;pass++)for(const a of agents)for(const b of agents)if(a.n<b.n&&!(wall.has(a.n)&&wall.has(b.n))){const d=hyp(a.x-b.x,a.z-b.z);if(d<1.2){const u=d>.01?norm(a.x-b.x,a.z-b.z):{x:1,z:0},m=(1.2-d)/2;a.x+=u.x*m;a.z+=u.z*m;b.x-=u.x*m;b.z-=u.z*m;}}
 const total=length+(ch.after||0),N=Math.round((total+PRE)/STEP)+1,F=new Float32Array(N*22*6);let lastTouch=-1;
 const lead=ledger.map(l=>l.at);
 for(let s=0;s<N;s++){const u=s*STEP-PRE,ball=ballAt(u),soon=ballAt(u+.45),seg=segAt(u),own=seg.owner!=null&&seg.owner<22?agents[seg.owner]:null,touch=lead.filter(v=>v<=u).length;
  if(touch!==lastTouch||s%45===0){assign(ball);lastTouch=touch;}
  poss=holds(u);
  const xs=agents.filter(a=>!a.own&&!a.off).map(a=>a.x).sort((a,b)=>b-a);ctxLine=Math.max(0,mix(ctxLine,xs[1],.2));
  const carrier=own&&own.own?own:null,press=carrier||(!carrier&&seg.to!=null&&agents[seg.to]?.own?agents[seg.to]:null);
  const hunters=press&&poss===att?D.filter(d=>!d.keys.some(k=>k.t>u&&k.t<u+1.4)).sort((a,b)=>hyp(a.x-press.x,a.z-press.z)-hyp(b.x-press.x,b.z-press.z)):[];
  for(const a of agents){if(a.off)continue;let k=a.keys.find(k=>k.t>u-1e-9);const dist=k?hyp(k.x-a.x,k.z-a.z):0,left=k?k.t-u:0,need=k?Math.min(5.5,dist/(k.dive?4.2:4.3)+.5):0,ow=own===a&&seg.kind==='carry'&&seg.far;
   let ax,az,cap=7.9,am=6.2,free=true;
   if(ow){const q=clamp((u+.10-seg.start)/seg.hold),p=seg.path(q),e=seg.path(Math.min(1,q+.03)),d=norm(e.x-p.x,e.z-p.z),v=hyp(e.x-p.x,e.z-p.z)/(.03*seg.hold),b=.50,tx=p.x-(q<1?d.x:0)*b,tz=p.z-(q<1?d.z:0)*b;if(seg.end-u>.30||!k){ax=(tx-a.x)*26+(d.x*v-a.vx)*9;az=(tz-a.z)*26+(d.z*v-a.vz)*9;am=16;cap=8.6;free=false;a.seg=null;}}
   if(free&&k&&(a.seg?.key===k||left<=need||a.keys.some(q=>q.t<=u&&u-q.t<.35)&&left<need*1.25)){/* exact cubic to the next known point */
    if(a.seg?.key!==k){const nx=a.keys[a.keys.indexOf(k)+1],T=Math.max(STEP,left);let vx=0,vz=0;if(nx&&(nx.t-k.t<2.5||k.level)){vx=(nx.x-k.x)/(nx.t-k.t);vz=(nx.z-k.z)/(nx.t-k.t);}const run=k.touch&&!k.lunge?.55:k.dive?.4:k.receive?.45:.35;if(!k.level){vx=vx*.6+(k.x-a.x)/T*run*(nx?.35:1);vz=vz*.6+(k.z-a.z)/T*run*(nx?.35:1);}/* a timed run is already at pace when the ball is played */const sp=hyp(vx,vz),c=Math.min(1,6.8/Math.max(.01,sp));let fit=1,low=99;/* of the ways to arrive, the first that needs no more than a sprint */
     for(const y of[1,.7,.4,.1,-.25]){let top=0;for(let q=.05;q<1;q+=.05){const dp=6*q-6*q*q,dv=3*q*q-4*q+1,dw=3*q*q-2*q;top=Math.max(top,hyp((k.x-a.x)*dp/T+dv*a.vx+dw*vx*c*y,(k.z-a.z)*dp/T+dv*a.vz+dw*vz*c*y));}if(top<low-.05){low=top;fit=y;}if(top<8.6)break;}
     a.seg={key:k,t0:u,T,p:{x:a.x,z:a.z},v:{x:a.vx,z:a.vz},w:{x:vx*c*fit,z:vz*c*fit}};}
    const h=a.seg,q=clamp((u+STEP-h.t0)/h.T),q2=q*q,q3=q2*q,H=(p,v,e,w)=>(2*q3-3*q2+1)*p+(q3-2*q2+q)*h.T*v+(-2*q3+3*q2)*e+(q3-q2)*h.T*w,nx=H(h.p.x,h.v.x,k.x,h.w.x),nz=H(h.p.z,h.v.z,k.z,h.w.z),past=u+STEP-h.t0-h.T;if(past>0){/* V441 the last step ends between two frames: he keeps his pace through the point instead of stopping dead on every touch */a.vx=h.w.x;a.vz=h.w.z;a.x=k.x+h.w.x*past;a.z=k.z+h.w.z*past;}else{a.vx=(nx-a.x)/STEP;a.vz=(nz-a.z)/STEP;a.x=nx;a.z=nz;}free=false;ax=null;
   }else if(free){a.seg=null;let g=shape(a,soon,u),kp=1.5,kd=2.3;
    const settled=ch.setup&&u<setUntil;
    if(!a.gk&&!settled){if(!a.own){const m=marks.get(a),h=hunters.indexOf(a);if(m){const w=clamp((soon.x-14)/16)*.8,n=norm(GOAL+1-m.x,-m.z*.9);g={x:mix(g.x,m.x+n.x*1.15,w),z:mix(g.z,m.z+n.z*1.15,w)};}if(h===0){const n=norm(GOAL-press.x,-press.z);g={x:press.x+n.x*1.45,z:press.z+n.z*1.45};kp=3;kd=3.1;}else if(h===1&&soon.x>5){const n=norm(GOAL-press.x,-press.z);g={x:mix(g.x,press.x+n.x*4.6,.6),z:mix(g.z,press.z+n.z*4.6,.6)};}}
     else if(goalAt==null||u<goalAt){const lane=Math.sin(u*.7+a.n*1.9);g.x+=lane*1.1;g.z+=Math.cos(u*.55+a.n*2.3)*1.4;if(a.x>ctxLine-.4&&soon.x<ctxLine)g.x=Math.min(g.x,ctxLine-1.0);}}
    /* somebody who is needed at a known point later never drifts out of reach of it */
    if(k&&!settled){const r=Math.max(.8,(left-.5)*4.4),d=hyp(g.x-k.x,g.z-k.z);if(d>r)g={x:k.x+(g.x-k.x)*r/d,z:k.z+(g.z-k.z)*r/d};}
    if(a.gk&&!a.own){kp=4;kd=3.6;am=6;cap=5.5;}
    ax=kp*(g.x-a.x)-kd*a.vx;az=kp*(g.z-a.z)-kd*a.vz;
    /* V442: once he is on the grass he only slides to a stop */
    if(a.gk&&!a.own&&goalAt!=null&&u>goalAt){ax=-5*a.vx;az=-5*a.vz;am=9;}
    /* nobody stands in the lane of a pass that is known to arrive */
    if(!a.gk)for(let h=.05;h<1.3;h+=.12){const b=ballAt(u+h),sg=segAt(u+h);if(b.y>2.1||sg.kind!=='flight')continue;const dx=a.x+a.vx*h*.6-b.x,dz=a.z+a.vz*h*.6-b.z,d=hyp(dx,dz);if(d<1.35){const f=(1.35-d)*15/(1+h);const n=d>.02?{x:dx/d,z:dz/d}:{x:0,z:1};ax+=n.x*f;az+=n.z*f;}}
   }
   if(ax!=null&&ch.still){const c=world(ch.spot),dx=a.x-c.x+1,dz=a.z-c.z,d=hyp(dx,dz),near=dz*(Math.sign(c.z||1)>0?-1:1)>0?9.5:4.6;/* nobody stands between the camera and the card */if(d<near){ax+=dx/(d||1)*(near-d)*5;az+=dz/(d||1)*(near-d)*5;}}
   if(ax!=null){for(const b of agents)if(b!==a){const dx=a.x-b.x,dz=a.z-b.z,d=hyp(dx,dz);if(d<1.35&&d>.001){const f=(1.35-d)*22*(ow?.15:1);ax+=dx/d*f;az+=dz/d*f;}}
    const m=hyp(ax,az),c=Math.min(1,am/Math.max(.001,m));a.vx+=ax*c*STEP;a.vz+=az*c*STEP;const v=hyp(a.vx,a.vz),e=Math.min(1,cap/Math.max(.001,v));a.vx*=e;a.vz*=e;a.x+=a.vx*STEP;a.z+=a.vz*STEP;}
  }
  /* bodies never overlap; a scripted touch keeps its place */
  for(let pass=0;pass<2;pass++)for(const a of agents)for(const b of agents)if(a.n<b.n){const dx=a.x-b.x,dz=a.z-b.z,d=hyp(dx,dz);if(d<.72&&d>.001){const give=q=>own===q?0:!q.seg?1:q.keys.some(k=>!k.level&&!k.line&&Math.abs(k.t-u)<.22)?.001:.15/* on the way to a known point he still makes room */,fa=give(a),fb=give(b),sum=fa+fb;if(!sum)continue;const m=(.72-d)/sum;a.x+=dx/d*m*fa;a.z+=dz/d*m*fa;b.x-=dx/d*m*fb;b.z-=dz/d*m*fb;}}
  for(const a of agents){const v=hyp(a.vx,a.vz),o=(s*22+a.n)*6,px=s?F[o-22*6]:a.x,pz=s?F[o-22*6+1]:a.z,moved=hyp(a.x-px,a.z-pz);a.travel+=moved;const look=Math.atan2(ball.x-a.x,ball.z-a.z),face=a.keys.find(k=>k.face!=null&&u>k.t-(k.dive?.42:.60)&&u<k.t+(k.dive?1.3:.16)),run=Math.atan2(a.vx,a.vz);/* V442: running or watching the ball is a decision that lasts: one speed limit for both made players spin there and back within half a second */const away=Math.abs(turn(run,look));if(own===a&&v>1)a.stride=true;else if(v>2.9)a.stride=true;else if(v<1.7)a.stride=false;if(!a.own&&own!==a){if(!a.retreat&&away>2&&v<3.6)a.retreat=true;else if(a.retreat&&(away<1.2||v>4.9))a.retreat=false;}else a.retreat=false;let want=a.stride&&!a.retreat?run:look;if(a.gk&&hyp(ball.x-a.x,ball.z-a.z)<34)want=look;if(face)want=face.face;const rate=(face?face.dive?9.5:7.2:v>2.4?5.4:4.2)*STEP;a.heading+=clamp(turn(a.heading,want),-rate,rate);
   F.set([a.x,a.z,a.heading,a.travel,v,0],o);}
 }
 {const W=[];let sum=0;for(let i=-9;i<=9;i++){const w=Math.exp(-i*i/(2*4.2*4.2));W.push(w);sum+=w;}const src=F.slice();for(let n=0;n<22;n++){let tr=src[n*6+3];for(let s=0;s<N;s++){let x=0,z=0;for(let i=-9;i<=9;i++){const j=clamp(s+i,0,N-1),o=(j*22+n)*6;x+=src[o]*W[i+9];z+=src[o+1]*W[i+9];}const o=(s*22+n)*6;F[o]=x/sum;F[o+1]=z/sum;if(s)tr+=hyp(F[o]-F[o-132],F[o+1]-F[o-131]);F[o+3]=tr;}}}
 /* V442: a pass or a shot that is known to go by never goes through somebody. Whoever would stand in its way makes one smooth side-step
    around the moment it passes; the known touches, blocks and saves keep their places. */
 for(let round=0;round<2;round++)for(const g of segs){if(g.kind!=='flight')continue;const i0=Math.max(0,Math.ceil((g.start+.04+PRE)/STEP)),i1=Math.min(N-1,Math.floor((Math.min(g.end,total)-.05+PRE)/STEP));
  for(let n=0;n<22;n++){if(n===g.to||n===g.from||agents[n].off||agents[n].gk||wall.has(n))continue;let worst=null;for(let i=i0;i<=i1;i++){const b=ballAt(i*STEP-PRE);if(b.y>1.95)continue;const o=(i*22+n)*6,dx=F[o]-b.x,dz=F[o+1]-b.z,d=hyp(dx,dz);if(d<.86&&(!worst||d<worst.d))worst={i,d,dx,dz};}
   if(!worst)continue;const at=worst.i*STEP-PRE,busy=[...(agents[n].keys||[]).filter(k=>!k.line&&!k.level).map(k=>k.t),...kicks.filter(k=>k.id===n).map(k=>k.at),...heads.filter(k=>k.id===n).map(k=>k.at),...marksAt.filter(k=>k.id===n).map(k=>k.at)],room=Math.min(.75,...busy.map(t=>Math.abs(t-at)-.06));if(room<.24)continue;
   const p=ballAt(at-.03),q=ballAt(at+.03),l=norm(q.x-p.x,q.z-p.z),side=worst.dx*-l.z+worst.dz*l.x>=0?1:-1,push=Math.min(.86,.90-worst.d),H=Math.ceil(room/STEP);
   for(let e=-H;e<=H;e++){const i=worst.i+e;if(i<0||i>=N)continue;const w=smooth(1-Math.abs(e)/H),o=(i*22+n)*6;F[o]+=-l.z*side*push*w;F[o+1]+=l.x*side*push*w;}
   let tr=F[n*6+3];for(let i=1;i<N;i++){const o=(i*22+n)*6;tr+=hyp(F[o]-F[o-132],F[o+1]-F[o-131]);F[o+3]=tr;}}}
 /* V442: shoulders start and stop turning softly; the direction at a touch stays the one the ball needs */
 for(let n=0;n<22;n++){if(agents[n].off)continue;const h=new Float32Array(N);h[0]=F[n*6+2];for(let i=1;i<N;i++)h[i]=h[i-1]+turn(h[i-1],F[(i*22+n)*6+2]);const R=Math.round(.20/STEP),sg=.085/STEP;for(let i=0;i<N;i++){let x=0,w=0;for(let e=-R;e<=R;e++){const g=Math.exp(-e*e/(2*sg*sg));x+=h[clamp(i+e,0,N-1)]*g;w+=g;}F[(i*22+n)*6+2]=x/w;}}
 const at60=(u,n,out={})=>{const f=clamp((u+PRE)/STEP,0,N-1.001),i=Math.floor(f),m=f-i,a=(i*22+n)*6,b=a+22*6;out.x=mix(F[a],F[b],m);out.z=mix(F[a+1],F[b+1],m);out.heading=F[a+2]+turn(F[a+2],F[b+2])*m;out.travel=mix(F[a+3],F[b+3],m);const j=Math.max(1,Math.min(N-2,i)),c=(j*22+n)*6;out.vx=(F[c+22*6]-F[c-22*6])/(2*STEP);out.vz=(F[c+22*6+1]-F[c-22*6+1])/(2*STEP);out.speed=hyp(out.vx,out.vz);return out;};
 return{keysOf:n=>keys.get(n),ch,att,def,length,total,wall,segs,ledger,kicks,heads,keeper,blocks:marksAt,shotAt:shotAt??length*.7,impactAt:impactAt??length,goalAt,outcome,ballAt,segAt,at:at60,frames:F,N};
}

/* ---------- film ---------- */

/* One smooth broadcast camera per chapter. It stays on the same touchline,
   swings behind the attack as the shot nears and is solved ahead of time, so
   every frame rate and every seek shows the same picture. */
function cameraTrack(run,dir,live,aspect){
 if(run.ch.still){const p=world(run.ch.spot),side=Math.sign(p.z||1)>0?-1:1,far=aspect<.95?1:.78;return u=>{const q=smooth(u/live),d=mix(11.5,8.6,q)*far;return{position:{x:(p.x-1.0-d*.42)*dir,y:mix(2.9,2.3,q),z:(p.z+side*d*.9)*dir},aim:{x:(p.x-1.0)*dir,y:1.35,z:p.z*dir},fov:aspect<.95?36:30};};}
 const F=15,N=Math.ceil(live*F)+2,side=dir,shot=run.shotAt,imp=run.impactAt??shot+.6,away=!['goal','wide','save'].includes(run.outcome)||run.ledger.some(l=>l.at>imp+.02);
 const base=aspect<.95?40:33,raw=[],corner=run.corner;
 const need=u=>{const t=clamp(u,0,run.length),b=run.ballAt(t),q=run.ballAt(Math.min(run.length,t+.45)),out=[[b.x,b.y,b.z],[q.x,q.y,q.z]];const g=smooth((u-shot+1.25)/1.0)*(away?1-smooth((u-imp-.45)/.9):1),gw=corner?smooth((u-run.ledger[0].at+.25)/1.0)*(1-smooth((u-imp-.45)/.9)):g;
  for(const l of run.ledger){if(l.auto)continue;const w=smooth((u-l.at+1.15)/.7)*(1-smooth((u-l.at-.35)/.6));if(w>0){const p=run.at(t,l.actor);out.push([mix(b.x,p.x,w),1.9*w+b.y*(1-w),mix(b.z,p.z,w)]);}}
  for(const z of[-3.9,3.9]){out.push([mix(b.x,GOAL,gw),mix(b.y,2.7,gw),mix(b.z,z,gw)]);out.push([mix(b.x,GOAL+1.6,gw),mix(b.y,0,gw),mix(b.z,z,gw)]);}
  return{b,out};};
 for(let i=0;i<N;i++){const u=i/F,{b,out}=need(u),xs=out.map(p=>p[0]),zs=out.map(p=>p[2]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
  const h=norm(b.x-GOAL,b.z),m=corner?.34:clamp(h.z*side,.30,.96),k=corner?1:smooth((u-shot+3.1)/2.8),v=norm(mix(-.26,-Math.sqrt(1-m*m),k),side*mix(.966,m,k));raw.push([cx,cz,v.x,v.z,mix(.60,.44,k)]);}
 const blur=(a,sig)=>{const r=Math.ceil(sig*F*2.6);return a.map((v,i)=>{const o=v.map(()=>0);let W=0;for(let j=-r;j<=r;j++){const w=Math.exp(-.5*(j/(sig*F))**2),q=a[clamp(i+j,0,a.length-1)];W+=w;for(let c=0;c<o.length;c++)o[c]+=q[c]*w;}return o.map(x=>x/W);});};
 const soft=blur(raw,.55),fit=(aim,ax,pts,tan)=>{/* smallest distance that keeps every point inside the safe picture */
  const L=Math.hypot(...ax),A=ax.map(x=>x/L),R0=norm(A[2],-A[0]),rt=[R0.x,0,R0.z],up=[A[1]*rt[2],A[2]*rt[0]-A[0]*rt[2],-A[1]*rt[0]].map((v,i)=>i===1?A[2]*rt[0]-A[0]*rt[2]:i===0?A[1]*rt[2]-A[2]*rt[1]:A[0]*rt[1]-A[1]*rt[0]);let D=0;
  for(const p of pts){const r=[p[0]-aim[0],p[1]-aim[1],p[2]-aim[2]],d=r[0]*A[0]+r[1]*A[1]+r[2]*A[2],x=r[0]*rt[0]+r[2]*rt[2],y=r[0]*up[0]+r[1]*up[1]+r[2]*up[2];D=Math.max(D,d+Math.abs(x)/(tan*aspect*.80),d+(y>0?y/(tan*.56):-y/(tan*.42)));}return D;};
 const tan=Math.tan(base*Math.PI/360),dist=soft.map((v,i)=>{const {out}=need(i/F);return[Math.max(corner?25:24,fit([v[0],.8,v[1]],[v[2],v[4],v[3]],out,tan))];}),wide=dist.map((_,i)=>[Math.max(...dist.slice(Math.max(0,i-4),i+5).map(x=>x[0]))]),D=blur(wide,.40);
 const pose=soft.map((v,i)=>{const L=Math.hypot(v[2],v[4],v[3]),d=D[i][0],lim=corner?37.5:43;let p=[v[0]+v[2]/L*d,.8+v[4]/L*d,v[1]+v[3]/L*d];p=[clamp(p[0],-57.5,57.5),clamp(p[1],4.2,21),clamp(p[2],-lim,lim)];const a=[p[0]-v[0],p[1]-.8,p[2]-v[1]],have=Math.hypot(...a);let f=base;for(let k=0;k<14&&fit([v[0],.8,v[1]],a,need(i/F).out,Math.tan(f*Math.PI/360))>have;k++)f+=2;return[...p,v[0],v[1],Math.min(f,68)];});
 const last=blur(pose,.40);return u=>{const x=clamp(u*F,0,last.length-1.001),i=Math.floor(x),k=x-i,a=last[i],b=last[i+1]||a,m=a.map((v,j)=>mix(v,b[j],k));return{position:{x:m[0]*dir,y:m[1],z:m[2]*dir},aim:{x:m[3]*dir,y:.8,z:m[4]*dir},fov:m[5]};};
}
function create(base,film){
 const lineups=film.lineups||base.lineups,fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
 const tmpl=base.sample(base.chances[0].start+1),clean=p=>{const q={...p};for(const k of['carryBalance','headerAge','setLoad','gaitSteps','turnRate','accel','vx','vz','decision','pressing','pressWeight','askPass','askPassWeight','organize','organizeWeight','celebrationStage','step','stroll','hug','groupKind','groupSeat','groupNear','manner','endFrom'])delete q[k];return q;};
 const people=team=>[...lineups[team].players,...(lineups[team].bench||[])];
 const find=(team,name)=>{const all=people(team);if(String(name)[0]==='#')return all.find(p=>String(p.ref)===String(name).slice(1));const n=fold(name);return all.find(p=>fold(p.name)===n)||all.find(p=>fold(p.name).endsWith(n))||all.find(p=>fold(p.name).includes(n));};
 /* who is on the pitch at each minute */
 function on(minute){return[0,1].map(team=>{const xi=lineups[team].players.map(p=>({...p}));for(const s of film.subs||[])if(s.team===team&&s.at<=minute){const out=find(team,s.out),inn=find(team,s.in),i=xi.findIndex(p=>p.id===out?.id);if(i>=0&&inn)xi[i]={...inn,slot:lineups[team].players[i].slot,shapeOf:xi[i].shapeOf||xi[i].name};}return xi;});}
 const chapters=[],events=[];let clock=film.intro||0;const score=(film.score||[0,0]).slice();
 for(const ch of film.chapters){const xi=ch.xi?ch.xi.map((refs,team)=>refs.map((ref,i)=>{const from=lineups[team].players[i],p=find(team,'#'+ref);return{...p,slot:from.slot,average:from.average};})):on(ch.minute+(ch.added||0)*.01),off=[0,1].map(t=>(ch.off?.[t]||[]).map(ref=>xi[t].findIndex(p=>p.ref===ref)).filter(i=>i>=0)),ctx={slot:(team,name)=>{if(name==='0')return 0;const p=find(team,name);return xi[team].findIndex(q=>q.id===p?.id);},shape:[0,1].map(t=>xi[t].map(p=>film.shape(t,p.shapeOf||p.name,p))),role:(t,i)=>film.role(t,xi[t][i].shapeOf||xi[t][i].name,xi[t][i]),off},gone=off.flatMap((l,t)=>l.map(i=>i+t*11));
  const run=compile({...ch,after:0},ctx),dir=(ch.team===0?1:-1)*(ch.half%2===0?-1:1),scorer=run.goalAt!=null?ctx.slot(ch.scorerTeam??ch.team,ch.scorer)+11*(ch.scorerTeam??ch.team):null;
  const item={run,dir,xi,gone,start:clock,minute:ch.minute,index:chapters.length,scoreBefore:score.slice(),scorer};
  let live=run.length;
  if(run.goalAt!=null){live=run.goalAt+.75;item.celebrateAt=live;const ps=Array.from({length:22},(_,n)=>({id:n,team:n<11?0:1,keeper:n%11===0,...run.at(live,n)}));
   const team=ch.beneficiary??ch.team,plan=Celebration.plan(base.seed||7,ch.celebrate??chapters.length+3);item.celebration=Celebration.create({dismissed:gone,rates:{run:RUSH,solo:1,join:RUSH},players:ps.map(p=>({...p,vx:p.vx/LIVE,vz:p.vz/LIVE,speed:p.speed/LIVE})),team,dir,flank:1,venue:base.venue,variant:plan.variant,holdSeconds:3,soloSeconds:3.4,scorerId:ch.ownGoal?ps.filter(p=>p.team===team&&!p.keeper&&!gone.includes(p.id)).sort((a,b)=>hyp(a.x-GOAL,a.z)-hyp(b.x-GOAL,b.z))[0].id:scorer});item.plan=plan;item.celebTeam=team;item.eve=ps;item.runShow=item.celebration.soloStart/RUSH;item.soloShow=(ch.runShow??1.5)+(ch.solo??2.5)-item.runShow;/* the same four seconds, the run at the pace of people */live+=item.runShow+item.soloShow;}
  run.corner=!!ch.setup&&!['penalty','freeKick'].includes(ch.pattern);item.cams=new Map();item.camera=aspect=>{const k=aspect.toFixed(3);if(!item.cams.has(k))item.cams.set(k,cameraTrack(run,dir,live,aspect));return item.cams.get(k);};
  item.duration=live;item.end=clock+live;item.goalTime=run.goalAt!=null?clock+run.goalAt:null;
  item.chance={...tmpl.chance,type:ch.pattern==='penalty'?'penalty':ch.pattern==='freeKick'?'freeKick':ch.setup?'corner':'open',minute:ch.minute,team:ch.team,pattern:ch.pattern||'open',result:run.outcome==='goal'?'goal':run.outcome==='wide'?'wide':run.outcome==='save'?'save':'block',target:0,xg:ch.xg||0,review:null,reason:null,flank:1,finisher:ctx.slot(ch.team,ch.focus||ch.touches.findLast(t=>t.shot)?.a.replace(/^A:/,'')||'0'),start:clock,celebrationStart:item.celebrateAt??run.length,replayStart:1e6,replayDuration:0,length:live,ending:run.outcome==='goal'?'goal':'save',goalImpact:SHOT+(run.goalAt??run.impactAt)-run.shotAt,physicalShot:{result:run.outcome,netContactAt:run.goalAt!=null?run.goalAt-run.shotAt+.06:null,netPoint:run.goalAt!=null?{y:run.ballAt(run.goalAt+.04).y,z:run.ballAt(run.goalAt+.04).z}:null},resolution:null,pullIncident:null,penaltyIncident:null,offsideSnapshot:null,ruleReplay:null,penaltyContact:null,followUpGoal:false,decisionPlan:[],lineups:xi.map((players,t)=>({...lineups[t],players})),keeperRush:null,cardAt:null,blocked:false,tactics:tmpl.chance.tactics};
  if(run.outcome==='wide'){const b=run.ballAt(run.impactAt);item.chance.target=b.z;}
  const E=(type,at,o={})=>events.push({type,at:clock+at,videoAt:clock+at,minute:ch.minute,team:ch.team,chapter:item.index,...o}),who=n=>{const p=xi[n<11?0:1][n%11];return{actor:n%11,playerId:p.id,playerName:p.name,number:p.number};};
  for(const l of run.ledger){if(l.kind==='shot'||l.kind==='header'&&(l.end!=='receive'))E('shot',l.at,{...who(l.actor),xg:0});}
  if(ch.pattern==='corner')E('corner',.02,{});else if(ch.pattern==='penalty')E('penalty',Math.max(.05,run.shotAt-1.75),{});else if(ch.pattern==='freeKick')E('freeKick',Math.max(.05,run.shotAt-1.2),{});
  if(ch.still){item.booked=ctx.slot(ch.team,ch.focus)+ch.team*11;E('red',CARD,{...who(item.booked),actor:item.booked,secondYellow:!!ch.secondYellow});}
  if(run.goalAt!=null){const team=ch.beneficiary??ch.team;score[team]++;E('goal',run.goalAt,{team,...who(scorer),ownGoal:!!ch.ownGoal,cheerEnd:clock+live/* the sounds of the goal end with its scene */,...(ch.label?{timeLabel:ch.label}:{})});}
  if(run.outcome==='line')events.push({type:'cue',audioKey:'miss',audioGain:.16,at:clock+run.impactAt+.1,elapsed:clock+run.impactAt+.1,videoAt:clock+run.impactAt+.1,minute:ch.minute,team:ch.team});
  for(const l of run.ledger)if(l.end==='post')E('post',run.segs.find(s=>s.kind==='flight'&&s.start===l.at).end,{});
  if(run.goalAt==null&&!ch.still&&run.outcome!=='post')E(run.outcome==='wide'?'wide':run.outcome==='save'?'save':'block',run.impactAt,{});
  item.score=score.slice();chapters.push(item);clock=item.end;
  if(ch.halfAfter){const b={kind:'half',start:clock,length:ch.halfAfter,index:chapters.length-1};item.break=b;events.push({type:'half',at:clock+End.WHISTLE_AT,videoAt:clock+End.WHISTLE_AT,minute:45});clock+=ch.halfAfter;}
 }
 const last=chapters.at(-1),fullStart=clock,fullLen=film.full||5;events.push({type:'fulltime',at:fullStart+End.WHISTLE_AT,videoAt:fullStart+End.WHISTLE_AT,minute:90});last.break={kind:'full',start:fullStart,length:fullLen,index:last.index};const duration=fullStart+fullLen;
 for(const n of film.notes||[]){const c=n.end?last.break:n.index!=null?chapters[n.index]:chapters.find(c=>c.minute===n.chapter),at=(c?.start??0)+(n.dt||0);events.push({...n,type:'note',at,videoAt:at});}
 events.unshift({type:'kickoff',at:.15,videoAt:.15,minute:0,half:1});const second=chapters.find(c=>c.run.ch.half===2);if(second)events.push({type:'kickoff',at:Math.max(0,second.start-.35),videoAt:Math.max(0,second.start-.35),minute:46,half:2});
 events.sort((a,b)=>a.at-b.at);
 const face=(dir,h)=>h+(dir<0?Math.PI:0),flip=(dir,p)=>p&&{...p,x:p.x*dir,z:p.z*dir};
 const idle={finish:'driven',saveStyle:'fullStretch',saveHeight:.65,kickAim:null,energy:1,kicking:false,kickPhase:1,strikePoint:null,receiving:false,receivePoint:null,headingBall:false,jump:0,dive:0,diveSide:1,keeperSet:false,saveReach:0,keeperGrounded:false,keeperSaveAt:null,keeperContactPoint:null,tackle:0,fall:0,fallAge:0,push:0,blocking:0,blockHeight:0,celebrate:false,celebrationTime:0,goalScorer:false,disappointed:false,missed:0,wallSet:false,wallJump:0,aerialContest:0,askPass:false,organize:false,backpedal:false,bodyLean:0,scan:0,y:0,dismissed:false,handThrow:undefined,holdBall:undefined,keeperGather:null};
 const refs=chapters.map(refTrack);
 function refTrack(c){if(c.run.ch.still){const p=c.run.at(0,c.booked),x=(p.x-2.05)*c.dir,z=(p.z+.35)*c.dir;return Array.from({length:Math.ceil(c.duration*30)+2},()=>({x,z,vx:0,vz:0,travel:0,speed:0,heading:Math.atan2(p.x*c.dir-x,p.z*c.dir-z),line:c.dir*30,lv:0,lt:0}));}/* referee trails play on the diagonal, assistants hold the offside line */const n=Math.ceil(c.duration*30)+2,out=[];let r=null,l=null;for(let i=-60;i<n;i++){const u=i/30,b=c.run.ballAt(u),bx=b.x*c.dir,bz=b.z*c.dir,xs=[];for(let k=0;k<11;k++)if(!c.gone.includes((1-c.run.att)*11+k))xs.push(c.run.at(Math.min(u,c.run.total),(1-c.run.att)*11+k).x);xs.sort((a,b)=>b-a);const line=xs[1]*c.dir,gx=bx-c.dir*(b.x>30?13:9),gz=clamp(bz*.55+c.dir*6.5*(bz>0?-1:1),-24,24);if(!r){r={x:gx,z:gz,vx:0,vz:0,travel:0,heading:0};l={x:line,v:0,travel:0};}
   const ax=1.9*(gx-r.x)-2.4*r.vx,az=1.9*(gz-r.z)-2.4*r.vz,m=Math.min(1,5/Math.max(.01,hyp(ax,az)));r.vx+=ax*m/30;r.vz+=az*m/30;const sp=hyp(r.vx,r.vz),e=Math.min(1,6.6/Math.max(.01,sp));r.vx*=e;r.vz*=e;r.x+=r.vx/30;r.z+=r.vz/30;r.travel+=sp*e/30;const want=sp>2.2?Math.atan2(r.vx,r.vz):Math.atan2(bx-r.x,bz-r.z);r.heading+=clamp(turn(r.heading,want),-.2,.2);l.v+=clamp(3*(line-l.x)-3*l.v,-6,6)/30;l.v=clamp(l.v,-7,7);l.x+=l.v/30;l.travel+=Math.abs(l.v)/30;if(i>=0)out.push({...r,speed:sp*e,line:l.x,lv:Math.abs(l.v),lt:l.travel});}return stepAside(c,out);}
 /* everybody after a goal, v seconds of film after the start of the celebration, in the frame of the attack */
 function party(c,v){const x=c.celebration,group=u=>x.sample(u<c.runShow?Math.max(0,u)*RUSH:x.soloStart+(u-c.runShow)),now=group(v),rest=(c.rest??=End.aftermath(c.eve.map(p=>({...p,dismissed:c.gone.includes(p.id)})),{team:c.celebTeam,seed:(base.seed||7)+c.index*31,rate:1,runners:new Set(x.ids),length:c.runShow+c.soloShow+.5,group,target:{x:x.target.x*c.dir,z:x.target.z*c.dir}}))(v);return{age:v<c.runShow?v*RUSH:x.soloStart+(v-c.runShow),group:now,rest,all:[...now,...rest]};}
 /* the referee never runs through a player: each crossing gets one smooth side-step, then steps and heading follow the new path */
 function stepAside(c,out){const n=out.length,NEAR=1.45,ox=new Float32Array(n),oz=new Float32Array(n),P=out.map((_,i)=>{const t=i/30,joy=c.celebration&&t>=c.celebrateAt,u=Math.min(joy?c.celebrateAt:t,c.run.total),row=[];for(let k=0;k<22;k++){const q=c.run.at(u,k);row.push(q.x*c.dir,q.z*c.dir);}if(joy){for(const q of party(c,t-c.celebrateAt).all){row[q.id*2]=q.x*c.dir;row[q.id*2+1]=q.z*c.dir;}}return row;});
  const gap=(i,k)=>hyp(out[i].x+ox[i]-P[i][k*2],out[i].z+oz[i]-P[i][k*2+1]);let moved=false;
  for(let pass=0;pass<14;pass++){let worst=null;for(let i=0;i<n;i++)for(let k=0;k<22;k++){const d=gap(i,k);if(d<NEAR-.12&&(!worst||d<worst.d))worst={i,k,d};}if(!worst)break;
   let a=worst.i,b=worst.i;while(a>0&&gap(a-1,worst.k)<NEAR)a--;while(b<n-1&&gap(b+1,worst.k)<NEAR)b++;
   const A=Math.max(0,a-27),B=Math.min(n-1,b+27),w=i=>i<a?smooth((i-a+27)/27):i>b?smooth((b+27-i)/27):1;let best=null;
   for(let q=0;q<16;q++)for(const m of[.6,1,1.4,1.9,2.4,3]){const dx=Math.cos(q*Math.PI/8)*m,dz=Math.sin(q*Math.PI/8)*m;let cost=m*.35;for(let i=A;i<=B&&(!best||cost<best.cost);i+=2){const f=w(i),x=out[i].x+ox[i]+dx*f,z=out[i].z+oz[i]+dz*f;for(let k=0;k<22;k++){const d=hyp(x-P[i][k*2],z-P[i][k*2+1]);if(d<NEAR)cost+=(NEAR-d)*(NEAR-d)*4;}}if(!best||cost<best.cost)best={cost,dx,dz};}
   for(let i=A;i<=B;i++){const f=w(i);ox[i]+=best.dx*f;oz[i]+=best.dz*f;}moved=true;}
  const nearest=()=>{let d=9;for(let i=0;i<n;i++)for(let k=0;k<22;k++)d=Math.min(d,gap(i,k));return d;};
  /* a crowd can leave no single side-step that works: then the whole route is planned on a grid around the wanted one */
  if(nearest()<1.0){const H=5,W=2*H+1,Z=.8,every=6,K=Math.ceil(n/every)+1,at=j=>Math.min(n-1,j*every),cost=[],from=[];
   for(let j=0;j<K;j++){const i=at(j),row=new Float64Array(W*W),back=new Int32Array(W*W);for(let q=0;q<W*W;q++){const dx=(q%W-H)*Z,dz=(Math.floor(q/W)-H)*Z;let here=.05*(dx*dx+dz*dz);for(const e of[Math.max(0,i-3),i,Math.min(n-1,i+3)])for(let k=0;k<22;k++){const d=hyp(out[e].x+dx-P[e][k*2],out[e].z+dz-P[e][k*2+1]);if(d<1.7)here+=(1.7-d)*(1.7-d)*14;}
     let best=j?1e9:0;if(j)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const x=q%W+a,z=Math.floor(q/W)+b;if(x<0||z<0||x>=W||z>=W)continue;const v=cost[j-1][z*W+x]+.45*(a*a+b*b);if(v<best){best=v;back[q]=z*W+x;}}row[q]=best+here;}
    cost.push(row);from.push(back);}
   let q=cost[K-1].indexOf(Math.min(...cost[K-1]));const route=[];for(let j=K-1;j>=0;j--){route[j]=[(q%W-H)*Z,(Math.floor(q/W)-H)*Z];q=from[j][q];}
   const raw=out.map((_,i)=>{const f=Math.min(K-1.001,i/every),j=Math.floor(f),m=f-j;return[mix(route[j][0],route[j+1][0],m),mix(route[j][1],route[j+1][1],m)];});
   for(let i=0;i<n;i++){let x=0,z=0,w=0;for(let e=-9;e<=9;e++){const v=raw[clamp(i+e,0,n-1)],g=Math.exp(-e*e/40);x+=v[0]*g;z+=v[1]*g;w+=g;}ox[i]=x/w;oz[i]=z/w;}moved=true;}
  c.refereeGap=nearest();
  if(!moved)return out;for(let i=0;i<n;i++){out[i].x+=ox[i];out[i].z+=oz[i];}let h=out[0].heading,tr=out[0].travel;for(let i=0;i<n;i++){const o=out[i],p=out[Math.max(0,i-1)],q=out[Math.min(n-1,i+1)],s=30/Math.max(1,Math.min(n-1,i+1)-Math.max(0,i-1)),b=c.run.ballAt(i/30);o.vx=(q.x-p.x)*s;o.vz=(q.z-p.z)*s;o.speed=hyp(o.vx,o.vz);tr+=o.speed/30;o.travel=tr;h+=clamp(turn(h,o.speed>2.2?Math.atan2(o.vx,o.vz):Math.atan2(b.x*c.dir-o.x,b.z*c.dir-o.z)),-.2,.2);o.heading=h;}return out;}
 function officials(c,u){const f=refs[c.index],i=clamp(Math.round(u*30),0,f.length-1),r=f[i],near=c.dir>0?1:2;return tmpl.officials.map((o,k)=>{if(k===0)return{...o,x:r.x,z:r.z,heading:r.heading,speed:r.speed,travel:r.travel,gait:r.travel*2*Math.PI/2.15,pose:c.run.ch.still&&u>CARD-.35&&u<CARD+2.6?(c.run.ch.secondYellow&&u<CARD+.55?'yellow':'red'):'run',cardHigh:c.run.ch.still,vx:r.vx,vz:r.vz};if(k===1||k===2){const active=k===near,x=active?clamp(r.line,-52,52):(k===1?18:-18),z=o.z;return{...o,x,z,speed:active?r.lv:0,travel:active?r.lt:0,gait:active?r.lt*2*Math.PI/2.15:0,heading:z>0?Math.PI:0,pose:'assistant'};}return{...o};});}
 function pose(c,u,n){const run=c.run,dir=c.dir,p=run.at(u,n),info=c.xi[n<11?0:1][n%11],phys=SHOT-run.shotAt,out={...clean(tmpl.players[n]),...idle,id:n,team:n<11?0:1,keeper:n%11===0,playerId:info.id,playerName:info.name,shirtName:info.shirtName||info.jerseyName||info.nameOnShirt,playingName:info.playingName,number:info.number??null,appearance:info.appearance||null,physical:info.physical||null,role:info.slot?.role,isCaptain:!!info.isCaptain,x:p.x*dir,z:p.z*dir,vx:p.vx*dir,vz:p.vz*dir,heading:face(dir,p.heading),speed:p.speed,travel:p.travel,gait:p.travel*2*Math.PI/2.15,moving:p.speed>.25};if(c.gone.includes(n)){out.dismissed=true;return out;}if(run.wall.has(n)&&u<run.shotAt+.75){out.wallSet=true;out.wallJump=.34*Math.max(0,Math.sin(clamp((u-run.shotAt-.05)/.6)*Math.PI));}
  const ball=run.ballAt(u),look=turn(p.heading,Math.atan2(ball.x-p.x,ball.z-p.z));out.lookAngle=clamp(look,-.65,.65);out.backpedal=p.speed>.5&&Math.sin(p.heading)*p.vx+Math.cos(p.heading)*p.vz<-.4;out.bodyLean=clamp(p.speed/6)*Math.sin(turn(p.heading,Math.atan2(p.vx,p.vz)))*.15;
  const kick=run.kicks.find(k=>k.id===n&&u>k.at-.22&&u<k.at+.30);if(kick&&!kick.hands){out.kicking=true;out.kickPhase=clamp((u-kick.at+.22)/.52);out.kickFoot=kick.foot;out.strikePoint=flip(dir,kick.point);out.strikeExact=true;out.strikeStyle=kick.style;}
  const hand=run.kicks.find(k=>k.id===n&&k.hands&&u>k.at-.62&&u<k.at+.5);if(hand)out.handThrow=(u-hand.at)/.5;
  const seg=run.segAt(u);if(seg.kind==='hands'&&seg.owner===n)out.keeperHands=true;
  const head=run.heads.find(k=>k.id===n&&u>k.at-.34&&u<k.at+.30);if(head){const a=u-head.at;out.headingBall=a>-.22;out.headingContact=head.at+phys;out.headingAge=a;out.jump=Math.max(0,Math.sin((a+.30)/.6*Math.PI))*clamp(head.point.y-1.62,.05,.55);out.y=0;}
  const rec=run.segs.find(s=>s.kind==='flight'&&s.to===n&&Math.abs(u-s.end)<.16);if(rec&&!out.kicking&&!out.headingBall&&!out.keeper){const b=run.ballAt(rec.end);if(b.y<.6){out.receiving=true;out.receiveContact=rec.end+phys;out.receivePoint=flip(dir,b);out.receiveFoot='right';}}
  const bl=run.blocks.find(k=>k.id===n&&Math.abs(u-k.at)<.42);if(bl&&bl.kind==='block'){out.blocking=1-smooth((Math.abs(u-bl.at)-.10)/.30);out.blockHeight=bl.y;}if(bl&&bl.kind==='slide')out.tackle=(1-smooth((Math.abs(u-bl.at)-.12)/.3))*.9;
  if(out.keeper){const g=run.keeper.filter(k=>k.id===n).sort((a,b)=>Math.abs(a.at-u)-Math.abs(b.at-u))[0];const shotNear=run.shotAt-u;if(n===run.def*11&&shotNear<.7&&shotNear>-.18)out.keeperSet=true;
   if(g&&g.kind!=='gather'){const a=u-g.at,flat=Math.abs(g.point.z-run.at(g.at,n).z);out.keeperSaveAt=g.at+phys;out.keeperContactPoint=flip(dir,g.point);out.saveHeight=g.point.y;const low=g.point.y<.55;out.saveStyle=g.kind==='hold'&&flat<.8?(low?'smother':'collapse'):low?'reflex':'fullStretch';if(a>-.45&&a<1.5&&(g.kind==='beaten'||flat>.55)){out.dive=smooth((a+.34)/.34)*(1-smooth((a-.75)/.7));out.diveSide=g.side*(1);out.keeperGrounded=a>.05;}out.saveReach=g.kind==='hold'?(a>-.36?1:0)*clamp((a+.36)/.36):clamp(1-Math.abs(a)/.36);out.keeperSet=a<-.35&&a>-.9;}
   if(g&&g.kind==='gather'){const a=u-g.at;out.keeperGather={prepare:smooth((a+.35)/.3)*(1-smooth((a-.75)/.35)),lift:smooth((a-.05)/.55),height:g.point.y};}
  }
  return out;}
 const stats=film.stats,STRIP=['possession','shots','on','xg','corners'],HALF=['possession','shots','on','xg','passes','corners','fouls','yellow','red'],FULL=['possession','shots','on','xg','passes','completedPasses','accuracy','corners','saves','fouls','yellow','red'];
 /* short labels under the clock: only what the source or the script states */
 function noticeAt(c,u,br,scored,state){const ch=c.run.ch;if(br)return undefined;if(scored){if(!ch.ownGoal)return undefined;const g=events.find(e=>e.type==='goal'&&e.chapter===c.index);return{text:'KENDİ KALESİNE · '+g.playerName,en:'OWN GOAL · '+g.playerName,tone:'result'};}for(const n of ch.notices||[]){const at=(n.touch!=null?c.run.ledger[n.touch].at:0)+(n.dt||0);if(u>=at&&u<at+(n.length||1.6))return{text:n.text,en:n.en,tone:n.tone||'result'};}return null;}
 function sample(time){const t=clamp(time,0,duration-1e-4),c=chapters.find(c=>t<(c.break?c.break.start+c.break.length:c.end))||last,run=c.run,dir=c.dir,ch=run.ch;let local=t-c.start;const br=c.break&&t>=c.break.start?c.break:null,intro=t<(film.intro||0);if(intro)local=0;const u=clamp(br?run.length:local,0,run.length),past=events.filter(e=>e.at<=t&&e.type!=='note'),phys=SHOT+local-run.shotAt;
  const scored=c.goalTime!=null&&t>=c.goalTime,score=(scored?c.score:c.scoreBefore).slice();
  let players=Array.from({length:22},(_,n)=>pose(c,u,n)),ball=run.ballAt(u),seg=run.segAt(u);const e=.02,b0=run.ballAt(u-e),b1=run.ballAt(Math.min(run.length,u+e)),vel={x:(b1.x-b0.x)/(2*e)*dir,y:(b1.y-b0.y)/(2*e),z:(b1.z-b0.z)/(2*e)*dir};
  if(seg.kind==='hands'){/* a held ball sits in the gloves until the throwing arm goes back */const k=run.at(u,seg.owner),q=smooth((u-seg.start)/.22)*(1-smooth((u-(seg.end-.62))/.22)),r=.36;ball={x:mix(ball.x,k.x+Math.sin(k.heading)*r,q),y:mix(ball.y,1.16,q),z:mix(ball.z,k.z+Math.cos(k.heading)*r,q)};}
  const owner=seg.owner??null;let b={x:ball.x*dir,y:ball.y,z:ball.z*dir};
  /* a clock that really runs: the source gives the second of the incident */
  const ref=ch.clock??ch.minute*60+30,mark=run.goalAt??run.shotAt,secs=ref+(Math.min(local,run.length)-mark),mm=Math.floor(secs/60),limit=[45,90,105,120][ch.half-1]||90,/* no second in the source: only the minute is shown */clockLabel=ch.added?limit+'+'+ch.added+"'":ch.clock==null?ch.minute+"'":String(mm).padStart(2,'0')+':'+String(Math.floor(secs%60)).padStart(2,'0');
  let state={...tmpl,simulationMode:'summary',clockRate:1/* this film runs in real time */,clockLabel,time:t,duration,presentationTime:t,activeVideoDuration:duration,minute:ch.minute,index:c.index,local,score,stats:stats?stats({clock:secs,chapter:ch,after:local>run.shotAt,rest:br?.kind||null}):tmpl.stats,players,officials:officials(c,c.celebration&&local>=c.celebrateAt?local:u),ball:b,ballVelocity:vel,ballSpeed:hyp(vel.x,vel.y,vel.z),ballRoll:{x:b.z/R,z:-b.x/R},ballTrace:[],dir,flank:1,focus:{x:b.x,y:.5,z:b.z},owner,phase:scored?'goal':'playing',physicsTime:phys,events:past,chance:c.chance,lineups:c.chance.lineups,seed:base.seed,goalCelebration:false,celebration:null,transition:intro||br?0:local<.16?1-local/.16:c.index<last.index&&!c.break&&c.end-t<.16?1-(c.end-t)/.16:0,kick:(()=>{const k=run.kicks.find(k=>Math.abs(k.at-u)<.2);return k?{actor:k.id,at:k.at+SHOT-run.shotAt,age:u-k.at}:null;})(),
   matchPresentation:tmpl.matchPresentation,pregame:null,kickoff:null,review:null,replay:null,offside:null,ruleReplay:null,outOfPlay:null,resolution:null,substitution:null,cardCut:ch.still&&!br&&local>=CARD-.1?{type:'red',actor:c.booked,team:ch.team,playerId:c.xi[ch.team][c.booked%11].id,playerName:c.xi[ch.team][c.booked%11].name,number:c.xi[ch.team][c.booked%11].number,age:local-CARD+.1,duration:3,secondYellow:!!ch.secondYellow}:null,refereeCut:null,endSequence:null,initialDecision:null,preReview:false,offsideEvidence:false,note:events.find(n=>n.type==='note'&&t>=n.at&&t<n.at+(n.length||2.6))||null,chapter:ch};
  if(scored)state.goalCelebration=true;
  if(c.celebration&&local>=c.celebrateAt&&!br){const x=c.celebration,v=local-c.celebrateAt,solo=v>=c.runShow,{age,group,rest}=party(c,v),stage=solo?'solo':'run',poses=new Map(group.map(p=>[p.id,p])),others=new Map(rest.map(p=>[p.id,p]));
   state.players=players.map(p=>{const q=poses.get(p.id);if(q){return{...p,...idle,x:q.x*dir,z:q.z*dir,vx:q.vx*LIVE*dir,vz:q.vz*LIVE*dir,heading:face(dir,q.heading),speed:q.speed*LIVE,travel:q.travel,gait:q.travel*2*Math.PI/2.15,moving:q.speed>.2,lookAngle:0,celebrate:true,goalScorer:p.id===x.scorer,celebrationStyle:c.plan.style,celebrationVariant:c.plan.variant,celebrationTime:x.clock?.(age)??age,celebrationSlideLead:x.clock?(c.plan.slides?x.slideLead:0):undefined,celebrationRun:x.runDuration,celebrationSlideEnd:x.scorerArrival,celebrationSoloStart:x.soloStart,celebrationSoloEnd:x.soloEnd,celebrationStage:stage,backpedal:false};}
    const o=others.get(p.id);return o?{...p,...idle,...o,x:o.x*dir,z:o.z*dir,vx:o.vx*dir,vz:o.vz*dir,heading:face(dir,o.heading),gait:0,travel:0,lookAngle:0}:{...p,...idle,speed:0,moving:false};});
   const net=run.ballAt(run.length);state.ball={x:net.x*dir,y:net.y,z:net.z*dir};state.celebration={team:c.celebTeam,stage,age,arriving:!solo&&x.cutAt!=null&&age>=x.cutAt-1e-6,beat:0,groupAge:0,clock:v,from:SHOT+c.celebrateAt-run.shotAt,target:x.target,scorer:x.scorer};state.physicsTime=SHOT+c.celebrateAt-run.shotAt+v;state.owner=null;state.kick=null;}
  if(br){const age=t-br.start,wn=score[0]===score[1]?null:score[0]>score[1]?0:1,q=End.sample({kind:br.kind,age,players:pose1(c),officials:officials(c,run.length),score,seed:base.seed,rate:1}),show=age>=(br.kind==='half'?1.5:2.0);Object.assign(state,{endSequence:q,players:q.players,officials:q.officials,ball:q.ball,focus:q.focus,phase:show?(br.kind==='half'?'halftime':'finished'):'endWhistle',clockLabel:br.kind==='half'?(film.added?.[0]?'45+'+film.added[0]+"'":"45'"):film.extraTime?"120'":film.added?.[1]?'90+'+film.added[1]+"'":"90'",resultAge:Math.max(0,age-(br.kind==='half'?1.5:2.0)),resultHold:br.kind==='half'?br.length-1.5:null,goalCelebration:false,celebration:null,kick:null,transition:0});}
  if(intro){state.phase='intro';state.introTitle={tr:'MAÇ ÖZETİ',en:'MATCH HIGHLIGHTS'};state.preMatchPlan={...tmpl.preMatchPlan,intro:film.intro};}/* V442: the opening card says what follows, and fades out with its own length */
  if(!intro&&!br&&!state.celebration)state.summaryCamera=aspect=>c.camera(aspect)(local);
  state.notice=noticeAt(c,local,br,scored,state);state.statKeys=film.strip||STRIP;state.panelKeys=film.panel?.[br?.kind==='half'?0:1]||(br?.kind==='half'?HALF:FULL);
  return state;}
 function pose1(c){const u=c.run.length;return Array.from({length:22},(_,n)=>({...pose(c,u,n),kicking:false,dive:0,receiving:false}));}
 const goalLedger=events.filter(e=>e.type==='goal').map(({team,minute,actor,playerId,playerName,ownGoal})=>({team,minute,actor,playerId,playerName,ownGoal}));
 return{...base,lineups,simulationMode:'summary',duration,videoDuration:duration,activeVideoDuration:duration,events,goalLedger,chances:chapters.map(c=>c.chance),chapters,sample,toVideoTime:t=>clamp(t,0,duration),fromVideoTime:t=>clamp(t,0,duration),segments:[{start:0,end:duration,rate:1,videoStart:0,videoEnd:duration}],engineVersion:'match-summary-439',gameplayVersion:'match-summary-439'};
}
return{create,compile,world,version:'439'};
});
