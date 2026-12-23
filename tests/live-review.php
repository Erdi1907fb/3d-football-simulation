<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
require __DIR__.'/../server/live-review.php';
function lr_test(bool $ok,string $reason):void {if (!$ok) throw new RuntimeException($reason);}
function lr_event(string $home,string $away,string $kick,int $round,?string $score):array {
    return ['round'=>$round,'home'=>['name'=>$home],'away'=>['name'=>$away],
        'status'=>['utcTime'=>$kick,'finished'=>$score!==null,'reason'=>['short'=>$score!==null?'FT':''],
            'scoreStr'=>$score]];
}
function lr_archive(string $comp, int $week,string $date):array {
    $stamp=strtotime($date);
    return ['rounds'=>['week-'.$week=>['round'=>'week-'.$week,'season'=>'2026-27','completedAfter'=>$stamp,'evaluatedAt'=>$stamp,
        'competition'=>$comp,'matches'=>[['home'=>'Prior home','away'=>'Prior away','kickoff'=>$stamp-7200,
            'prediction'=>null,'result'=>['score'=>['home'=>1,'away'=>0]]]]]]];
}
$cfg=pp_config();
$night=new DateTimeImmutable('2026-12-12T00:05:00+03:00');
$dayCalls=[];
foreach ([
    ['es.1',15,16,'Elche','Sevilla','2026-12-11T20:00:00Z',[0,0]],
    ['de.1',11,13,'Hamburger SV','Schalke 04','2026-12-11T19:30:00Z',[1,3]],
] as [$comp,$prior,$week,$home,$away,$kick,$score]) {
    $closed=lr_archive($comp,$prior,'2026-12-08T00:00:00Z');
    $event=lr_event($home,$away,$kick,$week,implode(' - ',$score));
    $before=json_encode($closed,JSON_THROW_ON_ERROR);
    $answer=lr_latest($cfg,$comp,$closed,$night,function ($day) use (&$dayCalls,$home,$away,$kick,$score) {
        $dayCalls[]=$day;
        return ['events'=>[100=>['h'=>$home,'a'=>$away,'d'=>strtotime($kick),'s'=>6,
            'home'=>['g'=>$score[0]],'away'=>['g'=>$score[1]]]]];
    },fn()=>[$event]);
    lr_test(($answer['round']??'')==='week-'.$week,'Wrong round '.$comp);
    lr_test($answer['inProgress']&&count($answer['results'])===1,'Unexpected open round rows '.$comp);
    lr_test($answer['results'][0]['actual']===['home'=>$score[0],'away'=>$score[1]],'Wrong result '.$comp);
    lr_test($answer['results'][0]['kickoff']===strtotime($kick),'Revised kickoff must be used '.$comp);
    lr_test(json_encode($closed,JSON_THROW_ON_ERROR)===$before,'Display modified training history');
}
lr_test(in_array('2026-12-11',$dayCalls,true),'Iddaa was not queried for corrected day');

$kick='2026-12-12T15:00:00Z';
$prem=lr_event('Liverpool','Leeds United',$kick,15,null);
$closed=lr_archive('en.1',14,'2026-12-07T00:00:00Z');
$noResults=fn()=>['events'=>[]];
$before=lr_latest($cfg,'en.1',$closed,new DateTimeImmutable('2026-12-12T14:59:00Z'),$noResults,fn()=>[$prem]);
$after=lr_latest($cfg,'en.1',$closed,new DateTimeImmutable('2026-12-12T15:01:00Z'),$noResults,fn()=>[$prem]);
lr_test(($before['round']??null)==='week-14','Premier League opened before kickoff');
lr_test(($after['round']??null)==='week-15' && $after['results'][0]['actual']===null,'Premier League did not open pending at kickoff');
echo "live-review: corrected fixture dates and first-kickoff handover OK\n";
