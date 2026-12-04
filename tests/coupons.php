<?php
declare(strict_types=1);
// V306 Günün Kuponu: day window, filtering, odds parsing, caching and input validation (no network).
$dir=sys_get_temp_dir().'/next90-coupons-'.getmypid();@mkdir($dir,0700,true);putenv('NEXT90_STORAGE_DIR='.$dir);
require __DIR__.'/../server/lib.php';require_once __DIR__.'/../server/coupons.php';ini_set('error_log','/dev/null');
$fx=json_decode(file_get_contents(__DIR__.'/fixtures/coupon-bsd-20261206.json'),true);
$fail=0;$ok=function(bool $c,string $m)use(&$fail){if(!$c){$fail++;echo "FAIL $m\n";}};
$calls=[];$fetch=function(string $url)use($fx,&$calls){$calls[]=$url;if(str_contains($url,'/predictions/'))return $fx['predictions'];if(preg_match('~event_id=(\d+)~',$url,$m))return $fx['odds'][$m[1]]??['count'=>0,'results'=>[]];throw new RuntimeException('unexpected '.$url);};
$cfg=pp_config();$now=new DateTimeImmutable('2026-12-04T14:00:00+03:00');
$d=cp_day($cfg,'2026-12-06',$now,$fetch);
$ok(str_contains($calls[0],'date_from=2026-12-05&date_to=2026-12-07'),'UTC window covers the Istanbul day');
$ok(count($d['matches'])===11,'8 site + 3 other matches on the local day, midnight kickoffs excluded (got '.count($d['matches']).')');
foreach($d['matches'] as $m){$t=strtotime($m['kickoff']);$loc=(new DateTimeImmutable('@'.$t))->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('Y-m-d');$ok($loc==='2026-12-06','local day '.$m['kickoff']);$ok(is_float($m['prediction']['home'])&&is_float($m['prediction']['over25']),'prediction numbers');}
$ok($d['matches'][0]['siteLeague']&&!$d['matches'][10]['siteLeague'],'site leagues first');
$n=count($calls);cp_day($cfg,'2026-12-06',$now,$fetch);$ok(count($calls)===$n,'day list cached');
$ids=array_map(fn($m)=>$m['id'],array_slice($d['matches'],0,8));
$o=cp_odds($cfg,$ids,$now,$fetch);$ok(count($o['events'])===8,'odds for 8 events');
foreach($o['events'] as $id=>$e){$mk=array_unique(array_column($e['lines'],'market'));$ok(in_array('1x2',$mk,true)&&in_array('over_under_25',$mk,true),"markets $id");foreach($e['lines'] as $l)$ok($l['odds']>=1.01,'odds range');$ok(!in_array('over_under_05',$mk,true),'0.5 line dropped');}
$ok(!str_contains(json_encode($o),'bookmaker'),'no bookmaker names in the public response');
foreach(['2026-12-3','2026-02-30','2026-11-20','2026-12-20','x'] as $bad){try{cp_day($cfg,$bad,$now,$fetch);$ok(false,"rejects $bad");}catch(InvalidArgumentException $e){}}
try{cp_odds($cfg,range(1,31),$now,$fetch);$ok(false,'rejects >30 ids');}catch(InvalidArgumentException $e){}
// Failed upstream: stale cache is served, missing cache yields null.
$o2=cp_odds($cfg,$ids,$now->modify('+2 hours'),fn($u)=>throw new RuntimeException('down'));$ok(count($o2['events'])===8&&reset($o2['events'])['stale'],'stale odds served when upstream fails');
try{cp_day($cfg,'2026-12-07',$now,fn($u)=>throw new RuntimeException('down'));$ok(false,'day without data throws');}catch(RuntimeException $e){}
array_map('unlink',glob($dir.'/coupons/*'));@rmdir($dir.'/coupons');@rmdir($dir);
echo $fail?"coupons.php: $fail failures\n":"coupons.php: OK\n";exit($fail?1:0);
