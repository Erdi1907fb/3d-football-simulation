/* Metadata-only selection: no images are requested until Scene.create. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./kit-manifest.js'));else r.SekmeKitSelection=f(r.SekmeKitManifest);})(typeof globalThis!=='undefined'?globalThis:this,function(Manifest){'use strict';
const rgb=n=>[n>>16&255,n>>8&255,n&255];
function lab(n){const c=rgb(n).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}),l=Math.cbrt(.412221*c[0]+.536333*c[1]+.051446*c[2]),m=Math.cbrt(.211903*c[0]+.680700*c[1]+.107397*c[2]),s=Math.cbrt(.088302*c[0]+.281719*c[1]+.629979*c[2]);return[100*(.210454*l+.793618*m-.004072*s),100*(1.977998*l-2.428592*m+.450594*s),100*(.025904*l+.782772*m-.808676*s)];}
function distance(a,b){const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],(x[1]-y[1])*1.5,(x[2]-y[2])*1.5);}
function colors(k){if(k.palette?.length)return k.palette;return k.style&&k.style!=='solid'&&k.style!=='sleeves'?[{color:k.shirt,weight:.55},{color:k.stripe,weight:.45}]:[{color:k.shirt,weight:1}];}
function contrast(a,b){const x=colors(a),y=colors(b),norm=p=>p.reduce((s,c)=>s+c.weight,0),direct=(p,q)=>p.reduce((s,c)=>s+c.weight*Math.min(...q.map(d=>distance(c.color,d.color))),0)/norm(p);return .75*(direct(x,y)+direct(y,x))/2+.25*distance(a.shirt,b.shirt);}
function variants(t,fallback){const record=Manifest?.teams?.[t.kitCatalogId||t.id],real=Object.values(record?.variants||{}).filter(k=>!k.variant.startsWith('gk_'));return fallback.map(k=>{const match=real.find(v=>v.variant===k.variant);return match?{...k,...match,season:record.season,source:record.source}:k;});}
function keepers(t){const record=Manifest?.teams?.[t.kitCatalogId||t.id],real=Object.values(record?.variants||{}).filter(k=>k.variant.startsWith('gk_'));return real.length?real.map(k=>({...k,season:record.season,source:record.source})): [t.kit.keeper,0x15949b,0xeac23f,0xb04a87,0x1f293b,0xe9e8e2].filter((x,i,a)=>a.indexOf(x)===i).map((shirt,i)=>({variant:'gk_'+i,shirt,stripe:shirt,shorts:shirt,socks:shirt,number:distance(shirt,0xffffff)>50?0xffffff:0x101924,style:'solid'}));}
// A striped shirt can have a large light area even if its primary swatch is dark.
function fieldContrast(a,b){
 const shirt=contrast(a,b);
 const shorts=distance(a.shorts??a.shirt,b.shorts??b.shirt);
 const socks=distance(a.socks??a.shirt,b.socks??b.shirt);
 return {shirt,overall:.82*shirt+.13*shorts+.05*socks};
}
function distinguishable(c){return c.shirt>=35&&c.overall>=36;}
function select(ts,options){
 const preferred=[options[0].find(k=>k.variant==='home')||options[0][0],options[1].find(k=>k.variant==='away')||options[1][0]];
 const safe=distinguishable(fieldContrast(...preferred));
 let chosen=preferred;
 if(!safe){
  const fallbackCost=(kit,i)=>options[i].some(k=>k.texture)&&!kit.texture?80:0;
  const candidates=options[0].flatMap(h=>options[1].map(a=>({
   kits:[h,a],difference:fieldContrast(h,a),
   cost:(h.variant==='home'?0:h.variant==='away'?20:24)+(a.variant==='away'?0:a.variant==='third'?4:7)+fallbackCost(h,0)+fallbackCost(a,1)
  })));
  const valid=candidates.filter(c=>distinguishable(c.difference));
  chosen=(valid.length?valid.sort((a,b)=>a.cost-b.cost||b.difference.overall-a.difference.overall)
   :candidates.sort((a,b)=>(b.difference.overall*3-b.cost)-(a.difference.overall*3-a.cost)))[0].kits;
 }
 for(let i=0;i<2;i++)ts[i].kit={...chosen[i]};
 const gk=ts.map(keepers),pairs=gk[0].flatMap(h=>gk[1].map(a=>({kits:[h,a],score:Math.min(contrast(h,chosen[0]),contrast(h,chosen[1]),contrast(a,chosen[0]),contrast(a,chosen[1]),contrast(h,a),distance(h.shirt,0xd9ed53),distance(a.shirt,0xd9ed53))})));
 const best=pairs.sort((a,b)=>b.score-a.score)[0];for(let i=0;i<2;i++){ts[i].kit.keeperSet={...best.kits[i]};ts[i].kit.keeper=best.kits[i].shirt;ts[i].kit.selection={contrast:Math.round(contrast(...chosen)*10)/10,preferred:safe,season:chosen[i].season||null};}return ts;
}
return{distance,colors,contrast,fieldContrast,distinguishable,variants,select,keepers};});
