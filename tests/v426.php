<?php
declare(strict_types=1);
/* V426: VAR decisions and shooters of a finished match. */
require_once __DIR__.'/../server/lib.php';require_once __DIR__.'/../server/finished-matches.php';require_once __DIR__.'/../server/goal-details.php';
function ok(bool $v,string $m):void { if (!$v) { fwrite(STDERR,"FAIL $m\n");exit(1); } }
$goal=fn($min,$p,$home=true,$add=null)=>['type'=>'goal','minute'=>$min,'added_time'=>$add,'is_home'=>$home,'player'=>$p,'goal_type'=>'regular'];
$var=fn($min,$p,$call,$conf,$home=true,$add=null)=>['type'=>'varDecision','minute'=>$min,'added_time'=>$add,'is_home'=>$home,'player'=>$p,'decision'=>$call,'confirmed'=>$conf];
$inc=['incidents'=>[$goal(65,'N. K'),$goal(90,'L. Rota',false,7),
    $var(50,'D. W','goalAwarded',false),              // ruled out
    $var(67,'N. K','goalNotAwarded',false),           // stands, two minutes later
    $var(90,'L. Rota','goalNotAwarded',false,false,8),
    $var(30,'Z','goalNotAwarded',false),              // stands, but no such goal: dropped
    $var(65,'N. K','goalAwarded',false),              // contradicts the scorers' list: dropped
    $var(20,'Q','penaltyNotAwarded',false)]];
$shot=['home'=>true,'min'=>40,'pos'=>['x'=>8,'y'=>50],'gm'=>['y'=>50,'z'=>10],'xg'=>.4,'type'=>'blocked-off-line','player_id'=>7];
$hit=fn($home,$min,$add)=>['home'=>$home,'min'=>$min,'added'=>$add,'type'=>'goal','player_id'=>9]+$shot;
$doc=gd_convert(['shotmap'=>[$shot,$hit(true,65,0),$hit(false,90,7)],'average_positions'=>['home'=>[['player_id'=>7,'name'=>'S. Seven']]]],$inc,['commentary'=>[['type'=>'goal','player'=>['id'=>9,'name'=>'N. K'],'minute'=>65]]]);
ok(array_map(fn($r)=>[$r['side'],$r['min'],$r['added'],$r['allowed']],$doc['reviews'])===[[0,50,0,false],[0,65,0,true],[1,90,7,true]],'reviews '.json_encode($doc['reviews']));
ok($doc['shots'][0]['player']==='S. Seven' && $doc['shots'][0]['line']===true && $doc['shots'][0]['type']==='block' && $doc['shots'][1]['player']==='N. K','shooters');
$story=['goals'=>[['side'=>0,'min'=>66,'added'=>0,'kind'=>'open','scorer'=>'Nikola K'],['side'=>1,'min'=>90,'added'=>7,'kind'=>'open','scorer'=>'Lazaros Rota']],'events'=>[],'shots'=>[],'reviews'=>[],'points'=>[[1,.1]],'finalStats'=>[[],[]],'added'=>[0,7]];
$m=gd_merge(['story'=>$story],$doc)['story'];
ok(array_map(fn($r)=>[$r['min'],$r['added'],$r['player'],$r['allowed']],$m['reviews'])===[[50,0,'D. W',false],[66,0,'Nikola K',true],[90,7,'Lazaros Rota',true]],'archive minutes '.json_encode($m['reviews']));
ok($m['goals'][0]['scorer']==='Nikola K' && count($m['goals'])===2,'score untouched');
$own=[['side'=>0,'min'=>12,'added'=>0,'player'=>'Main','allowed'=>false]];
ok(gd_merge(['story'=>['reviews'=>$own]+$story],$doc)['story']['reviews']===$own,'main source wins');
ok(fm_shot_detail(['eventType'=>'Post','playerName'=>'Full Name'])['player']==='Full Name','main source shooter');
echo "v426 php OK\n";
