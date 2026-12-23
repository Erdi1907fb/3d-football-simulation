<?php
declare(strict_types=1);
// V423: postponed and brought-forward league matches stay visible beside the current matchweek.
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check423($ok,$why){if(!$ok)throw new RuntimeException($why);}
$n=0;
$game=function(int $week,string $kick,string $home,string $away,?string $score)use(&$n){$n++;return ['id'=>$n,'round'=>(string)$week,'pageUrl'=>"/matches/x/y#$n",
    'home'=>['id'=>$n*2,'name'=>$home],'away'=>['id'=>$n*2+1,'name'=>$away],
    'status'=>['utcTime'=>$kick,'finished'=>$score!==null,'started'=>$score!==null,'cancelled'=>false]+($score!==null?['scoreStr'=>$score,'reason'=>['short'=>'FT']]:[])];};
$base=[
    $game(13,'2026-12-05T15:00:00Z','Volos','Kifisia','1 - 0'),$game(13,'2026-12-06T15:00:00Z','PAOK','Iraklis','2 - 0'),$game(13,'2026-12-06T18:00:00Z','Aris','Kalamata','1 - 1'),
    $game(15,'2026-12-19T15:00:00Z','Volos','Levadiakos','2 - 2'),$game(15,'2026-12-20T15:00:00Z','Olympiacos','Panetolikos','4 - 0'),$game(15,'2026-12-20T17:30:00Z','Aris','AEK Athens','0 - 0'),
    $game(16,'2027-01-09T15:00:00Z','Volos','Aris',null),$game(16,'2027-01-10T15:00:00Z','PAOK','Volos',null),
];
$late=$game(13,'2026-12-23T18:00:00Z','Olympiacos','AEK Athens','1 - 1');
$early=$game(20,'2026-12-22T18:00:00Z','Panathinaikos','OFI Crete','3 - 1');
$rest=[$game(20,'2027-02-06T15:00:00Z','Volos','PAOK',null),$game(20,'2027-02-07T15:00:00Z','Aris','Iraklis',null)];
$old=$game(12,'2026-12-16T17:00:00Z','Atromitos','AEK Athens','0 - 3');
$older=[$game(12,'2026-11-28T15:00:00Z','Volos','PAOK','0 - 1'),$game(12,'2026-11-29T15:00:00Z','Aris','Iraklis','0 - 1')];
$list=[...$base,$late,$early,...$rest,$old,...$older];
$now=new DateTimeImmutable('2026-12-23T20:30:00Z');
$id=fn($g)=>'fotmob-'.$g['id'];
foreach (['gr.1','sa.1','es.1','tr.1'] as $comp) {
    $g=fm_day_groups($list,$comp,$now)[0];
    check423($g['round']==='week-15' && count($g['games'])===5,"$comp keeps matchweek 15 with both moved matches");
    check423($g['rounds']==[$id($late)=>'week-13',$id($early)=>'week-20'],"$comp moved matches keep their own matchweek");
}
// Without the moved ones nothing changes, and the next matchweek takes over from its first result.
check423(!isset(fm_day_groups($base,'gr.1',$now)[0]['rounds']),'ordinary weeks');
$base[6]['status']=['finished'=>true,'scoreStr'=>'1 - 0','reason'=>['short'=>'FT']]+$base[6]['status'];
$g=fm_day_groups([...$base,$late],'gr.1',new DateTimeImmutable('2027-01-09T18:00:00Z'))[0];
check423($g['round']==='week-16' && count($g['games'])===1 && empty($g['rounds']),'rolls over');

$dir=sys_get_temp_dir().'/v423-'.bin2hex(random_bytes(5));mkdir($dir);$cfg=['storage_dir'=>$dir];
try {
    $fetch=function($url){throw new RuntimeException('offline');};
    for ($i=0;$i<2;$i++) fm_collect_days($cfg,'gr.1',$now,$fetch,$list,$fetch);
    $r=array_column(fm_archive_rounds($cfg),null,'competition')['gr.1'];$m=array_column($r['matches'],null,'id');
    check423($r['round']==='week-15' && $m[$id($late)]['round']==='week-13' && $m[$id($late)]['score']===[1,1] && !isset($m['fotmob-4']['round']),'archive');
} finally { foreach (glob("$dir/{,.}*",GLOB_BRACE) as $f) if (is_file($f)) unlink($f); rmdir($dir); }
echo "V423 OK\n";
