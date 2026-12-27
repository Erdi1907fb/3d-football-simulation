'use strict';
// V439: 11v11 summaries of played matches. Real records in, one film out: right score, honest notes, clean scenes, shareable texts.
const A=require('assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/';
const M=require(root+'assets/match.js'),C=require(root+'assets/catalog.js'),Real=require(root+'assets/real-match.js'),Sum=require(root+'assets/match-summary.js'),P=require(root+'assets/predict-engine.js');
const docs=require('./fixtures/match-summary.json');
const films=docs.map(doc=>({doc,film:Sum.build(doc),match:Sum.create(M,Real,doc,C.pair(doc.fixture.home,doc.fixture.away))}));
for(const {doc,film,match} of films){
 const label=doc.fixture.home.name+'-'+doc.fixture.away.name;
 A.deepEqual(match.chapters.at(-1).score,doc.score,label);A.deepEqual(match.sample(match.duration-.1).score,doc.score,label);
 A.equal(match.simulationMode,'summary');A(match.duration>45&&match.duration<95,label+' '+match.duration);
 // Every goal of the record is a scene, in order, and nothing else scores.
 const goals=match.events.filter(e=>e.type==='goal');A.equal(goals.length,doc.score[0]+doc.score[1],label);
 A(goals.every((g,i)=>!i||g.at>goals[i-1].at));A.equal(match.events.filter(e=>e.type==='fulltime').length,1);
 for(const c of match.chapters)A(c.refereeGap==null||c.refereeGap>1,label+' referee '+c.refereeGap);
 // The line under the board stays small: no more than a few cards and substitutions, never a foot or an xG remark.
 const notes=(film.notes||[]);A(notes.length<=8,label+' notes '+notes.length);A(!/sağ ayak|sol ayak|right foot|left foot|xG/i.test(JSON.stringify(notes)));
 const goalMinutes=doc.goals.map(g=>g.side+'|'+g.ref+'|'+g.min);
 for(const n of notes.filter(n=>n.kind==='var'))A(!goalMinutes.includes(n.team+'|'+n.ref+'|'+n.minute),label+' standing goal called off');
}
const by=id=>films.find(x=>x.doc.fixture.id.includes(id));
// A sending-off is its own scene: player and referee in frame, nobody between them and the camera.
{const {match}=by('5868172'),c=match.chapters.find(c=>c.run.ch.still);A(c);A.equal(match.events.filter(e=>e.type==='red').length,1);
 for(const u of [.6,2,3.6]){const s=match.sample(c.start+u),q=s.players[c.booked],r=s.officials[0],v=s.summaryCamera(.5625),L=Math.hypot(v.aim.x-v.position.x,v.aim.z-v.position.z),fx=(v.aim.x-v.position.x)/L,fz=(v.aim.z-v.position.z)/L;
  const view=p=>{const dx=p.x-v.position.x,dz=p.z-v.position.z,depth=dx*fx+dz*fz;return{depth,x:(-dx*fz+dz*fx)/depth/(Math.tan(v.fov*Math.PI/360)*.5625)};};
  for(const p of [q,r,s.ball])A(Math.abs(view(p).x)<.9,'card frame '+view(p).x);
  A(s.players.every(p=>{if(p===q)return true;const w=view(p);return w.depth<.5||w.depth>view(q).depth||Math.abs(w.x)>1.1;}),'view blocked');}
 // He leaves: ten men from the next scene on.
 A(match.chapters.slice(c.index+1).every(x=>x.gone.includes(c.booked)));}
// Extra time belongs to the film: the list's 90-minute score is not the end of a cup tie.
{const {doc,match}=by('6545818');A.deepEqual(doc.score,[4,5]);A(match.chapters.some(c=>c.minute>90));}
// VAR: a goal that was ruled out is told, a confirmed one is not.
{const {doc,film}=by('5887716');A.equal(film.notes.filter(n=>n.kind==='var').length,doc.reviews.filter(r=>(r.decision==='goalAwarded')!==r.confirmed).length);}
// One short chance is enough of a template, and the film does not depend on it.
{const {doc,match}=films[0],T=C.pair(doc.fixture.home,doc.fixture.away),t0=Date.now(),b=Sum.base(M,doc,T);A.equal(b.chances.length,1);A(Date.now()-t0<8000);
 const other=Real.create({...b,seed:doc.seed},Sum.build(doc));for(const t of [3,20,41])for(const [i,p] of other.sample(t).players.entries())A.equal(p.x,match.sample(t).players[i].x);}
// Shared texts: short name, no betting or analysis words, five tags, the score is never given away.
global.window=global;global.document=global.document||undefined;
const Share=require(root+'assets/studio-sharing.js');
for(const {doc} of films)for(const lang of ['tr','en']){const c=Share.simulationCopy({groups:[[doc.fixture.home.name,doc.fixture.away.name]],mode:'summary',competition:M.competitionName({competitionId:doc.fixture.competitionId},lang),kickoff:doc.fixture.kickoff},lang),text=[c.title,c.description].join('\n');
 A(c.title.length<=90,c.title);A(c.title.includes(lang==='tr'?'Animasyonlu Maç Özeti':'Animated Match Summary'));A.equal((text.match(/#[\p{L}\d_]+/gu)||[]).length,5,text);
 A(!/analiz|istatistik|momentum|baskı|tahmin|bahis|iddaa|oran\b|18\+|\+18|analysis|statistic|pressure|prediction|betting|odds/i.test(text),text);
 A(!text.includes(doc.score.join('-'))&&!text.includes(doc.score.join(' - ')),text);}
// Page wiring: every script exists and the crest route is the one finished matches use.
const page=fs.readFileSync(root+'mac-ozeti.php','utf8');for(const [,f] of page.matchAll(/src="(assets\/[\w.\/-]+)\?v=/g))A(fs.existsSync(root+f),f);
A(/logos\.php\?team=/.test(fs.readFileSync(root+'assets/match-summary-ui.js','utf8')));
A.equal(C.find('Amed Sportif')?.id,'amed-sk');
// The Premier League lion stands alone, without a square behind it.
A(fs.readFileSync(root+'assets/broadcast.js','utf8').includes('assets/competitions/en.1.png'));
console.log('V439 match summaries OK');
