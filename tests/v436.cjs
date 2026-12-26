'use strict';
// V436: prediction films carry no "18+ · statistical prediction" line, and their captions describe an animated simulation.
const A=require('node:assert/strict'),V=require('../assets/predict-video'),{socialCopy}=require('../assets/studio-sharing');
let log=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>k in o?o[k]:(...a)=>{if(k==='fillText'||k==='strokeText')log.push(String(a[0]))},set:()=>true});
const stats=()=>Object.fromEntries(['expected','possession','passes','accuracy','shots','onTarget','corners','offsides','fouls','saves','yellow','red'].map(k=>[k,1]));
const row=(i,league)=>({match:{id:'z'+i,home:'A'+i,away:'B'+i,league:{id:league,name:league}},score:[1,1],
 story:{goals:[{min:20,added:0,side:0,kind:'open',scorer:'X'},{min:70,added:0,side:1,kind:'open',scorer:'Y'}],shots:[],events:[],reviews:[],points:Array.from({length:90},(_,m)=>[m+1,.2]),finalStats:[stats(),stats()],lineups:[],endMinute:90,added:[1,4]}});
// Predictions come from the engine itself; a finished match brings its own story.
const P=require('../assets/predict-engine'),fx=require('./fixtures/coupon-iddaa-api-20261205.json'),odds=fx.odds.events;
const real=fx.day.matches.filter(x=>odds[String(x.id)]).map(x=>P.predict(x,odds[String(x.id)]));A(real.length>=4);
for(const lang of ['tr','en'])for(const finished of [false,true])for(const [layout,n,o] of [['single',1,{singleView:'pressure'}],['single',1,{singleView:'classic'}],['multi',1],['multi',7],['multi',10],['mixed',4],['single',1,{singleView:'classic',safeFraming:true}],['multi',5,{concept:'christmas'}]]){
 const s=V.createShow({lang,finished,layout,preds:Array.from({length:n},(_,i)=>finished?row(i,layout==='mixed'&&i%2?'en.1':'tr.1'):real[i%real.length]),...o});log=[];
 for(let t=0;t<=s.duration;t+=s.duration/29)s.draw(ctx,t);s.draw(ctx,s.duration-.05);s.drawCover?.(ctx);
 const all=log.join('\n');A(log.length>50);A.doesNotMatch(all,/18\+|\+18|İSTATİSTİKSEL|STATISTICAL|KESİN SONUÇ|NOT A RESULT/);
 // Everything else at the foot and head of the film stays.
 if(!finished&&layout!=='single')A.match(all,lang==='tr'?/SENİN TAHMİNİN NE\?/:/WHAT IS YOUR PREDICTION\?/);
 if(!(layout==='single'&&o.singleView==='classic'))A.match(all,finished?(lang==='tr'?/MAÇ SONUÇLARI|MAÇ AKIŞI/:/MATCH RESULTS|MATCH TIMELINE/):(lang==='tr'?/SKOR TAHMİNLERİ/:/SCORE PREDICTIONS/));
}
const m=(home,away,league)=>({home,away,league,kickoff:'2099-12-27T17:00:00+03:00'});
const pl=[m('Aston Villa','Leeds United','Premier League'),m('Everton','Sunderland','Premier League')],mix=[...pl,m('Galatasaray','Kocaelispor','Süper Lig')];
for(const lang of ['tr','en'])for(const [mode,rows] of [['predict-single',pl.slice(0,1)],['predict',pl],['predict-mixed',mix]]){
 const {title,description}=socialCopy(rows,lang,mode,'26 – 27');A(title);
 for(const r of rows)A(description.includes(r.home+' – '+r.away));
 A.equal(description.match(/#[\p{L}\d]+/gu).length,5);A.match(description,/#Next90Sim$/);A.match(description,lang==='tr'?/simülasyon/i:/simulation/i);
 A.doesNotMatch(title+description,/📊|•|\bform\b|istatistik|\bstats?\b|analiz|analysis|preview|tahmin|predict|\bbet|bahis|\boran|\bodds\b|18\+|\+18/i);
}
A.match(socialCopy(pl,'en','predict').description,/#PremierLeague/);A.match(socialCopy(mix,'tr','predict-mixed').description,/#MaçGünü/);
A.match(socialCopy(pl.slice(0,1),'en','predict-single').description,/this match out[\s\S]+score is simulated/);
console.log('V436 captions and clean foot OK');
