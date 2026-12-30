/* V448 what the ground itself shows: giant screens (crests, score, the league's mark between the figures) and the card displays of the
   supporters before the kick-off. Everything follows from the state of the film, so preview, seeking and the MP4 are identical. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./vendor/three.min.js'),require('./broadcast.js'),require('./match.js'));else root.Next90StadiumShow=factory(root.THREE,root.SekmeBroadcast,root.SekmeMatch);})(typeof globalThis!=='undefined'?globalThis:this,function(T,B,M){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},hex=n=>'#'+(n??0x668392).toString(16).padStart(6,'0');
const parts=n=>[n>>16&255,n>>8&255,n&255],lum=n=>{const[r,g,b]=parts(n);return(.299*r+.587*g+.114*b)/255;},far=(a,b)=>{const p=parts(a),q=parts(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);};
const mixed=(a,b,k)=>{const p=parts(a),q=parts(b);return p.map((v,i)=>Math.round(v+(q[i]-v)*k)).reduce((s,v)=>s*256+v,0);};
const draw=(c,im,x,y,n)=>{const w=im?.naturalWidth||im?.width,h=im?.naturalHeight||im?.height;if(!w||!h)return false;const k=n/Math.max(w,h);c.drawImage(im,x-w*k/2,y-h*k/2,w*k,h*k);return true;};
/* under the edge of the roof: the two far corners and behind both goals, always turned to the centre spot */
const W=15,H=8.1,SCREENS=[{x:-62.5,y:18.2,z:-43.5},{x:62.5,y:18.2,z:-43.5},{x:-70.5,y:18.2,z:6},{x:70.5,y:18.2,z:6}];
const PX=1600,PY=864,GOAL=6;
/* what stands on the screen; two equal keys are the same picture */
function board(state,lang){const goals=(state.events||[]).filter(e=>e.type==='goal'),goal=goals.at(-1),now=state.presentationTime??state.time??0,age=goal?now-(goal.videoAt??goal.at):Infinity,fresh=goal&&age>=0&&(age<GOAL||state.celebration?.team===goal.team)&&!state.review&&['goal','celebration','replay','playing'].includes(state.phase);
 const minute=state.phase==='halftime'||state.endSequence?.kind==='half'?(lang==='en'?'HALF-TIME':'DEVRE ARASI'):state.phase==='finished'||state.endSequence?.kind==='full'?(lang==='en'?'FULL-TIME':'MAÇ SONU'):state.pregame||['intro','lineup','opening','kickoff'].includes(state.phase)?'':state.clockLabel?String(state.clockLabel).replace(/:\d\d$/,"'"):Number.isFinite(+state.minute)&&state.minute!=null?(n=>n>90?'90+'+(n-90):n)(Math.floor(+state.minute))+"'":''/* V450 whole minutes: the running clock printed 67.23193232847539 */;
 return{score:(state.score||[0,0]).slice(0,2),minute,goal:fresh?{team:goal.team,name:goal.playerName||'',own:!!goal.ownGoal}:null,lang};}
function paint(c,b,teams,fixture,images){const t=B.themeFor?.(fixture)||null,light=!!t&&(t.lightPanel||t.key==='en.1'),dark=t?.dark||'#10202b',accent=t?.accent||'#e6b54a',ink=light?'#17191c':'#ffffff',name=M.competitionName?.(fixture,b.lang)||'';
 c.save();c.textBaseline='middle';c.textAlign='center';const g=c.createLinearGradient(0,0,0,PY);if(light){g.addColorStop(0,'#ffffff');g.addColorStop(1,'#eceff2');}else{g.addColorStop(0,dark);g.addColorStop(1,'#05080c');}c.fillStyle=g;c.fillRect(0,0,PX,PY);
 const fit=(s,x,y,size,max,color,weight=800)=>{c.fillStyle=color;do{c.font=`${weight} ${size}px Arial, sans-serif`;size-=3;}while(c.measureText(s).width>max&&size>26);c.fillText(s,x,y,max);};
 /* the colour of each side runs down its edge */for(const k of[0,1]){c.fillStyle=hex(teams[k].primary);c.fillRect(k?PX-30:0,0,30,PY);c.fillStyle=hex(teams[k].secondary);c.fillRect(k?PX-40:30,0,10,PY);}
 const top=128;if(b.goal){const p=teams[b.goal.team].primary,on=lum(p)>.62?'#111417':'#ffffff';c.fillStyle=hex(p);c.fillRect(0,0,PX,top+18);c.fillStyle=hex(teams[b.goal.team].secondary);c.fillRect(0,top+18,PX,10);fit(b.lang==='en'?'GOAL!':'GOL!',PX/2,(top+22)/2,122,900,on,900);}
 else{c.fillStyle=light?dark:accent;c.fillRect(0,0,PX,top);c.fillStyle=light?accent:'#ffffff';c.fillRect(0,top,PX,8);const n=parseInt((light?dark:accent).slice(1),16);fit(name,PX/2,top/2+4,80,PX-160,lum(n)>.62?'#111417':'#ffffff');}
 /* crest | figure | mark of the league | figure | crest */const line=b.goal?b.goal.name&&b.goal.name+(b.goal.own?b.lang==='en'?' (OG)':' (K.K.)':''):b.minute,cy=line?398:446,cx=[262,PX-262],sx=[590,PX-590];
 const label=k=>teams[k].shortName||teams[k].name;let size=82;for(;size>46;size-=2){c.font=`800 ${size}px Arial, sans-serif`;if([0,1].every(k=>c.measureText(label(k)).width<=440))break;}/* both names in one size */
 for(const k of[0,1]){if(!light||b.goal?.team===k){c.save();c.beginPath();c.arc(cx[k],cy,186,0,Math.PI*2);c.fillStyle=light?hex(teams[k].primary)+'33':'#ffffff1f';c.fill();c.restore();}draw(c,images[k],cx[k],cy,312);
  c.fillStyle=light?dark:'#ffffff';c.beginPath();if(c.roundRect)c.roundRect(sx[k]-112,cy-140,224,280,30);else c.rect(sx[k]-112,cy-140,224,280);c.fill();c.fillStyle=accent;c.fillRect(sx[k]-82,cy+116,164,8);fit(String(b.score[k]),sx[k],cy+4,232,200,light?'#ffffff':'#0c1116',900);
  fit(label(k),cx[k]+(k?-22:22),cy+246,size,440,ink);}
 const mark=images[light?'competitionIconDark':'competitionIconLight']||images.competition;if(!draw(c,mark,PX/2,cy,172)){c.fillStyle=ink;c.fillRect(PX/2-34,cy-9,68,18);}
 if(line){c.fillStyle=light?dark:'#ffffff1c';c.fillRect(40,PY-122,PX-80,122);fit(line,PX/2,PY-58,82,PX-200,b.goal?'#ffffff':light?accent:'#ffffff',800);}
 c.restore();}
/* ---- card displays: seen from the pitch, u runs left to right, v from the bottom row to the top row */
const STANDS=[{id:'long',length:78,from:[-41.9,3.95],to:[-57.1,11.75],cols:156,rows:34},{id:'end',length:52,from:[61.9,3.95],to:[79.0,11.75],cols:104,rows:36}];
function shades(teams,host){const pick=t=>{let a=t.primary,b=t.secondary;if(far(a,b)<90)b=lum(a)>.55?mixed(a,0x000000,.72):0xffffff;return[a,b];};return host==null?[pick(teams[0]),pick(teams[1])]:[pick(teams[host]),pick(teams[host])];}
/* every card is one person: flat colour, a little darker or lighter than the next one, thin gaps between the cards */
function cards(c,w,h,spec,teams,host,images,seed){const two=shades(teams,host),cw=w/spec.cols,ch=h/spec.rows,design=(seed>>>0)%3,mid=spec.cols/2;let r=(seed>>>0)^0x5bd1e995;const rnd=()=>{r=Math.imul(r^r>>>15,0x2c1b3c6d)+0x9e3779b9|0;return(r>>>0)/4294967296;};
 for(let y=0;y<spec.rows;y++)for(let x=0;x<spec.cols;x++){const[a,b]=two[host==null&&x>=mid?1:0],d=Math.abs(x+.5-mid),edge=y<3||y>=spec.rows-3;let on;
  if(spec.id==='end')on=design===1?Math.floor(x/8)%2===0:design===2?Math.floor((x+y)/9)%2===0:Math.floor(y/6)%2===0;
  else on=design===0?Math.floor((d+y*.9)/11)%2===0:design===1?Math.floor((x+y*1.1)/12)%2===0:Math.floor(x/9)%2===0;
  let v=edge?b:on?a:b;const k=(rnd()-.5)*.17;v=k<0?mixed(v,0,-k):mixed(v,0xffffff,k);if(rnd()<.012)v=mixed(v,0x20262c,.5);c.fillStyle=hex(v);c.fillRect(x*cw,y*ch,cw+.6,ch+.6);}
 const crest=(im,x,n,team)=>{if(!im)return;const[a,b]=two[team];c.save();c.beginPath();c.arc(x,h/2,n*.60,0,Math.PI*2);c.fillStyle='#fbfbf8';c.fill();c.lineWidth=ch*1.1;c.strokeStyle=hex(b);c.stroke();c.restore();draw(c,im,x,h/2,n*.90);};
 if(host==null){crest(images[0],w*.25,h*.74,0);crest(images[1],w*.75,h*.74,1);}else crest(images[host],w/2,h*.76,0);
 c.fillStyle='#00000030';for(let x=0;x<=spec.cols;x++)c.fillRect(x*cw-.6,0,1.2,h);for(let y=0;y<=spec.rows;y++)c.fillRect(0,y*ch-.6,w,1.2);}
/* 0 folded away .. 1 fully up; `side` tells which edge stays: it rises from the bottom row and sinks back to it */
function raised(state){const now=state.presentationTime??state.time??0;if(state.simulationMode==='summary')return state.phase==='intro'?smooth((now-.5)/.9):state.phase==='opening'?1:0;
 if(state.simulationMode==='free'||state.endSequence||['halftime','finished'].includes(state.phase))return 0;const kick=(state.events||[]).find(e=>e.type==='kickoff');if(!kick)return smooth((now-.5)/1.3);const age=now-(kick.videoAt??kick.at);return age<3.2?1:1-smooth((age-3.2)/1.7);}
/* the picture goes to the screen for the last moment of a goal scene: new score, crests, scorer */
const LOOK=1.25;
function shot(state){const c=state.celebration;if(!c||c.grab||!(c.left>=0&&c.left<LOOK)||state.review||state.replay)return null;/* a film of real goals follows them closely: there every second one */if(state.simulationMode==='summary'&&(state.events||[]).filter(e=>e.type==='goal').length%2===0)return null;return{screen:SCREENS[(c.target?.x??1)*(state.simulationMode==='summary'?state.dir:1)>0?1:0],age:LOOK-c.left};}
function camera(cam,s,aspect,narrow=aspect<.95){cam.aspect=aspect;cam.fov=narrow?42:34;const q=s.screen,n=new T.Vector3(-q.x,-7,-q.z).normalize(),tan=Math.tan(cam.fov*Math.PI/360),d=Math.max(W*.5*1.12/(tan*aspect),H*(narrow?1.5:1.1)/tan)*(1.05-.05*smooth(s.age/LOOK)),aim=new T.Vector3(q.x,q.y-(narrow?2.2:.75),q.z);cam.position.copy(aim).addScaledVector(n,d);cam.position.y=Math.max(6,cam.position.y);cam.lookAt(aim);cam.userData.framingAim=aim;cam.updateProjectionMatrix();cam.updateMatrixWorld();}
function create(parent,options={}){const make=(w,h)=>{const c=options.canvasFactory?options.canvasFactory(w,h):typeof document!=='undefined'?document.createElement('canvas'):null;if(c){c.width=w;c.height=h;}return c;};
 const teams=options.teams,own=[];let images={},stamp=0,shown='',laid='',canvas=make(PX,PY);const group=new T.Group();group.name='stadium-show';parent.add(group);const inert={group,screens:[],displays:[],setCrests(){},update(){},dispose(){}};if(!canvas?.getContext?.('2d'))return inert;
 const texture=c=>{const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;x.minFilter=T.LinearMipmapLinearFilter;x.generateMipmaps=true;own.push(x);return x;},keep=o=>(own.push(o),o),unbatched=m=>{m.userData.noBatch=true;return m;};
 const map=texture(canvas),face=keep(new T.MeshBasicMaterial({map,toneMapped:false,fog:false})),frame=keep(new T.MeshStandardMaterial({color:0x11161b,roughness:.6,metalness:.4})),steel=keep(new T.MeshStandardMaterial({color:0x5b6975,roughness:.5,metalness:.6})),plane=keep(new T.PlaneGeometry(W,H)),shell=keep(new T.BoxGeometry(W+.7,H+.7,.8)),hanger=keep(new T.CylinderGeometry(.09,.09,1.9,6));
 const screens=SCREENS.map(s=>{const g=new T.Group();g.name='giant-screen';g.position.set(s.x,s.y,s.z);g.lookAt(0,s.y-9,0);g.add(unbatched(new T.Mesh(shell,frame)));const p=unbatched(new T.Mesh(plane,face));p.position.z=.55;g.add(p);for(const x of[-W*.36,W*.36]){const h=unbatched(new T.Mesh(hanger,steel));h.position.set(x,H/2+1.15,-.1);g.add(h);}group.add(g);return g;});
 const displays=options.displays===false?[]:STANDS.map(spec=>{const c=make(spec.cols*13,spec.rows*13);const tx=texture(c),geometry=keep(new T.PlaneGeometry(1,1,60,10)),mesh=unbatched(new T.Mesh(geometry,keep(new T.MeshLambertMaterial({map:tx,side:T.DoubleSide}))));mesh.name='card-display-'+spec.id;mesh.frustumCulled=false;mesh.visible=false;group.add(mesh);return{spec,canvas:c,texture:tx,mesh,base:geometry.attributes.uv.array.slice()};});
 function place(d,up,time,sign){const{spec,mesh}=d,pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,n=pos.count,rise=spec.to[1]-spec.from[1],run=spec.to[0]-spec.from[0];
  for(let i=0;i<n;i++){const u=d.base[i*2],v=d.base[i*2+1],q=v*up,along=(u-.5)*spec.length,swell=.16*Math.sin(along*.33-time*2.1)+.09*Math.sin(along*.71+q*5+time*2.9),y=spec.from[1]+rise*q+swell,out=spec.from[0]+run*q;
   if(spec.id==='long')pos.setXYZ(i,along,y,out);else pos.setXYZ(i,out*sign,y,along*sign);uv.setXY(i,u,1-up+q);}
  pos.needsUpdate=uv.needsUpdate=true;mesh.geometry.computeVertexNormals();}
 function setCrests(v){images=v||{};stamp++;}
 function update(state){const lang=typeof document!=='undefined'&&document.documentElement?.lang==='en'?'en':'tr',b=board(state,lang),key=JSON.stringify([b,stamp,!!images[0],!!images[1],!!images.competitionIconDark,!!images.competitionIconLight,M.competitionKey?.(state.fixture)]);
  if(key!==shown){shown=key;paint(canvas.getContext('2d'),b,teams,state.fixture,images);map.needsUpdate=true;}
  const up=displays.length&&!state.penaltyShootout?raised(state):0,host=state.venue?.host??null,time=state.presentationTime??state.time??0,seed=state.seed||7,sign=host===1?1:-1;
  for(const d of displays){d.mesh.visible=up>.01;if(!d.mesh.visible)continue;const k=[host,seed,stamp,!!images[0],!!images[1]].join();if(d.laid!==k){d.laid=k;cards(d.canvas.getContext('2d'),d.canvas.width,d.canvas.height,d.spec,teams,host,images,seed);d.texture.needsUpdate=true;}place(d,up,time,sign);}}
 return{group,screens,displays,setCrests,update,dispose(){for(const o of own)o.dispose?.();}};}
return{create,shot,camera,LOOK,board,paint,cards,raised,SCREENS,W,H,PX,PY};
});
