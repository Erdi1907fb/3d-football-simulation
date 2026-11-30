/* V271 Car football 3D scene (three.js r160): scaled glass arena, turf with markings, goals with moving nets,
 * team-kit cars with roof numbers and name tags, boost flames, football-patterned ball, stands with team crowds
 * and broadcast lighting. Pure view: everything it shows comes from Next90CarBall frames. */
(function(){'use strict';
const T=window.THREE;if(!T)return;
const hex=n=>'#'+Number(n>>>0).toString(16).padStart(6,'0').slice(-6);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function turfTexture(A){const px=12,w=Math.round((A.L+2*A.goalD)*px),h=Math.round(A.W*px);return canvasTex(w,h,(g,W,H)=>{const ox=A.goalD*px;g.fillStyle='#2f7d3a';g.fillRect(0,0,W,H);const stripes=14;for(let i=0;i<stripes;i++){g.fillStyle=i%2?'#2c7537':'#348a40';g.fillRect(ox+i*(A.L*px/stripes),0,A.L*px/stripes+1,H);}
 // fine grain
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?255:0},0,.035)`;g.fillRect(Math.random()*W,Math.random()*H,2,2);}
 g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=.22*px;const X=x=>ox+(x+A.L/2)*px,Z=z=>(z+A.W/2)*px;g.strokeRect(X(-A.L/2+.6),Z(-A.W/2+.6),(A.L-1.2)*px,(A.W-1.2)*px);g.beginPath();g.moveTo(X(0),Z(-A.W/2+.6));g.lineTo(X(0),Z(A.W/2-.6));g.stroke();g.beginPath();g.arc(X(0),Z(0),A.W*.15*px,0,7);g.stroke();g.beginPath();g.arc(X(0),Z(0),.5*px,0,7);g.fillStyle='#fff';g.fill();
 for(const s of[-1,1]){const bw=A.goalW*1.9,bd=A.L*.13,gx=s*A.L/2;g.strokeRect(s>0?X(gx-bd):X(gx),Z(-bw/2),bd*px,bw*px);const sw=A.goalW*1.2,sd=A.L*.05;g.strokeRect(s>0?X(gx-sd):X(gx),Z(-sw/2),sd*px,sw*px);g.beginPath();g.arc(X(gx-s*bd),Z(0),A.W*.09*px,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);g.stroke();}
 // goal box floors
 g.fillStyle='#2a6f34';g.fillRect(0,Z(-A.goalW/2),ox,A.goalW*px);g.fillRect(W-ox,Z(-A.goalW/2),ox,A.goalW*px);});}
function ballMesh(r){const geo=new T.SphereGeometry(r,64,40),pos=geo.attributes.position,col=new Float32Array(pos.count*3),phi=(1+Math.sqrt(5))/2,ico=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(v=>new T.Vector3(...v).normalize()),v=new T.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).normalize();let best=-1;for(const c of ico)best=Math.max(best,v.dot(c));const dark=best>.93,seam=best>.905&&best<.915;const c=dark?.09:seam?.55:.96;col[i*3]=c;col[i*3+1]=c;col[i*3+2]=dark?.12:c;}
 geo.setAttribute('color',new T.BufferAttribute(col,3));const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.05}));m.castShadow=true;return m;}
function carMesh(kit,number,name){const g=new T.Group(),prim=new T.Color(hex(kit.shirt)),sec=new T.Color(hex(kit.stripe??kit.secondary??0xffffff));
 // side profile extruded across the width: low wedge nose, cabin, rear deck (length along +x)
 const s=new T.Shape();s.moveTo(-1.65,.18);s.lineTo(1.6,.18);s.quadraticCurveTo(1.72,.2,1.72,.42);s.lineTo(1.55,.62);s.lineTo(.55,.78);s.quadraticCurveTo(.25,1.12,-.25,1.14);s.lineTo(-.85,1.1);s.quadraticCurveTo(-1.25,.98,-1.45,.86);s.lineTo(-1.65,.82);s.lineTo(-1.65,.18);
 const body=new T.ExtrudeGeometry(s,{depth:1.9,bevelEnabled:true,bevelThickness:.08,bevelSize:.07,bevelSegments:3,curveSegments:10});body.translate(0,0,-.95);const paint=new T.MeshStandardMaterial({color:prim,metalness:.12,roughness:.38});const bm=new T.Mesh(body,paint);bm.castShadow=true;g.add(bm);
 // racing stripe (kit secondary) over the roof and bonnet
 const stripe=new T.Mesh(new T.BoxGeometry(3.25,.04,.36),new T.MeshStandardMaterial({color:sec,metalness:.4,roughness:.35}));stripe.position.set(0,.86,0);stripe.scale.set(1,1,1);g.add(stripe);
 const glass=new T.Mesh(new T.BoxGeometry(1.0,.3,1.76),new T.MeshStandardMaterial({color:0x101820,metalness:.9,roughness:.12}));glass.position.set(.05,.98,0);glass.rotation.z=-.12;g.add(glass);
 // roof number + name plate
 const roof=canvasTex(256,256,(c,W,H)=>{c.fillStyle=hex(kit.shirt);c.fillRect(0,0,W,H);c.fillStyle=hex(kit.number??0xffffff);c.font='bold 170px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(number??''),W/2,H/2+8);});const rp=new T.Mesh(new T.PlaneGeometry(.8,.8),new T.MeshStandardMaterial({map:roof,roughness:.5}));rp.rotation.x=-Math.PI/2;rp.rotation.z=-Math.PI/2;rp.position.set(-.45,1.165,0);g.add(rp);
 const spoiler=new T.Mesh(new T.BoxGeometry(.3,.06,2.0),new T.MeshStandardMaterial({color:sec,metalness:.5,roughness:.3}));spoiler.position.set(-1.55,1.08,0);g.add(spoiler);for(const z of[-.8,.8]){const st=new T.Mesh(new T.BoxGeometry(.08,.2,.08),paint);st.position.set(-1.5,.97,z);g.add(st);}
 const lights=new T.MeshStandardMaterial({color:0xfff6d8,emissive:0xfff2c0,emissiveIntensity:1.4});for(const z of[-.7,.7]){const l=new T.Mesh(new T.BoxGeometry(.05,.1,.32),lights);l.position.set(1.72,.45,z);g.add(l);}
 const tail=new T.MeshStandardMaterial({color:0xff2a2a,emissive:0xff1a1a,emissiveIntensity:1.2});for(const z of[-.72,.72]){const l=new T.Mesh(new T.BoxGeometry(.05,.1,.3),tail);l.position.set(-1.7,.7,z);g.add(l);}
 // wheels
 const tyre=new T.MeshStandardMaterial({color:0x141414,roughness:.85}),rim=new T.MeshStandardMaterial({color:0xd8dde2,metalness:.9,roughness:.25}),wheels=[];for(const [x,z] of[[1.1,-.98],[1.1,.98],[-1.05,-.98],[-1.05,.98]]){const w=new T.Group(),t=new T.Mesh(new T.CylinderGeometry(.42,.42,.34,24),tyre),r=new T.Mesh(new T.CylinderGeometry(.26,.26,.36,6),rim);t.rotation.x=Math.PI/2;r.rotation.x=Math.PI/2;w.add(t,r);w.position.set(x,.42,z);t.castShadow=true;g.add(w);wheels.push(w);}
 // boost flame
 const flame=new T.Mesh(new T.ConeGeometry(.32,1.6,16,1,true),new T.MeshBasicMaterial({color:0xffa53a,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));flame.rotation.z=Math.PI/2;flame.position.set(-2.4,.6,0);g.add(flame);const core=new T.Mesh(new T.ConeGeometry(.16,1.0,12,1,true),new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}));core.rotation.z=Math.PI/2;core.position.set(-2.15,.6,0);g.add(core);
 // floating name tag
 const tag=canvasTex(512,128,(c,W,H)=>{c.fillStyle='rgba(6,18,29,.82)';c.beginPath();c.roundRect(4,24,W-8,H-40,22);c.fill();c.fillStyle=hex(kit.shirt);c.fillRect(4,24,14,H-40);c.fillStyle='#fff';c.font='bold 52px Arial';c.textAlign='center';c.textBaseline='middle';const label=(number!=null?number+' · ':'')+String(name||'');c.fillText(label,W/2+6,H/2+4,W-50);});const sp=new T.Sprite(new T.SpriteMaterial({map:tag,depthTest:false,transparent:true,sizeAttenuation:false}));sp.scale.set(.2,.05,1);sp.position.set(0,2.6,0);/* V271: constant on-screen size, never fills the frame */sp.renderOrder=10;g.add(sp);
 g.userData={wheels,flame,core,tag:sp,paint};return g;}
function goalMesh(A,sign,kit){const g=new T.Group(),gw=A.goalW,gh=A.goalH,gd=A.goalD,frame=new T.MeshStandardMaterial({color:0xf4f6f8,metalness:.3,roughness:.35}),accent=new T.MeshStandardMaterial({color:hex(kit.shirt),emissive:hex(kit.shirt),emissiveIntensity:.55});
 const post=(x1,y1,z1,x2,y2,z2,r,m)=>{const a=new T.Vector3(x1,y1,z1),b=new T.Vector3(x2,y2,z2),l=a.distanceTo(b),c=new T.Mesh(new T.CylinderGeometry(r,r,l,16),m);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());c.castShadow=true;g.add(c);};
 const x0=sign*A.L/2,x1=sign*(A.L/2+gd);post(x0,0,-gw/2,x0,gh,-gw/2,A.postR,frame);post(x0,0,gw/2,x0,gh,gw/2,A.postR,frame);post(x0,gh,-gw/2,x0,gh,gw/2,A.postR,frame);
 for(const z of[-gw/2,gw/2]){post(x1,0,z,x1,gh,z,.09,frame);post(x0,gh,z,x1,gh,z,.08,frame);}post(x1,gh,-gw/2,x1,gh,gw/2,.08,frame);
 // glowing team trim on the goal mouth
 const trim=new T.Mesh(new T.BoxGeometry(.12,.12,gw+.5),accent);trim.position.set(x0,gh+.35,0);g.add(trim);
 // nets: back, sides and roof as deformable line grids
 const nets=[];const net=(corner,u,v,nu,nv)=>{const pts=[],geo=new T.BufferGeometry(),idx=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){pts.push(corner.x+u.x*i/nu+v.x*j/nv,corner.y+u.y*i/nu+v.y*j/nv,corner.z+u.z*i/nu+v.z*j/nv);}for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const k=i*(nv+1)+j;if(i<nu)idx.push(k,k+nv+1);if(j<nv)idx.push(k,k+1);}geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);const base=Float32Array.from(pts),m=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xe9edf0,transparent:true,opacity:.55}));g.add(m);nets.push({mesh:m,base});};
 const cell=.35;net({x:x1,y:0,z:-gw/2},{x:0,y:0,z:gw},{x:0,y:gh,z:0},Math.round(gw/cell),Math.round(gh/cell));for(const z of[-gw/2,gw/2])net({x:x0,y:0,z},{x:x1-x0,y:0,z:0},{x:0,y:gh,z:0},Math.round(gd/cell),Math.round(gh/cell));net({x:x0,y:gh,z:-gw/2},{x:x1-x0,y:0,z:0},{x:0,y:0,z:gw},Math.round(gd/cell),Math.round(gw/cell));
 // goal box floor glow
 const pad=new T.Mesh(new T.PlaneGeometry(gd,gw),new T.MeshBasicMaterial({color:hex(kit.shirt),transparent:true,opacity:.16}));pad.rotation.x=-Math.PI/2;pad.position.set((x0+x1)/2,.02,0);g.add(pad);
 g.userData={nets,sign,trim};return g;}
function wallMeshes(A,kits){const g=new T.Group(),hx=A.L/2,hz=A.W/2,cr=A.corner,pts=[];
 // rounded-rectangle outline (counter-clockwise), sampled
 const arc=(cx,cz,a0,a1)=>{for(let i=0;i<=8;i++){const a=a0+(a1-a0)*i/8;pts.push([cx+Math.cos(a)*cr,cz+Math.sin(a)*cr]);}};arc(hx-cr,hz-cr,0,Math.PI/2);arc(-hx+cr,hz-cr,Math.PI/2,Math.PI);arc(-hx+cr,-hz+cr,Math.PI,Math.PI*1.5);arc(hx-cr,-hz+cr,Math.PI*1.5,Math.PI*2);
 // insert goal mouth breakpoints on the two end walls
 const glass=new T.MeshPhysicalMaterial({color:0xbfe6ff,transparent:true,opacity:.09,roughness:.05,metalness:0,side:T.DoubleSide,depthWrite:false}),rim=new T.LineBasicMaterial({color:0xd9f1ff,transparent:true,opacity:.55}),board=new T.MeshStandardMaterial({color:0x0b1a26,roughness:.6,metalness:.2}),led=canvasTex(1024,64,(c,W,H)=>{c.fillStyle='#071521';c.fillRect(0,0,W,H);c.font='bold 40px Arial';c.textBaseline='middle';for(let x=0;x<W;x+=340){c.fillStyle='#e9f6ff';c.fillText('next90sim',x+20,H/2);c.fillStyle='#ff3b52';c.fillText('●',x+230,H/2);}});led.wrapS=T.RepeatWrapping;
 const segs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];// split end-wall segments at the goal posts
  if(Math.abs(Math.abs(a[0])-hx)<.01&&Math.abs(Math.abs(b[0])-hx)<.01&&Math.sign(a[1])!==Math.sign(b[1])){const s=Math.sign(b[1]-a[1]);segs.push([a,[a[0],-s*A.goalW/2]]);segs.push([[a[0],-s*A.goalW/2],[a[0],s*A.goalW/2],true]);segs.push([[a[0],s*A.goalW/2],b]);}else segs.push([a,b]);}
 const rimPts=[];for(const [a,b,mouth] of segs){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)continue;const y0=mouth?A.goalH:0,h=A.H-y0,pane=new T.Mesh(new T.PlaneGeometry(l,h),glass);pane.position.set((a[0]+b[0])/2,y0+h/2,(a[1]+b[1])/2);pane.rotation.y=-Math.atan2(dz,dx);g.add(pane);
  if(!mouth){const bb=new T.Mesh(new T.PlaneGeometry(l,1.1),new T.MeshStandardMaterial({map:led.clone(),emissive:0xffffff,emissiveMap:led,emissiveIntensity:.35,side:T.DoubleSide}));bb.material.map.repeat.set(Math.max(1,l/9),1);bb.material.emissiveMap=bb.material.map;bb.position.set((a[0]+b[0])/2,.55,(a[1]+b[1])/2);bb.rotation.y=-Math.atan2(dz,dx);g.add(bb);}
  rimPts.push(a[0],A.H,a[1],b[0],A.H,b[1],a[0],y0,a[1],a[0],A.H,a[1]);}
 const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(rimPts,3));g.add(new T.LineSegments(rg,rim));return g;}
function stands(A,kits,crowdMode){const g=new T.Group(),rows=8,step=.75,rise=.6,hx=A.L/2+A.goalD+3,hz=A.W/2+3,concrete=new T.MeshStandardMaterial({color:0x2a3138,roughness:.95});
 const fans=[];const tier=(x0,z0,x1,z1,nx,nz,team)=>{for(let r=0;r<rows;r++){const off=r*step,y=r*rise;const slab=new T.Mesh(new T.BoxGeometry(Math.abs(x1-x0)+Math.abs(nz)*0+.1+(nz?0:step),rise,Math.abs(z1-z0)+(nx?0:step)),concrete);slab.position.set((x0+x1)/2+nx*off,y+rise/2-.3,(z0+z1)/2+nz*off);slab.receiveShadow=true;g.add(slab);
   const len=Math.hypot(x1-x0,z1-z0),count=Math.floor(len/.62);for(let i=0;i<count;i++){const u=(i+.5)/count;fans.push({x:lerp(x0,x1,u)+nx*off+(Math.random()-.5)*.12,y:y+.2,z:lerp(z0,z1,u)+nz*off+(Math.random()-.5)*.12,team:typeof team==='function'?team(u):team,phase:Math.random()*6.28});}}};
 const lerp=(a,b,t)=>a+(b-a)*t,side=u=>crowdMode==='home'?0:crowdMode==='away'?1:(u<.5?0:1);
 tier(-hx+4,-hz,hx-4,-hz,0,-1,u=>side(u));tier(-hx+4,hz,hx-4,hz,0,1,u=>side(1-u));tier(-hx,-hz+3,-hx,hz-3,-1,0,crowdMode==='away'?1:0);tier(hx,-hz+3,hx,hz-3,1,0,crowdMode==='home'?0:1);
 const body=new T.CapsuleGeometry(.2,.5,3,6),mat=new T.MeshStandardMaterial({roughness:.8}),inst=new T.InstancedMesh(body,mat,fans.length),m=new T.Matrix4(),c=new T.Color();fans.forEach((f,i)=>{m.makeTranslation(f.x,f.y+.45,f.z);inst.setMatrixAt(i,m);const k=kits[f.team],r=Math.random();c.set(hex(r<.55?k.shirt:r<.85?(k.stripe??k.secondary??0xffffff):0x30343a));inst.setColorAt(i,c);});inst.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(inst);g.userData={fans,inst};return g;}
function create(canvas,contest,opts){const A=contest.arena,kits=opts.kits,renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x0a1521);scene.fog=new T.Fog(0x0a1521,A.L*1.1,A.L*2.6);
 scene.add(new T.HemisphereLight(0xdff0ff,0x2a3a2c,1.25));const sun=new T.DirectionalLight(0xffffff,2.6);sun.position.set(-A.L*.3,A.L*.9,A.W*.45);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-A.L*.62;sc.right=A.L*.62;sc.top=A.W*.7;sc.bottom=-A.W*.7;sc.far=A.L*2.2;sun.shadow.bias=-.0004;scene.add(sun);
 for(const [x,z] of[[-1,-1],[-1,1],[1,-1],[1,1]]){const s=new T.SpotLight(0xf3f7ff,260,A.L*2,.55,.6,1.4);s.position.set(x*(A.L/2+10),A.H+16,z*(A.W/2+9));s.target.position.set(x*A.L*.15,0,z*A.W*.1);scene.add(s,s.target);}
 const floor=new T.Mesh(new T.PlaneGeometry(A.L+2*A.goalD,A.W),new T.MeshStandardMaterial({map:turfTexture(A),roughness:.92}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const apron=new T.Mesh(new T.PlaneGeometry(A.L*3,A.W*3),new T.MeshStandardMaterial({color:0x1a2128,roughness:1}));apron.rotation.x=-Math.PI/2;apron.position.y=-.02;scene.add(apron);
 scene.add(wallMeshes(A,kits));const crowd=stands(A,kits,opts.crowd||'equal');scene.add(crowd);
 const goals=[goalMesh(A,-1,kits[0]),goalMesh(A,1,kits[1])];goals.forEach(g=>scene.add(g));
 // boost pads
 const padMeshes=contest.pads.map(p=>{const m=new T.Mesh(new T.CylinderGeometry(p.big?1.1:.55,p.big?1.25:.65,.08,24),new T.MeshStandardMaterial({color:0xffb23a,emissive:0xff9a1a,emissiveIntensity:p.big?1.6:1.1}));m.position.set(p.x,.04,p.z);scene.add(m);return m;});
 const ball=ballMesh(A.ballR);scene.add(ball);const ballShadow=new T.Mesh(new T.CircleGeometry(A.ballR*1.05,32),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;scene.add(ballShadow);
 const cars=contest.cars.map(c=>{const kit=kits[c.team],m=carMesh(kit,c.player?.number,c.player?.name);scene.add(m);return m;});
 const camera=new T.PerspectiveCamera(50,canvas.width/canvas.height,.1,A.L*4);
 // ball spin orientation, integrated once along the whole timeline (deterministic for preview and export)
 const spins=[];{const q=new T.Quaternion(),axis=new T.Vector3(),dq=new T.Quaternion();let prev=contest.frameAt(0).ball;for(let t=0;t<=contest.duration+1e-6;t+=1/60){const b=contest.frameAt(t).ball,dx=b.x-prev.x,dz=b.z-prev.z,d=Math.hypot(dx,dz);if(d>1e-5&&d<5){axis.set(dz,0,-dx).normalize();dq.setFromAxisAngle(axis,d/A.ballR);q.premultiply(dq);}spins.push(q.clone());prev=b;}}
 function setSize(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function update(f,cam,celebrate){const b=f.ball;ball.position.set(b.x,b.y,b.z);const si=Math.min(spins.length-1,Math.max(0,Math.round(f.time*60)));ball.quaternion.copy(spins[si]);ballShadow.position.set(b.x,.03,b.z);const h=Math.max(0,b.y-A.ballR);ballShadow.scale.setScalar(1+h*.08);ballShadow.material.opacity=.38/(1+h*.25);
  f.cars.forEach((c,i)=>{const m=cars[i];m.position.set(c.x,c.y,c.z);m.rotation.set(0,0,0);m.rotation.order='YXZ';m.rotation.y=-c.yaw;m.rotation.z=c.pitch;if(c.flip>0){/* dodge: one front flip around the horizontal axis across the dodge direction */const a=c.flip*Math.PI*2,dx=Math.cos(c.flipDir),dz=Math.sin(c.flipDir);m.rotateOnWorldAxis(new T.Vector3(dz,0,-dx),-a);m.position.y+=Math.sin(c.flip*Math.PI)*.6;}
   const u=m.userData;for(const w of u.wheels)w.rotation.z=-c.wheel;const fl=c.boosting?1:0;u.flame.visible=u.core.visible=!!fl;if(fl){const flick=.85+.3*Math.sin(f.time*61+i);u.flame.scale.set(1,flick,1);u.core.scale.set(1,flick*1.1,1);}});
  for(const g of goals){for(const n of g.userData.nets){const p=n.mesh.geometry.attributes.position,base=n.base;for(let k=0;k<p.count;k++){const x=base[k*3],y=base[k*3+1],z=base[k*3+2],d=Math.hypot(x-b.x,y-b.y,z-b.z),push=d<A.ballR*2.6?(1-d/(A.ballR*2.6))*.8:0;const sx=g.userData.sign;p.setXYZ(k,x+sx*push*.9,y+(push*.15),z+(z-b.z)*push*.2);}p.needsUpdate=true;}}
  contest.pads.forEach((p,i)=>{padMeshes[i].material.emissiveIntensity=(p.big?1.6:1.1)*(.75+.25*Math.sin(f.time*3+i));});
  const fans=crowd.userData.fans,inst=crowd.userData.inst,m4=new T.Matrix4();for(let i=0;i<fans.length;i++){const fan=fans[i],cheer=celebrate&&celebrate.team===fan.team?Math.abs(Math.sin(celebrate.age*9+fan.phase))*.55:Math.max(0,Math.sin(f.time*1.6+fan.phase))*.04;m4.makeTranslation(fan.x,fan.y+.45+cheer,fan.z);inst.setMatrixAt(i,m4);}inst.instanceMatrix.needsUpdate=true;
  camera.position.set(...cam.position);camera.fov=cam.fov;camera.updateProjectionMatrix();camera.lookAt(...cam.aim);}
 function render(){renderer.render(scene,camera);}
 function dispose(){renderer.dispose();scene.traverse(o=>{o.geometry?.dispose?.();const m=o.material;if(m){(Array.isArray(m)?m:[m]).forEach(x=>{x.map?.dispose?.();x.dispose?.();});}});}
 return{renderer,scene,camera,setSize,update,render,dispose,canvas};}
window.Next90CarBallScene={create};
})();
