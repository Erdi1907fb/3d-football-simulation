'use strict';
// V435: optional concepts (Christmas). Off = the standard film; on = the same words, numbers and places, only the empty space changes.
const A=require('node:assert/strict'),fs=require('node:fs'),V=require('../assets/predict-video'),C=require('../assets/predict-concepts');
let log=[],font='';
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>k in o?o[k]:(...a)=>{log.push([k,a.map(x=>typeof x==='number'?+x.toFixed(3):typeof x==='string'?x:'')])},set:(o,k,v)=>{log.push(['='+String(k),typeof v==='object'?'':v]);return true}});
const calls=(s,t)=>{log=[];s.draw(ctx,t);return log};
const words=l=>l.filter(x=>x[0]==='fillText'||x[0]==='strokeText');
const row=(i,league)=>({match:{id:'z'+i,home:'A'+i,away:'B'+i,league:{id:league,name:league}},score:[1,1],
 story:{goals:[{min:20,added:0,side:0,kind:'open',scorer:'X'},{min:70,added:0,side:1,kind:'open',scorer:'Y'}],shots:[],events:[],reviews:[],points:Array.from({length:90},(_,m)=>[m+1,.2]),finalStats:[{},{}],lineups:[],endMinute:90,added:[1,4]}});
const make=(layout,n,o)=>V.createShow({lang:'tr',finished:true,layout,singleView:'pressure',preds:Array.from({length:n},(_,i)=>row(i,layout==='mixed'&&i%2?'en.1':'tr.1')),...o});
A.deepEqual(C.list.map(c=>c.id),['christmas','stadium','derby','prestige']);for(const c of C.list){A(c.icon&&c.name.length===2&&c.note.length===2)}
for(const id of ['','yok','toString','__proto__'])A.equal(C.create(id,{}),null);
for(const [layout,n,o] of [['single',1],['single',1,{singleView:'classic'}],['multi',1],['multi',3],['multi',7],['multi',10],['mixed',4],['multi',5,{safeFraming:true}]]){
 const plain=make(layout,n,o),none=make(layout,n,{...o,concept:''}),odd=make(layout,n,{...o,concept:'bilinmeyen'}),xmas=make(layout,n,{...o,concept:'christmas'});
 for(const concept of ['stadium','derby','prestige']){
  const show=make(layout,n,{...o,concept,prestige:{naturalWidth:941}});
  A.equal(show.duration,plain.duration);A.deepEqual(show.cues,plain.cues);
  const t=show.duration*.61,ref=calls(plain,t),first=calls(show,t);
  A.deepEqual(words(first).filter(x=>x[1][0]!=='DERBİ GÜNÜ'),words(ref));
  A.notDeepEqual(first,ref);calls(show,0);A.deepEqual(calls(show,t),first);
 }
 A.equal(plain.duration,xmas.duration);A.deepEqual(plain.cues,xmas.cues);
 for(let t=0;t<=plain.duration;t+=plain.duration/23){
  const base=calls(plain,t);A.deepEqual(calls(none,t),base);A.deepEqual(calls(odd,t),base);
  const look=calls(xmas,t);A.deepEqual(words(look),words(base),layout+n+' '+t);A(look.length>base.length+300);
 }
}
// The wash in the scorer's colour goes under the winter ground: with a concept it is painted before the snow scene.
{const s=make('single',1,{concept:'christmas'}),at=s.cues.find(c=>c.kind==='goal').t+.4,l=calls(s,at),full=l.findIndex((x,i)=>x[0]==='fillRect'&&x[1].join()==='0,0,1080,1920'&&i>5&&l.slice(0,i).some(y=>y[0]==='fillRect'&&y[1].join()==='0,0,1080,1920'));
 const scenery=l.findIndex(x=>x[0]==='ellipse');A(full>0&&scenery>full,'wash '+full+' scenery '+scenery)}
// Its own block on the page, "none" preselected and never remembered.
const html=fs.readFileSync(__dirname+'/../tahmin.html','utf8'),ui=fs.readFileSync(__dirname+'/../assets/predict-ui.js','utf8');
A(/<fieldset id="prConceptPanel"/.test(html));A(html.indexOf('predict-concepts.js')<html.indexOf('predict-video.js')&&html.includes('predict-concepts.js'));
A(/checked: !c\.id/.test(ui)&&!/localStorage[^\n]*[cC]oncept/.test(ui));
console.log('V435 concepts OK');
