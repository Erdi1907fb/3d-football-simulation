<?php
declare(strict_types=1);
// V425: statistics, cards and substitutions for cups whose main source has none.
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check425($ok,$why){if(!$ok)throw new RuntimeException($why);}
$stats=fn($on)=>['stats'=>['home'=>['ball_possession'=>62,'shots_on_target'=>$on,'corner_kicks'=>4,'fouls'=>7,'yellow_cards'=>1,'red_cards'=>0,'total_shots'=>null],
    'away'=>['ball_possession'=>38,'shots_on_target'=>1,'corner_kicks'=>0,'fouls'=>12,'yellow_cards'=>0,'red_cards'=>0,'total_shots'=>null]]];
$inc=['incidents'=>[['type'=>'goal','minute'=>10,'is_home'=>true,'player'=>'A','assist'=>'B','goal_type'=>'regular'],['type'=>'goal','minute'=>50,'is_home'=>true,'player'=>'C','goal_type'=>'regular'],
    ['type'=>'card','minute'=>90,'added_time'=>2,'is_home'=>true,'card_type'=>'yellow','player'=>'D'],['type'=>'substitution','minute'=>60,'is_home'=>false,'player_in'=>'E','player_out'=>'F'],['type'=>'injuryTime','minute'=>90,'length'=>4]]];
$goal=fn($min,$who)=>['side'=>0,'min'=>$min,'added'=>0,'kind'=>'open','scorer'=>$who];
$match=['score'=>[2,0],'story'=>['shots'=>[],'goals'=>[$goal(10,'A'),$goal(50,'C')],'events'=>[],'points'=>[],'added'=>[0,0,0,0],'finalStats'=>[[],[]]]];
$s=gd_merge($match,gd_convert($stats(5),$inc)+['at'=>1])['story'];
check425($s['finalStats'][0]==['possession'=>62,'onTarget'=>5,'corners'=>4,'fouls'=>7,'yellow'=>1,'red'=>0] && !isset($s['finalStats'][0]['shots']),'totals');
check425(array_column($s['events'],'type')===['sub','yellow'] && $s['added']===[0,4,0,0] && $s['goals'][0]['assist']==='B','cards and stoppage time');
$s=gd_merge($match,gd_convert($stats(1),$inc)+['at'=>1])['story'];
check425(!isset($s['finalStats'][0]['onTarget'],$s['finalStats'][1]['onTarget']) && $s['finalStats'][0]['corners']==4,'impossible shots on target');
// A match that already has statistics keeps its own.
$own=$match;$own['story']['finalStats']=[['shots'=>9.0],['shots'=>2.0]];$own['story']['events']=[['type'=>'red','min'=>5,'added'=>0,'side'=>1,'player'=>'Z']];
$s=gd_merge($own,gd_convert($stats(5),$inc)+['at'=>1])['story'];
check425($s['finalStats']===$own['story']['finalStats'] && $s['events']===$own['story']['events'],'main source first');
echo "V425 OK\n";
