<?php
declare(strict_types=1);

const FR_COMPETITIONS = ['tr.1','en.1','es.1','de.1','it.1','pt.1','fr.1','ucl','uel','uecl'];
require_once __DIR__.'/availability.php';
require_once __DIR__.'/score-calibration.php';
function fr_supported(string $id):bool{return in_array($id,FR_COMPETITIONS,true)||isset(DC_FEEDS[$id]);}
require_once __DIR__.'/video-review.php';
const FR_EUROPE = ['ucl','uel','uecl'];
const FR_NEUTRAL = ['home'=>0.0,'away'=>0.0,'pressure'=>0.0,'rest'=>0.0,'schedule'=>0.0,'club'=>0.0];

function fr_score($value): ?array {
    if (!is_array($value)) return null;
    $h = $value['home'] ?? $value[0] ?? null;
    $a = $value['away'] ?? $value[1] ?? null;
    return is_int($h) && is_int($a) && min($h,$a)>=0 && max($h,$a)<=30 ? ['home'=>$h,'away'=>$a] : null;
}

function fr_stage(string $round, bool $requireLeg = true): ?array {
    $v = strtolower($round);
    if (str_contains($v,'qualif')) return null;
    $counts = ['playoff'=>8,'round-of-16'=>8,'quarter-final'=>4,'semi-final'=>2,'final'=>1];
    $patterns = ['playoff'=>'play[- ]?offs?','round-of-16'=>'round[- ]of[- ]16|last[- ]16|achtelfinale',
        'quarter-final'=>'quarter[- ]?finals?|viertelfinale','semi-final'=>'semi[- ]?finals?|halbfinale','final'=>'finale?'];
    foreach ($patterns as $stage=>$pattern) {
        if (!preg_match('/\b(?:'.$pattern.')\b/', $v)) continue;
        if ($stage==='final') return ['stage'=>$stage,'leg'=>1,'count'=>1];
        if (!preg_match('/\b(?:leg[- ]*([12])|([12])(?:st|nd)\s+leg|(?:first|second)\s+leg|hinspiel|rückspiel)\b/iu', $v, $m)) {
            return $requireLeg ? null : ['stage'=>$stage,'leg'=>null,'count'=>$counts[$stage]];
        }
        $leg = (int)(($m[1] ?? '') ?: ($m[2] ?? 0));
        if (!$leg) $leg = preg_match('/^(?:second|rückspiel)/iu', $m[0]) ? 2 : 1;
        return ['stage'=>$stage,'leg'=>$leg,'count'=>$counts[$stage]];
    }
    return null;
}

function fr_video_week(array $match): ?int {
    $week = (int)($match['seasonRound'] ?? $match['weeklyRound'] ?? 0);
    $raw = trim((string)($match['round'] ?? ''));
    if (!$week && preg_match('/^(?:matchday|week|round)\s+(\d+)$/i', $raw, $parts)) $week = (int)$parts[1];
    if (!$week && preg_match('/^(\d+)\.?\s*(?:spieltag|hafta)$/iu', $raw, $parts)) $week = (int)$parts[1];
    return $week >= 1 && $week <= 50 ? $week : null;
}

function fr_video_round(array $match, string $storageDir): ?string {
    $competition = $match['competitionId'] ?? '';
    if(isset(DC_FEEDS[$competition])){
        $map=pp_read("$storageDir/cup-stages-$competition.json");
        $raw=trim((string)($map[$match['id']??'']??$match['round']??''));
        if(!$raw)return null;
        if(in_array($competition,DC_LEAGUES,true)&&($week=fr_video_week(['round'=>$raw])))return 'week-'.$week;
        return dc_round($raw)??strtolower($raw);
    }
    if (!in_array($competition, FR_COMPETITIONS, true)) return null;
    $raw = trim((string)($match['round'] ?? ''));
    $stage = $match['reviewStage'] ?? fr_stage($raw,false) ?? $match['videoStage'] ?? null;
    if ($stage) {
        $name = $stage['stage'];
        return $name === 'final' || empty($stage['leg']) ? $name : $name.'-leg-'.$stage['leg'];
    }
    if ($week = fr_video_week($match)) return 'week-'.$week;

    require_once __DIR__.'/season-data.php';
    $home = ss_id($match['home']['name'] ?? '');
    $away = ss_id($match['away']['name'] ?? '');
    $kickoff = strtotime($match['kickoff'] ?? '');
    if (!$home || !$away || !$kickoff) return null;
    static $bundled = null, $cached = [];
    $bundled ??= pp_read(__DIR__.'/../assets/seasons/2026-27.json');
    $file = "$storageDir/season-$competition.json";
    $cached[$file] ??= pp_read($file)['data'] ?? [];
    $providerId = (string)($match['espnEventId'] ?? '');
    foreach ([$cached[$file], $bundled[$competition] ?? []] as $season) {
        if (!empty($match['season']) && ($season['season'] ?? null) !== $match['season']) continue;
        foreach ($season['matches'] ?? [] as $row) {
            if ($row['home'] !== $home || $row['away'] !== $away || !empty($row['stage'])) continue;
            $calendarKickoff = strtotime($row['kickoff'] ?? '');
            $sameEvent = $providerId !== '' && $providerId === (string)($row['espnId'] ?? '');
            if (!$sameEvent && (!$calendarKickoff || abs($calendarKickoff - $kickoff) > 7200)) continue;
            $week = (int)($row['round'] ?? 0);
            if ($week >= 1 && $week <= 50) return 'week-'.$week;
        }
    }
    return null;
}

function fr_video_tie(array $fixture, array $matches, array $cfg, DateTimeImmutable $now): ?array {
    $competition = $fixture['competitionId'] ?? '';
    $round = fr_video_round($fixture,$cfg['storage_dir']);
    if (!$round) return null;
    if(isset(DC_FEEDS[$competition]) && !isset($cfg['video_knockout_rules'][$competition][$round])
        && !preg_match('/^(?:preliminary|round-(?:of-)?[0-9]+|quarter-final|semi-final|final)(?:-leg-[12])?$/D',$round))return null;
    if (isset(DC_FEEDS[$competition]) && (str_contains(strtolower($round),'group') || str_starts_with($round,'week-'))) return null;
    if ($round==='semi-final' && in_array($competition,['it.cup','en.efl','es.cup'],true)) return null;
    $policy = $cfg['video_knockout_rules'][$competition][$round] ?? null;
    if(isset(DC_FEEDS[$competition])&&!$policy&&!str_ends_with($round,'-leg-1')&&!str_starts_with($round,'group-')){
        $decider=match($competition){
            'sa.super','en.shield','fr.super','de.super','it.super'=>'penalties',
            'fr.cup','en.efl'=>$round==='final'||str_ends_with($round,'-leg-2')?'extra-time':'penalties',
            'it.cup'=>$round==='final'||str_ends_with($round,'-leg-2')?'extra-time':'penalties',
            'tr.super','en.fa','de.cup','es.super','es.cup'=>'extra-time',
            'tr.cup'=>preg_match('/^(?:preliminary|round-|quarter-final|semi-final|final)/',$round)?'extra-time':null,
            default=>null
        };
        if($decider)$policy=['format'=>str_ends_with($round,'-leg-2')?'second-leg':'single','decider'=>$decider];
    }
    if (in_array($competition,FR_EUROPE,true)) {
        if ($round === 'final') $policy = ['format'=>'single','decider'=>'extra-time'];
        elseif (preg_match('/^(playoff|round-of-16|quarter-final|semi-final)-leg-2$/D',$round))
            $policy = ['format'=>'second-leg','decider'=>'extra-time'];
    }
    if (!in_array($policy['decider'] ?? '',['extra-time','penalties'],true)) return null;
    $prior = [0,0];
    $cutoff = min(strtotime($fixture['kickoff'] ?? '') ?: 0,$now->getTimestamp());
    if ($policy['format'] === 'second-leg') {
        $firstRound = preg_replace('/-leg-2$/D','-leg-1',$round);
        if ($firstRound === $round) return null;
        $scores = [];
        foreach ($matches as $previous) {
            $when = strtotime($previous['kickoff'] ?? '');
            if (!$when || $when + 9000 > $cutoff || $cutoff - $when > (isset(DC_FEEDS[$competition])?90:35)*86400
                || ($previous['competitionId'] ?? '') !== $competition
                || ($previous['season'] ?? null) !== ($fixture['season'] ?? null)
                || !idl_team_same($previous['home']['name'] ?? '',$fixture['away']['name'])
                || !idl_team_same($previous['away']['name'] ?? '',$fixture['home']['name'])
                || fr_video_round($previous,$cfg['storage_dir']) !== $firstRound
                || !($score = fr_score($previous['result'] ?? null))) continue;
            $scores[$score['home'].':'.$score['away']] = [$score['away'],$score['home']];
        }
        $review = pp_read($cfg['storage_dir'].'/forecast-review-'.$competition.'.json');
        if (($review['season'] ?? '') === ($fixture['season'] ?? null)) {
            foreach ($review['rounds'][$firstRound]['matches'] ?? [] as $previous) {
                if (empty($previous['kickoff']) || $previous['kickoff'] + 9000 > $cutoff || $cutoff - $previous['kickoff'] > (isset(DC_FEEDS[$competition])?90:35)*86400
                    || !idl_team_same($previous['home'],$fixture['away']['name']) || !idl_team_same($previous['away'],$fixture['home']['name'])
                    || !($score = fr_score($previous['result']['score'] ?? null))) continue;
                $scores[$score['home'].':'.$score['away']] = [$score['away'],$score['home']];
            }
        }
        if (count($scores) !== 1) return null;
        $prior = reset($scores);
    } elseif ($policy['format'] !== 'single') return null;
    return ['decider'=>$policy['decider'],'prior'=>$prior,'maxChanges'=>$policy['maxChanges']??(in_array($competition,FR_EUROPE,true)||$competition==='tr.cup'?6:5)];
}

function fr_context(array $m,array $history,DateTimeImmutable $now): array {
    $comp=$m['competitionId']; $kick=strtotime($m['kickoff']??'');
    if (!$kick || !fr_supported($comp)) return [];
    $cup=in_array($comp,['ucl','uel','uecl'],true);
    $round=(int)($m['seasonRound']??$m['weeklyRound']??0);
    if (!$round && preg_match('/^(?:matchday|week|round)\s+(\d+)$/i', trim($m['round']??''),$match)) $round=(int)$match[1];
    $stage=$m['reviewStage']??($cup?fr_stage($m['round']??''):null);
    if(isset(DC_FEEDS[$comp])&&!in_array($comp,DC_LEAGUES,true)){
        [$label,$leg]=array_pad(explode('-leg-',($m['round']??'')?:'knockout',2),2,null);
        $stage=['stage'=>$label,'leg'=>$leg?(int)$leg:null];
    }
    $tables=$m['analysis']['iddaa']['tables']??[];
    $context=['round'=>$round?:null,'stage'=>$stage['stage']??($cup?'unverified':'league'),'leg'=>$stage['leg']??null];
    $previous=['home'=>null,'away'=>null]; $next=$previous; $aggregate=null;
    $cut=min($now->getTimestamp(),$kick);
    $clubs=array_map('pp_club_key',['home'=>$m['home'],'away'=>$m['away']]);
    foreach ($history as $g) {
        $other=strtotime($g['kickoff']??''); if (!$other||$other===$kick||abs($other-$kick)>35*86400) continue;
        $gclubs=[pp_club_key($g['home']),pp_club_key($g['away'])];
        foreach ($clubs as $s=>$club) if (in_array($club,$gclubs,true)) {
            if ($other+9000<$cut && fr_score($g['result']??null)) $previous[$s]=max($previous[$s]??0,$other);
            if ($other>$kick && empty($g['scheduleProvisional'])) $next[$s]=min($next[$s]??PHP_INT_MAX,$other);
        }
        if (($stage['leg']??null)===2 && ($g['reviewStage']['leg']??null)===1 && $g['reviewStage']['stage']===$stage['stage'] &&
            $g['competitionId']===$comp && $g['season']===$m['season'] && $gclubs===[$clubs['away'],$clubs['home']] && $other+9000<$cut && ($score=fr_score($g['result']??null))) {
            $aggregate=['home'=>$score['away'],'away'=>$score['home']];
        }
    }
    foreach ($clubs as $s=>$club) {
        $t=$tables[$s]??[]; $played=$t['played']??null;
        $total=$cup?($comp==='uecl'?6:8):max(0,((int)($t['teams']??0)-1)*2);
        $remaining=$played!==null&&$total>0&&(!$stage||($stage['stage']??'')==='league-phase')?max(0,$total-(int)$played):null;
        $pressure=null;
        if ($remaining!==null&&$remaining>0) {
            if ($cup && isset($t['gapTop8'],$t['gapTop24'])) {
                $near=min(abs($t['gapTop8']),abs($t['gapTop24']));
                $pressure=(1-min(1,$remaining/8))*(1-min(1,$near/max(3,$remaining*3)));
                $context['stage']='league-phase';
            } elseif (!$cup && isset($t['motivation'])) $pressure=(float)$t['motivation']*(1-min(1,$remaining/18));
        }
        if ($aggregate) $pressure=max(-1,min(1,($aggregate[$s==='home'?'away':'home']-$aggregate[$s])/2));
        $context[$s]=['rank'=>$t['rank']??null,'points'=>$t['points']??null,'remaining'=>$remaining,'gapTop'=>$t['gapTop']??null,
            'gapEurope'=>$t['gapEurope']??null,'gapDrop'=>$t['gapDrop']??null,'gapTop8'=>$t['gapTop8']??null,'gapTop24'=>$t['gapTop24']??null,
            'pressure'=>$pressure,'restDays'=>$previous[$s]===null?null:round(($kick-$previous[$s])/86400,2),
            'nextMatchDays'=>$next[$s]===null?null:round(($next[$s]-$kick)/86400,2)];
    }
    $diff=static function(string $key)use($context):float {
        $h=$context['home'][$key];$a=$context['away'][$key];
        return $h!==null&&$a!==null?(float)$h-(float)$a:0.0;
    };
    $context['features']=['pressure'=>max(-1,min(1,$diff('pressure'))),'rest'=>max(-1,min(1,$diff('restDays')/4)),
        'schedule'=>max(-1,min(1,$diff('nextMatchDays')/4))];
    if ($aggregate) $context['firstLegAggregate']=$aggregate;
    return $context;
}

function fr_rates(array $base,array $features,array $weights):array {
    $weights += FR_NEUTRAL;
    $contrast=$weights['pressure']*($features['pressure']??0)+$weights['rest']*($features['rest']??0)+$weights['schedule']*($features['schedule']??0);
    return ['home'=>max(.2,min(4.5,$base['home']*exp($weights['home']+$contrast+$weights['club']*($features['clubHome']??0)))),
        'away'=>max(.2,min(4.5,$base['away']*exp($weights['away']-$contrast+$weights['club']*($features['clubAway']??0))))];
}

function fr_recent_review_rows(array $rounds, int $cutoff, ?string $competition = null): array {
    $closed = array_filter($rounds, fn($r)=>(strtotime($r['evaluatedAt'] ?? '') ?: PHP_INT_MAX) <= $cutoff);
    uasort($closed, fn($a,$b)=>$a['completedAfter'] <=> $b['completedAfter']);
    if ($competition !== null) {
        $rows = [];
        foreach (array_slice($closed,-6) as $round) foreach ($round['matches'] as $row)
            $rows[] = $row + ['competitionId'=>$competition,'reviewedAt'=>$round['evaluatedAt'],'round'=>$round['round']];
        return $rows;
    }
    return array_merge(...array_column(array_slice($closed,-6), 'matches'));
}

function fr_global_review_rows(string $dir, int $cutoff): array {
    static $records = [];
    $epoch=$GLOBALS['fr_epoch'][$dir]??0;
    static $loaded=[];
    if(($loaded[$dir]??-1)!==$epoch){unset($records[$dir]);$loaded[$dir]=$epoch;}
    if (!isset($records[$dir])) foreach (array_merge(FR_COMPETITIONS,defined('DC_FEEDS')?array_keys(DC_FEEDS):[]) as $competition) {
        $review=pp_read("$dir/forecast-review-$competition.json");
        $rounds=$review['rounds']??[];
        $partial=pp_read("$dir/matchday-view-$competition.json")['evidence']??null;
        // Only confirmed matches contribute to team form. Full-round training stays separate.
        if ($partial && !isset($rounds[$partial['round']]) &&
            ($review['season']??$partial['season'])===$partial['season']) $rounds[$partial['round']]=$partial;
        $records[$dir][$competition]=$rounds;
    }
    $all = [];
    foreach ($records[$dir] as $competition=>$rounds) $all[] = fr_recent_review_rows($rounds,$cutoff,$competition);
    return array_merge(...$all);
}

function fr_club_features(array $match, array $overall, array $scoped, bool $explain = false): array {
    static $same = [];
    $sides = ['home','away']; $notes = []; $sources = [];
    foreach ($sides as $side) {
        $club = (string)$match[$side]['name'];
        foreach (['overall'=>$overall,'competition'=>$scoped] as $scope=>$rows) {
            $n = 0; $scored = 0.0; $allowed = 0.0;
            foreach ($rows as $row) {
                if (!$row['prediction']) continue;
                $home = $row['home'];
                $away = $row['away'];
                $venue = ($same[$club][$home] ??= idl_team_same($club,$home)) ? 'home'
                    : (($same[$club][$away] ??= idl_team_same($club,$away)) ? 'away' : null);
                if (!$venue) continue;
                $other = $venue === 'home' ? 'away' : 'home';
                $weight=1.0;
                $src=$row['competitionId']??'';
                $knockout=static fn($id)=>isset(DC_FEEDS[$id])&&!in_array($id,DC_LEAGUES,true);
                if($scope==='overall' && $src!==($match['competitionId']??'') && ($knockout($src)||$knockout($match['competitionId']??''))){
                    // One-off cup games and rotated squads are weaker evidence outside that tournament.
                    $super=str_ends_with($src,'.super')||$src==='en.shield';
                    $weight=$knockout($src) ? ($super ? .35 : .55) : .75;
                    $age=max(0,(strtotime($match['kickoff']??'')-($row['kickoff']??0))/86400);
                    $weight*=pow(.5,$age/120);
                }
                $n+=$weight;
                $attack = max(-2,min(2,$row['result']['score'][$venue]-$row['prediction']['base'][$venue]));
                $defence = max(-2,min(2,$row['result']['score'][$other]-$row['prediction']['base'][$other]));
                $attack*=$weight;$defence*=$weight;
                $scored += $attack;
                $allowed += $defence;
                if ($explain && $scope === 'overall' && isset($row['competitionId'])) {
                    $source = &$sources[$row['competitionId']][$side];
                    $source ??= ['sample'=>0,'attack'=>0.0,'defence'=>0.0,'latest'=>null];
                    $source['sample']++;
                    $source['attack'] += $attack;
                    $source['defence'] += $defence;
                    if (!$source['latest'] || $row['kickoff'] > $source['latest']['kickoff'])
                        $source['latest'] = array_intersect_key($row,array_flip(['home','away','kickoff','reviewedAt','round']));
                    unset($source);
                }
            }
            $notes[$side][$scope] = ['sample'=>$n,'attack'=>$scored/($n+5),'defence'=>$allowed/($n+5)];
        }
    }
    $feature = function($side,$other) use($notes): float {
        $score = 0.0;
        foreach (['competition'=>.8,'overall'=>.2] as $scope=>$share)
            $score += $share*($notes[$side][$scope]['attack']+$notes[$other][$scope]['defence'])/2;
        return max(-1,min(1,$score));
    };
    $features = ['clubHome'=>$feature('home','away'),'clubAway'=>$feature('away','home')];
    if (!$explain) return $features;
    foreach ($sources as &$clubs) foreach ($clubs as $side=>&$note) {
        $denominator = $notes[$side]['overall']['sample']+5;
        $note['attackLog'] = .09*.2*$note['attack']/(2*$denominator);
        $note['defenceLog'] = .09*.2*$note['defence']/(2*$denominator);
        unset($note['attack'],$note['defence']);
    }
    unset($note,$clubs);
    return $features + ['sources'=>$sources];
}

function fr_latest_review(string $dir, string $competition, array $current): ?array {
    $latest = null;
    $consider = static function (array $report) use (&$latest): void {
        foreach ($report['rounds'] ?? [] as $round) {
            if (!isset($round['completedAfter']) || empty($round['evaluatedAt']) || empty($round['matches'])) continue;
            if ($latest && $round['completedAfter'] <= $latest['completedAfter']) continue;
            $latest = $round + ['season' => $report['season'] ?? null];
        }
    };
    $consider($current);
    if (!$latest) foreach (glob("$dir/forecast-review-$competition-*.json") ?: [] as $archive) {
        $consider(pp_read($archive));
    }
    if (!$latest) return null;
    return fr_public_round(vr_round($latest,$dir,$competition));
}

function fr_public_round(array $round): array {
    return array_intersect_key($round, array_flip(['round','completedAfter','evaluatedAt','void','season','buildVersion'])) +
        ['results' => array_map(static fn($m) => [
            'home' => $m['home'], 'away' => $m['away'], 'kickoff' => $m['kickoff'] ?? null,
            'actual' => fr_score($m['result']['score'] ?? null),
        ] + vr_public_fields($m), $round['matches'])];
}

function fr_archive_rows(array $round, array $state, int $cutoff): array {
    if (empty($round['complete']) || $round['completedAfter'] > $cutoff) return [];
    return fr_verified_rows($round,$state,$cutoff);
}

function fr_verified_rows(array $round,array $state,int $cutoff):array {
    $pair = static fn($home,$away) => pp_shared_fixture_team(['name'=>$home]).'|'.pp_shared_fixture_team(['name'=>$away]);
    $predictions = [];
    foreach ($state['predictions']??[] as $p) {
        if (($p['competitionId']??null) !== $round['competition'] || ($p['season']??$round['season']) !== $round['season']) continue;
        $predictions[$pair($p['home']['name'],$p['away']['name'])][] = $p;
    }
    $week = str_starts_with($round['round'],'week-') ? (int)substr($round['round'],5) : 0;
    $rows = [];
    foreach ($round['matches'] as $match) {
        $kick = strtotime($match['kickoff']??'')?:0;
        $score = fr_score($match['score']??null);
        if (!$kick || $kick >= $cutoff || !$score || $match['competition'] !== $round['competition']) return [];
        $best = null;
        foreach ($predictions[$pair($match['home'],$match['away'])]??[] as $p) {
            $distance = abs((strtotime($p['kickoff']??'')?:0)-$kick);
            $predictionWeek = (int)($p['seasonRound']??$p['weeklyRound']??0);
            if ($week && $predictionWeek && $week !== $predictionWeek) continue;
            if ($distance > ($week && $week === $predictionWeek ? 86400 : 7200)) continue;
            $snapshot = fr_snapshot($p,$kick);
            if ($snapshot && (!$best || $snapshot['at'] > $best['at'] ||
                ($snapshot['at'] === $best['at'] && strcmp($snapshot['id'],$best['id'])<0))) $best=$snapshot;
        }
        $rows[] = ['home'=>$match['home'],'away'=>$match['away'],'kickoff'=>$kick,'prediction'=>$best,
            'result'=>['score'=>$score,'source'=>'FotMob · verified archive','eventId'=>null,'stats'=>null]];
    }
    return $rows;
}

function fr_visible_review(array $cfg, string $competition, array $current, DateTimeImmutable $now): ?array {
    $dir = $cfg['storage_dir'];
    $latest = fr_latest_review($dir,$competition,$current);
    require_once __DIR__.'/finished-matches.php';
    $archive = fm_rounds($cfg,$competition)[0]??null;
    if (!$archive || ($latest && ($latest['completedAfter'] >= $archive['completedAfter'] ||
        ($latest['season'] === $archive['season'] && $latest['round'] === $archive['round'])))) return $latest;
    $rows = fr_archive_rows($archive,pp_read("$dir/state.json"),$now->getTimestamp());
    return $rows ? fr_public_round(array_replace($archive,['matches'=>vr_attach($rows,$dir,$competition),'void'=>$archive['void']??0])) : $latest;
}

function fr_model(string $dir,string $comp,string $family):array {
    return pp_read("$dir/forecast-review-$comp.json")['models'][$family]??[];
}

function fr_learning_phase(string $competition, string $stage): string {
    if(in_array($competition,DC_LEAGUES,true))return 'league';
    if(isset(DC_FEEDS[$competition]))return explode('-leg-',$stage?:'knockout',2)[0];
    if (!in_array($competition,['ucl','uel','uecl'],true)) return 'league';
    return in_array($stage,['playoff','round-of-16','quarter-final','semi-final','final','knockout'],true) ? $stage : 'league-phase';
}

function fr_studio_stage(string $dir, array $match, int $kickoff): string {
    static $cache = [];
    $cache[$dir] ??= pp_read("$dir/state.json")['matches']??[];
    foreach ($cache[$dir] as $fixture) {
        if (($fixture['competitionId']??'')!==$match['competitionId'] || abs((strtotime($fixture['kickoff']??'')?:0)-$kickoff)>1800) continue;
        if (!idl_same_meeting($fixture['home']['name'],$fixture['away']['name'],$match['home']['name'],$match['away']['name'])) continue;
        return $fixture['reviewStage']['stage']??fr_stage($fixture['round']??'')['stage']??'';
    }
    return '';
}

function fr_early_evidence(string $dir, string $comp, string $phase, int $cutoff): array {
    $rounds = pp_read("$dir/forecast-review-$comp.json")['rounds'] ?? [];
    static $archive = [];
    if (!isset($archive[$dir][$comp])) {
        $archive[$dir][$comp] = [];
        $paths = glob("$dir/forecast-review-$comp-*.json") ?: [];
        rsort($paths);
        foreach (array_slice($paths,0,2) as $path) array_push($archive[$dir][$comp], ...array_values(pp_read($path)['rounds'] ?? []));
    }
    $rounds = [...array_values($rounds), ...$archive[$dir][$comp]];
    usort($rounds, fn($a,$b)=>$b['completedAfter'] <=> $a['completedAfter']);
    $sum = ['home'=>0.0,'away'=>0.0];
    $sample = 0; $weight = 0.0; $last = null; $clubs = []; $factors = []; $direction = 0.0; $draws = 0.0; $examples=[];$shadowGain=0.;$shadowCount=0;
    foreach (array_slice($rounds,0,24) as $round) {
        $at = strtotime($round['evaluatedAt'] ?? '');
        if (!$at || $at > $cutoff || $round['completedAfter'] > $cutoff || $cutoff-$round['completedAfter'] > 730*86400) continue;
        $roundPhase = fr_learning_phase($comp,explode('-leg-',$round['round'],2)[0]);
        $phaseWeight = $phase === $roundPhase ? 1.0 : (($phase === 'league-phase' || $roundPhase === 'league-phase') ? .18 : .55);
        foreach ($round['matches'] as $row) {
            if (!($p = $row['prediction'] ?? null)) continue;
            $score = $row['result']['score'];
            $base = $p['early']['baseline'] ?? $p['base'];
            $side = $score['home'] > $score['away'] ? 'home' : ($score['home'] < $score['away'] ? 'away' : 'draw');
            $residual = ['home'=>$score['home']-$base['home'],'away'=>$score['away']-$base['away']];
            $surprise = ($p['probabilities'][$side] ?? 1.0) < .12 && max(abs($residual['home']),abs($residual['away'])) > 2;
            $recency = exp(-floor(($cutoff-$round['completedAfter'])/86400)/180);
            if(min($base['home'],$base['away'])>0)
                $examples[]=[(int)$score['home'],(int)$score['away'],$base['home'],$base['away'],$round['completedAfter'],$recency*$phaseWeight];
            // Only evaluate a challenger that was frozen before this match.
            $trial=$p['early']['calibration']['challenger']??null;
            $rates=$p['early']['rates']??null;
            if($trial && $rates && ($p['at']??PHP_INT_MAX)<($row['kickoff']??0) &&
               ($trial['rho']||$trial['tempo']) && $phase===$roundPhase){
                $shadowGain+=log(sc_factor($score['home'],$score['away'],$rates['home'],$rates['away'],$trial));
                $shadowCount++;
            }
            $w = $recency * $phaseWeight * ($surprise ? .4 : 1.0);
            foreach ($sum as $key=>&$value) $value += $w*max(-1.6,min(1.6,$residual[$key]));
            unset($value);
            $direction += $w*(($score['home']<=>$score['away'])-($p['probabilities']['home']-$p['probabilities']['away']));
            $draws += $w*((int)($side==='draw')-$p['probabilities']['draw']);
            $clubs[] = $row;
            $weight += $w;
            $sample++;
            $last ??= $round['round'];
        }
        if (($round['earlyAssessment']['evaluated'] ?? 0) >= 5 && count($factors)<3)
            $factors[] = $round['earlyAssessment']['adjustedLogLoss']-$round['earlyAssessment']['baselineLogLoss'];
    }
    $confidence = $factors && array_sum($factors)/count($factors) > .015 ? .5 : 1.0;
    $edge=max(-.012,min(.012,.07*$direction/($weight+16)));
    $total=max(-.008,min(.008,-.06*$draws/($weight+16)));
    $trial=sc_fit($examples);
    $cal=['challenger'=>$trial,'verified'=>$shadowCount,'gain'=>round($shadowGain,5)];
    if($shadowCount>=40 && $shadowGain>log(3.))$cal+=$trial;
    return ['calibration'=>$cal,'sample'=>$sample,'through'=>$last,'confidence'=>$confidence,'clubs'=>$clubs,'competitionLog'=>[
        'home'=>max(-.045,min(.045,.16*$sum['home']/($weight+16)+$edge+$total)),
        'away'=>max(-.045,min(.045,.16*$sum['away']/($weight+16)-$edge+$total))]];
}

// Priors: Football-Data 2024/25, complete statistical rows. Columns alternate home/away.
function fr_play_profile(string $dir,array $match,int $cut):array {
    $comp=$match['competitionId'];
    $prior=[
        'tr.1'=>[5.36,4.35,14.29,10.86,5.15,3.84,12.38,12.54,2.30,2.42,.08,.13],
        'en.1'=>[5.43,4.87,13.75,12.17,4.83,4.27,10.79,11.28,1.91,2.14,.07,.07],
        'es.1'=>[5.37,4.15,13.12,10.57,4.58,3.55,12.25,12.48,2.16,2.32,.10,.10],
        'de.1'=>[5.45,4.19,14.20,11.60,5.02,4.22,10.47,10.95,1.82,2.04,.08,.10],
        'it.1'=>[5.17,4.14,13.13,10.92,4.29,3.78,12.18,12.82,1.72,2.10,.09,.10],
        'pt.1'=>[5.23,4.30,12.87,10.77,4.38,3.79,14.23,13.83,2.36,2.56,.11,.12],
        'fr.1'=>[4.91,4.44,13.34,11.36,4.96,4.35,11.93,12.09,1.80,1.95,.10,.11],
    ][$comp]??[5.25,4.4,13.6,11.3,4.8,4,11.7,12,2,2.2,.09,.10];
    $fields=['corners'=>30,'shots'=>55,'onTarget'=>35,'fouls'=>55,'yellow'=>15,'red'=>5,'expected'=>10,'possession'=>90,'passes'=>1200,'offsides'=>20,'penalties'=>6,'missed'=>6];
    $prior=array_merge($prior,[1.55,1.25,52,48,465,425,1.7,1.7,.15,.13,.035,.03]);
    $cut=min($cut,strtotime($match['kickoff']??'')?:$cut);
    static $cache=[],$bias=[];
    $token=$dir.'|'.($GLOBALS['fr_epoch'][$dir]??0).'|'.$cut;
    if (!isset($cache[$token])) {
        $index=[];$seen=[];$bias=[];
        $collect=static function($rounds,bool $partial=false)use(&$index,&$seen,$fields,&$bias,$cut){
            foreach($rounds as $r){
                if((!$partial&&empty($r['complete']))||empty($r['completedAfter'])||max($r['completedAfter'],$r['metricsAt']??0)>=$cut)continue;
                $age=$cut-$r['completedAfter'];
                if($age>365*86400)continue;
                foreach($r['metricReview']??[] as $k=>$row){
                    $w=$row['count']*pow(.5,floor($age/86400)/60);
                    $a=&$bias[$r['competition']][$k];$a=[($a[0]??0)+$w*$row['bias'],($a[1]??0)+$w];unset($a);
                }
                foreach($r['matches']??[] as $m){
                    $kick=strtotime($m['kickoff']??'');
                    if(!$kick||!empty($m['story']['post'])||empty($m['id'])||isset($seen[$m['id']]))continue;
                    $seen[$m['id']]=1;
                    $stats=$m['story']['finalStats']??[];
                    if(empty($stats[0])||empty($stats[1]))continue;
                    foreach([0,1] as $i){
                        foreach($stats[$i] as $k=>$v)if(!isset($fields[$k])||!is_numeric($v)||$v<0||$v>$fields[$k]||($k==='possession'&&$v<10)||($k==='passes'&&$v<60))unset($stats[$i][$k]);
                        if(isset($m['story']['goals'],$m['story']['events'])){
                            $miss=count(array_filter($m['story']['events'],fn($e)=>($e['side']??null)===$i&&($e['type']??'')==='penalty-miss'));
                            $stats[$i]['missed']=$miss;
                            $stats[$i]['penalties']=$miss+count(array_filter($m['story']['goals'],fn($g)=>($g['side']??null)===$i&&($g['kind']??'')==='penalty'));
                        }
                    }
                    foreach(['home','away'] as $i=>$key){
                        $name=pp_public_name($m[$key]??'');
                        if($name!=='')$index[$name][]=[$kick,$r['completedAfter'],$r['competition'],$i,$stats[$i],$stats[1-$i]];
                    }
                }
            }
        };
        foreach(FR_COMPETITIONS as $code)$collect(pp_read("$dir/finished-$code.json")['rounds']??[]);
        // Include verified individual games without closing a round or training twice.
        foreach(FR_COMPETITIONS as $code){
            $daily=pp_read("$dir/matchday-view-$code.json")['visible']??[];
            foreach($daily['matches']??[] as $m){
                $verified=strtotime($m['verifiedAt']??'');
                $kick=strtotime($m['kickoff']??'');
                if(!$kick||!$verified||$verified<$kick+7200||$verified>=$cut)continue;
                $collect([['competition'=>$code,'completedAfter'=>$verified,'matches'=>[$m]]],true);
            }
        }
        // Use only reviewed fixtures for the bundled starter round. The private archive takes precedence.
        if(is_file("$dir/forecast-review-ucl.json")){
            $review=pp_read("$dir/forecast-review-ucl.json");
            foreach(pp_read(__DIR__.'/../assets/finished-matches-initial.json')['rounds']??[] as $r){
                $closed=$review['rounds'][$r['round']]??null;
                if($closed&&($review['season']??null)===$r['season']){
                    $r['completedAfter']=max($r['completedAfter'],strtotime($closed['evaluatedAt']??'')?:PHP_INT_MAX);
                    $collect([$r]);
                }
            }
        }
        // Card/corner observations can arrive before a detailed feed or for domestic cups.
        foreach(fr_global_review_rows($dir,$cut) as $row){
            $observed=$row['result']['stats']??[];
            if(!$observed)continue;
            $kick=$row['kickoff']??0;
            if(!is_int($kick)||!$kick)continue;
            $pair=[[],[]];
            foreach(['home','away'] as $i=>$side)foreach(['co'=>'corners','yc'=>'yellow','rc'=>'red'] as $k=>$field){
                $v=$observed[$side][$k]??null;
                if(is_numeric($v)&&$v>=0&&$v<=$fields[$field])$pair[$i][$field]=(float)$v;
            }
            if(!$pair[0]||!$pair[1])continue;
            foreach(['home','away'] as $i=>$side){
                $name=pp_public_name($row[$side]??'');
                if(!$name)continue;
                foreach($index[$name]??[] as $item)if(abs($item[0]-$kick)<7200&&$item[2]===$row['competitionId'])continue 2;
                $index[$name][]=[$kick,strtotime($row['reviewedAt']),$row['competitionId'],$i,$pair[$i],$pair[1-$i]];
            }
        }

        $cache=[$token=>$index];
    }
    $teams=[];$neutral=!empty($match['neutral']);
    foreach(['home','away'] as $i=>$key){
        $hist=$cache[$token][pp_public_name($match[$key]['name']??'')]??[];
        usort($hist,fn($a,$b)=>$b[0]<=>$a[0]);
        $n=0;
        foreach($hist as [$kick,$closed,$source,$side,$own,$allowed]){
            if($closed>$cut||$kick+7200>=$cut||$cut-$kick>365*86400)continue;
            $w=pow(.5,floor(($cut-$kick)/86400)/70)*($source===$comp?1:.55)*($neutral||$side===$i?1:.72);
            foreach([$own,$allowed] as $j=>$values)foreach($values as $k=>$v){
                $a=&$teams[$i][$j][$k];$a=[($a[0]??0)+$v*$w,($a[1]??0)+$w];unset($a);
            }
            if(++$n===16)break;
        }
        $samples[]=$n;
    }
    $out=['samples'=>$samples,'sides'=>[],'log'=>[]];
    foreach([0,1] as $i){
        $signal=0;
        foreach(array_keys($fields) as $j=>$k){
            $base=$neutral?($prior[2*$j]+$prior[2*$j+1])/2:$prior[2*$j+$i];
            $v=$base;
            foreach([.63,.37] as $a=>$share){
                [$sum,$weight]=$teams[$a?1-$i:$i][$a][$k]??[0,0];
                $v+=$share*($sum-$base*$weight)/($weight+(in_array($k,['red','penalties','missed'])?16:5));
            }
            [$sum,$w]=$bias[$comp][$k]??[0,0];
            if($w>0&&$k!=='possession')$v+=max(-.06*$base,min(.06*$base,.25*$sum/($w+30)));
            $iq=$match['analysis']['iddaa']??[];
            $cards=$iq['cards'][$i?'away':'home']??[];
            $opp=$iq['cards'][$i?'home':'away']??[];
            if(in_array($k,['corners','yellow','red'],true)){
                $value=$cards[$k==='corners'?'cornersFor':$k]??null;
                if(is_numeric($value)&&$value>=0&&$value<=$fields[$k])$v+=.25*min(1,($cards['matches']??0)/6)*($value-$v);
                if($k==='corners'&&is_numeric($opp['cornersAgainst']??null)&&$opp['cornersAgainst']>=0&&$opp['cornersAgainst']<=30)
                    $v+=.15*min(1,($opp['matches']??0)/6)*($opp['cornersAgainst']-$v);
            }
            $out['sides'][$i][$k]=round(max(0,$v),3);
            $signal+=(['expected'=>.12,'onTarget'=>.065,'shots'=>.025][$k]??0)*($v/$base-1);
        }
        $out['scorers'][$i]=array_values(array_filter($iq['scorers'][$i?'away':'home']??[],
            fn($player)=>!empty($player['name'])&&($player['apps']??0)>0&&($player['goals']??0)>0));
        $out['log'][$i]=round(max(-.055,min(.055,$signal)),5);
    }
    return $out;
}

function fr_early_adjustment(string $dir, array $match, string $stage, int $cutoff, array $baseline): array {
    static $byPhase = [], $crossByTime = [];
    $comp = $match['competitionId'];
    $phase = fr_learning_phase($comp,$stage);
    $epoch=$GLOBALS['fr_epoch'][$dir]??0;
    $evidence = $byPhase[$dir][$epoch][$cutoff][$comp][$phase] ??= fr_early_evidence($dir,$comp,$phase,$cutoff);
    $cross = $crossByTime[$dir][$epoch][$cutoff] ??= fr_global_review_rows($dir,$cutoff);
    $local = fr_club_features($match,$cross,$evidence['clubs'],true);
    $club = ['home'=>.09*$local['clubHome'],'away'=>.09*$local['clubAway']];
    $squad=function_exists('dc_value_factor')?dc_value_factor($dir,$match,$cutoff):null;
    $level=dc_level_adjustment($match,$cutoff);
    $play=fr_play_profile($dir,$match,$cutoff);
    $availability=sc_availability($dir,$match,$cutoff,$play);
    $rates = [];
    foreach ($club as $side=>$value) {
        $log = $evidence['confidence']*max(-.06,min(.06,$evidence['competitionLog'][$side]+$value));
        $rates[$side] = max(.2,min(4.5,$baseline[$side]*exp($log+($availability[$side==="home"?0:1]??0)+$play["log"][$side==="home"?0:1]+($side==='home'?1:-1)*(($squad['log']??0)+($level['logHome']??0)))));
    }
    if(!empty($match['quality']['inputs']['engine']['market']))$priced=.3; // price already knows squads, form and divisions
    if ($level) {
        // Redistribute goal share without inventing extra goals solely from division labels.
        $total=array_sum($baseline);
        $scale=$total/array_sum($rates);
        $rates['home']=max(.2,$total-4.5,min(4.5,$total-.2,$rates['home']*$scale));
        $rates['away']=$total-$rates['home'];
    }
    if(isset($priced))foreach($rates as $side=>$v)$rates[$side]=max(.2,min(4.5,$baseline[$side]*($v/$baseline[$side])**$priced));
    return ($level?['divisionEvidence'=>$level]:[])+['availabilityLog'=>$availability,'calibration'=>$evidence['calibration']??[],'play'=>$play,'rates'=>$rates,'baseline'=>$baseline,'phase'=>$phase,'sample'=>$evidence['sample'],'through'=>$evidence['through'],
        'competitionLog'=>$evidence['competitionLog'],'clubLog'=>$club,'squadEvidence'=>$squad,'clubSources'=>$local['sources'],'confidence'=>$evidence['confidence']];
}

function fr_early_assessment(array $rows): array {
    $n=0; $baseline=0.0; $adjusted=0.0;
    foreach ($rows as $row) {
        $p=$row['prediction']??null;
        if (empty($p['early']['baseline'])) continue;
        $g=$row['result']['score'];
        $side=$g['home']>$g['away']?'home':($g['home']===$g['away']?'draw':'away');
        $base=$p['early']['baseline']; $control=pp_distribution($base['home'],$base['away'])['probabilities'];
        $baseline-=log(max(1e-10,$control[$side]));
        $adjusted-=log(max(1e-10,$p['probabilities'][$side]));
        $n++;
    }
    return ['evaluated'=>$n,'baselineLogLoss'=>$n?round($baseline/$n,5):null,'adjustedLogLoss'=>$n?round($adjusted/$n,5):null];
}

/** Refresh the shared pre-match forecast from closed rounds, including already listed fixtures. */
function fr_refresh_current(array $p, array $match, string $dir, DateTimeImmutable $now): array {
    if(!empty($p['officialLocked'])||($p['engineChecked']??'')==='video-kept')return $p;
    $comp=$match['competitionId']??'';
    $kick=strtotime($match['kickoff']??'');
    $cut=$now->getTimestamp();
    if (!fr_supported($comp) || !$kick || $kick <= $cut ||
        !empty($p['result']) || !empty($match['result']) || pp_forecast_protected($p) ||
        !isset($p['seed'],$p['expectedGoals']['home'],$p['expectedGoals']['away'])) return $p;

    unset($p['domesticOutlook']);
    $review=$p['forecastReview']??[];
    $baseline=$review['early']['baseline']??$p['expectedGoals'];
    $context=$review['context']??[];
    $stage=($match['reviewStage']['stage']??(isset(DC_FEEDS[$comp])?(($match['round']??'')?:null):null))??$context['stage']??fr_stage($match['round']??'')['stage']??'';
    if (isset($review['base'],$context['features'],$p['quality']['modelVersion'])) {
        $model=fr_model($dir,$comp,$p['quality']['modelVersion']);
        if ($model) {
            $closed=pp_read("$dir/forecast-review-$comp.json")['rounds']??[];
            $context['features']=array_replace($context['features'],fr_club_features(
                $match,fr_global_review_rows($dir,$cut),fr_recent_review_rows($closed,$cut)
            ));
            $baseline=fr_rates($review['base'],$context['features'],$model['weights']);
            $p['forecastReview']['context']=$context;
            $p['forecastReview']['version']=$model['version']??null;
        }
    }
    $evidence=$match;
    $evidence['analysis']=$p['analysis']??$match['analysis']??[];
    $evidence['quality']=$p['quality']??[];
    $early=fr_early_adjustment($dir,$evidence,$stage,$cut,$baseline);
    if (isset($p['quality']['modelVersion']) || array_sum($early['play']['samples']) || !empty($early['divisionEvidence']) || !empty($early['squadEvidence']) || $early['sample'] || $early['clubSources'] || isset($review['early'])) $p['forecastReview']['early']=$early;
    $rates=$early['rates'];
    $unchanged=max(abs($rates['home']-$p['expectedGoals']['home']),abs($rates['away']-$p['expectedGoals']['away'])) < 1e-9;
    if($unchanged && empty($p['scoreSelection']['policy']))return $p;
    $engine=!empty($p['quality']['inputs']['engine']);
    $cal=($early['calibration']??[])+($engine?['rho'=>SE_RHO]:[]);
    $representative=isset($p['quality']['modelVersion'])||($p['scoreSelection']['policy']??'')===PP_REPRESENTATIVE_POLICY;
    if ($unchanged && ($p['scoreSelection']['policy']??'')===($engine?SE_POLICY:($representative?PP_REPRESENTATIVE_POLICY:PP_SCENARIO_POLICY_V2)) &&
        ($p['scoreSelection']['calibration']??[])==$cal) return $p;
    $scenario=$engine?se_pick($rates['home'],$rates['away'],$cal,se_side_weight($dir),['keep'=>isset($p['publishedScore'])?implode('-',$p['publishedScore']):null]+se_used($match+$p,se_goal_habit($dir,$comp))):pp_scenario_score_v2($rates['home'],$rates['away'],$p['seed'],$early['divisionEvidence']??null,$cal,$representative);
    $p=array_replace($p,pp_distribution($rates['home'],$rates['away'],$cal));
    if ($unchanged && $scenario['score']===($p['publishedScore']??null)) {
        $p['scoreSelection']=$scenario['selection'];
        return $p;
    }
    $p['previousPublishedScore']=$p['publishedScore']??null;

    $p['expectedGoals']=$rates;
    $p['publishedScore']=$scenario['score'];
    $p['scoreSelection']=$scenario['selection'];
    $p['revisedAt']=$now->format(DATE_ATOM);
    $p['revision']=(int)($p['revision']??0)+1;
    $p['revisionReason']=$unchanged?'scenario-support':(isset($early['divisionEvidence'])?'division-adjustment':'closed-round-adjustment');
    return $p;
}

function fr_snapshot(array $p,int $kick):?array {
    $at=strtotime($p['revisedAt']??$p['createdAt']??'');
    $score=fr_score($p['publishedScore']??$p['mostLikelyScore']??null);
    $base=$p['forecastReview']['base']??$p['expectedGoals']??[];
    $prob=$p['probabilities']??[];
    if (!$at||$at>=$kick||!$score||!is_numeric($base['home']??null)||!is_numeric($base['away']??null)||
        min($base['home'],$base['away'])<=0||!isset($prob['home'],$prob['draw'],$prob['away'])) return null;
    return ['eventId'=>$p['analysis']['iddaa']['eventId']??$p['source']['eventId']??null,'id'=>$p['id'],'at'=>$at,'score'=>$score,'base'=>$base,'probabilities'=>$prob,
        'family'=>$p['quality']['modelVersion']??'unknown','features'=>$p['forecastReview']['context']['features']??[],
        'context'=>$p['forecastReview']['context']??null,'calibration'=>$p['forecastReview']['version']??null,
        'early'=>$p['forecastReview']['early']??null]+(isset($p['quality']['inputs']['engine'])?['engine'=>$p['quality']['inputs']['engine']]:[]);
}

function fr_result(array $fixture,array $events,?string $preferred,int $kick):?array {
    $hit=[];
    foreach ($events as $id=>$e) {
        if (abs((int)($e['d']??0)-$kick)>7200 ||
            !idl_team_same($fixture['home']['name'],$e['h']??'') || !idl_team_same($fixture['away']['name'],$e['a']??'')) continue;
        if ((string)$id===$preferred) {$hit=[$id=>$e];break;}
        $hit[$id]=$e;
    }
    // V441: the forecast already names its iddaa event; a spelling no rule knows must not hide the result.
    $e=$events[$preferred??'']??null;
    if (!$hit && $e && abs((int)($e['d']??0)-$kick)<=7200 && idl_same_meeting($fixture['home']['name'],$fixture['away']['name'],$e['h']??'',$e['a']??'')) $hit=[$preferred=>$e];
    if (count($hit)>1) { // one match listed twice: the listing that carries the score, unless two scores disagree
        $scored=array_filter($hit,fn($e)=>($e['s']??null)===6&&fr_score(['home'=>$e['home']['g']??null,'away'=>$e['away']['g']??null]));
        if ($scored && count(array_unique(array_map(fn($e)=>$e['home']['g'].'-'.$e['away']['g'],$scored)))===1) $hit=array_slice($scored,0,1,true);
    }
    if (count($hit)!==1) return null;
    $id=array_key_first($hit);$e=$hit[$id];
    if (($e['s']??null)!==6 || !($score=fr_score(['home'=>$e['home']['g']??null,'away'=>$e['away']['g']??null]))) return null;
    $stats=[];
    foreach (['home','away'] as $side) foreach (['ht','co','hco','yc','rc'] as $key) $stats[$side][$key]=$e[$side][$key]??null;
    return ['score'=>$score,'source'=>'iddaa','eventId'=>(string)$id,'stats'=>$stats];
}

function fr_loss(array $rows,array $weights,bool $outcomes=false):array {
    $loss=0.0;$result=0.0;
    foreach ($rows as $r) {
        $x=fr_rates($r['prediction']['base'],$r['prediction']['features'],$weights);
        $g=$r['result']['score'];
        foreach (['home','away'] as $s) $loss+=$x[$s]-$g[$s]*log($x[$s]);
        if ($outcomes) {
            $side=$g['home']>$g['away']?'home':($g['home']===$g['away']?'draw':'away');
            $result-=log(max(1e-10,pp_distribution($x['home'],$x['away'])['probabilities'][$side]));
        }
    }
    return ['goals'=>$loss/count($rows),'outcomes'=>$result/count($rows)];
}

function fr_fit(array $groups,array $active):array {
    // Closed rounds only. A whole round stays on one side of the chronological split.
    $groups=array_values(array_filter($groups));
    if (count($groups)<5) return ['status'=>'collecting','rounds'=>count($groups)];
    $split=max(3,(int)floor(count($groups)*.65));
    $train=array_merge(...array_slice($groups,0,$split)); $hold=array_merge(...array_slice($groups,$split));
    $lastTrainingKickoff=max(array_column($train,'kickoff'));
    $hold=array_values(array_filter($hold,fn($r)=>$r['prediction']['at']>$lastTrainingKickoff+9000));
    if (count($train)<36||count($hold)<18) return ['status'=>'collecting','train'=>count($train),'holdout'=>count($hold)];
    $weights=FR_NEUTRAL;
    foreach (array_keys($weights) as $key) {
        $best=INF;$choice=0.0;
        foreach ([-.12,-.06,0.0,.06,.12] as $v) {
            $candidate=array_replace($weights,[$key=>$v]);
            $score=fr_loss($train,$candidate)['goals']+.1*array_sum(array_map(fn($x)=>$x*$x,$candidate));
            if ($score<$best) {$best=$score;$choice=$v;}
        }
        $weights[$key]=$choice;
    }
    $candidate=fr_loss($hold,$weights,true);
    $baseline=fr_loss($hold,$active['weights']??FR_NEUTRAL,true);
    $neutral=fr_loss($hold,FR_NEUTRAL,true);
    $accepted=$candidate['goals']<min($baseline['goals'],$neutral['goals'])-.005&&
        $candidate['outcomes']<=min($baseline['outcomes'],$neutral['outcomes'])+.002;
    return ['status'=>$accepted?'promoted':'retained','train'=>count($train),'holdout'=>count($hold),
        'candidate'=>$candidate,'baseline'=>$baseline,'neutral'=>$neutral]+($accepted?['weights'=>$weights]:[]);
}

/** The bundled full-season draw determines round membership. Knockout legs require the full expected slate. */
function fr_rounds(array $data,array $matches):array {
    $rounds=[];
    foreach ($data['matches']??[] as $row) {
        if (empty($row['round']) || !empty($row['stage'])) continue;
        $rounds['week-'.$row['round']][]=$row;
    }
    $counts=[];
    if (in_array($data['competitionId'],['ucl','uel','uecl'],true)) foreach ($matches as $m) {
        if (($m['competitionId']??null)!==$data['competitionId'] || ($m['season']??null)!==$data['season'] || !($stage=$m['reviewStage']??null)) continue;
        $home=ss_id($m['home']['name']);$away=ss_id($m['away']['name']);
        if (!$home||!$away) continue;
        $key=$stage['stage'].'-leg-'.$stage['leg'];
        $counts[$key]=$stage['count'];
        $rounds[$key][$home.'|'.$away]=['home'=>$home,'away'=>$away,'kickoff'=>$m['kickoff'],'date'=>$m['date'],
            'espnId'=>$m['espnEventId']??null,'score'=>$m['result']??null,'resultSource'=>$m['source']['name']??'verified','match'=>$m];
    }
    foreach ($counts as $key=>$count) {if (count($rounds[$key])!==$count) unset($rounds[$key]);else $rounds[$key]=array_values($rounds[$key]);}
    return $rounds;
}

function fr_metrics(array $rows):array {
    $n=0;$exact=0;$outcomes=0;$countProb=0;$brier=0.0;$loss=0.0;
    foreach ($rows as $row) {
        $p=($row['prediction']??null);$g=$row['result']['score']??null;
        if (!$p||!$g) continue;
        $n++;$exact+=(int)($p['score']===$g);
        $expected=$p['score']['home']<=>$p['score']['away'];$actual=$g['home']<=>$g['away'];
        $outcomes+=(int)($expected===$actual);$side=$actual>0?'home':($actual<0?'away':'draw');
        if(empty($p['probabilities']))continue;
        $countProb++;
        foreach (['home','draw','away'] as $s) $brier+=((float)$p['probabilities'][$s]-($s===$side?1:0))**2;
        $loss-=log(max(1e-10,(float)$p['probabilities'][$side]));
    }
    return ['evaluated'=>$n,'exactScores'=>$exact,'correctOutcomes'=>$outcomes,'brier'=>$countProb?round($brier/$countProb,5):null,'logLoss'=>$countProb?round($loss/$countProb,5):null];
}

function fr_round_lessons(array $rows): array {
    $misses = []; $missing = 0; $outcomeMisses = 0; $goalBias = 0;
    $actualMix = $forecastMix = $matchedMix = ['home'=>0,'draw'=>0,'away'=>0];
    $kind = fn($score)=>$score['home']>$score['away']?'home':($score['home']===$score['away']?'draw':'away');
    foreach ($rows as $row) {
        $prediction = ($row['prediction']??null);
        $actual = $row['result']['score'];
        $actualMix[$kind($actual)]++;
        if (!$prediction) { $missing++; continue; }
        $score = $prediction['score'];
        $forecastMix[$kind($score)]++;
        if ($kind($score) === $kind($actual)) $matchedMix[$kind($actual)]++;
        $direction = $actual['home'] <=> $actual['away'];
        $wrongOutcome = $direction !== ($score['home'] <=> $score['away']);
        $outcomeMisses += (int)$wrongOutcome;
        $goalBias += array_sum($actual) - array_sum($score);
        if ($score === $actual) continue;
        $side = $direction > 0 ? 'home' : ($direction < 0 ? 'away' : 'draw');
        $misses[] = ['home'=>$row['home'], 'away'=>$row['away'], 'prediction'=>$score, 'actual'=>$actual,
            'wrongOutcome'=>$wrongOutcome, 'actualOutcomeProbability'=>$prediction['probabilities'][$side]??null,
            'observedStats'=>$row['result']['stats']??null,
            'absoluteGoalError'=>abs($actual['home']-$score['home'])+abs($actual['away']-$score['away'])];
    }
    usort($misses, fn($a,$b)=>[$b['wrongOutcome'],$b['absoluteGoalError'],-$b['actualOutcomeProbability']]
        <=> [$a['wrongOutcome'],$a['absoluteGoalError'],-$a['actualOutcomeProbability']]);
    $sample = count($rows) - $missing;
    return ['missingPreMatchForecasts'=>$missing, 'scoreMisses'=>count($misses), 'outcomeMisses'=>$outcomeMisses,
        'actualMinusPredictedGoalsPerMatch'=>$sample ? round($goalBias/$sample, 2) : null, 'largestMisses'=>array_slice($misses, 0, 5),
        'outcomes'=>['forecast'=>$forecastMix,'actual'=>$actualMix,'correct'=>$matchedMix]];
}

/** Club-level results and forecast errors for an already closed competition sample. */
function fr_team_reports(array $rows): array {
    require_once __DIR__ . "/season-data.php";
    $teams = [];
    foreach ($rows as $row) {
        foreach (['home' => 'away', 'away' => 'home'] as $side => $opponent) {
            $name = $row[$side];
            $key = ss_id($name) ?: idl_fold($name);
            $score = $row['result']['score'];
            $prediction = ($row['prediction']??null);
            $t = &$teams[$key];
            $t ??= ['team' => $name, 'matches' => 0, 'wins' => 0, 'draws' => 0, 'losses' => 0,
                'goalsFor' => 0, 'goalsAgainst' => 0, 'checked' => 0, 'correctOutcomes' => 0,
                'exactScores' => 0, 'recent' => []];
            $gf = $score[$side]; $ga = $score[$opponent];
            $outcome = $gf <=> $ga;
            $t['matches']++;
            $t[$outcome > 0 ? 'wins' : ($outcome < 0 ? 'losses' : 'draws')]++;
            $t['goalsFor'] += $gf; $t['goalsAgainst'] += $ga;
            if ($prediction) {
                $t['checked']++;
                $t['exactScores'] += (int)($score === $prediction['score']);
                $t['correctOutcomes'] += (int)($outcome === ($prediction['score'][$side] <=> $prediction['score'][$opponent]));
                $t['goalErrors']['for'] = ($t['goalErrors']['for'] ?? 0) + $gf - $prediction['score'][$side];
                $t['goalErrors']['against'] = ($t['goalErrors']['against'] ?? 0) + $ga - $prediction['score'][$opponent];
            }
            $t['recent'][] = ['kickoff' => $row['kickoff'], 'opponent' => $row[$opponent], 'home' => $side === 'home',
                'scored' => $gf, 'conceded' => $ga, 'predictedFor' => $prediction['score'][$side] ?? null,
                'predictedAgainst' => $prediction['score'][$opponent] ?? null];
            unset($t);
        }
    }
    foreach ($teams as &$t) {
        usort($t['recent'], fn($a, $b) => $b['kickoff'] <=> $a['kickoff']);
        $t['recent'] = array_slice($t['recent'], 0, 12);
        $t['averageGoalError'] = $t['checked'] ? array_map(fn($sum)=>round($sum/$t['checked'], 2), $t['goalErrors']) : null;
        unset($t['goalErrors']);
    }
    unset($t);
    ksort($teams);
    return $teams;
}

function fr_review(array $cfg,string $comp,array $data,DateTimeImmutable $now,?callable $results=null,?callable $publicFetcher=null):array {
    if (!in_array($comp,FR_COMPETITIONS,true)||$comp!==($data['competitionId']??null)) throw new InvalidArgumentException('Unknown review competition');
    $dir=$cfg['storage_dir'];$file="$dir/forecast-review-$comp.json";$lock=fopen($file.'.lock','c');
    if (!$lock||!flock($lock,LOCK_EX|LOCK_NB)) {if ($lock) fclose($lock);return ['status'=>'locked'];}
    try {
        $review=pp_read($file,['rounds'=>[],'models'=>[]]);
        if (($review['season']??$data['season'])!==$data['season']) {
            pp_write("$dir/forecast-review-$comp-".$review['season'].'.json',$review);
            $review['rounds']=[];
        }
        $review['season']=$data['season'];
        $state=pp_read("$dir/state.json");
        $byPair=[];$knownMatches=[];
        foreach (['matches','predictions'] as $bucket) foreach ($state[$bucket]??[] as $m) {
            if (($m['competitionId']??'')!==$comp||($m['season']??$data['season'])!==$data['season']) continue;
            $h=ss_id($m['home']['name']);$a=ss_id($m['away']['name']);
            if ($h&&$a) $byPair[$h.'|'.$a][$bucket][]=$m;
            if ($bucket==='matches') $knownMatches[$m['id']]=$m;
        }
        $calendar=fr_rounds($data,$knownMatches);
        $cut=$now->getTimestamp();$days=[];$latest=[];$publicIndex=null;
        $eventsAt=static function(int $kick) use ($cfg,$now,$cut,$results,&$days):array {
            $date=pp_bulletin_day(new DateTimeImmutable('@'.$kick));
            if (!array_key_exists($date,$days)) {
                $days[$date]=[];
                if ($cut-$kick<30*86400) try {
                    $reply=$results ? $results($date) : idd_results($cfg,$date,$now);
                    $days[$date]=$reply['events']??[];
                } catch (Throwable $e) {} // A verified independent result can still close the round.
            }
            return $days[$date];
        };
        foreach ($calendar as $key=>$list) {
            $times=array_map(fn($r)=>strtotime($r['kickoff']??'')?:0,$list);
            if (!$times||min($times)===0||max($times)>$cut-5700||max($times)<$cut-95*86400) continue;
            $latest[$key]=max($times);
        }
        require_once __DIR__.'/finished-matches.php';
        $archive=fm_rounds($cfg,$comp)[0]??null;
        $archiveKey=null;
        if ($archive && $archive['season']===$data['season'] && !isset($review['rounds'][$archive['round']])
            && $archive['completedAfter']<=$cut) {
            $archiveKey=$archive['round'];
            $latest[$archiveKey]=$archive['completedAfter']-5700;
        }
        arsort($latest);$review['checked']??=[];
        // Give priority to the latest round. Other rounds catch up across cron ticks.
        $due=array_filter($latest,fn($end,$key)=>($review['checked'][$key]??0) <= $cut-(isset($review['rounds'][$key])?21600:300),ARRAY_FILTER_USE_BOTH);
        $keys=array_slice(array_keys($due),0,2);
        foreach ($keys as $key) {
            $rows=[];$pending=0;$void=0;
            foreach ($calendar[$key]??[] as $row) {
                if (in_array(strtolower((string)($row['bsdStatus']??'')),['cancelled','canceled'],true)) {$void++;continue;}
                $kick=strtotime($row['kickoff']);
                $fixture=$row['match']??sw_fixture($row,$data,['matches'=>[],'predictions'=>[]]);
                $prior=[];$eventId=null;$actual=fr_score($row['score']??null);
                $normalStage=str_starts_with($key,'week-'); // knockout results require verified regulation time
                $pair=$byPair[$row['home'].'|'.$row['away']]??[];
                $resultSource=$row['resultSource']??'verified-season';
                $publicResult=null;
                if ($normalStage && !$actual && !fr_result($fixture,$eventsAt($kick),null,$kick)) {
                    require_once __DIR__.'/finished-matches.php';
                    if ($publicIndex===null) {
                        try { $publicIndex=fm_league_index($cfg,$comp,$now,$publicFetcher); }
                        catch (Throwable $e) { $publicIndex=[]; }
                    }
                    $candidate=fm_index_match($publicIndex,[
                        'home'=>$fixture['home']['name'],'away'=>$fixture['away']['name'],'kickoff'=>$kick,
                    ],(int)$row['round']);
                    $status=$candidate['status']??[];
                    $revisedKick=strtotime($status['utcTime']??'')?:0;
                    if ($revisedKick && $revisedKick<=$cut-5700 && preg_match('/^(\d+)\s*-\s*(\d+)$/D',$status['scoreStr']??'',$score)) {
                        $kick=$revisedKick;
                        $publicResult=fr_score([(int)$score[1],(int)$score[2]]);
                    }
                }
                $same=static fn($m)=>(!empty($row['espnId'])&&(string)$row['espnId']===(string)($m['espnEventId']??''))||abs((strtotime($m['kickoff']??'')?:0)-$kick)<=7200;
                foreach ($pair['predictions']??[] as $m) if ($same($m)&&($snapshot=fr_snapshot($m,$kick))) {
                    $prior[]=$snapshot;$eventId??=isset($m['analysis']['iddaa']['eventId'])?(string)$m['analysis']['iddaa']['eventId']:null;
                }
                usort($prior,fn($a,$b)=>$b['at']<=>$a['at'] ?: strcmp($a['id'],$b['id']));
                foreach ($pair['matches']??[] as $m) if ($same($m)&&!$actual&&($s=fr_score($m['result']??null))&&($normalStage||($m['providerStatus']??'')==='STATUS_FULL_TIME')) {$actual=$s;$resultSource=$m['source']['name']??'verified-fixture';}
                if ($publicResult && $actual && $publicResult!==$actual) {$pending++;continue;}
                if ($publicResult && !$actual) {$actual=$publicResult;$resultSource='FotMob';}
                $result=fr_result($fixture,$eventsAt($kick),$eventId,$kick);
                if (!$normalStage) {
                    $status = $fixture['providerStatus'] ?? '';
                    $extended = ['STATUS_FINAL_AET'=>'AET','STATUS_FINAL_PEN'=>'Pen'][$status] ?? null;
                    if ($extended) {
                        require_once __DIR__.'/finished-matches.php';
                        try {
                            $match = fm_fetch_fixture($cfg,$comp,['home'=>$fixture['home']['name'],'away'=>$fixture['away']['name'],
                                'kickoff'=>$kick,'sourceStatus'=>$extended],$now);
                        } catch (Throwable $e) { $match = null; }
                        if (!$match) {$pending++;continue;}
                        $actual = fr_score($match['score']);
                        $result = ['score'=>$actual,'source'=>'FotMob · regulation','eventId'=>null,'stats'=>null];
                    } elseif (!$actual || $status!=='STATUS_FULL_TIME' || ($result && $actual!==$result['score'])) {$pending++;continue;}
                } elseif ($result&&$actual&&$result['score']!==$actual) {$pending++;continue;}
                if (!$result&&$actual) $result=['score'=>$actual,'source'=>$resultSource,'eventId'=>null,'stats'=>null];
                if (!$result) {$pending++;continue;}
                $rows[]=['home'=>$fixture['home']['name'],'away'=>$fixture['away']['name'],'kickoff'=>$kick,
                    'prediction'=>$prior[0]??null,'result'=>$result];
            }
            $review['checked'][$key]=$cut;
            if (($pending||!$rows) && $key===$archiveKey) {
                $archivedRows=fr_archive_rows($archive,$state,$cut);
                if ($archivedRows) {
                    $existing=[];
                    foreach ($rows as $r) $existing[$r['home'].'|'.$r['away']]=$r;
                    foreach ($archivedRows as &$r) {
                        $priorRow=$existing[$r['home'].'|'.$r['away']]??null;
                        if ($priorRow && $priorRow['result']['score']===$r['result']['score']) {
                            $r['result']=$priorRow['result'];
                            $r['prediction']??=$priorRow['prediction'];
                        }
                    }
                    unset($r);
                    $rows=$archivedRows;$pending=0;$void=$archive['void']??0;
                }
            }
            if ($pending||!$rows) continue;
            $old=$review['rounds'][$key]??null;
            if ($old) {
                // Preserve the forecast selected on the original close, even if provider snapshots are later pruned.
                $oldRows=[];foreach ($old['matches'] as $r) $oldRows[$r['home'].'|'.$r['away']]=$r;
                foreach ($rows as &$r) {
                    $previous=$oldRows[$r['home'].'|'.$r['away']]??null;
                    if ($previous) {
                        $r['prediction']=$previous['prediction'];
                        if (!$r['result']['stats']&&$r['result']['score']===$previous['result']['score']) $r['result']=$previous['result'];
                    }
                }
                unset($r);
            }
            $rows=vr_attach($rows,$dir,$comp);
            $review['rounds'][$key]=['round'=>$key,'completedAfter'=>max(array_column($rows,'kickoff'))+5700,'evaluatedAt'=>$old['evaluatedAt']??$now->format(DATE_ATOM),
                'void'=>$void,'buildVersion'=>$old ? ($old['buildVersion']??null) : pp_build_version(),
                'summary'=>fr_metrics($rows),'videoSummary'=>vr_metrics($rows),'lessons'=>fr_round_lessons($rows),
                'teams'=>fr_team_reports($rows),'studio'=>fr_studio_metrics($rows,$dir),'earlyAssessment'=>fr_early_assessment($rows),'matches'=>$rows];
        }
        if ($keys) {
            fr_train_closed($review,$now);
            pp_write($file,$review);
            $GLOBALS['fr_epoch'][$dir]=($GLOBALS['fr_epoch'][$dir]??0)+1;
        }
        return ['status'=>$keys?'reviewed':'current','competition'=>$comp,'closedRounds'=>count($review['rounds']),'reviewedRounds'=>$keys,'decisions'=>$review['decision']??[]];
    } finally {flock($lock,LOCK_UN);fclose($lock);}
}

function fr_competition(string $name):?string {
    // PHP lowers İ to i plus a combining dot: without this İngiltere, İspanya and İtalya were never recognised (V444).
    $v=trim(str_replace("i\u{0307}",'i',idl_fold($name)));
    $labels=['gr.1'=>'yunanistan super lig(?:i)?|greek super league(?: 1)?|super league greece','ucl'=>'uefa sampiyonlar ligi|uefa champions league','uel'=>'uefa avrupa ligi|uefa europa league',
        'uecl'=>'uefa (?:avrupa )?konferans ligi|uefa (?:europa )?conference league','tr.1'=>'(?:turkiye |trendyol )?super lig',
        'en.1'=>'(?:ingiltere )?premier lig(?:ue|e)?','es.1'=>'(?:ispanya )?la ?liga',
        'de.1'=>'(?:almanya )?bundesliga','it.1'=>'(?:italya )?serie a','pt.1'=>'(?:portekiz )?(?:premier lig|primeira liga)|liga portugal(?: betclic)?','fr.1'=>'(?:fransa )?ligue 1'];
    foreach ($labels as $id=>$pattern) if (preg_match('/^(?:'.$pattern.')$/',$v)) return $id;
    return null;
}

/** Client-studio observations are stored separately and never become trusted calibration samples. */
function fr_store_studio(array $cfg,array $body,DateTimeImmutable $now,?callable $schedule=null):array {
    $kind=$body['kind']??null;$rows=$body['rows']??null;
    if (!in_array($kind,['90-minute','coupon'],true)||!is_array($rows)||count($rows)<1||count($rows)>30) throw new InvalidArgumentException('Invalid studio record');
    $dir=$cfg['storage_dir'];$fixtures=[];$batches=[];
    foreach ($rows as $row) {
        if (!is_array($row)||!is_int($row['id']??null)||$row['id']<1||!is_string($row['kickoff']??null)) continue;
        $kick=strtotime($row['kickoff']);
        if (!$kick||$kick<=$now->getTimestamp()||$kick>$now->getTimestamp()+8*86400) continue;
        $date=pp_bulletin_day(new DateTimeImmutable('@'.$kick));
        if (!isset($fixtures[$date])) {
            $day=$schedule?$schedule($date):idd_day($cfg,$date,$now);
            $fixtures[$date]=array_column($day['matches']??[], null,'id');
        }
        $fixture=$fixtures[$date][$row['id']]??null;
        if (!$fixture||strtotime($fixture['kickoff'])!==$kick||!($comp=fr_competition($fixture['league']['name']??'')??dc_key($fixture['league']['name']??''))) continue;
        $value=['kind'=>$kind,'id'=>$row['id'],'competition'=>$comp,'kickoff'=>$kick,'savedAt'=>$now->format(DATE_ATOM)];
        if ($kind==='90-minute') {
            if (!($score=fr_score($row['score']??null))) continue;
            $p=$row['probabilities']??null;
            if (!is_array($p)||count($p)!==3) continue;
            foreach (['home','draw','away'] as $s) if (!is_numeric($p[$s]??null)||$p[$s]<0||$p[$s]>1) continue 2;
            if (abs(array_sum($p)-1)>.02) continue;
            $value+=['stage'=>($row['stage']??'')==='export'?'export':'preview',
                'home'=>$fixture['home']??'','away'=>$fixture['away']??'','edited'=>!empty($row['edited'])];
            $value+=['score'=>$score,'probabilities'=>array_map(fn($v)=>round((float)$v,6),$p)];
        } else {
            $tier=$row['tier']??null;$market=$row['market']??null;$outcome=$row['outcome']??null;$line=$row['line']??null;
            $prob=$row['probability']??null;$price=$row['odds']??null;
            if (!in_array($tier,['low','medium','high'],true)||!is_int($market)||$market<1||$market>9999||
                !is_string($outcome)||$outcome===''||strlen($outcome)>180||
                ($line!==null&&(!is_numeric($line)||abs($line)>200))||!is_numeric($prob)||$prob<0||$prob>1||
                !is_numeric($price)||$price<1||$price>10000) continue;
            $value+=['tier'=>$tier,'market'=>$market,'outcome'=>$outcome,'line'=>$line===null?null:(float)$line,
                'probability'=>round((float)$prob,6),'odds'=>round((float)$price,4)];
        }
        $batches[$date][]=$value;
    }
    $saved=0;$accepted=0;$conflicts=0;
    foreach ($batches as $date=>$records) {
        $path="$dir/forecast-studio-$date.json";$lock=fopen($path.'.lock','c');
        if (!$lock||!flock($lock,LOCK_EX)) {if($lock)fclose($lock);continue;}
        try {
            $archive=pp_read($path);
            $locked=[];
            foreach($archive as $v)if(($v['stage']??'')==='export')$locked[$v['id'].'/'.$v['kickoff']]??=$v['score'];
            foreach ($records as $r) {
                if(($r['stage']??'')==='export'){
                    $ref=$r['id'].'/'.$r['kickoff'];
                    $locked[$ref]??=$r['score'];
                    if($locked[$ref]!==$r['score'])$conflicts++;
                }
                $fingerprint=$r;unset($fingerprint['savedAt']);
                $key=hash('sha256',json_encode($fingerprint,JSON_THROW_ON_ERROR));
                if (isset($archive[$key])) {$accepted++;continue;}
                if (count($archive)>=2000) continue;
                $archive[$key]=$r;$saved++;$accepted++;
            }
            pp_write($path,$archive);
        } finally {flock($lock,LOCK_UN);fclose($lock);}
    }
    return ['saved'=>$saved,'accepted'=>$accepted]+($conflicts?['differentExport'=>$conflicts]:[]);
}

function fr_coupon_grade(array $pick,array $result):?bool {
    $h=$result['score']['home'];$a=$result['score']['away'];$s=$result['stats']??[];
    $hh=$s['home']['ht']??null;$ha=$s['away']['ht']??null;
    $o=$pick['outcome'];$l=$pick['line'];$m=$pick['market'];
    $res=fn($x,$y)=>$x>$y?'1':($x<$y?'2':'0');
    $over=fn($n)=>$n===null||$l===null||!in_array($o,['Üst','Alt'],true)?null:($o==='Üst'?$n>$l:$n<$l);
    $yes=fn($test)=>in_array($o,['Var','Evet','Yok','Hayır'],true)?$test===in_array($o,['Var','Evet'],true):null;
    $field=fn($k,$side)=>$s[$side][$k]??null;
    $sum=fn($x,$y)=>$x===null||$y===null?null:$x+$y;
    $first=$sum($hh,$ha);$ft=$h+$a;
    return match($m) {
        1=>$res($h,$a)===$o, 101=>$over($ft),603=>$over($h),604=>$over($a),89=>$yes($h>0&&$a>0),
        86=>preg_match('/^(\d+):(\d+)$/',$o,$match)?$h===(int)$match[1]&&$a===(int)$match[2]:null,
        88=>$first===null?null:$res($hh,$ha)===$o,36=>$first===null?null:$res($h-$hh,$a-$ha)===$o,
        60=>$over($first),722=>$over($hh),723=>$over($ha),720=>$first===null?null:$yes($hh>0&&$ha>0),
        48=>$over($sum($field('co','home'),$field('co','away'))),49=>$over($sum($field('hco','home'),$field('hco','away'))),
        822=>$over($field('co','home')),823=>$over($field('co','away')),
        92=>isset(['1 ve 0'=>1,'0 ve 2'=>1,'1 ve 2'=>1][$o])?in_array($res($h,$a),explode(' ve ',$o),true):null,
        default=>null,
    };
}

function fr_studio_read(string $path):array {
    if (is_file($path)) return pp_read($path);
    if (!is_file($path.'.gz')) return [];
    $raw=gzdecode((string)file_get_contents($path.'.gz'));
    return $raw===false?[]:(json_decode($raw,true)??[]);
}

/** Optional maintenance. Preserve every record, with its timestamps, in a smaller private archive. */
function fr_compact_studio(array $cfg,DateTimeImmutable $now):int {
    $dir=$cfg['storage_dir'];$reviewed=[];
    foreach (array_merge(FR_COMPETITIONS,defined('DC_FEEDS')?array_keys(DC_FEEDS):[]) as $comp) foreach (pp_read("$dir/forecast-review-$comp.json")['rounds']??[] as $round)
        foreach ($round['matches'] as $m) if (!empty($m['result']['eventId'])) $reviewed[(int)$m['result']['eventId']]=true;
    $count=0;
    foreach (glob("$dir/forecast-studio-*.json")?:[] as $path) {
        if (!preg_match('/(\d{4}-\d{2}-\d{2})\.json$/',$path,$m)||$m[1]>=$now->modify('-35 days')->format('Y-m-d')) continue;
        $lock=fopen($path.'.lock','c');
        if (!$lock||!flock($lock,LOCK_EX|LOCK_NB)) {if($lock)fclose($lock);continue;}
        try {
            $rows=pp_read($path);
            if (!$rows||array_filter($rows,fn($r)=>empty($reviewed[$r['id']]))) continue;
            $raw=file_get_contents($path);$tmp=tempnam($dir,'forecast-gzip-');
            if ($raw===false||$tmp===false) continue;
            try {
                $compressed=gzencode($raw,6);
                if ($compressed===false||file_put_contents($tmp,$compressed)!==strlen($compressed)||
                    gzdecode((string)file_get_contents($tmp))!==$raw) continue;
                chmod($tmp,0640);
                if (rename($tmp,$path.'.gz')&&unlink($path)) $count++;
            } finally {if(is_file($tmp))unlink($tmp);}
        } finally {flock($lock,LOCK_UN);fclose($lock);}
    }
    return $count;
}

function fr_studio_metrics(array $rows,string $dir):array {
    $dates=[];$score=['evaluated'=>0,'exact'=>0,'correctOutcomes'=>0];$coupon=['evaluated'=>0,'correct'=>0,'ungraded'=>0];
    foreach ($rows as $r) {
        $video=vr_video_score($r);
        $actual=$r['result']['score']??null;
        if(!$actual)continue;
        if($video){
            $score['evaluated']++;
            $score['exact']+=(int)($video===$actual);
            $score['correctOutcomes']+=(int)(($video['home']<=>$video['away'])===($actual['home']<=>$actual['away']));
        }
        $event=(int)($r['result']['eventId']??0);
        if (!$event) continue;
        $date=pp_bulletin_day(new DateTimeImmutable('@'.$r['kickoff']));
        if (!isset($dates[$date])) {
            $dates[$date]=[];
            foreach (fr_studio_read("$dir/forecast-studio-$date.json") as $p) $dates[$date][$p['id']][]=$p;
        }
        foreach ($dates[$date][$event]??[] as $p) {
            if (abs($p['kickoff']-$r['kickoff'])>7200 || (strtotime($p['savedAt'])?:PHP_INT_MAX)>=$r['kickoff']) continue;
            if ($p['kind']==='90-minute') continue;
            $outcome=fr_coupon_grade($p,$r['result']);
            if ($outcome===null) $coupon['ungraded']++;
            else {$coupon['evaluated']++;$coupon['correct']+=(int)$outcome;}
        }
    }
    return ['90-minute'=>$score,'coupon'=>$coupon];
}

function fr_train_closed(array &$review,DateTimeImmutable $now):void {
    uasort($review['rounds'],fn($a,$b)=>$a['completedAfter']<=>$b['completedAfter']);
    $families=[];
    foreach ($review['rounds'] as $key=>$round) foreach ($round['matches'] as $r) {
        $p=$r['prediction']??null;
        if(!$p || !fr_score($r['result']['score']??null) || ($p['at']??PHP_INT_MAX)>=($r['kickoff']??0))continue;
        unset($r['videoPrediction']);
        $families[$p['family']][$key][]=$r;
    }
    foreach ($families as $family=>$groups) {
        $hash=hash('sha256',json_encode(array_map(fn($rows)=>array_map(fn($r)=>[$r['prediction'], $r['result']['score']],$rows),$groups),JSON_THROW_ON_ERROR));
        if (($review['decision'][$family]['dataset']??'')===$hash) continue;
        $candidate=fr_fit($groups,$review['models'][$family]??[]);
        $review['decision'][$family]=$candidate+['dataset'=>$hash,'evaluatedAt'=>$now->format(DATE_ATOM)];
        if ($candidate['status']==='promoted') $review['models'][$family]=['weights'=>$candidate['weights'],'version'=>substr($hash,0,12),'activatedAt'=>$now->format(DATE_ATOM)];
    }
}
