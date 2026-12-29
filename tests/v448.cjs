'use strict';
// V448: ball fetched from the net, beaten men, giant screens, card displays, humming woodwork, block shield, Scottish look.
const A=require('node:assert/strict'),fs=require('fs'),root=__dirname+'/../',need=f=>require(root+'assets/'+f+'.js');
const M=need('match'),C=need('catalog'),Ce=need('celebration'),Show=need('stadium-show'),B=need('broadcast'),Audio=need('predict-audio'),Bell=need('crossbar-sound');
// ---- When a side is in a hurry, and when a goal decides the match
A(Ce.chasing(80,[1,2],0)&&Ce.chasing(90,[1,3],0)&&!Ce.chasing(60,[1,2],0)&&!Ce.chasing(80,[2,2],0)&&!Ce.chasing(80,[1,2],1)&&!Ce.chasing(85,[1,4],0));
A(Ce.crushing(88,[1,1],0)&&Ce.crushing(90,[0,1],0)&&Ce.crushing(56,[0,2],1)&&!Ce.crushing(20,[0,0],0)&&!Ce.crushing(43,[0,2],1)&&!Ce.crushing(70,[0,1],1));
// ---- One man takes the ball out of the net and carries it back, without overtaking a sprinter or walking through a mate
let fetched=0;for(const[x,z,seconds]of[[41.5,0,8],[46,5,8],[30,-12,8],[48,-3,8],[44,-9,8],[39,6,8]]){const spot={x:53.6,y:.11,z:-2},players=[];
 for(let i=0;i<22;i++)players.push({id:i,team:i<11?0:1,keeper:i%11===0,x:i<11?10+i*3:30+(i-11)*2,z:i*7%40-20,vx:0,vz:0,heading:1.5,travel:0,speed:0});Object.assign(players[9],{x,z,vx:3});Object.assign(players[11],{x:51,z:1.2});
 const plan=Ce.grab({players,team:0,scorerId:9,ball:spot,seconds});if(!plan)continue;fetched++;A(plan.picked>0&&plan.picked<plan.seconds);
 for(let v=0,prev=null;v<seconds;v+=1/30){const all=plan.sample(v),man=all[0],b=plan.ballAt(v,spot);A([man.x,man.z,b.x,b.y,b.z].every(Number.isFinite));if(prev)A(Math.hypot(man.x-prev.x,man.z-prev.z)*30<9.5,'a human pace');prev=man;
  for(const m of all.slice(1))A(Math.hypot(m.x-man.x,m.z-man.z)>.8,'nobody walks through him');if(v>plan.picked+.9)A(Math.hypot(b.x-man.x,b.z-man.z)<1.2,'the ball stays with him');}}
A(fetched>=4,'fetched '+fetched);
// ---- The screens tell the score, the scorer for a moment, and whose own goal it was
const fixture={competitionId:'en.1',home:{name:'Arsenal'},away:{name:'Chelsea'}},base={score:[1,0],phase:'celebration',presentationTime:20,events:[{type:'goal',team:0,videoAt:18,playerName:'Ali Veli'}],simulationMode:'analysis'};
A.deepEqual(Show.board(base,'tr').goal,{team:0,name:'Ali Veli',own:false});A.equal(Show.board({...base,presentationTime:40,phase:'playing',minute:33},'tr').goal,null);A.equal(Show.board({...base,presentationTime:40,phase:'playing',minute:33},'tr').minute,"33'");
A.equal(Show.board({...base,events:[],phase:'finished'},'en').minute,'FULL-TIME');
// Between the figures stands the emblem of the league, never a dash when there is one.
const seen=[],ctx=new Proxy({measureText:s=>({width:String(s).length*30}),drawImage:(im)=>seen.push(im.id),fillText:s=>seen.push(String(s)),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true}),im=id=>({id,width:100,height:100});
for(const[id,mark]of[['en.1','dark'],['sco.1','light']]){seen.length=0;Show.paint(ctx,Show.board(base,'tr'),C.pair('Celtic','Rangers'),{...fixture,competitionId:id},{0:im('home'),1:im('away'),competitionIconDark:im('dark'),competitionIconLight:im('light')});A(['home','away',mark,'GOL!','Ali Veli','1','0'].every(x=>seen.includes(x)),id+' '+seen);}
// ---- Card displays: up at the kick-off, gone soon after; in a film of a real match only before the first scene
const at=(t,extra={})=>Show.raised({presentationTime:t,simulationMode:'analysis',phase:'playing',events:[{type:'kickoff',videoAt:10}],...extra});A(at(10.5)===1&&at(16)===0&&at(12,{endSequence:{kind:'full'}})===0);
A(Show.raised({simulationMode:'summary',phase:'opening'})===1&&Show.raised({simulationMode:'summary',phase:'playing'})===0&&Show.raised({simulationMode:'free',phase:'playing'})===0);
for(const page of ['index.html','tahmin.html'])A(fs.readFileSync(root+page,'utf8').includes(page==='index.html'?'assets/stadium-show.js':'assets/crossbar-sound.js'),page);
// ---- Same seed, same match: the new scenes change nobody's score, scorer or film length
const make=()=>M.create(77,{teams:C.pair('Celtic','Rangers'),targetScore:[2,1],simulationMode:'analysis',animationProfile:'expanded-v3',fixture:{competitionId:'sco.1',home:{name:'Celtic'},away:{name:'Rangers'}}}),one=make(),two=make();A.deepEqual(one.sample(one.duration).score,[2,1]);A.equal(JSON.stringify(one.events),JSON.stringify(two.events));
// ---- The frame hums and rings only when it was struck; a block gets its shield
const film=fs.readFileSync(root+'assets/predict-video.js','utf8');A(/shot\?\.type==='post'\)audio\.push\(\{t:e\.start\+e\.impact,kind:'clang'/.test(film)&&film.includes('blockShield(c,missed,42')&&film.includes('blockShield(c,off,27'));
A(typeof Audio.render==='function'&&Bell.samples(8000,.5).some(v=>Math.abs(v)>.5));
// ---- Scotland: twelve clubs with their own crest and colours, the league theme everywhere
const clubs=C.teams?C.teams.filter(t=>t.competitions?.includes('sco.1')):[];if(clubs.length)A.equal(clubs.length,12);
for(const name of ['Celtic','Rangers','Hearts','Hibernian','Aberdeen','Motherwell','Dundee','Dundee Utd','Falkirk','Kilmarnock','St Johnstone','St Mirren']){const t=C.pair(name,'Arsenal')[0];A(t.logo&&fs.existsSync(root+t.logo.split('?')[0]),name+' crest');}
const theme=B.themeFor({competitionId:'sco.1'});A(theme&&/^#/.test(theme.accent)&&/^#/.test(theme.dark));
console.log('V448 net grab, beaten men, screens, card displays, woodwork, shield and Scotland OK',{fetched});
