'use strict';
// V456: a real 3D head is always used when the package has one, a save the data shows as held stays in the gloves, one line per scorer, defenders keep their line and their distance.
const A=require('node:assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/',R=f=>fs.readFileSync(root+f,'utf8'),need=f=>require(root+'assets/'+f+'.js'),h=Math.hypot,V=require(root+'assets/video-core.js');global.window=global;
const M=need('match'),C=need('catalog'),Real=need('real-match'),Sum=need('match-summary'),Heads=need('player-heads'),list=JSON.parse(R('assets/heads/manifest.json'));
// ---- Heads
{const id=(p,club)=>Heads.find(list,p,club)?.sourceId||null;
 A.equal(id({id:'124091',name:'Bruno Fernandes',dateOfBirth:'1994-09-08'},'360'),'60512');
 A.equal(id({id:'idd-liverpool-2',name:'Joe Gomez'},'364'),'104337');A.equal(id({id:'fm-1364069',name:'Malick Fofana',dateOfBirth:'2005-03-31'},'366'),'154996');A.equal(id({id:'fm-783585',name:'Emmanuel Latte Lath',dateOfBirth:'1999-01-02'},'598'),'114223');
 A.equal(id({id:'idd-crvenazvezda-9',name:'Ahmadou Bamba Dieng'},'2290'),'143339');
 // namesakes stay apart
 A.equal(id({id:'403234',name:'Vitinha',dateOfBirth:'2000-03-15'},'3263'),null);A.equal(id({id:'x1',name:'Malick Fofana',dateOfBirth:'2001-01-01'},'1'),null);A.equal(id({id:'x2',name:'Ahmadou Bamba Dieng'},'1'),null);
 const S=R('assets/player-heads.js');A.match(S,/k\?'reload'/,'the list is asked for again');A.match(S,/cache\.delete\(entry\.path\)/,'a lost head is asked for again');}
// ---- The relief of a head points outwards, whatever its picture holds: faces are lit from the front
{const T=need('vendor/three.min'),Fit=need('head-fit'),shader=()=>({uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <normal_fragment_maps>'}),z=/mapN\.z = sqrt\( max\( 0\.0, 1\.0 - dot/;
 const m=new T.MeshStandardMaterial({normalMap:new T.Texture()}),a=shader(),b=shader();Fit.readRelief(T,m);m.onBeforeCompile(a);A.match(a.fragmentShader,z);A.match(m.customProgramCacheKey(),/relief/);
 const skin=Fit.skinMaterial(T,m,new T.Color());skin.onBeforeCompile(b);A.match(b.fragmentShader,z);A.match(b.fragmentShader,/neckBaseNormal/);A.doesNotMatch(b.fragmentShader,/#include <normal_fragment_maps>/);
 const plain=new T.MeshStandardMaterial(),was=plain.onBeforeCompile;Fit.readRelief(T,plain);A.equal(plain.onBeforeCompile,was);A.match(R('assets/player-heads.js'),/Fit\.readRelief\(T,out\)/);}
// ---- Scorers
{const B=R('assets/broadcast.js'),src=B.match(/const sameMan=[\s\S]*?return out;\}/)[0],scorers=new Function(src+';return scorers;')();
 const g=(team,minute,playerId,playerName,ownGoal)=>({type:'goal',team,minute,playerId,playerName,ownGoal}),r=scorers([g(1,37,1,'Moisés Caicedo'),g(0,40,5,'A'),g(1,50,1,'Moisés Caicedo'),g(1,78,2,'Morgan Rogers'),g(1,80,1,'Moisés Caicedo',true),{type:'card',team:1,playerId:1}],1);
 A.deepEqual(r.map(m=>[m.e.playerName,m.goals.map(e=>e.minute)]),[['Moisés Caicedo',[37,50]],['Morgan Rogers',[78]],['Moisés Caicedo',[80]]]);A.doesNotMatch(B,/goalBall/,'no goal balls');}
// ---- Summaries: line, distance, held saves
{const docs=require('./fixtures/match-summary.json');let n=0,pair=0,depth=0,dn=0,held=0;
 for(const doc of docs){const film=Sum.create(M,Real,doc,C.pair(doc.fixture.home,doc.fixture.away));
  for(const c of film.chapters){const r=c.run,D=r.def*11;if(r.ch.still)continue;if(r.segs.some(s=>s.kind==='held'))held++;if(r.ch.setup)continue;
   for(let u=0;u<(r.goalAt??r.length);u+=.1){const b=r.ballAt(u),P=[];for(let i=1;i<11;i++)if(!c.gone.includes(D+i))P.push([i,r.at(u,D+i)]);n++;let q=0;for(const[i,p]of P)for(const[j,o]of P)if(i<j&&h(p.x-o.x,p.z-o.z)<1.6)q=1;pair+=q;
    if(b.x>10&&b.x<40){const x=P.filter(([i])=>i<5).map(([,p])=>p).sort((p,q)=>h(p.x-b.x,p.z-b.z)-h(q.x-b.x,q.z-b.z)).slice(1).map(p=>p.x);if(x.length===3){depth+=Math.max(...x)-Math.min(...x);dn++;}}}}}
 console.log('pictures',n,'two defenders on one spot',(pair/n).toFixed(3),'depth of the line',(depth/dn).toFixed(1),'held',held);A.ok(n>200);A.ok(pair/n<.27,'defenders run in pairs '+pair/n);A.ok(depth/dn<6.2,'the line is torn '+depth/dn);}
// ---- The end of the match: the home crowd has the last word
{const end=(closing,o={})=>({type:'fulltime',elapsed:60,closing,musicEnd:65,atmosphere:1,...o}),win=V.oppositionCue(end('win'),[]),loss=V.oppositionCue(end('loss'),[]);
 A.equal(win.key,'homeWin');A.equal(loss.key,'varBoo');A.equal(V.oppositionCue(end(undefined),[]),null,'a draw stays quiet');for(const c of[win,loss]){A(c.start>60.5,'the whistle is heard first');A(c.start+c.duration<=65+1e-9,'never longer than the film');}
 A.equal(V.oppositionCueAt(62,[end('win')]).key,'homeWin');A.equal(V.oppositionCueAt(59,[end('win')],true),null);A.equal(V.exportAudioEvents([{type:'fulltime',at:60,closing:'win',musicEnd:65}])[0].closing,'win');
 class B{constructor(o){Object.assign(this,o);this.d=Array.from({length:o.numberOfChannels},()=>new Float32Array(o.length));}getChannelData(i){return this.d[i];}}
 const src=new B({numberOfChannels:1,length:5000,sampleRate:1000});for(let i=0;i<5000;i++)src.d[0][i]=i;const cut=V.afterRoar({AudioBuffer:B},src);A.equal(cut.d[0][0],1900,'the roar itself is left out');A.equal(cut.length,2800);
 const make=R('assets/app.js').match(/function audioEventsFor\(m=match\)\{[\s\S]*?return events;\}/)[0],run=(score,host,extra=[])=>new Function('audioEventCache','teamSoundProfile','match',make+';return audioEventsFor(match);')(new WeakMap(),()=>({}),{events:[{type:'fulltime',videoAt:60,...(extra.length?{periodEnd:'regulation'}:{})},...extra],venue:{host},teams:[],duration:1,videoDuration:66,sample:()=>({score})}).map(e=>e.closing);
 A.deepEqual(run([2,1],0),['win']);A.deepEqual(run([2,1],1),['loss']);A.deepEqual(run([1,1],0),[undefined]);A.deepEqual(run([2,1],null),[undefined]);A.deepEqual(run([2,1],0,[{type:'fulltime',videoAt:64}]),[undefined,'win'],'extra time: only the last whistle');}
console.log('V456 real heads, held saves, one line per scorer, back line OK');
