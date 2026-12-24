'use strict';
// V428: nothing is played after a whistle; clear chances are not capped.
const A=require('node:assert/strict'),V=require('../assets/predict-video');
let text=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const frame=(show,t)=>{text=[];show.draw(ctx,t);return text.join('|')};
const line=n=>({possession:50,passes:n,shots:Math.floor(n/8),onTarget:Math.floor(n/20),fouls:0,saves:0,accuracy:80,corners:0,offsides:0,yellow:0,red:0,expected:.1});
const film=(story,finished)=>V.createShow({lang:'tr',finished,layout:'single',singleView:'pressure',preds:[{match:{id:'z',home:'A',away:'B',league:{name:'Süper Lig'}},score:[1,1],
 story:{goals:[],shots:[],events:[],reviews:[],momentum:finished?Array.from({length:91},(_,m)=>[m,.2]):Array(91).fill(.2),points:finished?[[1,.1]]:[],
  stats:finished?undefined:Array.from({length:91},(_,m)=>[line(m),line(m)]),finalStats:[{},{}],lineups:[],endMinute:90,added:[0,0],...story}}]});
const shot=(min,added,type,xg)=>({side:0,min,added,x:.9,y:.5,gy:.5,gz:.3,xg,type,player:'Oyuncu X'});
let checked=0;
for(const finished of [true,false])for(const added of [0,2])for(const min of [45,90])for(const what of ['goal','allowed','ruled','chance','penalty']){
  if(!finished&&added&&what==='goal')continue; // a forecast's goals carry no stoppage field
  const e={min,added,side:0,player:'Oyuncu X',scorer:'Oyuncu X',kind:'open'},story={};
  if(finished)story.added=[added,added];
  if(what==='goal'||what==='allowed')story.goals=[e];
  if(what==='allowed'||what==='ruled')story.reviews=[{...e,allowed:what==='allowed'}];
  if(what==='chance'){if(finished)story.shots=[shot(min,added,'save',.6)];else story.chances=[{min,added,side:0,player:'Oyuncu X',xg:.6,type:'save'}]}
  if(what==='penalty'){if(finished)story.shots=[{...shot(min,added,'save',.7),how:'penalty'}];else story.events=[{...e,type:'penalty-miss',saved:true}]}
  const name=[finished?'result':'forecast',min,added,what].join(' '),s=film(story,finished);
  const whistle=min===45?s.sections.halfTime[0]:s.sections.ft[0];
  const stops=[...(s.goalMoments||[]),...(s.chances||[]),...(s.reviews||[])].filter(h=>(h.goal?.min??h.min)===min);
  A(stops.length>0,name+': the moment is played');
  for(const h of stops){
    A(h.start+h.length<whistle,name+': the moment ends before the whistle');
    if(min===90)A(h.start>s.sections.halfTime[1],name);
    for(let t=h.start;t<h.start+h.length;t+=.2)A(!frame(s,t).split('|').some(x=>['İLK YARI SONU','DEVRE ARASI','MAÇ SONU'].includes(x)),name+': no full-stop label during play');
  }
  for(const c of s.cues)if(['goal','miss','strike'].includes(c.kind)&&(min===90||c.t>=s.sections.halfTime[0]))A(c.t<s.sections.halfTime[0]||c.t>=s.sections.halfTime[1]&&c.t<s.sections.ft[0],name+': '+c.kind+' after the whistle');
  A(/İLK YARI SONU/.test(frame(s,(s.sections.halfTime[0]+s.sections.halfTime[1])/2)),name);checked++;
}
// Every clear chance is shown; small ones never pad the film beyond the usual count.
const clear=[8,18,28,38,52,62,72].map((m,i)=>shot(m,0,i%2?'post':'save',.5));
A.equal(film({shots:clear},true).chances.length,7);
A.equal(film({goals:[{min:84,added:0,side:0,kind:'open',scorer:'Y'}],shots:clear.map(s=>({...s,type:'save',xg:.18}))},true).chances.length,2);
A.equal(film({shots:[shot(50,0,'miss',.03)]},true).chances?.length||0,0);
console.log('V428 whistles and chances OK',checked);
