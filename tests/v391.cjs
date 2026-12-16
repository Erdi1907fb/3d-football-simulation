const assert=require('node:assert/strict'),Q=require('../assets/quiz-engine'),M=require('../assets/match'),P=require('../assets/predict-engine');
for(const lang of ['tr','en']){
 const all=new Set();
 for(const mode of Object.keys(Q.modes)){
  const copy=Q.postCopy([{mode},{mode,hideAnswer:true}],lang,true);
  assert.equal(copy.match(/#\p{L}+/gu)?.length,5,copy);
  assert(!/github|http|wikipedia/i.test(copy));all.add(copy.split('\n')[2]);
 }
 assert.equal(all.size,60);
}
console.log('120 copy variants passed');
const lineups=require('./fixtures/lineup-turkey-belgium-202611.json');
const play={sides:[0,1].map(i=>({possession:i?45:55,passes:420,expected:1.32,shots:13,onTarget:5,penalties:.14,missed:.035,yellow:2.2,red:.08,offsides:1.7,corners:i?4:6,fouls:12}))};
require('../assets/predict-replay-runtime');
for(const score of [[1,1],[3,0]]){
 const replay={fixture:{id:'test',date:'2026-11-12',competitionId:'en.1'},seed:2356,forecastLearning:{play},targetScore:score,expectedGoals:{home:1.6,away:1.2},animationProfile:'expanded-v2'};
 const opts=M.officialReplayOptions(replay,M.teams,lineups);
 let original;
 global.SekmeMatch={...M,create:(...args)=>original=M.create(...args)};
 const story=Next90ReplayRuntime.build(replay,M.teams,lineups);
 assert.deepEqual(P.scoreAt(story,94),score);
 assert.deepEqual(original.sample(original.duration).score,score);
 const stats=P.singleStats({story});
 for(let i=0;i<=94;i++){
  const pair=stats[i],base=original.statsAtMinute(i,true);
  assert.equal(pair[0].possession+pair[1].possession,100);
  pair.forEach((s,k)=>{
   for(const key of ['passes','shots','corners','offsides','fouls','yellow','red','saves','accuracy'])assert.equal(s[key],base[k][key]);
   assert(s.shots>=s.onTarget&&s.onTarget>=0&&s.expected>=0);
   if(i)assert(s.corners>=stats[i-1][k].corners);
  });
 }
 const end=stats.at(-1);assert(end[0].corners+end[1].corners>1);
 console.log(score,end.map(s=>[s.corners,s.shots,s.onTarget,s.yellow,s.fouls,s.passes]));
}
