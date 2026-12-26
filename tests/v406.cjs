const assert=require('node:assert/strict'),V=require('../assets/predict-video'),P=require('../assets/predict-engine');
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:s.length*12}),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]||(()=>{})});
const story={momentum:Array(95).fill(.52),goals:[{side:0,min:89,scorer:'Pedri'}],
 reviews:[{min:56,side:1,allowed:false},{min:89,side:0,allowed:true}],
 stats:Array.from({length:95},()=>[{},{}]),events:[],endMinute:94};
const spec={preds:[{match:{home:'A',away:'B'},story}],layout:'single',singleView:'pressure'};
for(const speed of [1,2,3]){
 const v=V.createShow({...spec,speed}),old=V.createShow({...spec,speed,singleView:'classic'});
 // The breaks are longer where the shots light up (V433); everything else differs only by the reviews and the goals.
 const ht=show=>show.sections.halfTime[1]-show.sections.halfTime[0]+show.duration-show.sections.ft[0];
 assert(Math.abs((v.duration-ht(v))-(old.duration-ht(old))-10.4-v.goalMoments.reduce((n,g)=>n+g.length,0))<1e-6);
 for(const g of v.goalMoments)assert(g.impact>=.3&&v.crowd.hush.includes(g.start+g.impact));
 assert(ht(v)>=1.849);
 for(const e of v.reviews){
  assert.equal(v.matchClock(e.start+.5),v.matchClock(e.start+4));
  assert(v.cues.some(c=>c.kind==='whistleFoul'&&c.t===e.start+.85));
  assert.equal(v.cues.some(c=>c.kind==='goal'&&c.t===e.start+3.45),e.allowed);
 }
 const [start,end]=v.sections.halfTime;
 assert(end-start>=1);
 assert(v.cues.some(c=>c.kind==='whistleHalf'&&c.t===start));
 assert(v.cues.some(c=>c.kind==='whistleStart'&&c.t===end));
 for(let t=0;t<=v.duration;t+=.33)v.draw(ctx,t);
 assert.deepEqual(P.scoreAt(story,94),[1,0]);
}
if(process.argv[2]){
 const {rounds}=JSON.parse(require('fs').readFileSync(process.argv[2]));
 let n=0;
 for(const round of rounds)for(const m of round.matches){
  for(const lang of ['en','tr'])for(const singleView of ['pressure','classic']){
   const v=V.createShow({...spec,lang,singleView,finished:true,preds:[{match:m,story:m.story}]});
   for(const t of [0,5,...v.sections.halfTime,v.duration-.1])v.draw(ctx,t);
  }
  n++;
 }
 console.log(n,'archived matches in both languages and views');
}
console.log('V406 OK');
