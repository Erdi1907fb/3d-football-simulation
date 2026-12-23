<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check399($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$dir=sys_get_temp_dir().'/days-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'players_public_budget'=>60];
$now=new DateTimeImmutable('2027-01-19T23:00:00+03:00');
$games=[];
foreach ([1=>'18T16',2=>'18T19',3=>'18T22',4=>'19T17',5=>'19T18'] as $id=>$time) {
    $games[$id]=['id'=>$id,'round'=>'26','home'=>['name'=>'Home'.$id],'away'=>['name'=>'Away'.$id],
        'pageUrl'=>"/matches/home-vs-away/a$id#$id",'status'=>['utcTime'=>"2027-01-{$time}:00:00Z",
        'finished'=>$id<4,'reason'=>['short'=>'FT'],'scoreStr'=>'0 - 0']];
}
$missing=2;
$fetch=function($url)use(&$games,&$missing){
    if(str_contains($url,'/fixtures/'))$page=['details'=>['id'=>71],'fixtures'=>['allMatches'=>array_values($games)]];
    else{
        $id=(int)substr($url,-1);$g=$games[$id];
        $page=['general'=>['matchId'=>$id,'leagueId'=>71,'finished'=>true,'matchTimeUTCDate'=>$g['status']['utcTime'],
            'homeTeam'=>$g['home'],'awayTeam'=>$g['away']],
            'header'=>['status'=>$g['status'],'teams'=>[['score'=>0],['score'=>0]]],
            'content'=>['matchFacts'=>['momentum'=>['main'=>['data'=>$missing===$id?[]:[['minute'=>1,'value'=>2]]]]]]];
    }
    return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>$page]]).'</script>';
};
try {
    $closed=fm_rounds($cfg);
    $run=function()use(&$now,$cfg,$fetch){
        fm_collect_days($cfg,'tr.1',$now,$fetch);
        $now=$now->modify('+6 minutes');
        $view=array_column(fm_display_rounds($cfg),null,'competition');
        return array_column($view['tr.1']['matches']??[],'id');
    };
    check399($run()===['fotmob-1','fotmob-3'],'Friday, delayed graph and Istanbul midnight');
    $rows=fr_global_review_rows($dir,$now->getTimestamp());
    check399(count($rows)===2,'verified matches contribute before round close');
    check399(!fr_global_review_rows($dir,$now->getTimestamp()-400),'no retrospective leakage');
    $missing=0;$games[4]['status']['finished']=true;
    check399($run()===['fotmob-1','fotmob-2','fotmob-3','fotmob-4'],'retry missing and publish first Saturday match');
    $games[5]['status']['finished']=true;
    check399($run()===array_map(fn($n)=>"fotmob-$n",range(1,5)),'Saturday appended');
    check399(count($run())===5,'repeat without duplicates');
    $partial=pp_read("$dir/matchday-view-tr.1.json")['evidence'];
    check399(count(fr_global_review_rows($dir,$now->getTimestamp()))===5,'partial rows deduplicated');
    pp_write("$dir/forecast-review-tr.1.json",['season'=>$partial['season'],'rounds'=>[$partial['round']=>$partial]]);
    $GLOBALS['fr_epoch'][$dir]++;
    check399(count(fr_global_review_rows($dir,$now->getTimestamp()))===5,'no double count after close');
    $games[6]=array_replace($games[1],['id'=>6,'round'=>'27','pageUrl'=>'/matches/home-vs-away/a6#6']);
    $games[6]['status']['utcTime']='2027-01-26T15:00:00Z';
    $now=$now->modify('+7 days');
    check399($run()===['fotmob-6'],'new week');
    check399(fm_rounds($cfg)===$closed && !is_file("$dir/finished-tr.1.json"),'closed review unchanged');
    echo "V399 daily archive OK\n";
}finally{foreach(glob("$dir/*") as $file)unlink($file);rmdir($dir);}
