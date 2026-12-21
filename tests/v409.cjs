const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const code=fs.readFileSync('assets/predict-video.js','utf8');
const ink=vm.runInNewContext(code.slice(code.indexOf('  function statInk'),code.indexOf('  const font ='))+';statInk');
function lum(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
const cat=require('../assets/catalog');
const hex=n=>'#'+n.toString(16).padStart(6,'0');
let n=0;
for(const team of cat.all)for(const k of cat.kitOptions(cat.team(team))){
  for(const pair of [[k.shirt,k.stripe],[k.stripe,k.shirt]]){
    if(!pair.every(Number.isInteger))continue;
    const {number,outline}=ink(pair.map(hex));
    assert((lum(number)+.05)/(lum('#0a1326')+.05)>7);
    assert((lum(number)+.05)/(lum(outline)+.05)>3);
    n++;
  }
}
assert(n>500);
console.log('V409 contrast OK',n);
