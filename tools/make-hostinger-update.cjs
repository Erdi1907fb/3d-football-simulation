/* Small self-contained canonical-file updater. No private key is printed or
 * committed. Explicit base manifest prevents re-uploading model packs. */
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),build=Number(fs.readFileSync(root+'/VERSION','utf8').replace(/\D/g,'')),arg=(flag,otherwise)=>{const i=process.argv.indexOf(flag);return i<0?otherwise:process.argv[i+1];},base=Number(arg('--base',build-1)),landing=arg('--landing','index.html'),outDir=path.resolve(root,arg('--out',`docs/ai/research/update-v${build}`));
if(!Number.isInteger(build)||!Number.isInteger(base)||base<1||base>=build)throw Error('Expected an older --base build');if(!/^[a-z0-9-]+\.html$/.test(landing)||!fs.existsSync(root+'/'+landing))throw Error('Unknown landing page');if(!outDir.startsWith(root+'/docs/ai/research/'))throw Error('Use a docs/ai/research output folder');
const old=JSON.parse(fs.readFileSync(root+`/assets/release-v${base}.json`)).files,current=JSON.parse(fs.readFileSync(root+`/assets/release-v${build}.json`)).files,paths=Object.keys(current).filter(p=>old[p]!==current[p]);paths.push('VERSION',`assets/release-v${build}.json`);
for(const rel of paths)if(rel.includes('..')||rel.startsWith('data/')||/(^|\/)(?:config\.php|\.env(?:\.|$)|[._-]?(?:private|secrets?|credentials?)(?:[.\/_-]|$))/i.test(rel)||!/^VERSION$|^[a-zA-Z0-9_-]+\.(html|php)$|^assets\/[a-zA-Z0-9_./-]+\.(js|css|json)$|^assets\/(?:competitions\/(?:pt\.1|gr\.1|sa\.(?:super|1))|logos\/(?:pt|fm|guest)\/[0-9]{3,6})\.png$|^assets\/competitions\/(?:tr|en|it|de|fr|es)\.(?:cup|super|efl|fa|shield)\.png$|^assets\/next90sim-avatar\.svg$|^assets\/audio\/crowd-goal\.mp3$|^future\/[a-zA-Z0-9_-]+\.js$|^server\/(?:analysis|passing-profiles|misli-lineups|nesine-sources|sofascore-lineups|bench-policy|season-data|lib|availability|bulletin|live-sources|sources|big-matches|read-cache|coupons|iddaa|iddaa-lineups|player-lineups|coupon-analysis|iddaa-insight|week-forecast|forecast-review|lineup-freshness|lineup-selection|player-sources|finished-matches|forecast-lock|video-downloads|live-review|basketball|score-calibration|video-review|cup-archive|cup-review|bsd-provider|goal-details|score-engine)\.php$/.test(rel))throw Error('Unapproved deployment path: '+rel);
const files=Object.fromEntries(paths.map(p=>{const b=fs.readFileSync(root+'/'+p);if(current[p]&&sha(b)!==current[p])throw Error('Regenerate the release manifest: '+p);return[p,{sha256:sha(b),content:b.toString('base64')}];})),payload=zlib.gzipSync(JSON.stringify({files,manifest:current}),{level:9}),keyPath=process.env.NEXT90_UPDATE_KEY_FILE||`/tmp/next90-v${build}-install-key.txt`;
const key=fs.existsSync(keyPath)?fs.readFileSync(keyPath,'utf8').trim():crypto.randomBytes(12).toString('hex');if(!/^[a-f0-9]{24}$/.test(key))throw Error('Bad private key');fs.writeFileSync(keyPath,key,{mode:0o600});
const motionFile=arg('--private-motion',null);
const motion=motionFile?sealMotion(motionFile,key):{cipher:'',iv:'',tag:''};
function sealMotion(file,key){
 const source=fs.realpathSync(file);
 if(source.startsWith(root+path.sep))throw Error('Private motion must be outside Git');
 const profile=JSON.parse(fs.readFileSync(source,'utf8'));
 if(profile.schema!==1||profile.samples!==64||!profile.gaits?.run||!profile.gaits?.sprint||!profile.jumpBalance)throw Error('Unsupported private motion profile');
 const data=Buffer.from(JSON.stringify(profile));
 if(data.length>150000)throw Error('Private motion profile is too large');
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',crypto.createHash('sha256').update('next90-motion:'+key).digest(),iv);
 const value=Buffer.concat([cipher.update(data),cipher.final()]);
 return {cipher:value.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64')};
}
const replacements={MOTION_CIPHER:motion.cipher,MOTION_IV:motion.iv,MOTION_TAG:motion.tag,BUILD:String(build),BASE:String(base),LANDING:landing,KEY_HASH:sha(key),PAYLOAD_HASH:sha(payload),PAYLOAD:payload.toString('base64')},template=fs.readFileSync(root+'/tools/deploy/hostinger-update.php.in','utf8'),php=template.replace(/@@([A-Z_]+)@@/g,(_,k)=>{if(!(k in replacements))throw Error('Unknown template marker '+k);return replacements[k];});fs.mkdirSync(outDir,{recursive:true});const out=outDir+`/next90-update-v${build}.php`;fs.writeFileSync(out,php,{mode:0o644});console.log(JSON.stringify({build,base,file:path.relative(root,out),files:paths.length,bytes:Buffer.byteLength(php),secretFile:keyPath}));
