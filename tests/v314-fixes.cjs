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
console.log('v314-fixes ok',n,'penalties');
