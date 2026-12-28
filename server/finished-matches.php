<?php
declare(strict_types=1);

require_once __DIR__.'/player-sources.php';
require_once __DIR__.'/goal-details.php';

// The video archive also follows domestic cups. League training stays separate.
function fm_competitions():array {
    return array_merge(FR_COMPETITIONS,array_keys(DC_FEEDS));
}

function fm_normalize(array $page, string $competition, array $fixture, string $url): ?array {
    $general = $page['general'] ?? [];
    $header = $page['header'] ?? [];
    $status = $header['status'] ?? [];
    $statusCode = $status['reason']['short'] ?? '';
    $hasShootout = $statusCode === 'Pen';
    $extraTime = $statusCode === 'AET' || ($hasShootout && !empty($status['halfs']['firstExtraHalfStarted']));
    $end = $extraTime ? 120 : 90;
    $scores = fr_score(array_column($header['teams'] ?? [], 'score'));
    $sourceId = (int)($general['matchId'] ?? 0);
    $kickoff = strtotime($general['matchTimeUTCDate'] ?? '');
    $sourceLeague = $general['parentLeagueId'] ?? $general['leagueId'] ?? null;
    if (!$sourceId || !$kickoff || $sourceLeague != (pp_public_leagues()[$competition][0] ?? null)
        || empty($general['finished']) || !in_array($statusCode,['FT','AET','Pen'],true)
        || !empty($status['awarded']) || !empty($status['cancelled'])
        || !$scores || (isset($fixture['sourceStatus']) && $fixture['sourceStatus'] !== $statusCode)) return null;

    if (!fm_same($general['homeTeam']['name'] ?? '',$fixture['home'])
        || !fm_same($general['awayTeam']['name'] ?? '',$fixture['away'])
        || (!empty($fixture['kickoff']) && abs($kickoff - (int)$fixture['kickoff']) > 7200)) return null;

    $facts = $page['content']['matchFacts'] ?? [];
    $points = [];
    foreach ($facts['momentum']['main']['data'] ?? [] as $point) {
        $minute = $point['minute'] ?? null;
        $value = $point['value'] ?? null;
        if (is_numeric($minute) && is_numeric($value) && $minute >= 1 && $minute <= $end + .5 && abs($value) <= 100) {
            $points[] = [(float)$minute, $value / 100];
        }
    }
    if (!$points && !isset(DC_FEEDS[$competition])) return null;

    $shots = $reviews = $goals = $events = [];
    $added = [0, 0, 0, 0];
    $halfAt = static fn(int $minute): int => $minute <= 45 ? 0 : ($minute <= 90 ? 1 : ($minute <= 105 ? 2 : 3));
    $regulation = null;
    $feed = $facts['events']['events'] ?? [];
    foreach ($feed as $event) {
        $minute = (int)($event['time'] ?? 0);
        if ($minute < 0 || $minute > $end) continue;
        $type = $event['type'] ?? '';
        $extra = max(0, (int)($event['overloadTime'] ?? 0));
        $half = $halfAt($minute);
        if ($type === 'Half' && $minute === 90 && ($event['halfStrShort'] ?? '') === 'FT') {
            $regulation = fr_score([$event['homeScore'] ?? null,$event['awayScore'] ?? null]);
        }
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
        // Accept only explicit goal decisions, never infer a review from the score.
        $decision = strtolower(trim((string)($event['varDecision']['localizedKey'] ?? $event['varDecisionKey'] ?? $event['varDecision']['text'] ?? '')));
        $decision = str_replace([' ','-'],'_',$decision);
        if (in_array($decision,['goal_disallowed','goal_cancelled','goal_canceled','no_goal','goal_stands','goal_confirmed','goal_awarded'],true)) {
            $reviews[] = $row + ['player'=>$player,'allowed'=>in_array($decision,['goal_stands','goal_confirmed','goal_awarded'],true)];
        }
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
        if (isset($shot['teamId'],$shot['min'],$shot['x'],$shot['y'])
            && in_array($shot['period'] ?? '', ['FirstHalf','SecondHalf','FirstHalfExtraTime','SecondHalfExtraTime'],true)
            && is_numeric($shot['x']) && is_numeric($shot['y']) && $shot['x']>=0 && $shot['x']<=105 && $shot['y']>=0 && $shot['y']<=68
            && $shot['min']>=1 && $shot['min']<=$end) {
            $side = $shot['teamId']==($general['homeTeam']['id']??null)?0:($shot['teamId']==($general['awayTeam']['id']??null)?1:null);
            if ($side!==null) $shots[]=['side'=>$side,'min'=>(int)$shot['min'],'added'=>max(0,(int)($shot['minAdded']??0)),
                'x'=>round($shot['x']/105,4),'y'=>round(1-$shot['y']/68,4),'xg'=>min(1,max(0,(float)($shot['expectedGoals']??0)))]
                +fm_shot_detail($shot);
        }
        if (($shot['situation'] ?? '') !== 'Penalty' || ($shot['eventType'] ?? '') === 'Goal'
            || !in_array($shot['period'] ?? '', ['FirstHalf','SecondHalf','FirstHalfExtraTime','SecondHalfExtraTime'], true)) continue;
        $minute = (int)($shot['min'] ?? 0);
        if ($minute < 1 || $minute > $end || !isset($shot['teamId'])) continue;
        $extra = max(0, (int)($shot['minAdded'] ?? 0));
        $side = $shot['teamId'] == ($general['homeTeam']['id'] ?? null) ? 0 : 1;
        $player = $shot['playerName'] ?? null;
        foreach ($events as $event) {
            if ($event['type'] === 'penalty-miss' && $event['min'] === $minute
                && $event['added'] === $extra && $event['side'] === $side) continue 2;
        }
        $half = $halfAt($minute);
        $added[$half] = max($added[$half], $extra);
        $events[] = ['min'=>$minute,'added'=>$extra,'side'=>$side,'type'=>'penalty-miss','player'=>$player];
    }
    $order = static fn($a,$b) => ($a['min'] <=> $b['min']) ?: ($a['added'] <=> $b['added']);
    usort($events,$order);
    usort($goals,$order);
    foreach ($goals as &$goal) {
        if ($goal['kind'] !== 'open') continue;
        $own = array_values(array_filter($shots,static fn($s)=>($s['type'] ?? '') === 'goal' && $s['side'] === $goal['side']
            && $s['min'] === $goal['min'] && $s['added'] === $goal['added']));
        if (count($own) === 1) $goal += ['how'=>$own[0]['how'] ?? null,'body'=>$own[0]['body'] ?? null];
    }
    unset($goal);
    $goalCount = array_count_values(array_column($goals, 'side'));
    if (($goalCount[0] ?? 0) !== $scores['home'] || ($goalCount[1] ?? 0) !== $scores['away']) return null;

    if (!$extraTime) $regulation ??= $scores;
    $regCount = array_count_values(array_column(array_filter($goals,static fn($g)=>$g['min']<=90),'side'));
    if (!$regulation || $regulation !== ['home'=>$regCount[0] ?? 0,'away'=>$regCount[1] ?? 0]
        || (isset($fixture['actual']) && $fixture['actual'] !== $regulation)) return null;
    $shootout = [];
    if ($hasShootout) {
        foreach ($facts['events']['penaltyShootoutEvents'] ?? [] as $kick) {
            if (!isset($kick['isHome']) || empty($kick['isPenaltyShootoutEvent'])) continue;
            $type = $kick['type'] ?? '';
            if (!in_array($type,['Goal','MissedPenalty','PenaltyMiss','PenaltyMissed','PenaltyShootoutMiss'],true)) continue;
            $shootout[] = ['side'=>$kick['isHome'] ? 0 : 1,'scored'=>$type === 'Goal',
                'player'=>$kick['player']['name'] ?? null,
                'saved'=>($kick['missedPenaltyOutcome']['localizedKey'] ?? '') === 'penalty_saved'];
        }
        $count = array_count_values(array_column(array_filter($shootout,static fn($k)=>$k['scored']),'side'));
        $reported = fr_score($status['reason']['penalties'] ?? null);
        if (!$reported || $reported !== ['home'=>$count[0] ?? 0,'away'=>$count[1] ?? 0]) $shootout = [];
    }

    $keys = ['expected_goals'=>'expected','BallPossesion'=>'possession','passes'=>'passes','total_shots'=>'shots',
        'ShotsOnTarget'=>'onTarget','corners'=>'corners','fouls'=>'fouls','Fouls'=>'fouls','Offsides'=>'offsides','yellow_cards'=>'yellow','red_cards'=>'red'];
    $stats = [[], []];
    $half = [[], []];
    foreach (['All','FirstHalf'] as $period) foreach ($page['content']['stats']['Periods'][$period]['stats'] ?? [] as $group) {
        foreach ($group['stats'] ?? [] as $stat) {
            $key = $keys[$stat['key'] ?? ''] ?? null;
            if (!$key) continue;
            foreach ([0,1] as $side) {
                $value = $stat['stats'][$side] ?? null;
                if (!is_numeric($value)) continue;
                if ($period === 'All') $stats[$side][$key] = (float)$value;
                elseif (in_array($key,['possession','corners','passes','fouls','offsides'],true)) $half[$side][$key] = (float)$value;
            }
        }
    }
    $post = $extraTime || $hasShootout ? ['extraTime'=>$extraTime,'shootout'=>$shootout,
        'shootoutScore'=>$hasShootout ? array_values($reported ?? []) : []] : null;
    return [
        'id'=>'fotmob-'.$sourceId, 'home'=>$fixture['home'], 'away'=>$fixture['away'], 'kickoff'=>gmdate(DATE_ATOM,$kickoff),
        'competition'=>$competition, 'source'=>$url, 'score'=>[$regulation['home'],$regulation['away']],
        'story'=>['shots'=>$shots,'reviews'=>$reviews,'goals'=>$goals,'events'=>$events,'points'=>$points,'added'=>$added,'finalStats'=>$stats,'post'=>$post]+(array_filter($half)?['half'=>$half]:[]),
    ];
}

// Optional shot fields: absent ones simply leave the shot as a position.
function fm_shot_detail(array $shot): array {
    $type = ['Goal'=>'goal','AttemptSaved'=>'save','Miss'=>'miss','Post'=>'post'][$shot['eventType'] ?? ''] ?? null;
    if (!$type || !empty($shot['isOwnGoal'])) return [];
    if ($type === 'save' && !empty($shot['isBlocked'])) $type = 'block';
    $row = ['type'=>$type,
        'how'=>['FromCorner'=>'corner','FreeKick'=>'free-kick','SetPiece'=>'set-piece','ThrowInSetPiece'=>'throw-in-set-piece',
            'FastBreak'=>'fast-break','Penalty'=>'penalty'][$shot['situation'] ?? ''] ?? null,
        'body'=>($shot['shotType'] ?? '') === 'Header' ? 'head' : null];
    if (is_numeric($shot['goalCrossedY'] ?? null) && $shot['goalCrossedY'] >= 0 && $shot['goalCrossedY'] <= 68) $row['gy'] = round(1-$shot['goalCrossedY']/68,4);
    if (!empty($shot['playerName'])) $row['player'] = (string)$shot['playerName'];
    if (!empty($shot['isSavedOffLine'])) $row['line'] = true;
    if (is_numeric($shot['goalCrossedZ'] ?? null)) $row['gz'] = round(min(1,max(0,$shot['goalCrossedZ']/2.44)),3);
    return $row;
}

function fm_same(string $a, string $b): bool {
    if ($a === '' || $b === '') return false;
    return idl_team_same($a,$b) || pp_public_name($a) === pp_public_name($b);
}

function fm_index_match(array $matches, array $fixture, ?int $round = null): ?array {
    $candidates = [];
    foreach ($matches as $match) {
        $status = $match['status'] ?? [];
        if (!isset($match['home']['name'],$match['away']['name'])) continue;
        $stamp = strtotime($status['utcTime'] ?? '');
        // When correcting a kickoff from the index itself, require a final result in the exact round.
        // For archive requests, the match detail verifies final status independently of index freshness.
        if ($round !== null && ((int)($match['round'] ?? 0) !== $round || empty($status['finished']) || ($status['reason']['short'] ?? '') !== 'FT'
            || !empty($status['awarded']) || !empty($status['cancelled']))) continue;
        // Some league calendars carry one placeholder day per round (V445): the pairing meets once per season, so days may differ.
        $window = $round === null ? 7200 : 10*86400;
        if (!empty($fixture['kickoff']) && (!$stamp || abs($stamp-(int)$fixture['kickoff']) > $window)) continue;
        if (!fm_same($match['home']['name'],$fixture['home']) || !fm_same($match['away']['name'],$fixture['away'])) continue;
        $candidates[] = $match;
    }
    return count($candidates) === 1 ? $candidates[0] : null;
}

function fm_league_index(array $cfg, string $competition, DateTimeImmutable $now, ?callable $fetcher = null): array {
    [$id,$slug] = pp_public_leagues()[$competition];
    $page = pp_public_page("https://www.fotmob.com/leagues/$id/fixtures/$slug",$cfg,$now,$fetcher)['page'];
    if ((int)($page['details']['id'] ?? 0) !== $id) return [];
    return $page['fixtures']['allMatches'] ?? [];
}

function fm_fetch_fixture(array $cfg, string $competition, array $fixture, DateTimeImmutable $now, ?callable $fetcher = null): ?array {
    $league = pp_public_leagues()[$competition] ?? null;
    if (!$league) return null;
    $list = fm_league_index($cfg,$competition,$now,$fetcher);
    $candidate = fm_index_match($list,$fixture);
    return fm_fetch_detail($cfg,$competition,$fixture,$candidate,$now,$fetcher);
}

function fm_fetch_detail(array $cfg, string $competition, array $fixture, ?array $candidate, DateTimeImmutable $now, ?callable $fetcher): ?array {
    $path = explode('#',$candidate['pageUrl'] ?? '')[0];
    if (!$path || empty($candidate['id'])) return null;
    $url = 'https://www.fotmob.com'.$path;
    $page = pp_public_page($url,$cfg,$now,$fetcher)['page'];
    if ((string)($page['general']['matchId'] ?? '') !== (string)$candidate['id']) return null;
    $match=fm_normalize($page,$competition,$fixture,$url);
    if ($match) foreach (['home','away'] as $side) {
        $teamId=(int)($candidate[$side]['id']??0);
        if ($teamId>0 && fm_same($candidate[$side]['name']??'', $fixture[$side])) $match['fotmobTeamIds'][$side]=$teamId;
    }
    return $match;
}

function fm_shootout_history(array $cfg, array $fixture, DateTimeImmutable $now): array {
    $cutoff = min(strtotime($fixture['kickoff'] ?? '') ?: 0,$now->getTimestamp());
    $history = [[],[]];
    foreach (FR_EUROPE as $competition) {
        $rounds = pp_read($cfg['storage_dir'].'/finished-'.$competition.'.json')['rounds'] ?? [];
        foreach ($rounds as $round) foreach ($round['matches'] ?? [] as $record) {
            $kickoff = strtotime($record['kickoff'] ?? '');
            if (!$kickoff || $kickoff + 9000 > $cutoff || $cutoff - $kickoff > 540*86400) continue;
            $shootout = $record['story']['post']['shootout'] ?? [];
            if (!$shootout) continue;
            foreach (['home','away'] as $i=>$side) foreach (['home','away'] as $j=>$played) {
                if (!fm_same($fixture[$side]['name'] ?? '',$record[$played] ?? '')) continue;
                foreach ($shootout as $kick) {
                    $own = $kick['side'] === $j;
                    $attempts = $own ? 'attempts' : 'faced';
                    $goals = $own ? 'scored' : 'conceded';
                    $history[$i][$attempts] = ($history[$i][$attempts] ?? 0)+1;
                    $history[$i][$goals] = ($history[$i][$goals] ?? 0)+(int)$kick['scored'];
                    if ($own && !empty($kick['player'])) {
                        $key = pp_public_name($kick['player']);
                        $observed = $history[$i]['players'][$key] ?? ['attempts'=>0,'scored'=>0];
                        $observed['attempts']++;
                        $observed['scored'] += (int)$kick['scored'];
                        $history[$i]['players'][$key] = $observed;
                    }
                }
            }
        }
    }
    return $history;
}

function fm_rounds(array $cfg, ?string $competition = null): array {
    $latest = [];
    $consider = static function (array $round) use (&$latest, $competition): void {
        $id = $round['competition'];
        if (empty($round['complete']) || ($competition !== null && $competition !== $id)) return;
        if (!isset($latest[$id]) || $round['completedAfter'] >= $latest[$id]['completedAfter']) $latest[$id]=$round;
    };
    foreach (pp_read(__DIR__.'/../assets/finished-matches-initial.json')['rounds'] ?? [] as $round) $consider($round);
    foreach ($competition === null ? fm_competitions() : [$competition] as $id) {
        $saved = pp_read($cfg['storage_dir'].'/finished-'.$id.'.json')['rounds'] ?? [];
        foreach ($saved as $round) $consider($round);
    }
    uasort($latest, static fn($a,$b) => $b['completedAfter'] <=> $a['completedAfter']);
    return array_values($latest);
}

// Compare pre-kickoff statistical means, not manually edited video outputs.
function fr_metric_review(array $round,array $report):array {
    $samples=[];
    if(empty($round['complete'])||($round['season']??null)!==($report['season']??null))return [];
    foreach($report['rounds'][$round['round']]['matches']??[] as $row){
        $prior=$row['prediction']??[];
        $play=$prior['early']['play']['sides']??[];
        if(!$play||empty($prior['at'])||$prior['at']>=$row['kickoff'])continue;
        foreach($round['matches'] as $m){
            if(!empty($m['story']['post'])||abs(strtotime($m['kickoff'])-$row['kickoff'])>7200||
                !fm_same($m['home'],$row['home'])||!fm_same($m['away'],$row['away']))continue;
            foreach([0,1] as $i)foreach($m['story']['finalStats'][$i]??[] as $key=>$actual){
                if(!is_numeric($actual)||!isset($play[$i][$key]))continue;
                $error=$actual-$play[$i][$key];
                $a=&$samples[$key];$a=[($a[0]??0)+1,($a[1]??0)+$error,($a[2]??0)+abs($error)];unset($a);
            }
            break;
        }
    }
    return array_map(fn($a)=>['count'=>$a[0],'bias'=>round($a[1]/$a[0],4),'mae'=>round($a[2]/$a[0],4)],$samples);
}

function fm_collect(array $cfg, string $competition, DateTimeImmutable $now, ?callable $fetcher = null): array {
    $indexLeague = pp_public_leagues()[$competition] ?? null;
    if (!$indexLeague || !in_array($competition,FR_COMPETITIONS,true)) return ['status'=>'unsupported'];
    $dir = $cfg['storage_dir'];
    $report = pp_read("$dir/forecast-review-$competition.json");
    $review = fr_latest_review($dir,$competition,$report);
    if (!$review) return ['status'=>'waiting-for-round'];
    $key = $competition.'|'.$review['season'].'|'.$review['round'];
    $seed = pp_read(__DIR__.'/../assets/finished-matches-initial.json')['rounds'] ?? [];
    $lock = fopen("$dir/finished-$competition.lock",'c');
    if (!$lock) return ['status'=>'lock-unavailable'];
    try {
        if (!flock($lock,LOCK_EX|LOCK_NB)) return ['status'=>'running'];
        $path = "$dir/finished-$competition.json";
        $cache = pp_read($path);
        if (isset($seed[$key]) || !empty($cache['rounds'][$key]['complete'])) {
            $unfinished = array_filter($cache['rounds']??[],static fn($round) => empty($round['complete']));
            foreach (array_reverse($unfinished,true) as $oldKey=>$oldRound) {
                $season=$oldRound['season'];
                $stored=$season===($report['season']??null) ? $report : pp_read("$dir/forecast-review-$competition-$season.json");
                $old=$stored['rounds'][$oldRound['round']]??null;
                if (isset($seed[$oldKey]) || empty($old['evaluatedAt']) || empty($old['matches'])) continue;
                $review=fr_public_round($old+['season'=>$season]);
                $key=$oldKey;
                break;
            }
            if (isset($seed[$key]) || !empty($cache['rounds'][$key]['complete'])) return ['status'=>'published','round'=>$review['round']];
        }
        $round = $cache['rounds'][$key] ?? [
            'competition'=>$competition,'season'=>$review['season'],'round'=>$review['round'],
            'completedAfter'=>$review['completedAfter'],'void'=>$review['void']??0,'matches'=>[],'attempts'=>[],
        ];
        $cfg['_lineup_deadline'] = microtime(true) + 12;
        $list = fm_league_index($cfg,$competition,$now,$fetcher);
        $saved=$round['matches'];
        $daily=pp_read("$dir/matchday-view-$competition.json")['visible']??[];
        if (($daily['round']??null)===$round['round'] && ($daily['season']??null)===$round['season']) {
            $saved=array_merge($daily['matches']??[],$saved);
        }
        $round['matches']=[];
        foreach ($review['results'] as $i=>$fixture) foreach ($saved as $match) {
            if (!empty($match['provisional'])) continue;
            if (abs((strtotime($match['kickoff']??'')?:0)-$fixture['kickoff']) > 7200 ||
                !fm_same($match['home'],$fixture['home']) || !fm_same($match['away'],$fixture['away']) ||
                fr_score($match['score']??null) !== $fixture['actual']) continue;
            $round['matches'][$i]=$match;
            break;
        }
        $remaining = array_diff_key($review['results'],$round['matches']);
        uksort($remaining,static fn($a,$b) => ($round['attempts'][$a] ?? 0) <=> ($round['attempts'][$b] ?? 0));
        foreach (array_slice($remaining,0,3,true) as $i=>$fixture) {
            $round['attempts'][$i] = $now->getTimestamp();
            $candidate = fm_index_match($list,$fixture);
            try {
                $match = fm_fetch_detail($cfg,$competition,$fixture,$candidate,$now,$fetcher);
                if ($match) $round['matches'][$i] = $match;
            } catch (Throwable $e) {
                error_log('Finished matches '.$competition.': '.$e->getMessage());
            }
        }
        $total = count($review['results']);
        $round['complete'] = $total > 0 && count($round['matches']) === $total;
        ksort($round['matches']);
        if ($round['complete']) {
            unset($round['attempts']);
            $round['metricsAt']=$now->getTimestamp();
            $round['metricReview']=fr_metric_review($round,$report);
        }
        $cache['rounds'][$key] = $round;
        uasort($cache['rounds'],static fn($a,$b) => $b['completedAfter'] <=> $a['completedAfter']);
        pp_write($path,$cache);
        if($round['complete'])$GLOBALS['fr_epoch'][$dir]=($GLOBALS['fr_epoch'][$dir]??0)+1;
        return ['status'=>$round['complete']?'published':'collecting','round'=>$review['round'],
            'matches'=>count($round['matches']),'expected'=>$total];
    } finally {
        fclose($lock);
    }
}

// Verified finals can inform team form. fm_rounds() remains closed-round
// evidence for forecasting, evaluation and calibration.
function fm_day_groups(array $list,string $competition,DateTimeImmutable $now,array $stages=[]): array {
    $zone=new DateTimeZone('Europe/Istanbul');
    $groups=[];
    $cup=isset(DC_FEEDS[$competition]);
    if ($cup) $list=dc_calendar($competition,$list);
    foreach ($list as $game) {
        $s=$game['status']??[];
        $kick=strtotime($s['utcTime']??'');
        if (!$kick || !empty($s['cancelled']) || !empty($s['awarded']) || !empty($s['postponed'])
            || in_array($s['reason']['short']??'',['Pst','Pst.','Postp.','Canc.'],true)) continue;
        $date=$now->setTimestamp($kick)->setTimezone($zone);
        $year=(int)$date->format('Y')-((int)$date->format('n')<7?1:0);
        $season=sprintf('%d-%02d',$year,($year+1)%100);
        $week=(string)($game['round']??'');
        $round=$cup?$game['stage']:null;
        if (in_array($competition,FR_EUROPE,true)) {
            foreach ($stages as $m) {
                if (abs(strtotime($m['kickoff']??'')-$kick)>7200 ||
                    !fm_same($game['home']['name']??'',$m['home']['name']??'') ||
                    !fm_same($game['away']['name']??'',$m['away']['name']??'')) continue;
                $round=$m['reviewStage']['stage'].'-leg-'.$m['reviewStage']['leg'];
                break;
            }
        }
        if (!$round && ctype_digit($week) && (int)$week>0) $round='week-'.(int)$week;
        if (!$round) continue;
        $key=$season.'|'.$round;
        $groups[$key]??=['round'=>$round,'season'=>$season,'start'=>$kick,'days'=>[]];
        $groups[$key]['start']=min($groups[$key]['start'],$kick);
        $groups[$key]['days'][$date->format('Y-m-d')][]=$game;
    }
    $ready=[];$moved=[];
    foreach ($groups as $group) {
        $games=[];$away=[];
        // A postponed or brought-forward match is played far from the rest of its matchweek. It must neither
        // disappear with its old week nor make a future week look like the current one.
        if (str_starts_with($group['round'],'week-')) {
            $kicks=[];
            foreach ($group['days'] as $day) foreach ($day as $game) $kicks[]=strtotime($game['status']['utcTime']);
            sort($kicks);$middle=$kicks[intdiv(count($kicks),2)];
            $usual=array_filter($kicks,static fn($k)=>abs($k-$middle)<=388800);
            $group['start']=min($usual);
        }
        foreach ($group['days'] as $day) {
            foreach ($day as $game) {
                $s=$game['status'];
                if (empty($s['finished']) || strtotime($s['utcTime'])+($cup?5400:0)>$now->getTimestamp()) continue;
                if (empty($game['id']) || !in_array($game['status']['reason']['short']??'',['FT','Pen','AET'],true)) continue;
                if (isset($middle) && abs(strtotime($s['utcTime'])-$middle)>388800) $away['fotmob-'.$game['id']]=$game;
                else $games['fotmob-'.$game['id']]=$game;
            }
        }
        unset($middle);
        foreach ($away as $id=>$game) $moved[$id]=['game'=>$game,'round'=>$group['round'],'season'=>$group['season']];
        if (!$games) continue;
        unset($group['days']);
        $ready[]=$group+['games'=>$games];
    }
    usort($ready,static fn($a,$b)=>$b['start']<=>$a['start']);
    // Shown beside the current matchweek, under their own matchweek number.
    if ($ready) foreach ($moved as $id=>$m) {
        if ($m['season']!==$ready[0]['season'] || strtotime($m['game']['status']['utcTime'])<$ready[0]['start']) continue;
        $ready[0]['games'][$id]=$m['game'];
        $ready[0]['rounds'][$id]=$m['round'];
    }
    return $ready;
}

// An old fixture's URL may now resolve to a different meeting. Only use
// the verified full-time fixture here, never infer goals or penalty results.
function fm_cup_score(string $competition,array $fixture,array $game):?array {
    if (!isset(DC_FEEDS[$competition],$fixture['actual']) || $fixture['sourceStatus']!=='FT'
        || !$fixture['home'] || !$fixture['away'] || empty($game['home']['id']) || empty($game['away']['id'])
        || $game['home']['id']==$game['away']['id'] || !ctype_digit((string)$game['id'])
        || !str_starts_with($game['pageUrl']??'','/matches/')) return null;
    return ['id'=>'fotmob-'.$game['id'],'competition'=>$competition,'home'=>$fixture['home'],'away'=>$fixture['away'],
        'kickoff'=>gmdate(DATE_ATOM,$fixture['kickoff']),'score'=>array_values($fixture['actual']),
        'source'=>'https://www.fotmob.com'.$game['pageUrl'],
        'fotmobTeamIds'=>['home'=>$game['home']['id'],'away'=>$game['away']['id']],
        'story'=>['summaryOnly'=>true,'shots'=>[],'reviews'=>[],'goals'=>[],'events'=>[],'points'=>[],
            'added'=>[0,0,0,0],'finalStats'=>[[],[]],'post'=>null]];
}

function fm_collect_days(array $cfg,string $competition,DateTimeImmutable $now,?callable $fetcher=null,?array $calendar=null,?callable $details=null):array {
    if (!in_array($competition,fm_competitions(),true)) return ['status'=>'unsupported'];
    $dir=$cfg['storage_dir'];
    $path="$dir/matchday-view-$competition.json";
    $lock=fopen($path.'.lock','c');
    if (!$lock) return ['status'=>'lock-unavailable'];
    try {
        if (!flock($lock,LOCK_EX|LOCK_NB)) return ['status'=>'running'];
        $cfg['_lineup_deadline']=$cfg['_finishDeadline']??microtime(true)+12;
        $cfg['_finishPoll']=true;
        $cfg['_matchdayBudget']=(object)['remaining'=>4];
        $list=$calendar??fm_league_index($cfg,$competition,$now,$fetcher);
        // The competition page sometimes lags behind the final whistle.
        // Only promote a late live row after verifying the exact detail page.
        if (isset(DC_FEEDS[$competition])) {
            $checks=0;
            foreach ($list as $key=>$game) {
                $s=$game['status']??[];
                $age=$now->getTimestamp()-(strtotime($s['utcTime']??'')?:0);
                if (empty($s['ongoing']) || !empty($s['finished']) || !empty($s['cancelled'])
                    || $age<5400 || $age>21600 || empty($game['id']) || empty($game['pageUrl'])) continue;
                if (++$checks>2) break;
                $url='https://www.fotmob.com'.explode('#',$game['pageUrl'])[0];
                try { $detail=pp_public_page($url,$cfg,$now,$fetcher)['page']; }
                catch (Throwable $e) { continue; }
                $status=$detail['header']['status']??[];
                if (($detail['general']['matchId']??0)!=$game['id'] || empty($status['finished'])
                    || empty($detail['general']['finished']) || !empty($status['awarded']) || !empty($status['cancelled'])
                    || strtotime($status['utcTime']??'')!==strtotime($s['utcTime'])
                    || ($detail['general']['parentLeagueId']??$detail['general']['leagueId']??null)!=DC_FEEDS[$competition][0]
                    || !fm_same($detail['general']['homeTeam']['name']??'',$game['home']['name']??'')
                    || !fm_same($detail['general']['awayTeam']['name']??'',$game['away']['name']??'')) continue;
                $list[$key]['status']=$status;
            }
        }
        $stages=[];
        if (in_array($competition,FR_EUROPE,true)) {
            foreach (pp_read("$dir/state.json")['matches']??[] as $m)
                if (($m['competitionId']??null)===$competition && isset($m['reviewStage']['stage'],$m['reviewStage']['leg'])) $stages[]=$m;
        }
        $group=fm_day_groups($list,$competition,$now,$stages)[0]??null;
        if (!$group) return ['status'=>'waiting-for-day'];
        $closed=fm_rounds($cfg,$competition)[0]??null;
        if ($closed && $closed['season']===$group['season'] && $closed['round']===$group['round'] &&
            !array_diff_key($group['games'],array_column($closed['matches'],null,'id'))) return ['status'=>'archived'];
        $cache=pp_read($path);
        $previous=$cache['visible']??[];
        $same=($previous['season']??null)===$group['season'] && ($previous['round']??null)===$group['round'];
        $saved=$same?array_column($previous['matches'],null,'id'):[];
        // A temporarily truncated fixture feed must not remove an earlier matchday.
        $matches=array_diff_key($saved,$group['games']);
        $attempts=[];$pending=[];$signatures=[];$deferred=[];
        if ($same) $signatures=array_intersect_key($cache['signatures']??[],$matches);
        foreach ($group['games'] as $id=>$game) {
            $s=$game['status'];
            $fixture=['home'=>$game['home']['name']??'','away'=>$game['away']['name']??'',
                'kickoff'=>strtotime($s['utcTime']),'sourceStatus'=>$s['reason']['short']];
            if ($fixture['sourceStatus']==='FT') {
                if (!preg_match('/^(\d+)\s*-\s*(\d+)$/D',$s['scoreStr']??'',$parts)) continue;
                $fixture['actual']=fr_score([(int)$parts[1],(int)$parts[2]]);
            }
            $signatures[$id]=[$s['reason']['short'],$s['scoreStr']??null,$s['reason']['penalties']??null];
            $old=$saved[$id]??null;
            if ($old && strtotime($old['kickoff'])===$fixture['kickoff'] &&
                $old['home']===$fixture['home'] && $old['away']===$fixture['away'] &&
                ($cache['signatures'][$id]??null)===$signatures[$id] &&
                (!isset($fixture['actual']) || fr_score($old['score'])===$fixture['actual'])) {
                $matches[$id]=$old;
                if (!empty($old['provisional'])) {
                    if ($now->getTimestamp()-strtotime($old['verifiedAt']??'')<120) continue;
                } elseif (!isset(DC_FEEDS[$competition]) || !empty($old['story']['points'])) continue;
                if (!empty($old['story']['summaryOnly'])) {
                    $lastTry=$cache['attempts'][$id]??$cache['deferred'][$id]??0;
                    $retry=$now->getTimestamp()-$fixture['kickoff']<21600?45:3600;
                    if ($now->getTimestamp()-$lastTry<$retry) { $deferred[$id]=$lastTry; continue; }
                } else {
                    $retry=$now->getTimestamp()-$fixture['kickoff']<86400?600:86400;
                    if ($now->getTimestamp()-strtotime($old['verifiedAt']??'')<$retry) continue;
                }
            }
            $attempts[$id]=$cache['attempts'][$id]??0;
            $pending[$id]=$fixture;
        }
        // New finals first, but rotate retries for graphs published later.
        uksort($attempts,static fn($a,$b)=>$attempts[$a]<=>$attempts[$b] ?: $pending[$b]['kickoff']<=>$pending[$a]['kickoff']);
        foreach (array_slice($attempts,0,3,true) as $id=>$_) {
            if (microtime(true)>$cfg['_lineup_deadline']-1) break;
            $attempts[$id]=$now->getTimestamp();
            $match=null;
            try {
                $match=fm_fetch_detail($cfg,$competition,$pending[$id],$group['games'][$id],$now,$fetcher);
            } catch (Throwable $e) { error_log('Finished day '.$id.': '.$e->getMessage()); }
            if (!$match && empty($matches[$id]['provisional'])) {
                // The whistle has gone and the score is verified: do not wait for a slow detail page.
                try { $match=gd_match($cfg,$competition,$pending[$id],$group['games'][$id],$now,$details); }
                catch (Throwable $e) { error_log('Finished day detail '.$id.': '.$e->getMessage()); }
            }
            if ($match) {
                $match['verifiedAt']=$now->format(DATE_ATOM);
                $matches[$id]=$match;
                unset($attempts[$id]);
            }
        }
        // Include all verified FT scores even if the request budget was used up.
        // Keep the detail queue until the timeline is available.
        foreach ($pending as $id=>$fixture) {
            if (isset($matches[$id])) continue;
            $summary=fm_cup_score($competition,$fixture,$group['games'][$id]);
            if ($summary) $matches[$id]=$summary+['verifiedAt'=>$now->format(DATE_ATOM)];
        }
        foreach ($matches as $id=>&$match) if (isset($group['rounds'][$id])) $match['round']=$group['rounds'][$id];
        unset($match);
        if ($matches) {
            usort($matches,static fn($a,$b)=>strcmp($a['kickoff'],$b['kickoff']));
            $previous=['competition'=>$competition,'season'=>$group['season'],'round'=>$group['round'],
                'complete'=>false,'start'=>$group['start'],'matches'=>$matches];
        }
        $next=['visible'=>$previous,'attempts'=>$attempts,'signatures'=>$signatures];
        if (!empty($deferred)) $next["deferred"]=$deferred;
        if (($cache['visible']??[])===$previous && isset($cache['evidence'])) {
            $next['evidence']=$cache['evidence'];
        } elseif (!isset(DC_FEEDS[$competition]) && !empty($previous['matches'])) {
            $rows=fr_verified_rows(array_replace($previous,['matches'=>array_values(array_filter($previous['matches'],static fn($m)=>empty($m['provisional']) && !isset($m['round'])))]),pp_read("$dir/state.json"),$now->getTimestamp());
            if ($rows) $next['evidence']=['season'=>$previous['season'],'round'=>$previous['round'],
                'evaluatedAt'=>$now->format(DATE_ATOM),'completedAfter'=>$now->getTimestamp(),'matches'=>$rows];
        }
        if ($cache!==$next) {
            pp_write($path,$next);
            $GLOBALS['fr_epoch'][$dir]=($GLOBALS['fr_epoch'][$dir]??0)+1;
        }
        return ['status'=>'daily','matches'=>count($matches),'pending'=>count($attempts)];
    } finally { fclose($lock); }
}

// Advance on each actual cron invocation. A skipped minute or a schedule
// divisible by three must not permanently skip the same competitions.
function fm_next_day_competition(array $cfg):string {
    $path=$cfg['storage_dir'].'/matchday-cursor.json';
    $lock=fopen($path.'.lock','c');
    if (!$lock) throw new RuntimeException('Matchday cursor unavailable');
    try {
        if (!flock($lock,LOCK_EX)) throw new RuntimeException('Matchday cursor busy');
        $idx=abs((int)(pp_read($path)['next']??0))%count(fm_competitions());
        pp_write($path,['next'=>($idx+1)%count(fm_competitions())]);
        return fm_competitions()[$idx];
    } finally { fclose($lock); }
}

// Prefer matches around full time. Cron still scans every league independently.
function fm_fast_tick(array $cfg,DateTimeImmutable $now,?string $preferred=null,?callable $fetcher=null):array {
    $dir=$cfg['storage_dir'];
    $file="$dir/finished-poll.json";
    $lock=fopen($file.'.lock','c');
    if (!$lock) return [];
    try {
        if (!flock($lock,LOCK_EX|LOCK_NB)) return [];
        $clock=pp_read($file);
        $ts=$now->getTimestamp();
        if ($ts-($clock['last']??0)<15) return [];
        $due=[];
        $active=[];
        foreach (pp_read("$dir/state.json")['matches']??[] as $m) {
            $age=$ts-(strtotime($m['kickoff']??'')?:0);
            if ($age>=5400 && $age<=14400) $active[$m['competitionId']??'']=true;
        }
        foreach (fm_competitions() as $id) {
            [$num,$slug]=pp_public_leagues()[$id];
            $url="https://www.fotmob.com/leagues/$num/fixtures/$slug";
            $idx=pp_read("$dir/players-public-".hash('sha256',$url).'.json');
            $cache=pp_read("$dir/matchday-view-$id.json");
            $saved=array_column($cache['visible']['matches']??[],null,'id');
            $priority=empty($cache['attempts'])?0:2;
            if (empty($idx['page']['fixtures']['allMatches']) && isset($active[$id])) $priority=3;
            foreach ($idx['page']['fixtures']['allMatches']??[] as $game) {
                $status=$game['status']??[];
                $age=$ts-(strtotime($status['utcTime']??'')?:0);
                if ($age<5400 || $age>21600 || !empty($status['cancelled']) || !empty($status['postponed'])) continue;
                if (!isset($saved['fotmob-'.($game['id']??'')])) $priority=3;
            }
            $elapsed=$ts-($clock['at'][$id]??0);
            if ($elapsed<45) continue;
            if (!$priority && $preferred!==$id && $elapsed<600) continue;
            $due[$id]=($priority?400:0)+min($elapsed,900)+($preferred===$id?950:0);
        }
        if (!$due) return [];
        arsort($due);
        $clock['last']=$ts;
        $result=[];
        // Several competitions can finish in the same minute. Cron has room for all of them.
        $cli=PHP_SAPI==='cli' && !$fetcher;
        $deadline=microtime(true)+($cli?24:10);
        foreach (array_slice(array_keys($due),0,$cli?8:3) as $id) {
            if (microtime(true)>$deadline-2) break;
            $clock['at'][$id]=$ts;
            pp_write($file,$clock);
            try {
                $result[$id]=fm_collect_days(['_finishDeadline'=>$deadline]+$cfg,$id,$now,$fetcher);
            } catch (Throwable $e) {error_log("Final check $id: ".$e->getMessage());}
        }
        return $result;
    } finally {fclose($lock);}
}

function fm_display_rounds(array $cfg):array {
    return gd_apply(fm_archive_rounds($cfg),$cfg['storage_dir']);
}

function fm_archive_rounds(array $cfg):array {
    $initial=pp_read(__DIR__.'/../assets/finished-days-initial.json');
    $rounds=array_column(fm_rounds($cfg),null,'competition');
    foreach (fm_competitions() as $id) {
        $daily=pp_read($cfg['storage_dir']."/matchday-view-$id.json")['visible']??[];
        $seed=$initial[$id]??null;
        if ($seed && (empty($daily['matches']) || ($daily['round']!==$seed['round'] && $daily['start']<$seed['start']))) {
            $daily=$seed;
        } elseif ($seed && $seed['season']===$daily['season'] && $seed['round']===$daily['round']) {
            // Prefer current source corrections and deduplicate by FotMob ID.
            $rows=array_column($seed['matches'],null,'id');
            foreach ($daily['matches'] as $match) {
                $existing=$rows[$match['id']]??null;
                if ($existing && $existing['score']===$match['score'] && $existing['kickoff']===$match['kickoff']
                    && !empty($existing['story']['points']) && empty($match['story']['points'])) continue;
                $rows[$match['id']]=$match;
            }
            $daily['matches']=array_values($rows);
        }
        if (empty($daily['matches'])) continue;
        $old=$rounds[$id]??null;
        if ($old && $old['season']>$daily['season']) continue;
        if ($old && $old['season']===$daily['season']) {
            if ($old['round']===$daily['round']) {
                $rows=array_column($old['matches'],null,'id');
                foreach ($daily['matches'] as $m) $rows[$m['id']]??=$m;
                $rounds[$id]['matches']=array_values($rows);
                continue;
            }
            if (str_starts_with($old['round'],'week-') && str_starts_with($daily['round'],'week-')) {
                if ((int)substr($old['round'],5)>(int)substr($daily['round'],5)) continue;
            } elseif ($old['completedAfter']>=$daily['start']) continue;
        }
        $rounds[$id]=$daily;
    }
    return array_values($rounds);
}

/* Crest of a club in the results archive by its FotMob number, kept on the site after the first request.
 * Only clubs that are in the archive are served, so this cannot be used to fetch anything else. */
function fm_team_logo(array $cfg,string $id,?callable $get=null):?string {
    if (!preg_match('/^[1-9]\d{0,7}$/D',$id)) return null;
    $file=dc_dir($cfg)."/fotmob-$id.png";
    if (is_file($file)) return $file;
    $miss="$file.miss";
    if (is_file($miss) && time()-filemtime($miss)<3600) return null;
    $known=false;
    foreach (fm_archive_rounds($cfg) as $round) foreach ($round['matches'] as $m)
        if (in_array($id,array_map('strval',$m['fotmobTeamIds']??[]),true)) { $known=true;break 2; }
    if (!$known) return null;
    $bytes=($get??'fm_fetch_logo')("https://images.fotmob.com/image_resources/logo/teamlogo/$id.png");
    if (strlen($bytes)<100 || strlen($bytes)>524288 || !str_starts_with($bytes,"\x89PNG\r\n\x1a\n")
        || !str_ends_with($bytes,hex2bin('0000000049454e44ae426082'))) { @touch($miss);return null; }
    $tmp=$file.'.'.bin2hex(random_bytes(4));
    if (file_put_contents($tmp,$bytes)!==strlen($bytes) || !rename($tmp,$file)) { @unlink($tmp);return null; }
    @unlink($miss);
    return $file;
}
function fm_fetch_logo(string $url):string {
    if (!function_exists('curl_init')) {
        return (string)@file_get_contents($url,false,stream_context_create(['http'=>['timeout'=>4,'follow_location'=>0]]),0,524289);
    }
    $ch=curl_init($url);$data='';
    curl_setopt_array($ch,[CURLOPT_TIMEOUT=>4,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
        CURLOPT_WRITEFUNCTION=>static function($ch,$chunk)use(&$data){
            if (strlen($data)+strlen($chunk)>524288) return 0;
            $data.=$chunk;return strlen($chunk);
        }]);
    return curl_exec($ch)&&curl_getinfo($ch,CURLINFO_HTTP_CODE)===200?$data:'';
}
