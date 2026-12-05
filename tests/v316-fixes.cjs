// V316: big clubs bring a bigger atmosphere (whole ground at home, a large away end away) and goals use a wider mix of
// finishes. Presentation only: scores, scorers and minutes are unchanged.
const A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), P = require(root + '/assets/match-presentation.js');
const M = require(root + '/assets/match.js'), E = require(root + '/assets/competition-engine.js'), R = require(root + '/assets/club-rosters-v75.json');

// 1) Big clubs: home -> level up for the whole ground, away -> their end only; derbies keep their own profile.
const fx = (h, a, c = 'tr.1') => ({ competitionId: c, home: { name: h }, away: { name: a } });
const away = P.profile(fx('Başakşehir', 'Fenerbahçe')), home = P.profile(fx('Fenerbahçe', 'Kasımpaşa'));
A.deepEqual(away.clubs, [false, true]); A.equal(away.level, 1.06);
A.deepEqual(home.clubs, [true, false]); A.equal(home.level, 1.18);
for (const [h, a] of [['Barcelona', 'Getafe'], ['Liverpool', 'Brentford'], ['Galatasaray', 'Alanyaspor']]) A(P.profile(fx(h, a))?.clubs?.[0], 'big club: ' + h);
A.deepEqual(P.profile(fx('Kasımpaşa', 'Alanyaspor')).clubs, [false, false]);
A.deepEqual(P.clubsOf({ competitionId: 'fifa.world', home: { name: 'Türkiye' }, away: { name: 'Spain' } }), [false, false], 'national teams untouched');
const r = P.reaction({ matchPresentation: away, presentationTime: 1, phase: 'ceremony', events: [] });
A.deepEqual(r.clubs, [false, true]); A.equal(r.clubOpening[0], false);

// 2) Scene: a big away club fills the whole away end (flags, seats), never in penalty / supporter modes.
const scene = fs.readFileSync(root + '/assets/scene.js', 'utf8');
A(/function bigAwayEnd\(p\)\{return p\.x>58&&p\.z>-12;\}/.test(scene), 'away end region');
A(/venue\.bigAway&&bigAwayEnd\(p\)\?1-venue\.host:venue\.host/.test(scene), 'away end seats go to the away club');
A(/!options\.penaltyCrowd&&!Number\.isInteger\(options\.competitionSupporter\)\?\{\.\.\.v,bigAway:true\}/.test(scene), 'bigAway only in ordinary matches');
A(/fanBig\?82:32/.test(scene) && /occasion\.clubOpening\?\.\[team\]/.test(scene), 'club fans chant / flares');

// 3) Finish mix: fewer identical side-foot finishes, penalties unchanged, results unchanged.
const pairs = [['432', '436'], ['1895', '997'], ['86', '83']].filter(([a, b]) => R.teams[a] && R.teams[b]);
const fin = {}; let goals = 0;
for (const [a, b] of pairs) for (const seed of [1, 2, 3, 4]) {
  const en = [a, b].map(id => E.entry(R, id)), m = M.create(seed, { ...E.analysePair(...en, seed), mode: 'official' });
  for (const c of m.chances) if (c.result === 'goal') { goals++; fin[c.finish] = (fin[c.finish] || 0) + 1; if (c.pattern === 'penalty') A.equal(c.finish, 'placed'); }
}
A(goals > 20, 'goals sampled');
A((fin.placed || 0) / goals < .4, 'placed share ' + JSON.stringify(fin));
A((fin.driven || 0) >= 4 && (fin.curl || 0) >= 4, 'driven and curled finishes appear ' + JSON.stringify(fin));
const ai = fs.readFileSync(root + '/assets/football-ai.js', 'utf8');
A(/c\.finish==='chip'&&\(!c\.oneOnOne\|\|!\(c\.keeperRush>1\.1\)\)\)c\.finish=alt\(\)/.test(ai), 'impossible chip -> struck/bent shot too');
console.log(JSON.stringify({ pass: true, goals, fin }));
