'use strict';
// V437: finished matches get a short post name and a plain description, without analysis or statistics talk and without the score.
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),P=require('../assets/predict-engine');
const src=fs.readFileSync(__dirname+'/../assets/predict-ui.js','utf8');
const copy=vm.runInNewContext(src.slice(src.indexOf('  function postCopy'),src.indexOf('  function setOrderDisabled'))+';postCopy',{P,finished:true,clubName:x=>x});
const row=(home,away,id,story={goals:[{min:3,side:0}],events:[]})=>({match:{home,away,league:{id}},score:[3,2],story});
const a=row('Leeds United','Fulham FC','en.1'),b=row('Everton','Brighton & Hove Albion','en.1'),c=row('Galatasaray','Kocaelispor','tr.1');
for(const [lang,layout,preds,title] of [
 ['tr','single',[a],'Leeds United - Fulham FC | Maç Sonucu ⚽'],['en','single',[a],'Leeds United - Fulham FC | Match Result ⚽'],
 ['tr','multi',[a,b],'Premier Lig | Maç Sonuçları ⚽'],['en','multi',[a,b],'Premier League | Match Results ⚽'],
 ['tr','mixed',[a,b,c],'Maç Sonuçları ⚽'],['en','mixed',[a,b,c],'Match Results ⚽']]){
 const r=copy({finished:true,lang,layout,preds,dateLabel:'19 – 21'});A.equal(r.title,title);
 for(const p of preds)A(r.description.includes(p.match.home+' – '+p.match.away));A(r.description.includes('19 – 21'));
 A.equal(new Set(r.description.match(/#[\p{L}\p{N}]+/gu)).size,5);
 A.doesNotMatch(r.title+r.description,/3\s*[-–]\s*2|analiz|analysis|istatisti|\bstats?\b|momentum|baskı|pressure|tahmin|predict|\bbet|bahis|\boran|\bodds\b|18\+|\+18|📊|undefined|FotMob/i);
 A.match(r.description,lang==='tr'?/animasyonla/:/as an animation/);
}
A.match(copy({finished:true,lang:'tr',layout:'mixed',preds:[a,b,c],dateLabel:''}).description,/Premier Lig\nLeeds United – Fulham FC\nEverton – Brighton & Hove Albion\n\nTrendyol Süper Lig\nGalatasaray – Kocaelispor/);
A.match(copy({finished:true,lang:'tr',layout:'single',preds:[a],dateLabel:''}).description,/#PremierLig #LeedsUnited #Fulham$/);
A.match(copy({finished:true,lang:'tr',layout:'single',preds:[row('A','B','yok',{points:[]})],dateLabel:''}).description,/^⚽ A – B\n\n🎬 Maçın nasıl bittiğini[\s\S]+#MaçGünü #A #B$/);
console.log('V437 finished-match names and captions OK');
