<?php
declare(strict_types=1);

require_once __DIR__.'/player-sources.php';

function fm_normalize(array $page, string $competition, array $fixture, string $url): ?array {
    $general = $page['general'] ?? [];
    $header = $page['header'] ?? [];
    $status = $header['status'] ?? [];
    $scores = fr_score(array_column($header['teams'] ?? [], 'score'));
    $sourceId = (int)($general['matchId'] ?? 0);
    $kickoff = strtotime($general['matchTimeUTCDate'] ?? '');
    $sourceLeague = $general['parentLeagueId'] ?? $general['leagueId'] ?? null;
    if (!$sourceId || !$kickoff || $sourceLeague != (pp_public_leagues()[$competition][0] ?? null)
        || empty($general['finished']) || ($status['reason']['short'] ?? '') !== 'FT'
        || !empty($status['awarded']) || !empty($status['cancelled'])
        || !$scores || $scores !== ($fixture['actual'] ?? null)) return null;

    if (!fm_same($general['homeTeam']['name'] ?? '',$fixture['home'])
        || !fm_same($general['awayTeam']['name'] ?? '',$fixture['away'])
        || (!empty($fixture['kickoff']) && abs($kickoff - (int)$fixture['kickoff']) > 7200)) return null;

    $facts = $page['content']['matchFacts'] ?? [];
    $points = [];
    foreach ($facts['momentum']['main']['data'] ?? [] as $point) {
        $minute = $point['minute'] ?? null;
        $value = $point['value'] ?? null;
        if (is_numeric($minute) && is_numeric($value) && $minute >= 1 && $minute <= 90.5 && abs($value) <= 100) {
            $points[] = [(float)$minute, $value / 100];
        }
    }
    if (!$points) return null;

    $goals = $events = [];
    $added = [0, 0];
    $feed = $facts['events']['events'] ?? [];
    foreach ($feed as $event) {
        $minute = (int)($event['time'] ?? 0);
        if ($minute < 0 || $minute > 90) continue;
        $type = $event['type'] ?? '';
        $extra = max(0, (int)($event['overloadTime'] ?? 0));
        $half = $minute <= 45 ? 0 : 1;
        if ($type === 'AddedTime') {
            $added[$half] = max($added[$half], (int)($event['minutesAddedInput'] ?? 0));
            continue;
        }
        $added[$half] = max($added[$half], $extra);
        if (!isset($event['isHome']) || !empty($event['isPenaltyShootoutEvent'])) continue;
        $row = ['min'=>$minute, 'added'=>$extra, 'side'=>$event['isHome'] ? 0 : 1];
        $player = $event['player']['name'] ?? $event['nameStr'] ?? null;
        $description = strtolower((string)($event['goalDescription'] ?? ''));
        $key = strtolower((string)($event['goalDescriptionKey'] ?? ''));
        if ($type === 'Goal') {
            $own = !empty($event['ownGoal']) || $description === 'own goal' || $key === 'own_goal';
            if ($own && isset($event['newScore'][0], $event['newScore'][1], $event['homeScore'], $event['awayScore'])) {
                $row['side'] = $event['newScore'][0] > $event['homeScore'] ? 0
                    : ($event['newScore'][1] > $event['awayScore'] ? 1 : $row['side']);
            }
            $kind = $own ? 'own-goal' : ($description === 'penalty' || $key === 'penalty' ? 'penalty' : 'open');
            $goals[] = $row + ['kind'=>$kind, 'scorer'=>$player];
        } elseif ($type === 'Card') {
            $card = ['Yellow'=>'yellow','Red'=>'red','YellowRed'=>'second-yellow'][$event['card'] ?? ''] ?? null;
            if ($card) $events[] = $row + ['type'=>$card, 'player'=>$player];
        } elseif ($type === 'Substitution') {
            $events[] = $row + ['type'=>'sub', 'player'=>$event['swap'][0]['name'] ?? null, 'out'=>$event['swap'][1]['name'] ?? null];
        } elseif (in_array($type, ['MissedPenalty','PenaltyMiss','PenaltyMissed'], true)
            || in_array($description, ['penalty missed','missed penalty','penalty saved'], true)) {
            $events[] = $row + ['type'=>'penalty-miss', 'player'=>$player];
        }
    }
    foreach ($page['content']['shotmap']['shots'] ?? [] as $shot) {
        if (($shot['situation'] ?? '') !== 'Penalty' || ($shot['eventType'] ?? '') === 'Goal'
            || !in_array($shot['period'] ?? '', ['FirstHalf','SecondHalf'], true)) continue;
        $minute = (int)($shot['min'] ?? 0);
        if ($minute < 1 || $minute > 90 || !isset($shot['teamId'])) continue;
        $extra = max(0, (int)($shot['minAdded'] ?? 0));
        $side = $shot['teamId'] == ($general['homeTeam']['id'] ?? null) ? 0 : 1;
        $player = $shot['playerName'] ?? null;
        foreach ($events as $event) {
            if ($event['type'] === 'penalty-miss' && $event['min'] === $minute
                && $event['added'] === $extra && $event['side'] === $side) continue 2;
        }
        $added[$minute <= 45 ? 0 : 1] = max($added[$minute <= 45 ? 0 : 1], $extra);
        $events[] = ['min'=>$minute,'added'=>$extra,'side'=>$side,'type'=>'penalty-miss','player'=>$player];
    }
    $order = static fn($a,$b) => ($a['min'] <=> $b['min']) ?: ($a['added'] <=> $b['added']);
    usort($events,$order);
    usort($goals,$order);
    $goalCount = array_count_values(array_column($goals, 'side'));
    if (($goalCount[0] ?? 0) !== $scores['home'] || ($goalCount[1] ?? 0) !== $scores['away']) return null;

    $keys = ['expected_goals'=>'expected','BallPossesion'=>'possession','passes'=>'passes','total_shots'=>'shots',
        'ShotsOnTarget'=>'onTarget','corners'=>'corners','Offsides'=>'offsides','yellow_cards'=>'yellow','red_cards'=>'red'];
    $stats = [[], []];
    foreach ($page['content']['stats']['Periods']['All']['stats'] ?? [] as $group) {
        foreach ($group['stats'] ?? [] as $stat) {
            $key = $keys[$stat['key'] ?? ''] ?? null;
            if (!$key) continue;
            foreach ([0,1] as $side) {
                $value = $stat['stats'][$side] ?? null;
                if (is_numeric($value)) $stats[$side][$key] = (float)$value;
            }
        }
    }
    return [
        'id'=>'fotmob-'.$sourceId, 'home'=>$fixture['home'], 'away'=>$fixture['away'], 'kickoff'=>gmdate(DATE_ATOM,$kickoff),
        'competition'=>$competition, 'source'=>$url, 'score'=>[$scores['home'],$scores['away']],
        'story'=>['goals'=>$goals,'events'=>$events,'points'=>$points,'added'=>$added,'finalStats'=>$stats],
    ];
}

function fm_same(string $a, string $b): bool {
    if ($a === '' || $b === '') return false;
    return idl_team_same($a,$b) || pp_public_name($a) === pp_public_name($b);
}

function fm_index_match(array $matches, array $fixture): ?array {
    $candidates = [];
    foreach ($matches as $match) {
        $status = $match['status'] ?? [];
        if (empty($status['finished']) || !isset($match['home']['name'],$match['away']['name'])) continue;
        $stamp = strtotime($status['utcTime'] ?? '');
        if (!empty($fixture['kickoff']) && (!$stamp || abs($stamp-(int)$fixture['kickoff']) > 7200)) continue;
        if (!fm_same($match['home']['name'],$fixture['home']) || !fm_same($match['away']['name'],$fixture['away'])) continue;
        $candidates[] = $match;
    }
    return count($candidates) === 1 ? $candidates[0] : null;
}

function fm_rounds(array $cfg): array {
    $rounds = pp_read(__DIR__.'/../assets/finished-matches-initial.json')['rounds'] ?? [];
    foreach (FR_COMPETITIONS as $id) {
        $saved = pp_read($cfg['storage_dir'].'/finished-'.$id.'.json')['rounds'] ?? [];
        foreach ($saved as $key=>$round) if (!empty($round['complete'])) $rounds[$key] = $round;
    }
    uasort($rounds, static fn($a,$b) => $b['completedAfter'] <=> $a['completedAfter']);
    $latest = [];
    foreach ($rounds as $round) $latest[$round['competition']] ??= $round;
    return array_values($latest);
}

function fm_collect(array $cfg, string $competition, DateTimeImmutable $now, ?callable $fetcher = null): array {
    $indexLeague = pp_public_leagues()[$competition] ?? null;
    if (!$indexLeague || !in_array($competition,FR_COMPETITIONS,true)) return ['status'=>'unsupported'];
    $dir = $cfg['storage_dir'];
    $review = fr_latest_review($dir, $competition, pp_read("$dir/forecast-review-$competition.json"));
    if (!$review) return ['status'=>'waiting-for-round'];
    $key = $competition.'|'.$review['season'].'|'.$review['round'];
    if (isset(pp_read(__DIR__.'/../assets/finished-matches-initial.json')['rounds'][$key])) return ['status'=>'published','round'=>$review['round']];
    $lock = fopen("$dir/finished-$competition.lock",'c');
    if (!$lock) return ['status'=>'lock-unavailable'];
    try {
        if (!flock($lock,LOCK_EX|LOCK_NB)) return ['status'=>'running'];
        $path = "$dir/finished-$competition.json";
        $cache = pp_read($path);
        $round = $cache['rounds'][$key] ?? [
            'competition'=>$competition,'season'=>$review['season'],'round'=>$review['round'],
            'completedAfter'=>$review['completedAfter'],'matches'=>[],'attempts'=>[],
        ];
        if (!empty($round['complete'])) return ['status'=>'published','round'=>$review['round'],'matches'=>count($round['matches'])];
        $cfg['_lineup_deadline'] = microtime(true) + 12;
        $url = 'https://www.fotmob.com/leagues/'.$indexLeague[0].'/fixtures/'.$indexLeague[1];
        $list = pp_public_page($url,$cfg,$now,$fetcher)['page']['fixtures']['allMatches'] ?? [];
        $remaining = array_diff_key($review['results'],$round['matches']);
        uksort($remaining,static fn($a,$b) => ($round['attempts'][$a] ?? 0) <=> ($round['attempts'][$b] ?? 0));
        foreach (array_slice($remaining,0,3,true) as $i=>$fixture) {
            $round['attempts'][$i] = $now->getTimestamp();
            $candidate = fm_index_match($list,$fixture);
            $matchPath = explode('#',$candidate['pageUrl'] ?? '')[0];
            if (!$matchPath || empty($candidate['id'])) continue;
            try {
                $matchUrl = 'https://www.fotmob.com'.$matchPath;
                $page = pp_public_page($matchUrl,$cfg,$now,$fetcher)['page'];
                if ((string)($page['general']['matchId'] ?? '') !== (string)$candidate['id']) continue;
                $match = fm_normalize($page,$competition,$fixture,$matchUrl);
                if ($match) $round['matches'][$i] = $match;
            } catch (Throwable $e) {
                error_log('Finished matches '.$competition.': '.$e->getMessage());
            }
        }
        $total = count($review['results']);
        $round['complete'] = $total > 0 && count($round['matches']) === $total;
        ksort($round['matches']);
        if ($round['complete']) unset($round['attempts']);
        $cache['rounds'][$key] = $round;
        uasort($cache['rounds'],static fn($a,$b) => $b['completedAfter'] <=> $a['completedAfter']);
        $cache['rounds'] = array_slice($cache['rounds'],0,8,true);
        pp_write($path,$cache);
        return ['status'=>$round['complete']?'published':'collecting','round'=>$review['round'],
            'matches'=>count($round['matches']),'expected'=>$total];
    } finally {
        fclose($lock);
    }
}
