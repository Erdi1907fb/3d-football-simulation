<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require __DIR__.'/../server/bulletin.php';
function check(bool $ok,string $description):void {if(!$ok)throw new RuntimeException($description);}
$seed=pp_read(__DIR__.'/../assets/espn-fixture-window-v291.json');
$now=(new DateTimeImmutable($seed['generatedAt']))->modify('+10 minutes');
$cfg=require __DIR__.'/../server/defaults.php';
$cfg['storage_dir']=getenv('NEXT90_STORAGE_DIR')?:sys_get_temp_dir().'/next90-recovery-'.bin2hex(random_bytes(5));
if(!is_dir($cfg['storage_dir']))mkdir($cfg['storage_dir'],0700,true);
$cfg['_only_jobs']=['live/en.1'];$cfg['analysis_enabled']=false;
$jobs=pp_live_jobs($cfg,$now);$attempt=['epoch'=>$now->getTimestamp(),'ok'=>false];
check(isset(pp_due_jobs($jobs,['refreshAttempts'=>['live/en.1'=>$attempt]],$cfg,$now)['live/en.1']),'Upgrade retries an old denial immediately');
$attempt['transportRevision']=$jobs['live/en.1']['transportRevision'];
check(!isset(pp_due_jobs($jobs,['refreshAttempts'=>['live/en.1'=>$attempt]],$cfg,$now)['live/en.1']),'Repeated denial still uses cooldown');
$primary=$jobs['live/en.1']['url'];$alternate=pp_espn_scoreboard_alternate($primary);
$fixture=current(array_filter($seed['matches'],fn($m)=>$m['competitionId']==='en.1'));
$event=['id'=>$fixture['espnEventId'],'competitions'=>[['date'=>(new DateTimeImmutable($fixture['kickoff']))->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i\Z'),'competitors'=>[
 ['homeAway'=>'home','team'=>['id'=>$fixture['home']['espnId'],'displayName'=>$fixture['home']['name']]],
 ['homeAway'=>'away','team'=>['id'=>$fixture['away']['espnId'],'displayName'=>$fixture['away']['name']]],
]]]];
$requests=[];
$fetch=function(string $url)use(&$requests,$primary,$alternate,$event){
 if(in_array($url,[$primary,$alternate],true))$requests[]=$url;
 if($url===$alternate)return ['leagues'=>[['slug'=>'eng.1']],'events'=>[$event]];
 throw new RuntimeException('Source HTTP 403');
};
$schedule=pp_live_schedule_recovery([], $now);
$bulletin=s3_bulletin($schedule,$cfg,$now);
$leagues=array_unique(array_column($bulletin['matches'],'competitionId'));
check(count($bulletin['matches'])>=55&&in_array('ucl',$leagues,true)&&in_array('en.1',$leagues,true),'Published window restores foreign fixtures');
check(!pp_live_schedule_recovery([], $now->modify('+8 days')),'Recovery schedule expires');
$old=$fixture;$id='existing-season-id';$old['id']=$id;$old['source']['name']='OpenFootball';
$old['kickoff']=null;
$updated=pp_live_schedule_recovery(['matches'=>[$id=>$old]],$now);
check($updated['matches'][$id]['kickoff']===$fixture['kickoff']&&!isset($updated['matches'][$fixture['id']]),'Reuse existing identity');
$old['providerStatus']='STATUS_POSTPONED';
$updated=pp_live_schedule_recovery(['matches'=>[$id=>$old]],$now);
check($updated['matches'][$id]['kickoff']===null&&!isset($updated['matches'][$fixture['id']]),'Keep postponements');
$remains=pp_update($cfg,true,$now,$fetch);
check($requests===[$primary,$alternate],'Primary 403 uses the alternate');
check(($remains['health']['sourceChecks']['live/en.1']['sourceUrl']??null)===$alternate,'Alternate host is reported');
$persisted=pp_read($cfg['storage_dir'].'/state.json');
check(($persisted['sources']['live/en.1']['matches'][0]['source']['url']??null)===$alternate,'Live fixtures are stored from alternate');
check(count(pp_read_compact($cfg,'bulletin',$now)['matches'])>=55,'Recovery appears in cached bulletin');
echo json_encode(['pass'=>true,'matches'=>count($bulletin['matches']),'leagues'=>count($leagues),'alternate'=>true,'expiry'=>true,'existingIdentity'=>true]),PHP_EOL;
