<?php
declare(strict_types=1);
// V326 iddaa deep insight: one model for the coupon, the prediction studio and the 11v11 forecasts.
// Captured iddaa payloads of Kasımpaşa – Göztepe (event 3359622): tests/fixtures/iddaa-insight-3359622.json. No network.
$root = dirname(__DIR__);
require $root . '/server/lib.php';
require_once $root . '/server/iddaa-insight.php';
function ok($c, string $msg): void { if (!$c) { fwrite(STDERR, "FAIL: $msg\n"); exit(1); } }
$fx = json_decode(file_get_contents(__DIR__ . '/fixtures/iddaa-insight-3359622.json'), true);
$id = 3359622; $kick = 1796662800;

// 1. Pure build from the compacted payloads.
$P = []; foreach (iq_paths($id) as $k => $p) { ok(idd_path_ok($p), 'whitelisted path ' . $p); if (isset($fx[$p])) { $P[$k] = iq_compact($p, $fx[$p]); ok(is_array($P[$k]), 'compact ' . $k); } }
ok(idd_path_ok('event/' . $id), 'event path');
$ev = idd_compact('event/' . $id, $fx['event/' . $id]);
$x = iq_build($id, $P, $ev);
ok($x && $x['source'] === 'iddaa' && $x['home']['name'] === 'Kasımpaşa' && $x['away']['name'] === 'Göztepe', 'teams');
ok($x['missing'] === [], 'nothing missing: ' . json_encode($x['missing']));
$l = $x['model']['lambda']; ok($l['home'] > 0.6 && $l['home'] < 3 && $l['away'] > 0.5 && $l['away'] < 3, 'model lambdas ' . json_encode($l));
$ml = $x['market']['lambda']; ok($ml['home'] > 0.8 && $ml['home'] < 2.2 && $ml['away'] > 0.8 && $ml['away'] < 2.2, 'market lambdas ' . json_encode($ml));
$pm = iq_probs($ml['home'], $ml['away']); ok(abs($pm['home'] - $x['market']['probabilities']['1x2']['home']) < 0.03, 'market fit reproduces 1X2');
ok($x['home']['form']['n'] >= 8 && $x['home']['form']['halfSample'] >= 5 && $x['home']['form']['firstHalfShareFor'] !== null, 'form with half-time split');
ok($x['home']['table']['rank'] >= 1 && $x['away']['tableVenue'] !== null, 'overall and venue tables');
ok($x['home']['cards']['cornersFor'] > 0 && $x['away']['cards']['yellow'] !== null, 'corners and cards');
ok(($x['home']['squad']['topScorers'][0]['goals'] ?? 0) >= 5 && $x['away']['squad']['xi']['matched'] >= 10, 'squad scorers + probable XI by shirt number');
foreach (['home', 'away'] as $s) ok($x['eventPlayers'][$s] === $P['lineup'][$s]['p'], 'named event players come from the probable XI');
$withoutXi = $P;
unset($withoutXi['lineup']);
$roster = iq_build($id, $withoutXi, $ev)['eventPlayers'];
foreach (['home', 'away'] as $s) {
    $usedNames = array_column(array_filter($P['players'][$s]['p'], fn($p) => $p['mp'] > 0), 'n');
    ok(count($roster[$s]) === 11 && !array_diff(array_column($roster[$s], 'n'), $usedNames), 'named event fallback uses active squad players');
}
ok($x['h2h']['matches'] >= 4 && $x['h2h']['bogey'] === 'away', 'head-to-head bogey side');
ok(count($x['iddaaFacts']) >= 8 && count($x['facts']) >= 8, 'facts');
foreach ($x['facts'] as $f) ok($f['tr'] !== '' && $f['en'] !== '' && $f['tr'] !== $f['en'], 'two-language fact');
ok($x['style']['away']['penaltyRate'] === 0.71 && $x['style']['home']['firstHalfShare'] > 0.3, 'goal style signals');
$keys = array_column($x['model']['factors'], 'key'); ok(in_array('form', $keys, true) && in_array('h2h', $keys, true), 'factors recorded');
foreach ($x['model']['factors'] as $f) ok($f['home'] >= 0.85 && $f['home'] <= 1.15 && $f['away'] >= 0.85 && $f['away'] <= 1.15, 'bounded factor');

// A domestic league and European cup stay separate, even when both appear in the team feed.
$v340 = fn($t, $league, $code, $gf) => ['t' => $t, 'lg' => $league, 'lc' => $code, 'gf' => $gf, 'ga' => 0,
    'fgf' => null, 'fga' => null, 'home' => true, 'opp' => 'Opponent', 'res' => $gf ? 'W' : 'D'];
$euro = []; $domestic = [];
for ($i = 1; $i <= 4; $i++) {
    $euro[] = $v340($kick - $i * 604800, 'UEFA Avrupa Ligi', 'UAL', 0);
    $domestic[] = $v340($kick - $i * 604800 - 86400, 'Bundesliga', 'BUN', 3);
}
$mixed = [...$domestic, ...$euro, $v340($kick + 1, 'UEFA Avrupa Ligi', 'UAL', 9), $v340($kick - 2, 'Kulüp Hazırlık Maçları', 'KHM', 9)];
$book = iq_team_notebook($mixed, $euro, 'UEFA Avrupa Ligi', $kick);
ok($book['primarySample'] === 4 && $book['secondarySample'] === 4 && $book['secondaryShare'] <= 0.25 && $book['modelForm']['gf'] < 1, 'European form first, domestic form secondary, no future/friendly/duplicate matches');
$local = iq_team_notebook($mixed, $domestic, 'Avusturya Bundesliga', $kick);
ok($local['primarySample'] === 4 && $local['modelForm']['gf'] > 2, 'local league form first');
ok($local['target'] !== 'de.1' && iq_competition_key('UEFA Avrupa Konferans Ligi') === 'uecl', 'provider competition scope');

$nowVerified = strtotime('2026-12-09T18:00:00Z');
foreach (['AEK Athens','Club Brugge','Feyenoord','Sabah','Slavia Prag','Sporting Lizbon','Viking FK'] as $team) {
    $verified = iq_verified_history($team, $nowVerified);
    $coverage = iq_team_notebook([], [], 'UEFA Şampiyonlar Ligi', $nowVerified, $verified);
    ok($coverage['primarySample'] >= 5 && $coverage['secondarySample'] >= 6, 'verified UEFA and local history: ' . $team);
    ok(array_reduce($verified, fn($ok, $row) => $ok && $row['t'] < $nowVerified && str_starts_with($row['source'], 'https://'), true), 'prior verifiable results');
}
$recovered = iq_build(1, ['competitionName'=>'UEFA Şampiyonlar Ligi'], ['hn'=>'Sporting Lizbon','an'=>'AEK Athens','d'=>$nowVerified+3600], $nowVerified);
ok($recovered['home']['notebook']['primarySample'] >= 5 && $recovered['away']['squad']['available'] === false, 'fallback supplies results without inventing player data');

// 2. 11v11 pipeline: fixture → iddaa event → insight → forecast (iddaa first, legacy providers off).
$dir = sys_get_temp_dir() . '/next90-iq-' . getmypid(); @mkdir($dir, 0777, true);
$cfg = ['storage_dir' => $dir, 'timezone' => 'Europe/Istanbul'];
$calls = [];
$fetch = function (string $url) use ($fx, $id, $kick, &$calls) {
    $calls[] = $url;
    if (str_contains($url, 'events?')) return ['events' => [['i' => $id, 'd' => $kick, 'ci' => 584, 'hn' => 'Kasımpaşa', 'an' => 'Göztepe', 'sid' => 1, 's' => 1, 'mbc' => 1, 'm' => [1], 'oc' => 300]]];
    foreach ($fx as $p => $d) if (str_ends_with($url, $p)) return $d;
    throw new RuntimeException('unexpected ' . $url);
};
$now = new DateTimeImmutable('@' . ($kick - 2 * 86400));
$m = ['id' => str_repeat('b', 24), 'date' => gmdate('Y-m-d', $kick), 'kickoff' => gmdate('Y-m-d\TH:i:s\Z', $kick), 'competitionId' => 'tr.1', 'neutral' => false,
    'home' => ['name' => 'Kasımpaşa'], 'away' => ['name' => 'Göztepe'], 'result' => null, 'source' => ['name' => 'test']];
$fixture = $m;
$fixture['home']['espnId'] = '1';
$fixture['away']['espnId'] = '2';
pp_write($dir . '/state.json', ['matches'=>[$fixture]]);
$espnCalls = [];
$cardSource = function (string $url) use ($fetch, $now, $P, &$espnCalls) {
    if (!str_contains($url, 'site.api.espn.com')) return $fetch($url);
    $espnCalls[] = $url;
    preg_match('~/teams/(\d+)/roster~', $url, $hit);
    $p = $P['lineup'][$hit[1] === '1' ? 'home' : 'away']['p'][0];
    $stats = [];
    foreach (['appearances'=>7, 'yellowCards'=>2, 'redCards'=>0, 'foulsCommitted'=>5] as $name=>$value) $stats[] = compact('name', 'value');
    return ['timestamp'=>$now->format(DATE_ATOM), 'season'=>['year'=>2026], 'team'=>['id'=>$hit[1]],
        'athletes'=>[['displayName'=>$p['n'], 'jersey'=>$p['j'], 'statistics'=>['splits'=>['categories'=>[['stats'=>$stats]]]]]]];
};
$enriched = iq_studio_match_evidence($cfg, $id, $x, $now, $cardSource);
ok(count($espnCalls) === 2 && str_contains($espnCalls[0], '/tur.1/teams/1/roster?season=2026'), 'two relevant competition rosters only');
foreach (['home', 'away'] as $s) {
    $row = $enriched['eventPlayers'][$s][0];
    ok($row['apps'] === 7 && $row['yellow'] === 2 && $row['red'] === 0 && $row['fouls'] === 5, 'player cards and fouls matched to squad');
}
ok(!isset($enriched['eventPlayers']['home'][1]['yellow']) && $enriched['model'] === $x['model'], 'unmatched data stays absent and model unchanged');
ok(iq_studio_match_evidence($cfg, $id, $x, $now->modify('+3 days'), $cardSource) === $x, 'after kick-off no later roster data enters the scenario');
$history = [];
foreach ([['1', 'tr.1', 'tur.1', false, 600], ['2', 'tr.1', 'tur.1', true, 450], ['3', 'ucl', 'uefa.champions', true, 300]] as [$event,$league,$code,$atHome,$passes]) {
    $date = $now->modify('-' . (3 + (int)$event) . ' days')->format(DATE_ATOM);
    $teams = $atHome ? ['1', '99'] : ['99', '1'];
    $history[] = ['kickoff'=>$date, 'espnEventId'=>$event, 'competitionId'=>$league, 'home'=>['espnId'=>$teams[0]], 'away'=>['espnId'=>$teams[1]]];
    $doc = ['header'=>['id'=>$event, 'competitions'=>[['date'=>$date, 'status'=>['type'=>['name'=>'STATUS_FULL_TIME', 'completed'=>true]],
        'competitors'=>array_map(fn($teamId)=>['team'=>['id'=>$teamId]], $teams)]]],
        'boxscore'=>['teams'=>[['team'=>['id'=>'1'], 'statistics'=>[['name'=>'totalPasses','value'=>$passes],['name'=>'accuratePasses','value'=>$passes*.8]]]]]];
    pp_write($dir . '/passing-summary-' . hash('sha256', $code . '|' . $event) . '.json', ['fetchedAt'=>$now->format(DATE_ATOM), 'document'=>$doc]);
}
$homePassing = iq_studio_team_stats($history, $fixture, 'home', $cfg, $now, 0, null);
ok($homePassing["own"]["passes"]["sampleMatches"] === 3 && abs($homePassing["own"]["passes"]["average"] - (600+450*1.35+300*.42*1.35)/(1+1.35+.42*1.35)) < .01, 'observed passes favour the competition and matching venue');
$calls = [];
[$e, $used] = pp_iq_pipeline($m, [], $cfg, $now, $fetch);
ok($used && isset($e['iddaaInsight']) && $e['analysis']['iddaaStatus'] === 'used', 'pipeline used iddaa');
ok(abs($e['authorizedInputs']['marketOdds']['home'] - 2.27) < 0.001 && !isset($e['authorizedInputs']['contextFactors']), 'iddaa price is the market input');
ok(($e['analysis']['market']['provider'] ?? '') === 'iddaa' && count($e['analysis']['iddaa']['facts']) >= 8, 'evidence');
foreach ($calls as $u) ok(str_contains($u, 'iddaa.com'), 'only iddaa was contacted: ' . $u);
$f = pp_forecast($e, [], $now);
ok($f['quality']['modelVersion'] === IQ_SCOPED_FAMILY && $f['quality']['inputs']['iddaaInsight'] === IQ_VERSION && $f['quality']['inputs']['marketOdds'] === true && abs($f['quality']['inputs']['marketWeight'] - 0.85) < 1e-9, 'forecast model: iddaa insight + iddaa price in the score engine (85 %)');
$xg = $f['expectedGoals'];
ok($xg['home'] > 1.0 && $xg['home'] < 2.0 && $xg['away'] > 1.0 && $xg['away'] < 2.0, 'expected goals from iddaa ' . json_encode($xg));
foreach (['home', 'away'] as $s) ok($f['teamProfiles'][$s]['attack'] >= 40 && $f['teamProfiles'][$s]['attack'] <= 95, 'team profile in the engine range');

// 3. Legacy switch and fallback: 'analysis_source' => 'legacy' never touches iddaa; no iddaa event falls back.
$calls = [];
[$e2, $used2] = pp_iq_pipeline($m, [], $cfg + ['analysis_source' => 'legacy', 'analysis_network_enabled' => false], $now, $fetch);
ok(!$used2 && !isset($e2['iddaaInsight']) && !$calls, 'legacy path');
$other = array_merge($m, ['home' => ['name' => 'Beşiktaş'], 'away' => ['name' => 'Fenerbahçe']]);
[$e3, $used3] = pp_iq_pipeline($other, [], $cfg + ['analysis_network_enabled' => false], $now, $fetch);
ok(!$used3 && !isset($e3['iddaaInsight']), 'fallback when iddaa has no event');
// 4. Price arrives later: a forecast made without a price is rebuilt once iddaa opens it (11v11 auto refresh).
$dir2 = $dir . '-late'; @mkdir($dir2, 0777, true); $cfg2 = ['storage_dir' => $dir2, 'timezone' => 'Europe/Istanbul'];
$noOdds = function (string $url) use ($fetch, $id) { $d = $fetch($url); if (str_ends_with($url, 'event/' . $id) && is_array($d)) { foreach (['m', 'markets'] as $k) if (isset($d[$k])) $d[$k] = []; if (isset($d['data']['m'])) $d['data']['m'] = []; if (isset($d['data']['markets'])) $d['data']['markets'] = []; } return $d; };
[$e4, $used4] = pp_iq_pipeline($m, [], $cfg2, $now, $noOdds, PHP_INT_MAX, true);
ok($used4 && !isset($e4['authorizedInputs']['marketOdds']), 'insight without a price');
$p4 = pp_build_prediction($e4, [], $now);
ok(!empty($p4['officialLocked']) && !pp_iq_market_retry($p4,$m,$now), 'official score stays locked without odds');
$p4['officialLocked']=false;
ok(empty($p4['quality']['inputs']['marketOdds']) && pp_iq_market_retry($p4, $m, $now), 'priceless forecast is provisional');
ok(!pp_iq_market_retry($p4 + ['weeklyPublished' => true], $m, $now) && !pp_iq_market_retry(['marketCheckedAt' => $now->format(DATE_ATOM)] + $p4, $m, $now) && !pp_iq_market_retry($p4, $m, new DateTimeImmutable('@' . ($kick - 1800))), 'published, recently checked or about to start: untouched');
// V329: a priced iddaa forecast is re-checked for team news, but rebuilt only when the news moved.
ok(pp_iq_market_retry($f + ['kickoff' => $m['kickoff']], $m, $now), 'priced forecast is re-checked for team news');
$nw = ['home' => ['xi' => 1.0, 'missing' => []], 'away' => ['xi' => 0.98, 'missing' => ['M. Salah']], 'odds' => ['home' => 2.1, 'draw' => 3.3, 'away' => 3.4]];
ok(!pp_iq_news_changed($nw, $nw) && !pp_iq_news_changed($nw, array_replace_recursive($nw, ['odds' => ['home' => 2.15]])), 'same news / small price wobble → no rebuild');
ok(pp_iq_news_changed($nw, array_replace_recursive($nw, ['home' => ['missing' => ['E. Muçi'], 'xi' => 0.9]])), 'a key starter newly injured → rebuild');
ok(pp_iq_news_changed($nw, array_replace_recursive($nw, ['odds' => ['home' => 2.6, 'away' => 2.7]])), 'iddaa price moved → rebuild');
ok(!pp_iq_news_changed(null, $nw), 'first check only records the news');
$em = $m; $em['iddaaInsight'] = ['home' => ['squad' => ['xi' => ['strength' => 0.97, 'missingKey' => [['name' => 'A']]]]], 'away' => ['squad' => []]]; $em['authorizedInputs']['marketOdds'] = ['home' => 2, 'draw' => 3, 'away' => 4];
$nn = pp_iq_news($em); ok($nn['home']['xi'] === 0.97 && $nn['home']['missing'] === ['A'] && $nn['away']['xi'] === null && $nn['odds']['away'] === 4.0, 'news read from the insight');
[$e5, $used5] = pp_iq_pipeline($m, [], ['storage_dir' => $dir . '-late2', 'timezone' => 'Europe/Istanbul'], $now, $fetch, PHP_INT_MAX, true);
ok($used5 && isset($e5['authorizedInputs']['marketOdds']), 'price picked up on the retry');
[$e6, $used6] = pp_iq_pipeline($other, [], $cfg + ['analysis_network_enabled' => false], $now, $fetch, PHP_INT_MAX, true);
ok(!$used6 && !isset($e6['analysis']), 'retry is iddaa-only (no legacy rebuild)');
// 5. Lineup event match: a moved kick-off (±36 h) still finds the single fixture of these two teams.
$cfg5 = ['storage_dir' => $dir . '-ev', 'timezone' => 'Europe/Istanbul'];
ok(idl_event(['home' => ['name' => 'Kasımpaşa'], 'away' => ['name' => 'Göztepe'], 'kickoff' => gmdate('Y-m-d\TH:i:s\Z', $kick - 7200)], $cfg5, $now, $fetch) === $id, 'moved kick-off still matched');
ok(idl_event(['home' => ['name' => 'Kasımpaşa'], 'away' => ['name' => 'Göztepe'], 'kickoff' => gmdate('Y-m-d\TH:i:s\Z', $kick - 3 * 86400)], $cfg5, $now, $fetch) === null, 'another week is not matched');
// 6. V327 one score per fixture: a legacy (pre-iddaa) forecast is rebuilt once; names: women's/reserve sides, exonyms, same-city clubs.
ok(pp_iq_market_retry(['quality' => ['modelVersion' => 'pp-legacy', 'inputs' => ['marketOdds' => true]], 'kickoff' => $m['kickoff']], $m, $now), 'legacy priced forecast is rebuilt from iddaa');
foreach ([['Athletic Bilbao (K)', 'Athletic Bilbao', false], ['Real Madrid (K)', 'Real Madrid', false], ['Barcelona B', 'Barcelona', false], ['B. Leverkusen', 'Bayer Leverkusen', true],
    ['Sporting Lizbon', 'Sporting CP', true], ['Bayern Münih', 'Bayern Munich', true], ['Slavia Prag', 'Slavia Prague', true], ['Kızılyıldız', 'Crvena Zvezda', true],
    ['Manchester City', 'Manchester United', false], ['Real Madrid', 'Atletico Madrid', false], ['Inter', 'AC Milan', false], ['Sheffield Utd', 'Sheffield Wednesday', false],
    ['Man City', 'Manchester City', true], ['Inter', 'Inter Milan', true], ['Olympiakos', 'Olympiacos', true], ['Jong AZ Alkmaar', 'AZ Alkmaar', false]] as [$a, $b, $want])
    ok(idl_team_same($a, $b) === $want, "team names $a / $b");
// 12 listed "starters" without pitch coordinates → 11 by formation lines, and only a probable XI.
$rows = []; foreach ([['G', 'Kaleci'], ['D1', 'Savunma'], ['D2', 'Savunma'], ['D3', 'Savunma'], ['D4', 'Savunma'], ['M1', 'Orta Saha'], ['M2', 'Orta Saha'], ['M3', 'Orta Saha'], ['M4', 'Orta Saha'], ['F1', 'Hücum'], ['F2', 'Hücum'], ['F3', 'Hücum']] as $i => [$n, $p]) $rows[] = ['n' => 'A.' . $n . 'xx', 'p' => $p, 'ps' => '', 'x' => null, 'y' => null, 'j' => $i + 1, 'r' => false, 'i' => false];
$xi = idl_pick_xi($rows, '4-2-3-1', null); ok(is_array($xi) && count($xi) === 11, '12 listed starters → 11');
// 7. V329: no fixed result rule. The published score is the seeded data-weighted scenario: the stronger side wins most
// often, the weaker side still wins sometimes, a huge margin between close sides is rare but possible; old forecasts are purged once.
foreach ([[2.20, 1.42, 'home'], [1.30, 1.60, 'away']] as [$h, $a, $fav]) {
    $r = ['home' => 0, 'draw' => 0, 'away' => 0]; $big = 0;
    for ($s = 1; $s <= 3000; $s++) { $x = pp_scenario_score_v2($h, $a, $s, null, [], true)['score']; $r[$x['home'] > $x['away'] ? 'home' : ($x['home'] === $x['away'] ? 'draw' : 'away')]++; if (abs($x['home'] - $x['away']) >= 4) $big++; }
    $dog = $fav === 'home' ? 'away' : 'home';
    ok($r[$fav] > $r[$dog] && $r[$dog] > 150 && $r['draw'] > 150, "xG $h-$a: favourite usually wins, upsets and draws happen " . json_encode($r));
    ok($big > 0 && $big < 150, "xG $h-$a: 4+ goal margins rare but not impossible ($big/3000)");
}
ok(pp_scenario_score_v2(2.2, 1.42, 77, null, [], true) === pp_scenario_score_v2(2.2, 1.42, 77, null, [], true), 'same fixture seed → same score (studio and 11v11 agree)');
ok(pp_distribution(2.20, 1.42)['scoreSelection']['policy'] === 'most-likely-exact-score', 'distribution keeps the plain modal score (informational)');
$st = ['predictions' => ['old' => ['kickoff' => gmdate('c', $now->getTimestamp() + 86400), 'quality' => ['modelVersion' => 'pp-legacy']], 'played' => ['kickoff' => gmdate('c', $now->getTimestamp() - 86400), 'result' => ['home' => 1, 'away' => 0]], 'new' => ['kickoff' => gmdate('c', $now->getTimestamp() + 86400), 'quality' => ['modelVersion' => 'pp-iddaa-insight-1'], 'scoreSelection' => ['policy' => PP_SCENARIO_POLICY_V2]]]];
$st2 = pp_iq_purge_legacy($st, $cfg, $now); ok(!isset($st2['predictions']['old']) && isset($st2['predictions']['played'], $st2['predictions']['new']) && $st2['iddaaSystem'] === 328, 'legacy forecasts purged once');
ok(pp_iq_purge_legacy($st + ['iddaaSystem' => 328], $cfg, $now)['predictions'] === $st['predictions'], 'purge runs only once');
echo "v326 iddaa insight ok · λ model " . json_encode($l) . " · market " . json_encode($ml) . " · forecast " . json_encode(array_map(fn($v) => round($v, 2), $xg)) . "\n";
