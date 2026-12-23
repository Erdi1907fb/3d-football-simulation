(function(root,f){if(typeof module==='object')module.exports=f();else root.QuizEngine=f()})(globalThis,function(){
'use strict';
const modes={
 fifa:'FIFA Code',confed:'Confederations',cap:'International Records',kit:'Guess the Kit',grid:'Football Tic-Tac-Toe',bingo:'Football Bingo',scorer:'Top Scorer',leagueGoals:'League Goals',leagueGames:'League Appearances',assists:'League Assists',height:'Taller or Shorter',birthday:'Birth Year',wcCount:'World Cup Numbers',record:'Record Breakers',wcDuel:'World Cup Duel',face:'Face Reveal',career:'Career Journey',mystery:'Mystery Teammate',connect:'Who Connects These Clubs?',points:'100 Point Challenge',dna:'Football DNA',stats:'Guess the Stats',shirt:'Mystery Shirt Number',alphabet:'Football Alphabet',nation:'Guess the Nation',next:'Next Club',hidden:'Guess the Hidden XI',missing:'Missing Player',team:'Guess the Team',badge:'Guess the Badge',puzzle:'Badge Puzzle',memory:'Football Memory',coach:'Guess the Manager',higher:'Higher or Lower',more:'Who Has More?',number:'Guess the Number',rank:'Football Ranking',award:'Guess the Award Winner',transfer:'Guess the Transfer',fee:'Guess the Price',real:'Real or Fake Transfer',expensive:'Most Expensive Transfer',order:'Transfer Timeline',champ:'Guess the Champion',finalist:'Guess the Finalist',cup:'Guess the World Cup',match:'Guess the Match',score:'Finish the Score',geo:'Football Geography',flag:'Flag Reveal',timeline:'Football Timeline',host:'Guess the Host',goal:'Who Scored?',links:'Football Connections',odd:'Find the Impostor',stadium:'Stadium City',ref:'Guess the Referee',rule:'Laws of the Game',blind:'Blind Ranking',build:'Build Your XI'};
const trNames={
 fifa:'Milli takım kodu',confed:'Konfederasyonlar',cap:'Milli takım rekorları',kit:'Formayı tanı',grid:'Futbol XOX',bingo:'Futbol bingosu',face:'Yüzünden tanı',career:'Kariyer yolculuğu',mystery:'Gizli takım arkadaşı',connect:'Ortak futbolcu',points:'100 puan',dna:'Futbolcu profili',stats:'Milli kariyer',shirt:'Gizemli forma',alphabet:'İlk harf',nation:'Milli takımı bul',next:'Sonraki kulüp',hidden:'Gizli ilk 11',missing:'Eksik oyuncu',team:'Takımı tanı',badge:'Armayı tanı',puzzle:'Arma bulmacası',memory:'Futbol hafızası',coach:'Teknik direktörü bul',higher:'Kimin golü daha çok?',more:'Kim daha çok kazandı?',number:'Sayıyı bul',rank:'Futbol sıralaması',award:'Ödülü kim aldı?',transfer:'Transferi bul',fee:'Bonservisi tahmin et',real:'Gerçek mi, yanlış mı?',expensive:'En pahalı transfer',order:'Transfer sırası',champ:'Şampiyonu bul',finalist:'Finalisti bul',cup:'Hangi Dünya Kupası?',match:'Maçı bul',score:'Skoru tamamla',geo:'Futbol coğrafyası',flag:'Bayrağı tanı',timeline:'Futbol tarihi',host:'Ev sahibini bul',goal:'Golü kim attı?',links:'Ortak nokta',odd:'Farklı olanı bul',stadium:'Stadın şehri',ref:'Hakemi tanı',rule:'Oyun kuralları',blind:'Kör sıralama',build:'İlk 11’ini kur',wcCount:'Dünya Kupası sayıları',record:'Rekorun sahibi',wcDuel:'Kupa düellosu',scorer:'Gol kralı',leagueGoals:'Lig golleri',leagueGames:'Lig maçları',assists:'Lig asistleri',height:'Boy karşılaştırması',birthday:'Doğum yılı'};
function title(mode,lang){return (lang==='tr'?trNames[mode]:modes[mode])||(lang==='tr'?'Özel soru':'Custom question')}
const compTR={WORLD_CUP:'Dünya Kupası','UEFA-CL':'Şampiyonlar Ligi','UEFA-EL':'Avrupa Ligi','UEFA-ECL':'Konferans Ligi',AFCON:'Afrika Uluslar Kupası',ASIAN_CUP:'Asya Kupası','TUR-TC':'Türkiye Kupası','ENG-PL':'Premier Lig','FIFA-CWC':'FIFA Kulüpler Dünya Kupası',CONFEDERATIONS_CUP:'Konfederasyonlar Kupası'};
const links=['https://github.com/florentfougeres/OpenFootballBase-Data/releases/tag/data-1.46.3','https://github.com/jfjelstul/worldcup','https://github.com/lipis/flag-icons','https://www.theifab.com/laws/latest/','assets/catalog.js'];
const clean=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/f\.c\.|\b(fc|cf|afc|sc|fk)\b|[^a-z0-9]/g,'').replace('cotedivoire','ivorycoast').replace('turkiye','turkey').replace('republicofireland','ireland').replace('czechrepublic','czechia');
const uniq=a=>[...new Set(a.filter(x=>x!=null&&x!==''))];
const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function shuffle(a,r){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function valid(q){
 return !!(q&&q.id&&q.text.trim()&&q.answer.trim()&&q.source&&q.answer===q.truth&&
 (!q.options.length||q.options.includes(q.answer)&&new Set(q.options.map(s=>s.toLowerCase().trim())).size===q.options.length&&q.options.every(s=>s.trim())));
}
function studio(d,p,w,m,crests={},shirts=Object.entries(d.kits).map(([n,path])=>[n,"home",path])){
 d={...d,logos:{...d.logos},catalogLeagues:{...d.catalogLeagues}};
 for(const [name,[league]] of Object.entries(crests)){
  if(!d.logos[name]){d.logos[name]='~'+name;d.catalogLeagues[name]=league}
 }
 const geo=Object.keys(d.geo),badges=Object.keys(d.logos).filter(name=>d.catalogLeagues[name]!=='Millî / National'),byId=new Map(p.map(x=>[x.id,x]));
 const flags={...Object.fromEntries(geo.map(k=>[d.geo[k][0],k])),Turkey:'tr','Republic of Ireland':'ie','Ivory Coast':'ci','Czech Republic':'cz','South Korea':'kr','DR Congo':'cd'};
 const crestIndex=new Map(badges.map(n=>[clean(n),d.logos[n]]));
 const icon=n=>d.logos[n]||crestIndex.get(clean(n))||(flags[n]?'@'+flags[n]:'');
 const badgePeers=n=>{
  const same=badges.filter(b=>d.catalogLeagues[b]===d.catalogLeagues[n]);
  return same.length>=5?same:badges.filter(b=>d.catalogLeagues[b]!=='Millî / National')
 };
 const yearPlayers={},cupPeers={},transfersBySeason={};
 for(const a of p)(yearPlayers[+a.b.slice(0,4)]??=[]).push(a);
 for(const a of d.transfers)(transfersBySeason[a[2]]??=[]).push(a[1]);
 for(const row of w){
  const group=cupPeers[row[1].slice(0,4)]??=new Set();group.add(row[2]);group.add(row[3]);
 }
 function peers(x){
  const yr=+x.b.slice(0,4),list=[];
  for(let offset=0;offset<=6;offset++){
   for(const y of offset?[yr-offset,yr+offset]:[yr]){
    for(const a of yearPlayers[y]||[])if(a.pos===x.pos&&a.id!==x.id&&a.stars>=Math.min(x.stars*.7,55))list.push(a);
   }
   if(list.length>=16)return list;
  }
  return list.length>=6?list:p.slice(0,120);
 }
 const region=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['tr'],{type:'region'}):null;
 const local={'United States':'ABD','United States of America':'ABD','Korea Republic':'Güney Kore','South Korea':'Güney Kore',England:'İngiltere',Scotland:'İskoçya',Wales:'Galler','Northern Ireland':'Kuzey İrlanda','West Germany':'Batı Almanya',Yugoslavia:'Yugoslavya','Soviet Union':'Sovyetler Birliği',Czechoslovakia:'Çekoslovakya','Korea, Japan':'Güney Kore, Japonya',GK:'Kaleci',MF:'Orta saha',FW:'Forvet',DF:'Defans'};
 for(const [name,key] of Object.entries(flags))if(region&&key.length===2)local[name]=region.of(key.toUpperCase());
 const translate=a=>local[a]||a;
 const byNation={},totals={},first=[],squads=[],goals=[],cups={},aliases={};
 for(const [c,y,n] of d.titles){(cups[c]??=[]).push([y,n])}
 for(const x of p){
  if(x.nat)(byNation[x.nat]??=[]).push(x);
  aliases[x.n]=(aliases[x.n]||0)+1;
 }
 for(const v of w){
  for(const i of [9,10])if(v[i].length===11&&new Set(v[i].map(a=>a[0])).size===11)squads.push([v,i]);
  for(const g of v[11]){
   if(v[11].filter(a=>a[1]===g[1]&&a[2]===g[2]).length===1)goals.push([v,g]);
   const a=totals[g[3]]??={n:g[0],g:0};a.g++;
  }
 }
 for(const row of m)if(/^(Finals, Final|Final)$/i.test(row[6]))first.push(row);
 const scorers=Object.values(totals).filter(x=>x.g>=3).sort((a,b)=>b.g-a.g||a.n.localeCompare(b.n));
 const medals=Object.entries(cups).filter(([c])=>['WORLD_CUP','EURO','COPA_AMERICA','AFCON','ASIAN_CUP'].includes(c)).flatMap(([c,list])=>{
   const count={};for(const [year,n] of list)if(year<=2022)count[n]=(count[n]||0)+1;
   return Object.keys(count).map(n=>({c,n,g:count[n]}))
 });
 const contests=uniq([...m.map(x=>x[0]),...Object.keys(cups),...p.flatMap(x=>x.l)]).filter(c=>d.comp[c]);
 // Every group comes from complete finals tournaments, never from the sampled club calendar.
 const metrics=[
  ['Maç','Matches'],['Gol','Goals scored'],['Yenilen gol','Goals conceded'],['Gol yemeden biten maç','Clean sheets'],
  ['Golsüz kalınan maç','Games without scoring'],['Galibiyet','Wins'],['Beraberlik','Draws'],['Yenilgi','Losses'],
  ['En yüksek maç golü (takım)','Most goals scored in one game'],['En fazla yenilen gol','Most conceded in one game'],
  ['En az 3 gol atılan maç','Games scoring 3+'],['Tek farklı galibiyet','One-goal wins'],['İki takım da gol attı','Both teams scored'],
  ['0–0 biten maç','Goalless draws'],['Tek maçta en büyük galibiyet farkı','Largest winning margin']
 ];
 const stages=[['Tümü','All'],['İlk grup','First group'],['Eleme','Knockout'],['1930–2022','1930–2022']];
 const records=new Map(),stats=[];
 for(const row of w)for(const side of [0,1]){
  const y=+row[1].slice(0,4),name=row[2+side],a=+row[4+side],b=+row[5-side];
  for(const stage of [0,3,...(row[8]==='group stage'?[1]:/group|final round/.test(row[8])?[]:[2])]){
   const k=stage+'|'+(stage===3?0:y);
   if(!records.has(k))records.set(k,new Map());
   const teams=records.get(k);
   if(!teams.has(name))teams.set(name,Array(15).fill(0));
   const vals=teams.get(name);
   [1,a,b,b===0,a===0,a>b,a===b,a<b,a,b,a>=3,a-b===1,a*b>0,a+b===0,a-b].forEach((n,j)=>{
    vals[j]=[8,9,14].includes(j)?Math.max(vals[j],n):vals[j]+Number(n);
   });
  }
 }
 for(const [k,teams] of records){
  const [stage,y]=k.split('|').map(Number);
  for(let metric=0;metric<metrics.length;metric++){
   const list=Array.from(teams,([name,v])=>[name,v[metric]]).sort((a,b)=>b[1]-a[1]);
   if(list[0][1]===list.at(-1)[1])continue;
   for(let ix=0;ix<list.length;ix++)stats.push({stage,y,metric,list,ix});
  }
 }
 const groups={Players:'birthday face career connect points dna stats shirt alphabet nation next blind build',Teams:'kit grid bingo badge puzzle memory coach geo stadium',History:'score match ref finalist',International:'fifa confed cap cup host hidden missing goal mystery team links odd flag',Transfers:'transfer fee real expensive order',Honours:'scorer champ award timeline',Numbers:'leagueGoals leagueGames assists height wcCount record wcDuel higher more number rank',Rules:'rule'};
 const category=Object.fromEntries(Object.entries(groups).flatMap(([k,v])=>v.split(' ').map(x=>[x,k])));
 const rules=[
 ['Penaltı noktası kaleye kaç metre uzakta?','Distance to the penalty mark in metres?',11,1],
 ['Kale genişliği kaç metredir?','How wide is a goal in metres?',7.32,1],
 ['Bir takım en az kaç kişiyle maça başlayabilir?','Minimum players per team to start?',7,3],
 ['Normal bir devre kaç dakika?','Standard half length in minutes?',45,7],
 ['Bir oyuncu aynı maçta kaç sarı kartla atılır?','How many cautions dismiss a player?',2,12],
 ['Penaltıda rakipler toptan en az kaç metre uzakta durur?','Minimum distance of opponents from the penalty mark in metres?',9.15,14],
 ['Standart maçta bir takım sahada en fazla kaç kişi olabilir?','Maximum players per team on the field?',11,3],
 ['Kale yüksekliği kaç metredir?','How high is a goal in metres?',2.44,1],
 ['Köşe yayı yarıçapı kaç metre?','Corner arc radius in metres?',1,1,3],
 ['Çizgilerin azami genişliği kaç cm?','Maximum line width in cm?',12,1,1],
 ['Uluslararası maçta minimum saha uzunluğu kaç metre?','Minimum international pitch length in metres?',100,1,2],
 ['Uluslararası maçta maksimum saha genişliği kaç metre?','Maximum international pitch width in metres?',75,1,1],
 ['Topun minimum çevresi kaç cm?','Minimum ball circumference in cm?',68,2,2],
 ['Maç başında topun azami ağırlığı kaç gram?','Maximum ball weight at kick-off in grams?',450,2,2],
 ['Kale alanı kaç metre derinliğinde?','Goal area depth in metres?',5.5,1,5],
 ['Ceza alanı kaç metre derinliğinde?','Penalty area depth in metres?',16.5,1,6],
 ['Seri penaltılarda ilk turda takım başına en fazla kaç vuruş yapılır?','Maximum initial shootout kicks per side?',5,10,9],
 ['Köşe bayrağının minimum yüksekliği kaç metre?','Minimum corner flagpost height in metres?',1.5,1,1],
 ['Taçta rakip en az kaç metre uzakta durmalı?','Minimum distance from a throw-in in metres?',2,15,4],
 ['Uzatmanın bir devresi en fazla kaç dakika?','Maximum length of one extra-time period in minutes?',15,7,9]];
 const map={fifa:d.teams,confed:d.teams,cap:d.teams,kit:shirts,scorer:d.scorers,wcCount:stats,record:stats,wcDuel:stats,mystery:squads,hidden:squads,missing:squads,team:squads,links:squads,odd:squads,goal:goals,cup:d.hosts,host:d.hosts,
 flag:geo,badge:badges,puzzle:badges,memory:badges,geo:d.clubs,stadium:d.clubs,coach:d.coaches,
 higher:scorers,number:scorers,more:medals,rank:scorers,award:d.awards,champ:d.titles,timeline:d.titles,
 score:m,match:m,ref:m,finalist:first,rule:rules};
 for(const mode of ['fee','transfer','real','expensive','order'])map[mode]=d.transfers;
 function meta(mode,v){
  if(!map[mode]){
   if(mode==='shirt'&&v.shirt)return [[v.shirt[3]],parseInt(v.shirt[0]),v.nat,v.f,v];
   return [v.l.concat(v.titles),v.path[0][0],v.nat,v.f,v];
  }
  if(map[mode]===stats)return [['WORLD_CUP'],v.y||2022,v.list[v.ix][0]];
  if(map[mode]===squads||mode==='goal')return [['WORLD_CUP'],+v[0][1].slice(0,4),mode==='goal'?v[1][2]:v[0][v[1]-7]];
  if(map[mode]===d.teams)return [[],2026,v[0],flags[v[0]]];
  if(mode==='flag')return [[],0,d.geo[v][0],v];
  if(mode==='geo'||mode==='stadium')return [[],+v[5],null,v[2]?.toLowerCase()];
  if(mode==='coach')return [[],parseInt(v[3])];
  if(mode==='champ'||mode==='timeline')return [[v[0]],v[1],v[2]];
  if(mode==='scorer')return [[v[0]],parseInt(v[1])];
  if(mode==='award')return [[],v[1]];
  if(mode==='more')return [[v.c],2022,v.n];
  if(map[mode]===scorers)return [['WORLD_CUP'],2022];
  if(map[mode]===d.hosts)return [['WORLD_CUP'],+v[0]];
  if(map[mode]===d.transfers)return [byId.get(v[0])?.l||[],parseInt(v[2]),byId.get(v[0])?.nat,null,byId.get(v[0])];
  if(map[mode]===m||mode==='finalist')return [[v[0]],parseInt(v[1])];
  return [[],0];
 }
 function eligible(mode,v,i){

  if(mode==='cap')return v[3]&&v[4]&&v[3].length<38&&v[4].length<38&&/\(\d+\)/.test(v[3])&&/\(\d+\)/.test(v[4]);
  if(mode==='record')return v.ix===0&&v.list[0][1]>v.list[1][1];
  if(!map[mode]){
   if(aliases[v.n]>1)return false;
   switch(mode){
    case 'grid':case 'bingo':return !!v.nat&&!!v.pos&&v.path.length>=3&&v.stars>=55;
    case 'height':return !!v.h;
    case 'assists':return v.best?.[4]>0;
    case 'leagueGames':case 'leagueGoals':return !!v.best;
    case 'face':return !!v.img;
    case 'nation':return !!v.nat;
    case 'build':return !!v.pos;
    case 'shirt':return !!v.shirt;
    case 'career':case 'connect':case 'next':return new Set(v.path.map(a=>a[1])).size>=3;
    case 'points':case 'dna':return !!v.nat&&v.h&&v.pos;
    case 'stats':return !!v.nat&&v.g>0;
    default:return true;
   }
  }
  switch(mode){
   case 'geo':return !!d.geo[v[2]?.toLowerCase()]&&v[1].length<34;
   case 'stadium':return !!v[3]&&!!v[4]&&v[4].length<40;
   case 'ref':return !!v[8]&&v[8].length<34;
   case 'flag':return !!d.geo[v][1]&&d.geo[v][0].length<31;
   case 'timeline':return cups[v[0]]?.length>=4;
   case 'odd':return v[0][19-v[1]].length===11;
   case 'coach':return v[1]&&v[2]&&v[2].length<40;
   case 'higher':case 'rank':return v.g>3;
   case 'more':return medals.some(a=>a.c===v.c&&a.g!==v.g);
   default:return true;
  }
 }
 // Rank against the complete eligible pool, before filters. A narrow search
 // must not turn an obscure team into the easiest question.
 const visibility=new Map(),levels=new Map();
 const add=(name,n)=>{const k=clean(name);visibility.set(k,(visibility.get(k)||0)+n)};
 for(const [comp,y,name] of d.titles)add(name,(/UEFA-CL|WORLD_CUP|EURO$/.test(comp)?45:4)*(y>=2000?2:1));
 for(const [comp,date,h,a] of m){
  const w=(comp==='UEFA-CL'?6:1)*(parseInt(date)>=2010?2:1);add(h,w);add(a,w)
 }
 for(const row of w){add(row[2],15);add(row[3],15)}
 for(const player of p)if(player.stars>=55)for(const club of new Set(player.path.map(x=>x[1])))add(club,player.stars/45);
 const fame=name=>Math.log1p(visibility.get(clean(name))||0);
 // Estimate recognition for a football audience. Use explicit reference
 // clubs to anchor each end, not a mandatory percentage per level.
 const clubSet=s=>new Set(s.split('|').map(clean));
 const icons=clubSet('Real Madrid|FC Barcelona|Atlético de Madrid|Liverpool|Arsenal|Manchester City|Manchester United|Chelsea|Tottenham Hotspur|Bayern München|Borussia Dortmund|Juventus|AC Milan|Inter|Roma|Napoli|Paris Saint-Germain|Galatasaray|Fenerbahçe|Beşiktaş|Trabzonspor|Ajax|Porto|Benfica|Sporting CP|Celtic|Boca Juniors|River Plate|Inter Miami CF|Al Nassr|Al Hilal|PSV Eindhoven|Feyenoord|Bayer Leverkusen|Sevilla FC|Olympique de Marseille|AS Monaco|Leicester City|Aston Villa|Newcastle United|Cr Flamengo|Santos FC');
 const known=clubSet('Rangers FC|Club Brugge|RSC Anderlecht|Atalanta|Eintracht Frankfurt|RB Leipzig|Lazio|Athletic Club|Real Betis|Valencia CF|Villarreal CF|Olympique Lyonnais|LOSC|West Ham United|Leeds United|Everton|Brighton|Real Sociedad|Olympiacos|Panathinaikos|AEK Athens|Salzburg|Crvena Zvezda|Shakhtar Donetsk|Dinamo Kyiv|GNK Dinamo Zagreb|AZ Alkmaar|SC Braga|Corinthians|SC Corinthians Paulista|Se Palmeiras|Fluminense FC|Sao Paulo FC|La Galaxy|New York Red Bulls|Vissel Kobe|Urawa Red Diamonds|Al Ahly|Al Ittihad|Besiktas|Stade Rennais');
 const international=new Map();
 for(const [competition,date,h,a] of m){
  if(!/^UEFA-(CL|EL|ECL)$/.test(competition))continue;
  for(const name of [h,a]){
   const k=clean(name);
   international.set(k,(international.get(k)||0)+(competition==='UEFA-CL'?2:1)*(parseInt(date)>=2014?1:.35));
  }
 }
 function badgeLevel(name){
  const k=clean(name),league=d.catalogLeagues[name]||'';
  if(icons.has(k))return 0;
  if(known.has(k))return 1;
  const continental=international.get(k)||0;
  const major=/^(eng2|ger2|fra2|esp2|ita2|bra|arg|mex|usa|por|ned|bel|sco|gre|jpn|ksa|aut|den|sui|rus|ukr|chn|kor|swe|nor|cze|pol|cro|srb)$/;
  const evidence=fame(name);
  if(continental>=30 || (d.kits[name]&&evidence>=5.5))return 1;
  if(d.kits[name]||continental>=3||evidence>=3.8||major.test(league)||!d.logos[name].startsWith('~'))return 2;
  return 3;
 }
 function familiarity(mode,v){
  const [,year,nation,,x]=meta(mode,v);
  const age=Number.isFinite(+year)&&year>1800?Math.max(0,2026-year):0;
  if(x)return x.stars+(x.a?4:0)+(x.titles.length?2:0)+Math.min(3,x.g/50||0);
  if(mode==='kit')return fame(v[0])+({home:5,away:1,third:-1})[v[1]];
  if(mode==='rule')return v[4]??({45:10,11:8,2:8,7:5,7.32:3,2.44:2,9.15:1}[v[2]]||0);
  if(mode==='flag'||map[mode]===d.teams)return fame(nation)+(byNation[nation]?.length||0)/100;
  if(mode==='stadium'||mode==='geo')return fame(v[1])+fame(d.geo[v[2]?.toLowerCase()]?.[0])*.15+(v[4]?1:0);
  if(mode==='coach')return fame(v[2].split(' (')[0])+fame(v[1])-age/18;
  if(map[mode]===m||mode==='finalist')return fame(v[2])+fame(v[3])+(v[0]==='UEFA-CL'?3:0)+(/, Final$/.test(v[6])?4:0)-age/12;
  if(map[mode]===stats)return fame(nation)+4/(1+v.ix)-age/15;
  if(map[mode]===scorers||mode==='more')return v.g+fame(v.n);
  if(map[mode]===squads||mode==='goal')return fame(nation)-age/10;
  return fame(v[2])+fame(v[1])-age/10+(/^(WORLD_CUP|UEFA-CL|EURO)$/.test(v[0])?4:0)
 }
 function grades(mode){
  if(levels.has(mode))return levels.get(mode);
  const data=map[mode]||p,ranked=[],result=new Uint8Array(data.length);
  if(data===badges){
   data.forEach((name,i)=>result[i]=badgeLevel(name));
   levels.set(mode,result);return result;
  }
  for(let i=0;i<data.length;i++)if(eligible(mode,data[i],i))ranked.push([i,familiarity(mode,data[i])]);
  // Seeded tie breaks avoid assigning entire countries to one level by file order.
  const jitter=random(386);
  for(const row of ranked)row[1]+=jitter()*.001;
  ranked.sort((a,b)=>b[1]-a[1]);
  const cuts=[.25,.50,.75];
  ranked.forEach(([i],j)=>result[i]=cuts.reduce((k,cut)=>k+(j>=ranked.length*cut),0));
  levels.set(mode,result);return result
 }
 function pool(o={}){
  const bank={},list=o.modes?.length?o.modes:Object.keys(modes),and=o.and;
  const matches=(arr,values)=>!arr?.length||(and?arr.every(v=>values.includes(v)):arr.some(v=>values.includes(v)));
  const search=(o.search||'').split(',').map(clean).filter(Boolean);
  for(const mode of list){
   if(mode==='cap'&&o.now>Date.parse(d.date)+90*86400000)continue;
   if(!modes[mode]||o.categories?.length&&!o.categories.includes(category[mode]))continue;
   const data=map[mode]||p,bins=[[],[],[],[]],grade=grades(mode);bank[mode]=bins;
   for(let i=0;i<data.length;i++){
    const v=data[i];if(!eligible(mode,v,i))continue;
    const [cs,year,nation,flag,x]=meta(mode,v);
    if(o.players?.length&&!o.players.includes(x?.id)||o.metrics?.length&&(!v.list||!o.metrics.includes(String(v.metric)))||o.stage?.length&&(!v.list||!o.stage.includes(String(v.stage)))||!matches(o.comps,cs)||!matches(o.nations,[nation,d.geo[flag]?.[0]])||!matches(o.areas,[d.geo[flags[nation]||flag]?.[1]])||
     !matches(o.positions,[x?.pos])||!matches(o.tags,x?[x.last==='2025/26'?'2025/26':'',x.a?'Award':'',x.titles.length?'Champion':'',x.stars>=85?'Legend':'',+x.b.slice(0,4)>=2004?'U23':'',x.img?'Portrait':'']:[])||
     o.from&&(x?Math.max(parseInt(x.last)||0,x.path.at(-1)[0]):year)<o.from||o.to&&year>o.to)continue;
    if(search.length){
     const name=clean(x?x.n+' '+x.path.map(a=>a[1]).join(' '):v.list?v.list[v.ix][0]:JSON.stringify(v));
     if(!(and?search.every(s=>name.includes(s)):search.some(s=>name.includes(s))))continue;
    }
    const level=grade[i];
    bins[level].push(i);
   }
  }
  return bank;
 }
 function question(mode,i,o={},seed=1){
  const r=random(seed),pick=a=>a[Math.floor(r()*a.length)],v=(map[mode]||p)[i];
  const en=o.lang==='en',t=(a,b)=>en?b:a;
  const [cs,year,nat,flag,x]=meta(mode,v);
  const cn=c=>!en&&compTR[c]||d.comp[c];
  let id=mode+':'+i,subject=id,text='',answer='',other=[],hints=[],detail='',images=[],after='',xi,source=0,preference=false;
  const names=p.slice(0,120).map(a=>a.n),nations=Object.keys(byNation);
  const nums=n=>[1,-1,2,-2,4,6,8,10].map(j=>+(Number(n)+j).toFixed(2)).filter(j=>j>=0).map(String);
  const money=v=>v[5]+' '+Number((v[6]/1e6).toFixed(3))+' M';
  const who=t('Bu futbolcu kim?','Who is this player?');
  const clubs=x?.path.map(a=>a[1]);
  if(map[mode]===stats){
   const {stage,y,metric,list,ix}=v,[name,value]=list[ix];
   const scope=cn('WORLD_CUP')+' '+(y||'')+' · '+stages[stage][+en]+' · '+metrics[metric][+en];
   source=1;subject=name;id=['wc',stage,y,metric,name].join(':');
   detail=t('Seri penaltılar hariç','Excludes shootouts');
   if(mode==='wcCount'){
    text=name+' · '+scope+'?';answer=String(value);other=nums(value);images=[icon(name)];
   }else if(mode==='record'){
    text=scope+' · '+t('Lider kim?','Who led?');answer=name;after=icon(name);other=list.slice(1,10).map(a=>a[0]);detail=value+' · '+detail;
   }else{
    const [opp,n]=pick(list.filter(a=>a[1]!==value));
    id=['duel',stage,y,metric,...[name,opp].sort()].join(':');
    text=scope+' · '+t('Hangisi daha fazla?','Which side had more?');
    answer=value>n?name:opp;other=[name,opp];images=[icon(name),icon(opp)];detail=name+' '+value+' · '+opp+' '+n+' · '+detail;
   }
  }else if(!map[mode]){
   subject=x.id;id='player:'+x.id;
   answer=x.n;after=x.img;other=peers(x).map(a=>a.n);detail=[x.nat,x.pos,x.b].filter(Boolean).join('  ·  ');
   const clue=[x.nat,x.pos,x.b,x.path[0][1]].filter(Boolean);
   text=who;hints=clue;
   if(['leagueGoals','leagueGames','assists','birthday'].includes(mode)){
    const k={leagueGoals:3,leagueGames:2,assists:4}[mode];
    text=x.n+' · '+(k?x.best[0]+' · '+x.best[1]+' · ':'')+title(mode,o.lang||'tr')+'?';
    answer=String(k?x.best[k]:x.b.slice(0,4));other=nums(answer);hints=[];detail=k?x.best[1]:x.b;images=[x.img];id=mode+x.id;
   }
   if(mode==='height'){
    const b=pick(p.slice(0,200).filter(a=>a.h&&a.h!==x.h&&a.n!==x.n));
    text=t('Kim daha uzun?','Who is taller?');answer=x.h>b.h?x.n:b.n;other=[x.n,b.n];hints=[];images=[x.img,b.img];after='';detail=x.n+' '+x.h+' cm · '+b.n+' '+b.h+' cm';id='height:'+ [x.id,b.id].sort().join('/');
   }
   if(mode==='grid'||mode==='bingo'){
    const club=x.path.find(a=>a[2]>=20)?.[1]||clubs[0];
    const included=a=>a.nat===x.nat&&a.path.some(b=>clean(b[1])===clean(club))&&a.pos===x.pos;
    const wrong=shuffle(p.slice(0,450).filter(a=>a.nat&&a.nat!==x.nat&&!included(a)&&a.n!==x.n),r).slice(0,8);
    if(wrong.length<8)return null;
    text=(mode==='grid'?t('Kesişimi bul','Match the clues'):t('Doğru kareyi seç','Pick the square'))+' · '+[en?x.nat:translate(x.nat),club,en?x.pos:translate(x.pos)].join(' · ');
    xi=shuffle([x.n,...wrong.map(a=>a.n)],r);hints=[];other=[];id='grid:'+x.id;
   }
   if(mode==='face'){images=[x.img];hints=[]}
   if(mode==='dna')hints=[x.nat,x.pos,x.h+' cm',x.b];
   if(mode==='career'||mode==='connect'){
    hints=x.path.slice(-5).map(a=>a[0]+' · '+a[1]);text=t('Bu kariyer kime ait?','Whose career is this?');
    if(mode==='connect'){hints=uniq(clubs).slice(-4);text=t('Bu kulüpleri kim birleştiriyor?','Who played for all these clubs?')}
    images=hints.map(s=>icon(s.split(' · ').pop()));detail=clue.join(' · ');
    const overlaps=a=>hints.every(h=>a.path.some(b=>h===b[1]||h===b[0]+' · '+b[1]));
    other=peers(x).filter(a=>!overlaps(a)).map(a=>a.n);
    if(o.format==='open')hints.unshift(x.b);
   }
   if(mode==='alphabet')text=x.n[0].toUpperCase()+'…  '+who;
   if(mode==='points')hints=[x.pos,x.h+' cm',x.nat,clubs[0],x.b];
   if(mode==='stats'){text=d.date+' · '+who;hints=[x.nat,x.c+t(' milli maç',' caps'),x.g+t(' milli gol',' international goals'),x.b]}
   if(mode==='shirt'){const [yr,team,num]=x.shirt;text=yr+' · '+team+' · #'+num;hints=[x.pos,x.b].filter(Boolean);images=[icon(team)]}
   if(mode==='nation'){text=x.n+' · '+t('Hangi A milli takımda oynadı?','Which senior national side?');answer=x.nat;other=nations;images=[x.img];after=icon(answer);hints=clubs.slice(-3);id='nation:'+x.id}
   if(mode==='next'){let j=x.path.findIndex((a,k)=>k&&a[1]!==clubs[k-1]);text=x.n+' · '+x.path[j][0]+' · '+clubs[j-1]+' → ?';answer=clubs[j];other=badges;images=[x.img];hints=[];id='next:'+x.id}
   if(['blind','build'].includes(mode)){preference=true;images=[x.img];text=x.n+' · '+(mode==='blind'?t('Kaçıncı sıraya koyarsın?','Where would you rank him?'):t('İlk 11’ine alır mısın?','In your starting XI?'));answer=t('Seçim senin','Your call');other=[]}
  }else if(map[mode]===squads||mode==='goal'){
   source=1;const [row,k]=v,[key,date,h,a]=row;
   const pair=h+' – '+a;id=mode+':'+key+':'+(mode==='goal'?k[3]:k);subject=key;
   detail=date+' · '+pair;other=names;
   if(mode==='goal'){
    text=detail+' · '+k[2]+' '+k[1]+' · '+t('Golü kim attı?','Who scored?');answer=k[0];images=[icon(k[2])];other=row[9].concat(row[10]).map(a=>a[0]).concat(names);
   }else{
    const side=row[k-7],s=row[k],j=i%11;xi=s.map(a=>a[0]);images=[];
    if(mode==='hidden'||mode==='team'||mode==='links'){
     answer=side;text=date+' · '+t('Hangi milli takım?','Which national team?');other=Array.from(cupPeers[date.slice(0,4)]);after=icon(side);
     if(mode!=='hidden'){hints=xi.slice(0,5);xi=null}
     if(mode==='links'){text=t('Bu futbolcular hangi milli takımda buluştu?','Which national side connects these players?');hints=s.slice(-4).map(a=>a[0]);detail=date+' · '+pair}
     id='xi:'+key+':'+k;
    }else if(mode==='odd'){
     answer=row[19-k][0][0];text=side+' · '+date+' · '+t('Bu ilk 11’de kim yok?','Who was not in this XI?');other=xi;xi=null;
    }else{
     answer=xi[j];xi[j]='?';text=detail+' · '+side+' #'+s[j][2]+' · '+t('Eksik oyuncu?','Who is missing?');
     if(mode==='mystery'){hints=xi.filter(n=>n!=='?').slice(0,5);xi=null}
     id='missing:'+key+':'+k;
    }
   }
  }else if(map[mode]===d.teams){
   const name=en?v[0]:translate(v[0]);id=mode+v[1];subject=v[1];answer=v[0];other=d.teams.map(a=>a[0]);after=icon(v[0]);
   if(mode==='fifa')text=v[1]+' · '+t('Hangi milli takım?','Which national team?');
   if(mode==='cap'){
    text=d.date+' · '+t('Bu rekorlar hangi milli takıma ait?','Which team owns these records?');
    hints=[t('Milli maç · ','Caps · ')+v[3],t('Gol · ','Goals · ')+v[4]];
   }
   if(mode==='confed'){
    text=name+' · '+t('Hangi konfederasyon?','Which confederation?');answer=v[2];other=d.teams.map(a=>a[2]);images=[after];after='';
   }
  }else if(mode==='kit'){
   const [club,type,path]=v;
   source=4;text='2026/27 · '+({home:t('İç saha','Home'),away:t('Deplasman','Away'),third:t('Alternatif','Third')})[type]+t(' · Hangi takım?',' · Which club?');
   answer=club;images=[path];other=badgePeers(club);after=icon(club);
   id='kit:'+club+(type==='home'?'':':'+type);subject='club:'+club;
  }else if(map[mode]===badges||mode==='flag'){
   const is=mode==='flag';source=is?2:4;answer=is?d.geo[v][0]:v;text=is?t('Hangi bayrak?','Which flag?'):t('Bu arma kimin?','Name the team');
   images=[is?'@'+v:icon(v)];other=is?geo.filter(f=>d.geo[f][1]===d.geo[v][1]||d.geo[v][1]==='Antarctica').map(f=>d.geo[f][0]):badgePeers(v);id=(is?'flag:':'badge:')+v;
   if(!is)subject='club:'+v;
   if(mode==='memory'){text=t('İlk arma hangisiydi?','Which badge came first?');const a=shuffle(badges.filter(n=>n!==v),r).slice(0,3);images.push(...a.map(icon));other=a}
  }else if(mode==='geo'||mode==='stadium'){
   const stadium=mode==='stadium';text=v[1]+' · '+(stadium?v[4]+' · '+t('Hangi şehir?','Which city?'):t('Hangi ülke?','Which country?'));
   answer=stadium?v[3]:d.geo[v[2].toLowerCase()][0];other=stadium?d.clubs.slice(0,120).map(a=>a[3]).filter(Boolean):geo.map(k=>d.geo[k][0]);after=icon(answer);images=[icon(v[1])];subject=v[0];id=mode+v[0];
  }else if(mode==='coach'){
   text=v[2]+' · '+v[3]+' · '+t('Göreve başlayan teknik direktör?','Which coach took charge?');answer=v[1];other=d.coaches.slice(-120).map(a=>a[1]);subject=v[0];
  }else if(mode==='rule'){
   source=3;text=v[+en];answer=String(v[2]);other=nums(v[2]);detail=t('IFAB · Kural ','IFAB · Law ')+v[3];
  }else if(map[mode]===d.transfers){
   const [key,n,season,from,to]=v;subject=key;id='transfer:'+key+season+from+to;detail=season+' · '+from+' → '+to;
   if(mode==='fee'){text=n+' · '+detail+' · '+t('Bonservis?','Reported fee?');answer=money(v);other=d.transfers.filter(a=>a[5]===v[5]).slice(0,100).map(money);images=[x?.img]}
   else if(mode==='expensive'||mode==='order'){
    const cost=mode==='expensive';const a=pick(d.transfers.slice(0,90).filter(b=>b[0]!==key&&b[5]===v[5]&&b[6]!==v[6]&&b[2]!==season));if(!a)return null;
    text=cost?t('Hangisinin bonservisi daha yüksek?','Which transfer cost more?'):t('Hangisi önceydi?','Which move came first?');
    const label=b=>b[1]+' → '+b[4];answer=label((cost?v[6]>a[6]:season<a[2])?v:a);other=[label(a),label(v)];detail=(cost?money(v):season)+' · '+(cost?money(a):a[2]);images=[x?.img,byId.get(a[0])?.img];
   }else{text=detail+' · '+(mode==='real'?t('Bu transfer doğru mu?','Is this transfer real?'):who);answer=n;other=transfersBySeason[season].length>6?transfersBySeason[season]:names;after=x?.img;images=[icon(from),icon(to)]}
  }else if(mode==='champ'||mode==='timeline'){
   const [c,y,n]=v;subject=n;id='champ:'+c+y;
   const start=/^(ENG|TUR|UEFA|FRA|ITA|ESP|DEU|NLD|PRT|SCO|BEL)-/.test(c);
   const yearLabel=start?t('Sezon başlangıcı ','Season starting '):'';
   text=cn(c)+' · '+yearLabel+y+' · '+t('Şampiyon kim?','Who won?');answer=n;after=icon(n);
   other=cups[c].filter(b=>Math.abs(b[0]-y)<=20).map(b=>b[1]);
   if(mode==='timeline'){const dates=cups[c].filter(b=>clean(b[1])===clean(n)).map(b=>b[0]);if(y!==Math.max(...dates))return null;
    text=cn(c)+' · '+n+' · '+t('Hangi yılda kazandı?','Which winning year?')+' '+(start?yearLabel:'');answer=String(y);other=cups[c].map(b=>b[0]).filter(z=>!dates.includes(z)).map(String)}
  }else if(mode==='scorer'){
   text=cn(v[0])+' · '+v[1]+' · '+v[4]+t(' gol · Gol kralı?',' goals · Top scorer?');answer=v[2];other=d.scorers.filter(a=>a[0]===v[0]).map(a=>a[2]).concat(names);subject=v[3]||answer;after=byId.get(v[3])?.img;id=mode+v[0]+v[1];
  }else if(mode==='award'){
   text=v[0].replaceAll('_',' ')+' · '+year+' · '+t('Kazanan?','Winner?');answer=v[2];other=d.awards.filter(a=>a[0]===v[0]).map(a=>a[2]);after=byId.get(v[3])?.img;subject=v[3]||answer;id='award:'+v[0]+year;
  }else if(map[mode]===d.hosts){
   source=1;const [y,h,n]=v;id='host:'+y;text=cn('WORLD_CUP')+' · '+(mode==='host'?y+' · '+t('Ev sahibi?','Host?'):h+' · '+n+' 🏆 · '+t('Hangi yıl?','Which year?'));answer=mode==='host'?h:y;other=d.hosts.map(a=>a[+(mode==='host')]);after=icon(h);
  }else if(map[mode]===m||mode==='finalist'){
   const [c,date,h,a,hg,ag,round,ground,ref]=v,pair=h+' – '+a,result=hg+' – '+ag;
   id=c+date+pair;subject=pair;detail=pair+'   '+result;images=[icon(h),icon(a)];
   text=cn(c)+' · '+date+' · '+pair;
   if(mode==='ref'){text+=' · '+t('Hakem?','Referee?');answer=ref;other=m.slice(0,300).map(b=>b[8]).filter(Boolean)}
   if(mode==='score'){text+=' · '+t('Skor?','Score?');answer=result;other=['0 – 0','1 – 0','1 – 1','2 – 1','2 – 0','1 – 2','0 – 1','3 – 1','2 – 2']}
   if(mode==='match'||mode==='finalist'){
    text=cn(c)+' · '+date+' · '+h+' '+result+' ?';answer=a;images=[icon(h)];after=icon(a);
    other=m.slice(Math.max(0,i-70),i+120).filter(b=>b[0]===c).map(b=>b[3]).concat((cups[c]||[]).map(b=>b[1])).filter(n=>n!==h)
   }
  }else{
   const medalsMode=mode==='more';source=medalsMode?0:1;
   const scope=medalsMode?cn(v.c)+t(' · Kupa ≤ 2022',' · Titles ≤ 2022'):t('Dünya Kupası golleri · 1930–2022','World Cup goals · 1930–2022');
   const rest=(medalsMode?medals:scorers).filter(a=>a.c===v.c&&a.g!==v.g&&a.n!==v.n);
   const b=pick(rest);if(!b)return null;
   id=mode+':'+[v.n,b.n].sort().join('/')+(v.c||'WC');
   text=scope+' · '+t('Kim önde?','Who has more?');answer=v.g>b.g?v.n:b.n;other=[v.n,b.n];detail=v.n+' '+v.g+' · '+b.n+' '+b.g;
   if(mode==='number'){text=v.n+' · '+scope;answer=String(v.g);other=nums(v.g);id='goals:'+v.n}
   if(mode==='rank'){
    const e=pick(rest.filter(a=>a.g!==b.g));if(!e)return null;
    const s=[v,b,e].sort((a,b)=>b.g-a.g);text=scope+' · '+t('Çoktan aza sırala','Rank high to low');hints=shuffle(s,r).map(a=>a.n);answer=s.map(a=>a.n).join(' › ');detail=s.map(a=>a.g).join(' › ');other=[];
   }
  }
  if(!answer||/not applicable|undefined|^null$/i.test(text+answer)||!text||String(answer).length>78)return null;
  answer=String(answer).trim();
  const different=new Set([clean(answer)]);
  const distract=shuffle(uniq(other).map(String).filter(a=>a.length<44&&a.trim()&&!different.has(clean(a))&&different.add(clean(a))),r);
  if(grades(mode)[i]>=2 && !['odd','real','rank','memory'].includes(mode)){
   const distance=a=>Number.isFinite(+answer)&&Number.isFinite(+a)?Math.abs(+answer- +a):Math.abs(a.length-answer.length);
   distract.sort((a,b)=>distance(a)-distance(b));
  }
  let options=[];
  if(!preference&&!['rank','bingo','grid'].includes(mode)){
   if(mode==='real'||o.format==='bool'&&!['odd','height','wcDuel','more','higher','order','expensive'].includes(mode)){
    if(!distract.length)return null;const yes=r()<.5;
    text+='  •  '+(yes?answer:distract[0]);detail=answer;options=[t('Doğru','True'),t('Yanlış','False')];answer=options[+!yes];after='';
   }else if(o.format!=='open'||['height','wcDuel','higher','more','order','expensive','odd'].includes(mode)){
    if(!distract.length)return null;
    options=shuffle([answer,...distract.slice(0,(o.choices||4)-1)],r)
   }
  }
  if(!en){
   const regionMode=['fifa','cap','nation','geo','flag','wcDuel','record','more','team','links','hidden','host','champ'].includes(mode);
   if(regionMode){answer=translate(answer);options=options.map(translate)}
   hints=hints.map(translate);
   const localText=s=>s.split(' · ').map(k=>k.split(' – ').map(part=>{
    const pieces=part.match(/^(.+?)( (#?[0-9].*|🏆))$/);
    return pieces?translate(pieces[1])+pieces[2]:translate(part)
   }).join(' – ')).join(' · ');
   text=localText(text);detail=localText(detail);
  }
  const hintImages=['career','connect'].includes(mode)?hints.map(s=>icon(s.split(' · ').pop())):[];
  const template=map[mode]===stats?[mode,v.stage,v.metric].join('/'):mode;
  const q={index:i,seed,template,mode,id,category:category[mode],subject,answer,truth:answer,options,text,images:images.filter(Boolean),after:after||'',xi,hintImages,hints:hints.filter(Boolean),detail,source:map[mode]===badges&&crests[v]?.[2]?'https://a.espncdn.com/i/teamlogos/soccer/500/'+crests[v][2]+'.png':images.some(u=>u?.startsWith('~'))?'https://github.com/football-logos/football-crests':source===0?'https://github.com/florentfougeres/OpenFootballBase-Data/releases/tag/'+d.version:links[source],date:d.date,season:year,comps:cs,stars:x?.stars,preference};
  return valid(q)?q:null;
 }
 function generate(o={},skip=[],seed=1,bank=pool(o)){
  const r=random(seed),used=new Set(skip),out=[],n=o.count||5,subjects=new Set();
  const buckets=Object.entries(bank).map(([mode,bins])=>({mode,bins:bins.map(a=>shuffle(a,r))}));
  const weights=o.weights||{},quota=o.quota||{};
  for(let j=0;j<n;j++){
   const a=r()*100,level=o.difficulty==='progressive'?(n===1?0:Math.round(3*j/(n-1))):o.difficulty>=0?+o.difficulty:a<(o.easy??40)?0:a<100-(o.hard??15)?1:r()<.5?2:3;
   let found;
   const targets=Object.entries(quota).find(([k,v])=>out.filter(q=>q.mode===k).length<v);
   const order=buckets.map(b=>[b,b.mode===targets?.[0]?-1:-Math.log(r())/(weights[b.mode]??1)]).sort((a,b)=>a[1]-b[1]);
   const priority=o.difficulty>=0?[level]:[0,1,2,3].sort((a,b)=>Math.abs(a-level)-Math.abs(b-level));
   for(const l of priority){
    for(const [b] of order){
     if(weights[b.mode]===0)continue;
     const bin=b.bins[l];
     while(bin.length){
      const i=bin.pop(),q=question(b.mode,i,o,Math.floor(r()*4294967295));
      if(!q||used.has(q.id)||subjects.has(q.subject)||q.answer===out.at(-1)?.answer&&!q.preference&&q.options.length>2||o.favorites&&!o.favorites.includes(q.id))continue;
      used.add(q.id);subjects.add(q.subject);q.level=l;found=q;break;
     }
     if(found)break;
    }
    if(found)break;
   }
   if(!found)break;
   out.push(found);
  }
  if(o.difficulty==='progressive')out.sort((a,b)=>a.level-b.level);
  return out;
 }
 return {translate,metrics,stages,pool,generate,question,category,contests,groups,nations:Object.keys(byNation).sort()};
}
const posts={
 fifa:["Üç harfli FIFA kodunu doğru ülkeyle eşleştir.", "Match each three-letter FIFA code to its country.", "FIFA"],
 confed:["Ülkelerin hangi futbol konfederasyonuna bağlı olduğunu bul.", "Name the confederation each national team belongs to.", "MilliTakımlar", "NationalTeams"],
 cap:["Milli maç ve gol sayıları hangi ülkeyi işaret ediyor?", "Which nation do these international records point to?", "MilliTakımlar", "NationalTeams"],
 kit:["Renkler, yaka ve desenlerden formanın hangi kulübe ait olduğunu bul.", "Use the colours, collar and pattern to identify each club kit.", "Forma", "FootballKits"],
 grid:["Ülke, kulüp ve mevkiyi birleştirerek doğru oyuncuyu seç.", "Match nationality, club and position to pick the right player.", "FutbolXOX", "FootballGrid"],
 bingo:["Dokuz isim arasından tüm ipuçlarına uyan kareyi bul.", "Find the one square out of nine that fits every clue.", "FutbolBingo", "FootballBingo"],
 face:["Fotoğraftaki futbolcuyu ismini görmeden tanıyabilir misin?", "Can you put a name to the player in each photo?", "Futbolcular", "GuessThePlayer"],
 career:["Kulüpleri sezon sezon takip et ve bu kariyerin kime ait olduğunu bul.", "Follow the clubs season by season and name the player behind the career.", "Kariyer", "CareerPath"],
 mystery:["Takım arkadaşlarından yola çıkarak gizli futbolcuyu bul.", "Identify the mystery player from his teammates.", "TakımArkadaşı", "Teammates"],
 connect:["Bu kulüplerin hepsinde forma giyen futbolcu kim?", "Who wore the shirt of every club on screen?", "Kulüpler", "FootballClubs"],
 points:["İpuçları açıldıkça tahminini daralt. İlk ipucu sana yetiyor mu?", "Narrow down your guess as the clues appear. Is one enough?", "İpucu", "PlayerClues"],
 dna:["Mevki, ülke ve fiziksel özelliklerden oyuncunun kimliğini çöz.", "Use position, nationality and physical clues to identify the player.", "OyuncuProfili", "PlayerProfile"],
 stats:["Milli takım kariyerindeki sayılardan futbolcuyu tanı.", "Recognise the player from his international numbers.", "MilliKariyer", "InternationalCaps"],
 shirt:["Gizemli formanın arkasında hangi oyuncu var?", "Which player is behind the mystery shirt?", "Forma", "FootballShirts"],
 alphabet:["İsmin ilk harfini diğer ipuçlarıyla birleştir.", "Use the first letter and the remaining clues to name the player.", "İlkHarf", "FirstLetter"],
 nation:["Oyuncunun hangi A milli takımda oynadığını hatırla.", "Recall which senior national team the player represented.", "MilliTakım", "NationalTeam"],
 next:["Kariyer yolunda sıradaki durağı tahmin et.", "Guess the next club in the player's career.", "Transfer", "Transfers"],
 hidden:["İlk 11’deki isimler hangi milli takımı ele veriyor?", "Which national side can you recognise from its starting XI?", "İlk11", "StartingXI"],
 missing:["Kadroyu incele ve ilk 11’de boş kalan yeri doldur.", "Study the lineup and fill the gap in the starting XI.", "İlk11", "StartingXI"],
 team:["Maçın ipuçlarından sahaya çıkan takımı bul.", "Use the match clues to name the team.", "Takımlar", "GuessTheTeam"],
 badge:["Renkler, yıldızlar ve semboller hangi kulübü ele veriyor? Armaları sırayla tanımaya çalış.", "Which club do the colours, stars and symbols give away? Name each badge in order.", "ArmayıTanı", "GuessTheBadge"],
 puzzle:["Armanın parçalarına dikkat et. Kulübü hangi ayrıntıdan tanıdın?", "Study the pieces of the badge. Which detail gave the club away?", "ArmaBulmacası", "BadgePuzzle"],
 memory:["Armaların sırasını aklında tut ve ilk gördüğün kulübü hatırla.", "Remember the order of the badges and name the club you saw first.", "HafızaTesti", "MemoryChallenge"],
 coach:["Takımın başındaki teknik direktörü hatırlıyor musun?", "Can you remember who managed the team?", "TeknikDirektör", "Managers"],
 higher:["Gol sayılarını karşılaştır ve daha çok gol atan futbolcuyu seç.", "Compare the scorers and pick the one with more goals.", "Golcüler", "TopScorers"],
 more:["Başarıları karşılaştır. Hangi isim daha çok kazandı?", "Compare the honours. Who won more?", "Kupalar", "Trophies"],
 number:["Golcünün o turnuvada kaç kez ağları bulduğunu tahmin et.", "Guess how many times the scorer found the net in that tournament.", "GolSayısı", "Goals"],
 rank:["Golcüleri en çok gol atandan en aza doğru sırala.", "Rank the scorers from most goals to fewest.", "Sıralama", "PlayerRanking"],
 award:["Ödülün adını ve yılı eşleştirip kazananı bul.", "Match the award and year to the winner.", "Ödüller", "FootballAwards"],
 transfer:["İki kulüp arasındaki transferin hangi futbolcuya ait olduğunu bul.", "Identify the player who moved between the two clubs.", "Transfer", "Transfers"],
 fee:["Transferde ödenen bonservis bedelini tahmin et.", "Guess the transfer fee paid for the player.", "Bonservis", "TransferFees"],
 real:["Transfer iddiasını incele. Gerçekten yaşandı mı?", "Check the transfer claim. Did that move really happen?", "Transfer", "Transfers"],
 expensive:["Hangi transfer için daha yüksek bonservis ödendi?", "Which transfer cost more?", "Bonservis", "TransferFees"],
 order:["Transferlerin gerçekleştiği sırayı hatırla.", "Recall the order in which the transfers happened.", "TransferTarihi", "TransferHistory"],
 champ:["Sezonu hatırla ve kupayı kaldıran takımı bul.", "Think back to the season and name the champions.", "Şampiyonlar", "Champions"],
 finalist:["Finalde sahaya çıkan diğer takımı hatırla.", "Name the other side that reached the final.", "Finaller", "Finals"],
 cup:["Dünya Kupası ipuçlarını turnuvanın doğru yılıyla eşleştir.", "Match each World Cup clue to the correct edition.", "DünyaKupası", "WorldCup"],
 match:["Skor ve tarihten yola çıkarak eksik takımı bul.", "Use the score and date to identify the missing team.", "MaçHafızası", "MatchHistory"],
 score:["Maçın sonucunu hatırla ve skoru tamamla.", "Recall the final result and complete the scoreline.", "Skor", "Scoreline"],
 geo:["Kulüp ile ülkeyi eşleştir. Futbol coğrafyana ne kadar güveniyorsun?", "Match clubs to countries. How well do you know football geography?", "FutbolCoğrafyası", "FootballGeography"],
 flag:["Bayrağın renkleri ve şekilleri hangi ülkeye ait?", "Which country do the colours and shapes of the flag represent?", "Bayraklar", "Flags"],
 timeline:["Futbol tarihindeki olayları doğru yıllarla eşleştir.", "Match each moment in football history to its year.", "FutbolTarihi", "FootballHistory"],
 host:["Dünya Kupası’na hangi ülkenin ev sahipliği yaptığını bul.", "Name the host of each World Cup.", "DünyaKupası", "WorldCup"],
 goal:["Dakikaya ve takımlara bak. O golü kim attı?", "Look at the minute and the teams. Who scored that goal?", "Gol", "Goals"],
 links:["Verilen ipuçları arasındaki ortak bağlantıyı bul.", "Find the connection between the football clues.", "OrtakNokta", "Connections"],
 odd:["Gruba uymayan ismi bul ve nedenini düşün.", "Spot the odd one out and work out why.", "FarklıOlan", "OddOneOut"],
 stadium:["Stadyumun hangi şehirde olduğunu tahmin et.", "Name the city where the stadium stands.", "Stadyum", "Stadiums"],
 ref:["Maçı yöneten hakemi hatırlayabilecek misin?", "Can you remember who refereed the match?", "Hakem", "Referee"],
 rule:["Hakem sen olsan oyun kurallarına göre hangi kararı verirdin?", "You have the whistle. What is the correct decision under the laws of the game?", "OyunKuralları", "LawsOfTheGame"],
 blind:["Sıradaki oyuncuyu görmeden her isme bir sıra ver.", "Rank each player before you see who comes next.", "KörSıralama", "BlindRanking"],
 build:["Her oyuncu için karar ver. İlk 11’inde ona yer var mı?", "Decide who makes your starting XI, one player at a time.", "İlk11", "StartingXI"],
 wcCount:["Dünya Kupası istatistiklerindeki eksik sayıyı bul.", "Find the missing number in the World Cup statistics.", "DünyaKupası", "WorldCup"],
 record:["Rakamları incele ve rekorun sahibini bul.", "Study the numbers and name the record holder.", "Rekorlar", "FootballRecords"],
 wcDuel:["İki takımın Dünya Kupası performanslarını karşılaştır.", "Compare the two teams’ World Cup records.", "DünyaKupası", "WorldCup"],
 scorer:["Sezonun gol kralını hatırlıyor musun?", "Can you name the season’s leading scorer?", "GolKralı", "GoldenBoot"],
 leagueGoals:["O sezonda ligde kaç gol attığını tahmin et.", "Guess how many league goals the player scored that season.", "LigGolleri", "LeagueGoals"],
 leagueGames:["Sezon ve kulübe göre ligde kaç maça çıktığını bul.", "Guess the player's league appearances for that club and season.", "LigMaçları", "Appearances"],
 assists:["Oyuncunun o sezon ligde kaç asist yaptığını tahmin et.", "Guess how many league assists the player provided that season.", "Asist", "Assists"],
 height:["İki futbolcuyu karşılaştır. Hangisi daha uzun?", "Compare the two players. Who is taller?", "Futbolcular", "PlayerHeight"],
 birthday:["Oyuncunun doğduğu yılı tahmin et.", "Guess the player's year of birth.", "DoğumYılı", "BirthYear"],
 custom:["Soruyu dikkatle oku ve süre dolmadan tahminini yap.", "Read the question carefully and make your guess before time runs out.", "FutbolBilgisi", "FootballTrivia"],
};
function postCopy(rows,lang,noPoints){
 const tr=lang==='tr',keys=[...new Set(rows.map(q=>q.mode))],mix=keys.length>1;
 const titles=keys.map(k=>noPoints&&k==='points'?(tr?'İpuçlarından tanı':'Guess from clues'):title(k,lang));

 const data=keys.map(k=>posts[k]||posts.custom);
 const heading=mix?(tr?'Karışık futbol testi':'Mixed football quiz'):titles[0];
 const intro=mix?(tr?'Bu turda ':'In this round, ')+titles.slice(0,4).join(' • ')+(keys.length>4?' …':'.'):'';
 const body=data.slice(0,2).map(d=>d[tr?0:1]).join(' ');
 const hide=rows.flatMap((q,i)=>q.hideAnswer?[i+1]:[]);
 const cta=hide.length?(tr?'Cevabını yorumlara yaz. Soru numaraları ':'Leave your answers in the comments for questions ')+hide.join(', ')+'.':
 rows.every(q=>q.preference)?(tr?'Seçimini ve nedenini yorumlara yaz!':'Share your picks and explain why in the comments!'):
 rows.length===1?(tr?'Süre dolmadan bildin mi? Tahminini yorumlara yaz!':'Did you get it in time? Share your guess in the comments!'):
 (tr?'Kaçını bildin? En zorlandığın soruyu yorumlara yaz!':'How many did you get right? Tell us which question was the toughest!');
 const tags=[...new Set([...data.map(d=>d[tr?2:3]||d[2]),...(tr?['FutbolTesti','Futbol','BilgiYarışması','Spor']:['FootballQuiz','Football','Trivia','Soccer'])])].slice(0,4);
 return ['⚽ '+heading+' · '+rows.length+(tr?' soru':rows.length===1?' question':' questions'),[intro,body,cta].filter(Boolean).join(' '),[...tags,'next90sim'].map(k=>'#'+k).join(' ')].join('\n\n');
}
return {title,compTR,studio,modes,valid,links,postCopy};
});
