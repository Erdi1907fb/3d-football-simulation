// Input JSONL [league directory, slug, base64 WebP] from football-logos/football-crests
// 888c1d32427105fed18919e012da441d1212b431, clubs/*/*.png, trim and fit 96px.
const fs=require('fs'),z=require('zlib');
const pack=(name,obj)=>fs.writeFileSync('assets/quiz/'+name+'.json',JSON.stringify(z.gzipSync(JSON.stringify(obj),{mtime:0}).toString('base64')));
const facts=JSON.parse(z.gunzipSync(Buffer.from(require('../assets/quiz/facts.json'),'base64')));
const norm=n=>n.normalize('NFD').toLowerCase().replace(/ı/g,'i').replace(/ø/g,'o').replace(/\b(fc|sc|ac|fk|afc|cf|sk|sv|club|rc|as|cd|kv|ss|ca|cf|bk|07|04|1901)\b/g,'').replace(/[^a-z0-9]/g,'');
const {createHash}=require('crypto');
const excluded=new Set(require('./quiz-audit/excluded.json'));
const approved=require('./quiz-audit/approved.json');
const overrides={'Genesis':['Génesis PN','Genesis',131282],'Juticalpa FC':['Juticalpa FC','Juticalpa',17939],'Olancho FC':['Olancho FC','Olancho',21583]};
const names=new Set(Object.keys(facts.logos).map(norm)),images=new Set(),index={},blocks=[];
const abbr=new Set('ac afc as bk ca cd cf cs csk csa cska dc fc fk gd if ifk jk kv ksv nk ogc pfc psv rc rsc sc sk ss sv tsv ud us vfb vfl rb usa ny'.split(' '));
for(const line of fs.readFileSync(process.argv[2],'utf8').trim().split('\n')){
 let [group,slug,data]=JSON.parse(line);
 if(['eng','esp','fra','ita','ger','tur','youth'].includes(group)||/^(hist-|old-|logo-|sc-paderborn|fc-schalke|sv-elversberg)/.test(slug))continue;
 let name=slug.split('-').map(w=>abbr.has(w)?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
 if(excluded.has(name))continue;
 const replacement=Object.hasOwn(overrides,name)?overrides[name]:null;
 if(replacement){
  name=replacement[0];data=fs.readFileSync(__dirname+'/quiz-audit/'+replacement[1]+'.webp','base64');
 }
 const key=norm(name);
 if(!key||names.has(key)||images.has(data)||name.length>38||!/[a-z]/i.test(name))continue;
 const digest=createHash('sha256').update(Buffer.from(data,'base64')).digest('hex');
 if(!approved[group+'/'+name])continue;
 if(approved[group+'/'+name]!==digest)throw Error('Review crest before adding: '+group+'/'+name);
 const i=images.size,b=i%16;
 names.add(key);images.add(data);index[name]=replacement?[group,b,replacement[2]]:[group,b];(blocks[b]??={})[name]=data;
}
pack('crests',index);blocks.forEach((block,b)=>pack('crest-'+b,block));console.log(images.size);
const variants=[];
for(const [name,home] of Object.entries(facts.kits)){
 const club=Object.values(require('../assets/kit-manifest.js').teams).find(t=>t.variants.home?.texture===home);
 for(const type of ['home','away','third']){
  const v=club?.variants[type];
  if(v?.layout==='fm26'&&fs.existsSync(v.texture))variants.push([name,type,v.texture]);
 }
}
pack('shirts',variants);console.log(variants.length);
