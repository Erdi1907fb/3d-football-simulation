const assert=require('node:assert/strict'),fs=require('fs'),z=require('zlib'),Q=require('../assets/quiz-engine.js');
function get(n){return JSON.parse(z.gunzipSync(Buffer.from(require('../assets/quiz/'+n+'.json'),'base64')))}
const data=['facts','players','world','matches'].map(get),s=Q.studio(...data),flags=get('flags');
let count=0;
for(const mode of Object.keys(Q.modes)){
 const o={modes:[mode],count:20,to:2026};
 const list=s.generate(o);console.log(mode,list.length,list[0]?.text,list[0]?.answer);
 assert(list.length,mode);
 for(const q of list){
  assert(Q.valid(q));assert(!/undefined|null|not applicable/.test(q.text+q.answer));
  for(const u of [...q.images,q.after].filter(Boolean))assert(u.startsWith('@')?flags[u.slice(1)]:fs.existsSync(u),u);count++;
 }
}
for(const o of [{modes:['face']},{comps:['WORLD_CUP']},{comps:['UEFA-CL']},{comps:['UEFA-EL']},{comps:['TUR-SL']},{comps:['ENG-PL','ESP-LL']},{modes:['career'],nations:['Brazil']},{modes:['flag']},{modes:['higher','more']},{tags:['Legend']},{modes:['hidden']},{modes:['transfer','fee']},{comps:['AFCON','EURO','COPA_AMERICA']},{areas:['Asia','Africa','South America']},{}])
 assert.equal(s.generate({...o,count:10}).length,10,JSON.stringify(o));
let used=[],o={count:10},pool=s.pool();
for(let j=0;j<20;j++)used.push(...s.generate(o,used,j,pool).map(q=>q.id));
assert.equal(new Set(used).size,200);
const [d,p,w,m]=data;
const ids=new Set([...w.map(v=>v[0]),...m.map(v=>v[0]+v[1]+v[2]+v[3]),...p.map(v=>v.id),...d.titles.map(t=>t[0]+t[1])]);
console.log({count,ids:ids.size,flags:Object.keys(flags).length,teams:new Set(p.map(x=>x.nat).filter(Boolean)).size,comps:s.contests.length,logos:Object.keys(d.logos).length});
const templates=new Set;
for(const mode of ['wcCount','wcDuel','record']){
 for(const bin of pool[mode])for(const i of bin){
  const q=s.question(mode,i);assert(Q.valid(q));templates.add(q.template);
 }
}
assert(templates.size>=150);
console.log('WC stats templates',templates.size);
