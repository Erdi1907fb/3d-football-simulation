<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
function verify418($ok,$what){if(!$ok)throw new RuntimeException($what);}
$dir=sys_get_temp_dir().'/v418-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul'];
try {
    $now=new DateTimeImmutable('2026-12-22T22:02:00Z');
    $at='2026-12-22T20:00:00Z';
    $event=['round'=>'final','id'=>'6400772','pageUrl'=>'/matches/lazio-vs-inter/2fv2k6#6400772',
        'home'=>['id'=>8636,'name'=>'Inter'],'away'=>['id'=>8543,'name'=>'Lazio'],
        'status'=>['utcTime'=>$at,'finished'=>true,'reason'=>['short'=>'FT'],'scoreStr'=>'1 - 2']];
    $prediction=['id'=>str_repeat('1',24),'kickoff'=>$at,'season'=>'2026-27','competitionId'=>'it.super','date'=>'2026-12-22',
        'createdAt'=>'2026-12-21T12:00:00Z','home'=>['name'=>'Inter'],'away'=>['name'=>'Lazio'],'seed'=>31,
        'publishedScore'=>['home'=>3,'away'=>2],'expectedGoals'=>['home'=>1.8,'away'=>.7],
        'probabilities'=>['home'=>.65,'draw'=>.25,'away'=>.1]];
    pp_write("$dir/state.json",['predictions'=>[$prediction]]);
    $calls=0;
    $fetch=function($url)use($event,&$calls){
        if(!str_contains($url,'/leagues/'))throw new RuntimeException('simulated offline detail');
        $calls++;
        return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>['details'=>['id'=>222],
            'fixtures'=>['allMatches'=>[$event]]]]]).'</script>';
    };
    dc_review($cfg,'it.super',$now,$fetch,fn()=>[]);
    $cache=pp_read("$dir/matchday-view-it.super.json");
    verify418($calls===1&&$cache['visible']['matches'][0]['story']['summaryOnly'],'immediate FT fallback');
    $round=array_column(fm_display_rounds($cfg),null,'competition')['it.super'];
    $match=$round['matches'][0];
    verify418(count($round['matches'])===1&&$match['score']===[1,2]&&count($match['story']['goals'])===3&&count($match['story']['points'])===92,'timeline preserved');
    $event['status']['scoreStr']='2 - 2';
    fm_collect_days($cfg,'it.super',$now,$fetch,[$event]);
    $round=array_column(fm_display_rounds($cfg),null,'competition')['it.super'];
    verify418($round['matches'][0]['score']===[2,2]&&$round['matches'][0]['story']['summaryOnly'],'verified correction');
    echo "V418 OK\n";
} finally {foreach(glob("$dir/*")as $f)unlink($f);rmdir($dir);}
