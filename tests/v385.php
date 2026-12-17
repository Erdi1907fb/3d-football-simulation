<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
function check385(bool $v,string $message):void{if(!$v)throw new RuntimeException($message);}
$now=new DateTimeImmutable('2026-12-16T01:00:00+03:00');
$dir=sys_get_temp_dir().'/v385-'.bin2hex(random_bytes(6));
$book=fn($name)=>['competitions'=>[['name'=>$name,'matches'=>array_map(fn($i)=>['t'=>$now->getTimestamp()-86400*$i],range(1,6))]]];
$p=['competitionId'=>'es.cup','date'=>'2026-12-16','kickoff'=>'2026-12-16T23:00:00+03:00','seed'=>851064486,
    'home'=>['name'=>'Fourth'],'away'=>['name'=>'First'],'scoreSelection'=>['policy'=>PP_SCENARIO_POLICY_V2],
    'expectedGoals'=>['home'=>1.53768,'away'=>1.40306],'publishedScore'=>['home'=>3,'away'=>0],
    'analysis'=>['iddaa'=>['notebooks'=>['home'=>$book('Segunda Federación'),'away'=>$book('LaLiga')]]]];
$m=$p;unset($m['analysis']);
$f=fr_refresh_current($p,$m,$dir,$now);
check385($f['publishedScore']===['home'=>0,'away'=>2],'limited data scenario');
check385(abs(array_sum($p['expectedGoals'])-array_sum($f['expectedGoals']))<1e-8,'goal total');
check385(fr_refresh_current($f,$m,$dir,$now)===$f,'no compounding');
check385(fr_refresh_current($p,$m,$dir,new DateTimeImmutable($m['kickoff']))===$p,'kickoff');
check385(fr_refresh_current($p,$m+['result'=>[0,0]],$dir,$now)===$p,'settled');
$priced=dc_level_adjustment($p+['quality'=>['inputs'=>['marketWeight'=>.65]]],$now->getTimestamp());
check385(abs($priced['logHome'])<.15,'market dampens prior');
foreach(['tr'=>['1. Lig','Süper Lig'],'en'=>['Lig 2','Premier Lig'],'de'=>['3. Liga','Bundesliga'],
    'fr'=>['Ligue 2','Ligue 1'],'it'=>['Serie B','Serie A'],'es'=>['LaLiga 2','LaLiga']] as $country=>[$lower,$top]){
    check385(dc_level($book($lower),$country,$now->getTimestamp())['tier']>1 && dc_level($book($top),$country,$now->getTimestamp())['tier']===1,$country);
}
check385(!dc_level($book('Unknown'),'es',$now->getTimestamp()),'no invented tiers');
check385(!dc_level($book('LaLiga'),'es',$now->getTimestamp()-86400*8),'future ignored');
$p['competitionId']='en.efl';
$p['seed']=1625412535;
$p['expectedGoals']=['home'=>1.634117758,'away'=>1.077142995];
$p['publishedScore']=['home'=>0,'away'=>2];
$p['analysis']['iddaa']['notebooks']=array_fill_keys(['home','away'],$book('Premier League'));
$f=fr_refresh_current($p,$p,$dir,$now);
// Same-tier evidence must leave the V393 distribution and draw unchanged.
$reference=pp_scenario_score_v2(1.634117758,1.077142995,1625412535);
check385($reference['score']===['home'=>2,'away'=>2] && $f['publishedScore']===$reference['score'] && $f['expectedGoals']===$p['expectedGoals'],'same league');
echo "V385 OK\n";
