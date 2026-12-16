const assert=require('node:assert/strict'),crypto=require('crypto'),z=require('zlib'),Q=require('../assets/quiz-engine');
const get=name=>JSON.parse(z.gunzipSync(Buffer.from(require('../assets/quiz/'+name+'.json'),'base64')));
const approved=require('../tools/quiz-audit/approved.json'),excluded=require('../tools/quiz-audit/excluded.json');
const data=['facts','players','world','matches','crests','shirts'].map(get);
const index=data[4],packs=Array.from({length:16},(_,i)=>get('crest-'+i));
for(const [name,[league,i]] of Object.entries(index)){
 assert(!excluded.includes(name));
 const hash=crypto.createHash('sha256').update(Buffer.from(packs[i][name],'base64')).digest('hex');
 assert.equal(hash,approved[league+'/'+name],name);
}
assert.equal(packs.reduce((n,p)=>n+Object.keys(p).length,0),Object.keys(index).length);
const s=Q.studio(...data);
for(const mode of ['badge','memory','puzzle']){
 const bins=s.pool({modes:[mode]})[mode];
 const byName=new Map();
 for(const [level,bin] of bins.entries())for(const idx of bin){
  const q=s.question(mode,idx,{lang:'en'},987);
  assert(q&&Q.valid(q));
  assert(!q.images.some(img=>img.startsWith('@')));
  assert(!q.options.some(name=>excluded.includes(name)));
  assert.notEqual(data[0].catalogLeagues[q.answer],'Millî / National');
  byName.set(q.answer,level);
 }
 assert.equal(byName.get('Real Madrid'),0);assert.equal(byName.get('Galatasaray'),0);
 assert.equal(byName.get('Génesis PN'),3);
 const [q]=s.generate({modes:[mode],search:'Genesis',count:1});
 assert.equal(q.images[0],'~Génesis PN');assert(q.source.endsWith('/131282.png'));
 console.log(mode,bins.map(bin=>bin.length));
}
