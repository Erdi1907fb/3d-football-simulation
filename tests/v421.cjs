'use strict';
// V421: the goal recording is locked to the ball crossing the line (single match only).
const A=require('node:assert/strict'),fs=require('fs');
const V=require('../assets/predict-video.js'),S=require('../assets/predict-audio.js');
const line=n=>({possession:50,passes:n,shots:n,onTarget:n,fouls:0,saves:0,accuracy:80,corners:0,offsides:0,yellow:0,red:0,expected:.1});
const pred=(goals,id='x')=>({match:{id,home:'A'+id,away:'B'+id,league:{name:'Süper Lig'}},score:[goals.length,0],
  story:{goals:goals.map(([min,kind])=>({min,side:0,kind:kind||'open',scorer:'S'})),shots:[],events:[],reviews:[],points:[],momentum:Array(91).fill(.2),
    stats:Array.from({length:91},(_,m)=>[line(m),line(m)]),lineups:[],endMinute:90,added:[0,0]}});
const film=(goals,o={})=>V.createShow({lang:'tr',layout:'single',singleView:'pressure',preds:[pred(goals)],...o});
const win=show=>S.goalWindows({duration:show.duration,cues:show.cues,crowd:show.crowd,anticipation:{duration:13}}).filter(w=>!w.miss); // V426: missed chances have windows of their own
for(const singleView of ['pressure','classic'])for(const speed of [1,2,3]){
  const show=film([[20],[50,'penalty'],[75]],{singleView,speed}),w=win(show),goals=show.cues.filter(c=>c.kind==='goal');
  A.equal(w.length,3);
  w.forEach((x,i)=>{A(Math.abs(x.at-goals[i].t)<1e-6);A(x.start<x.at&&x.end>x.at&&x.end<=show.duration)});
  if(singleView==='pressure'){
    A.equal(show.cues.filter(c=>c.kind==='strike').length,3+show.chances.length);
    if(speed===1)for(const x of w)A(Math.abs(x.at-x.start-S.ROAR)<1e-6,'whole build-up is heard');
    // The attack never starts before the crowd does.
    for(const [i,h] of show.goalMoments.entries()){
      if(h.goal.kind!=='penalty'){A(speed>1||h.start>=w[i].start-1e-6);continue}
      // V430: a penalty is awarded first (whistle), then the crowd rises.
      const award=show.cues.find(c=>c.penalty==='award');A(speed>1||w[i].start>award.t&&w[i].start<award.t+2);
    }
  }
}
// A flood of goals: windows stay ordered, only a short cross-fade overlaps, the film keeps a watchable length.
const many=film([[4],[13],[29],[32],[44],[88],[89],[90]]),w=win(many);
w.slice(1).forEach((x,i)=>{A(x.start>=w[i].at+1.85||x.at-x.start<=.26);A(w[i].end<=x.start+.36||w[i].end<=w[i].at+.31)});
// V432: every goal is followed by the same quick kick-off, however many there are (user request).
A(many.restarts.length>=5&&many.restarts.every(r=>r.length===many.restarts[0].length&&r.length<=1));
A(many.duration-many.restarts.reduce((n,r)=>n+r.length,0)<92);
// Several matches: plain goal cheers only.
for(const layout of ['multi','mixed']){const s=V.createShow({lang:'tr',layout,preds:[pred([[10]],'1'),pred([[20]],'2')]});A(!s.crowd);A(!s.cues.some(c=>c.kind==='strike'))}
A(fs.statSync(__dirname+'/../assets/audio/crowd-goal.mp3').size>200000);
A(/crowd-goal/.test(fs.readFileSync(__dirname+'/../assets/predict-ui.js','utf8')));
const rel=JSON.parse(fs.readFileSync(__dirname+'/../assets/release-v'+fs.readFileSync(__dirname+'/../VERSION','utf8').replace(/\D/g,'')+'.json'));A(rel.files['assets/audio/crowd-goal.mp3'],'recording is part of the release');
console.log('v421 OK');
