'use strict';
// V426: missed chances, VAR sound, score flap, scorer line, loop, captions.
const A=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const P=require('../assets/predict-engine'),V=require('../assets/predict-video'),S=require('../assets/predict-audio');
let text=[],images=0;
const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),drawImage:()=>images++,
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const frame=(show,t)=>{text=[];show.draw(ctx,t);return text.join('|')};
const line=n=>({possession:50,passes:n,shots:Math.floor(n/8),onTarget:Math.floor(n/20),fouls:0,saves:0,accuracy:80,corners:0,offsides:0,yellow:0,red:0,expected:.1});
const film=(story,o={},finished=true)=>V.createShow({lang:'tr',finished,layout:'single',singleView:'pressure',preds:[{match:{id:'z',home:'A',away:'B',league:{name:'Süper Lig'}},score:[1,0],
 story:{goals:[{min:30,added:0,side:0,kind:'open',scorer:'Vedat Muriqi'}],shots:[],events:[],reviews:[],momentum:finished?Array.from({length:91},(_,m)=>[m,.2]):Array(91).fill(.2),points:finished?[[1,.1]]:[],
  stats:finished?undefined:Array.from({length:91},(_,m)=>[line(m),line(m)]),finalStats:[{},{}],lineups:[],endMinute:90,added:[0,0],...story}}],...o});
const shot=(min,type,xg,more={})=>({side:0,min,added:0,x:.9,y:.5,gy:.5,gz:.3,xg,type,player:'V. Muriqi',...more});
// Finished: supplied shots only, the best ones, never a goal, never one on top of a goal.
let s=film({shots:[shot(30,'goal',.4),shot(31,'save',.9),shot(50,'post',.3),shot(60,'save',.5),shot(70,'miss',.45),shot(80,'miss',.02),shot(85,'block',.6)]});
// V428: clear chances are no longer capped at two; the small one, the block and the one on top of the goal stay out.
A.deepEqual(s.chances.map(c=>[c.min,c.label]),[[50,'DİREKTEN DÖNDÜ'],[60,'KALECİ KURTARDI'],[70,'GOL KAÇTI']]);
A.equal(s.chances[0].player,'Vedat Muriqi','one spelling per player');
for(const c of s.chances){
  const before=frame(s,c.impact-.05),after=frame(s,c.impact+.4);
  A(!before.includes(c.label)&&!before.includes('TEHLİKELİ'),'the ending is not given away');
  A(after.includes(c.label)&&after.includes('Vedat Muriqi'));
  A(s.cues.some(q=>q.kind==='miss'&&Math.abs(q.t-c.impact)<1e-9)&&!s.cues.some(q=>q.kind==='goal'&&Math.abs(q.t-c.impact)<.5));
}
A.equal(film({shots:[shot(50,'miss',.03)]}).chances.length,0,'no real chance: normal flow');
A.equal(film({}).chances.length,0);
s=film({shots:[shot(78,'save',.7,{how:'penalty'}),shot(50,'block',.05,{line:true})]});
A.deepEqual(s.chances.map(c=>c.label),['ÇİZGİDEN ÇIKTI','KALECİ KURTARDI']);
A.equal(s.goalMoments.length,1);
// Build-up is heard, the roar is not: the recording is a miss window that ends the crowd's bed only briefly.
const w=S.goalWindows({duration:s.duration,cues:s.cues,crowd:s.crowd,anticipation:{duration:13}});
A.equal(w.filter(x=>x.miss).length,2);A.equal(w.filter(x=>!x.miss).length,1);
// VAR: whistle, then the near-miss reaction only when the goal is ruled out.
for(const allowed of [true,false]){
  const v=film({reviews:[{side:0,min:allowed?30:55,added:0,player:'X',allowed}]}),r=v.reviews[0];
  A.equal(v.reviews.length,1);A(!v.cues.some(c=>c.kind==='miss'));A.equal(v.cues.filter(c=>c.kind==='boo').length,allowed?0:1);
  // Goal, roar and score first; then the check; only then the decision.
  const h=v.goalMoments.find(g=>g.side===0&&g.goal.min===(allowed?30:55)),hit=h.start+h.impact,n=allowed?'1':'2';
  A(Math.abs(h.start+h.length-r.start)<1e-9&&v.cues.some(c=>c.kind==='goal'&&Math.abs(c.t-hit)<1e-9)&&v.crowd.hush.some(t=>Math.abs(t-hit)<1e-9));
  A(!frame(v,hit-.05).split('|').includes('GOL'));A(frame(v,hit+.6).split('|').includes('GOL')&&text.includes(n)&&!/VAR/.test(text.join()));
  A(frame(v,r.start+2).includes('İNCELENİYOR')&&text.includes(n));A.equal(frame(v,r.start+4.2).split('|').includes('2'),false);
  A(frame(v,r.start+4.2).includes(allowed?'GOL ONAYLANDI':'GOL İPTAL'));
}
// Forecasts: stable, spread out, no invented names.
s=film({},{},false);A(s.chances.length>0&&s.chances.length<=2);A.deepEqual(s.chances,film({},{},false).chances);A(s.chances.every(c=>c.player===null));
s=film({chances:[{min:70,side:1,player:'Icardi',pattern:'through',xg:.4,type:'post'}]},{},false);
A(s.chances.some(c=>c.player==='Icardi'&&c.label==='DİREKTEN DÖNDÜ'&&c.side===1));
// Loop: the last frame is the opening frame.
s=film({});A.equal(s.loop,.7);A.equal(frame(s,s.duration),frame(s,0));A(frame(s,s.duration-s.loop).includes('MS'));
// Several matches: flap shows the old number first; the scorer leaves after two seconds and only up to seven matches (V432).
const many=(n,layout='multi')=>V.createShow({lang:'tr',layout,finished:true,preds:Array.from({length:n},(_,i)=>({match:{id:'m'+i,home:'H'+i,away:'W'+i,league:{id:'tr.1',name:'Süper Lig'}},score:[1,0],
 story:{goals:i?[]:[{min:54,added:0,side:0,kind:'open',scorer:'Muriqi'}],events:[],reviews:[],momentum:[[0,0],[90,.2]],points:[[1,.1]],endMinute:90,added:[0,0]}}))});
for(const n of [5,6,7,10])for(const layout of ['multi','mixed']){
  const m=many(n,layout),g=m.cues.find(c=>c.kind==='goal').t;
  A.equal(frame(m,g+.8).includes("54′ Muriqi"),n<=7,n+' '+layout);A(!frame(m,g+2.05).includes('Muriqi'));A(!m.cues.some(c=>c.kind==='miss'));
}
// Captions: a match without momentum data still gets the full text, both clubs and five tags.
const src=fs.readFileSync(__dirname+'/../assets/predict-ui.js','utf8');
const copy=vm.runInNewContext(src.slice(src.indexOf('  function postCopy'),src.indexOf('  function setOrderDisabled'))+';postCopy',{P,finished:true,clubName:x=>x});
for(const lang of ['tr','en'])for(const goals of [[],[{min:3,side:0}]]){
  const {description}=copy({finished:true,lang,layout:'single',dateLabel:'23',preds:[{match:{home:'Al-Ahli',away:'Al-Nassr',league:{id:'sa.super'}},story:{points:[],goals,events:[]}}]});
  A.equal(description.match(/#[\p{L}\d]+/gu).length,5,description);A(/#AlAhli #AlNassr/.test(description)&&/Al-Ahli – Al-Nassr/.test(description));
  A(description.length>120);A(!/momentum|baskı/i.test(description));
}
// xG lives in the statistics only.
s=film({shots:[shot(50,'post',.3),shot(70,'save',.1)]});
for(let t=0;t<s.duration;t+=.2)A(!frame(s,t).split('|').some(x=>/xG.*\d/.test(x)));
A(text&&frame(s,s.chances[0].impact+.5).includes('Vedat Muriqi'));
const near=S.goalWindows({duration:s.duration,cues:s.cues,crowd:s.crowd,anticipation:{duration:13}}).find(x=>x.miss);A(near.end-near.at<=2.3+1e-9);
// The protest is the user's own stadium recording, only for goals ruled out.
{const fs=require('fs'),path=require('path'),R=f=>fs.readFileSync(path.join(__dirname,'..','assets',f),'utf8');
 const w={};new Function('window',R('var-boo-data.js'))(w);const n=Buffer.from(w.PULSE_AUDIO.varBoo,'base64').length;A(n>60000&&n<100000);
 A(/var-boo-data\.js/.test(R('predict-ui.js'))&&/boo: w\.varBoo/.test(R('predict-ui.js')));}
console.log('v426 OK');
