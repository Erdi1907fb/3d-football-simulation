<?php
declare(strict_types=1);
// V420: Saudi and Greek leagues on the shared cup calendar path, goal details, and finals before the main detail page.
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check420($ok,$why){if(!$ok)throw new RuntimeException($why);}
$dir=sys_get_temp_dir().'/v420-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'players_public_budget'=>200,'timezone'=>'Europe/Istanbul'];
try {
    check420(dc_key('Suudi Arabistan Pro Lig')==='sa.1' && dc_key('Yunanistan Süper Lig')==='gr.1' && !dc_key('Suudi Arabistan 1. Lig'),'iddaa names');
    check420(count(fm_competitions())===count(array_unique(fm_competitions())) && !in_array('gr.1',FR_COMPETITIONS,true),'one route per league');
    foreach ([['AL Khlood','Al Kholood'],['AL Shabab FC (KSA)','Al-Shabab'],['Ahli Saudi','Al Ahli'],['Paneitolikos','GFS Panetolikos'],['AL Nassr','Al Nassr FC']] as [$a,$b]) check420(fm_same($a,$b),"$a = $b");
    foreach ([['Al-Hilal','Al-Ahli'],['Al Ittihad','Al Ettifaq'],['Al-Fateh','Al-Fayha'],['Olympiakos Nicosia','Olympiacos']] as [$a,$b]) check420(!fm_same($a,$b),"$a != $b");

    // A Saudi week: two finals, one fixture moved to the next month.
    $now=new DateTimeImmutable('2027-01-02T12:00:00Z');
    $game=fn($id,$h,$a,$time,$score,$round='17')=>['id'=>$id,'round'=>$round,'home'=>['id'=>$id*10,'name'=>$h],'away'=>['id'=>$id*10+1,'name'=>$a],
        'pageUrl'=>"/matches/x-vs-y/a$id#$id",'status'=>['utcTime'=>$time,'finished'=>$score!==null,'reason'=>['short'=>$score?'FT':''],'scoreStr'=>$score]];
    $games=[$game(1,'Al Nassr FC','Al Hilal','2027-01-01T16:30:00Z','2 - 1'),$game(2,'NEOM SC','Al Ahli','2027-01-01T14:00:00Z','0 - 0'),
        $game(3,'Abha','Al Fateh','2027-01-28T14:00:00Z',null),$game(4,'Al Nassr FC','Al Shabab','2027-01-08T14:00:00Z',null,'18')];
    $fetch=function($url)use(&$games){
        if(!str_contains($url,'/fixtures/'))throw new RuntimeException('detail blocked');
        return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>['details'=>['id'=>536],'fixtures'=>['allMatches'=>$games]]]]).'</script>';
    };
    $prediction=['id'=>str_repeat('a',24),'competitionId'=>'sa.1','season'=>'2026-27','kickoff'=>'2027-01-01T19:30:00+03:00','date'=>'2027-01-01',
        'home'=>['name'=>'AL Nassr'],'away'=>['name'=>'AL Hilal SFC'],'createdAt'=>'2026-12-30T10:00:00Z','mostLikelyScore'=>['home'=>2,'away'=>1],
        'expectedGoals'=>['home'=>1.8,'away'=>1.3],'probabilities'=>['home'=>.5,'draw'=>.25,'away'=>.25],'round'=>''];
    pp_write("$dir/state.json",['predictions'=>[$prediction['id']=>$prediction],'matches'=>[]]);
    $r=dc_review($cfg,'sa.1',$now,$fetch,fn()=>['events'=>[]]);
    $data=pp_read("$dir/forecast-review-sa.1.json");$round=$data['rounds']['week-17']??null;
    check420($r['status']==='checked' && $round && $round['void']===1 && count($round['matches'])===2,'week closes without the moved fixture');
    $mine=array_values(array_filter($round['matches'],fn($m)=>$m['home']==='AL Nassr'))[0];
    check420($mine['prediction']['score']==['home'=>2,'away'=>1] && $mine['result']['score']==['home'=>2,'away'=>1] && $round['summary'],'forecast compared');
    check420(!isset($data['rounds']['week-18'],$data['partial']['week-18']),'future week untouched');
    check420(dc_latest($data)['round']==='week-17','report');
    $fixture=['round'=>'']+$prediction;
    check420(fr_video_round($fixture,$dir)==='week-17' && fr_video_tie($fixture,[],$cfg,$now)===null && fr_learning_phase('sa.1','week-17')==='league','league rules');

    // The main page is blocked: the final still arrives, then the main source replaces it.
    $event=['id'=>77,'status'=>'finished','home_team'=>'Al-Nassr','away_team'=>'Al-Hilal','home_score'=>2,'away_score'=>1,'event_date'=>'2027-01-01T16:30:00+00:00'];
    $goal=fn($min,$home,$who,$type='regular',$assist=null)=>['type'=>'goal','minute'=>$min,'added_time'=>null,'is_home'=>$home,'player'=>$who,'goal_type'=>$type,'assist'=>$assist,
        'sequence'=>[['event'=>'pass','player'=>'P','pos'=>['x'=>60,'y'=>20]],['event'=>'goal','player'=>$who,'pos'=>['x'=>$home?92:8,'y'=>50]]]];
    $shot=fn($min,$home,$sit,$body,$type='goal')=>['min'=>$min,'home'=>$home,'sit'=>$sit,'body'=>$body,'type'=>$type,'xg'=>.2,'pos'=>['x'=>8,'y'=>40],'gm'=>['y'=>48,'z'=>10]];
    $stats=['shotmap'=>[$shot(80,false,'penalty','right-foot'),$shot(12,true,'corner','head'),$shot(30,true,'regular','left-foot','miss'),$shot(55,true,'regular','right-foot')],
        'momentum'=>[['m'=>1,'v'=>20],['m'=>90,'v'=>-40]],'stats'=>['home'=>['total_shots'=>9],'away'=>['total_shots'=>4]]];
    $inc=['incidents'=>[$goal(80,false,'Milinkovic','penalty'),$goal(12,true,'Ronaldo','regular','Mane'),$goal(55,true,'Felix')]];
    $bsd=function($url)use(&$event,&$stats,&$inc){return str_contains($url,'/stats/')?$stats:(str_contains($url,'/incidents/')?$inc:['results'=>[$event]]);};
    $now=$now->modify('+61 minutes'); // older finals are retried hourly
    fm_collect_days($cfg,'sa.1',$now,$fetch,null,$bsd);
    $view=fn()=>array_column(array_column(fm_display_rounds($cfg),null,'competition')['sa.1']['matches']??[],null,'id');
    $m=$view()['fotmob-1']??null;
    check420($m && !empty($m['provisional']) && $m['score']===[2,1] && count($m['story']['goals'])===3 && $m['story']['points'],'final without the main page');

    check420(gd_tick($cfg,$now,'sa.1',5,$bsd)['added']===['fotmob-1'],'details stored');
    $g=$view()['fotmob-1']['story'];
    check420($g['goals'][0]['how']==='corner' && $g['goals'][0]['body']==='head' && $g['goals'][0]['assist']==='Mane' && $g['goals'][1]['how']===null
        && $g['goals'][2]['kind']==='penalty' && $g['goals'][2]['assist']===null && count($g['shots'])===4 && count($g['goals'][0]['path'])===2,'goal kinds');
    check420(!glob("$dir/bsd-*.json") || count(glob("$dir/bsd-*.json"))<=1,'raw answers are not kept');

    // Any disagreement leaves the archive alone.
    $base=pp_read("$dir/matchday-view-sa.1.json")['visible']['matches'];$base=array_values(array_filter($base,fn($x)=>$x['id']==='fotmob-1'))[0];
    $doc=gd_convert($stats,$inc)+['at'=>1];
    $less=$doc;array_pop($less['goals']);check420(gd_merge($base,$less)===$base,'missing goal');
    $late=$doc;$late['goals'][0]['min']=40;check420(gd_merge($base,$late)===$base,'other minute');
    $kind=$doc;$kind['goals'][2]['kind']='open';check420(gd_merge($base,$kind)===$base,'other kind');
    $bare=$doc;$bare['shots']=[];$x=gd_merge($base,$bare);
    check420($x['story']['goals'][0]['assist']==='Mane' && !isset($x['story']['goals'][0]['how']) && $x['story']['shots']===[],'cup without a shot map');
    foreach ([$doc,$bare] as $d) { $x=gd_merge($base,$d);foreach ($base['story']['goals'] as $i=>$old) foreach ($old as $k=>$v) check420($x['story']['goals'][$i][$k]===$v,"$k unchanged"); }

    // Shot detail of the main source, used by super cups.
    $d=fm_shot_detail(['eventType'=>'Goal','situation'=>'FromCorner','shotType'=>'Header','goalCrossedY'=>34,'goalCrossedZ'=>1.22]);
    check420($d['type']==='goal' && $d['how']==='corner' && $d['body']==='head' && $d['gy']===.5 && $d['gz']===.5 && fm_shot_detail(['x'=>1])===[],'main source shot');
    foreach (DC_FEEDS as $id=>$_) check420(is_file(__DIR__.'/../'.dc_cups()[$id]['logo']),"$id logo");
    echo "V420 OK\n";
} finally {
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST) as $f) $f->isDir()?rmdir($f->getPathname()):unlink($f->getPathname());
    rmdir($dir);
}
