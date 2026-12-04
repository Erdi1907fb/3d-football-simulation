<?php
declare(strict_types=1);
// V307 Günün Kuponu iddaa source: day window, filters, market names, MBS, trimming, cache, stale fallback, input checks
// and the source switch. Uses a captured feed (tests/fixtures/coupon-iddaa-20261205.json), no network.
$dir=sys_get_temp_dir().'/next90-iddaa-'.getmypid();@mkdir($dir,0700,true);putenv('NEXT90_STORAGE_DIR='.$dir);
require __DIR__.'/../server/lib.php';require_once __DIR__.'/../server/coupons.php';require_once __DIR__.'/../server/iddaa.php';ini_set('error_log','/dev/null');
$fx=json_decode(file_get_contents(__DIR__.'/fixtures/coupon-iddaa-20261205.json'),true);
$fail=0;$ok=function(bool $c,string $m)use(&$fail){if(!$c){$fail++;echo "FAIL $m\n";}};
$calls=[];$fetch=function(string $url)use($fx,&$calls){$calls[]=$url;
  if(!str_starts_with($url,IDD_BASE))throw new RuntimeException('host '.$url);$p=substr($url,strlen(IDD_BASE));
  if($p==='events?st=1&type=0&version=0')return $fx['events'];if($p==='competitions')return $fx['competitions'];if($p==='get_market_config')return $fx['marketConfig'];
  if(preg_match('~^event/(\d+)$~',$p,$m)&&isset($fx['details'][$m[1]]))return $fx['details'][$m[1]];throw new RuntimeException('unexpected '.$url);};
$cfg=pp_config();$now=new DateTimeImmutable('2026-12-04T17:00:00+03:00');
$ok(cp_source($cfg)==='iddaa','iddaa is the default source');$ok(cp_source(['coupon_source'=>'bsd'])==='bsd','bsd can be switched back on');
$d=idd_day($cfg,'2026-12-05',$now,$fetch);
$ok($d['source']==='iddaa'&&count($d['matches'])>=6,'matches of 5 December ('.count($d['matches']).')');
$tz=new DateTimeZone('Europe/Istanbul');
foreach($d['matches'] as $m){$loc=(new DateTimeImmutable($m['kickoff']))->setTimezone($tz)->format('Y-m-d');$ok($loc==='2026-12-05','local day '.$m['kickoff']);$ok($m['home']!==''&&$m['away']!=='','team names');$ok(!preg_match('/Özel|Haftalık/u',$m['league']['name']),'no special books');$ok($m['homeId']===null&&$m['prediction']===null,'no BSD ids/model');}
$ok($d['matches'][0]['siteLeague']&&$d['matches'][0]['league']['name']==='Türkiye Süper Lig','Süper Lig first');
$ids=array_column($d['matches'],'id');$ok(in_array(3352483,$ids,true)&&in_array(3352735,$ids,true),'Başakşehir–Fenerbahçe and Chelsea–Liverpool listed');
$n=count($calls);idd_day($cfg,'2026-12-05',$now->modify('+2 minutes'),$fetch);$ok(count($calls)===$n,'bulletin cached for 5 minutes');
$o=idd_odds($cfg,[3352483,3352735,3353581,3355682],$now,$fetch);
$ok($o['kind']==='iddaa'&&count($o['events'])===4,'details for 4 matches');
$names=[];foreach($o['events'] as $e)foreach($e['markets'] as $mk){$names[$mk['name']]=1;$ok(!str_contains($mk['name'],'{'),'placeholders resolved: '.$mk['name']);$ok($mk['mbs']>=1,'mbs');foreach($mk['outcomes'] as $oc)$ok($oc['odds']>1.01&&$oc['name']!=='-','priced outcomes');
  if(in_array($mk['st'],IDD_LIST_MARKETS,true))$ok(count($mk['outcomes'])<=14,'player list trimmed');}
foreach(['Maç Sonucu','Maç Skoru','Oyuncu Gol Atar','Karşılıklı Gol','Alt/Üst 2.5','1. Yarı / Maç Sonucu','Toplam Korner Sayısı Alt/Üst 9.5'] as $want)$ok(isset($names[$want]),"market present: $want");
$score=null;foreach($o['events']['3352735']['markets'] as $mk)if($mk['st']===86)$score=$mk;$ok($score&&count($score['outcomes'])>14,'correct score kept whole (exclusive market)');
$ok(!str_contains(json_encode($o),'sportsbookv2'),'no upstream URLs in the response');
foreach(['2026-12-3','2026-02-30','2026-11-20','2026-12-20','x'] as $bad){try{idd_day($cfg,$bad,$now,$fetch);$ok(false,"rejects $bad");}catch(InvalidArgumentException $e){}}
try{idd_odds($cfg,range(1,31),$now,$fetch);$ok(false,'rejects >30 ids');}catch(InvalidArgumentException $e){}
try{idd_get_many(['event/1/../x'],$cfg,$now,60,'idd_compact',$fetch);$ok(false,'rejects odd paths');}catch(InvalidArgumentException $e){}
$o2=idd_odds($cfg,[3352483,3352735],$now->modify('+2 hours'),fn($u)=>throw new RuntimeException('down'));$ok(count($o2['events'])===2&&reset($o2['events'])['stale'],'stale details served when iddaa is down');
try{idd_day($cfg,'2026-12-06',$now,fn($u)=>throw new RuntimeException('down'));$ok(true,'');}catch(RuntimeException $e){$ok(false,'stale bulletin should be served');}
array_map('unlink',glob($dir.'/coupons/*'));@rmdir($dir.'/coupons');@rmdir($dir);
echo $fail?"coupons-iddaa.php: $fail failures\n":"coupons-iddaa.php: OK\n";exit($fail?1:0);
