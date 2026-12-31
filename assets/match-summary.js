/* 11v11 summary (V439): turns the facts of one finished match into the chapters of assets/real-match.js.
 * Scorers, minutes, shot points, recorded passes, cards, substitutions and numbers are the source's. Where the source
 * is silent (who stood where, the pass before a chance) the scene is completed with players who were on the pitch,
 * and nothing on screen claims it as a fact. Points: [distance to the attacked goal %, across from the attack's left %, height m]. */
(function(r,f){const x=f();if(typeof module==='object'&&module.exports)module.exports=x;else r.Next90MatchSummary=x;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,q)=>a+(b-a)*q,gap=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68),at=x=>x.min+(x.added||0)*.01,tag=ref=>'#'+ref,stride=(d,v)=>d/(d/v+(d<9?.4:.2));
const beyond=(p,y,h,d)=>[-d,y+(y-p[1])*d/Math.max(.4,p[0]),h];
/* into the net: past the line, still between the posts */
const net=(p,y,h)=>[-1.7,clamp(y+(y-p[1])*1.7/Math.max(.4,p[0]),45.4,54.6),h];
const CORNER={attack:[[8,56],[7.4,51],[9.4,46],[6.4,41.5],[6,60],[17,57],[20,42],[34,62],[36,38]],defend:[[5,57],[5,52],[5,46.5],[5.4,41.5],[1.2,54],[9.6,54],[9.8,49],[10,43],[17,55],[24,48]]};
const PENALTY={attack:[[17,30],[17,36.8],[20.6,44.4],[20.6,51.6],[17,64],[17,71],[30,42],[30,58],[50,50]],defend:[[17,33.4],[17,40],[20.6,48],[20.6,55.4],[17,60.6],[17,67.5],[24.5,50],[27,36],[27,64],[42,50]]};
const FREE={attack:[[12,44],[11.6,52],[12.8,58],[12.4,38],[21,62],[25,43],[41,40],[41,60],[52,50]],defend:[[10.4,45.4],[10.2,51],[11,57],[11,39],[15.5,49],[19,57],[30,50],[34,40],[34,60],[44,50]]};
const SAY={corner:['KORNER','CORNER'],penalty:['PENALTI','PENALTY'],free:['SERBEST VURUŞ','FREE KICK'],save:['KURTARIŞ','SAVED'],wide:['DIŞARIDA','WIDE'],over:['ÜSTTEN DIŞARIDA','OVER THE BAR'],post:['DİREK','OFF THE POST'],bar:['ÜST DİREK','OFF THE BAR'],line:['ÇİZGİDEN ÇIKTI','OFF THE LINE'],rebound:['DÖNEN TOP','REBOUND'],missed:['PENALTI KAÇTI','PENALTY MISSED'],saved:['PENALTI KURTARILDI','PENALTY SAVED'],keeperError:['KALECİ HATASI','KEEPER ERROR'],backError:['SAVUNMA HATASI','DEFENSIVE ERROR']};
/* `who`: the man the line is about: the keeper of a save, the shooter of a miss, the defender on the line (V446) */
const say=(key,touch,dt,length,tone,who)=>({touch,dt,length,text:SAY[key][0]+(who?' · '+who:''),en:SAY[key][1]+(who?' · '+who:''),...(tone?{tone}:{})});
/* V446 from the shot point to the picture. The source says from where, which side of the goal and how high; its goal-mouth point of a
   miss can lie eight metres past the post for a ball struck three metres out. Side and kind stay, the angle is one a player can produce. */
const metres=p=>Math.hypot(p[0]*1.05,(p[1]-50)*.68);
function missAt(p,end,head){const d=metres(p),out=Math.abs(end[0]-50)*.68-3.66,high=end[1]>2.5,side=end[0]<50?-1:1,h=Math.min(end[1],2.44+.35+(head?.20:.15)*d);if(high&&out<.15)return{y:clamp(end[0],45,55),h:Math.max(h,2.75),end:'over'};return{y:50+side*(3.66+clamp(out,.35,.35+(head?.16:.13)*d))/.68,h,end:'wide'};}
/* where a keeper waits for this shot: on the line from the middle of the goal to the ball */
const guardAt=(p,rush)=>{const d=metres(p),out=rush??clamp(d*.115,1.1,3.4);return[out*(p[0]*1.05)/d/1.05,50+out*(p[1]-50)/d];};
/* what becomes of a saved ball. Straight at him he keeps it; from point-blank it only drops off him; at full stretch it goes on past the post or over the bar. */
/* V456 the source never says "held", but it tells what came next: a corner means he turned it away, another shot of the same side means it came loose, neither means it ended in his hands */
function saveAt(p,s,x,r,next){const line=p[1]+(s.end[0]-p[1])*(1-x/Math.max(.5,p[0])),real=s.stop?.[1]??line,y=clamp(Math.abs(real-line)<3?real:line,44.9,55.1),h=clamp(mix(s.end[1],1,.15),.25,2.25),k=guardAt(p),d=metres(p),off=(y-k[1])*.68,side=Math.abs(off)>.25?Math.sign(off):y>=50?1:-1,to=[x,y,h];
 if(next!=='corner'&&next!=='again'&&(d>=7.5||d>=5&&(s.xgot||0)<.3)&&h<1.95&&(Math.abs(off)<1.05||Math.abs(off)<2.1&&h<1.25&&(next===''||(s.xgot||0)<.25)))return{to,end:'hold',gk:k,reach:Math.abs(off)<1.05?clamp(Math.abs(off)*.4,.05,.4):null};
 if(d<7.5&&Math.abs(off)<1.3)return{to,end:'parry',gk:k,reach:clamp(Math.abs(off)*.5,.08,.6),loose:[clamp(x+2.4+r*1.6,2.5,6.5),clamp(y+side*(4.8+r*3.2),30,70)],T:.85};
 if(h>1.85)return{to,end:'parry',gk:k,loose:[-2.6,y+side*(2+r*3),3.0],T:.46,out:true};
 if(Math.abs(y-50)>2.9&&Math.sign(y-50)===side){let q=y+side*(6.5+r*4);const cross=q=>y+(q-y)*x/(x+2.6);while(Math.abs(cross(q)-50)<6.1)q+=side;return{to,end:'parry',gk:k,loose:[-2.6,q,.3],T:.62,out:true};}
 return{to,end:'parry',gk:k,loose:[clamp(x+1.6+r*2.4,2.8,6.5),clamp(y+side*(7.5+r*4),20,80)],T:1.05};}
const halfOf=x=>x.min<=45?1:x.min<=90?2:x.min<=105?3:4;

function build(doc){
 let seed=(doc.seed||7)>>>0;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const teams=doc.lineups.teams,people=new Map();teams.forEach((T,t)=>{T.players.forEach((p,i)=>people.set(p.ref,{p,t,i,line:p.slot.line}));(T.bench||[]).forEach(p=>people.set(p.ref,{p,t,i:-1,line:p.line||'M'}));});
 const nameOf=ref=>people.get(ref)?.p.name||'';
 /* where a starter's place sits on the pitch: formation, bent towards his real average position */
 const middle=teams.map(T=>{const o={};for(const p of T.players)if(p.average)(o[p.slot.line]??=[]).push(p.average[0]);for(const k in o)o[k]=o[k].reduce((a,b)=>a+b,0)/o[k].length;return o;});
 const place=(t,p)=>{const s=p.slot,x=(s.x+52.5)/1.05,y=50-s.z/.68;if(!p.average||s.line==='G')return[x,y];return[x+clamp((p.average[0]-(middle[t][s.line]??p.average[0]))*.35,-7,7),y*.55+p.average[1]*.45];};
 /* the eleven on the pitch at a moment; a player the source names in that move is on it even when the minutes tie */
 const subs=doc.subs.filter(s=>people.has(s.in)&&people.has(s.out)),reds=doc.cards.filter(c=>c.kind==='red'&&people.has(c.ref));
 function pitch(m,used=[]){const v=at(m),xi=teams.map(T=>T.players.map(p=>p.ref));for(const s of subs){const d=v-at(s),yes=used.includes(s.in)?d>-3:used.includes(s.out)?d>3:d>=0,i=xi[s.side].indexOf(s.out);if(yes&&i>=0&&!xi[s.side].includes(s.in))xi[s.side][i]=s.in;}
  for(const ref of used){const o=people.get(ref);if(!o||xi[o.t].includes(ref))continue;let i=xi[o.t].findIndex((r,k)=>k>0&&!used.includes(r)&&people.get(r).line===o.line);if(i<0)i=xi[o.t].findIndex((r,k)=>k>0&&!used.includes(r));xi[o.t][i]=ref;}
  const off=[[],[]];for(const c of reds)if(v>=at(c)&&!used.includes(c.ref)&&xi[c.side].includes(c.ref))off[c.side].push(c.ref);return{xi,off};}
 /* nearest free player of a side to a point of the attack frame */
 function pick(now,side,attack,p,exclude=[],lines='DMF'){let best=null,cost=1e9;now.xi[side].forEach((ref,i)=>{if(!i||exclude.includes(ref)||now.off[side].includes(ref))return;const start=teams[side].players[i],line=start.slot.line;if(!lines.includes(line))return;const q=place(side,start),d=attack?[100-q[0],100-q[1]]:[q[0],q[1]],c=Math.hypot((d[0]-p[0])*.6,d[1]-p[1]);if(c<cost){cost=c;best=ref;}});return best;}
 const goals=doc.goals.filter(g=>people.has(g.ref)),limit=goals.length<=2?7:goals.length<=4?5:4,maxTime=goals.length<=2?11:goals.length<=4?9.5:7.5;
 const shotOf=g=>doc.shots.find(s=>s.type==='goal'&&s.side===g.side&&s.min===g.min&&s.added===g.added&&s.ref===g.ref)||doc.shots.find(s=>s.type==='goal'&&s.side===g.side&&s.min===g.min&&s.added===g.added);
 const power=(p,head)=>{const d=gap(p,[0,50]);return head?clamp(12+d*.35,13,17):d<7?17:d<13?20:d<20?23.5:26;};
 const lateral=(p,y,k)=>p[1]+(y-p[1])*(1-k/Math.max(.5,p[0]));

 /* the move before a shot when the source only knows the shot itself */
 function lead(now,side,shooter,p,o={}){
  const wide=p[1]<50?1:-1,ex=[shooter],give=(q,lines)=>o.assist&&now.xi[side].includes(o.assist)&&!ex.includes(o.assist)?o.assist:pick(now,side,true,q,ex,lines);
  if(o.head){const y=o.near?(p[1]<50?14:86):p[1]<50?86:14,q=[clamp(p[0]+5+rand()*6,8,22),y+rand()*4-2],from=give(q,'DMF');if(!from)return{touches:[],start:[p[0]+8,p[1]]};return{touches:[{a:tag(from),p:q,to:[p[0],p[1],o.height],hold:.55,loft:true,T:clamp(gap(q,p)/17,.95,1.7),curl:(y>50?-1:1)*.9}],start:[q[0]+7,q[1]],lead:[q[0]+10,q[1]]};}
  if(o.fast&&p[0]>=9.5){const q=[clamp(p[0]+30,30,62),mix(p[1],50,.6)],from=give(q,'MF'),run=[Math.min(q[0]-8,p[0]+13),mix(p[1],50,.2)];if(from)return{touches:[{a:tag(from),p:q,to:run,hold:.5,T:clamp(gap(q,run)/15,.8,1.6)}],start:[q[0]+6,q[1]+4*wide],lead:[q[0]+10,q[1]+6*wide]};}
  /* V446 nobody runs the ball onto the goal line and then shoots: this close, without a pass on record, he meets a loose ball */
  if(p[0]<9.5&&o.alone){const y=p[1]<50?78+rand()*8:22-rand()*8,q=[clamp(p[0]+7+rand()*4,8,20),y],from=give(q,'DMF'),hit=[p[0]+1.2+rand()*1.6,clamp(p[1]+(y>50?7:-7),32,68),.7];if(from)return{touches:[{a:tag(from),p:q,to:hit,hold:.5,speed:15,end:'block'},{a:'D:0',auto:true,p:hit,y:.7,to:[p[0],p[1]],T:clamp(gap(hit,p)/7.5,.42,.85),loft:true}],start:[q[0]+8,q[1]+(y>50?5:-5)],lead:[q[0]+12,q[1]+(y>50?7:-7)],first:true,blocks:[{touch:0,pointOf:hit}]};}
  if(o.alone)return{touches:[],start:[Math.min(p[0]+15,70),clamp(p[1]+(rand()*8-4),4,96)],lead:[Math.min(p[0]+19,75),p[1]]};
  if(p[0]<13&&(p[0]<7||o.fast||rand()<.55)){const q=[clamp(p[0]*.7+2,4,11),p[1]<50?78+rand()*6:22-rand()*6],from=give(q,'DMF'),/* V456 two of three balls from out there are swung in, met on the volley; the others are cut back along the grass */air=(p[0]*7.13+p[1]*3.77)%1<.66;if(from)return{air,touches:[{a:tag(from),p:q,to:[p[0],p[1]],hold:.5,...(air?{loft:true,T:clamp(gap(q,p)/17.5,.8,1.35),curl:(q[1]>50?-1:1)*.8}:{speed:15})}],start:[q[0]+9,q[1]+(q[1]>50?6:-6)],lead:[q[0]+13,q[1]+(q[1]>50?8:-8)],first:true};}
  const far=p[0]>=17,q=far?[clamp(p[0]-1+rand()*5,14,60),clamp(p[1]+wide*(15+rand()*6),6,94)]:[clamp(p[0]+13+rand()*6,16,60),clamp(p[1]+wide*(9+rand()*10),6,94)],take=far?[p[0]+3,p[1]]:[p[0]+4.5,mix(p[1],50,.15)],from=give(q,'MFD');
  if(!from)return{touches:[],start:[p[0]+12,p[1]]};
  return{touches:[{a:tag(from),p:q,to:take,hold:.55}],start:[q[0]+5,clamp(q[1]+wide*6,3,97)],lead:[q[0]+9,clamp(q[1]+wide*9,2,98)]};}

 /* the source flags a mistake that led to a goal, not which goal: it is told only when a single goal fits */
 const mistakes=new Map();for(const t of[0,1]){const wrong=doc.errors.filter(e=>e.kind==='goal'&&e.side===t&&people.has(e.ref)),mine=goals.filter(g=>g.side!==t),open=mine.filter(g=>g.kind==='open'&&!['free-kick','corner'].includes(shotOf(g)?.situation));if(wrong.length!==1||!open.length)continue;const quick=open.filter(g=>g.path.length>0&&g.path.length<=3&&g.path[0].at[0]<48),one=mine.length===1?open[0]:quick.length===1?quick[0]:null;if(one&&pitch(one).xi[t].includes(wrong[0].ref))mistakes.set(one,wrong[0].ref);}

 /* one recorded move: passes, carries, headers, saves on the way */
 function recorded(g,final,side,own){
  const body=final.body,next0={ref:g.ref,at:final.at,body,last:true,keeper:final.keeper},height=body==='head'&&!own?1.95+((g.min*7)%5)*.06:null;let S=g.path.slice(0,-1).filter(s=>people.get(s.ref)?.t===side).map(s=>({...s})),notices=[],touches=[],blocks=[],start=null,lead=null,pattern=null,setup=null;
  const flag=s=>s.at[0]<3&&(s.at[1]<4||s.at[1]>96)&&['pass','cross'].includes(s.event),k=S.findLastIndex(flag);if(k>=0){S=S.slice(k);pattern='corner';setup=CORNER;}
  else{if(S[0]?.event==='throw-in'){lead=[S[0].at[0],S[0].at[1]<50?.5:99.5];S.shift();}while(S.length>1&&!S[0].to&&gap(S[0].at,S[1].at)>30)S.shift();}
  const acts=()=>S.filter((s,i)=>s.event!=='ball-movement'&&s.ref!==(S[i+1]||next0).ref).length,time=()=>S.reduce((n,s,i)=>{const q=(S[i+1]||next0).at,to=s.to||q;return n+gap(s.at,to)/14+.35+gap(to,q)/6;},1);
  while(!pattern&&S.length>1&&(acts()>limit||time()>maxTime)){S.shift();lead=null;while(S.length>1&&['ball-movement','save','post','miss','block'].includes(S[0].event)&&S[0].ref!==(S[1]||next0).ref)S.shift();}
  if(pattern&&acts()>limit+1){const cut=S.length-limit;S=[S[0],...S.slice(cut)];}
  for(let i=0;i<S.length;i++){const s=S[i],n=S[i+1]||next0,prev=touches.at(-1);
   if(['save','post','miss','block','penalty-save','penalty-miss'].includes(s.event)){const first=!!prev&&gap(prev.to,s.at)<1.2,speed=power(s.at,false),foot=s.body==='head'?'right':s.body,head=s.body==='head'&&prev&&!prev.auto;if(head){prev.to=[s.at[0],s.at[1],1.95];prev.loft=true;}const base={a:tag(s.ref),p:head?prev.to:s.at,shot:true,foot,speed,...(head?{head:true,y:1.95,first:true}:{hold:first?.12:.35,first})};
    if(first)prev.to=[s.at[0],s.at[1],...(prev.to[2]!=null&&!head?[prev.to[2]]:head?[1.95]:[])];if(s.event==='miss'&&s.ref!==n.ref){touches.push({...base,speed:13,to:[...n.at]});continue;}const stop=s.event==='block'||s.event==='miss';
    const kp=[...(s.keeper||n.keeper||[1.4,50+(s.at[1]-50)*.2])],x=s.event==='post'?0:stop?Math.max(1.2,s.at[0]*.6):clamp(Math.min(s.at[0]*.7,kp[0]+.2),.9,12),y=s.event==='post'?(n.at[1]<50?44.7:55.3):clamp(kp[0]>4?mix(kp[1],lateral(s.at,50,x),.4):lateral(s.at,50+(kp[1]-50)*.6,x),34,66),h=s.event==='post'?1.1:stop?.5:.85,hit=[x,y,h];{const far=gap(kp,hit);if(!stop&&s.event!=='post'&&far>2.3){kp[0]=mix(hit[0],kp[0],2.3/far);kp[1]=mix(hit[1],kp[1],2.3/far);}}
    touches.push({...base,to:hit,end:s.event==='post'?'post':stop?'block':'parry',...(stop||s.event==='post'?{}:{gk:[Math.min(kp[0],x+.4),kp[1]]})});
    if(stop)blocks.push({touch:touches.length-1,pointOf:hit});
    const hop=n.body==='head'?1.9:0,d=gap(hit,n.at);touches.push({a:'D:0',auto:true,p:hit,y:h,to:hop?[...n.at,hop]:[...n.at],T:clamp(d/9,.45,1.3),...(d>5||hop?{loft:true}:{})});
    if(!stop){notices.push(say(s.event==='post'?'post':'save',touches.length-1,0,.9),say('rebound',touches.length-1,.92,1.3));}else notices.push(say('rebound',touches.length-1,.1,1.3));continue;}
   if(s.ref===n.ref){if(!touches.length&&!start)start=s.at;continue;}
   let to=s.event==='ball-movement'||!s.to?n.at:s.to;const run=gap(to,n.at),max=n.last&&!own?24:20;if(run>max){const q=max/run;to=[mix(n.at[0],to[0],q),mix(n.at[1],to[1],q)];}
   const header=n.body==='head'&&(!n.last||!own),lob=header||s.event==='cross'&&gap(s.at,to)>13||gap(s.at,to)>27||s.event==='clearance',tight=header||gap(to,n.at)<(n.last?2.2:4);if(tight)to=n.at;
   const t={a:tag(s.ref),p:[...s.at],to:header?[to[0],to[1],n.last?height:1.85]:[...to],/* the source names the foot only when it was the left one */...(s.body==='left'?{foot:'left'}:{})};
   if(s.body==='head'&&prev?.loft&&gap(prev.to,s.at)<1.2){t.head=true;t.first=true;t.p=[s.at[0],s.at[1],prev.to[2]||1.85];t.y=t.p[2];prev.to=[...t.p];}
   else if(prev&&gap(prev.to,s.at)<1.1){t.hold=['tackle','interception','ball-touch'].includes(s.event)?.22:.38;}else if(prev)t.pace=stride(gap(prev.to,s.at),gap(prev.to,s.at)>10?6.6:6.1);else t.hold=pattern?.55:.35;
   if(lob){t.loft=true;t.T=clamp(gap(s.at,to)/17.5,header?.85:.8,Math.max(2.4,gap(s.at,to)/23));if(pattern&&!touches.length)t.T=clamp(gap(s.at,to)/18,1.1,1.95);if(s.event==='cross'||pattern&&!touches.length)t.curl=(s.at[1]>50?-1:1)*1.1;}
   touches.push(t);}
  if(pattern==='corner')notices.unshift(say('corner',0,-2,3.4,'restart'));
  return{touches,start,lead,pattern,setup,notices,blocks,height};}

 function base(x,side,o){return{minute:x.min,added:x.added||0,half:halfOf(x),team:side,...(x.sec!=null&&!x.added?{clock:x.min*60+x.sec}:{}),...o};}
 const cornerOf=x=>doc.corners.find(c=>c.side===x.side&&c.min===x.min&&c.added===x.added);
 const deadBall=(now,side,p)=>[clamp(p[0]+7,6,15),p[1]<50?clamp(p[1]+34,60,90):clamp(p[1]-34,10,40)];
 function tempo(ch){const T=ch.touches;for(let pass=0;pass<8;pass++){let t=0,here=ch.start||T[0]?.p,fixed=false;const log=[];T.forEach((f,i)=>{const d=gap(f.p,here),got=t,hold=f.auto?0:Math.max(f.hold??(i===0?.35:f.first?0:.55),d>1?d/(f.pace||5.6):0);t+=hold;const from=t,l=gap(f.p,f.to),fly=f.T||(f.speed?l/f.speed:f.loft?clamp(.55+l/21,.7,2.7):clamp(l/(11+l*.16),.28,2.2));t+=fly;log.push({i,a:f.a,got,from,p:f.p,to:f.to,fly,recv:here});here=f.to;});
   for(const x of log){if(T[x.i].auto)continue;const before=log.findLast(y=>y.i<x.i&&y.a===x.a&&!T[y.i].auto);if(!before)continue;const need=gap(before.p,x.recv)/6.1+.25,have=x.got-before.from;if(have>=need-.02)continue;if(need-have>1.3&&!ch.pattern&&before.i<T.length-2&&!T.slice(0,before.i+2).some(q=>q.auto||q.shot||q.head)&&!T[before.i+1].head){/* too much to run: the scene opens later in the move */const cut=before.i+1;T.splice(0,cut);delete T[0].pace;T[0].hold=.35;ch.start=undefined;ch.lead=[Math.min(97,T[0].p[0]+4),T[0].p[1]];ch.notices=(ch.notices||[]).filter(n=>n.touch>=cut).map(n=>({...n,touch:n.touch-cut}));ch.blocks=(ch.blocks||[]).filter(n=>n.touch>=cut).map(n=>({...n,touch:n.touch-cut}));fixed=true;break;}const f=T[x.i-1],late=log[x.i-1];if(f.a===x.a||f.auto||f.loft||late.fly>1){delete f.speed;f.T=late.fly+Math.min(need-have,1.4);}else{f.hold=Math.max(f.hold||0,late.from-late.got)+need-have;}fixed=true;break;}if(!fixed)break;}return ch;}
 function finish(ch,now){tempo(ch);ch.xi=now.xi;ch.off=now.off;for(const b of ch.blocks||[])if(b.pointOf){const q=b.pointOf;b.who='D:'+tag(pick(now,1-ch.team,false,[q[0],100-q[1]],ch.taken||[],'DM'));delete b.pointOf;}return ch;}

 /* what the source has next after a saved shot: '' = nothing, the keeper has it */
 function nextOf(s){const i=doc.shots.indexOf(s);if(i<0)return null;const soon=q=>q.side===s.side&&(q.min===s.min&&(q.added||0)===(s.added||0)||q.min===s.min+1&&!s.added&&!q.added);if(doc.shots.some((q,j)=>j>i&&q.min===s.min&&q.side===s.side&&(q.added||0)===(s.added||0)&&q.situation!=='corner'))return'again';return(doc.corners||[]).filter(soon).length>(s.situation==='corner'?1:0)?'corner':'';}

 function penalty(x,side,ref,end,result,foot,keeper,after){const now=pitch(x,[ref,...(after?.used||[])]),keeperName=nameOf(now.xi[1-side][0]),p=[10.48,50],to=result==='goal'?net(p,clamp(end[0],45.3,54.7),clamp(end[1],.14,2.25)):result==='save'?[.95,clamp(lateral(p,clamp(end[0],45,55),.95),45,55),clamp(end[1]||.6,.25,2)]:result==='post'?(end[1]>2.15?[0,end[0],2.44]:[0,end[0]<50?44.65:55.35,clamp(end[1],.2,2.1)]):beyond(p,end[0],end[1],3.6),kept=result==='save'&&!after&&nextOf(x)===''&&Math.abs(to[1]-50)*.68<2.1&&to[2]<1.7;
  const touches=[{a:tag(ref),p,to,hold:2.35,shot:true,main:!after,foot,speed:24,gk:[.35,50],...(kept?{reach:clamp(Math.abs(to[1]-50)*.68*.45,.05,.62)}:{}),end:result==='goal'?'net':kept?'hold':result==='save'?'parry':result==='post'?'post':end[1]>2.44?'over':'wide'}],notices=[say('penalty',0,-2.3,2.1,'restart')];
  if(after){const q=after.at;touches.push({a:'D:0',auto:true,p:to,y:to[2]||.4,to:[...q],T:clamp(gap(to,q)/8,.5,1.2),loft:gap(to,q)>4},{a:tag(after.ref),p:[...q],to:net(q,clamp(after.end[0],45.3,54.7),clamp(after.end[1],.12,2.2)),shot:true,main:true,hold:.12,foot:after.foot,speed:18,end:'net',gk:[1.2,to[1]]});notices.push(say('save',1,0,.8,null,keeperName),say('rebound',1,.82,1.3));}
  else if(result!=='goal'){if(!kept&&result!=='wide'&&result!=='miss')touches.push({a:'D:0',auto:true,p:to,y:to[2]||.4,to:[5,to[1]+(to[1]<50?-10:10)],T:.95,loft:true,end:'dead'});notices.push(say(result==='save'?'saved':'missed',0,.42,2.4,null,result==='save'?keeperName:nameOf(ref)));}
  return finish(base(x,side,{pattern:'penalty',setup:PENALTY,runup:[13.7,foot==='left'?53.6:46.4],keeperOut:.3,lead:[10.48,50],touches,notices,xg:.79,tail:kept?2.7:1.3}),now);}

 function freeKick(x,side,s,result,keeper){const now=pitch(x,[s.ref]),p=s.at,head=[0,s.end[0]],m=gap(p,[0,50]),count=m<21?5:m<26?4:m<33?3:2,post=p[1]<50?46.2:53.8,u=[(0-p[0])*1.05,(post-p[1])*.68],l=Math.hypot(...u),n=[u[0]/l,u[1]/l],taken=[],wall=[];
  const miss=missAt(p,s.end,false),kind=miss.end;for(let i=0;i<count;i++){const who=pick(now,1-side,false,[30,50],taken,'MF')||pick(now,1-side,false,[30,50],taken,'DMF');if(!who)break;taken.push(who);const k=(i-(count-1)/2)*.75;wall.push({who:'D:'+tag(who),p:[p[0]+(n[0]*9.15-n[1]*k)/1.05,p[1]+(n[1]*9.15+n[0]*k)/.68]});}
  const to=result==='goal'?net(p,clamp(s.end[0],45.3,54.7),clamp(s.end[1],.2,2.25)):result==='save'?[1.1,clamp(lateral(p,clamp(s.end[0],44.8,55.2),1.1),44.6,55.4),clamp(s.end[1]||.8,.3,2.2)]:result==='post'?(s.end[1]>2.15?[0,s.end[0],2.44]:[0,s.end[0]<50?44.65:55.35,clamp(s.end[1],.3,2.1)]):beyond(p,miss.y,miss.h,3.6);
  /* nobody stands inside the wall or on the taker's run */
  const clear=list=>list.map(q=>{let r=[...q];for(const w of[...wall.map(o=>o.p),[p[0]+2.9,p[1]+(s.body==='left'?3.4:-3.4)],p]){const d=gap(r,w);if(d<2){const y=r[1]>=w[1]?1:-1;r=[r[0]-(w===p?-1:1)*.8,r[1]+y*(2.4-d)/.68];}}return r;}),setup={attack:clear(FREE.attack),defend:clear(FREE.defend)};
  /* slow enough to rise over a jumping wall, as a real curled free kick does */
  const d=gap(p,to);let T=d/26;for(;T<d/14;T+=.02){let q=0;while(1.1*q-.1*q*q<9.15/d)q+=.005;const g=9.81*.72,t=q*T,y=.11+((to[2]||.11)-.11)/T*t+g*T/2*t-g*t*t/2;if(y>2.42)break;}
  /* V446: straight at him he keeps it, further out it drops beside him or goes past the post; it used to end up at the touchline */
  const guard=keeper&&keeper[0]<6?keeper:[1.3,50+(p[1]-50)*.05],turned=result==='save'?nextOf(s):null,kept=result==='save'&&turned!=='corner'&&turned!=='again'&&Math.abs(to[1]-guard[1])*.68<1.1&&to[2]<1.9,past=result==='save'&&Math.abs(to[1]-50)>2.4,side0=to[1]>=guard[1]?1:-1;
  const touches=[{a:tag(s.ref),p:[...p],to,hold:2.0,shot:true,main:true,foot:s.body==='left'?'left':'right',T,curl:(s.body==='left'?-1:1)*.8,end:result==='goal'?'net':kept?'hold':result==='save'?'parry':result==='post'?'post':kind,...(result==='goal'||result==='save'?{gk:guard}:{})}],notices=[say('free',0,-1.95,1.9,'restart')];
  if(result==='save'&&!kept||result==='post')touches.push({a:'D:0',auto:true,p:to,y:to[2]||.4,to:past?[-2.6,to[1]+(to[1]<50?-10:10),.3]:result==='save'?[4.6,to[1]+side0*9]:[5.5,to[1]<50?36:64],T:past?.66:1.0,loft:true,end:'dead'});if(result!=='goal')notices.push(say(result==='save'?'save':result==='post'?(s.end[1]>2.15?'bar':'post'):kind,result==='save'&&!kept||result==='post'?1:0,kept?T:result==='save'||result==='post'?0:T*.9,2,null,result==='save'?nameOf(now.xi[1-side][0]):nameOf(s.ref)));
  return finish(base(x,side,{pattern:'freeKick',setup,runup:[p[0]+2.9,p[1]+(s.body==='left'?3.4:-3.4)],keeperOut:1.2,lead:[...p],wall,touches,notices,xg:s.xg,tail:1.3}),now);}

 function goalChapter(g,n){
  const own=g.kind==='own',side=g.side,s=shotOf(g),final=g.path.at(-1)||{at:s?.at||[9,50],body:s?.body||'right'},end=s?.end||[50,.8],foot=(s?.body||final.body)==='left'?'left':'right',o={scorer:tag(g.ref),celebrate:n+2,solo:goals.length>6?1.4:goals.length>4?1.9:2.5,runShow:goals.length>4?1.2:1.5};let ch;
  if(g.kind==='penalty')ch=penalty(g,side,g.ref,end,'goal',foot,final.keeper);
  else if(g.path.some(p=>p.event==='penalty-save'||p.event==='penalty-miss')&&!own){const p=g.path.find(p=>p.event.startsWith('penalty')),miss=doc.shots.find(q=>q.situation==='penalty'&&q.side===side&&q.min===g.min&&q.type!=='goal');if(miss)miss.told=true;ch=penalty(g,side,p.ref,miss?.end||[46.5,.6],'save',p.body==='left'?'left':'right',null,{ref:g.ref,at:final.at,end,foot,used:[g.ref]});}
  else if(s?.situation==='free-kick'&&!own)ch=freeKick(g,side,{...s,ref:g.ref,at:final.at},'goal',final.keeper);
  else{
   const p=final.at,head=(s?.body||final.body)==='head'&&!own,used=[g.ref,...g.path.map(q=>q.ref),...(g.assist?[g.assist]:[])].filter(r=>people.has(r)),now=pitch(g,used),m=recorded({...g,path:g.path},{...final,body:head?'head':own?'right':foot},side,own);let T=m.touches,first=false;
   const h=m.height||2.0;
   if(!T.length||head&&T.at(-1).auto&&!T.at(-1).loft){const f=own?lead(now,side,null,p,{head:true,height:.45,assist:g.assist}):lead(now,side,g.ref,p,{head,height:h,assist:g.assist,fast:s?.situation==='fast-break',alone:!g.assist&&!head});if(!T.length){T=f.touches;if(!(m.start&&!f.touches.length))m.start=f.start;m.lead=f.lead;first=f.first;if(f.touches.length)m.start=f.start;if(f.blocks)m.blocks.push(...f.blocks);}}
   const prev=T.at(-1),near=!prev||gap(prev.to,p)<1.2,volley=!head&&near&&prev?.loft&&(prev.to[2]||0)<1.2&&gap(prev.p,p)>12,k=final.keeper&&final.keeper[0]<p[0]+3&&final.keeper[0]<24?final.keeper:null;
   if(volley&&!prev.auto)prev.to=[p[0],p[1],.5];
   const aim=net(p,clamp(end[0],45.2,54.8),clamp(end[1],.12,2.28)),shot={a:(own?'D:':'')+tag(g.ref),p:head?[p[0],p[1],prev?.to[2]||h]:volley?[p[0],p[1],.5]:[...p],to:aim,shot:true,main:true,foot,speed:own?15:power(p,head),end:'net',...(k?{gk:k}:{})};
   /* straight in from the corner flag */
   const olimpico=p[0]<2.5&&(p[1]<6||p[1]>94)&&!own;if(olimpico){T.length=0;m.start=null;m.lead=[.4,p[1]];m.pattern='corner';m.setup=CORNER;m.notices=[say('corner',0,-2,3.4,'restart')];Object.assign(shot,{to:[-1.1,clamp(end[0],46,54),clamp(end[1],.5,2.1)],hold:.6,loft:true,T:2.0,curl:p[1]<50?5.5:-5.5});delete shot.speed;}
   else if(head)Object.assign(shot,{head:true,first:true,y:shot.p[2]});else if(volley)Object.assign(shot,{volley:true,first:true,y:.5,lunge:p[0]<6});else if(near)Object.assign(shot,first||prev?.auto||p[0]<7?{first:true,hold:prev?.auto?.12:0,lunge:p[0]<5}:{hold:.36});else shot.pace=stride(gap(prev.to,p),gap(prev.to,p)>9?6.7:6.2);
   if(near&&prev&&!olimpico)prev.to=[p[0],p[1],...(prev.to[2]!=null?[prev.to[2]]:[])];
   if(own){shot.first=true;shot.lunge=true;delete shot.pace;delete shot.hold;if(prev)prev.to=volley?[p[0],p[1],.45]:[...p];shot.y=volley?.45:undefined;if(now.xi[1-side][0]===g.ref){shot.auto=true;shot.a='D:0';shot.y=shot.y||.4;}}
   {/* he cannot be back in place sooner than he can run there */const j=T.findLastIndex(t=>t.end==='parry');if(j>=0&&k){const r=5.2*((T[j+1]?.T||.6)+.25),d=gap(k,T[j].to);if(d>r)shot.gk=[mix(T[j].to[0],k[0],r/d),mix(T[j].to[1],k[1],r/d)];}}
   if(k){const line=Math.abs(lateral(p,end[0],k[0])-k[1])*.68;if(line>3.2||k[0]>p[0]-1)shot.beaten=false;}
   T.push(shot);const wrong=mistakes.get(g);
   if(wrong){const gk=now.xi[1-side][0]===wrong,last=T.at(-2),from=m.start||T[0].p;
    /* a long ball that ended with the keeper and a goal from somewhere else: he had it and gave it away */
    if(gk&&k&&last&&!last.auto&&gap(last.to,k)<6.5&&gap(last.to,p)>9){last.to=[k[0]-1,mix(last.to[1],k[1],.6),.95];last.loft=true;delete last.speed;last.T=clamp(gap(last.p,last.to)/15,.9,2.2);T.splice(-1,0,{a:'D:0',p:[...k],to:[p[0]+1.2,p[1]+(p[1]>50?1:-1)],hold:1.7,hands:1.15,T:clamp(gap(k,p)/13,1.0,1.7)});shot.hold=.42;delete shot.pace;delete shot.first;m.notices.push(say('keeperError',T.length-1,.45,2.4));}
    else{const room=from[0]>12&&T.length<=4&&!T[0].auto&&!m.pattern;if(room){const spot=gk?[4.5,50+(from[1]-50)*.12]:[clamp(from[0]-5,8,40),clamp(from[1]+(from[1]<50?9:-9),8,92)];T.unshift({a:gk?'D:0':'D:'+tag(wrong),p:spot,to:[...from],hold:.6,speed:gk?15:9});m.start=null;m.lead=[Math.max(2,spot[0]+(gk?6:-3)),spot[1]+3];for(const n of m.notices)n.touch++;for(const b of m.blocks)b.touch++;}m.notices.push(say(gk?'keeperError':'backError',0,room?.35:-.2,2.2));}}
   ch=base(g,side,{touches:T,start:m.start||undefined,lead:m.lead||(m.pattern?[.4,T[0].p[1]<50?.8:99.2]:[Math.min(97,(m.start||T[0].p)[0]+5),clamp((m.start||T[0].p)[1]+(rand()*8-4),2,98)]),notices:m.notices,blocks:m.blocks,taken:used,...(own||olimpico?{}:{guard:{near:1.1,cover:m.pattern||(s?.xg??0)>.3||metres(p)<9?0:1,chase:s?.situation==='fast-break',beaten:true}}),...(m.pattern?{pattern:'corner',setup:CORNER,keeperOut:1.2}:s?.situation==='set-piece'&&T[0].p[0]>17&&T[0].loft&&T.length<4?{setup:CORNER}:{}),...(own?{ownGoal:true,scorerTeam:1-side,focus:T.findLast(t=>!t.auto&&!t.a.startsWith('D:'))?.a}:{})});
   if(own&&!ch.focus)ch.focus=tag(now.xi[side][10]);
   finish(ch,now);}
  return Object.assign(ch,o,{clock:ch.clock,facts:g});}

 function chance(s){
  const side=s.side,p=s.at,head=s.body==='head',foot=s.body==='left'?'left':'right',bar=s.end[1]>2.15,result=s.type==='save'?'save':s.type==='post'?'post':s.type==='blocked-off-line'?'line':'wide';
  if(s.situation==='penalty')return Object.assign(penalty(s,side,s.ref,s.end,result==='line'?'save':result,foot),{focus:tag(s.ref)});
  if(s.situation==='free-kick'&&result!=='line')return Object.assign(freeKick(s,side,s,result),{focus:tag(s.ref)});
  const now=pitch(s,[s.ref]),corner=s.situation==='corner',h=head?1.95+rand()*.3:.5;let T,start,lead0,pattern,setup,notices=[],blocks=[],sec;
  if(corner){const c=cornerOf(s),taker=doc.takers[side].find(r=>r!==s.ref&&now.xi[side].indexOf(r)>0)||pick(now,side,true,[20,p[1]<50?10:90],[s.ref],'MFD'),right=rand()<.5,q=[.5,right?99.1:.9];T=[{a:tag(taker),p:q,to:[p[0],p[1],head?h:.5],hold:.55,loft:true,T:clamp(gap(q,p)/18,1.35,1.95),curl:right?-1.2:1.2}];lead0=[.4,right?99.2:.8];pattern='corner';setup=CORNER;notices.push(say('corner',0,-2,3.4,'restart'));if(c&&!s.added)sec=c.sec;}
  else{const f=lead(now,side,s.ref,p,{head,height:h,fast:s.situation==='fast-break',alone:s.situation==='regular'&&!head,near:rand()<.35});T=f.touches;start=f.start;lead0=f.lead;if(f.first)T.first=true;if(f.air)T.air=true;if(f.blocks)blocks.push(...f.blocks);}
  const prev=T.at(-1),near=!!prev&&gap(prev.to,p)<1.2,volley=(corner||!!T.air)&&!head,x=clamp(s.stop?.[0]??1.4,.9,Math.max(1,Math.min(6,p[0]*.6))),keeperName=nameOf(now.xi[1-side][0]),name=nameOf(s.ref);let to,end,saved=null;
  if(result==='save'){saved=saveAt(p,s,x,rand(),nextOf(s));to=saved.to;end=saved.end;}
  else if(result==='post'){to=bar?[0,clamp(s.end[0],44.8,55.2),2.44]:[0,s.end[0]<50?44.65:55.35,clamp(s.end[1],.15,2.1)];end='post';}
  else if(result==='line'){to=[.75,clamp(s.stop?.[1]??s.end[0],45.6,54.4),clamp(s.end[1]||.4,.2,1.5)];end='line';}
  else{const m=missAt(p,s.end,head);to=beyond(p,m.y,m.h,p[0]<4?.7:p[0]<9?2.2:3.8);to[1]=clamp(to[1],14,86);end=m.end;}
  const shot={a:tag(s.ref),p:head||volley?[p[0],p[1],h]:[...p],to,shot:true,main:true,foot,speed:power(p,head),end,gk:saved?.gk||guardAt(p),...(saved?.reach!=null?{reach:saved.reach}:{})};
  if(head)Object.assign(shot,{head:true,first:true,y:h});else if(volley)Object.assign(shot,{volley:true,first:true,y:.5,lunge:p[0]<6});else if(near)Object.assign(shot,T.first||p[0]<7?{first:true,lunge:p[0]<5}:{hold:.36});else shot.pace=stride(gap(prev?.to||start||p,p)||1,6.4);
  if(near)prev.to=[p[0],p[1],...(volley?[.5]:prev.to[2]!=null?[prev.to[2]]:[])];T.push(shot);const at0=T.length-1;
  if(result==='line'){const saver=doc.errors.find(e=>e.kind==='line'&&e.side===1-side&&now.xi[1-side].includes(e.ref)&&!e.told)?.ref||pick(now,1-side,false,[to[0]+3,100-to[1]],[],'D')||pick(now,1-side,false,[to[0]+3,100-to[1]],[],'DM');T.push({a:'D:'+tag(saver),p:to,y:to[2],volley:true,first:true,lunge:true,foot:to[1]<50?'right':'left',to:[25,to[1]<50?20:80],loft:true,T:1.45,end:'dead'});notices.push(say('line',at0+1,0,2.2,null,nameOf(saver)));}
  else if(end==='parry'){T.push({a:'D:0',auto:true,p:to,y:to[2],to:saved.loose,T:saved.T,loft:true,end:'dead'});notices.push(say('save',at0+1,0,2.2,null,keeperName));}
  /* off the woodwork: back into play at the angle it came in, never further than such a ball travels */
  else if(end==='post'){const away=bar?Math.sign(p[1]-50)||1:to[1]<50?-1:1,q=rand();T.push({a:'D:0',auto:true,p:to,y:to[2],to:bar?q<.5?[-2.6,to[1]+away*2,3.2]:[7+q*3,clamp(to[1]+away*8,20,80)]:q<.4?[-2.6,to[1]+away*(3+q*8),.4]:[6+q*4,clamp(to[1]-away*(4+q*8),24,76)],T:bar&&q<.5?.5:.95,loft:true,end:'dead'});notices.push(say(bar?'bar':'post',at0+1,0,2.2,null,name));}
  else notices.push(say(end==='hold'?'save':end==='over'?'over':'wide',at0,gap(p,to)/shot.speed*.85,2.2,null,end==='hold'?keeperName:name));
  return finish(base({...s,sec},side,{touches:T,start,lead:lead0||[Math.min(97,(start||p)[0]+5),(start||p)[1]],notices,blocks,focus:tag(s.ref),xg:s.xg,pattern,setup,...(corner?{keeperOut:1.2}:{}),guard:{near:result==='wide'||result==='post'?.9:1.0,cover:corner||s.xg>.38?0:metres(p)>17?2:metres(p)>8?1:0,chase:s.situation==='fast-break'},tail:end==='hold'?2.7:end==='wide'||end==='over'||saved?.out?1.75:1.2}),now);}

 function dismissal(c){const now=pitch(c,[c.ref]),i=now.xi[c.side].indexOf(c.ref);if(i<0)return null;const q=place(c.side,teams[c.side].players[i]);return finish(base(c,c.side,{still:4.1,spot:[clamp(100-q[0],24,76),clamp(100-q[1],16,84)],focus:tag(c.ref),secondYellow:c.second,touches:[],notices:[]}),now);}

 const chapters=goals.map(goalChapter);
 for(const c of reds.map(dismissal))if(c)chapters.push(c);
 const worth=s=>s.situation==='penalty'?9:s.type==='post'?.55+s.xg:s.type==='blocked-off-line'?.62+s.xg:s.type==='save'?s.xg*.8+s.xgot*.6:s.type==='miss'?s.xg:0,busy=(s,list,d)=>list.some(c=>Math.abs(at(s)-(c.minute+c.added*.01))<d&&c.half===halfOf(s));
 const wish=clamp([7,6,6,5,4,3,2][goals.length]??1,1,7)-Math.min(2,reds.length),pool=doc.shots.filter(s=>!s.own&&!s.told&&s.type!=='goal'&&s.type!=='block'&&people.get(s.ref)?.t===s.side&&(s.situation==='penalty'||worth(s)>.05)).sort((a,b)=>worth(b)-worth(a)||a.min-b.min),extra=[];
 for(const s of pool){const must=s.situation==='penalty';if(extra.length>=wish&&!must)continue;if(!must&&(s.type==='miss'&&s.xg<.07||busy(s,chapters.concat(extra),1.01)))continue;const c=chance(s);c.worth=worth(s);extra.push(c);}
 /* both halves are told when both had a shot */
 for(const h of[1,2])if(!chapters.concat(extra).some(c=>c.half===h)){const s=pool.find(s=>halfOf(s)===h)||doc.shots.find(s=>halfOf(s)===h&&!s.own&&s.type!=='goal'&&s.type!=='block'&&people.get(s.ref)?.t===s.side);if(s){const c=chance(s);c.worth=worth(s);extra.push(c);}}
 const order=(a,b)=>a.minute-b.minute||a.added-b.added||(a.clock??a.minute*60+30)-(b.clock??b.minute*60+30);chapters.push(...extra);chapters.sort(order);
 const firstHalf=chapters.filter(c=>c.half===1);if(firstHalf.length&&chapters.some(c=>c.half>1))firstHalf.at(-1).halfAfter=4.4;

 /* `decision` is the call on the pitch, `confirmed` whether it stood (see gd_reviews); the scorers' list has the last word. */
 const ruledOut=x=>/^goal(Not)?Awarded$/.test(x.decision)&&(x.decision==='goalAwarded')!==x.confirmed&&!doc.goals.some(g=>g.side===x.side&&g.ref===x.ref&&Math.abs(g.min+g.added-x.min-x.added)<=1);
 /* one quiet line under some chapters: what changed since the previous one */
 const notes=[],mark=x=>(x.added?(x.min<=45?45:x.min<=90?90:x.min)+'+'+x.added:x.min)+'′',told=new Set();let bookings=0,changes=0;
 chapters.forEach((c,i)=>{if(!i||c.still||c.pattern==='penalty')return;const now=c.minute+c.added*.01,before=chapters[i-1].minute+chapters[i-1].added*.01,span=x=>at(x)>=before&&at(x)<=now,actors=new Set(c.touches.map(t=>Number(t.a.split('#')[1])));
  const v=doc.reviews.find(x=>ruledOut(x)&&!told.has(x)&&span(x)),s=subs.find(x=>!told.has(x)&&at(x)<=now&&actors.has(x.in))||(changes<2?subs.findLast(x=>!told.has(x)&&span(x)):null),y=bookings<1?doc.cards.find(x=>x.kind==='yellow'&&!told.has(x)&&span(x)&&people.has(x.ref)):null,x=v||(s&&changes<3?s:null)||y;if(!x)return;told.add(x);
  const n={index:i,dt:.35,length:2.7};if(x===v)notes.push({...n,kind:'var',text:mark(x)+'  VAR · Gol iptal'+(nameOf(x.ref)?': '+nameOf(x.ref):''),en:mark(x)+'  VAR · Goal disallowed'+(nameOf(x.ref)?': '+nameOf(x.ref):'')});
  else if(x===s){changes++;notes.push({...n,kind:'sub',text:mark(x)+'  '+nameOf(x.in)+' girdi · '+nameOf(x.out)+' çıktı',en:mark(x)+'  '+nameOf(x.in)+' on · '+nameOf(x.out)+' off'});}
  else{bookings++;notes.push({...n,kind:'yellow',text:mark(x)+'  '+nameOf(x.ref)+' · Sarı kart',en:mark(x)+'  '+nameOf(x.ref)+' · Yellow card'});}});
 const names=[doc.fixture.home.name,doc.fixture.away.name];if(doc.shootout){const x=names[0]+' '+doc.shootout[0]+'-'+doc.shootout[1]+' '+names[1];notes.push({end:true,dt:.1,length:4.7,kind:'info',text:'Penaltılar: '+x,en:'Penalties: '+x});}

 /* numbers grow with the film and end on the official ones; a value the source does not have is not listed */
 const full=doc.stats.map(s=>({...s,...(s.passes&&s.completedPasses!=null?{accuracy:Math.round(s.completedPasses/s.passes*100)}:{})})),half=doc.half,has=(set,k)=>set.every(s=>s[k]!=null),keys=(set,list)=>list.filter(k=>has(set,k)||(k==='yellow'||k==='red')&&set.some(s=>s[k]));
 const cornersKnown=doc.corners.length>0&&has(full,'corners')&&[0,1].every(t=>doc.corners.filter(c=>c.side===t).length===full[t].corners);
 const strip=['possession','shots','on','xg','corners'].filter(k=>has(full,k)&&(k!=='corners'||cornersKnown)),panel=[keys(half,['possession','shots','on','xg','passes','corners','fouls','yellow','red']),keys(full,['possession','shots','on','xg','passes','completedPasses','accuracy','corners','saves','fouls','yellow','red'])];
 const shots=doc.shots.filter(s=>!s.own);
 function stats(q){if(q.rest==='full')return full;if(q.rest==='half'&&panel[0].length)return half;const ch=q.chapter,m=ch.minute+ch.added*.01,past=x=>at(x)<m-1e-6||Math.abs(at(x)-m)<1e-6&&q.after,h=half[0].possession??full[0].possession,home=m<46?h:mix(h,full[0].possession??50,clamp((m-45)/45,0,1));
  return[0,1].map(t=>{const mine=shots.filter(s=>s.side===t&&past(s));return{possession:Math.round(t?100-home:home),shots:Math.min(full[t].shots??99,mine.length),on:Math.min(full[t].on??99,mine.filter(s=>s.type==='goal'||s.type==='save').length),xg:Math.min(full[t].xg??99,mine.reduce((n,s)=>n+s.xg,0)),corners:Math.min(full[t].corners??99,doc.corners.filter(c=>c.side===t&&(at(c)<m-1e-6||Math.abs(at(c)-m)<1e-6&&(ch.pattern==='corner'||q.after))).length)};});}
 const last=doc.shots.reduce((n,s)=>Math.max(n,s.min),0);
 return{lineups:teams,score:[0,0],shape:(t,_,p)=>place(t,p),role:(t,_,p)=>p.slot.line==='G'?'G':p.slot.line==='D'?'D':['W','B'].includes(p.slot.role.at(-1))&&p.slot.line==='M'||/^[LR]W$/.test(p.slot.role)?'W':p.slot.line,chapters,subs:[],stats,strip,panel,notes,intro:1.5,opening:2.4,full:doc.shootout?5.6:5,added:[doc.added['45'],doc.added['90']],extraTime:last>90||doc.goals.some(g=>g.min>90)};
}

/* enough of a studio match for the renderer (one short chance, under a second to build): the real elevens, crests, kits and venue; the film replaces its play */
function base(M,doc,teams){const n=[0,0];for(const g of doc.goals)n[g.side]++;return M.create(doc.seed,{mode:'official',simulationMode:'analysis',fixture:doc.fixture,teams,lineups:{teams:doc.lineups.teams},preMatchDuration:10,venue:doc.fixture.neutral?'neutral':'home',engineVersion:'classic',templateOnly:true,animationProfile:'classic'});}
function create(M,Real,doc,teams){const match=Real.create(base(M,doc,teams),build(doc)),score=match.chapters.at(-1)?.score||[0,0];if(score.some((v,i)=>v!==doc.score[i]))throw Error('summary_score');return match;}
return{build,base,create,version:'439'};
});
