<?php
declare(strict_types=1);
require __DIR__.'/server/lib.php';
require_once __DIR__.'/server/basketball.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD']??'GET')!=='GET') {http_response_code(405);header('Allow: GET');exit;}
try {
    $cfg=pp_config();
    $now=new DateTimeImmutable('now',new DateTimeZone('Europe/Istanbul'));
    if(isset($_GET['reviews'])){
        $year=(int)$now->format('Y')-(int)($now->format('n')<7);
        $reviews=[];
        foreach(BB_LEAGUES as $lg)$reviews[$lg]=pp_read($cfg['storage_dir']."/bb-review-$year-$lg.json")['latest']??null;
        echo json_encode(['reviews'=>$reviews],JSON_THROW_ON_ERROR);exit;
    }
    $day=$_GET['date']??null;
    if ($day!==null && !is_string($day)) throw new InvalidArgumentException('DATE');
    echo json_encode(bb_window($cfg,$now,$day),JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
} catch(InvalidArgumentException $e) {http_response_code(400);echo '{"error":"invalid_date"}';}
catch(Throwable $e) {error_log($e->getMessage());http_response_code(503);echo '{"error":"basketball_data_unavailable"}';}
