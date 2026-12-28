<?php
declare(strict_types=1);
// V441: one match, two calendars. A spelling no rule knows, a duplicate listing or a busy minute update must never lose a fixture.
$root = dirname(__DIR__);
require $root . '/server/lib.php';
require_once $root . '/server/iddaa-insight.php';
function v441($c, string $m): void { if (!$c) { fwrite(STDERR, "FAIL: $m\n"); exit(1); } }

// 1. Spellings seen on iddaa and on the site's calendars in December 2026.
foreach ([['CD Nacional','N. Madeira',true],['RC Deportivo','Deportivo La Coruna',true],['R. Racing Club','Santander',true],['Levadiakos','APO Levadeiakos FC',true],
    ['Al Diriyah','AL Draih',true],['1. FC Köln','Köln',true],['FC Cologne','Köln',true],['F.C. København','Kopenhag',true],
    ['CD Nacional','Marítimo',false],['Porto','Porto U19',false],['Manchester City','Manchester United',false],['Racing Club de France','R. Racing Club',null],
    ['Düzyurtspor','1461 Trabzon FK',null],['','Porto',null]] as [$a,$b,$want])
    v441(idl_team_compare($a,$b) === $want && idl_team_same($a,$b) === ($want === true), "names $a / $b");
v441(idl_same_meeting('Alanyaspor','Düzyurtspor','Alanyaspor','1461 Trabzon FK'), 'one shared club at one kick-off');
v441(!idl_same_meeting('Porto','CD Nacional','Porto','Marítimo') && !idl_same_meeting('Cosne UCS Football','X Şehirspor','Union Cosnoise Sportive','Y Beldesi'), 'a known other club, or no shared club, is another match');

// 2. iddaa event -> fixture of the 11v11 calendar.
$kick = strtotime('2026-12-28T20:45:00Z');
$fx = fn(string $id, string $h, string $a, int $at, string $c = 'pt.1') => ['id'=>$id,'competitionId'=>$c,'kickoff'=>gmdate(DATE_ATOM,$at),'date'=>gmdate('Y-m-d',$at),
    'home'=>['name'=>$h],'away'=>['name'=>$a],'source'=>['name'=>'ESPN'],'result'=>null];
$ev = fn(string $h, string $a, int $at, int $i = 7) => ['i'=>$i,'d'=>$at,'hn'=>$h,'an'=>$a];
$state = ['matches'=>[$fx('a1','Porto','CD Nacional',$kick),$fx('a2','Benfica','Gil Vicente',$kick),$fx('a3','Porto','Sporting CP',$kick,'pt.cup')],'predictions'=>[]];
v441((iq_shared_event_fixture($state,$ev('Porto','N. Madeira',$kick),'pt.1')['id'] ?? null) === 'a1', 'Porto – N. Madeira is Porto – CD Nacional');
v441((iq_shared_event_fixture($state,$ev('Porto','Yeni Yazım',$kick),'pt.1')['id'] ?? null) === 'a1', 'an unknown spelling is settled by the shared club');
v441(iq_shared_event_fixture($state,$ev('Porto','Yeni Yazım',$kick),'pt.super') === null, 'never across competitions');
v441(iq_shared_event_fixture($state,$ev('Porto','Benfica',$kick),'pt.1') === null, 'a known other opponent is another match');
v441(iq_shared_event_fixture($state,$ev('Porto','Yeni Yazım',$kick + 7200),'pt.1') === null, 'an unknown spelling needs the same kick-off');
v441((iq_shared_event_fixture($state,$ev('Porto','N. Madeira',$kick + 86400),'pt.1')['id'] ?? null) === 'a1', 'a moved kick-off keeps its fixture');
v441(iq_shared_event_fixture($state,$ev('Porto','N. Madeira',$kick + 7 * 86400),'pt.1') === null, 'another week does not');

// 3. Fixture -> iddaa event.
$dir = sys_get_temp_dir() . '/v441-' . getmypid(); mkdir($dir); $now = new DateTimeImmutable('@' . ($kick - 86400));
$bulletin = []; $row = function (int $i, string $h, string $a, int $ci, int $markets) use (&$bulletin, $kick) { $bulletin[] = ['i'=>$i,'sid'=>1,'d'=>$kick,'ci'=>$ci,'hn'=>$h,'an'=>$a,'s'=>0,'m'=>array_fill(0,$markets,[])]; };
$row(11,'Porto','Yeni Yazım',5,40); $row(12,'Nacional','Peñarol',9,40); $row(21,'Abha Club','AL Khlood',6,30); $row(22,'Abha','Al-Kholood Club',6,2);
$net = function (string $url) use (&$bulletin) {
    if (str_contains($url,'competitions')) return [['i'=>5,'n'=>'Portekiz Premier Lig','p'=>1],['i'=>6,'n'=>'Suudi Arabistan Süper Ligi','p'=>1],['i'=>9,'n'=>'Uruguay Ligi','p'=>1]];
    return str_contains($url,'get_market_config') ? ['m'=>['1_1'=>['n'=>'Maç Sonucu']]] : ['events'=>$bulletin];
};
$ask = fn(array $f) => idl_event($f,['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul'],$now,$net);
v441($ask($fx('a1','Porto','CD Nacional',$kick)) === 11, 'the price of a match iddaa spells differently is found');
v441($ask($fx('a4','CD Nacional','Rio Ave',$kick)) === null, 'a namesake in another country is not our match');
v441($ask($fx('a5','Abha','Al Kholood',$kick,'sa.1')) === 21, 'a match listed twice uses the full listing');

// 4. Results: duplicate listing, and a spelling the forecast already linked.
$res = fn(string $h, string $a, ?int $x, ?int $y, int $s = 6) => ['h'=>$h,'a'=>$a,'d'=>$kick,'s'=>$s,'home'=>['g'=>$x],'away'=>['g'=>$y]];
$abha = $fx('a5','Abha','Al Kholood',$kick,'sa.1');
v441((fr_result($abha,[1=>$res('Abha','Al-Kholood Club',null,null),2=>$res('Abha Club','AL Khlood',1,1)],null,$kick)['score'] ?? null) == fr_score(['home'=>1,'away'=>1]), 'the listing with a score answers');
v441(fr_result($abha,[1=>$res('Abha','Al-Kholood Club',2,1),2=>$res('Abha Club','AL Khlood',1,1)],null,$kick) === null, 'two different scores settle nothing');
$porto = $fx('a1','Porto','CD Nacional',$kick);
v441((fr_result($porto,[11=>$res('Porto','Yeni Yazım',3,0)],'11',$kick)['eventId'] ?? null) === '11' && fr_result($porto,[11=>$res('Porto','Yeni Yazım',3,0)],null,$kick) === null, 'only the linked event may be spelled in an unknown way');

// 5. The minute update holds the lock for a moment: the request waits; a longer update is reported as busy, not as a failure.
$cfg = ['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul'];
pp_write($dir . '/state.json',['matches'=>['a1'=>$fx('a1','Porto','CD Nacional',$kick)],'predictions'=>[]]);
$hold = proc_open([PHP_BINARY,'-r','$f=fopen($argv[1],"c");flock($f,LOCK_EX);echo "x";usleep(900000);',$dir . '/update.lock'],[1=>['pipe','w']],$pipe); fread($pipe[1],1);
$t = microtime(true); $h = fopen($dir . '/update.lock','c'); v441(pp_wait_lock($h,5) && microtime(true) - $t > .4 && microtime(true) - $t < 4, 'the lock is waited for'); fclose($h); proc_close($hold);
$hold = proc_open([PHP_BINARY,'-r','$f=fopen($argv[1],"c");flock($f,LOCK_EX);echo "x";usleep(1200000);',$dir . '/update.lock'],[1=>['pipe','w']],$pipe); fread($pipe[1],1);
v441(pp_prepare_shared_forecast($cfg + ['lock_wait_seconds'=>.2],'a1',$now,$why) === null && $why === 'busy', 'a long update is reported as busy'); proc_close($hold);
v441(pp_prepare_shared_forecast($cfg,'a9',$now,$why) === null && $why === 'unknown', 'no such fixture');
v441(pp_prepare_shared_forecast($cfg,'a1',$now->modify('+3 days'),$why) === null && $why === 'closed', 'a match that has kicked off');
v441(pp_prepare_shared_forecast($cfg,'a1',$now->modify('-20 days'),$why) === null && $why === 'early', 'a forecast that has not opened');
$clear = function (string $d) use (&$clear) { foreach (array_diff(scandir($d),['.','..']) as $f) is_dir("$d/$f") ? $clear("$d/$f") : unlink("$d/$f"); rmdir($d); };
$clear($dir);
echo "V441 fixture links and waiting OK\n";
