<?php
declare(strict_types=1);
// V323 coupon results: iddaa "Canlı Sonuçlar" feed (statisticsv2 /live-results) compacted per event; path whitelist,
// date window, cache and stale fallback. Uses a captured feed (tests/fixtures/coupon-iddaa-results-20261206.json).
$dir=sys_get_temp_dir().'/next90-results-'.getmypid();@mkdir($dir,0700,true);putenv('NEXT90_STORAGE_DIR='.$dir);
require __DIR__.'/../server/lib.php';require_once __DIR__.'/../server/coupons.php';require_once __DIR__.'/../server/iddaa.php';
$fx=json_decode(file_get_contents(__DIR__.'/fixtures/coupon-iddaa-results-20261206.json'),true)['data'];
$fail=0;$ok=function(bool $c,string $m)use(&$fail){if(!$c){$fail++;echo "FAIL $m\n";}};
$calls=[];$fetch=function(string $url)use($fx,&$calls){$calls[]=$url;if($url!==IDD_STATS_BASE.'live-results?sportId=1&date=2026-12-06')throw new RuntimeException('unexpected '.$url);return $fx;};
$cfg=pp_config();$now=new DateTimeImmutable('2026-12-07T10:00:00+03:00');
$ok(idd_path_ok('live-results?sportId=1&date=2026-12-06'),'results path allowed');
$ok(!idd_path_ok('live-results?sportId=2&date=2026-12-06')&&!idd_path_ok('live-results?sportId=1&date=x'),'other sports / bad dates rejected');
$ok(idd_url('live-results?sportId=1&date=2026-12-06')===IDD_STATS_BASE.'live-results?sportId=1&date=2026-12-06','results come from statisticsv2');
$r=idd_results($cfg,'2026-12-06',$now,$fetch);
$ok(count($r['events'])===8,'8 events ('.count($r['events']).')');
$t=$r['events']['3357092']??null;
$ok($t&&$t['h']==='Tottenham'&&$t['a']==='Arsenal'&&$t['s']===6&&$t['phase']===2,'Tottenham–Arsenal finished');
$ok($t&&$t['home']['g']===1&&$t['away']['g']===1&&$t['home']['ht']===1&&$t['away']['ht']===0,'score 1-1, HT 1-0');
$ok($t&&$t['home']['co']===3&&$t['away']['co']===3&&$t['home']['hco']===2,'corners');
$ok($t&&$t['home']['yc']===2&&$t['away']['rc']===0,'cards');
$n=count($calls);idd_results($cfg,'2026-12-06',$now->modify('+30 seconds'),$fetch);$ok(count($calls)===$n,'cached briefly');
$r2=idd_results($cfg,'2026-12-06',$now->modify('+10 minutes'),fn($u)=>throw new RuntimeException('down'));$ok($r2['stale']&&count($r2['events'])===8,'stale copy when iddaa is down');
foreach(['2026-10-01','2026-12-10','2026-12-6','x'] as $bad){try{idd_results($cfg,$bad,$now,$fetch);$ok(false,"rejects $bad");}catch(InvalidArgumentException $e){}}
$ok(!str_contains(json_encode($r),'statisticsv2'),'no upstream URL in the response');
array_map('unlink',glob($dir.'/*/*')?:[]);
echo $fail?"v323-results.php: $fail failure(s)\n":"v323-results.php: OK\n";exit($fail?1:0);
