<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
function verify395($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$kick=1797537600;
$model=['at'=>$kick-8100,'id'=>'fc3a714108f56a96ff5bb585','score'=>fr_score([3,2]),'family'=>'test','probabilities'=>['home'=>.6,'draw'=>.25,'away'=>.15]];
$row=['home'=>'Crvena Zvezda','away'=>'Trabzonspor','kickoff'=>$kick,'prediction'=>$model,'result'=>['score'=>fr_score([2,1])]];
$dir=sys_get_temp_dir().'/check-'.bin2hex(random_bytes(4));
$rows=vr_attach([$row],$dir,'uecl');
$fields=vr_public_fields($rows[0]);
verify395($fields['modelPrediction']===fr_score([3,2]) && $fields['videoPrediction']===fr_score([0,1]),'sources');
$now=new DateTimeImmutable('@'.($kick+10000));
$sample=fn($matches)=>['rounds'=>['week-6'=>['completedAfter'=>$kick+5700,'evaluatedAt'=>$now->format(DATE_ATOM),'matches'=>$matches]]];
$before=$sample([$row]);fr_train_closed($before,$now);
foreach(array_merge(FR_COMPETITIONS,array_keys(DC_FEEDS)) as $comp){
    $clone=$rows;
    $clone[0]['videoPrediction']=['source'=>'video-export','edited'=>true,'score'=>fr_score([0,1]),'savedAt'=>gmdate('c',$kick-500)];
    $working=$sample($clone);
    $r=vr_round($working['rounds']['week-6'],$dir,$comp);
    verify395($r['summary']['correctOutcomes']===1 && !$r['summary']['exactScores'] && !$r['videoSummary']['correctOutcomes'],'outcome');
    verify395($r['summary']['evaluated']===1 && $r['videoSummary']['evaluated']===1,'one each');
    verify395(array_sum(array_column($r['teams'],'correctOutcomes'))===2,'team');
    fr_train_closed($working,$now);
    verify395($before['decision']===$working['decision'],'training input');
}
$rows[0]['result']=null;
verify395(fr_metrics($rows)['evaluated']===0 && vr_metrics($rows)['evaluated']===0,'pending');
$rows[0]['result']=$row['result'];
$rows[0]['prediction']=null;
verify395(fr_metrics($rows)['evaluated']===0 && vr_metrics($rows)['evaluated']===1,'no model');
$rows[0]['prediction']=$model;
$rows[0]['prediction']['at']=$kick;
$late=$sample($rows);fr_train_closed($late,$now);
verify395(empty($late['decision']),'late forecast');
$rows[0]['videoPrediction']['source']='legacy-studio';
verify395(!vr_video_score($rows[0]),'preview');
echo "V395 model / video separation passed\n";
