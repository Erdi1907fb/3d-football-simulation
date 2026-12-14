'use strict';
// V323: league identity on every weekly-match mode (carball, penalties, crossbar, one-on-one, giant foosball,
// foot tennis, football bowling, foot basketball). The small table and the lite SekmeMatch must stay in step with
// the 11v11 broadcast data; every mode page loads the helper and its scoreboard reads ?theme=.
const A = require('node:assert/strict'), fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const LI = require(root + '/assets/league-identity.js'), B = require(root + '/assets/broadcast.js'), M = require(root + '/assets/match.js');
const keys = Object.keys(B.themes).filter(k => k !== 'concept');
A.deepEqual([...LI.keys].sort(), [...keys].sort(), 'same competitions as the broadcast themes');
for (const k of keys) for (const lang of ['tr', 'en']) {
  const t = LI.theme(k, lang);
  A.equal(t.name, B.competitionName({ competitionId: k }, lang), k + ' ' + lang + ' name');
  A.equal(t.accent, B.themes[k].accent, k + ' accent'); A.equal(t.dark, B.themes[k].dark, k + ' dark');
  const icons=B.visualAssets({competitionId:k});
  for(const icon of [icons.competitionIconLight,icons.competitionIconDark,t.logo]) A.ok(fs.existsSync(root+'/'+icon.split('?')[0]),k+' logos');
}
A.equal(LI.theme('tr.1', 'tr').upper, 'TRENDYOL SÜPER LİG'); A.equal(LI.theme('tr.1', 'en').upper, 'TRENDYOL SUPER LIG');
A.equal(LI.theme('ucl', 'tr').upper, 'UEFA ŞAMPİYONLAR LİGİ'); A.equal(LI.theme('ucl', 'en').upper, 'UEFA CHAMPIONS LEAGUE');
A.equal(LI.theme('concept', 'tr'), null); A.equal(LI.theme('next90', 'tr'), null); A.equal(LI.theme('__proto__', 'tr'), null);
A.equal(LI.fromLocation('?theme=uel&lang=en', 'en').name, 'UEFA Europa League'); A.equal(LI.fromLocation('?home=1', 'tr'), null);
A.equal(LI.label(LI.theme('en.1', 'tr'), 'PENALTILAR'), 'PREMIER LİG · PENALTILAR'); A.equal(LI.label(null, 'PENALTIES'), 'PENALTIES');
// lite SekmeMatch (car football page) == match.js for the scoreboard helpers
const g = {}; g.globalThis = g; vm.createContext(g); vm.runInContext(read('assets/domestic-cups.js'),g); vm.runInContext(read('assets/broadcast-lite.js'), g);
for (const k of [...keys, 'concept', 'world']) for (const lang of ['tr', 'en']) A.equal(g.SekmeMatch.competitionName({ competitionId: k }, lang), M.competitionName({ competitionId: k }, lang));
for (const n of ['Süper Lig', 'Premier League', 'UEFA Champions League', 'Champions League', 'x']) A.equal(g.SekmeMatch.competitionKey(n), M.competitionKey(n), n);
for (const m of [0, 3.5, 44.99, 90, 92.2]) A.equal(g.SekmeMatch.clock(m), M.clock(m));
// the lite stack draws the league scoreboard
const h = {}; h.globalThis = h; h.window = h; vm.createContext(h);
for (const f of ['domestic-cups','broadcast-lite', 'scoreboard-names', 'domestic-broadcast', 'broadcast', 'league-identity']) vm.runInContext(read('assets/' + f + '.js'), h);
A.ok(h.SekmeBroadcast.competitionLive && h.Next90LeagueIdentity.board);
A.ok(/st\.clockLabel\?\?M\.clock\(st\.minute\)/.test(read('assets/domestic-broadcast.js')), 'domestic boards take a mode clock cell');
// every weekly mode page loads the helper before its UI, and the UI reads the league
const pages = { carball: 'carball-ui', penalty: 'penalty-ui', crossbar: 'freekick-ui', shootout: 'freekick-ui', foosball: 'foosball-ui', footvolley: 'footvolley-ui', bowling: 'footvolley-ui', footbasket: 'footvolley-ui' };
for (const [pg, ui] of Object.entries(pages)) {
  const html = read(pg + '.html'), a = html.indexOf('assets/league-identity.js'), b = html.indexOf('assets/' + ui + '.js');
  A.ok(a > 0 && b > a, pg + ': league-identity.js before ' + ui + '.js');
}
for (const ui of ['carball-ui', 'penalty-ui', 'freekick-ui', 'foosball-ui', 'footvolley-ui']) A.ok(/Next90LeagueIdentity/.test(read('assets/' + ui + '.js')), ui + ' uses the league identity');
A.ok(/league\?league\.accent/.test(read('assets/footbasket-presentation.js')), 'foot basketball board');
A.ok(/scoreboard-names\.js[\s\S]*domestic-broadcast\.js[\s\S]*broadcast\.js/.test(read('carball.html')), 'car football loads the league scoreboard');
// V324: the league header gets its own band (rows pushed down) so it never touches the team rows
A.ok(/dy=lg\?16:0[\s\S]*yy=y\+52\+dy\+i\*58/.test(read('assets/footvolley-ui.js')), 'foot tennis header band');
A.ok(/dy=lg\?14:0[\s\S]*yy=y\+71\+dy\+side\*62/.test(read('assets/footvolley-ui.js')), 'bowling header band');
A.ok(/dy=league\?14:0[\s\S]*yy=y\+72\+dy\+i\*60/.test(read('assets/footbasket-presentation.js')), 'foot basketball header band');
A.ok(/dy=league\?14:0[\s\S]*yy=y\+58\+dy\+i\*44[\s\S]*by=y\+136\+\(league\?14:0\)/.test(read('assets/foosball-ui.js')), 'foosball header band');
// the weekly page passes the fixture's competition to every mode
A.ok(/'&theme='\+encodeURIComponent\(fx\.competitionId\)/.test(read('assets/app.js')));
console.log('v323 league identity ok · ' + keys.length + ' competitions × 8 modes');
