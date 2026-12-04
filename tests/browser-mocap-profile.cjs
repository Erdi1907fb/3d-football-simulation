'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const profileFile=process.env.NEXT90_MOCAP_PROFILE;
if(!profileFile)throw Error('Set NEXT90_MOCAP_PROFILE to the extracted private JSON file');
const profile=JSON.parse(fs.readFileSync(profileFile));
const E=require(root+'/assets/competition-engine'),reg=require(root+'/assets/club-rosters-v75.json');
const cams={'.js':'application/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/mocap-profile.php'&&u.searchParams.has('profile')){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(profile));return;}
 if(u.pathname.endsWith('.php')){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({matches:[],dates:[],build:300,filesMatch:true}));return;}
 const p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',cams[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:890,height:770}});const reports=[];
 try {
 await ctx.addCookies([{name:'next90_motion_enabled',value:'1',url:origin}]);
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await ctx.addInitScript(()=>{window.SEKME_LITE_RENDER=true;localStorage.setItem('sekme.graphics.v102','low');crypto.getRandomValues=a=>(a[0]=5,a);});
 const all={'11v11':['index.html','Sekme3D'],'5v5':['japon-kale.html?mode=small','Next90JaponStudio'],
 Japon:['japon-kale.html','Next90JaponStudio'],Penalty:['penalty.html','Next90PenaltyStudio'],
 Tennis:['footvolley.html?home=436&away=432','Next90FootvolleyStudio'],
 Foosball:['foosball.html','Next90FoosballStudio'],Basket:['footbasket.html?home=436&away=432','Next90FootbasketStudio'],
 Bowling:['bowling.html?home=436&away=432','Next90BowlingStudio'],Crossbar:['crossbar.html','Next90FreeKickStudio'],
 Shootout:['shootout.html','Next90FreeKickStudio'],Headers:['aylik.html','Next90AylikStudio']};
 for(const [mode,[route,api]]of Object.entries(all).filter(([m])=>!process.argv[2]||process.argv[2].split(',').includes(m))){
  const p=await ctx.newPage();p.setDefaultTimeout(110000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text());});
  try{
  await p.goto(origin+'/'+route,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(name=>!!window[name],api);
  if(mode==='11v11'){
   const [home,away]=['436','432'].map(id=>E.entry(reg,id)),payload=E.analysePair(home,away,55);
   Object.assign(payload,{__renderSnapshot:true,simulationMode:'free',freeSeconds:30,renderVenue:'home'});
   await p.evaluate(value=>Sekme3D.loadFixture(value,'official'),payload);
  }else if(mode==='Foosball'){await p.locator('#fsBuild').click();}
  else if(mode==='Headers'){await p.locator('#ayBuild').click();}
  else if(mode==='Japon'){await p.waitForFunction(()=>document.getElementById('japonBuild')&&!document.getElementById('japonBuild').disabled).catch(()=>{});}
  await p.waitForFunction(name=>name==='Sekme3D'?window[name].selected:!!window[name].contest&&!window[name].busy,api);
  const result=await p.evaluate(async ({api,mode})=>{
   const M=Next90AthleteMotion,studio=window[api];await M.privateReady;if(!M.privateProfile)throw Error('profile not applied');
   const contest=studio.contest;await (studio.world?.ready||studio.view?.ready);
   const stats={gaits:0,balances:0,finite:true,times:[]};
   const apply=M.apply,pose=M.capturedBalance;
   M.apply=(a,...args)=>{apply(a,...args);if(!a.official&&a.root.visible&&a.root.userData.athleteMotion?.capture==='lafan1')stats.gaits++;};
   M.capturedBalance=(a,...args)=>{pose(a,...args);if(!a.official&&a.root.visible&&a.root.userData.captureBalance)stats.balances++;stats.finite&&=[a.body.rotation.x,a.waist.rotation.z,...a.arms.map(k=>k.shoulder.rotation.z)].every(Number.isFinite);};
   let times=[2.7,3.1,4.1,5.3,7.4,9.1];
   if(contest?.kicks?.length){const k=contest.kicks[0],at=k.contactAt??k.kickAt??(k.start+(k.contact??0));if(Number.isFinite(at))times=[at-.8,at-.30,at-.06,at+.14,at+.35];}
   if(contest?.rolls?.length){const k=contest.rolls[0];const at=k.kickAt??k.at??k.contactAt;if(Number.isFinite(at))times=[at-.4,at-.08,at+.08,at+.25];}
   if(mode==='Tennis'&&contest?.events)times.push(...contest.events.filter(e=>e.type==='touch').slice(0,5).map(e=>e.at+.1));
   if(mode==='11v11'){
     times=[2,4,6,8,10,12];
     for(const t of times){const i=document.getElementById('progress');i.value=String(t/studio.videoDuration*1000);i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));stats.times.push(t);}
   }else{
     for(const t of times){studio.draw(Math.max(0,Math.min(t,contest.duration-.02)));stats.times.push(t);}
   }
   return stats;
  },{api,mode});
  assert(result.finite);assert(result.gaits+result.balances>0,'No capture was sampled for '+mode);assert.deepEqual(errors,[]);reports.push({mode,...result});console.log(JSON.stringify(reports.at(-1)));
  }catch(e){console.error(mode,e.message,errors);reports.push({mode,error:e.message,errors});}
  finally{await p.close();}
 }
 if(process.env.MOCAP_REPORT_FILE)fs.writeFileSync(process.env.MOCAP_REPORT_FILE,JSON.stringify(reports,null,2));
 if(reports.some(r=>r.error))process.exitCode=1;
 }finally{await ctx.close();await browser.close();server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
