'use strict';
// V438: badges collide at the start, the net moves on a goal, corner flags, the board effects, and two new leagues.
const A=require('node:assert/strict'),fs=require('node:fs'),V=require('../assets/predict-video'),B=require('../assets/board-fx'),S=require('../assets/predict-audio');
const root=__dirname+'/../',P=require('../assets/predict-engine'),C=require('../assets/catalog'),M=require('../assets/club-name-match'),Share=require('../assets/studio-sharing');
let text=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const goal=(min,side,o={})=>({min,added:0,side,kind:'open',scorer:'S'+min,...o});
const row=(goals,match={},story={})=>({match:{id:'z',home:'A',away:'B',league:{id:'be.1',name:'Belçika Pro Lig'},...match},score:[0,1].map(s=>goals.filter(g=>g.side===s).length),
 story:{goals,shots:[],events:[],reviews:[],momentum:Array.from({length:91},(_,m)=>[m,.1]),points:Array.from({length:90},(_,m)=>[m+1,.1]),finalStats:[{},{}],lineups:[],endMinute:90,added:[1,4],...story}});

// One badge clash in a single match, one light knock per match on a board, both only in the opening seconds.
const fx=require('./fixtures/coupon-iddaa-api-20261205.json'),odds=fx.odds.events;
const guess=fx.day.matches.filter(x=>odds[String(x.id)]).slice(0,2).map(x=>P.predict({...x,league:{id:148,name:'Belçika Pro Lig'}},odds[String(x.id)]));
for(const finished of [true,false])for(const lang of ['tr','en']){
 const one=V.createShow({lang,finished,layout:'single',singleView:'pressure',preds:[finished?row([goal(20,0),goal(70,1)]):guess[0]]});
 A.equal(one.cues.filter(c=>c.kind==='clash').length,1);A.equal(one.cues.filter(c=>c.kind==='clack').length,0);A(one.cues.find(c=>c.kind==='clash').t<1);
 for(let t=0;t<one.duration;t+=.09)one.draw(ctx,t);
 for(const layout of ['multi','mixed'])for(const n of [2,7,10]){
  const board=V.createShow({lang,finished,layout,preds:Array.from({length:n},(_,i)=>!finished?guess[i%2]:row([goal(12+7*i,i%2)],{id:'m'+i,league:{id:layout==='mixed'&&i%2?'nl.1':'be.1',name:layout==='mixed'&&i%2?'Hollanda Eredivisie':'Belçika Pro Lig'}},{endMinute:91+i%3,added:[1,1+i%3]}))});
  const knocks=board.cues.filter(c=>c.kind==='clack').map(c=>c.t);
  A.equal(knocks.length,n);A(Math.max(...knocks)<1.2,'opening');A.equal(board.cues.filter(c=>c.kind==='clash').length,0);
  A.equal(board.cues.filter(c=>c.kind==='whistleFull').length,1,'one last whistle');
  text=[];for(let t=0;t<board.duration;t+=.17)board.draw(ctx,t);A.doesNotMatch(text.join('|'),/undefined|NaN/);
 }}

// The wave after the whistle: rows never touch, the header stays clear, and everything rests before play goes on.
const wave=(items,gap,pauses)=>{const n=items.filter(x=>!x.head).length,fx=B.create({rows:[...Array(n).keys()],gap,count:items.length,rowOf:()=>null,pauses,orderOf:i=>i,goals:[],crest(){}});
 let moved=0;for(const [a,b] of pauses){for(let t=a;t<=b;t+=1/60){const y=items.map((q,o)=>q.y-fx.rise*fx.lift(o,t));
  for(let k=1;k<items.length;k++)A(y[k]>=y[k-1]+items[k-1].h-.01,'rows overlap');moved=Math.max(moved,items[0].y-y[0]);}
  items.forEach((_,o)=>{A.equal(fx.lift(o,a),0);A.equal(fx.lift(o,b-1e-6),0)})}A(moved>1&&moved<14,'rise '+moved)};
for(const speed of [1,1.5,2,3]){const breaks=[[10,10+2.4/speed],[50,50+Math.max(1.7,2.6/speed)]];
 for(let n=5;n<=10;n++){const gap=n>8?10:14,h=(1170-gap*(n-1))/n;if(h<290)wave([...Array(n)].map((_,i)=>({y:452+i*(h+gap),h})),gap,breaks)}}

// 18 + 18 clubs: every spelling of the odds list and of the result pages leads to one club with its own crest and colours.
const clubs={'nl.1':[['Ajax'],['AZ Alkmaar','AZ'],['PSV Eindhoven','PSV'],['Feyenoord'],['FC Twente','Twente'],['FC Utrecht','Utrecht'],['NEC Nijmegen'],['SC Heerenveen','Heerenveen'],['FC Groningen','Groningen'],['Go Ahead Eagles'],['Sparta Rotterdam'],['Fortuna Sittard'],['PEC Zwolle'],['Excelsior'],['Telstar'],['ADO Den Haag'],['Cambuur','SC Cambuur'],['Willem II']],
 'be.1':[['Anderlecht'],['Royal Antwerp','Antwerp'],['Cercle Brugge'],['Club Brugge'],['Gent','KAA Gent'],['Kortrijk','KV Kortrijk'],['KV Mechelen','Mechelen'],['Westerlo'],['Lommel','Lommel SK'],['OH Leuven','O.H. Leuven'],['RAAL La Louvière','La Louviere'],['Genk','KRC Genk'],['Sporting Charleroi','Charleroi'],['St.Truiden','St. Truidense'],['Standard Liège','Standard Liege'],['Union St.Gilloise','Union Saint Gilloise'],['SK Beveren','Beveren'],['Zulte Waregem']]};
const cups=require('../assets/domestic-cups.json');
for(const [id,list] of Object.entries(clubs)){
 A.equal(P.competitionFor({id:148,name:cups[id].aliases[0]}).id,id);A(cups[id].league&&fs.existsSync(root+cups[id].logo));
 const seen=new Set(),crests=new Set();
 for(const names of list){const found=new Set();
  for(const name of names)for(const league of [cups[id].tr,cups[id].en,...cups[id].aliases]){const club=M.resolve(C,name,league);A(club,name+' in '+league);found.add(club.id);A(fs.existsSync(root+club.logo),club.logo);crests.add(club.logo)}
  A.equal(found.size,1,names.join('/'));seen.add([...found][0]);}
 A.equal(seen.size,18);A.equal(crests.size,18);
}
// Shared texts use the site's own league names in both languages, whatever the odds list calls the league.
for(const [name,tr,en] of [['Belçika Pro Lig','Belçika Pro Ligi','Belgian Pro League'],['Hollanda Eredivisie','Hollanda Ligi','Eredivisie'],['Yunanistan Süper Lig','Yunanistan Süper Ligi','Super League Greece'],['İngiltere Premier Lig','Premier Lig','Premier League'],['İsveç Allsvenskan','İsveç Allsvenskan','İsveç Allsvenskan']])
 for(const [lang,title] of [['tr',tr+' | Maç Günü ⚽'],['en',en+' | Match Day ⚽']])A.equal(Share.socialCopy([{home:'A',away:'B',kickoff:Date.now()+9e6,league:{name}},{home:'C',away:'D',kickoff:Date.now()+9e6,league:{name}}],lang,'predict','').title,title);
console.log('V438 effects and leagues OK');
