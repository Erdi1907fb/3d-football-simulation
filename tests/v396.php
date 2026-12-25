<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/bulletin.php';
function verify396(bool $passed,string $msg):void{if(!$passed)throw new RuntimeException($msg);}
$dir=sys_get_temp_dir().'/v396-'.bin2hex(random_bytes(5));mkdir($dir);
$now=new DateTimeImmutable('2026-12-16T08:00:00Z');
try {
 foreach(array_merge(FR_COMPETITIONS,array_keys(DC_FEEDS)) as $comp){
    $id=substr(hash('sha256',$comp),0,24);
    $p=['competitionId'=>$comp,'competition'=>$comp,'id'=>$id,'date'=>'2026-12-17','kickoff'=>'2026-12-17T20:00:00Z','createdAt'=>$now->format(DATE_ATOM),
       'source'=>['name'=>'iddaa'],'home'=>['name'=>'Home'],'away'=>['name'=>'Away'],'expectedGoals'=>['home'=>2.1,'away'=>1.1],
       'publishedScore'=>fr_score([4,3]),'seed'=>7341,...($comp==='sa.super'?['round'=>'semi-final']:[]),'probabilities'=>['home'=>.6,'draw'=>.2,'away'=>.2]];
    verify396(pp_official_locked($p,$now),$comp);
    $p['officialLocked']=true;
    verify396(!pp_iq_market_retry($p,$p,$now) && pp_scenario_migrate($p,$p,$now)===$p && fr_refresh_current($p,$p,$dir,$now)===$p,'refresh');
    $row=['prediction'=>fr_snapshot($p,strtotime($p['kickoff'])),'videoPrediction'=>['source'=>'video-export','score'=>fr_score([0,0])]];
    verify396(vr_public_fields($row)['prediction']===$p['publishedScore'],'manual edit cannot replace model');
    $state=['matches'=>[$id=>$p],'predictions'=>[$id=>$p]];
    $xi=static fn()=>['teams'=>array_fill(0,2,['players'=>array_fill(0,11,['name'=>'Player'])])];
    $first=s3_shared_replay($state,$id,['storage_dir'=>$dir],$now,$xi);
    pp_write("$dir/players-match-$id.json",['new'=>true]);
    $state['predictions'][$id]['revisedAt']=$now->modify('+2 hours')->format(DATE_ATOM);
    $again=s3_shared_replay($state,$id,['storage_dir'=>$dir],$now->modify('+3 hours'),fn()=>throw new Exception('unexpected new lineup'));
    verify396($first===$again && $first['targetScore']===[4,3] && $first['officialLocked'],'official replay');
 }
 echo "22 competitions, locked score, revision, replay and report OK\n";
}finally{foreach(glob("$dir/*") as $path)unlink($path);rmdir($dir);}
