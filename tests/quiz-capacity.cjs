const fs=require('fs'),z=require('zlib'),Q=require('../assets/quiz-engine.js'),assert=require('node:assert/strict');
const get=n=>JSON.parse(z.gunzipSync(Buffer.from(require('../assets/quiz/'+n+'.json'),'base64')));
const s=Q.studio(...['facts','players','world','matches'].map(get)),flags=get('flags');
const bank=s.pool({modes:['score','champ','birthday','wcCount','transfer','award','flag','badge']});
const ids=new Set,questions=new Set;
for(const [mode,bins] of Object.entries(bank)){
 let count=0;
 for(const i of bins.flat()){
  const q=s.question(mode,i,{lang:'en'},117);
  if(!q||ids.has(q.id)||questions.has(q.text))continue;
  assert(Q.valid(q));
  for(const a of [...q.images,q.after].filter(Boolean))assert(a[0]==='@'?flags[a.slice(1)]:fs.existsSync(a),a);
  ids.add(q.id);questions.add(q.text);count++;
 }
 console.log(mode,count)
}
console.log(ids.size);assert(ids.size>=50000);
