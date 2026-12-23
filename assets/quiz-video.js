(function(root,f){if(typeof module==='object')module.exports=f();else root.QuizVideo=f()})(globalThis,function(){
'use strict';
const themes={'Modern Football':['#061b23','#0b4952','#a3f959'],'Dark Stadium':['#060913','#1d3059','#5be0ff'],'International Football':['#041949','#084f9c','#ffe465'],'Tournament Night':['#100937','#442297','#81f8dc'],'Retro Football':['#301622','#8f3230','#ffcf79'],'Minimal Sports':['#101219','#242a36','#f5f7fa'],'Neon Arena':['#180733','#4a1248','#a7ff00'],'Classic Football':['#031f1a','#0d6045','#ffdc73']};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
// The same copy is used in the editor, preview and every exported episode.
function closing(o,n){
 const en=o.lang==='en',one=n===1;
 const text={
  knew:en?['How many did you know?', 'How many of the '+n+' answers did you know?', 'How many of the '+n+' answers did you know without guessing?']:
   ['Kaçını bildiniz?',n+' sorudan kaçını bildiniz?',n+' sorudan kaçını tahmin yürütmeden bildiniz?'],
  correct:en?['How many did you get right?', 'What was your score out of '+n+'?', 'How many did you get right out of '+n+', and which one made you think twice?']:
   ['Kaç doğru yaptınız?',n+' soruda kaç doğru yaptınız?',n+' soruda kaç doğru yaptınız? En çok hangi soruda kararsız kaldınız?'],
  missed:en?['Which ones did you miss?', 'Which questions did you get wrong?', 'Which questions did you miss, and what did you guess instead?']:
   ['Hangilerini bilemediniz?', 'Hangi soruları bilemediniz?', 'Hangi soruları bilemediniz? O sorulara hangi cevapları verdiniz?'],
  remembered:en?['Which ones did you know?', 'Which answers came to you right away?', 'Which answers did you know right away, and what gave them away?']:
   ['Neleri bildiniz?', 'Hangilerini hemen bildiniz?', 'Hangilerini ilk bakışta bildiniz? Cevabı nereden anladınız?']
 };
 if(!Object.hasOwn(text,o.prompt))return null;
 const i=({short:0,medium:1,long:2})[o.wording]??0;
 const single={
  knew:en?['Did you know it?', 'Did you know the answer straight away?', 'Did you know the answer right away or did you need more time?']:['Bildiniz mi?', 'Cevabı hemen bildiniz mi?', 'Cevabı hemen mi bildiniz, yoksa biraz düşünmeniz gerekti mi?'],
  correct:en?['Did you get it right?', 'Was your first guess correct?', 'Was your first guess correct or did you change your mind?']:['Doğru yaptınız mı?', 'İlk tahmininiz doğru muydu?', 'İlk tahmininiz doğru muydu, yoksa son anda fikrinizi değiştirdiniz mi?'],
  missed:en?['Did you miss it?', 'What made this one tricky?', 'What made this question tricky and what was your first guess?']:['Bilemediniz mi?', 'Bu soruda nerede zorlandınız?', 'Bu soruda nerede zorlandınız? İlk tahmininiz neydi?'],
  remembered:en?['What was your guess?', 'What helped you find the answer?', 'What did you notice first and how did it help you find the answer?']:['Ne dediniz?', 'Cevabı nasıl buldunuz?', 'İlk olarak neyi fark ettiniz? Cevabı nasıl buldunuz?']
 };
 return {question:(one?single:text)[o.prompt][i],cta:en?'Tell us in the comments!':'Yorumlara yazın!',seconds:[2.5,4,6][i]};
}
function show(rows,o,images){
 const [bg,shine,accent]=themes[o.theme],en=o.lang==='en',t=(a,b)=>en?b:a;
 let cursor=o.intro;
 const slots=rows.map((q,i)=>{
  const start=cursor,answer=start+(q.seconds||o.sec),end=answer+o.reveal;
  cursor=end;
  return {start,answer,end,q,i};
 });
 const closingCard=closing(o,rows.length);
 const list=rows.some(q=>!q.hideAnswer&&q.answer.length>25);
 const perPage=list?5:10;
 const pages=Math.max(1,Math.ceil(rows.length/perPage));
 const pageSeconds=pages>1?Math.max(3,o.outro):o.outro;
 const duration=cursor+(o.outro?pages*pageSeconds:0);
 const hidden=rows.filter(q=>q.hideAnswer).length;
 const comment=t('Cevabını yorumlara yaz!','Leave your answer in the comments!');
 const surface=document.createElement('canvas');surface.width=1080;surface.height=1920;
 const b=surface.getContext('2d'),g=b.createRadialGradient(510,720,0,510,720,1150);
 g.addColorStop(0,shine);g.addColorStop(1,bg);b.fillStyle=g;b.fillRect(0,0,1080,1920);
 b.lineWidth=3;b.strokeStyle='#ffffff13';
 if(o.back!=='plain'){
  b.save();b.translate(540,920);b.rotate(-.22);
  b.strokeRect(-500,-790,1000,1580);b.strokeRect(-266,-790,532,230);b.strokeRect(-266,560,532,230);
  b.beginPath();b.moveTo(-500,0);b.lineTo(500,0);b.stroke();b.beginPath();b.arc(0,0,173,0,7);b.stroke();b.restore();
  for(let j=0;j<22;j++){b.fillStyle='#ffffff05';b.fillRect(j*100-35,0,47,1920)}
  for(let x=12;x<1080;x+=27)for(let y=7;y<1920;y+=27){b.fillStyle='#ffffff12';b.fillRect(x,y,2,2)}
 }
 const noScore=o.score==='none';
 const points=i=>noScore||rows[i].preference?0:o.score==='million'?2**Math.min(20,i)*100:o.score==='double'&&i===rows.length-1?200:100;
 const total=rows.reduce((a,q,i)=>a+(q.preference?0:points(i)),0);
 // Small cached clue textures shared by preview and export. Downsample before
 // the optional effect so switching it off never restores badge lettering.
 const clues=new Map;
 function clue(url,q,u){
  const src=images.get(url);
  if(!src)return;
  const shirt=q.mode==='kit',badge=['badge','puzzle','memory'].includes(q.mode)||url.startsWith('~')||url.startsWith('assets/logos/');
  const tier=o.strength==='light'?0:o.strength==='strong'?3:q.level??1;
  const count=Math.max(2,Math.min(10,Math.round(o.steps||5)));
  const phase=o.unveil==='fixed'?0:Math.min(count-1,Math.floor(u*count))/(count-1);
  const key=[url,shirt,badge,tier,phase].join('|');
  if(clues.has(key))return clues.get(key);
  const canvas=n=>{const el=document.createElement('canvas');el.width=el.height=n;return el};
  const raw=canvas(384),g=raw.getContext('2d'),w=src.width,h=src.height;
  if(shirt&&url.startsWith('assets/kits/')){
   g.drawImage(src,.36*w,.54*h,.25*w,.37*h,0,0,384,384);
   g.drawImage(src,.346*w,.5*h,.27*w,.48*h,89,0,206,384);
  }else{
   const scale=384/Math.max(w,h);
   g.drawImage(src,(384-w*scale)/2,(384-h*scale)/2,w*scale,h*scale);
  }
  // Broad word marks in the original two assets need explicit removal.
  if(url.endsWith('/stade-rennais.png')){
   // Inpaint the lower inscription from each half, preserving the gold border.
   const band=g.getImageData(0,209,384,80),px=band.data;
   for(let i=0;i<px.length;i+=4){
    const x=i/4%384;
    if(!px[i+3]||x<53||x>331)continue;
    if(x<192){px[i]=px[i+1]=px[i+2]=0}
    else{px[i]=222;px[i+1]=38;px[i+2]=32}
   }
   g.putImageData(band,0,209)
  }
  if(url.endsWith('/sc-paderborn.png')){
   g.clearRect(0,149,384,50);
   g.beginPath();g.arc(192,192,121,0,Math.PI*2);g.clip();
   g.fillStyle='#fff';g.fillRect(0,149,384,50);
   g.strokeStyle='#0161a8';g.lineWidth=5;g.stroke()
  }
  const masked=/\/(?:stade-rennais|sc-paderborn)\.png$/.test(url);
  const max=masked?384:shirt?14:badge?18:384;
  const min=(o.unveil==='fixed'?14:10)-tier*2;
  const size=o.visual==='plain'?max:Math.round(min*Math.pow(Math.max(1,max/min),phase));
  const tile=canvas(size),ctx=tile.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(raw,0,0,size,size);
  // Use the alpha boundary for a crisp silhouette without bringing lettering back.
  if(badge&&!masked&&o.visual!=='mosaic'&&phase>=.75&&/\/(?:galatasaray|fenerbahce|besiktas|trabzonspor)\.png$/.test(url)){
   const contour=canvas(384),cc=contour.getContext('2d');
   cc.drawImage(tile,0,0,384,384);
   cc.globalCompositeOperation='destination-in';cc.drawImage(raw,0,0);
   if(clues.size>100)clues.delete(clues.keys().next().value);
   clues.set(key,contour);return contour;
  }
  if(clues.size>100)clues.delete(clues.keys().next().value);
  clues.set(key,tile);return tile
 }
 function draw(c,time){
  c.save();c.scale(c.canvas.width/1080,c.canvas.height/1920);c.drawImage(surface,0,0);
  const slot=slots.find(s=>time>=s.start&&time<s.end),end=time>=cursor;
  function box(x,y,w,h,r,fill,stroke){
   c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
   if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
  }
  function font(size){c.font='700 '+size+'px "'+o.font+'",sans-serif'}
  function label(s,x,y,size,color='#fff',width=790,align='center',lines=1){
   if(!s&&s!==0)return;
   s=String(s);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';let parts;
   do{
    font(size);parts=[''];
    for(const word of s.split(' ')){
     const last=parts.length-1,a=(parts[last]+' '+word).trim();
     if(lines>1&&(size>25||parts.length<lines)&&parts[last]&&c.measureText(a).width>width)parts.push(word);else parts[last]=a;
    }
    if(parts.length<=lines)break;
    size-=3;
   }while(size>22);
   parts.forEach((p,j)=>c.fillText(p,x,y+(j-(parts.length-1)/2)*size*1.06,width));
  }
  function image(url,x,y,size){
   const im=images.get(url);if(!im)return;
   const s=size/Math.max(im.width,im.height);
   c.drawImage(im,x-im.width*s/2,y-im.height*s/2,im.width*s,im.height*s)
  }
  function emblem(type,x,y,r){
   c.save();c.translate(x,y);c.scale(r/100,r/100);
   const gold=c.createLinearGradient(-90,0,92,0);
   for(const [i,v] of ['#d48925','#fff0b0','#e7ad39','#ffe683','#af6321'].entries())gold.addColorStop(i/4,v);
   if(['champ','award','cup','record','more','host','timeline'].includes(type)){
    c.strokeStyle=gold;c.lineWidth=10;
    for(const s of [-1,1]){
     c.beginPath();c.moveTo(53*s,-58);c.bezierCurveTo(s*121,-89,s*94,6,s*27,6);c.stroke();
    }
    c.fillStyle=gold;c.beginPath();c.moveTo(-61,-78);c.bezierCurveTo(-60,48,60,48,61,-78);c.fill();
    box(-9,9,18,54,4,gold);box(-39,53,78,10,4,gold);box(-50,64,100,28,4,'#12212e',gold);
    c.fillStyle='#fff7c8';c.fillRect(-58,-74,117,3);label('★',0,-34,36,'#9c540b');
   }else{
    c.rotate(.24*time);c.beginPath();c.arc(0,0,94,0,Math.PI*2);c.clip();
    const leather=c.createRadialGradient(-37,-48,2,0,0,110);
    leather.addColorStop(0,'#fff');leather.addColorStop(.7,'#d5e6eb');leather.addColorStop(1,'#607f87');
    c.fillStyle=leather;c.fillRect(-100,-100,200,200);
    c.strokeStyle='#416174';c.lineWidth=2;
    for(let i=0;i<5;i++){
     c.rotate(2*Math.PI/5);c.beginPath();c.moveTo(0,-20);c.lineTo(0,-86);c.stroke();
     c.fillStyle='#0b1929';c.beginPath();c.moveTo(-31,-94);c.lineTo(-20,-68);c.lineTo(0,-57);c.lineTo(20,-68);c.lineTo(31,-94);c.fill();
    }
    c.beginPath();for(let i=0;i<5;i++)c.lineTo(Math.sin(i*2*Math.PI/5)*35,-Math.cos(i*2*Math.PI/5)*35);c.fill();
   }
   c.restore()
  }
  // Shared safe area for intro, play, answers and outro, including legacy presets.
  c.save();c.beginPath();c.arc(854,245,36,0,Math.PI*2);c.clip();
  image('assets/next90sim-avatar.svg',854,245,72);c.restore();
  c.font='700 38px "Barlow Condensed",sans-serif';c.fillStyle='#fff';
  c.textBaseline='middle';c.textAlign='right';c.fillText('next90sim',803,245,180);
  if(end&&o.outro){
   const page=Math.min(pages-1,Math.floor((time-cursor)/pageSeconds));
   const first=page*perPage,items=rows.slice(first,first+perPage),two=items.length>5;
   const hook=closingCard?.question||o.last||(hidden>1?t('Cevaplarını yorumlara yaz!','Leave your answers in the comments!'):hidden?comment:noScore?t('Kaçını bildin?','How many did you get right?'):t('Skorunu yorumlara yaz!','Drop your score below!'));
   const count=rows.length+(en?(rows.length===1?' QUESTION':' QUESTIONS'):' SORU');
   const meta=count+(total?'   /   '+t('EN YÜKSEK PUAN ','MAX SCORE ')+total:'');
   c.translate(0,24*(1-ease((time-cursor)/.3)));
   box(98,346,796,1148,44,'#04131fea','#ffffff38');
   label(t('FUTBOL TESTİ','FOOTBALL QUIZ')+'   /   '+meta,496,425,31,accent,705);
   label(hook,496,626,76,'#fff',700,'center',4);
   box(130,820,732,2,1,'#ffffff32');
   label(t('CEVAPLAR','ANSWERS')+(pages>1?'   ·   '+(page+1)+' / '+pages:''),496,871,33,accent);
   const columns=two?5:Math.min(5,items.length),step=Math.min(205,748/columns);
   items.forEach((q,k)=>{
    const row=Math.floor(k/columns),n=Math.min(columns,items.length-row*columns);
    const x=496+(k%columns-(n-1)/2)*step,y=two?908+row*210:953;
    const key=q.hideAnswer?null:q.after||(['badge','puzzle','memory','kit','face','flag'].includes(q.mode)?q.images[0]:null);
    const art=key&&images.has(key);
    if(list){
     const mid=1115+(k-(items.length-1)/2)*84;
     box(132,mid-39,728,78,15,'#ffffff0e','#ffffff16');
     label(String(first+k+1).padStart(2,'0'),171,mid,28,accent,50);
     if(art)image(key,239,mid,62);
     label(q.hideAnswer?'?':q.answer,art?285:215,mid,33,'#fff',art?555:625,'left',2);
     return;
    }
    box(x-step/2+5,y,step-10,two?200:302,18,'#ffffff0e','#ffffff16');
    label(String(first+k+1).padStart(2,'0'),x,y+24,28,accent);
    if(art)image(key,x,y+(two?88:132),two?86:Math.min(step-24,158));
    label(q.hideAnswer?'?':q.answer,x,y+(art?(two?164:245):(two?115:163)),q.hideAnswer?66:two?29:36,'#fff',step-22,'center',art?(two?2:3):4);
   });
   box(158,1358,676,90,45,accent);
   label(closingCard?.cta||t('Yorumlara yazın!','Tell us in the comments!'),496,1402,43,'#061523',617);
   c.restore();return;
  }
  c.save();c.translate(496,748);
  for(let j=0;j<3;j++){
   c.rotate((j===1?-1:1)*time*.22*o.speed+j*1.35);
   c.beginPath();c.arc(0,0,265+j*40,0,4.5);c.strokeStyle=accent+'39';c.lineWidth=j===0?5:2;c.stroke();
   c.fillStyle=accent+'91';c.beginPath();c.arc(265+j*40,0,5,0,7);c.fill();
  }c.restore();
  if(!slot){
   const a=.85+.15*ease((end?time-cursor:time)*4*o.speed);
   const hook=end?o.last||(hidden>1?t('Cevaplarını yorumlara yaz!','Leave your answers in the comments!'):hidden?comment:noScore?t('Kaçını bildin?','How many did you get right?'):t('Skorunu yorumlara yaz!','Drop your score below!')):o.first||t(rows.length+' soruda kaç doğru?','Can you get '+rows.length+'/'+rows.length+'?');
   label('FOOTBALL   /   QUIZ',496,499,48,accent);
   label(hook,496,747,95+a*11,'#fff',786,'center',3);
   label(end?(noScore?(hidden?t('FUTBOL TESTİ','FOOTBALL QUIZ'):t('Yorumlara yaz!','Tell us below!')):total?t('En yüksek puan  ·  ','Max score  ·  ')+total:'next90sim'):t('HAZIR MISIN?','READY?'),496,1107,50,accent);
   emblem('ball',496,1290,90*a);
   c.restore();return;
  }
  const {q,i,start,answer}=slot,elapsed=time-start,u=clamp(elapsed/(answer-start)),done=time>=answer,appear=ease(elapsed*5*o.speed);
  const color=done?accent:'#ffffff';
  c.translate(0,22*(1-appear));
  box(98,316,796,9,4,'#ffffff30');box(98,316,796*((i+u)/rows.length),9,4,accent);
  label(String(i+1).padStart(2,'0')+'   /   '+rows.length,98,381,39,accent,160,'left');
  label(noScore&&q.mode==='points'?t('İpuçlarından tanı','Guess from clues'):QuizEngine.title(q.mode,o.lang),890,381,38,'#cce6e4',585,'right');
  label(q.text,496,501,63,'#fff',789,'center',3);
  if(done&&q.hideAnswer){
   emblem('ball',496,763,96);
   label('#'+(i+1),496,943,48,accent);
   label(comment,496,1118,74,'#fff',770,'center',3);
   c.restore();return;
  }
  const pics=q.images,rev=ease((time-answer)*5*o.speed);
  if(q.xi?.length===9&&!done){
   q.xi.forEach((n,i)=>{
    const x=110+i%3*261,y=621+Math.floor(i/3)*146;
    box(x,y,248,132,15,'#081822ee',accent+'70');
    label(q.mode==='bingo'&&u*16<i?'·':n,x+124,y+66,35,'#fff',224,'center',2);
   });
  }else if(q.xi&&!done){
   box(118,610,756,439,22,'#075f4dde','#ffffff73');
   c.strokeStyle='#ffffff57';c.strokeRect(376,610,240,66);c.strokeRect(376,982,240,67);
   [[0,3],[3,4],[7,4]].forEach(([k,n],row)=>{
    for(let j=0;j<n;j++){
     const x=496+180*(j-(n-1)/2),y=700+row*134;
     const player=q.xi[k+j];box(x-83,y-44,166,88,13,'#021924dc');
     label(u*15>=j+k?player:'·',x,y,29,player==='?'?accent:'#fff',151,'center',2);
    }
   })
  }else if(done){
   if(q.after||pics[0])image(q.after||pics[0],496,716,169+rev*31);
   if(!q.after&&!pics[0])emblem(q.mode,496,714,89);
   label(q.answer,496,895,65+rev*10,accent,790,'center',2);
   label(q.detail,496,1022,35,'#e0ecec',780,'center',2);
  }else{
   let hints=q.hints.slice(0,o.hints||undefined);
   if(o.hints===0&&pics.length&&!['career','connect'].includes(q.mode))hints=[];
   if(['career','connect','dna','points','stats','alphabet','mystery','team','links','rank'].includes(q.mode)){
    const count=Math.max(q.mode==='rank'?3:2,o.hints);
    hints=q.hints.length>count?[...q.hints.slice(0,count-1),q.hints.at(-1)]:q.hints;
   }
   const shown=q.mode==='rank'?hints.length:Math.min(hints.length,1+Math.floor(elapsed/Math.min(o.hintTime,(answer-start)/Math.max(1,hints.length))));
   const drawClue=(url,x,y,size,progress=u)=>{
    const im=clue(url,q,progress);if(!im)return;
    c.save();c.imageSmoothingEnabled=o.visual!=='mosaic';
    c.drawImage(im,x-size/2,y-size/2,size,size);c.restore();
   };
   if(q.mode==='puzzle'&&pics.length===1){
    const size=360;
    for(let j=0;j<9;j++){
     const a=j%3,b=Math.floor(j/3),travel=(q.hideAnswer ? .33 : 0)+1-ease(u*1.75-j*.08);
     c.save();c.translate(496+(a-1)*(size/3+95*travel),810+(b-1)*(size/3+40*travel));c.rotate(travel*(j%2?.6:-.6));
     c.beginPath();c.rect(-59,-59,118,118);c.clip();drawClue(pics[0],(1-a)*120,(1-b)*120,size);c.restore();
    }
   }else if(q.mode==='kit'&&pics.length){

    c.save();c.translate(496,827);c.scale(.9+.1*appear,.9+.1*appear);
    c.beginPath();c.moveTo(-99,-190);c.lineTo(-47,-209);c.quadraticCurveTo(0,-160,47,-209);c.lineTo(99,-190);
    c.lineTo(188,-112);c.lineTo(140,-55);c.lineTo(99,-89);c.lineTo(106,187);c.lineTo(-106,187);c.lineTo(-99,-89);c.lineTo(-140,-55);c.lineTo(-188,-112);c.closePath();c.clip();
    drawClue(pics[0],0,-8,414);c.restore()
   }else if(q.mode==='memory'){
    if(u<.64)drawClue(pics[Math.floor(u/.16)],496,816,300,(u%.16)/.16);else label('?',496,805,170,accent);
   }else if(pics.length&&['face','badge','flag','puzzle'].includes(q.mode)){
    drawClue(pics[0],496,813,390);
   }else{
    if(pics.length&&!['career','connect'].includes(q.mode))pics.slice(0,2).forEach((im,j)=>drawClue(im,496+(j-(Math.min(2,pics.length)-1)/2)*290,hints.length?686:801,(hints.length?136:267)*appear));
    const show=hints.slice(Math.max(0,shown-(pics.length?3:5)),shown);
    show.forEach((s,j)=>{
     const y=824+(j-(show.length-1)/2)*82+(pics.length?50:0);
     box(174,y-35,644,70,17,'#04151dbd','#ffffff25');
     if(['career','connect'].includes(q.mode))drawClue(q.hintImages?.[q.hints.indexOf(s)]||dLogo(s.split(' · ').pop()),218,y,49);
     label(s,496,y,42,j===show.length-1?accent:'#fff',525)
    });
    if(!show.length&&!pics.length){
     emblem(q.mode,496,778,114);
     label(q.comps[0]?.replaceAll('_',' ')||'NEXT90',496,945,31,'#dae3ed');
    }
   }
  }
  q.options.forEach((a,j)=>{
   const two=q.options.length>2,wide=two?390:794,h=109,x=98+(two?j%2*406:0),y=1093+(two?Math.floor(j/2):j)*124;
   const win=done&&a===q.answer;
   box(x,y,wide,h,21,win?accent:'#0b1727ee',win?accent:'#a0c6d054');
   label(String.fromCharCode(65+j),x+36,y+55,34,win?bg:accent,35);
   label(a,x+wide/2+21,y+55,40,win?bg:done?'#8995a6':'#fff',wide-81,'center',2);
  });
  if(!q.options.length)label(done?t('CEVAP','REVEAL'):t('TAHMİNİN?','YOUR GUESS?'),496,1210,49,color);
  const worth=!noScore&&q.mode==='points'?Math.max(20,100-20*Math.floor(u*5)):points(i);
  const levelText=[t('KOLAY','EASY'),t('ORTA','MEDIUM'),t('ZOR','HARD'),t('ÇOK ZOR','EXPERT')][q.level]||t('FUTBOL TESTİ','FOOTBALL QUIZ');
  label(noScore?levelText:q.preference?t('SEN SEÇ','YOUR PICK'):worth+' '+t('PUAN','PTS'),98,1407,42,accent,340,'left');
  label(done?'✓':o.countdown?Math.ceil(answer-time)+' s':'',890,1407,52,color,175,'right');
  box(98,1460,796,16,8,'#ffffff36');if(!done)box(98,1460,796*(1-u),16,8,accent);
  c.restore();
 }
 function dLogo(n){return o.logos[n]}
 function audio(ac){
  const sr=48000,b=ac.createBuffer(1,Math.ceil(duration*sr),sr),data=b.getChannelData(0);
  function note(at,hz,len,gain){
   if(!gain)return;
   const start=Math.floor(at*sr),n=Math.floor(len*sr);
   for(let j=0;j<n&&j+start<data.length;j++){
    const v=j/n;data[j+start]+=gain*Math.sin(j*hz*2*Math.PI/sr)*Math.min(1,j/250)*(1-v)**3;
   }
  }
  for(let k=0;k*.375<duration;k++)note(k*.375,[110,165,220,330,130.81,196,261.63,196][k%8],.47,o.music*.11);
  slots.forEach(s=>{
   note(s.start,523,.35,.26*o.fx);
   for(let i=1;i<=3&&s.answer-i>s.start;i++)note(s.answer-i,850,.12,.18*o.fx);
   s.q.hints.forEach((_,i)=>{if(i&&(s.start+i*o.hintTime<s.answer))note(s.start+i*o.hintTime,660,.2,.12*o.fx)});
   if(!s.q.hideAnswer)[659,830,988].forEach((hz,i)=>note(s.answer+i*.09,hz,.55,.27*o.fx))
  });
  [523,659,784,1046].forEach((hz,i)=>note(cursor+i*.12,hz,.8,.23*o.fx));
  return b;
 }
 return {duration,draw,audio,slots}
}
return {show,themes,closing}
});
