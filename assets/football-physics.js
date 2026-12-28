/* Deterministic metre/second ball integration. Used by the v3 shot resolver. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./open-football-adapter.js'),require('./ball-aero.js'));else r.SekmeFootballPhysics=f(r.Next90OpenFootball,r.Next90BallAero);})(typeof globalThis!=='undefined'?globalThis:this,function(OpenFootball,Aero){'use strict';
// V110: in-air drag follows the shared aerodynamic drag-crisis curve (ball-aero.js), scaled
// to the existing 120 Hz kernel; spin/Magnus and ground roll are unchanged.
const STEP=1/120,R=.11,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function advance(b,dt=STEP){
 const surface=Aero.SURFACES[b.surface]||Aero.SURFACES.clear,air=b.y>R+.003||Math.abs(b.vy)>.12,sp3=Math.hypot(b.vx,b.vy,b.vz),drag=.5*1.2*Math.PI*R*R/.43*Aero.dragCoefficient(sp3)*sp3*(air?.55:1)/* V295: a rolling ball meets the same air as the shared kernel */,v=Math.hypot(b.vx,b.vz),mx=-(b.spin||0)*b.vz*.0035,mz=(b.spin||0)*b.vx*.0035;
 b.vx+=(mx-b.vx*drag)*dt;b.vz+=(mz-b.vz*drag)*dt;if(!air&&v>.01){const retained=Math.max(0,1-Aero.rollDecel(v,surface)*dt/Math.max(.01,v))/* V295 shared turf law */;b.vx*=retained;b.vz*=retained;if(Math.hypot(b.vx,b.vz)<.10)b.vx=b.vz=0;}
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt-(air?4.905*dt*dt:0);if(air)b.vy-=9.81*dt;
 if(b.y<R){const impact=Math.abs(b.vy),restitution=Aero.turfBounce(impact,surface)/* V295 shared rebound (was .36-.48: 0.40 m from a 2 m drop) */,grip=Math.min(.98,clamp(.94-impact*.012,.80,.92)*surface.grip);b.y=R;b.vy=impact>.45?impact*restitution:0;b.vx*=grip;b.vz*=grip;if(impact>.45&&(b.wx||b.wz)){const impulse=Aero.groundSpin(b,impact,grip);b.wx-=impulse.z*2.5/R;b.wz+=impulse.x*2.5/R;}}b.spin=(b.spin||0)*Math.exp(-dt*.40);return b;
}
function pass(a,b,u,duration,arc=0,spin=0){
 if(OpenFootball)return OpenFootball.passFlight(a,b,u,duration,arc,spin);u=clamp(u,0,1);const k=.28,q=(1-Math.exp(-k*u))/(1-Math.exp(-k)),lift=4*Math.max(Math.max(0,arc),arc>1?1.22625*duration*duration:0)*u*(1-u);
 return{x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q+spin*Math.sin(Math.PI*u),y:Math.max(R,a.y+(b.y-a.y)*u+lift)};
}
function at(path,time){const x=clamp(time/STEP,0,path.length-1),i=Math.min(path.length-2,Math.floor(x)),q=x-i,a=path[i],b=path[i+1];return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,z:a.z+(b.z-a.z)*q};}
function shot({start,target,power,spin=0,keeper,defenders=[],reaction=.2,reach=1.05,probe=false,finish='placed',oneOnOne=false,surface='clear',backspin=0}){
 const desired=Math.max(.16,(52.65-start.x)/power),gravity=4.905*desired*desired,b={...start,vx:power,vz:(target.z-start.z)/desired,vy:(target.y-start.y+gravity)/desired,spin,surface,wx:-backspin*(target.z-start.z)/Math.max(.5,52.65-start.x),wz:backspin},raw=probe?[]:[{x:b.x,y:b.y,z:b.z}],frame=()=>{if(!probe)raw.push({x:b.x,y:b.y,z:b.z});};let wood=null,woodHits=0,netContact=false,result=null,contact=null,terminal=null,exit=null,saveStyle=null,keeperTouch=null,netContactAt=null,netPoint=null,previous={...b};if(finish==='chip'){b.vy+=Math.max(1.5,desired*2.2);}
 for(let tick=1;tick<=Math.ceil(3.8/STEP);tick++){
  const t=tick*STEP;previous={...b};advance(b);const interpolate=x=>{const q=clamp((x-previous.x)/Math.max(.00001,b.x-previous.x),0,1);return{x,y:previous.y+(b.y-previous.y)*q,z:previous.z+(b.z-previous.z)*q};};
  if(!result){
   for(const d of defenders){const hit=OpenFootball?.blockContact(previous,b,d,.49,1.75);if(!hit)continue;result='block';b.x=hit.x;b.y=hit.y;b.z=hit.z;contact={x:b.x,y:b.y,z:b.z,actor:d.id,time:t-STEP+hit.fraction*STEP};b.vx=-Math.abs(b.vx)*.30;b.vz+=(d.z-b.z)*2;b.vy=1.1;break;}
   if(!result&&keeper&&previous.x<keeper.x-.38&&b.x>=keeper.x-.38){const p=interpolate(keeper.x-.38),available=Math.max(0,t-reaction),span=Math.min(reach,.85+available*4.5),distance=Math.hypot((p.z-keeper.z)/span,(p.y-1.05)/1.32);if(distance<1){result='save';contact={...p,actor:keeper.id,time:t};b.x=p.x;b.y=p.y;b.z=p.z;const lateral=Math.abs(p.z-keeper.z),speed=Math.hypot(b.vx,b.vz),side=Math.sign(p.z-keeper.z||p.z||1);
     saveStyle=p.y>1.7?'tipOver':oneOnOne&&p.y<.55?'foot':lateral<.60&&speed<30?'smother':lateral>1.0?'parryWide':p.y<.65?'collapse':'reflex';
     if(distance>.76&&speed>26&&Math.abs(p.z)<3.45&&p.y<2.20){keeperTouch={...contact};result=null;b.vx=Math.abs(b.vx)*.68;b.vz*=.80;b.vy*=.72;saveStyle='spill';}
     else if(saveStyle==='tipOver'){/* V446: fingertips lift it over the bar; it used to be launched four metres high */b.vx=5.2;b.vz=side*1.6;b.vy=4.9;}
     else if(saveStyle==='parryWide'){/* V446: pushed round the post, as hard as that takes and no harder (was always 13 m/s sideways) */b.vx=4.8;b.vz=side*clamp((4.75-side*p.z)*4.8/Math.max(1.2,52.5-p.x),6.2,13);b.vy=1.4;}
     else if(saveStyle==='smother'){b.vx=b.vz=b.vy=0;}
     else{b.vx=-Math.max(2,Math.abs(b.vx)*.23);b.vz=side*(saveStyle==='foot'?8:4.5);b.vy=saveStyle==='foot'?.7:1.8;}}}
   /* V287: the frame is a real collider (shared ball-aero cylinders). A ball that clips a post
    * or the bar keeps flying: post-in, bar-down-in, back into play, out for a goal kick or a
    * sideways deflection all come from the bounce itself. Score search still filters attempts. */
   if(!result&&Aero?.woodwork&&b.x>51.9&&previous.x<53.1){let hit=null;/* swept in 4 sub-steps so a fast ball cannot skip the 17 cm contact band */for(let k=1;k<=4&&!hit;k++){const q={...b,x:previous.x+(b.x-previous.x)*k/4,y:previous.y+(b.y-previous.y)*k/4,z:previous.z+(b.z-previous.z)*k/4};hit=Aero.woodwork(q,.70);if(hit)Object.assign(b,q);}if(hit){woodHits++;if(!wood)wood={x:b.x,y:b.y,z:b.z,time:t,part:hit.part,side:hit.side||Math.sign(b.z)||1,bar:hit.part==='bar',speed:hit.speed};}}
   if(!result&&previous.x<52.5&&b.x>=52.5){const p=interpolate(52.5);
    if(Math.abs(p.z)<3.66-R&&p.y<2.44-R){result='goal';b.x=Math.max(52.62,b.x);contact={...p,x:52.62,time:t,woodwork:wood?{part:wood.part,time:wood.time,y:wood.y,z:wood.z}:null};}
    else if(!wood){result='wide';contact={...p,time:t};}
   }
   if(!result&&wood&&((b.vx<0&&b.x<52.2)||b.x>53.5||t-wood.time>.9)){result='post';contact={...wood};}
   if(!result&&b.x>53.5){result='wide';contact={x:b.x,y:b.y,z:b.z,time:t};}
  }
  if(result&&result!=='goal'&&OpenFootball?.outerNet)OpenFootball.outerNet(previous,b);
  if(!probe&&result&&result!=='goal'&&!exit){if(previous.x<52.61&&b.x>=52.61){const p=interpolate(52.61);exit={kind:result==='save'?'corner':'goalKick',team:result==='save'?'attacking':'defending',time:t,...p};}else if(Math.abs(previous.z)<34.11&&Math.abs(b.z)>=34.11)exit={kind:'throwIn',time:t,x:b.x,y:b.y,z:b.z};}
  if(probe&&result)return{result,contact,impact:contact?.time||t};
  // Flexible net absorbs the shot instead of returning it onto the pitch during VAR.
  if(result==='goal'&&b.x>=52.62){
   OpenFootball.containNet(b,STEP);if(!netContactAt&&(b.x>54.465||Math.abs(b.z)>3.525||b.y>2.305)){netContactAt=t;netPoint={x:b.x,y:b.y,z:b.z};netContact=true;}
  }
  frame();if(result&&contact&&!terminal)terminal=contact.time;
 }
 // Contact is retimed as a single event boundary shared by rendering and the score.
 result=result||'wide';if(probe)return{result,contact,impact:terminal||desired};const impact=terminal||desired,visible=[];
 for(let tick=0;tick<=Math.ceil(8/STEP);tick++){const time=tick*STEP,source=time<=.7?time/.7*impact:impact+time-.7;visible.push(at(raw,source));}
 if(result==='goal'){visible[Math.round(.7/STEP)].x=Math.max(52.62,visible[Math.round(.7/STEP)].x);}
 return {result,contact,impact,woodwork:wood?{...wood,hits:woodHits,outcome:result==='goal'?(wood.bar?'bar-in':'post-in'):'out'}:null,exit,saveStyle,keeperTouch,netPoint,netContactAt:netContactAt==null?null:.7+netContactAt-impact,frames:visible,step:STEP,trajectory:raw,verifiedPhysics:true};
}
return{STEP,R,advance,pass,shot,at,containNet:OpenFootball.containNet,outerNet:OpenFootball.outerNet,rollDistance:OpenFootball.rollDistance,version:'grass-impact-roll-v101'};
});
