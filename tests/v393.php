<?php
require __DIR__.'/../server/lib.php';
function check393($c,$message){if(!$c)throw new RuntimeException($message);}
$dir=sys_get_temp_dir().'/t393-'.bin2hex(random_bytes(4));mkdir($dir);
$now=new DateTimeImmutable('2026-12-17 01:00 UTC');
$cfg=['storage_dir'=>$dir];
$m=['id'=>'fc3a714108f56a96ff5bb585','home'=>['name'=>'A'],'away'=>['name'=>'B','espnId'=>'997'],'season'=>'2026','kickoff'=>'2026-12-18T21:00:00Z'];
$xi=['teams'=>[null,['players'=>[['name'=>'Mohamed Salah','id'=>'173896','roles'=>['RW']]],'bench'=>[['id'=>'4','name'=>'A','roles'=>['RW']]]]]];
$fixed=pp_available_xi($xi,$m);
check393($fixed['teams'][1]['players'][0]['name']==='A' && pp_available_xi($fixed,$m)===$fixed,'availability');
check393(pp_available_xi($xi,['id'=>'other']+$m)===$xi,'fixture');
foreach(DC_FEEDS as $id=>$feed){
 if(in_array($id,DC_LEAGUES,true))continue; // leagues have no knockout final
 $t=fr_video_tie(['competitionId'=>$id,'round'=>'final']+$m,[],$cfg,$now);
 check393(!!$t,$id);
}
foreach(['it.cup'=>'penalties','en.efl'=>'penalties','fr.cup'=>'penalties','tr.cup'=>'extra-time','es.cup'=>'extra-time'] as $id=>$rule){
 $t=fr_video_tie(['competitionId'=>$id,'round'=>'quarter-final']+$m,[],$cfg,$now);
 check393($t['decider']===$rule,$id);
}
foreach(FR_EUROPE as $id){
 $first=['home'=>$m['away'],'away'=>$m['home'],'round'=>'Semi-finals 1st leg','competitionId'=>$id,'kickoff'=>'2026-12-10T21:00:00Z','result'=>[2,1]]+$m;
 check393(fr_video_tie($first,[],$cfg,$now)===null,'first');
 $t=fr_video_tie(['competitionId'=>$id,'round'=>'Semi-finals 2nd leg']+$m,[$first],$cfg,$now);
 check393($t['prior']===[1,2],'second');
}
$rows=[];
for($i=0;$i<120;$i++)$rows[]=[1,1,1.3,1.3,120-$i,1];
check393(sc_fit($rows)['rho']<0,'learn');
foreach(array_keys($rows) as $i)if($i<40)$rows[$i][0]=0;
check393(sc_fit($rows)['rho']===0.,'holdout');
foreach([[1.35,1.35],[2.5,1.6],[3.6,.8]] as [$h,$a]){
 $d=pp_distribution($h,$a);$draw=$four=0;
 for($i=0;$i<15000;$i++){
  $s=pp_scenario_score_v2($h,$a,$i)['score'];
  $draw+=($s['home']===$s['away']);$four+=array_sum($s)>=4;
 }
 printf("%.2f/%.2f draw %.3f vs %.3f 4+ %.3f vs %.3f\n",$h,$a,$draw/15000,$d['probabilities']['draw'],$four/15000,$d['probabilities']['over35']);
 check393(abs($draw/15000-$d['probabilities']['draw'])<.02 && abs($four/15000-$d['probabilities']['over35'])<.02,'distribution');
}
rmdir($dir);
