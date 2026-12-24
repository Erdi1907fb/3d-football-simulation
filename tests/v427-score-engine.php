<?php
declare(strict_types=1);
// V427: score engine - market reading, club power, deterministic pick, one-time upgrade and learning.
require __DIR__.'/../server/lib.php';
function ok427($c,string $m):void{if(!$c){fwrite(STDERR,"FAIL: $m\n");exit(1);}}
$x=se_market(['home'=>1.2,'draw'=>7,'away'=>13],.72);$p=se_sides(se_grid($x['home'],$x['away']));$f=se_fair(['home'=>1.2,'draw'=>7,'away'=>13]);
ok427(abs(array_sum($f)-1)<1e-6&&abs($p['home']-$f['home'])<.01&&abs($p['over25']-.72)<.01,'rates reproduce the price');
ok427(se_market(['home'=>1.0,'draw'=>1,'away'=>1])===null,'invalid price refused');
$a=se_pick(2.2,.8);ok427($a===se_pick(2.2,.8)&&$a['score']['home']>$a['score']['away']&&$a['selection']['policy']===SE_POLICY,'favourite, always the same');
ok427(se_pick(.8,2.2)['score']['away']>se_pick(.8,2.2)['score']['home'],'away favourite');
$s=se_pick(1.15,1.15)['score'];ok427($s['home']===$s['away'],'level match is a draw');
foreach([['en.1','Hull City','Liverpool'],['tr.1','Galatasaray','Fenerbahçe'],['gr.1','Olympiakos','AEK'],['sa.1','Al Nassr','Al Hilal'],['ucl','Club Brugge','Bayern Münih']] as [$c,$h,$w])
    ok427(se_power('',['competitionId'=>$c,'home'=>['name'=>$h],'away'=>['name'=>$w]])!==null,"power $c $h-$w");
ok427(se_power('',['competitionId'=>'en.1','home'=>['name'=>'Nowhere'],'away'=>['name'=>'Arsenal']])===null,'unknown club is not guessed');
ok427(se_club('Inter Escaldes','uecl')===null,'Inter Escaldes is not Inter');
$dir=sys_get_temp_dir().'/v427-'.getmypid();mkdir($dir);
$now=new DateTimeImmutable('2026-12-24T09:00:00Z');$cfg=['storage_dir'=>$dir,'timezone'=>'Europe/Istanbul','analysis_enabled'=>false,'analysis_network_enabled'=>false,'analysis_source'=>'iddaa'];
$m=['id'=>str_repeat('a',24),'date'=>'2026-12-26','kickoff'=>'2026-12-26T17:30:00+00:00','competition'=>'Premier League','competitionId'=>'en.1','season'=>'2026-27','round'=>'17','home'=>['id'=>'h','name'=>'Hull City'],'away'=>['id'=>'w','name'=>'Liverpool'],'result'=>null,'source'=>['name'=>'ESPN'],'neutral'=>false];
$old=$m+['seed'=>77,'expectedGoals'=>['home'=>1.6,'away'=>1.2],'publishedScore'=>['home'=>3,'away'=>1],'officialLocked'=>true,'quality'=>['modelVersion'=>'pp-iddaa-insight-1','inputs'=>[]],'createdAt'=>'2026-12-19T00:00:00+03:00',
 'inputSnapshot'=>['marketOdds'=>['home'=>6.5,'draw'=>4.8,'away'=>1.42]],'iddaaInsight'=>['model'=>['lambda'=>['home'=>1.0,'away'=>1.9]],'market'=>['probabilities'=>['1x2'=>['home'=>.14,'draw'=>.2,'away'=>.66],'over25'=>.6]]]];
ok427(se_upgrade_due($old,$m,$now)&&!se_upgrade_due(['result'=>['home'=>1,'away'=>0]]+$old,$m,$now)&&!se_upgrade_due($old,$m,new DateTimeImmutable($m['kickoff'])),'only upcoming forecasts');
$days=[];$new=se_upgrade($old,$m,[],$now,$cfg,fn()=>throw new RuntimeException('offline'),$days);
ok427($new['publishedScore']['away']>$new['publishedScore']['home']&&$new['previousPublishedScore']===['home'=>3,'away'=>1]&&$new['officialLocked']&&$new['createdAt']===$old['createdAt'],'offline upgrade uses the stored price and stays locked');
ok427(!se_upgrade_due($new,$m,$now)&&$new['quality']['inputs']['engine']['weights']===SE_WEIGHTS,'once only');
$soft=['officialLocked'=>false]+$new;$again=fr_refresh_current($soft,$m,$dir,$now);
ok427($again['publishedScore']===$new['publishedScore']&&fr_refresh_current($again,$m,$dir,$now)===$again,'refresh keeps the rule and is idempotent');
// iddaa opens later: a priceless forecast is settled once; a rendered or priced one is not touched.
$bare=$old;unset($bare['inputSnapshot'],$bare['iddaaInsight']);$off=fn()=>throw new RuntimeException('offline');
$espn=$m+['marketSnapshot'=>['provider'=>'DraftKings','capturedAt'=>'2026-12-20T10:00:00Z','odds'=>['home'=>6.5,'draw'=>4.8,'away'=>1.42]]];
$q=se_upgrade($bare,$espn,[],$now,$cfg,$off,$days);$e=$q['quality']['inputs']['engine'];
ok427($e['source']==='DraftKings'&&$e['table']===null&&$q['publishedScore']['away']>$q['publishedScore']['home'],'ESPN price until iddaa opens; empty table has no say');
ok427(!se_price_due($q,$espn,$now)&&se_price_due($q,$espn,$now->modify('+61 minutes'))&&!se_price_due($q,$espn,new DateTimeImmutable($m['kickoff'])),'iddaa is looked up hourly before kick-off');
$w=se_upgrade($q,$espn,[],$now->modify('+61 minutes'),$cfg,$off,$days);ok427($w['publishedScore']===$q['publishedScore']&&!isset($w['revisionReason2'])&&$w['revision']===$q['revision'],'nothing changes while iddaa is silent');
ok427(!se_price_due($new,$m,$now->modify('+3 hours')),'iddaa-priced forecast is final');
// Learning: prices keep saying Hull is stronger than the table; 240 priced rounds where the table model is noise.
$rows=[];mt_srand(4);
for($i=0;$i<240;$i++){$mk=['home'=>.8+($i%7)*.25,'away'=>2.2-($i%7)*.22];$d=fn($l)=>(function()use($l){$k=0;$q=exp(-$l);$z=mt_rand()/mt_getrandmax();$c=$q;while($z>$c&&$k<9){$k++;$q*=$l/$k;$c+=$q;}return $k;})();
 $rows[]=['kickoff'=>1780000000+$i*86400,'home'=>'Hull City','away'=>'Liverpool','prediction'=>['id'=>"x$i",'at'=>1,'base'=>$mk,'engine'=>['market'=>$mk,'power'=>['home'=>.8,'away'=>2.4],'table'=>['home'=>1.3,'away'=>1.3],'clubs'=>['Hull City','Liverpool FC']]],'result'=>['score'=>['home'=>$d($mk['home']),'away'=>$d($mk['away'])]]];}
pp_write("$dir/forecast-review-en.1.json",['rounds'=>['week-1'=>['round'=>'week-1','completedAfter'=>1,'evaluatedAt'=>'2026-12-01','matches'=>$rows]]]);
$later=new DateTimeImmutable('2027-12-01T00:00:00Z');$before=se_power($dir,$m)['home'];
ok427(se_learn($dir,$later)&&!se_learn($dir,$later),'learns once per closed evidence');
$st=se_state($dir);ok427(se_power($dir,$m)['home']>$before&&abs(array_sum($st['weights'])-1)<1e-6&&$st['learning']['priced']===240&&$st['side']>=.2&&$st['side']<=.4,'club strength follows results of the price');
foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST) as $f)$f->isDir()?rmdir((string)$f):unlink((string)$f);rmdir($dir);
echo "V427 score engine OK\n";
