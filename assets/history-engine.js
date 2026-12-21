(function(root){
'use strict';
const leagues={'TUR-SL':'Süper Lig','ENG-PL':'Premier League','ESP-LL':'La Liga','ITA-SA':'Serie A','DEU-BL':'Bundesliga','FRA-L1':'Ligue 1','PRT-PL':'Liga Portugal','UEFA-CL':'European Cup / UCL'};
const aliases={
 'FK Crvena zvezda':'Crvena Zvezda','AFC Ajax':'Ajax','FC Porto':'Porto','Deportivo de A Coruña':'RC Deportivo','Lille OSC':'LOSC','R.C. Lens':'RC Lens','Racing Club de Lens':'RC Lens',
 'Galatasaray S.K.':'Galatasaray','Fenerbahçe Istanbul':'Fenerbahçe','Beşiktaş J.K.':'Beşiktaş','İstanbul Başakşehir':'Başakşehir','Kasımpaşa SK':'Kasımpaşa',
 'Real Madrid Club de Fútbol':'Real Madrid','Real Madrid CF':'Real Madrid','Barcelona':'FC Barcelona','Atlético Madrid':'Atlético de Madrid','Club Atlético de Madrid':'Atlético de Madrid','RC Celta de Vigo':'RC Celta','Real Betis Balompié':'Real Betis','RCD Espanyol de Barcelona':'RCD Espanyol','Real Sociedad de Fútbol':'Real Sociedad','Rayo Vallecano de Madrid':'Rayo Vallecano',
 'Inter Milan':'Inter','FC Internazionale Milano':'Inter','ACF Fiorentina':'Fiorentina','AS Roma':'Roma','SSC Napoli':'Napoli','SS Lazio':'Lazio','Atalanta BC':'Atalanta','Genoa CFC':'Genoa','US Lecce':'Lecce','Bologna FC 1909':'Bologna','Como 1907':'Como','Udinese Calcio':'Udinese','Parma Calcio 1913':'Parma','US Sassuolo Calcio':'Sassuolo',
 'FC Bayern Munich':'Bayern München','FC Bayern München':'Bayern München','SV Werder Bremen':'Werder Bremen','Bayer 04 Leverkusen':'Bayer Leverkusen','1. FC Union Berlin':'Union Berlin','1. FSV Mainz 05':'Mainz 05','TSG 1899 Hoffenheim':'TSG Hoffenheim',
 'Brighton & Hove Albion FC':'Brighton','AFC Bournemouth':'Bournemouth','Sunderland AFC':'Sunderland','Montpellier Hérault Sport Club':'Montpellier HSC','RC Strasbourg Alsace':'RC Strasbourg','S.L. Benfica':'Benfica','Feyenoord Rotterdam':'Feyenoord'
};
function club(n){return aliases[n]||n.replace(/ F\.C\.$/,'').replace(/ FC$/,'')}
const season=y=>y+'/'+String(+y+1).slice(-2);
function parse(data,rows,pt=typeof module==='object'?require('./history-portugal.json'):null){
 if(pt){
  Object.assign(aliases,pt.aliases);
  data={...data,titles:{...data.titles,'PRT-PL':pt.titles},logos:{...data.logos,...pt.logos}};
  rows=rows.concat(pt.matches);
 }
 const games={},tables={},logos={};
 for(const [n,url] of Object.entries(data.logos))logos[club(n)]=url;
 for(const [l,date,h,a,x,y,md] of rows){
  if(!leagues[l]||l==='UEFA-CL'||!Number.isInteger(x)||!Number.isInteger(y))continue;
  // The pandemic delayed the end of the 2019/20 season, including Serie A in August.
  const delayed=date.startsWith('2020-07')||(l==='ITA-SA'&&['2020-08-01','2020-08-02'].includes(date));
  const year=+date.slice(0,4)-(date.slice(5,7)<'07'||delayed?1:0);
  const round=Number(md.match(/\d+/)?.[0]);
  if(!round)continue;
  ((games[l]??={})[year]??=[]).push({date,h:club(h),a:club(a),x,y,round});
 }
 for(const [l,seasons] of Object.entries(games)){
  tables[l]={};
  for(const [y,g] of Object.entries(seasons)){
   g.sort((a,b)=>a.date.localeCompare(b.date));
   const names=new Set(g.flatMap(m=>[m.h,m.a]));
   const pairs=new Set(g.map(m=>m.h+'|'+m.a));
   if(g.length!==names.size*(names.size-1)||g.length!==pairs.size||g.some(m=>m.h===m.a))continue;
   const stats=Object.fromEntries([...names].map(n=>[n,{n,v:0,gf:0,ga:0,w:0,d:0,p:0}]));
   const frames=[];
   for(const r of [...new Set(g.map(m=>m.round))].sort((a,b)=>a-b)){
    for(const {h,a,x,y} of g.filter(m=>m.round===r)){
     for(const [n,u,v] of [[h,x,y],[a,y,x]]){
      const t=stats[n];t.p++;t.gf+=u;t.ga+=v;t.v+=u>v?3:u===v?1:0;t.w+=+(u>v);t.d+=+(u===v);
     }
    }
    frames.push({r,rank:Object.values(stats).map(t=>({...t})).sort((a,b)=>b.v-a.v||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.n.localeCompare(b.n))});
   }
   tables[l][y]=frames;
  }
 }
 return {...data,games,tables,logos};
}
function points(d,l,y){return d.tables[l][y].at(-1).rank}
function duel(d,o){
 const g=Object.values(d.games[o.l]).flat().filter(m=>m.h===o.a&&m.a===o.b||m.h===o.b&&m.a===o.a);
 return g.sort((a,b)=>a.date.localeCompare(b.date));
}
function simulate(d,o){
 const team=(l,y,n)=>points(d,l,y).find(t=>t.n===n);
 const a=team(o.l,o.y,o.a),b=team(o.l2,o.y2,o.b);
 const rate=(x,y)=>Math.max(.18,Math.min(4,Math.sqrt(x.gf/x.p*y.ga/y.p)*Math.exp(.3*(x.v/x.p-y.v/y.p))));
 let seed=23;
 for(const c of [o.l,o.y,o.a,o.l2,o.y2,o.b,o.seed].join('|'))seed=Math.imul(seed^c.charCodeAt(0),16777619);
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const score=mean=>{let p=1,k=0;do{p*=rand();k++}while(p>Math.exp(-mean));return k-1};
 const rates=[rate(a,b),rate(b,a)],frames=[],totals=[0,0,0];
 for(let i=1;i<=100;i++){
  const x=score(rates[0]),y=score(rates[1]);totals[x===y?2:x>y?0:1]++;
  frames.push({r:i,v:totals.slice(),x,y});
 }
 return frames;
}
function records(d,name,axis){
 if(axis!=='age')return d.players[name];
 const date=d.births[name].slice(0,10);
 const offset=+date.slice(0,4)+(date.slice(5)>'07-01'?1:0);
 return Object.fromEntries(Object.entries(d.players[name]).map(([y,row])=>[y-offset,row]));
}
function build(d,o){
 const tr=(a,b)=>o.lang==='tr'?a:b;
 const l=leagues[o.l],vs=o.a+' × '+o.b;
 let frames=[],title,sub,question,note,tag,scope;
 if(o.mode==='players'){
  const metric=+o.metric, a=records(d,o.a,o.axis),b=records(d,o.b,o.axis),sum=[0,0];
  for(let y=+o.from;y<=+o.to;y++){
   if(o.axis==='age'?(!a[y]||!b[y]):(!a[y]&&!b[y]))continue;
   const v=[a[y],b[y]].map((r,i)=>{if(r)sum[i]+=metric===5?r[0]+r[1]:r[metric];return sum[i]});
   frames.push({r:o.axis==='age'?tr(y+' yaş','Age '+y):season(y),v,active:[!!a[y],!!b[y]]});
  }
  sub=[tr('Goller','Goals'),tr('Asistler','Assists'),tr('Dakika','Minutes'),tr('Sarı kartlar','Yellow cards'),tr('Maçlar','Appearances'),tr('Gol + asist','Goals + assists')][metric];
  title=vs;tag='PlayerRace';scope=tr('6 lig • Birikimli','6 leagues • Cumulative');
  note=tr('İngiltere, İspanya, Almanya, İtalya, Fransa ve Türkiye üst liglerinde kayıtlı sezonların toplamı. Kupa ve millî takım maçları hariç.','Recorded top-flight seasons in England, Spain, Germany, Italy, France and Türkiye. Cups and international games excluded.');
  if(o.axis==='age'){
   scope=tr('1 Temmuz yaşı • 6 lig','Age on 1 July • 6 leagues');
   note=tr('Sezon başındaki 1 Temmuz yaşı esas alındı. ','Age measured on July 1 at the start of each season. ')+note;
  }
  note=tr(o.a+' ve '+o.b+' sezon sezon karşı karşıya. ','Follow '+o.a+' and '+o.b+' season by season. ')+note;
  question=tr('Sen kimi seçerdin?','Who would you pick?');
 }else if(o.mode==='titles'){
  const tally=new Map();
  for(const [y,name] of d.titles[o.l]){
   if(y<+o.from||y>+o.to)continue;
   const n=club(name);tally.set(n,(tally.get(n)||0)+1);
   frames.push({r:y,n,rank:[...tally].map(([n,v])=>({n,v})).sort((a,b)=>b.v-a.v)});
  }
  title=l;sub=tr('Şampiyonluk yarışı','Title race');tag='TrophyRace';scope=tr('Sezon bitiş yılı','Season ending year');
  note=tr('Seçilen dönemde kazanılan kupalar birikimli ilerliyor. Her adım bir şampiyonluk.','Watch the titles accumulate across the selected period, one champion at a time.');
  note=tr(l+' tarihinde '+frames.length+' şampiyonluk ve '+tally.size+' farklı kazanan. ',frames.length+' titles and '+tally.size+' different winners in '+l+'. ')+note;
  question=tr('Sıradaki şampiyon kim?','Who wins the next one?');
 }else if(o.mode==='season'){
  frames=d.tables[o.l][o.y];title=l+' '+season(o.y);sub=tr('Puan yarışı','Points race');tag='LeagueTable';scope=tr('Maç haftası • İlk 8','Matchday • Top 8');
  note=tr('Fikstür haftasına göre maç sonuçlarından hesaplandı. Eşitlikte averaj ve atılan gol kullanıldı. İdari puan cezaları hariç.','Rebuilt by fixture round. Ties use goal difference then goals scored. Administrative deductions excluded.');
  note=tr(frames.length+' hafta boyunca '+frames.at(-1).rank.length+' takımın ilk 8 mücadelesi. ',frames.at(-1).rank.length+' clubs chase a top-eight spot over '+frames.length+' rounds. ')+note;
  question=tr('En iyi çıkışı kim yaptı?','Who made the best run?');
 }else if(o.mode==='duel'){
  const v=[0,0,0],goals=[0,0];
  for(const m of duel(d,o).filter(m=>+m.date.slice(0,4)>=+o.from&&+m.date.slice(0,4)<=+o.to)){
   const [x,y]=m.h===o.a?[m.x,m.y]:[m.y,m.x];
   v[x===y?2:x>y?0:1]++;goals[0]+=x;goals[1]+=y;
   frames.push({r:m.date,v:v.slice(),x,y,goals:goals.slice(),home:m.h});
  }
  title=vs;sub=tr('Rekabet tarihi','Head to head');tag='HeadToHead';scope=l;
  note=tr('Seçilen yıllardaki arşivlenmiş lig maçları. Skorlar videodaki sabit takım sırasına göre gösterilir.','Archived league meetings in the selected years. Scores follow the fixed team order shown.');
  note=tr(l+' • '+frames.length+' karşılaşmada galibiyetler, beraberlikler ve toplam goller. ',l+' • Wins, draws and goals across '+frames.length+' meetings. ')+note;
  question=tr('Hangi maç unutulmazdı?','Which match stands out?');
 }else{
  frames=simulate(d,o);title=o.a+' '+season(o.y)+' × '+o.b+' '+season(o.y2);
  sub=tr('Ya böyle olsaydı?','What if?');tag='WhatIf';scope=tr('Simülasyon • 100 maç','Simulation • 100 games');
  note=tr('Alternatif senaryo. Sezonluk gol, yenilen gol ve puan ortalamalarıyla tarafsız sahada 100 Poisson simülasyonu. Ligler arası güç farkı modellenmedi.','An alternate scenario. 100 neutral-ground Poisson simulations using season scoring, conceding and points rates. No league strength adjustment.');
  note=leagues[o.l]+' × '+leagues[o.l2]+' • '+tr('Senaryo ','Scenario ')+o.seed+'. '+note;
  question=tr('Senin favorin kim?','Who is your favourite?');
 }
 if(!frames.length)throw Error(tr('Bu aralıkta kayıt yok.','No records in this range.'));
 const period=['titles','players','duel'].includes(o.mode)?' · '+frames[0].r+' – '+frames.at(-1).r:'';
 const headline='⚽ '+title+' | '+sub+period;
 const desc=headline+'\n\n'+note+'\n\n'+question+' '+tr('Yorumlarda buluşalım!','Tell us in the comments!')+'\n\n#next90sim #'+tag+' '+tr('#Futbol #FutbolTarihi #Futbolİstatistikleri','#Football #FootballHistory #FootballStats');
 return {frames,title,sub,scope,question,headline,desc,options:o};
}
const api={records,parse,build,leagues,points,duel,season,club};
if(typeof module!=='undefined')module.exports=api;else root.HistoryStudio=api;
})(globalThis);
