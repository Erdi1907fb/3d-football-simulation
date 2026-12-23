/* The car football studios share the same original leather-ball contact sound. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90CarBallAudio=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
function hitSamples(rate=48000){const n=Math.round(rate*.35),o=new Float32Array(n);let s=7;for(let i=0;i<n;i++){const t=i/rate;s=(s*1103515245+12345)>>>0;const noise=(s/2147483648-1)*Math.exp(-t*90);o[i]=(Math.sin(2*Math.PI*(120-60*Math.min(1,t/.15))*t)*Math.exp(-t*16)*1.1+noise*.7);}let p=0;for(const v of o)p=Math.max(p,Math.abs(v));for(let i=0;i<n;i++)o[i]=o[i]/p*.9;return o;}
function whistleCue(event){
 if(event.type==='kickoff')return{at:event.at+Math.max(0,(event.wait??0)-.1),type:'kickoff',audioKey:'whistleStart',audioGain:.6};
 if(event.type==='fulltime')return{at:event.at,type:'fulltime',audioKey:'whistleFull',audioGain:.8};
 return null;
}
return{samples:hitSamples,whistleCue,buffer(ac){const data=hitSamples(ac.sampleRate),b=ac.createBuffer(1,data.length,ac.sampleRate);b.getChannelData(0).set(data);return b;}};});
