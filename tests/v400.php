<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check400($ok,$message){if(!$ok)throw new RuntimeException($message);}
$dir=sys_get_temp_dir().'/v400-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'players_public_budget'=>0];
try {
    $old="https://www.fotmob.com/leagues/55/fixtures/serie-a";
    check400(pp_fotmob_canonical($old,"/leagues/55/fixtures/serie")===substr($old,0,-2),"canonical");
    foreach(["https://example.org/leagues/55/fixtures/serie","/leagues/54/fixtures/serie","/leagues/55/table/serie"] as $bad)check400(pp_fotmob_canonical($old,$bad)===null,"redirect boundary");
    for ($i=0;$i<2;$i++) foreach (fm_competitions() as $id) {
        check400(fm_next_day_competition($cfg)===$id,'rotation');
    }
    $now=new DateTimeImmutable('2026-12-19T17:51:00+03:00');
    $calls=0;
    $fetch=function()use(&$calls){
        $calls++;
        return '<script id="__NEXT_DATA__">{"props":{"pageProps":{"details":{"id":55},"fixtures":{"allMatches":[]}}}}</script>';
    };
    fm_collect_days($cfg,'it.1',$now,$fetch);
    check400($calls===1,'must collect with exhausted player budget');
    $view=static fn()=>array_column(fm_display_rounds($cfg),null,'competition')['it.1'];
    $it=$view();
    check400(array_column($it['matches'],'score')===[[2,6],[1,5],[4,1],[1,1],[0,3]],'missing matches');
    foreach ($it['matches'] as $match) check400(count($match['story']['points'])===92,'momentum');
    $it['matches']=[$it['matches'][1]];
    pp_write("$dir/matchday-view-it.1.json",['visible'=>$it]);
    check400(count($view()['matches'])===5,'deduplicate partial cache');
    $it['round']='week-17';$it['start']+=604800;
    pp_write("$dir/matchday-view-it.1.json",['visible'=>$it]);
    check400(count($view()['matches'])===1 && $view()['round']==='week-17','rollover');
    check400(!in_array('it.1',array_column(fm_rounds($cfg),'competition'),true),'training isolation');
    echo "V400 OK\n";
}finally{foreach(glob("$dir/*") as $path)unlink($path);rmdir($dir);}
