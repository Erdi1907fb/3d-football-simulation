<?php
declare(strict_types=1);
require __DIR__.'/../server/lib.php';
function check380($ok,$what){if(!$ok)throw new RuntimeException($what);}
$cfg=pp_config();
$cfg['storage_dir']=sys_get_temp_dir().'/cup380-'.bin2hex(random_bytes(6));
mkdir($cfg['storage_dir']);
try{
    $now=new DateTimeImmutable('2026-12-30T10:00:00+03:00');
    $meta=$events=[];$i=0;
    foreach(dc_cups() as $key=>$cup){
        foreach([$cup['tr'],$cup['en'],...$cup['aliases']] as $alias)check380(dc_key($alias)===$key,$alias);
        check380(getimagesize(__DIR__.'/../'.$cup['logo'])[2]===IMAGETYPE_PNG,$key);
        $meta[]=['i'=>++$i,'n'=>$cup['tr'],'si'=>'1'];
        $events[]=['i'=>$i,'ci'=>$i,'sid'=>1,'d'=>$now->getTimestamp()+86400,'hn'=>'Home','an'=>'Away','m'=>[1]];
    }
    $fetch=fn($url)=>str_contains($url,'events?')?['events'=>$events]:(str_ends_with($url,'competitions')?$meta:[]);
    $rows=dc_schedule($cfg,$now,$fetch);
    check380(count(array_unique(array_column($rows,'competitionId')))===16,'16 competitions');
    $semi=array_filter($rows,fn($m)=>$m['source']['name']==='TFF');
    check380(count($semi)===2,'TFF draw');
    foreach($semi as $m){
        check380($m['neutral']&&fr_video_tie($m,[],$cfg,$now)['decider']==='extra-time','TFF rule');
        check380((new DateTimeImmutable($m['kickoff']))->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('H:i')==='20:30','TFF time');
    }
    $dir=dc_dir($cfg);
    $url='https://smart-images.iddaa.com/soccer-team-logo/test.png';
    check380(!dc_url($url.'?file=')&&!dc_url(str_replace('iddaa.com','example.com',$url)),'allow list');
    check380(!dc_save($dir,$url,fn()=>'no'),'bad bytes');
    $calls=0;
    $get=function()use(&$calls){$calls++;return file_get_contents(__DIR__.'/../assets/competitions/es.cup.png');};
    dc_logos($cfg,[1=>['home'=>['name'=>'Home','logo'=>$url],'league'=>['name'=>'Cup']]]);
    check380(dc_warm($cfg,$now,$fetch,$get)['saved']===1,'warm');
    check380(dc_save($dir,$url,$get)&&$calls===1,'reuse');
    echo "16 competitions, TFF semifinals and PNG cache OK\n";
}finally{
    foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($cfg['storage_dir'],FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST)as $file)
        $file->isDir()?rmdir($file->getPathname()):unlink($file->getPathname());
    rmdir($cfg['storage_dir']);
}
