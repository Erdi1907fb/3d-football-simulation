(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const V=window.Next90BasketballVideo;
  const A=window.Next90BasketballAudio;
  const E=window.SekmeVideo;
  const words={
    back:['← Ana sayfa','← Home'],heading:['Basketbol tahmini','Basketball forecasts'],
    subtitle:['NBA ve EuroLeague fikstüründen maç seçip dikey tahmin videosu hazırla.','Select NBA and EuroLeague fixtures to create a vertical forecast video.'],
    gamesHeading:['Maç seçimi','Match selection'],date:['Maç günleri · Türkiye saati','Game days · Istanbul time'],
    load:['Önümüzdeki 8 günün maçlarını getir','Load the next 8 days of games'],
    layout:['Video düzeni','Video layout'],single:['Tek maç','Single match'],
    league:['Çoklu maç · tek lig','Multiple matches · one league'],mixed:['Çoklu maç · iki lig','Multiple matches · both leagues'],
    competition:['Turnuva','Competition'],preview:['Önizlemeyi hazırla','Prepare preview'],
    outHeading:['Video önizleme','Video preview'],play:['Oynat','Play'],pause:['Durdur','Pause'],
    videoLang:['Video dili','Video language'],quality:['Çözünürlük','Resolution'],
    sound:['Salon ve saha sesi','Arena and court audio'],export:['MP4 hazırla','Prepare MP4'],cover:['PNG kapak','PNG cover'],
    cancel:['İptal','Cancel'],download:['Videoyu kaydet','Save video'],
    postTitle:['Video başlığı','Video title'],copyTitle:['Başlığı kopyala','Copy title'],
    postDescription:['Video açıklaması','Video description'],copyDescription:['Açıklamayı kopyala','Copy description']
  };
  let lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'tr';
  const tr=(a,b)=>lang==='tr'?a:b;
  const timeFormat=(options)=>new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-GB',{timeZone:'Europe/Istanbul',...options});
  let catalog,logos={},rows=[],selected=new Set(),show=null,position=0,playing=false,was=0;
  let loading=false,controller=null,output=null,outputUrl=null,mediaReady=null,activeDate='';
  const dates=new Set();
  let previewAudio=null,previewTrack=null,previewSource=null,previewSoundRevision=0,animation=0;
  const ctx=$('screen').getContext('2d');
  function message(id,value){$(id).textContent=value;}
  const heading=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
  function releaseOutput(){
    if(outputUrl) window.Next90VideoDelivery.release(window,outputUrl);
    Promise.resolve(output?.dispose?.()).catch(()=>{});
    output=null;outputUrl=null;$('download').hidden=true;$('download').removeAttribute('href');
  }
  window.addEventListener('pagehide',()=>{
    stopPreview();releaseOutput();previewAudio?.close().catch(()=>{});
  });
  function initialCanvas() {
    const g=ctx.createLinearGradient(0,0,540,960);g.addColorStop(0,'#183d48');g.addColorStop(1,'#0b151e');
    ctx.fillStyle=g;ctx.fillRect(0,0,540,960);
    ctx.strokeStyle='#8fdcc73d';ctx.lineWidth=3;
    ctx.strokeRect(47,213,444,532);ctx.beginPath();ctx.arc(270,479,119,0,Math.PI*2);ctx.stroke();
    ctx.font='700 42px Barlow Condensed, system-ui';ctx.textAlign='center';ctx.fillStyle='#e7f5f9';
    ctx.fillText(tr('Maç seç','Select a match'),270,493);
  }
  function applyLang(){
    document.documentElement.lang=lang;$('language').textContent=lang==='tr'?'EN':'TR';
    for(const e of document.querySelectorAll('[data-i]')){
      if(e.id==='play'&&playing){e.textContent=tr(...words.pause);continue;}
      e.textContent=tr(...words[e.dataset.i]);
    }
    if(!show)initialCanvas();
  }
  function mapped(row){return {...row,homeTeam:catalog.teams[row.league][row.home],awayTeam:catalog.teams[row.league][row.away]};}
  const fixtureKey=r=>r.league+'-'+r.id;
  const forLeague=()=>rows.filter(r=>$('mode').value==='mixed'||r.league===$('league').value);
  function selectedRows(){return rows.filter(r=>selected.has(fixtureKey(r))).map(mapped);}
  function resetDays(){
    dates.clear();
    const first=forLeague()[0]?.day;
    if(first)dates.add(first);
  }
  function drawDays(){
    const days=[...new Set(forLeague().map(r=>r.day))];
    const root=$('days');root.replaceChildren();
    $('dayFilter').hidden=!days.length;
    for(const day of days){
      const label=heading('label',''),input=document.createElement('input');
      input.type=$('mode').value==='single'?'radio':'checkbox';input.name='basketball-day';input.checked=dates.has(day);
      input.disabled=!!controller||loading;
      input.onchange=()=>{
        if(input.type==='radio')dates.clear();
        if(input.checked)dates.add(day);else dates.delete(day);
        for(const r of rows)if(!dates.has(r.day))selected.delete(fixtureKey(r));
        invalidate();drawDays();drawFixtures();drawAnalysis();updateCopy();
      };
      const text=timeFormat({weekday:'short',day:'numeric',month:'short'}).format(new Date(day+'T12:00:00Z'));
      label.append(input,document.createTextNode(text));root.append(label);
    }
  }
  function updateCopy(){
    const matches=selectedRows();
    $('postCopy').hidden=!matches.length;
    message('copyStatus','');
    if(!matches.length){$('postTitle').value=$('postDescription').value='';return;}
    const copy=V.postCopy(matches,$('videoLang').value,$('mode').value,activeDate);
    $('postTitle').value=copy.title;$('postDescription').value=copy.description;
  }
  async function copyField(id){
    const field=$(id);
    try{
      if(!navigator.clipboard)throw Error('clipboard');
      await navigator.clipboard.writeText(field.value);
      message('copyStatus',tr('Kopyalandı.','Copied.'));
    }catch{
      field.focus();field.select();
      const copied=document.execCommand('copy');
      message('copyStatus',copied?tr('Kopyalandı.','Copied.'):tr('Metni seçip kopyalayabilirsin.','Select and copy the text.'));
    }
  }
  function invalidate(){
    stopPreview();releaseOutput();show=null;position=0;
    $('seek').value='0';$('seek').disabled=$('play').disabled=$('export').disabled=$('cover').disabled=true;
    $('play').textContent=tr(...words.play);message('outputStatus','');initialCanvas();
  }
  function builtInLogo(id){return logos[id]?.src;}
  function drawFixtures(){
    const mode=$('mode').value;
    $('league').parentElement.hidden=mode==='mixed';
    const visible=forLeague().filter(x=>dates.has(x.day));
    $('fixtureList').replaceChildren();
    let previousDay='';
    for(const row of visible){
      if(previousDay!==row.day){
        previousDay=row.day;
        const date=timeFormat({weekday:'long',day:'numeric',month:'long'}).format(new Date(row.day+'T12:00:00Z'));
        const group=heading('h3',date);group.className='fixture-day';$('fixtureList').append(group);
      }
      const r=mapped(row),key=fixtureKey(r);
      const item=document.createElement('label');item.className='fixture';
      const control=document.createElement('input');control.type=mode==='single'?'radio':'checkbox';
      control.name='basketball-match';control.checked=selected.has(key);control.disabled=!!controller||!r.projection;
      control.onchange=()=>{
        if(control.checked){
          if(mode==='single')selected.clear();
          if(selected.size>=10){control.checked=false;message('fixtureStatus',tr('Bir videoda en fazla 10 maç seçilebilir.','Select up to 10 matches per video.'));return;}
          selected.add(key);
        }else selected.delete(key);
        invalidate();drawFixtures();drawAnalysis();updateCopy();
      };
      const clock=heading('small',timeFormat({hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(r.kickoff*1000)));
      const names=heading('b','');
      for(const [id,t] of [[r.home,r.homeTeam],[r.away,r.awayTeam]]){
        if(names.childNodes.length) names.append(document.createTextNode(' – '));
        const src=builtInLogo(r.league+'-'+id);
        if(src){const img=new Image();img.src=src;img.alt='';names.append(img);}
        names.append(document.createTextNode(t.short));
      }
      const leagueName=V.themes[r.league].label;
      names.append(heading('small',leagueName+(r.listing===leagueName?'':' · '+r.listing)+(r.projection?'':' · '+tr('Yeterli takım verisi yok','Insufficient team data'))));
      item.append(control,clock,names);$('fixtureList').append(item);
    }
    if(!controller&&!loading) message('fixtureStatus',visible.length?
      tr(`${visible.length} maç · ${selected.size} seçili`,`${visible.length} games · ${selected.size} selected`):
      tr('Bu tarih ve ligde yaklaşan maç bulunamadı.','No upcoming game for this date and league.'));
    $('preview').disabled=!!controller||!selectedRows().every(x=>x.projection)||!selected.size;
  }
  function drawAnalysis(){
    const root=$('analysis');root.replaceChildren();
    for(const r of selectedRows()){
      if(!r.projection)continue;
      const box=document.createElement('section');box.className='analysis-match';
      const display=V.scenario(r).score;
      box.append(heading('h3',r.homeTeam.short+' – '+r.awayTeam.short),
        heading('p',tr('Skor senaryosu','Score scenario')+' · '+display.join(' – ')),
        heading('small',tr('Ev sahibi galibiyet tahmini','Estimated home win')+' · %'+r.projection.homeWin));
      const detail=document.createElement('details');detail.append(heading('summary',tr('Sezon verileri ve kadrolar','Season evidence and rosters')));
      r.projection.teams.forEach((v,i)=>{
        const team=i?r.awayTeam:r.homeTeam;
        const list=document.createElement('ul');
        const coach=team.coach?' · '+team.coach:'';
        detail.append(heading('h3',team.name+coach),heading('small',
          tr(`${v.played} maç · ${v.wins} galibiyet · ${v.pf} atılan / ${v.pa} yenilen sayı`,
            `${v.played} games · ${v.wins} wins · ${v.pf} scored / ${v.pa} allowed`)),
          heading('small',tr(`Galibiyet oranı sırası: ${v.rank} · Son maçtan beri ${v.rest} gün`,
            `Win percentage rank: ${v.rank} · ${v.rest} days since last game`)));
        const statLabels={rebounds:['Ribaund','Rebounds'],assists:['Asist','Assists'],turnovers:['Top kaybı','Turnovers'],
          threePointFieldGoalsMade:['Üçlük','Three-pointers'],fouls:['Faul','Fouls'],freeThrowPct:['Serbest atış %','Free-throw %']};
        for(const [key,[a,b]] of Object.entries(statLabels))if(v.metrics[key]!=null)list.append(heading('li',tr(a,b)+' · '+v.metrics[key]));
        if(v.leaders.length)list.append(heading('li',(v.boxGames?tr(`${v.boxGames} maçın istatistiklerinden oyuncu sayı ortalamaları`,`Player scoring averages from ${v.boxGames} box scores`):tr('Sayı lideri olduğu maçlardaki ortalama','Average when leading the team in scoring'))+' · '+v.leaders.map(p=>p.name+' '+p.points+' ('+p.games+')').join(' / ')));
        for(const p of team.players||[])list.append(heading('li',[p.number,p.name,p.position].filter(x=>x!=null&&x!=='').join(' · ')));
        detail.append(list);
      });
      root.append(box);box.append(detail);
    }
  }
  async function refresh(){
    if(loading||controller)return;
    loading=true;$('load').disabled=true;
    selected.clear();dates.clear();rows=[];invalidate();$('fixtureList').replaceChildren();drawDays();drawAnalysis();updateCopy();
    message('fixtureStatus',tr('Fikstür ve sezon verileri yükleniyor…','Loading fixtures and season data…'));
    try{
      const r=await fetch('basketbol-api.php',{cache:'no-store'});
      if(!r.ok)throw Error('feed');
      const data=await r.json();
      if(data.reviews){reviews=data.reviews;drawReviews()}
      activeDate=data.date;rows=data.rows;resetDays();loading=false;drawDays();drawFixtures();
    }catch{message('fixtureStatus',tr('Fikstür alınamadı. Maçları yeniden getirmeyi dene.','Could not load fixtures. Try loading games again.'));}
    finally{loading=false;$('load').disabled=false;}
  }
  function build(){
    if(!selected.size)return;
    stopPreview();releaseOutput();previewTrack=null;
    show=V.makeShow(selectedRows(),{lang:$('videoLang').value,day:activeDate,mode:$('mode').value,logos});
    position=0;playing=false;$('seek').max=String(show.duration);$('seek').value='0';
    $('seek').disabled=$('play').disabled=$('export').disabled=$('cover').disabled=false;
    show.draw(ctx,0);
    message('outputStatus',tr('Bu video bir maç önü tahmin senaryosudur.','This video shows a pre-game forecast scenario.'));
  }
  function tick(t){
    if(!playing||!show)return;
    position=Math.min(show.duration,position+(t-was)/1000);was=t;show.draw(ctx,position);$('seek').value=String(position);
    if(position<show.duration)animation=requestAnimationFrame(tick);
    else{stopPreview();$('play').textContent=tr(...words.play);}
  }
  function name(ext){
    const mode=$('mode').value,lg=mode==='mixed'?'karma-basketbol':$('league').value;
    const match=show?.games.length===1?'-'+(show.games[0].homeTeam.code+'-'+show.games[0].awayTeam.code).toLowerCase():'';
    return ['next90sim',lg+match,show?.games[0]?.day||activeDate,$('videoLang').value].join('-')+'.'+ext;
  }
  function saveBlob(blob,filename){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function media(){
    if(window.Mediabunny)return;
    mediaReady??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='assets/vendor/mediabunny.js?v=183';
      script.onload=resolve;script.onerror=()=>{mediaReady=null;reject(Error('MP4 encoder'));};document.head.append(script);
    });
    return mediaReady;
  }
  function stopPreviewSound(){
    previewSoundRevision++;
    if(previewSource){try{previewSource.stop();}catch{}previewSource.disconnect();previewSource=null;}
  }
  async function startPreviewSound(){
    stopPreviewSound();
    if(!$('sound').checked)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    const revision=previewSoundRevision;
    try{
      previewAudio??=new Audio();
      previewAudio.resume().catch(()=>{});
      const track=await(previewTrack??=A.makeTrack(previewAudio,show));
      if(revision!==previewSoundRevision||!playing||position>=track.duration)return;
      previewSource=previewAudio.createBufferSource();
      previewSource.buffer=track;previewSource.connect(previewAudio.destination);previewSource.start(0,position);
    }catch{if(revision===previewSoundRevision){previewTrack=null;stopPreviewSound();}}
  }
  function stopPreview(){
    playing=false;cancelAnimationFrame(animation);stopPreviewSound();
  }
  function setBusy(on){
    for(const id of ['load','league','mode','videoLang','quality','sound','cover','play','export'])$(id).disabled=on;
    $('cancel').hidden=!on;drawDays();drawFixtures();
  }
  $('export').onclick=async()=>{
    if(!show||controller)return;
    const target=show;releaseOutput();stopPreview();$('play').textContent=tr(...words.play);
    controller=new AbortController();setBusy(true);let ac;
    try{
      if($('sound').checked&&(window.AudioContext||window.webkitAudioContext)){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        await ac.resume().catch(()=>{});
      }
      await media();await document.fonts.ready;
      const canvas=document.createElement('canvas'),context=canvas.getContext('2d'),withAudio=!!ac;
      const filename=name('mp4'),quality=$('quality').value;
      output=await E.create({canvas,quality,orientation:'portrait',fps:60,speed:1,duration:target.duration,
        signal:controller.signal,downloadName:filename,withAudio,audioContext:ac,
        events:withAudio?[{type:'kickoff',elapsed:0,at:0,audioKey:'basketball',audioGain:1,audioDuration:target.duration}]:[],
        audioBuffers:withAudio?{basketball:await A.makeTrack(ac,target)}:{},
        draw:t=>target.draw(context,Math.min(t,target.duration)),isCut:()=>false,
        onProgress:p=>message('outputStatus',tr('Video hazırlanıyor · ','Preparing video · ')+Math.round(p*100)+'%')});
      outputUrl=E.resultUrl(output);$('download').href=outputUrl;$('download').download=filename.replace(/\.mp4$/,'.'+output.extension);$('download').hidden=false;
      message('outputStatus',tr('Video hazır. Cihazına kaydedebilirsin.','Video is ready to save to your device.'));
    }catch(e){message('outputStatus',e.name==='AbortError'?tr('İptal edildi.','Cancelled.'):tr('Video hazırlanamadı · ','Video could not be created · ')+e.message);}
    finally{controller=null;setBusy(false);ac?.close().catch(()=>{});}
  };
  $('download').onclick=e=>{
    if(!output||!window.Next90VideoDelivery.ios(window))return;
    try{
      const file=new File([output.blob],$('download').download,{type:output.blob.type});
      if(navigator.canShare?.({files:[file]})){
        const promise=navigator.share({files:[file]});e.preventDefault();
        promise.catch(error=>{if(error.name!=='AbortError')$('download').onclick=null;});
      }
    }catch{}
  };
  $('cover').onclick=async()=>{
    if(!show||controller)return;
    const canvas=document.createElement('canvas'),size=E.size($('quality').value,'portrait');
    canvas.width=size.width;canvas.height=size.height;show.cover(canvas.getContext('2d'));
    const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
    if(blob)saveBlob(blob,name('png'));
  };
  $('cancel').onclick=()=>controller?.abort();
  $('preview').onclick=build;
  $('play').onclick=()=>{
    if(!show)return;
    if(playing)stopPreview();
    else{
      playing=true;if(position>=show.duration)position=0;was=performance.now();
      startPreviewSound();animation=requestAnimationFrame(tick);
    }
    $('play').textContent=tr(...(playing?words.pause:words.play));
  };
  $('seek').oninput=()=>{if(show){position=+$('seek').value;show.draw(ctx,position);if(playing)startPreviewSound();}};
  $('sound').onchange=()=>{if(playing)startPreviewSound();};
  $('load').onclick=refresh;
  $('copyTitle').onclick=()=>copyField('postTitle');
  $('copyDescription').onclick=()=>copyField('postDescription');
  for(const id of ['mode','league'])$(id).onchange=()=>{
    selected.clear();resetDays();invalidate();drawDays();drawFixtures();drawAnalysis();updateCopy();
  };
  $('videoLang').onchange=()=>{if(show)build();updateCopy();};
  let reviews={},reviewLeague='nba',pending=false;
  function drawReviews(){
    const host=$('reviews');
    host.replaceChildren(heading('h2',tr('Tahmin ve sonuçlar','Forecasts and results')));
    const tabs=heading('div','');tabs.className='actions';host.append(tabs);
    for(const lg of ['nba','euroleague']){
      const button=heading('button',V.themes[lg].label);
      button.setAttribute('aria-pressed',String(reviewLeague===lg));
      button.onclick=()=>{reviewLeague=lg;drawReviews()};
      tabs.append(button);
    }
    const r=reviews[reviewLeague];
    if(!r){host.append(heading('p',pending?tr('Yükleniyor…','Loading…'):tr('Henüz maç sonucu yok.','No final scores yet.')));return}
    const day=ts=>timeFormat({day:'numeric',month:'short'}).format(ts*1000);
    const week=reviewLeague==='nba'?tr('Hafta','Week')+' · '+r.monday
      :V.roundLabel([{...r,league:reviewLeague}],lang);
    host.append(heading('h3',week+'  ·  '+r.matches.length+'/'+r.total+tr(' maç bitti',' final')));
    const metrics=heading('div','');metrics.className='bbMetrics';
    for(const [title,val] of [[tr('Kazanan doğru','Winner'),r.correct+'/'+r.count],[tr('Skor doğru','Exact score'),r.exact+'/'+r.count],[tr('Takım başına hata','Error per team'),r.mae==null?'—':r.mae.toLocaleString(lang)+' '+tr('sayı','pts')]]){
      const el=heading('div',title);el.append(heading('strong',r.count?val:'—'));metrics.append(el);
    }
    host.append(metrics);
    host.append(heading('p',tr('Son maç önü tahmini esas alınır. Tahmini olmayan maçlar hesaba katılmaz.','Uses the last pre-game forecast. Games without a forecast are excluded.')));
    for(const m of r.matches){
      const row=heading('article','');row.className='bbGame';
      const f=m.forecast,a=m.actual;
      const ok=f&&((f[0]>f[1])===(a[0]>a[1])),exact=ok&&f[0]===a[0]&&f[1]===a[1];
      const verdict=!f?tr('Tahmin kaydı yok','No saved forecast'):exact?tr('Tam skor','Exact score'):ok?tr('Kazanan doğru','Correct winner'):tr('Kazanan farklı','Wrong winner');
      const title=heading('small',day(m.kickoff)+' · '+verdict);if(ok)title.className='hit';
      row.append(title,heading('small',tr('Tahmin','Forecast')),heading('small',tr('Sonuç','Final')));
      [m.home,m.away].forEach((id,i)=>{
        const club=catalog.teams[reviewLeague][id],name=heading('span',club?.name||id);
        if(club?.logo){const im=new Image();im.alt='';im.src=club.logo;name.prepend(im)}
        row.append(name,heading('b',f?f[i]:'—'),heading('strong',a[i]));
      });
      host.append(row);
    }
  }
  async function refreshReviews(){
    if(document.hidden||pending||!catalog)return;
    pending=true;
    try{
      const res=await fetch('basketbol-api.php?reviews=1',{cache:'no-store'});
      if(!res.ok)throw Error();
      reviews=(await res.json()).reviews||{};pending=false;drawReviews();
    }catch{ pending=false;drawReviews();$('reviews').append(heading('p',tr('Sonuçlar yenilenemedi.','Could not refresh results.'))) }
    finally{pending=false}
  }
  $('language').onclick=()=>{lang=lang==='tr'?'en':'tr';applyLang();if(catalog){drawReviews();drawDays();drawFixtures();drawAnalysis();updateCopy();}};
  applyLang();$('videoLang').value=lang;
  (async()=>{
    try{
      const response=await fetch('assets/basketball-clubs.json?v=371');
      if(!response.ok)throw Error('clubs');
      catalog=await response.json();
      refreshReviews();drawReviews();setInterval(refreshReviews,60000);
      document.addEventListener('visibilitychange',refreshReviews);
      const links={brand:'assets/next90sim-avatar.svg'};
      for(const [league,teams]of Object.entries(catalog.teams))for(const [id,t]of Object.entries(teams))if(t.logo)links[league+'-'+id]=t.logo;
      for(const [league,t]of Object.entries(catalog.leagues))if(t.logo)links['league-'+league]=t.logo;
      await Promise.all(Object.entries(links).map(([key,src])=>new Promise(resolve=>{
        const image=new Image();image.onload=()=>{logos[key]=image;resolve();};image.onerror=resolve;image.src=src;
      })));
      $('load').disabled=false;
    }catch{message('fixtureStatus',tr('Takım verileri yüklenemedi.','Team data could not be loaded.'));}
  })();
})();
