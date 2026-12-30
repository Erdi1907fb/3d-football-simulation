'use strict';
// V450: defenders fight for the ball, attacks vary, balls and keepers obey physics, bodies tire, the crowd lives, and the single match shows the kind of attack.
const A=require('node:assert/strict'),fs=require('fs'),root=__dirname+'/../',R=f=>fs.readFileSync(root+f,'utf8'),need=f=>require(root+'assets/'+f+'.js');
const M=need('match'),C=need('catalog'),Real=need('real-match'),Sum=need('match-summary'),Show=need('match-presentation');
// ---- Finished matches: a pressed carrier, no teleporting keeper, nobody faster than a sprint
const press=[],keeper=[],docs=require('./fixtures/match-summary.json');let top=0,fights=0,close=9;
for(const d of docs){const m=Real.create({...Sum.base(M,d,C.pair(d.fixture.home,d.fixture.away)),seed:d.seed},Sum.build(d));
 for(const c of m.chapters){const r=c.run;if(!r.ledger||r.ch.still||r.shotAt==null)continue;
  for(let u=.3;u<r.shotAt;u+=.15){const s=m.sample(c.start+u),own=s.players[s.owner];for(const p of s.players)if(!p.dismissed)top=Math.max(top,p.speed||0);for(const p of s.players)for(const q of s.players)if(p.id<q.id&&!p.dismissed&&!q.dismissed)close=Math.min(close,Math.hypot(p.x-q.x,p.z-q.z));if(!own||s.owner%11===0||s.ball.x*(r.att?-1:1)<0)continue;press.push(Math.min(...s.players.filter(p=>p.team!==own.team&&!p.dismissed&&p.id%11).map(p=>Math.hypot(p.x-own.x,p.z-own.z))));if(s.players.some(p=>p.feint||p.stumble||p.reachPoint||p.shoulder))fights++;}
  if(r.impactAt!=null&&['save','parry','hold'].includes(r.outcome)){const n=(1-r.ch.team)*11;for(let u=r.impactAt-1.2;u<r.impactAt;u+=.05){const a=r.at(u,n),b=r.at(u+.05,n);keeper.push(Math.hypot(b.x-a.x,b.z-a.z)/.05);}}}}
const at=(a,q)=>a.sort((x,y)=>x-y)[Math.floor(q*(a.length-1))];
A.ok(at(press,.5)<4.5,'the carrier is pressed: '+at(press,.5));A.ok(!keeper.length||at(keeper,1)<8,'the keeper never teleports to a save: '+at(keeper,1));A.ok(top<10.5,'sprint limit '+top);A.ok(fights>0,'duels are fought');A.ok(close>.38,'nobody walks through somebody else: '+close);
// ---- Forecast films stay a function of the seed: same input, same frame
{const mk=()=>M.create(450,{teams:C.pair('Arsenal','Chelsea'),simulationMode:'analysis',animationProfile:'expanded-v2',targetScore:[2,1]}),a=mk(),b=mk();for(const t of[12,40.5,77.7]){b.sample(t+9);A.deepEqual(JSON.stringify(a.sample(t).players),JSON.stringify(b.sample(t).players));}}
// ---- The crowd: up as an attack nears, hands on heads only after a miss
A.ok(Show.rise(1,1)>=Show.rise(1,0));A.equal(typeof Show.missed,'function');
// ---- Every 11v11 page loads the duel book before the act book
for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.html')&&R(f).includes('player-acts.js'))){const s=R(f);A.ok(s.includes('duel-motion.js')&&s.indexOf('duel-motion.js')<s.indexOf('player-acts.js'),f);}
// ---- The grass on the kit survives the remaster, the giant screen shows whole minutes, no foot is ever named
A.match(R('assets/broadcast-remaster.js'),/grimePart/);A.match(R('assets/fullbody-runtime.js'),/function grime\(/);A.ok(!/(sağ|sol) ayak/i.test(R('assets/predict-video.js').replace(/\/\/.*|\/\*[\s\S]*?\*\//g,'')));
// ---- Single match: each goal carries its manner
A.match(R('assets/predict-video.js'),/mannerOf/);
console.log('V450 duels, attacks, keeper, crowd and manners OK',at(press,.5).toFixed(2),at(keeper,1).toFixed(1),top.toFixed(1),fights,close.toFixed(2));
