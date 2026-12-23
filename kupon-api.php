<?php
declare(strict_types=1);
/* Günün Kuponu and pre-match studio archive endpoint. Separate from api.php on purpose. V307: iddaa feed first, BSD kept as fallback. */
require __DIR__ . '/server/lib.php';
require_once __DIR__ . '/server/coupons.php';
require_once __DIR__ . '/server/iddaa.php';
require_once __DIR__ . '/server/coupon-analysis.php';
require_once __DIR__ . '/server/iddaa-insight.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? 'day';
try {
    $cfg = pp_config();
    $now = new DateTimeImmutable('now', new DateTimeZone($cfg['timezone'] ?? 'Europe/Istanbul'));
    if (!is_string($action)) throw new InvalidArgumentException('Invalid action');
    if ($action === 'archive-predictions') {
        if ($method !== 'POST') { http_response_code(405); header('Allow: POST'); exit; }
        $origin = parse_url($_SERVER['HTTP_ORIGIN']??'', PHP_URL_HOST);
        if (($_SERVER['HTTP_SEC_FETCH_SITE']??'')==='cross-site' || !$origin || strcasecmp($origin,explode(':',$_SERVER['HTTP_HOST']??'')[0])!==0) {
            http_response_code(403); echo '{"error":"same_origin_only"}'; exit;
        }
        $input = file_get_contents('php://input',false,null,0,24001);
        if ($input===false||strlen($input)>24000||!is_array($body=json_decode($input,true,16))) throw new InvalidArgumentException('Invalid archive payload');
        echo json_encode(fr_store_studio($cfg,$body,$now),JSON_THROW_ON_ERROR); exit;
    }
    if ($method !== 'GET') { http_response_code(405); header('Allow: GET'); exit; }
    $src = cp_source($cfg);
    if ($src === 'bsd' && cp_key($cfg) === '') { http_response_code(503); echo '{"error":"source_not_configured"}'; exit; }
    if ($action === 'day') {
        $date = $_GET['date'] ?? $now->format('Y-m-d');
        if (!is_string($date)) throw new InvalidArgumentException('Invalid date');
        $out = $src === 'bsd' ? cp_day($cfg, $date, $now) : idd_day($cfg, $date, $now);
    } elseif ($action === 'odds') {
        $ids = $_GET['ids'] ?? '';
        if (!is_string($ids) || !preg_match('/^\d{1,10}(,\d{1,10}){0,29}$/D', $ids)) throw new InvalidArgumentException('Invalid ids');
        $out = $src === 'bsd' ? cp_odds($cfg, explode(',', $ids), $now) : idd_odds($cfg, explode(',', $ids), $now);
        if ($src === 'iddaa') {
            try { $out['stats'] = (array)ca_stats($cfg, explode(',', $ids), $now); }
            catch (Throwable $e) { $out['stats'] = []; }
            try {
                $competitions = array_map(fn($m) => $m['league']['name'] ?? '', $out['stats']);
                foreach (iq_insights($cfg, explode(',', $ids), $now, null, true, $competitions) as $id => $x) {
                    $out['stats'][$id] ??= ['home'=>[], 'away'=>[], 'h2h'=>[], 'league'=>$x['league']];
                    $out['stats'][$id]['insight'] = $x;
                }
            } catch (Throwable $e) {}
            if (($_GET['studio'] ?? '') === 'single' && ctype_digit($ids) && !empty($out['stats'][$ids]['insight'])) {
                try { $out['stats'][$ids]['insight'] = iq_studio_match_evidence($cfg, (int)$ids, $out['stats'][$ids]['insight'], $now); }
                catch (Throwable $e) {}
            }
        }
        // The current 11v11 forecast supplies the same score and distribution to both studios.
        if ($src==='iddaa') {
            $out['stats']=(array)($out['stats']??[]);
            try {
                $fixtures=[];
                foreach (iq_published_for_events($cfg,explode(',',$ids),$now,$fixtures) as $id=>$forecast) {
                    $out['stats'][$id]??=['home'=>[],'away'=>[],'h2h'=>[]];
                    $out['stats'][$id]['forecast']=$forecast;
                }
                foreach ($fixtures as $id=>$fixture) $out['stats'][$id]['sharedFixture']=$fixture;
            } catch (Throwable $e) {}
        }
        if ($src==='iddaa' && is_array($out['stats'])) foreach ($out['stats'] as $id=>&$stats) {
            if (!empty($stats['forecast'])) continue;
            $comp=fr_competition($stats['league']['name']??'');
            $family=!empty($stats['insight']['model']['competitionForm'])?IQ_SCOPED_FAMILY:'pp-iddaa-insight-1';
            if (!$comp) continue;
            $model=fr_model($cfg['storage_dir'],$comp,$family);
            $base=$stats['insight']['model']['lambda']??null;
            if (!$base||empty($base['home'])||empty($base['away'])) continue;
            $rates=$model?fr_rates($base,[],$model['weights']):$base;
            $insight=$stats['insight'];
            if (($insight['kickoff']??0)>$now->getTimestamp()&&!empty($insight['home']['name'])&&!empty($insight['away']['name'])) {
                $match=['competitionId'=>$comp,'home'=>$insight['home'],'away'=>$insight['away']];
                $stage=fr_studio_stage($cfg['storage_dir'],$match,$insight['kickoff']);
                $rates=fr_early_adjustment($cfg['storage_dir'],$match,$stage,$now->getTimestamp(),$rates)['rates'];
                // The bulletin may offer this fixture before the 11v11 publication window opens.
                $seed=(int)hexdec(substr(hash('sha256','pp-bulletin-v1|'.$id),0,8));
                $stats['forecast']=['expectedGoals'=>$rates,'score'=>pp_scenario_score_v2($rates['home'],$rates['away'],$seed)['score'],
                    'probabilities'=>pp_distribution($rates['home'],$rates['away'])['probabilities']];
            }
        }
        unset($stats);

    } elseif ($action === 'results') {
        $date = $_GET['date'] ?? '';
        if (!is_string($date)) throw new InvalidArgumentException('Invalid date');
        $out = idd_results($cfg, $date, $now);
    } else { http_response_code(404); echo '{"error":"unknown_action"}'; exit; }
    echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
} catch (InvalidArgumentException $e) { http_response_code(400); echo '{"error":"invalid_request"}'; }
catch (Throwable $e) { http_response_code(503); echo '{"error":"temporarily_unavailable"}'; }
