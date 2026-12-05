// V315: no real head / photo lost to a data clash, penalty finale cheer, 5v5 video opens without a dip from black.
const A = require('node:assert/strict'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..'), H = require(root + '/assets/player-heads.js');
const man = require(root + '/assets/heads/manifest.json'), por = require(root + '/assets/faces/player-portraits.json').players;
const rosters = require(root + '/assets/club-rosters-v75.json');

// 1) Identity links are complete: the link tool has nothing left to add.
const chk = spawnSync(process.execPath, [root + '/tools/face-identity-links.cjs', '--check'], { encoding: 'utf8' });
A.equal(chk.status, 0, 'face-identity-links --check: ' + chk.stdout);

// 2) Every roster player whose head is in the registry gets it (twins excepted), in every competition.
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/[^a-z0-9]/g, '');
const byName = new Map(); for (const e of man.players) if (!e.disabledReason) for (const n of e.names) { const k = norm(n) + '|' + (e.dateOfBirth || '').slice(0, 10); byName.set(k, (byName.get(k) || 0) + 1); }
let players = 0, heads = 0; const lost = [];
for (const t of Object.values(rosters.teams)) for (const p of [...t.team.players, ...(t.team.bench || [])]) {
  players++; if (H.find(man, p)) { heads++; continue; }
  if (p.dateOfBirth && byName.get(norm(p.name) + '|' + p.dateOfBirth.slice(0, 10)) === 1) lost.push(p.name);
}
A.deepEqual(lost, [], 'exact name + birth date in the registry but no head');
const pick = (name) => { for (const t of Object.values(rosters.teams)) for (const p of [...t.team.players, ...(t.team.bench || [])]) if (p.name === name) return p; };
for (const n of ["Matthew O'Riley", 'Yéremi Pino', 'Victor Okoh Boniface', 'Orkun Kökçü', 'Chukwubuike Adamu', 'Souleymane Touré']) A(H.find(man, pick(n)), 'head for ' + n);
A.match(H.find(man, pick('Emil Højlund')).names.join(), /Emil/, 'twin: Emil keeps his own head');
A.equal(H.find(man, pick('Anouar El Azzouzi')), null, 'twin: Anouar never takes Oussama El Azzouzi');
A.equal(H.find(man, pick('Hrvoje Smolčić')), null, 'twin: Hrvoje never takes Ivan Smolčić');
// A live feed id the manifest does not know: family name + exact birth date, compatible given name.
A(H.find(man, { id: 'sofa-999', name: 'Matt O’Riley', dateOfBirth: '2000-11-21' }), 'live id + spelling variant');
A.equal(H.find(man, { id: 'sofa-998', name: 'Oscar Højlund', dateOfBirth: '2005-01-04' })?.names.some(n => /Oscar/.test(n)) ?? true, true, 'Oscar never mapped to Emil');

// 3) Photos stored under another feed id are reachable from the roster id (Son Heung-Min, national ESPN ids).
A.equal(por['espn-149945']?.name, 'Son Heung-Min'); A(por['espn-149945'].path.startsWith('assets/faces/'));
// Live lookup by name + birth date in player-faces.
const faces = fs.readFileSync(root + '/assets/player-faces.js', 'utf8');
A(/function photoEntry\(p,selected\)\{const direct=photoById/.test(faces) && /photoIndex/.test(faces), 'photo name+dob fallback');

// 4) Footvolley / national walls: a current star in a recent wall keeps his head; a 1980 namesake does not.
const walls = require(root + '/assets/national-walls.json');
const tr2020 = walls.countries.tr.find(l => l.year === 2020).players.find(p => /Kökçü/.test(p.name));
A(H.find(man, tr2020), 'Kökçü in the Türkiye 2020 wall');
const old = walls.countries.es.find(l => l.year < 1990).players.find(p => p.name === 'Marcos Alonso');
if (old) A.equal(H.find(man, old), null, '1980s Marcos Alonso is not the current one');

// 5) Penalty shootout: the winners cheer again when it is decided.
const pen = fs.readFileSync(root + '/assets/penalty-ui.js', 'utf8'), src = pen.match(/function audioEvents\(c\)\{.*?\.sort\(\(a,b\)=>a\.at-b\.at\);\}/)[0];
const audioEvents = new Function('kickContact', 'resolution', src + ';return audioEvents;')(() => .5, k => k.start + 1.2);
const ev = audioEvents({ kicks: [{ start: 1, outcome: 'goal' }, { start: 5, outcome: 'save' }], winner: 1, finaleAt: 9, duration: 15 });
A.deepEqual(ev.at(-1), { at: 9.25, type: 'ceremony_cheer', team: 1 });
A.equal(audioEvents({ kicks: [{ start: 1, outcome: 'goal' }], winner: null, finaleAt: 9, duration: 15 }).some(e => e.type === 'ceremony_cheer'), false);
A(/\['goal','ceremony_cheer'\]\.includes\(type\)\?'goal'/.test(pen), 'preview plays the cheer');

// 6) 5v5 / competition video: first exported frame is not darkened; later chapter cuts still dip.
const R = fs.readFileSync(root + '/assets/competition-renderer.js', 'utf8'), fsrc = R.match(/fade\(at\)\{.*?\}\}/)[0];
const fills = []; const self = { exportStart: 0, canvas: { width: 10, height: 10, getContext: () => ({ set fillStyle(v) { fills.push(v); }, fillRect() {} }) } };
const fade = new Function('return {' + fsrc + '}')().fade;
fade.call(self, { local: 0, chapter: { start: 0, end: 10, duration: 10 } }); A.equal(fills.length, 0, 'no dip at video start');
fade.call(self, { local: 0, chapter: { start: 10, end: 20, duration: 10 } }); A.equal(fills.length, 1, 'chapter cut keeps its dip');
self.exportStart = 10; fade.call(self, { local: 0, chapter: { start: 10, end: 20, duration: 10 } }); A.equal(fills.length, 1, 'export part starts lit');

console.log(JSON.stringify({ pass: true, players, heads, linkedPhotos: Object.values(por).filter(p => p.linkedFrom).length }));
