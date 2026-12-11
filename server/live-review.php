<?php
declare(strict_types=1);

require_once __DIR__.'/season-data.php';
require_once __DIR__.'/week-forecast.php';

/** Read-only match comparison. The calibrator reads only the separate closed-round archive. */
function lr_latest(array $cfg, string $competition, array $closed, DateTimeImmutable $now, ?callable $results=null): ?array {
    $dir=$cfg['storage_dir'];
    $fallback=fr_visible_review($cfg,$competition,$closed,$now);
    $seed=pp_read(__DIR__.'/../assets/seasons/2026-27.json')[$competition]??[];
    if (!$seed) return $fallback;
    $season=ss_latest_snapshot($seed,pp_read("$dir/season-$competition.json")['data']??null);
    $state=pp_read("$dir/state.json");
    $cut=$now->getTimestamp();
    $recent=[];
    foreach (fr_rounds($season,$state['matches']??[]) as $round=>$fixtures) {
        if (($fallback['season']??null)===$season['season'] && ($fallback['round']??null)===$round) continue;
        $times=array_filter(array_map(static fn($m)=>strtotime($m['kickoff']??'')?:0,$fixtures));
        if (!$times || min($times)>$cut || max($times)<max($cut-8*86400,($fallback['completedAfter']??0)-5700)) continue;
        $recent[$round]=['fixtures'=>$fixtures,'start'=>min($times)];
    }
    uasort($recent,static fn($a,$b)=>$b['start']<=>$a['start']);
    $byPair=[];
    $team=static fn($name)=>pp_shared_fixture_team(['name'=>$name]);
    foreach (['matches','predictions'] as $bucket) foreach ($state[$bucket]??[] as $m) {
        if (($m['competitionId']??null)!==$competition || ($m['season']??$season['season'])!==$season['season']) continue;
        $byPair[$team($m['home']['name']).'|'.$team($m['away']['name'])][$bucket][]=$m;
    }
    $recent=array_slice($recent,0,2,true);
    $paths=[];
    foreach ($recent as $entry) foreach ($entry['fixtures'] as $row) {
        $kick=strtotime($row['kickoff']??'')?:0;
        if ($kick >= $cut-3*86400 && $kick <= $cut-3600) {
            $day=pp_bulletin_day(new DateTimeImmutable('@'.$kick));
            $paths[$day]='live-results?sportId=1&date='.$day;
        }
    }
    $days=[];
    try {$feeds=$results?[]:idd_get_many(array_values($paths),$cfg,$now,90,'idd_results_compact');}
    catch (Throwable $e) {$feeds=[];}
    foreach ($paths as $day=>$path) {
        try {$days[$day]=$results?$results($day)['events']??[]:$feeds[$path]['data']['events']??[];}
        catch (Throwable $e) {$days[$day]=[];}
    }
    $extendedBudget=2;
    foreach ($recent as $round=>$entry) {
        $rows=[];$void=0;
        foreach ($entry['fixtures'] as $row) {
            if (in_array(strtolower((string)($row['bsdStatus']??'')),['cancelled','canceled'],true)) {$void++;continue;}
            $kick=strtotime($row['kickoff']??'')?:0;
            if (!$kick || $kick>$cut) continue;
            $fixture=$row['match']??sw_fixture($row,$season,[]);
            $home=$fixture['home']['name'];$away=$fixture['away']['name'];
            $pair=$byPair[$team($home).'|'.$team($away)]??[];
            $same=static fn($m)=>!empty($row['espnId']) && (string)$row['espnId']===(string)($m['espnEventId']??'')
                || abs((strtotime($m['kickoff']??'')?:0)-$kick)<=7200;
            $regular=str_starts_with($round,'week-');
            $actual=$regular ? fr_score($row['score']??null) : null;
            $pred=null;$known=null;
            foreach ($pair['matches']??[] as $m) if ($same($m)) {
                if (!$known) $known=$m;
                if (!$actual && ($regular || ($m['providerStatus']??'')==='STATUS_FULL_TIME')) $actual=fr_score($m['result']??null);
            }
            if ($known && ($knownKick=strtotime($known['kickoff']??'')) && $knownKick<=$cut) $kick=$knownKick;
            foreach ($pair['predictions']??[] as $m) if ($same($m) && ($p=fr_snapshot($m,$kick)) && (!$pred||$p['at']>$pred['at'])) {
                $pred=$p;
                $preferred=isset($m['analysis']['iddaa']['eventId'])?(string)$m['analysis']['iddaa']['eventId']:null;
            }
            if ($regular) {
                $day=pp_bulletin_day(new DateTimeImmutable('@'.$kick));
                $idd=fr_result($fixture,$days[$day]??[],$preferred??null,$kick)['score']??null;
                if ($idd && $actual && $idd!==$actual) {unset($preferred);continue;}
                $actual=$idd??$actual;
            } elseif (!$actual && $extendedBudget>0) {
                $extended=['STATUS_FINAL_AET'=>'AET','STATUS_FINAL_PEN'=>'Pen'][$known['providerStatus']??$fixture['providerStatus']??'']??null;
                if ($extended) {
                    --$extendedBudget;
                    try {
                        $record=fm_fetch_fixture($cfg,$competition,['home'=>$home,'away'=>$away,'kickoff'=>$kick,'sourceStatus'=>$extended],$now);
                        $actual=fr_score($record['score']??null);
                    } catch (Throwable $e) {}
                }
            }
            unset($preferred);
            if ($actual) $rows[]=['home'=>$home,'away'=>$away,'kickoff'=>$kick,'prediction'=>$pred,'result'=>['score'=>$actual]];
        }
        if ($rows) return fr_public_round(['round'=>$round,'season'=>$season['season'],'matches'=>$rows,'void'=>$void])+
            ['inProgress'=>true,'expected'=>count($entry['fixtures'])-$void];
    }
    return $fallback;
}
