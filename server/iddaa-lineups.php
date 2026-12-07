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

/* Same club? Bulletin names are short ("B. Leverkusen", "Inter"); both sides and the kick-off must agree. */
function idl_team_same(string $a, string $b): bool {
    if ($a === '' || $b === '') return false;
    $na = pp_public_name($a); $nb = pp_public_name($b);
    if ($na !== '' && $na === $nb) return true;
    $reserve = fn($s) => (bool)preg_match('/(?:^|\s)(?:b|c|ii|iii|u1[6-9]|u2[0-3]|youth|kadin|women|w)(?:\s|$)/u', ' ' . idl_fold($s) . ' ');
    if ($reserve($a) !== $reserve($b)) return false;
    $generic = ['real', 'club', 'united', 'city', 'sporting', 'athletic', 'atletico', 'deportivo', 'racing', 'stade', 'olympique', 'union', 'borussia', 'sport', 'calcio', 'football', 'futbol', 'kulubu', 'spor', 'clube', 'fc', 'cf', 'sc', 'ac', 'as', 'fk', 'sk', 'jk', 'bk', 'ssc', 'afc', 'rc', 'cd', 'ud', 'sd', 'us', 'vfb', 'vfl', 'tsg', 'rb', 'sv', 'fsv', 'istanbul', 'de', 'del', 'la', 'le'];
    $ta = array_values(array_filter(idl_tokens($a), fn($t) => strlen($t) >= 4 && !in_array($t, $generic, true)));
    $tb = array_values(array_filter(idl_tokens($b), fn($t) => strlen($t) >= 4 && !in_array($t, $generic, true)));
    foreach ($ta as $x) foreach ($tb as $y) if ($x === $y || (strlen($x) >= 5 && str_starts_with($y, $x)) || (strlen($y) >= 5 && str_starts_with($x, $y))) return true;
    $ca = preg_replace('/[^a-z0-9]/', '', idl_fold($a)); $cb = preg_replace('/[^a-z0-9]/', '', idl_fold($b));
    return strlen($ca) >= 5 && strlen($cb) >= 5 && (str_contains($ca, $cb) || str_contains($cb, $ca));
}

/* iddaa event id of a fixture: same kick-off (±10 min), both clubs the same, exactly one candidate. */
function idl_event(array $m, array $cfg, DateTimeImmutable $now, ?callable $fetcher = null): ?int {
    $kick = strtotime((string)($m['kickoff'] ?? '')); if (!$kick) return null;
    $p = 'events?st=1&type=0&version=0';
    $list = idd_get_many([$p], $cfg, $now, 600, 'idd_compact', $fetcher)[$p] ?? null;
    if (!$list) return null;
    $hit = []; $near = [];
    foreach ($list['data'] as $e) {
        $gap = abs((int)$e['d'] - $kick); if ($gap > 129600) continue;
        if (!idl_team_same((string)$e['hn'], (string)($m['home']['name'] ?? '')) || !idl_team_same((string)$e['an'], (string)($m['away']['name'] ?? ''))) continue;
        if ($gap <= 600) $hit[(int)$e['i']] = true; else $near[(int)$e['i']] = true;
    }
    // V326: a kick-off moved by the organiser (or a provider time-zone slip) still finds the one fixture of these teams within ±36 h.
    if (count($hit) === 1) return (int)array_key_first($hit);
    return !$hit && count($near) === 1 ? (int)array_key_first($near) : null;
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
                'j' => is_numeric($r['j'] ?? null) ? (int)$r['j'] : null, 'r' => (bool)($r['r'] ?? false), 'i' => (bool)($r['i'] ?? false)];
        }
        return ['n' => (string)($t['n'] ?? ''), 'f' => (string)($t['f'] ?? ''), 'm' => (string)($t['m'] ?? ''), 'p' => $rows];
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
            if (!$s && $initial === null && count($toks) === 1 && in_array($sur, $pt, true) && strlen($sur) >= 4) $s = 50;
            if (!$s && strlen($sur) >= 5 && (str_contains(implode('', $pt), $sur))) $s = 35;
        }
        if ($s > 0 && $numOk) $s += 30;
        if ($s <= 0) continue;
        $key = (string)($p['id'] ?? $name);
        if ($s > $top) { $top = $s; $best = [$key => $p]; } elseif ($s === $top) $best[$key] = $p;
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

function idl_player(array $row, array $pool, string $team, string $role, array $registry = []): array {
    $p = idl_match($row, $pool);
    $src = 'iddaa-name-on-real-head-registry';
    if (!$p && $registry) $p = idl_match($row, $registry);
    if (!$p && ($g = idl_match($row, idl_global_registry($row), 80))) { $p = $g; $src = 'iddaa-name-on-global-head-registry'; }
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

/* Build one team from an iddaa lineup block. */
function idl_team(array $raw, array $m, string $side, ?array $old, array $cfg, array $doc, int $eventId, bool $probable): ?array {
    $formation = preg_match('/^\d(?:-\d){1,4}$/', $raw['f']) ? $raw['f'] : '';
    $xi = array_values(array_filter($raw['p'], fn($r) => !$r['r'] && !$r['i'] && $r['j'] !== null));
    if (count($xi) !== 11 || count(array_filter($xi, fn($r) => str_contains(idl_fold($r['p']), 'kaleci'))) !== 1) return null;
    $rows = array_map(fn($r) => array_merge($r, ['verticalLayout' => ['x' => ($r['x'] ?? 50) / 100, 'y' => ($r['y'] ?? 50) / 100]]), $xi);
    $placed = ($formation && count(array_filter($xi, fn($r) => $r['x'] !== null && $r['y'] !== null)) === 11) ? pp_public_roles($formation, $rows) : null;
    if (!$placed) $placed = array_map(fn($r) => array_merge($r, ['_role' => idl_role_from_text($r['p'], $r['ps'], $formation ?: '4-2-3-1')]), $rows);
    $teamKey = preg_replace('/[^a-z0-9]/', '', pp_public_name($raw['n'] ?: (string)($m[$side]['name'] ?? ''))) ?: $side;
    $pool = idl_pool($m, $side, $old, $cfg, (string)$raw['n']);
    $club = idl_club_entry($m[$side] ?? [], (string)$raw['n'], (string)($m['competitionId'] ?? ''));
    $espn = (string)($m[$side]['espnId'] ?? ($club['espnId'] ?? ($old['teamId'] ?? '')));
    $registry = idl_registry_pool($espn, $pool);
    $players = []; $seen = [];
    foreach ($placed as $r) {
        $p = idl_player($r, $pool, $teamKey, $r['_role'], $registry);
        if (isset($seen[$p['id']])) return null;
        $seen[$p['id']] = true; $players[] = $p;
    }
    $bench = [];
    foreach ($raw['p'] as $r) {
        if (!$r['r'] || $r['i']) continue;
        $role = idl_role_from_text($r['p'], $r['ps'], $formation ?: '4-2-3-1');
        $p = idl_player($r, $pool, $teamKey, $role, $registry);
        if (isset($seen[$p['id']])) continue;
        $seen[$p['id']] = true; $p['roles'] = $p['naturalRoles'] ?: [$role]; $bench[] = $p;
    }
    $out = array_values(array_map(fn($r) => ['name' => $r['n'], 'position' => $r['p']], array_filter($raw['p'], fn($r) => $r['i'])));
    $coach = $old['coach'] ?? null;
    if (!$coach && $raw['m'] !== '') $coach = ['id' => 'idd-coach-' . substr(hash('sha256', $raw['m']), 0, 10), 'name' => $raw['m'], 'source' => 'iddaa', 'asOf' => $doc['asOf']];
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
