const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const window={SekmeCatalog:require('../assets/catalog'),SekmeKitSelection:require('../assets/kit-selection'),Next90ClubMatch:require('../assets/club-name-match')};
const source=fs.readFileSync('assets/predict-ui.js','utf8');
const club=vm.runInNewContext(source.slice(source.indexOf('  const kitChoices'),source.indexOf('  function showKitControls'))+';clubKits',{window,crests:{},crestPalette:()=>[]});
for(const [home,away] of [['Kasımpaşa','Fenerbahçe'],['Athletic Bilbao','Real Betis'],['Barcelona','Real Madrid'],['A','B']]){
 const m={home,away},v=club(m);
 console.log(home,away,v.kits,v.options.map(x=>x.length));
 assert.notEqual(v.kits[0][1],v.kits[1][1]);
 for(const i of [0,1])for(const k of v.options[i]){
   v.choices[i]={variant:k.variant,order:k.order};
   assert.deepEqual(club(m).pair[i],k);
 }
}
const catalog=window.SekmeCatalog, d=window.SekmeKitSelection.distance;
const palettes=catalog.all.map(t=>club({home:t.name,away:'B'}).options[0]);
const choose=vm.runInNewContext(source.slice(source.indexOf('  function choosePair'),source.indexOf('  function clubKits'))+';choosePair');
let count=0,low=0;
for(let i=0;i<palettes.length;i++)for(let j=0;j<i;j++){
 if(catalog.all[i].league!==catalog.all[j].league)continue;
 const [a,b]=choose([palettes[i],palettes[j]],[{},{}],d);
 count++;
 if(d(a.fill,b.fill)<25)low++;
}
console.log({count,low});
assert(count>0);assert.equal(low,0);
