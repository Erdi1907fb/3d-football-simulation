'use strict';
// V443: a glove print only where a goalkeeper stopped the ball, the scorer on an armband in the club colours. Neither changes the film's length or cues.
const A=require('node:assert/strict'),V=require('../assets/predict-video');
let text=[],inks=new Set(),odd=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:(s,x,y,m)=>{text.push(String(s));if(m!==undefined&&!(m>0))odd.push([s,m])},
 createLinearGradient:()=>({addColorStop(q,c){if(!(q>=0&&q<=1)||/NaN|undefined/.test(c))odd.push([q,c])}}),createRadialGradient:(...a)=>{if(a.some(v=>!Number.isFinite(v)||(v<0&&false)))odd.push(a);return {addColorStop(q,c){if(!(q>=0&&q<=1)||/NaN|undefined/.test(c))odd.push([q,c])}}}},
 {get:(o,k)=>o[k]||((...a)=>{if(a.some(v=>typeof v==='number'&&!Number.isFinite(v)))odd.push([k,...a])}),set:(o,k,v)=>{if(k==='fillStyle'||k==='strokeStyle')inks.add(v);else o[k]=v;return true}});
const shot=(min,side,type,o={})=>({min,added:0,side,type,x:.88,y:.45,gy:.47,gz:.3,xg:.3,player:'P'+min,...o});
const goal=(min,side,o={})=>({min,added:0,side,kind:'open',scorer:'Scorer'+min,...o});
const row=(goals,shots)=>({match:{id:'z',home:'A',away:'B',league:{id:'be.1',name:'Belçika Pro Lig'}},score:[0,1].map(s=>goals.filter(g=>g.side===s).length),
 story:{goals,shots,events:[],reviews:[],momentum:Array.from({length:91},(_,m)=>[m,.1]),points:Array.from({length:90},(_,m)=>[m+1,.1]),finalStats:[{},{}],lineups:[],endMinute:90,added:[1,4]}});
const film=(goals,shots,lang='tr')=>V.createShow({lang,finished:true,layout:'single',singleView:'pressure',preds:[row(goals,shots)]});
const GLOVE='#39b8f2',seen=(show,from=show.duration*.2,to=show.duration*.55)=>{const at=[];for(let t=from;t<to;t+=1/30){inks.clear();show.draw(ctx,t);if(inks.has(GLOVE))at.push(t)}return at};

// Big chances and ordinary shots, both sides: only a save leaves a glove, for about half a second, from the moment the ball arrives.
for(const side of [0,1])for(const xg of [.4,.05]){
 for(const type of ['save','miss','post','block']){
  const s=film([],[shot(30,side,type,{xg})]),at=seen(s);
  if(type!=='save'){A.equal(at.length,0,type+' has no glove');continue}
  A(at.length>=10&&at.length<=20,'glove for half a second: '+at.length);A(at.at(-1)-at[0]<.68,'one print');
  if(s.chances?.length)A(Math.abs(at[0]-s.chances[0].impact)<.05,'printed when the ball arrives');
 }
 A.equal(seen(film([],[shot(30,side,'save',{xg,line:true})])).length,0,'a defender on the line wears no gloves');
}

// The armband: goal word, minute, scorer and assist stay readable, in both languages; gone when play goes on. No glove on a goal.
for(const lang of ['tr','en'])for(const side of [0,1]){
 const g=goal(50,side,{assist:'Helper'}),s=film([g],[shot(50,side,'goal')],lang),h=s.goalMoments[0],read=t=>{text=[];s.draw(ctx,t);return text};
 const mid=read(h.start+h.impact+1.4);A(mid.includes(lang==='tr'?'GOL':'GOAL'));A(mid.includes('Scorer50'));A(mid.some(x=>x.includes('Helper')));
 A(!read(h.start+h.length+.4).some(x=>x.includes('Helper')),'rolled up before play goes on');A.equal(seen(s,h.start,h.start+h.length+1).length,0);
}
// A rebound in the minute of a missed penalty is announced as the goal it was.
{const r=row([goal(60,0)],[]);r.story.events=[{type:'penalty-miss',min:60,added:0,side:0,player:'Taker',saved:true}];
 const s=V.createShow({lang:'tr',finished:true,layout:'single',singleView:'pressure',preds:[r]}),h=s.goalMoments[0];text=[];s.draw(ctx,h.start+h.impact+1);A(text.includes('Scorer60 · GOL'),text.join('|'));}
A.deepEqual(odd,[],'every number drawn is real');
console.log('V443 glove print and scorer armband OK');
