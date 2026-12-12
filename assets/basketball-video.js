(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Next90BasketballVideo = api;
})(globalThis, function () {
  'use strict';
  const W = 1080, H = 1920;
  const themes = {
    nba:{label:'NBA', accent:'#6bb6ff', top:'#16294d', bottom:'#0b1122'},
    euroleague:{label:'EuroLeague', accent:'#ffad78', top:'#422723', bottom:'#150f18'},
    mixed:{accent:'#a1e9d5', top:'#14343a', bottom:'#0a151e'}
  };
  const pairColors=['#7ee4e0','#ffab75'];
  const stages={
      'cup-group':['NBA Kupası · Grup','NBA Cup · Group Play'],'cup-quarterfinal':['NBA Kupası · Çeyrek Final','NBA Cup · Quarterfinal'],
      'cup-semifinal':['NBA Kupası · Yarı Final','NBA Cup · Semifinal'],'cup-final':['NBA Kupası · Final','NBA Cup · Final'],cup:['NBA Kupası','NBA Cup'],
      'play-in':['Play-In','Play-In'],'first-round':['Playoff · İlk Tur','Playoffs · First Round'],
      'conference-semifinal':['Konferans Yarı Finali','Conference Semifinal'],'conference-final':['Konferans Finali','Conference Final'],
      playoffs:['Playoff','Playoffs'],quarterfinal:['Çeyrek Final','Quarterfinal'],semifinal:['Yarı Final','Semifinal'],
      'final-four':['Dörtlü Final','Final Four'],'third-place':['Üçüncülük Maçı','Third-Place Game'],final:['Final','Final']
  };
  function roundLabel(games,lang) {
    const tr=lang==='tr';
    const result=games.map(g=>{
      const n=g.league==='euroleague'?g.round:g.week;
      const stage=stages[g.stage]?.[tr?0:1];
      if(stage)return g.stageGame?`${stage} · ${tr?`${g.stageGame}. Maç`:`Game ${g.stageGame}`}`:stage;
      if(n>0)return tr?`${n}. Hafta`:`${g.league==='euroleague'?'Round':'Week'} ${n}`;
      return g.stage==='regular'?(tr?'Normal Sezon':'Regular Season'):'';
    });
    const choices=[...new Set(result)];
    if(choices.length===1)return choices[0];
    const weeks=games.map(g=>g.league==='euroleague'?g.round:g.week);
    if(games.every(g=>g.league===games[0].league&&(!g.stage||g.stage==='regular'))&&weeks.every(n=>n>0)){
      const range=[...new Set(weeks)].sort((a,b)=>a-b).join(' / ');
      return tr?range+'. Haftalar':(games[0].league==='euroleague'?'Rounds ':'Weeks ')+range;
    }
    return '';
  }
  function kitColors(g) {
    const valid=s=>/^#[0-9a-f]{6}$/i.test(s||'');
    const light=s=>{
      const c=s.slice(1).match(/../g).map(n=>parseInt(n,16));
      const amount=Math.max(0,(140-Math.max(...c))/155,.21-(c[0]*.213+c[1]*.715+c[2]*.072)/850);
      return c.map(n=>Math.round(n+(255-n)*amount));
    };
    const home=light([g.homeTeam?.kits?.home,g.homeTeam?.color,pairColors[0]].find(valid));
    const candidates=[g.awayTeam?.kits?.away,g.awayTeam?.kits?.home,g.awayTeam?.color,pairColors[1],pairColors[0]].filter(valid).map(light);
    const away=candidates.find(c=>Math.hypot(...c.map((v,i)=>v-home[i]))>77)||candidates[0];
    return [home,away].map(c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join(''));
  }
  function seed(str) {
    let v = 2166136261;
    for (let i=0; i<str.length; i++) v = Math.imul(v ^ str.charCodeAt(i),16777619);
    return () => ((v = Math.imul(1664525,v)+1013904223|0)>>>0)/4294967296;
  }
  function quarters(total, rng) {
    const weights = Array.from({length:4},()=>.86+.28*rng());
    const sum = weights.reduce((a,b)=>a+b,0);
    const points = weights.map(w=>Math.floor(total*w/sum));
    for (let i=0; points.reduce((a,b)=>a+b,0)<total; i++) points[i%4]++;
    return points;
  }
  function foulRule(league,quarter,count,late) {
    const quota=league==='nba'&&quarter>=4?3:4;
    return {quota,penalty:count>quota||(league==='nba'&&late>1),limit:count>=quota||(league==='nba'&&late>0)};
  }
  function scenario(match) {
    const rng=seed(match.league+'|'+match.id+'|'+match.projection.mean.join(','));
    const scores=match.projection.mean.map(Math.round);
    const table=scores.map(total=>quarters(total,rng));
    if (scores[0]===scores[1]) {
      const homeWins=rng()<match.projection.homeWin/100;
      const high=(match.league==='nba'?11:9)+Math.floor(rng()*4), low=high-1-Math.floor(rng()*4);
      table[0].push(homeWins?high:low);table[1].push(homeWins?low:high);
    }
    const plays=[],fouls=[];
    const score=[0,0], seconds=match.league==='nba'?720:600;
    const metrics=[0,1].map(i=>match.projection.teams?.[i]?.metrics||{});
    table[0].forEach((_,quarter)=>{
      const period=[], earned=[0,0];
      const minutes=quarter>=4?5:seconds/60;
      const priorCount=side=>match.league==='euroleague'&&quarter>=4?fouls.filter(f=>f.side===side&&f.quarter>=3).length:0;
      for(let side=0;side<2;side++){
        const observed=metrics[side].fouls??(match.league==='nba'?19:20);
        const drawn=metrics[1-side].foulsDrawn??observed;
        const count=Math.max(1,Math.min(9,Math.round((.72*observed+.28*drawn)*minutes/(seconds/15)+(rng()+rng()-1)*4)));
        const pct=Math.max(.52,Math.min(.95,(metrics[1-side].freeThrowPct??78)/100));
        let late=0;
        const carried=priorCount(side);
        for(let i=0;i<count;i++){
          const at=(i+.12+.77*rng())/count;
          if((1-at)*minutes<=2)late++;
          const rule=foulRule(match.league,quarter,carried+i+1,late);
          const shooting=!rule.penalty&&rng()<.22;
          const freeThrows=rule.penalty||shooting?2:0;
          fouls.push({side,quarter,time:quarter+at,count:carried+i+1,limit:rule.limit,penalty:rule.penalty,attempts:freeThrows});
          for(let shot=0;shot<freeThrows;shot++){
            if(rng()<pct && earned[1-side]<table[1-side][quarter]){
              earned[1-side]++;
              period.push({at:Math.min(.999,at+.003*(shot+1)),side:1-side,points:1,freeThrow:true});
            }
          }
        }
      }
      table.forEach((team,side)=>{
        const profile=match.projection.teams?.[side];
        const rate=profile?.pf&&profile.metrics?.threePointFieldGoalsMade!=null
          ? Math.max(.19,Math.min(.41,profile.metrics.threePointFieldGoalsMade*2.1/profile.pf)) : .31;
        let left=team[quarter]-earned[side];
        const values=[];
        while (left>0) {
          const points=Math.min(left,rng()<1-rate?2:3);
          values.push(points);left-=points;
        }
        values.forEach((points,i)=>period.push({at:Math.max(.015, Math.min(.992,(i+.12+.60*rng())/values.length)),points,side}));
      });
      period.sort((a,b)=>a.at-b.at);
      for (const p of period) {
        score[p.side]+=p.points;
        plays.push({...p,quarter,time:quarter+p.at,score:[...score]});
      }
    });
    fouls.sort((a,b)=>a.time-b.time);
    return {...match,plays,fouls,table,score:[...score],seconds};
  }
  function timeline(games) {
    const overtime=games.some(g=>g.table[0].length>4);
    const periods=[];
    let t=0;
    for (let q=0;q<(overtime?5:4);q++) {
      const duration=q===4?8:15;
      const hold=q===1?3:q===(overtime?4:3)?3:1.2;
      periods.push({start:t,end:t+duration,hold});
      t+=duration+hold;
    }
    return {periods,duration:t};
  }
  function stateAt(timing,time) {
    const q=timing.periods.findIndex(p=>time<p.end+p.hold);
    if (q<0) return {q:timing.periods.length-1,part:1,ended:true,paused:true};
    const p=timing.periods[q];
    return {q,part:Math.max(0,Math.min(1,(time-p.start)/(p.end-p.start))),paused:time>=p.end,ended:q===timing.periods.length-1&&time>=p.end};
  }
  function periodClock(state,leagues,lang='tr') {
    const tr=lang==='tr';
    if(state.ended)return {title:tr?'MAÇ SONU':'FINAL'};
    if(state.paused)return {title:state.q===1?(tr?'DEVRE ARASI':'HALFTIME'):(tr?'PERİYOT SONU':'END OF PERIOD')};
    const period=state.q===4?(tr?'UZ':'OT'):'Q'+(state.q+1);
    const time=league=>{
      const seconds=state.q===4?300:league==='nba'?720:600;
      const left=Math.ceil(seconds*(1-state.part)-1e-9);
      return Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    };
    if(leagues.length>1)return {title:period,clocks:leagues.map(lg=>period+' · '+time(lg))};
    return {title:period+' · '+time(leagues[0])};
  }
  function quarterBoard(game,at,events) {
    const period=Math.floor(at);
    const current=[0,0];
    for(const play of events){
      if(play.quarter===period)current[play.side]+=play.points;
    }
    return game.table[0].map((home,q)=>{
      if(q>period)return {scores:null,leader:null,complete:false};
      const complete=q<period;
      const scores=complete?[home,game.table[1][q]]:current;
      return {scores,leader:scores[0]===scores[1]?null:scores[0]>scores[1]?0:1,complete};
    });
  }
  const clubBounds=new WeakMap();
  function visibleClubBounds(image) {
    if(clubBounds.has(image))return clubBounds.get(image);
    const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
    if(!width||!height)return null;
    const fallback=[0,0,width,height];
    let bounds=fallback;
    try{
      const canvas=document.createElement('canvas');
      const factor=128/Math.max(width,height);
      const w=canvas.width=Math.max(1,Math.round(width*factor));
      const h=canvas.height=Math.max(1,Math.round(height*factor));
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0,w,h);
      const {data}=ctx.getImageData(0,0,w,h);
      const ink=[w,h,-1,-1],contrast=[w,h,-1,-1];
      const include=(box,x,y)=>{
        box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);
        box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y);
      };
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,alpha=data[i+3];
        if(alpha<32)continue;
        include(ink,x,y);
        if(Math.hypot(data[i]-17,data[i+1]-27,data[i+2]-41)*alpha/255>=67)include(contrast,x,y);
      }
      if(ink[2]>=0){
        // Trim almost invisible, detached wording only when most of the crest is still present.
        const useContrast=contrast[2]-contrast[0]+1>=(ink[2]-ink[0]+1)*.76 &&
          contrast[3]-contrast[1]+1>=(ink[3]-ink[1]+1)*.76;
        const b=useContrast?contrast:ink;
        const left=Math.max(0,b[0]-1), top=Math.max(0,b[1]-1);
        const right=Math.min(w,b[2]+2), bottom=Math.min(h,b[3]+2);
        bounds=[left*width/w,top*height/h,(right-left)*width/w,(bottom-top)*height/h];
      }
    }catch{}
    clubBounds.set(image,bounds);
    return bounds;
  }
  function formatDay(day,lang) {
    return new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
  }
  function matchDates(matches,lang,fallback) {
    const days=[...new Set(matches.map(g=>g.day||fallback).filter(Boolean))].sort();
    if(!days.length)return '';
    if(days.length===1)return formatDay(days[0],lang);
    const last=days.at(-1);
    return days[0].slice(0,7)===last.slice(0,7)?`${Number(days[0].slice(-2))}–${formatDay(last,lang)}`:
      formatDay(days[0],lang)+' – '+formatDay(last,lang);
  }
  function postCopy(matches,lang,mode,day) {
    const tr=lang==='tr',mixed=mode==='mixed',single=mode==='single';
    const lg=mixed?(tr?'Basketbol':'Basketball'):themes[matches[0].league].label;
    const names=g=>`${g.homeTeam.name} – ${g.awayTeam.name}`;
    const title=single?`${names(matches[0])} | ${lg} ${tr?'Maç Tahmini':'Game Forecast'} 🏀`:
      `${lg} | ${tr?'Maç Günü Tahminleri':'Game Day Forecasts'} 🏀`;
    const list=[];
    for(const league of new Set(matches.map(g=>g.league))){
      if(mixed)list.push(themes[league].label);
      list.push(...matches.filter(g=>g.league===league).map(g=>'• '+names(g)));
    }
    const intro=tr?'🏀 Maç öncesi tahmin senaryosu. Model takım formunu, hücum ve savunma verilerini, saha avantajını ve mevcut maç verilerini değerlendirir.':
      '🏀 A pre-game forecast based on team form, offensive and defensive data, home-court advantage and available matchup data.';
    const sourceNames=[...(matches.some(g=>g.listing==='İddaa')?['İddaa']:[]),
      ...new Set(matches.map(g=>g.league==='nba'?'ESPN':'EuroLeague'))];
    return {title,description:[matchDates(matches,lang,day),intro,list.join('\n'),(tr?'📊 Veri kaynakları · ':'📊 Data sources · ')+sourceNames.join(' / '),
      tr?'+18 · İstatistiksel tahmindir · Kesin sonuç değildir':'18+ · Statistical prediction · Not a result'].filter(Boolean).join('\n\n')};
  }
  function makeShow(matches,{lang='tr',day,mode='single',logos={}}={}) {
    const games=matches.map(scenario), timing=timeline(games);
    const tr=(a,b)=>lang==='tr'?a:b;
    const league=mode==='mixed'?'mixed':games[0].league;
    const palette=themes[league];
    const mixed=league==='mixed';
    const groups=mixed?[...new Set(games.map(g=>g.league))].map(lg=>{
      const fixtures=games.filter(g=>g.league===lg);
      return {league:lg,fixtures,round:roundLabel(fixtures,lang)};
    }):[{league,fixtures:games}];
    const dateLabel=matchDates(games,lang,day),round=mixed?'':roundLabel(games,lang);
    const singleColors=mode==='single'?kitColors(games[0]):null;
    const leagues=groups.map(g=>g.league);
    const backdrop=typeof document==='undefined'?null:document.createElement('canvas');
    if(backdrop){
      backdrop.width=W;backdrop.height=H;
      paintArena(backdrop.getContext('2d'));
    }
    const body=(c,s,x,y,size,color,align,font,max)=>{
      c.fillStyle=color;c.textAlign=align;c.font='700 '+size+'px '+font;
      if(max)c.fillText(s,x,y,max);else c.fillText(s,x,y);
    };
    function label(c,text,x,y,size=32,fill='#eaf3fb',align='left',max) {body(c,text,x,y,size,fill,align,'Barlow Condensed, system-ui',max);}
    function panel(c,x,y,w,h) {
      c.fillStyle='#111b29e8';c.fillRect(x,y,w,h);c.strokeStyle='#a4bdd825';c.lineWidth=2;c.strokeRect(x,y,w,h);
    }
    function logo(c,id,x,y,w) {
      const im=logos[id];
      if (!im) return;
      const scale=w/Math.max(im.naturalWidth||im.width,im.naturalHeight||im.height);
      const iw=(im.naturalWidth||im.width)*scale,ih=(im.naturalHeight||im.height)*scale;
      c.drawImage(im,x+(w-iw)/2,y+(w-ih)/2,iw,ih);
    }
    function clubLogo(c,id,x,y,size) {
      const image=logos[id];
      if(!image)return;
      const bounds=visibleClubBounds(image);
      if(!bounds)return;
      const [sx,sy,sw,sh]=bounds;
      const scale=size/Math.max(sw,sh),width=sw*scale,height=sh*scale;
      c.drawImage(image,sx,sy,sw,sh,x+(size-width)/2,y+(size-height)/2,width,height);
    }
    function badge(c,id,x,y,w) {
      const r=w*.16;
      c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+w,r);c.arcTo(x+w,y+w,x,y+w,r);
      c.arcTo(x,y+w,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle='#fff';c.fill();
      const mark=logos[id];
      if(id==='league-euroleague'&&mark){
        const sw=mark.naturalWidth||mark.width,sh=mark.naturalHeight||mark.height;
        // The first quarter of the supplied horizontal lockup contains the official emblem.
        c.drawImage(mark,0,sh*95/256,sw*63/256,sh*67/256,x+w*.13,y+w*.10,w*.74,w*.80);
      }else logo(c,id,x+w*.13,y+w*.13,w*.74);
    }
    function snapshot(game,state) {
      const finished=state.ended||state.q>=game.table[0].length;
      const at=finished?game.table[0].length:state.q+state.part;
      const events=game.plays.filter(p=>p.time<=at);
      return {shown:events.at(-1),events,at,finished};
    }
    function plot(c,g,s,x,y,w,h,small=false,colors=pairColors) {
      const periods=g.table[0].length;
      const position=at=>at<=4?at/(periods===5?4.5:4):(4+(at-4)*.5)/4.5;
      const margin=Math.max(12,...g.plays.map(p=>Math.abs(p.score[0]-p.score[1])))*1.18;
      const center=y+h/2;
      const baseline=t=>center-t/margin*h/2;
      const step=s.events.map(p=>[x+position(p.time)*w,baseline(p.score[0]-p.score[1])]);
      const current=x+position(s.at)*w;
      c.fillStyle='#0b1320';c.fillRect(x,y,w,h);
      c.lineWidth=small?1:2;
      for(let i=0;i<=periods;i++){
        const pos=x+w*position(i);c.strokeStyle='#b5c5e42c';c.beginPath();c.moveTo(pos,y);c.lineTo(pos,y+h);c.stroke();
        if(!small&&i<periods) label(c,i===4?'OT':'Q'+(i+1),pos+8,y+h+34,25,'#b2c3d7');
      }
      c.strokeStyle='#b5c5e479';c.beginPath();c.moveTo(x,center);c.lineTo(x+w,center);c.stroke();
      for(let side=0;side<2;side++){
        c.save();c.beginPath();c.rect(x,side?center:y,w,h/2);c.clip();
        c.beginPath();c.moveTo(x,center);let prev=center;
        for(const [px,py] of step){c.lineTo(px,prev);c.lineTo(px,py);prev=py;}
        c.lineTo(current,prev);
        c.lineWidth=small?3:6;c.strokeStyle=colors[side];c.stroke();
        c.lineTo(current,center);c.closePath();c.fillStyle=colors[side]+'38';c.fill();c.restore();
      }
    }
    function drawSingle(c,g,state) {
      const s=snapshot(g,state), points=s.shown?.score||[0,0];
      const items=[g.homeTeam,g.awayTeam];
      const colors=singleColors;
      panel(c,75,414,867,439);
      for(let i=0;i<2;i++){
        const x=i?722:294,t=items[i];
        clubLogo(c,g.league+'-'+(i?g.away:g.home),x-60,453,120);
        label(c,t.short,x,630,47,'#ffffff','center',385);
        label(c,points[i],x,747,124,'#f6f9ff','center');
        const q=Math.min(state.q,g.table[0].length-1);
        const fouls=g.fouls.filter(f=>f.side===i&&f.time<=s.at&&(f.quarter===q||
          (g.league==='euroleague'&&q===4&&f.quarter===3)));
        const count=fouls.at(-1)?.count||0;
        const slots=foulRule(g.league,q,0,0).quota+1;
        const limit=fouls.at(-1)?.limit;
        const foulColor=limit?'#ff8980':'#b5c6d8';
        label(c,tr('FAUL','FOULS')+' '+count+(limit?' · '+tr('LİMİT','LIMIT'):''),x,793,25,foulColor,'center');
        for(let j=0;j<slots;j++){c.fillStyle=j<count?foulColor:'#344557';c.fillRect(x-slots*8+j*16,809,10,6);}
      }
      const recent=s.shown&&s.at-s.shown.time<.027&&!state.paused;
      label(c,recent?'+'+s.shown.points:'–',510,727,50,recent?colors[s.shown.side]:'#8b9fb7','center');
      if(recent&&s.shown.freeThrow)label(c,tr('SERBEST ATIŞ','FREE THROW'),510,755,22,'#b5c6d8','center');
      panel(c,75,877,867,315);
      label(c,tr('SKOR FARKI','SCORE DIFFERENTIAL'),106,930,39);
      plot(c,g,s,106,958,802,172,false,colors);
      panel(c,75,1214,867,265);
      label(c,tr('ÇEYREK SKORLARI','PERIOD SCORES'),106,1267,38);
      const board=quarterBoard(g,s.at,s.events);
      for(let j=0;j<board.length;j++){
        const spacing=590/board.length,x=275+(j+.5)*spacing;
        const {scores,leader,complete}=board[j];
        label(c,j===4?'OT':'Q'+(j+1),x,1320,28,'#b7c9de','center');
        for(let i=0;i<2;i++){
          const lead=leader===i;
          const y=1370+i*58;
          if(lead){c.fillStyle=colors[i]+(complete?'33':'26');c.fillRect(x-32,y-39,64,49);}
          label(c,scores?.[i]??'–',x,y,lead?46:38,colors[i],'center');
        }
      }
      items.forEach((t,i)=>label(c,t.code,112,1370+i*58,32,colors[i]));
    }
    function drawClock(c,state,lg,fixtures,y,compact){
      const periods=fixtures.some(g=>g.table[0].length>4)?5:4;
      const local=state.q>=periods?{q:periods-1,part:1,ended:true}:state;
      const clock=periodClock(local,[lg],lang);
      const units=periods===5?4.5:4;
      const progress=local.q+(local.q>=4?.5:1)*local.part;
      const x=compact?390:414,w=compact?533:528;
      label(c,clock.title,compact?94:75,y+24,compact?35:40,'#eaf3fb','left',compact?278:324);
      c.fillStyle='#ffffff24';c.fillRect(x,y,w,10);
      c.fillStyle=themes[lg].accent;c.fillRect(x,y,w*progress/units,10);
      for(let i=0;i<periods;i++){
        const left=x+i*w/units;
        if(i>0){c.fillStyle='#c9dce4';c.fillRect(left-1,y-6,2,23);}
        label(c,i===4?tr('UZ','OT'):'Q'+(i+1),left+5,y+35,20,local.q===i?'#fff':'#91a8bc');
      }
    }
    function drawGroup(c,state) {
      const headerH=mixed?111:0,gap=30;
      const available=(mixed?1172:1090)-groups.length*headerH-gap*(groups.length-1);
      const rowH=Math.min(221,Math.floor(available/games.length));
      let y=(mixed?337:419)+Math.min(105,Math.floor((available-rowH*games.length)/4));
      for(const {league:lg,fixtures,round} of groups){
       if(mixed){
        if(lg!==groups[0].league)y+=gap;
        c.fillStyle='#142431';c.fillRect(75,y,867,headerH-6);
        c.fillStyle='#243c49';c.fillRect(75,y,867,48);
        badge(c,'league-'+lg,93,y+5,38);
        label(c,themes[lg].label,145,y+35,32,'#f2f7fa','left',350);
        label(c,round,923,y+33,25,'#dce6ef','right',410);
        drawClock(c,state,lg,fixtures,y+61,true);
        y+=headerH;
       }
       for(const g of fixtures){
        const s=snapshot(g,state), points=s.shown?.score||[0,0];
        panel(c,75,y,867,rowH-8);
        c.fillStyle=themes[g.league].accent;c.fillRect(75,y,6,rowH-8);
        const each=(rowH-8)/2;
        for(let i=0;i<2;i++){
          const yy=y+i*each,t=i?g.awayTeam:g.homeTeam;
          const crest=Math.min(48,each-12);
          const recent=s.shown?.side===i&&s.at-s.shown.time<.027&&!state.paused&&!s.finished;
          clubLogo(c,g.league+'-'+(i?g.away:g.home),94,yy+(each-crest)/2,crest);
          label(c,t.short,154,yy+each*.67,Math.min(37,each*.65),i?'#ffbd92':'#b4f3eb','left',325);
          label(c,points[i],555,yy+each*.69,Math.min(49,each*.82),recent?themes[g.league].accent:'#fff','right');
        }
        plot(c,g,s,572,y+9,350,rowH-27,true);
        y+=rowH;
       }
      }
    }
    function paintArena(c) {
      const gradient=c.createLinearGradient(0,0,W,H);
      gradient.addColorStop(0,palette.top);gradient.addColorStop(.59,palette.bottom);gradient.addColorStop(1,'#0a1019');
      c.fillStyle=gradient;c.fillRect(0,0,W,H);
      const light=c.createRadialGradient(205,40,0,205,40,780);
      light.addColorStop(0,palette.accent+'38');light.addColorStop(1,palette.accent+'00');
      c.fillStyle=light;c.fillRect(0,0,W,820);
      // Arena truss and rows of lamps above the broadcast graphics.
      c.strokeStyle=palette.accent+'26';c.lineWidth=2;
      for(const y of [30,53,76]){
        c.beginPath();c.moveTo(0,y-54);c.quadraticCurveTo(520,y+93,W,y-54);c.stroke();
      }
      c.fillStyle='#e8f2ff5c';
      for(let i=0;i<15;i++){
        const x=46+i*71,y=70-(x-540)**2/6100;
        c.fillRect(x,y,12,3);
      }
      // Near baseline, viewed from behind the basket.
      c.save();
      function path(points,fill,stroke,width=2) {
        c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        if(fill){c.closePath();c.fillStyle=fill;c.fill();}
        if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
      }
      const wood=c.createLinearGradient(0,1340,0,1920);
      wood.addColorStop(0,'#161b29');wood.addColorStop(.76,'#665042');wood.addColorStop(1,'#171623');
      path([[230,1340],[850,1340],[1200,1860],[-120,1860]],wood);
      c.save();c.clip();
      const texture=seed(league+'-parquet');
      for(let y=1340,row=0;y<1860;row++){
        const h=6+row*.32,w=h*6;
        for(let x=540-w*14+texture()*w;x<1090;x+=w) {
          c.fillStyle=texture()<.5?'#120c1933':'#fed49517';c.fillRect(x,y,w-1,h-1);
          c.fillStyle='#fff1c510';c.fillRect(x,y+2,w*.8,1);
        }
        y+=h;
      }
      const stripe='#fff1dbad';
      path([[328,1860],[400,1610],[680,1610],[752,1860]],palette.accent+'44',stripe,3);
      function arc(x,y,w,h,start,end,color,lw){
        c.beginPath();c.ellipse(x,y,w,h,0,start,end);c.lineWidth=lw;c.strokeStyle=color;c.stroke();
      }
      const pi=Math.PI;
      arc(540,1610,104,48,pi,2*pi,stripe,3);
      c.setLineDash([13,10]);arc(540,1610,104,48,0,pi,stripe,2);c.setLineDash([]);
      arc(540,1790,102,41,pi,2*pi,stripe,3);
      arc(540,1785,507,262,pi,2*pi,stripe,4);
      for(const dir of [-1,1]){
        path([[540+dir*507,1784],[540+dir*550,1860]],null,stripe,4);
        for(let j=0;j<4;j++){
          const y=1660+44*j,x=540+dir*(140+(y-1610)*.288);
          path([[x,y],[x+dir*16,y]],null,stripe,3);
        }
      }
      c.restore();
      path([[0,1860],[1080,1860]],null,stripe,5);
      arc(540,1856,131,22,0,pi*2,'#06081566',16);
      path([[480,1920],[494,1862],[586,1862],[600,1920]],'#111929','#597087',3);
      path([[525,1895],[525,1732],[555,1732],[555,1895]],'#33455b','#8296a6',3);
      path([[403,1619],[677,1619],[677,1750],[403,1750]],'#14273988','#d8e5ef',6);
      path([[496,1731],[496,1670],[584,1670],[584,1731],[496,1731]],null,'#f8faff',5);
      for(let i=0;i<14;i++){
        const a=i*pi/7;
        for(const d of [-1,1])path([[540+38*Math.cos(a),1727+9*Math.sin(a)],[540+23*Math.cos(a+d),1788+5*Math.sin(a+d)]],null,'#fffee2c9',1.8);
      }
      arc(540,1788,23,5,0,2*pi,'#fffee2bf',2);
      arc(540,1727,39,10,0,2*pi,'#ff642c',7);
      c.restore();
    }
    function draw(c,time) {
      c.save();
      c.scale(c.canvas.width/W,c.canvas.height/H);
      if(backdrop)c.drawImage(backdrop,0,0);else paintArena(c);
      label(c,dateLabel,941,179,31,'#e1eaf2','right',420);
      if(round)label(c,round,941,211,25,'#bdd1e0','right',390);
      const brandY=round?228:208;
      logo(c,'brand',893,brandY-5,48);
      label(c,'next90sim',881,brandY+26,28,'#f0f5fa','right');
      if(!mixed)badge(c,'league-'+league,76,189,80);
      label(c,mixed?tr('MAÇ GÜNÜ','GAME DAY'):palette.label,mixed?75:174,259,76,'#f7fafc','left',535);
      label(c,mixed?tr('BASKETBOL TAHMİNLERİ','BASKETBALL FORECASTS'):tr('SKOR TAHMİNLERİ','SCORE FORECASTS'),76,310,36,palette.accent);
      const state=stateAt(timing,time);
      if(!mixed)drawClock(c,state,leagues[0],games,348,false);
      if(mode==='single')drawSingle(c,games[0],state);else drawGroup(c,state);
      label(c,tr('+18 · İSTATİSTİKSEL TAHMİNDİR · KESİN SONUÇ DEĞİLDİR','18+ · STATISTICAL PREDICTION · NOT A RESULT'),510,1564,26,'#c2d0d9','center',855);
      c.restore();
    }
    return {games,duration:timing.duration,draw,periods:timing.periods,cover:c=>draw(c,1)};
  }
  return {scenario,timeline,stateAt,periodClock,quarterBoard,makeShow,themes,roundLabel,matchDates,postCopy,foulRule};
});
