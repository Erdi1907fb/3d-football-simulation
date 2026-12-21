/* V323 Minimal SekmeMatch for studio pages that draw the league scoreboard (assets/broadcast.js) without the
 * 11v11 match engine (car football). Only the competition helpers the scoreboard uses; same data as assets/match.js
 * (tests/v323-league-identity.cjs compares them). Never replaces a real SekmeMatch. */
(function (root) {
  'use strict';
  if (root.SekmeMatch) return;
  const competitionNames = {
    'tr.1': ['Trendyol Süper Lig', 'Trendyol Super Lig', 'Süper Lig', 'Turkish Super Lig', 'Super Lig'],
    'en.1': ['Premier Lig', 'Premier League', 'English Premier League'],
    'es.1': ['LALIGA EA SPORTS', 'LALIGA EA SPORTS', 'La Liga', 'LaLiga'],
    'de.1': ['Bundesliga', 'Bundesliga'],
    'pt.1':['Liga Portugal','Liga Portugal','Portekiz Premier Lig'],
    'fr.1': ['Ligue 1 McDonald’s', 'Ligue 1 McDonald’s', 'Ligue 1'],
    'it.1': ['Serie A Enilive', 'Serie A Enilive', 'Serie A'],
    ucl: ['UEFA Şampiyonlar Ligi', 'UEFA Champions League', 'Şampiyonlar Ligi'],
    uel: ['UEFA Avrupa Ligi', 'UEFA Europa League', 'Avrupa Ligi'],
    uecl: ['UEFA Konferans Ligi', 'UEFA Conference League', 'Konferans Ligi'],
    unl: ['UEFA Uluslar Ligi', 'UEFA Nations League', 'Uluslar Ligi', 'Nations League'],
    intl: ['Uluslararası Hazırlık Maçı', 'International Friendly', 'Hazırlık Maçı', 'International Friendlies', 'Friendly'],
    concept: ['Özel Konsept Maçlar', 'Concept Matches'],
    world: ['Dünya Kupası', 'FIFA World Cup'],
  };
  const norm = n => String(n).toLocaleLowerCase('tr-TR').replace(/^(uefa|fifa)\s+/, '');
  for(const [id,c] of Object.entries((typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{})))competitionNames[id]=[c.tr,c.en,...c.aliases];
function competitionKey(fixture) {
    const name = typeof fixture === 'string' ? fixture : (fixture && fixture.competition) || '', id = typeof fixture === 'object' ? fixture && fixture.competitionId : fixture;
    return id && competitionNames[id] ? id : Object.keys(competitionNames).find(k => competitionNames[k].some(n => norm(n) === norm(name.trim()))) || null;
  }
  function competitionName(fixture, lang = 'tr') { const key = competitionKey(fixture); return key ? competitionNames[key][lang === 'en' ? 1 : 0] : typeof fixture === 'string' ? fixture : (fixture && fixture.competition) || ''; }
  function clock(minute) { const whole = Math.floor(minute), second = Math.floor((minute - whole) * 60 + 1e-6); return minute > 90 ? '90+' + Math.min(4, Math.ceil(minute - 90)) + '′' : String(whole).padStart(2, '0') + ':' + String(second).padStart(2, '0'); }
  root.SekmeMatch = { competitionKey, competitionName, clock, competitionNames, lite: true };
})(typeof globalThis !== 'undefined' ? globalThis : this);
