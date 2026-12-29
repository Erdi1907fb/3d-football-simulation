(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.Next90CrestLibrary=factory(root.document);
})(globalThis,function(doc){
 'use strict';
 let cache,until=0;
 const norm=s=>String(s||'').trim().toLocaleLowerCase('tr-TR');
 const valid=url=>/^https:\/\/smart-images\.iddaa\.com\/soccer-(team|league)-logo\/[\w-]+\.png$/i.test(url)&&!url.includes('9c63a624-6677-483a-80b2-3e13d7b096ed');
 function list(){
   if(!cache||Date.now()>until){
     until=Date.now()+60000;
     const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2500);
     cache=fetch('logos.php',{signal:ctrl.signal}).then(r=>r.json()).then(data=>Object.entries(data)
       .filter(([id,r])=>/^[a-f0-9]{64}$/.test(id)&&valid(r.url))
       .map(([id,r])=>({...r,src:r.ready?'logos.php?id='+id:r.url}))).catch(()=>[]).finally(()=>clearTimeout(timer));
   }
   return cache;
 }
 // Saudi, Greek, Dutch, Belgian and Scottish clubs ship with the site; every source spells them differently (see idl_guest_club in PHP).
 const guests=new Map();
 for(const [id,names] of [
   [817,'nassr nasr'],
   [929,'hilal'],
   [8346,'ahli ahlijeddah'],
   [2276,'ittihad ittihadjeddah itihad'],
   [793,'shabab shababriyadh'],
   [8363,'ettifaq ittifaq etifaq'],
   [18459,'taawoun taawon taawun'],
   [13033,'fateh fath fatah'],
   [21827,'fayha feiha faiha'],
   [21964,'hazem hazm'],
   [21829,'khaleej khaleejsaihat khalij'],
   [22028,'kholood khlood khulood kholoud khuloud'],
   [21965,'riyadh riyad'],
   [22022,'qadsiah qadisiyah qadisiyya qadsiya qadisiya qadisiah'],
   [131746,'diriyah diraiyah diriya'],
   [130899,'neom neomsports'],
   [21446,'faisaly faisaliharmah faisali'],
   [21833,'abha'],
   [11431,'panetolikos paneitolikos gfspanetolikos'],
   [2575,'iraklis potiraklis iraklisthessaloniki'],
   [132429,'kalamata pskalamata'],
   [11553,'aris aristhessaloniki'],
   [8354,'asteras asterastripoli asterastripolis asterasaktor'],
   [20043,'volos volosnps'],
   [1010,'ofi oficrete'],
   [21969,'kifisia aekifisia kifissia'],
   [5276,'levadiakos'],
   [6790,'atromitos atromitosathens apsatromitosathinon'],
   [605,'paok paokthessaloniki paoksaloniki'],
   [435,'olympiacos olympiakos olympiacospiraeus'],
   [887,'aekathens aekatina'],
   [443,'panathinaikos'],
   ['nl/2726','adodenhaag denhaag'],
   ['nl/140','azalkmaar az alkmaar'],
   ['nl/139','ajax ajaxamsterdam afcajax'],
   ['nl/2566','excelsior excelsiorrotterdam sbvexcelsior'],
   ['nl/145','groningen'],
   ['nl/152','twente twenteenschede'],
   ['nl/153','utrecht'],
   ['nl/142','feyenoord feyenoordrotterdam'],
   ['nl/143','fortunasittard'],
   ['nl/3706','goaheadeagles goaheadeaglesdeventer'],
   ['nl/146','heerenveen'],
   ['nl/147','necnijmegen nec nijmegen'],
   ['nl/2565','peczwolle zwolle'],
   ['nl/148','psveindhoven psv'],
   ['nl/3736','cambuur cambuurleeuwarden'],
   ['nl/151','spartarotterdam'],
   ['nl/3735','telstar telstar1963'],
   ['nl/156','willemii willemiitilburg willem2 willem2tilburg'],
   ['be/441','anderlecht rscanderlecht'],
   ['be/17544','antwerp royalantwerp rantwerp antwerpen royalantwerpfcb'],
   ['be/3610','cerclebrugge cerclebruggeksv cercle'],
   ['be/570','brugge bruggekv brugges clubbruggekv'],
   ['be/3611','kaagent gent aagent'],
   ['be/5786','kvkortrijk kortrijk'],
   ['be/7879','kvmechelen mechelen yrkvmechelen'],
   ['be/606','westerlo kvcwesterlo vcwesterlo'],
   ['be/22269','lommel lommelsk lommelunited'],
   ['be/5579','ohleuven oudheverleeleuven oudheverlee ohl'],
   ['be/131235','lalouviere raallalouviere raal'],
   ['be/938','genk krcgenk racinggenk racingclubgenk'],
   ['be/3616','charleroi rcharleroi royalcharleroi sportingcharleroi rcsportingcharleroi rcharleroisc'],
   ['be/936','sttruidense sinttruidense sinttruiden sttruiden sinttruidensevv sttruidensevv stvv struidense'],
   ['be/559','standardliege standard standardliegeois standardluik rstandardliege royalstandardliege standarddeliege'],
   ['be/5807','unionsaintgilloise unionstgilloise unionsg royaleunionsaintgilloise unionstgilles royaleunionsg royaleunionstgilloise usgilloise unionstgillis'],
   ['be/13450','beveren skbeveren waaslandbeveren'],
   ['be/4691','zultewaregem svzultewaregem'],
   ['sco/263','aberdeen'],
   ['sco/256','celtic celticglasgow glasgowceltic'],
   ['sco/261','dundee'],
   ['sco/264','dundeeunited dundeeutd dundeeu'],
   ['sco/254','falkirk'],
   ['sco/262','hearts heartofmidlothian heartmidlothian heartofmidl'],
   ['sco/258','hibernian hibs hibernianedinburgh'],
   ['sco/260','kilmarnock'],
   ['sco/266','motherwell'],
   ['sco/257','rangers glasgowrangers rangersglasgow'],
   ['sco/267','stjohnstone saintjohnstone'],
   ['sco/250','stmirren saintmirren']
 ])for(const n of names.split(' '))guests.set(n,'assets/logos/'+(typeof id==='number'?'guest/':'')+id+'.png');
 function guest(name){
   const key=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ')
     .replace(/\b(?:al|fc|sfc|sc|nfc|club|saudi|ksa|pae)\b/g,'').replace(/ /g,'');
   return guests.get(key)||null;
 }
 function find(rows,name,league,url,kind='team'){
   const own=kind==='team'&&guest(name);
   if(own)return {name,url:'',kind,leagues:[],ready:true,src:own};
   if(valid(url))return rows.find(r=>r.url===url&&r.kind===kind);
   const matches=rows.filter(r=>r.kind===kind&&norm(r.name)===norm(name));
   const scoped=matches.filter(r=>r.leagues.some(l=>norm(l)===norm(league)));
   return scoped.length===1?scoped[0]:matches.length===1?matches[0]:null;
 }
 async function load(rows,name,league,url,read,kind='team'){
   const item=find(rows,name,league,url,kind);
   if(item?.ready){const img=await read(item.src);if(img)return img;}
   return read(valid(url)?url:item?.url);
 }
 const panel=doc?.getElementById('crestLibrary');
 if(panel){
   const search=doc.getElementById('crestSearch'),box=doc.getElementById('crestRows');
   async function render(){
     const rows=await list(),query=norm(search.value);
     box.replaceChildren();
     const cups=Object.values(globalThis.Next90Cups||{}).map(c=>({name:c.tr,leagues:[c.en],ready:true,src:c.logo}));
     for(const r of [...cups,...rows].filter(r=>norm([r.name,...r.leagues].join(' ')).includes(query))){
       const link=doc.createElement('a'),im=doc.createElement('img');
       link.style.cssText='display:flex;align-items:center;gap:12px;padding:8px;border-bottom:1px solid #34515b';
       im.loading='lazy';im.width=im.height=40;im.style.cssText='object-fit:contain;background:white;border-radius:6px;padding:3px';
       im.src=r.src;im.alt='';
       link.href=r.src+(r.ready&&r.url?'&download=1':'');
       if(r.ready)link.download=r.name+'.png';
       else {link.target='_blank';link.rel='noreferrer';}
       link.append(im,doc.createTextNode([r.name,...r.leagues.filter(l=>l&&l!==r.name)].join(' · ')+(r.ready?' ↓':' ↗')));
       box.append(link);
     }
   }
   panel.ontoggle=()=>{if(panel.open){until=0;render();}};
   search.oninput=render;
 }
 return {list,find,load,guest};
});
