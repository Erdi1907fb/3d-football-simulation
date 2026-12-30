/* Next90 V453 faces that take part. One small set of moves for every kind of head on the pitch (scanned, portrait, drawn): the jaw opens, the
 * corners of the mouth rise or drop, the brows pull together or up. The face itself stays the player's own: nothing is repainted except the
 * inside of an open mouth. All lengths are metres in the frame of the head (y up, z out of the face). */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90FaceMood=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ramp=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
/* the heads of the full body and the portraits laid on them share these places */
const BODY={y:-.0012,z:.1308,half:.029,fold:1,chin:-.046,brow:.079};
const VERTEX=`uniform vec4 uMood;uniform vec4 uMouth;uniform vec2 uChin;varying vec3 vMood;vec3 moodMoved=vec3(0.);
vec3 moodShift(vec3 p){float front=smoothstep(uMouth.y-.055,uMouth.y-.022,p.z);if(front<=0.)return vec3(0.);float ax=abs(p.x),sx=sign(p.x),w=uMouth.z,dy=uMouth.x-p.y;vec3 d=vec3(0.);
 float bow=sqrt(max(0.,1.-min(1.,ax*ax/(w*w)))),deep=smoothstep(0.,.018,dy),jaw=step(.0001,dy)*mix(bow,1.-smoothstep(.030,.056,ax),deep)*(1.-smoothstep(uMouth.x-uChin.x+.004,uMouth.x-uChin.x+.040,dy));
 d.y-=uMood.x*.0165*jaw*front;d.z-=uMood.x*.0045*jaw*deep*front;d.x-=sx*uMood.x*.0022*exp(-pow((ax-w)/.013,2.)-pow(dy/.013,2.));
 float corner=exp(-pow((ax-w)/.0125,2.)-pow(dy/.0125,2.))*front,cheek=exp(-pow((ax-.036)/.016,2.)-pow((p.y-uMouth.x-.024)/.016,2.))*front;
 d.y+=uMood.y*(.0062*corner+.0024*cheek);d.x+=sx*max(uMood.y,0.)*.0036*corner;d.z+=max(uMood.y,0.)*(.0026*cheek-.0010*corner);
 float brow=exp(-pow((p.y-uChin.y)/.011,2.))*front,inner=1.-smoothstep(.010,.044,ax);d.y+=(uMood.z*.0050*inner+uMood.w*.0044)*brow;d.x-=sx*max(-uMood.z,0.)*.0022*inner*brow;return d;}
`;
/* the open mouth: dark inside, the upper teeth in the light at the top */
const FRAGMENT=`{float moodW=uMouth.z,moodX=min(1.,abs(vMood.x)/moodW),moodGap=uMood.x*.0165*sqrt(max(0.,1.-moodX*moodX)),moodY=uMouth.x-vMood.y,moodIn=smoothstep(-.0004,.0009,moodY)*(1.-smoothstep(moodGap-.0012,moodGap+.0003,moodY))*smoothstep(uMouth.y-.05,uMouth.y-.03,vMood.z)*smoothstep(.0008,.0030,moodGap);
/* the shared body has lips that fold inwards: what lies behind their front edge is mouth too */moodIn=max(moodIn,uMouth.w*smoothstep(.0042,.0060,uMouth.y-19.*vMood.x*vMood.x-vMood.z)*smoothstep(-.0060,-.0045,moodY)*(1.-smoothstep(moodGap+.0002,moodGap+.0014,moodY))*(1.-smoothstep(.86,1.,moodX))*smoothstep(.0008,.0030,moodGap));
float moodTeeth=(1.-smoothstep(.0040,.0052,moodY))*(1.-smoothstep(.70,.88,moodX))*smoothstep(.0030,.0070,moodGap);vec3 moodMouth=mix(mix(vec3(.050,.014,.013),vec3(.060,.022,.020),uMouth.w),vec3(.46,.43,.38),moodTeeth*.9);diffuseColor.rgb=mix(diffuseColor.rgb,moodMouth,moodIn);moodInside=moodIn;moodPaint=moodMouth;}
`;
function uniforms(place=BODY){return{uMood:{value:{x:0,y:0,z:0,w:0,isVector4:true}},uMouth:{value:{x:place.y,y:place.z,z:place.half,w:place.fold||0}},uChin:{value:{x:place.chin,y:place.brow}}};}
/* toHead: a rigid matrix from the vertex frame to the head, or null when the vertices are already there */
function wear(m,u,toHead=null){if(!m||m.userData.mood453)return m;m.userData.mood453=u;const old=m.onBeforeCompile,key=m.customProgramCacheKey;m.onBeforeCompile=function(sh,r){old?.call(this,sh,r);Object.assign(sh.uniforms,u);if(toHead)sh.uniforms.uMoodHead=toHead;
  const move=toHead?'{vec3 moodAt=(uMoodHead*vec4(position,1.)).xyz,moodBy=moodShift(moodAt);vMood=moodAt+moodBy;moodMoved=transpose(mat3(uMoodHead))*moodBy;transformed+=moodMoved;}':'{vec3 moodBy=moodShift(position);vMood=position+moodBy;transformed+=moodBy;}';
  sh.vertexShader=(toHead?'uniform mat4 uMoodHead;\n':'')+VERTEX+sh.vertexShader;const hook=toHead&&sh.vertexShader.includes('#include <morphtarget_vertex>')?'#include <morphtarget_vertex>':'#include <begin_vertex>';sh.vertexShader=sh.vertexShader.replace(hook,hook+'\n'+move);
  sh.fragmentShader='uniform vec4 uMood;uniform vec4 uMouth;varying vec3 vMood;float moodInside=0.;vec3 moodPaint=vec3(0.);\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+FRAGMENT).replace('#include <opaque_fragment>',/* evenly lit: the lips it is painted on point up and down */'outgoingLight=mix(outgoingLight,moodPaint*clamp(dot(outgoingLight,vec3(.3333))/max(.02,dot(diffuseColor.rgb,vec3(.3333))),.55,.95),moodInside);\n#include <opaque_fragment>');};
 m.customProgramCacheKey=function(){return(key?key.call(this):'')+'|mood453'+(toHead?'b':'h');};m.needsUpdate=true;return m;}
/* what one sees between the lips of the shared body: a dark hollow right behind them, so that no strip of the far side shows through */
let hollow=null;function mouth(T){if(!hollow){const W=16,Y=[.006,-.0040,-.0052,-.024],H=Y.length-1,P=[],C=[],I=[];for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){const x=(i/W*2-1)*BODY.half,white=(j<2?1:0)*(1-ramp(.70,.88,Math.abs(x)/BODY.half))*.9;P.push(x,BODY.y+Y[j],BODY.z-.0175-15*x*x);for(const[d,l]of[[.060,.46],[.022,.43],[.020,.38]])C.push((d+(l-d)*white)*.72);}for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i;I.push(a,a+W+1,a+1,a+1,a+W+1,a+W+2);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();hollow={g,m:new T.MeshBasicMaterial({vertexColors:true})};}
 const o=new T.Mesh(hollow.g,hollow.m);o.name='open-mouth';o.frustumCulled=false;o.visible=false;o.userData.noBatch=true;return o;}
/* where the lips of a scanned head meet: the notch on the middle line between the nose and the chin */
const known=new WeakMap();
function find(geometry,eyeY=.008,also=null){if(known.has(geometry))return known.get(geometry);let out=null;const N=190,LO=-.14,ST=.001,Z=new Float32Array(N).fill(-9),at=.0003;
 /* V454: a face may come in several pieces (chin, lips and brow apart): the outline is read over all of them */
 for(const piece of also||[geometry]){const p=piece.attributes.position,ix=piece.index;if(p&&ix)for(let t=0;t<ix.count;t+=3){const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2),xa=p.getX(a)-at,xb=p.getX(b)-at,xc=p.getX(c)-at;if(xa>0&&xb>0&&xc>0||xa<0&&xb<0&&xc<0)continue;const Q=[];for(const[i,j,u,v]of[[a,b,xa,xb],[b,c,xb,xc],[c,a,xc,xa]])if(u>0!==v>0){const k=u/(u-v);Q.push([p.getY(i)+(p.getY(j)-p.getY(i))*k,p.getZ(i)+(p.getZ(j)-p.getZ(i))*k]);}if(Q.length<2)continue;const[q,r]=Q[0][0]<Q[1][0]?Q:[Q[1],Q[0]];for(let k=Math.max(0,Math.ceil((q[0]-LO)/ST));k<=Math.min(N-1,Math.floor((r[0]-LO)/ST));k++){const y=LO+k*ST,z=r[0]-q[0]<1e-6?q[1]:q[1]+(r[1]-q[1])*(y-q[0])/(r[0]-q[0]);if(z>Z[k])Z[k]=z;}}}
 let nose=-1;for(let k=0;k<N;k++)if(LO+k*ST<eyeY+.01&&Z[k]>.05&&(nose<0||Z[k]>Z[nose]))nose=k;
 if(nose>50){let best=null;for(let k=nose-18;k>nose-52&&k>12;k--){const l=Math.max(...Z.subarray(k+1,k+11)),r=Math.max(...Z.subarray(k-10,k)),d=Math.min(l,r)-Z[k];const below=eyeY-LO-k*ST;if(below>.050&&below<.082&&Z[k]>.03&&d>.0012&&Z[k]<=Z[k-1]&&Z[k]<=Z[k+1]&&(!best||d>best.d*1.6))best={k,d,z:Math.max(l,r)};}
  if(best){const y=LO+best.k*ST;out={y,z:best.z,half:.024,chin:y-.044,brow:eyeY+.021};}}
 known.set(geometry,out);return out;}
/* what he feels at this moment: {open, smile, knit (brows together -, inner ends up +), lift} */
function mood(p,s){const t=s.time??s.physicsTime??0,seed=(p.id*37%11)/11,talk=.5+.5*Math.sin(t*9.2+seed*17),shout=.5+.5*Math.sin(t*5.1+seed*23),v=p.speed||0;
 if(p.fall)return[.42,-.5,.7,.2];if(p.tackle||p.stumble||p.jolt&&p.jolt.age<.5)return[.30,-.45,-.8,0];
 if(p.celebrate||p.endReaction==='win'){const k=p.goalScorer?1:.55+.45*seed;return[(.30+.62*shout)*k,.85,.15,.5*k];}
 if(p.after)return p.after.kind==='clap'?[.10,.35,0,.2]:p.after.kind==='fist'?[.85,.1,-1,0]:[.35+.6*talk,-.2,-.8,.1];
 if(p.disappointed||p.missed||p.endReaction&&!['walkOff','draw'].includes(p.endReaction))return[p.missed?.38*ramp(0,.5,seed+.5):.10,-.95,.9,.15];
 if(p.keeper&&(p.dive>.1||p.saveReach>.2))return[.34,-.3,-.7,.1];
 if(p.kicking)return[.12,-.35,-.75,0];if(p.askPass||p.organize)return[.35+.55*talk,0,-.35,.35];
 const effort=ramp(4.2,7,v),late=ramp(55,92,Number(s.minute)||0);return[.10+.20*effort*(.6+.4*shout)+.12*late,-.10-.12*effort,-.30*effort-.12,0];}
/* eased with the clock of the picture, so that nothing snaps when one moment gives way to the next */
function drive(a,p,s){const list=a.headMoods453?.length?a.headMoods453:a.moods453;if(!list?.length||a.official)return;const t=s.presentationTime??s.time??0,to=mood(p,s),m=a.root.userData,was=m.mood453,dt=was&&was.who===p.playerId?t-was.t:9,k=dt>=0&&dt<.5?1-Math.exp(-dt*11):1,now=was&&k<1?was.now.map((q,i)=>q+(to[i]-q)*k):to;m.mood453={who:p.playerId,t,now};/* scanned lips rest closed: the slight gap of a calm face bent the mouths whose line is curved */const rest=list===a.headMoods453?1-ramp(.12,.30,now[0]):0;for(const u of list){const o=u.uMood.value;o.x=now[0]*(1-.85*rest);o.y=now[1];o.z=now[2];o.w=now[3];}if(a.mouth453)a.mouth453.visible=list===a.moods453&&!a.realHead&&now[0]>.03&&a.fullBody?.mesh.visible!==false;}
return{BODY,uniforms,wear,mouth,find,mood,drive};});
