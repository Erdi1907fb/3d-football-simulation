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
    'deportivo a coruna': 'rc-deportivo', 'deportivo la coruna': 'rc-deportivo', 'la coruna': 'rc-deportivo',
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
    'bodo glimt': 'bodo-glimt', 'brugge': 'club-brugge', 'union saint gilloise': 'union-saint-gilloise', 'st.truiden': 'sint-truidense', 'st. truiden': 'sint-truidense', 'st. truidense': 'sint-truidense',
    'nec nijmegen': 'nec-nijmegen', 'az alkmaar': 'az-alkmaar',
    'lech poznan': 'lech-poznan', 'jagiellonia bialystok': 'jagiellonia',
    'kairat almati': 'kairat', 'kairat almaty': 'kairat', 'kauno zalgiris': 'kauno-zalgiris',
    'hapoel beer sheva': 'hapoel-beer-sheva', 'inter club d escaldes': 'inter-escaldes', 'riga fc': 'riga', 'rigas fs': 'riga',
    'u craiova': 'u-craiova', 'craiova': 'u-craiova', 'iberia 1999': 'iberia', 'ararat armenia': 'ararat-armenia',
    'amed sportif': 'amed-sk', 'amed spor': 'amed-sk', 'amed sportif faaliyetler': 'amed-sk', 'amedspor': 'amed-sk', 'istanbul basaksehir': 'basaksehir', 'rams basaksehir': 'basaksehir',
    'rizespor': 'caykur-rizespor', 'erzurumspor': 'erzurumspor-fk', 'gaziantep': 'gaziantep-fk', 'corum': 'corum-fk',
    /* Same words, different clubs. */
    'sc escaldes': null, 'eindhoven': null, 'fc eindhoven': null, 'frankfurt 1899': null, 'fsv frankfurt': null, 'barcelona sc': null,
    'psv': 'psv', 'sporting cp': 'sporting',
    'dundee': 'dundee-fc', 'dundee utd': 'dundee-united', 'dundee u.': 'dundee-united', 'hearts': 'hearts', 'heart of midlothian': 'hearts'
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
  // Results carry the studio label rather than the bookmaker's country prefix.
  const TOP_FLIGHTS = new Map([
    ['trendyol super lig','Türkiye'],['super lig','Türkiye'],['premier lig','England'],
    ['premier league','England'],['la liga','España'],['bundesliga','Deutschland'],
    ['serie a','Italia'],['ligue 1','France'],
    ['eredivisie','Hollanda'],['belgian pro league','Belçika'],['belcika pro ligi','Belçika'],['belcika pro lig','Belçika'],['scottish premiership','İskoçya']
  ]);
  function leagueFits(team, league) {
    if (!league) return true;
    const l = String(league).toLocaleLowerCase('tr-TR').trim();
    const country = TOP_FLIGHTS.get(fold(l));
    if (country) return (COUNTRY[country.toLocaleLowerCase('tr-TR')] || [country]).includes(team.league);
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

  // FotMob team IDs, checked against the 2026-27 fixture lists.
  const fotmobClubs = {
    "1569": "kocaelispor",
    "1693": "kups",
    "1773": "oh-leuven",
    "1925": "goztepe",
    "1933": "basaksehir",
    "1957": "jagiellonia",
    "2137": "pafos",
    "2166": "caykur-rizespor",
    "2182": "lech-poznan",
    "4081": "gaziantep-fk",
    "4622": "celje",
    "4678": "alanyaspor",
    "4681": "eyupspor",
    "4685": "kasimpasa",
    "6019": "slovan-bratislava",
    "6033": "viktoria-plzen",
    "6379": "paris-fc",
    "6413": "pec-zwolle",
    "6414": "telstar",
    "6422": "fortuna-sittard",
    "6433": "go-ahead-eagles",
    "6504": "monza",
    "6702": "lommel-sk",
    "7753": "ofi",
    "7758": "jablonec",
    "7787": "slavia-prague",
    "7788": "sc-cambuur",
    "7800": "genclerbirligi",
    "7881": "venezia",
    "7896": "lugano",
    "7943": "sassuolo",
    "7978": "union-saint-gilloise",
    "8037": "kairat",
    "8044": "omonoia",
    "8071": "agf",
    "8113": "midtjylland",
    "8121": "angers-sco",
    "8127": "mjallby",
    "8149": "union-berlin",
    "8178": "leverkusen",
    "8203": "kv-mechelen",
    "8222": "ferencvaros",
    "8226": "tsg-hoffenheim",
    "8232": "sv-elversberg",
    "8302": "sevilla-fc",
    "8305": "getafe-cf",
    "8315": "athletic",
    "8342": "club-brugge",
    "8358": "sc-freiburg",
    "8370": "rayo-vallecano",
    "8371": "ca-osasuna",
    "8391": "copenhagen",
    "8402": "bodo-glimt",
    "8406": "fc-augsburg",
    "8455": "chelsea",
    "8456": "man-city",
    "8460": "sc-paderborn",
    "8463": "leeds-united",
    "8464": "nec-nijmegen",
    "8468": "brann",
    "8472": "sunderland",
    "8475": "sk-beveren",
    "8476": "lillestrom",
    "8478": "viking",
    "8521": "stade-brestois-29",
    "8524": "atalanta",
    "8525": "willem-ii",
    "8529": "cagliari",
    "8535": "fiorentina",
    "8543": "lazio",
    "8558": "rcd-espanyol",
    "8560": "real-sociedad",
    "8563": "aek-athens",
    "8564": "milan",
    "8571": "kv-kortrijk",
    "8581": "levante-ud",
    "8583": "aj-auxerre",
    "8586": "tottenham",
    "8588": "rc-lens",
    "8592": "marseille",
    "8593": "ajax",
    "8600": "udinese",
    "8603": "real-betis",
    "8611": "twente",
    "8614": "sparta-rotterdam",
    "8622": "konyaspor",
    "8632": "levski",
    "8633": "real-madrid",
    "8634": "barcelona",
    "8635": "anderlecht",
    "8636": "inter",
    "8637": "galatasaray",
    "8638": "olympiacos",
    "8639": "losc",
    "8640": "psv",
    "8650": "liverpool",
    "8667": "hull-city",
    "8668": "everton",
    "8669": "coventry-city",
    "8674": "fc-groningen",
    "8678": "bournemouth",
    "8682": "le-mans-fc",
    "8686": "roma",
    "8687": "crvena-zvezda",
    "8689": "fc-lorient",
    "8695": "fenerbahce",
    "8696": "r-racing-club",
    "8697": "werder-bremen",
    "8722": "1-fc-koln",
    "9728": "shakhtar-donetsk",
    "9746": "havre-ac",
    "9748": "olympique-lyonnais",
    "9750": "samsunspor",
    "9752": "trabzonspor",
    "9754": "hapoel-beer-sheva",
    "9768": "sporting",
    "9772": "benfica",
    "9773": "porto",
    "9783": "rc-deportivo",
    "9788": "borussia-monchengladbach",
    "9789": "dortmund",
    "9790": "hamburger-sv",
    "9804": "torino",
    "9810": "eintracht-frankfurt",
    "9823": "bayern",
    "9825": "arsenal",
    "9826": "crystal-palace",
    "9829": "monaco",
    "9831": "ogc-nice",
    "9847": "psg",
    "9848": "rc-strasbourg",
    "9851": "stade-rennais",
    "9857": "bologna",
    "9860": "hearts",
    "9864": "malaga-cf",
    "9866": "deportivo-alaves",
    "9875": "napoli",
    "9879": "fulham",
    "9885": "juventus",
    "9888": "lecce",
    "9891": "frosinone",
    "9902": "ipswich-town",
    "9905": "mainz-05",
    "9906": "atletico",
    "9908": "fc-utrecht",
    "9910": "rc-celta",
    "9925": "celtic",
    "9937": "brentford",
    "9941": "toulouse-fc",
    "9977": "lask",
    "9984": "cercle-brugge",
    "9985": "standard-liege",
    "9986": "charleroi",
    "9987": "krc-genk",
    "9988": "royal-antwerp",
    "9991": "gent",
    "9997": "sint-truidense",
    "10000": "zulte-waregem",
    "10001": "kvc-westerlo",
    "10013": "salzburg",
    "10014": "sturm-graz",
    "10039": "egnatia",
    "10050": "inter-escaldes",
    "10116": "borac",
    "10144": "cska-sofia",
    "10154": "hajduk-split",
    "10156": "dinamo-zagreb",
    "10167": "parma",
    "10171": "como",
    "10188": "besiktas",
    "10189": "schalke-04",
    "10191": "thun",
    "10200": "panathinaikos",
    "10202": "nordsjaelland",
    "10203": "nottingham-forest",
    "10204": "brighton",
    "10205": "villarreal-cf",
    "10217": "ado-den-haag",
    "10218": "excelsior",
    "10228": "sc-heerenveen",
    "10229": "az-alkmaar",
    "10233": "genoa",
    "10235": "feyenoord",
    "10242": "estac-troyes",
    "10247": "sparta-praha",
    "10252": "aston-villa",
    "10260": "man-utd",
    "10261": "newcastle",
    "10264": "sc-braga",
    "10267": "valencia-cf",
    "10268": "elche-cf",
    "10269": "vfb-stuttgart",
    "96498": "amed-sk",
    "178475": "leipzig",
    "212820": "torreense",
    "281467": "erzurumspor-fk",
    "357274": "corum-fk",
    "439132": "kauno-zalgiris",
    "480286": "u-craiova",
    "480291": "iberia",
    "545012": "lincoln-red-imps",
    "624924": "riga",
    "866109": "ararat-armenia",
    "951893": "sabah",
    "1218969": "raal-la-louviere",
    "9938": "dundee-united",
    "8548": "rangers",
    "8596": "falkirk",
    "9800": "st-mirren",
    "8485": "aberdeen",
    "8467": "st-johnstone",
    "8597": "kilmarnock",
    "10251": "hibernian",
    "9927": "motherwell",
    "8284": "dundee-fc"
};
  function resolve(Cat, name, league, fotmobId) {
    if (!Cat || !name) return null;
    const raw = String(name).trim();
    const f = fold(raw);
    // "Willem II" is the club's own name, not a second team.
    if (!f || SIDE.test(f.replace(/^willem ii\b/, 'willem'))) return null;
    if (fotmobId && Object.hasOwn(fotmobClubs, fotmobId)) {
      const known = index(Cat).byId.get(fotmobClubs[fotmobId]);
      if (known?.logo) return known;
    }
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
