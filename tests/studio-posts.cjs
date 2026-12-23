'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { socialCopy, simulationCopy, fixtureLabel } = require('../assets/studio-sharing');

const matchup = ['AEK Athens', 'Galatasaray'];
const groups = [matchup];
const title = (mode, lang = 'tr') => simulationCopy({ groups, mode }, lang).title;
assert.equal(title('eleven'), 'AEK Athens - Galatasaray 🏟️');
assert.equal(title('five', 'en'), 'AEK Athens - Galatasaray 5v5 🏟️');
assert.equal(title('japon'), 'AEK Athens - Galatasaray / Japon Kale ⚽');
assert.equal(title('carball', 'tr'), 'AEK Athens - Galatasaray / Araba Futbolu 🏎️ ⚽');
assert.equal(title('carball', 'en'), 'AEK Athens - Galatasaray / Car Football 🏎️ ⚽');
assert.equal(title('penalties'), 'AEK Athens - Galatasaray / Penaltılar ⚽');
assert.equal(title('penalties', 'en'), 'AEK Athens - Galatasaray / Penalties ⚽');
assert.equal(title('footvolley', 'tr'), 'AEK Athens - Galatasaray / Ayak Tenisi ⚽ 🥎');
assert.equal(title('footvolley', 'en'), 'AEK Athens - Galatasaray / Foot Tennis ⚽ 🥎');
assert.equal(title('crossbar', 'tr'), 'AEK Athens - Galatasaray / Üst Direk Kapışması ⚽');
assert.equal(title('crossbar', 'en'), 'AEK Athens - Galatasaray / Crossbar Challenge ⚽');
assert.equal(title('foosball', 'tr'), 'AEK Athens - Galatasaray / Langırt ⚽');
assert.equal(title('foosball', 'en'), 'AEK Athens - Galatasaray / Pinball ⚽');
assert.match(simulationCopy({ mode: 'foosball', groups }, 'en').description, /giant Pinball table/);
assert.match(fixtureLabel({ kickoff: '2026-12-13T00:30:00+03:00' }, 'tr'), /13 Aralık Pazar.*00:30 TSİ/);
assert.match(fixtureLabel({ kickoff: '2026-12-13T00:30:00+03:00' }, 'en', 'America/New_York'), /Saturday 12 December.*16:30/);
assert.match(fixtureLabel({ date: '2026-12-13' }, 'en', 'Pacific/Auckland'), /Sunday 13 December.*Time TBC/);
assert.match(simulationCopy({ mode: 'eleven', groups, kickoff: '2099-12-13T23:00:00Z' }, 'tr').description, /Maç henüz oynanmadı.*📊/);
assert.equal(socialCopy([{ home: 'AEK Athens', away: 'Galatasaray', league: 'UEFA Champions League' }], 'en', 'predict').title,
  'UEFA Champions League | Match Day ⚽');

const individual = socialCopy([{ home: 'Arsenal', away: 'Real Madrid', league: 'UEFA Champions League' }], 'en', 'predict-single');
assert.equal(individual.title, 'Arsenal - Real Madrid 🏟️');
assert.match(individual.description, /Arsenal – Real Madrid/);

const modes = ['eleven','five','penalties','freekick','crossbar','shootout','footvolley','bowling','footbasket','foosball','carball','japon','aylik'];
for (const mode of modes) {
  for (const lang of ['tr', 'en']) {
    const post = simulationCopy({ mode, groups: [matchup, ['LASK', 'Fenerbahçe'], matchup] }, lang);
    assert.match(post.description, /AEK Athens – Galatasaray[\s\S]+LASK – Fenerbahçe/);
    assert.equal(post.description.match(/Galatasaray/g).length, 1);
    assert.match(post.description, /Next90Sim/);
    assert.doesNotMatch(post.description, /World of Simulation|\b\d+[-–]\d+\b/);
    assert.equal(post.description.match(/#[\p{L}\d]+/gu).length, 5);
  }
}
const multiGoal = simulationCopy({ mode: 'japon', groups: [['A', 'B', 'C', 'D']] }, 'tr');
assert.equal(multiGoal.title, 'A - B - C - D / Japon Kale ⚽');
assert.doesNotMatch(multiGoal.description, /A · B · C · D/);
assert.doesNotMatch(simulationCopy({ mode: 'footvolley', groups }, 'tr').description, /AEK Athens|Galatasaray|Ayak Tenisi|#Next90Sim/);
assert.match(simulationCopy({ mode: 'eleven', groups, analysis: true }, 'en').description, /pre-match numbers/);
assert.equal(simulationCopy({ mode: 'five', groups: [] }, 'en').description, '');
assert.match(socialCopy([{ home: 'A', away: 'B' }], 'en', 'coupon').description, /Next90Sim/);
assert.equal(socialCopy([{ home: 'A', away: 'B', kickoff: new Date().toISOString() }], 'en', 'coupon').title,
  'Today’s Football Matches | Matchday Breakdown ⚽');

const long = simulationCopy({ mode: 'japon', groups: [[
  'Royal Antwerp Football Club', 'Eintracht Frankfurt Fußball', 'Athletic Club de Bilbao', 'Atlético de Madrid'
]] }, 'en');
assert(long.title.length <= 100);
assert(long.title.endsWith(' / Multi-Goal Football ⚽'));
assert.match(long.description, /Atlético de Madrid/);

const pages = ['index','competition','japon-kale','penalty','freekick','crossbar','shootout','footvolley','bowling','footbasket','foosball','carball','aylik'];
for (const page of pages) {
  const html = fs.readFileSync(path.join(__dirname, '..', page + '.html'), 'utf8');
  assert.match(html, /<script defer src="assets\/studio-sharing\.js\?v=\d+"><\/script>\s*(?:<script defer src="assets\/replay-request\.js\?v=\d+"><\/script>\s*)?<script defer src="assets\/(?:app|[a-z-]+-ui)\.js/, page);
  assert.match(html, /assets\/studio-sharing\.css\?v=\d+/, page);
}
console.log(JSON.stringify({ pass: true, titleTemplates: modes.length, languages: 2, pages: pages.length }));
