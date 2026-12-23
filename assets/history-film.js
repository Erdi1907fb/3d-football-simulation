(function(root){
'use strict';
const W=720,H=1280,ink='#0b1220',paper='#f5f7ff',dim='#a0b0c6',gold='#ffda7d',palette=['#55c8f6','#ff885b','#a991ff','#6abaff','#ffa46a',gold,'#a2e784','#fc96eb'];
const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
function draw(c,film,images,time){
 const {frames:f,options:o,sub,scope,question}=film,{mode,duration}=o;
 const tr=(a,b)=>o.lang==='tr'?a:b, season=HistoryStudio.season;
 const progress=clamp(time/duration),p=clamp((progress-.045)/.82),u=(f.length-1)*p,i=Math.floor(u),j=Math.min(i+1,f.length-1),s=u-i,phase=clamp((s-.18)/.68),t=phase*phase*(3-2*phase);
 const a=f[i],b=f[j],now=t<.5?a:b, pair=[o.a,o.b],color=mode==='titles'?gold:mode==='what'?'#bf9eff':palette[0];
 c.save();c.scale(c.canvas.width/W,c.canvas.height/H);
 function rect(x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,Math.max(w,0),h,r);c.fill()}
 function text(v,x,y,size,col=paper,align='left',width=638){
  c.font=size+'px Barlow, sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(String(v),x,y,width)
 }
 function line(x,y,X,Y,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function badge(name,x,y,r,col){
  const img=images[name];
  if(img){
   const [l,h,w,d]=img.crop||[0,0,img.width,img.height],k=2*r/Math.max(w,d);
   c.drawImage(img,l,h,w,d,x-w*k/2,y-d*k/2,w*k,d*k);
  }else text(name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,3),x,y,r*.86,col,'center',1.65*r)
 }
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,mode==='titles'?'#33291d':'#102f42');g.addColorStop(.48,'#101d2b');g.addColorStop(1,'#071019');rect(0,0,W,H,g);
 for(let k=0;k<10;k++)rect(k*80,0,40,H,'#ffffff02');
 const center=(v,y,z,col,w)=>text(v,360,y,z,col,'center',w);
 if(images.competition)rect(38,56,60,60,paper,6);
 if(images.competition)badge('competition',68,86,27,color);
 text(tr('FUTBOL ARŞİVİ','FOOTBALL ARCHIVE'),images.competition?110:42,87,26,color);
 text('next90sim',622,87,29,paper,'right');
 if(images.avatar){c.save();c.beginPath();c.arc(660,87,24,0,Math.PI*2);c.clip();c.drawImage(images.avatar,636,63,48,48);c.restore()}
 line(42,265,678,265,'#ffffff26');
 text(sub.toLocaleUpperCase(o.lang),40,170,70,paper,'left',640);
 text(scope.toLocaleUpperCase(o.lang),42,233,29,color);
 const rankMode=mode==='titles'||mode==='season';
 if(rankMode){
  text(film.title,42,308,41,paper,'left',446);
  text(mode==='titles'?now.r:tr('HAFTA ','MD ')+now.r,678,308,43,color,'right',180);
  const top=Math.max(1,mix(a.rank[0].v,b.rank[0].v,t));
  const names=new Set([...a.rank.slice(0,8),...b.rank.slice(0,8)].map(row=>row.n));
  const lanes=[...names].map(n=>{
   const x=a.rank.findIndex(e=>e.n===n),z=b.rank.findIndex(e=>e.n===n);
   const start=x<0?8:Math.min(8,x),end=z<0?8:Math.min(8,z);
   const prev=f[i-1]?.rank.findIndex(e=>e.n===n);
   return {n,x,z,y:390+79*mix(start,end,t),move:start-end,delta:t<.01&&prev>=0?prev-x:start-end};
  });
  c.save();c.beginPath();c.rect(38,353,644,629);c.clip();
  for(const {n,x,z,y,delta,move} of lanes.sort((a,b)=>a.move-b.move)){
   const rank=now===a?x:z,lead=rank===0;
   const v=now.rank[rank]?.v??0,bar=mix(a.rank[x]?.v||0,b.rank[z]?.v||0,t);
   const shade=lead?color:'#85a4be';
   // Let upward and downward traffic pass on opposite sides.
   const split=move?clamp(Math.min((s-.03)/.18,(.99-s)/.17)):0;
   const pad=move<0?326*split:0,shrink=326*split;
   c.save();c.translate(pad,0);
   rect(40,y-36,640-shrink,72,lead?'#243e4b':'#162638',3);
   if(rank>=0)text(rank+1,66,y,25,lead?color:dim,'center');
   badge(n,114,y,26,shade);
   text(n,158-18*split,y-6,32-7*split,paper,'left',362-221*split);
   rect(158-18*split,y+18,(370-234*split),4,'#33465b');rect(158-18*split,y+18,(370-234*split)*bar/top,4,shade);
   if(delta&&x>=0&&z>=0){
    const d=Math.sign(delta);c.save();c.translate(-shrink+54*split,0);
    c.fillStyle=d>0?'#46df96':'#ff6868';c.beginPath();
    c.moveTo(560,y-8*d);c.lineTo(570,y+7*d);c.lineTo(550,y+7*d);c.fill();c.restore();
   }
   text(v,650-shrink+16*split,y,43-13*split,lead?color:paper,'right',58-19*split);c.restore();
  }
  c.restore();
  if(mode==='titles'){
   const y=now.rank.length<7?940:1031;
   if(y<1000){
    rect(40,y-54,640,110,'#ffdb7815',16);
    badge(now.n,104,y,36,gold);
    text(tr('ŞAMPİYON','CHAMPION')+'   /   '+now.r,172,y-21,25,gold);
    text(now.n,172,y+17,36,paper,'left',490);
   }else center(now.r+'   /   '+now.n,1031,36,color);
  }else center(tr('Lider','Leader')+'   /   '+now.rank[0].n+'   ·   '+now.rank[0].v+' '+tr('puan','pts'),1031,36,color);
 }else{
  const player=mode==='players',what=mode==='what';
  pair.forEach((n,k)=>{
   const x=190+340*k,col=palette[k];
   badge(n,x,357,75,col);rect(x-62,438,124,4,col);text(n,x,465,38,paper,'center',294);
   if(what)text(season(k?o.y2:o.y),x,508,28,col,'center');
   const value=now.v[k];
   text(value,x,what?571:552,player?92:88,col,'center',274);
   if(!player)text(tr('GALİBİYET','WINS'),x,what?635:618,24,dim,'center');
  });
  center('VS',357,362,34,dim);
  if(player){
   now.active.forEach((yes,k)=>{if(!yes)text(tr('KAYIT YOK','NO RECORD'),190+340*k,610,20,dim,'center')});
   if(now.v[0]!==now.v[1])center('+'+Math.abs(now.v[0]-now.v[1]),551,32,palette[+(now.v[1]>now.v[0])],84);

   rect(40,636,640,399,'#080f1daa',20);
   const max=Math.max(1,...f.at(-1).v),X=q=>78+q*562/Math.max(1,f.length-1),Y=v=>960-211*v/max;
   center(now.r,690,51,color);
   for(let k=0;k<=4;k++)line(78,960-k*53,642,960-k*53,'#ffffff18');
   for(let k=0;k<2;k++){
    const col=palette[k],px=X(u),py=Y(mix(a.v[k],b.v[k],t));
    c.beginPath();c.moveTo(78,Y(f[0].v[k]));for(let n=1;n<=i;n++)c.lineTo(X(n),Y(f[n].v[k]));c.lineTo(px,py);
    c.lineWidth=6;c.strokeStyle=col;c.lineJoin='round';c.stroke();
    c.lineTo(px,960);c.lineTo(78,960);c.fillStyle=col+'13';c.fill();
    dot(px,py,8,col);
   }
   text(f[0].r,74,994,24,dim);text(f.at(-1).r,646,994,24,dim,'right');
  }else{
   // Win balance over the last 100 simulations or the selected rivalry.
   const tot=now.v.reduce((r,n)=>r+n,0);
   rect(42,688,636,326,'#0a1020bb',18);
   center(what?tr('SİMÜLASYON ','SIMULATION ')+tot+' / 100':now.r,739,36,color);
   center(now.x+'   –   '+now.y,826,85);
   center(what?tr('TARAFSIZ SAHA','NEUTRAL GROUND'):tr('Ev sahibi · ','Home · ')+now.home,892,26,dim);
   // Match-by-match goal margin, aligned to the fixed left and right clubs.
   line(72,682,648,682,'#ffffff42');
   const peak=Math.max(1,...f.map(r=>Math.abs(r.x-r.y)));
   let x=72;
   const width=576/f.length;
   for(let m=0;m<tot;m++){
    const r=f[m],k=r.x>r.y?0:r.y>r.x?1:2;
    const h=28*(r.x-r.y)/peak;
    rect(72+width*m,682-Math.max(h,0),width*.85,Math.max(3,Math.abs(h)),k===2?dim:palette[k],1)
   }
   for(const k of [0,2,1]){const w=576*now.v[k]/tot;rect(x,930,w,15,k===2?dim:palette[k]);x+=w}
   center(now.v[2]+' '+tr('beraberlik','draws')+(what?'':'    /    '+tr('Goller ','Goals ')+now.goals.join(' – ')),979,28,paper);
  }
 }
 rect(42,1080,636,6,'#344155',3);rect(42,1080,636*p,6,color,3);
 center(p===1?question:mode==='players'?tr('Lig verisi • TR  EN  ES  IT  DE  FR','League data • TR  EN  ES  IT  DE  FR'):mode==='season'?tr('Maç puanı • Averaj • Atılan gol','Points • Goal difference • Goals scored'):mode==='titles'?o.from+'   —   '+o.to:tr('KİM ÖNE GEÇECEK?','WHO WILL TAKE THE LEAD?'),1144,p===1?40:28,p===1?color:dim);
 c.restore()
}
function sound(ac,film){
 const sr=ac.sampleRate,duration=film.options.duration,buf=ac.createBuffer(1,Math.ceil(sr*duration),sr),x=buf.getChannelData(0);
 function tone(t,f,length,vol,fall=0){
  for(let i=0;i<sr*length&&i+Math.floor(t*sr)<x.length;i++){
   const s=i/sr;x[Math.floor(t*sr)+i]+=vol*Math.sin(6.283*(f*s+fall*s*s/2))*Math.min(1,s*150)*Math.exp(-5*s/length)
  }
 }
 for(let t=0;t<duration*.865;t+=.5){tone(t,94,.22,.21,-255);tone(t+.25,940,.045,.04)}
 let last=-1;
 film.frames.forEach((r,i)=>{const n=r.rank?r.rank[0].n:r.v[0]-r.v[1]>0?0:r.v[1]>r.v[0]?1:2;
 const t=duration*(.045+.82*i/Math.max(1,film.frames.length-1));if(last!==n){tone(t,523,.35,.13);tone(t+.09,784,.45,.13)}last=n});
 [392,494,587,784].forEach((v,i)=>tone(duration*.87+.12*i,v,1,.18));return buf
}
root.HistoryFilm={draw,sound};
})(globalThis);
