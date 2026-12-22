<?php
require __DIR__.'/../server/lib.php';
function check413($pass,$reason){if(!$pass)throw new RuntimeException($reason);}
$cfg=['storage_dir'=>sys_get_temp_dir().'/cup413-'.bin2hex(random_bytes(4))];mkdir($cfg['storage_dir']);
$now=new DateTimeImmutable('2026-12-22T11:00:00+03:00');
$kick='2026-12-22T20:30:00+03:00';
$raw=['i'=>1234567,'d'=>strtotime($kick),'hn'=>'Fenerbahçe','an'=>'Erzincan FY','m'=>[['s'=>1,'st'=>1,
    'o'=>[['n'=>'1','odd'=>1],['n'=>'0','odd'=>10.65],['n'=>'2','odd'=>17.6]]]]];
$market=iq_market(iq_event_compact('event/1234567',$raw));
check413(abs($market['1x2']['home']-.869)<.001 && !isset($market['odds']),'normalized floor price');
check413(!isset(iq_market(idd_compact('event/1234567',$raw))['1x2']),'floor excluded from coupon');
$bad=$raw;array_pop($bad['m'][0]['o']);
check413(!isset(iq_event_compact('event/1234567',$bad)['floorPrices']),'incomplete');
$p=['home'=>['name'=>$raw['hn']],'away'=>['name'=>$raw['an']],'season'=>'2026-27','date'=>'2026-12-22',
    'kickoff'=>$kick,'competitionId'=>'tr.cup','id'=>'example','seed'=>3853964843,'officialLocked'=>true,
    'scoreSelection'=>['policy'=>PP_SCENARIO_POLICY_V2],'publishedScore'=>['home'=>2,'away'=>2],
    'expectedGoals'=>['home'=>2.49,'away'=>.66],'forecastReview'=>['early'=>['baseline'=>['home'=>1.727,'away'=>1.421]]],
    'analysis'=>['iddaa'=>['eventId'=>1234567]],'quality'=>['modelVersion'=>'pp-iddaa-insight-1']];
$state=['predictions'=>['example'=>$p,'manual'=>['manualScore'=>true]+$p,'played'=>['result'=>['home'=>0,'away'=>1]]+$p,
    'live'=>['kickoff'=>'2026-12-22T10:30:00+03:00']+$p,'other'=>['competitionId'=>'tr.1']+$p]];
$before=$state;
check413(dc_repair_round413($state,$cfg,$now,fn()=>$raw),'repair');
$r=$state['predictions']['example'];
check413($r['publishedScore']['home']>$r['publishedScore']['away']&&$r['officialLocked']&&$r['cupRevision413']['score']===$p['publishedScore'],'preserve and correct');
check413($r['analysis']['cupStandings']['away']['tier']===3 && $r['analysis']['cupStandings']['home']['rank']===6,'levels');
check413(dc_tr_december()[dc_tr_id('Bursaspor')][1]===1 && dc_tr_id('Adana Demirspor')===null,'identity');
check413(!dc_repair_round413($state,$cfg,$now,fn()=>$raw),'idempotent');
foreach(['manual','played','live','other'] as $id)check413($state['predictions'][$id]===$before['predictions'][$id],'protected');
check413(dc_tr_standings($p,[],new DateTimeImmutable('2026-12-01'))===[],'future table');
echo "V413 OK\n";
