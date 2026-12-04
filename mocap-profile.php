<?php
declare(strict_types=1);
/* Opt-in motion profile for the owner's browser. The data stays outside public_html. */
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
$dir=dirname(__DIR__).'/.next90-private-motion';
$file=$dir.'/profile.json';
$raw=!is_link($dir)&&!is_link($file)&&is_file($file)?file_get_contents($file):false;
$row=is_string($raw)?json_decode($raw,true):null;
$secret=$row['sessionKey']??null;
if(!is_string($secret)||!is_string($row['installHash']??null)||!is_array($row['profile']??null)){http_response_code(404);exit;}
$token=explode('.',(string)($_COOKIE['next90_motion_auth']??''),2);
$expires=(int)$token[0];
$valid=$expires>time()&&$expires<=time()+86400&&isset($token[1])&&hash_equals(hash_hmac('sha256',(string)$expires,$secret),$token[1]);
if(isset($_GET['profile'])){
 header('Content-Type: application/json; charset=utf-8');
 if(!$valid){http_response_code(403);echo '{}';exit;}
 echo json_encode($row['profile'],JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);exit;
}
$error=false;
if(($_SERVER['REQUEST_METHOD']??'GET')==='POST'){
 if(($_SERVER['HTTP_SEC_FETCH_SITE']??'')==='cross-site'){http_response_code(403);exit;}
 if(hash_equals($row['installHash'],hash('sha256',(string)($_POST['key']??'')))){
  $expiry=time()+86400;
  $options=['expires'=>$expiry,'path'=>'/','secure'=>true,'samesite'=>'Strict'];
  setcookie('next90_motion_auth',$expiry.'.'.hash_hmac('sha256',(string)$expiry,$secret),$options+['httponly'=>true]);
  setcookie('next90_motion_enabled','1',$options);
  header('Location: index.html',true,303);exit;
 }
 http_response_code(403);$error=true;
}
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Next90Sim · Özel hareket profili</title>
<style>body{font:16px system-ui;background:#141e2b;color:white;max-width:30rem;margin:5rem auto;padding:1rem}label,input,button{display:block}input,button{padding:.7rem;margin:.7rem 0}button{cursor:pointer}</style>
<h1>Özel hareket profili</h1>
<?php if($valid): ?><p>Bu tarayıcıda etkin.</p><a href="index.html">Maç merkezine dön</a><?php else: ?>
<p>LaFAN1’i bu tarayıcıda etkinleştirmek için kurulum kodunu gir.</p>
<?php if($error): ?><p>Kod doğrulanamadı.</p><?php endif; ?>
<form method="post"><label>Kurulum kodu <input type="password" name="key" required autocomplete="current-password"></label><button>Profili etkinleştir</button></form>
<?php endif; ?>
