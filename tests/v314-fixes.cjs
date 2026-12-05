// V314: real-head identity fallback (exact name + birth date) and 11v11 penalty keeper on the goal line.
const assert=require('assert'),H=require('../assets/player-heads.js'),man=require('../assets/heads/manifest.json'),M=require('../assets/match.js');
// A live feed id the manifest does not list still finds the head when full name and birth date match exactly.
const k=H.find(man,{id:'fm-999999999',name:'Orkun Kökçü',dateOfBirth:'2000-12-29'});
assert(k&&k.names.includes('Orkun Kökçü'),'Kökçü head by name+dob');
assert.strictEqual(H.find(man,{id:'fm-999999999',name:'Orkun Kökçü',dateOfBirth:'2000-12-30'}),null,'wrong dob never matches');
assert.strictEqual(H.find(man,{id:'fm-999999999',name:'Orkun Kökçü'}),null,'name alone never matches');
assert.strictEqual(H.find(man,{id:'fm-999999999',name:'Fabio Miretti',dateOfBirth:'2003-08-03'}),null,'disabled heads stay disabled');
// Penalty: the defending keeper never leaves the goal line before or during the dive (laws 14).
let n=0;for(let seed=1;seed<60&&n<6;seed++){const m=M.create(seed,{mode:'personal',simulationMode:'analysis',animationProfile:'expanded-v2',fixture:{competitionId:'t',home:'A',away:'B'}});
 for(const c of m.chances){if(c.pattern!=='penalty')continue;n++;const def=1-c.team;
  const at=t=>{const s=m.sample(t),gk=s.players.filter(p=>p.keeper).find(p=>Math.sign(p.x)===Math.sign(s.ball.x)&&Math.abs(p.x)>45);return gk;};let dive=null;
  for(let t=c.start;t<c.start+c.length;t+=.05){const g=at(t);if(g?.dive){dive=t;break;}}if(dive==null)continue;
  for(let t=dive-.8;t<dive+1.2;t+=.05){const gk=at(t);if(gk)assert(Math.abs(gk.x)>=52.05,'keeper off the line '+Math.abs(gk.x).toFixed(2)+' seed '+seed);}}}
assert(n>=3,'penalties sampled '+n);
// Penalty taker stands square to the goal until the kick.
{const m=M.create(19,{mode:'personal',simulationMode:'analysis',animationProfile:'expanded-v2',fixture:{competitionId:'t',home:'A',away:'B'}}),c=m.chances.find(c=>c.pattern==='penalty'),j=c.team*11+9;let k=0;
 for(;k<c.frames.length;k+=6){const r=c.frames[k],x=r[j*7],z=r[j*7+1],h=r[j*7+4];if(x>40.7)break;const off=Math.abs(Math.atan2(Math.sin(h-Math.atan2(52.5-x,-z)),Math.cos(h-Math.atan2(52.5-x,-z))));assert(off<.2,'penalty taker side-on '+off.toFixed(2)+' at frame '+k);}
 assert(k>60,'taker frames checked');}
// Half time / full time: assistants beside the referee face the same way, head straight.
{const E=require('../assets/end-sequence.js'),offs=[{x:0,z:0,heading:0},{x:-30,z:-34,heading:Math.PI,lookAngle:1.2,sideOn:true},{x:30,z:34,heading:-Math.PI/2,lookAngle:-.9},{x:0,z:-36,heading:0}],ps=Array.from({length:22},(_,i)=>({id:i,team:i<11?0:1,x:i,z:0,heading:0}));
 for(const kind of ['half','full']){const s=E.sample({kind,age:2,players:ps,officials:offs,score:[1,0],seed:1});for(const o of s.officials.slice(1,3)){assert.strictEqual(o.heading,s.officials[0].heading,kind+' assistant heading');assert.strictEqual(o.lookAngle,0,kind+' assistant head');}}}
console.log('v314-fixes ok',n,'penalties');
