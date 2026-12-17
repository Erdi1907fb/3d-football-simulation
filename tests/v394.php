<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/week-forecast.php';
function verify394($ok,$message){if(!$ok)throw new RuntimeException($message);}
$dir=sys_get_temp_dir().'/film-'.bin2hex(random_bytes(6));mkdir($dir);
try{
    $cfg=['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul'];
    $kick=new DateTimeImmutable('2027-01-19T20:00:00Z');
    $p=['id'=>72,'kickoff'=>$kick->format(DATE_ATOM),'probabilities'=>['home'=>.5,'draw'=>.3,'away'=>.2]];
    $schedule=fn()=>['matches'=>[$p+['home'=>'Ajax','away'=>'Getafe','league'=>['name'=>'UEFA Konferans Ligi']]]];
    $store=fn($sc,$stage,$min)=>fr_store_studio($cfg,['kind'=>'90-minute','rows'=>[$p+['score'=>$sc,'stage'=>$stage]]],$kick->modify("$min minutes"),$schedule);
    $row=['home'=>'Ajax','away'=>'Getafe','kickoff'=>$kick->getTimestamp(),'prediction'=>$p+['score'=>fr_score([3,2])],'result'=>['score'=>fr_score([2,0]),'eventId'=>72]];
    $attach=fn($r)=>vr_attach([$r],$dir,'uecl')[0];
    $store([3,1],'preview',-60);
    verify394($attach($row)===$row,'preview must not win');
    verify394($store([2,0],'export',-50)['accepted']===1,'export');
    verify394($store([4,0],'export',-30)['differentExport']===1,'conflict');
    verify394(!$store([0,0],'export',1)['accepted'],'past');
    $r=$attach($row);
    verify394($r['prediction']===$row['prediction']&&$r['result']===$row['result'],'immutable');
    verify394(fr_metrics([$r])['exactScores']===1 && fr_round_lessons([$r])['scoreMisses']===0,'summary');
    verify394(fr_studio_metrics([$r],$dir)['90-minute']['evaluated']===1,'one sample');
    verify394(fr_public_round(['matches'=>[$r]])['results'][0]['prediction']===fr_score([2,0]),'first export');
    $row['result']['eventId']=null;
    verify394(isset($attach($row)['videoPrediction']),'team fallback');
    $row['away']='Real Madrid';
    verify394(!isset($attach($row)['videoPrediction']),'wrong team');
    verify394(count(vr_evidence())===20,'evidence count');
    foreach(vr_evidence() as $id=>[$league,$time,$fixture,$h,$a,$score]){
        $record=['home'=>$h,'away'=>$a,'kickoff'=>$time,'prediction'=>null,'result'=>['score'=>null]];
        $resolved=vr_attach([$record],$dir,$league)[0];
        verify394(vr_prediction($resolved)['score']===fr_score($score)&&!$resolved['result']['score'],'evidence');
        $record['kickoff']+=86400;
        verify394(!vr_prediction(vr_attach([$record],$dir,$league)[0]),'no rematch crossover');
    }
    echo "V394 passed\n";
}finally{foreach(glob("$dir/*")as $f)unlink($f);rmdir($dir);}
