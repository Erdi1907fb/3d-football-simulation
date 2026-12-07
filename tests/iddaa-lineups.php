<?php
declare(strict_types=1);
// V315 iddaa first lineup source: event lookup by clubs + kick-off, 11 starters with roles, every name linked to our
// identity (roster id, birth date, real head) incl. registry-only players (Onuachu), middle names left out
// (Sidny Cabral), initial of a second given name (U. Nayir), reversed order (Oh Hyeon-Gyu), global registry (Černý).
// Captured feed: tests/fixtures/iddaa-lineups-20261206.json. No network.
$root = dirname(__DIR__);
require $root . '/server/lib.php';
require_once $root . '/server/player-lineups.php';
$dir = sys_get_temp_dir() . '/next90-iddl-' . getmypid(); @mkdir($dir, 0777, true);
$cfg = ['storage_dir' => $dir, 'timezone' => 'Europe/Istanbul'];
$fx = json_decode(file_get_contents(__DIR__ . '/fixtures/iddaa-lineups-20261206.json'), true);
$calls = 0;
$fetch = function (string $url) use ($fx, &$calls) {
    $calls++;
    if (str_contains($url, 'events?')) return $fx['events'];
    if (preg_match('~lineup/(\d+)$~', $url, $m)) return $fx['lineups'][$m[1]] ?? null;
    return null;
};
function ok($c, string $msg): void { if (!$c) { fwrite(STDERR, "FAIL: $msg\n"); exit(1); } }
$now = new DateTimeImmutable('2026-12-05T14:00:00Z');
$run = function (string $h, string $a, string $k, string $c) use ($cfg, $now, $fetch) {
    $m = ['id' => str_repeat('a', 24), 'date' => substr($k, 0, 10), 'kickoff' => $k, 'competitionId' => $c, 'home' => ['name' => $h], 'away' => ['name' => $a]];
    foreach (['home', 'away'] as $s) { $e = pp_club_entry($m[$s]); if ($e) $m[$s]['espnId'] = $e['espnId']; }
    $base = pp_club_complete(['teams' => [null, null]], $m, $cfg, $now);
    return pp_iddaa_enrich($m, $base['teams'], $cfg, $now, $fetch);
};
$all = fn($t) => array_merge($t['players'], $t['bench'] ?? []);
$by = function (array $t, string $re) use ($all) { foreach ($all($t) as $p) if (preg_match($re, $p['name'])) return $p; return null; };

$t = $run('Trabzonspor', 'Çorum FK', '2026-12-06T16:00:00Z', 'tur.1');
ok($t[0] && $t[1], 'both iddaa lineups applied');
// V329: iddaa's injured (i) and suspended (s) flags are both listed, with their reason and the roster player.
$u = []; foreach ($t[0]['unavailable'] as $x) $u[$x['iddaaName']] = $x;
ok(($u['S. Savić']['status'] ?? '') === 'suspended' && ($u['O. Yokuşlu']['status'] ?? '') === 'injured', 'suspended and injured flagged: ' . json_encode(array_map(fn($x) => $x['status'], $u), JSON_UNESCAPED_UNICODE));
ok(!empty($u['O. Yokuşlu']['id']) && $u['O. Yokuşlu']['name'] !== 'O. Yokuşlu', 'injured player linked to the roster: ' . ($u['O. Yokuşlu']['name'] ?? ''));
foreach ($t as $x) foreach ($all($x) as $p) ok(!in_array($p['name'], array_column($x['unavailable'], 'name'), true), 'no unavailable player in XI/bench: ' . $p['name']);
foreach ($t as $x) {
    ok($x['source']['name'] === 'iddaa' && in_array($x['source']['status'], ['provider-predicted', 'provider-lineup'], true), 'iddaa source/status');
    ok(count($x['players']) === 11 && count(array_filter($x['players'], fn($p) => $p['position'] === 'GK')) === 1, '11 starters, one GK');
    ok(count(array_unique(array_column($x['players'], 'id'))) === 11, 'unique ids');
}
$o = $by($t[0], '/Onuachu/');
ok($o && $o['id'] === '221738' && $o['dateOfBirth'] === '1994-05-28' && $o['identitySource'] === 'iddaa-name-on-real-head-registry', 'Onuachu linked through the real-head registry');
$c = $by($t[0], '/Cabral/');
ok($c && !str_starts_with($c['id'], 'idd-'), 'Sidny Cabral = Sidny Lopes Cabral');
$n = $by($t[0], '/Nayir/');
ok($n && $n['name'] === 'Mehmet Umut Nayir', 'U. Nayir = Mehmet Umut Nayir');
ok($t[0]['source']['linkedPlayers'] === 11 && $t[1]['source']['linkedPlayers'] === 11, 'every starter linked: ' . $t[0]['source']['linkedPlayers'] . '/' . $t[1]['source']['linkedPlayers']);

$b = $run('Beşiktaş', 'Samsunspor', '2026-12-06T13:00:00Z', 'tr.1');
ok($b[0] && $b[1], 'Beşiktaş lineups');
$oh = $by($b[0], '/Oh$|Hyeon/');
ok($oh && !str_starts_with($oh['id'], 'idd-'), 'Oh Hyeon-Gyu = Hyeon-Gyu Oh');
$ce = $by($b[0], '/Cern|Černý/u');
ok($ce && $ce['id'] === '217476', 'V. Černý via the global head registry');
ok($by($b[0], '/Kökçü/u')['id'] === '272700', 'Kökçü keeps his roster id');

// Matching unit cases: twins / initials never cross.
ok(idl_match(['n' => 'E. Højlund', 'j' => null], [['id' => 'a', 'name' => 'Emil Højlund'], ['id' => 'b', 'name' => 'Oscar Højlund']])['id'] === 'a', 'initial picks the right twin');
ok(idl_match(['n' => 'K. Smolčić', 'j' => null], [['id' => 'a', 'name' => 'Hrvoje Smolčić']]) === null, 'wrong initial rejected');
// Cache: a second call is served from storage.
$before = $calls; $run('Trabzonspor', 'Çorum FK', '2026-12-06T16:00:00Z', 'tur.1'); ok($calls === $before, 'cached');
// Switch off.
$m = ['id' => str_repeat('b', 24), 'kickoff' => '2026-12-06T16:00:00Z', 'home' => ['name' => 'Trabzonspor'], 'away' => ['name' => 'Çorum FK']];
ok(pp_iddaa_enrich($m, [null, null], $cfg + ['iddaa_lineups' => false], $now, $fetch) === [null, null], 'config switch');
echo json_encode(['pass' => true, 'linked' => [$t[0]['source']['linkedPlayers'], $t[1]['source']['linkedPlayers'], $b[0]['source']['linkedPlayers'], $b[1]['source']['linkedPlayers']]]), "\n";
