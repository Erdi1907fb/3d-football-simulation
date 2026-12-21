'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const cat=require('../assets/catalog'),match=require('../assets/match'),resolver=require('../assets/club-name-match');
const league=require('../assets/seasons/pt.1.json'),windowData=require('../assets/pt-window');
const H=require('../assets/history-engine'),d=H.parse(require('../assets/history-data'),[]);
assert.equal(league.teams.length,18);
assert.equal(Object.keys(d.tables['PRT-PL']).length,7);
assert.equal(d.titles['PRT-PL'].length,53);
assert.equal(d.games['PRT-PL'][2024].length,306);
for(const t of league.teams){
 const found=resolver.resolve(cat,t.name,'Liga Portugal');
 assert(found?.logo&&fs.existsSync(found.logo),t.name);
 assert(!cat.logo(found,true).includes('thumbs/pt/'));
}
for(const m of windowData.matches){
 assert(match.isSharedReplay(m));
 assert.equal(match.competitionLogo(m),'assets/competitions/pt.1.png');
}
console.log('Portugal catalog, thumbnails, archive and shared replay OK');
