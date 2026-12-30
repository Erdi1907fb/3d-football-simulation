/* V450 people who fight for the ball. Poses only: positions, times, contacts and the ball come from the engines.
   stance() the man on the ball: low, side-on, arms wide, ready to go either way; the others near the ball stay awake;
   charge() two rivals shoulder to shoulder: both lean in, the inner forearm keeps the distance, they push in the rhythm of the run;
   feint()  the man with the ball drops one shoulder and leaves on the other side;
   stumble() the loser of a duel or of a feint catches his balance;
   block()  in front of a shot: a stretched leg with the arms behind the back, or a turned back with a raised knee.
   Every pose is added to the running or standing body that is already there and fades in and out. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./body-proportions.js'));else r.Next90Duels=f(r.Next90BP);})(typeof globalThis!=='undefined'?globalThis:this,function(BP){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ramp=(a,b,x)=>{const u=clamp((x-a)/(b-a))/* also downwards */;return u*u*(3-2*u);};
const to=(o,k,v,w)=>{o[k]=mix(o[k],v,w);};
const local=(p,q)=>{const h=p.heading||0,dx=q.x-p.x,dz=q.z-p.z;return{lat:dx*Math.cos(h)-dz*Math.sin(h),fwd:dx*Math.sin(h)+dz*Math.cos(h)};};
const busy=p=>p.kicking||p.headingBall||p.fall||p.tackle||p.celebrate||p.photoPose||p.disappointed||p.wallSet||p.dive;
const live=s=>!s.pregame&&!s.endSequence&&!s.celebration&&!s.review&&!s.substitution&&Array.isArray(s.players);
/* read from the picture itself when an engine says nothing: how near the ball is and whose it is */
function awake(p,state){if(state.owner==null||!state.players[state.owner]||p.id===state.owner)return{press:0,alert:0};const d=Math.hypot(state.ball.x-p.x,state.ball.z-p.z),rival=state.players[state.owner].team!==p.team;return{press:rival?ramp(3.6,2.1,d)*1:0,alert:ramp(19,12,d)*(rival?1:.6)};}
function stance(a,p,state){if(p.keeper||busy(p)||p.receiving||!live(state)||!state.ball)return;const own=awake(p,state),press=Math.max(clamp(p.pressWeight||0),own.press),alert=Math.max(clamp(p.alert||0),own.alert),v=p.speed||0,slow=1-ramp(3.4,5.6,v),w=Math.max(press,alert*.45)*slow;if(w<.01)return;const still=1-ramp(.5,2.2,v);
 a.waist.position.y-=BP.drop(.050*w+.035*w*still);a.waist.rotation.x+=.10*w;a.head.rotation.x-=.07*w;a.legs.forEach((l,k)=>{const s=k?1:-1;l.hip.rotation.z+=s*.13*w*still;l.hip.rotation.x-=.16*w*still;l.knee.rotation.x+=.30*w*still;});
 a.arms.forEach((m,k)=>{const s=k?1:-1;to(m.shoulder.rotation,'z',s*(.30+.38*press),.75*w);to(m.shoulder.rotation,'x',-.12-.10*press+(k?.06:-.06),.45*w);to(m.elbow.rotation,'x',-.62-.20*press,.7*w);});
 a.root.userData.stance={press:+press.toFixed(3),weight:+w.toFixed(3)};}
function partner(p,players){let best=null;for(const q of players){if(!q||q===p||q.id===p.id||q.team===p.team||q.keeper||q.dismissed||!(q.speed>1.6))continue;const{lat,fwd}=local(p,q),par=Math.cos((q.heading||0)-(p.heading||0)),d=Math.abs(lat),w=ramp(.28,.50,d)*(1-ramp(.80,1.12,d))*(1-ramp(.25,.85,Math.abs(fwd)))*ramp(.55,.85,par)*ramp(1.8,3,p.speed||0)*ramp(1.6,2.6,q.speed);if(w>.01&&(!best||w>best.w))best={lat,w,q};}return best;}
function charge(a,p,state){delete a.root.userData.shoulderDuel;if(p.keeper||p.tackle||p.fall||p.kicking||p.celebrate||!((p.speed||0)>1.8)||!Array.isArray(state.players))return;const best=partner(p,state.players);if(!best)return;
 const side=best.lat>0?1:0,s=side?1:-1,w=best.w,close=1-ramp(.62,.95,Math.abs(best.lat)),steps=Number.isFinite(p.gaitSteps)?p.gaitSteps:(p.travel||0)/1.42,lead=p.id<best.q.id?1:-1,push=.5+.5*lead*Math.sin(Math.PI*steps*.5),inner=a.arms[side],outer=a.arms[1-side];
 /* lean into him, the hips a little lower, the trunk turned so that the shoulder leads */
 a.body.rotation.z+=-s*(.10+.11*close*(.55+.45*push))*w;a.waist.rotation.z+=s*.05*w;a.waist.rotation.y+=s*.16*w;a.waist.rotation.x+=.07*w;a.waist.position.y-=BP.drop(.030*w);a.head.rotation.z+=s*.07*w;
 /* forearm in front of his chest and hip, elbow out; the free arm wide for balance */
 to(inner.shoulder.rotation,'x',-.30-.28*push,w*.86);to(inner.shoulder.rotation,'z',s*(.52+.20*close),w*.86);to(inner.elbow.rotation,'x',-1.18-.22*push,w*.86);
 to(outer.shoulder.rotation,'z',-s*(.62+.16*push),w*.72);to(outer.shoulder.rotation,'x',outer.shoulder.rotation.x*.7,w*.5);to(outer.elbow.rotation,'x',-.72,w*.5);
 a.root.userData.shoulderDuel={side:side?'left':'right',weight:+w.toFixed(3)};}
/* p.feint {u: seconds around the moment of the cut, side: +1 he leaves to his left} */
function feint(a,p){const f=p.feint;if(!f||p.kicking||p.fall||p.tackle)return;const u=f.u,s=f.side,show=ramp(-.55,-.28,u)*(1-ramp(-.12,.05,u)),go=ramp(-.10,.08,u)*(1-ramp(.22,.62,u));if(show+go<.005)return;
 a.body.rotation.z+=s*(.15*show-.13*go);a.waist.rotation.z+=s*(.13*show-.06*go);a.waist.rotation.y+=-s*.24*show+s*.30*go;a.waist.position.y-=BP.drop(.055*show+.075*go);a.waist.rotation.x+=.07*go;a.head.rotation.z-=s*(.10*show-.12*go);
 const l=s>0?1:0,near=a.arms[l],far=a.arms[1-l],o=l?1:-1;to(far.shoulder.rotation,'z',-o*(.95),.75*show);to(near.shoulder.rotation,'z',o*(.95),.75*go);to(near.elbow.rotation,'x',-.55,.6*go);to(far.elbow.rotation,'x',-.55,.6*show);a.root.userData.feint={weight:+Math.max(show,go).toFixed(3),side:s};}
/* p.stumble {age, side, size} */
function stumble(a,p){const f=p.stumble;if(!f||p.fall||p.tackle||p.kicking||p.headingBall)return;const w=(f.size??1)*ramp(0,.16,f.age)*(1-ramp(.34,.85,f.age));if(w<.005)return;const s=f.side||1,flail=Math.sin(f.age*13)*w;
 a.waist.position.y-=BP.drop(.085*w);a.waist.rotation.x+=.24*w;a.waist.rotation.z+=-s*.16*w;a.body.rotation.z+=-s*.07*w;a.head.rotation.x-=.20*w;a.legs.forEach(l=>{l.knee.rotation.x+=.22*w;l.hip.rotation.x-=.10*w;});
 a.arms.forEach((m,k)=>{const o=k?1:-1,near=(k?1:-1)===s;to(m.shoulder.rotation,'z',o*(near?.95:1.25),.85*w);to(m.shoulder.rotation,'x',(near?-.55:.15)+flail*.35*o,.8*w);to(m.elbow.rotation,'x',-.45,.8*w);});a.root.userData.stumble={weight:+w.toFixed(3)};}
/* V453 p.jolt {age, x, z (the way he is sent, world), size}: a body that has been run into. The hips are pushed first, the trunk and the head
   come after and swing back past the middle, the arms fly out, the knees take it; he stays on his feet and runs on. A hard one costs him a stride. */
function jolt(a,p){const f=p.jolt;if(!f||p.fall||p.tackle||p.headingBall||p.dive)return;const u=f.age,kick=p.kicking?.35:1,s=(f.size??.6)*kick,h=p.heading||0,lat=f.x*Math.cos(h)-f.z*Math.sin(h),fwd=f.x*Math.sin(h)+f.z*Math.cos(h),env=ramp(0,.05,u)*Math.exp(-3.6*u)*(1-ramp(.75,1.0,u)),swing=env*Math.sin(8.2*u+.25)*s*1.75,late=u>.07?Math.exp(-3.4*(u-.07))*Math.sin(7.6*(u-.07))*(1-ramp(.8,1.05,u))*s*1.75:0,w=clamp(ramp(0,.07,u)*(1-ramp(.28,.85,u))*s*1.15);if(w<.004&&Math.abs(swing)+Math.abs(late)<.004)return;
 a.body.rotation.z+=-lat*.17*swing;a.waist.rotation.z+=-lat*.20*late;a.waist.rotation.x+=fwd*.24*late+.09*w;a.waist.rotation.y+=lat*.22*swing;a.head.rotation.z+=lat*.20*swing-lat*.14*late;a.head.rotation.x+=-fwd*.20*swing;a.waist.position.y-=BP.drop(.075*w);
 a.legs.forEach((l,k)=>{const o=k?1:-1;l.knee.rotation.x+=.20*w;l.hip.rotation.x-=.09*w;l.hip.rotation.z+=o*.09*w;});
 a.arms.forEach((m,k)=>{const o=k?1:-1,away=o*lat>0?1:.55;to(m.shoulder.rotation,'z',o*(.55+.55*away),.72*w);to(m.shoulder.rotation,'x',m.shoulder.rotation.x-.25*away,.6*w);to(m.elbow.rotation,'x',-.62,.55*w);});a.root.userData.jolt={weight:+w.toFixed(3),lat:+lat.toFixed(2)};}
/* p.blocking 0..1, p.blockHeight metres, p.blockSide +1 the ball passes on his left; p.blockStyle 'leg' | 'turn' */
function block(a,p){if(!p.blocking||p.fall)return;const q=clamp(p.blocking),v=p.speed||0,legs=q*(1-ramp(1.6,4.2,v)),style=p.blockStyle||((p.blockHeight||.4)>.95?'turn':'leg'),s=p.blockSide||(p.id%2?1:-1),k=s>0?1:0,R=a.legs[k],S=a.legs[1-k],o=k?1:-1;
 if(style==='turn'){/* shoulder and back to the ball, one knee up, arms tight, chin down */
  a.body.rotation.y+=s*.85*q;a.waist.rotation.x+=.26*q;a.waist.rotation.z+=-s*.10*q;a.head.rotation.x+=.30*q;a.head.rotation.y+=s*.35*q;a.waist.position.y-=BP.drop(.05*legs);
  to(R.hip.rotation,'x',-1.02,legs*.9);to(R.knee.rotation,'x',1.25,legs*.9);to(R.hip.rotation,'z',-o*.10,legs);to(S.hip.rotation,'x',-.18,legs);to(S.knee.rotation,'x',.34,legs);
  a.arms.forEach((m,i)=>{const e=i?1:-1;to(m.shoulder.rotation,'x',-.62,q*.9);to(m.shoulder.rotation,'z',-e*.16,q*.9);to(m.elbow.rotation,'x',-1.95,q*.9);});}
 else{/* the long leg towards the ball, weight on the bent one, hands behind the back so that nothing touches his arm */
  a.waist.position.y-=BP.drop(.17*legs);a.body.rotation.z+=s*.10*q;a.waist.rotation.z+=s*.16*q;a.waist.rotation.x+=.20*q;a.waist.rotation.y+=-s*.22*q;a.head.rotation.x+=.12*q;
  to(R.hip.rotation,'z',o*.86,legs);to(R.hip.rotation,'x',-.52,legs);to(R.knee.rotation,'x',.10,legs);to(S.hip.rotation,'x',-.62,legs);to(S.hip.rotation,'z',-o*.20,legs);to(S.knee.rotation,'x',1.02,legs);
  a.arms.forEach((m,i)=>{const e=i?1:-1;to(m.shoulder.rotation,'x',.62,q*.9);to(m.shoulder.rotation,'z',e*.20,q*.9);to(m.shoulder.rotation,'y',-e*.55,q*.9);to(m.elbow.rotation,'x',-1.05,q*.9);});}
 a.root.userData.block={style,side:s,weight:+q.toFixed(3)};}
/* the last twenty minutes: the head drops, the shoulders come forward, the arms hang lower; far from the ball some stand with their hands on the hips */
function tired(a,p,state){const m=Number(state.minute)||0;if(m<66||!Number.isFinite(p.id)/* V452: the substitutes warming up have no place in the team; they lost their bodies here */||p.keeper||busy(p)||p.receiving||!live(state)||!state.ball)return;const h=(p.id*37%17)/17,t=ramp(66,93,m)*(.55+.45*h),v=p.speed||0,run=ramp(1.2,3,v),d=Math.hypot(state.ball.x-p.x,state.ball.z-p.z);if(t<.02)return;
 a.waist.rotation.x+=.055*t*run+.030*t*(1-run);a.head.rotation.x+=.09*t*run;a.waist.position.y-=BP.drop(.018*t);a.arms.forEach((m,k)=>{to(m.shoulder.rotation,'x',m.shoulder.rotation.x*.80,t*run);m.elbow.rotation.x+=.16*t*run;});
 const w=t*(1-ramp(.5,1.3,v))*ramp(17,24,d)*(h>.45?1:0);if(w>.02)a.arms.forEach((m,k)=>{const o=k?1:-1;to(m.shoulder.rotation,'x',.42,w);to(m.shoulder.rotation,'z',o*.74,w);to(m.shoulder.rotation,'y',0,w);to(m.elbow.rotation,'x',-1.55,w);to(m.elbow.rotation,'z',-o*.62,w);});a.root.userData.tired={weight:+t.toFixed(3),rest:+w.toFixed(3)};}
/* V451 p.scrum {w, lat, fwd (towards the opponent, his own frame), kind, push 0..1}: body against body in front of goal while the corner is taken */
function scrum(a,p){const g=p.scrum;if(!g||p.fall||p.kicking||p.headingBall)return;const w=g.w*(1-ramp(3.2,5.2,p.speed||0)*.8),s=g.lat>=0?1:-1,side=Math.min(1,Math.abs(g.lat)*1.2),k=g.push;if(w<.01)return;
 a.waist.position.y-=BP.drop((.045+.030*k)*w);a.body.rotation.z+=-s*side*(.05+.10*k)*w;a.waist.rotation.x+=(.05+(.10*k)*Math.max(-.6,g.fwd))*w;a.waist.rotation.y+=s*side*.14*k*w;a.head.rotation.z+=s*side*.05*k*w;
 a.legs.forEach((l,i)=>{const o=i?1:-1;l.hip.rotation.z+=o*.11*w;l.hip.rotation.x-=.13*w;l.knee.rotation.x+=.26*w;});
 /* the free arm: wide for balance; a few attackers ask for the ball */
 if(!p.hug?.length)a.arms.forEach((m,i)=>{const o=i?1:-1;to(m.shoulder.rotation,'z',o*.36,.7*w);to(m.elbow.rotation,'x',-.8,.7*w);});
 a.root.userData.scrum={weight:+w.toFixed(3),kind:g.kind};}
/* V451 p.after {kind, w, age, at, side}: short gestures on a standing or trotting body after a chance: clapping, a clenched fist, 'come out' with the whole arm */
function after(a,p){const g=p.after;if(!g||p.fall||p.kicking||p.headingBall||p.tackle)return;const w=g.w*(1-ramp(3.6,5.4,p.speed||0)*.85);if(w<.01)return;const t=g.age+g.at;
 if(g.kind==='clap'){const c=.5+.5*Math.sin(t*15.5),raise=.16*Math.sin(t*2.3);a.head.rotation.x-=.05*w;a.arms.forEach((m,k)=>{const o=k?1:-1;to(m.shoulder.rotation,'x',-1.02-raise,w);to(m.shoulder.rotation,'z',o*(-.30+.26*c),w);to(m.shoulder.rotation,'y',0,w);to(m.elbow.rotation,'x',-1.12,w);to(m.elbow.rotation,'z',-o*(.10-.12*c),w);});}
 else if(g.kind==='fist'){/* two or three hard pumps from the elbow, knees and trunk go with them, a shout */const beat=Math.pow(.5+.5*Math.sin(Math.min(g.age,1.5)*2*Math.PI*1.75),2)*(1-ramp(1.2,1.6,g.age)),R=a.arms[g.side>0?1:0],L=a.arms[g.side>0?0:1],o=g.side>0?1:-1;
  a.waist.position.y-=BP.drop((.045+.05*beat)*w);a.waist.rotation.x+=(.10+.13*beat)*w;a.head.rotation.x-=(.16+.06*beat)*w;a.legs.forEach((l,k)=>{const q=k?1:-1,still=1-ramp(.6,2.2,p.speed||0);l.hip.rotation.z+=q*.12*w*still;l.hip.rotation.x-=(.12+.12*beat)*w*still;l.knee.rotation.x+=(.24+.24*beat)*w*still;});
  to(R.shoulder.rotation,'x',-.55-.55*(1-beat),w);to(R.shoulder.rotation,'z',o*.34,w);to(R.elbow.rotation,'x',-1.95+.35*beat,w);to(L.shoulder.rotation,'x',-.30-.20*(1-beat),w*.9);to(L.shoulder.rotation,'z',-o*.46,w*.9);to(L.elbow.rotation,'x',-1.35,w*.9);}
 else{/* wave the line out: the arm sweeps forward from the shoulder, the other hand stays low */const u=(t*1.25)%1,sweep=u<.42?ramp(0,.42,u):1-ramp(.42,1,u),R=a.arms[g.side>0?1:0],L=a.arms[g.side>0?0:1],o=g.side>0?1:-1;
  a.waist.rotation.y+=-o*.16*(sweep-.5)*w;a.head.rotation.y+=o*.32*w;to(R.shoulder.rotation,'x',-2.05+1.0*sweep,w);to(R.shoulder.rotation,'z',o*(.42-.18*sweep),w);to(R.elbow.rotation,'x',-.75+.55*sweep,w);to(L.shoulder.rotation,'x',-.10,w*.6);to(L.elbow.rotation,'x',-.45,w*.6);}
 a.root.userData.after={kind:g.kind,weight:+w.toFixed(3)};}
function apply(a,p,state){for(const k of['after','scrum','stance','feint','stumble','jolt','block','tired'])delete a.root.userData[k];tired(a,p,state);stance(a,p,state);scrum(a,p);feint(a,p);charge(a,p,state);stumble(a,p);jolt(a,p);block(a,p);after(a,p);}
return{apply,tired,stance,charge,feint,stumble,jolt,block,scrum,after,partner};});
