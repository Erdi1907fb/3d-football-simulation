<?php
declare(strict_types=1);
/*
 * V315 iddaa lineup source (first source). iddaa.com's own statistics service publishes the expected XI, formation,
 * shirt numbers, bench and the injured/suspended list for the main leagues as soon as a match is on the iddaa
 * bulletin (~2-2.5 days ahead). Path from iddaa.com's own JS bundle: statisticsv2 /statistics/soccer/lineup/{eventId}.
 * Read-only, public, no login. Whenever iddaa has a lineup it replaces the other providers; when it has none (match
 * not on the bulletin yet, lower leagues) the existing providers stay untouched. A confirmed XI from another provider
 * is kept only while iddaa still marks its own XI as probable (pl=true).
 * Every iddaa name ("M. Şengezer", #16) is linked to the club's current roster (name + shirt number), so player ids,
 * birth dates, faces and real heads keep working; an unmatched name stays a plain named player, never a guess.
 */
require_once __DIR__ . '/coupons.php';
require_once __DIR__ . '/iddaa.php';

function idl_fold(string $s): string {
    $s = function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
    $s = strtr($s, ['ł' => 'l', 'ń' => 'n', 'ś' => 's', 'ź' => 'z', 'ż' => 'z', 'ć' => 'c', 'č' => 'c', 'š' => 's', 'ž' => 'z', 'ř' => 'r', 'ě' => 'e', 'ý' => 'y',
        'đ' => 'd', 'ă' => 'a', 'ș' => 's', 'ț' => 't', 'ţ' => 't', 'â' => 'a', 'ê' => 'e', 'î' => 'i', 'ô' => 'o', 'û' => 'u', 'ë' => 'e', 'ï' => 'i', 'ä' => 'a',
        'ß' => 'ss', 'ō' => 'o', 'ū' => 'u', 'ğ' => 'g', 'ı' => 'i', 'ş' => 's', 'ç' => 'c', 'ö' => 'o', 'ü' => 'u', 'é' => 'e', 'è' => 'e', 'á' => 'a', 'à' => 'a',
        'ã' => 'a', 'ø' => 'o', 'å' => 'a', 'æ' => 'ae', 'ñ' => 'n', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ò' => 'o', 'ì' => 'i', 'ù' => 'u', 'õ' => 'o', 'ė' => 'e',
        'ą' => 'a', 'ę' => 'e', 'ő' => 'o', 'ű' => 'u', 'ň' => 'n', 'ť' => 't', 'ď' => 'd', 'ľ' => 'l', 'ĺ' => 'l', 'ŕ' => 'r', 'ů' => 'u', 'ğ' => 'g', 'İ' => 'i']);
    return $s;
}
function idl_tokens(string $s): array {
    return array_values(array_filter(array_map(fn($t) => preg_replace('/[^a-z0-9]/', '', $t), preg_split('/[\s.\-\']+/u', idl_fold($s))), fn($t) => $t !== ''));
}

/* V327: Turkish exonyms in iddaa's bulletin → the names other providers use. */
function idl_exonym(string $s): string {
    static $map = ['munih' => 'munich', 'lizbon' => 'lisbon', 'prag' => 'prague', 'kopenhag' => 'copenhagen', 'atina' => 'athens', 'viyana' => 'vienna',
        'bukres' => 'bucharest', 'varsova' => 'warsaw', 'belgrad' => 'belgrade', 'moskova' => 'moscow', 'londra' => 'london', 'roma' => 'roma', 'milano' => 'milan',
        'kiev' => 'kyiv', 'selanik' => 'thessaloniki', 'brugge' => 'brugge', 'zagrep' => 'zagreb', 'sofya' => 'sofia', 'budapeste' => 'budapest', 'pire' => 'piraeus', 'lyon' => 'lyon',
        'bern' => 'bern', 'cenevre' => 'geneva', 'brüksel' => 'brussels', 'bruksel' => 'brussels', 'hamburg' => 'hamburg', 'koln' => 'koln'];
    $t = preg_split('/(\s+)/u', idl_fold($s), -1, PREG_SPLIT_DELIM_CAPTURE);
    foreach ($t as &$w) { $k = preg_replace('/[^a-z0-9]/', '', $w); if (isset($map[$k])) $w = $map[$k]; } unset($w);
    return implode('', $t);
}
/* Clubs whose names share no distinctive token across providers. */
function idl_canon(string $s): string {
    static $alias = [
        'rc deportivo'=>'deportivo-coruna', 'deportivo la coruna'=>'deportivo-coruna', 'deportivo de la coruna'=>'deportivo-coruna', 'deportivo a coruna'=>'deportivo-coruna',
        'rc deportivo la coruna'=>'deportivo-coruna', 'rc deportivo de la coruna'=>'deportivo-coruna', 'la coruna'=>'deportivo-coruna',
        'santander'=>'racing-santander', 'racing santander'=>'racing-santander', 'r racing club'=>'racing-santander', 'real racing club'=>'racing-santander',
        'racing de santander'=>'racing-santander', 'real racing club santander'=>'racing-santander', 'real racing club de santander'=>'racing-santander',
        'omonia'=>'omonoia-nicosia', 'omonoia'=>'omonoia-nicosia', 'omonoia nicosia'=>'omonoia-nicosia',
        'marsilya'=>'marseille', 'olympique marseille'=>'marseille', 'marseille'=>'marseille',
        'lyon'=>'lyon', 'olympique lyonnais'=>'lyon', 'rc celta'=>'celta', 'celta vigo'=>'celta',
        'marsilya'=>'marseille', 'marseille'=>'marseille', 'olympique marseille'=>'marseille', 'olympique de marseille'=>'marseille',
        'kairat'=>'kairat', 'k almaty'=>'kairat', 'kairat almaty'=>'kairat',
        'un craiova'=>'universitatea-craiova', 'universitatea craiova'=>'universitatea-craiova',
        'fc iberia 1999'=>'iberia-1999', 'iberia 1999'=>'iberia-1999', 'iberia'=>'iberia-1999',
        'kizil yildiz'=>'crvena-zvezda', 'kuopion'=>'kups', 'kuopion palloseura'=>'kups', 'kups'=>'kups',
        'agf aarhus'=>'agf', 'agf'=>'agf',
        'sporting lizbon' => 'sporting-cp', 'sporting lisbon' => 'sporting-cp', 'sporting cp' => 'sporting-cp', 'sporting clube de portugal' => 'sporting-cp',
        'kizilyildiz' => 'crvena-zvezda', 'crvena zvezda' => 'crvena-zvezda', 'red star belgrade' => 'crvena-zvezda', 'fk crvena zvezda' => 'crvena-zvezda',
        'bayern munih' => 'bayern', 'bayern munich' => 'bayern', 'bayern munchen' => 'bayern', 'fc bayern munchen' => 'bayern',
        'slavia prag' => 'slavia-praha', 'slavia prague' => 'slavia-praha', 'slavia praha' => 'slavia-praha', 'sk slavia praha' => 'slavia-praha',
        'sparta prag' => 'sparta-praha', 'sparta prague' => 'sparta-praha', 'sparta praha' => 'sparta-praha', 'ac sparta praha' => 'sparta-praha',
        'b leverkusen' => 'leverkusen', 'bayer leverkusen' => 'leverkusen', 'bayer 04 leverkusen' => 'leverkusen',
        'b dortmund' => 'dortmund', 'borussia dortmund' => 'dortmund', 'b monchengladbach' => 'gladbach', 'borussia monchengladbach' => 'gladbach', 'b m gladbach' => 'gladbach',
        'psv' => 'psv', 'psv eindhoven' => 'psv', 'inter' => 'inter', 'inter milan' => 'inter', 'internazionale' => 'inter', 'fc internazionale milano' => 'inter',
        'psg' => 'psg', 'paris saint germain' => 'psg', 'paris sg' => 'psg', 'man city' => 'man-city', 'manchester city' => 'man-city', 'man utd' => 'man-utd', 'manchester united' => 'man-utd',
        'olympiakos' => 'olympiacos', 'olympiacos' => 'olympiacos', 'olympiakos pire' => 'olympiacos', 'olympiacos piraeus' => 'olympiacos', 'ac milan' => 'milan', 'milan' => 'milan',
        'atletico madrid' => 'atletico', 'atletico de madrid' => 'atletico', 'real madrid' => 'real-madrid', 'kopenhag' => 'copenhagen', 'fc kopenhag' => 'copenhagen', 'fc copenhagen' => 'copenhagen', 'kobenhavn' => 'copenhagen', 'fc kobenhavn' => 'copenhagen', 'f c kobenhavn' => 'copenhagen', 'f c copenhagen' => 'copenhagen',
        'koln' => 'koln', 'fc koln' => 'koln', '1 fc koln' => 'koln', 'fc cologne' => 'koln', 'cologne' => 'koln'];
    $k = trim(preg_replace('/[^a-z0-9]+/', ' ', idl_fold($s)));
    return $alias[$k] ?? '';
}

/* Same club? Bulletin names are short ("B. Leverkusen", "Inter"); both sides and the kick-off must agree. */
/* Saudi, Greek, Dutch, Belgian and Scottish clubs are written differently by every source (Khlood / Kholood, Paneitolikos / Panetolikos).
 * Only complete, known names match here, so Al Ahli Doha or Olympiakos Nicosia never do. */
function idl_guest_club(string $name): ?string {
    static $names = null;
    if ($names === null) foreach ([
        'nassr' => 'nasr', 'hilal' => '', 'ahli' => 'ahlijeddah', 'ittihad' => 'ittihadjeddah itihad', 'shabab' => 'shababriyadh',
        'ettifaq' => 'ittifaq etifaq ettifaqdammam', 'taawoun' => 'taawon taawun', 'fateh' => 'fath fatah', 'fayha' => 'feiha faiha',
        'hazem' => 'hazm', 'khaleej' => 'khaleejsaihat khalij', 'kholood' => 'khlood khulood kholoud khuloud', 'riyadh' => 'riyad',
        'qadsiah' => 'qadisiyah qadisiyya qadsiya qadisiya qadisiah quadisiya', 'diriyah' => 'diraiyah diriya dereya draih', 'neom' => 'neomsports',
        'faisaly' => 'faisaliharmah faisali faisalyharmah', 'abha' => '', 'okhdood' => 'ukhdood akhdoud', 'damac' => 'dhamk damak', 'najma' => 'najmah',
        'panetolikos' => 'paneitolikos gfspanetolikos', 'iraklis' => 'potiraklis iraklisthessaloniki', 'kalamata' => 'pskalamata',
        'aris' => 'aristhessaloniki', 'asteras' => 'asterastripoli asterastripolis asterasaktor', 'volos' => 'volosnps', 'ofi' => 'oficrete',
        'kifisia' => 'aekifisia kifissia', 'levadiakos' => 'levadeiakos apolevadiakos apolevadeiakos', 'atromitos' => 'atromitosathens apsatromitosathinon', 'paok' => 'paokthessaloniki paoksaloniki',
        'olympiacos' => 'olympiakos olympiacospiraeus olympiakospiraeus', 'aekathens' => 'aekatina', 'panathinaikos' => 'panathinaikosathens',
        'adodenhaag' => 'denhaag',
        'azalkmaar' => 'az alkmaar',
        'ajax' => 'ajaxamsterdam afcajax',
        'excelsior' => 'excelsiorrotterdam sbvexcelsior',
        'groningen' => '',
        'twente' => 'twenteenschede',
        'utrecht' => '',
        'feyenoord' => 'feyenoordrotterdam',
        'fortunasittard' => '',
        'goaheadeagles' => 'goaheadeaglesdeventer',
        'heerenveen' => '',
        'necnijmegen' => 'nec nijmegen',
        'peczwolle' => 'zwolle',
        'psveindhoven' => 'psv',
        'cambuur' => 'cambuurleeuwarden',
        'spartarotterdam' => '',
        'telstar' => 'telstar1963',
        'willemii' => 'willemiitilburg willem2 willem2tilburg',
        'anderlecht' => 'rscanderlecht',
        'antwerp' => 'royalantwerp rantwerp antwerpen royalantwerpfcb',
        'cerclebrugge' => 'cerclebruggeksv cercle',
        'brugge' => 'bruggekv brugges clubbruggekv',
        'kaagent' => 'gent aagent',
        'kvkortrijk' => 'kortrijk',
        'kvmechelen' => 'mechelen yrkvmechelen',
        'westerlo' => 'kvcwesterlo vcwesterlo',
        'lommel' => 'lommelsk lommelunited',
        'ohleuven' => 'oudheverleeleuven oudheverlee ohl',
        'lalouviere' => 'raallalouviere raal',
        'genk' => 'krcgenk racinggenk racingclubgenk',
        'charleroi' => 'rcharleroi royalcharleroi sportingcharleroi rcsportingcharleroi rcharleroisc',
        'sttruidense' => 'sinttruidense sinttruiden sttruiden sinttruidensevv sttruidensevv stvv struidense',
        'standardliege' => 'standard standardliegeois standardluik rstandardliege royalstandardliege standarddeliege',
        'unionsaintgilloise' => 'unionstgilloise unionsg royaleunionsaintgilloise unionstgilles royaleunionsg royaleunionstgilloise usgilloise unionstgillis',
        'beveren' => 'skbeveren waaslandbeveren',
        'zultewaregem' => 'svzultewaregem',
        'aberdeen' => '',
        'celtic' => 'celticglasgow glasgowceltic',
        'dundee' => '',
        'dundeeunited' => 'dundeeutd dundeeu',
        'falkirk' => '',
        'hearts' => 'heartofmidlothian heartmidlothian heartofmidl',
        'hibernian' => 'hibs hibernianedinburgh',
        'kilmarnock' => '',
        'motherwell' => '',
        'rangers' => 'glasgowrangers rangersglasgow',
        'stjohnstone' => 'saintjohnstone',
        'stmirren' => 'saintmirren',
    ] as $key => $more) foreach (array_filter([$key, ...explode(' ', $more)]) as $n) $names[$n] = $key;
    $s = preg_replace('/[^a-z0-9]+/', ' ', idl_fold($name));
    $s = preg_replace('/\b(?:al|fc|sfc|sc|nfc|club|saudi|ksa|pae)\b/', '', $s);
    return $names[str_replace(' ', '', $s)] ?? null;
}
function idl_team_same(string $a, string $b): bool { return idl_team_compare($a, $b) === true; }
/* true: the same club, false: two clubs known to be different, null: no rule knows this spelling. */
function idl_team_compare(string $a, string $b): ?bool {
    if (trim($a) === '' || trim($b) === '') return null;
    // Two known clubs are decided here: Club Brugge / Cercle Brugge or Royal Antwerp / Royale Union share a word, not a team.
    if (($guest = idl_guest_club($a)) !== null && ($other = idl_guest_club($b)) !== null) return $guest === $other;
    // V327: women's "(K)", reserve and youth sides never match the first team, even when the public names agree.
    $reserve = function (string $s): string { $f = ' ' . trim(preg_replace('/[^a-z0-9]+/', ' ', idl_fold($s))) . ' '; preg_match_all('/(?:^|\s)(ii|iii|u1[6-9]|u2[0-3]|youth|jong|primavera|kadin|kadinlar|women|fem|femenino|feminin)(?=\s|$)/u', $f, $m); if (preg_match('/\s(b|c|k|w)\s$/', $f, $bc)) $m[1][] = $bc[1]; $t = array_map(fn($x) => in_array($x, ['k', 'w', 'kadin', 'kadinlar', 'women', 'fem', 'femenino', 'feminin'], true) ? 'women' : $x, $m[1]); sort($t); return implode(',', array_unique($t)); };
    if ($reserve($a) !== $reserve($b)) return false;
    $na = pp_public_name($a); $nb = pp_public_name($b);
    if ($na !== '' && $na === $nb) return true;
    // V327: iddaa writes Turkish exonyms (Sporting Lizbon, Bayern Münih, Slavia Prag, Kızılyıldız); compare their canonical forms.
    static $portugal=null;
    if($portugal===null){
        $portugal=[];
        foreach(pp_read(__DIR__.'/../assets/portugal.json') as $label=>$club)
            $portugal[trim(idl_fold($label))]=$club;
    }
    $left=$portugal[trim(idl_fold($a))]??null;$right=$portugal[trim(idl_fold($b))]??null;
    if($left!==null&&$right!==null)return $left===$right;
    $ka = idl_canon($a); $kb = idl_canon($b);
    if ($ka !== '' && $ka === $kb) return true;
    if ($ka !== '' && $kb !== '' && $ka !== $kb) return false;
    $a = idl_exonym($a); $b = idl_exonym($b);
    // Same city, different club: Manchester City / United, Real / Atlético Madrid, Inter / AC Milan.
    $marks = ['city', 'united', 'real', 'atletico', 'rovers', 'wednesday', 'county', 'inter', 'ac', 'athletic', 'wanderers', 'albion', 'sporting', 'dynamo', 'dinamo', 'spartak', 'lokomotiv', 'cska', 'torpedo', 'rapid', 'austria', 'hapoel', 'maccabi', 'beitar', 'nacional', 'olimpia', 'universidad'];
    $utd = fn(array $t) => array_map(fn($x) => $x === 'utd' ? 'united' : $x, $t);
    $ma = array_intersect($utd(idl_tokens($a)), $marks); $mb = array_intersect($utd(idl_tokens($b)), $marks);
    if ($ma && $mb && !array_intersect($ma, $mb)) return false;
    $generic = ['real', 'club', 'united', 'city', 'sporting', 'athletic', 'atletico', 'deportivo', 'racing', 'stade', 'olympique', 'union', 'borussia', 'sport', 'calcio', 'football', 'futbol', 'kulubu', 'spor', 'clube', 'fc', 'cf', 'sc', 'ac', 'as', 'fk', 'sk', 'jk', 'bk', 'ssc', 'afc', 'rc', 'cd', 'ud', 'sd', 'us', 'vfb', 'vfl', 'tsg', 'rb', 'sv', 'fsv', 'istanbul', 'de', 'del', 'la', 'le'];
    $ta = array_values(array_filter(idl_tokens($a), fn($t) => strlen($t) >= 4 && !in_array($t, $generic, true)));
    $tb = array_values(array_filter(idl_tokens($b), fn($t) => strlen($t) >= 4 && !in_array($t, $generic, true)));
    foreach ($ta as $x) foreach ($tb as $y) if ($x === $y || (strlen($x) >= 5 && str_starts_with($y, $x)) || (strlen($y) >= 5 && str_starts_with($x, $y))) return true;
    $ca = preg_replace('/[^a-z0-9]/', '', idl_fold($a)); $cb = preg_replace('/[^a-z0-9]/', '', idl_fold($b));
    return strlen($ca) >= 5 && strlen($cb) >= 5 && (str_contains($ca, $cb) || str_contains($cb, $ca)) ? true : null;
}
/* V441: a club plays one match at a time. At one kick-off of one competition a single shared club therefore names the fixture, and the
 * opponent is only spelled in a way no rule knows (CD Nacional / N. Madeira). Never when that opponent is known to be another club.
 * The caller guarantees the kick-off and the competition, and that nothing else fits. */
function idl_same_meeting(string $home, string $away, string $otherHome, string $otherAway): bool {
    $h = idl_team_compare($home, $otherHome); $a = idl_team_compare($away, $otherAway);
    return $h !== false && $a !== false && ($h || $a);
}

/* iddaa event id of a fixture: same kick-off (±10 min), both clubs the same, exactly one candidate. */
function idl_event(array $m, array $cfg, DateTimeImmutable $now, ?callable $fetcher = null): ?int {
    if(($m['source']['name']??'')==='iddaa'&&!empty($m['source']['eventId']))return (int)$m['source']['eventId'];
    $kick = strtotime((string)($m['kickoff'] ?? '')); if (!$kick) return null;
    $p = 'events?st=1&type=0&version=0';
    $list = idd_get_many([$p], $cfg, $now, 600, 'idd_compact', $fetcher)[$p] ?? null;
    if (!$list) return null;
    $hit = []; $near = []; $one = [];
    $home = (string)($m['home']['name'] ?? ''); $away = (string)($m['away']['name'] ?? '');
    foreach ($list['data'] as $e) {
        $gap = abs((int)$e['d'] - $kick); if ($gap > 129600) continue;
        if ($gap <= 600 && idl_same_meeting((string)$e['hn'], (string)$e['an'], $home, $away)) $one[(int)$e['i']] = (string)($e['ci'] ?? '');
        if (!idl_team_same((string)$e['hn'], $home) || !idl_team_same((string)$e['an'], $away)) continue;
        if ($gap <= 600) $hit[(int)$e['i']] = [(int)($e['ci'] ?? 0), (int)$e['d'], (int)($e['nm'] ?? 0)]; else $near[(int)$e['i']] = true;
    }
    // V441: iddaa sometimes lists one match twice (Abha – Al Kholood). The listing with more markets is the one in use.
    if (count($hit) > 1 && count(array_unique(array_map(fn($x) => $x[0] . '|' . $x[1], $hit))) === 1) {
        uksort($hit, fn($x, $y) => $hit[$y][2] <=> $hit[$x][2] ?: $x <=> $y); $hit = array_slice($hit, 0, 1, true);
    }
    // V326: a kick-off moved by the organiser (or a provider time-zone slip) still finds the one fixture of these teams within ±36 h.
    if (count($hit) === 1) return (int)array_key_first($hit);
    if (!$hit && count($near) === 1) return (int)array_key_first($near);
    if ($hit || $near || !$one || !function_exists('fr_competition') || !function_exists('dc_key')) return null;
    // V441: one shared club at the same minute of the same competition, the other spelled in an unknown way.
    [$leagues] = idd_meta($cfg, $now, $fetcher);
    $one = array_filter($one, function ($ci) use ($leagues, $m) {
        $label = (string)($leagues[$ci]['n'] ?? ''); $id = $label === '' ? null : (fr_competition($label) ?? dc_key($label));
        return $id !== null && $id === ($m['competitionId'] ?? null);
    });
    return count($one) === 1 ? (int)array_key_first($one) : null;
}

function idl_compact(string $p, array $d): ?array {
    if (!str_starts_with($p, 'statistics/soccer/lineup/')) return idd_compact($p, $d);
    $team = function ($t) {
        if (!is_array($t) || !is_array($t['p'] ?? null)) return null;
        $rows = [];
        foreach ($t['p'] as $r) {
            if (!is_array($r)) continue;
            $n = trim((string)($r['n'] ?? '')); if ($n === '' || mb_strlen($n) > 80) continue;
            $rows[] = ['n' => $n, 'p' => mb_substr((string)($r['p'] ?? ''), 0, 40), 'ps' => mb_substr((string)($r['ps'] ?? ''), 0, 40),
                'x' => is_numeric($r['px'] ?? null) ? (float)$r['px'] : null, 'y' => is_numeric($r['py'] ?? null) ? (float)$r['py'] : null,
                'j' => is_numeric($r['j'] ?? null) ? (int)$r['j'] : null, 'r' => (bool)($r['r'] ?? false), 'i' => (bool)($r['i'] ?? false), 's' => (bool)($r['s'] ?? false)];
        }
        return ['logo'=>ca_logo($t['lu']??''),'n' => (string)($t['n'] ?? ''), 'f' => (string)($t['f'] ?? ''), 'm' => (string)($t['m'] ?? ''), 'p' => $rows];
    };
    $h = $team($d['h'] ?? null); $a = $team($d['a'] ?? null);
    if (!$h && !$a) return null;
    return ['h' => $h, 'a' => $a, 'pl' => (bool)($d['pl'] ?? true), 'ei' => (int)($d['ei'] ?? 0)];
}

function idl_role_from_text(string $p, string $ps, string $formation): string {
    $p = idl_fold($p); $ps = idl_fold($ps);
    $left = str_contains($ps, 'sol') && !str_contains($ps, 'merkez'); $right = str_contains($ps, 'sag') && !str_contains($ps, 'merkez');
    $backs = (int)explode('-', $formation)[0];
    if (str_contains($p, 'kaleci')) return 'GK';
    if (str_contains($p, 'savunma')) return $left ? ($backs >= 5 ? 'LWB' : 'LB') : ($right ? ($backs >= 5 ? 'RWB' : 'RB') : 'CB');
    if (str_contains($p, 'defansif')) return 'DM';
    if (str_contains($p, 'ofansif')) return $left ? 'LW' : ($right ? 'RW' : 'AM');
    if (str_contains($p, 'orta')) return $left ? ($backs === 3 ? 'LWB' : 'LM') : ($right ? ($backs === 3 ? 'RWB' : 'RM') : 'CM');
    if (str_contains($p, 'santrafor') || str_contains($p, 'hucum') || str_contains($p, 'forvet')) return str_contains($ps, 'sol') && !str_contains($ps, 'merkez') ? 'LW' : (str_contains($ps, 'sag') && !str_contains($ps, 'merkez') ? 'RW' : 'ST');
    return 'CM';
}

/* Link an iddaa row to the club's current player: shirt number + surname, exact short form, or a unique surname. */
function idl_match(array $row, array $pool, int $min = 60): ?array {
    $toks = idl_tokens($row['n']);
    if (!$toks) return null;
    $initial = null;
    if (preg_match('/^\s*(\p{L})\.\s*/u', $row['n'], $mm)) { $initial = substr(implode('', idl_tokens($mm[1])), 0, 1); array_shift($toks); }
    $sur = implode('', $toks); $full = implode('', idl_tokens($row['n']));
    $best = []; $top = 0;
    foreach ($pool as $p) {
        $name = (string)($p['name'] ?? $p['displayName'] ?? $p['fullName'] ?? ''); if ($name === '') continue;
        $pt = idl_tokens($name); if (!$pt) continue;
        $num = $p['number'] ?? $p['jersey'] ?? $p['shirtNumber'] ?? null; $numOk = $row['j'] !== null && is_numeric($num) && (int)$num === $row['j'];
        $short = implode('', idl_tokens((string)($p['shortName'] ?? '')));
        $s = 0;
        if (implode('', $pt) === $full || ($short !== '' && $short === $full)) $s = 100;
        else {
            for ($k = count($pt) - 1; $k >= 0; $k--) {
                $tail = implode('', array_slice($pt, $k));
                if ($tail === $sur && strlen($sur) >= 3) {
                    // The initial may stand for any given name ("U. Nayir" = Mehmet Umut Nayir).
                    $given = array_slice($pt, 0, $k); $hit = $initial !== null && $given && array_filter($given, fn($g) => $g[0] === $initial);
                    $s = 60 + ($hit ? 20 : 0) - ($initial !== null && $given && !$hit ? 40 : 0); break;
                }
            }
            // Same tokens in another order ("Oh Hyeon-Gyu" = "Hyeon-Gyu Oh").
            if (!$s && $initial === null && count($pt) === count($toks) && count($toks) >= 2) { $a = $pt; $b = $toks; sort($a); sort($b); if ($a === $b) $s = 90; }
            // First and last name with a middle name left out ("Sidny Cabral" = Sidny Lopes Cabral).
            if (!$s && $initial === null && count($toks) >= 2 && count($pt) > count($toks) && $pt[0] === $toks[0] && end($pt) === end($toks) && strlen(end($toks)) >= 3) $s = 85;
            // V446: the same with the row holding the longer form ("José Luis Gayà" = José Gayà, "Reinildo Mandava" = Reinildo).
            if (!$s && $initial === null && count($toks) > count($pt) && $toks[0] === $pt[0] && (count($pt) === 1 ? $numOk && strlen($pt[0]) >= 4 : end($pt) === end($toks) && strlen(end($toks)) >= 3)) $s = 85;
            // V446: another form of the given name ("Joe" / Joseph Gomez, "Đorđe" / Djordje Petrović): same surname and initial, and the shirt number may not disagree.
            if (!$s && $initial === null && count($toks) >= 2 && count($pt) >= 2 && end($pt) === end($toks) && strlen(end($toks)) >= 3 && $pt[0][0] === $toks[0][0] && ($numOk || $row['j'] === null || !is_numeric($num))) $s = 62;
            if (!$s && $initial === null && count($toks) >= 2 && count($pt) >= 2 && end($pt) === end($toks) && strlen(end($toks)) >= 3 && $numOk) $s = 35;
            if (!$s && $initial === null && count($toks) === 1 && in_array($sur, $pt, true) && strlen($sur) >= 4) $s = 50;
            if (!$s && strlen($sur) >= 5 && (str_contains(implode('', $pt), $sur))) $s = 35;
        }
        if ($s > 0 && $numOk) $s += 30;
        if ($s <= 0) continue;
        $key = (string)($p['id'] ?? $name);
        if ($s > $top) { $top = $s; $best = [$key => $p]; } elseif ($s === $top) $best[$key] = $p;
    }
    /* V446: one player listed twice under two providers' ids (same name, birth dates not disagreeing) is one candidate; the row with the birth date and the photo speaks for him. */
    if (count($best) > 1) {
        $names = []; $dates = [];
        foreach ($best as $p) { $names[implode(' ', idl_tokens((string)($p['name'] ?? '')))] = true; if (!empty($p['dateOfBirth'])) $dates[substr((string)$p['dateOfBirth'], 0, 10)] = true; }
        if (count($names) === 1 && count($dates) <= 1) { usort($best, fn($a, $b) => (!empty($b['dateOfBirth']) + !empty($b['portrait'])) <=> (!empty($a['dateOfBirth']) + !empty($a['portrait']))); $best = [$best[0]]; }
    }
    return $top >= $min && count($best) === 1 ? array_values($best)[0] : null;
}

/* Real-head registry players of this club (assets/heads/manifest.json, clubs = ESPN team id): a current player missing
 * from our club roster file (e.g. Paul Onuachu at Trabzonspor) still gets his identity, birth date and real head. */
function idl_registry_pool(string $espnId, array $pool): array {
    static $man = null; if ($espnId === '') return [];
    $man ??= pp_read(__DIR__ . '/../assets/heads/manifest.json');
    $known = []; foreach ($pool as $p) $known[pp_public_name((string)($p['name'] ?? ''))] = true;
    $out = [];
    foreach ($man['players'] ?? [] as $e) {
        if (!empty($e['disabledReason']) || !in_array($espnId, array_map('strval', $e['clubs'] ?? []), true) || !$e['ids']) continue;
        if (isset($known[pp_public_name((string)$e['name'])])) continue;
        $out[] = ['id' => (string)$e['ids'][0], 'name' => (string)$e['name'], 'shortName' => (string)($e['names'][1] ?? ''), 'dateOfBirth' => $e['dateOfBirth'] ?? null, '_registry' => true];
    }
    return $out;
}

/* Whole real-head registry, bucketed by surname token: a new signing whose manifest entry has no club yet
 * (e.g. Václav Černý) is accepted only on a full name, or initial + surname, that is unique in the whole registry. */
function idl_global_registry(array $row): array {
    static $idx = null;
    if ($idx === null) {
        $idx = []; $man = pp_read(__DIR__ . '/../assets/heads/manifest.json');
        foreach ($man['players'] ?? [] as $e) {
            if (!empty($e['disabledReason']) || empty($e['ids'])) continue;
            $p = ['id' => (string)$e['ids'][0], 'name' => (string)$e['name'], 'shortName' => (string)($e['names'][1] ?? ''), 'dateOfBirth' => $e['dateOfBirth'] ?? null, '_registry' => true];
            $keys = [];
            foreach ($e['names'] ?? [$e['name']] as $n) foreach (idl_tokens((string)$n) as $t) if (strlen($t) >= 2) $keys[$t] = true;
            foreach (array_keys($keys) as $t) $idx[$t][$p['id']] = $p;
        }
    }
    $toks = idl_tokens($row['n']); $out = [];
    foreach ($toks as $t) foreach ($idx[$t] ?? [] as $id => $p) $out[$id] = $p;
    return array_values($out);
}

/* V448: nobody matched by name alone. The one player of this club with the same shirt number is meant when only the spelling
 * differs: two initials ("T.P.Chukwuani"), a slip of up to two letters ("C.Ramsey"), or a double surname ("M.Kamson-Kamara"). */
function idl_near(array $row, array $pool): ?array {
    if (!is_numeric($row['j'] ?? null)) return null;
    $same = array_values(array_filter($pool, fn($p) => is_numeric($p['number'] ?? null) && (int)$p['number'] === (int)$row['j']));
    $ids = []; foreach ($same as $p) $ids[(string)($p['id'] ?? $p['name'] ?? '')] = $p;
    if (count($ids) !== 1) return null;
    $p = array_values($ids)[0]; $mine = idl_tokens((string)$row['n']); $his = idl_tokens((string)($p['name'] ?? ''));
    $long = fn($t) => array_values(array_filter($t, fn($x) => strlen($x) >= 4)); $a = $long($mine); $b = $long($his);
    if (!$a || !$b || !$mine || !$his || $mine[0][0] !== $his[0][0]) return null;
    foreach ($a as $x) foreach ($b as $y) if ($x === $y || strlen($x) >= 5 && $x[0] === $y[0] && levenshtein($x, $y) <= 2) return $p;
    return null;
}

function idl_player(array $row, array $pool, string $team, string $role, array $registry = [], bool $everywhere = true): array {
    $p = idl_match($row, $pool);
    $src = 'iddaa-name-on-real-head-registry';
    if (!$p && $registry) $p = idl_match($row, $registry);
    if (!$p && $everywhere && ($g = idl_match($row, idl_global_registry($row), 80))) { $p = $g; $src = 'iddaa-name-on-global-head-registry'; }
    if (!$p) $p = idl_near($row, $pool);
    if ($p && !empty($p['_registry'])) {
        unset($p['_registry']);
        return array_merge($p, ['number' => $row['j'], 'roles' => [$role], 'position' => $role, 'naturalRoles' => [$role], 'appearance' => null,
            'portrait' => null, 'identitySource' => $src]);
    }
    if ($p) {
        $out = array_merge($p, ['roles' => [$role], 'position' => $role, 'naturalRoles' => pp_lineup_natural_roles($p) ?: [$role], 'identitySource' => 'iddaa-name-and-number-on-current-roster']);
        if ($row['j'] !== null) $out['number'] = $row['j'];
        return $out;
    }
    $id = 'idd-' . $team . '-' . ($row['j'] ?? substr(hash('sha256', $row['n']), 0, 8));
    return ['id' => $id, 'name' => $row['n'], 'shortName' => $row['n'], 'number' => $row['j'], 'roles' => [$role], 'position' => $role, 'naturalRoles' => [$role],
        'appearance' => null, 'portrait' => null, 'identitySource' => 'iddaa-name-only'];
}

/* Club registry entry: exact name first, else the one registry club of this competition with the same short name. */
function idl_club_entry(array $side, string $iddaaName, string $competition): ?array {
    $e = pp_club_entry($side); if ($e) return $e;
    $hit = [];
    foreach (pp_club_registry()['teams'] ?? [] as $t) {
        if ($competition !== '' && ($t['competitionId'] ?? '') !== $competition) continue;
        if (idl_team_same((string)$t['name'], (string)($side['name'] ?? '')) || ($iddaaName !== '' && idl_team_same((string)$t['name'], $iddaaName))) $hit[(string)$t['espnId']] = $t;
    }
    return count($hit) === 1 ? array_values($hit)[0] : null;
}

function idl_pool(array $m, string $side, ?array $team, array $cfg, string $iddaaName = ''): array {
    $pool = array_merge($team['players'] ?? [], $team['bench'] ?? []);
    $entry = idl_club_entry($m[$side] ?? [], $iddaaName, (string)($m['competitionId'] ?? ''));
    if ($entry) {
        $pool = array_merge($pool, $entry['team']['players'] ?? [], $entry['team']['bench'] ?? []);
        $saved = pp_read($cfg['storage_dir'] . '/club-team-' . (string)$entry['espnId'] . '.json');
        $pool = array_merge($pool, $saved['team']['players'] ?? [], $saved['team']['bench'] ?? []);
    }
    $seen = []; $out = [];
    foreach ($pool as $p) { if (!is_array($p)) continue; $k = (string)($p['id'] ?? '') . '|' . pp_public_name((string)($p['name'] ?? '')); if (isset($seen[$k])) continue; $seen[$k] = true; $out[] = $p; }
    return $out;
}

/* V327: iddaa's starters → exactly 11. iddaa sometimes lists 12 "starters" without pitch coordinates (a squad list).
 * Keep one goalkeeper and fill the formation lines (defence = first digit, attack = last digit, midfield = the rest);
 * surplus players are chosen by the other provider's XI first, then iddaa's own order; a surplus forward or defender
 * may cover a missing midfield place. */
function idl_pick_xi(array $rows, string $formation, ?array $old): ?array {
    $line = function (array $r): string { $p = idl_fold($r['p']); return str_contains($p, 'kaleci') ? 'G' : (str_contains($p, 'savunma') || str_contains($p, 'defans') ? 'D' : (str_contains($p, 'hucum') || str_contains($p, 'forvet') ? 'F' : 'M')); };
    if (count($rows) === 11) return count(array_filter($rows, fn($r) => $line($r) === 'G')) === 1 ? $rows : null;
    if (count($rows) < 11 || count($rows) > 14) return null;
    $parts = array_map('intval', explode('-', $formation)); $need = ['G' => 1, 'D' => $parts[0] ?? 4, 'F' => count($parts) > 1 ? end($parts) : 1];
    $need['M'] = 10 - $need['D'] - $need['F'];
    $oldNames = []; foreach ($old['players'] ?? [] as $p) foreach (idl_tokens((string)($p['name'] ?? '')) as $t) if (strlen($t) >= 4) $oldNames[$t] = true;
    $score = function (array $r) use ($oldNames): int { $toks = idl_tokens($r['n']); return isset($oldNames[(string)end($toks)]) ? 1 : 0; };
    $by = ['G' => [], 'D' => [], 'M' => [], 'F' => []];
    foreach ($rows as $i => $r) $by[$line($r)][] = $r + ['_o' => $i];
    foreach ($by as &$list) usort($list, fn($a, $b) => [$score($b), $a['_o']] <=> [$score($a), $b['_o']]); unset($list);
    $pick = []; $spare = [];
    foreach ($need as $k => $n) { $pick = array_merge($pick, array_slice($by[$k], 0, $n)); $spare = array_merge($spare, array_slice($by[$k], $n)); }
    usort($spare, fn($a, $b) => [$score($b), $a['_o']] <=> [$score($a), $b['_o']]);
    foreach ($spare as $r) { if (count($pick) >= 11) break; if ($line($r) !== 'G') $pick[] = $r; }
    if (count($pick) !== 11 || count(array_filter($pick, fn($r) => $line($r) === 'G')) !== 1) return null;
    usort($pick, fn($a, $b) => $a['_o'] <=> $b['_o']);
    return array_map(function ($r) { unset($r['_o']); return $r; }, $pick);
}

/* V327: the manager comes from iddaa. iddaa writes "C.Martinez": when the other provider's coach has the same surname
 * its full name is kept for display, otherwise iddaa's form is used. No iddaa manager → the previous one stays. */
function idl_coach(string $iddaa, ?array $old, array $doc, int $eventId): ?array {
    $iddaa = trim($iddaa); if ($iddaa === '') return $old;
    $toks = idl_tokens(preg_replace('/^\s*\p{L}\.\s*/u', '', $iddaa)); $sur = (string)end($toks);
    $oldToks = $old ? idl_tokens((string)($old['name'] ?? '')) : [];
    $same = $sur !== '' && $oldToks && (end($oldToks) === $sur || in_array($sur, $oldToks, true));
    $name = $same ? (string)$old['name'] : $iddaa;
    return ['id' => $same && !empty($old['id']) ? (string)$old['id'] : 'idd-coach-' . substr(hash('sha256', $iddaa), 0, 10), 'name' => $name, 'source' => 'iddaa',
        'basis' => $same ? 'iddaa-surname-on-previous-coach' : 'iddaa', 'asOf' => $doc['asOf'] ?? null, 'url' => 'https://www.iddaa.com/', 'providerMatchId' => (string)$eventId, 'stale' => false];
}

/* Build one team from an iddaa lineup block. */
function idl_team(array $raw, array $m, string $side, ?array $old, array $cfg, array $doc, int $eventId, bool $probable): ?array {
    $formation = preg_match('/^\d(?:-\d){1,4}$/', $raw['f']) ? $raw['f'] : '';
    $pool0 = idl_pool($m, $side, $old, $cfg, (string)$raw['n']);
    $xi = idl_pick_xi(array_values(array_filter($raw['p'], fn($r) => !$r['r'] && !$r['i'] && empty($r['s']) && $r['j'] !== null)), $formation ?: '4-2-3-1', $old);
    if (!$xi) return null;
    // V327: iddaa's "pl=false" block is a published XI only when it carries pitch coordinates; without them it is a squad list.
    $placedByIddaa = count(array_filter($xi, fn($r) => $r['x'] !== null && $r['y'] !== null)) === 11;
    if (!$placedByIddaa) $probable = true;
    $rows = array_map(fn($r) => array_merge($r, ['verticalLayout' => ['x' => ($r['x'] ?? 50) / 100, 'y' => ($r['y'] ?? 50) / 100]]), $xi);
    $placed = ($formation && count(array_filter($xi, fn($r) => $r['x'] !== null && $r['y'] !== null)) === 11) ? pp_public_roles($formation, $rows) : null;
    if (!$placed) $placed = array_map(fn($r) => array_merge($r, ['_role' => idl_role_from_text($r['p'], $r['ps'], $formation ?: '4-2-3-1')]), $rows);
    $teamKey = preg_replace('/[^a-z0-9]/', '', pp_public_name($raw['n'] ?: (string)($m[$side]['name'] ?? ''))) ?: $side;
    $pool = $pool0;
    $club = idl_club_entry($m[$side] ?? [], (string)$raw['n'], (string)($m['competitionId'] ?? ''));
    $espn = (string)($m[$side]['espnId'] ?? ($club['espnId'] ?? ($old['teamId'] ?? '')));
    $registry = idl_registry_pool($espn, $pool);
    // V448: few Scottish players are in the head registry, so "E.Fernandez" of Rangers must not become a namesake at another club.
    $wide = ($m['competitionId'] ?? '') !== 'sco.1';
    $players = []; $seen = [];
    foreach ($placed as $r) {
        $p = idl_player($r, $pool, $teamKey, $r['_role'], $registry, $wide);
        // V327: two iddaa rows on one roster player (duplicate ids in a merged pool) no longer drop the whole team.
        if (isset($seen[$p['id']])) { $free = array_values(array_filter($pool, fn($q) => !isset($seen[(string)($q['id'] ?? '')]))); $p = idl_player($r, $free, $teamKey, $r['_role'], array_values(array_filter($registry, fn($q) => !isset($seen[(string)$q['id']]))), $wide); }
        if (isset($seen[$p['id']])) $p = array_merge($p, ['id' => 'idd-' . $teamKey . '-' . ($r['j'] ?? substr(hash('sha256', $r['n']), 0, 8)), 'name' => $r['n'], 'shortName' => $r['n'], 'appearance' => null, 'portrait' => null, 'identitySource' => 'iddaa-name-only']);
        if (isset($seen[$p['id']])) return null;
        $seen[$p['id']] = true; $players[] = $p;
    }
    $bench = [];
    foreach ($raw['p'] as $r) {
        if (!$r['r'] || $r['i'] || !empty($r['s'])) continue;
        $role = idl_role_from_text($r['p'], $r['ps'], $formation ?: '4-2-3-1');
        $p = idl_player($r, $pool, $teamKey, $role, $registry, $wide);
        if (isset($seen[$p['id']])) continue;
        $seen[$p['id']] = true; $p['roles'] = $p['naturalRoles'] ?: [$role]; $bench[] = $p;
    }
    // V329: iddaa marks injured (i) and suspended (s) players; both are listed with their reason.
    $out = [];
    foreach ($raw['p'] as $r) {
        if (empty($r['i']) && empty($r['s'])) continue;
        $role = idl_role_from_text($r['p'], (string)($r['ps'] ?? ''), $formation ?: '4-2-3-1');
        $p = idl_player($r, $pool, $teamKey, $role, $registry, $wide); $known = ($p['identitySource'] ?? '') !== 'iddaa-name-only';
        $out[] = ['name' => $known ? (string)$p['name'] : $r['n'], 'iddaaName' => $r['n'], 'id' => $known ? (string)$p['id'] : null, 'position' => $r['p'], 'status' => !empty($r['i']) ? 'injured' : 'suspended'];
    }
    $coach = idl_coach((string)$raw['m'], $old['coach'] ?? null, $doc, $eventId);
    $linked = count(array_filter($players, fn($p) => ($p['identitySource'] ?? '') !== 'iddaa-name-only'));
    return array_merge($old ?? [], ['teamId' => $espn, 'formation' => $formation ?: ($old['formation'] ?? '4-2-3-1'), 'coach' => $coach,
        'players' => $players, 'bench' => array_slice($bench, 0, pp_bench_limit((string)($m['competitionId'] ?? ''))), 'unavailable' => $out,
        'source' => ['name' => 'iddaa', 'status' => $probable ? 'provider-predicted' : 'provider-lineup', 'selectionVersion' => PP_LINEUP_SELECTION_VERSION,
            'selectionBasis' => 'iddaa-statistics-lineup-' . ($probable ? 'probable' : 'published'), 'benchStatus' => 'provider-predicted-bench', 'asOf' => $doc['asOf'],
            'url' => 'https://www.iddaa.com/', 'providerMatchId' => (string)$eventId, 'linkedPlayers' => $linked, 'stale' => (bool)$doc['stale']]]);
}

/* First source: whenever iddaa has a lineup for this fixture it replaces the other providers' XI. */
function pp_iddaa_enrich(array $m, array $teams, array $cfg, DateTimeImmutable $now, ?callable $fetcher = null): array {
    if (($cfg['iddaa_lineups'] ?? true) === false) return $teams;
    try {
        if (isset($cfg['_lineup_deadline']) && microtime(true) > $cfg['_lineup_deadline'] - 1) throw new RuntimeException('Lineup deadline');
        $event = idl_event($m, $cfg, $now, $fetcher); if (!$event) { pp_lineup_trace('iddaa', 'no-event'); return $teams; }
        $p = 'statistics/soccer/lineup/' . $event;
        $kick = strtotime((string)($m['kickoff'] ?? '')) ?: 0;
        $ttl = $kick && $kick - $now->getTimestamp() < 10800 ? 120 : 900;
        $doc = idd_get_many([$p], $cfg, $now, $ttl, 'idl_compact', $fetcher)[$p] ?? null;
        if (!$doc) { pp_lineup_trace('iddaa', 'no-lineup'); return $teams; }
        if(!$fetcher && function_exists('dc_logos')){
            $x=['league'=>['name'=>$m['competition']??'']];
            foreach(['home'=>'h','away'=>'a'] as $side=>$k){
                $raw=$doc['data'][$k]??[];
                $x[$side]=['name'=>$raw['n']??'','logo'=>$raw['logo']??''];
            }
            try{dc_logos($cfg,[$event=>$x]);}catch(Throwable $e){error_log('Cup lineup logos unavailable');}
        }
        $probable = (bool)$doc['data']['pl'];
        foreach (['home' => 'h', 'away' => 'a'] as $side => $k) {
            $i = $side === 'home' ? 0 : 1; $raw = $doc['data'][$k] ?? null; if (!$raw) continue;
            if (!idl_team_same((string)$raw['n'], (string)($m[$side]['name'] ?? ''))) continue;
            $old = $teams[$i] ?? null;
            if ($probable && ($old['source']['status'] ?? '') === 'provider-lineup' && ($old['source']['name'] ?? '') !== 'iddaa' && !($old['source']['stale'] ?? false)) continue;
            $team = idl_team($raw, $m, $side, $old, $cfg, $doc, $event, $probable);
            if ($team) $teams[$i] = $team;
        }
        pp_lineup_trace('iddaa', count(array_filter($teams, fn($t) => ($t['source']['name'] ?? '') === 'iddaa')) ? 'matched' : 'no-exact-lineup');
    } catch (Throwable $e) { pp_lineup_trace('iddaa', 'unavailable', $e->getMessage()); }
    return $teams;
}
