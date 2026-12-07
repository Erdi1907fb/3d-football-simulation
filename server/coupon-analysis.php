<?php
declare(strict_types=1);
/*
 * V308 Günün Kuponu analysis: iddaa's own statistics service (statisticsv2.iddaa.com, the "Son Maçlar",
 * "Rekabet Geçmişi" and "Puan Durumu" tabs of an iddaa match page). Per selected match, keyed by the iddaa event id:
 *   - recent results of the home team and of the away team (last 10, all competitions),
 *   - head-to-head (last 5),
 *   - league table rows of both teams (rank, played, goals for/against, points, last five) and the league's goals
 *     per team per game.
 * Read-only, cached 6 h (results and tables change once a match day). No other provider is used.
 */
const CA_TTL = 21600;

function ca_paths(int $id): array {
    return [
        'home' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=0&isOnlyCurrentTournament=false',
        'away' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=1&isOnlyCurrentTournament=false',
        'h2h' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=2&isOnlyCurrentTournament=false',
        'table' => 'statistics/soccer/standings/' . $id . '?standingType=0&isLive=false',
        'card' => 'statistics/soccer/match-card/' . $id . '?isLive=false',
    ];
}

/* V323: the competition logo iddaa shows on its match card; only its own image host is passed on. */
function ca_logo($u): string {
    $u = is_string($u) ? trim($u) : '';
    return preg_match('~^https://smart-images\.iddaa\.com/[A-Za-z0-9_./%-]{1,300}$~', $u) ? $u : '';
}

/* Compact the statistics payloads before caching. */
function ca_compact(string $p, array $d): ?array {
    if (str_contains($p, 'recent-matches/')) {
        $ms = [];
        foreach (array_slice($d['m'] ?? [], 0, 10) as $m) {
            if (!is_array($m) || !isset($m['h']['rs'], $m['a']['rs']) || !is_numeric($m['h']['rs']) || !is_numeric($m['a']['rs'])) continue;
            $ms[] = ['t' => (int)($m['t'] ?? 0), 'lg' => mb_substr((string)($m['l']['a'] ?? ''), 0, 8), 'h' => mb_substr((string)($m['h']['n'] ?? ''), 0, 48), 'a' => mb_substr((string)($m['a']['n'] ?? ''), 0, 48),
                'hs' => (int)$m['h']['rs'], 'as' => (int)$m['a']['rs']];
        }
        return ['home' => (string)($d['h']['n'] ?? ''), 'away' => (string)($d['a']['n'] ?? ''), 'm' => $ms];
    }
    /* The table payload's own shi/sai are not reliable per match (they repeat across a league); the match card's are. */
    if (str_contains($p, 'standings/')) {
        $rows = []; $gp = 0; $gf = 0;
        foreach (($d['g'] ?? []) as $g) foreach (($g['t'] ?? []) as $r) {
            $si = (string)($r['si'] ?? '');
            if ($si === '' || isset($rows[$si])) continue;
            $rows[$si] = ['rank' => (int)($r['r'] ?? 0), 'p' => (int)($r['p'] ?? 0), 'w' => (int)($r['w'] ?? 0), 'd' => (int)($r['d'] ?? 0), 'l' => (int)($r['l'] ?? 0),
                'gf' => (int)($r['gf'] ?? 0), 'ga' => (int)($r['ga'] ?? 0), 'pt' => (int)($r['pt'] ?? 0)];
            $gp += (int)($r['p'] ?? 0); $gf += (int)($r['gf'] ?? 0);
        }
        return ['league' => mb_substr((string)($d['lg']['n'] ?? ''), 0, 60), 'teams' => count($rows), 'goalsPerTeamGame' => $gp > 0 ? round($gf / $gp, 3) : null, 'rows' => $rows];
    }
    if (str_contains($p, 'match-card/')) return ['shi' => (string)($d['shi'] ?? ''), 'sai' => (string)($d['sai'] ?? ''), 'league' => mb_substr((string)($d['lg']['n'] ?? ''), 0, 60), 'logo' => ca_logo($d['lg']['dlu'] ?? '')];
    return null;
}

function ca_same(string $a, string $b): bool { return mb_strtolower(trim($a)) === mb_strtolower(trim($b)) && trim($a) !== ''; }
/* One team's recent results from its own point of view (newest first). */
function ca_recent(array $block, string $team): array {
    /* The list may spell the club shorter than the header ("Amed Sportif " vs "Amed Sportif Faaliyetler"): the team is the
     * name that appears in most of its own matches. */
    $cnt = [];
    foreach ($block['m'] ?? [] as $m) foreach ([$m['h'], $m['a']] as $n) { $k = mb_strtolower(trim($n)); $cnt[$k] = ($cnt[$k] ?? 0) + 1; }
    arsort($cnt);
    $top = (string)array_key_first($cnt);
    if ($top !== '' && ($cnt[$top] ?? 0) >= max(2, count($block['m'] ?? []) * 0.6)) $team = $top;
    $out = [];
    foreach ($block['m'] ?? [] as $m) {
        $home = ca_same($m['h'], $team); $away = ca_same($m['a'], $team);
        if (!$home && !$away) continue;
        $gf = $home ? $m['hs'] : $m['as']; $ga = $home ? $m['as'] : $m['hs'];
        $out[] = ['t' => $m['t'], 'home' => $home, 'opp' => $home ? $m['a'] : $m['h'], 'gf' => $gf, 'ga' => $ga, 'res' => $gf > $ga ? 'W' : ($gf === $ga ? 'D' : 'L'), 'lg' => $m['lg']];
    }
    return $out;
}

/* Statistics of the selected iddaa events: ['eventId' => ['home'=>[...],'away'=>[...],'h2h'=>[...],'table'=>[...]]]. */
function ca_stats(array $cfg, array $ids, DateTimeImmutable $now, ?callable $fetcher = null): array {
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids), fn($i) => $i > 0)));
    if (!$ids || count($ids) > IDD_MAX_IDS) throw new InvalidArgumentException('Invalid ids');
    $paths = [];
    foreach ($ids as $id) foreach (ca_paths($id) as $p) $paths[] = $p;
    $got = idd_get_many($paths, $cfg, $now, CA_TTL, 'ca_compact', $fetcher);
    $out = [];
    foreach ($ids as $id) {
        $p = ca_paths($id);
        $h = $got[$p['home']]['data'] ?? null; $a = $got[$p['away']]['data'] ?? null; $x = $got[$p['h2h']]['data'] ?? null;
        $t = $got[$p['table']]['data'] ?? null; $c = $got[$p['card']]['data'] ?? null;
        if (!$h && !$a && !$t) continue;
        $hn = trim((string)($h['home'] ?? $a['home'] ?? '')); $an = trim((string)($h['away'] ?? $a['away'] ?? ''));
        $h2h = [];
        foreach (array_slice($x['m'] ?? [], 0, 5) as $m) $h2h[] = ['t' => $m['t'], 'homeTeamHome' => ca_same($m['h'], $hn), 'hs' => $m['hs'], 'as' => $m['as']];
        $rows = $t['rows'] ?? [];
        $th = $c && $c['shi'] !== '' ? ($rows[$c['shi']] ?? null) : null; $ta = $c && $c['sai'] !== '' ? ($rows[$c['sai']] ?? null) : null;
        $out[(string)$id] = [
            'home' => ['name' => $hn, 'recent' => $h ? ca_recent($h, $hn) : [], 'table' => $th],
            'away' => ['name' => $an, 'recent' => $a ? ca_recent($a, $an) : [], 'table' => $ta],
            'h2h' => $h2h,
            'league' => ['name' => (string)($t['league'] ?? ''), 'teams' => (int)($t['teams'] ?? 0), 'goalsPerTeamGame' => $th && $ta ? ($t['goalsPerTeamGame'] ?? null) : null, 'logo' => (string)($c['logo'] ?? '')],
        ];
    }
    return $out ?: (object)[];
}
