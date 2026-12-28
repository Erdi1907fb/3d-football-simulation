<?php
declare(strict_types=1);
require __DIR__.'/server/lib.php';
require_once __DIR__.'/server/bulletin.php';
header('Content-Type: application/json; charset=utf-8');header('X-Content-Type-Options: nosniff');
$action=$_GET['action']??'daily';$method=$_SERVER['REQUEST_METHOD']??'GET';
try{
    if(!is_string($action))throw new InvalidArgumentException('Invalid action');$cfg=pp_config();$now=new DateTimeImmutable('now',new DateTimeZone($cfg['timezone']));
    if(in_array($action,['refresh','prepare','finished-refresh'],true)){
        header('Cache-Control: no-store');
        if($method!=='POST'){http_response_code(405);header('Allow: POST');echo '{"error":"post_required"}';exit;}
        if(($_SERVER['HTTP_SEC_FETCH_SITE']??'')==='cross-site'){http_response_code(403);echo '{"error":"same_site_only"}';exit;}
        if(isset($_SERVER['HTTP_ORIGIN'])){$host=parse_url($_SERVER['HTTP_ORIGIN'],PHP_URL_HOST);$expected=explode(':',$_SERVER['HTTP_HOST']??'')[0];if(!$host||strcasecmp($host,$expected)!==0){http_response_code(403);echo '{"error":"same_site_only"}';exit;}}
        if($action==='finished-refresh'){
            require_once __DIR__.'/server/finished-matches.php';
            $preferred=$_GET['competition']??null;
            fm_fast_tick($cfg,$now,is_string($preferred)?$preferred:null);
            gd_tick(['_bsd_deadline'=>microtime(true)+7]+$cfg,$now,is_string($preferred)?$preferred:null);
            echo '{"ok":true}';
            exit;
        }
        if($action==='prepare' && ($_GET['shared']??null)==='1'){
            $id=$_GET['id']??'';
            if(!is_string($id)||!preg_match('/^[a-f0-9]{24}$/',$id))throw new InvalidArgumentException('Invalid fixture');
            $state=pp_prepare_shared_forecast($cfg,$id,$now,$why);
            $replay=$state?s3_shared_replay($state,$id,$cfg,$now):null;
            if(!$replay)http_response_code(202);
            echo json_encode(['status'=>$replay?'ready':'preparing','replay'=>$replay]+($replay?[]:['reason'=>$state?'busy':$why]),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
            exit;
        }
        if($action==='prepare'){$id=$_GET['id']??'';if(!is_string($id)||!preg_match('/^[a-f0-9]{24}$/',$id))throw new InvalidArgumentException('Invalid fixture');$state=pp_schedule_seed_apply(pp_read($cfg['storage_dir'].'/state.json'),$now);$existing=s3_replay($state,$id,$now);if($existing){echo json_encode(['status'=>'ready','replay'=>$existing],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);exit;}$m=$state['matches'][$id]??null;if(!$m||!pp_in_publication_window($m,$now))throw new InvalidArgumentException('Unknown fixture');$cfg['_prepare_fixture']=$id;}
        if(!$cfg['auto_refresh_on_visit']){$out=['status'=>'disabled'];}else{$cfg['_web_mode']=true;$out=pp_update($cfg);if($action==='refresh')pp_players_warm($cfg,$now);else{$state=pp_read($cfg['storage_dir'].'/state.json');$out['replay']=s3_replay($state,$id,$now);if(!$out['replay'])http_response_code(202);}}
    }elseif($method==='GET' && $action==='replay' && ($_GET['shared']??null)==='1'){
        header('Cache-Control: no-store');
        $id=$_GET['id']??'';
        if(!is_string($id)||!preg_match('/^[a-f0-9]{24}$/',$id))throw new InvalidArgumentException('Invalid fixture');
        $state=pp_read($cfg['storage_dir'].'/state.json');
        $out=s3_shared_replay($state,$id,$cfg,$now);
        if(!$out){http_response_code(409);$out=['error'=>'shared_replay_not_ready'];}
    }elseif($method==='GET' && $action==='finished-matches'){
        header('Cache-Control: no-store');
        require_once __DIR__.'/server/finished-matches.php';
        $out=['rounds'=>fm_display_rounds($cfg),'supported'=>fm_competitions()];
    }elseif($method==='GET' && $action==='match-summary'){
        header('Cache-Control: no-store');
        require_once __DIR__.'/server/match-summary.php';
        $comp=$_GET['competition']??'';$id=$_GET['id']??'';
        if(!is_string($comp)||!preg_match('/^[a-z]{2,5}(?:\.[a-z0-9]{1,8})?$/',$comp)||!is_string($id)||!preg_match('/^[\w.:-]{1,80}$/',$id))throw new InvalidArgumentException('Invalid match');
        $out=ms_match(['_bsd_deadline'=>microtime(true)+18]+$cfg,$comp,$id,$now);
        if(isset($out['error']))http_response_code(['summary_preparing'=>202,'unknown_match'=>404][$out['error']]??422);
    }elseif($method==='GET' && $action==='forecast-review' && ($_GET['view']??null)==='latest'){
        header('Cache-Control: no-store');
        $id=$_GET['competition']??'ucl';
        if(!is_string($id)||!fr_supported($id))throw new InvalidArgumentException('Unknown competition');
        require_once __DIR__.'/server/live-review.php';
        $data=pp_read($cfg['storage_dir'].'/forecast-review-'.$id.'.json');
        if(isset(DC_FEEDS[$id]))foreach(['rounds','partial'] as $bucket)
            foreach($data[$bucket]??[] as $key=>$round)$data[$bucket][$key]=vr_round($round,$cfg['storage_dir'],$id);
        $out=['competition'=>$id,'siteVersion'=>pp_build_version(),'latest'=>isset(DC_FEEDS[$id])?dc_latest($data):lr_latest($cfg,$id,$data,$now)];
    }else{
        header('Cache-Control: public, max-age=30');if($method!=='GET'){http_response_code(405);header('Allow: GET');echo '{"error":"read_only"}';exit;}
        $cached=pp_read_compact($cfg,$action,$now,is_string($_GET['id']??null)?$_GET['id']:null);if($cached!==null){$out=$cached;}else{
        $state=pp_big_seed_apply(pp_read($cfg['storage_dir'].'/state.json'),$now);
        if($action==='bulletin')$out=s3_bulletin($state,$cfg,$now);
        elseif($action==='replay'){$id=$_GET['id']??'';if(!is_string($id)||!preg_match('/^[a-f0-9]{24}$/',$id))throw new InvalidArgumentException('Invalid fixture');$out=s3_replay($state,$id,$now);if(!$out){http_response_code(409);$out=['error'=>'prediction_not_ready'];}}
        elseif($action==='lineups'){$id=$_GET['id']??'';if(!is_string($id)||!preg_match('/^[a-f0-9]{24}$/',$id))throw new InvalidArgumentException('Invalid fixture');$p=$state['predictions'][$id]??null;if(!$p||!pp_released($p,$now))throw new InvalidArgumentException('Unknown fixture');$out=pp_players_snapshot($p,$cfg,$now);header('Cache-Control: no-store');}
        elseif($action==='report')$out=s3_report($state,$now);
        elseif($action==='forecast-review'){
            $id=$_GET['competition']??'ucl';
            if(!is_string($id)||!fr_supported($id))throw new InvalidArgumentException('Unknown competition');
            $data=pp_read($cfg['storage_dir'].'/forecast-review-'.$id.'.json');
            foreach($data['rounds']??[] as $key=>$round)$data['rounds'][$key]=vr_round($round,$cfg['storage_dir'],$id);
            $rows=array_merge(...array_column($data['rounds']??[],'matches'));
            $clubReports=fr_team_reports(fr_global_review_rows($cfg['storage_dir'],$now->getTimestamp()+1));
            $teamCompetitionReports=fr_team_reports(fr_recent_review_rows($data['rounds']??[],$now->getTimestamp()+1));
            $early=[];
            $phases=isset(DC_FEEDS[$id])?array_unique(array_map(fn($key)=>fr_learning_phase($id,$key),array_keys($data['rounds']??[]))):(in_array($id,['ucl','uel','uecl'],true)?['league-phase','knockout']:['league']);
            foreach ($phases as $phase) {
                $early[$phase]=fr_early_evidence($cfg['storage_dir'],$id,$phase,$now->getTimestamp());
                unset($early[$phase]['clubs']);
            }
            $out=['competition'=>$id,'siteVersion'=>pp_build_version(),'season'=>$data['season']??null,'decisions'=>$data['decision']??[],
                'earlyAdjustments'=>$early,
                'competitionReport'=>['summary'=>fr_metrics($rows),'videoSummary'=>vr_metrics($rows),'lessons'=>fr_round_lessons($rows)],
                'clubReports'=>array_intersect_key($clubReports,$teamCompetitionReports),
                'rounds'=>array_map(function($r){
                    $summary=array_intersect_key($r,array_flip(['round','completedAfter','evaluatedAt','summary','videoSummary','studio','void','earlyAssessment','buildVersion']));
                    $summary['lessons']=fr_round_lessons($r['matches']);
                    $summary['teams']=$r['teams']??fr_team_reports($r['matches']);
                    $summary['results']=array_map(fn($m)=>['home'=>$m['home'],'away'=>$m['away'],'result'=>$m['result']]+vr_public_fields($m),$r['matches']);
                    return $summary;
                },array_slice($data['rounds']??[],-20,null,true)),
                'recentTeamTrends'=>$teamCompetitionReports];
        }

        elseif($action==='daily'){$date=$_GET['date']??pp_bulletin_day($now);if(!pp_valid_date($date))throw new InvalidArgumentException('Invalid date');$out=pp_daily($state,$cfg,$date,$now);}
        elseif(in_array($action,['ucl-data','uefa-data'],true))$out=pp_ucl_dataset($state);
        elseif($action==='health')$out=pp_public_health($state,$cfg,$now);
        elseif($action==='teams'){$teams=[];foreach($state['matches']??[]as$m)foreach(['home','away']as$side){$t=$m[$side];if(!isset($teams[$t['id']]))$teams[$t['id']]=array_merge($t,['competitions'=>[],'completedMatches'=>0]);$teams[$t['id']]['competitions'][$m['competitionId']]=$m['competition'];if($m['result'])$teams[$t['id']]['completedMatches']++;}$out=['teams'=>array_values($teams),'generatedAt'=>$state['generatedAt']??null];}
        elseif($action==='archive'){$all=array_map(fn($m)=>pp_present_fixture($m,$now),array_values(array_filter($state['predictions']??[],fn($m)=>pp_released($m,$now))));usort($all,fn($a,$b)=>strcmp($b['date'],$a['date']));$out=['matches'=>array_slice($all,0,300),'total'=>count($all)];}
        else{http_response_code(404);$out=['error'=>'unknown_action'];}}
    }
    echo json_encode($out,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
}catch(InvalidArgumentException $e){http_response_code(400);echo '{"error":"invalid_request"}';}
catch(Throwable $e){http_response_code(503);echo '{"error":"temporarily_unavailable"}';}
