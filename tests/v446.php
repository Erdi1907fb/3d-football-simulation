<?php
declare(strict_types=1);
// V446: kept summaries are turned the right way round, other forms of a name find the same player, portraits by the source's number.
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/match-summary.php';
require_once __DIR__.'/../server/iddaa-lineups.php';
require_once __DIR__.'/../server/bsd-provider.php';
function check446($ok,string $why):void{if(!$ok)throw new RuntimeException($why);}
$raw=json_decode(file_get_contents(__DIR__.'/fixtures/match-summary-raw.json'),true);
$dir=sys_get_temp_dir().'/v446-'.bin2hex(random_bytes(5));mkdir($dir);
$cfg=['storage_dir'=>$dir,'_bsd_deadline'=>microtime(true)+60];$now=new DateTimeImmutable('2026-12-28T12:00:00Z');
$match=['id'=>'fotmob-6615122','home'=>'Crewe Alexandra','away'=>'Plymouth Argyle','kickoff'=>'2026-12-06T15:15:00+00:00','competition'=>'en.fa','score'=>[2,2],'verifiedAt'=>'2026-12-22T23:37:02+03:00',
    'story'=>['shots'=>[1],'goals'=>[],'events'=>[],'post'=>['extraTime'=>true,'shootout'=>[],'shootoutScore'=>[]]]];
file_put_contents("$dir/matchday-view-en.fa.json",json_encode(['visible'=>['competition'=>'en.fa','round'=>'r2','start'=>1,'matches'=>[$match]]]));
$calls=0;$fetch=function(string $url)use($raw,&$calls){$calls++;foreach (['incidents','lineups','stats'] as $part) if (str_contains($url,"/$part/")) return $raw[$part];if (str_contains($url,'league_id=')) return $raw['events'];return [];};
try {
    $doc=ms_match($cfg,'en.fa',$match['id'],$now,$fetch);check446(($doc['version']??0)===2 && MATCH_SUMMARY_VERSION===2,'version');
    // The goal mouth is read from the attack's own left: blocked shots were stopped on the line from the shot to that point.
    $file=glob("$dir/match-summary-*.json")[0];$old=$doc;$old['version']=1;foreach ($old['shots'] as &$s) $s['end'][0]=round(100-$s['end'][0],1);unset($s);
    file_put_contents($file,json_encode($old));$before=$calls;$new=ms_match($cfg,'en.fa',$match['id'],$now,$fetch);
    check446($calls===$before,'an older record is turned without asking the source again');
    check446(array_column($new['shots'],'end')==array_column(json_decode(json_encode($doc),true)['shots'],'end'),'and ends up equal to a fresh one');
    check446(json_decode(file_get_contents($file),true)['version']===2 && ms_match($cfg,'en.fa',$match['id'],$now,$fetch)['shots']==$new['shots'],'only once');
    // Names in another form: same man, never a stranger.
    $pool=[['id'=>'1','name'=>'José Gayà','number'=>14,'dateOfBirth'=>'1995-05-25'],['id'=>'2','name'=>'Reinildo','number'=>17],['id'=>'3','name'=>'Joseph Gomez','number'=>2],['id'=>'4','name'=>'Djordje Petrović','number'=>1],['id'=>'5','name'=>'Marcos Alonso','number'=>9]];
    foreach (['José Luis Gayà'=>[14,'1'],'Reinildo Mandava'=>[17,'2'],'Joe Gomez'=>[2,'3'],'Đorđe Petrović'=>[1,'4']] as $name=>[$shirt,$id]) check446((string)(idl_match(['n'=>$name,'j'=>$shirt],$pool)['id']??'')===$id,$name);
    check446(idl_match(['n'=>'Xabi Alonso','j'=>14],$pool)===null,'another given name is another man');
    // One man listed twice counts once, and the row with birth date and photo speaks for him; two birth dates stay two men.
    $twice=[['id'=>'a','name'=>'Alexis Mac Allister','number'=>10],['id'=>'b','name'=>'Alexis Mac Allister','number'=>10,'dateOfBirth'=>'1998-12-24','portrait'=>'x']];
    check446((idl_match(['n'=>'Alexis Mac Allister','j'=>10],$twice)['id']??'')==='b','one man');$twice[0]['dateOfBirth']='2001-01-01';
    check446(idl_match(['n'=>'Alexis Mac Allister','j'=>10],$twice)===null,'two men');
    // Portraits: only a plain number, and a limit an hour.
    $source=file_get_contents(__DIR__.'/../portrait.php');check446(preg_match('~preg_match\(\'(/\^.+?\$/)\',\$id\)~',$source,$m)===1,'id rule');
    foreach (['bsd-328'=>1,'fm-12'=>1,'249299'=>1,'bsd-'=>0,'bsd-1/../2'=>0,'bsd-12345678'=>0,'../x'=>0] as $id=>$ok) check446(preg_match($m[1],(string)$id)===$ok,(string)$id);
    pp_write("$dir/bsd-portrait-rate.json",['hour'=>gmdate('YmdH'),'n'=>600]);$stopped=false;try{bsd_portrait(328,$cfg);}catch(RuntimeException $e){$stopped=str_contains($e->getMessage(),'limit');}check446($stopped,'hourly limit');
} finally {
    array_map('unlink',glob("$dir/*"));rmdir($dir);
}
echo "V446 summary records, names and portraits OK\n";
