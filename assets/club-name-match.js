/* V310: bookmaker club names -> site catalog club (for crests).
 * iddaa writes clubs in short or Turkish forms ("Coventry", "Bayern Münih", "B. Dortmund", "Marsilya") while the
 * catalog uses full names ("Coventry City", "Bayern München", "Borussia Dortmund", "Olympique de Marseille").
 * Order: the catalog's own find (exact + provider aliases) -> curated exonyms -> a unique token match.
 * Reserve, youth and women's sides never borrow the first team's crest. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90ClubMatch = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function fold(s) {
    return String(s || '').toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ł/g, 'l').replace(/đ/g, 'd')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/&/g, ' ').replace(/[^a-z0-9.]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* Folded bookmaker name -> catalog id. Only names the token rule cannot reach (exonyms, nicknames, ambiguous). */
  const EXONYMS = {
    'bayern munih': 'bayern', 'bayern munchen': 'bayern', 'b. munih': 'bayern',
    'paris': 'paris-fc', 'psg': 'psg', 'paris sg': 'psg', 'paris saint germain': 'psg',
    'marsilya': 'marseille', 'marseille': 'marseille', 'olympique marsilya': 'marseille',
    'le havre': 'havre-ac', 'havre': 'havre-ac',
    'lyon': 'olympique-lyonnais', 'lille': 'losc',
    'athletic bilbao': 'athletic', 'bilbao': 'athletic',
    'santander': 'r-racing-club', 'racing santander': 'r-racing-club',
    'deportivo la coruna': 'rc-deportivo', 'la coruna': 'rc-deportivo',
    'atletico madrid': 'atletico', 'atl. madrid': 'atletico', 'celta vigo': 'rc-celta', 'celta': 'rc-celta',
    'inter': 'inter', 'inter milan': 'inter', 'milan': 'milan', 'ac milan': 'milan', 'roma': 'roma', 'as roma': 'roma',
    'man. united': 'man-utd', 'man united': 'man-utd', 'man. city': 'man-city', 'man city': 'man-city',
    'wolves': null, 'spurs': 'tottenham', 'newcastle': 'newcastle', 'nottingham': 'nottingham-forest', 'nott. forest': 'nottingham-forest',
    'sporting lizbon': 'sporting', 'sporting lisbon': 'sporting',
    'kopenhag': 'copenhagen', 'kobenhavn': 'copenhagen', 'fc kopenhag': 'copenhagen', 'copenhagen': 'copenhagen',
    'nordsjaelland': 'nordsjaelland', 'agf aarhus': 'agf', 'aarhus': 'agf',
    'sahtar donetsk': 'shakhtar-donetsk', 'shakhtar': 'shakhtar-donetsk',
    'slavia prag': 'slavia-prague', 'sparta prag': 'sparta-praha', 'viktoria plzen': 'viktoria-plzen',
    'aek atina': 'aek-athens', 'olympiakos': 'olympiacos', 'olimpiakos': 'olympiacos', 'panatinaikos': 'panathinaikos', 'ofi crete': 'ofi', 'ofi girit': 'ofi',
    'kizilyildiz': 'crvena-zvezda', 'crvena zvezda': 'crvena-zvezda', 'red star belgrade': 'crvena-zvezda',
    'dinamo zagreb': 'dinamo-zagreb', 'hajduk split': 'hajduk-split',
    'cska sofya': 'cska-sofia', 'levski sofya': 'levski', 'ludogorets': null,
    'omonia': 'omonoia', 'omonia lefkosa': 'omonoia', 'pafos fc': 'pafos',
    'bodo glimt': 'bodo-glimt', 'brugge': 'club-brugge', 'union saint gilloise': 'union-saint-gilloise', 'st. truidense': 'sint-truidense',
    'nec nijmegen': 'nec-nijmegen', 'az alkmaar': 'az-alkmaar',
    'lech poznan': 'lech-poznan', 'jagiellonia bialystok': 'jagiellonia',
    'kairat almati': 'kairat', 'kairat almaty': 'kairat', 'kauno zalgiris': 'kauno-zalgiris',
    'hapoel beer sheva': 'hapoel-beer-sheva', 'inter club d escaldes': 'inter-escaldes', 'riga fc': 'riga', 'rigas fs': 'riga',
    'u craiova': 'u-craiova', 'craiova': 'u-craiova', 'iberia 1999': 'iberia', 'ararat armenia': 'ararat-armenia',
    'amed sportif faaliyetler': 'amed-sk', 'amedspor': 'amed-sk', 'istanbul basaksehir': 'basaksehir', 'rams basaksehir': 'basaksehir',
    'rizespor': 'caykur-rizespor', 'erzurumspor': 'erzurumspor-fk', 'gaziantep': 'gaziantep-fk', 'corum': 'corum-fk',
    /* Same words, different clubs. */
    'sc escaldes': null, 'eindhoven': null, 'fc eindhoven': null, 'frankfurt 1899': null, 'fsv frankfurt': null, 'barcelona sc': null,
    'psv': 'psv', 'sporting cp': 'sporting'
  };
  /* Bookmaker league country (Turkish) -> catalog league tags. */
  const COUNTRY = {
    'türkiye': ['Türkiye'], 'ingiltere': ['England'], 'ispanya': ['España'], 'italya': ['Italia'], 'almanya': ['Deutschland'], 'fransa': ['France'],
    'portekiz': ['Portugal', 'portugal'], 'hollanda': ['Nederland', 'netherlands'], 'belçika': ['Belgique', 'belgium'], 'norveç': ['Norge', 'norway'],
    'ukrayna': ['Україна'], 'çekya': ['Česko', 'czech-republic'], 'çek cumhuriyeti': ['Česko', 'czech-republic'], 'slovakya': ['Slovensko'],
    'yunanistan': ['Ελλάδα', 'greece'], 'avusturya': ['Österreich', 'austria'], 'azerbaycan': ['Azərbaycan'], 'iskoçya': ['scotland'], 'israil': ['israel'],
    'bulgaristan': ['bulgaria'], 'hırvatistan': ['croatia'], 'slovenya': ['slovenia'], 'ermenistan': ['armenia'], 'polonya': ['poland'],
    'güney kıbrıs': ['cyprus'], 'kıbrıs': ['cyprus'], 'macaristan': ['hungary'], 'bosna hersek': ['bosnia-and-herzegovina'], 'danimarka': ['denmark'],
    'andorra': ['andorra'], 'finlandiya': ['finland'], 'cebelitarık': ['gibraltar'], 'isviçre': ['switzerland'], 'letonya': ['latvia'], 'romanya': ['romania'],
    'gürcistan': ['georgia'], 'sırbistan': ['serbia'], 'arnavutluk': ['albania'], 'isveç': ['sweden'], 'litvanya': ['lithuania'], 'kazakistan': ['kazakhstan']
  };
  const LOWER = /(^|\s)([2-9]\.|serie [b-z]\b|segunda|primera rfef|tercera|ligue 2|championship|ulusal|national|amatör|bölgesel|regional|tweede|eerste|juvenil|kadın|u\d\d|rezerv|gençlik|challenge|futbol ligi|j\.lig)/;
  const INTERNATIONAL = /uefa|şampiyonlar ligi|avrupa ligi|konferans ligi|hazırlık|uluslararası|kulüpler|dünya/;
  const SECOND_1LIG = new Set(['türkiye', 'ingiltere', 'ispanya', 'italya', 'almanya', 'fransa', 'portekiz', 'hollanda', 'belçika', 'polonya', 'danimarka', 'isviçre', 'avusturya', 'yunanistan', 'norveç', 'isveç', 'iskoçya', 'bulgaristan', 'macaristan', 'slovakya', 'hırvatistan', 'sırbistan']);
  const CUP = /kupa|cup|pokal|coppa|copa|coupe|taça|beker/;
  /* May a non-exact name in this competition stand for this catalog club? Top flight or cup of its own country,
   * or a European/international club competition. Unknown competition: yes. */
  function leagueFits(team, league) {
    if (!league) return true;
    const l = String(league).toLocaleLowerCase('tr-TR').trim();
    const key = Object.keys(COUNTRY).sort((a, b) => b.length - a.length).find(k => l.startsWith(k + ' '));
    if (!key) return INTERNATIONAL.test(l);
    if (!COUNTRY[key].includes(team.league)) return false;
    if (CUP.test(l)) return true;
    /* "1. Lig" is the second tier where the top flight has its own name; in Czechia, Romania, Cyprus it is the top. */
    if (/1\. ?lig/.test(l) && SECOND_1LIG.has(key)) return false;
    return !LOWER.test(l);
  }
  const NOISE = new Set(['fc', 'cf', 'sc', 'sv', 'afc', 'ac', 'as', 'rc', 'rcd', 'ca', 'ud', 'sco', 'fk', 'sk', 'tsg', 'vfb', 'vfl', 'bk', 'if', 'ik', 'cd', 'sd', 'club', 'de', 'la', 'del', 'the', 'and', 'r', 'k', 'kv', 'kaa', 'rsc', 'gnk', 'jk', 'ks', 'aj', 'ogc', 'losc', 'estac', 'calcio', '1', '05', '04', '29', '1899', '1846', '1907', '1909']);
  /* Second teams, youth and women: no first-team crest. */
  const SIDE = /(^|\s)(ii|iii|b|c|u\d{2}|k|kadin|kadinlar|women|w|fem|femenino|feminin|frauen|ladies|juvenil|primavera|castilla|reserves|res|amator|youth|gelistirme)(\s|$)|\(k\)|\(w\)|\bu\d{2}\b/;

  function tokens(name) {
    const out = [];
    for (const w of fold(name).split(' ')) {
      const t = w.replace(/\.+$/, '');
      if (!t) continue;
      if (w.endsWith('.') && t.length <= 2) { out.push({ t, initial: true }); continue; }
      const c = t.replace(/\./g, '');
      if (!c || NOISE.has(c)) continue;
      out.push({ t: c, initial: false });
    }
    return out;
  }
  function same(q, c) {
    if (q.initial) return c.startsWith(q.t);
    if (q.t === c) return true;
    return q.t.length >= 5 && c.startsWith(q.t); // "Hamburg" -> "Hamburger", never "Portonovo" -> "Porto"
  }

  const cache = new WeakMap();
  function index(Cat) {
    if (cache.has(Cat)) return cache.get(Cat);
    const clubs = (Cat.all || []).filter(t => t.logo && !/^Millî|national/i.test(String(t.league || '')) && !t.national);
    const byId = new Map((Cat.all || []).map(t => [t.id, t]));
    const forms = clubs.map(t => ({ team: t, forms: [t.name, t.names && t.names.tr, t.names && t.names.en, t.id.replace(/-/g, ' ')].filter(Boolean).map(tokens).map(ts => ts.map(x => x.t)) }));
    const v = { byId, forms };
    cache.set(Cat, v);
    return v;
  }

  function resolve(Cat, name, league) {
    if (!Cat || !name) return null;
    const raw = String(name).trim();
    const f = fold(raw);
    if (!f || SIDE.test(f)) return null;
    const direct = Cat.find && Cat.find(raw);
    if (direct && direct.logo) return direct;
    const ix = index(Cat);
    if (Object.prototype.hasOwnProperty.call(EXONYMS, f)) { const t = EXONYMS[f] && ix.byId.get(EXONYMS[f]); return t && leagueFits(t, league) ? t : null; }
    const q = tokens(raw);
    if (!q.length) return null;
    /* Every bookmaker token must sit in one catalog name form (in any order); the match has to be unique. */
    const hits = new Set();
    for (const { team, forms } of ix.forms) {
      for (const form of forms) {
        if (!form.length) continue;
        const used = new Set();
        const ok = q.every(x => { const i = form.findIndex((c, k) => !used.has(k) && same(x, c)); if (i < 0) return false; used.add(i); return true; });
        /* A single generic word ("United", "City", "Real") never decides on its own. */
        if (ok && !(q.length === 1 && q[0].t.length < 4)) { hits.add(team); break; }
      }
    }
    return hits.size === 1 && leagueFits([...hits][0], league) ? [...hits][0] : null;
  }

  return { resolve, fold, leagueFits, EXONYMS };
});
