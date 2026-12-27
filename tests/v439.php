<?php
declare(strict_types=1);
// V439: the server side of the 11v11 match summary: one stored record per match, extra time, honest refusals.
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/match-summary.php';
function check439($ok,$why){if(!$ok)throw new RuntimeException($why);}
$raw=json_decode(file_get_contents(__DIR__.'/fixtures/match-summary-raw.json'),true);
$dir=sys_get_temp_dir().'/v439-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'_bsd_deadline'=>microtime(true)+60];$now=new DateTimeImmutable('2026-12-28T12:00:00Z');
$list=function(array $matches,string $comp='en.fa')use($dir){file_put_contents("$dir/matchday-view-$comp.json",json_encode(['visible'=>['competition'=>$comp,'round'=>'r2','start'=>1,'matches'=>$matches]]));};
$match=['id'=>'fotmob-6615122','home'=>'Crewe Alexandra','away'=>'Plymouth Argyle','kickoff'=>'2026-12-06T15:15:00+00:00','competition'=>'en.fa','score'=>[2,2],'verifiedAt'=>'2026-12-22T23:37:02+03:00',
    'story'=>['shots'=>[1],'goals'=>[],'events'=>[],'post'=>['extraTime'=>true,'shootout'=>[],'shootoutScore'=>[]]]];
$calls=0;$fetch=function(string $url)use($raw,&$calls){$calls++;foreach (['incidents','lineups','stats'] as $part) if (str_contains($url,"/$part/")) return $raw[$part];if (str_contains($url,'league_id=')) return $raw['events'];return [];};
try {
    $list([$match]);
    $doc=ms_match($cfg,'en.fa',$match['id'],$now,$fetch);
    check439(empty($doc['error']),'summary '.($doc['error']??''));
    check439($doc['score']===[3,2] && $doc['listed']===[2,2],'extra time decides the film score');
    check439(count($doc['lineups']['teams'][0]['players'])===11 && count($doc['lineups']['teams'][1]['players'])===11,'elevens');
    check439(count($doc['goals'])===5 && max(array_column($doc['goals'],'min'))===101,'goals');
    foreach ($doc['shots'] as $s) check439(count($s['at'])===2 && $s['at'][0]>=0 && $s['at'][0]<=100,'shot place');
    // Kept: the same match is not asked twice; a corrected result is read again.
    $before=$calls;check439(ms_match($cfg,'en.fa',$match['id'],$now,$fetch)===json_decode(json_encode($doc),true) && $calls===$before,'stored');
    // Without extra time the sources must agree on the score.
    $plain=$match;unset($plain['story']['post']);array_map('unlink',glob("$dir/match-summary-*"));$list([$plain]);
    check439(ms_match($cfg,'en.fa',$match['id'],$now,$fetch)===['error'=>'summary_preparing'],'disagreeing score is never shown');
    check439(ms_match($cfg,'en.fa','fotmob-1',$now,$fetch)===['error'=>'unknown_match'],'unknown match');
    check439(ms_match($cfg,'xx.9',$match['id'],$now,$fetch)===['error'=>'summary_unavailable'],'unknown competition');
    // No shot map: nothing is made up.
    $list([$match]);$empty=function(string $url)use($raw,$fetch){return str_contains($url,'/stats/')?['shotmap'=>[]]+$raw['stats']:$fetch($url);};
    check439(ms_match($cfg,'en.fa',$match['id'],$now,$empty)===['error'=>'summary_unavailable'],'no shots, no film');
    // The page is the 11v11 studio with its own scripts, without the forecast ones.
    ob_start();include __DIR__.'/../mac-ozeti.php';$html=ob_get_clean();
    check439(str_contains($html,'data-studio="summary"') && str_contains($html,'assets/match-summary-ui.js') && str_contains($html,'assets/club-name-match.js'),'page');
    check439(str_contains(file_get_contents(__DIR__.'/../api.php'),"'match-summary'"),'api route');
} finally {
    array_map('unlink',glob("$dir/*"));rmdir($dir);
}
echo "V439 match summary server OK\n";
