'use strict';
/* V442: bodies stay upright, nobody spins there and back, balls do not pass through people, a beaten goalkeeper gets up slowly, league boards
 * fit in every shape of picture, the summary film says what it is. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const B=require('../assets/broadcast'),C=require('../assets/catalog'),M=require('../assets/match'),Real=require('../assets/real-match'),Sum=require('../assets/match-summary');
const hyp=Math.hypot,turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

// ---- The hips are put back in the middle before every picture: they crept forward frame by frame and pulled the whole body down
{const src=R('assets/scene.js'),i=src.indexOf('poseActor'),z=src.indexOf('a.waist.position.x=0;a.waist.position.z=0;');A(z>i&&i>0);A(z<src.indexOf("a.waist.rotation.y=Math.sin(gait)"),'before any pose is added');}

// ---- Turning there and back within half a second, seen from a player's shoulders
const spins=(rows,fps)=>{const W=Math.round(.9*fps);let n=0;for(let j=0;j<rows.length-W;j+=2){let hi=0;for(let e=j;e<j+W;e++)if(Math.abs(rows[e]-rows[j])>Math.abs(rows[hi+j]-rows[j]))hi=e-j;const go=rows[j+hi]-rows[j],back=rows[j+hi]-rows[j+W-1];if(Math.abs(go)>1.2&&Math.abs(back)>1.2&&go*back>0){n++;j+=W;}}return n;};
const docs=JSON.parse(R('tests/fixtures/match-summary.json'));let flights=0,sec=0,count=0,film=0;
for(const d of docs){const m=Sum.create(M,Real,d,C.pair(d.fixture.home,d.fixture.away)),label=d.fixture.home.name+' - '+d.fixture.away.name;
 for(const c of m.chapters){const r=c.run;
  for(const g of r.segs){if(g.kind!=='flight')continue;let near=9;flights++;for(let u=g.start+.10;u<Math.min(g.end-.10,r.total);u+=1/60){const b=r.ballAt(u);if(b.y>1.7)continue;for(let k=0;k<22;k++){if(k===g.from||k===g.to||k%11===0||c.gone.includes(k)||r.wall.has(k))continue;if(r.kicks.some(q=>q.id===k&&Math.abs(q.at-u)<.35)||r.heads.some(q=>q.id===k&&Math.abs(q.at-u)<.35)||r.blocks.some(q=>q.id===k&&Math.abs(q.at-u)<.5))continue;const p=r.at(u,k);near=Math.min(near,hyp(p.x-b.x,p.z-b.z));}}A(near>.3,label+' ball through a player '+near.toFixed(2)+' at '+(c.start+g.start).toFixed(1));}
  for(let k=0;k<22;k++){if(k%11===0||c.gone.includes(k))continue;let h=null,a=0;const rows=[];for(let u=0;u<r.total;u+=1/30){const p=r.at(u,k);if(h!==null)a+=turn(h,p.heading);h=p.heading;rows.push(a);}sec+=rows.length/30;count+=spins(rows,30);}
  // The goalkeeper who was beaten: the celebration tells how long ago the goal was, he waits before he walks off
  if(c.celebration){const s0=m.sample(c.start+c.celebrateAt+.05),s1=m.sample(c.start+c.celebrateAt+1.2),k=(1-s0.celebration.team)*11,a=s0.players[k],b=s1.players[k];A(Number.isFinite(s0.celebration.from)&&Math.abs(s0.celebration.clock-.05)<.02&&s1.celebration.clock>1.1,label);A(hyp(a.x-b.x,a.z-b.z)<.6,label+' '+c.minute+' beaten goalkeeper walks off while he is on the ground: '+hyp(a.x-b.x,a.z-b.z).toFixed(2));film++;}}
 // The opening card names the film above the date, a second and a half long
 const s=m.sample(.5);A.equal(s.phase,'intro');A.deepEqual(s.introTitle,{tr:'MAÇ ÖZETİ',en:'MATCH HIGHLIGHTS'});A(Math.abs(s.preMatchPlan.intro-1.5)<1e-6,label+' '+s.preMatchPlan.intro);A.notEqual(m.sample(1.6).phase,'intro');}
A(flights>60&&film>3);A(count/sec*60<.6,'spins per player and minute '+(count/sec*60).toFixed(2));

// ---- The same in a forecast match: result untouched, shoulders calm, celebration clock running
{const m=M.create(4410,{teams:C.pair('Galatasaray','Fenerbahçe'),targetScore:[2,1],mode:'official',simulationMode:'analysis',animationProfile:'expanded-v2'});A.deepEqual(m.sample(m.duration).score,[2,1]);let t=0,n=0,joy=0;
 for(const c of m.chances){if(c.scene||c.pre||['corner','freeKick','penalty'].includes(c.pattern))continue;const H=[],rows=Array.from({length:22},()=>[]);for(let v=m.toVideoTime(c.sequenceStart??c.start)+.1;v<m.toVideoTime(c.start+4.4);v+=1/20){const s=m.sample(m.fromVideoTime(v));if(s.phase!=='playing'||s.celebration||s.replay)break;s.players.forEach((p,k)=>{if(p.keeper||p.dismissed)return;const r=rows[k];r.push((r.at(-1)||0)+(H[k]==null?0:turn(H[k],p.heading)));H[k]=p.heading;});}for(const r of rows){t+=r.length/20;n+=spins(r,20);}
  if(c.result==='goal'&&c.review!=='disallowed'){const at=m.toVideoTime(c.start+c.celebrationStart),s=m.sample(m.fromVideoTime(at+.6));A(s.celebration&&Math.abs(s.celebration.clock-.6)<.08,'clock '+s.celebration?.clock);joy++;}}
 A(joy>0);A(n/t*60<2.6,'spins '+(n/t*60).toFixed(2));}
{const src=R('assets/player-acts.js');A(/const beatenKeeper=/.test(src));A(/!state\.celebration\|\|beatenKeeper\(p,state\)/.test(src));}

// ---- Drawn boards: a canvas that only writes down what is asked of it
const paper=()=>{const texts=[],rects=[],g={addColorStop(){}};let style='';const c=new Proxy({},{get:(o,k)=>k==='measureText'?t=>({width:String(t).length*8}):/Gradient|createPattern/.test(k)?()=>g:k==='fillText'?(t,x,y)=>texts.push({t:String(t),x,y}):k==='fillRect'?(x,y,w,h)=>rects.push({x,y,w,h,style}):k==='canvas'?{}:k==='fillStyle'?style:k in o?o[k]:()=>undefined,set:(o,k,v)=>{if(k==='fillStyle')style=v;o[k]=v;return true;},has:()=>true});return{c,texts,rects};};
const teams=C.pair('Galatasaray','Fenerbahçe'),stats=[{possession:33,shots:6},{possession:67,shots:9}],base=id=>({fixture:{competitionId:id,kickoff:'2026-12-28T20:45:00Z',home:{name:'Galatasaray'},away:{name:'Fenerbahçe'}},teams,score:[1,1],minute:90,time:100,events:[],stats,lineups:[{players:[]},{players:[]}],chance:{team:0}});
const helper=n=>({statRows:()=>Array.from({length:n},(_,i)=>({key:'k'+i,name:'SATIR'+i,home:String(i),away:String(i)})),layout:()=>({}),notice:()=>null,visibleEvents:e=>e});
for(const id of Object.keys(B.themes).filter(k=>k!=='concept')){
 for(const[lang,title]of[['tr','MAÇ ÖZETİ'],['en','MATCH HIGHLIGHTS']])for(const[w,h]of[[1080,1920],[1920,1080]]){const p=paper();B.render(p.c,w,h,{...base(id),phase:'intro',introTitle:{tr:'MAÇ ÖZETİ',en:'MATCH HIGHLIGHTS'},presentationTime:.9,preMatchPlan:{intro:1.5}},{},lang,helper(8));const at=p.texts.find(x=>x.t.replace(/\s+/g,' ').includes(title));A(at,id+' '+lang+' '+w+': title');}
 {const p=paper();B.render(p.c,1080,1920,{...base(id),phase:'intro',presentationTime:.9,preMatchPlan:{intro:2}},{},'tr',helper(8));A(!p.texts.some(x=>/ÖZETİ/.test(x.t)),id+': forecast films keep their own opening');}
 for(const n of[7,8,12]){const p=paper();B.render(p.c,1920,1080,{...base(id),phase:'finished',resultAge:3},{},'tr',helper(n));const rows=p.texts.filter(x=>/^SATIR\d+$/i.test(x.t));A.equal(rows.length,n,id+' rows '+rows.length);const cols=new Map();for(const r of rows)cols.set(Math.round(r.x),(cols.get(Math.round(r.x))||0)+1);const k=[...cols.values()];A(Math.max(...k)-Math.min(...k)<=1,id+' '+n+' rows are shared evenly: '+k);A(rows.every(r=>r.y>0&&r.y<1070),id);}
}
// ---- League marks without a square on the pages
{const css=R('assets/style.css');A(/img\.bare/.test(css));for(const f of['assets/app.js','assets/bulletin.js','assets/match-summary-ui.js'])A(/competitionIconLight/.test(R(f))&&/bare/.test(R(f)),f);}
console.log('V442 upright bodies, calm turns, clear passes, beaten goalkeeper, league boards and film title OK');
