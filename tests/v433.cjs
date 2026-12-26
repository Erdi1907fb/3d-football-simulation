'use strict';
// V433: a restless home crowd, the shot map at the breaks, and every match on a board ending in its own minute.
const A=require('node:assert/strict'),V=require('../assets/predict-video'),S=require('../assets/predict-audio');
let text=[];
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const frame=(show,t)=>{text=[];show.draw(ctx,t);return text.join('|')};
const goal=(min,side,o={})=>({min,added:0,side,kind:'open',scorer:'S'+min,...o});
const shot=(min,side,type,xg=.1)=>({side,min,added:0,x:.9,y:.5,gy:.5,gz:.3,xg,type,player:'P'+min});
const pressed=v=>({momentum:Array.from({length:91},(_,m)=>[m,v]),points:Array.from({length:90},(_,m)=>[m+1,v])});
const row=(goals,match={},story={})=>({match:{id:'z',home:'A',away:'B',league:{id:'tr.1',name:'Süper Lig'},...match},score:[0,1].map(s=>goals.filter(g=>g.side===s).length),
 story:{goals,shots:[],events:[],reviews:[],...pressed(.1),finalStats:[{},{}],lineups:[],endMinute:90,added:[1,4],...story}});
const single=(goals,match,story,o={})=>V.createShow({lang:'tr',finished:true,layout:'single',singleView:'pressure',preds:[row(goals,match,story)],...o});
const shots=[shot(5,1,'save'),shot(20,0,'goal',.4),shot(40,1,'miss'),shot(60,1,'post',.3),shot(88,0,'block')];

// Shot map: first the sign, then the shots of the half, then of the whole match. Without shot data the old screens stay.
const show=single([goal(20,0)],{},{shots}),[h0,h1]=show.sections.halfTime,[f0]=show.sections.ft;
A(/İLK YARI SONU/.test(frame(show,h0+.2)));A(/MAÇ SONU/.test(frame(show,f0+.2)));
let half='',full='';for(let t=h0;t<h1;t+=.1)half+=frame(show,t);for(let t=f0;t<show.duration-.75;t+=.1)full+=frame(show,t);
A(/İLK YARININ ŞUTLARI/.test(half)&&!/MAÇIN ŞUTLARI/.test(half));A(/MAÇIN ŞUTLARI/.test(full));
// The best chance carries its player's name: a goal needs no more, a missed one says so. Never a quality number.
A(/(^|\|)P20(?=\||$)/.test(full)&&!/En net/.test(full));
{const s=single([],{},{shots:shots.filter(x=>x.type!=='goal')});let f='';for(let t=s.sections.ft[0];t<s.duration-.75;t+=.1)f+=frame(s,t)+'|';A(/En net: P60\|/.test(f))}
const bare=single([goal(20,0)]);let old='';for(let t=0;t<bare.duration;t+=.2)old+=frame(bare,t);A(!/ŞUTLARI/.test(old));
const rest=x=>x.sections.halfTime[1]-x.sections.halfTime[0]+x.duration-x.sections.ft[0];A(rest(show)-rest(bare)<4,'the maps stay short '+(rest(show)-rest(bare)));
A(h1-h0<=3.4,'half-time '+(h1-h0));
const shootout=single([],{},{shots,post:{extraTime:false,goals:[],events:[],shootout:[{side:0,scored:true,player:'x'},{side:1,scored:false,player:'y'}],shootoutScore:[1,0]}});
let so='';for(let t=shootout.sections.ft[0];t<shootout.duration;t+=.1)so+=frame(shootout,t);A(!/MAÇIN ŞUTLARI/.test(so));

// Shots and shots on target per side: counted up with the lights, then exactly the official totals below. Both languages.
{const final=[{shots:3,onTarget:2},{shots:2,onTarget:1}],totals={finalStats:final,shots};
 const at=(s,t)=>frame(s,t).split('|');
 for(const [lang,shot,on,title] of [['tr','ŞUT','İSABETLİ','MAÇIN ŞUTLARI'],['en','SHOTS','ON TARGET','FULL-MATCH SHOTS']]){
  const s=single([goal(20,0)],{},totals,{lang}),x=at(s,s.sections.ft[0]+2.4);
  for(const w of ['A  3 '+shot,'B  2 '+shot,'2 '+on,'1 '+on,title])A(x.includes(w),lang+' '+w+' · '+x.filter(y=>/SHOT|ŞUT|TARGET|İSABET/.test(y)));
  A(at(s,s.sections.ft[0]+.66).some(y=>y==='0 '+on),'starts from nothing');
  const h=at(s,s.sections.halfTime[1]-.6);A(h.includes('1 '+on)&&h.includes(lang==='tr'?'A  1 ŞUT':'A  1 SHOT'),h.join());
 }}

// Restless crowd: only when the visitors pin the home side back, at a real home ground, and never with a safe lead.
const spells=(goals,v,match,story)=>single(goals,match,{...pressed(v),...story}).crowd.restless;
A(spells([],-.6).length>=1&&spells([],-.6).length<=3);
A.deepEqual(spells([],.1),[]);A.deepEqual(spells([],.6),[]);A.deepEqual(spells([],-.6,{neutral:true}),[]);A.deepEqual(spells([],-.6,{round:'final'}),[]);
A(spells([goal(5,0),goal(8,0)],-.6).every(r=>r.min<8));
{const s=single([goal(30,1)],{},pressed(-.6)),boo={duration:3.3},w=S.goalWindows({duration:s.duration,cues:s.cues,miss:{duration:6},anticipation:{duration:13},crowd:s.crowd});
 const heard=S.restlessSpells({boo,cues:s.cues,crowd:s.crowd,duration:s.duration},w);A(heard.length);
 for(const x of heard){A(x.end-x.start>=1.4-1e-6);A(w.every(g=>x.end<=g.start+.6||x.start>=g.end-1.2),'never over a goal')}
 A.deepEqual(S.restlessSpells({cues:s.cues,crowd:s.crowd,duration:s.duration},w),[],'no recording, no whistles');}

// Boards: each score locks in its own stoppage minute, silently; one full-time whistle, with the last match.
for(const layout of ['multi','mixed'])for(const n of [2,3,5,7,10])for(const finished of [true,false]){
 const board=V.createShow({lang:'tr',finished,layout,preds:Array.from({length:n},(_,i)=>row([goal(30+i,i%2)],{id:'m'+i},{endMinute:91+i,added:[1,1+i]}))});
 A.equal(board.locks.length,n);A.equal(board.cues.filter(c=>c.kind==='whistleFull').length,1);A(!board.cues.some(c=>c.kind==='lock'));
 const whistle=board.cues.find(c=>c.kind==='whistleFull').t;A(board.locks.every(t=>t<=whistle+1.2),'locks before the close');
 A(new Set(board.locks.map(t=>t.toFixed(2))).size===n);if(n>2)A(Math.min(...board.locks)<whistle-.5);
 A.equal((frame(board,Math.min(...board.locks)+.4).match(/(^|\|)MS(?=\||$)/g)||[]).length>=1,true);
 for(let t=0;t<=board.duration;t+=.5)frame(board,t);
}
// A match never locks before its own last goal.
{const b=V.createShow({lang:'tr',finished:true,layout:'multi',preds:[row([{...goal(90,0),added:6}],{id:'a'},{endMinute:91,added:[0,1]}),row([],{id:'b'},{endMinute:97,added:[0,7]}),row([],{id:'c'},{endMinute:92,added:[0,2]})]});
 A(b.locks[0]>=b.cues.find(c=>c.kind==='goal').t);A(b.locks[2]<b.locks[1]);}
A(!single([]).locks);
console.log('V433 restless crowd, shot map and score locks OK');
