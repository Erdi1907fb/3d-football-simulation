<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
function check416($ok,$reason){if(!$ok)throw new RuntimeException($reason);}
$dir=sys_get_temp_dir().'/archive416-'.bin2hex(random_bytes(6));mkdir($dir);
$cfg=['storage_dir'=>$dir];
$now=new DateTimeImmutable('2026-12-22T20:15:00Z');
try {
    $supported=fm_competitions();
    check416(count(array_unique($supported))===28,'archive coverage');
    $round=array_column(fm_display_rounds($cfg),null,'competition')['tr.cup'];
    $rows=array_column($round['matches'],null,'id');
    foreach (['fotmob-6844219'=>[6,1],'fotmob-6844225'=>[1,3]] as $id=>$score){
        $m=$rows[$id];
        check416($m['score']===$score && count($m['story']['goals'])===array_sum($score),$id);
        foreach ($m['story']['goals'] as $goal) check416($goal['min']&&!empty($goal['scorer']),'goal detail');
    }
    foreach(DC_FEEDS as $comp=>[$num]){
        $game=['id'=>8100+$num,'round'=>'final','pageUrl'=>'/matches/home-vs-away/ab#'.(8100+$num),
          'home'=>['id'=>1,'name'=>'Home'],'away'=>['id'=>2,'name'=>'Away'],
          'status'=>['finished'=>true,'utcTime'=>'2026-12-22T17:30:00Z','reason'=>['short'=>'FT'],'scoreStr'=>'1 - 0']];
        check416(!fm_day_groups([$game],$comp,$now->modify('-2 hours')),'premature');
        $fetch=static function($url)use($num,$game){
            $page=str_contains($url,'/leagues/')?['details'=>['id'=>$num],'fixtures'=>['allMatches'=>[$game]]]:['general'=>['matchId'=>9]];
            return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>$page]]).'</script>';
        };
        fm_collect_days($cfg,$comp,$now,$fetch);
        $cache=pp_read("$dir/matchday-view-$comp.json");
        $m=$cache['visible']['matches'][0];
        check416(!isset($cache['evidence'])&&$cache['visible']['round']==='final'&&$m['story']['summaryOnly']&&$m['score']===[1,0],$comp);
        check416(!fm_cup_score($comp,['sourceStatus'=>'Pen','actual'=>fr_score([1,0])],$game),'shootout inferred');
    }
    check416(!array_diff(array_keys(DC_FEEDS),array_column(fm_display_rounds($cfg),'competition')),'display coverage');
    echo "V416 OK\n";
} finally {foreach(glob("$dir/*")as $f)unlink($f);rmdir($dir);}
