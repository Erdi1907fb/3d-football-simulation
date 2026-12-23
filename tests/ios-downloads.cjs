'use strict';
const A=require('node:assert/strict'),fs=require('fs'),V=require('../assets/video-core'),D=require('../assets/video-delivery');
(async()=>{
const legacy='sekme-export-1700000000000-aa.mp4',fresh='sekme-session-export-'+Date.now()+'-bb.mp4',stale='sekme-session-export-1700000000000-cc.mp4';
const removedEntries=[],removedKeys=[],revoked=[];
const env={navigator:{userAgent:'iPhone',storage:{getDirectory:async()=>({
 entries:async function*(){for(const n of [legacy,fresh,stale,'forecast.json','user-video.mp4'])yield[n,{kind:'file'}];},
 removeEntry:async n=>removedEntries.push(n)
})}},localStorage:{removeItem:k=>removedKeys.push(k)},sessionStorage:{removeItem:k=>removedKeys.push(k)},
 fetch(){throw Error('Local video must never upload');},
 URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:u=>revoked.push(u)}};
await D.removeLegacy(env);
A.deepEqual(removedEntries,[legacy,stale]);
A.deepEqual(removedKeys,['next90.ready-downloads.v1','next90.pending-download.v1']);
let removed=0;
const blob=new Blob(['encoded MP4']),result=await D.prepare({blob,dispose:async()=>{removed++;}}, {}, env);
A.equal(result.blob,blob);
A.equal(result.downloadUrl,undefined);
A.equal(D.link(env,result),'blob:test');
D.closePage(env);
await result.dispose();
A.equal(removed,1);
A.deepEqual(revoked,['blob:test']);
const media={StreamTarget:class{constructor(stream){this.stream=stream;}}},memory=await V.streamStorage({navigator:{}},media,{ios:true,maxBytes:1e9}),writer=memory.stream.getWriter();await A.rejects(()=>writer.write({position:0,data:new Uint8Array(33*1024*1024)}),e=>e.code==='storage-unavailable');await memory.dispose();
let disk=new Uint8Array(16),terminated=0;class Worker{postMessage(m){if(m.type==='write')disk.set(new Uint8Array(m.data),m.position);queueMicrotask(()=>this.onmessage({data:{id:m.id,ok:true}}));}terminate(){terminated++;}}const root={getFileHandle:async()=>({createWritable:async()=>{throw Error('Safari worker-only OPFS')},getFile:async()=>new Blob([disk])}),entries:async function*(){},removeEntry:async()=>{}};const storage=await V.streamStorage({Worker,navigator:{storage:{getDirectory:async()=>root}}},media,{ios:true,maxBytes:100});A.equal(storage.method,'disk-sync-worker');const w=storage.stream.getWriter();await w.write({position:4,data:Uint8Array.of(8,9)});await w.write({position:0,data:Uint8Array.of(1,2)});await w.close();A.deepEqual([...new Uint8Array(await(await storage.finish()).arrayBuffer())].slice(0,6),[1,2,0,0,8,9]);await storage.dispose();A.equal(terminated,1);
for(const name of['penalty-ui','freekick-ui','japon-ui','competition-ui','season-ui']){const s=fs.readFileSync('assets/'+name+'.js','utf8');A(s.includes('onFramesComplete:'),name+' releases GPU before finalization');A(/SekmeVideo.resultUrl\((result|video)\)/.test(s),name+' uses shared delivery');}for(const file of['index.html','penalty.html','freekick.html','japon-kale.html','competition.html']){const s=fs.readFileSync(file,'utf8');A(s.indexOf('video-transfer.js')<s.indexOf('video-delivery.js'));A(s.indexOf('video-delivery.js')<s.indexOf('video-core.js'));A.equal((s.match(/src="assets\/video-transfer.js/g)||[]).length,1);}
const protectedFile='sekme-export-1700000000000-aa.mp4',oldTemp='sekme-export-1700000000000-bb.mp4',cleaned=[];await V.cleanupStorage({entries:async function*(){yield[protectedFile,{}];yield[oldTemp,{}]},removeEntry:async n=>cleaned.push(n)},Date.now()+3*3600000,new Set([protectedFile]));A.deepEqual(cleaned,[oldTemp],'protected active temporary file survives stale-file cleanup');
console.log(JSON.stringify({pass:true,localDownload:true,legacyHistoryRemoved:true,disposesAfterLeaving:true,safariWorkerStorage:true,memoryCeiling:true}));})().catch(e=>{console.error(e);process.exit(1)});
