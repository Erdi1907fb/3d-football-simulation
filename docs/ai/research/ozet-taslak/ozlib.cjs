const {chromium}=require('playwright'),fs=require('fs');
exports.open=async(w=720,h=1280,extra)=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:900,height:700}});p.on('pageerror',e=>console.log('PAGE',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text().slice(0,200))});
 await p.route('**/api.php**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"today":"2026-12-27","matches":[],"dates":[]}'}));
 await p.goto('http://127.0.0.1:8773/index.html',{waitUntil:'load'});await p.waitForFunction(()=>window.SekmeScene&&window.SekmeMatch&&window.SekmeVideo);
 if(extra)await extra(p);
 const payload=JSON.parse(fs.readFileSync(__dirname+'/ozet/live/rep-6a1e94.json'));
 await p.evaluate(async({payload,w,h})=>{
  const T=THREE;const teams=SekmeCatalog.pair(payload.home||payload.fixture.home,payload.away||payload.fixture.away);window.oz={payload,teams,w,h};
  oz.gl=document.createElement('canvas');oz.r=new T.WebGLRenderer({canvas:oz.gl,antialias:true,alpha:false,preserveDrawingBuffer:true});oz.r.outputColorSpace=T.SRGBColorSpace;oz.r.toneMapping=T.ACESFilmicToneMapping;oz.r.toneMappingExposure=1.08;SekmeGraphics.configureRenderer(oz.r,T,'high');oz.r.setPixelRatio(1);oz.r.setSize(w,h,false);
  oz.cv=document.createElement('canvas');oz.cv.width=w;oz.cv.height=h;oz.cx=oz.cv.getContext('2d');
 },{payload,w,h});return{b,p};};
