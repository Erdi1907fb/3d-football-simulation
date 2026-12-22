<?php
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/bulletin.php';
function check414($ok,$reason){if(!$ok)throw new RuntimeException($reason);}
$dir=sys_get_temp_dir().'/cup414-'.bin2hex(random_bytes(5));mkdir($dir);
$now=new DateTimeImmutable('2026-12-22T11:05:00+03:00');
$cfg=['storage_dir'=>$dir,'iddaa_lineups'=>false];
$id='4c71432a220fed11f1eff744';
$p=['competitionId'=>'tr.cup','competition'=>'Türkiye Kupası','id'=>$id,'date'=>'2026-12-22','kickoff'=>'2026-12-22T18:00:00+03:00',
    'season'=>'2026-27','createdAt'=>$now->format(DATE_ATOM),'source'=>['name'=>'iddaa'],
    'home'=>['name'=>'Adana 01 FK','id'=>'adana01'],'away'=>['name'=>'Amed Sportif Faaliyetler','espnId'=>'132335'],
    'expectedGoals'=>['home'=>.64,'away'=>2.46],'publishedScore'=>fr_score([0,4]),'seed'=>568914308,'officialLocked'=>true];
$state=['matches'=>[$id=>$p],'predictions'=>[$id=>$p]];
$seed=pp_read(__DIR__.'/../assets/tff-cup-rosters-v414.json');
check414(count($seed)===32,'cup seed coverage');
foreach($seed as $club=>$sheet){
 $list=array_merge($sheet['xi'],$sheet['bench']);
 check414(count($sheet['xi'])===11 && count($sheet['bench'])>0 && count(array_unique(array_column($list,0)))===count($list),'sheet '.$club);
 foreach($list as $entry)check414((bool)preg_match('/\p{L}/u',$entry[2]),'name');
}
check414(pp_club_entry($p['away'])['espnId']==='132335','Amed SK alias');
check414(!pp_tff_recent(['name'=>'Adana Demirspor'],$p,$cfg,$now),'other Adana');
check414(!pp_tff_recent($p['home'],$p,$cfg,$now->modify('-10 days')),'no future evidence');
check414(!pp_tff_recent($p['home'],['kickoff'=>'2027-02-01']+$p,$cfg,$now->modify('+35 days')),'expired evidence');
$first=s3_shared_replay($state,$id,$cfg,$now);
check414(!empty($first['sharedRevision']),'revision');
$path="$dir/shared-replay-$id.json";
$legacy=pp_read($path);
foreach([0,1]as $side)$legacy['official']['lineups']['teams'][$side]=s3_numbered_xi($first['fixture'],$side);
$legacy['official']['lineups']['numberedSides']=[0,1];
$legacy['official']['sharedRevision']='old';
pp_write($path,$legacy);
$r=s3_shared_replay($state,$id,$cfg,$now);
check414($r['targetScore']===[0,4] && $r['seed']===$p['seed'] && $r['priorRosterRevision']==='old','score and identity');
check414(empty($r['lineups']['numberedSides']),'remove numbers');
foreach($r['lineups']['teams'] as $i=>$team){
 check414(count($team['players'])===11 && count($team['bench'])===10 && !pp_numbered_team($team),'22 real names');
 check414(str_contains($team['players'][0]['name'],$i?'LAFONT':'DEMİRTAŞ'),'correct club');
}
check414(s3_shared_replay($state,$id,$cfg,$now)===$r,'fixed replay');
echo "V414 32 sheets, 0-4, repair and replay passed\n";
