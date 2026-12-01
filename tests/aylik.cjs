'use strict';const assert=require('node:assert/strict'),A=require('../assets/aylik-engine'),P=require('../assets/carball-presentation');
const r=A.rules(),shot={actor:2,style:'header',air:true,allowed:true,chain:4};
assert.deepEqual(A.ruling(r,{kind:'goal',shot,lastTouch:2}),{type:'goal',swap:null,points:3});
assert.equal(A.ruling(r,{kind:'goal',shot:{...shot,air:false},lastTouch:2}).type,'invalid');
assert.equal(A.ruling(r,{kind:'catch',shot,clean:true,lastTouch:0}).swap,2);
assert.equal(A.ruling(r,{kind:'catch',shot,clean:false,lastTouch:0}).swap,null);
assert.equal(A.ruling(r,{kind:'out',lastTouch:3,shot}).swap,3,'actual last toucher, not shooter');
assert.equal(A.ruling({...r,postSaves:true},{kind:'out',lastTouch:3,post:true}).swap,null);
assert.equal(A.ruling({...r,bonus:2,bonusCap:5},{kind:'goal',shot}).points,8);
assert.equal(A.ruling({...r,catchSwap:false},{kind:'catch',shot,clean:true}).swap,null);
assert.equal(A.ruling(r,{kind:'goal',shot:{...shot,allowed:false},lastTouch:2}).type,'invalid');
const normalized=A.create({players:[{id:0,rating:8},{id:1,rating:80},{id:2,rating:7}],seed:1,seconds:30});assert.equal(normalized.people[0].skill,normalized.people[1].skill);assert(normalized.people[0].skill>normalized.people[2].skill);
const rows=[];for(const n of[3,4,6,10])for(const seed of[1,2,275]){const players=Array.from({length:n},(_,i)=>({id:i,name:'Player '+i,rating:78+i})),c=A.create({players,seed,seconds:90}),again=A.create({players,seed,seconds:90});assert.deepEqual(c.events,again.events);assert.deepEqual(c.frameAt(12.7),again.frameAt(12.7));const months=Array(n).fill(0),active=new Set(players.map((_,i)=>i));for(const e of c.events){if(e.type==='goal'){months[e.conceded]+=e.points;const f=c.frameAt(e.at);assert(Math.abs(f.ball.z)<3.8);assert(f.ball.x>51.8);assert(f.ball.y<2.6);}if(e.type==='eliminated'){assert(active.has(e.actor));active.delete(e.actor);assert(months[e.actor]>=r.limit);}if(e.type==='winner')assert.equal(active.size,1);}
 for(let t=.13;t<c.duration;t+=.29){const f=c.frameAt(t),before=c.frameAt(t-.1);assert(f.ball.y>=.109);assert(Object.values(f.ball).every(Number.isFinite));assert(f.people.every(p=>[p.x,p.z,p.jump,p.yaw].every(Number.isFinite)));if(f.phase===before.phase&&f.phase!=='play')assert(Math.abs(f.clock-before.clock)<.02,'dead-ball clock frozen');const distance=Math.hypot(f.ball.x-before.ball.x,f.ball.y-before.ball.y,f.ball.z-before.ball.z);assert(distance<6.5,'no ball teleport');for(let i=0;i<n;i++)assert(Math.hypot(f.people[i].x-before.people[i].x,f.people[i].z-before.people[i].z)<.75,'continuous footballers');}
 assert(!c.events.some(e=>e.type==='safety_limit'),'no stuck retrieval or keeper change');assert(c.events.some(e=>e.type==='shot'));if(c.complete)assert.equal(active.size,1);rows.push({n,seed,goals:c.events.filter(e=>e.type==='goal').length,winner:c.winner,duration:Math.round(c.duration)});}
const unfinished=A.create({players:[0,1,2].map(id=>({id})),seed:2,seconds:30,header:0,volley:0,bicycle:0,foot:0});assert.equal(unfinished.winner,null);assert(unfinished.events.some(e=>e.type==='time_limit'));
const goal={team:1,at:20};assert.deepEqual(P.celebration({time:18,phase:'play'},{kind:'replay',goal},{goals:[goal]}),{team:1,age:2});assert.equal(P.celebration({time:10,phase:'play'},{kind:'live'},{goals:[goal]}),null);assert.equal(P.celebration({time:25,phase:'celebrate'},{kind:'live'},{winner:0,goals:[goal]}).team,0);
console.log(JSON.stringify({pass:true,rows,physics:'shared BallAero',rules:true,replayCrowd:true}));
