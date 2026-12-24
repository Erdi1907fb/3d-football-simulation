'use strict';
// V430: a penalty is awarded, set up and only then struck from the spot, in results and forecasts.
const A=require('node:assert/strict'),V=require('../assets/predict-video'),S=require('../assets/predict-audio');
let text=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const frame=(show,t)=>{text=[];show.draw(ctx,t);return text.join('|')};
const line=n=>({possession:50,passes:n,shots:Math.floor(n/8),onTarget:Math.floor(n/20),fouls:0,saves:0,accuracy:80,corners:0,offsides:0,yellow:0,red:0,expected:.1});
const film=(story,finished,o={})=>V.createShow({lang:'tr',finished,layout:'single',singleView:'pressure',preds:[{match:{id:'z',home:'A',away:'B',league:{name:'Süper Lig'}},score:[1,1],
 story:{goals:[],shots:[],events:[],reviews:[],momentum:finished?Array.from({length:91},(_,m)=>[m,.2]):Array(91).fill(.2),points:finished?[[1,.1]]:[],
  stats:finished?undefined:Array.from({length:91},(_,m)=>[line(m),line(m)]),finalStats:[{},{}],lineups:[],endMinute:90,added:[0,0],...story}}],...o});
const pen=(type,side=0,min=30)=>({side,min,added:0,x:.885,y:.5,gy:.53,gz:.3,xg:.79,type,how:'penalty'});
let n=0;
for(const finished of [true,false])for(const side of [0,1])for(const goal of [true,false])for(const data of [true,false])for(const speed of [1,3]){
  const name=[finished,side,goal,data,speed].join(' '),who={side,min:30,added:0};
  const story=goal?{goals:[{...who,kind:'penalty',scorer:'Ali Vuran'}]}:{events:[{...who,type:'penalty-miss',player:'Ali Vuran',saved:true}]};
  if(finished&&data)story.shots=[pen(goal?'goal':'save',side)];
  const s=film(story,finished,{speed});
  const h=goal?s.goalMoments[0]:s.chances.find(c=>c.kind==='Penaltı'&&c.min===30);A(h,name+': played');
  const hit=goal?h.start+h.impact:h.impact,[award,go]=['award','go'].map(k=>s.cues.find(c=>c.penalty===k).t),strike=s.cues.find(c=>c.kind==='strike'&&c.t>go).t;
  A(h.start<award&&award<go&&go<strike&&strike<hit,name+': whistle, whistle, strike, outcome');
  A(s.cues.some(c=>c.kind===(goal?'goal':'miss')&&Math.abs(c.t-hit)<1e-6),name+': reaction');
  if(speed===1){
    A(go-award>2.5&&strike-go>1.2,name+': time to follow');
    const w=S.goalWindows({duration:s.duration,cues:s.cues,crowd:s.crowd,anticipation:{duration:13}}).find(w=>Math.abs(w.at-hit)<1e-6);
    A(w.start>award&&Math.abs(w.at-w.start-S.ROAR)<1e-6,name+': the crowd rises after the award');
  }
  const a=frame(s,award+.5*(go-award)*.8),b=frame(s,go-.02),c=frame(s,hit+.4);
  A(/HAKEM ORTA NOKTAYI GÖSTERDİ/.test(a)&&/PENALTI!/.test(a)&&/PENALTI KAZANDI/.test(a)&&!/Ali Vuran/.test(a.split('PENALTI!')[1]),name);
  A(/TOPUN BAŞINDA/.test(b)&&/Ali Vuran/.test(b)&&/0\|0|0/.test(b),name);
  A(goal?/· +PENALTI\|/.test(c)&&!/PENALTI GOL/.test(c):(finished&&!data?/PENALTI KAÇTI/:/KALECİ KURTARDI/).test(c),name+': '+c.slice(-200));
  A(!/xG [0-9]|NaN|undefined|null/.test(a+b+c),name);
  if(goal){const p=h.attack.path.at(-1);A(Math.abs((side?1-p.u:p.u)-.895)<1e-9&&p.v===.5,name+': from the spot')}
  n++;
}
// The rebound goes in during the same minute: the spot kick is still shown, first, with the old score.
const r=film({goals:[{side:0,min:78,added:0,kind:'open',scorer:'Y'}],shots:[{...pen('goal',0,78),how:'set-piece'},pen('save',0,78)],events:[{side:0,min:78,added:0,type:'penalty-miss',player:'Ali Vuran'}]},true);
const c=r.chances.find(c=>c.kind==='Penaltı');A(c&&c.player==='Ali Vuran'&&c.start+c.length<=r.goalMoments[0].start+.2);
A.equal(r.chances.filter(c=>c.kind==='Penaltı').length,1);
// Ordinary goals keep their flow.
A(!film({goals:[{side:0,min:30,kind:'open',scorer:'Y'}]},false).cues.some(c=>c.penalty));
console.log('V430 penalties OK',n);
