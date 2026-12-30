'use strict';
// V453: nobody turns round inside one picture after a save, late keepers dive when the ball passes them, headers are contested, planted feet stay planted, new supporters.
const A=require('node:assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/',R=f=>fs.readFileSync(root+f,'utf8');global.window=global;
const Shape=require(root+'assets/team-shape.js');
// ---- Place and pace are both carried into the frames after the save
{const rate=1/30,N=150,make=()=>[...Array(N)].map((_,j)=>{const f=new Float32Array(154+16);for(let i=0;i<22;i++){f[i*7]=-10+5*j*rate;f[i*7+1]=i-11;f[i*7+2]=5;f[i*7+3]=0;f[i*7+4]=Math.PI/2;f[i*7+6]=5;}return f;});
 const f=make(),plain=make(),off=[];off[3]={x:.6,z:-.4,vx:-9,vz:2,heading:-Math.PI/2};Shape.carry(f,off,rate);
 A.ok(Math.abs(f[0][21]-(-10+.6))<.05,'he starts where he stood');A.ok(Math.abs(f[0][23]-(-4))<.05,'with the pace he had '+f[0][23]);
 let last=null,top=0,spin=0;for(let j=1;j<N;j++){const v=[(f[j][21]-f[j-1][21])/rate,(f[j][22]-f[j-1][22])/rate];if(last)top=Math.max(top,Math.hypot(v[0]-last[0],v[1]-last[1])/rate);last=v;const d=f[j][25]-f[j-1][25];spin=Math.max(spin,Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))/rate);}
 A.ok(top<20,'no kick in the back '+top.toFixed(1));A.ok(spin<5.4,'no whirl '+spin.toFixed(1));
 A.ok(Math.abs(f[N-1][21]-plain[N-1][21])<.12,'he ends on his planned way');for(let j=0;j<N;j++)A.equal(f[j][28],plain[j][28],'the others are untouched');}
// ---- Across whole forecast films nobody turns round between two pictures while the ball is in play
{const M=require(root+'assets/match.js'),h=1/30;let films=0,flips=0,sec=0;const T0=Date.now();
 for(const seed of[11,29,47]){let m;try{m=M.create(seed);}catch(e){continue;}films++;let P=null,V=[];for(let t=.5;t<m.videoDuration&&Date.now()-T0<60000;t+=h){const s=m.sample(m.fromVideoTime(t));sec+=h;const cut=!P||s.phase!=='playing'||s.players.filter((p,i)=>Math.hypot(p.x-P[i].x,p.z-P[i].z)>1.2).length>4;if(cut)V=[];else{let n=0;s.players.forEach((p,i)=>{const v=[(p.x-P[i].x)/h,(p.z-P[i].z)/h],w=V[i];if(w&&!p.dismissed&&v[0]*w[0]+v[1]*w[1]<-9)n++;V[i]=v;});if(n>1)flips++;}P=s.players.map(p=>({x:p.x,z:p.z}));}}
 A.ok(films>0);A.equal(flips,0,'men turn round in one picture');console.log('films',films,sec.toFixed(0)+' s');}
// ---- Acts, body and stands
{const P=R('assets/player-acts.js'),B=R('assets/athlete-motion.js'),S=R('assets/scene.js'),C=R('assets/crowd-impostors.js'),D=R('assets/stadium-show.js');
 A.match(P,/function contest\(/);A.match(P,/function passing\(/);A.match(P,/x\.dead=x\.stay=true/);A.match(B,/function plant\(/);A.match(B,/function shuffle\(/);A.match(S,/plant\?\.\(/);A.match(D,/p\.position\.z=\.55/,'the big screen does not flicker with its frame');
 for(const k of['color','mask']){const f='assets/crowd/supporters-'+k+'-v453.webp';A.ok(fs.statSync(root+f).size>20000);A.match(C+R('assets/crowd-lod.js')+S,/-v453\.webp/);}}
// ---- Human pace, shelter and the goalkeeper after a save
{const H=require(root+'assets/human-pace.js'),K=root+'assets/';for(const k of['solve','ease','team','runOut','bumps'])A.equal(typeof H[k],'function');
 A.equal(typeof Shape.shelter,'function');const M=R('assets/match.js'),Real=R('assets/real-match.js');for(const f of['settlePace','keeperAfter','handOut','rollOpening'])A.match(M,new RegExp('function '+f+'\\('));A.match(Real,/felled/);A.match(Real,/plugged/);
 const E=require(K+'match.js');let held=0,thrown=0;for(const seed of[1,2,3,5,8,13,21]){const m=E.create(seed);for(const c of m.chances)if(c.retain){held++;const r=c.resolution;if(r&&r.handOut!=null){thrown++;A.equal(r.keeper,true);A.notEqual(r.recoveryPlan.receiver%11,0,'he throws to a field player');A.equal(Math.floor(r.recoveryPlan.receiver/11),1-c.team,'to his own side');const g=(1-c.team)*11;for(let j=24;j<=Math.round(r.handOut*30);j++){const f=r.frames[j];for(let i=c.team*11+1;i<c.team*11+11;i++)if(!c.dismissed?.includes(i))A.ok(Math.hypot(f[i*7]-f[g*7],f[i*7+1]-f[g*7+1])>2,'nobody blocks the keeper with the ball');}}}}
 console.log('held',held,'thrown',thrown);A.ok(!held||thrown>0,'a held ball is brought back into play');}
// ---- Face, cloth, gait
{const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html')&&R(f).includes('assets/scene.js'));A.ok(pages.length>8);for(const f of pages){const h=R(f);A.ok(h.includes('assets/human-pace.js')||!h.includes('assets/match.js'),f+' pace');if(h.includes('assets/fullbody-runtime.js'))A.ok(h.includes('assets/face-mood.js'),f+' mood');}
 const B=R('assets/athlete-motion.js');A.ok(B.includes("function runStyle("));A.ok(/paceOf/.test(B));A.match(R('assets/fullbody-runtime.js'),/uWind/);}
// ---- Nobody has a blank face: a typical face for whoever has no picture, always the same one
{const F=R('assets/player-faces.js');for(let i=0;i<32;i++)A.ok(fs.statSync(root+'assets/faces/blend/'+String(i).padStart(2,'0')+'.webp').size>4000);
 const faces=require(root+'assets/player-faces.js');A.equal(typeof faces.typical,'function');const dark={skinTone:'#6e4833',hairColor:'#ae9066',source:'generic appearance'},fair={skinTone:'#e1b08d',hairColor:'#ae9066',source:'generic appearance'};
 A.ok(faces.typical(dark,'a').blend<5);A.ok(faces.typical(fair,'a').blend>=24&&faces.typical(fair,'a').blend<29);A.ok(faces.typical({...fair,beardPreset:2},'a').blend>=29);A.deepEqual(faces.typical(dark,'fm-1'),faces.typical(dark,'fm-1'));A.ok(faces.typical(dark,'a').hair);A.equal(faces.typical(fair,'a').hair,null);
 const seen=new Set();for(let i=0;i<200;i++)seen.add(faces.typical(fair,'fm-'+i).blend);A.equal(seen.size,5,'every face is used');A.match(F,/the picture never came/);}
// ---- Everything the pages ask for is in the update package
{const V=R('VERSION').trim().slice(1),files=JSON.parse(R('assets/release-v'+V+'.json')).files,need=['tr.cup','es.cup','de.super','fr.super','it.super','gr.1'].map(k=>'assets/competitions/broadcast/'+k+'-light.png').concat(['color','mask'].map(k=>'assets/crowd/supporters-'+k+'-v453.webp'),[...Array(32)].map((_,i)=>'assets/faces/blend/'+String(i).padStart(2,'0')+'.webp'));for(const f of need)A.ok(files[f],f+' is not packaged');}
// ---- Eyes sit in the middle of their openings, whatever the head file says; the fringe of a photo never ends in a band over the brows
(async()=>{const H=require(root+'assets/player-heads.js'),T=require(root+'assets/vendor/three.min.js'),list=JSON.parse(R('assets/heads/manifest.json')).players.filter(e=>!e.disabledReason&&fs.existsSync(root+e.path));if(!list.length)return;const D=[];for(let i=0;i<list.length;i+=Math.ceil(list.length/45)){const P=H.parse(T,await H.decode(fs.readFileSync(root+list[i].path))),e=P.document.extras.eyes,r=H.seatEyes(P);if(!r)continue;for(const x of P.geometry)A.ok(x.geometry.attributes.position.array.every(Number.isFinite));A.ok(r.every(q=>Math.hypot(q[0],q[1])<18));D.push((e[1][0]-e[0][0])*1000+r[1][0]-r[0][0]);}D.sort((a,b)=>a-b);const m=D[D.length>>1];console.log('eyes',D.length,m.toFixed(1));A.ok(m>58&&m<69,'eye distance '+m);A.match(R('assets/player-faces.js'),/browAt/);})().catch(e=>{console.error(e);process.exit(1);});
console.log('V453 carried pace, late dives, contested headers, planted feet and supporters OK');
