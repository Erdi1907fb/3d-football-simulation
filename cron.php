<?php
declare(strict_types=1);
// Full unattended refresh for hPanel cron. The separate API tick is bounded and rate limited.
if (PHP_SAPI!=='cli') { http_response_code(403); exit('CLI only'); }
require __DIR__.'/server/lib.php';
require_once __DIR__.'/server/video-downloads.php';
try {
    $cfg=pp_config();
    $clock=new DateTimeImmutable('now',new DateTimeZone($cfg['timezone']));
    if(in_array('--compact-reviewed-forecasts',$argv,true)){echo json_encode(['compacted'=>fr_compact_studio($cfg,$clock)],JSON_THROW_ON_ERROR).PHP_EOL;exit(0);}
    $videoCleanup=[];
    try {$videoCleanup['retiredVideoFilesRemoved']=vd_purge_retired($cfg);}
    catch(Throwable $e) {$videoCleanup['retiredVideoCleanupError']=$e->getMessage();}
    require_once __DIR__.'/server/finished-matches.php';
    try {$fastFinals=fm_fast_tick($cfg,$clock);} catch(Throwable $e){$fastFinals=[];}
    // Straight after the finals, before the long jobs of this run.
    try {gd_tick(['_bsd_deadline'=>microtime(true)+8]+$cfg,$clock);} catch(Throwable $e){error_log('Goal details: '.$e->getMessage());}
    $competition=FR_COMPETITIONS[((int)floor($clock->getTimestamp()/60))%count(FR_COMPETITIONS)];
    // Rotate a few due sources per minute rather than starting one long shared-hosting process.
    $force=in_array('--force',$argv,true);if(!$force){$state=pp_read($cfg['storage_dir'].'/state.json');$due=pp_due_jobs(pp_source_jobs($cfg,$clock),$state,$cfg,$clock);$cfg['_only_jobs']=array_slice(array_keys($due),0,3);unset($state);}
    try {$result=pp_update($cfg,$force);}
    catch(Throwable $e) {$result=['status'=>'refresh-error','refreshError'=>$e->getMessage()];}
    $result += $videoCleanup;
    $result['fastFinals']=$fastFinals;
    $result['buildVersion']=pp_build_version();
    require_once __DIR__.'/server/season-data.php';require_once __DIR__.'/server/week-forecast.php';
    $clock=new DateTimeImmutable('now',new DateTimeZone($cfg['timezone']));
    if(($result['status']??'')!=='locked'){
        try{$result['cupReview']=dc_tick($cfg,$clock);}catch(Throwable $e){$result['cupReviewError']=$e->getMessage();}
        try{$result['squadEvidence']=dc_warm_values($cfg,$clock);}catch(Throwable $e){$result['squadEvidenceError']=$e->getMessage();}
    }
    try{$season=ss_get($competition,$cfg,$clock);try{$result['forecastReview']=fr_review($cfg,$competition,$season,$clock);}catch(Throwable $e){$result['forecastReviewError']=$e->getMessage();}$result['weeklyCompetition']=$competition;$weeklyStarted=microtime(true);for($weeklyStep=0;$weeklyStep<3;$weeklyStep++){$result['weekly']=sw_prepare($cfg,$competition,$clock);if(($result['weekly']['status']??'')!=='prepared'||($result['weekly']['remaining']??0)===0||microtime(true)-$weeklyStarted>=10)break;}}catch(Throwable $e){$result['weeklyUpdateError']=$e->getMessage();}
    require_once __DIR__.'/server/finished-matches.php';
    try {
        $result['finishedMatches']=fm_collect($cfg,$competition,$clock);
    } catch (Throwable $e) {
        $result['finishedMatches']=['status'=>'retry','message'=>$e->getMessage()];
    }
    try {
        $dayCompetition=fm_next_day_competition($cfg);
        $result['finishedDays']=['competition'=>$dayCompetition]+fm_collect_days($cfg,$dayCompetition,$clock);
    }
    catch(Throwable $e){ $result["finishedDays"]=["status"=>"retry","message"=>$e->getMessage()]; }
    try { $result['goalDetails']=gd_tick(['_bsd_deadline'=>microtime(true)+15]+$cfg,$clock,null,5); }
    catch(Throwable $e){ $result['goalDetails']=['status'=>'retry','message'=>$e->getMessage()]; }
    try { $result['crestLibrary']=dc_warm($cfg,$clock); }
    catch(Throwable $e){ $result['crestLibrary']=['status'=>'retry','message'=>$e->getMessage()]; }
    // Warm a bounded number of player snapshots without extending visitor refresh work.
    if(($result['status']??'')!=='locked')pp_players_warm($cfg,new DateTimeImmutable('now',new DateTimeZone($cfg['timezone'])));
    if(($result['status']??'')!=='locked')pp_write($cfg['storage_dir'].'/scheduler.json',[
        'lastRunAt'=>(new DateTimeImmutable('now',new DateTimeZone($cfg['timezone'])))->format(DATE_ATOM),
        'status'=>$result['status']??'unknown',
        'buildVersion'=>$result['buildVersion'],
    ]);
    if (($result['status']??'')!=='locked') {
        require_once __DIR__.'/server/basketball.php';
        $league=BB_LEAGUES[intdiv($clock->getTimestamp(),300)%count(BB_LEAGUES)];
        try {
            $stamp=$cfg['storage_dir'].'/bb-review-clock.json';
            if($clock->getTimestamp()-(pp_read($stamp)['at']??0)>=300){
                $window=bb_window($cfg,$clock);
                $result['basketballReviews']=array_map(static fn($r)=>count($r['matches']??[]),$window['reviews']);
                pp_write($stamp,['at'=>$clock->getTimestamp()]);
            }
        } catch(Throwable $e){$result['basketballReviewError']=$e->getMessage();}
        try {$result['basketballBox']=bb_warm_box($cfg,$league,$clock);}
        catch (Throwable $e) {$result['basketballBoxError']=$e->getMessage();}
    }
    echo json_encode($result,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR).PHP_EOL;
    exit(($result['status']??'')==='refresh-error'||($result['health']['status']??'')==='stale'?2:0);
} catch (Throwable $e) { fwrite(STDERR,'Pulse Pitch: '.$e->getMessage().PHP_EOL); exit(1); }
