(async()=>{
'use strict';
const $=id=>document.getElementById(id),H=HistoryStudio,V=HistoryFilm,E=SekmeVideo;
const modes={players:['Oyuncu yarışı','Player race'],titles:['Kupa yarışı','Trophy race'],season:['Sezon hikâyesi','Season race'],duel:['Rekabet','Head to head'],what:['Ya böyle olsaydı?','What if?']};
let lang=(new URLSearchParams(location.search).get('lang')||localStorage.getItem('history.lang'))==='en'?'en':'tr',mode='players',data,film,images={},running=false,elapsed=0,last=0,request,media,url,controller,ac,serial=0;
let options={duration:30,quality:'1080',fps:30,audio:1},values={};
const tr=(a,b)=>lang==='tr'?a:b,ctx=$('screen').getContext('2d');
function message(x){$('status').textContent=x}
function clear(){
 if(url)Next90VideoDelivery.release(window,url);url=null;media?.dispose?.();media=null;$('download').hidden=true;$('download').removeAttribute('href')
}
function stop(){running=false;cancelAnimationFrame(request);$('play').textContent='▶'}
function paint(){
 if(!film)return;
 V.draw(ctx,film,images,elapsed);
 $('seek').value=elapsed/options.duration*1000;$('time').textContent=Math.floor(elapsed)+' / '+options.duration+' s';
}
function tick(now){
 if(!running)return;
 elapsed=Math.min(options.duration,elapsed+(now-last)/1000);last=now;paint();
 if(elapsed===options.duration)stop();else request=requestAnimationFrame(tick)
}
$('play').onclick=()=>{if(!film)return;if(running)return stop();if(elapsed>=options.duration)elapsed=0;last=performance.now();running=true;$('play').textContent='Ⅱ';request=requestAnimationFrame(tick)};
$('seek').oninput=()=>{stop();elapsed=options.duration*$('seek').value/1000;paint()};
function field(id,label,entries,initial,settings=false){
 const obj=settings?options:values;
 const input=document.createElement('select'),box=document.createElement('div'),l=document.createElement('label');
 input.id=id;l.htmlFor=id;l.textContent=label;
 for(const [v,text] of entries)input.add(new Option(text,v));
 const found=v=>entries.some(([key])=>String(key)===String(v));
 input.value=found(obj[id])?obj[id]:found(initial)?initial:entries[0][0];
 obj[id]=settings&&id!=='quality'?+input.value:input.value;
 input.onchange=()=>{obj[id]=settings&&id!=='quality'?+input.value:input.value;
 if(['a','b','l','l2','y','y2','axis'].includes(id)){delete values.from;delete values.to}
 if(id==='l'){delete values.a;delete values.b;delete values.y}
 if(id==='l2'){delete values.b;delete values.y2}
 render()};
 box.append(l,input);$(settings?'settings':'options').append(box)
}
const list=(a,f=x=>x)=>a.map(x=>[x,f(x)]);
function range(years){
 const fmt=mode==='players'?(values.axis==='age'?y=>tr(y+' yaş','Age '+y):H.season):y=>y;
 field('from',tr('Başlangıç','From'),list(years,fmt),years[0]);
 field('to',tr('Bitiş','Through'),list(years.filter(y=>+y>=+values.from),fmt),years.at(-1));
}
function render(){
 stop();clear();$('tabs').replaceChildren();$('options').replaceChildren();$('settings').replaceChildren();
 document.documentElement.lang=lang;$('language').textContent=lang==='tr'?'EN':'TR';
 for(const [key,names] of Object.entries(modes)){
  const b=document.createElement('button');b.textContent=tr(...names);b.className=mode===key?'active':'';
  b.onclick=()=>{mode=key;values={};render()};$('tabs').append(b)
 }
 $('title').textContent=tr(...modes[mode]);$('share').textContent=tr('Video ve paylaşım','Video & sharing');
 $('heading').textContent=tr('Başlık','Title');$('description').textContent=tr('Açıklama','Description');
 for(const b of document.querySelectorAll('.copy'))b.textContent=tr('Kopyala','Copy');
 $('credits').textContent=tr('Arşiv • 2012/13–2025/26 oyuncu verileri • Transfermarkt / David Cariboo, CC0. Maç ve kupa kaynakları','Archive • 2012/13–2025/26 player records • Transfermarkt / David Cariboo, CC0. Match and title sources')+' · ';
 for(const [name,href] of [['Player Scores','https://www.kaggle.com/datasets/davidcariboo/player-scores'],['OpenFootballBase','https://github.com/florentfougeres/OpenFootballBase-Data']]){const a=document.createElement('a');a.href=href;a.textContent=name+' ';a.style.color='#76f3c4';$('credits').append(a)}
 const leagues=Object.entries(H.leagues).filter(([k])=>mode==='titles'||k!=='UEFA-CL');
 if(mode==='players'){
  const names=Object.keys(data.players).sort((a,b)=>a.localeCompare(b,lang));
  field('a',tr('Oyuncu 1','Player 1'),list(names),'Lionel Messi');
  field('b',tr('Oyuncu 2','Player 2'),list(names.filter(n=>n!==values.a)),'Cristiano Ronaldo');
  field('metric',tr('İstatistik','Statistic'),[tr('Gol','Goals'),tr('Asist','Assists'),tr('Dakika','Minutes'),tr('Sarı kart','Yellow cards'),tr('Maç','Appearances'),tr('Gol + asist','Goals + assists')].map((n,i)=>[i,n]),0);
  const age1=H.records(data,values.a,'age'),age2=H.records(data,values.b,'age');
  const axis=[['year',tr('Sezon','Season')]];
  if(Object.keys(age1).some(y=>age2[y]))axis.push(['age',tr('Aynı yaşta','At the same age')]);
  field('axis',tr('Karşılaştırma','Compare by'),axis,'year');
  const years=values.axis==='age'?Object.keys(age1).filter(y=>age2[y]):Object.keys({...data.players[values.a],...data.players[values.b]}).sort();
  range(years)
 }else{
  field('l',tr('Turnuva','Competition'),leagues,'TUR-SL');
  if(mode==='titles')range(data.titles[values.l].map(r=>r[0]));
  if(mode==='season'||mode==='what'){
   const chooseYear=(id,l,def)=>field(id,tr('Sezon','Season'),list(Object.keys(data.tables[l]).reverse(),H.season),def);
   chooseYear('y',values.l,2023);
   if(mode==='what'){
    field('a',tr('Takım 1','Team 1'),list(H.points(data,values.l,values.y).map(t=>t.n)));
    field('l2',tr('İkinci takımın ligi','Second competition'),leagues,'ENG-PL');
    chooseYear('y2',values.l2,2015);
    field('b',tr('Takım 2','Team 2'),list(H.points(data,values.l2,values.y2).filter(t=>values.y!==values.y2||t.n!==values.a).map(t=>t.n)));
    field('seed',tr('Senaryo','Scenario'),list([1,2,3,4,5,6,7,8,9,10]),1);
   }
  }
  if(mode==='duel'){
   const games=Object.values(data.games[values.l]).flat();
   const names=g=>[...new Set(g.flatMap(m=>[m.h,m.a]))].sort((a,b)=>a.localeCompare(b,lang));
   field('a',tr('Takım 1','Team 1'),list(names(games)),'Galatasaray');
   field('b',tr('Takım 2','Team 2'),list(names(games.filter(m=>[m.h,m.a].includes(values.a))).filter(n=>n!==values.a)),'Fenerbahçe');
   range([...new Set(H.duel(data,values).map(m=>m.date.slice(0,4)))])
  }
 }
 field('duration',tr('Süre','Length'),list([15,30,45,60,90],n=>n+' s'),30,true);
 field('quality',tr('Çözünürlük','Resolution'),list(['720','1080','1440'],n=>n+'p'),1080,true);
 field('fps','FPS',list([30,60]),30,true);
 field('audio',tr('Ses efektleri','Sound effects'),[[1,tr('Açık','On')],[0,tr('Kapalı','Off')]],1,true);
 preview()
}
const cache=new Map();
async function image(src){
 if(!src)return null;
 if(!cache.has(src))cache.set(src,new Promise(resolve=>{
  const img=new Image();img.onload=()=>{
   try{
    const tmp=document.createElement('canvas'),k=Math.min(1,480/Math.max(img.width,img.height));
    const w=tmp.width=Math.ceil(img.width*k),h=tmp.height=Math.ceil(img.height*k),c=tmp.getContext('2d');
    c.drawImage(img,0,0,w,h);
    const px=c.getImageData(0,0,w,h).data;
    let l=w,r=-1,b=-1,t=h;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px[(y*w+x)*4+3]>16){
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=y;
    }
    if(r>=l)img.crop=[l/k,t/k,(r-l+1)/k,(b-t+1)/k];
   }finally{resolve(img)}
  };img.onerror=()=>resolve(null);img.src=src;
 }));
 return cache.get(src)
}
async function preview(){
 const id=++serial;film=null;$('export').disabled=true;message(tr('Hazırlanıyor…','Loading…'));
 try{
  const project=H.build(data,{mode,lang,...values,...options});
  const names=new Set([values.a,values.b,...project.frames.flatMap(f=>f.rank?.slice(0,9).map(t=>t.n)||[])].filter(Boolean));
  const comp={'TUR-SL':'tr.1','PRT-PL':'pt.1','ITA-SA':'it.1','ENG-PL':'en.1','FRA-L1':'fr.1','ESP-LL':'es.1','DEU-BL':'de.1','UEFA-CL':'ucl'}[project.options.l];
  const art={competition:comp&& !['players','what'].includes(mode)?await image('assets/competitions/'+comp+'.png'):null,avatar:await image('assets/next90sim-avatar.svg')};
  await Promise.all([...names].map(async n=>art[n]=await image(mode==='players'?data.faces[n]:data.logos[n])));
  if(id!==serial)return;
  film=project;images=art;elapsed=0;paint();
  $('headline').value=film.headline;$('desc').value=film.desc;
  $('scope').textContent=film.desc.split('\n\n')[1];
  $('export').textContent=tr('MP4 hazırla','Render MP4');$('export').disabled=false;message('9:16 · '+options.quality+'p · '+options.fps+' FPS')
 }catch(e){message(e.message)}
}
$('language').onclick=()=>{lang=lang==='tr'?'en':'tr';localStorage.setItem('history.lang',lang);render()};
for(const b of document.querySelectorAll('.copy'))b.onclick=async()=>{
 const el=$(b.dataset.copy);try{await navigator.clipboard.writeText(el.value)}catch{el.select();if(!document.execCommand('copy'))return}
 b.textContent=tr('Kopyalandı','Copied')
};
function lock(b){
 for(const id of ['tabs','settings','options','language','play','seek'])$(id).inert=b;
 $('export').textContent=b?tr('İptal','Cancel'):tr('MP4 hazırla','Render MP4')
}
$('export').onclick=async()=>{
 if(controller){controller.abort();return}
 if(!film)return;
 clear();stop();lock(true);controller=new AbortController();
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),audio=!!options.audio;
 const name=('next90sim-'+mode+'-'+film.title+'-'+lang).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').toLowerCase()+'.mp4';
 try{
  message(tr('Video hazırlanıyor…','Rendering…'));
  if(audio){ac??=new (window.AudioContext||window.webkitAudioContext)();await ac.resume()}
  const buffers=audio?{history:V.sound(ac,film)}:{};
  const job={canvas,quality:options.quality,orientation:'portrait',fps:options.fps,bitrate:({720:6,1080:12,1440:22})[options.quality]*1e6,speed:1,duration:options.duration,signal:controller.signal,downloadName:name,withAudio:audio,audioContext:ac,
  events:audio?[{type:'kickoff',elapsed:0,at:0,audioKey:'history',audioGain:1,audioDuration:options.duration}]:[],audioBuffers:buffers,draw:t=>V.draw(c,film,images,t),isCut:()=>false,onProgress:p=>message('MP4 · '+Math.floor(p*100)+'%')};
  media=await E.create(job);
  if(media.extension!=='mp4')throw Error(tr('MP4 desteklenmiyor.','MP4 unavailable.'));
  url=E.resultUrl(media);
  const link=$('download');link.href=url;link.download=name;link.hidden=false;link.textContent=tr('↓ Videoyu indir','↓ Download video');link.onclick=null;
  if(Next90VideoDelivery.ios(window)&&media.blob){
   const files=[new File([media.blob],name,{type:'video/mp4'})];
   if(navigator.canShare?.({files}))link.onclick=e=>{e.preventDefault();navigator.share({files}).catch(()=>link.onclick=null)}
  }
  message(tr('Video hazır','Video ready'))
 }catch(e){message(controller.signal.aborted?tr('İptal edildi','Cancelled'):tr('Video hazırlanamadı. Daha düşük çözünürlük dene. ','Try a lower resolution. ')+e.message)}
 finally{controller=null;lock(false);canvas.width=canvas.height=1}
};
try{
 const get=async url=>{const r=await fetch('assets/'+url);if(!r.ok)throw Error(url);return r.json()};
 const [d,encoded,pt]=await Promise.all([get('history-data.json?v=404'),get('quiz/matches.json?v=404'),get('history-portugal.json?v=405'),document.fonts.load('40px Barlow')]);
 const matches=await new Response(new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 data=H.parse(d,matches,pt);render()
}catch(e){message(tr('Arşiv açılamadı. ','Archive unavailable. ')+e.message)}
})();
