<?php
declare(strict_types=1);
require __DIR__.'/server/lib.php';
$dir=dc_dir(pp_config());
header('X-Content-Type-Options: nosniff');
$index=pp_read($dir.'/index.json');
if(isset($_GET['id'])){
    $hash=$_GET['id'];
    if(!is_string($hash)||!preg_match('/^[0-9a-f]{64}$/D',$hash)||!isset($index[$hash])){http_response_code(404);exit;}
    $file=$dir.'/'.$hash.'.png';
    if(!is_file($file)){http_response_code(404);exit;}
    header('Content-Type: image/png');
    header('Cache-Control: public, max-age=86400');
    if(isset($_GET['download']))header("Content-Disposition: attachment; filename*=UTF-8''".rawurlencode($index[$hash]['name'].'.png'));
    readfile($file);exit;
}
if(isset($_GET['team'])){
    require_once __DIR__.'/server/finished-matches.php';
    $file=is_string($_GET['team'])?fm_team_logo(pp_config(),$_GET['team']):null;
    if(!$file){http_response_code(404);exit;}
    header('Content-Type: image/png');
    header('Cache-Control: public, max-age=86400');
    readfile($file);exit;
}
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
foreach($index as $hash=>&$entry)$entry['ready']=is_file($dir.'/'.$hash.'.png');
unset($entry);
echo json_encode($index,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
