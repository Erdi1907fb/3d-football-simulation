const assert=require('node:assert/strict'),z=require('node:zlib'),Q=require('../assets/quiz-engine.js');
const get=name=>JSON.parse(z.gunzipSync(Buffer.from(require('../assets/quiz/'+name+'.json'),'base64')));
const data=['facts','players','world','matches','crests','shirts'].map(get);
const s=Q.studio(...data),bank=s.pool();
for(const [mode,bins] of Object.entries(bank)){
 const single={[mode]:bins};
 for(let difficulty=0;difficulty<4;difficulty++){
  const qs=s.generate({difficulty,count:5},[],738,single);
  assert(qs.length,mode+' '+difficulty);
  assert(qs.every(q=>q.level===difficulty&&Q.valid(q)));
 }
 const seq=s.generate({difficulty:'progressive',count:12},[],452,single);
 assert(seq.every((q,i)=>!i||q.level>=seq[i-1].level));
 if(['kit','badge','flag','puzzle','memory'].includes(mode))console.log(mode,bins.map(v=>v.length),seq.map(q=>q.answer).join(', '));
}
console.log(Object.keys(bank).length,'modes');
const packs=Array.from({length:16},(_,i)=>get('crest-'+i));
for(const [name,[,i]] of Object.entries(data[4]))assert.equal(Buffer.from(packs[i][name],'base64').toString('ascii',8,12),'WEBP');
assert.equal(Object.keys(bank).length,60);
assert.equal(bank.badge.flat().length,1764);
assert.equal(bank.kit.flat().length,349);
for(const [name,type,path] of data[5])assert(require('fs').existsSync(path),name+' '+type);
for(const mode of ['badge','puzzle','memory','kit']){
 const sample=s.generate({modes:[mode],count:10,difficulty:'progressive'},[],386);
 assert.equal(sample.length,10);
 assert.deepEqual([...new Set(sample.map(q=>q.level))],[0,1,2,3]);
}
