/* Next90 full-body crowd, baked from our own body rig (tools/crowd-bake). Every spectator in the ground is one lit sprite; events, teams and seats
 * stay owned by scene.js.
 * V453: a new sheet from the current bodies. Six kinds of people (shirt, long sleeves and scarf, cap, long hair, older, curls) in eighteen poses seen
 * from three sides, so a stand is no longer one stout man in shorts, and nobody nearby turns into a figure made of boxes. `frame` picks the pose:
 * seated, leaning in, getting up, clapping, fists, scarf, jumping, head in hands. Pure function of the spectator's state and the clock.
 */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./vendor/three.min.js'));else r.Next90CrowdImpostors=f(r.THREE);})(typeof globalThis!=='undefined'?globalThis:this,function(T){'use strict';
const POSES=18,VIEWS=3,TYPES=6,STEP=42*Math.PI/180,F={sit:0,sitTense:1,sitClap:2,rising:3,stand:4,standTense:5,clapOpen:6,clapShut:7,armsWide:8,armsHigh:9,fists:10,oneArm:11,scarf:12,headHands:13,protest:14,bowed:15,jump:16,sitBowed:17};
const SKIN=[0xe9bd9b,0xd9a57e,0xb98363,0x8c5c43,0x5e3e2c],HAIR=[0x2a231e,0x5b3f2a,0x2c2521,0x7a5331,0x9a938c,0x1f1915],COATS=[0x20262f,0x3a4047,0x4d4a45,0x2b3a55,0x5b4636];
const hash=(id,k)=>{let x=Math.imul(id+1,0x9e3779b1)^Math.imul(k+7,0x85ebca6b);x=Math.imul(x^x>>>15,0x2c1b3c6d);x=Math.imul(x^x>>>12,0x297a2d39);return((x^x>>>15)>>>0)/4294967296;};
/* who sits here: kind of person, skin, own coat or club colours */
function person(fan){const id=fan.slot.id,type=fan.steward?2:Math.min(TYPES-1,[0,1,2,3,4,5,0,1,0,3][Math.floor(hash(id,1)*10)]),h=hash(id,2),skin=type===3||type===4?Math.floor(h*3):type===5?2+Math.floor(h*3):Math.floor(h*h*5),sleeves=type===1||type===2||type===4;
 return{type,skin:SKIN[Math.min(4,skin)],hair:HAIR[type],coat:sleeves&&!fan.steward&&hash(id,3)<.42?COATS[Math.floor(hash(id,4)*COATS.length)]:null,plain:!!fan.steward||sleeves};}
function frame(fan,t){const id=fan.slot.id,a=hash(id,5),b=hash(id,6),type=fan.person453?.type??0,clap=(Math.floor(t*(5+a*1.6)+b*2)&1)?F.clapShut:F.clapOpen;if(fan.steward)return F.stand;
 const up=fan.upMix??1;
 if(fan.cheering){if((fan.cheerAge??1)<.10+a*.10)return F.rising;if((fan.hop||0)>.07&&b<.62)return F.jump;return[F.armsWide,F.fists,F.armsHigh,F.oneArm,F.armsWide,F.fists,clap][Math.floor(t*(1.1+a*.5)+b*7)%7];}
 switch(fan.displayPose){
  case 1:return b<.5?F.armsWide:F.armsHigh;
  case 2:return clap;
  case 3:return(type===1||type===4)&&b<.75?F.scarf:fan.supportActive?(b<.35?F.oneArm:b<.7?F.armsWide:F.armsHigh):F.armsHigh;
  case 4:return fan.poseFrom===6&&a<.4?F.sitBowed:F.headHands;
  case 5:return Math.floor(t*1.1+b*3)%3?F.protest:F.headHands;
  case 6:return fan.tense?F.sitTense:a<.16?F.sitTense:a<.24&&Math.floor(t*.23+b*5)%3===0?(clap===F.clapOpen?F.sitClap:F.sit):F.sit;
 }
 if(up<1)return F.rising;
 if(fan.bowed)return F.bowed;
 return fan.tense?(b<.45?F.standTense:b<.65?F.headHands:F.stand):fan.threat?(b<.3?F.standTense:b<.55?F.fists:F.stand):F.stand;
}
const SIZE=[1.335,2.0],BASE=.06;
function create({scene,fans,teams=[],quality,loadTexture}={}){let active=false,disposed=false;const n=fans.length,geometry=new T.PlaneGeometry(1,1),pose=new Float32Array(n*2),motion=new Float32Array(n*3),who=new Float32Array(n*3),skin=new Float32Array(n*3),hair=new Float32Array(n*3),teamIds=new Float32Array(n),club=new Float32Array(n*3),time={value:0},textures=[],info={source:'original-body-rig-atlas-v453',active:false,seats:n,drawCalls:1,triangles:n*2,articulatedNear:false,poses:POSES,views:VIEWS,types:TYPES};
const put=(name,array,size)=>{const at=new T.InstancedBufferAttribute(array,size);at.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,at);return at;};
put('crowdPose104',pose,2);put('crowdMotion104',motion,3);put('crowdWho453',who,3);put('crowdSkin453',skin,3);put('crowdHair453',hair,3);put('crowdTeam104',teamIds,1);put('crowdClub453',club,3);
const kitOf=t=>['solid','stripes','halves','hoops','sash'].indexOf(t?.kit?.style||'solid');
const material=new T.ShaderMaterial({uniforms:{atlas:{value:null},clothMask:{value:null},secondary0:{value:new T.Color(teams[0]?.secondary??0xffffff)},secondary1:{value:new T.Color(teams[1]?.secondary??0xffffff)},kit0:{value:kitOf(teams[0])},kit1:{value:kitOf(teams[1])},time},vertexShader:`attribute vec2 crowdPose104;attribute vec3 crowdMotion104;attribute vec3 crowdWho453;attribute vec3 crowdSkin453;attribute vec3 crowdHair453;attribute vec3 crowdClub453;attribute float crowdTeam104;
varying vec2 vAtlas104;varying vec2 vCell453;varying vec3 vTint104;varying vec3 vSkin453;varying vec3 vHair453;varying vec3 vClub453;varying float vTeam104;varying float vAlt104;varying float vPlain453;varying float vShade453;uniform float time;
void main(){vec3 origin=instanceMatrix[3].xyz;float scale=length(instanceMatrix[0].xyz);vec2 toward=normalize(cameraPosition.xz-origin.xz);vec3 right=vec3(toward.y,0.,-toward.x);vec2 face=normalize(instanceMatrix[2].xz);
float turn=atan(dot(face,right.xz),dot(face,toward)),view=min(${VIEWS-1}.,floor(abs(turn)/${STEP.toFixed(5)}+.5)),flip=turn<0.?1.:0.;
vec3 world=origin+right*position.x*${SIZE[0]}*scale+vec3(0.,((position.y+.5)*${SIZE[1].toFixed(2)}+${BASE})*scale,0.);world+=crowdMotion104;float breathing=sin(time*(.8+mod(origin.x,7.)*.03)+origin.x*1.7+origin.z)*.008;world.xz+=right.xz*breathing*(position.y+.5);world=mix(cameraPosition+vec3(0.,-10000.,0.),world,crowdPose104.y);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
vec2 cell=vec2(mix(uv.x,1.-uv.x,flip),uv.y);vCell453=cell;vAtlas104=vec2((cell.x+crowdPose104.x)/${POSES}.,1.-(crowdWho453.x*${VIEWS}.+view+1.-cell.y)/${VIEWS*TYPES}.);
vTint104=instanceColor;vSkin453=crowdSkin453;vHair453=crowdHair453;vClub453=crowdClub453;vPlain453=crowdWho453.y;vShade453=crowdWho453.z;vTeam104=crowdTeam104;vAlt104=fract(sin(origin.x*12.9898+origin.z*78.233)*43758.5453);}`,
fragmentShader:`float stripeIntegral244(float x){return floor(x)*.5+max(0.,fract(x)-.5);}float stripeFiltered244(float x){float w=max(fwidth(x),.00001);return clamp((stripeIntegral244(x+w*.5)-stripeIntegral244(x-w*.5))/w,0.,1.);}
uniform sampler2D atlas;uniform sampler2D clothMask;uniform vec3 secondary0;uniform vec3 secondary1;uniform float kit0;uniform float kit1;varying float vTeam104;varying float vAlt104;varying float vPlain453;varying float vShade453;varying vec2 vAtlas104;varying vec2 vCell453;varying vec3 vTint104;varying vec3 vSkin453;varying vec3 vHair453;varying vec3 vClub453;
void main(){vec4 p=texture2D(atlas,vAtlas104);if(p.a<.45)discard;vec3 m=texture2D(clothMask,vAtlas104).rgb;float scarf=min(m.r,m.b),cloth=m.r-scarf,hair=m.b-scarf;vec3 second=mix(secondary0,secondary1,vTeam104);float pattern=mix(kit0,kit1,vTeam104);
float stripe=pattern<.5?step(.70,vAlt104):pattern<1.5?stripeFiltered244(vCell453.x*13.):pattern<2.5?step(.5,vCell453.x):pattern<3.5?stripeFiltered244(vCell453.y*9.):1.-smoothstep(.045,.08,abs(vCell453.x-vCell453.y*.42-.24));
vec3 jersey=mix(vTint104,second,stripe*(1.-vPlain453))*1.36;vec3 tint=vec3(max(0.,1.-m.r-m.g-hair))+jersey*cloth+vClub453*1.36*scarf+vSkin453*1.36*m.g+vHair453*1.5*hair;gl_FragColor=vec4(p.rgb*tint*vShade453,1.);
#include <colorspace_fragment>
}`,extensions:{derivatives:true},transparent:false,depthWrite:true,side:T.DoubleSide,toneMapped:false});
const mesh=new T.InstancedMesh(geometry,material,n);mesh.name='human-crowd-impostors-v453';mesh.userData.noBatch=true;mesh.frustumCulled=false;mesh.visible=false;const tone=new T.Color(),grey=new T.Color(0xaaaaaa);
function dress(i){const f=fans[i],shirt=f.colours?.shirt||grey,p=f.person453??=person(f);if(p.coat!=null)tone.set(p.coat);else{tone.copy(shirt);if(p.plain&&!f.steward)tone.multiplyScalar(.80);}mesh.setColorAt(i,tone);club.set([shirt.r,shirt.g,shirt.b],i*3);teamIds[i]=f.team;f.spriteTeam104=f.team;}
for(let i=0;i<n;i++){const f=fans[i];if(f.baseMatrix)mesh.setMatrixAt(i,f.baseMatrix);else{f.root.updateMatrixWorld(true);mesh.setMatrixAt(i,f.root.matrixWorld);}dress(i);const p=f.person453;who.set([p.type,p.plain?1:0,.86+.2*hash(f.slot.id,8)],i*3);tone.set(p.skin);skin.set([tone.r,tone.g,tone.b],i*3);tone.set(p.hair);hair.set([tone.r,tone.g,tone.b],i*3);pose[i*2+1]=1;}
mesh.instanceMatrix.needsUpdate=true;mesh.instanceMatrix.setUsage(T.StaticDrawUsage);scene.add(mesh);
const get=src=>loadTexture?Promise.resolve(loadTexture(src)).catch(()=>null):typeof document==='undefined'?Promise.resolve(null):new Promise(resolve=>{let done=false;const timer=setTimeout(()=>{if(!done){done=true;resolve(null);}},9000);new T.TextureLoader().load(src,t=>{if(done){t.dispose();return;}done=true;clearTimeout(timer);resolve(t);},undefined,()=>{if(done)return;done=true;clearTimeout(timer);resolve(null);});});
const ready=Promise.all(['color','mask'].map(x=>get('assets/crowd/supporters-'+x+'-v453.webp'))).then(([color,mask])=>{if(!color||!mask||disposed){color?.dispose();mask?.dispose();return;}color.colorSpace=T.SRGBColorSpace;mask.colorSpace=T.NoColorSpace;for(const t of [color,mask]){t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;}textures.push(color,mask);material.uniforms.atlas.value=color;material.uniforms.clothMask.value=mask;material.needsUpdate=true;active=true;info.active=true;mesh.visible=true;});
function update(state){if(!active||disposed)return;time.value=state.presentationTime??state.time??0;let changed=false;for(let i=0;i<n;i++){const f=fans[i];pose[i*2]=frame(f,time.value);pose[i*2+1]=f.lodHidden?0:1;motion[i*3]=(f.sway||0)+(f.surgeX||0);motion[i*3+1]=f.hop||0;motion[i*3+2]=f.surgeZ||0;if(f.team!==f.spriteTeam104){dress(i);changed=true;}}const at=geometry.attributes;at.crowdPose104.needsUpdate=true;at.crowdMotion104.needsUpdate=true;if(changed){at.crowdTeam104.needsUpdate=true;at.crowdClub453.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}}
return{get active(){return active;},mesh,info,ready,update,dispose(){if(disposed)return;disposed=true;mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();textures.forEach(t=>t.dispose());}};
}
return{create,frame,person,F};});
