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
 function find(rows,name,league,url,kind='team'){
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
 return {list,find,load};
});
