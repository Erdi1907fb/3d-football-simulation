'use strict';
const assert=require('node:assert/strict');
const Video=require('../assets/basketball-video.js');
const {foulRule:foul}=Video;
const state={q:2,part:.5,paused:false,ended:false};
assert.equal(Video.periodClock(state,['nba']).title,'Q3 · 6:00');
assert.equal(Video.periodClock(state,['euroleague']).title,'Q3 · 5:00');
assert.deepEqual(Video.periodClock(state,['nba','euroleague']).clocks,['Q3 · 6:00','Q3 · 5:00']);
assert.equal(Video.periodClock({...state,q:1,paused:true},['nba','euroleague'],'en').title,'HALFTIME');
assert.equal(Video.periodClock({...state,q:4},['nba']).title,'UZ · 2:30');

assert.equal(foul('nba',0,4,0).penalty,false);
assert.equal(foul('nba',0,5,0).penalty,true);
assert.equal(foul('nba',2,2,1).penalty,false);
assert.equal(foul('nba',2,3,2).penalty,true);
assert.equal(foul('nba',4,3,0).penalty,false);
assert.equal(foul('nba',4,4,0).penalty,true);
assert.equal(foul('euroleague',0,3,2).penalty,false);
assert.equal(foul('euroleague',4,5,0).penalty,true);

const sample={table:[[24,24,20,18],[20,24,18,19]]};
const third=[
  {quarter:1,side:1,points:3},
  {quarter:2,side:0,points:2},{quarter:2,side:1,points:2},
  {quarter:2,side:0,points:3}
];
const board=Video.quarterBoard(sample,2.75,third);
assert.deepEqual(board,[
  {scores:[24,20],leader:0,complete:true},
  {scores:[24,24],leader:null,complete:true},
  {scores:[5,2],leader:0,complete:false},
  {scores:null,leader:null,complete:false}
]);
assert.equal(Video.quarterBoard(sample,2.75,[...third,{quarter:2,side:1,points:3}])[2].leader,null);
assert.equal(Video.quarterBoard(sample,2.75,[...third,{quarter:2,side:1,points:3},{quarter:2,side:1,points:2}])[2].leader,1);
assert.deepEqual(Video.quarterBoard(sample,3,third)[2],{scores:[20,18],leader:0,complete:true});

function match(league,id,means){
  return {
    league,id,day:'2026-12-17',homeTeam:{name:'Home'},awayTeam:{name:'Away'},
    stage:'regular',round:16,week:9,
    projection:{mean:means,homeWin:55,
      teams:[{pf:95,metrics:{fouls:25,freeThrowPct:84}},{pf:85,metrics:{fouls:21,freeThrowPct:75}}]}
  };
}

for(const league of ['nba','euroleague'])for(let seed=0;seed<16;seed++){
  const game=Video.scenario(match(league,seed,seed%2?[101,101]:[96,99]));
  const periods=game.table[0].length;
  assert.equal(periods,seed%2?5:4);
  assert(game.fouls.some(f=>f.penalty&&f.attempts===2));
  assert.equal(game.plays.at(-1).score.join(','),game.score.join(','));
  for(let side=0;side<2;side++)for(let q=0;q<periods;q++){
    const fouls=game.fouls.filter(f=>f.side===side&&f.quarter===q);
    const previous=league==='euroleague'&&q===4?game.fouls.filter(f=>f.side===side&&f.quarter===3).length:0;
    assert.equal(fouls[0].count,previous+1);
    assert.equal(game.plays.filter(p=>p.side===side&&p.quarter===q).reduce((a,p)=>a+p.points,0),game.table[side][q]);
  }
  for(const play of game.plays.filter(p=>p.freeThrow)){
    assert.equal(play.points,1);
    assert(game.fouls.some(f=>f.side!==play.side&&f.attempts>0&&f.time<play.time&&play.time-f.time<=.0061));
  }
}

const nba=match('nba','a',[108,104]),euro=match('euroleague','b',[92,93]);
assert.equal(Video.roundLabel([euro],'en'),'Round 16');
assert.equal(Video.roundLabel([{...nba,stage:'cup-quarterfinal'}],'tr'),'NBA Kupası · Çeyrek Final');
assert.equal(Video.roundLabel([{...nba,stage:'first-round',stageGame:2}],'en'),'Playoffs · First Round · Game 2');
const copy=Video.postCopy([nba,euro],'tr','mixed');
assert.match(copy.title,/🏀/u);
assert.match(copy.description,/NBA[\s\S]+EuroLeague/);
for(const lang of ["tr","en"])assert.doesNotMatch(Video.postCopy([nba,euro],lang,"mixed").description,/Veri kaynakları|Data sources|ESPN|18\+|\+18|Kesin sonuç değildir/i);
console.log('Basketbol faul, serbest atış, dönem ve paylaşım kontrolleri geçti.');
