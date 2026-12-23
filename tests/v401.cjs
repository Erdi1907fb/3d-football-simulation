'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const c=require('../assets/catalog'),r=require('../assets/club-name-match'),p=require('../assets/predict-engine'),F=require('../assets/crest-fallbacks');
for(const team of c.all){
 for(const n of [team.name,team.names?.tr,team.names?.en].filter(Boolean))assert.equal(r.resolve(c,n)?.id,team.id,n);
 assert(fs.existsSync(__dirname+'/../'+team.logo),team.id);
 assert(F.get(team.logo),team.id);
}
const ids=new Set();
for (const [league,rows] of Object.entries(require('./teams401.json'))){
 const used=new Set(),label=p.competitionFor({id:league}).tr;
 for(const [id,name] of Object.entries(rows)){
  const team=r.resolve(c,name,label);
  assert(team?.logo,name);
  assert.equal(r.resolve(c,'Changed club label',label,id)?.id,team.id,name);
  assert(!used.has(team.id),name);
  ids.add(team.id);used.add(team.id);
 }
}
assert.equal(ids.size,180);
assert.equal(r.resolve(c,'Amed Sportif U19','Trendyol Süper Lig'),null);
console.log(c.all.length,'catalog entries,',ids.size,'FotMob clubs OK');
