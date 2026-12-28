'use strict';
/* V441: a team in open play stands like a team, nobody receives the ball offside, the referee runs with the play, rare scenes come as often
 * as in real football and only in new forecasts, a match named differently by two sources is found, leagues keep their own colours. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const V=require('../assets/video-core'),T=require('../assets/team-audio'),B=require('../assets/broadcast'),C=require('../assets/catalog'),M=require('../assets/match'),Shape=require('../assets/team-shape'),Real=require('../assets/real-match'),Sum=require('../assets/match-summary');
const hyp=Math.hypot,median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];

// ---- A protest answers only the visitors' goal; a club with its own goal song is never booed over it at home
for(const id of ['fenerbahce','galatasaray','besiktas']){
 const at=(teams,team)=>{const e={type:'goal',elapsed:10,team,venueHost:0,atmosphere:1,protest:'varBoo',musicEnd:19,audioProfile:T.profile(teams.map(id=>({id})),{host:0})};return{song:V.teamCue(e,[e]),boo:V.oppositionCue(e,[e])};};
 const home=at([id,'trabzonspor'],0);A(home.song);A.equal(home.boo,null,id+' at home: song, no boo');
 const visitors=at([id,'trabzonspor'],1);A(visitors.boo,'the visitors score there: boo');
}

// ---- The same match under two spellings (Porto - N. Madeira / CD Nacional)
{const src=R('assets/predict-ui.js'),i=src.indexOf('  function findReplayFixture('),j=src.indexOf('  // Failures that another attempt cannot change.',i);A(i>0&&j>i);
 require('../assets/club-name-match.js');const clubs=globalThis.Next90ClubMatch||require('../assets/club-name-match.js');
 const find=new Function('window','competitionId',src.slice(i,j)+';return findReplayFixture;')({SekmeCatalog:C,Next90ClubMatch:clubs},m=>m.competitionId);
 const f=(id,home,away,kickoff='2026-12-28T20:45:00Z',competitionId='pt.1')=>({id,competitionId,kickoff,home:{name:home},away:{name:away}}),m={competitionId:'pt.1',home:'Porto',away:'N. Madeira',kickoff:'2026-12-28T20:45:00Z'};
 A.equal(find([f('a','FC Porto','CD Nacional'),f('b','Benfica','SC Braga')],m)?.id,'a');
 A.equal(find([f('b','Benfica','SC Braga')],m),null,'never somebody else\'s match');
 A.equal(find([f('a','FC Porto','CD Nacional','2026-12-29T20:45:00Z')],m),null,'nor another day');}

// ---- Open play: shape around the decided story
const build=(seed,o={})=>M.create(seed,{teams:C.pair('Galatasaray','Fenerbahçe'),targetScore:[2,1],mode:'official',simulationMode:'analysis',animationProfile:'expanded-v2',...o});
const story=m=>m.events.map(e=>[e.type,e.minute,e.team,e.actor??null,e.playerName??null].join('|')).join('\n'),refine=Shape.refine;
for(const seed of [4410,4411]){
 const m=build(seed);let before,after;Shape.refine=()=>null;try{before=build(seed);}finally{Shape.refine=refine;}
 // The published match is untouched: score, minutes, scorers, every shot and pass, film length.
 A.equal(story(m),story(before));A.deepEqual(m.sample(m.duration).score,[2,1]);A(Math.abs(m.activeVideoDuration-before.activeVideoDuration)<.6,'the celebrating players come from other places, the film stays as long');
 let jump=0,run=0,overlap=0,frames=0,refNear=9,refMoved=0,refRun=0,prev=null;
 for(let v=14;v<m.activeVideoDuration;v+=1/30){const s=m.sample(m.fromVideoTime(v)),live=!s.celebration&&!s.replay&&!s.incident&&!s.kickoff&&!s.pregame&&!s.endSequence&&!s.substitution&&s.phase==='playing';
  if(live&&prev&&prev.index===s.index&&prev.live&&s.time-prev.time<.1&&prev.time>s.chance.sequenceStart+.03){for(const p of s.players){const q=prev.players[p.id];if(p.dismissed)continue;const sp=hyp(p.x-q.x,p.z-q.z)/(s.time-prev.time);jump=Math.max(jump,sp);if(sp>7.8)run++;}
   const r=s.officials[0],q=prev.officials[0];refRun+=hyp(r.x-q.x,r.z-q.z);for(const p of s.players)if(!p.dismissed){const d=hyp(p.x-r.x,p.z-r.z);refNear=Math.min(refNear,d);if(d<.8)refMoved++;}
   frames++;for(let i=0;i<22;i++)for(let j=i+1;j<22;j++)if(!s.players[i].dismissed&&!s.players[j].dismissed&&hyp(s.players[i].x-s.players[j].x,s.players[i].z-s.players[j].z)<.4)overlap++;}
  s.live=live;prev=s;}
 A(jump<14,'nobody jumps: '+jump.toFixed(1));A(run<frames*22*.004,'sprints stay human: '+run+'/'+frames);A(overlap<frames*.03,'nobody runs in somebody: '+overlap+'/'+frames);A(refNear>.45&&refMoved<frames*.01,'referee clear of players '+refNear.toFixed(2));A(refRun>60,'the referee follows the play: '+refRun.toFixed(0));
 // Defence and attack around the shot
 const goalSide=[],box=[];after=m;for(const c of after.chances){if(c.pre||c.scene||['corner','freeKick','penalty'].includes(c.pattern)||c.interception||c.offsideIncident)continue;const at=(mm,t)=>{const s=mm.sample(c.start+t),dir=s.players.find(p=>p.keeper&&p.team!==c.team).x>0?1:-1;return{D:s.players.filter(p=>p.team!==c.team&&!p.keeper&&!p.dismissed).map(p=>({x:p.x*dir,z:p.z})),b:s.ball.x*dir};},s=at(after,3.7),o=at(before,3.7);goalSide.push([s.D.filter(p=>p.x>s.b+.4).length,o.D.filter(p=>p.x>o.b+.4).length]);box.push([s.D.filter(p=>p.x>34).length,o.D.filter(p=>p.x>34).length]);}
 const sum=(l,k)=>l.reduce((n,x)=>n+x[k],0);A(sum(goalSide,0)>=sum(goalSide,1),'as many or more defenders behind the ball');A(sum(box,0)>sum(box,1),'the defence is back when the shot comes');
}

// ---- Rare scenes: only new forecasts, real shares, score untouched
{const teams=C.pair('Galatasaray','Fenerbahçe'),opt={teams,targetScore:[2,1],mode:'official'};let goals=0,n=0;const got={own:0,open:0,line:0,openMiss:0};
 for(let seed=1;seed<=1500;seed++){const list=M.describeChances(seed,{...opt,animationProfile:'expanded-v3'});n++;goals+=list.filter(c=>c.result==='goal'&&c.review!=='disallowed').length;for(const c of list)if(c.scene)got[c.scene.kind]++;
  if(seed<=40)A(!M.describeChances(seed,{...opt,animationProfile:'expanded-v2'}).some(c=>c.scene),'published matches keep their chances');}
 A(Math.abs(got.own/goals-.024)<.008,'own goals '+(got.own/goals).toFixed(3));A(Math.abs(got.open/goals-.06)<.013,'empty net '+(got.open/goals).toFixed(3));A(Math.abs(got.line/n-.2)<.035,'off the line '+(got.line/n).toFixed(3));A(Math.abs(got.openMiss/n-.045)<.018,'open goal missed '+(got.openMiss/n).toFixed(3));
 A(/\['animationProfile'\]='expanded-v3'/.test(R('server/lib.php')));
 for(const kind of ['own','line'])for(let seed=70;seed<76;seed++){const m=build(seed,{animationProfile:'expanded-v3',rareShares:{own:0,open:0,line:0,openMiss:0,[kind]:1}});A.deepEqual(m.sample(m.duration).score,[2,1]);const c=m.chances.find(c=>c.scene?.kind===kind);if(!c)continue;
  if(kind==='own'){const g=m.events.find(e=>e.type==='goal'&&e.minute===c.minute);A(g.ownGoal);A.equal(g.team,c.team);A.equal(Math.floor(g.actor/11),1-c.team,'a defender turns it in');}else A.equal(c.result,'save');break;}
}

// ---- Summaries of real matches: no pass to a man in an offside position
for(const d of JSON.parse(R('tests/fixtures/match-summary.json'))){const m=Sum.create(M,Real,d,C.pair(d.fixture.home,d.fixture.away));
 for(const c of m.chapters){const r=c.run,L=r?.ledger;if(!L)continue;for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],ta=Math.floor(a.actor/11);if(a.kind==='shot'||a.auto||b.auto||ta!==Math.floor(b.actor/11)||a.actor===b.actor)continue;const touch=r.ch.touches[i],sign=ta===r.att?1:-1;if(touch.throwIn||touch.hands||i===0&&['corner','throwIn','goalKick'].includes(r.ch.pattern))continue;
  const xs=[];for(let q=0;q<22;q++)if(Math.floor(q/11)!==ta&&!c.gone.includes(q))xs.push(r.at(a.at,q).x*sign);xs.sort((x,y)=>y-x);A(r.at(a.at,b.actor).x*sign<=Math.max(xs[1],a.from.x*sign,0)+.16,'offside at '+c.minute+"' pass "+i);}}
}

// ---- Full-time tables carry the league's own colours, the marks are readable on them
A(/const TABLES=Object\.freeze\(\{/.test(R('assets/broadcast.js')));for(const id of ['tr.cup','es.cup','de.super','fr.super','it.super','gr.1'])A(fs.existsSync(path.join(__dirname,'../assets/competitions/broadcast',id+'-light.png')),id);

// ---- Every page that plays an 11v11 match has the new files
for(const f of fs.readdirSync(path.join(__dirname,'..')).filter(f=>f.endsWith('.html')&&R(f).includes('people-motion.js'))){const s=R(f);for(const n of ['team-shape','mocap-people','player-acts','people-motion','kit-tailor',...(['index.html','competition.html','football-lab.html'].includes(f)?['bench-life']:[])])A(s.includes('assets/'+n+'.js?v='),f+' '+n);A(s.indexOf('team-shape.js')<s.indexOf('assets/match.js'));A(s.indexOf('mocap-people.js')<s.indexOf('people-motion.js')&&s.indexOf('player-acts.js')<s.indexOf('people-motion.js'));}
console.log('V441 team shape, offside, referee, rare scenes, match names and protest OK');
