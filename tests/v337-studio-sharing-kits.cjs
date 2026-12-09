'use strict';
const assert = require('node:assert/strict');
const { socialCopy } = require('../assets/studio-sharing');
const Catalog = require('../assets/catalog');
const Kits = require('../assets/kit-selection');
const { teams } = require('../assets/kit-manifest');

const kickoff = '2026-12-09T23:00:00+03:00';
const first = { home: 'Arsenal', away: 'Real Madrid', kickoff, league: { name: 'UEFA Şampiyonlar Ligi' }, score: [2, 1] };
const second = { home: 'Real Betis', away: 'Como 1907', kickoff, league: { name: 'UEFA Champions League' }, odds: 2.16, chance: .72 };
for (const mode of ['predict', 'coupon']) {
  for (const lang of ['tr', 'en']) {
    const { title, description } = socialCopy([first, second, { ...first, kickoff: '2026-12-09T20:00:00Z' }], lang, mode);
    if (mode === 'predict') assert.match(title, lang === 'en' ? /^UEFA Champions League/ : /^UEFA Şampiyonlar Ligi/);
    else assert.match(title, lang === 'en' ? /Football Matches \| Matchday Breakdown/ : /Futbol Maçları \| Maç Günü Analizi/);
    assert.match(description, /Arsenal – Real Madrid[\s\S]+Real Betis – Como 1907/);
    assert.equal(description.match(/Arsenal/g).length, 1);
    assert.equal(description.match(/#[\p{L}]+/gu).length, 5);
    assert.doesNotMatch(description, /\b2[-–]1\b|2\.16|72%|\biddaa\b|\bodds\b|\bkupon\b/i);
  }
}
const mixed = socialCopy([first, { ...second, league: 'Premier League' }], 'en', 'coupon');
assert.doesNotMatch(mixed.description, /#ChampionsLeague/);
assert.equal(socialCopy([], 'en', 'predict').description, '');

const knownClash = Kits.fieldContrast(teams.lask.variants.home, teams.fenerbahce.variants.away);
assert(!Kits.distinguishable(knownClash), 'white shorts and pale shirt areas clash in LASK–Fenerbahçe');
const clubIds = ['lask', 'fenerbahce', 'galatasaray', 'besiktas', 'trabzonspor', 'arsenal', 'liverpool',
  'real-madrid', 'tottenham', 'juventus', 'inter', 'milan', 'barcelona', 'celtic'];
let combinations = 0;
for (const home of clubIds) {
  for (const away of clubIds.filter(id => home !== id)) {
    const [h, a] = Catalog.pair(home, away);
    const options = [Catalog.kitOptions(Catalog.team(home, 0)), Catalog.kitOptions(Catalog.team(away, 1))];
    const preferred = [options[0][0], options[1][1]];
    const safe = (x, y) => Kits.distinguishable(Kits.fieldContrast(x, y));
    if (safe(...preferred)) assert.deepEqual([h.kit.variant, a.kit.variant], ['home', 'away']);
    if (options[0].some(x => options[1].some(y => safe(x, y)))) assert(safe(h.kit, a.kit), home + ' vs ' + away);
    assert.deepEqual([h.id, a.id], [home, away]);
    combinations++;
  }
}
const [lask, fener] = Catalog.pair('lask', 'fenerbahce');
assert.equal(lask.kit.texture, teams.lask.variants.away.texture);
assert.equal(fener.kit.texture, teams.fenerbahce.variants.away.texture);
assert(Kits.fieldContrast(lask.kit, fener.kit).overall > knownClash.overall + 40);
console.log(JSON.stringify({ pass: true, metadataLocales: 2, fixturesDedupe: true, outfitPairs: combinations, laskFix: true }));
