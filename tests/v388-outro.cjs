const {chromium}=require(process.env.PLAYWRIGHT_MODULE||(require('node:fs').existsSync('/opt/codex/runtimes')?'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright':'playwright'));
const fs=require('node:fs'),assert=require('node:assert/strict'),V=require('../assets/quiz-video');
for(const lang of ['en','tr'])for(const n of [1,10]){
 const unique=new Set;
 for(const prompt of ['knew','correct','missed','remembered'])for(const wording of ['short','medium','long']){
  const card=V.closing({lang,prompt,wording},n);
  assert(card.question.endsWith('?'));unique.add(card.question);
 }
 assert.equal(unique.size,12);
}
assert.equal(V.closing({prompt:'classic'},1),null);
(async()=>{
const b=await chromium.launch({...(require('node:fs').existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto((process.env.QUIZ_ORIGIN||'http://127.0.0.1:18247')+'/quiz.html');
 await p.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Hazır'));
 await p.locator('#panel summary').filter({hasText:'Video sonu'}).click();
 await p.selectOption('#prompt','correct');await p.selectOption('#wording','long');
 assert.equal(await p.inputValue('#outro'),'6');
 await p.selectOption('#score','double');
 await p.check('#hidePoints');assert.equal(await p.inputValue('#score'),'none');
 await p.uncheck('#hidePoints');assert.equal(await p.inputValue('#score'),'double');
 await p.check('#hidePoints');await p.click('#hideAll');
 await p.evaluate(()=>{
  const ctx=document.querySelector('#screen').getContext('2d'),write=ctx.fillText.bind(ctx);
  window.labels=[];ctx.fillText=(s,...args)=>{labels.push(s);write(s,...args)};
 });
 for(const [lang,prompt] of [['tr','correct'],['en','missed']]){
  await p.selectOption('#lang',lang);await p.selectOption('#prompt',prompt);
  await p.click('#seeEnding');
  await p.waitForFunction(t=>window.labels.includes(t),V.closing({lang,prompt},5).cta);
  const [words,src]=await p.evaluate(()=>[window.labels,document.querySelector('#screen').toDataURL()]);
  assert(words.join(' ').includes(V.closing({lang,prompt,wording:'long'},5).question));
  await p.evaluate(()=>{const seek=document.querySelector('#seek');seek.value=4;seek.dispatchEvent(new Event('input'))});
  assert.doesNotMatch(await p.evaluate(()=>labels.join('|')),/EP\. |MAX SCORE|EN YÜKSEK PUAN|\d+ (PTS|PUAN)/i);
  if(process.env.ARTIFACT_DIR)fs.writeFileSync(process.env.ARTIFACT_DIR+'/quiz-'+lang+'.png',Buffer.from(src.split(',')[1],'base64'));
 }
 await p.selectOption('#preset',{label:'Armayı tanı'});
 assert.equal(await p.inputValue('#prompt'),'missed');
 assert.equal(await p.inputValue('#score'),'none');
 assert(await p.isChecked('#hidePoints'));
 await p.fill('#outro','0');await p.locator('#outro').blur();
 assert(await p.isDisabled('#seeEnding'));assert.deepEqual(errors,[]);
 console.log('PASS TR/EN 48 texts, mobile preview, hidden answers, no score, preset and zero duration');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
