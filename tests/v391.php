<?php
require_once __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function v391($ok,$message){if(!$ok)throw new RuntimeException($message);}
$dir=sys_get_temp_dir().'/football391'.bin2hex(random_bytes(5));mkdir($dir);
$cut=strtotime('2026-12-16T10:00:00Z');$kick=$cut-86400;
$m=['competitionId'=>'en.1','home'=>['name'=>'Alpha FC'],'away'=>['name'=>'Beta'],'kickoff'=>gmdate('c',$cut+86400)];
$stats=[['expected'=>2.6,'shots'=>22,'onTarget'=>8,'corners'=>11,'possession'=>62,'yellow'=>2],['expected'=>.4,'shots'=>5,'onTarget'=>2,'corners'=>0,'possession'=>38,'yellow'=>4]];
$r=['season'=>'26','round'=>'week-1','competition'=>'en.1','completedAfter'=>$kick+9000,'complete'=>false,'matches'=>[
 ['id'=>'abc','home'=>'Alpha','away'=>'Beta','kickoff'=>gmdate('c',$kick),'story'=>['finalStats'=>$stats,'events'=>[],'goals'=>[]]]]];
$save=function()use(&$r,$dir){pp_write("$dir/finished-en.1.json",['rounds'=>[$r]]);$GLOBALS['fr_epoch'][$dir]=($GLOBALS['fr_epoch'][$dir]??0)+1;};
try{
 $save();$old=fr_play_profile($dir,$m,$cut);v391($old['samples']===[0,0],'pending');
 $r['complete']=true;$save();
 $new=fr_play_profile($dir,$m,$cut);
 v391($new['samples']===[1,1]&&$new['sides'][0]['corners']>5.43&&$new['sides'][1]['corners']<4.87,'attack/allowed');
 v391($new['log'][0]>0&&$new['log'][1]<0&&max(array_map('abs',$new['log']))<=.055,'log cap');
 v391(fr_play_profile($dir,$m,$kick)===$old,'no future stats');
 $m['competitionId']='ucl';$cross=fr_play_profile($dir,$m,$cut);
 v391($cross['log'][0]>0&&$cross['log'][0]<$new['log'][0],'smaller cross effect');
 $m['competitionId']='en.1';
 $row=['kickoff'=>$kick,'home'=>'Alpha','away'=>'Beta','prediction'=>['at'=>$kick-3600,'early'=>['play'=>$old]]];
 $report=['season'=>'26','rounds'=>['week-1'=>['matches'=>[$row]]]];
 $review=fr_metric_review($r,$report);
 v391($review['corners']['count']===2&&$review['corners']['mae']>0,'measurement');
 $r['metricReview']=$review;$r['metricsAt']=$cut+2;$save();
 v391(fr_play_profile($dir,$m,$cut)===$old,'publication cutoff');
 v391(fr_play_profile($dir,$m,$cut+5)['sides'][0]['corners']>$new['sides'][0]['corners'],'weekly residual');
 $r['matches'][0]['story']['post']=['extraTime'=>true];$save();
 v391(fr_play_profile($dir,$m,$cut+5)['samples']===[0,0],'extra time excluded');
 echo "PASS V391 temporal, shrinkage, cross and closed-round metrics\n";
}finally{foreach(glob("$dir/*") as $f)unlink($f);rmdir($dir);}
