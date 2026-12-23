/* V323 League identity for the weekly-match modes (penalties, crossbar, one-on-one, giant foosball, foot tennis,
 * football bowling, foot basketball, car football). The weekly page opens each mode with ?theme=<competition key>
 * (assets/app.js); every scoreboard then shows that competition's logo, its name (TR/EN) and its accent colour.
 * Self-contained so the lighter studio pages need not load the broadcast stack; tests/v323-league-identity.cjs keeps
 * the table in step with assets/broadcast.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90LeagueIdentity = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const T = {
    'tr.1': { tr: 'Trendyol Süper Lig', en: 'Trendyol Super Lig', upTr: 'TRENDYOL SÜPER LİG', upEn: 'TRENDYOL SUPER LIG', accent: '#e92b35', dark: '#13161e' },
    'en.1': { tr: 'Premier Lig', en: 'Premier League', upTr: 'PREMIER LİG', upEn: 'PREMIER LEAGUE', accent: '#05f5ac', dark: '#37003c' },
    'es.1': { tr: 'LALIGA EA SPORTS', en: 'LALIGA EA SPORTS', upTr: 'LALIGA EA SPORTS', upEn: 'LALIGA EA SPORTS', accent: '#ff5058', dark: '#161719' },
    'it.1': { tr: 'Serie A Enilive', en: 'Serie A Enilive', upTr: 'SERIE A ENILIVE', upEn: 'SERIE A ENILIVE', accent: '#00d2ff', dark: '#063eab' },
    'de.1': { tr: 'Bundesliga', en: 'Bundesliga', upTr: 'BUNDESLIGA', upEn: 'BUNDESLIGA', accent: '#e90028', dark: '#16191b' },
    'pt.1':{tr:'Liga Portugal',en:'Liga Portugal',upTr:'LIGA PORTUGAL',upEn:'LIGA PORTUGAL',accent:'#ffcc35',dark:'#132340',logo:'assets/competitions/pt.1.png'},
    'fr.1': { tr: 'Ligue 1 McDonald’s', en: 'Ligue 1 McDonald’s', upTr: 'LIGUE 1 MCDONALD’S', upEn: 'LIGUE 1 MCDONALD’S', accent: '#dcff01', dark: '#101b44' },
    ucl: { tr: 'UEFA Şampiyonlar Ligi', en: 'UEFA Champions League', upTr: 'UEFA ŞAMPİYONLAR LİGİ', upEn: 'UEFA CHAMPIONS LEAGUE', accent: '#36a9ff', dark: '#041267' },
    uel: { tr: 'UEFA Avrupa Ligi', en: 'UEFA Europa League', upTr: 'UEFA AVRUPA LİGİ', upEn: 'UEFA EUROPA LEAGUE', accent: '#ff8500', dark: '#111111' },
    uecl: { tr: 'UEFA Konferans Ligi', en: 'UEFA Conference League', upTr: 'UEFA KONFERANS LİGİ', upEn: 'UEFA CONFERENCE LEAGUE', accent: '#0be53a', dark: '#101511' },
    unl: { tr: 'UEFA Uluslar Ligi', en: 'UEFA Nations League', upTr: 'UEFA ULUSLAR LİGİ', upEn: 'UEFA NATIONS LEAGUE', accent: '#00c8ff', dark: '#081a4a' },
    intl: { tr: 'Uluslararası Hazırlık Maçı', en: 'International Friendly', upTr: 'ULUSLARARASI HAZIRLIK MAÇI', upEn: 'INTERNATIONAL FRIENDLY', accent: '#e6b54a', dark: '#15181e' },
  };
  /* brand names keep their own spelling in capitals (PREMIER, ENILIVE), so each competition carries both */
  const upper = (s, lang) => String(s || '').toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR');
  /* key -> { key, name, upper, accent, dark, logo (white mark for the dark scoreboards) } or null */
  for(const [key,c] of Object.entries((typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{}))) T[key]={...c,upTr:c.tr.toLocaleUpperCase('tr-TR'),upEn:c.en.toUpperCase()};
  function theme(key, lang) {
    const t = typeof key === 'string' && Object.prototype.hasOwnProperty.call(T, key) ? T[key] : null;
    if (!t) return null;
    const name = lang === 'en' ? t.en : t.tr;
    return { key, name, upper: lang === 'en' ? t.upEn : t.upTr, accent: t.accent, dark: t.dark, logo: t.logo || 'assets/competitions/broadcast/' + key + '-light.png?v=126' };
  }
  /* theme from the page URL (?theme=..), or null for the plain studio */
  function fromLocation(search, lang) { try { return theme(new URLSearchParams(search).get('theme'), lang); } catch { return null; } }
  /* loads the logo once; calls back so the page can redraw */
  function load(th, onload) {
    if (!th || typeof Image === 'undefined') return null;
    const im = new Image(); im.onload = () => { if (onload) onload(im); }; im.src = th.logo; return im;
  }
  const ready = im => !!(im && im.complete && im.naturalWidth);
  /* draws the logo fitted (aspect kept) and centred at x,y inside a size×size box */
  function drawLogo(ctx, im, x, y, size) {
    if (!ready(im)) return false;
    const s = size / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.save(); ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.restore(); return true;
  }
  /* 'LEAGUE · MODE' for the small mode badge under a scoreboard */
  const label = (th, mode) => th ? th.upper + ' · ' + mode : mode;
  /* The 11v11 league scoreboard itself (SekmeBroadcast.competitionLive), drawn into a box at x,y of width w.
   * o: { theme, lang, teams:[{name, kit:{shirt, shorts|stripe}, primary}], score:[a,b], minute | clockLabel, crests:[img,img] }
   * Returns the height it takes (0 when the broadcast stack is missing). */
  const icons = {};
  const waiting = [];
  function iconSet(th, onload) {
    if (onload) waiting.push(onload);
    const done = () => { for (const f of waiting.splice(0)) try { f(); } catch {} };
    if (!icons[th.key]) icons[th.key] = { light: load(th, done), dark: load({ logo: T[th.key]?.logo || 'assets/competitions/broadcast/' + th.key + '-dark.png?v=126' }, done) };
    return icons[th.key];
  }
  function boardHeight(th, w) { return w / 940 * (th && th.key === 'en.1' ? 132 : th && /^(tr|es|it|de|fr)\.1$/.test(th.key) ? 96 : 91); }
  function board(ctx, W, H, o) {
    const B = typeof globalThis !== 'undefined' && globalThis.SekmeBroadcast;
    if (!o.theme || !B || !B.competitionLive) return 0;
    const ic = iconSet(o.theme), ok = im => ready(im) ? im : null;
    const images = { 0: ok(o.crests && o.crests[0]), 1: ok(o.crests && o.crests[1]), competitionIconLight: ok(ic.light), competitionIconDark: ok(ic.dark) || ok(ic.light), competition: ok(ic.light) };
    const view = { fixture: { competitionId: o.theme.key }, teams: o.teams, score: o.score, minute: o.minute || 0, events: [], phase: 'live' };
    if (o.clockLabel != null) view.clockLabel = String(o.clockLabel);
    ctx.save(); B.competitionLive(ctx, W, H, view, images, o.lang === 'en' ? 'en' : 'tr', { x: o.x, y: o.y, w: o.w }); ctx.restore();
    return boardHeight(o.theme, o.w);
  }
  /* small mode badge under a scoreboard: league logo + 'LEAGUE · MODE' in the league's colours */
  function badge(ctx, th, mode, cx, y, opt) {
    opt = opt || {}; const size = opt.size || 25, h = opt.h || 42, maxW = opt.maxW || 900, font = opt.font || 'Arial, sans-serif';
    const txt = label(th, mode), ic = th ? iconSet(th).light : null, lw = th && ready(ic) ? h * 0.8 + 10 : 0;
    ctx.save(); ctx.font = 'bold ' + size + 'px ' + font;
    const w = Math.min(maxW, ctx.measureText(txt).width + 60 + lw), x = cx - w / 2;
    ctx.fillStyle = th ? th.dark + 'f0' : '#06121dee'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 7); else ctx.rect(x, y, w, h); ctx.fill();
    if (th) { ctx.fillStyle = th.accent; ctx.fillRect(x, y + h - 3, w, 3); }
    if (lw) drawLogo(ctx, ic, x + 16 + h * 0.4, y + h / 2, h * 0.72);
    else { ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.arc(x + 25, y + h / 2, 6, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#eef4ef'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const s0 = x + (lw ? lw + 22 : 42), s1 = x + w - 18;
    ctx.fillText(txt, (s0 + s1) / 2, y + h / 2 + 1, s1 - s0); ctx.restore();
    return w;
  }
  return { theme, fromLocation, load, ready, drawLogo, label, upper, board, boardHeight, badge, icons: iconSet, keys: Object.keys(T) };
});
