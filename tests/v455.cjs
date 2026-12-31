'use strict';
// V455: a scored shot goes past the keeper and never through him, one man presses the ball, the referee keeps off the ball and out of the players, a booking is a scene of its own.
const A=require('node:assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/',R=f=>fs.readFileSync(root+f,'utf8'),need=f=>require(root+'assets/'+f+'.js'),h=Math.hypot;global.window=global;
const M=need('match'),C=need('catalog'),Real=need('real-match'),Sum=need('match-summary');
// ---- Summaries
{const docs=require('./fixtures/match-summary.json');let goals=0,through=0,carry=0,crowd=0,mate=0,ref=0,seen=0;
 for(const doc of docs){const film=Sum.create(M,Real,doc,C.pair(doc.fixture.home,doc.fixture.away));
  for(const c of film.chapters){const run=c.run;if(run.ch.still||run.impactAt==null)continue;
   if(run.outcome==='goal'&&!run.ch.own){goals++;let near=9;const from=(run.segs.filter(s=>s.kind==='flight').find(s=>Math.abs(s.end-run.impactAt)<.02)||{start:run.impactAt-.4}).start;for(let u=from;u<=run.impactAt;u+=1/90){const b=run.ballAt(u),k=run.at(u,(1-run.att)*11);if(b.y<1.9)near=Math.min(near,h(b.x-k.x,b.z-k.z));}if(near<.55)through++;}
   for(const s of run.segs)if(s.kind==='carry')for(let u=s.start+.3;u<s.end;u+=.2){const o=run.at(u,s.owner);if(!o||(o.speed||0)<2)continue;let n=0,q=0;for(let i=0;i<22;i++){if(i===s.owner)continue;const p=run.at(u,i),d=h(p.x-o.x,p.z-o.z);if(d<1.6){if(Math.floor(i/11)===run.att)q=1;else n++;}}carry++;if(n>1)crowd++;mate+=q;}}}
 console.log('summary goals',goals,'through the keeper',through,'| carries',carry,'two on him',(crowd/carry).toFixed(3),'own man in the way',(mate/carry).toFixed(3));
 A.ok(goals>3);A.ok(through<=Math.ceil(goals*.1),'the ball goes through the keeper '+through);A.ok(crowd/carry<.16);A.ok(mate/carry<.05);}
// ---- Forecasts: the booking and the referee
{let cards=0,close=0,all=0;const T0=Date.now();for(const seed of[1,7,10,33,11]){if(cards&&Date.now()-T0>32000)break;const m=M.create(seed,{animationProfile:'expanded-v2'});
  for(const c of m.chances)if(c.card&&!c.penaltyReview)A.equal(c.incidentReplay,null,'nothing runs over a booking');
  for(let t=0;t<m.videoDuration;t+=.15){const s=m.sample(m.fromVideoTime(t)),r=s.officials?.[0];if(!r)continue;
   if(s.cardCut){cards++;const p=s.players[s.cardCut.actor];A.ok(h(p.x-r.x,p.z-r.z)<2.2);A.equal(p.manner?.stand,'calm');A.ok(p.noAct);for(const q of s.players)if(q!==p&&!q.dismissed)A.ok(Math.min(h(q.x-p.x,q.z-p.z),h(q.x-r.x,q.z-r.z))>.45,'room around the booking');A.ok(s.cardCut.duration>=1.3);}
   if(s.celebration&&!s.replay){all++;for(const p of s.players)if(!p.dismissed&&h(p.x-r.x,p.z-r.z)<.5){close++;break;}}}}
 console.log('booking pictures',cards,'| celebration',all,'referee inside a player',close);A.ok(cards>10,'no booking was looked at');A.ok(close<=all*.01,'players run through the referee '+close);}
// ---- The sources that carry it
{const S=R('assets/scene.js'),P=R('assets/player-acts.js'),Q=R('assets/people-motion.js');A.match(S,/state\.cardCut&&!\(state\.summaryCamera/);A.match(S,/portraitCut=true;/);A.match(S,/d=Math\.max\(6\.4,\(l\/2\+\.72\)\/\(tan\*aspect\*\.88\)\)/);A.match(P,/!p\.noAct/);A.match(Q,/m\.grip\?\?1/);}
console.log('V455 keeper beaten past his body, one presser, booking whole on every screen, referee out of the way OK');
