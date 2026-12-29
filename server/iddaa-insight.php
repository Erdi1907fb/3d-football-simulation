<?php
declare(strict_types=1);
/*
 * V326 iddaa deep match insight — the single analysis source for the coupon, the "Skor Tahmini · 90 Dakika" studio
 * and the weekly 11v11 forecasts (config 'analysis_source' => 'iddaa', default; 'legacy' brings back the old
 * ESPN/misli/BSD path, which stays in the code as the fallback when iddaa is down).
 *
 * Every number comes from iddaa.com's own statistics service (paths taken from iddaa.com's JS bundle):
 *   recent-matches (team form incl. first-half scores; head-to-head), standings (overall / home / away tables with
 *   zone labels), match-card (last five, team ids), card-corners (corners and cards per match), player-details
 *   (season appearances, goals, assists per player), bet-insights (iddaa's own pre-match facts), lineup (probable or
 *   announced XI) and the sportsbook event (1X2, over/under, both-teams-to-score prices).
 * Nothing is invented: a signal without data is left out and listed in 'missing'.
 */
require_once __DIR__ . '/coupons.php';
require_once __DIR__ . '/iddaa.php';
require_once __DIR__ . '/coupon-analysis.php';
require_once __DIR__ . '/iddaa-lineups.php';

const IQ_TTL = 21600;
const IQ_VERSION = 'iddaa-insight-1';
const IQ_SCOPED_FAMILY = 'pp-iddaa-competition-form-2'; // V427: rates come from the score engine

function iq_paths(int $id): array {
    return [
        'recentHome' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=0&isOnlyCurrentTournament=false',
        'recentAway' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=1&isOnlyCurrentTournament=false',
        'currentHome' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=0&isOnlyCurrentTournament=true',
        'currentAway' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=1&isOnlyCurrentTournament=true',
        'h2h' => 'statistics/soccer/recent-matches/' . $id . '?matchHistoryType=2&isOnlyCurrentTournament=false',
        'table' => 'statistics/soccer/standings/' . $id . '?standingType=0&isLive=false',
        'tableHome' => 'statistics/soccer/standings/' . $id . '?standingType=1&isLive=false',
        'tableAway' => 'statistics/soccer/standings/' . $id . '?standingType=2&isLive=false',
        'card' => 'statistics/soccer/match-card/' . $id . '?isLive=false',
        'corners' => 'statistics/soccer/card-corners/' . $id,
        'players' => 'statistics/soccer/player-details/' . $id,
        'insights' => 'statistics/soccer/bet-insights/' . $id,
        'lineup' => 'statistics/soccer/lineup/' . $id,
    ];
}

function iq_s($v, int $n = 60): string { return mb_substr(trim((string)$v), 0, $n); }
function iq_i($v): ?int { return is_numeric($v) ? (int)$v : null; }
function iq_clip(float $v, float $lo, float $hi): float { return max($lo, min($hi, $v)); }
function iq_r(float $v, int $d = 3): float { return round($v, $d); }

/* Compact every statistics payload before it is cached (small, schema-checked). */
function iq_compact(string $p, array $d): ?array {
    if (str_contains($p, 'recent-matches/')) {
        $ms = [];
        foreach (array_slice($d['m'] ?? [], 0, 12) as $m) {
            if (!is_array($m) || !is_numeric($m['h']['rs'] ?? null) || !is_numeric($m['a']['rs'] ?? null)) continue;
            $ms[] = ['t' => (int)($m['t'] ?? 0), 'mid' => iq_i($m['mid'] ?? null), 'lg' => iq_s($m['l']['n'] ?? '', 60), 'lc' => iq_s($m['l']['a'] ?? '', 12), 'h' => iq_s($m['h']['n'] ?? '', 48), 'a' => iq_s($m['a']['n'] ?? '', 48),
                'hs' => (int)$m['h']['rs'], 'as' => (int)$m['a']['rs'], 'hf' => iq_i($m['h']['fhs'] ?? null), 'af' => iq_i($m['a']['fhs'] ?? null)];
        }
        return ['home' => iq_s($d['h']['n'] ?? '', 48), 'away' => iq_s($d['a']['n'] ?? '', 48), 'logos'=>['home'=>ca_logo($d['h']['lu']??''), 'away'=>ca_logo($d['a']['lu']??'')], 'm' => $ms];
    }
    if (str_contains($p, 'standings/')) {
        $rows = []; $gp = 0; $gf = 0; $zones = [];
        foreach (($d['g'] ?? []) as $g) {
            foreach (($g['t'] ?? []) as $r) {
                $si = (string)($r['si'] ?? '');
                if ($si === '' || isset($rows[$si])) continue;
                $rows[$si] = ['rank' => (int)($r['r'] ?? 0), 'n' => iq_s($r['n'] ?? '', 48), 'p' => (int)($r['p'] ?? 0), 'w' => (int)($r['w'] ?? 0), 'd' => (int)($r['d'] ?? 0), 'l' => (int)($r['l'] ?? 0),
                    'gf' => (int)($r['gf'] ?? 0), 'ga' => (int)($r['ga'] ?? 0), 'pt' => (int)($r['pt'] ?? 0), 'zone' => iq_s($r['f'] ?? '', 40),
                    'five' => array_values(array_slice(array_filter((array)($r['lfive'] ?? []), 'is_string'), 0, 5))];
                if (is_string($r['f'] ?? null) && $r['f'] !== '') $zones[] = iq_s($r['f'], 40);
                $gp += (int)($r['p'] ?? 0); $gf += (int)($r['gf'] ?? 0);
            }
        }
        return ['league' => iq_s($d['lg']['n'] ?? '', 60), 'season' => iq_s($d['ss']['n'] ?? '', 40), 'zones' => array_values(array_unique($zones)),
            'goalsPerTeamGame' => $gp > 0 ? round($gf / $gp, 3) : null, 'rows' => $rows];
    }
    if (str_contains($p, 'match-card/')) return ['shi' => (string)($d['shi'] ?? ''), 'sai' => (string)($d['sai'] ?? ''), 'league' => iq_s($d['lg']['n'] ?? '', 60),
        'logo' => function_exists('ca_logo') ? ca_logo($d['lg']['dlu'] ?? '') : '', 'five' => ['home' => array_slice((array)($d['h']['lfive'] ?? []), 0, 5), 'away' => array_slice((array)($d['a']['lfive'] ?? []), 0, 5)]];
    if (str_contains($p, 'card-corners/')) {
        $side = function ($t) {
            $ms = [];
            foreach (array_slice($t['m'] ?? [], 0, 10) as $m) {
                if (!isset($m['h']['c'], $m['a']['c'])) continue; // cup ties without corner data
                $ms[] = ['h' => iq_s($m['h']['n'] ?? '', 48), 'a' => iq_s($m['a']['n'] ?? '', 48), 'hc' => (int)$m['h']['c'], 'ac' => (int)$m['a']['c'],
                    'hy' => (int)($m['h']['yc'] ?? 0), 'ay' => (int)($m['a']['yc'] ?? 0), 'hr' => (int)($m['h']['rc'] ?? 0), 'ar' => (int)($m['a']['rc'] ?? 0)];
            }
            return ['n' => iq_s($t['n'] ?? '', 48), 'm' => $ms, 'corners' => is_numeric($t['ca'] ?? null) ? (float)$t['ca'] : null,
                'yellow' => is_numeric($t['yca'] ?? null) ? (float)$t['yca'] : null, 'red' => is_numeric($t['rca'] ?? null) ? (float)$t['rca'] : null];
        };
        return ['home' => $side($d['h'] ?? []), 'away' => $side($d['a'] ?? [])];
    }
    if (str_contains($p, 'player-details/')) {
        $side = function ($t) {
            $ps = [];
            foreach (array_slice($t['pd'] ?? [], 0, 60) as $q) {
                if (!is_array($q) || !isset($q['n'])) continue;
                $ps[] = ['n' => iq_s($q['n'], 40), 'j' => iq_i($q['jn'] ?? null), 'pos' => iq_s($q['p'] ?? '', 16), 'mp' => (int)($q['mp'] ?? 0), 'g' => (int)($q['g'] ?? 0), 'a' => (int)($q['a'] ?? 0)];
            }
            return ['n' => iq_s($t['n'] ?? '', 48), 'p' => $ps];
        };
        return ['home' => $side($d['h'] ?? []), 'away' => $side($d['a'] ?? [])];
    }
    if (str_contains($p, 'bet-insights/')) {
        $out = [];
        foreach (array_slice($d['bi'] ?? [], 0, 30) as $b) if (is_array($b) && isset($b['f'])) $out[] = ['id' => iq_s($b['fuid'] ?? '', 80), 'text' => iq_s($b['f'], 220)];
        return ['facts' => $out];
    }
    if (str_contains($p, 'lineup/')) {
        $side = function ($t) {
            $ps = [];
            foreach (array_slice($t['p'] ?? [], 0, 11) as $q) if (is_array($q)) $ps[] = ['n' => iq_s($q['n'] ?? '', 40), 'j' => iq_i($q['j'] ?? null), 'pos' => iq_s($q['p'] ?? '', 16)];
            return ['n' => iq_s($t['n'] ?? '', 48), 'formation' => iq_s($t['f'] ?? '', 12), 'p' => $ps];
        };
        return ['probable' => (bool)($d['pl'] ?? false), 'home' => $side($d['h'] ?? []), 'away' => $side($d['a'] ?? [])];
    }
    return null;
}

function iq_fold(string $s): string {
    $s = mb_strtolower(trim($s));
    return strtr($s, ['ı' => 'i', 'ğ' => 'g', 'ü' => 'u', 'ş' => 's', 'ö' => 'o', 'ç' => 'c', 'â' => 'a', 'é' => 'e', 'á' => 'a', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ñ' => 'n', 'ä' => 'a', 'ë' => 'e']);
}
/* The club's spelling inside its own match list (iddaa shortens names there: "Rizespor" vs "Çaykur Rizespor"). */
function iq_self_name(array $list, string $fallback): string {
    $cnt = [];
    foreach ($list as $m) foreach ([$m['h'], $m['a']] as $n) { $k = iq_fold($n); $cnt[$k] = ($cnt[$k] ?? 0) + 1; }
    arsort($cnt);
    $expected = iq_fold($fallback);
    if (isset($cnt[$expected])) return $expected;
    $top = (string)array_key_first($cnt);
    return $top !== '' && $cnt[$top] >= max(2, count($list) * 0.6) && idl_team_same($top, $expected) ? $top : $expected;
}

/* One team's results from its own side, newest first: goals, first-half goals, venue. */
function iq_results(array $block, string $team): array {
    $list = $block['m'] ?? []; $me = iq_self_name($list, $team); $out = [];
    foreach ($list as $m) {
        $home = iq_fold($m['h']) === $me; $away = iq_fold($m['a']) === $me;
        if (!$home && !$away) continue;
        $gf = $home ? $m['hs'] : $m['as']; $ga = $home ? $m['as'] : $m['hs'];
        $fgf = $home ? $m['hf'] : $m['af']; $fga = $home ? $m['af'] : $m['hf'];
        $out[] = ['t' => $m['t'], 'mid' => $m['mid'] ?? null, 'home' => $home, 'opp' => $home ? $m['a'] : $m['h'], 'lg' => $m['lg'], 'lc' => $m['lc'] ?? '', 'gf' => $gf, 'ga' => $ga, 'fgf' => $fgf, 'fga' => $fga,
            'res' => $gf > $ga ? 'W' : ($gf === $ga ? 'D' : 'L')];
    }
    return $out;
}

/* Form numbers of a result list (recency weighted: the newest match counts most). */
function iq_form(array $rs): array {
    $n = count($rs);
    if (!$n) return ['n' => 0];
    $w = 0.0; $pts = 0.0; $gf = 0.0; $ga = 0.0; $fh = [0, 0, 0, 0]; $fhN = 0;
    $cs = 0; $fts = 0; $btts = 0; $o25 = 0;
    foreach ($rs as $i => $r) {
        $k = pow(0.85, $i); $w += $k;
        $pts += $k * ($r['res'] === 'W' ? 3 : ($r['res'] === 'D' ? 1 : 0)); $gf += $k * $r['gf']; $ga += $k * $r['ga'];
        if ($r['fgf'] !== null && $r['fga'] !== null) { $fh[0] += $r['fgf']; $fh[1] += $r['fga']; $fh[2] += $r['gf']; $fh[3] += $r['ga']; $fhN++; }
        if ($r['ga'] === 0) $cs++; if ($r['gf'] === 0) $fts++; if ($r['gf'] > 0 && $r['ga'] > 0) $btts++; if ($r['gf'] + $r['ga'] > 2) $o25++;
    }
    // Current streak: W3 / D2 / L1 ... and unbeaten / winless runs.
    $streak = ['type' => $rs[0]['res'], 'len' => 0]; foreach ($rs as $r) { if ($r['res'] !== $streak['type']) break; $streak['len']++; }
    $unbeaten = 0; foreach ($rs as $r) { if ($r['res'] === 'L') break; $unbeaten++; }
    $winless = 0; foreach ($rs as $r) { if ($r['res'] === 'W') break; $winless++; }
    $last5 = array_slice($rs, 0, 5);
    return ['n' => $n, 'ppg' => iq_r($pts / $w), 'gf' => iq_r($gf / $w), 'ga' => iq_r($ga / $w),
        'firstHalfShareFor' => $fh[2] > 0 ? iq_r($fh[0] / $fh[2]) : null, 'firstHalfShareAgainst' => $fh[3] > 0 ? iq_r($fh[1] / $fh[3]) : null, 'halfSample' => $fhN,
        'cleanSheets' => $cs, 'failedToScore' => $fts, 'btts' => $btts, 'over25' => $o25, 'streak' => $streak, 'unbeaten' => $unbeaten, 'winless' => $winless,
        'last5' => implode('', array_map(fn($r) => $r['res'], $last5)), 'last5Points' => array_sum(array_map(fn($r) => $r['res'] === 'W' ? 3 : ($r['res'] === 'D' ? 1 : 0), $last5))];
}

/** Abbreviations confirmed in iddaa. Other competitions keep their provider label. */
function iq_competition_key(string $name, string $code = ''): string {
    $name = trim(iq_fold($name));
    $code = trim(iq_fold($code));
    foreach ([
        'ucl' => ['usl', 'sampiyonlar ligi', 'uefa sampiyonlar ligi', 'uefa champions league', 'champions league'],
        'uel' => ['ual', 'uefa avrupa ligi', 'uefa europa league', 'europa league'],
        'uecl' => ['uak', 'ukl', 'uefa avrupa konferans ligi', 'uefa konferans ligi', 'uefa conference league', 'uefa europa conference league'],
        'tr.1' => ['sl', 'super lig', 'turkiye super lig', 'trendyol super lig'],
        'en.1' => ['pl', 'premier lig', 'premier league', 'ingiltere premier lig', 'ingiltere premier ligi'],
        'es.1' => ['la liga', 'laliga', 'ispanya la liga'],
        'gr.1' => ['yunanistan super lig','yunanistan super ligi','greek super league','super league greece'],
        'nl.1' => ['hollanda eredivisie','eredivisie','dutch eredivisie'],
        'be.1' => ['belcika pro lig','belcika pro ligi','belgian pro league','jupiler pro league'],
        'sco.1' => ['iskocya premiership','iskocya premier ligi','iskocya premier lig','scottish premiership'],
        'pt.1' => ['portekiz premier lig','liga portugal','primeira liga','portekiz primeira liga','liga portugal betclic'],
        'fr.1' => ['l1', 'ligue 1', 'fransa ligue 1'],
        'it.1' => ['serie a', 'italya serie a'],
        // "Bundesliga" also appears for Salzburg. Require the country on ambiguous names.
        'de.1' => ['almanya bundesliga', 'german bundesliga'],
    ] as $key => $aliases) {
        if (in_array($name, $aliases, true) || ($name === '' && in_array($code, $aliases, true))) return $key;
    }
    if (preg_match('/hazirlik|friendly|friendlies/', $name) || $code === 'khm') return 'friendly';
    return $name !== '' ? $name : $code;
}

function iq_verified_history(string $name, int $cutoff): array {
    require_once __DIR__ . '/season-data.php';
    static $clubs;
    $clubs ??= pp_read(__DIR__ . '/../assets/seasons/v340-team-form.json')['clubs'] ?? [];
    $key = ss_id($name);
    if (!isset($clubs[$key ?? '']) && in_array(iq_fold($name), ['sporting lizbon', 'sporting lisbon'], true)) $key = 'sporting-cp';
    $club = $clubs[$key ?? ''] ?? null;
    if (!$club) return [];
    $out = [];
    foreach (['local' => $club['domestic'], 'ucl' => 'UEFA Champions League'] as $scope => $league) {
        foreach ($club[$scope] as [$at, $home, $opponent, $gf, $ga, $source]) {
            if ($at > $cutoff - 10800 || $at < $cutoff - 120 * 86400) continue;
            $out[] = ['t'=>$at, 'home'=>$home, 'opp'=>$opponent, 'lg'=>$league, 'gf'=>$gf, 'ga'=>$ga,
                'fgf'=>null, 'fga'=>null, 'res'=>$gf > $ga ? 'W' : ($gf === $ga ? 'D' : 'L'), 'source'=>$source, 'scope'=>$scope];
        }
    }
    return $out;
}

function iq_team_notebook(array $all, array $same, string $competition, int $cutoff, array $fallback = []): array {
    $target = iq_competition_key($competition);
    $groups = [];
    $seen = [];
    // iddaa's competition endpoint supplies earlier rounds beyond the mixed recent window.
    foreach ([[$same, true], [$all, false]] as [$matches, $fromTournament]) {
        foreach ($matches as $match) {
            $at = $match['t'];
            if ($at <= 0 || $at >= $cutoff || $at < $cutoff - 365 * 86400) continue;
            $key = iq_competition_key($match['lg'], $match['lc'] ?? '');
            $identity = $at . '|' . iq_fold($match['opp']) . '|' . (int)$match['home'];
            $providerKey = !empty($match['mid']) ? 'id:' . $match['mid'] : null;
            if (isset($seen[$identity]) || ($providerKey && isset($seen[$providerKey]))) continue;
            $seen[$identity] = true;
            if ($providerKey) $seen[$providerKey] = true;
            if ($fromTournament && $target !== '' && $key !== 'friendly') $key = $target;
            if ($key === '') $key = '_unclassified';
            $kind = match (true) {
                in_array($key, ['ucl', 'uel', 'uecl'], true) => 'europe',
                $key === 'friendly' => 'friendly',
                (bool)preg_match('/kupasi|kupas|kupa|cup|pokal|coppa|copa|coupe|taca|beker|puchar/', $key) || in_array($key, ['tk', 'ilk', 'kup'], true) => 'cup',
                $key === '_unclassified' => 'unknown',
                default => 'other',
            };
            $groups[$key] ??= ['key' => $key, 'name' => $key === $target ? $competition : ($match['lg'] ?: strtoupper($match['lc'] ?? '')), 'kind' => $kind, 'matches' => []];
            $groups[$key]['matches'][] = $match;
        }
    }
    $hasDomestic = in_array('other', array_column($groups, 'kind'), true);
    foreach ($fallback as $match) {
        $key = iq_competition_key($match['lg']);
        if (($match['scope'] === 'local' && $hasDomestic) || ($match['scope'] === 'ucl' && isset($groups[$key]) && empty($groups[$key]['matches'][0]['source']))) continue;
        $groups[$key] ??= ['key'=>$key, 'name'=>$key === $target ? $competition : $match['lg'],
            'kind'=>$match['scope'] === 'ucl' ? 'europe' : 'other', 'matches'=>[]];
        $groups[$key]['matches'][] = $match;
    }
    foreach ($groups as &$group) {
        usort($group['matches'], fn($a, $b) => $b['t'] <=> $a['t']);
        $group['form'] = iq_form($group['matches']);
    }
    unset($group);
    $primary = $groups[$target]['form'] ?? ['n' => 0];
    $secondary = [];
    foreach ($groups as $key => $group) {
        if ($key === $target || in_array($group['kind'], ['friendly', 'unknown'], true)) continue;
        array_push($secondary, ...$group['matches']);
    }
    usort($secondary, fn($a, $b) => $b['t'] <=> $a['t']);
    $secondaryForm = iq_form(array_slice($secondary, 0, 12));
    $model = $primary;
    $share = 0.0;
    if ($primary['n'] >= 3 && $secondaryForm['n'] >= 3) {
        $share = min(0.25, 0.30 * $secondaryForm['n'] / ($primary['n'] + $secondaryForm['n']));
        foreach (['gf', 'ga', 'ppg'] as $key) $model[$key] = iq_r($primary[$key] * (1 - $share) + $secondaryForm[$key] * $share);
    } elseif ($primary['n'] < 3 && $secondaryForm['n'] >= 3) {
        $model = $secondaryForm;
        $model['streak'] = ['len' => 0];
        $share = 1.0;
    }
    return [
        'target' => $target, 'competitions' => array_values($groups),
        'primarySample' => $primary['n'], 'secondarySample' => $secondaryForm['n'],
        'secondaryShare' => iq_r($share), 'formWeight' => $primary['n'] >= 3 ? 1.0 : 0.40,
        'modelForm' => $model,
    ];
}

/* Table situation: rank, points per game, distance to the zones that matter (title, Europe, relegation). */
function iq_table(?array $t, ?array $row): ?array {
    if (!$t || !$row || $row['p'] < 1) return null;
    $rows = array_values($t['rows']); usort($rows, fn($a, $b) => $a['rank'] <=> $b['rank']);
    $teams = count($rows); $rank = $row['rank'];
    $at = fn(int $r) => $rows[max(0, min($teams - 1, $r - 1))]['pt'] ?? $row['pt'];
    $zone = $row['zone'];
    $relegation = 0; foreach ($rows as $r) if (preg_match('/Düşme|Relegation|Play-out/iu', $r['zone'])) $relegation++;
    $europe = 0; foreach ($rows as $r) if (preg_match('/Şampiyonlar|Avrupa|Konferans|Champions|Europa|Conference/iu', $r['zone'])) $europe++;
    $safeLine = $relegation ? $teams - $relegation : null;
    $gapTop = $at(1) - $row['pt'];
    $gapEurope = $europe ? $at($europe) - $row['pt'] : null;
    $gapDrop = $safeLine ? $row['pt'] - $at($safeLine + 1) : null;
    /* Motivation 0..1: a title or survival fight, then a European race; a safe mid-table side late in the season least. */
    $played = $row['p']; $left = max(0, ($teams - 1) * 2 - $played);
    $m = 0.45;
    if ($rank <= 2 || $gapTop <= 3) $m = 0.9;
    elseif ($gapEurope !== null && $rank > $europe && $gapEurope <= 3) $m = 0.75;
    elseif ($gapEurope !== null && $rank <= $europe) $m = 0.7;
    if ($gapDrop !== null && ($rank > $safeLine || $gapDrop <= 3)) $m = max($m, 0.95);
    if ($m <= 0.45 && $left <= 6 && $played >= 20) $m = 0.3;
    return ['rank' => $rank, 'teams' => $teams, 'played' => $played, 'points' => $row['pt'], 'ppg' => iq_r($row['pt'] / $played), 'gf' => $row['gf'], 'ga' => $row['ga'],
        'gfPerGame' => iq_r($row['gf'] / $played), 'gaPerGame' => iq_r($row['ga'] / $played), 'zone' => $zone, 'gapTop' => $gapTop, 'gapEurope' => $gapEurope, 'gapDrop' => $gapDrop,
        'gapTop8' => $teams === 36 ? $at(8) - $row['pt'] : null, 'gapTop24' => $teams === 36 ? $at(24) - $row['pt'] : null,
        'motivation' => $m, 'five' => $row['five']];
}
function iq_row(?array $t, string $id, string $name): ?array {
    if (!$t) return null;
    if ($id !== '' && isset($t['rows'][$id])) return $t['rows'][$id];
    foreach ($t['rows'] as $r) if (iq_fold($r['n']) === iq_fold($name)) return $r;
    return null;
}

/* Squad: scorers and creators from the season numbers, and how much of it stands in the (probable) XI. */
function iq_squad(?array $players, ?array $xi): array {
    $ps = $players['p'] ?? [];
    if (!$ps) return ['available' => false];
    $goals = array_sum(array_map(fn($p) => $p['g'], $ps)); $assists = array_sum(array_map(fn($p) => $p['a'], $ps));
    $maxMp = max(1, ...array_map(fn($p) => $p['mp'], $ps));
    $value = fn($p) => ($p['g'] + 0.7 * $p['a']) + 0.35 * $p['mp'] / $maxMp * 3; // output plus a regular-starter weight
    $scorers = array_values(array_filter($ps, fn($p) => $p['g'] > 0 && $p['pos'] !== 'Kaleci'));
    usort($scorers, fn($a, $b) => [$b['g'], $b['a'], $a['mp']] <=> [$a['g'], $a['a'], $b['mp']]);
    $creators = array_values(array_filter($ps, fn($p) => $p['a'] > 0));
    usort($creators, fn($a, $b) => [$b['a'], $b['g']] <=> [$a['a'], $a['g']]);
    $core = $ps; usort($core, fn($a, $b) => $value($b) <=> $value($a)); $core = array_slice($core, 0, 11);
    $coreValue = array_sum(array_map($value, $core));
    $out = ['available' => true, 'players' => count($ps), 'used' => count(array_filter($ps, fn($p) => $p['mp'] > 0)), 'goals' => $goals, 'assists' => $assists,
        'topScorers' => array_map(fn($p) => ['name' => $p['n'], 'goals' => $p['g'], 'assists' => $p['a'], 'apps' => $p['mp'], 'share' => $goals > 0 ? iq_r($p['g'] / $goals) : 0, 'pos' => $p['pos']], array_slice($scorers, 0, 4)),
        'topCreators' => array_map(fn($p) => ['name' => $p['n'], 'assists' => $p['a'], 'goals' => $p['g']], array_slice($creators, 0, 3)),
        'goalConcentration' => $goals > 0 && $scorers ? iq_r($scorers[0]['g'] / $goals) : null];
    // Probable/announced XI against the squad, matched by shirt number (names are spelled differently in the two feeds).
    if ($xi && count($xi['p'] ?? []) >= 10) {
        $byNo = []; foreach ($ps as $p) if ($p['j'] !== null) $byNo[$p['j']] = $p;
        $inXi = []; $matched = 0;
        foreach ($xi['p'] as $q) if ($q['j'] !== null && isset($byNo[$q['j']])) { $inXi[] = $byNo[$q['j']]; $matched++; }
        if ($matched >= 9 && $coreValue > 0) {
            $xiValue = array_sum(array_map($value, $inXi));
            $missing = array_values(array_filter($core, fn($p) => !in_array($p, $inXi, true) && ($p['g'] + $p['a']) >= 3));
            $out['xi'] = ['formation' => $xi['formation'], 'matched' => $matched, 'strength' => iq_r(iq_clip($xiValue / $coreValue, 0.5, 1.15)),
                'missingKey' => array_map(fn($p) => ['name' => $p['n'], 'goals' => $p['g'], 'assists' => $p['a']], array_slice($missing, 0, 3))];
        }
    }
    return $out;
}

function iq_cards(?array $c): ?array {
    if (!$c) return null;
    $ms = $c['m'] ?? []; $n = count($ms);
    $cf = 0; $ca = 0; $yf = 0; $rf = 0;
    $me = iq_self_name($ms, (string)($c['n'] ?? ''));
    foreach ($ms as $m) { $h = iq_fold($m['h']) === $me; $cf += $h ? $m['hc'] : $m['ac']; $ca += $h ? $m['ac'] : $m['hc']; $yf += $h ? $m['hy'] : $m['ay']; $rf += $h ? $m['hr'] : $m['ar']; }
    return ['matches' => $n, 'cornersFor' => $n ? iq_r($cf / $n, 2) : $c['corners'], 'cornersAgainst' => $n ? iq_r($ca / $n, 2) : null,
        'yellow' => $c['yellow'] ?? ($n ? iq_r($yf / $n, 2) : null), 'red' => $c['red'] ?? ($n ? iq_r($rf / $n, 2) : null)];
}

/* Head-to-head from the home side's view, and whether one club is a "bogey team" for the other (results against the
 * grain of the table and form). */
function iq_h2h(?array $block, string $home, array $expect): array {
    $ms = array_slice($block['m'] ?? [], 0, 8); $me = iq_fold($home); $out = []; $pts = 0; $gf = 0; $ga = 0;
    foreach ($ms as $m) {
        $isHome = iq_fold($m['h']) === $me || (iq_fold($m['a']) !== $me && similar_text(iq_fold($m['h']), $me) >= similar_text(iq_fold($m['a']), $me));
        $f = $isHome ? $m['hs'] : $m['as']; $a = $isHome ? $m['as'] : $m['hs'];
        $pts += $f > $a ? 3 : ($f === $a ? 1 : 0); $gf += $f; $ga += $a;
        $out[] = ['t' => $m['t'], 'homeTeamHome' => $isHome, 'hs' => $m['hs'], 'as' => $m['as'], 'for' => $f, 'against' => $a];
    }
    $n = count($out);
    $share = $n ? $pts / (3 * $n) : null;
    $bogey = null;
    if ($n >= 4 && $expect['share'] !== null) {
        $d = $share - $expect['share'];
        if ($d <= -0.22) $bogey = 'away'; elseif ($d >= 0.22) $bogey = 'home';
    }
    return ['matches' => $n, 'list' => array_slice($out, 0, 5), 'pointsShare' => $share !== null ? iq_r($share) : null, 'goalsPerGame' => $n ? iq_r(($gf + $ga) / $n, 2) : null,
        'homeGoals' => $n ? iq_r($gf / $n, 2) : null, 'awayGoals' => $n ? iq_r($ga / $n, 2) : null, 'bogey' => $bogey, 'expectedShare' => $expect['share'] !== null ? iq_r($expect['share']) : null];
}

/* Market targets from the iddaa prices of the event (margin removed). */
// A 1.00 favourite is censored. Keep it out of the betting list and use
// only the normalized complete three-way market as a model signal.
function iq_event_compact(string $path,array $d):?array {
    $event=idd_compact($path,$d);
    if(!$event||$path!=='event/'.$event['i'])return null;
    foreach($d['m']??[] as $m){
        if(($m['st']??null)!==1||($m['s']??0)!==1||!is_array($m['o']??null)||count($m['o'])!==3)continue;
        $prices=[];
        foreach($m['o'] as $o){
            $key=['1'=>'home','0'=>'draw','2'=>'away'][$o['n']??'']??null;
            if(!$key||!is_numeric($o['odd']??null)||$o['odd']<1||$o['odd']>500)continue 2;
            $prices[$key]=(float)$o['odd'];
        }
        if(count($prices)!==3||min($prices)>1.01)continue;
        $sum=array_sum(array_map(fn($x)=>1/$x,$prices));
        if($sum>1 && $sum<=1.4)$event['floorPrices']=$prices;
    }
    return $event;
}

function iq_market(?array $ev): ?array {
    if (!$ev) return null;
    $out = [];
    foreach ($ev['m'] ?? [] as $m) {
        $os = $m['o']; $inv = array_map(fn($o) => 1 / $o['o'], $os); $s = array_sum($inv);
        if ($s < 1 || $s > 1.4) continue;
        $p = []; foreach ($os as $i => $o) $p[$o['n']] = $inv[$i] / $s;
        if ($m['st'] === 1 && isset($p['1'], $p['0'], $p['2'])) { $out['1x2'] = ['home' => $p['1'], 'draw' => $p['0'], 'away' => $p['2']]; $out['odds'] = []; foreach ($os as $o) $out['odds'][['1' => 'home', '0' => 'draw', '2' => 'away'][$o['n']] ?? 'x'] = $o['o']; unset($out['odds']['x']); }
        if ($m['st'] === 101 && $m['sov'] === '2.5' && isset($p['Üst'])) $out['over25'] = $p['Üst'];
        if ($m['st'] === 89 && isset($p['Var'])) $out['btts'] = $p['Var'];
    }
    if(!isset($out['1x2']) && isset($ev['floorPrices'])){
        $raw=$ev['floorPrices'];
        $sum=array_sum(array_map(fn($x)=>1/$x,$raw));
        $out['floorPrices']=$raw;
        $out['fitOdds']=array_map(fn($x)=>$sum*$x,$raw);
        $out['1x2']=array_map(fn($x)=>1/$x,$out['fitOdds']);
    }
    return $out ?: null;
}

function iq_poisson(float $l, int $k): float { $f = 1.0; for ($i = 2; $i <= $k; $i++) $f *= $i; return exp(-$l) * pow($l, $k) / $f; }
function iq_grid(float $lh, float $la, float $rho = -0.08): array {
    $g = []; $s = 0.0;
    for ($h = 0; $h <= 10; $h++) for ($a = 0; $a <= 10; $a++) {
        $tau = $h === 0 && $a === 0 ? 1 - $lh * $la * $rho : ($h === 0 && $a === 1 ? 1 + $lh * $rho : ($h === 1 && $a === 0 ? 1 + $la * $rho : ($h === 1 && $a === 1 ? 1 - $rho : 1)));
        $g[$h][$a] = max(0, iq_poisson($lh, $h) * iq_poisson($la, $a) * $tau); $s += $g[$h][$a];
    }
    foreach ($g as $h => $row) foreach ($row as $a => $v) $g[$h][$a] = $v / $s;
    return $g;
}
function iq_probs(float $lh, float $la): array {
    $g = iq_grid($lh, $la); $p = ['home' => 0, 'draw' => 0, 'away' => 0, 'over25' => 0, 'btts' => 0];
    foreach ($g as $h => $row) foreach ($row as $a => $v) { $p[$h > $a ? 'home' : ($h === $a ? 'draw' : 'away')] += $v; if ($h + $a > 2) $p['over25'] += $v; if ($h > 0 && $a > 0) $p['btts'] += $v; }
    return $p;
}
/* Expected goals that reproduce the market (1X2 + over 2.5 + BTTS) best: small grid search, then refinement. */
function iq_market_lambdas(array $mk): ?array {
    if (!isset($mk['1x2'])) return null;
    $best = null;
    $loss = function ($lh, $la) use ($mk) {
        $p = iq_probs($lh, $la);
        $e = ($p['home'] - $mk['1x2']['home']) ** 2 + ($p['draw'] - $mk['1x2']['draw']) ** 2 + ($p['away'] - $mk['1x2']['away']) ** 2;
        if (isset($mk['over25'])) $e += 0.6 * ($p['over25'] - $mk['over25']) ** 2;
        if (isset($mk['btts'])) $e += 0.4 * ($p['btts'] - $mk['btts']) ** 2;
        return $e;
    };
    for ($lh = 0.3; $lh <= 3.6; $lh += 0.15) for ($la = 0.2; $la <= 3.2; $la += 0.15) { $e = $loss($lh, $la); if (!$best || $e < $best[2]) $best = [$lh, $la, $e]; }
    $step = 0.06;
    for ($k = 0; $k < 3; $k++, $step /= 2) foreach ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [$dx, $dy]) for ($j = 0; $j < 6; $j++) {
        $lh = max(0.2, $best[0] + $dx * $step); $la = max(0.15, $best[1] + $dy * $step); $e = $loss($lh, $la);
        if ($e < $best[2]) $best = [$lh, $la, $e]; else break;
    }
    return ['home' => iq_r($best[0]), 'away' => iq_r($best[1])];
}

/*
 * The statistics model. Base: attack x defence against the league average, from the venue tables (home side at home,
 * away side away), shrunk to the overall table and to recent form by sample size. Then bounded multipliers, each
 * recorded with its reason: form & morale, motivation (table situation), XI strength (probable lineup vs best
 * eleven), head-to-head bogey effect. Market lambdas are reported next to it; the clients blend 65 % price / 35 %
 * model as before.
 */
function iq_model(array $T): array {
    $avg = $T['league']['goalsPerTeamGame'] ?? null; $avg = $avg && $avg > 0.4 ? (float)$avg : 1.35;
    $rate = function (?array $venue, ?array $all, array $form, string $k, float $scale) use ($avg) {
        $parts = []; $w = 0;
        if ($venue && $venue['played'] >= 2) { $x = $venue['played'] / ($venue['played'] + 4); $parts[] = [$x * 1.0, ($k === 'for' ? $venue['gfPerGame'] : $venue['gaPerGame']) / $avg]; }
        if ($all && $all['played'] >= 2) { $x = $all['played'] / ($all['played'] + 4); $parts[] = [$x * 0.8, ($k === 'for' ? $all['gfPerGame'] : $all['gaPerGame']) / $avg]; }
        if (($form['n'] ?? 0) >= 3) { $parts[] = [0.6 * $scale * $form['n'] / ($form['n'] + 5), ($k === 'for' ? $form['gf'] : $form['ga']) / $avg]; }
        // Venue, season and recent records overlap. Shrink sparse samples towards the league.
        $games=max((int)($all['played']??0),(int)($form['n']??0));
        $parts[] = [0.35+5/($games+4), 1.0];
        $s = 0; foreach ($parts as [$x, $v]) { $s += $x * $v; $w += $x; }
        return iq_clip($s / $w, 0.35, 2.6);
    };
    $H = $T['home']; $A = $T['away'];
    $formH = $H['notebook']['modelForm'] ?? $H['form']; $formA = $A['notebook']['modelForm'] ?? $A['form'];
    $scaleH = $H['notebook']['formWeight'] ?? 1.0; $scaleA = $A['notebook']['formWeight'] ?? 1.0;
    $attH = $rate($H['tableVenue'], $H['table'], $formH, 'for', $scaleH); $defH = $rate($H['tableVenue'], $H['table'], $formH, 'against', $scaleH);
    $attA = $rate($A['tableVenue'], $A['table'], $formA, 'for', $scaleA); $defA = $rate($A['tableVenue'], $A['table'], $formA, 'against', $scaleA);
    $venueEdge = ($H['tableVenue'] || $A['tableVenue']) ? 1.0 : 1.08; // venue tables already carry home advantage
    $lh = $avg * $attH * $defA * $venueEdge; $la = $avg * $attA * $defH / $venueEdge;
    $factors = [];
    $mul = function (string $key, float $fh, float $fa, array $why) use (&$lh, &$la, &$factors) {
        $fh = iq_clip($fh, 0.85, 1.15); $fa = iq_clip($fa, 0.85, 1.15);
        if (abs($fh - 1) < 0.004 && abs($fa - 1) < 0.004) return;
        $lh *= $fh; $la *= $fa; $factors[] = ['key' => $key, 'home' => iq_r($fh), 'away' => iq_r($fa)] + $why;
    };
    // Form & morale: points per game (recency weighted) and the current run.
    $morale = function ($f) { if (($f['n'] ?? 0) < 3) return 0.0; $m = ($f['ppg'] - 1.4) / 1.6; $s = $f['streak']; if ($s['len'] >= 3) $m += ($s['type'] === 'W' ? 0.15 : ($s['type'] === 'L' ? -0.15 : 0)); return iq_clip($m, -1, 1); };
    $mH = $scaleH * $morale($formH); $mA = $scaleA * $morale($formA);
    $mul('form', exp(0.06 * $mH - 0.03 * $mA), exp(0.06 * $mA - 0.03 * $mH), ['moraleHome' => iq_r($mH), 'moraleAway' => iq_r($mA)]);
    // Rank, points and goal difference describe the same table. Use one signal
    // and compare it with the strength gap already built into the goal rates.
    $th=$H['table']??[];$ta=$A['table']??[];
    $size=(int)($th['teams']??0);
    $games=min((int)($th['played']??0),(int)($ta['played']??0));
    $progress=0.;
    if ($size>=6 && $size===($ta['teams']??0) && $games>=3 &&
        isset($th['rank'],$ta['rank'],$th['ppg'],$ta['ppg']) &&
        min($th['rank'],$ta['rank'])>=1 && max($th['rank'],$ta['rank'])<=$size) {
        $progress=min(1,$games/($size===36?8:2*($size-1)));
        $rank=($ta['rank']-$th['rank'])/($size-1);
        $points=iq_clip(($th['ppg']-$ta['ppg'])/1.6,-1,1);
        $gd=static fn($r)=>(($r['gf']??0)-($r['ga']??0))/max(1,$r['played']);
        $diff=iq_clip(($gd($th)-$gd($ta))/2.8,-1,1);
        $strength=.38*$rank+.42*$points+.20*$diff;
        $trust=$games/($games+7)*($size===36?.55:1);
        $adjust=iq_clip($trust*(.37*$strength-.12*log($lh/$la)),-.13,.13);
        $mul('standings',exp($adjust),exp(-$adjust),['rankGap'=>$ta['rank']-$th['rank'],
            'pointsPerGameGap'=>iq_r($th['ppg']-$ta['ppg']),'sample'=>$games,'progress'=>iq_r($progress)]);
    }
    // Reduce the influence of the relegation/title zone well before the run-in.
    $vH = $H['table']['motivation'] ?? null; $vA = $A['table']['motivation'] ?? null;
    $stakes=.05*$progress**2;
    if ($vH !== null && $vA !== null) $mul('motivation', exp($stakes * ($vH - $vA)), exp($stakes * ($vA - $vH)), ['motivationHome' => $vH, 'motivationAway' => $vA]);
    // XI strength (probable/announced lineup vs the squad's best eleven by season output).
    $xH = $H['squad']['xi']['strength'] ?? null; $xA = $A['squad']['xi']['strength'] ?? null;
    if ($xH !== null || $xA !== null) { $xH ??= 1.0; $xA ??= 1.0; $mul('lineup', pow(max(0.75, $xH), 0.3) * pow(max(0.75, $xA), -0.08), pow(max(0.75, $xA), 0.3) * pow(max(0.75, $xH), -0.08), ['xiHome' => $xH, 'xiAway' => $xA]); }
    // Head-to-head bogey team.
    $b = $T['h2h']['bogey'] ?? null;
    if ($b) $mul('h2h', $b === 'home' ? 1.05 : 0.96, $b === 'home' ? 0.96 : 1.05, ['bogey' => $b]);
    $lh = iq_clip($lh, 0.25, 3.6); $la = iq_clip($la, 0.2, 3.3);
    return ['lambda' => ['home' => iq_r($lh), 'away' => iq_r($la)], 'leagueGoalsPerTeamGame' => $avg, 'ratings' => ['home' => ['attack' => iq_r($attH), 'defence' => iq_r($defH)], 'away' => ['attack' => iq_r($attA), 'defence' => iq_r($defA)]], 'factors' => $factors];
}

/* How the goals tend to come: first-half share, penalties, set pieces (corners), late goals; the scorer candidates. */
function iq_style(array $T, array $facts): array {
    $out = [];
    foreach (['home', 'away'] as $s) {
        $f = $T[$s]['form']; $o = $T[$s === 'home' ? 'away' : 'home']['form'];
        $share = $f['firstHalfShareFor'] ?? null; $oppShare = $o['firstHalfShareAgainst'] ?? null;
        $n = (int)($f['halfSample'] ?? 0);
        $fh = 0.44; if ($share !== null) $fh = ($share * $n + 0.44 * 6) / ($n + 6); if ($oppShare !== null) $fh = 0.7 * $fh + 0.3 * $oppShare;
        $pen = null;
        foreach ($facts as $x) if (str_contains($x['id'], 'Penalty') && preg_match('/' . preg_quote(mb_substr($T[$s]['name'], 0, 6), '/') . '/iu', $x['text']) && preg_match('/(\d{1,3})\s*%|%\s*(\d{1,3})/u', $x['text'], $m)) $pen = ((int)($m[1] ?: $m[2])) / 100;
        $corners = $T[$s]['cards']['cornersFor'] ?? null;
        $out[$s] = ['firstHalfShare' => iq_r(iq_clip($fh, 0.25, 0.65)), 'penaltyRate' => $pen,
            'setPieceWeight' => $corners !== null ? iq_r(iq_clip(0.12 + ($corners - 4.5) * 0.025, 0.06, 0.26)) : 0.14,
            'scorers' => array_map(fn($p) => ['name' => $p['name'], 'weight' => $p['goals']], $T[$s]['squad']['topScorers'] ?? [])];
    }
    return $out;
}

/* Two-language readable facts (numbers only; iddaa's own Turkish facts are kept separately). */
function iq_facts(array $T): array {
    $out = [];
    foreach (['home', 'away'] as $s) {
        $t = $T[$s]; $n = $t['name']; $f = $t['form'];
        if (($f['n'] ?? 0) >= 5) {
            $out[] = ['kind' => 'form', 'side' => $s, 'tr' => $n . ' son 5 maçta ' . $f['last5Points'] . ' puan (' . strtr($f['last5'], ['W' => 'G', 'D' => 'B', 'L' => 'M']) . ')', 'en' => $n . ': ' . $f['last5Points'] . ' points from the last 5 (' . $f['last5'] . ')'];
            if ($f['streak']['len'] >= 3) $out[] = ['kind' => 'streak', 'side' => $s,
                'tr' => $n . ' üst üste ' . $f['streak']['len'] . ' maçtır ' . ['W' => 'kazanıyor', 'D' => 'berabere kalıyor', 'L' => 'kaybediyor'][$f['streak']['type']],
                'en' => $n . ' has ' . ['W' => 'won', 'D' => 'drawn', 'L' => 'lost'][$f['streak']['type']] . ' ' . $f['streak']['len'] . ' in a row'];
        }
        foreach ($t['notebook']['competitions'] ?? [] as $book) {
            if (!$book['name'] || $book['kind'] === 'friendly') continue;
            $f = $book['form'];
            $formTR = strtr($f['last5'], ['W' => 'G', 'D' => 'B', 'L' => 'M']);
            $sample = $book['key'] === $t['notebook']['target'] ? ['bu turnuva', 'this competition'] : ['diğer organizasyon', 'other competition'];
            $out[] = ['kind' => 'competitionForm', 'side' => $s,
                'tr' => "$n · {$book['name']} ({$sample[0]}) · {$f['n']} maç · $formTR · maç başı {$f['gf']} gol, {$f['ga']} yenilen",
                'en' => "$n · {$book['name']} ({$sample[1]}) · {$f['n']} matches · {$f['last5']} · {$f['gf']} scored, {$f['ga']} conceded per game"];
        }
        if ($t['table']) { $tb = $t['table'];
            $out[] = ['kind' => 'table', 'side' => $s, 'tr' => $n . ' ligde ' . $tb['rank'] . '. sırada, ' . $tb['points'] . ' puan (' . $tb['played'] . ' maç)' . ($tb['zone'] !== '' ? ' · ' . $tb['zone'] : ''),
                'en' => $n . ' sit ' . $tb['rank'] . iq_ord($tb['rank']) . ' with ' . $tb['points'] . ' points (' . $tb['played'] . ' played)'];
        }
        if ($t['tableVenue'] && $t['tableVenue']['played'] >= 3) { $v = $t['tableVenue']; $where = $s === 'home' ? ['iç sahada', 'at home'] : ['deplasmanda', 'away'];
            $out[] = ['kind' => 'venue', 'side' => $s, 'tr' => $n . ' ' . $where[0] . ' maç başı ' . number_format($v['gfPerGame'], 1) . ' attı, ' . number_format($v['gaPerGame'], 1) . ' yedi',
                'en' => $n . ' ' . $where[1] . ': ' . number_format($v['gfPerGame'], 1) . ' scored, ' . number_format($v['gaPerGame'], 1) . ' conceded per game'];
        }
        $ts = $t['squad']['topScorers'][0] ?? null;
        if ($ts && $ts['goals'] >= 3) $out[] = ['kind' => 'scorer', 'side' => $s, 'tr' => $ts['name'] . ' bu sezon ' . $ts['goals'] . ' gol, ' . $ts['assists'] . ' asist (' . $ts['apps'] . ' maç)', 'en' => $ts['name'] . ': ' . $ts['goals'] . ' goals, ' . $ts['assists'] . ($ts['assists'] === 1 ? ' assist' : ' assists') . ' this season (' . $ts['apps'] . ' apps)'];
        foreach ($t['squad']['xi']['missingKey'] ?? [] as $p) $out[] = ['kind' => 'absent', 'side' => $s, 'tr' => $p['name'] . ' muhtemel 11\'de yok (' . $p['goals'] . ' gol, ' . $p['assists'] . ' asist)', 'en' => $p['name'] . ' is not in the probable XI (' . $p['goals'] . 'G ' . $p['assists'] . 'A)'];
    }
    $h = $T['h2h'];
    if ($h['matches'] >= 3) $out[] = ['kind' => 'h2h', 'side' => null, 'tr' => 'Son ' . $h['matches'] . ' karşılaşmada maç başı ' . number_format((float)$h['goalsPerGame'], 1) . ' gol', 'en' => 'Last ' . $h['matches'] . ' meetings: ' . number_format((float)$h['goalsPerGame'], 1) . ' goals per game'];
    if ($h['bogey']) { $who = $T[$h['bogey'] === 'home' ? 'home' : 'away']['name']; $vs = $T[$h['bogey'] === 'home' ? 'away' : 'home']['name'];
        $out[] = ['kind' => 'bogey', 'side' => $h['bogey'], 'tr' => $who . ', ' . $vs . ' karşısında formunun üstünde sonuç alıyor (ters takım)', 'en' => $who . ' outperform their form against ' . $vs . ' (bogey side)']; }
    return $out;
}
function iq_ord(int $n): string { return in_array($n % 100, [11, 12, 13], true) ? 'th' : (['th', 'st', 'nd', 'rd'][$n % 10] ?? 'th'); }

/* Assemble the full insight for one iddaa event from compacted payloads (pure: used by the API and by tests). */
function iq_build(int $id, array $P, ?array $event = null, ?int $now = null): ?array {
    $rh = $P['recentHome'] ?? null; $ra = $P['recentAway'] ?? null; $t = $P['table'] ?? null; $c = $P['card'] ?? null;
    $hn = trim((string)($rh['home'] ?? $ra['home'] ?? $event['hn'] ?? '')); $an = trim((string)($rh['away'] ?? $ra['away'] ?? $event['an'] ?? ''));
    $missing = [];
    $T = ['league' => ['name' => (string)($t['league'] ?? $c['league'] ?? ''), 'season' => (string)($t['season'] ?? ''), 'goalsPerTeamGame' => $t['goalsPerTeamGame'] ?? null, 'logo' => (string)($c['logo'] ?? ''), 'teams' => $t ? count($t['rows']) : 0]];
    $kickoff = (int)($event['d'] ?? 0);
    $cutoff = $kickoff > 0 ? min($now ?? time(), $kickoff) : ($now ?? time());
    $fixturesLeague = $T['league']['name'] ?: (string)($P['competitionName'] ?? '');
    $europe = in_array(iq_competition_key($fixturesLeague), ['ucl', 'uel', 'uecl'], true);
    $verified = [
        'home' => $europe ? iq_verified_history($hn, $cutoff) : [],
        'away' => $europe ? iq_verified_history($an, $cutoff) : [],
    ];
    if (!$rh && !$ra && !$t && !$verified['home'] && !$verified['away']) return null;
    if (!$T['league']['name'] && ($verified['home'] || $verified['away'])) $T['league']['name'] = $fixturesLeague;
    foreach (['home' => [$hn, $rh, 'shi', 'tableHome'], 'away' => [$an, $ra, 'sai', 'tableAway']] as $s => [$name, $rec, $key, $venueKey]) {
        $results = $rec ? iq_results($rec, $name) : [];
        $results = array_values(array_filter($results, fn($r) => $r['t'] > 0 && $r['t'] < $cutoff));
        $current = $P[$s === 'home' ? 'currentHome' : 'currentAway'] ?? null;
        $same = $current ? iq_results($current, $name) : [];
        $notebook = iq_team_notebook($results, $same, $T['league']['name'], $cutoff, $verified[$s]);
        $tid = (string)($c[$key] ?? '');
        $table = iq_table($t, iq_row($t, $tid, $name));
        $venue = iq_table($P[$venueKey] ?? null, iq_row($P[$venueKey] ?? null, $tid, $name));
        $T[$s] = ['name' => $name, 'logo' => $rec['logos'][$s] ?? $current['logos'][$s] ?? '', 'teamId' => $tid ?: null, 'notebook' => $notebook['target'] !== '' && $notebook['competitions'] ? $notebook : null, 'form' => iq_form($results), 'recent' => array_slice($results, 0, 10), 'table' => $table, 'tableVenue' => $venue,
            'cards' => iq_cards($P['corners'][$s] ?? null), 'squad' => iq_squad($P['players'][$s] ?? null, $P['lineup'][$s] ?? null)];
        if (!$results) $missing[] = $s . '.recent'; if (!$table) $missing[] = $s . '.table'; if (!$T[$s]['squad']['available']) $missing[] = $s . '.players';
    }
    // Expected head-to-head share from the two sides' points per game (table, else form).
    $ppg = fn($x) => $x['table']['ppg'] ?? ($x['form']['ppg'] ?? null);
    $ph = $ppg($T['home']); $pa = $ppg($T['away']);
    $T['h2h'] = iq_h2h($P['h2h'] ?? null, $hn, ['share' => $ph !== null && $pa !== null && $ph + $pa > 0 ? iq_clip(0.5 + 0.35 * ($ph - $pa) / max(1, $ph + $pa) * 2 + 0.05, 0.1, 0.9) : null]);
    $facts = $P['insights']['facts'] ?? [];
    $model = iq_model($T);
    $market = iq_market($event);
    $marketLambda = $market ? iq_market_lambdas($market) : null;
    if (!$market) $missing[] = 'market';
    $lineup = $P['lineup'] ?? null;
    $eventPlayers = [];
    foreach (['home', 'away'] as $side) {
        $starters = array_values(array_filter($lineup[$side]['p'] ?? [], fn($p) => !empty($p['n'])));
        $squad = array_values(array_filter($P['players'][$side]['p'] ?? [], fn($p) => !empty($p['n']) && ($p['mp'] ?? 0) > 0));
        usort($squad, fn($a, $b) => $b['mp'] <=> $a['mp']);
        $eventPlayers[$side] = $starters ?: array_map(fn($p) => ['n' => $p['n'], 'pos' => $p['pos'], 'j' => $p['j']], array_slice($squad, 0, 11));
    }
    return ['version' => IQ_VERSION, 'eventId' => $id, 'kickoff' => $kickoff ?: null, 'source' => 'iddaa', 'league' => $T['league'],
        'home' => $T['home'], 'away' => $T['away'], 'h2h' => $T['h2h'],
        'lineup' => $lineup ? ['probable' => $lineup['probable'] ?? null, 'home' => $lineup['home']['formation'] ?? '', 'away' => $lineup['away']['formation'] ?? ''] : null,
        'eventPlayers' => $eventPlayers,
        'model' => $model + ['competitionForm' => (bool)($T['home']['notebook'] || $T['away']['notebook'])], 'market' => $market ? ['probabilities' => $market, 'lambda' => $marketLambda] : null,
        'style' => iq_style($T, $facts), 'facts' => iq_facts($T), 'iddaaFacts' => array_slice($facts, 0, 14), 'missing' => $missing];
}

/* Network entry: insights of several iddaa events (cached 6 h, odds 5 min). */
function iq_insights(array $cfg, array $ids, DateTimeImmutable $now, ?callable $fetcher = null, bool $withOdds = false, array $competitions = []): array {
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids), fn($i) => $i > 0)));
    if (!$ids || count($ids) > IDD_MAX_IDS) throw new InvalidArgumentException('Invalid ids');
    $paths = []; foreach ($ids as $id) foreach (iq_paths($id) as $p) $paths[] = $p;
    $got = idd_get_many($paths, $cfg, $now, IQ_TTL, 'iq_compact', $fetcher);
    $ev = $withOdds ? idd_get_many(array_map(fn($i) => 'event/' . $i, $ids), $cfg, $now, 300, 'iq_event_compact', $fetcher) : [];
    $out = [];
    $leagueMeta = null;
    foreach ($ids as $id) {
        $P = []; foreach (iq_paths($id) as $k => $p) $P[$k] = $got[$p]['data'] ?? null;
        $event = $ev['event/' . $id]['data'] ?? null;
        $P['competitionName'] = $competitions[$id] ?? '';
        if (!$P['competitionName'] && empty($P['table']['league']) && empty($P['card']['league']) && !empty($event['ci'])) {
            $leagueMeta ??= idd_meta($cfg, $now, $fetcher)[0];
            $P['competitionName'] = $leagueMeta[$event['ci']]['n'] ?? '';
        }
        $x = iq_build($id, $P, $event, $now->getTimestamp());
        if ($x) $out[(string)$id] = $x;
    }
    if (!$fetcher && function_exists('dc_logos')) {
        try { dc_logos($cfg,$out); } catch(Throwable $e){ error_log('Logo queue: '.$e->getMessage()); }
    }
    return $out;
}

/* Smaller copy kept inside a published forecast (no long lists). */
function iq_trim(array $x): array {
    foreach (['home', 'away'] as $s) { $x[$s]['recent'] = array_slice($x[$s]['recent'] ?? [], 0, 6); }
    $x['iddaaFacts'] = array_slice($x['iddaaFacts'] ?? [], 0, 8);
    return $x;
}
function iq_enabled(array $cfg): bool { return ($cfg['analysis_source'] ?? 'iddaa') === 'iddaa'; }

/*
 * 11v11 weekly/daily forecasts: the fixture's iddaa event is found (same kick-off ±10 min, both clubs), its insight
 * is attached as 'iddaaInsight', iddaa's 1X2 price becomes the market input and the readable evidence goes to
 * analysis['iddaa']. Returns [match, ok]. When iddaa has no event or no data the match is returned unchanged and the
 * caller keeps the legacy (ESPN/misli/BSD) evidence path.
 */
function pp_iq_enrich(array $m, array $cfg, DateTimeImmutable $now, ?callable $fetcher = null): array {
    if (!iq_enabled($cfg)) return [$m, false];
    $kick = strtotime((string)($m['kickoff'] ?? ''));
    if (!$kick || $kick <= $now->getTimestamp()) return [$m, false];
    try {
        $id = idl_event($m, $cfg, $now, $fetcher);
        if (!$id) { $m['analysis']['iddaaStatus'] = 'no-event'; return [$m, false]; }
        $x = iq_insights($cfg, [$id], $now, $fetcher, true, [$id => $m['competition'] ?? ''])[(string)$id] ?? null;
        if (!$x || !idl_same_meeting((string)$x['home']['name'], (string)$x['away']['name'], (string)($m['home']['name'] ?? ''), (string)($m['away']['name'] ?? ''))) { $m['analysis']['iddaaStatus'] = 'no-data'; return [$m, false]; }
    } catch (Throwable $e) { $m['analysis']['iddaaStatus'] = 'unavailable'; return [$m, false]; }
    $m['iddaaInsight'] = iq_trim($x);
    $odds = $x['market']['probabilities']['odds'] ?? null;
    if(($m['competitionId']??'')==='tr.cup' && isset($x['market']['probabilities']['fitOdds'])){
        $odds=$x['market']['probabilities']['fitOdds'];
        $m['authorizedInputs']['floorPrices']=$x['market']['probabilities']['floorPrices'];
    }
    if (is_array($odds) && function_exists('pp_market_valid') && pp_market_valid($odds)) {
        $m['authorizedInputs']['marketOdds'] = array_map('floatval', $odds);
        $m['analysis']['market'] = ['provider' => 'iddaa', 'overround' => round(array_sum(array_map(fn($v) => 1 / $v, $odds)) - 1, 5), 'capturedAt' => $now->format(DATE_ATOM)];
        $m['analysis']['coverage']['marketOdds'] = true;
    } else unset($m['authorizedInputs']['marketOdds']);
    unset($m['authorizedInputs']['contextFactors']); // form, motivation and lineup are inside the iddaa model already
    $m['analysis']['iddaa'] = ['eventId' => $id, 'facts' => $x['facts'], 'iddaaFacts' => array_slice($x['iddaaFacts'], 0, 8), 'factors' => $x['model']['factors'],
        'notebooks' => ['home' => $x['home']['notebook'], 'away' => $x['away']['notebook']],
        'lambda' => $x['model']['lambda'], 'marketLambda' => $x['market']['lambda'] ?? null, 'missing' => $x['missing'], 'lineup' => $x['lineup'],
        'tables' => ['home' => $x['home']['table'], 'away' => $x['away']['table']], 'h2h' => array_diff_key($x['h2h'], ['list' => 1]),
        'scorers' => ['home' => array_slice($x['home']['squad']['topScorers'] ?? [], 0, 3), 'away' => array_slice($x['away']['squad']['topScorers'] ?? [], 0, 3)],
        'cards' => ['home' => $x['home']['cards'], 'away' => $x['away']['cards']], 'style' => $x['style'],
        /* How swingy each side's scoring is (spread of its recent goals): the 100-run simulation uses it as that team's luck. */
        'volatility' => array_map(function ($t) { $g = array_map(fn($r) => $r['gf'], array_slice($t['recent'], 0, 10)); $n = count($g); if ($n < 4) return null; $mu = array_sum($g) / $n; $sd = sqrt(array_sum(array_map(fn($v) => ($v - $mu) ** 2, $g)) / $n); return iq_r(iq_clip(0.1 + 0.12 * $sd / max(0.6, $mu), 0.1, 0.3)); }, ['home' => $x['home'], 'away' => $x['away']])];
    if(($m['competitionId']??'')==='tr.cup')$m['analysis']['cupStandings']=dc_tr_standings($m,$cfg,$now,$fetcher);
    $m['analysis']['iddaaStatus'] = 'used';
    $m['analysis']['sources'] = [['name' => 'iddaa.com istatistik (statisticsv2) + bülten oranları', 'url' => 'https://www.iddaa.com/', 'asOf' => $now->format(DATE_ATOM)]];
    foreach (['goalForm', 'recentForm', 'homeAway', 'opponentStrength', 'standings'] as $k) $m['analysis']['coverage'][$k] = true;
    $m['analysis']['coverage']['h2h'] = $x['h2h']['matches'] > 0;
    return [$m, true];
}

/*
 * Shared forecast evidence step (daily feed and weekly matches). iddaa first: the legacy evidence is computed with
 * every network provider switched off (completed-history context only), then the iddaa insight replaces the market,
 * the context factors and the readable evidence. Only when iddaa cannot serve the fixture does the old full path
 * (ESPN summary + misli/Mackolik/Nesine history) run, exactly as before. $netBudget limits fresh iddaa downloads per
 * request (web requests: 1); beyond it only cached iddaa data is used.
 */
function pp_iq_pipeline(array $m, array $history, array $acfg, DateTimeImmutable $now, ?callable $fetcher = null, int $netBudget = PHP_INT_MAX, bool $iddaaOnly = false): array {
    static $used = 0;
    if (iq_enabled($acfg)) {
        $quiet = $acfg; $quiet['analysis_enabled'] = false; $quiet['analysis_network_enabled'] = false;
        try { $q = pp_analysis_enrich($m, $history, $quiet, $now); $q = pp_passing_enrich($q, $history, $acfg, $now); $q = pp_analysis_v44($q, $now); } catch (Throwable $e) { $q = $m; }
        $f = $fetcher;
        if ($fetcher === null && $used >= $netBudget) $f = function () { throw new RuntimeException('iddaa cache only'); };
        if ($fetcher === null) $used++;
        [$r, $ok] = pp_iq_enrich($q, $acfg, $now, $f);
        if ($ok) return [$r, true];
        // V328: full iddaa mode — ESPN/BSD/misli analysis providers are never called; the forecast uses the local ratings only.
        if ($iddaaOnly) return [$m, false];
        if (!in_array($q['competitionId'] ?? null, ['ucl', 'uel', 'uecl'], true)) return [$q, false];
        $competition = (string)($q['competition'] ?? 'UEFA Champions League');
        $cutoff = $now->getTimestamp();
        foreach (['home', 'away'] as $side) {
            $fallback = iq_verified_history((string)($q[$side]['name'] ?? ''), $cutoff);
            if ($fallback) $q['analysis']['teamNotebooks'][$side] = iq_team_notebook([], [], $competition, $cutoff, $fallback);
        }
        return [$q, false];
    }
    if ($iddaaOnly) return [$m, false];
    $m = pp_analysis_enrich($m, $history, $acfg, $now); $m = pp_passing_enrich($m, $history, $acfg, $now); $m = pp_analysis_v44($m, $now);
    return [$m, false];
}

/* V326/V327: a published, unplayed forecast made without a price, or made before the iddaa insight, is retried (at most every 2 h, until 1 h before kick-off)
 * so that it is rebuilt once iddaa lists the match or opens its prices. Played, protected or published-video
 * forecasts are never touched. */
function pp_iq_market_retry(array $p, array $m, DateTimeImmutable $now): bool {
    if(!empty($p['officialLocked']))return false;
    if (!empty($m['result']) || !empty($p['result']) || !empty($p['weeklyPublished']) || pp_forecast_protected($p)) return false;
    // V327: a forecast built before the iddaa insight (legacy ESPN/BSD/misli analysis) is rebuilt from the same iddaa data
    // the prediction studio reads; an iddaa forecast is final once it carries iddaa's price.
    // V329: an iddaa forecast with a price is re-checked too (same 2 h rhythm); it is rebuilt only when the news moved (pp_iq_news_changed).
    $kick = strtotime((string)($m['kickoff'] ?? $p['kickoff'] ?? '')); if (!$kick || $kick - $now->getTimestamp() < 3600) return false;
    $last = strtotime((string)($p['marketCheckedAt'] ?? '')); if ($last && $now->getTimestamp() - $last < 7200) return false;
    return true;
}

/* V329: team news. What a rebuilt iddaa forecast is compared with: the XI strength of both sides (injuries, suspensions,
 * rotation), the key players missing from the probable/announced XI and iddaa's 1X2 price. A forecast is rebuilt only when
 * one of them moved (e.g. a starter got injured at the weekend and iddaa's XI and price changed), never on every check. */
function pp_iq_news(array $em): ?array {
    $x = $em['iddaaInsight'] ?? null; if (!is_array($x)) return null;
    $side = fn($t) => ['xi' => $t['squad']['xi']['strength'] ?? null, 'missing' => array_values(array_map(fn($r) => (string)$r['name'], $t['squad']['xi']['missingKey'] ?? []))];
    $odds = $em['authorizedInputs']['marketOdds'] ?? null;
    return ['home' => $side($x['home'] ?? []), 'away' => $side($x['away'] ?? []), 'odds' => is_array($odds) ? array_map('floatval', $odds) : null];
}
function pp_iq_news_changed(?array $old, ?array $new): bool {
    if (!$new) return false; if (!$old) return false;
    foreach (['home', 'away'] as $s) {
        $a = $old[$s] ?? []; $b = $new[$s] ?? [];
        $ma = $a['missing'] ?? []; $mb = $b['missing'] ?? []; sort($ma); sort($mb); if ($ma !== $mb) return true;
        if (isset($a['xi'], $b['xi']) && abs((float)$a['xi'] - (float)$b['xi']) >= 0.04) return true;
        if (($a['xi'] === null) !== ($b['xi'] === null)) return true;
    }
    $oa = $old['odds'] ?? null; $ob = $new['odds'] ?? null;
    if (is_array($oa) && is_array($ob)) {
        $imp = function ($o) { $t = 0; foreach (['home', 'draw', 'away'] as $k) $t += 1 / max(1.01, (float)($o[$k] ?? 99)); return array_map(fn($k) => (1 / max(1.01, (float)($o[$k] ?? 99))) / $t, ['home', 'draw', 'away']); };
        foreach (array_map(null, $imp($oa), $imp($ob)) as [$u, $v]) if (abs($u - $v) >= 0.04) return true;
    } elseif (is_array($oa) !== is_array($ob)) return true;
    return false;
}

/* V327: one score per fixture. The prediction studio and the coupon read the 11v11 forecast already published for
 * the same fixture (same two teams, kick-off within ±36 h): its published score, expected goals and 1X2. */
function iq_published_forecast(array $cfg, string $home, string $away, int $kick): ?array {
    static $preds = [];
    $dir = rtrim((string)$cfg['storage_dir'], '/');
    $preds[$dir] ??= pp_read($dir . '/state.json')['predictions'] ?? [];
    if (!$kick || $home === '' || $away === '') return null;
    $hit = null;
    foreach ($preds[$dir] as $id => $p) {
        $t = strtotime((string)($p['kickoff'] ?? ($p['date'] ?? '') . 'T12:00:00Z')) ?: 0;
        if (!$t || abs($t - $kick) > 129600) continue;
        if (!idl_team_same((string)($p['home']['name'] ?? ''), $home) || !idl_team_same((string)($p['away']['name'] ?? ''), $away)) continue;
        if ($hit) return null; // ambiguous
        $hit = [$id, $p];
    }
    if (!$hit) return null;
    [$id, $p] = $hit; $s = $p['publishedScore'] ?? $p['mostLikelyScore'] ?? null;
    if (!is_array($s) || !isset($s['home'], $s['away'], $p['expectedGoals']['home'], $p['expectedGoals']['away'])) return null;
    return ['id' => (string)$id, 'score' => ['home' => (int)$s['home'], 'away' => (int)$s['away']],
        'expectedGoals' => ['home' => (float)$p['expectedGoals']['home'], 'away' => (float)$p['expectedGoals']['away']],
        'probabilities' => $p['probabilities'] ?? null, 'modelVersion' => $p['quality']['modelVersion'] ?? null,
        'calibration' => empty($p['forecastReview']['version']) ? null : ['home'=>$p['expectedGoals']['home']/$p['forecastReview']['base']['home'], 'away'=>$p['expectedGoals']['away']/$p['forecastReview']['base']['away']]];
}
/** Resolve to the fixture visible in 11v11, where provider duplicates have already been reconciled. */
function iq_shared_event_fixture(array $state, array $event, string $competition): ?array {
    $listed = [];
    foreach ($state['matches'] ?? [] as $fixture) {
        if (in_array($fixture['source']['name']??'', ['ESPN','TFF','BSD','iddaa'], true)) $listed[] = $fixture;
    }
    foreach ([$listed,array_values($state['predictions']??[])] as $pool) {
        $hits = [];
        foreach ($pool as $fixture) {
            if (($fixture['competitionId']??null)!==$competition || pp_big_cancelled($fixture)) continue;
            $kickoff = strtotime($fixture['kickoff']??'');
            if (!$kickoff || abs($kickoff-(int)$event['d'])>7200) continue;
            if (!idl_team_same($fixture['home']['name'],$event['hn']) || !idl_team_same($fixture['away']['name'],$event['an'])) continue;
            $hits[$fixture['id']] = $fixture;
        }
        if (count($hits)===1) return reset($hits);
        $linked = array_filter($hits, fn($f)=>(string)($f['analysis']['iddaa']['eventId']??'')===(string)$event['i']);
        if (count($linked)===1) return reset($linked);
        if ($hits) return null;
    }
    // V441: no spelling rule knew the opponent. The same kick-off and one shared club still leave a single fixture.
    foreach ([$listed,array_values($state['predictions']??[])] as $pool) {
        $hits = [];
        foreach ($pool as $fixture) {
            if (($fixture['competitionId']??null)!==$competition || pp_big_cancelled($fixture)) continue;
            $kickoff = strtotime($fixture['kickoff']??'');
            if (!$kickoff || abs($kickoff-(int)$event['d'])>900) continue;
            if (idl_same_meeting((string)$fixture['home']['name'],(string)$fixture['away']['name'],(string)$event['hn'],(string)$event['an'])) $hits[$fixture['id']] = $fixture;
        }
        if ($hits) return count($hits)===1?reset($hits):null;
    }
    // A kick-off moved by the organiser on one calendar only: both clubs are certain and they meet once in three days.
    $moved = array_filter($listed, fn($f)=>($f['competitionId']??null)===$competition && !pp_big_cancelled($f)
        && ($kickoff=strtotime($f['kickoff']??'')) && abs($kickoff-(int)$event['d'])<=129600
        && idl_team_same((string)$f['home']['name'],(string)$event['hn']) && idl_team_same((string)$f['away']['name'],(string)$event['an']));
    return count($moved)===1?reset($moved):null;
}

function iq_published_for_events(array $cfg, array $ids, DateTimeImmutable $now, ?array &$fixtures = null): array {
    $p = 'events?st=1&type=0&version=0'; $list = idd_get_many([$p], $cfg, $now, 600, 'idd_compact')[$p] ?? null; $out = [];
    if (!$list) return [];
    [$leagues] = idd_meta($cfg, $now, null);
    $state = pp_live_schedule_recovery(pp_read($cfg['storage_dir'].'/state.json'),$now);
    $want = array_flip(array_map('intval', $ids));
    foreach ($list['data'] ?? [] as $e) {
        $eventId = (int)$e['i'];
        if (!isset($want[$eventId])) continue;
        $label = (string)($leagues[(string)$e['ci']]['n']??'');
        $competition = fr_competition($label) ?? dc_key($label);
        if ($competition) {
            $fixture = iq_shared_event_fixture($state,$e,$competition);
            if (!$fixture) continue;
            $prediction = $state['predictions'][$fixture['id']]??null;
            // V427: an old or priceless forecast is settled first (action=prepare), so the video never shows an outdated score.
            $ready = $prediction && pp_released($prediction,$now) && !se_upgrade_due($prediction,$fixture,$now) && !se_price_due($prediction,$fixture,$now);
            $fixtures[$eventId] = ['id'=>$fixture['id'],'ready'=>(bool)$ready];
            $score = $prediction['publishedScore']??$prediction['mostLikelyScore']??null;
            if ($ready && $score && isset($prediction['expectedGoals'])) {
                $out[$eventId] = ['id'=>$fixture['id'],'score'=>$score,'expectedGoals'=>$prediction['expectedGoals'],
                    'cupStandings'=>$prediction['analysis']['cupStandings']??null,
                    'probabilities'=>$prediction['probabilities']??null,'modelVersion'=>$prediction['quality']['modelVersion']??null];
            }
        } elseif ($f = iq_published_forecast($cfg, (string)$e['hn'], (string)$e['an'], (int)$e['d'])) $out[$eventId] = $f;
    }
    return $out;
}

/* Presentation-only evidence for the single-match studio. The published score and its model are untouched. */
function iq_espn_card_rows(array $doc, string $teamId, int $season, int $cutoff): array {
    $stamp = strtotime((string)($doc['timestamp'] ?? ''));
    if (!$stamp || $stamp > $cutoff || (int)($doc['season']['year'] ?? 0) !== $season
        || (string)($doc['team']['id'] ?? '') !== $teamId) return [];
    $rows = [];
    $fields = ['appearances'=>'apps', 'yellowCards'=>'yellow', 'redCards'=>'red', 'foulsCommitted'=>'fouls'];
    foreach ($doc['athletes'] ?? [] as $athlete) {
        $name = trim((string)($athlete['displayName'] ?? ''));
        if ($name === '') continue;
        $row = ['name'=>$name, 'id'=>(string)($athlete['id'] ?? $name), 'shortName'=>$athlete['shortName'] ?? '', 'jersey'=>$athlete['jersey'] ?? null];
        foreach ($athlete['statistics']['splits']['categories'] ?? [] as $category) {
            foreach ($category['stats'] ?? [] as $stat) {
                $key = $fields[$stat['name'] ?? ''] ?? null;
                if ($key !== null && is_numeric($stat['value'] ?? null) && $stat['value'] >= 0) $row[$key] = (int)$stat['value'];
            }
        }
        if (($row['apps'] ?? 0) > 0) $rows[] = $row;
    }
    return $rows;
}

function iq_studio_observation(array $doc, string $teamId, string $event, int $cutoff): array {
    $header = $doc['header'] ?? [];
    $match = $header['competitions'][0] ?? [];
    $timestamp = strtotime((string)($match['date'] ?? ''));
    if ((string)($header['id'] ?? '') !== $event || !$timestamp || $timestamp + 9000 >= $cutoff
        || $cutoff - $timestamp > 180 * 86400 || ($match['status']['type']['name'] ?? '') !== 'STATUS_FULL_TIME'
        || empty($match['status']['type']['completed']) || ($match['status']['period'] ?? 2) > 2
        || isset($doc['format']['overtime']) || isset($doc['format']['shootout'])) return [];
    $ids = array_unique(array_map(fn($row)=>(string)($row['team']['id'] ?? $row['id'] ?? ''), $match['competitors'] ?? []));
    if (count($ids) !== 2 || !in_array($teamId, $ids, true) || in_array('', $ids, true)) return [];
    $fields = ['possessionPct'=>['possession',10,90], 'totalPasses'=>['passes',100,1200], 'totalShots'=>['shots',0,55],
        'shotsOnTarget'=>['onTarget',0,35], 'wonCorners'=>['corners',0,30], 'offsides'=>['offsides',0,20],
        'yellowCards'=>['yellow',0,15], 'redCards'=>['red',0,5], 'foulsCommitted'=>['fouls',0,55]];
    $result = [];
    foreach ($doc['boxscore']['teams'] ?? [] as $row) {
        $id = (string)($row['team']['id'] ?? '');
        if (!in_array($id, $ids, true)) continue;
        $direction = $id === $teamId ? 'own' : 'opponent';
        foreach ($row['statistics'] ?? [] as $stat) {
            $field = $fields[$stat['name'] ?? ''] ?? null;
            $value = $stat['value'] ?? $stat['displayValue'] ?? null;
            if ($field && is_numeric($value) && $value >= $field[1] && $value <= $field[2]) $result[$direction][$field[0]] = (float)$value;
        }
    }
    return $result;
}

function iq_studio_team_stats(array $fixtures, array $fixture, string $side, array $cfg, DateTimeImmutable $now, float $deadline, ?callable $fetcher): array {
    $teamId = (string)($fixture[$side]['espnId'] ?? '');
    $cutoff = $now->getTimestamp();
    $competition = pp_players_code($fixture);
    $candidates = [];
    foreach ($fixtures as $previous) {
        $kick = strtotime((string)($previous['kickoff'] ?? ''));
        $code = pp_players_code($previous);
        $event = (string)($previous['espnEventId'] ?? (($previous['source']['name'] ?? '') === 'ESPN' ? ($previous['source']['providerMatchId'] ?? '') : ''));
        if (!$code || !$kick || $kick + 9000 >= $cutoff || $cutoff - $kick > 180 * 86400
            || !preg_match('/^\d{1,15}$/D', $event)) continue;
        $venue = (string)($previous['home']['espnId'] ?? '') === $teamId ? 'home'
            : ((string)($previous['away']['espnId'] ?? '') === $teamId ? 'away' : null);
        if ($venue) $candidates[$event] = compact('code', 'kick', 'venue', 'event');
    }
    if (in_array($competition, ['uefa.champions','uefa.europa','uefa.europa.conf'], true)
        && !array_filter($candidates, fn($row)=>$row['code'] !== $competition) && microtime(true) + 2 < $deadline) {
        try {
            $net = $cfg; $net['request_timeout_seconds'] = 2;
            $season = (int)$now->format('Y') - ((int)$now->format('n') <= 6 ? 1 : 0);
            $url = "https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/$teamId/schedule?season=$season";
            $schedule = pp_players_json($url, $net, $now, $fetcher);
            if ((string)($schedule['team']['id'] ?? '') === $teamId) foreach ($schedule['events'] ?? [] as $match) {
                $code = (string)($match['league']['slug'] ?? '');
                $event = (string)($match['id'] ?? '');
                $kick = strtotime((string)($match['date'] ?? ''));
                $detail = $match['competitions'][0] ?? [];
                if ($code === $competition || !preg_match('/^[a-z][a-z0-9_.-]{1,40}$/D', $code)
                    || !preg_match('/^\d{1,15}$/D', $event) || !$kick || $kick + 9000 >= $cutoff || $cutoff - $kick > 180*86400
                    || ($detail['status']['type']['name'] ?? '') !== 'STATUS_FULL_TIME') continue;
                foreach ($detail['competitors'] ?? [] as $team) {
                    $venue = $team['homeAway'] ?? '';
                    if ((string)($team['team']['id'] ?? '') === $teamId && in_array($venue,['home','away'],true))
                        $candidates[$event] ??= compact('code','kick','venue','event');
                }
            }
        } catch (Throwable $e) { /* An unlisted competition has no observed box-score evidence. */ }
    }
    usort($candidates, fn($a, $b) => [$b['code'] === $competition, $b['kick']] <=> [$a['code'] === $competition, $a['kick']]);
    $primary = array_values(array_filter($candidates, fn($r)=>$r['code'] === $competition));
    $secondary = array_values(array_filter($candidates, fn($r)=>$r['code'] !== $competition));
    $ordered = [...array_slice($primary,0,2), ...array_slice($secondary,0,1), ...array_slice($primary,2,4), ...array_slice($secondary,1,4)];
    $totals = []; $used = 0; $requests = 0;
    foreach ($ordered as $candidate) {
        ['code'=>$code, 'event'=>$event, 'venue'=>$venue] = $candidate;
        $path = rtrim($cfg['storage_dir'], '/') . '/passing-summary-' . hash('sha256', $code . '|' . $event) . '.json';
        $cache = pp_read($path);
        $doc = strtotime((string)($cache['fetchedAt'] ?? '')) <= $cutoff ? ($cache['document'] ?? []) : [];
        if (!$doc && $requests < 3 && microtime(true) + 1 < $deadline) {
            $requests++;
            try {
                $net = $cfg;
                $net['request_timeout_seconds'] = max(1, min(2, (int)($deadline - microtime(true))));
                $url = "https://site.api.espn.com/apis/site/v2/sports/soccer/$code/summary?event=$event";
                $doc = $fetcher ? $fetcher($url, $net) : pp_fetch($url, $net);
                $doc = array_intersect_key($doc, array_flip(['header', 'boxscore', 'format']));
                if (iq_studio_observation($doc, $teamId, $event, $cutoff)) {
                    pp_write($path, ['document'=>$doc, 'fetchedAt'=>$now->format(DATE_ATOM)]);
                }
            } catch (Throwable $e) { continue; }
        }
        $row = iq_studio_observation($doc, $teamId, $event, $cutoff);
        if (!$row) continue;
        $weight = ($code === $competition ? 1 : .42) * ($side === $venue ? 1.35 : 1);
        foreach ($row as $direction=>$metrics) foreach ($metrics as $key=>$value) {
            $sample = $totals[$direction][$key] ?? ['sum'=>0.0,'weight'=>0.0,'sampleMatches'=>0];
            $sample['sum'] += $weight*$value;
            $sample['weight'] += $weight;
            $sample['sampleMatches']++;
            $totals[$direction][$key] = $sample;
        }
        if (++$used >= 5) break;
    }
    return array_map(fn($metrics)=>array_map(fn($s)=>['average'=>round($s['sum']/$s['weight'],2),'sampleMatches'=>$s['sampleMatches']],$metrics),$totals);
}

function iq_studio_match_evidence(array $cfg, int $id, array $insight, DateTimeImmutable $now, ?callable $fetcher = null): array {
    require_once __DIR__ . '/player-lineups.php';
    $query = 'events?st=1&type=0&version=0';
    $list = idd_get_many([$query], $cfg, $now, 600, 'idd_compact', $fetcher)[$query]['data'] ?? [];
    $event = null;
    foreach ($list as $row) if ((int)$row['i'] === $id) { $event = $row; break; }
    if (!$event || $event['d'] <= $now->getTimestamp()) return $insight;
    $fixtures = pp_read(rtrim($cfg['storage_dir'], '/') . '/state.json')['matches'] ?? [];
    $hits = array_values(array_filter($fixtures, function ($fixture) use ($event) {
        $kick = strtotime((string)($fixture['kickoff'] ?? ''));
        return $kick && abs($kick - $event['d']) <= 1800 && pp_players_code($fixture)
            && idl_team_same((string)($fixture['home']['name'] ?? ''), $event['hn'])
            && idl_team_same((string)($fixture['away']['name'] ?? ''), $event['an']);
    }));
    if (count($hits) !== 1) return $insight;
    $fixture = $hits[0]; $code = pp_players_code($fixture);
    $season = (int)gmdate('Y', $event['d']) - ((int)gmdate('n', $event['d']) <= 6 ? 1 : 0);
    $statKeys = array_flip(['apps', 'yellow', 'red', 'fouls']);
    foreach (['home', 'away'] as $side) {
        $teamId = (string)($fixture[$side]['espnId'] ?? '');
        if (empty($insight['eventPlayers'][$side]) || !preg_match('/^\d{1,12}$/D', $teamId)) continue;
        try {
            $url = "https://site.api.espn.com/apis/site/v2/sports/soccer/$code/teams/$teamId/roster?season=$season";
            $net = $cfg;
            $net['request_timeout_seconds'] = min(3, $cfg['request_timeout_seconds'] ?? 3);
            $doc = pp_players_json($url, $net, $now, $fetcher);
            $roster = iq_espn_card_rows($doc, $teamId, $season, $event['d'] - 1);
            foreach ($insight['eventPlayers'][$side] as &$player) {
                $match = idl_match($player + ['j'=>null], $roster, 80);
                if ($match) $player += array_intersect_key($match, $statKeys);
            }
            unset($player);
        } catch (Throwable $e) { /* Use team averages and position when player data is temporarily unavailable. */ }
    }
    foreach (['home', 'away'] as $side) {
        if (!preg_match('/^\d{1,12}$/D', (string)($fixture[$side]['espnId'] ?? ''))) continue;
        $stats = iq_studio_team_stats($fixtures, $fixture, $side, $cfg, $now, microtime(true) + 4, $fetcher);
        if ($stats) $insight[$side]['studioStats'] = $stats;
    }
    return $insight;
}

/* V328: one-time switch to the iddaa system. Unplayed forecasts built by the old analysis chain (or published under the
 * random scenario draw) are removed so the normal publication rebuilds them from iddaa with the new score rule.
 * Played, protected and already-iddaa forecasts stay; the removed records are kept in a backup file. */
function pp_iq_purge_legacy(array $state, array $cfg, DateTimeImmutable $now): array {
    if (!iq_enabled($cfg) || ($state['iddaaSystem'] ?? 0) >= 328) return $state;
    $gone = [];
    foreach ($state['predictions'] ?? [] as $id => $p) {
        if (!empty($p['result']) || pp_forecast_protected($p)) continue;
        $kick = strtotime((string)($p['kickoff'] ?? '')) ?: strtotime((string)($p['date'] ?? '') . 'T23:59:59Z');
        if (!$kick || $kick <= $now->getTimestamp()) continue;
        if (in_array($p['quality']['modelVersion'] ?? '', ['pp-iddaa-insight-1', IQ_SCOPED_FAMILY], true)) continue;
        $gone[$id] = $p; unset($state['predictions'][$id]);
    }
    if ($gone) pp_write(rtrim((string)$cfg['storage_dir'], '/') . '/predictions-before-iddaa-v328.json', ['removedAt' => $now->format(DATE_ATOM), 'predictions' => $gone]);
    $state['iddaaSystem'] = 328;
    return $state;
}
