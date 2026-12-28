'use strict';
// V446: real shot data becomes a sensible scene, saves and misses carry names, nobody at the touchline walks through anybody.
const A=require('assert/strict'),path=require('path'),fs=require('fs'),root=path.join(__dirname,'..')+'/',need=f=>require(root+'assets/'+f+'.js'),h=Math.hypot;
const M=need('match'),C=need('catalog'),Real=need('real-match'),Sum=need('match-summary'),Phys=need('football-physics'),Motion=need('player-motion'),Heads=need('player-heads'),Points=need('face-points'),Bench=need('bench-life'),Layout=need('stadium-layout');
const docs=require('./fixtures/match-summary.json');A(docs.every(d=>d.version===2),'records hold the goal mouth the right way round');

// ---- Summaries: every told chance is one a coach would believe
let shots=0,saves=0,wide=0,named=0,ahead=0,carried=0;
for(const doc of docs){
 const film=Sum.create(M,Real,doc,C.pair(doc.fixture.home,doc.fixture.away));
 for(const c of film.chapters){const run=c.run,ch=run.ch;if(ch.still||run.impactAt==null)continue;
  const strike=run.segs.filter(s=>s.kind==='flight').find(s=>Math.abs(s.end-run.impactAt)<.02);if(!strike||ch.penalty)continue;shots++;
  const from=run.ballAt(strike.start+.001),to=run.ballAt(run.impactAt-.001),d=h(52.5-from.x,from.z);
  if(run.outcome==='wide'){wide++;let line=to;for(let u=strike.start;u<run.total;u+=.005){const b=run.ballAt(u);if(b.x>=52.5){line=b;break;}}const out=Math.abs(line.z)-3.66;A(out<.8+.17*d,`misses near the goal stay near the goal: ${out.toFixed(1)} m from ${d.toFixed(1)} m`);}
  if(run.outcome==='save'){saves++;const later=run.ballAt(Math.min(run.total,run.impactAt+2.5));A(h(later.x-to.x,later.z-to.z)<17,'a parried ball stays in the area');
   const gk=run.at(run.impactAt,(1-run.att)*11);A(h(gk.x-to.x,gk.z-to.z)<2.9,'the keeper is where he saves the ball');}
  /* a runner has the ball in front of him, not under his body */
  for(const s of run.segs)if(s.kind==='carry'&&s.far)for(let u=s.start+.4;u<s.end-.35;u+=1/15){const p=run.at(u,s.owner),b=run.ballAt(u);if(p.speed<3)continue;carried++;const f=(b.x-p.x)*Math.sin(p.heading)+(b.z-p.z)*Math.cos(p.heading);if(f>.15)ahead++;A(h(b.x-p.x,b.z-p.z)<2.6,'the ball stays within reach');}
 }
 for(const e of film.events)if(['save','wide','post','block'].includes(e.type)){named++;A(e.shooterName,'the man who missed is known');if(e.type==='save')A(e.playerName&&e.playerName!==e.shooterName,'the keeper is named');}
}
A(shots>8&&saves>1&&wide>1&&named>5,[shots,saves,wide,named].join());A(!carried||ahead/carried>.85,'ball ahead of the runner '+ahead+'/'+carried);

// ---- Keepers: over the bar and round the post, never a rubber wall
let kinds=new Set();for(let y=.3;y<2.4;y+=.35)for(let z=-3;z<=3;z+=.5)for(const power of[17,23,28]){const r=Phys.shot({start:{x:36,y:.11,z:2},target:{y,z},power,keeper:{id:11,x:50.8,z:0},reaction:.05});if(r.result!=='save')continue;kinds.add(r.saveStyle);
 const top=Math.max(...r.trajectory.map(p=>p.y)),end=r.trajectory.at(-1);A(top<4.2,r.saveStyle+' is not launched into the sky '+top.toFixed(1));if(r.saveStyle==='smother')A(h(end.x-r.contact.x,end.z-r.contact.z)<1.5,'a ball straight at him is held');}
A(kinds.has('smother')&&kinds.has('parryWide'),[...kinds].join());

// ---- Forecast matches: same story for the same seed, defenders close down, the referee gives way
const make=(seed,profile)=>M.create(seed,{teams:C.pair('Galatasaray','Fenerbahçe'),targetScore:[2,1],mode:'official',simulationMode:'analysis',animationProfile:profile});
for(const[seed,profile]of[[4410,'expanded-v3'],[77,'expanded-v3']]){const m=make(seed,profile),again=make(seed,profile);A.deepEqual(m.sample(m.duration).score,[2,1]);
 A.equal(JSON.stringify(m.events),JSON.stringify(again.events),'one seed, one match');let near=9,fast=0;
 for(let v=14,prev=null;v<m.activeVideoDuration;v+=1/20){const s=m.sample(m.fromVideoTime(v)),live=!s.celebration&&!s.replay&&!s.incident&&!s.kickoff&&!s.pregame&&!s.endSequence&&!s.substitution&&s.phase==='playing';
  if(live){const r=s.officials[0];for(const p of s.players)if(!p.dismissed)near=Math.min(near,h(p.x-r.x,p.z-r.z));if(prev&&prev.index===s.index&&s.time-prev.time<.12)fast=Math.max(fast,h(r.x-prev.officials[0].x,r.z-prev.officials[0].z)/(s.time-prev.time));}prev=live?s:null;}
 A(near>.8,'the referee never runs into a player '+near.toFixed(2));A(fast<12,'and never jumps '+fast.toFixed(1));
 for(const e of m.events)if(e.type==='save'&&e.shooterName)A(e.playerName!==e.shooterName);}

// ---- Substitutes, photographers and stewards keep their distance for ten minutes, also while they cheer
const subs=[];for(const team of[0,1])for(let w=0;w<3;w++)subs.push({team,index:20+w,kind:'substitute',warmupSlot:w,seat:9+w,base:{x:(team?1:-1)*20,z:39},cx:(team?1:-1)*16.5});
let press=9,mates=9;for(let t=0;t<600;t+=.1){const P=subs.map(i=>Bench.warmup(i,t));P.forEach((p,i)=>{for(const f of[...Layout.photographers,...Layout.stewards])press=Math.min(press,h(p.x-f.x,p.z-f.z));P.forEach((q,j)=>{if(j>i)mates=Math.min(mates,h(p.x-q.x,p.z-q.z));});});}
A(press>1.3,'photographers '+press.toFixed(2));A(mates>1.3,'each other '+mates.toFixed(2));

// ---- Faces: another form of a name finds the head, a different man never does
const manifest=JSON.parse(fs.readFileSync(root+'assets/heads/manifest.json','utf8'));
const mac=Heads.find(manifest,{name:'Alexis Mac Allister',dateOfBirth:'1998-12-24'},'Liverpool');A(mac,'Mac Allister has his head');
A(!Heads.find(manifest,{name:'Nobody Atall',dateOfBirth:'1998-12-24'},'Liverpool'),'a stranger gets nobody else\'s head');
A(typeof Points.find==='function'&&typeof Points.settle==='function');
for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){const page=fs.readFileSync(root+f,'utf8'),a=page.indexOf('assets/face-points.js'),b=page.indexOf('assets/player-faces.js');if(b>=0)A(a>=0&&a<b,f+' loads the landmark net before the faces');}
const seat=fs.readFileSync(root+'assets/fullbody-runtime.js','utf8').match(/HEAD_SEAT[^;]*makeScale\(([\d.]+)/);A(seat&&+seat[1]<1,'drawn heads are as large as scanned ones');
// ---- Several leagues in one film: title and text open with the ball, like the single-league ones
const Share=need('studio-sharing');for(const[lang,head]of[['tr','Maç Günü ⚽'],['en','Match Day ⚽']]){const c=Share.socialCopy([{home:'Arsenal',away:'Fulham',kickoff:Date.now()+9e6,league:{name:'İngiltere Premier Lig'}},{home:'Real Madrid',away:'Getafe',kickoff:Date.now()+9e6,league:{name:'İspanya La Liga'}}],lang,'predict-mixed','29');A.equal(c.title,head);A(c.description.startsWith(head+'\n'));}
console.log('V446 believable chances, names, faces and touchline OK',{shots,saves,wide,press:+press.toFixed(2),mates:+mates.toFixed(2)});
