<?php
declare(strict_types=1);
// V429: ESPN goals line, late prices, and a varied but still best-supported round.
require __DIR__.'/../server/lib.php';
function ok429(bool $x,string $m):void{if(!$x)throw new RuntimeException($m);}
$line=fn($l,$o,$u)=>[['total'=>['over'=>['close'=>['line'=>"o$l",'odds'=>$o]],'under'=>['close'=>['line'=>"u$l",'odds'=>$u]]]]];
$t=pp_espn_total($line('3.5','+125','-155'));ok429($t['line']===3.5&&$t['over']>.4&&$t['over']<.45,'line and fair chance');
ok429(pp_espn_total($line('2.5','EVEN','-120'))['over']<.5&&pp_espn_total([])===null&&pp_espn_total($line('2.5','+125',null))===null&&pp_espn_total($line('2.25','+100','-120'))===null,'only complete lines');
$o=['home'=>2.1,'draw'=>3.5,'away'=>3.4];$sum=fn($r)=>$r['home']+$r['away'];
ok429($sum(se_market($o,.62))>$sum(se_market($o,.45))+.5&&$sum(se_market($o,.45,null,3.5))>$sum(se_market($o,.45,null,2.5))+.6&&$sum(se_market($o,.5,null,3.0))>$sum(se_market($o,.5)),'the goals price sets the total');
// A round of near-identical matches is varied; the side never changes and high scores come as often as the forecasts expect.
$mk=fn($id,$h,$a,$s,$c='en.1',$k='2026-12-26T15:00:00Z',$v=SE_VERSION)=>['id'=>$id,'competitionId'=>$c,'kickoff'=>$k,'publishedScore'=>$s,'expectedGoals'=>['home'=>$h,'away'=>$a],'quality'=>['inputs'=>['engine'=>['version'=>$v]]]];
$list=[];$used=[];$goals=0;
for($i=0;$i<10;$i++){
    $h=1.12+.02*$i;$a=1.9+.01*$i;$m=$mk("m$i",$h,$a,null);se_slate($list);$round=se_used($m);$p=se_pick($h,$a,[],null,$round);$s=$p['score'];$k=$s['home'].'-'.$s['away'];
    ok429($s['away']>$s['home'],"a clear away side is never turned around ($k)");
    ok429(se_pick($h,$a,[],null,$round)===$p,'same evidence, same score');$list["m$i"]=$mk("m$i",$h,$a,$s);$used[$k]=($used[$k]??0)+1;$goals+=$s['home']+$s['away'];
}
ok429(count($used)>=5&&max($used)<=3,'varied: '.json_encode($used));ok429($goals>=24&&$goals<=36,"goals near the expected 31: $goals");
// Neighbours: same competition, same round, this engine only; a published score stays unless another is clearly better.
$s=['home'=>1,'away'=>2];$sum=fn($r)=>round(array_sum($r['total']),6);
$list=['a'=>$mk('a',1.2,1.9,$s),'b'=>$mk('b',1.2,1.9,$s,'en.1','2026-12-27T15:00:00Z'),'c'=>$mk('c',1.2,1.9,$s,'en.1','2026-12-30T15:00:00Z'),'d'=>$mk('d',1.2,1.9,$s,'pt.1'),'e'=>$mk('e',1.2,1.9,$s,'en.1','2026-12-26T15:00:00Z','score-engine-429')];
se_slate($list);$r=se_used($list['a']);ok429($r['owed']['1-2']<-.5&&$r['owed']['1-2']>-1&&abs($sum($r))<1e-6&&$r['keep']===null,'one neighbour only');
$free=se_pick(1.2,1.9,[],null,$r)['score'];ok429($free!==$s,'the round moves on');se_slate($list,$s);
ok429(se_used($list['c'])['keep']==='1-2'&&se_pick(1.2,1.9,[],null,['keep'=>'1-2'])['score']===$s&&se_pick(1.2,1.9,[],null,['keep'=>'5-0'])['score']!==['home'=>5,'away'=>0],'own score is kept');se_slate([]);
// A price that opens later is taken once.
$now=new DateTimeImmutable('2026-12-24T09:00:00Z');$m=['kickoff'=>'2026-12-28T15:00:00Z','date'=>'2026-12-28'];$p=$m+['seed'=>1,'expectedGoals'=>['home'=>1,'away'=>1],'quality'=>['inputs'=>['engine'=>['version'=>SE_VERSION,'source'=>null]]]];
$snap=['marketSnapshot'=>['provider'=>'DraftKings','capturedAt'=>'2026-12-24T08:00:00Z','odds'=>$o,'total'=>['line'=>2.5,'over'=>.55]]];$with=function($e)use($p){$p['quality']['inputs']['engine']=$e+['version'=>SE_VERSION];return $p;};
ok429(!se_upgrade_due($p,$m,$now)&&se_upgrade_due($p,$m+$snap,$now)&&se_upgrade_due($with(['source'=>'DraftKings']),$m+$snap,$now),'new price or goals line');
ok429(!se_upgrade_due($with(['source'=>'DraftKings','goalsPrice'=>true]),$m+$snap,$now)&&!se_upgrade_due($with(['source'=>'iddaa']),$m+$snap,$now)&&!se_upgrade_due(['videoPrediction'=>1]+$p,$m+$snap,$now),'once, and iddaa stays final');
echo "V429 OK\n";
