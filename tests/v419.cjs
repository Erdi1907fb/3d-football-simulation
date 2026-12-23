'use strict';
const assert=require('node:assert/strict'),V=require('../assets/predict-video');
const image={width:128,height:128},logo={...image},cup={...image},home={...image},away={...image};
let text=[],images=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:s.length*10}),
 fillText:s=>text.push(s),drawImage:i=>images.push(i),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]||(()=>{})});
function frame(show,t){
 text=[];images=[];show.draw(ctx,t);
 for(const i of [home,away,cup,logo])assert(images.includes(i));
 return text.join('|');
}
const pens=Array.from({length:16},(_,i)=>({side:1-i%2,player:'Kicker '+(100+i),scored:![3,4,15].includes(i)}));
const make=(post)=>({match:{home:'Home',away:'Away',league:{id:'sa.super',name:'Saudi Super Cup'},score:[1,1]},
 story:{post,goals:[{min:20,side:0},{min:90,added:2,side:1}],events:[],endMinute:92,momentum:Array(93).fill(0),points:[],added:[0,2,0,1]}});
const et=[{min:98,side:0,scorer:'First'},{min:120,added:1,side:1,scorer:'Last'}];
for(const layout of ['multi','mixed'])for(const speed of [1,3])for(const lang of ['tr','en']){
 const preds=[make({extraTime:false,shootout:pens}),make({extraTime:true,goals:et,shootout:pens}),make({extraTime:true,goals:et.slice(0,1)})];
 const spec={layout,lang,speed,preds,logo,leagueLogo:cup,crests:{Home:home,Away:away}};
 const show=V.createShow(spec),[a,b,c]=show.endings;
 assert.equal(a.end,b.start);assert(Math.abs(c.end+show.loop-show.duration)<1e-9); // V426: the last .7 s melt into the first frame
 const whistles=show.cues.filter(e=>e.shootout);
 assert.equal(whistles.length,32);
 whistles.forEach(({t},i)=>{
   let k=i%16,raw=frame(show,t+.1);
   assert(raw.includes(pens[k].player));assert(!raw.includes('WINNER')&&!raw.includes('KAZANAN'));
   if(k<15)assert(!raw.includes(pens[k+1].player));
   raw=frame(show,t+(speed===1?1.45:1));
   assert(raw.includes(pens[k].scored?(lang==='tr'?'GOL':'GOAL'):(lang==='tr'?'KAÇTI':'MISSED')));
 });
 assert(frame(show,a.end-.1).includes('6–7'));
 assert(frame(show,b.end-.1).includes('120′   2–2'));
 assert(frame(show,c.end-.1).includes('120′   2–1'));
 assert(!frame(show,b.start+.2).includes('Last'));
 assert(frame(show,b.extraEnd-.2).includes('Last'));
 const f=make({extraTime:true,shootout:pens,shootoutScore:[6,7]});
 f.story.goals.push(...et);
 const actual=V.createShow({...spec,finished:true,preds:[f]});
 assert(frame(actual,actual.duration-actual.loop-.1).includes('120′   2–2'));
 assert.equal(V.createShow({...spec,preds:[make(null)]}).endings.length,0);
}
console.log('V419 OK');
