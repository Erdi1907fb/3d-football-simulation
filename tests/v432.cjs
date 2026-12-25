'use strict';
// V432: visitors' goals sound like the far end; the picture and the home celebration stay as they were.
const A=require('node:assert/strict'),V=require('../assets/predict-video'),S=require('../assets/predict-audio');
let text=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const frame=(show,t)=>{text=[];show.draw(ctx,t);return text.join('|')};
const goal=(min,side,o={})=>({min,added:0,side,kind:'open',scorer:'S'+min,...o});
const row=(goals,match={},story={})=>({match:{id:'z',home:'A',away:'B',league:{id:'tr.1',name:'Süper Lig'},...match},score:[0,1].map(s=>goals.filter(g=>g.side===s).length),
 story:{goals,shots:[],events:[],reviews:[],momentum:Array.from({length:91},(_,m)=>[m,.2]),points:[[1,.1]],finalStats:[{},{}],lineups:[],endMinute:90,added:[0,0],...story}});
const single=(goals,match,story,o={})=>V.createShow({lang:'tr',finished:true,layout:'single',singleView:'pressure',preds:[row(goals,match,story)],...o});
const goals=show=>show.cues.filter(c=>c.kind==='goal');

const show=single([goal(20,0),goal(33,1),goal(60,0)]);
A.deepEqual(goals(show).map(c=>!!c.away),[false,true,false]);
A.deepEqual(show.crowd.away,[goals(show)[1].t]);
// No kick-off after goals: its whistle would cut into the celebration (user decision).
A(!show.restarts&&!show.cues.some(c=>c.kind==='whistleRestart'));A(!/SANTRA/.test(frame(show,goals(show)[0].t+2)));
// Both ends are full at finals and super cups.
for(const m of [{neutral:true},{round:'final'},{league:{id:'tr.super',name:'Süper Kupa'}},{league:{id:'sa.super',name:'x'}},{league:{id:'en.shield',name:'x'}}])
  A(goals(single([goal(20,1)],m)).every(c=>!c.away),JSON.stringify(m));
A(goals(single([goal(20,1)],{round:'semi-final'}))[0].away);
// Several matches: only the cheer differs; no silence.
for(const layout of ['multi','mixed'])for(const n of [2,7,10]){
  const many=V.createShow({lang:'tr',finished:true,layout,preds:Array.from({length:n},(_,i)=>row([goal(30+i,i%2)],{id:'m'+i}))});
  A.deepEqual(goals(many).map(c=>!!c.away),Array.from({length:n},(_,i)=>i%2===1));A(!many.crowd);
}
// The visitors' window: same build-up, silence, then the far end; the next goal still cuts it short.
const miss={duration:6},anticipation={duration:93},w=S.goalWindows({duration:80,cues:show.cues,miss,anticipation,crowd:show.crowd});
A.equal(w.filter(x=>x.away).length,1);
const [home,away]=[w[0],w.find(x=>x.away)];
// Celebrations last (user request): about eight seconds, and never chopped off by the next attack or a whistle.
for(const x of [home,away])A(x.end-x.at>=5.4,'length '+(x.end-x.at));
{const lone=single([goal(20,0)]),n=single([goal(20,0)],{neutral:true}),far=single([goal(20,1)]);
 for(const [f,least] of [[lone,8.4],[n,8.4],[far,7.9]]){const [x]=S.goalWindows({duration:f.duration,cues:f.cues,miss,anticipation:{duration:13},crowd:f.crowd});A(x.end-x.at>=least,least+' '+(x.end-x.at))}
 const late=single([goal(90,0)]),[x]=S.goalWindows({duration:late.duration,cues:late.cues,miss,anticipation:{duration:13},crowd:late.crowd});A(x.end>=late.cues.find(c=>c.kind==='whistleFull').t+1)}
A(Math.abs((away.at-away.start)-(home.at-home.start))<.3&&away.end>away.at+S.AWAY.gap+S.AWAY.length-1e-6);
A(S.goalWindows({duration:80,cues:show.cues,anticipation,crowd:show.crowd}).every(x=>!x.away));
console.log('V432 away goals OK');
