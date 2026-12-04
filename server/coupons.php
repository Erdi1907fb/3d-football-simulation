<?php
declare(strict_types=1);
/*
 * V306 "Günün Kuponu" data layer (independent mode; nothing else depends on it).
 * Source: BSD (sports.bzzoiro.com) model predictions + consensus pre-match odds
 * (average over many bookmakers). No bookmaker names are exposed, the key never
 * leaves the server. Every response is cached under storage_dir/coupons.
 */
const CP_SITE_LEAGUES = [1, 3, 4, 5, 6, 11, 7, 8, 83];
const CP_MAX_IDS = 30;
const CP_MARKETS = ['1x2', 'double_chance', 'over_under_15', 'over_under_25', 'over_under_35', 'btts', 'total_corners'];

function cp_valid_date(string $d): bool {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $d)) return false;
    [$y, $m, $day] = array_map('intval', explode('-', $d));
    return checkdate($m, $day, $y);
}

/* BSD key: same sources as the rest of the site (config.php / env / private credentials file). */
function cp_key(array $cfg): string {
    if (function_exists('bsd_key')) return bsd_key($cfg);
    $key = trim((string)($cfg['bsd_api_key'] ?? getenv('BSD_API_KEY') ?: ''));
    if ($key === '') $key = (string)(pp_read($cfg['storage_dir'] . '/bsd-credentials.json')['key'] ?? '');
    return preg_match('/^[a-zA-Z0-9_-]{32,160}$/D', $key) ? $key : '';
}

function cp_cache_dir(array $cfg): string {
    $dir = $cfg['storage_dir'] . '/coupons';
    if (!is_dir($dir) && !@mkdir($dir, 0750, true) && !is_dir($dir)) throw new RuntimeException('Coupon cache unavailable');
    return $dir;
}

/*
 * Fetch several BSD paths (parallel with curl_multi when available), cached per path.
 * $fetcher($url) may be injected by tests; it returns the decoded array.
 * Returns [path => ['data'=>array,'asOf'=>ISO] | null].
 */
function cp_fetch_many(array $paths, array $cfg, DateTimeImmutable $now, int $ttl, ?callable $fetcher = null): array {
    $out = [];
    $todo = [];
    $dir = cp_cache_dir($cfg);
    foreach ($paths as $p) {
        if (!preg_match('~^/api/v2/[a-zA-Z0-9/?=&_.%-]+$~D', $p)) throw new InvalidArgumentException('Invalid path');
        $file = $dir . '/bsd-' . hash('sha256', $p) . '.json';
        $c = pp_read($file);
        $age = $now->getTimestamp() - (strtotime((string)($c['asOf'] ?? '')) ?: 0);
        if (isset($c['data']) && $age >= 0 && $age < $ttl) { $out[$p] = ['data' => $c['data'], 'asOf' => $c['asOf']]; continue; }
        $todo[$p] = $file;
    }
    if (!$todo) return $out;
    $key = cp_key($cfg);
    if ($key === '' && !$fetcher) throw new RuntimeException('BSD not configured');
    $results = [];
    if ($fetcher) {
        foreach ($todo as $p => $file) {
            try { $results[$p] = $fetcher('https://sports.bzzoiro.com' . $p); } catch (Throwable $e) { $results[$p] = null; }
        }
    } elseif (function_exists('curl_multi_init')) {
        $mh = curl_multi_init();
        $handles = [];
        $bodies = [];
        foreach ($todo as $p => $file) {
            $h = curl_init('https://sports.bzzoiro.com' . $p);
            $bodies[$p] = '';
            curl_setopt_array($h, [
                CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_TIMEOUT => 12,
                CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
                CURLOPT_HTTPHEADER => ['Accept: application/json', 'Authorization: Token ' . $key],
                CURLOPT_RETURNTRANSFER => true,
            ]);
            curl_multi_add_handle($mh, $h);
            $handles[$p] = $h;
        }
        $deadline = microtime(true) + 20;
        do {
            $status = curl_multi_exec($mh, $running);
            if ($running) curl_multi_select($mh, 0.5);
        } while ($running && $status === CURLM_OK && microtime(true) < $deadline);
        foreach ($handles as $p => $h) {
            $code = (int)curl_getinfo($h, CURLINFO_HTTP_CODE);
            $raw = curl_multi_getcontent($h);
            curl_multi_remove_handle($mh, $h);
            curl_close($h);
            $d = null;
            if ($code === 200 && is_string($raw) && strlen($raw) < 6000000) {
                try { $d = json_decode($raw, true, 64, JSON_THROW_ON_ERROR); } catch (Throwable $e) { $d = null; }
            }
            $results[$p] = is_array($d) ? $d : null;
        }
        curl_multi_close($mh);
    } else {
        $deadline = microtime(true) + 20;
        foreach ($todo as $p => $file) {
            if (microtime(true) > $deadline) { $results[$p] = null; continue; }
            $ctx = stream_context_create(['http' => ['timeout' => 8, 'follow_location' => 0, 'ignore_errors' => true, 'header' => "Accept: application/json\r\nAuthorization: Token " . $key], 'ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
            $raw = @file_get_contents('https://sports.bzzoiro.com' . $p, false, $ctx, 0, 6000000);
            $ok = isset($http_response_header[0]) && preg_match('~^HTTP/\S+ 200\b~', $http_response_header[0]);
            $d = null;
            if ($ok && is_string($raw)) { try { $d = json_decode($raw, true, 64, JSON_THROW_ON_ERROR); } catch (Throwable $e) { $d = null; } }
            $results[$p] = is_array($d) ? $d : null;
        }
    }
    $asOf = $now->format(DATE_ATOM);
    foreach ($todo as $p => $file) {
        $d = $results[$p] ?? null;
        if (!is_array($d) || isset($d['error']) || isset($d['code'])) {
            // Serve a stale copy rather than nothing; the response keeps its real asOf.
            $c = pp_read($file);
            $out[$p] = isset($c['data']) ? ['data' => $c['data'], 'asOf' => $c['asOf'], 'stale' => true] : null;
            continue;
        }
        pp_write($file, ['asOf' => $asOf, 'data' => $d]);
        $out[$p] = ['data' => $d, 'asOf' => $asOf];
    }
    return $out;
}

function cp_num($v): ?float { return is_numeric($v) ? (float)$v : null; }

/* Public, compact prediction block (probabilities 0-100 as BSD sends them). */
function cp_prediction(array $mk): array {
    $mr = $mk['match_result'] ?? [];
    $ou = $mk['over_under'] ?? [];
    $co = $mk['corners'] ?? [];
    return [
        'home' => cp_num($mr['prob_home'] ?? null), 'draw' => cp_num($mr['prob_draw'] ?? null), 'away' => cp_num($mr['prob_away'] ?? null),
        'xgHome' => cp_num($mk['expected_goals']['home'] ?? null), 'xgAway' => cp_num($mk['expected_goals']['away'] ?? null),
        'over15' => cp_num($ou['prob_over_15'] ?? null), 'over25' => cp_num($ou['prob_over_25'] ?? null), 'over35' => cp_num($ou['prob_over_35'] ?? null),
        'bttsYes' => cp_num($mk['btts']['prob_yes'] ?? null),
        'score' => is_string($mk['score']['most_likely'] ?? null) ? substr($mk['score']['most_likely'], 0, 7) : null,
        'corners85' => cp_num($co['prob_over_85'] ?? null), 'corners95' => cp_num($co['prob_over_95'] ?? null), 'corners105' => cp_num($co['prob_over_105'] ?? null),
    ];
}

/* Matches of one local calendar day that have a model forecast and have not started. */
function cp_day(array $cfg, string $date, DateTimeImmutable $now, ?callable $fetcher = null): array {
    if (!cp_valid_date($date)) throw new InvalidArgumentException('Invalid date');
    $tz = new DateTimeZone($cfg['timezone'] ?? 'Europe/Istanbul');
    $day = new DateTimeImmutable($date . ' 00:00:00', $tz);
    $today = $now->setTimezone($tz)->setTime(0, 0);
    $diff = (int)round(($day->getTimestamp() - $today->getTimestamp()) / 86400);
    if ($diff < 0 || $diff > 7) throw new InvalidArgumentException('Date out of range');
    $from = $day->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d');
    $to = $day->modify('+1 day')->setTimezone(new DateTimeZone('UTC'))->modify('+1 day')->format('Y-m-d');
    $base = '/api/v2/predictions/?date_from=' . $from . '&date_to=' . $to . '&limit=200';
    $first = cp_fetch_many([$base], $cfg, $now, 900, $fetcher)[$base] ?? null;
    if (!$first) throw new RuntimeException('BSD unavailable');
    $rows = $first['data']['results'] ?? [];
    $count = (int)($first['data']['count'] ?? count($rows));
    $asOf = $first['asOf'];
    if ($count > 200) {
        $more = [];
        for ($o = 200; $o < min($count, 1000); $o += 200) $more[] = $base . '&offset=' . $o;
        foreach (cp_fetch_many($more, $cfg, $now, 900, $fetcher) as $r) if ($r) $rows = array_merge($rows, $r['data']['results'] ?? []);
    }
    $start = $day->getTimestamp();
    $end = $day->modify('+1 day')->getTimestamp();
    $seen = [];
    $matches = [];
    foreach ($rows as $r) {
        $e = $r['event'] ?? [];
        $id = (int)($e['id'] ?? 0);
        $ts = strtotime((string)($e['event_date'] ?? '')) ?: 0;
        if ($id <= 0 || isset($seen[$id]) || $ts < $start || $ts >= $end) continue;
        if (($e['status'] ?? '') !== 'notstarted' || $ts < $now->getTimestamp() + 300) continue;
        $seen[$id] = true;
        $league = (int)($e['league_id'] ?? 0);
        $matches[] = [
            'id' => $id,
            'kickoff' => gmdate('Y-m-d\TH:i:s\Z', $ts),
            'league' => ['id' => $league, 'name' => (string)($e['league_name'] ?? '')],
            'siteLeague' => in_array($league, CP_SITE_LEAGUES, true),
            'home' => (string)($e['home_team'] ?? ''), 'away' => (string)($e['away_team'] ?? ''),
            'homeId' => (int)($e['home_team_id'] ?? 0), 'awayId' => (int)($e['away_team_id'] ?? 0),
            'prediction' => cp_prediction($r['markets'] ?? []),
            'confidence' => cp_num($r['model']['confidence'] ?? null),
            'forecastUpdatedAt' => (string)($r['updated_at'] ?? ''),
        ];
    }
    usort($matches, fn($a, $b) => [$b['siteLeague'], $a['kickoff'], $a['id']] <=> [$a['siteLeague'], $b['kickoff'], $b['id']]);
    return ['date' => $date, 'timezone' => $tz->getName(), 'source' => 'BSD model + market average', 'asOf' => $asOf, 'matches' => $matches];
}

/* Consensus (average) pre-match odds for the selected matches. */
function cp_odds(array $cfg, array $ids, DateTimeImmutable $now, ?callable $fetcher = null): array {
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids), fn($i) => $i > 0)));
    if (!$ids || count($ids) > CP_MAX_IDS) throw new InvalidArgumentException('Invalid ids');
    $paths = [];
    foreach ($ids as $id) $paths[$id] = '/api/v2/odds/?event_id=' . $id . '&bookmaker_slug=consensus&is_live=false&limit=200';
    $got = cp_fetch_many(array_values($paths), $cfg, $now, 600, $fetcher);
    $events = [];
    foreach ($paths as $id => $p) {
        $r = $got[$p] ?? null;
        if (!$r) continue;
        $lines = [];
        $seenAt = '';
        foreach ($r['data']['results'] ?? [] as $row) {
            if ((int)($row['event_id'] ?? 0) !== $id || !in_array($row['market'] ?? '', CP_MARKETS, true)) continue;
            $odd = cp_num($row['decimal_odds'] ?? null);
            if ($odd === null || $odd < 1.01 || $odd > 100) continue;
            $line = $row['line'] ?? null;
            $lines[] = ['market' => $row['market'], 'outcome' => (string)$row['outcome'], 'line' => is_numeric($line) ? (float)$line : null, 'odds' => round($odd, 2), 'opening' => cp_num($row['opening_decimal_odds'] ?? null)];
            $u = (string)($row['updated_at'] ?? '');
            if ($u > $seenAt) $seenAt = $u;
        }
        if ($lines) $events[(string)$id] = ['lines' => $lines, 'observedAt' => $seenAt, 'fetchedAt' => $r['asOf'], 'stale' => !empty($r['stale'])];
    }
    $fetched = array_values(array_filter(array_map(fn($e) => $e['fetchedAt'], $events)));
    return ['asOf' => $fetched ? min($fetched) : $now->format(DATE_ATOM), 'kind' => 'consensus-average', 'events' => $events];
}
