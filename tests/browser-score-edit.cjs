'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
const matches=[['Real Madrid','Barcelona','86','83'],['Arsenal','Chelsea','359','363'],['Sevilla','Valencia','243','94']].map(([home,away,h,a],i)=>({
 id:i+1,home,away,h,a,kickoff:'2026-12-14T20:00:00Z',siteLeague:true,league:{id:i===1?2:1,name:i===1?'Premier League':'İspanya La Liga',priority:i+1}
}));
function replay(m){
 const home={name:m.home,espnId:m.h,attack:84,defense:82,strength:83},away={name:m.away,espnId:m.a,attack:81,defense:80,strength:81};
 return {seed:984,sharedRevision:1,targetScore:[1,1],expectedGoals:{home:1.7,away:1.2},home,away,
 fixture:{home,away,competitionId:m.id!==2?'es.1':'en.1',id:String(m.id),date:'2026-12-14',kickoff:m.kickoff,competition:m.league.name}};
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.on('pageerror',e=>console.error(e.message));
 page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,160))});
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),act=u.searchParams.get('action');
  if(u.pathname==='/kupon-api.php')return r.fulfill({json:act==='day'?{matches}:{stats:{3:{sharedFixture:{id:3,ready:true}},1:{sharedFixture:{id:1,ready:true}},2:{sharedFixture:{id:2,ready:true}}},events:{}}});
  if(u.pathname==='/api.php')return r.fulfill({json:act==='replay'?replay(matches[+u.searchParams.get('id')-1]):{}});
  return u.hostname==='127.0.0.1'?r.continue():r.abort();
 });
 await page.goto((process.env.TEST_ORIGIN||'http://127.0.0.1:18249')+'/tahmin.html');
 await page.evaluate(()=>{
  const build=Next90PredictVideo.createShow;
  window.logbook=[];
  Next90StudioSharing.archivePredictions=(_,rows)=>logbook.push(JSON.stringify(rows));
  Next90PredictVideo.createShow=s=>{window.board=s;return build(s)};
 });
 for(const layout of ['single','multi','mixed']){
  await page.selectOption('#prLayout',layout);await page.click('#prLoad');
  if(layout==='mixed')for(const id of ['es.1','en.1'])await page.check('#prMixLeagueList input[value="'+id+'"]');
  if(layout==='single')await page.check('#prMatches input');else await page.click('#prAll');
  await page.click('#prBuild');
  await page.waitForFunction(()=>!document.querySelector('#prBuild').disabled,null,{timeout:90000});
  console.log(layout,await page.innerText('#prStatus'));
  const inputs=page.locator('.sc input');
  const before=await page.evaluate(()=>{window.startStory=JSON.stringify(board.preds[0].story);return JSON.stringify(logbook)});
  for(const [i,n] of ['3','0'].entries()){
    const el=inputs.nth(i);await el.tap();assert(await el.evaluate(e=>e===document.activeElement&&!e.readOnly&&e.inputMode==='numeric'));await el.fill(n);
  }
  await page.waitForFunction(()=>!document.querySelector('#prExport').disabled,null,{timeout:90000});
  const res=await page.evaluate(()=>{
   const p=board.preds[0],g=p.story;
   return [p.score,Next90Predict.scoreAt(g,g.endMinute),g.goals.map(e=>e.scorer),g.stats.at(-1)[0].onTarget,g.momentum.length,board.preds.slice(1).every(p=>p.score.join()==='1,1'),JSON.stringify(logbook)];
  });
  console.log(res.slice(0,6));assert.deepEqual(res[0],[3,0]);assert.deepEqual(res[1],[3,0]);assert(res[2].every(Boolean)&&res[3]>=3&&res[4]>=90&&res[5]&&res[6]===before);
  if(process.env.MP4_DIR){
   await page.selectOption('#prSpeed','3');
   await page.uncheck('#prAudio');
   await page.evaluate(()=>{SekmeVideo.quality=()=>'compatible'});
   await page.click('#prExport');
   await page.waitForFunction(()=>!document.querySelector('#prExport').disabled,null,{timeout:240000});
   console.log(await page.innerText('#prStatus'));
   const videoRows=await page.evaluate(()=>JSON.parse(logbook.at(-1)));
   assert(videoRows.every(p=>p.stage==='export'));assert.deepEqual(videoRows[0].score,[3,0]);
   assert(videoRows[0].edited);
   const save=page.locator('#prDownload');
   assert(await save.isVisible());
   const [download]=await Promise.all([page.waitForEvent('download'),save.click()]);
   const name=download.suggestedFilename();
   console.log(name);
   assert(name.includes('-3-0'));
   const path=process.env.MP4_DIR+'/'+layout+'.mp4';
   await download.saveAs(path);
   require('node:child_process').execFileSync('ffmpeg',['-y','-loglevel','error','-sseof','-0.4','-i',path,'-frames:v','1','-vf','scale=400:-2',process.env.MP4_DIR+'/'+layout+'.jpg']);
  }
  await page.locator('.pred button').first().click();assert(await page.isHidden('#prDownload'));assert(await page.evaluate(()=>startStory===JSON.stringify(board.preds[0].story)));
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
