'use strict';
// V452: bodies and shirts of real footballers, builds from height and weight, coloured boots, substitutes who stay whole after minute 66, and endings in which nobody darts aside.
const A=require('node:assert/strict'),fs=require('fs'),root=__dirname+'/../',R=f=>fs.readFileSync(root+f,'utf8'),need=f=>require(root+'assets/'+f+'.js');
(async()=>{
// ---- Shirt and body: no turned-over cloth, nine builds without cracks, joints and hands stay where the skeleton expects them
const T=require(root+'assets/vendor/three.min.js'),F=need('fullbody-runtime'),K=await F.loadAssets(async()=>fs.readFileSync(root+'assets/characters/fullbody-football.glb')),g=K.geometry,P=g.attributes.position,ix=g.index.array;
let over=0,cloth=0;const v=[0,1,2].map(()=>new T.Vector3()),c=new T.Vector3(),n=new T.Vector3(),e=new T.Vector3();
for(const gr of g.groups){if(K.parts[gr.materialIndex]!=='shirt')continue;for(let k=gr.start;k<gr.start+gr.count;k+=3){v.forEach((p,i)=>p.fromBufferAttribute(P,ix[k+i]));c.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);if(c.y>1.62)continue;cloth++;n.copy(v[1]).sub(v[0]).cross(e.copy(v[2]).sub(v[0]));if(n.dot(c.setY(0))<0)over++;}}
A.ok(cloth>1000&&over<8,'cloth turned inside out '+over+'/'+cloth);
const twin=new Map();for(let i=0;i<P.count;i++){const k=[P.getX(i),P.getY(i),P.getZ(i)].map(x=>x.toFixed(5)).join();(twin.get(k)||twin.set(k,[]).get(k)).push(i);}
let crack=0,big=0;for(let t=0;t<9;t++){const m=g.morphAttributes.position[K.bodyShapeOffset+t];let top=0;for(let i=0;i<m.count;i++){const l=Math.hypot(m.getX(i),m.getY(i),m.getZ(i));top=Math.max(top,l);A.ok(Number.isFinite(l));}A.ok(top>.004&&top<.09,K.morphNames[K.bodyShapeOffset+t]+' '+top);big=Math.max(big,top);
 for(const w of twin.values())for(let j=1;j<w.length;j++)crack=Math.max(crack,Math.hypot(m.getX(w[0])-m.getX(w[j]),m.getY(w[0])-m.getY(w[j]),m.getZ(w[0])-m.getZ(w[j])));}
A.ok(crack<.0015,'a build tears the body open '+crack);
// ---- Build from height and weight when nobody has reviewed the player
const Ch=need('character-system'),of=(h,w,b)=>Ch.measuredBuild({build:{m:-.05,u:0,l:.1},buildSource:b||'role default'},{heightCm:h,weightKg:w}),slim=of(190,70),stout=of(180,92);
A.deepEqual(slim,of(190,70));A.equal(slim.buildSource,'height and weight');for(const k of'mul')A.ok(stout.build[k]>slim.build[k]+.4,'a powerful man is broader: '+k);A.deepEqual(of(190,70,'EA table').build,{m:-.05,u:0,l:.1},'a known build stays');A.match(R('assets/character-system.js'),/measuredBuild\(p,base\)/);
// ---- After minute 66 the warming substitutes have no player number: they must stay whole
{const D=R('assets/duel-motion.js');A.match(D,/Number\.isFinite\(p\.id\)/);A.match(R('assets/player-faces.js'),/Number\.isFinite/);}
// ---- Boots: the toe cap is dyed with the shoe
A.match(R('assets/character-system.js'),/bootColor!==defaults\.bootColor/);
// ---- Officials: skin that does not burn out under the lights
{const s=R('assets/scene.js'),tones=[...s.slice(s.indexOf('const officials=[]')).slice(0,1600).matchAll(/\['#([0-9a-f]{6})','#[0-9a-f]{6}','neat'\]/g)].map(m=>parseInt(m[1].slice(0,2),16));A.equal(tones.length,4);A.ok(Math.max(...tones)<0xd8);A.match(s,/userData\.facing/);}
// ---- Endings: everybody walks, nobody darts, nobody stands inside an official
{const E=need('end-sequence');let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;let top=0,near=0,frames=0,hugs=0;
 for(let q=0;q<24;q++){const ps=[...Array(22)].map((_,i)=>({id:i,team:i<11?0:1,keeper:i%11===0,x:i%11?18+rnd()*34:i?50:-50,z:rnd()*44-22,speed:rnd()*4,vx:rnd()-.5,vz:rnd()-.5,heading:rnd()*6}));for(let i=0;i<22;i++)for(let j=0;j<i;j++)if(Math.hypot(ps[i].x-ps[j].x,ps[i].z-ps[j].z)<.8)ps[i].x-=1.4;
  const ask=age=>E.sample({kind:q%3?'full':'half',age,players:ps,officials:[0,1,2,3].map(x=>({x,z:0,heading:0})),score:q%2?[1,0]:[1,1],seed:q*13});let old=null;
  for(let a=0;a<4;a+=1/30){const s=ask(a);frames++;if(s.players.some(p=>p.hug))hugs++;s.players.forEach((p,i)=>{A.ok(Number.isFinite(p.x+p.z+p.speed+p.heading));if(old)top=Math.max(top,Math.hypot(p.x-old[i].x,p.z-old[i].z)*30);for(const o of s.officials.slice(0,3))if(Math.hypot(p.x-o.x,p.z-o.z)<.7)near++;});old=s.players;}
  A.deepEqual(ask(1.3).players.map(p=>[p.x,p.z]),ask(1.3).players.map(p=>[p.x,p.z]));}
 A.ok(top<7,'somebody darts '+top.toFixed(1));A.ok(near<frames*.02,'inside an official '+near);A.ok(hugs>0,'winners still embrace');
 console.log('V452 bodies, builds, boots, substitutes, officials and endings OK',over+'/'+cloth,crack.toFixed(5),big.toFixed(3),top.toFixed(1),near+'/'+frames);}
})().catch(e=>{console.error(e);process.exit(1);});
