'use strict';
// V451: no counter or corner goal labels, faces without lamp stains, natural hair, crowded corners, goal heaps, reactions after a missed chance, and the game's own modes on the 11v11 motion.
const A=require('node:assert/strict'),fs=require('fs'),zlib=require('zlib'),root=__dirname+'/../',R=f=>fs.readFileSync(root+f,'utf8'),need=f=>require(root+'assets/'+f+'.js');
const M=need('match'),C=need('catalog'),Real=need('real-match'),Sum=need('match-summary'),Scrum=need('box-scrum');
// ---- Finished matches: after a chance that failed people slow down, react, and the picture goes to the man who had it
let shots=0,cuts=0,moods=new Set(),fast=0;
for(const d of require('./fixtures/match-summary.json')){const m=Real.create({...Sum.base(M,d,C.pair(d.fixture.home,d.fixture.away)),seed:d.seed},Sum.build(d));
 for(const c of m.chapters){const r=c.run;if(r.outcome==='goal'){A.equal(r.restFrom,undefined,'a goal has its own celebration');continue;}if(r.restFrom==null)continue;shots++;
  A.ok(r.restFrom>=r.shotAt,'nobody reacts before the shot');A.equal(Math.floor(r.shooter/11),r.ch.team,'the shooter is of the attacking side');
  const s=m.sample(c.start+Math.min(r.restFrom+1.2,r.length-.05));for(const p of s.players){if(p.after)moods.add(p.after.kind);if(p.manner)moods.add(p.manner.stand||p.manner.hands);}
  A.ok(!m.sample(c.start+Math.max(.1,r.shotAt-.2)).players.some(p=>p.after),'no reaction while the attack runs');
  for(let n=0;n<22;n++)if(n%11&&r.length-r.restFrom>1.5)fast=Math.max(fast,r.at(r.length-.05,n).speed);
  const end=c.camera(.56)(r.length-.05),before=c.camera(.56)(r.shotAt);A.ok(!before.near);if(end.near){cuts++;const p=r.at(r.length-.05,r.shooter);A.ok(Math.hypot(end.aim.x-p.x*c.dir,end.aim.z-p.z*c.dir)<.3,'the close picture looks at the shooter');A.ok(Math.hypot(end.position.x-end.aim.x,end.position.z-end.aim.z)>3.5);}}}
A.ok(shots>3&&cuts>=shots*.6,'close pictures '+cuts+'/'+shots);A.ok(moods.size>=3,'several moods '+[...moods]);A.ok(fast<6,'they pull up: '+fast);
// ---- Forecasts: reactions are drawn only; same seed, same frame, after the decision
{const mk=()=>M.create(451,{teams:C.pair('Arsenal','Chelsea'),simulationMode:'analysis',animationProfile:'expanded-v2',targetScore:[2,1]}),a=mk(),b=mk();let seen=0;for(let t=12;t<a.duration;t+=1.7){const s=a.sample(t);b.sample(t+9);A.equal(JSON.stringify(s.players),JSON.stringify(b.sample(t).players));if(s.players.some(p=>p.after)){seen++;A.notEqual(s.chance.result,'goal');A.ok(s.physicsTime>4.5);}}A.ok(seen>0,'forecasts react too');A.deepEqual(a.finalScore||[2,1],[2,1]);}
// ---- Labels
{const v=R('assets/predict-video.js').replace(/\/\/.*|\/\*[\s\S]*?\*\//g,'');A.ok(!/KONTRA ATAK GOL|COUNTER-ATTACK GOAL|KORNER ·|KORNER GOL/i.test(v));}
// ---- Hair: the three heads whose strands are stored as colour codes are dyed when they load
{const p=JSON.parse(R('assets/heads/manifest.json')).players,js=R('assets/player-heads.js');for(const id of['45843','239349','256115']){const h=p.find(q=>q.ids.includes(id)),g=zlib.gunzipSync(fs.readFileSync(root+h.path)),j=JSON.parse(g.subarray(20,20+g.readUInt32LE(12)));A.match(js,new RegExp('[{,]'+h.sourceId+':\\['));A.equal(j.images.filter(i=>/^hair_parts_bsm/i.test(i.name)).length,1);}}
A.match(R('assets/player-heads.js'),/envMapIntensity=\.38/);A.match(R('assets/player-faces.js'),/function evenLight/);
// ---- Every page with the act book also loads the scrum book; the modes use the act book
for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.html')&&R(f).includes('player-acts.js')))A.ok(R(f).includes('box-scrum.js'),f);
for(const f of['penalty-ui','freekick-ui','competition-presentation','footvolley-ui','japon-ui','arena-presentation'])A.match(R('assets/'+f+'.js'),/acts/i,f);
console.log('V451 labels, faces, hair, reactions, close pictures and modes OK',shots,cuts,[...moods].join(),fast.toFixed(1));
