'use strict';
// V323: coupon result file + grading, and the 90-minute score prediction engine / video.
const A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const C = require(root + '/assets/coupon-engine.js'), R = require(root + '/assets/coupon-results.js');
const P = require(root + '/assets/predict-engine.js'), PV = require(root + '/assets/predict-video.js'), CV = require(root + '/assets/coupon-video.js');
const api = require('./fixtures/coupon-iddaa-api-20261205.json'), stats = require('./fixtures/coupon-iddaa-stats-api-20261205.json');
const ms = api.day.matches.map(m => Object.assign({}, m, { stats: stats[String(m.id)] })), ev = api.odds.events;

// ---- pack / unpack
const built = C.build(ms, ev, {});
const file = R.pack([built.coupons.low, built.coupons.high], C, { lang: 'en' });
const back = R.unpack(JSON.stringify(file));
A.equal(back.coupons.length, 2); A.equal(back.lang, 'en');
A.equal(back.coupons[0].legs.length, built.coupons.low.legs.length);
A.equal(back.coupons[0].legs[0].pick.st, built.coupons.low.legs[0].selection.st);
A.ok(back.coupons[0].legs[0].pick.label.tr && back.coupons[0].legs[0].pick.label.en, 'labels in both languages');
A.deepEqual(R.days(back), ['2026-12-05']);
for (const bad of ['{', '{"format":"x"}', JSON.stringify({ format: 'next90-coupon', coupons: [{ legs: [{ match: { id: 'a' }, pick: {} }] }] })]) A.throws(() => R.unpack(bad));

// ---- grading against the results feed (Tottenham 1-1 Arsenal, HT 1-0, corners 3-3 (HT 2-1), yellows 2+1)
const feed = { h: 'Tottenham', a: 'Arsenal', phase: 2, s: 6, home: { g: 1, ht: 1, co: 3, hco: 2, yc: 2, rc: 0 }, away: { g: 1, ht: 0, co: 3, hco: 1, yc: 1, rc: 0 } };
const g = (st, outcome, line) => R.settle({ st, outcome, line: line == null ? null : line }, {}, feed).status;
const cases = [
  [1, '0', null, 'won'], [1, '1', null, 'lost'], [92, '1 ve 0', null, 'won'], [92, '1 ve 2', null, 'lost'],
  [101, 'Üst', 1.5, 'won'], [101, 'Üst', 2.5, 'lost'], [101, 'Alt', 2.5, 'won'], [89, 'Var', null, 'won'], [89, 'Yok', null, 'lost'],
  [86, '1:1', null, 'won'], [86, '2:1', null, 'lost'], [88, '1', null, 'won'], [36, '2', null, 'won'], [60, 'Alt', 1.5, 'won'],
  [90, '1/0', null, 'won'], [90, '1/1', null, 'lost'], [100, '0', -1, 'lost'], [100, '2', -1, 'won'], [100, '1', 1, 'won'],
  [48, 'Alt', 9.5, 'won'], [48, 'Üst', 5.5, 'won'], [49, 'Üst', 3.5, 'lost'], [822, 'Üst', 2.5, 'won'], [52, '0', null, 'won'],
  [603, 'Üst', 0.5, 'won'], [604, 'Alt', 0.5, 'lost'], [7, '0 ve Alt', 2.5, 'won'], [698, '0 ve Var', null, 'won'],
  [4, '2-3 gol', null, 'won'], [4, '0-1 gol', null, 'lost'], [658, 'Üst', 2.5, 'won'], [658, 'Alt', 2.5, 'lost'],
  [12, 'Bukayo Saka', null, 'manual'], [799, 'Bukayo Saka 1+', null, 'manual'], [913, '9.5 Üst', null, 'manual'],
];
for (const [st, o, l, want] of cases) A.equal(g(st, o, l), want, st + ' ' + o + ' ' + l);
A.equal(R.settle({ st: 1, outcome: '1' }, {}, { phase: 1, s: 0 }).status, 'pending');
A.equal(R.settle({ st: 1, outcome: '1' }, {}, null).status, 'missing');
A.equal(R.settle({ st: 1, outcome: '1' }, {}, { phase: 1, s: 2, min: 30, home: { g: 1, ht: 1 }, away: { g: 0, ht: 0 } }).status, 'live');
A.equal(R.settle({ st: 658, outcome: 'Üst', line: 2.5 }, {}, Object.assign({}, feed, { away: Object.assign({}, feed.away, { rc: 1 }) })).status, 'manual', 'red card: card totals left to the user');
A.equal(R.verdict(['won', 'won', 'void']), 'won'); A.equal(R.verdict(['won', 'lost', 'open']), 'lost'); A.equal(R.verdict(['won', 'open']), 'open');
A.equal(R.settledOdds([{ pick: { odds: 2 } }, { pick: { odds: 3 } }], ['won', 'void']), 2);

// ---- result video (coupon video in result mode)
const rc = Object.assign({}, built.coupons.low, { result: { legs: built.coupons.low.legs.map((l, i) => ({ status: i ? 'lost' : 'won', actual: { tr: 'x', en: 'x' } })), verdict: 'lost' } });
const show = CV.createShow({ coupons: [rc], lang: 'tr', crests: {} });
A.ok(show && show.duration > 5 && show.cues.some(c => c.kind === 'tick'));
const vsrc = fs.readFileSync(root + '/assets/coupon-video.js', 'utf8');
A.ok(/KUPON TUTTU!/.test(vsrc) && /KUPON YATTI/.test(vsrc) && /NE OLDU\?/.test(vsrc) && /BİZ NE DEDİK\?/.test(vsrc));

// ---- predictions
const preds = ms.filter(m => ev[String(m.id)]).map(m => P.predict(m, ev[String(m.id)]));
A.equal(preds.length, 6);
for (const p of preds) {
  A.ok(p.info.lh > 0.2 && p.info.la > 0.1 && p.info.source === 'blend', 'blended expected goals');
  A.equal(p.story.goals.length, p.score[0] + p.score[1], 'one goal minute per predicted goal');
  A.ok(p.story.goals.every(x => x.min >= 1 && x.min <= 90));
  A.equal(p.story.momentum.length, 91); A.ok(p.story.momentum.every(v => v >= -1 && v <= 1));
  A.deepEqual(P.scoreAt(p.story, 90), p.score);
  const r = p.score[0] > p.score[1] ? '1' : p.score[0] < p.score[1] ? '2' : '0'; A.equal(r, p.result);
  A.deepEqual(P.predict(ms.find(m => m.id === p.match.id), ev[String(p.match.id)]).score, p.score, 'deterministic');
}
const lp = preds.find(p => /Leeds/.test(p.match.home)); A.equal(lp.result, '1', 'Leeds (2.0 xG vs 0.85) predicted to win');
const fb = preds.find(p => /Fenerbahçe/.test(p.match.away)); A.equal(fb.result, '2', 'Fenerbahçe predicted to win away');
A.ok(new Set(preds.map(p => p.score.join('-'))).size >= 2, 'not every match gets the same score');
A.equal(P.theme('UEFA Şampiyonlar Ligi').key, 'ucl'); A.equal(P.theme('AFC Asya Şampiyonlar Ligi Batı').key, 'default');
A.equal(P.theme('UEFA Avrupa Ligi').key, 'uel'); A.equal(P.theme('UEFA Konferans Ligi').key, 'uecl'); A.equal(P.theme('Türkiye Süper Lig').key, 'tsl');
const pv = PV.createShow({ preds: preds.concat(preds).slice(0, 10), lang: 'en', crests: {} });
// Keep the existing late goal celebration before either whistle.
const held = [0,1].map(i=>Math.max(0,...preds.concat(preds).slice(0,10).flatMap(p=>p.story.goals)
 .map(g=>g.tick??g.min).filter(m=>m>45*i&&m<=45*(i+1)).map(m=>1.65-(45*(i+1)-m)*.5)));
A.ok(Math.abs(pv.duration - (0.4 + 45 + 2.4 + 2.6 + held[0] + held[1] + pv.loop)) < 1e-6, '1x: kick-off at once, 90 minutes in 45 s, 2.4 s break, 2.6 s full time (~50 s)');
const pv2 = PV.createShow({ preds:preds.map(p=>({...p,story:{...p.story,goals:[]}})), lang: 'tr', crests: {}, speed: 2 });
A.ok(Math.abs(pv2.sections.game[1] - pv2.sections.game[0] - (45 / 2 + 1.2)) < 1e-6 && pv2.speed === 2, '2x halves the match time');
A.ok(PV.createShow({ preds, speed: 3 }).sections.halfTime.reduce((a, b) => b - a) >= 1.1 - 1e-9, 'break stays longer than the whistle at 3x');
// Whistles: kick-off, half time (two blows), second-half kick-off, full time (three blows), from the site's recordings
A.deepEqual(pv.cues.filter(c => /^whistle/.test(c.kind)).map(c => c.kind), ['whistleStart', 'whistleHalf', 'whistleStart', 'whistleFull']);
A.ok(Math.abs(pv.sections.halfTime[0] - (0.4 + 22.5 + held[0])) < 1e-6 && Math.abs(pv.sections.halfTime[1] - pv.sections.halfTime[0] - 2.4) < 1e-6, 'clock waits at 45 for the break');
A.ok(pv.cues.filter(c => c.kind === 'goal').every(c => c.t <= pv.sections.halfTime[0] + 1e-6 || c.t >= pv.sections.halfTime[1] - 1e-6), 'no goal during the break');
for (const f of ['whistleStart', 'whistleHalf', 'whistleFull']) A.ok(fs.existsSync(root + '/assets/audio/' + f + '.mp3'));
for (const t of P.THEMES) if (t.logo) A.ok(fs.existsSync(root + '/' + t.logo), t.logo);
A.ok(/^window\.NEXT90_BALL_SPIN='data:image\/png;base64,/m.test(fs.readFileSync(root + '/assets/predict/ball-spin.js', 'utf8')) && /ball-spin\.js/.test(fs.readFileSync(root + '/tahmin.html', 'utf8')) && fs.existsSync(root + '/assets/predict/ball-spin.png') && /CC0/.test(fs.readFileSync(root + '/assets/predict/SOURCES.json', 'utf8')), 'ball sprite with its licence note');
A.equal(pv.cues.filter(c => c.kind === 'goal').length, preds.concat(preds).slice(0, 10).reduce((v, p) => v + p.score[0] + p.score[1], 0));
// V324: only the site's own recordings (supporters bed + goal cheer), no synthesised crowd/roar
{ const pa = fs.readFileSync(root + '/assets/predict-audio.js', 'utf8'), pu = fs.readFileSync(root + '/assets/predict-ui.js', 'utf8');
  A.ok(!/noiseBuffer|createOscillator\(\); o\.type = 'sine'/.test(pa) && /spec\.ambient/.test(pa) && /spec\.goal/.test(pa), 'predict audio uses the site recordings only');
  A.ok(/assets\/audio-data\.js/.test(pu) && /ambient: w\.ambient, goal: w\.goal, miss: w\.miss/.test(pu), 'predict UI passes crowd, goal cheer and (V426, user request) the near-miss reaction'); }
A.ok(pv.cues.some(c => c.kind === 'whistleHalf') && pv.intensity.length >= Math.ceil(pv.duration));
const home = 'Home Club', away = 'Away Club';
const roster = { home: Array.from({length: 11}, (_, i) => ({n: 'Home ' + i, pos: i ? 'DEF' : 'GK'})),
  away: Array.from({length: 11}, (_, i) => ({n: 'Away ' + i, pos: i ? 'MID' : 'GK'})) };
const seen = new Set();
for (let id = 0; id < 80; id++) {
  const team = {cards: {yellow: 3, red: .3}};
  const {events} = P.predict({id, home, away, stats: {insight: {eventPlayers: roster, home: team, away: team}}}).story;
  for (const event of events.filter(e => e.type !== 'sub')) {
    seen.add(event.type);
    A.ok(roster[event.side ? 'away' : 'home'].some(p => p.n === event.player));
    if (event.type === 'second-yellow') A.ok(events.some(e => e.type === 'yellow' && e.player === event.player && e.min < event.min));
    if (event.type === 'red') A.ok(!events.some(e => e.type === 'yellow' && e.player === event.player && e.min >= event.min));
  }
}
A.deepEqual([...seen].sort(), ['penalty-miss', 'red', 'second-yellow', 'yellow']);
let higherHistory = 0, lowerHistory = 0, underPressure = 0, imposingPressure = 0;
const discipline = {home: [{n: 'High', pos: 'DEF', apps: 25, yellow: 14, fouls: 50},
  {n: 'Low', pos: 'DEF', apps: 25, yellow: 0, fouls: 8}]};
for (let id = 0; id < 420; id++) {
  const {events, momentum} = P.predict({id, home, away, stats: {insight: {eventPlayers: discipline, home: {}, away: {}}}}).story;
  const first = events.find(e => e.side === 0 && e.type === 'yellow');
  if (first?.player === 'High') higherHistory++;
  if (first?.player === 'Low') lowerHistory++;
  const firstCard = events.find(e => e.type !== 'sub');
  if (!firstCard) continue;
  const t = firstCard.min;
  const pressure = (momentum[t - 2] + momentum[t - 1] + momentum[t]) * (firstCard.side ? 1 : -1);
  if (pressure > 0) underPressure++; else imposingPressure++;
}
A.ok(higherHistory > lowerHistory * 2, 'real individual discipline changes otherwise equal players’ relative weights');
A.ok(underPressure > imposingPressure, 'the first card is more often shown to the team under pressure');
const note = { match: { id: 'single-schedule', home, away, league: { name: 'UEFA Champions League' } },
  info: { lh: 1.4, la: 1.1 }, story: { momentum: Array(91).fill(.4),
    goals: [{ min: 24, side: 0, kind: 'penalty', scorer: 'Penalty Taker' },
      { min: 45, side: 0, kind: 'own-goal', scorer: 'Away Defender' }],
    events: [{ min: 10, side: 0, type: 'yellow', player: 'Home Defender' },
      { min: 66, side: 1, type: 'penalty-miss', player: 'Missed Taker', saved: true },
      { min: 77, side: 1, type: 'red', player: 'Away Player' },
      { min: 80, side: 1, type: 'sub', count: 3 }] } };
const mark = { width: 640, height: 640 }, leagueMark = { width: 640, height: 640 };
const paint = PV.createShow({ layout:'single', preds:[note], lang:'en', logo:mark, leagueLogo:leagueMark });
A.deepEqual(paint.cues.filter(c => c.kind.startsWith('whistle')).map(c => c.kind), ['whistleStart','whistleHalf','whistleStart','whistleFull']);
const [first, second] = paint.addedTime;
A.ok(Math.abs(paint.duration - paint.loop - (50.4+1.65-first*45/(90+first+second))) < 1e-7);
A.ok(first && second);
A.match(paint.matchClock(paint.sections.halfTime[0] - .03), /^45\+/);
A.match(paint.matchClock(paint.sections.ft[0] - .03), /^90\+/);
const textCalls = [], images = [];
const context = new Proxy({
  canvas:{width:1080,height:1920}, measureText:s=>({width:String(s).length*10}),
  fillText:(s,x,y)=>textCalls.push([s,x,y]), drawImage:(img)=>images.push(img)
}, { get:(obj,key)=>obj[key] ?? (()=>({addColorStop(){}})) });
paint.draw(context,paint.duration-paint.loop);
const labels = textCalls.map(([s])=>s);
A.ok(labels.indexOf('Home Defender') < labels.indexOf('Penalty Taker'));
A.ok(labels.includes('Away Defender (OG)') && labels.includes('P') && labels.includes('Away Player'));
A.ok(labels.includes('OG') && labels.includes('×') && labels.some(s=>s.startsWith('Missed Taker · Missed')));
A.equal(paint.cues.filter(c=>c.kind==='goal').length, 2);
A.deepEqual(P.scoreAt(note.story,90),[2,0]);
A.ok(textCalls.find(([s])=>s==='Away Defender (OG)')[1] < 486, 'own goal recorded under the benefiting team');
A.ok(!labels.includes('MATCH FLOW') && !labels.includes('PRE-MATCH SIMULATION'));
A.ok(labels.includes('MOMENTUM') && labels.includes('STATISTICS') && !labels.includes('Substitutions'));
A.ok(labels.indexOf('Passes') === labels.indexOf('Possession') + 3);
A.ok(images.includes(mark) && images.includes(leagueMark));
A.ok(textCalls.filter(([,x,y])=>Math.abs(x)>20||Math.abs(y)>20).every(([s,x,y])=>x<=896 && y>=250 && (y<=1503 || (y===1551 && x===486 && s.startsWith('18+')))), 'text inside the vertical safe area');
textCalls.length=0;
const multiEvents=PV.createShow({preds:[note,note],lang:'tr'});
multiEvents.draw(context,multiEvents.duration-multiEvents.loop);
A.ok(textCalls.some(([s])=>s==='KK') && textCalls.some(([s])=>s==='×'));
const fills = [];
context.fill = () => fills.push(context.fillStyle);
const alternate = { ...note, story: { ...note.story, momentum: Array(91).fill(-.4) } };
const competingColors = ['#ff1100','#20ff40'];
const multiColors = PV.createShow({ preds:[note,alternate], teamColors:competingColors });
multiColors.draw(context,multiColors.duration-multiColors.loop);
A.ok(fills.includes('rgba(67,211,255,0.88)') && fills.includes('rgba(143,123,255,0.88)'));
A.ok(!fills.includes('rgba(255,17,0,0.88)') && !fills.includes('rgba(32,255,64,0.88)'));
fills.length = 0;
const singleColors = PV.createShow({ preds:[note], layout:'single', teamColors:competingColors });
singleColors.draw(context,singleColors.duration-singleColors.loop);
A.ok(fills.includes('rgba(255,17,0,0.88)') && fills.includes('rgba(32,255,64,0.88)'));
const sample = average => ({average,sampleMatches:5});
const higherPassing = { ...note, match: { ...note.match, stats: { insight: {
  home: {studioStats:{own:{passes:sample(640), shots:sample(24), onTarget:sample(11), offsides:sample(5)}}},
  away: {studioStats:{opponent:{shots:sample(22), onTarget:sample(10), offsides:sample(6)}}}
} } } };
const ordinary = P.singleStats(note), observedPasses = P.singleStats(higherPassing);
A.equal(observedPasses[0][0].passes, 0);
A.ok(observedPasses[90][0].passes > ordinary[90][0].passes && observedPasses[90][1].passes === ordinary[90][1].passes);
A.ok(observedPasses[90][0].shots > ordinary[90][0].shots && observedPasses[90][0].onTarget > ordinary[90][0].onTarget && observedPasses[90][0].offsides > ordinary[90][0].offsides);
A.equal(observedPasses[90][0].expected, note.info.lh);
A.ok(observedPasses.slice(1).every((row, i) => row[0].passes >= observedPasses[i][0].passes));
textCalls.length = 0;
paint.drawCover(context);
A.ok(textCalls.some(([s]) => s === '01:00') && !textCalls.some(([s]) => s === 'Penalty Taker'));
textCalls.length = 0;
const ten = Array.from({length:10}, (_, i) => ({ ...note, match: { ...note.match, home: 'Test Home ' + i, away: 'Test Away ' + i } }));
PV.createShow({preds:ten, speed:3}).drawCover(context);
A.ok(textCalls.some(([s]) => s === "1'"));
A.equal(textCalls.filter(([s]) => /TEST (HOME|AWAY) \d/.test(s)).length, 20);
const scales = [];
context.scale = (x,y) => scales.push([x,y]);
for (const count of [9,10]) {
  const original = PV.createShow({preds:ten.slice(0,count)});
  const safe = PV.createShow({preds:ten.slice(0,count), safeFraming:true});
  original.draw(context, 35);
  A.ok(!scales.some(([x,y]) => x === .78 && y === .78), 'original multi framing');
  safe.draw(context, 35);
  A.ok(scales.some(([x,y]) => x === .78 && y === .78), 'safe multi framing during video playback');
  A.equal(safe.duration, original.duration);
  A.deepEqual(safe.cues, original.cues);
  scales.length = 0;
}
A.equal(PV.createShow({ preds: [] }), null);
// Page wiring
const html = fs.readFileSync(root + '/tahmin.html', 'utf8'), ks = fs.readFileSync(root + '/kupon-sonuc.html', 'utf8'), kp = fs.readFileSync(root + '/kupon.html', 'utf8');
A.ok(/predict-ui\.js/.test(html) && /coupon-results-ui\.js/.test(ks) && /id="kpSave"/.test(kp) && /coupon-results\.js/.test(kp));
A.ok(/kupon-sonuc\.html/.test(fs.readFileSync(root + '/assets/penalty-link.js', 'utf8')) && /tahmin\.html/.test(fs.readFileSync(root + '/assets/penalty-link.js', 'utf8')));
console.log('v323 results + predictions ok · ' + preds.map(p => p.score.join('-')).join(' '));
