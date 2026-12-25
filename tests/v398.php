<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/bulletin.php';
function verify398(bool $passed,string $msg):void{if(!$passed)throw new RuntimeException($msg);}
$dir=sys_get_temp_dir().'/v398-'.bin2hex(random_bytes(5));mkdir($dir);
$now=new DateTimeImmutable('2026-12-16T08:00:00Z');
try {
 foreach(array_merge(FR_COMPETITIONS,array_keys(DC_FEEDS)) as $comp){
    $id=substr(hash('sha256',$comp),0,24);
    $p=['competitionId'=>$comp,'competition'=>$comp,'id'=>$id,'date'=>'2026-12-17','kickoff'=>'2026-12-17T20:00:00Z','createdAt'=>$now->format(DATE_ATOM),
       'source'=>['name'=>'iddaa'],'home'=>['name'=>'Home'],'away'=>['name'=>'Away'],'expectedGoals'=>['home'=>2.1,'away'=>1.1],
       'publishedScore'=>fr_score([4,3]),'seed'=>7341,...($comp==='sa.super'?['round'=>'semi-final']:[]),'probabilities'=>['home'=>.6,'draw'=>.2,'away'=>.2]];
    verify398(pp_official_locked($p,$now),$comp);
    $p['officialLocked']=true;
    verify398(!pp_iq_market_retry($p,$p,$now) && pp_scenario_migrate($p,$p,$now)===$p && fr_refresh_current($p,$p,$dir,$now)===$p,'refresh');
    $row=['prediction'=>fr_snapshot($p,strtotime($p['kickoff'])),'videoPrediction'=>['source'=>'video-export','score'=>fr_score([0,0])]];
    verify398(vr_public_fields($row)['prediction']===$p['publishedScore'],'manual edit cannot replace model');
    $state=['matches'=>[$id=>$p],'predictions'=>[$id=>$p]];
    $away=['teamId'=>'160','players'=>array_map(fn($n)=>['name'=>'Away Player','id'=>'real-'.$n],range(1,11))];
    $xi=static fn()=>['teams'=>[null,$away]];
    $cfg=['storage_dir'=>$dir];
    $first=s3_shared_replay($state,$id,$cfg,$now,$xi);
    verify398($first['targetScore']===[4,3] && $first['lineups']['numberedSides']===[0],$comp);
    verify398($first['lineups']['teams'][1]['players']===$away['players'],'keep named XI');
    verify398(!file_exists("$dir/players-match-$id.json"),'never store simulation in lineup cache');
    $again=s3_shared_replay($state,$id,$cfg,$now,fn()=>throw new Exception('unexpected new lineup'));
    verify398($first===$again,'one replay');
    unlink("$dir/shared-replay-$id.json");
    $none=static fn()=>['teams'=>[null,null]];
    $both=s3_shared_replay($state,$id,$cfg,$now,$none);
    verify398($both['lineups']['numberedSides']===[0,1],'both missing');
    [$a,$b]=$both['lineups']['teams'];
    verify398(count(array_unique(array_column(array_merge($a['players'],$b['players']),'id')))===22,'unique positions');
    unlink("$dir/shared-replay-$id.json");
    pp_write("$dir/players-match-$id.json",['teams'=>[$away,null]]);
    $fromCache=s3_shared_replay($state,$id,$cfg,$now,$none);
    verify398($fromCache['lineups']['numberedSides']===[1],'cache before positions');
 }
 echo "V398 missing home, away, both, cache and lock OK\n";
}finally{foreach(glob("$dir/*") as $path)unlink($path);rmdir($dir);}
