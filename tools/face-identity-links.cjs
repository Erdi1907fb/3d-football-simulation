#!/usr/bin/env node
/* V315: link every roster identity to the real head / photo the project already holds.
 * Feeds spell the same person differently (Matt/Matthew O'Riley, Son Heung-min/Heung-Min) and use their own ids
 * (ESPN, FotMob, BSD, hist-*). Every mode looks heads and photos up by id + exact name, so such a player lost a face
 * he really has. This tool adds the roster id (and spelling) to the head manifest entry / photo manifest entry of the
 * same person. Identity proof: exact birth date + same family name, unique, compatible given names (so twins such as
 * Emil/Oscar Højlund or Hrvoje/Ivan Smolčić never swap), or a reviewed alias below. Idempotent; rerun after a head or
 * photo import:  node tools/face-identity-links.cjs [--check]
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), A = p => path.join(ROOT, 'assets', p);
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const check = process.argv.includes('--check');

// Reviewed: same person, given name spelt differently (birth date + family name agree).
const REVIEWED = [
  { manifestId: '305957', name: 'Chukwubuike Adamu', dob: '2001-06-06' },   // Chukwubuike "Junior" Adamu
  { manifestId: '306535', name: 'Souleymane Touré', dob: '2003-03-28' },    // Souleymane Isaak Touré
  { manifestId: '312660', name: 'Jonas Malede', dob: '1999-11-14' },        // Yonas / Jonas Malede
  { manifestId: '288476', name: 'Collins Sor', dob: '2000-07-24' },         // Yira Collins Sor
  { manifestId: 'fm-1324368', name: 'Wabo Kamdem', dob: '2002-10-15' },     // Oliver Wabo Kamdem
];

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/[đð]/g, 'd').replace(/þ/g, 'th');
const norm = s => fold(s).replace(/[^a-z0-9]/g, '');
const toks = s => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
const PART = new Set(['el','al','de','da','do','di','du','dos','das','del','della','van','der','den','von','le','la','ben','bin','ibn','abu','mac','mc','st','ter','ten','y','e']), given = n => toks(n).slice(0, -1).filter(t => !PART.has(t)).map(t => t[0]);
const givenOk = (a, b) => { const g = given(a), h = given(b); return !g.length || !h.length || g.some(c => h.includes(c)); };
const same = (a, b) => { const x = toks(a), y = toks(b); return x.length && y.length && x[x.length - 1] === y[y.length - 1] && givenOk(a, b); };

function rosterPlayers() {
  const out = [], seen = new Set(), add = p => { if (!p?.id || !p.name || !p.dateOfBirth) return; const k = p.id + '|' + norm(p.name); if (seen.has(k)) return; seen.add(k); out.push(p); };
  for (const t of Object.values(read(A('club-rosters-v75.json')).teams)) for (const p of [...t.team.players, ...(t.team.bench || [])]) add(p);
  const idx = read(A('player-profiles/index.json'));
  for (const e of Object.values(idx.teams)) { const f = path.join(ROOT, e.file); if (fs.existsSync(f)) for (const p of read(f).players || []) add(p); }
  return out;
}

const manPath = A('heads/manifest.json'), porPath = A('faces/player-portraits.json');
const man = read(manPath), por = read(porPath);
const live = man.players.filter(e => !e.disabledReason);
const byId = new Map(); for (const e of man.players) for (const id of e.ids || []) { if (!byId.has(id)) byId.set(id, []); byId.get(id).push(e); }
const bySurDob = new Map();
for (const e of live) { if (!e.dateOfBirth) continue; for (const n of e.names || [e.name]) { const t = toks(n), k = t[t.length - 1] + '|' + e.dateOfBirth.slice(0, 10); if (!bySurDob.has(k)) bySurDob.set(k, new Set()); bySurDob.get(k).add(e); } }
const photosByKey = new Map();
for (const [id, v] of Object.entries(por.players)) { if (!v.dateOfBirth || !v.path) continue; const t = toks(v.name), k = t[t.length - 1] + '|' + v.dateOfBirth; if (!photosByKey.has(k)) photosByKey.set(k, []); photosByKey.get(k).push({ id, ...v }); }

const log = { headIds: 0, headNames: 0, photos: 0, conflicts: [] };
function linkHead(e, p) {
  if (!(e.ids || []).includes(String(p.id))) { if (byId.has(String(p.id))) { log.conflicts.push(`head id ${p.id} (${p.name}) already names ${byId.get(String(p.id)).map(x => x.name)}`); return; } e.ids.push(String(p.id)); byId.set(String(p.id), [e]); log.headIds++; }
  if (!(e.names || []).some(n => norm(n) === norm(p.name))) { e.names.push(p.name); log.headNames++; }
}

for (const r of REVIEWED) {
  const e = man.players.find(x => (x.ids || []).includes(r.manifestId));
  if (!e || e.dateOfBirth?.slice(0, 10) !== r.dob) { log.conflicts.push('reviewed alias not applicable: ' + r.name); continue; }
  if (!e.names.some(n => norm(n) === norm(r.name))) { e.names.push(r.name); log.headNames++; }
}

for (const p of rosterPlayers()) {
  const dob = p.dateOfBirth.slice(0, 10), id = String(p.id), t = toks(p.name);
  // Head: the id already belongs to someone? only add a missing spelling when that entry is the same person.
  const own = byId.get(id) || [];
  if (own.length) {
    const e = own.find(x => x.dateOfBirth?.slice(0, 10) === dob && (x.names || [x.name]).some(n => same(n, p.name) || norm(n) === norm(p.name)));
    if (e && own.length === 1 && !e.disabledReason) linkHead(e, p);
  } else {
    const exact = live.filter(e => e.dateOfBirth?.slice(0, 10) === dob && (e.names || [e.name]).some(n => norm(n) === norm(p.name) || (p.aliases || []).some(a => norm(a).length > 5 && norm(a) === norm(n))));
    const cands = exact.length ? exact : [...(bySurDob.get(t[t.length - 1] + '|' + dob) || [])].filter(e => (e.names || [e.name]).some(n => givenOk(n, p.name)));
    if (cands.length === 1) linkHead(cands[0], p);
  }
  // Photo: same id/name already present -> fine; id taken by another person -> conflict, never overwrite.
  const cur = por.players[id];
  if (cur) { if (norm(cur.name) !== norm(p.name) && !(cur.dateOfBirth === dob && same(cur.name, p.name))) log.conflicts.push(`photo id ${id}: ${cur.name} vs ${p.name}`); else if (norm(cur.name) !== norm(p.name)) { cur.aliases = [...new Set([...(cur.aliases || []), p.name])]; } continue; }
  const pc = (photosByKey.get(t[t.length - 1] + '|' + dob) || []).filter(v => same(v.name, p.name) || norm(v.name) === norm(p.name));
  const paths = [...new Set(pc.map(v => v.path))];
  if (!pc.length) continue;
  const best = pc.find(v => !v.id.startsWith('hist-')) || pc[0];
  if (paths.length > 1 && !pc.every(v => norm(v.name) === norm(best.name))) { log.conflicts.push(`photo ambiguous for ${p.name}`); continue; }
  const { id: from, ...rest } = best;
  por.players[id] = { ...rest, id, name: p.name, linkedFrom: from, verifiedBy: 'v315-family-name-and-full-birth-date-link' };
  log.photos++; if (process.env.SHOW) console.log('photo', id, p.name, '<-', from, best.name);
}

// National free-kick walls (historical line-ups by year, no birth dates): exact name, unique in the registry, and the
// head's owner aged 16-40 in that line-up's year (a 1980 namesake never takes a current player's head).
log.walls = 0;
const wallsPath = A('national-walls.json'), walls = read(wallsPath);
const byName = new Map(); for (const e of live) for (const n of new Set((e.names || [e.name]).map(norm))) { if (!byName.has(n)) byName.set(n, new Set()); byName.get(n).add(e); }
for (const lines of Object.values(walls.countries)) for (const line of lines) for (const p of line.players || []) {
  const id = String(p.id || ''); if (!id) continue;
  const own = byId.get(id); if (own) { const e = own.find(x => (x.names || [x.name]).some(n => norm(n) === norm(p.name))); if (e || own.length > 1) continue;
    // Same Transfermarkt id, the wall uses a short name ("Gabriel" = Gabriel Magalhães): add the spelling.
    const x = own[0], y = +String(x.dateOfBirth || '').slice(0, 4), t = toks(p.name);
    if (id.startsWith('tm-') && y && line.year - y >= 16 && line.year - y <= 40 && t.length && t.every(k => (x.names || [x.name]).some(n => toks(n).includes(k)))) { x.names.push(p.name); log.headNames++; continue; } }
  const c = [...(byName.get(norm(p.name)) || [])].filter(e => { const y = +String(e.dateOfBirth || '').slice(0, 4); return y && line.year - y >= 16 && line.year - y <= 40; });
  if (c.length !== 1) continue;
  if (own) { log.conflicts.push(`wall id ${id} (${p.name}) names ${own.map(x => x.name)}`); continue; }
  c[0].ids.push(id); byId.set(id, [c[0]]); log.walls++;
}
console.log(JSON.stringify({ ...log, conflicts: log.conflicts.length }, null, 0));
if (log.conflicts.length) console.log(log.conflicts.slice(0, 30).join('\n'));
if (!check) {
  fs.writeFileSync(manPath, JSON.stringify(man, null, 2) + '\n');
  fs.writeFileSync(porPath, JSON.stringify(por, null, 0) + '\n');
} else if (log.headIds || log.headNames || log.photos || log.walls) process.exitCode = 1;
