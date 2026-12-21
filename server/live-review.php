<?php
declare(strict_types=1);

require_once __DIR__.'/season-data.php';
require_once __DIR__.'/week-forecast.php';

function lr_pair(array $home,array $away): string {
    $key=static fn($side)=>ss_id($side['name']??'')??pp_shared_fixture_team($side);
    return $key($home).'|'.$key($away);
}

function lr_index(array $fixtures): array {
    $index=[];
    foreach ($fixtures as $g) {
        $status=$g['status']??[];
        $kick=strtotime($status['utcTime']??'')?:0;
        if (!$kick || empty($g['round']) || empty($g['home']['name']) || empty($g['away']['name'])) continue;
        $index[(int)$g['round']][lr_pair($g['home'],$g['away'])][]=$g+['kickoff'=>$kick];
    }
    return $index;
}

function lr_fixture_matches(array $known,array $row,int $kick): bool {
    if (!empty($row['espnId']) && (string)$row['espnId']===(string)($known['espnEventId']??'')) return true;
    $week=(int)($row['round']??0);
    $knownWeek=(int)($known['seasonRound']??$known['weeklyRound']??0);
    if ($week && $knownWeek && $week!==$knownWeek) return false;
    return abs((strtotime($known['kickoff']??'')?:0)-$kick)<=($week&&$week===$knownWeek?7*86400:7200);
}

function lr_public_score(array $status):?array {
    if (empty($status['finished']) || !empty($status['awarded']) || !empty($status['cancelled']) ||
        ($status['reason']['short']??'')!=='FT' || !preg_match('/^(\d+)\s*-\s*(\d+)$/D',$status['scoreStr']??'',$m)) return null;
    return fr_score([(int)$m[1],(int)$m[2]]);
}

/** The display reconciles fixture timing without writing to the closed-round or calibration stores. */
function lr_latest(array $cfg,string $competition,array $closed,DateTimeImmutable $now,?callable $results=null,?callable $publicFixtures=null):?array {
    $dir=$cfg['storage_dir'];
    $fallback=fr_visible_review($cfg,$competition,$closed,$now);
    $cfg['_finishPoll']=true;
    $seed=$competition==='pt.1'?pp_read(__DIR__.'/../assets/seasons/pt.1.json'):pp_read(__DIR__.'/../assets/seasons/2026-27.json')[$competition]??[];
    if (!$seed) return $fallback;
    $season=ss_latest_snapshot($seed,pp_read("$dir/season-$competition.json")['data']??null);
    $state=pp_read("$dir/state.json");
    $cut=$now->getTimestamp();
    $teams=array_column($season['teams'],null,'id');
    $byPair=[];
    foreach (['matches','predictions'] as $bucket) foreach ($state[$bucket]??[] as $m) {
        if (($m['competitionId']??null)===$competition && ($m['season']??$season['season'])===$season['season'])
            $byPair[lr_pair($m['home'],$m['away'])][$bucket][]=$m;
    }

    $verified=pp_read("$dir/matchday-view-$competition.json")['visible']??[];
    $finals=[];
    if (($verified['season']??null)===$season['season']) foreach ($verified['matches']??[] as $m) {
        $finals[lr_pair(['name'=>$m['home']],['name'=>$m['away']])][]=$m;
    }
    $calendar=fr_rounds($season,$state['matches']??[]);
    $priorRound=($fallback['season']??null)===$season['season']?($fallback['round']??''):'';
    $priorWeek=str_starts_with($priorRound,'week-')?(int)substr($priorRound,5):0;
    $recent=[];$index=null;
    foreach ($calendar as $round=>$fixtures) {
        if ($priorRound===$round) continue;
        $week=str_starts_with($round,'week-')?(int)substr($round,5):0;
        if ($week && $week<=$priorWeek) continue;
        $dates=array_filter(array_map(static fn($m)=>strtotime($m['kickoff']??'')?:0,$fixtures));
        if (!$dates || min($dates)>$cut+4*86400 || max($dates)<$cut-9*86400) continue;
        if ($week && $index===null) {
            try {$index=lr_index($publicFixtures?$publicFixtures():fm_league_index($cfg,$competition,$now));}
            catch (Throwable $e) {$index=[];}
        }
        $rows=[];$void=0;$first=PHP_INT_MAX;
        foreach ($fixtures as $row) {
            $fixture=$row['match']??['home'=>$teams[$row['home']]??[],'away'=>$teams[$row['away']]??[]];
            if (empty($fixture['home']['name'])||empty($fixture['away']['name'])) continue;
            $key=lr_pair($fixture['home'],$fixture['away']);
            $kick=strtotime($row['kickoff']??'')?:0;
            $candidates=array_values(array_filter($index[$week][$key]??[],static fn($g)=>abs($g['kickoff']-$kick)<=7*86400));
            $public=count($candidates)===1?$candidates[0]:null;
            $status=$public['status']??[];
            if (in_array(strtolower((string)($row['bsdStatus']??'')),['cancelled','canceled'],true)
                || !empty($status['cancelled'])) {$void++;continue;}
            $pair=$byPair[$key]??[];
            $known=null;
            foreach ($pair['matches']??[] as $m) if (lr_fixture_matches($m,$row,$public['kickoff']??$kick)) {
                if ($known===null || (!empty($m['result'])&&empty($known['result']))) $known=$m;
            }
            $knownKick=strtotime($known['kickoff']??'')?:0;
            $kick=$public['kickoff']??($knownKick?:$kick);
            if (!$kick || $kick>$cut || !empty($status['awarded'])) continue;
            $pubScore=lr_public_score($status);
            foreach ($finals[$key]??[] as $m) {
                if (abs(strtotime($m['kickoff'])-$kick)<=7200) $pubScore??=fr_score($m['score']);
            }
            $knownScore=$week||($known['providerStatus']??'')==='STATUS_FULL_TIME'?fr_score($known['result']??null):null;
            $baseScore=$week?fr_score($row['score']??null):null;
            $confirmed=$public!==null||!empty($known['timeConfirmed'])||$knownScore!==null||$baseScore!==null;
            $first=min($first,$kick);
            $rows[]=['fixture'=>$fixture,'row'=>$row,'kickoff'=>$kick,'known'=>$known,'predictions'=>$pair['predictions']??[],
                'publicScore'=>$pubScore,'knownScore'=>$knownScore,'baseScore'=>$baseScore,'confirmed'=>$confirmed];
        }
        if ($rows && $first>=(int)($fallback['completedAfter']??0)-7*86400) {
            $recent[]=['round'=>$round,'week'=>$week,'first'=>$first,'rows'=>$rows,'void'=>$void,'expected'=>count($fixtures)-$void];
        }
    }
    usort($recent,static fn($a,$b)=>($a['week']&&$b['week']?$b['week']<=>$a['week']:0)?:$b['first']<=>$a['first']);
    $recent=array_slice($recent,0,2);
    $paths=[];
    foreach ($recent as $entry) if ($entry['week']) foreach ($entry['rows'] as $r) {
        if ($r['kickoff']<$cut-5*86400) continue;
        $day=pp_bulletin_day(new DateTimeImmutable('@'.$r['kickoff']));
        $paths[$day]='live-results?sportId=1&date='.$day;
    }
    $days=[];
    try {$feeds=$results||!$paths?[]:idd_get_many(array_values($paths),$cfg,$now,45,'idd_results_compact');}
    catch (Throwable $e) {$feeds=[];}
    foreach ($paths as $day=>$path) {
        try {$days[$day]=$results?$results($day)['events']??[]:$feeds[$path]['data']['events']??[];}
        catch (Throwable $e) {$days[$day]=[];}
    }
    $extendedBudget=2;
    foreach ($recent as $entry) {
        $rows=[];
        foreach ($entry['rows'] as $r) {
            $kick=$r['kickoff'];$fixture=$r['fixture'];$prediction=null;$preferred=null;
            foreach ($r['predictions'] as $m) {
                if (!lr_fixture_matches($m,$r['row'],$kick)) continue;
                $p=fr_snapshot($m,$kick);
                if (!$p||($prediction&&$p['at']<=$prediction['at'])) continue;
                $prediction=$p;
                $preferred=isset($m['analysis']['iddaa']['eventId'])?(string)$m['analysis']['iddaa']['eventId']:null;
            }
            $actual=$r['publicScore']??$r['knownScore']??$r['baseScore'];
            $home=$fixture['home']['name'];$away=$fixture['away']['name'];
            if ($entry['week']) {
                $day=pp_bulletin_day(new DateTimeImmutable('@'.$kick));
                $idd=fr_result($fixture,$days[$day]??[],$preferred,$kick)['score']??null;
                if ($idd) $actual=$actual&&$actual!==$idd?null:$idd;
            } elseif (!$actual && $extendedBudget>0) {
                $extended=['STATUS_FINAL_AET'=>'AET','STATUS_FINAL_PEN'=>'Pen'][$r['known']['providerStatus']??$fixture['providerStatus']??'']??null;
                if ($extended) {
                    --$extendedBudget;
                    try {
                        $record=fm_fetch_fixture($cfg,$competition,['home'=>$home,'away'=>$away,'kickoff'=>$kick,'sourceStatus'=>$extended],$now);
                        $actual=fr_score($record['score']??null);
                    } catch (Throwable $e) {}
                }
            }
            if ($actual||$r['confirmed']) $rows[]=['home'=>$home,'away'=>$away,'kickoff'=>$kick,'prediction'=>$prediction,'result'=>['score'=>$actual]];
        }
        if ($rows) return fr_public_round(['round'=>$entry['round'],'season'=>$season['season'],'matches'=>vr_attach($rows,$dir,$competition),'void'=>$entry['void']])+
            ['inProgress'=>true,'expected'=>$entry['expected']];
    }
    return $fallback;
}
