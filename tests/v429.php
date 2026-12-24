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
// A round of near-identical matches is varied; the chosen side never flips and support stays close to the best.
$used=[];$seen=[];
for($i=0;$i<8;$i++){
    $h=1.12+.02*$i;$a=1.9+.01*$i;$base=se_pick($h,$a);$p=se_pick($h,$a,[],null,$used);$s=$p['score'];$k=$s['home'].'-'.$s['away'];
    ok429($s['away']>=$s['home'],"a clear away side is never turned into a home win ($k)");
    $u=fn($q)=>$q['selection']['probability']+SE_SIDE*$q['selection']['resultProbability'];ok429($u($p)>=$u($base)-SE_REACH-.01,'support stays close');
    ok429(se_pick($h,$a,[],null,$used)===$p,'same evidence, same score');$used[$k]=($used[$k]??0)+1;
}
ok429(count($used)>=4&&max($used)<=3,'varied: '.json_encode($used));
ok429(se_pick(3.2,.4,[],null,['3-0'=>1])['score']['home']>=2&&!isset(se_pick(1.1,1.9)['selection']['roundAlternativeTo']),'a lone match keeps the best score');
// Neighbours: same competition, same round, this engine only; the match's own earlier score is exempt.
$n=fn($id,$c,$k,$s,$v=SE_VERSION)=>['id'=>$id,'competitionId'=>$c,'kickoff'=>$k,'publishedScore'=>$s,'quality'=>['inputs'=>['engine'=>['version'=>$v]]]];$s=['home'=>1,'away'=>2];
$list=['a'=>$n('a','en.1','2026-12-26T15:00:00Z',$s),'b'=>$n('b','en.1','2026-12-27T15:00:00Z',$s),'c'=>$n('c','en.1','2026-12-30T15:00:00Z',$s),'d'=>$n('d','pt.1','2026-12-26T15:00:00Z',$s),'e'=>$n('e','en.1','2026-12-26T15:00:00Z',$s,'score-engine-427')];
se_slate($list);ok429(se_used($list['a'])===['1-2'=>1],'round only');se_slate($list,$s);ok429(se_used($list['a'])===[],'own score is kept');se_slate([]);
// A price that opens later is taken once.
$now=new DateTimeImmutable('2026-12-24T09:00:00Z');$m=['kickoff'=>'2026-12-28T15:00:00Z','date'=>'2026-12-28'];$p=$m+['seed'=>1,'expectedGoals'=>['home'=>1,'away'=>1],'quality'=>['inputs'=>['engine'=>['version'=>SE_VERSION,'source'=>null]]]];
$snap=['marketSnapshot'=>['provider'=>'DraftKings','capturedAt'=>'2026-12-24T08:00:00Z','odds'=>$o,'total'=>['line'=>2.5,'over'=>.55]]];$with=function($e)use($p){$p['quality']['inputs']['engine']=$e+['version'=>SE_VERSION];return $p;};
ok429(!se_upgrade_due($p,$m,$now)&&se_upgrade_due($p,$m+$snap,$now)&&se_upgrade_due($with(['source'=>'DraftKings']),$m+$snap,$now),'new price or goals line');
ok429(!se_upgrade_due($with(['source'=>'DraftKings','goalsPrice'=>true]),$m+$snap,$now)&&!se_upgrade_due($with(['source'=>'iddaa']),$m+$snap,$now)&&!se_upgrade_due(['videoPrediction'=>1]+$p,$m+$snap,$now),'once, and iddaa stays final');
echo "V429 OK\n";
