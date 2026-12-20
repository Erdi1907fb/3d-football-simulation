'use strict';
const assert=require('node:assert/strict'),H=require('../assets/history-engine');
const d=H.parse(require('../assets/history-data'),JSON.parse(require('zlib').gunzipSync(Buffer.from(require('../assets/quiz/matches'),'base64'))));
let seasons=0,clips=0;
function film(o){
 for(const lang of ['en','tr']){
  const m=H.build(d,{...o,lang});
  assert.equal(m.desc.match(/#/g).length,5);
  assert(!/undefined|NaN/.test(m.desc));
  assert(m.frames.length);
  clips++;
 }
 return H.build(d,{...o,lang:'tr'}).frames;
}
for(const [l,x] of Object.entries(d.tables))for(const [y,frames] of Object.entries(x)){
 seasons++;
 const n=frames[0].rank.length;
 assert.equal(frames.length,2*(n-1+n%2));
 const table=film({mode:'season',l,y}).at(-1).rank;
 assert(table.every(a=>a.p===2*(n-1)&&a.v===a.w*3+a.d));
 const champ=d.titles[l].find(([r])=>r==+y+1)?.[1];
 if(champ)assert.equal(H.club(champ),table[0].n);
}
for(const l in d.titles){
 const titles=film({mode:'titles',l,from:1900,to:2025});
 assert.equal(titles.at(-1).rank.reduce((n,t)=>n+t.v,0),d.titles[l].length);
}
const derby=film({mode:'duel',l:'TUR-SL',a:'Galatasaray',b:'Fenerbahçe',from:2018,to:2026});
assert(derby.every((r,i)=>r.v.reduce((a,b)=>a+b)===i+1));
const what={mode:'what',l:'TUR-SL',a:'Galatasaray',y:2023,l2:'ENG-PL',b:'Leicester City',y2:2015,seed:1};
const run=film(what);
assert.deepEqual(run,film(what));assert.equal(run.at(-1).v.reduce((a,b)=>a+b),100);
const opts={mode:'players',a:'Lionel Messi',b:'Cristiano Ronaldo',metric:0,from:2012,to:2022};
assert.deepEqual(film(opts)[0].v,[46,34]);
const age=film({...opts,axis:'age',from:27,to:27});
assert.deepEqual(age[0].v,[43,34]);
assert.deepEqual(film({...opts,metric:5})[0].v,[59,45]);
console.log({seasons,clips,players:Object.keys(d.players).length,portraits:Object.keys(d.faces).length});
