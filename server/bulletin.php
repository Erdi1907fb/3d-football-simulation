<?php
declare(strict_types=1);
require_once __DIR__."/availability.php";
function s3_window(DateTimeImmutable $now):array {$today=$now->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('Y-m-d');return array_map(fn($i)=>(new DateTimeImmutable($today,new DateTimeZone('Europe/Istanbul')))->modify('+'.$i.' days')->format('Y-m-d'),range(0,7));}
function s3_team(array $t):array{return array_intersect_key($t,array_flip(['id','name','strength','attack','defense','espnId']));}
function s3_fixture(array $m,array $state):array{return ['id'=>$m['id'],'date'=>$m['date'],'kickoff'=>$m['kickoff']??null,'competition'=>$m['competition'],'competitionId'=>$m['competitionId'],'home'=>s3_team($m['home']),'away'=>s3_team($m['away']),'neutral'=>$m['neutral']??false,'timeConfirmed'=>$m['timeConfirmed']??false,'predictionAvailable'=>isset($state['predictions'][$m['id']]),'forecastStatus'=>isset($state['predictions'][$m['id']])?'ready':(!empty($m['result'])?'unavailable-after-kickoff':'preparing'),'result'=>$m['result']??null,'comparison'=>!empty($m['result'])&&isset($state['predictions'][$m['id']])?s3_comparison($state['predictions'][$m['id']],$m['result']):null,'source'=>array_intersect_key($m['source']??[],array_flip(['name','fetchedAt','cached']))];}
function s3_bulletin(array $state,array $cfg,DateTimeImmutable $now):array {
 $dates=s3_window($now);[$today,$tomorrow]=$dates;$matches=[];$big=[];
 foreach($state['matches']??[]as$m){if(!in_array($m['source']['name']??'',['ESPN','TFF','BSD','iddaa'],true)||pp_big_cancelled($m))continue;if(in_array($m['date'],array_slice($dates,0,pp_publication_days($m)+1),true))$matches[]=s3_fixture($m,$state);$info=pp_big_match_info($m);if($info&&in_array($m['date'],array_slice($dates,0,6),true)&&pp_in_publication_window($m,$now)&&empty($m['result'])&&pp_fixture_status($m,$now)==='scheduled')$big[]=array_merge(s3_fixture($m,$state),['bigMatch'=>$info,'releaseAt'=>pp_release_time($m)]);}
 usort($big,fn($a,$b)=>strcmp($a['kickoff']??($a['date'].'T23:59'),$b['kickoff']??($b['date'].'T23:59')));
 usort($matches,fn($a,$b)=>strcmp($a['kickoff']??($a['date'].'T23:59'),$b['kickoff']??($b['date'].'T23:59')));
 return ['serverNow'=>$now->format(DATE_ATOM),'today'=>$today,'tomorrow'=>$tomorrow,'dates'=>$dates,'windowEnd'=>end($dates),'aheadDays'=>7,'pendingForecasts'=>pp_pending_forecasts($state,$now),'timezone'=>'Europe/Istanbul','generatedAt'=>$state['generatedAt']??null,'matches'=>$matches,'bigMatches'=>$big,'bigMatchAheadDays'=>5,'coverage'=>pp_public_health($state,$cfg,$now)['liveCoverage']??[],'todayReport'=>s3_report($state,$now,$today),'pollAfterSeconds'=>300];
}
function s3_replay(array $state,string $id,DateTimeImmutable $now):?array {
 $p=$state['predictions'][$id]??null;if(!$p||!pp_released($p,$now))return null;
 $score=$p['publishedScore']??$p['mostLikelyScore']??null;if(!is_array($score)||!isset($score['home'],$score['away']))return null;
 $distribution=pp_distribution((float)$p['expectedGoals']['home'],(float)$p['expectedGoals']['away'],$p['scoreSelection']['calibration']??[]);
 return ['fixture'=>s3_fixture($p,$state),'seed'=>$p['seed'],'targetScore'=>[(int)$score['home'],(int)$score['away']],'expectedGoals'=>$p['expectedGoals'],'probabilities'=>$p['probabilities']??null,'home'=>$p['home'],'away'=>$p['away'],'goalProbabilities'=>array_intersect_key(array_replace(pp_distribution((float)$p['expectedGoals']['home'],(float)$p['expectedGoals']['away'])['probabilities'],$p['probabilities']??[]),array_flip(['over25','over35','over45','over55','btts'])),'scoreSelection'=>$p['scoreSelection']??($score==$distribution['mostLikelyScore']?$distribution['scoreSelection']:null),'outlook'=>s3_outlook($distribution),'quality'=>$p['quality']??null,'analysis'=>$p['analysis']??null,'publishedAt'=>$p['revisedAt']??$p['createdAt'],'mode'=>'official','animationProfile'=>$p['animationProfile']??'classic',
    'forecastLearning'=>$p['forecastReview']['early']??null];
}
// Only the frozen rendering input may contain anonymous positions. Never write
// them into provider caches, the forecast, team form or player evidence.
function s3_numbered_xi(array $fixture, int $side): array {
    $club=$fixture[$side===0?'home':'away'];
    $prefix='slot-'.$fixture['id'].'-'.$side.'-';
    $players=[];
    foreach (['GK','LB','CB','CB','RB','DM','DM','LW','AM','RW','ST'] as $index=>$role) {
        $number=$index+1;
        $players[]=['id'=>$prefix.$number,'number'=>$number,'name'=>'#'.$number,
            'shortName'=>'#'.$number,'position'=>$role,'roles'=>[$role],'anonymous'=>true];
    }
    return ['teamId'=>(string)($club['espnId']??$club['id']??$prefix),'formation'=>'4-2-3-1',
        'players'=>$players,'bench'=>[],'source'=>['status'=>'simulation-only','name'=>'numbered-slots']];
}

function s3_shared_replay(array $state, string $id, array $cfg, DateTimeImmutable $now, ?callable $snapshot = null): ?array {
    $replay = s3_replay($state,$id,$now);
    if (!$replay || (!in_array($replay['fixture']['competitionId'],FR_COMPETITIONS,true) && !isset(dc_cups()[$replay['fixture']['competitionId']]))) return null;
    // Persist the complete deterministic input, including the tie, penalty evidence and bench.
    // A later roster refresh must never replace an already rendered match.
    $file = $cfg['storage_dir'].'/shared-replay-'.$id.'.json';
    $fixture = array_replace($state['predictions'][$id] ?? [],$state['matches'][$id] ?? []);
    $comp=$fixture['competitionId'];
    $cached=pp_read($file);
    if (isset($cached['official']['fixture']['videoTie']) && !empty($cached['official']['fixture']['videoRound'])
        && ($cached['official']['fixture']['id']??'')===$id && empty($fixture['round'])) {
        $fixture['round']=$cached['official']['fixture']['videoRound'];
    }
    if (isset(DC_FEEDS[$comp]) && !fr_video_round($fixture,$cfg['storage_dir']) && !empty($fixture['source']['eventId'])) {
        // A bulletin name alone does not distinguish a first leg, group or final.
        try {
            $index=fm_league_index(['_lineup_deadline'=>microtime(true)+5]+$cfg,$comp,$now);
            $event=dc_match(dc_calendar($comp,$index),$fixture);
            if ($event) $fixture['round']=$event['stage'];
        } catch (Throwable $e) { error_log('Cup stage lookup: '.$comp); }
    }
    $tie=fr_video_tie($fixture,$state['matches']??[],$cfg,$now);
    if ($comp==='sa.super' && !$tie) return null;
    $repair=null;
    $readOfficial=static function(array $cached)use($replay,$id,&$repair,$now,$tie):?array{
        $repair=null;
        $saved=$cached['official']??null;
        if(!$saved || ($saved['fixture']['id']??null)!==$id
            || ($saved['fixture']['competitionId']??null)!==$replay['fixture']['competitionId']
            || ($saved['expectedGoals']??null)!=$replay['expectedGoals'] || $saved['seed']!==$replay['seed'] || $saved['targetScore']!==$replay['targetScore'])return null;
        if ($tie && empty($saved['fixture']['videoTie'])) {
            $repair=$saved;
            return null;
        }
        // Refresh only the anonymous sides of an otherwise frozen cup replay.
        if($saved['fixture']['competitionId']==='tr.cup' && ($cached['retryNamesAfter']??0)<=$now->getTimestamp()){
            foreach($saved['lineups']['teams']??[] as $team){
                if($team && pp_numbered_team($team)){$repair=$saved;return null;}
            }
        }
        // V414 cached uppercase names. Keep the stored replay and score revision intact.
        if(($saved['fixture']['competitionId']??'')==='tr.cup' && isset($saved['lineups']))
            $saved['lineups']=pp_tff_display_snapshot($saved['lineups']);
        return $saved;
    };
    if($saved=$readOfficial($cached))return $saved;
    $replay['fixture']['videoRound'] = fr_video_round($fixture,$cfg['storage_dir'])
        ?? fr_video_round($state['predictions'][$id] ?? [],$cfg['storage_dir']);
    if ($tie) {
        require_once __DIR__.'/finished-matches.php';
        $tie['history'] = fm_shootout_history($cfg,$replay['fixture'], $now);
        $replay['fixture']['videoTie'] = $tie;
    }
    $rosterFile=$cfg["storage_dir"]."/players-match-".$id.".json";
    $rosterStamp=($now->getTimestamp()<strtotime($fixture["kickoff"]??"") && is_file($rosterFile))?hash_file("sha256",$rosterFile):"";
    $revision = hash('sha256',json_encode([
        $rosterStamp,$replay['publishedAt'],$replay['seed'],$replay['targetScore'],$replay['expectedGoals'],
        $replay['animationProfile'],$replay['fixture']['kickoff'],$replay['fixture']['neutral'],
    ],JSON_THROW_ON_ERROR));
    $withLineups = static function(array $replay, array $lineups, string $revision): array {
        $lineups=pp_available_xi($lineups,$replay["fixture"]);
        $revision=hash("sha256",$revision.json_encode($lineups["teams"],JSON_THROW_ON_ERROR));
        if (isset($replay['fixture']['videoTie'])) {
            $evidence = pp_read(__DIR__.'/../assets/penalty-evidence.json')['players'] ?? [];
            $players = [];
            foreach ($lineups['teams'] as $side=>$team) foreach (array_merge($team['players'] ?? [],$team['bench'] ?? []) as $p) {
                if (empty($p['id']) || empty($p['name'])) continue;
                $row = $evidence[(string)$p['id']] ?? [];
                $stamp = strtotime($row['penaltyRecord']['asOf'] ?? $row['penaltySaveRecord']['asOf'] ?? '');
                $usable = $stamp && $stamp < strtotime($replay['fixture']['kickoff'] ?? '') && fm_same($p['name'],$row['name'] ?? '');
                $records = $usable ? array_intersect_key($row,array_flip(['penaltyRecord','penaltySaveRecord'])) : [];
                $observed = $replay['fixture']['videoTie']['history'][$side]['players'][pp_public_name($p['name'])] ?? null;
                if ($observed) {
                    $old = $records['penaltyRecord'] ?? [];
                    $records['penaltyRecord'] = ['attempts'=>$observed['attempts']+($old['attempts']??0),
                        'scored'=>$observed['scored']+($old['scored']??0),'source'=>'Verified penalty records'];
                }
                if ($records) $players[(string)$p['id']] = $records;
            }
            foreach ($replay['fixture']['videoTie']['history'] as &$sideHistory) unset($sideHistory['players']);
            unset($sideHistory);
            $replay['fixture']['videoTie']['players']=$players;
            $revision=hash('sha256',$revision.'|'.json_encode($replay['fixture']['videoTie'],JSON_THROW_ON_ERROR));
        }
        return $replay + ['lineups'=>$lineups,'sharedRevision'=>$revision];
    };
    $lock = fopen($file.'.lock','c');
    if (!$lock) return null;
    try {
        if (!pp_wait_lock($lock,(float)($cfg['lock_wait_seconds']??8))) return null;
        $cached = pp_read($file);
        if($saved=$readOfficial($cached))return $saved;
        if ($repair || ($cached['revision']??null)!==$revision) {
            $prediction=$state['predictions'][$id];
            try { $lineups=($snapshot??'pp_players_snapshot')($prediction,$cfg,$now); }
            catch (RuntimeException $e) { $lineups=pp_read($cfg['storage_dir'].'/players-match-'.$id.'.json'); }
            if (count(array_filter($lineups['teams']??[],fn($team)=>count($team['players']??[])===11))!==2) {
                $lineups=pp_club_complete($lineups?:['teams'=>[null,null]],$prediction,$cfg,$now);
            }
        } else {
            $lineups=$cached['lineups']??[];
        }
        if($replay['fixture']['competitionId']==='tr.cup'){
            $lineups['teams']??=[null,null];
            if($repair){
                foreach($repair['lineups']['teams'] as $i=>$team){
                    if($team && !pp_numbered_team($team))$lineups['teams'][$i]=$team;
                }
            }
            unset($lineups['numberedSides']);
        }
        $stored=null;
        foreach (['home','away'] as $side=>$key) {
            $expected=(string)($replay['fixture'][$key]['espnId']??'');
            $valid=static fn($team)=>is_array($team['players']??null) && count($team['players'])===11 && !pp_numbered_team($team)
                && ($expected==='' || (string)($team['teamId']??'')===$expected);
            if ($valid($lineups['teams'][$side]??null)) continue;
            $stored??=pp_read($rosterFile);
            foreach ([$cached['lineups']['teams'][$side]??null,$stored['teams'][$side]??null] as $prior) {
                if ($valid($prior)) {
                    $lineups['teams'][$side]=$prior;
                    continue 2;
                }
            }
            if (in_array($comp,['gr.1','sa.super'],true)) {
                $window=pp_read(__DIR__.'/../assets/fixtures-v417.json');
                $prior=$window['squads'][$id][$key]??null;
                if ($valid($prior) && strtotime($window['generatedAt'])<=min($now->getTimestamp(),strtotime($fixture['kickoff']))) {
                    $lineups['teams'][$side]=$prior;
                    continue;
                }
            }
            $lineups['teams'][$side]=s3_numbered_xi($replay['fixture'],$side);
            $lineups['numberedSides'][]=$side;
            $lineups['status']='simulation-only';
        }
        $lineups['teams']=[$lineups['teams'][0],$lineups['teams'][1]];
        if($replay['fixture']['competitionId']==='tr.cup')$lineups=pp_tff_display_snapshot($lineups);
        $official=$withLineups($replay,$lineups,$revision);
        $official['officialLocked']=true;
        $record=['revision'=>$revision];
        if($repair){
            $official['priorRosterRevision']=$repair['priorRosterRevision']??$repair['sharedRevision'];
            if($repair['sharedRevision']===$official['sharedRevision'])$official=$repair;
        }
        if(!empty($official['lineups']['numberedSides']))$record['retryNamesAfter']=$now->getTimestamp()+600;
        pp_write($file,['official'=>$official]+$record);
        return pp_read($file)["official"]??$official;
    } finally { fclose($lock); }
}

function s3_outlook(array $distribution):array {
 $goals=$distribution['goalDistribution'];$sum=0.;$low=0;$high=count($goals)-1;$lower=false;
 foreach($goals as$n=>$v){$sum+=$v;if(!$lower&&$sum>=.10){$low=$n;$lower=true;}if($sum>=.90){$high=$n;break;}}
 $p=$distribution['probabilities'];$favorite=abs($p['home']-$p['away'])<.03?'balanced':($p['home']>$p['away']?'home':'away');
 return ['totalGoalsInterval'=>['low'=>$low,'high'=>$high,'mass'=>array_sum(array_slice($goals,$low,$high-$low+1))],'favorite'=>$favorite,'underdogWinProbability'=>$favorite==='balanced'?null:min($p['home'],$p['away']),'note'=>'Model-weighted uncertainty, not guaranteed outcomes or a forced surprise.'];
}
function s3_comparison(array $p,array $r):?array {
 $s=$p['publishedScore']??$p['mostLikelyScore']??null;if(!$s)return null;
 $h=(int)$s['home'];$a=(int)$s['away'];$rh=(int)$r['home'];$ra=(int)$r['away'];$deviation=abs($h-$rh)+abs($a-$ra);
 return ['prediction'=>[$h,$a],'result'=>[$rh,$ra],'exact'=>$deviation===0,'outcome'=>($h<=>$a)===($rh<=>$ra),'near'=>$deviation<=1,'deviation'=>$deviation,'goalDifferenceError'=>abs(($h-$a)-($rh-$ra))];
}
function s3_report(array $state,DateTimeImmutable $now,?string $reportDate=null):array {
 [$today]=s3_window($now);$date=$reportDate??(new DateTimeImmutable($today))->modify('-1 day')->format('Y-m-d');$rows=[];$exact=0;$outcome=0;$near=0;$settled=0;$sumError=0;
 foreach($state['predictions']??[]as$p)if($p['date']===$date){$score=$p['publishedScore']??$p['mostLikelyScore']??null;if(!$score)continue;$r=$p['result']??null;
 // Hide the shared ending of today's unplayed matches.
 if($date===$today&&!$r)continue;
 $comparison=$r?s3_comparison($p,$r):null;
 if($comparison){$settled++;$exact+=(int)$comparison['exact'];$outcome+=(int)$comparison['outcome'];$near+=(int)($comparison['near']&&!$comparison['exact']);$sumError+=$comparison['deviation'];}
 $rows[]=array_merge(['id'=>$p['id'],'home'=>$p['home']['name'],'away'=>$p['away']['name'],'prediction'=>[(int)$score['home'],(int)$score['away']],'result'=>null,'exact'=>null,'outcome'=>null,'near'=>null,'deviation'=>null,'goalDifferenceError'=>null],$comparison??[]);}
 return ['date'=>$date,'finalized'=>$date<$today&&(int)$now->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('G')>=6&&$settled===count($rows),'rows'=>$rows,'total'=>count($rows),'settled'=>$settled,'exact'=>$exact,'outcome'=>$outcome,'near'=>$near,'meanScoreError'=>$settled?round($sumError/$settled,2):null,'outcomeRate'=>$settled?round(100*$outcome/$settled,1):null,'exactRate'=>$settled?round(100*$exact/$settled,1):null];
}
