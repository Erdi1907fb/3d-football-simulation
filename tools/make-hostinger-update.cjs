// Self-contained V276/V277 -> V278 update; installation secret never enters Git.
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),build=Number(fs.readFileSync(root+'/VERSION','utf8').replace(/\D/g,''));
if(build!==278)throw Error('This reviewed installer targets V278 only');
const old=JSON.parse(fs.readFileSync(root+'/assets/release-v276.json')).files,current=JSON.parse(fs.readFileSync(root+'/assets/release-v278.json')).files,paths=Object.keys(current).filter(p=>old[p]!==current[p]);paths.push('VERSION','assets/release-v278.json');
const files=Object.fromEntries(paths.map(p=>{const b=fs.readFileSync(root+'/'+p);return[p,{sha256:sha(b),content:b.toString('base64')}];})),payload=zlib.gzipSync(JSON.stringify({files,manifest:current}),{level:9}),keyPath=process.env.NEXT90_UPDATE_KEY_FILE||'/tmp/next90-v278-install-key.txt';
const key=fs.existsSync(keyPath)?fs.readFileSync(keyPath,'utf8').trim():crypto.randomBytes(12).toString('hex');if(!/^[a-f0-9]{24}$/.test(key))throw Error('Bad private key');fs.writeFileSync(keyPath,key,{mode:0o600});
const template=fs.readFileSync(root+'/tools/deploy/hostinger-update.php.in','utf8'),php=template.replace('@@KEY_HASH@@',sha(key)).replace('@@PAYLOAD_HASH@@',sha(payload)).replace('@@PAYLOAD@@',payload.toString('base64')),out=root+'/docs/ai/research/ui-hotfix-v278/next90-update-v278.php';fs.writeFileSync(out,php);console.log(JSON.stringify({file:path.relative(root,out),files:paths.length,bytes:Buffer.byteLength(php),secretFile:keyPath}));
