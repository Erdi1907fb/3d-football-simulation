// V301: a player with a real 3D head shows ONLY that head. The per-frame full-body LOD switch used to re-show the
// body's own hair/beard (near) and the old face, photo shell and hair (far) over the real head until the next
// face-LOD refresh. Players without a real head keep their own hair/face/photo.
'use strict';
const assert=require('node:assert/strict'),path=require('path'),root=path.resolve(__dirname,'..'),fs=require('fs');
const F=require(root+'/assets/fullbody-runtime.js');
const mesh=v=>({visible:v});
function actor(realHead){const hair=mesh(true),legacy=[mesh(false),mesh(false)],photo=mesh(true),faceGroup=mesh(true);
 const a={realHead:realHead?{entry:{}}:null,root:{visible:true,scale:{lengthSq:()=>1},userData:{}},faceGroup,photoFace:photo,legacyFace:legacy,head:{getObjectByName:n=>n==='player-hair'?hair:null}};
 a.fullBody={visible:true,mesh:mesh(true),hair:mesh(true),beard:mesh(true),hairStyle:'short',beardPreset:2,printed:[],old:[[hair,true],[faceGroup,true],[photo,true],...legacy.map(o=>[o,true])]};return{a,hair,legacy,photo,faceGroup};}
for(const real of[true,false]){const{a,hair,legacy,photo,faceGroup}=actor(real);
 F.setLOD(a,true);const near=[a.fullBody.hair.visible,a.fullBody.beard.visible];
 F.setLOD(a,false);const far=[hair.visible,photo.visible,faceGroup.visible,...legacy.map(o=>o.visible)];
 if(real){assert.deepEqual(near,[false,false],'body hair/beard must stay hidden under a real head');assert.ok(far.every(v=>!v),'old face/photo/hair must stay hidden under a real head at distance');}
 else{assert.deepEqual(near,[true,true],'players without a real head keep the body hair/beard');assert.ok(hair.visible&&faceGroup.visible,'players without a real head keep their old face at distance');}}
// Portrait projection / photo shell never re-enable under a real head (source guards in the face runtime).
const faces=fs.readFileSync(root+'/assets/player-faces.js','utf8');
assert.match(faces,/function projectToSkin\(a,texture\)\{if\(a\.realHead\)return;/,'portrait projection skips real heads');
assert.match(faces,/if\(a\.realHead\)\{dropPhoto\(a\);return;\}a\.photoFace\.visible=true/,'late-loading photo never re-shows over a real head');
console.log(JSON.stringify({PASS:true,checks:['near body hair/beard hidden','far old face/photo/hair hidden','photo players unchanged','projection guard','late photo guard']}));
