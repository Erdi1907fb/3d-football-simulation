<?php
declare(strict_types=1);
// V422: crests of archived clubs by FotMob number, whatever the spelling.
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
function check422($ok,$why){if(!$ok)throw new RuntimeException($why);}
$dir=sys_get_temp_dir().'/v422-'.bin2hex(random_bytes(5));mkdir($dir);$cfg=['storage_dir'=>$dir];
try {
    $png=file_get_contents(__DIR__.'/../assets/competitions/tr.cup.png');$calls=[];
    pp_write("$dir/matchday-view-sa.1.json",['visible'=>['competition'=>'sa.1','season'=>'2099-00','round'=>'week-1','complete'=>false,'start'=>9e9,
        'matches'=>[['id'=>'fotmob-1','home'=>'A','away'=>'B','kickoff'=>'2099-01-01T00:00:00Z','score'=>[1,0],'fotmobTeamIds'=>['home'=>874731,'away'=>'555'],'story'=>['goals'=>[]]]]]]);
    $get=function($url)use(&$calls,$png){$calls[]=$url;return $png;};
    $f=fm_team_logo($cfg,'874731',$get);
    check422($f && file_get_contents($f)===$png && $calls===['https://images.fotmob.com/image_resources/logo/teamlogo/874731.png'],'fetch');
    check422(fm_team_logo($cfg,'874731',$get)===$f && count($calls)===1,'kept on the site');
    foreach (['999999','../1','12a','','0','123456789'] as $bad) check422(fm_team_logo($cfg,$bad,$get)===null && count($calls)===1,"refused $bad");
    check422(fm_team_logo($cfg,'555',fn()=>'<html>')===null && fm_team_logo($cfg,'555',$get)===null && count($calls)===1,'bad file refused, retried later');
    check422(str_contains(file_get_contents(__DIR__.'/../assets/predict-ui.js'),"logos.php?team="),'studio uses it');
    echo "V422 OK\n";
} finally {
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST) as $f) $f->isDir()?rmdir($f->getPathname()):unlink($f->getPathname());
    rmdir($dir);
}
