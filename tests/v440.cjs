'use strict';
// V440: the break of a match no longer jumps or leaves a ghost behind, and the home crowd boos an away goal in 11v11 and its summary.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const V=require('../assets/video-core'),P=require('../assets/predict-video'),B=require('../assets/broadcast'),C=require('../assets/catalog'),M=require('../assets/match'),Real=require('../assets/real-match'),Sum=require('../assets/match-summary');

// ---- The protest: from the visitors' goal until they stop celebrating
const goal=(o={})=>({type:'goal',elapsed:10,team:1,venueHost:0,atmosphere:1,protest:'varBoo',musicEnd:19,...o});
{const c=V.oppositionCue(goal(),[]);A.equal(c.key,'varBoo');A(c.start>10&&c.start<=10.5);A(Math.abs(c.start+c.duration-19)<1e-9);A(c.loop&&c.lap>.12);
 for(let t=c.start+.4;t<18;t+=.1)A(V.oppositionMusicLevel(c,t)>=c.gain*.5,'heard to the end');
 A.equal(V.oppositionCue(goal({team:0}),[]),null,'never for a home goal');A.equal(V.oppositionCue(goal({venueHost:undefined}),[]),null,'nor on neutral ground');
 for(const type of ['half','fulltime','attack','kickoff','replay','var_start','goal_disallowed']){const x=V.oppositionCue(goal(),[goal(),{type,elapsed:13}]);A(x.start+x.duration<=13+1e-9,type+' ends it')}
 const old=V.oppositionCue({type:'goal',elapsed:10,team:1,venueHost:0},[]);A.equal(old.key,'boo');A(Math.abs(old.duration-3.2)<1e-9,'other modes keep their own');}
A(/var-boo-data\.js/.test(R('index.html')));A(/protest:'varBoo'/.test(R('assets/app.js')));

// ---- Summary: the sounds of a goal, its song included, end with its scene
for(const d of JSON.parse(R('tests/fixtures/match-summary.json'))){
 const m=Sum.create(M,Real,d,C.pair(d.fixture.home,d.fixture.away)),goals=m.events.filter(e=>e.type==='goal');A(goals.length);
 for(const g of goals){const c=m.chapters[g.chapter];A.equal(g.cheerEnd,c.end);A(g.cheerEnd>g.videoAt+2&&g.cheerEnd<g.videoAt+8);}
 // The half-time table knows how long it stays and leaves with the break.
 const half=m.events.find(e=>e.type==='half');if(!half)continue;const br=m.chapters.find(c=>c.break?.kind==='half').break;
 const s=m.sample(br.start+br.length-.05);A.equal(s.phase,'halftime');A(Math.abs(s.resultHold-(br.length-1.5))<1e-9);
}

// ---- The table: whole while it is read, gone when it leaves, never half of it
{const ops=[],ctx=()=>{let a=1;const stack=[];return new Proxy({canvas:{width:720,height:1280},measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
  save(){stack.push(a)},restore(){a=stack.pop()??1},fillRect(){ops.push(a)},fillText(){ops.push(a)},fill(){ops.push(a)}},{get:(o,k)=>k==='globalAlpha'?a:o[k]||(()=>{}),set:(o,k,v)=>{if(k==='globalAlpha')a=v;return true}});};
 const teams=C.pair('galatasaray','fenerbahce'),state=(age,hold,id)=>({phase:'halftime',resultAge:age,resultHold:hold,score:[0,1],events:[],teams,fixture:{competitionId:id},minute:45});
 for(const id of ['en.1','tr.1','ucl'])for(const hold of [null,2.9]){const last=hold||2,at=age=>{ops.length=0;B.drawResult(ctx(),720,1280,state(age,hold,id),{},B.themeFor({competitionId:id}),{statRows:()=>[]},'tr');return Math.max(0,...ops)};
  A(at(last-.4)>.99,id+' whole');A.equal(at(last-.02),0,id+' gone');A(!B.isStaticFrame(state(last-.2,hold,id)));}
}

// ---- Single film: the surface moves through the whistles, and the second half starts with its own news
{let text=[];const ctx=new Proxy({canvas:{width:1080,height:1920},measureText:s=>({width:String(s).length*8}),fillText:s=>text.push(String(s)),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
 const story={goals:[],reviews:[],events:[],lineups:[],momentum:Array.from({length:91},(_,m)=>[m,.1]),points:Array.from({length:90},(_,m)=>[m+1,.1]),finalStats:[{},{}],endMinute:90,added:[1,4],
  shots:[{side:0,min:45,added:1,x:.9,y:.5,gy:.5,gz:.3,xg:.1,type:'save',player:'Eski Şut'}]};
 const s=P.createShow({lang:'tr',finished:true,layout:'single',singleView:'pressure',preds:[{match:{id:'z',home:'A',away:'B',league:{id:'tr.1',name:'Süper Lig'}},score:[0,0],story}]}),[a,z]=s.sections.halfTime,at=t=>{text=[];s.draw(ctx,t);return text.join('|')};
 A(/Eski Şut/.test(at(a-.05)));for(let t=z+.02;t<z+1.5;t+=.1){const f=at(t);A(!/Eski Şut · /.test(f)&&/2\. YARI/.test(f),'stale at '+t)}
 const src=R('assets/predict-video.js');A(/drawPitch\(c,t,power,flat,final,\{waves,live,/.test(src));A(/globalAlpha=map\?1-ease\(mapOpen\/\.32\):1-open/.test(src));}
console.log('V440 breaks and home protest OK');
