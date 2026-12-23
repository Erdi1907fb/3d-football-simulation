<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/basketball.php';
function check_bb(bool $ok):void{if(!$ok)throw new Exception('basketball review failed');}
check_bb(bb_video_score('nba','123',['mean'=>[100.1,100.2],'homeWin'=>50])===[114,113]);
$ts=strtotime('2026-12-08 18:00 UTC');
foreach(BB_LEAGUES as $lg){
    $fixtures=[];$saved=[];
    foreach([0,1,7,8] as $i=>$days){
        $fixtures[$i]=['id'=>(string)$i,'home'=>'1','away'=>'2','round'=>$i<2?12:13,'kickoff'=>$ts+$days*86400];
        $saved[$i]=['at'=>$ts-60,'home'=>'1','away'=>'2','score'=>[100,90]];
    }
    $now=$ts+10*86400;
    $fixtures[0]['score']=[100,90];
    [$r,$a,$b]=bb_rounds($fixtures,$lg,$saved,$now);
    check_bb(!$r['complete']&&$r['exact']===1&&$r['total']===2&&!$b&&!$a);
    $fixtures[1]['score']=[90,105];
    [$r,$a,$b]=bb_rounds($fixtures,$lg,$saved,$now);
    check_bb($r['complete']&&$r['correct']===1&&count($a)===1&&$r['mae']===6.3);
    $p=bb_adjust(['mean'=>[100,90]],$fixtures[2],$b);
    check_bb($p['mean'][0]<100&&$p['mean'][1]>90);
    $fixtures[2]['score']=[105,100];$saved[2]['at']=$fixtures[2]['kickoff'];
    [$next,$a2,$b2]=bb_rounds($fixtures,$lg,$saved,$now);
    check_bb(count($next['matches'])===1&&$next['count']===0&&$a2===$a&&$b2===$b);
}
echo "PASS both leagues, partial, rollover, no hindsight, overtime and calibration\n";
