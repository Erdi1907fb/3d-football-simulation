'use strict';
// V447: a second cover image (lit badges just before the collision) next to the classic one, for every layout.
const A=require('assert/strict'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/',read=f=>fs.readFileSync(root+f,'utf8');
const P=require(root+'assets/predict-engine.js'),PV=require(root+'assets/predict-video.js');
const gradient={addColorStop(){}},clubs=[['Galatasaray','Fenerbahçe'],['Arsenal','Chelsea'],['Barcelona','Sevilla'],['Beşiktaş','Trabzonspor'],['Liverpool','Everton']];
function paper(){
 const texts=[],images=[],stack=[];let m=[1,0,0,1,0,0];
 const at=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
 const mul=(a,b,c,d,e,f)=>{m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]};
 const own={canvas:{width:1080,height:1920},save(){stack.push(m)},restore(){m=stack.pop()||m},setTransform(a,b,c,d,e,f){m=[a,b,c,d,e,f]},translate(x,y){mul(1,0,0,1,x,y)},scale(x,y){mul(x,0,0,y,0,0)},rotate(r){mul(Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0)},transform:mul,
  measureText:s=>({width:String(s).length*12,actualBoundingBoxAscent:10,actualBoundingBoxDescent:3}),fillText(s,x,y){texts.push([String(s),...at(x,y)])},drawImage(im,...a){const [x,y,w,h]=a.length>4?a.slice(4):a;images.push({im,a:at(x,y),b:at(x+(w??im.width),y+(h??im.height))})},
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,createConicGradient:()=>gradient,createPattern:()=>null,getLineDash:()=>[],getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})};
 return {texts,images,ctx:new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})};
}
const crests=Object.fromEntries(clubs.flat().map(n=>[n,{width:100,height:100,complete:true,name:n}]));
const story=(goals=[])=>({goals,events:[],shots:[],added:[2,4],points:Array.from({length:91},(_,m)=>[m,m%9-4]),momentum:Array.from({length:91},()=>.1)});
const pred=([home,away],i,competition)=>({match:{home,away,competition,kickoff:'2026-12-29T18:00:00Z'},score:[2,1],info:{lh:1.6,la:1.1},story:{...story([{side:0,min:20+i,scorer:'A'},{side:1,min:40+i,scorer:'B'},{side:0,min:70+i,scorer:'C'}])},seed:i+1});
const cover=(spec,kind)=>{const show=PV.createShow({speed:1,lang:'tr',crests,...spec});A.equal(typeof show.drawCover,'function');A.equal(typeof show.drawClashCover,'function');const p=paper();show[kind](p.ctx);return p};
const badges=(p,name)=>p.images.filter(q=>q.im.name===name).map(q=>Math.abs(q.b[0]-q.a[0])).sort((a,b)=>b-a)[0]||0;
const inside=(p,what)=>{for(const q of p.images.filter(q=>q.im.name))A(Math.min(q.a[0],q.b[0])>20&&Math.max(q.a[0],q.b[0])<1060&&Math.min(q.a[1],q.b[1])>240&&Math.max(q.a[1],q.b[1])<1680,what+': badge inside the 3:4 profile crop')};

for(const lang of ['tr','en']){
 for(const singleView of ['pressure','classic']){
  const spec={preds:[pred(clubs[0],0)],layout:'single',singleView,lang},one=cover(spec,'drawClashCover'),old=cover(spec,'drawCover');
  inside(one,'single '+singleView);for(const n of clubs[0])A(badges(one,n)>badges(old,n)*1.6,'single '+singleView+': large badges '+badges(one,n)+'/'+badges(old,n));
 }
 for(const count of [2,5]){
  const spec={preds:clubs.slice(0,count).map((c,i)=>pred(c,i)),layout:'multi',lang},many=cover(spec,'drawClashCover'),old=cover(spec,'drawCover');
  inside(many,'board '+count);for(const n of clubs.slice(0,count).flat())A(badges(many,n)>badges(old,n),'board: larger badges');
 }
 const preds=clubs.slice(0,4).map((c,i)=>pred(c,i)),groups=[{competition:{id:'tr.1',tr:'Süper Lig',en:'Super Lig',theme:P.theme('Trendyol Süper Lig')},indices:[0,3]},{competition:{id:'en.1',tr:'Premier Lig',en:'Premier League',theme:P.theme('Premier League')},indices:[1,2]}];
 for(const finished of [false,true]){
  const mixed=cover({preds,groups,layout:'mixed',finished,lang},'drawClashCover');
  A(mixed.texts.some(t=>t[0]===(lang==='tr'?'MAÇ GÜNÜ':'MATCH DAY')&&t[1]<300&&t[2]<520),'several leagues: Match Day at the top left');inside(mixed,'mixed');
 }
}
/* final-score-only matches never show the result on the lit cover */
const bare={match:{home:'Arsenal',away:'Chelsea'},score:[4,3],info:{lh:1.6,la:1.1},story:{goals:[],events:[],shots:[],added:[0,0],points:[],momentum:[],summaryOnly:true}};
const secret=cover({preds:[bare],layout:'single',singleView:'pressure',finished:true},'drawClashCover');A(!secret.texts.some(t=>/^[43]$/.test(t[0])),'score stays secret');

const ui=read('assets/predict-ui.js'),page=read('tahmin.html');
for(const id of ['prCover','prCoverCrests','prDownloadCover','prDownloadCrests'])A(page.includes('id="'+id+'"')&&ui.includes("$('"+id+"')"),id);
A(ui.includes("'-cover-logos.png' : '-cover.png'"),'two different file names');A(/cover: \['Kapak indir · Klasik/.test(ui)&&/coverCrests: \['Kapak indir · Parlayan logolar/.test(ui),'both covers are named');
console.log('V447 lit badge cover beside the classic one OK');
