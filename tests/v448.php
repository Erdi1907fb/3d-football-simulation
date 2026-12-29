<?php
declare(strict_types=1);
// V448: Scottish Premiership on the shared league path: names, squads, engine, finals, learning.
require __DIR__.'/../server/lib.php';
foreach (glob(__DIR__.'/../server/*.php') as $file) require_once $file;
function check448($ok,$why){if(!$ok)throw new RuntimeException($why);}
$id='sco.1';$names=['Celtic','Rangers','Hearts','Hibernian','Aberdeen','Motherwell','Dundee','Dundee Utd','Falkirk','Kilmarnock','St Johnstone','St Mirren'];
$power=[];foreach ($names as $name) {
    $power[]=se_club($name,$id);check448(end($power)!==null,"$name known");
    check448(count(array_filter($names,fn($other)=>dc_same($name,$other)))===1,"$name is one club");
}
check448(count(array_unique($power))===12,'12 clubs');
check448(in_array($id,DC_LEAGUES,true) && isset(DC_FEEDS[$id],GD_LEAGUES[$id]) && in_array($id,fm_competitions(),true) && is_file(__DIR__.'/../'.dc_cups()[$id]['logo']),'routes and emblem');
foreach ([['Heart of Midlothian','Hearts'],['St. Mirren','St Mirren'],['Dundee United','Dundee Utd'],['Dundee FC','Dundee'],['St. Johnstone','St Johnstone']] as [$a,$b]) check448(dc_same($a,$b),"$a = $b");
foreach ([['Dundee FC','Dundee Utd'],['Dundee United','Dundee'],['St. Mirren','St. Johnstone']] as [$a,$b]) check448(!dc_same($a,$b),"$a != $b");

// Every club has a real squad with photos; the other studios' club list is untouched.
$own=pp_read(__DIR__.'/../assets/club-rosters-sco.json')['teams'];check448(count($own)===10,'ten squads (Celtic and Hearts are in the main file)');
foreach ($own as $espn=>$t) {
    check448(isset(pp_club_registry()['teams'][$espn]) && count($t['team']['players'])===11 && count($t['team']['bench'])>=9,"$espn squad");
    check448(is_file(__DIR__."/../assets/logos/sco/$espn.png"),"$espn crest");
    foreach ($t['team']['players'] as $p) check448(preg_match('/^portrait\.php\?id=fm-\d+$/D',$p['portrait']??''),$p['name'].' photo');
}
foreach (['250','256','262'] as $espn) check448(is_file(__DIR__."/../assets/logos/sco/$espn.png"),"$espn crest");

// iddaa spellings reach the right man of the club, never a namesake elsewhere.
$rangers=array_merge($own['257']['team']['players'],$own['257']['team']['bench']);
$row=fn($n,$j)=>['n'=>$n,'j'=>$j,'p'=>'Orta Saha','ps'=>'','x'=>50,'y'=>50];
$number=fn($name)=>array_values(array_filter($rangers,fn($p)=>$p['name']===$name))[0]['number'];
foreach ([['E.Fernandez','Emmanuel Fernandez'],['T.P.Chukwuani','Tochi Chukwuani'],['R.D.Naderi','Ryan Don Naderi']] as [$short,$full])
    check448(idl_player($row($short,$number($full)),$rangers,'rangers','CM',[],false)['name']===$full,"$short = $full");
check448(idl_player($row('E.Fernandez',99),[],'rangers','CB',[],false)['identitySource']==='iddaa-name-only','no namesake from another club');
check448(idl_near($row('X.Fernandez',$number('Emmanuel Fernandez')),$rangers)===null,'another initial is another man');

// A closed round is compared with the forecasts and teaches the engine.
$dir=sys_get_temp_dir().'/v448-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'players_public_budget'=>200,'timezone'=>'Europe/Istanbul'];
try {
    $now=new DateTimeImmutable('2026-12-28T12:00:00Z');
    $game=fn($n,$h,$a,$time,$score,$round)=>['id'=>$n,'round'=>$round,'home'=>['id'=>$n*10,'name'=>$h],'away'=>['id'=>$n*10+1,'name'=>$a],
        'pageUrl'=>"/matches/x-vs-y/a$n#$n",'status'=>['utcTime'=>$time,'finished'=>$score!==null,'reason'=>['short'=>$score?'FT':''],'scoreStr'=>$score]];
    $games=[$game(1,'Celtic','Motherwell','2026-12-26T15:00:00Z','1 - 1','20'),$game(2,'Dundee FC','St. Mirren','2026-12-26T15:00:00Z','3 - 2','20'),$game(3,'Rangers','Dundee FC','2026-12-30T19:45:00Z',null,'21')];
    $fetch=function($url)use($games){
        if (str_contains($url,'/leagues/64/fixtures/')) return '<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>['details'=>['id'=>64],'fixtures'=>['allMatches'=>$games]]]]).'</script>';
        throw new RuntimeException('detail blocked');
    };
    $forecast=fn($n,$h,$a,$x,$y)=>['id'=>str_repeat($n,24),'competitionId'=>$id,'season'=>'2026-27','kickoff'=>'2026-12-26T18:00:00+03:00','date'=>'2026-12-26','home'=>['name'=>$h],'away'=>['name'=>$a],
        'createdAt'=>'2026-12-25T10:00:00Z','mostLikelyScore'=>['home'=>$x,'away'=>$y],'expectedGoals'=>['home'=>1.7,'away'=>1.1],'probabilities'=>['home'=>.5,'draw'=>.25,'away'=>.25],'round'=>'',
        'quality'=>['inputs'=>['engine'=>['version'=>SE_VERSION,'source'=>'iddaa','clubs'=>[se_club($h,$id),se_club($a,$id)],'market'=>['home'=>1.7,'away'=>1.1],'power'=>['home'=>1.5,'away'=>1.2],'table'=>['home'=>1.6,'away'=>1.1]]]]];
    $all=[$forecast('a','Celtic','Motherwell',3,1),$forecast('b','Dundee','St Mirren',3,2)];
    pp_write("$dir/state.json",['predictions'=>array_column($all,null,'id'),'matches'=>[]]);
    $r=dc_review($cfg,$id,$now,$fetch,fn()=>['events'=>[]]);$round=pp_read("$dir/forecast-review-$id.json")['rounds']['week-20']??null;
    check448($r['status']==='checked' && $round && count($round['matches'])===2 && $round['summary'],'week closed');
    $hits=0;foreach ($round['matches'] as $m) $hits+=$m['prediction']['score']==$m['result']['score'];
    check448($hits===1 && fr_learning_phase($id,'week-20')==='league','forecasts compared with results');
} finally { foreach (glob("$dir/*") as $f) if (is_file($f)) unlink($f); @rmdir($dir); }
echo "V448 Scottish Premiership OK\n";
