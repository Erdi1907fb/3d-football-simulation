<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/bulletin.php';
function verify417($value,$what){if(!$value)throw new RuntimeException($what);}
$cfg=pp_config();
$dir=$cfg['storage_dir']=sys_get_temp_dir().'/fixture417-'.bin2hex(random_bytes(5));
mkdir($dir);
try{
    $now=new DateTimeImmutable('2026-12-23T03:11:00Z');
    $rows=pp_schedule_seed_apply([],$now)['matches'];
    $window=pp_read(__DIR__.'/../assets/fixtures-v417.json');
    verify417(fr_competition('Yunanistan Süper Lig')==='gr.1' && dc_key('Suudi Arabistan Süper Kupa')==='sa.super','competition');
    verify417(!dc_key('Suudi Arabistan 1. Lig') && !fr_competition('Yunanistan Kupası, PO'),'other competitions');
    foreach($window['matches'] as $m){
        $id=$m['id'];$sa=$m['competitionId']==='sa.super';
        verify417(isset($rows[$id]),'window');
        $state=pp_prepare_shared_forecast($cfg,$id,$now);
        $r=s3_shared_replay($state,$id,$cfg,$now,fn()=>['teams'=>[null,null]]);
        verify417(($r['fixture']['videoTie']['decider']??null)===($sa?'penalties':null),'rule');
        verify417($r['fixture']['videoRound']===($sa?'final':'week-13'),'stage');
        foreach($r['lineups']['teams'] as $team)verify417(count($team['players'])===11&&!pp_numbered_team($team),'roster');
        if($sa){
            $event=['id'=>6911958,'home'=>['id'=>2530,'name'=>'Al Ahli'],'away'=>['id'=>101918,'name'=>'Al Nassr FC'],'round'=>'Final','status'=>['utcTime'=>$m['kickoff']]];
            verify417(dc_match(dc_calendar('sa.super',[$event]),$m)['stage']==='final','calendar match');
            $m['round']='group-1';verify417(!fr_video_tie($m,[],$cfg,$now),'group');
            $m['round']='final';$m['competitionId']='es.cup';verify417(fr_video_tie($m,[],$cfg,$now)['decider']==='extra-time','extra time');
        }
    }
    echo "V417 OK\n";
}finally{
    $files=new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS);
    foreach(new RecursiveIteratorIterator($files,RecursiveIteratorIterator::CHILD_FIRST) as $file){
        if($file->isDir())rmdir($file->getPathname());
        else unlink($file->getPathname());
    }
    rmdir($dir);
}
