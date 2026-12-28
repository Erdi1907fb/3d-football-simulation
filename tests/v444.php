<?php
declare(strict_types=1);
/* V444: a league whose matches opened after the daily league list was stored is offered with its name, and leagues whose Turkish name starts
 * with İ are recognised on the server. */
foreach (['lib','coupons','iddaa','coupon-analysis','iddaa-insight'] as $f) require_once __DIR__."/../server/$f.php";
function verify444(bool $ok, string $what): void { if (!$ok) { fwrite(STDERR, "FAILED: $what\n"); exit(1); } }
$dir = sys_get_temp_dir().'/next90-v444-'.bin2hex(random_bytes(4)); mkdir($dir, 0700);
$cfg = ['storage_dir'=>$dir, 'timezone'=>'Europe/Istanbul'];
$tz = new DateTimeZone('Europe/Istanbul'); $at = fn(string $t) => new DateTimeImmutable($t, $tz);
$league = fn(int $i, string $n, int $p) => ['i'=>$i,'n'=>$n,'p'=>$p,'cid'=>'X','si'=>'1'];
$event = fn(int $i, int $ci, string $h, string $a, string $t) => ['i'=>$i,'sid'=>1,'ci'=>$ci,'hn'=>$h,'an'=>$a,'d'=>$at($t)->getTimestamp(),'s'=>0,'mbc'=>1,'oc'=>200,'m'=>[1]];
$lists = [$league(566,'Portekiz Premier Lig',16)]; $events = [$event(1,566,'Casa Pia','Famalicao','2026-12-29 21:45')]; $asked = []; $down = false;
$get = function (string $url) use (&$lists, &$events, &$asked, &$down) {
    $k = str_contains($url,'competitions') ? 'competitions' : (str_contains($url,'market_config') ? 'config' : 'events'); $asked[$k] = ($asked[$k] ?? 0) + 1;
    if ($k === 'competitions' && $down) throw new RuntimeException('down');
    return $k === 'competitions' ? $lists : ($k === 'config' ? ['m'=>['1_1'=>['n'=>'Maç Sonucu']]] : ['events'=>$events]);
};
$names = function (string $now, string $day = '2026-12-29') use ($cfg, $at, $get) { $o = []; foreach (idd_day($cfg, $day, $at($now), $get)['matches'] as $m) $o[$m['id']] = [$m['league']['name'], $m['siteLeague']]; return $o; };

// The morning copy knows only what is open in the morning.
verify444($names('2026-12-28 08:00') === [1=>['Portekiz Premier Lig',true]], 'morning list');
verify444($asked['competitions'] === 1, 'one list request');
// The Premier League opens during the day: named at once, not a day later.
$lists[] = $league(43,'İngiltere Premier Lig',4); $events[] = $event(2,43,'Tottenham','Brighton','2026-12-29 22:30');
$got = $names('2026-12-28 12:00');
verify444(($got[2] ?? null) === ['İngiltere Premier Lig',true], 'the league that opened later has its name');
verify444($asked['competitions'] === 2, 'one more list request');
$names('2026-12-28 12:06'); $names('2026-12-28 18:00'); verify444($asked['competitions'] === 2, 'nothing is missing, nothing is asked');
// A league iddaa never names costs one request a minute, not one per visitor.
$events[] = $event(3,999,'X','Y','2026-12-29 20:00'); $names('2026-12-28 18:10'); $n = $asked['competitions']; $e = $asked['events'];
$names('2026-12-28 18:10'); verify444($asked['competitions'] === $n && $asked['events'] === $e, 'one request a minute'); array_pop($events);
$names('2026-12-28 18:12'); verify444($asked['events'] === $e + 1, 'the match list is renewed after a minute');
// The league leaves iddaa's list between two rounds, or the list does not answer: its name stays known.
$lists = [$league(566,'Portekiz Premier Lig',16)]; $events[] = $event(4,43,'Fulham','Arsenal','2026-12-30 22:30');
verify444($names('2026-12-29 20:00','2026-12-30')[4][0] === 'İngiltere Premier Lig', 'a known name is kept');
$down = true; verify444($names('2026-12-30 21:00','2026-12-30')[4][0] === 'İngiltere Premier Lig', 'kept without an answer');

// First visit ever while the league list does not answer, or iddaa renames a league: our leagues are known by their number.
array_map('unlink', glob($dir.'/coupons/*')); $down = true;
verify444($names('2026-12-30 21:05','2026-12-30')[4] === ['İngiltere Premier Lig',true], 'known by its number');
$down = false; $lists = [$league(43,'İngiltere Premier Lig 26/27 Sezonu',4)]; array_map('unlink', glob($dir.'/coupons/*'));
verify444($names('2026-12-30 21:10','2026-12-30')[4][0] === 'İngiltere Premier Lig', 'a new spelling does not hide it');
foreach (IDD_OWN_LEAGUES as $id => [$name]) verify444((fr_competition($name) ?? dc_key($name)) !== null, $name.' is one of ours');

// Every league of the site, spelled the way iddaa spells it.
foreach (['İngiltere Premier Lig'=>'en.1','İspanya La Liga'=>'es.1','İspanya LaLiga'=>'es.1','İtalya Serie A'=>'it.1','Türkiye Süper Lig'=>'tr.1','Almanya Bundesliga'=>'de.1','Fransa Ligue 1'=>'fr.1',
    'Portekiz Premier Lig'=>'pt.1','Hollanda Eredivisie'=>'nl.1','Belçika Pro Lig'=>'be.1','Belçika Pro Lig, Şampiyona Turu'=>'be.1','Yunanistan Süper Lig, Şampiyonluk Grubu'=>'gr.1','Suudi Arabistan Pro Lig'=>'sa.1','Türkiye Kupası'=>'tr.cup','İspanya Kral Kupası'=>'es.cup','UEFA Şampiyonlar Ligi'=>'ucl'] as $name=>$id)
    verify444((fr_competition($name) ?? dc_key($name)) === $id, $name.' is '.$id);
foreach (['İngiltere 1. Lig','İngiltere Championship','İtalya Serie B','Mısır Premier Lig','İspanya LaLiga 2',''] as $name) verify444((fr_competition($name) ?? dc_key($name)) === null, $name.' is not a site league');
foreach (glob($dir.'/coupons/*') as $f) unlink($f); @rmdir($dir.'/coupons'); foreach (glob($dir.'/*') as $f) if (is_file($f)) unlink($f); @rmdir($dir);
echo "V444 league names OK\n";
