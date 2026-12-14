<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
function expect381(bool $ok,string $label):void {if(!$ok)throw new RuntimeException($label);}
$dir=sys_get_temp_dir().'/test381-'.bin2hex(random_bytes(5));mkdir($dir);
try{
    $cfg=['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul'];
    $now=new DateTimeImmutable('2026-12-24T22:00:00Z');
    $events=[];$preds=[];
    foreach([['Fenerbahçe','Erzurumspor'],['Galatasaray','Konyaspor']] as $i=>[$h,$a]){
        $kick=$now->modify('-4 hours')->format('c');
        $events[]=['round'=>'5','id'=>$i+100,'home'=>['id'=>10+$i,'name'=>$h],'away'=>['id'=>20+$i,'name'=>$a],
            'status'=>['utcTime'=>$kick,'finished'=>!$i,'reason'=>['short'=>'FT'],'scoreStr'=>$i?'2 - 0':'0 - 1']];
        $preds[]=['id'=>str_repeat((string)$i,24),'kickoff'=>$kick,'season'=>'2026-27','competitionId'=>'tr.cup','date'=>'2026-12-24',
            'createdAt'=>'2026-12-21T12:00:00Z','home'=>['name'=>$h],'away'=>['name'=>$a],'seed'=>31,
            'publishedScore'=>['home'=>2,'away'=>0],'expectedGoals'=>['home'=>1.8,'away'=>.7],
            'probabilities'=>['home'=>.65,'draw'=>.25,'away'=>.1]];
    }
    $page=fn($d)=>'<script id="__NEXT_DATA__">'.json_encode(['props'=>['pageProps'=>$d]]).'</script>';
    $get=function()use(&$events,$page){return $page(['details'=>['id'=>151],'fixtures'=>['allMatches'=>$events]]);};
    pp_write("$dir/state.json",['predictions'=>$preds]);
    $file="$dir/forecast-review-tr.cup.json";
    $run=fn($t)=>dc_review($cfg,'tr.cup',$t,$get,fn()=>[]);
    $run($now);$open=pp_read($file);
    expect381(dc_latest($open)['inProgress']&&count($open['rounds'])===0,'first result');
    $future=array_replace($preds[0],['kickoff'=>'2027-01-01T18:00:00Z','competitionId'=>'tr.1','away'=>['name'=>'Trabzonspor']]);
    expect381(fr_refresh_current($future,$future,$dir,$now)===$future,'no early leakage');
    $events[1]['status']['finished']=true;$later=$now->modify('+10 minutes');$run($later);
    $data=pp_read($file);$round=$data['rounds']['round-5'];
    expect381(!$data['partial']&&count($round['teams'])===4&&$round['summary']['exactScores']===1&&$round['summary']['correctOutcomes']===1,'report');
    foreach(array_merge(FR_COMPETITIONS,array_keys(DC_FEEDS)) as $c){
        $future['competitionId']=$c;
        $new=fr_refresh_current($future,$future,$dir,$later);
        expect381($new['expectedGoals']['home']<$future['expectedGoals']['home']&&$new['expectedGoals']['home']>1.69,$c);
        expect381(fr_refresh_current($new,$future,$dir,$later)===$new,'idempotence');
    }
    expect381(fr_refresh_current($preds[0],$preds[0],$dir,$later)===$preds[0],'played fixture');
    $run($later);expect381(pp_read($file)===$data,'no duplicate');
    $events[0]['status']['reason']['short']='Pen';$events[0]['status']['scoreStr']='5 - 4';
    $events[0]['pageUrl']='/matches/team-a-vs-team-b/xyz#100';
    $detail=['general'=>['finished'=>true,'matchId'=>100,'homeTeam'=>['id'=>10],'awayTeam'=>['id'=>20]],
        'content'=>['matchFacts'=>['events'=>['events'=>[['type'=>'Half','time'=>90,'halfStrShort'=>'FT','homeScore'=>1,'awayScore'=>1]]]]]];
    $r=dc_final(dc_calendar('tr.cup',$events)[100],'tr.cup',$cfg,$later,fn()=>$page($detail));
    expect381($r['score']===['home'=>1,'away'=>1],'90 minutes only');
    $values=[];$names=[];
    for($i=1;$i<=20;$i++){$values[]=['id'=>$i,'name'=>'Player '.$i,'transferValue'=>1000000,'rating'=>7];$names[]=['name'=>'Player '.$i];}
    $squad=fn($v)=>dc_squad(['details'=>['id'=>7,'latestSeason'=>'2026/27'],'squad'=>['squad'=>[['members'=>$v]]]],7,2026,array_slice($names,0,11));
    $a=$squad($values);expect381($a['xiCount']===11&&$squad(array_slice($values,0,5))===null,'squad coverage');
    $b=$a;$b['teamId']=8;$b['xiKnownValue']*=100;
    pp_write("$dir/squad-values-".$future['id'].'.json',['kickoff'=>$future['kickoff'],'at'=>$later->getTimestamp(),'home'=>$a,'away'=>$b]);
    $factor=dc_value_factor($dir,$future,$later->getTimestamp());
    expect381($factor['log']<0&&abs($factor['log'])<=.018&&dc_value_factor($dir,$future,$now->getTimestamp())===null,'value bound and cutoff');
    // Each original league or UEFA tournament can independently adjust the next cup match.
    foreach(FR_COMPETITIONS as $from){
        $d=$dir.'/from-'.$from;mkdir($d);
        pp_write("$d/forecast-review-$from.json",['rounds'=>['week-1'=>array_replace($round,['round'=>'week-1'])]]);
        $future['competitionId']='tr.cup';
        $after=fr_refresh_current($future,$future,$d,$later);
        expect381(isset($after['forecastReview']['early']['clubSources'][$from])&&$after['expectedGoals']['home']<1.8,'reverse '.$from);
        $unrelated=$future;$unrelated['home']['name']='Antalyaspor';
        expect381(fr_refresh_current($unrelated,$unrelated,$d,$later)===$unrelated,'unrelated team');
        unlink("$d/forecast-review-$from.json");rmdir($d);
    }
    echo "V381 partial, closure, team reports, 22 target competitions, shootout, values OK\n";
}finally{foreach(glob("$dir/*") as $f)unlink($f);rmdir($dir);}
