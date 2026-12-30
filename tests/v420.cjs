'use strict';
// V420: goal labels, forecast goal kinds, new leagues in the studio, bundled crests.
const assert=require('assert'),fs=require('fs');
const P=require('../assets/predict-engine.js');global.SekmePredict=P;
const V=require('../assets/predict-video.js'),L=require('../assets/crest-library.js');
const momentum=Array(91).fill(.2),line=n=>({possession:50,passes:n,shots:n,onTarget:n,fouls:0,saves:0,accuracy:80,corners:0,offsides:0,yellow:0,red:0,expected:.1});
const film=(goals,finished,lang='tr',shots=[],name='A')=>V.createShow({lang,finished,layout:'single',singleView:'pressure',preds:[{match:{id:'x'+name,home:name,away:'B',league:{name:'Suudi Arabistan Pro Lig'}},score:[goals.length,0],
  story:{goals,shots,events:[],reviews:[],momentum,points:[],stats:Array.from({length:91},(_,m)=>[line(m),line(m)]),lineups:[],endMinute:90,added:[0,0]}}]});
const label=(goal,shot,lang)=>film([{min:30,side:0,kind:'open',scorer:'X',...goal}],true,lang,shot===null?[]:[{side:0,min:30,added:0,tick:30,x:.92,y:.5,gy:.5,type:'goal',how:goal.how,body:goal.body,...shot}]).goalMoments[0].label;
assert.equal(label({}),'');
assert.equal(label({body:'head'}),'KAFA GOLÜ');
assert.equal(label({how:'corner',body:'head'}),'KAFA GOLÜ');
assert.equal(label({how:'corner'}),'');
assert.equal(label({how:'free-kick'}),'SERBEST VURUŞ GOLÜ');
assert.equal(label({how:'set-piece',body:'head'}),'SERBEST VURUŞ · KAFA GOLÜ');
assert.equal(label({how:'fast-break'}),'');
assert.equal(label({how:'penalty',kind:'penalty'}),'PENALTI');
assert.equal(label({how:'corner',kind:'own-goal'}),'KENDİ KALESİNE');
assert.equal(label({},{x:.74}),'UZAKTAN GOL');
assert.equal(label({how:'corner',body:'head'},{},'en'),'HEADED GOAL');
assert.equal(label({},null),'');
// Forecasts: mostly plain goals, stable between two renders, never a foot named.
const count={};let n=0;
for(let i=0;i<260;i++){
  const goals=[[12,'open'],[33,'open'],[51,'setpiece'],[70,'open'],[82,'open'],[88,'open']].map(([min,kind])=>({min,side:0,kind,scorer:'S'}));
  const a=film(goals,false,'tr',[],'T'+i).goalMoments.map(g=>g.label);
  if(i<3)assert.deepEqual(a,film(goals,false,'tr',[],'T'+i).goalMoments.map(g=>g.label));
  for(const k of a){count[k]=(count[k]||0)+1;n++}
}
console.log(count);
assert(count['']/n>.55&&count['']/n<.88);
assert(count['KAFA GOLÜ']/n<.25&&count['SERBEST VURUŞ GOLÜ']/n<.05);
assert(!Object.keys(count).some(k=>/KONTRA|KORNER/.test(k)),'V451: counters and corners are felt, never written');
assert(!Object.keys(count).some(k=>/AYAK|VOLE|RÖVAŞATA/.test(k)));
for(const [name,id] of [['Suudi Arabistan Pro Lig','sa.1'],['Yunanistan Süper Lig','gr.1'],['Suudi Arabistan Süper Kupa','sa.super']])assert.equal(P.competitionFor({name})?.id,id);
assert.equal(new Set(P.competitions.map(c=>c.id)).size,P.competitions.length);
assert(P.competitions.findIndex(c=>c.id==='sa.1')>P.competitions.findIndex(c=>c.id==='tr.1'));
for(const [a,b] of [['AL Nassr','Al Nassr FC'],['AL Khlood','Al Kholood'],['Ahli Saudi','Al Ahli'],['Olympiakos','Olympiacos'],['PAE PS Kalamata','Kalamata']]){
  assert(L.guest(a)&&L.guest(a)===L.guest(b),a);assert(fs.existsSync(__dirname+'/../'+L.guest(a)));
}
assert.equal(L.guest('Al-Ahli Doha'),null);assert.equal(L.guest('Galatasaray'),null);
console.log('v420 OK');
