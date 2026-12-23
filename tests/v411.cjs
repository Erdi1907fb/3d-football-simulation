const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const P=require('../assets/predict-engine'),V=require('../assets/predict-video');
const src=fs.readFileSync('assets/predict-ui.js','utf8');
const copy=vm.runInNewContext(src.slice(src.indexOf('  function postCopy'),src.indexOf('  function setOrderDisabled'))+';postCopy',{P,finished:true,clubName:s=>s});
const data=JSON.parse(fs.readFileSync('assets/finished-days-initial.json'));
const row=(id,n)=>{const match={...data[id].matches[n],league:{id}};return {match,score:match.score,story:match.story}};
for(const lang of ['tr','en'])for(const layout of ['single','multi','mixed']){
 const preds=[row('tr.1',8)];
 if(layout!=='single')preds.push(row(layout==='mixed'?'it.1':'tr.1',0));
 const groups=layout==='mixed'?P.competitionGroups(preds):null;
 const spec={finished:true,lang,layout,preds,groups,dateLabel:'21/12'};
 const {title,description}=copy(spec);
 console.log(title);
 assert.doesNotMatch(title+description,/FotMob|Next90Sim/i);
 for(const p of preds)assert(description.includes(p.match.home));
 for(const singleView of ['classic','pressure']){
  const texts=[];
  const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:s.length*10}),fillText:(s,x,y)=>texts.push([s,y]),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  const v=V.createShow({...spec,singleView});
  for(const t of [0,v.duration/2,v.duration-.1])v.draw(ctx,t);
  assert(!texts.some(([s,y])=>/fotmob|visualisation|görselleştirmesi/i.test(s)||(/next90sim/i.test(s)&&y>1000)));
 }
}
