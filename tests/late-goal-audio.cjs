'use strict';
const A=require('node:assert/strict'), V=require('../assets/predict-video.js');
const fixture=(league,goals,finished)=>({
 match:{id:league,league:{name:league},home:'Home',away:'Away'},info:{lh:1.5,la:1},
 story:{goals:goals.map(([min,added])=>({min,added,side:0})),events:[],momentum:Array(91).fill(.25),
 added:[3,6,1,2],points:[[1,.1],[90,.2]],endMinute:finished?undefined:90}
});
for(const speed of [1,2,3])for(const layout of ['single','multi','mixed'])for(const finished of [false,true]){
 const last=fixture('Premier League',finished?[[45,3],[90,6]]:[[45,0],[90,0]],finished);
 const other=fixture(layout==='mixed'?'La Liga':'Premier League',[[44,0],[89,0]],finished);
 const preds=layout==='single'?[last]:[other,last];
 if(finished&&layout==='single'){
   last.story.post={extraTime:true};
   last.story.goals.push({side:1,min:105,added:1},{side:1,min:120,added:2});
 }
 const show=V.createShow({preds,layout,speed,finished});
 const whistles=show.cues.filter(c=>['whistleHalf','whistleFull'].includes(c.kind));
 A.equal(whistles.length,finished&&layout==='single'?4:2);
 const goals=show.cues.filter(c=>c.kind==='goal'&&c.row===preds.length-1);
 A.equal(goals.length,whistles.length);
 whistles.forEach((w,i)=>A(Math.abs(w.t-goals[i].t-1.65)<1e-7));
}
console.log('PASS 18 timeline scenarios, including 45+3 / 90+6 / 105+1 / 120+2');
