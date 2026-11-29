/* V269 crossbar "clang": synthesized ball-on-aluminium ring (inharmonic beam partials with a slight beating),
 * a short leather thump and a crack of noise. Built at runtime into an AudioBuffer of the given context, so the
 * preview and the exported MP4 use the same sound without shipping an audio file. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90CrossbarSound=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 const PARTIALS=[[612,1,1.55],[618.5,.55,1.3],[1689,.62,.95],[3311,.36,.62],[5472,.2,.38],[8170,.09,.22]];
 function samples(rate=48000,seconds=1.8){const n=Math.round(rate*seconds),out=new Float32Array(n);let seed=1234567;const noise=()=>{seed=(seed*1103515245+12345)>>>0;return seed/2147483648-1;};let lp=0;
  for(let i=0;i<n;i++){const t=i/rate;let v=0;for(const [hz,a,decay] of PARTIALS)v+=Math.sin(2*Math.PI*hz*t)*a*Math.exp(-t*4.6/decay);v*=Math.min(1,t/.0015);
   const thump=Math.sin(2*Math.PI*(95-40*Math.min(1,t/.12))*t)*Math.exp(-t*28)*1.1;lp+=(noise()-lp)*.35;const crack=lp*Math.exp(-t*160)*.9;out[i]=v*.42+thump+crack;}
  let peak=0;for(const v of out)peak=Math.max(peak,Math.abs(v));for(let i=0;i<n;i++)out[i]=out[i]/peak*.92;return out;}
 function buffer(ctx){const rate=ctx.sampleRate||48000,data=samples(rate),b=ctx.createBuffer(1,data.length,rate);b.getChannelData(0).set(data);return b;}
 return Object.freeze({samples,buffer,version:'crossbar-clang-v269'});
});
