<?php
declare(strict_types=1);
// V438: Eredivisie and Belgian Pro League on the shared league path: names, fixtures, learning, finals and goal details.
require __DIR__.'/../server/lib.php';
foreach (glob(__DIR__.'/../server/*.php') as $file) require_once $file;
function check438($ok,$why){if(!$ok)throw new RuntimeException($why);}
$clubs=[
    'nl.1'=>['Ajax','AZ Alkmaar','PSV Eindhoven','Feyenoord','FC Twente','FC Utrecht','NEC Nijmegen','SC Heerenveen','FC Groningen','Go Ahead Eagles','Sparta Rotterdam','Fortuna Sittard','PEC Zwolle','Excelsior','Telstar','ADO Den Haag','Cambuur','Willem II'],
    'be.1'=>['Anderlecht','Royal Antwerp','Cercle Brugge','Club Brugge','Gent','Kortrijk','KV Mechelen','Westerlo','Lommel','OH Leuven','RAAL La Louvière','Genk','Sporting Charleroi','St.Truiden','Standard Liège','Union St.Gilloise','SK Beveren','Zulte Waregem'],
];
foreach ($clubs as $id=>$names) {
    $power=[];foreach ($names as $name) {
        $power[]=se_club($name,$id);check438(end($power)!==null && idl_guest_club($name)!==null,"$name known");
        check438(count(array_filter($names,fn($other)=>dc_same($name,$other)))===1,"$name is one club");
    }
    check438(count(array_unique($power))===18,"$id has 18 clubs");
    check438(in_array($id,DC_LEAGUES,true) && isset(DC_FEEDS[$id],GD_LEAGUES[$id]) && !in_array($id,FR_COMPETITIONS,true) && in_array($id,fm_competitions(),true),"$id routes");
    check438(is_file(__DIR__.'/../'.dc_cups()[$id]['logo']),"$id logo");
}
check438(dc_key('Hollanda Eredivisie')==='nl.1' && dc_key('Belçika Pro Lig')==='be.1' && !dc_key('Hollanda Eerste Divisie') && !dc_key('Belçika Challenger Pro Lig'),'iddaa names');
foreach ([['KAA Gent','Gent'],['Mechelen','KV Mechelen'],['St. Truidense','St.Truiden'],['Lommel SK','Lommel'],['Antwerp','Royal Antwerp'],['PSV','PSV Eindhoven'],['SC Cambuur','Cambuur']] as [$a,$b]) check438(dc_same($a,$b),"$a = $b");
foreach ([['Club Brugge','Cercle Brugge'],['Royal Antwerp','Royale Union SG'],['Ajax','Jong Ajax'],['Willem II','Willem II (K)']] as [$a,$b]) check438(!fm_same($a,$b),"$a != $b");

$dir=sys_get_temp_dir().'/v438-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'players_public_budget'=>200,'timezone'=>'Europe/Istanbul'];
try {
    $now=new DateTimeImmutable('2026-12-28T12:00:00Z');
    $game=fn($id,$h,$a,$time,$score,$round)=>['id'=>$id,'round'=>$round,'home'=>['id'=>$id*10,'name'=>$h],'away'=>['id'=>$id*10+1,'name'=>$a],
        'pageUrl'=>"/matches/x-vs-y/a$id#$id",'status'=>['utcTime'=>$time,'finished'=>$score!==null,'reason'=>['short'=>$score?'FT':''],'scoreStr'=>$score]];
    $feeds=[40=>[$game(1,'Anderlecht','St.Truiden','2026-12-27T12:30:00Z','3 - 1','16'),$game(2,'Genk','Lommel','2026-12-27T15:00:00Z','2 - 0','16'),$game(3,'Gent','Royal Antwerp','2027-01-17T15:00:00Z',null,'17')],
        57=>[$game(4,'PSV Eindhoven','PEC Zwolle','2026-12-27T13:30:00Z','1 - 0','17'),$game(5,'Ajax','Feyenoord','2027-01-10T13:30:00Z',null,'18')]];
    $fetch=function($url)use($feeds){
        foreach ($feeds as $id=>$games) if (str_contains($url,"/leagues/$id/fixtures/"))
            return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>['details'=>['id'=>$id],'fixtures'=>['allMatches'=>$games]]]]).'</script>';
        throw new RuntimeException('detail blocked');
    };
    $forecast=fn($n,$id,$h,$a,$kick,$x,$y)=>['id'=>str_repeat($n,24),'competitionId'=>$id,'season'=>'2026-27','kickoff'=>$kick,'date'=>'2026-12-27','home'=>['name'=>$h],'away'=>['name'=>$a],
        'createdAt'=>'2026-12-26T10:00:00Z','mostLikelyScore'=>['home'=>$x,'away'=>$y],'expectedGoals'=>['home'=>1.7,'away'=>1.1],'probabilities'=>['home'=>.5,'draw'=>.25,'away'=>.25],'round'=>'',
        'quality'=>['inputs'=>['engine'=>['version'=>SE_VERSION,'source'=>'iddaa','clubs'=>[se_club($h,$id),se_club($a,$id)],'market'=>['home'=>1.7,'away'=>1.1],'power'=>['home'=>1.5,'away'=>1.2],'table'=>['home'=>1.6,'away'=>1.1]]]]];
    $all=[$forecast('a','be.1','Anderlecht','St. Truidense','2026-12-27T15:30:00+03:00',2,1),$forecast('b','be.1','KRC Genk','Lommel SK','2026-12-27T18:00:00+03:00',2,0),$forecast('c','nl.1','PSV','PEC Zwolle','2026-12-27T16:30:00+03:00',2,0)];
    pp_write("$dir/state.json",['predictions'=>array_column($all,null,'id'),'matches'=>[]]);
    foreach (['be.1'=>['week-16',2,1],'nl.1'=>['week-17',1,0]] as $id=>[$week,$played,$exact]) {
        $r=dc_review($cfg,$id,$now,$fetch,fn()=>['events'=>[]]);
        $data=pp_read("$dir/forecast-review-$id.json");$round=$data['rounds'][$week]??null;
        check438($r['status']==='checked' && $round && count($round['matches'])===$played && $round['summary'],"$id week closed");
        $hits=0;foreach ($round['matches'] as $m) $hits+=$m['prediction']['score']==$m['result']['score'];
        check438($hits===$exact,"$id forecasts compared with results");
        check438(fr_learning_phase($id,$week)==='league' && fr_video_round(['round'=>'']+$all[$id==='be.1'?0:2],$dir)===$week,"$id league rules");
    }
    // The same results reach the engine's own lessons.
    $rows=se_rows($dir);check438(count($rows)===3,'engine reads the new reviews');
    se_learn($dir,$now);check438((pp_read("$dir/score-engine.json")['learning']['matches']??0)===3,'engine counts them as lessons');
    echo "V438 leagues OK\n";
} finally {
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST) as $f) $f->isDir()?rmdir($f->getPathname()):unlink($f->getPathname());
    rmdir($dir);
}
