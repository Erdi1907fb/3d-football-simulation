<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check410($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$dir=sys_get_temp_dir().'/poll-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'players_public_budget'=>0];
$now=new DateTimeImmutable('2026-12-21T19:10:00Z');
try {
    $r=array_column(fm_display_rounds($cfg),null,'competition')['tr.1'];
    $m=array_column($r['matches'],null,'id')['fotmob-5904839'];
    check410(count($r['matches'])===9 && $m['score']===[0,1] && count($m['story']['points'])===91,'Monday archive');
    $game=['id'=>5904839,'round'=>'16','status'=>['utcTime'=>$m['kickoff'],'finished'=>false]];
    $calls=0;
    $fetch=function($url)use(&$calls,$game){
        $calls++;
        $page=['details'=>['id'=>71],'fixtures'=>['allMatches'=>[$game]]];
        return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>$page]]).'</script>';
    };
    fm_league_index($cfg+['_matchdayBudget'=>(object)['remaining'=>1]],'tr.1',$now,$fetch);
    $tick=fm_fast_tick($cfg,$now->modify('+60 seconds'),null,$fetch);
    check410(array_key_first($tick)==='tr.1' && $calls>=2,'active fixture must bypass five-minute cache');
    check410(fm_fast_tick($cfg,$now->modify('+61 seconds'),null,$fetch)===[],'shared throttle');
    foreach(FR_COMPETITIONS as $league){
        $final=$game;$final['id']=7;$final['status']+=['reason'=>['short'=>'FT']];$final['status']['finished']=true;
        $groups=fm_day_groups([$game,$final],$league,$now);
        check410(array_keys($groups[0]['games'])===['fotmob-7'],$league.' final before other fixtures');
    }
    echo "V410 Monday, priority, throttle and 10 competitions OK\n";
}finally{foreach(glob("$dir/*") as $file)unlink($file);rmdir($dir);}
