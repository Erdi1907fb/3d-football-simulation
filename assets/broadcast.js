/* Competition-specific canvas graphics. The same renderer serves live view and exports. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./match.js'),require('./domestic-broadcast.js'),require('./scoreboard-names.js'),require('./pregame.js'),require('./concept-broadcast.js'));else root.SekmeBroadcast=factory(root.SekmeMatch,root.SekmeDomesticBroadcast,root.SekmeScoreboardNames,root.SekmePregame,root.SekmeConceptBroadcast);})(typeof globalThis!=='undefined'?globalThis:this,function(M,D,N,Pregame,Concept){
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>1-Math.pow(1-clamp(x),3),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const themes=Object.freeze({
 ...D.styles,
 ...Object.fromEntries(Object.entries((typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{})).map(([key,c])=>[key,{...c,key,cup:true,name:c.en,light:'#ffffff',secondary:c.accent}])),
 concept:Object.freeze({key:'concept',name:'Concept Match',accent:'#7faaff',dark:'#111e31',light:'#f1f5fc',secondary:'#2459dd'}),
 ucl:Object.freeze({key:'ucl',name:'UEFA Champions League',accent:'#36a9ff',dark:'#041267',light:'#f9fbff',secondary:'#0e43df'}),
 'en.1':Object.freeze({key:'en.1',name:'Premier League',accent:'#05f5ac',dark:'#37003c',light:'#ffffff',secondary:'#e90052'}),
 uel:Object.freeze({key:'uel',name:'UEFA Europa League',accent:'#ff8500',dark:'#111111',light:'#f5f4ec',secondary:'#ffb100'}),
 uecl:Object.freeze({key:'uecl',name:'UEFA Conference League',accent:'#0be53a',dark:'#101511',light:'#f3fff2',secondary:'#83f04b'}),
 // V124 national-team competitions: Nations League navy + electric cyan; friendlies charcoal + gold.
 unl:Object.freeze({key:'unl',name:'UEFA Nations League',accent:'#00c8ff',dark:'#081a4a',light:'#f4f8ff',secondary:'#2f6bff',nations:true}),
 intl:Object.freeze({key:'intl',name:'International Friendly',accent:'#e6b54a',dark:'#15181e',light:'#f7f5ee',secondary:'#ffffff',nations:true})
});
function themeFor(fixture){return themes[M.competitionKey(fixture)]||null;}
const LIT=new Set(['tr.cup','es.cup','de.super','fr.super','it.super','gr.1']);
function visualAssets(fixture){const t=themeFor(fixture);if(t?.cup)return {competitionIconLight:LIT.has(t.key)?'assets/competitions/broadcast/'+t.key+'-light.png?v=441':t.logo,competitionIconDark:t.logo};/* V441: marks with black parts vanished on the dark tables */if(t?.key==='concept')return{competitionIconLight:'assets/concept/trophy.png?v=79',competitionIconDark:'assets/concept/trophy.png?v=79'};return t?{competitionIconLight:'assets/competitions/broadcast/'+t.key+'-light.png?v=126',competitionIconDark:t.key==='en.1'?'assets/competitions/en.1.png?v=439':'assets/competitions/broadcast/'+t.key+'-dark.png?v=126'}/* the Premier League lion stays purple on white panels */:{};}
function text(c,t,x,y,size,color='#fff',align='left',bold=true,max){c.fillStyle=color;c.font=`${bold?'bold ':''}${size}px Arial`;c.textAlign=align;c.textBaseline='middle';if(max)c.fillText(String(t),x,y,max);else c.fillText(String(t),x,y);}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function round(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill();}
function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function gradient(c,x,y,w,h,a,b){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,a);g.addColorStop(1,b);rect(c,x,y,w,h,g);}
function image(c,im,x,y,n){if(!im)return;const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;if(!iw||!ih)return;const scale=n/Math.max(iw,ih);c.drawImage(im,x-iw*scale/2,y-ih*scale/2,iw*scale,ih*scale);}
function icon(c,images,x,y,n,dark=false){image(c,images[dark?'competitionIconDark':'competitionIconLight']||images.competition,x,y,n);}
function lines(c,name,size,max){c.font=`bold ${size}px Arial`;const out=[];let row='';for(const word of String(name).split(/\s+/)){const next=row?row+' '+word:word;if(row&&c.measureText(next).width>max){out.push(row);row=word;}else row=next;}if(row)out.push(row);return out;}
function sharedNames(c,teams,max,size,min=12){let rows;for(;size>min;size--){rows=teams.map(t=>lines(c,t.name,size,max));if(rows.every(r=>r.length<=2&&r.every(s=>c.measureText(s).width<=max)))break;}rows=teams.map(t=>lines(c,t.name,size,max));return{rows,size,max,count:Math.max(...rows.map(r=>r.length))};}
function named(c,shape,team,x,y,color,align='left'){const gap=shape.size*1.16,top=y-(shape.rows[team].length-1)*gap/2;shape.rows[team].forEach((row,i)=>text(c,row,x,top+i*gap,shape.size,color,align,true,shape.max));}
function frameLayout(w,h,fixture){const portrait=w<h,s=portrait?w/720:w/1280,t=themeFor(fixture),width=Math.min(w*.89,(portrait?940:730)*s),f=width/940;return{portrait,s,x:(w-width)/2,y:h*(portrait?.103:.045),width,f,height:(t?.key==='en.1'?132:90)*f};}
function phaseAge(state){if(state.resultAge!=null)return state.resultAge;const type=state.phase==='halftime'?'half':state.phase==='finished'?'fulltime':null;if(!type)return 0;const e=state.events.filter(e=>e.type===type).at(-1);if(!e)return 0;return Math.max(0,type==='fulltime'?state.time-e.at:(state.presentationTime??state.time)-(e.videoAt??e.at));}
function isStaticFrame(state){if(state.shootoutBoard||state.phase==='endWhistle')return false;if(state.pregame)return !state.pregame.ceremony&&(!state.pregame.extended||Pregame.reveal(state.lineups?.[state.pregame.team]?.players||[],state.pregame).bench>=1);if(!themeFor(state.fixture))return true;const age=phaseAge(state);return state.phase==='finished'?age>=.35:state.phase==='halftime'?age>=.35&&age<=(state.resultHold||2)-.35:false;}
function transitionAt(state){if(!themeFor(state.fixture)||['intro','halftime','finished','endWhistle','var'].includes(state.phase))return null;const goal=state.events.filter(e=>e.type==='goal').at(-1);if(!goal||goal.team!==state.chance.team||goal.minute!==state.chance.minute)return null;const age=(state.presentationTime??state.time)-(goal.videoAt??goal.at)-.30;return age>=0&&age<.68?{kind:'goal',age,duration:.68,team:goal.team}:null;}
function kitBarLayout(fixture){const t=themeFor(fixture),xs=t?.domestic?D.kitBars(t.key).map(x=>x*940/970):['ucl','uel','uecl','unl','intl'].includes(t?.key)?[198,932]:[0,932];return xs.map((x,team)=>({x,y:0,width:8,height:88,team}));}
function live(c,w,h,state,images,t,helpers,lang){const L=frameLayout(w,h,state.fixture),{x,y,width,f}=L,teams=state.teams,A=String(state.score[0]),B=String(state.score[1]),time=state.clockLabel??M.clock(state.minute),d=t.dark,a=t.accent;
 c.save();c.translate(x,y);c.scale(f,f);c.shadowColor='#0005';c.shadowBlur=12;c.shadowOffsetY=4;rect(c,0,0,940,86,d);c.shadowBlur=0;c.shadowOffsetY=0;
 const names=sharedNames(c,teams,170,25,15);
 if(t.cup){
  const n=N.prepare(c,teams,196,26,16);
  gradient(c,0,0,940,88,d,'#091220');
  rect(c,8,84,924,4,a);
  image(c,images[0],42,42,48);named(c,n,0,76,42,'#fff');
  named(c,n,1,864,42,'#fff','right');image(c,images[1],898,42,48);
  round(c,282,10,66,64,10,'#fff');icon(c,images,315,42,54,true);
  text(c,A,386,43,41,'#fff','center',true,62);
  round(c,425,19,138,48,8,a);text(c,time,494,43,26,'#080f18','center',true,128);
  text(c,B,601,43,41,'#fff','center',true,62);
  rect(c,646,18,4,50,a);
 }else if(t.domestic){c.save();c.scale(940/970,940/970);D.live(c,t,state,images);c.restore(); }else if(['ucl','uel','uecl','unl','intl'].includes(t.key)){
  const ucl=t.key==='ucl',nat=!!t.nations,n=N.prepare(c,teams,221,26,18),clockInk=ucl?'#06157b':t.key==='unl'?'#061a45':t.key==='intl'?'#15181e':'#101511',scoreInk=ucl?'#071b83':t.key==='unl'?'#071a4a':t.key==='intl'?'#15181e':'#101511',scoreFill=ucl||nat?'#f8fbff':a;
  if(ucl)gradient(c,0,0,940,88,'#092294','#040c47');else if(t.key==='unl'){gradient(c,0,0,940,88,'#0c2a6e','#040e2b');pattern(c,198,0,742,88,t,.22);}else if(t.key==='intl'){gradient(c,0,0,940,88,'#232832','#0d1015');pattern(c,198,0,742,88,t,.16);}else round(c,0,0,940,88,t.key==='uecl'?12:0,d);
  rect(c,0,0,78,88,d);icon(c,images,39,44,52);rect(c,78,0,120,88,ucl?'#f8fbff':a);text(c,time,138,44,29,clockInk,'center',true,112);
  image(c,images[0],228,44,38);named(c,n,0,261,44,'#fff');rect(c,495,0,148,88,scoreFill);text(c,A,533,44,40,scoreInk,'center',true,66);text(c,B,605,44,40,scoreInk,'center',true,66);
  named(c,n,1,877,44,'#fff','right');image(c,images[1],910,44,38);if(t.key==='unl'){const cols=['#e30613','#ffcc00','#009640','#0a7fc2','#1d4f9c','#e94e3d'];for(let k=0;k<12;k++)rect(c,198+k*742/12,88,742/12+.5,3,cols[k%6]);}else rect(c,198,88,742,3,a);
 }else if(t.key==='en.1'){
  rect(c,0,0,940,86,'#fff');rect(c,0,0,8,86,'#6c1d45');image(c,images[0],37,43,44);const n=N.prepare(c,teams,242,27,18);named(c,n,0,75,43,d);
  rect(c,341,0,90,86,d);text(c,A,386,44,42,'#fff','center',true,80);rect(c,431,0,78,86,'#fff');icon(c,images,470,42,60,true);rect(c,509,0,90,86,d);text(c,B,554,44,42,'#fff','center',true,80);
  named(c,n,1,638,43,d);image(c,images[1],904,43,44);rect(c,932,0,8,86,'#20252b');rect(c,382,86,176,46,a);text(c,time,470,109,28,d,'center',true,164);
 }
 for(let side=0;side<2;side++){const k=teams[side].kit||{},hex=n=>'#'+Number(n??teams[side].primary).toString(16).padStart(6,'0'),xx=kitBarLayout(state.fixture)[side].x;rect(c,xx-1,0,10,88,'#ffffffb0');rect(c,xx,0,8,44,hex(k.shirt));rect(c,xx,44,8,44,hex(k.stripe??k.shorts));rect(c,xx,43.6,8,.8,'#ffffffb0');}
 if (state.shootoutBoard) {
  const {score,kicks}=state.shootoutBoard;
  round(c,239,91,462,78,12,d);
  text(c,lang==='en'?'PENALTIES':'SERİ PENALTILAR',470,109,16,'#fff','center',true,135);
  text(c,score.join(' – '),470,141,24,'#fff','center',true,112);
  for(let side=0;side<2;side++){
   const row=kicks.filter(k=>k.side===side), step=Math.min(22,145/Math.max(1,row.length));
   for (const [i,k] of row.entries()){
    const xx=(side?612:328)+(i-(row.length-1)/2)*step;
    c.beginPath();c.arc(xx,137,Math.min(8,step*.4),0,Math.PI*2);c.fillStyle='#fff';c.fill();
    text(c,k.scored?'✓':'×',xx,137,Math.min(15,step*.8),k.scored?'#147e47':'#b91d30','center',true,18);
   }
  }
 } else if (state.knockoutPhase==='extra-break' || state.knockoutPhase==='extra-half' || state.knockoutPhase==='penalty-break') {
  const labels={'extra-break':['UZATMALAR','EXTRA TIME'],'extra-half':['UZATMA DEVRE ARASI','EXTRA TIME INTERVAL'],
    'penalty-break':['SERİ PENALTILAR','PENALTY SHOOT-OUT']};
  round(c,312,88,316,40,8,d);
  text(c,labels[state.knockoutPhase][lang==='en'?1:0],470,108,21,'#fff','center',true,289);
 }
 c.restore();
 const notice=state.shootoutBoard?null:helpers.notice(state,lang);if(notice){const mw=Math.min(width,Math.max(180*L.s,(notice.text.length*7.4+36)*L.s)),xx=(w-mw)/2,yy=y+L.height+11*L.s,nh=30*L.s,col=notice.tone==='goal'?a:d;rect(c,xx,yy,mw,nh,col);text(c,notice.text,w/2,yy+nh/2,12*L.s,notice.tone==='goal'?d:'#fff','center',true,mw-16*L.s);if(notice.tone==='review')rect(c,xx,yy+nh-2*L.s,mw,2*L.s,a);}
 return L;
}
function pattern(c,x,y,w,h,t,alpha=.13){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.globalAlpha*=alpha;
 if(t.key==='ucl'){for(let i=-2;i<9;i++)poly(c,[[x+i*w*.22,y],[x+(i+.65)*w*.22,y],[x+(i-.55)*w*.22,y+h],[x+(i-1.2)*w*.22,y+h]],i%2?t.accent:t.secondary);}
 else if(t.key==='en.1'){for(let i=0;i<7;i++)rect(c,x+w*i/6,y,w*.055,h,i%2?'#fff':t.secondary);}
 else if(t.key==='unl'){/* official-logo flag motif: interlocking coloured triangles */const cols=['#e30613','#009640','#1d4f9c','#ffcc00','#0a7fc2','#e94e3d'],n=14,tw=w/n*2;for(let r=0;r<3;r++)for(let i=-1;i<n;i++){const xx=x+i*tw/2,yy=y+r*h/3,up=(i+r)%2===0;poly(c,up?[[xx,yy+h/3],[xx+tw/2,yy],[xx+tw,yy+h/3]]:[[xx,yy],[xx+tw,yy],[xx+tw/2,yy+h/3]],cols[(i*7+r*3+20)%cols.length]);}}
 else if(t.key==='intl'){c.strokeStyle=t.accent;c.lineWidth=Math.max(1,w*.004);const r=Math.max(w,h)*.7;for(let i=1;i<7;i++){c.beginPath();c.ellipse(x+w*.92,y+h*.5,r*i/7,r,0,0,Math.PI*2);c.stroke();}for(let i=1;i<5;i++){c.beginPath();c.ellipse(x+w*.92,y+h*.5,r,r*i/5,0,0,Math.PI*2);c.stroke();}}
 else{c.strokeStyle=t.accent;c.lineWidth=w*.009;for(let i=0;i<6;i++){c.beginPath();if(t.key==='uecl')c.ellipse(x+w*.85,y+h*.5,w*(.32+i*.04),h*(.5+i*.07),-.35,0,Math.PI*2);else{c.moveTo(x-w*.2,y+h*(.2+i*.06));c.bezierCurveTo(x+w*.3,y+h*(1+i*.04),x+w*.5,y-h*.1,x+w*1.2,y+h*(.7+i*.05));}c.stroke();}}
 c.restore();
}
function panel(c,x,y,w,h,t){if(t.domestic){D.panel(c,t,x,y,w,h);return;}gradient(c,x,y,w,h,t.dark,t.key==='ucl'?'#061246':t.key==='en.1'?'#27042d':t.key==='unl'?'#030b24':t.key==='intl'?'#0b0d11':'#101713');pattern(c,x,y,w,h,t);rect(c,x,y,w,3,t.accent);}
function dateLabel(fixture,lang){try{const value=fixture?.kickoff||fixture?.date&&fixture.date+'T12:00:00+03:00';if(!value)return'';return new Intl.DateTimeFormat(lang==='en'?'en-GB':'tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:lang==='en'?'UTC':'Europe/Istanbul'}).format(new Date(value))+(lang==='en'?' UTC':'');}catch{return'';}}
function intro(c,w,h,state,images,t,lang){const P=w<h,ww=w*(P?.90:.66),hh=ww*(P?.65:.48),x=(w-ww)/2,y=(h-hh)/2,u=ww/940,age=state.presentationTime??0,enter=ease(age/.24),exit=smooth((age-((state.preMatchPlan?.intro||2)-.20))/.20),tx=(a,b)=>lang==='en'?b:a,ink=t.lightPanel?'#171a1c':'#fff',muted=t.lightPanel?'#56616a':'#d4e2df';
 c.save();rect(c,0,0,w,h,'#010a164d');c.globalAlpha=(.75+.25*enter)*(1-exit);c.translate(0,(1-enter)*16*u);panel(c,x,y,ww,hh,t);

 const crestY=y+hh*.43,n=155*u,left=x+ww*.22,right=x+ww*.78;image(c,images[0],left,crestY,n);image(c,images[1],right,crestY,n);icon(c,images,w/2,crestY,100*u,!!t.lightPanel);
 const names=sharedNames(c,state.teams,ww*.38,29*u,18*u);named(c,names,0,left,crestY+139*u,ink,'center');named(c,names,1,right,crestY+139*u,ink,'center');const date=dateLabel(state.fixture,lang),stadium=Pregame.stadiumName(state,lang);if(date)text(c,date,w/2,y+hh-(stadium?70:38)*u,24*u,muted,'center');if(stadium)text(c,stadium,w/2,y+hh-31*u,24*u,ink,'center',true,ww*.88);
 rect(c,x,y+hh-4*u,ww/2,4*u,'#'+state.teams[0].primary.toString(16).padStart(6,'0'));rect(c,w/2,y+hh-4*u,ww/2,4*u,'#'+state.teams[1].primary.toString(16).padStart(6,'0'));c.restore();}
function resultLayout(w,h,state){
 const P=w<h,s=P?w/720:w/1280,base=P?940:1100,goalRows=Math.max(0,...[0,1].map(team=>(state?.events||[]).filter(e=>e.type==='goal'&&e.team===team).length)),goalHeight=goalRows?42+goalRows*34:0,compact=state?.resultCompact,units=320+goalHeight+(compact?30+compact.rows*42:(P?(state?.panelKeys?.length||12):Math.ceil((state?.panelKeys?.length||12)/2))*42)+22,desired=compact?(P?Math.min(w*.78,828):Math.min(w*.64,980)):(P?w*.92:Math.min(w*.86,930*s)),u=Math.min(desired/base,h*(compact?(P?.58:.80):.90)/units),ww=u*base,cols=compact?1:P?1:2,rowH=42*u,top=(320+goalHeight+(compact?30:0))*u,hh=units*u;
 return{P,s,ww,u,cols,rowH,top,hh,goalRows,x:compact&&P?Math.min(70,(w-ww)/2):(w-ww)/2,y:(h-hh)/2,competitionTop:228*u,competitionBottom:282*u,scorersTop:300*u,scorersBottom:(goalRows?348+goalRows*34:282)*u};
}
/* V441: the leagues with a white scoreboard had a completely white result table. The crests keep their white ground; the competition band, the
   score and everything below carry the league's own colours. */
const TABLES=Object.freeze({
 'en.1':{score:'#37003c',band:['#e90052','#8a1fa8'],body:['#3d0144','#25022b'],minute:'#05f5ac',top:['#37003c','#e90052','#05f5ac']},
 'es.1':{score:'#ff3d46',band:['#ff3d46','#c91f3d'],body:['#241a22','#141317'],minute:'#ff7a80',top:['#ff4b44','#ff8a3d','#ffc53d']},
 'de.1':{score:'#d20515',band:['#e3001b','#9d0214'],body:['#24282c','#131618'],minute:'#ff6a78',top:['#e3001b','#e3001b','#8f0010']}
});
function table(c,x,y,ww,hh,t,look,L,u){const head=L.competitionTop,cut=y+head;rect(c,x,y,ww,head,'#ffffff');gradient(c,x,cut,ww,hh-head,look.body[0],look.body[1]);c.save();c.beginPath();c.rect(x,cut,ww,hh-head);c.clip();
 if(t.key==='en.1')pattern(c,x,cut,ww,hh-head,t,.07);else if(t.key==='es.1')for(let i=0;i<4;i++)poly(c,[[x+ww*(.52+i*.17),cut],[x+ww*(.60+i*.17),cut],[x+ww*(.34+i*.17),y+hh],[x+ww*(.26+i*.17),y+hh]],'#ff50580f');else for(let i=0;i<3;i++)poly(c,[[x+ww*(i*.36-.08),cut],[x+ww*(i*.36+.10),cut],[x+ww*(i*.36+.42),y+hh],[x+ww*(i*.36+.24),y+hh]],'#ffffff08');
 c.restore();const g=c.createLinearGradient(x,0,x+ww,0);look.top.forEach((q,i)=>g.addColorStop(i/(look.top.length-1),q));rect(c,x,y,ww,7*u,g);const b=c.createLinearGradient(x,0,x+ww,0);b.addColorStop(0,look.band[0]);b.addColorStop(1,look.band[1]);rect(c,x,cut,ww,54*u,b);}
function result(c,w,h,state,images,t,helpers,lang){const L=resultLayout(w,h,state),{x,ww,u,rowH,top,hh,cols}=L,age=phaseAge(state),entry=ease(age/.30),exit=state.phase==='halftime'?smooth((age-(state.resultHold||2)+.3)/.27):0/* V440: gone when its break ends; it used to stay at a third of its strength, for the rest of a longer break */,y=L.y+(1-entry)*18*u,tx=(a,b)=>lang==='en'?b:a,look=TABLES[t.key]||null,light=!!look;
 if(exit>=1)return;c.save();c.globalAlpha=1-exit;rect(c,0,0,w,h,'#03101b60');c.globalAlpha=(.86+.14*entry)*(1-exit);if(look)table(c,x,y,ww,hh,t,look,L,u);else panel(c,x,y,ww,hh,t);const ink=light?'#171a1c':'#fff',minuteInk=look?look.minute:t.accent,center=x+ww/2,compact=state.resultCompact;
 text(c,state.phase==='halftime'?tx('İLK YARI SONUCU','HALF-TIME RESULT'):tx('MAÇ SONU','FULL TIME'),center,y+31*u,21*u,light?look.score:t.accent,'center');if(compact?.subtitle)text(c,compact.subtitle,x+20*u,y+53*u,12*u,ink,'left',false,ww*.36);
 image(c,images[0],x+ww*.22,y+108*u,93*u);image(c,images[1],x+ww*.78,y+108*u,93*u);icon(c,images,center,y+84*u,74*u,light);
 if(look){c.font=`bold ${58*u}px Arial`;const sw=Math.min(ww*.27,Math.max(150*u,c.measureText(state.score.join(' : ')).width+44*u));round(c,center-sw/2,y+131*u,sw,66*u,8*u,look.score);text(c,state.score.join(' : '),center,y+166*u,58*u,'#fff','center',true,sw-20*u);}else text(c,state.score.join(' : '),center,y+162*u,65*u,ink,'center',true,ww*.25);
 const n=sharedNames(c,state.teams,ww*.37,28*u,17*u);named(c,n,0,x+ww*.22,y+184*u,ink,'center');named(c,n,1,x+ww*.78,y+184*u,ink,'center');
 if(!look)rect(c,x+18*u,y+L.competitionTop,ww-36*u,54*u,'#ffffff09');text(c,M.competitionName(state.fixture,lang),center,y+255*u,23*u,'#fff','center',true,ww*.90);
 const goalNames=state.events.filter(e=>e.type==='goal');if(goalNames.length){
  const yy=y+320*u;for(let team=0;team<2;team++){const goals=goalNames.filter(e=>e.team===team),xx=x+ww*team*.5+24*u,cw=ww*.5-48*u;goals.forEach((e,i)=>{const at=yy+i*34*u,minute=e.timeLabel||(e.minute>90?'90+'+(e.minute-90)+'′':e.minute+'′'),name=(e.playerName||(lang==='en'?'Goal':'Gol'))+(e.ownGoal?(lang==='en'?' (OG)':' (KK)'):'');text(c,name,xx,at,22*u,'#fff','left',true,cw-76*u);text(c,minute,xx+cw,at,22*u,minuteInk,'right',true,70*u);});}
  rect(c,x+ww/2,y+304*u,1*u,L.goalRows*34*u+7*u,'#ffffff25');rect(c,x+18*u,y+top-(compact?38:18)*u,ww-36*u,1*u,'#ffffff20');
 }
 if(compact)text(c,tx('MAÇ İSTATİSTİKLERİ','MATCH STATISTICS'),center,y+top-16*u,16*u,'#fff','center');
 const rows=helpers.statRows(state,lang),gap=24*u,inner=ww-36*u,cw=(inner-gap*(cols-1))/cols;
 rows.forEach((r,i)=>{const col=L.cols===1?0:Math.floor(i/6),n=L.cols===1?i:i%6,xx=x+18*u+col*(cw+gap),yy=y+top+n*rowH;rect(c,xx,yy,cw,rowH-1*u,i%2?'#ffffff09':'#ffffff14');text(c,r.home,xx+17*u,yy+rowH/2,25*u,'#fff','left',true,72*u);text(c,r.away,xx+cw-17*u,yy+rowH/2,25*u,'#fff','right',true,72*u);text(c,r.name,xx+cw/2,yy+rowH/2,20*u,look?'#ece2f0':'#d5e1df','center',false,cw-180*u);});c.restore();}
function statistics(c,w,h,state,t,helpers,lang){if(state.statKeys&&!state.statKeys.length)return;const L=helpers.layout(w,h),s=L.scale,st=L.stats,shown=helpers.statRows(state,lang).filter(r=>(state.statKeys||['possession','shots','xg','passes','completedPasses']).includes(r.key)),height=state.statKeys?Math.min(st.h,(14+shown.length*25)*s):st.h;rect(c,st.x,st.y,st.w,height,t.dark+'ed');rect(c,st.x,st.y,st.w,2*s,t.accent);shown.forEach((r,i)=>{const y=st.y+(17+i*25)*s;if(i)rect(c,st.x+12*s,y-12*s,st.w-24*s,.6*s,'#ffffff18');text(c,r.home,st.x+15*s,y,13*s,'#fff','left',true,65*s);text(c,r.away,st.x+st.w-15*s,y,13*s,'#fff','right',true,65*s);text(c,r.name,st.x+st.w/2,y,10*s,'#d8e5e2','center',false,st.w-145*s);});
 if(!L.portrait){const x=w*.70,y=st.y,ww=w*.245;rect(c,x,y,ww,98*s,t.dark+'ed');text(c,lang==='en'?'MATCH FLOW':'MAÇ AKIŞI',x+15*s,y+17*s,10*s,t.accent);helpers.visibleEvents(state.events).slice(-2).reverse().forEach((e,i)=>text(c,(e.minute||0)+'′  '+(e.team!=null?state.teams[e.team].name+'  ':'')+helpers.eventText(e,lang),x+15*s,y+(45+i*28)*s,11*s,'#fff','left',false,ww-28*s));}}
/* V330: the scorer's photo next to GOL (11v11 and 5v5). Verified portrait file first, else the site's portrait proxy; the number if neither loads. */
let scorerPortraits=null,scorerPortraitsLoading=false;const scorerFaces=new Map();
function scorerFace(e){if(e?.playerId==null||typeof Image==='undefined')return null;if(!scorerPortraits&&!scorerPortraitsLoading&&typeof fetch==='function'){scorerPortraitsLoading=true;fetch('assets/faces/player-portraits.json?v=334').then(r=>r.ok?r.json():{}).then(d=>{scorerPortraits=d.players||{};}).catch(()=>{scorerPortraits={};});}if(!scorerPortraits)return null;const id=String(e.playerId),entry=scorerPortraits[id],url=entry?.path||('portrait.php?id='+encodeURIComponent(id));let im=scorerFaces.get(url);if(!im){im=new Image();im.decoding='async';im.src=url;scorerFaces.set(url,im);}return im.complete&&im.naturalWidth?im:null;}
/* one quiet line above the statistics: a substitution or a booking, never a full card */
function noteLine(c,w,h,state,t,helpers,lang){const n=state.note;if(!n)return;const L=helpers.layout(w,h),u=L.scale,age=(state.presentationTime??state.time)-n.at,q=ease(age/.2)*(1-ease((age-(n.length-.25))/.25)),st=L.stats,hh=27*u,y=st.y-hh-6*u;if(q<=0)return;c.save();c.globalAlpha=q;rect(c,st.x,y,st.w,hh,t.dark+'ed');const x=st.x+15*u,m=y+hh/2;if(n.kind==='yellow')rect(c,x,m-7*u,10*u,14*u,'#ffe257');else if(n.kind==='var'||n.kind==='info')rect(c,x+3*u,m-7*u,4*u,14*u,t.accent);else{poly(c,[[x,m-1.5*u],[x+5*u,m-7*u],[x+10*u,m-1.5*u]],'#49e59b');poly(c,[[x,m+1.5*u],[x+5*u,m+7*u],[x+10*u,m+1.5*u]],'#ff5b6b');}text(c,lang==='en'&&n.en||n.text,x+20*u,m,13*u,'#fff','left',true,st.w-50*u);c.restore();}
function goalRibbon(c,w,h,state,images,t,lang){if(!state.goalCelebration||state.replay)return;const e=state.events.filter(e=>e.type==='goal').at(-1);if(!e||e.team!==state.chance.team||e.minute!==state.chance.minute)return;const age=(state.presentationTime??state.time)-(e.videoAt??e.at);const face=scorerFace(e);if(age<1||age>2.8)return;const L=frameLayout(w,h,state.fixture),q=ease((age-1)/.18)*(1-ease((age-2.55)/.25)),ww=Math.min(w*.80,520*L.s),hh=64*L.s,x=(w-ww)/2,y=h*(L.portrait?.70:.62);c.save();c.globalAlpha=q;rect(c,x,y,ww,hh,t.dark);rect(c,x,y,4*L.s,hh,t.accent);if(face){const cx=x+38*L.s,cy=y+hh/2,r=26*L.s;c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.closePath();c.fillStyle='#16242c';c.fill();c.clip();const k=Math.max(2*r/face.naturalWidth,2*r/face.naturalHeight);c.drawImage(face,cx-face.naturalWidth*k/2,cy-r,face.naturalWidth*k,face.naturalHeight*k);c.restore();c.save();c.strokeStyle=t.accent;c.lineWidth=2*L.s;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();c.restore();image(c,images[e.ownGoal?1-e.team:e.team],cx+r*.78,cy+r*.62,18*L.s);}else image(c,images[e.ownGoal?1-e.team:e.team],x+34*L.s,y+hh/2,42*L.s);const gx=face?x+76*L.s:x+70*L.s;text(c,e.ownGoal?(lang==='en'?'OWN GOAL':'KENDİ KALESİNE'):lang==='en'?'GOAL':'GOL',gx,y+22*L.s,21*L.s,t.accent);text(c,e.playerName?e.playerName+' · '+state.teams[e.ownGoal?1-e.team:e.team].name:state.teams[e.team].name,gx,y+47*L.s,13*L.s,'#fff','left',true,ww-(gx-x)-20*L.s);c.restore();}
function sting(c,w,h,state,images,t,transition){const p=transition.age/transition.duration,cover=p<.40?ease(p/.40):1-smooth((p-.40)/.60);if(cover<=0)return;c.save();
 if(t.domestic){D.clip(c,w,h,cover,t);}else if(t.key==='ucl'){c.beginPath();c.moveTo(0,0);c.lineTo(w*cover+w*.2,0);c.lineTo(w*cover-w*.2,h);c.lineTo(0,h);c.closePath();c.clip();}
 else if(t.key==='uel'){c.beginPath();c.moveTo(w*(1-cover)-w*.14,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(w*(1-cover)+w*.14,h);c.closePath();c.clip();}
 else{c.beginPath();c.rect(0,0,t.key==='en.1'?w*cover:w,t.key==='uecl'?h*cover:h);c.clip();}
 if(t.domestic)D.panel(c,t,0,0,w,h);else{gradient(c,0,0,w,h,t.dark,t.key==='ucl'?'#123fae':t.dark);pattern(c,0,0,w,h,t,.35);}const n=Math.min(w*.23,h*.28);icon(c,images,w/2,h*.46,n,!!t.lightPanel);text(c,t.name,w/2,h*.46+n*.78,Math.min(w/32,h/21),t.lightPanel?'#171a1c':'#fff','center',true,w*.90);c.restore();}
function brand(c,w,h,images={}){const portrait=w<h,u=portrait?w/1080:w/1920,x=w-94*u,y=h*(portrait?.043:.045),im=images.brand||images.next90;c.save();c.shadowColor='#0008';c.shadowBlur=8*u;if(im)image(c,im,x,y,76*u);text(c,'next90sim',x,y+56*u,20*u,'#fff','center',true,170*u);c.restore();}
function header(c,w,h,state,images,lang){const portrait=w<h,u=portrait?w/1080:w/1920,x=48*u,y=h*(portrait?.043:.045);c.save();icon(c,images,x+26*u,y,50*u);const name=M.competitionName(state.fixture,lang);text(c,name,x+66*u,y,18*u,'#f0f5ff','left',true,w*.56-110*u);c.restore();brand(c,w,h,images);}
function incidentInfo(state){const sub=state.substitution;if(sub&&sub.age>=0&&sub.age<Math.min(3,sub.duration||3))return{kind:'substitution',team:sub.team,age:sub.age,duration:Math.min(3,sub.duration||3),out:sub.out,incoming:sub.incoming};const cut=state.cardCut;if(cut&&cut.age>=0&&cut.age<(cut.duration||2))return{kind:cut.type,team:cut.team,age:cut.age,duration:cut.duration||2,name:cut.playerName||'',number:cut.number,secondYellow:!!cut.secondYellow};const e=(state.events||[]).filter(e=>e.type==='yellow'||e.type==='red').at(-1);if(!e)return null;const age=(state.presentationTime??state.time)-(e.videoAt??e.at);if(age<0||age>=2.7)return null;const team=e.team??Math.floor((e.actor??0)/11),p=state.lineups?.[team]?.players?.[(e.actor??0)%11];return{kind:e.type,team,age,duration:2.7,name:e.playerName||p?.name||'',number:e.playerNumber??e.number??p?.number};}
function incidentRibbon(c,w,h,state,images,t,lang){const info=incidentInfo(state);if(!info)return;const en=lang==='en',portrait=w<h,u=portrait?w/1080:w/1920,ww=Math.min(w*.90,820*u),hh=(info.kind==='substitution'?164:116)*u,x=(w-ww)/2,y=Math.min(h*.69,h*(portrait?.80:.73)-hh-16*u)/* V330: always above the live statistics strip */,alpha=Math.min(1,info.age/.16,(info.duration-info.age)/.22);c.save();c.globalAlpha=Math.max(0,alpha);round(c,x,y,ww,hh,8*u,t.dark);rect(c,x,y,5*u,hh,t.accent);image(c,images[info.team],x+40*u,y+35*u,44*u);text(c,state.teams[info.team]?.name||'',x+73*u,y+35*u,21*u,'#fff','left',true,ww-100*u);if(info.kind==='substitution'){text(c,en?'SUBSTITUTION':'OYUNCU DEĞİŞİKLİĞİ',x+ww-24*u,y+35*u,16*u,'#becbd8','right',true,ww*.42);for(const[p,row,color,label]of[[info.out,0,'#ff5b6b',en?'OUT':'ÇIKAN'],[info.incoming,1,'#49e59b',en?'IN':'GİREN']]){if(!p)continue;const yy=y+(83+49*row)*u;round(c,x+22*u,yy-19*u,67*u,38*u,5*u,'#061018');text(c,String(p.number??'—'),x+55*u,yy,28*u,color,'center',true,60*u);text(c,p.name||'',x+105*u,yy,23*u,'#fff','left',true,ww-225*u);text(c,label,x+ww-22*u,yy,16*u,color,'right');}}else{const color=info.kind==='red'?'#ff4157':'#ffe257';round(c,x+24*u,y+65*u,21*u,31*u,3*u,color);text(c,(info.number!=null?info.number+' · ':'')+info.name,x+62*u,y+81*u,25*u,'#fff','left',true,ww-270*u);text(c,info.kind==='red'?(en?'RED CARD':'KIRMIZI KART'):(en?'YELLOW CARD':'SARI KART'),x+ww-24*u,y+81*u,18*u,color,'right');}c.restore();}
function render(c,w,h,state,images={},lang='tr',helpers){if(state.fixture?.concept){const done=Concept.render(c,w,h,state,images,lang,helpers);incidentRibbon(c,w,h,state,images,themes.concept,lang);return done;}const t=themeFor(state.fixture)||(state.pregame?themes.ucl:null);if(!t)return false;c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.textBaseline='middle';if(state.pregame){if(state.pregame.ceremony){/* Flags and crests carry the ceremony; no league title overlay. */}else Pregame.render(c,w,h,state,images,lang,t,{panel,image,icon,text});}else if(state.phase==='intro')intro(c,w,h,state,images,t,lang);else if(state.shootoutBoard||state.knockoutPhase==='extra-half')live(c,w,h,state,images,t,helpers,lang);else if(['finished','halftime'].includes(state.phase))result(c,w,h,state,images,t,helpers,lang);else{live(c,w,h,state,images,t,helpers,lang);statistics(c,w,h,state,t,helpers,lang);noteLine(c,w,h,state,t,helpers,lang);goalRibbon(c,w,h,state,images,t,lang);const transition=transitionAt(state);if(transition)sting(c,w,h,state,images,t,transition);/* V133: no dark dip between camera cuts (it read as the screen going black); cuts are clean broadcast cuts */}incidentRibbon(c,w,h,state,images,t,lang);c.restore();return true;}
function competitionLive(c,w,h,state,images,lang,target){const t=themeFor(state.fixture);if(!t)return false;const L=frameLayout(w,h,state.fixture),scale=target.w/L.width;c.save();c.translate(target.x,target.y);c.scale(scale,scale);c.translate(-L.x,-L.y);live(c,w,h,state,images,t,{notice:()=>null},lang);c.restore();return true;}
return{competitionLive,competitionName:M.competitionName,drawPanel:panel,themes,themeFor,visualAssets,frameLayout,kitBarLayout,resultLayout,drawResult:result,phaseAge,isStaticFrame,transitionAt,render,dateLabel,brand,header,incidentInfo,incidentRibbon};
});
