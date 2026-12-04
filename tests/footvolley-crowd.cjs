'use strict';
// V307: footvolley point -> the winning side's fans celebrate (no confetti/flares).
const A=require('node:assert/strict'),path='../';
const F=require(path+'assets/footvolley-engine.js'),P=require(path+'assets/footvolley-presentation.js'),S=require(path+'assets/scene.js'),R=require(path+'assets/club-rosters-v75.json');
const pl=id=>R.teams[id].team.players.filter(p=>!(p.roles||[]).includes('GK'));
const c=F.create({sides:[{players:pl('436')},{players:pl('432')}],perSide:2,points:3,setsToWin:1,seed:2});
const n=c.perSide,players=Array.from({length:22},(_,i)=>({id:i,team:Math.floor(i/11)}));
const slots=[[4,3],[15,14]],chosen=[[{id:'a',name:'A'},{id:'b',name:'B'}],[{id:'c',name:'C'},{id:'d',name:'D'}]];
const pres=P.create(c,{players,chance:{}},{world:null,screen:{width:1080,height:1920},slots,chosen});
const pt=c.events.find(e=>e.type==='point');A.ok(pt);
const at=pres.stateAt(pt.at+1).s;A.equal(at.pointReaction.team,pt.team);const r=S.crowdReaction(at);A.equal(r.goal.team,pt.team);A.ok(r.goal.point&&r.age>0.9&&r.age<1.1);
const before=pres.stateAt(Math.max(0,pt.at-.5)).s;A.equal(S.crowdReaction(before).goal,null);
A.equal(S.goalAtmosphere(at).goal,null);
console.log(JSON.stringify({pass:true,team:pt.team,at:pt.at}));
