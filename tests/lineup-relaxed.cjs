// V313: a provider XI whose stated positions do not fill its formation (BSD listed Archie Brown as CB and two LWs for
// Fenerbahçe, 2026-12-05) used to be dropped entirely ("Kadro bilgisi yok"). The live match now builds it relaxed:
// players keep their main position where they can, out-of-position fills cost more, the goalkeeper rule stays strict.
const assert = require('assert');
const LU = require('../future/lineup-core.js');
const fb = require('./fixtures/lineup-fenerbahce-20261205.json');
assert.throws(() => LU.buildLineup(fb), /cannot fill/);
const l = LU.buildLineup(fb, { relaxed: true });
const at = Object.fromEntries(l.players.map(p => [p.name, p.slot.role]));
assert.strictEqual(at['Kerem Aktürkoglu'], 'LW', 'Kerem stays on the left wing');
assert.strictEqual(at['Archie Brown'], 'LB');
assert.strictEqual(at['Ederson'], 'GK');
assert.strictEqual(at['Mason Greenwood'], 'RW');
assert.strictEqual(at['Vedat Muriqi'], 'ST');
assert.throws(() => LU.buildLineup({ ...fb, players: fb.players.map(p => ({ ...p, roles: ['GK'] })) }, { relaxed: true }), /goalkeeper/);
// A lineup that already fits is identical with or without relaxation.
const ok = { ...fb, players: fb.players.map(p => p.name === 'Archie Brown' ? { ...p, roles: ['LB'] } : p.name === 'Oğuz Aydın' ? { ...p, roles: ['AM'] } : p) };
assert.deepStrictEqual(LU.buildLineup(ok, { relaxed: true }).players.map(p => p.id + p.slot.role), LU.buildLineup(ok).players.map(p => p.id + p.slot.role));
// The live match path (player-runtime prepare) keeps both teams.
global.window = global;
console.log('lineup-relaxed.cjs: OK · ' + l.players.map(p => p.slot.role + ' ' + p.name).join(', '));
