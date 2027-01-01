'use strict';
// Run from the repo with PHP and Playwright. Synthetic scenes only; no live data or downloads.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),A=require("node:assert/strict");
(async()=>{
const {spawn}=require('node:child_process'),port=+process.env.NEXT90_TEST_PORT||8859,host='127.0.0.1:'+port,origin='http://'+host+'/';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const server=spawn('php',['-S',host],{cwd:require('node:path').resolve(__dirname,'..'),stdio:['ignore','ignore','pipe']});
try{
 await new Promise((ok,fail)=>{
   server.once('error',fail);server.once('exit',code=>fail(Error('PHP exited '+code)));
   server.stderr.on('data',d=>{if(String(d).includes('started'))ok()});
 });
 const page=await b.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 for(const path of ['bitmis-maclar.php','tahmin.html']){
 await page.goto(origin+path,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#prConcepts label',{timeout:8000});
 const list=await page.locator('#prConcepts input').evaluateAll(els=>els.map(x=>x.value));console.log(path,list);A.deepEqual(list,['','christmas','stadium','derby','prestige']);
 for(let i=2;i<5;i++){await page.locator('#prConcepts label').nth(i).click({timeout:4000});A(await page.locator('#prConcepts input').nth(i).isChecked());}
 }
 const count=await page.evaluate(async()=>{
 const P=Next90Predict,V=Next90PredictVideo,img=async src=>{const i=new Image();i.src='assets/'+src;await i.decode();return i};
 await document.fonts.load('700 40px "Next90 Cond"');
 const logo=await img('next90sim-avatar.svg'),ball=await img('predict/ball-spin.png'),leagueLogo=await img('competitions/en.1.png'),prestige=await img('predict/prestige.webp');
 let crests={Arsenal:await img('logos/arsenal.png'),Chelsea:await img('logos/chelsea.png')};
 let c=document.createElement('canvas');c.width=1080;c.height=1920;
 let g=c.getContext('2d'),renders=0;
 for(const concept of ['derby','stadium','prestige'])for(const finished of [false,true])for(const layout of ['single','multi','mixed']){
 const preds=Array.from({length:layout==='single'?1:9},(_,i)=>{
 let id=layout==='mixed'&&i>4?'it.1':'en.1',match={id:20291+i,league:{id,name:P.competitionFor({id}).tr},home:'Arsenal',away:'Chelsea'},story=P.timeline(match,2,1,1.8,1.3);
 story.goals=[{min:17,side:0,scorer:'B. Saka'},{min:39,side:1,scorer:'C. Palmer'},{min:73,side:0,scorer:'M. Ødegaard'}];story.events=[{min:32,side:1,type:'yellow',player:'M. Caicedo'},{min:58,side:0,type:'yellow',player:'D. Rice'}];story.momentum=P.predictionMomentum(match,{home:1.8,away:1.3},story);
 if(finished){match.score=[2,1];story.added=[0,0,0,0];story.points=Array.from(story.momentum,(v,i)=>[i,v]);story.finalStats=[{shots:11,onTarget:6,corners:4,possession:55,expected:1.8},{shots:8,onTarget:3,corners:3,possession:45,expected:1.3}];story.shots=[];}
 return {match,story,score:[2,1],info:{lh:1.8,la:1.3}}});
 let show=V.createShow({layout,finished,concept,prestige,crests,lang:'tr',leagueLogo,logo,ball,theme:P.competitionFor({id:'en.1'}).theme,preds,safeFraming:true,singleView:'pressure',kits:[['#de1233','#ffffff'],['#1540aa','#ffffff']],teamColors:['#de1233','#1540aa'],roundLabel:'18. Hafta',dateLabel:'Pazar'});
 let t=show.sections.game[1]-3;
 show.draw(g,t);
 let snap=c.toDataURL('image/webp',.86);
 renders++;
 show.draw(g,t*.1);show.draw(g,t);
 if(snap!==c.toDataURL('image/webp',.86))throw Error('seek mismatch '+concept+layout);
 }
 return renders});
 A.equal(count,18);A.deepEqual(errors,[]);console.log('V458 browser, two pages, 18 frames and reverse seeks OK');
}finally{server.kill();await b.close()}
})().catch(e=>{ console.error(e);process.exitCode=1; });
