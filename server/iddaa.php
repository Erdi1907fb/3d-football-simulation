<?php
declare(strict_types=1);
/*
 * V307 "Günün Kuponu" primary data source: the public iddaa.com sportsbook feed (the same JSON the iddaa.com
 * programme page loads in the visitor's browser). Read-only, no login, no keys. Every response is compacted and
 * cached under storage_dir/coupons so one visitor action costs at most one bulletin request plus one request per
 * selected match. BSD (server/coupons.php) stays as the switchable fallback: config 'coupon_source' => 'bsd'.
 */
const IDD_BASE = 'https://sportsbookv2.iddaa.com/sportsbook/';
const IDD_MAX_IDS = 30;
const IDD_UA = 'Mozilla/5.0 (compatible; Next90Sim/1.0; coupon analysis)';
/* Competitions shown first and pre-ticked (iddaa priority <= 22: Süper Lig, 1. Lig, top-5 leagues, PT, NL) + UEFA. */
const IDD_SITE_PRIORITY = 22;
/* Player and team-stat ladders: every outcome is its own yes/no bet, so the list can be trimmed safely. */
const IDD_LIST_MARKETS = [3, 12, 788, 789, 791, 792, 793, 797, 798, 799, 852, 855, 859, 890, 912, 913, 914, 915, 917, 918, 942];

/* iddaa league number => [name, priority] as published by iddaa (December 2026). */
const IDD_OWN_LEAGUES = [584 => ['Türkiye Süper Lig', 1], 43 => ['İngiltere Premier Lig', 4], 129 => ['İspanya La Liga', 6], 143 => ['İtalya Serie A', 13], 45 => ['Almanya Bundesliga', 14],
    381 => ['Fransa Ligue 1', 15], 566 => ['Portekiz Premier Lig', 16], 322 => ['Hollanda Eredivisie', 17], 148 => ['Belçika Pro Lig', 19], 1220 => ['Belçika Pro Lig, Şampiyona Turu', 19],
    5441 => ['Yunanistan Süper Lig, Şampiyonluk Grubu', 18], 402 => ['Suudi Arabistan Pro Lig', 37], 126 => ['UEFA Şampiyonlar Ligi', 8], 46194 => ['UEFA Şampiyonlar Ligi', 9],
    46195 => ['UEFA Avrupa Ligi', 10], 23986 => ['UEFA Avrupa Konferans Ligi', 11], 605 => ['İtalya Kupası', 63], 130 => ['Almanya Kupası', 71], 151 => ['İngiltere EFL Kupası', 68]];

function idd_path_ok(string $p): bool {
    return (bool)preg_match('~^(?:events\?st=[12]&type=0&version=0|competitions|get_market_config|event/\d{1,10}'
        . '|statistics/soccer/recent-matches/\d{1,10}\?matchHistoryType=[012]&isOnlyCurrentTournament=false|statistics/soccer/recent-matches/\d{1,10}\?matchHistoryType=[01]&isOnlyCurrentTournament=true'
        . '|statistics/soccer/standings/\d{1,10}\?standingType=[012]&isLive=false|statistics/soccer/(?:card-corners|player-details|bet-insights)/\d{1,10}|statistics/soccer/match-card/\d{1,10}\?isLive=false|statistics/soccer/lineup/\d{1,10}'
        . '|live-results\?sportId=1&date=\d{4}-\d{2}-\d{2})$~D', $p);
}
/* V308: match statistics (recent results, head-to-head, league table) come from iddaa's own statistics service. */
const IDD_STATS_BASE = 'https://statisticsv2.iddaa.com/';
function idd_url(string $p): string { return (str_starts_with($p, 'statistics/') || str_starts_with($p, 'live-results') ? IDD_STATS_BASE : IDD_BASE) . $p; }

/* Raw GET of several feed paths in parallel. Returns [path => decoded array|null]. */
function idd_http_many(array $paths): array {
    $out = [];
    if (!$paths) return $out;
    $opts = function (string $url): array {
        return [CURLOPT_URL => $url, CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 20,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_ENCODING => '',
            CURLOPT_HTTPHEADER => ['Accept: application/json', 'Accept-Language: tr-TR,tr;q=0.9', 'Origin: https://www.iddaa.com', 'Referer: https://www.iddaa.com/'],
            CURLOPT_USERAGENT => IDD_UA, CURLOPT_RETURNTRANSFER => true];
    };
    $decode = function ($code, $raw) {
        if ((int)$code !== 200 || !is_string($raw) || strlen($raw) > 12000000) return null;
        try { $d = json_decode($raw, true, 128, JSON_THROW_ON_ERROR); } catch (Throwable $e) { return null; }
        return is_array($d) && ($d['isSuccess'] ?? false) === true && isset($d['data']) ? $d['data'] : null;
    };
    if (function_exists('curl_multi_init')) {
        $mh = curl_multi_init();
        $hs = [];
        foreach ($paths as $p) { $h = curl_init(); curl_setopt_array($h, $opts(idd_url($p))); curl_multi_add_handle($mh, $h); $hs[$p] = $h; }
        $deadline = microtime(true) + 25;
        do { $st = curl_multi_exec($mh, $running); if ($running) curl_multi_select($mh, 0.5); } while ($running && $st === CURLM_OK && microtime(true) < $deadline);
        foreach ($hs as $p => $h) {
            $out[$p] = $decode(curl_getinfo($h, CURLINFO_HTTP_CODE), curl_multi_getcontent($h));
            curl_multi_remove_handle($mh, $h); curl_close($h);
        }
        curl_multi_close($mh);
        return $out;
    }
    foreach ($paths as $p) {
        $ctx = stream_context_create(['http' => ['timeout' => 15, 'follow_location' => 0, 'ignore_errors' => true, 'user_agent' => IDD_UA,
            'header' => "Accept: application/json\r\nOrigin: https://www.iddaa.com\r\nReferer: https://www.iddaa.com/"], 'ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
        $raw = @file_get_contents(idd_url($p), false, $ctx, 0, 12000000);
        $code = isset($http_response_header[0]) && preg_match('~^HTTP/\S+ (\d{3})~', $http_response_header[0], $m) ? (int)$m[1] : 0;
        $out[$p] = $decode($code, $raw);
    }
    return $out;
}

/*
 * Cached fetch. $compact(path, data) shrinks the payload before it is stored. $fetcher(url) may be injected by tests
 * (returns the decoded "data" member or throws). Upstream failure serves the last good copy marked stale.
 * Returns [path => ['data'=>..., 'asOf'=>ISO, 'stale'=>bool] | null].
 */
function idd_get_many(array $paths, array $cfg, DateTimeImmutable $now, int $ttl, callable $compact, ?callable $fetcher = null): array {
    $dir = cp_cache_dir($cfg);
    $out = [];
    $todo = [];
    foreach ($paths as $p) {
        if (!idd_path_ok($p)) throw new InvalidArgumentException('Invalid iddaa path');
        // V328: the compact form is part of the key — the 11v11 lineup (idl_compact) and the insight (iq_compact) read the
        // same iddaa path into different shapes and must not overwrite each other's cache.
        $form = is_string($compact) && $compact !== 'idd_compact' ? '|' . $compact : '';
        $file = $dir . '/idd-' . hash('sha256', $p . $form) . '.json';
        $c = pp_read($file);
        $age = $now->getTimestamp() - (strtotime((string)($c['asOf'] ?? '')) ?: 0);
        if (isset($c['data']) && $age >= 0 && $age < $ttl) { $out[$p] = ['data' => $c['data'], 'asOf' => $c['asOf'], 'stale' => false]; continue; }
        $todo[$p] = $file;
    }
    if (!$todo) return $out;
    if ($fetcher) {
        $got = [];
        foreach (array_keys($todo) as $p) { try { $got[$p] = $fetcher(idd_url($p)); } catch (Throwable $e) { $got[$p] = null; } }
    } else $got = idd_http_many(array_keys($todo));
    $asOf = $now->format(DATE_ATOM);
    foreach ($todo as $p => $file) {
        $d = $got[$p] ?? null;
        $small = is_array($d) ? $compact($p, $d) : null;
        if (!is_array($small)) {
            $c = pp_read($file);
            $out[$p] = isset($c['data']) ? ['data' => $c['data'], 'asOf' => $c['asOf'], 'stale' => true] : null;
            continue;
        }
        pp_write($file, ['asOf' => $asOf, 'data' => $small]);
        $out[$p] = ['data' => $small, 'asOf' => $asOf, 'stale' => false];
    }
    return $out;
}

function idd_compact(string $p, array $d): ?array {
    if ($p === 'competitions') {
        $o = [];
        foreach ($d as $c) if (is_array($c) && isset($c['i'])) $o[(string)(int)$c['i']] = ['n' => (string)($c['n'] ?? ''), 'p' => (int)($c['p'] ?? 9999), 'c' => (string)($c['cid'] ?? ''), 's' => (string)($c['si'] ?? '')];
        return $o ?: null;
    }
    if ($p === 'get_market_config') {
        $o = [];
        foreach (($d['m'] ?? []) as $k => $m) if (is_array($m) && preg_match('/^\d+_\d+$/D', (string)$k)) $o[$k] = (string)($m['n'] ?? '');
        return $o ?: null;
    }
    if (str_starts_with($p, 'events?')) {
        $o = [];
        foreach (($d['events'] ?? []) as $e) {
            if (!is_array($e) || (int)($e['sid'] ?? 0) !== 1) continue;
            $o[] = ['i' => (int)($e['i'] ?? 0), 'd' => (int)($e['d'] ?? 0), 'ci' => (int)($e['ci'] ?? 0), 'hn' => (string)($e['hn'] ?? ''), 'an' => (string)($e['an'] ?? ''),
                's' => (int)($e['s'] ?? 0), 'mbc' => (int)($e['mbc'] ?? 0), 'nm' => count($e['m'] ?? []), 'oc' => (int)($e['oc'] ?? 0)];
        }
        return $o ?: null;
    }
    if (str_starts_with($p, 'event/')) {
        if (!isset($d['i'], $d['m']) || !is_array($d['m'])) return null;
        $ms = [];
        foreach ($d['m'] as $m) {
            if (!is_array($m) || (int)($m['s'] ?? 0) !== 1 || !is_array($m['o'] ?? null)) continue;
            $os = [];
            foreach ($m['o'] as $o) {
                $odd = $o['odd'] ?? null; $n = trim((string)($o['n'] ?? ''));
                if (!is_numeric($odd) || (float)$odd <= 1.01 || (float)$odd > 500 || $n === '' || $n === '-' || mb_strlen($n) > 80) continue;
                $os[] = ['n' => $n, 'o' => round((float)$odd, 2)];
            }
            if ($os) $ms[] = ['i' => (int)($m['i'] ?? 0), 't' => (int)($m['t'] ?? 0), 'st' => (int)($m['st'] ?? 0), 'sov' => isset($m['sov']) ? (string)$m['sov'] : null, 'mbc' => (int)($m['mbc'] ?? 1), 'o' => $os];
        }
        return ['i' => (int)$d['i'], 'hn' => (string)($d['hn'] ?? ''), 'an' => (string)($d['an'] ?? ''), 'd' => (int)($d['d'] ?? 0), 'ci' => (int)($d['ci'] ?? 0), 'mbc' => (int)($d['mbc'] ?? 1), 'm' => $ms];
    }
    return null;
}

/* League and market names. iddaa lists only the leagues that have an open match right now, so a daily copy misses a league
 * whose matches opened later (V444: a Premier League midweek round had no name and was not offered). An event without a league
 * name asks for a new list, at most once a minute; names seen once are kept, because a league leaves the list between rounds. */
function idd_meta(array $cfg, DateTimeImmutable $now, ?callable $fetcher): array {
    $r = idd_get_many(['competitions', 'get_market_config'], $cfg, $now, 86400, 'idd_compact', $fetcher);
    $dir = cp_cache_dir($cfg);
    $file = $dir . '/idd-league-names.json';
    $known = (array)(pp_read($file)['data'] ?? []);
    $leagues = ($r['competitions']['data'] ?? []) + $known;
    $open = [];
    foreach (pp_read($dir . '/idd-' . hash('sha256', 'events?st=1&type=0&version=0') . '.json')['data'] ?? [] as $e) $open[(int)($e['ci'] ?? 0)] = true;
    unset($open[0]);
    foreach (array_keys($open) as $id) if (($leagues[(string)$id]['n'] ?? '') === '') {
        $fresh = idd_get_many(['competitions'], $cfg, $now, 60, 'idd_compact', $fetcher)['competitions']['data'] ?? [];
        $leagues = $fresh + $leagues;
        break;
    }
    if ($leagues && $leagues != $known) pp_write($file, ['asOf' => $now->format(DATE_ATOM), 'data' => $leagues]);
    // Our own leagues are known by their iddaa number too: no name, or a name nobody knows yet, never hides them.
    foreach (IDD_OWN_LEAGUES as $id => [$name, $priority]) {
        $label = (string)($leagues[(string)$id]['n'] ?? '');
        if ($label !== '' && (!function_exists('fr_competition') || !function_exists('dc_key') || (fr_competition($label) ?? dc_key($label)) !== null)) continue;
        $leagues[(string)$id] = ['n' => $name, 'p' => $priority] + ($leagues[(string)$id] ?? ['c' => '', 's' => '1']);
    }
    return [$leagues, $r['get_market_config']['data'] ?? []];
}

function idd_site_league(array $comp): bool {
    return in_array((int)($comp['i']??0),[148,149,262,322,402,1923,5441,19843,58615],true) || ($comp['p'] ?? 9999) <= IDD_SITE_PRIORITY || (bool)preg_match('/Şampiyonlar Ligi|Avrupa Ligi|Konferans Ligi/u', (string)($comp['n'] ?? ''));
}

/* Matches of one Istanbul calendar day from the iddaa bulletin (football, not started, priced, real fixtures only). */
function idd_day(array $cfg, string $date, DateTimeImmutable $now, ?callable $fetcher = null): array {
    if (!cp_valid_date($date)) throw new InvalidArgumentException('Invalid date');
    $tz = new DateTimeZone($cfg['timezone'] ?? 'Europe/Istanbul');
    $day = new DateTimeImmutable($date . ' 00:00:00', $tz);
    $today = $now->setTimezone($tz)->setTime(0, 0);
    $diff = (int)round(($day->getTimestamp() - $today->getTimestamp()) / 86400);
    if ($diff < 0 || $diff > 7) throw new InvalidArgumentException('Date out of range');
    $p = 'events?st=1&type=0&version=0';
    // The page asks for all days at once: the first request renews the list (at most once a minute), the others read its copy.
    $lock = @fopen(cp_cache_dir($cfg) . '/idd-day.lock', 'c');
    for ($i = 0; $lock && $i < 40 && !flock($lock, LOCK_EX | LOCK_NB); $i++) usleep(200000);
    $list = idd_get_many([$p], $cfg, $now, 60, 'idd_compact', $fetcher)[$p] ?? null;
    if ($list) [$comps] = idd_meta($cfg, $now, $fetcher);
    if ($lock) { flock($lock, LOCK_UN); fclose($lock); }
    if (!$list) throw new RuntimeException('iddaa unavailable');
    $start = $day->getTimestamp(); $end = $day->modify('+1 day')->getTimestamp();
    $matches = [];
    $seen = [];
    foreach ($list['data'] as $e) {
        $id = $e['i']; $ts = $e['d'];
        if ($id <= 0 || isset($seen[$id]) || $ts < $start || $ts >= $end || $ts < $now->getTimestamp() + 300) continue;
        if ($e['hn'] === '' || $e['an'] === '' || $e['nm'] === 0) continue;
        $comp = $comps[(string)$e['ci']] ?? ['n' => '', 'p' => 9999];
        if (preg_match('/Özel|Haftalık|Sezonluk|Uzun Vadeli/u', $comp['n'])) continue; // outright/special books, not fixtures
        $seen[$id] = true;
        $matches[] = ['id' => $id, 'kickoff' => gmdate('Y-m-d\TH:i:s\Z', $ts), 'league' => ['id' => $e['ci'], 'name' => $comp['n'], 'priority' => $comp['p']],
            'siteLeague' => idd_site_league($comp+['i'=>$e['ci']]), 'home' => $e['hn'], 'away' => $e['an'], 'homeId' => null, 'awayId' => null,
            'prediction' => null, 'mbs' => max(1, $e['mbc']), 'marketCount' => $e['oc']];
    }
    usort($matches, fn($a, $b) => [$b['siteLeague'], $a['league']['priority'], $a['kickoff'], $a['id']] <=> [$a['siteLeague'], $b['league']['priority'], $b['kickoff'], $b['id']]);
    return ['date' => $date, 'timezone' => $tz->getName(), 'source' => 'iddaa', 'asOf' => $list['asOf'], 'stale' => $list['stale'], 'matches' => $matches];
}

/* All open markets of the selected matches, names resolved ({0} line, {h} handicap). Long player lists are trimmed to
 * their 14 shortest prices (the rest are outsiders no coupon would use); exclusive markets such as the correct score
 * are kept whole so their margin can be removed exactly. */
function idd_odds(array $cfg, array $ids, DateTimeImmutable $now, ?callable $fetcher = null): array {
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids), fn($i) => $i > 0)));
    if (!$ids || count($ids) > IDD_MAX_IDS) throw new InvalidArgumentException('Invalid ids');
    [, $names] = idd_meta($cfg, $now, $fetcher);
    $paths = array_map(fn($i) => 'event/' . $i, $ids);
    $got = idd_get_many($paths, $cfg, $now, 300, 'idd_compact', $fetcher);
    $events = [];
    foreach ($ids as $id) {
        $r = $got['event/' . $id] ?? null;
        if (!$r) continue;
        $markets = [];
        foreach ($r['data']['m'] as $m) {
            $tpl = $names[$m['t'] . '_' . $m['st']] ?? '';
            if ($tpl === '') continue;
            $line = $m['sov'];
            $name = str_replace(['{0}', '{h}', '{1}'], [(string)$line, $line !== null ? ($line > 0 ? '+' . $line : (string)$line) : '', ''], $tpl);
            $os = $m['o'];
            if (count($os) > 14 && in_array($m['st'], IDD_LIST_MARKETS, true)) { usort($os, fn($a, $b) => $a['o'] <=> $b['o']); $os = array_slice($os, 0, 14); }
            $markets[] = ['id' => $m['i'], 'st' => $m['st'], 'name' => trim(preg_replace('/\s+/', ' ', $name)), 'line' => is_numeric($line) ? (float)$line : null, 'mbs' => max(1, $m['mbc']),
                'outcomes' => array_map(fn($o) => ['name' => $o['n'], 'odds' => $o['o']], $os)];
        }
        if ($markets) $events[(string)$id] = ['markets' => $markets, 'mbs' => max(1, $r['data']['mbc']), 'fetchedAt' => $r['asOf'], 'stale' => $r['stale']];
    }
    $fetched = array_values(array_map(fn($e) => $e['fetchedAt'], $events));
    return ['asOf' => $fetched ? min($fetched) : $now->format(DATE_ATOM), 'kind' => 'iddaa', 'events' => $events];
}

/* V323 coupon results: iddaa's own "Canlı Sonuçlar" feed (statisticsv2 /live-results, path from iddaa.com's JS bundle).
 * Per football event: status, full-time and half-time goals, corners (match and first half), yellow and red cards.
 * Player statistics are not published there after the match, so player markets are settled by hand on the page. */
function idd_results_compact(string $p, array $d): ?array {
    if (!str_starts_with($p, 'live-results')) return null;
    $sc = is_array($d['sc'] ?? null) ? $d['sc'] : [];
    $o = [];
    foreach (($d['events'] ?? []) as $e) {
        if (!is_array($e) || !isset($e['eventId'])) continue;
        $id = (int)$e['eventId']; $x = $sc[(string)$id] ?? null;
        $side = function ($t) { return is_array($t) ? ['g' => isset($t['r']) && is_numeric($t['r']) ? (int)$t['r'] : null, 'ht' => isset($t['ht']) && is_numeric($t['ht']) ? (int)$t['ht'] : null, 'co' => isset($t['co']) ? (int)$t['co'] : null,
            'hco' => isset($t['hco']) ? (int)$t['hco'] : null, 'yc' => isset($t['yc']) ? (int)$t['yc'] : null, 'rc' => isset($t['rc']) ? (int)$t['rc'] : null] : null; };
        $o[(string)$id] = ['h' => mb_substr((string)($e['homeTeam'] ?? ''), 0, 60), 'a' => mb_substr((string)($e['awayTeam'] ?? ''), 0, 60), 'd' => (int)($e['eventDate'] ?? 0),
            'phase' => (int)($e['phase'] ?? 0), 's' => is_array($x) ? (int)($x['s'] ?? 0) : 0, 'min' => is_array($x) ? (int)($x['min'] ?? 0) : 0,
            'home' => is_array($x) ? $side($x['ht'] ?? null) : null, 'away' => is_array($x) ? $side($x['at'] ?? null) : null];
    }
    return ['events' => $o];
}
function idd_results(array $cfg, string $date, DateTimeImmutable $now, ?callable $fetcher = null): array {
    if (!cp_valid_date($date)) throw new InvalidArgumentException('Invalid date');
    $tz = new DateTimeZone($cfg['timezone'] ?? 'Europe/Istanbul');
    $day = new DateTimeImmutable($date . ' 00:00:00', $tz);
    $diff = (int)round(($day->getTimestamp() - $now->setTimezone($tz)->setTime(0, 0)->getTimestamp()) / 86400);
    if ($diff < -30 || $diff > 1) throw new InvalidArgumentException('Date out of range');
    $p = 'live-results?sportId=1&date=' . $date;
    $r = idd_get_many([$p], $cfg, $now, $diff < -1 ? 21600 : 90, 'idd_results_compact', $fetcher)[$p] ?? null;
    if (!$r) throw new RuntimeException('iddaa unavailable');
    return ['date' => $date, 'asOf' => $r['asOf'], 'stale' => $r['stale'], 'events' => $r['data']['events']];
}

/* Which source serves the coupon page: 'iddaa' (default) or 'bsd' (kept as the fallback). */
function cp_source(array $cfg): string {
    $s = strtolower((string)($cfg['coupon_source'] ?? getenv('NEXT90_COUPON_SOURCE') ?: 'iddaa'));
    return $s === 'bsd' ? 'bsd' : 'iddaa';
}
