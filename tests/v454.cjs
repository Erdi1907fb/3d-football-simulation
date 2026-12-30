'use strict';
// V454: defenders try for the ball in summaries, forecasts and the build-up, nobody stands inside another man, keepers go in time, open mouths sit where the mouth is, the waiting team-mates join in.
const A=require('node:assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/',R=f=>fs.readFileSync(root+f,'utf8'),h=Math.hypot;global.window=global;
const K=root+'assets/',Pace=require(K+'human-pace.js');
// ---- One source for the attempts of all films
{const tries=Pace.tries;A.equal(typeof tries,"function");}
// ---- Forecast films: whoever is close to the man on the ball does something about it
{const M=require(K+'match.js');let near=0,act=0,merge=0,seen=0;const T0=Date.now();
 for(const seed of[11,29,47,5]){if(Date.now()-T0>35000)break;const m=M.create(seed),twin=M.create(seed);A.deepEqual(m.chances.map(c=>[c.minute,c.team,c.result,c.shooter]),twin.chances.map(c=>[c.minute,c.team,c.result,c.shooter]));let hot=new Map();
  for(let t=0;t<m.videoDuration;t+=.1){const s=m.sample(m.fromVideoTime(t));if(!s.players||s.replay||s.celebration||s.pregame||s.endSequence)continue;seen++;const o=s.players[s.owner];for(const p of s.players)if(p.tackle>.12||p.jolt||p.blocking>.1||p.stumble)hot.set(p.id,t);if(!o||o.keeper||(o.speed||0)<1.5)continue;
   let n=9,w=null;for(const p of s.players){if(p.team===o.team||p.keeper||p.dismissed)continue;const d=h(p.x-s.ball.x,p.z-s.ball.z);if(d<n){n=d;w=p;}if(h(p.x-o.x,p.z-o.z)<.4)merge++;}
   if(n<1.5){near++;if(hot.has(w.id)&&t-hot.get(w.id)<.75||w.tackle>.05||w.jolt)act++;}}}
 console.log('forecast near',near,'acts',act,'inside',merge,'of',seen);A.ok(near>20);A.ok(act/near>.4,'defenders watch the ball go by '+(act/near).toFixed(2));A.ok(merge<=near*.03,'men stand inside each other '+merge);}
// ---- The sources that carry it
{const Real=R('assets/real-match.js'),P=R('assets/celebration-pack.js'),S=R('assets/scene.js'),T=R('assets/transition-play.js'),F=R('assets/face-mood.js'),H=R('assets/player-heads.js');
 A.match(Real,/const tries=\[\]/);A.match(Real,/const nearMiss=/);A.match(T,/Next90HumanPace/);A.match(S,/celebrationStage==='solo'/);A.match(P,/OLD_AS=/);A.match(F,/!a\.realHead&&now\[0\]/);A.match(H,/const whole=|whole=skins\.length>1/);
 for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){const t=R(f),a=t.indexOf('assets/human-pace.js'),b=t.indexOf('assets/transition-play.js');if(b>=0)A.ok(a>=0&&a<b,f+' loads the pace before the opening');}}
// ---- The mouth of a face that comes in several pieces is found under the nose of the whole face; stock eyes go to their sockets
(async()=>{const H=require(K+'player-heads.js'),Mood=require(K+'face-mood.js'),T=require(K+'vendor/three.min.js'),all=JSON.parse(R('assets/heads/manifest.json')).players,load=async e=>H.parse(T,await H.decode(fs.readFileSync(root+e.path)));
 A.ok(all.find(p=>p.sourceId==='148013').disabledReason,'the head with two noses is not used');
 let found=0;for(const id of['160836','153488']){const e=all.find(p=>p.sourceId===id);if(!fs.existsSync(root+e.path))continue;const P=await load(e),name=x=>P.document.materials[x.material].name,skins=P.geometry.filter(x=>/^fox_skin/.test(name(x))).map(x=>x.geometry.clone().translate(0,-.05,0)),place=Mood.find(skins[0],P.document.extras.eyes[0][1]-.05,skins);A.ok(place,e.name+' has a mouth');A.ok(place.y<-.04&&place.y>-.08&&place.z>.1,e.name+' '+JSON.stringify(place));found++;}
 for(const id of['140010','154889','40937']){const e=all.find(p=>p.sourceId===id);if(!fs.existsSync(root+e.path))continue;const r=H.seatEyes(await load(e));A.ok(r&&r.every(q=>q[3]>60&&Math.abs(q[0])<12),e.name+' eyes '+JSON.stringify(r));}
 console.log('V454 attempts, room between men, waiting team-mates, mouths and eyes OK',found);})().catch(e=>{console.error(e);process.exit(1);});
