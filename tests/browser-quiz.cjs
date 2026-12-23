'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const A=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.QUIZ_ORIGIN||'http://127.0.0.1:18247')+'/quiz.html');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Hazır'));
  A.equal(await page.inputValue('#quality'),'1080');A.equal(await page.inputValue('#fps'),'60');
  A(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('#encyclopedia summary');await page.fill('#lookup','Lionel Messi');A((await page.locator('#library').innerText()).includes('Q615'));
  await page.click('#panel summary');
  for(const mode of ['face','career','kit','hidden','missing','grid','flag','champ','rank','real','score','wcDuel']){
   await page.selectOption('#modes',[mode]);await page.click('#make');
   await page.waitForTimeout(550);console.log(mode,await page.locator("#status").innerText(),errors);
   await page.waitForTimeout(350);
   A((await page.locator('#status').innerText()).startsWith('Hazır'),mode);
   await page.evaluate(()=>{for(const time of [2.6,4,6]){const seek=document.getElementById('seek');seek.value=time;seek.dispatchEvent(new Event('input'))}});
  }
  await page.evaluate(()=>{
   const ctx=document.getElementById('screen').getContext('2d'),print=ctx.fillText.bind(ctx);
   window.words=[];
   ctx.fillText=(s,...a)=>{words.push(String(s));print(s,...a)};
  });
  await page.click('#hideAll');
  A.equal(await page.inputValue('#visibility1'),'hide');
  await page.locator('#edit details summary').first().click();
  await page.selectOption('#visibility0','show');
  A.equal(await page.inputValue('#visibility1'),'hide');
  await page.selectOption('#visibility0','hide');
  await page.waitForFunction(()=>words.join(' ').includes('yorumlara yaz!'));
  await page.selectOption('#lang','en');
  A.equal(await page.inputValue('#visibility0'),'hide');
  await page.waitForTimeout(300);
  const labels=await page.evaluate(()=>{
    const seek=document.getElementById('seek');words.length=0;
    seek.value=+document.getElementById('intro').value + +document.getElementById('sec').value+.5;
    seek.dispatchEvent(new Event('input'));
    return words.join(' ');
  });
  A.match(labels,/in the comments!/);A(!labels.includes('✓'));
  await page.click('#showAll');
  A.equal(await page.inputValue('#visibility0'),'show');
  A((await page.inputValue('#text0')).includes('World Cup'));
  A.deepEqual(errors,[]);console.log('PASS 12 layouts, TR → EN, responsive preview, search, 1080p60 defaults');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
