const {chromium}=require(process.env.PLAYWRIGHT_MODULE||(require('node:fs').existsSync('/opt/codex/runtimes')?'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright':'playwright'));
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({...(require('node:fs').existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 p.on('pageerror',e=>console.error(e.message));
 await p.route('**/assets/quiz-ui.js*',async r=>{
  const response=await r.fetch();
  const body=(await response.text()).replace('sets=next;idx=0;',`
   const clubs=['Galatasaray','Union SG','Sporting','Santos FC','Marseille'];
   const logos=['galatasaray','fl-union-saint-gilloise','sporting','~Santos FC','marseille'];
   sets=[clubs.map((answer,i)=>{
    const path=i===3?logos[i]:'assets/logos/'+logos[i]+'.png';
    return {mode:'badge',answer,truth:answer,images:[path],after:'',text:'Which club is this?',options:[],source:'Test',id:'club'+i,seconds:2,level:1,hints:[],comps:[],detail:''};
   })];idx=0;
   Object.entries({score:'none',lang:'en',reveal:1,intro:0,outro:4,quality:720,fps:30,bitrate:3}).forEach(([k,v])=>$(k).value=v);
  `);
  await r.fulfill({response,body});
 });
 await p.goto((process.env.QUIZ_ORIGIN||'http://127.0.0.1:18247')+'/quiz.html');
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('19.0'),null,{timeout:12000}).catch(async e=>{console.log(await p.innerText('#status'));throw e});
 const words=await p.evaluate(()=>{
  const c=document.querySelector('#screen').getContext('2d'),text=c.fillText.bind(c),seek=document.querySelector('#seek'),labels=[];
  c.fillText=(s,...a)=>{labels.push(s);text(s,...a)};
  seek.value=18;seek.dispatchEvent(new Event('input'));return labels
 });
 for(const name of ['Galatasaray','Union SG','Sporting','Santos FC','Marseille'])assert(words.join(' ').includes(name),words);
 console.log('PASS',words);
 const tested=await p.evaluate(()=>{
  const c=document.createElement('canvas').getContext('2d');c.canvas.width=540;c.canvas.height=960;
  let labels=[];c.fillText=s=>labels.push(s);
  const modes=Object.keys(QuizEngine.modes);
  for(const [j,mode] of modes.entries()){
   const long=j%2===0,n=[1,5,6,10,11,30][j%6],per=long?5:10;
   const rows=Array.from({length:n},(_,i)=>({mode,images:[],hideAnswer:i===3,answer:'A'+i+'!'+(long?' very long name › second name › final name':'')}));
   const video=QuizVideo.show(rows,{intro:1,sec:3,reveal:1,outro:3,theme:'Modern Football',score:'none',lang:j%3?'tr':'en',font:'Arial',prompt:j%4?'missed':'classic'},new Map);
   labels=[];
   for(let i=0;i<Math.ceil(n/per);i++)video.draw(c,1+4*n+3*i+1);
   const text=labels.join(' ');
   for(let i=0;i<n;i++)if(text.includes('A'+i+'!')!==(i!==3))throw Error(mode+' '+i);
  }
  return modes.length;
 });
 console.log('PASS modes',tested);
 if(process.env.ARTIFACT_DIR){
  const dir=process.env.ARTIFACT_DIR;
  await p.locator('#screen').screenshot({path:dir+'/preview.png'});
  await p.click('#render');
  await p.waitForFunction(()=>document.querySelector('#files a')||/aborted|tamamlanamadı/.test(document.querySelector('#status').textContent),null,{timeout:95000});
  console.log(await p.innerText('#status'));
  const dl=p.waitForEvent('download');await p.click('#files a');await (await dl).saveAs(dir+'/quiz.mp4');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
