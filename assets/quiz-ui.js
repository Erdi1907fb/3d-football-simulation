(async()=>{
'use strict';
const $=id=>document.getElementById(id),Q=QuizEngine,V=QuizVideo,E=SekmeVideo;
const en=new URLSearchParams(location.search).get('lang')==='en',t=(a,b)=>en?b:a;
const status=s=>$('status').textContent=s,fail=e=>status(t('İşlem tamamlanamadı · ','Unable to finish · ')+e.message);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const button=(id,text,main=false)=>'<button type="button" id="'+id+'" class="'+(main?'primary':'')+'">'+text+'</button>';
const input=(id,title,value='',type='text',extra='')=>'<label>'+title+'<input type="'+type+'" id="'+id+'" value="'+esc(value)+'" '+extra+'></label>';
const number=(id,title,value,min,max,step=1)=>input(id,title,value,'number','min="'+min+'" max="'+max+'" step="'+step+'"');
const select=(id,title,values,multi=false)=>'<label>'+title+'<select id="'+id+'" '+(multi?'multiple':'')+'>'+Object.entries(Array.isArray(values)?Object.fromEntries(values.map(a=>[a,a])):values).map(([a,b])=>'<option value="'+esc(a)+'">'+esc(b)+'</option>').join('')+'</select></label>';
const fold=(title,html)=>'<details><summary>'+title+'</summary>'+html+'</details>',grid=html=>'<div class="grid">'+html+'</div>';
const read=(k,def=[])=>{try{return JSON.parse(localStorage.getItem('q374-'+k))||def}catch{return def}};
const save=(k,v)=>{try{localStorage.setItem('q374-'+k,JSON.stringify(v))}catch{status(t('Cihaz geçmişi kaydedilemedi.','Device history unavailable.'))}};
const fav=read('fav'),ban=read('ban'),history=read('history'),saved=read('templates',{});
document.documentElement.lang=en?'en':'tr';$('language').href=en?'?lang=tr':'?lang=en';$('language').textContent=en?'TR':'EN';
$('lead').textContent=t('Konu seç, soruları düzenle ve dikey videonu hazırla.','Choose a topic, edit the questions and export a vertical video.');
async function get(name){
 const r=await fetch('assets/quiz/'+name+'.json?v=387');if(!r.ok)throw Error(name+' · '+r.status);
 const bytes=Uint8Array.from(atob(await r.json()),v=>v.charCodeAt(0));
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
try{
if(!window.DecompressionStream)throw Error(t('Safari veya Chrome’u güncelle.','Please update Safari or Chrome.'));
const [d,p,w,m,crests,shirts]=await Promise.all(['facts','players','world','matches','crests','shirts'].map(get)),engine=Q.studio(d,p,w,m,crests,shirts);
const blocks=new Map();
async function asset(key){
 if(!key.startsWith('~'))return key;
 const name=key.slice(1),block=crests[name][1];
 if(!blocks.has(block))blocks.set(block,get('crest-'+block).catch(e=>{blocks.delete(block);throw e}));
 return 'data:image/webp;base64,'+(await blocks.get(block))[name];
}
const presets={
 'Viral Quick Quiz':{modes:['face','flag','badge'],sec:4},[t('Armayı tanı','Guess the Badge')]:{modes:['badge'],difficulty:'progressive',count:10},
 [t('Arma bulmacası','Badge Puzzle')]:{modes:['puzzle'],difficulty:'progressive',count:10},
 [t('Formayı tanı','Guess the Kit')]:{modes:['kit'],difficulty:'progressive',count:10},
 [t('Arma hafızası','Badge Memory')]:{modes:['memory'],difficulty:'progressive',count:10},
 'Football Legends':{tags:['Legend'],modes:['career','dna','face']},
 'World Cup Special':{comps:['WORLD_CUP'],categories:['International','Honours']},'Champions League Special':{comps:['UEFA-CL']},
 'European Football':{areas:['Europe']},'South American Football':{areas:['South America']},'National Teams Challenge':{modes:['nation','flag','hidden']},
 'Transfer Special':{categories:['Transfers']},'Premier League Quiz':{comps:['ENG-PL'],categories:['History','Honours']},
 'Süper Lig Quiz':{comps:['TUR-SL'],categories:['History','Honours']},'Hard Football Challenge':{difficulty:'2'},'Mixed Football':{},
 'Guess the Player Marathon':{modes:['face','points','dna','career'],count:10},'Football Millionaire':{score:'million',difficulty:'progressive',count:10},
 'Football Eliminator':{difficulty:'progressive',last:t('Hangi soruya kadar geldin?','How far did you get?')},...saved};
const levels={balanced:t('Dengeli','Balanced'),progressive:t('Giderek zorlaşan','Progressive'),0:t('Kolay','Easy'),1:t('Orta','Medium'),2:t('Zor','Hard'),3:t('Çok zor','Expert')};
const localized=(keys,tr)=>Object.fromEntries(keys.map((k,i)=>[k,en?k:tr[i]||k]));
const modeLabels=Object.fromEntries(Object.keys(Q.modes).map(k=>[k,Q.title(k,en?'en':'tr')]));
const comp=Object.fromEntries(engine.contests.map(k=>[k,(!en&&Q.compTR[k])||d.comp[k]]).sort((a,b)=>a[1].localeCompare(b[1])));
$('panel').innerHTML='<h2>01　'+t('Yarışma','Quiz')+'</h2>'+select('preset',t('Şablon','Preset'),Object.keys(presets))+
 grid(number('count',t('Soru','Questions'),5,1,30)+number('batch',t('Video adedi','Videos'),1,1,20)+select('lang',t('Video dili','Language'),{tr:'Türkçe',en:'English'})+select('format',t('Biçim','Format'),{abc:t('Seçenekli','Choice'),open:t('Açık uçlu','Open'),bool:t('Doğru / Yanlış','True / False')})+
 select('difficulty',t('Zorluk','Difficulty'),levels)+select('score',t('Puan','Scoring'),{normal:'100',double:t('Final ×2','Final ×2'),million:'Millionaire',none:t('Puansız','No points')}))+
 '<label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input id="hidePoints" type="checkbox" style="width:20px;height:20px;accent-color:#b1f951">'+t('Puanları gizle','Hide points')+'</label>'+
 grid(select('visual',t('Görsel efekt','Picture effect'),{blur:t('Bulanık','Blur'),mosaic:t('Mozaik','Mosaic'),plain:t('Efektsiz','None')})+
 select('unveil',t('Görsel açılışı','Reveal'),{steps:t('Adım adım','In steps'),fixed:t('Sabit','Fixed')})+
 number('steps',t('Adım sayısı','Steps'),5,2,10)+select('strength',t('Efekt yoğunluğu','Intensity'),{auto:t('Zorluğa göre','By difficulty'),light:t('Hafif','Light'),strong:t('Yoğun','Strong')}))+
 '<small>'+t('Soru sırasında arma ve forma yazıları gizlenir. Orijinal görsel cevapta gösterilir.','Club lettering is obscured during play. Originals appear on reveal.')+'</small>'+
 fold(t('Mekanizmalar ve filtreler','Modes and filters'),'<p>'+t('Boş seçim tümünü kapsar. Aynı grupta birden çok seçim yapabilirsin.','Leave empty for all. Select multiple entries per group.')+'</p>'+
 select('modes',t('Yarışma türü','Mode'),modeLabels,true)+grid(select('categories',t('Konu','Topic'),localized(Object.keys(engine.groups),['Futbolcular','Takımlar','Tarih','Milli takımlar','Transferler','Ödüller','İstatistik','Kurallar']),true)+select('comps',t('Lig ve kupa','Competitions'),comp,true)+
 select('nations',t('Ülke / milli takım','Country / team'),localized(engine.nations,engine.nations.map(engine.translate)),true)+select('areas',t('Kıta','Continent'),localized(['Africa','Asia','Europe','North America','South America','Oceania','Antarctica'],['Afrika','Asya','Avrupa','Kuzey Amerika','Güney Amerika','Okyanusya','Antarktika']),true)+select('positions',t('Mevki','Position'),localized(['GK','DF','MF','FW'],['Kaleci','Defans','Orta saha','Forvet']),true)+select('tags',t('Profil','Profile'),localized(['Legend','U23','Champion','Award','Portrait','2025/26'],['Efsane','2004 ve sonrası','Milli kupa kazananı','Ödül sahibi','Portreli','2025/26 kadrosu']),true)+
 number('from',t('İlk yıl','From'),0,0,2026)+number('to',t('Son yıl','To'),2026,1900,2026))+
 fold(t('Dünya Kupası istatistikleri','World Cup statistics'),grid(select('metrics',t('Ölçüt','Metric'),engine.metrics.map(a=>a[+en]).reduce((a,v,i)=>({...a,[i]:v}),{}),true)+select('stage',t('Aşama','Stage'),engine.stages.map(a=>a[+en]).reduce((a,v,i)=>({...a,[i]:v}),{}),true)))+
 input('search',t('Oyuncu, takım veya şehir · virgülle ayır','Player, club or city · comma separated'))+
 select('logic',t('Lig, ülke, profil ve ad grupları içinde','Within league, country, profile and name groups'),{or:t('VEYA','OR'),and:t('VE','AND')})+
 grid(number('easy',t('Kolay %','Easy %'),40,0,100)+number('hard',t('Zor + çok zor %','Hard + expert %'),15,0,100)+number('choices',t('Seçenek','Options'),4,2,4)+number('hints',t('İpucu','Hints'),5,0,6))+
 '<div id="weights"></div>'+button('reset',t('Filtreleri temizle','Clear filters')))+
 fold(t('Görüntü, süre ve ses','Picture, timing and sound'),select('theme',t('Tema','Theme'),Object.keys(V.themes))+grid(
 select('quality',t('Çözünürlük','Resolution'),{720:'720p',1080:'1080p',1440:'1440p'})+select('fps','FPS',{30:'30 FPS',60:'60 FPS'})+number('bitrate','Mbps',12,3,50)+number('ep',t('İlk dosya no.','First file number'),1,1,9999)+
 number('intro','Intro · s',1.5,0,8,.5)+number('sec',t('Soru · sn','Question · s'),6,2,20,.5)+number('reveal',t('Cevap · sn','Answer · s'),2,1,8,.5)+
 number('hintTime',t('İpucu · sn','Hint · s'),1,.2,6,.1)+number('speed',t('Animasyon ×','Animation ×'),1,.5,3,.25)+
 select('back',t('Zemin','Background'),{pitch:t('Saha','Pitch'),plain:t('Sade','Plain')})+select('font',t('Yazı tipi','Font'),['Barlow Condensed','Arial','Georgia'])+
 select('timer',t('Sayaç','Countdown'),{yes:t('Açık','On'),no:t('Kapalı','Off')})+
 number('music',t('Müzik %','Music %'),28,0,100)+number('fx',t('Efekt %','Effects %'),65,0,100))+
 input('first',t('Giriş metni','Opening')) )+
 fold(t('Video sonu · Etkileşim sorusu','Outro · Audience question'),
 select('prompt',t('Kapanış sorusu','Closing question'),{
 classic:t('Mevcut kapanış / özel metin','Classic / custom text'),
 knew:t('Kaçını bildiniz?','How many did you know?'),
 correct:t('Kaç doğru yaptınız?','How many did you get right?'),
 missed:t('Hangilerini bilemediniz?','Which ones did you miss?'),
 remembered:t('Neleri bildiniz?','Which ones did you know?')})+
 grid(select('wording',t('Metin uzunluğu','Question length'),{short:t('Kısa','Short'),medium:t('Orta','Medium'),long:t('Ayrıntılı','Detailed')})+
 number('outro',t('Kapanış · sn/sayfa','Outro · s/page'),2,0,10,.5))+
 '<p>'+t('Her sayfada en fazla 10 cevap. Birden fazla sayfada süre en az 3 sn. Gizlenen cevaplar ? olarak kalır.','Up to 10 answers per page. Multiple pages get at least 3 seconds each. Hidden answers stay marked with ?.')+'</p>'+
 input('last',t('Özel kapanış metni','Custom closing text'))+
 '<p class="accent" id="endingCopy" aria-live="polite"></p>'+button('seeEnding',t('Kapanışı önizle','Preview outro')))+
 fold(t('Şablon ve geçmiş','Templates and history'),input('custom',t('Yeni şablon adı','Preset name'))+button('save',t('Şablonu kaydet','Save template'))+
 select('limit',t('Tekrar engeli · son video','Exclude previous videos'),['30','10','100','500','0'])+select('book',t('Havuz','Pool'),{all:t('Tümü','All'),fav:t('Favoriler','Favorites')})+
 button('history',t('Geçmişi indir','Download history'))+button('unban',t('Kara listeyi temizle','Reset blacklist'))+'<div id="recent"></div>')+
 '<p id="capacity" class="accent"></p>'+button('make',t('Soruları hazırla','Generate questions'),true);
$('controls').innerHTML='<input type="range" id="seek" step=".02" min="0" value="0" aria-label="Video"><div class="actions">'+button('play','▶')+button('render',t('MP4 hazırla','Render MP4'),true)+button('all',t('Seriyi indir','Export series'))+button('stop','■')+'</div>';
$('panel').insertAdjacentHTML('beforebegin','<section id="encyclopedia">'+fold(t('Futbol ansiklopedisi · Ara','Football encyclopedia · Search'),
  grid(select('kind',t('Arşiv','Library'),{players:t('Futbolcular','Players'),clubs:t('Kulüpler','Clubs'),teams:t('Milli takımlar','National teams'),matches:t('Maçlar','Matches'),trophies:t('Şampiyonlar','Champions')})+input('lookup',t('İsim, takım veya yıl','Name, club or year'),'','search'))+'<small id="found"></small><div id="library"></div>')+'</section>');
const lookup=$('lookup'),library=$('library');
function browse(){
 const needle=lookup.value.trim().toLocaleLowerCase('tr'),type=$('kind').value;
 library.replaceChildren();
 const match=v=>String(v||'').toLocaleLowerCase('tr').includes(needle);
 let count=0;
 function add(title,lines,img='',search=''){
  if(count++>=12)return;
  const article=document.createElement('article');
  if(img){const el=document.createElement('img');el.loading='lazy';asset(img).then(src=>el.src=src).catch(()=>el.remove());article.append(el)}
  const name=document.createElement('b');name.textContent=title;article.append(name);
  const info=document.createElement('p');info.textContent=lines.filter(Boolean).join(' · ');article.append(info);
  if(search){
   const btn=document.createElement('button');btn.textContent=t('Filtreye ekle','Add filter');
   btn.onclick=()=>{$('search').value=[$('search').value,search].filter(Boolean).join(', ');capacity()};
   article.append(btn)
  }
  library.append(article)
 }
 const display=s=>en?s:engine.translate(s);
 if(type==='players')for(const x of p){
  if([x.n,x.nat,display(x.nat),x.id,...x.path.map(a=>a[1])].some(match))
   add(x.n,[display(x.nat),x.pos,x.b,x.h?x.h+' cm':'',x.c!=null?x.c+t(' milli maç',' caps'):'',x.g!=null?x.g+t(' gol',' goals'):'',x.path.map(a=>a[0]+' '+a[1]).join(' → '),x.id],x.img,x.n)
 }
 if(type==='clubs')for(const name of Object.keys(crests))if(match(name))add(name,[crests[name][0].toUpperCase()],'~'+name,name);
 if(type==='clubs')for(const [qid,n,f,city,ground,y] of d.clubs)if([n,city,ground,qid].some(match))add(n,[city,ground,y,qid],d.logos[n],n);
 if(type==='teams')for(const [n,code,conf,caps,goals,stadium] of d.teams)if([n,code,conf,display(n)].some(match))add(display(n),[code,conf,caps?t('Milli maç · ','Caps · ')+caps:'',goals?t('Gol · ','Goals · ')+goals:'',stadium,d.date]);
 if(type==='matches'){
  for(const v of [...w].reverse())if([v[1],v[2],v[3],v[6],display(v[2]),display(v[3])].some(match))
   add(display(v[2])+' '+v[4]+' – '+v[5]+' '+display(v[3]),[comp.WORLD_CUP,v[1],v[6],v[11].map(a=>a[0]+' '+a[1]).join(', ')]);
  for(const [c,date,h,a,x,y,,ground] of m)if([comp[c],date,h,a].some(match))add(h+' '+x+' – '+y+' '+a,[comp[c],date,ground])
 }
 if(type==='trophies')for(const [c,y,n] of d.titles)if([comp[c],y,n,display(n)].some(match))add(display(n),[comp[c],y],d.logos[n]);
 $('found').textContent=count+t(' kayıt · ilk 12',' records · first 12')
}
lookup.oninput=browse;$('kind').onchange=browse;
$('kind').closest('details').ontoggle=e=>{if(e.target.open)browse();else library.replaceChildren()};
const fields=()=>[...$('panel').querySelectorAll('select,input')].filter(el=>!['custom','preset','hidePoints'].includes(el.id));
const getOptions=()=>Object.fromEntries(fields().map(el=>[el.id,el.multiple?[...el.selectedOptions].map(x=>x.value):el.type==='number'?Math.min(+el.max,Math.max(+el.min,+el.value)):el.value]));
const initial={...getOptions(),lang:en?'en':'tr',difficulty:'balanced',fps:'60',quality:'1080',limit:'30'};
function weights(o={}){
 $('weights').innerHTML=getOptions().modes.map(k=>'<b>'+modeLabels[k]+'</b>'+grid(number('w_'+k,t('Ağırlık','Weight'),o['w_'+k]??1,0,100)+number('q_'+k,t('Adet hedefi','Target count'),o['q_'+k]||0,0,30))).join('');
}
function endingCopy(){
 const o=getOptions(),card=V.closing(o,sets[idx]?.length||o.count);
 $('wording').disabled=!card;
 $('last').closest('label').hidden=!!card;
 $('last').closest('label').style.display=card?'none':'';
 $('seeEnding').disabled=!o.outro;
 $('endingCopy').textContent=!o.outro?t('Kapanış kapalı','Outro off'):card?card.question+' '+card.cta:o.last||t('Otomatik kapanış','Automatic outro');
}
$('seeEnding').onclick=async()=>{
 try{
  await preview();
  if(current){position=current.slots.at(-1).end+Math.min(.6,current.config.outro*.8);draw();screen.scrollIntoView({block:'center',behavior:'smooth'})}
 }catch(e){fail(e)}
};
function apply(values){
 const o={...initial,...values};
 for(const el of fields())if(el.id in o){if(el.multiple){for(const opt of el.options)opt.selected=o[el.id].includes(opt.value)}else el.value=o[el.id]}
 $('hidePoints').checked=o.score==='none';
 weights(o);capacity();endingCopy();
}
function options(){
 const o=getOptions();o.weights={};o.quota={};o.now=Date.now();o.and=o.logic==='and';o.logos=d.logos;
 for(const k of o.modes){o.weights[k]=o['w_'+k];o.quota[k]=o['q_'+k]}
 if(o.book==='fav')o.favorites=fav;
 return {...o,music:o.music/100,fx:o.fx/100,countdown:o.timer==='yes'};
}
let bank,sets=[],idx=0,current,position=0,ac,node,frame,serial=0,busy=false,output,url,controller,flags;
const screen=$('screen'),ctx=screen.getContext('2d'),cache=new Map;
function capacity(){
 bank=engine.pool(options());
 const bins=Object.values(bank),lv=+$('difficulty').value;
 const n=bins.reduce((sum,b)=>sum+(Number.isInteger(lv)?b[lv].length:b.reduce((s,a)=>s+a.length,0)),0);
 $('capacity').textContent=t('Yaklaşık aday sayısı · ','Approximate candidates · ')+n.toLocaleString()+t('  /  Son kontrol seçimde yapılır.','  /  Validated on selection.');
}
function stop(){cancelAnimationFrame(frame);frame=0;node?.stop();node=null;$('play').textContent='▶'}
function clearFile(){if(url)Next90VideoDelivery.release(window,url);url=null;output?.dispose?.();output=null;$('files').replaceChildren()}
function draw(){if(!current)return;current.draw(ctx,position);$('seek').value=position}
async function preview(time=0){
 endingCopy();const gen=++serial;stop();clearFile();current=null;
 const rows=sets[idx];if(!rows?.length){ctx.clearRect(0,0,540,960);status(t('Yeni bir soru ekle.','Add another question.'));return}
 const o=options();o.ep+=idx;
 const wanted=new Set(['assets/next90sim-avatar.svg',...rows.flatMap(q=>q.images.concat(q.hintImages||[],q.hideAnswer?[]:q.after)).filter(Boolean)]);
 for(const key of cache.keys())if(!wanted.has(key))cache.delete(key);
 if([...wanted].some(k=>k.startsWith('@')))flags??=await get('flags');
 await document.fonts.load('700 50px "Barlow Condensed"');
 await Promise.all([...wanted].map(async key=>{
  if(cache.has(key))return;
  const img=new Image();img.src=key.startsWith('@')?flags[key.slice(1)]:await asset(key);
  try{await img.decode()}catch{throw Error(t('Görsel açılamadı · ','Image unavailable · ')+key)}
  if(gen===serial)cache.set(key,img);
 }));
 if(gen!==serial)return;
 current=V.show(rows,o,cache);current.config=o;
 $('seek').max=current.duration;position=Math.min(time,current.duration);draw();
 status(t('Hazır','Ready')+' · '+rows.length+' / '+o.count+' · '+current.duration.toFixed(1)+' s');
}
function refresh(time){preview(time).catch(fail)}
function block(){
 const o=options();return ban.concat(+o.limit?history.slice(-o.limit).flatMap(h=>h.items.map(q=>q.id)):[],sets.flat().map(q=>q.id));
}
function make(){
 if(busy)return;
 const o=options();capacity();if(o.easy+o.hard>100)return status(t('Oranlar %100’ü geçiyor.','Weights exceed 100%.'));
 const next=[],skip=block();
 for(let j=0;j<o.batch;j++){
  const items=engine.generate(o,skip,Date.now()+j,bank);
  if(!items.length)break;next.push(items);skip.push(...items.map(q=>q.id));
 }
 if(!next.length)return status(t('Bu filtrelerle yeni soru yok. Seçimi genişlet.','No more questions. Broaden your filters.'));
 sets=next;idx=0;edit();refresh();
}
function download(data,name){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function recent(){$('recent').textContent=history.slice(-3).flatMap(h=>h.items.map(q=>q.text)).join(' • ')}
function edit(){
 const rows=sets[idx],hidden=rows.flatMap((q,i)=>q.hideAnswer?['#'+(i+1)]:[]);
 const summary=(q,j)=>(j+1)+'. '+q.text+' · '+(q.hideAnswer?t('Yorumlara bırak','Comments'):q.answer);
 $('edit').innerHTML='<h2>02　'+t('Soru akışı','Storyboard')+'</h2>'+select('episode',t('Video','Video'),Object.fromEntries(sets.map((s,i)=>[i,'Video '+(i+options().ep)+' · '+s.length])))+
 '<p>'+t('Yorumlara bırakılan sorular','Questions for the comments')+' · '+hidden.length+' / '+rows.length+'</p>'+
 grid(button('showAll',t('Tüm cevapları göster','Show all answers'))+button('hideAll',t('Tümünü yorumlara bırak','Hide all answers')))+
 rows.map((q,j)=>fold(esc(summary(q,j)),
 select('visibility'+j,t('Videoda cevap','Answer in video'),{show:t('Göster','Show'),hide:t('Gizle ve yorumlarda sor','Hide and ask in the comments')})+
 '<small>'+esc([Q.title(q.mode,en?'en':'tr'),levels[q.level],q.date,q.season||'',q.stars!=null?'★ '+q.stars:''].filter(Boolean).join(' · '))+'</small><p>'+
 [...q.images,q.after].filter(Boolean).map(u=>u.startsWith('~')?esc(u.slice(1)):u.startsWith('@')?esc(u):'<img alt="" src="'+esc(u)+'">').join(' ')+' <a target="_blank" rel="noopener" href="'+esc(q.source)+'">'+t('Kaynak ↗','Source ↗')+'</a></p>'+
 input('text'+j,t('Soru','Question'),q.text)+input('answer'+j,t('Cevap','Answer'),q.answer)+input('options'+j,t('Tüm seçenekler · | ile ayır','All choices · separate with |'),q.options.join('|'))+
 input('hints'+j,t('İpuçları · |','Hints · |'),q.hints.join('|'))+input('detail'+j,t('Açıklama','Explanation'),q.detail)+number('seconds'+j,t('Süre','Seconds'),q.seconds||options().sec,2,20,.5)+
 input('image'+j,t('Görseli değiştir','Replace image'),'','file','accept="image/png,image/jpeg,image/webp"')+
 '<div class="actions">'+[['check',t('Kontrol','Check')],['jump','▶'],['up','↑'],['down','↓'],['swap','↻'],['fav',fav.includes(q.id)?'★':'☆'],['ban',t('Engelle','Block')],['remove','✕']].map(([a,b])=>button(a+j,b)).join('')+'</div>')).join('')+
 button('plus',t('+ Yeni soru','+ Another'))+button('manual',t('+ Elle ekle','+ Custom'))+
 '<p>'+t('Düzenlenen metinleri ve görsellerin yayın haklarını kontrol et. Verilerde kaynak hataları olabilir.','Check edited prompts and image rights before posting. Sources may contain errors.')+'</p>'+
 fold(t('Paylaşım metni','Post copy'),['tr','en'].map(l=>'<textarea readonly>'+esc((l==='tr'?'⚽ Futbol testi · Kaç doğru yaptın?':'⚽ Football quiz · How many did you get right?')+'\n'+(hidden.length?hidden.join(' ')+(l==='tr'?' · Yanıtını yorumlara yaz!':' · Answer in the comments!')+'\n':'')+[...new Set(rows.map(q=>q.mode==='points'&&$('hidePoints').checked?(l==='tr'?'İpuçlarından tanı':'Guess from clues'):Q.title(q.mode,l)))].join(' • ')+'\n#FootballQuiz #next90sim #Shorts\n'+[...new Set(rows.map(q=>q.source))].join(' ')+'\nOpenFootballBase, Wikipedia contributors, © 2023 Joshua C. Fjelstul, Ph.D. · Adapted data CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/')+'</textarea>').join(''));
 $('episode').value=idx;$('episode').onchange=e=>{idx=+e.target.value;edit();refresh()};
 function visibility(j,hide){
  const at=current?.slots[j]?.answer??0;
  if(j==null)rows.forEach(q=>q.hideAnswer=hide);else rows[j].hideAnswer=hide;
  edit();
  if(j!=null)$('visibility'+j).closest('details').open=true;
  refresh(at);
 }
 $('showAll').onclick=()=>visibility(null,false);
 $('hideAll').onclick=()=>visibility(null,true);
 function add(j){
  const q=engine.generate({...options(),count:1},block(),Date.now(),bank)[0];
  if(!q)return status(t('Yeni soru kalmadı.','No more questions.'));
  q.hideAnswer=!!rows[j]?.hideAnswer;rows[j]=q;edit();refresh()
 }
 $('plus').onclick=()=>add(rows.length);
 $('manual').onclick=()=>{
  const text=prompt(t('Soru','Question')),answer=prompt(t('Doğru cevap','Answer')),source=prompt(t('Kaynak URL','Source URL'));
  if(text&&answer&&/^https?:\/\//i.test(source)){rows.push({text,answer,truth:answer,id:'custom:'+text,mode:'custom',source,images:[],options:[],hints:[],comps:[],date:new Date().toISOString().slice(0,10)});edit();refresh()}
 };
 rows.forEach((q,j)=>{
  $('visibility'+j).value=q.hideAnswer?'hide':'show';
  $('visibility'+j).onchange=e=>visibility(j,e.target.value==='hide');
  for(const k of ['text','answer','options','hints','detail','seconds'])$(k+j).onchange=e=>{
   const v=e.target.value.trim();
   q[k]=['options','hints'].includes(k)?v.split('|').map(a=>a.trim()).filter(Boolean):k==='seconds'?Math.max(2,Math.min(20,+v)):v;
   if(k==='answer'&&q.mode==='custom')q.truth=v;
   e.target.closest('details').querySelector('summary').textContent=summary(q,j);
   refresh(current?.slots[j].start||0)
  };
  $('image'+j).onchange=e=>{const f=e.target.files[0];if(!f||!['image/png','image/webp','image/jpeg'].includes(f.type))return;
   const rd=new FileReader();rd.onload=()=>{q.images=[rd.result];q.after='';edit();refresh()};rd.readAsDataURL(f)};
  $('jump'+j).onclick=()=>{stop();position=current?.slots[j].start||0;draw()};
  $('check'+j).onclick=()=>alert((Q.valid(q)?t('Kayıtla eşleşiyor','Matches record'):t('Cevap veya seçenekleri düzelt','Check answer or choices'))+' · '+q.truth);
  $('fav'+j).onclick=e=>{const n=fav.indexOf(q.id);if(n<0)fav.push(q.id);else fav.splice(n,1);save('fav',fav);e.target.textContent=n<0?'★':'☆'};
  $('swap'+j).onclick=()=>add(j);
  for(const a of ['up','down','remove','ban'])$(a+j).onclick=()=>{
   if(a==='ban'){ban.push(q.id);save('ban',ban)}
   const k=j+(a==='up'?-1:1);
   if(a==='remove'||a==='ban')rows.splice(j,1);else if(rows[k])[rows[j],rows[k]]=[rows[k],rows[j]];
   edit();refresh()
  }
 });
}
$('make').onclick=make;
let lastScoring='normal';
$('panel').onchange=e=>{
 if(e.target.id==='hidePoints'||e.target.id==='score'){
  if(e.target.id==='hidePoints')$('score').value=e.target.checked?'none':lastScoring;
  $('hidePoints').checked=$('score').value==='none';
  if(!$('hidePoints').checked)lastScoring=$('score').value;
  edit();refresh(position);return
 }
 if(e.target.id==='preset'){
  const {prompt,wording,outro}=getOptions();
  apply({lang:$('lang').value,prompt,wording,outro,...presets[e.target.value],...($('hidePoints').checked?{score:'none'}:{})});
  if(!$('hidePoints').checked)lastScoring=$('score').value;
  make();return
 }
 if(['prompt','wording','outro','last'].includes(e.target.id)){
  const o=options(),card=V.closing(o,sets[idx]?.length||o.count);
  if(card&&['prompt','wording'].includes(e.target.id))$('outro').value=card.seconds;
  endingCopy();refresh(position);return
 }
 if(e.target.id==='modes')weights();
 if(e.target.id==='lang'){
 const lang=$('lang').value;
 for(const list of sets)for(const q of list)if(q.mode!=='custom'&&q.index!=null){
  const alt=engine.question(q.mode,q.index,{...options(),lang},q.seed);
  if(alt)Object.assign(q,alt);
 }
 edit();refresh();return
}
 capacity();refresh(position)
};
$('reset').onclick=()=>apply({lang:$('lang').value});
$('save').onclick=()=>{const k=$('custom').value.trim();if(!k||k in presets)return;saved[k]=presets[k]=getOptions();save('templates',saved);$('preset').add(new Option(k,k));$('preset').value=k};
$('unban').onclick=()=>{ban.length=0;save('ban',ban)};
$('history').onclick=()=>download(new Blob([JSON.stringify(history)],{type:'application/json'}),'quiz-history.json');
$('seek').oninput=e=>{stop();position=+e.target.value;draw()};
async function sound(){
 if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)({sampleRate:48000});
 await ac.resume();return ac;
}
$('play').onclick=async()=>{
 if(!current||busy)return;if(frame)return stop();
 try{
  if(position>=current.duration)position=0;
  if(current.config.music||current.config.fx){
   await sound();node=ac.createBufferSource();node.buffer=current.audio(ac);node.connect(ac.destination);node.start(0,position);
  }
  const base=performance.now()/1000-position;$('play').textContent='Ⅱ';
  function tick(){position=Math.min(current.duration,performance.now()/1000-base);draw();if(position>=current.duration)stop();else frame=requestAnimationFrame(tick)}
  tick()
 }catch(e){fail(e)}
};
async function render(all){
 if(!current||busy)return;
 stop();busy=true;controller=new AbortController();
 const lock=b=>{for(const k of ['panel','edit','play','render','seek','all'])$(k).inert=b};
 lock(true);
 try{
  if(!window.Mediabunny)await new Promise((res,rej)=>{const s=document.createElement('script');s.src='assets/vendor/mediabunny.js?v=183';s.onload=res;s.onerror=()=>rej(Error('Media'));document.head.append(s)});
  for(const j of all?sets.keys():[idx]){
   idx=j;edit();await preview();const target=current,o=target?.config;
   if(!target||!sets[j].every(Q.valid))throw Error(t('Cevapları kontrol et.','Check the answers.'));
   if(target.duration>210)throw Error(t('Videoyu 210 saniyeye kısalt veya böl.','Split the video into parts of up to 210s.'));
   const canvas=document.createElement('canvas'),context=canvas.getContext('2d'),audio=!!(o.fx||o.music);
   if(audio)await sound();
   const name='next90sim-quiz-'+o.lang+'-'+o.ep+'.mp4';
   output=await E.create({canvas,quality:o.quality,orientation:'portrait',fps:+o.fps,bitrate:o.bitrate*1e6,speed:1,duration:target.duration,signal:controller.signal,downloadName:name,withAudio:audio,audioContext:ac,
    events:audio?[{type:'kickoff',elapsed:0,at:0,audioKey:'quiz',audioGain:1,audioDuration:target.duration}]:[],audioBuffers:audio?{quiz:target.audio(ac)}:{},
    draw:t=>target.draw(context,t),isCut:()=>false,onProgress:p=>status('Video '+o.ep+' · '+Math.round(p*100)+'%')});
   if(output.extension!=='mp4')throw Error(t('Bu cihazda MP4 desteklenmiyor. Chrome’u dene.','MP4 unavailable. Try Chrome.'));
   url=E.resultUrl(output);const a=document.createElement('a');a.href=url;a.download=name;a.textContent='↓ '+name;$('files').replaceChildren(a);
   if(Next90VideoDelivery.ios(window)&&output.blob){const files=[new File([output.blob],name,{type:'video/mp4'})];if(navigator.canShare?.({files}))a.onclick=e=>{e.preventDefault();navigator.share({files}).catch(()=>a.onclick=null)}}
   history.push({date:new Date().toISOString(),name,items:sets[j].map(({id,text,answer})=>({id,text,answer}))});save('history',history);recent();
   if(all){a.click();await new Promise(r=>setTimeout(r,1200))}
   status(t('Video hazır · ','Video ready · ')+name);
  }
 }catch(e){fail(e)}finally{busy=false;lock(false)}
}
$('render').onclick=()=>render(false);$('all').onclick=()=>render(true);$('stop').onclick=()=>{stop();controller?.abort()};
window.addEventListener('pagehide',()=>{stop();clearFile()});
apply(presets['Viral Quick Quiz']);recent();make()
}catch(e){fail(e)}
})();
