<?php
declare(strict_types=1);

function dc_cups(): array {
    static $data;
    return $data ??= pp_read(__DIR__.'/../assets/domestic-cups.json');
}
function dc_key(string $name): ?string {
    static $names;
    if (!$names) foreach(dc_cups() as $key=>$cup)
        foreach(array_merge([$cup['tr'],$cup['en']],$cup['aliases']) as $label) $names[idl_fold($label)]=$key;
    return $names[idl_fold(trim($name))]??null;
}
// Release window verified against the iddaa bulletin and the tournament calendars.
function dc_verified_round(array $fixture):array {
    static $events=null;
    $events??=pp_read(__DIR__.'/../assets/fixtures-v417.json')['events']??[];
    $row=$events[$fixture['source']['eventId']??0]??null;
    if ($row && $row['competition']===$fixture['competitionId'] && $row['home']===$fixture['home']['name']
        && $row['away']===$fixture['away']['name'] && strtotime($row['kickoff'])===strtotime($fixture['kickoff']))
        $fixture['round']=$row['round'];
    return $fixture;
}
function dc_schedule(array $cfg, DateTimeImmutable $now, ?callable $fetcher=null): array {
    $path='events?st=1&type=0&version=0';
    $list=idd_get_many([$path],$cfg,$now,300,'idd_compact',$fetcher)[$path]??null;
    [$meta]=idd_meta($cfg,$now,$fetcher);
    if (!$list || $list['stale'] || !$meta) throw new RuntimeException('Cup bulletin unavailable');
    $rows=[];
    $tz=new DateTimeZone('Europe/Istanbul');
    // Published TFF draw. Provider dates take precedence. Never guess the finalists.
    $draw=['2027-01-04'=>['Galatasaray','Konyaspor'],'2027-01-05'=>['Trabzonspor','Fenerbahçe']];
    foreach ($list['data'] as $m) {
        $name=$meta[$m['ci']]['n']??'';
        $key=fr_competition($name)==='gr.1'?'gr.1':dc_key($name);
        if (!$key || !$m['nm'] || !$m['i'] || !$m['hn'] || !$m['an'] || $m['d']<=$now->getTimestamp()) continue;
        $dt=$now->setTimestamp($m['d'])->setTimezone($tz);
        $yr=(int)$dt->format('Y')-((int)$dt->format('n')<7?1:0);
        $row=['date'=>$dt->format('Y-m-d'),'time'=>$dt->format('H:i'),'team1'=>$m['hn'],'team2'=>$m['an'],'round'=>''];
        $fixture=pp_normalize(['matches'=>[$row]],$key,$yr.'-'.substr((string)($yr+1),2),
            ['name'=>$key==='gr.1'?'Yunanistan Süper Ligi':dc_cups()[$key]['tr'],'timezone'=>'Europe/Istanbul'],'https://www.iddaa.com/')[0];
        $fixture['id']=pp_match_id($key,$fixture['season'],$m['hn'],$m['an'],'idd-'.$m['i']);
        if($key==='sa.super')$fixture['neutral']=true;
        if($key==='tr.super'){
            $fixture['neutral']=true;
            foreach($draw as $date=>[$home,$away]){
                if(abs(strtotime($date)-strtotime($fixture['date']))>7*86400 || $fixture['date']==='2027-01-09')continue;
                if(str_contains(idl_fold($m['hn']),idl_fold($home))&&str_contains(idl_fold($m['an']),idl_fold($away))){
                    $fixture['round']='semi-final';
                    $fixture['id']=pp_match_id($key,$fixture['season'],$home,$away,'semi-final');
                    unset($draw[$date]);
                }
            }
            if($fixture['date']==='2027-01-09')$fixture['round']='final';
        }
        foreach(['home','away'] as $side){
            $entry=idl_club_entry($fixture[$side],'',substr($key,0,2).'.1');
            if($entry)$fixture[$side]['espnId']=$entry['espnId'];
        }
        $fixture['source']['name']='iddaa';
        $fixture['source']['eventId']=$m['i'];
        $rows[$m['i']]=dc_verified_round($fixture);
    }
    foreach($draw as $date=>[$home,$away]){
        $kick=new DateTimeImmutable($date.' 20:30',$tz);
        if($kick<=$now||$kick->format('Y-m-d')>$now->setTimezone($tz)->modify('+7 days')->format('Y-m-d'))continue;
        $row=['date'=>$date,'time'=>'20:30','team1'=>$home,'team2'=>$away,'round'=>'semi-final','neutral'=>true];
        $f=pp_normalize(['matches'=>[$row]],'tr.super','2026-27',['name'=>dc_cups()['tr.super']['tr'],'timezone'=>'Europe/Istanbul'],
            'https://www.tff.org/default.aspx?pageID=267&ftxtID=52116')[0];
        $f['source']['name']='TFF';
        foreach(['home','away'] as $side)if($entry=idl_club_entry($f[$side],'','tr.1'))$f[$side]['espnId']=$entry['espnId'];
        $rows[]=$f;
    }
    return array_values($rows);
}
function dc_dir(array $cfg): string {
    $dir=$cfg['storage_dir'].'/crest-library';
    if(!is_dir($dir)&&!@mkdir($dir,0750,true)&&!is_dir($dir))throw new RuntimeException('Logo directory unavailable');
    return $dir;
}
function dc_url(string $url): bool {
    return preg_match('~^https://smart-images\.iddaa\.com/soccer-(team|league)-logo/[a-z0-9_-]{1,100}\.png$~iD',$url)===1
        && !str_contains($url,'9c63a624-6677-483a-80b2-3e13d7b096ed');
}
function dc_index(array $cfg, array $items): void {
    if(!$items)return;
    $dir=dc_dir($cfg);
    $lock=fopen($dir.'/index.lock','c');
    if(!$lock||!flock($lock,LOCK_EX))return;
    try{
        $data=pp_read($dir.'/index.json');$dirty=false;
        foreach($items as $item){
            $url=$item['url'];
            if(!dc_url($url)||!$item['name'])continue;
            $hash=hash('sha256',$url);
            $prior=$data[$hash]??[];
            $leagues=array_unique(array_merge($prior['leagues']??[],[$item['league']]));
            if($prior && $leagues===($prior['leagues']??[]) && !empty($prior['id']))continue;
            $data[$hash]=['name'=>$item['name'],'kind'=>$item['kind'],'id'=>$item['id']?:($prior['id']??null),
                'leagues'=>array_values($leagues),'event'=>$item['event'],'url'=>$url,'firstSeen'=>$prior['firstSeen']??gmdate('c')];
            $dirty=$dirty||$data[$hash]!==$prior;
        }
        if($dirty)pp_write($dir.'/index.json',$data);
    }finally{fclose($lock);}
}
function dc_logos(array $cfg,array $insights): void {
    $items=[];
    foreach($insights as $event=>$x){
        $league=(string)($x['league']['name']??'');
        foreach(['home','away','league'] as $side){
            $r=$x[$side]??[];
            $items[]=['kind'=>$side==='league'?'league':'team','name'=>$r['name']??'','id'=>$r['teamId']??null,
                'url'=>(string)($r['logo']??''),'league'=>$league,'event'=>(int)$event];
        }
    }
    dc_index($cfg,$items);
}
function dc_fetch_png(string $url): string {
    if(!dc_url($url))return '';
    if(function_exists('curl_init')){
        $ch=curl_init($url);$data='';
        curl_setopt_array($ch,[CURLOPT_TIMEOUT=>3,CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_WRITEFUNCTION=>static function($ch,$chunk)use(&$data){
                if(strlen($data)+strlen($chunk)>524288)return 0;
                $data.=$chunk;return strlen($chunk);
            }]);
        return curl_exec($ch)&&curl_getinfo($ch,CURLINFO_HTTP_CODE)===200?$data:'';
    }
    $ctx=stream_context_create(['http'=>['timeout'=>3,'follow_location'=>0,'ignore_errors'=>false]]);
    return (string)@file_get_contents($url,false,$ctx,0,524289);
}
function dc_save(string $dir,string $url,?callable $get=null): bool {
    if(!dc_url($url))return false;
    $dest=$dir.'/'.hash('sha256',$url).'.png';
    if(is_file($dest))return true;
    $bytes=($get??'dc_fetch_png')($url);
    if(!$bytes||strlen($bytes)>524288||!str_ends_with($bytes,hex2bin('0000000049454e44ae426082')))return false;
    if(hash('sha256',$bytes)==='76fc008bf73ba5ab7b19be538be26f27f9039aadfebd19e62cb1bc1791278ade')return false;
    $size=@getimagesizefromstring($bytes);
    if(!$size||$size[2]!==IMAGETYPE_PNG||min($size[0],$size[1])<16||max($size[0],$size[1])>2048)return false;
    $tmp=tempnam($dir,'crest-');
    if(!$tmp)return false;
    try{return file_put_contents($tmp,$bytes)===strlen($bytes)&&rename($tmp,$dest);}
    finally{if(is_file($tmp))unlink($tmp);}
}
// The browser can only request known hashes. Cron also warms unused fixtures in small batches.
function dc_warm(array $cfg,DateTimeImmutable $now,?callable $fetcher=null,?callable $get=null): array {
    $dir=dc_dir($cfg);
    $lock=fopen($dir.'/worker.lock','c');
    if(!$lock||!flock($lock,LOCK_EX|LOCK_NB))return ['busy'=>true];
    try{
        $state=pp_read($dir.'/cursor.json');$seen=$state['seen']??[];$ts=$now->getTimestamp();
        $seen=array_filter($seen,fn($t)=>$t>$ts);
        $path='events?st=1&type=0&version=0';
        $events=idd_get_many([$path],$cfg,$now,300,'idd_compact',$fetcher)[$path]['data']??[];
        [$meta]=idd_meta($cfg,$now,$fetcher);
        usort($events,fn($a,$b)=>$a['d']<=>$b['d']);
        $paths=[];$batch=[];
        foreach($events as $e){
            $id=$e['i'];
            if(!$id||!$e['nm']||$e['d']<=$ts||$e['d']>$ts+8*86400||isset($seen[$id]))continue;
            $q=iq_paths($id);$paths[]=$q['recentHome'];$paths[]=$q['card'];$batch[$id]=$e;
            if(count($batch)>=5)break;
        }
        $docs=$paths?idd_get_many($paths,$cfg,$now,21600,'iq_compact',$fetcher):[];
        $insights=[];
        foreach($batch as $id=>$e){
            $q=iq_paths($id);$r=$docs[$q['recentHome']]['data']??[];$card=$docs[$q['card']]['data']??[];
            foreach(['home'=>'shi','away'=>'sai'] as $s=>$k)
                $insights[$id][$s]=['name'=>$r[$s]??'','logo'=>$r['logos'][$s]??'','teamId'=>$card[$k]??null];
            $insights[$id]['league']=['name'=>$meta[$e['ci']]['n']??$card['league']??'','logo'=>$card['logo']??''];
            $seen[$id]=!empty($r['logos']['home'])&&!empty($r['logos']['away'])?$e['d']:$ts+21600;
        }
        dc_logos($cfg,$insights);
        $retry=array_filter($state['retry']??[],fn($t)=>$t>$ts);
        $tries=$saved=0;$start=microtime(true);
        foreach(pp_read($dir.'/index.json') as $hash=>$entry){
            if(isset($retry[$hash])||is_file($dir.'/'.$hash.'.png'))continue;
            if(dc_save($dir,$entry['url'],$get))$saved++;else $retry[$hash]=$ts+3600;
            if(++$tries>=16||microtime(true)-$start>5)break;
        }
        pp_write($dir.'/cursor.json',compact('seen','retry'));
        return ['fixtures'=>count($batch),'saved'=>$saved];
    }finally{fclose($lock);}
}
