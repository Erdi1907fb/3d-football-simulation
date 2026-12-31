/* V457 crests that sink into a dark panel (blue on navy, black on black) get a thin light rim. Drawn once per picture and panel colour; on a
 * white panel the rim is white on white, so nothing changes there. The crest itself is never recoloured. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90CrestRim=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const seen=new WeakMap(),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},light=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
const make=(w,h)=>{if(typeof document==='undefined'||!document.createElement)return null;const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function rimmed(im,w,h,ground){const N=64,probe=make(N,N),g=probe?.getContext?.('2d',{willReadFrequently:true});if(!g?.getImageData)return null;g.imageSmoothingQuality='high';g.drawImage(im,0,0,N,N);
 const d=g.getImageData(0,0,N,N).data,solid=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&d[(y*N+x)*4+3]>128;let all=0,clear=0,edge=0,edgeClear=0;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(solid(x,y)){const k=(y*N+x)*4,see=(light(d[k],d[k+1],d[k+2])+.05)/(ground+.05)>2.5;all++;if(see)clear++;if(!(solid(x-1,y)&&solid(x+1,y)&&solid(x,y-1)&&solid(x,y+1))){edge++;if(see)edgeClear++;}}
 if(all<60||!(edgeClear/edge<.40&&clear/all<.66||clear/all<.42&&edgeClear/edge<.65))return null;
 const zoom=512/Math.max(w,h),W=w*zoom,H=h*zoom,rim=11,pad=rim+2,shape=make(Math.ceil(W),Math.ceil(H)),q=shape.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(im,0,0,W,H);q.globalCompositeOperation='source-in';q.fillStyle='#f4f6fa';q.fillRect(0,0,W,H);
 const out=make(Math.ceil(W)+2*pad,Math.ceil(H)+2*pad),o=out.getContext('2d');o.imageSmoothingQuality='high';for(let i=0;i<32;i++)o.drawImage(shape,pad+rim*Math.cos(i*Math.PI/16),pad+rim*Math.sin(i*Math.PI/16));o.drawImage(im,pad,pad,W,H);return out;}
function on(im,dark='#0b1424'){if(!im||typeof im!=='object')return im;const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;if(!w||!h||im.complete===false)return im;let byGround=seen.get(im);if(!byGround)seen.set(im,byGround=new Map());if(!byGround.has(dark)){let out=null;try{const n=parseInt(String(dark).slice(1,7),16)||0;out=rimmed(im,w,h,Math.min(.03,light(n>>16&255,n>>8&255,n&255)));}catch{out=null;}byGround.set(dark,out||im);}return byGround.get(dark);}
/* the two clubs of a set of pictures; everything else in it stays as it is */
function pair(images,dark){if(!images)return images;const a=on(images[0],dark),b=on(images[1],dark);return a===images[0]&&b===images[1]?images:Object.assign({},images,{0:a,1:b});}
return{on,pair};});
