const assert=require('node:assert/strict');
require('../assets/replay-request.js');
const values=new Map();
global.localStorage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
const video=global.Next90VideoScore;
const base={fixture:{id:'cup-1'},sharedRevision:'r1',targetScore:[1,1],goalLedger:[1,2],seed:345};
for(const score of [[3,1],[3,0],[10,0]]){
  video.save(base,score);
  const edit=video.scenario(base,video.read(base));
  assert.deepEqual(edit.targetScore,score);
  assert.equal(edit.seed,base.seed);
  assert.equal(edit.goalLedger,undefined);
  assert.deepEqual(base.goalLedger,[1,2]);
  assert.deepEqual(base.targetScore,[1,1]);
  assert.equal(video.read({...base,sharedRevision:'r2'}),null);
  assert.deepEqual(video.read({...base,sharedRevision:'r2',priorRosterRevision:'r1'}),score);
  assert.equal(video.read({...base,fixture:{id:'cup-2'}}),null);
}
video.save(base,base.targetScore);
assert.equal(video.read(base),null);
assert.equal(video.scenario(base,[1,1]),base);
assert.equal(video.scenario(base,[1,-1]),base);
console.log('V402 custom score isolation OK');
