<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require __DIR__.'/../server/week-forecast.php';
require_once __DIR__.'/../server/bulletin.php';
function check(bool $v,string $message):void {if(!$v)throw new RuntimeException($message);}
$dir=sys_get_temp_dir().'/next90-review-test-'.bin2hex(random_bytes(6));mkdir($dir);
try {
    $cfg=['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul'];
    $time=new DateTimeImmutable('2026-12-09T22:00:00+03:00');
    $older=$time->modify('-1 day');$now=$time->modify('+2 hours');
    $make=fn($id,$home,$away,$kick)=>['id'=>$id,'home'=>$home,'away'=>$away,'round'=>6,'kickoff'=>$kick->format(DATE_ATOM),'date'=>$kick->format('Y-m-d')];
    $round=[$make('a','arsenal','bayern',$older),$make('b','galatasaray','psg',$time)];
    $data=['competitionId'=>'ucl','season'=>'2026-27','matches'=>$round,'teams'=>[['id'=>'arsenal','name'=>'Arsenal'],['id'=>'bayern','name'=>'Bayern Munich'],['id'=>'galatasaray','name'=>'Galatasaray'],['id'=>'psg','name'=>'Paris Saint-Germain']]];
    $predictions=[];$events=[];
    foreach($round as $i=>$row){
        $p=sw_fixture($row,$data,[]);$p['createdAt']=(new DateTimeImmutable($p['kickoff']))->modify('-1 day')->format(DATE_ATOM);
        $p['publishedScore']=['home'=>2,'away'=>1];$p['expectedGoals']=['home'=>1.7,'away'=>.9];$p['probabilities']=['home'=>.58,'draw'=>.24,'away'=>.18];
        $predictions[$p['id']]=$p;
        $events[$row['date']]=['events'=>[($i+101)=>['d'=>strtotime($p['kickoff']),'h'=>$p['home']['name'],'a'=>$p['away']['name'],'s'=>6,'home'=>['g'=>2,'ht'=>1,'co'=>7],'away'=>['g'=>1,'ht'=>0,'co'=>3]]]];
    }
    pp_write($dir.'/state.json',['predictions'=>$predictions]);
    $fetch=fn($date)=>$events[$date]??[];
    $open=fr_review($cfg,'ucl',$data,$time->modify('+45 minutes'),$fetch);
    check($open['closedRounds']===0,'A round cannot close on Tuesday or while Wednesday is playing');
    $original=reset($predictions);
    $schedule=fn($date)=>['matches'=>[['id'=>101,'kickoff'=>$older->format(DATE_ATOM),'league'=>['name'=>'UEFA Şampiyonlar Ligi']]]];
    $payload=['kind'=>'90-minute','rows'=>[['id'=>101,'stage'=>'export','kickoff'=>$older->format(DATE_ATOM),'score'=>[2,1],'probabilities'=>$original['probabilities']]]];
    check(fr_store_studio($cfg,$payload,$older->modify('-30 minutes'),$schedule)['saved']===1,'90 minute forecast persisted on the server');
    check(fr_store_studio($cfg,$payload,$older->modify('-25 minutes'),$schedule)['saved']===0,'Duplicate is idempotent');
    check(fr_store_studio($cfg,$payload,$older->modify('+1 minute'),$schedule)['saved']===0,'Never accept a forecast after kickoff');
    $coupon=['kind'=>'coupon','rows'=>[['id'=>101,'kickoff'=>$older->format(DATE_ATOM),'tier'=>'low','market'=>48,'outcome'=>'Üst','line'=>9.5,'odds'=>1.8,'probability'=>.58]]];
    check(fr_store_studio($cfg,$coupon,$older->modify('-30 minutes'),$schedule)['saved']===1,'Coupon archived on server');
    $open=fr_review($cfg,'ucl',$data,$now,fn($date)=>$date===$time->format('Y-m-d')?[]:$fetch($date),fn()=>null);
    check($open['closedRounds']===0,'Missing once elapsed still waits for result');
    $closed=fr_review($cfg,'ucl',$data,$now->modify('+11 minutes'),$fetch);
    check($closed['closedRounds']===1,'Round closes once all results known');
    $record=pp_read($dir.'/forecast-review-ucl.json')['rounds']['week-6'];
    check(count(fr_global_review_rows($dir,strtotime($record['evaluatedAt']))) === count($record['matches']),
        'Global club review reads competition-keyed reports and flattens their match rows');
    check($record['summary']['exactScores']===2 && $record['studio']['coupon']['correct']===1 && $record['studio']['90-minute']['exact']===1,'Reports count only available pre-match snapshots');
    check($record['lessons']['scoreMisses']===0 && $record['studio']['90-minute']['correctOutcomes']===1,'Weekly lessons and studio outcomes are recorded on close');
    $surprise=$record['matches'][0];$surprise['result']['score']=['home'=>3,'away'=>5];
    $missing=$record['matches'][1];$missing['prediction']=null;
    $partial=array_replace($record,['round'=>'week-7','completedAfter'=>$record['completedAfter']+604800,'evaluatedAt'=>null,'matches'=>[$surprise,$missing]]);
    $report=['season'=>'2026-27','rounds'=>['week-7'=>$partial,'week-6'=>$record]];
    $latest=fr_latest_review($dir,'ucl',$report);
    check($latest['round']==='week-6' && $latest['results'][0]['kickoff']===$record['matches'][0]['kickoff'],
        'The results page keeps the last complete round and exposes match days');
    pp_write($dir.'/forecast-review-ucl-2026-27.json',$report);
    check(fr_latest_review($dir,'ucl',['season'=>'2027-28','rounds'=>[]])===$latest,'Show the previous season until the first completed round');
    unlink($dir.'/forecast-review-ucl-2026-27.json');
    $report['rounds']['week-7']['evaluatedAt']=$now->modify('+7 days')->format(DATE_ATOM);
    $latest=fr_latest_review($dir,'ucl',$report);
    check($latest['round']==='week-7' && $latest['results'][0]['actual']===$surprise['result']['score'] &&
        $latest['results'][1]['prediction']===null,'Switch to the newer completed round and preserve missing predictions');
    $lesson=fr_round_lessons([$surprise,$missing]);
    check($lesson['missingPreMatchForecasts']===1 && $lesson['outcomeMisses']===1 && (float)$lesson['actualMinusPredictedGoalsPerMatch']===5.0
        && $lesson['largestMisses'][0]['actualOutcomeProbability']===.18,'Separate poor forecast, surprise results and absent predictions');
    check($lesson['outcomes']['actual']===['home'=>1,'draw'=>0,'away'=>1]
        && $lesson['outcomes']['forecast']===['home'=>1,'draw'=>0,'away'=>0]
        && array_sum($lesson['outcomes']['correct'])===0,'Chart distinguishes forecasts, outcomes and correct prediction types');
    check(fr_recent_review_rows(['week-6'=>$record],strtotime($record['evaluatedAt'])-1)===[],'A round cannot inform an earlier forecast');
    $clubSignal=fr_club_features($original,[$surprise],[$surprise]);
    check($clubSignal['clubAway']>0 && fr_rates(['home'=>1.5,'away'=>1.5],$clubSignal,[])['away']===1.5
        && fr_rates(['home'=>1.5,'away'=>1.5],$clubSignal,['club'=>.12])['away']>1.5,'Club signals affect forecasts only when a calibrated weight is active');
    $cut=strtotime($record['evaluatedAt']);
    $base=['home'=>1.6,'away'=>1.1];
    $learning=fr_early_adjustment($dir,$original,'league-phase',$cut,$base);
    $knockout=fr_early_adjustment($dir,$original,'quarter-final',$cut,$base);
    check($learning['sample']===2&&$learning['through']==='week-6'&&$learning['rates']!==$base,'One closed round already affects the next projection');
    check(abs($knockout['competitionLog']['home'])<abs($learning['competitionLog']['home']),'League phase has less weight in knockouts');
    check(fr_early_adjustment($dir,$original,'league-phase',$cut-1,$base)['rates']===$base,'Future results never affect earlier forecasts');
    $domestic=array_replace($original,['competitionId'=>'en.1']);
    $spillover=fr_early_adjustment($dir,$domestic,'league',$cut,$base);
    check($spillover['sample']===0&&$spillover['competitionLog']['home']===0.0
        &&abs($spillover['rates']['home']-$base['home'])<abs($learning['rates']['home']-$base['home']),'European results have smaller club-only spillover');
    check($spillover['clubSources']['ucl']['home']['sample']===1,'New domestic forecasts expose the contributing UEFA competition per club');
    $domestic = array_replace($domestic,['kickoff'=>$time->modify('+3 days')->format(DATE_ATOM),'date'=>$time->modify('+3 days')->format('Y-m-d'),'seed'=>123]);
    $checkAt = $now->modify('+11 minutes');
    check(pp_released($domestic,$checkAt),'Fixture is already published');
    check(fr_refresh_current($domestic,$domestic,$dir,$checkAt->modify('-1 second'))===$domestic,'Closed European evidence was not yet available');
    $updated = fr_refresh_current($domestic+['domesticOutlook'=>['obsolete'=>true]],$domestic,$dir,$checkAt);
    check(!isset($updated['domesticOutlook']) && isset($updated['forecastReview']['early']['clubSources']['ucl']['home']) &&
        $updated['expectedGoals']!==$domestic['expectedGoals'],'Update the original published forecast itself');
    $rates=$updated['expectedGoals'];
    check($updated['probabilities']===pp_distribution($rates['home'],$rates['away'])['probabilities'] &&
        $updated['publishedScore']===pp_scenario_score_v2($rates['home'],$rates['away'],$updated['seed'])['score'],'Score and distribution come from the same current goal rates');
    $state=['predictions'=>[$updated['id']=>$updated]];
    pp_write($dir.'/state.json',$state);
    $replay=s3_replay($state,$updated['id'],$checkAt);
    $loads=0;
    $snapshot=static function () use (&$loads): array {
        $loads++;
        return ['teams'=>array_fill(0,2,['players'=>array_fill(0,11,['name'=>"Player $loads"])])];
    };
    $shared=s3_shared_replay($state,$updated['id'],$cfg,$checkAt,$snapshot);
    check(s3_shared_replay($state,$updated['id'],$cfg,$checkAt,$snapshot)===$shared && $loads===1,
        'Both views reuse the same starting XIs for a published replay revision');
    $nextState=$state;
    $nextState['predictions'][$updated['id']]['revisedAt']=$checkAt->modify('+1 minute')->format(DATE_ATOM);
    $nextShared=s3_shared_replay($nextState,$updated['id'],$cfg,$checkAt->modify('+1 minute'),$snapshot);
    check($nextShared['sharedRevision']===$shared['sharedRevision'] && $loads===1,
        'An official replay keeps its starting XIs across provider revisions');
    foreach ([
        ['Omonia','Omonoia Nicosia'],['Marsilya','Olympique Marseille'],['Celta Vigo','RC Celta'],
        ['Lyon','Olympique Lyonnais'],['K Almaty','Kairat'],['Un. Craiova','Universitatea Craiova'],
        ['FC Iberia 1999','Iberia'],['Kızıl Yıldız','Crvena Zvezda'],['Kuopion','KuPS'],['AGF Aarhus','AGF']
    ] as [$book,$provider]) check(idl_team_same($book,$provider), "Link current provider alias $book");
    check(!idl_team_same('Kairat (K)','Kairat'),'Female squad remains distinct');
    $weekFixture=array_replace($domestic,[
        'id'=>'af01af01af01af01af01af01','kickoff'=>$checkAt->modify('+7 days')->format(DATE_ATOM),
        'date'=>$checkAt->modify('+7 days')->format('Y-m-d'),'source'=>['name'=>'ESPN'],'result'=>null,
    ]);
    $olderDuplicate=array_replace($weekFixture,['id'=>'bd01bd01bd01bd01bd01bd01','source'=>['name'=>'OpenLigaDB']]);
    $published=$state['predictions'];
    $testState=['matches'=>[$weekFixture['id']=>$weekFixture],'predictions'=>$published+[$olderDuplicate['id']=>$olderDuplicate]];
    $e=['i'=>3365982,'d'=>strtotime($weekFixture['kickoff']),'hn'=>$weekFixture['home']['name'],'an'=>$weekFixture['away']['name']];
    check(iq_shared_event_fixture($testState,$e,$weekFixture['competitionId'])['id']===$weekFixture['id'],
        'The listed fixture wins over a duplicate from the forecast archive');
    $testState['predictions']=$published;
    pp_write($dir.'/state.json',$testState);
    $before=pp_read($dir.'/state.json')['predictions'][$updated['id']];
    $prepared=pp_prepare_shared_forecast($cfg+['analysis_source'=>'legacy'],$weekFixture['id'],$checkAt);
    check(isset($prepared['predictions'][$weekFixture['id']]['publishedScore']) && $prepared['predictions'][$updated['id']]===$before,
        'Prepare a day-seven fixture without modifying any other published forecast');
    check(pp_prepare_shared_forecast($cfg,$weekFixture['id'],$checkAt)['predictions'][$weekFixture['id']]===pp_read($dir.'/state.json')['predictions'][$weekFixture['id']],
        'Repeated preparation reuses the published forecast');
    pp_write($dir.'/state.json',$state);
    $studios=iq_published_forecast($cfg,$updated['home']['name'],$updated['away']['name'],strtotime($updated['kickoff']));
    check($replay['expectedGoals']===$studios['expectedGoals'] && $replay['targetScore']===array_values($studios['score']),
        '11v11 replay and both studios receive the current score and rates');
    check(fr_refresh_current($updated,$domestic,$dir,$checkAt->modify('+1 minute'))===$updated,'Repeated refreshes are idempotent');
    check(fr_refresh_current($domestic,$domestic,$dir,new DateTimeImmutable($domestic['kickoff']))===$domestic,'Never revise after kickoff');
    $unrelated = array_replace($domestic,['home'=>['name'=>'Trabzonspor'],'away'=>['name'=>'Hoffenheim']]);
    check(fr_refresh_current($unrelated,$unrelated,$dir,$checkAt)===$unrelated,'No cross-competition effect for unrelated teams');
    $futureEurope=array_replace($domestic,['competitionId'=>'ucl']);
    check(fr_refresh_current($futureEurope,$futureEurope,$dir,$checkAt)['expectedGoals']!==$futureEurope['expectedGoals'],
        'The existing forecast for the next round of the same tournament is refreshed');
    $adjusted=$record['matches'][0];
    $adjusted['prediction']['early']=$learning;
    check(fr_early_assessment([$adjusted])['evaluated']===1,'Later rounds can compare recorded baseline and adjusted forecasts');
    $trend=fr_team_reports([$surprise]);
    check($trend['arsenal']['averageGoalError']['for']===1.0 && $trend['arsenal']['averageGoalError']['against']===4.0,'Team records direction of goal errors');
    $archive=$dir.'/forecast-studio-'.$older->format('Y-m-d').'.json';$originalStudio=pp_read($archive);
    check(fr_compact_studio($cfg,$now)===0,'Do not archive during the active evaluation window');
    check(fr_compact_studio($cfg,$now->modify('+37 days'))===1&&!is_file($archive)&&fr_studio_read($archive)===$originalStudio,'Compact only reviewed records and read them back exactly');
    check(fr_fit([[$record['matches'][0]]],[])['status']==='collecting','Small slate must not promote');
    check(fr_stage('UEFA Champions League Quarter-finals - 2nd Leg')['leg']===2,'Verified second leg');
    check(fr_stage('Qualifying play-offs 2nd leg')===null,'Do not confuse qualifiers and knockout rounds');
    check(fr_result($original,[101=>['d'=>$older->getTimestamp(),'h'=>'Arsenal','a'=>'Bayern Munich','s'=>6,'home'=>['g'=>null],'away'=>['g'=>1]]],null,$older->getTimestamp())===null,'Missing score is not zero');
    check(idl_team_same('Olympique de Marseille','Marsilya') && !idl_team_same('Olympique de Marseille','Marsilya (K)'),
        'Turkish Marseille alias retains squad identity checks');
    $rescheduled=$time->modify('-135 minutes');
    $row=$make('moved','celje','olympiacos',$time);
    $data=['competitionId'=>'uel','season'=>'2026-27','matches'=>[$row],'teams'=>[
        ['id'=>'celje','name'=>'Celje'],['id'=>'olympiacos','name'=>'Olympiacos'],
    ]];
    $fixture=['home'=>'Celje','away'=>'Olympiacos','kickoff'=>$time->getTimestamp()];
    $candidate=['round'=>'6','home'=>['name'=>'NK Celje'],'away'=>['name'=>'Olympiacos'],'status'=>[
        'utcTime'=>$rescheduled->format(DATE_ATOM),'finished'=>true,'reason'=>['short'=>'FT'],'scoreStr'=>'1 - 1',
    ]];
    check(fm_index_match([$candidate],$fixture,5)===null && fm_index_match([$candidate],$fixture,6)===$candidate,
        'Use the specific round to recover a rescheduled match');
    $archiveCandidate=$candidate;$archiveCandidate['status']['finished']=false;$fixture['kickoff']=$rescheduled->getTimestamp();
    check(fm_index_match([$archiveCandidate],$fixture)===$archiveCandidate && fm_index_match([$archiveCandidate],$fixture,6)===null,
        'An outdated index can locate archive detail but cannot itself verify a final score');
    $event=['d'=>$rescheduled->getTimestamp(),'h'=>'NK Celje','a'=>'Olympiacos','s'=>6,'home'=>['g'=>1],'away'=>['g'=>1]];
    $index=fn()=>'<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>[
        'details'=>['id'=>73],'fixtures'=>['allMatches'=>[$candidate]],
    ]]]).'</script>';
    $closed=fr_review($cfg,'uel',$data,$now,fn()=>['events'=>[9001=>$event]],$index);
    $results=fr_latest_review($dir,'uel',pp_read($dir.'/forecast-review-uel.json'))['results'];
    check($closed['closedRounds']===1 && $results[0]['kickoff']===$rescheduled->getTimestamp() &&
        $results[0]['actual']===['home'=>1,'away'=>1], 'Corrected kickoff reaches the review and archive payload');
    $archive=['competition'=>'es.1','season'=>'2026-27','round'=>'week-6','complete'=>true,
        'completedAfter'=>$older->getTimestamp()+5700,'matches'=>[
            ['competition'=>'es.1','home'=>'Real Madrid','away'=>'Girona','kickoff'=>$older->format(DATE_ATOM),'score'=>[2,1]],
            ['competition'=>'es.1','home'=>'Barcelona','away'=>'Valencia','kickoff'=>$older->format(DATE_ATOM),'score'=>[0,0]],
        ]];
    $newer=array_replace($archive,['round'=>'week-7','complete'=>false,'completedAfter'=>$archive['completedAfter']+86400]);
    pp_write($dir.'/finished-es.1.json',['rounds'=>['week-6'=>$archive,'week-7'=>$newer]]);
    $saved=array_replace($original,['competitionId'=>'es.1','season'=>'2026-27',
        'home'=>['name'=>'Real Madrid CF'],'away'=>['name'=>'Girona'],'kickoff'=>$older->format(DATE_ATOM)]);
    $tooLate=array_replace($saved,['home'=>['name'=>'Barcelona'],'away'=>['name'=>'Valencia'],'revisedAt'=>$older->format(DATE_ATOM)]);
    pp_write($dir.'/state.json',['predictions'=>[$saved,$tooLate]]);
    $visible=fr_visible_review($cfg,'es.1',[],$now);
    check($visible['round']==='week-6' && count($visible['results'])===2 &&
        $visible['results'][0]['prediction']===['home'=>2,'away'=>1] &&
        $visible['results'][1]['prediction']===null,'Completed video archive immediately shows real scores and only genuine pre-match forecasts');
    $archived=fr_review($cfg,'es.1',['competitionId'=>'es.1','season'=>'2026-27','matches'=>[]],$now);
    $stored=pp_read($dir.'/forecast-review-es.1.json');
    check($archived['closedRounds']===1 && $stored['rounds']['week-6']['summary']['exactScores']===1 &&
        fr_visible_review($cfg,'es.1',$stored,$now)['results']===$visible['results'],
        'Cron persists a recovered report with the same exact-score results as the view');
    $enriched=$original;$enriched['analysis']['iddaa']['tables']=['home'=>['rank'=>9,'points'=>9,'played'=>5,'gapTop8'=>1,'gapTop24'=>-4],'away'=>['rank'=>20,'points'=>4,'played'=>5,'gapTop8'=>6,'gapTop24'=>-1]];
    check(fr_context($enriched,[],$older->modify('-1 day'))['home']['remaining']===3,'UEFA league matches remaining uses eight rounds');
    $slates=[];
    for($i=0;$i<7;$i++)for($j=0;$j<18;$j++)$slates[$i][]=['kickoff'=>($i+2)*604800+$j,'prediction'=>['base'=>['home'=>1.5,'away'=>1.3],'features'=>[],'at'=>($i+2)*604800-3600],'result'=>['score'=>['home'=>2,'away'=>1]]];
    check(fr_fit($slates,[])['status']==='promoted','Stable correction must be able to pass chronological holdout');
    foreach($slates[6] as &$r)$r['result']['score']=['home'=>0,'away'=>4];unset($r);
    foreach($slates[5] as &$r)$r['result']['score']=['home'=>0,'away'=>4];unset($r);
    check(fr_fit($slates,[])['status']==='retained','Reject correction when validation score falls');
    echo "forecast-review: OK\n";
} finally {foreach(glob($dir.'/*') as $file)unlink($file);rmdir($dir);}
