<?php
require __DIR__.'/v414.php';
foreach ([
 'AHMET SİVRİ'=>'Ahmet Sivri','KADİRCAN BİLİKLİ'=>'Kadircan Bilikli','ALPEREN AYDIN'=>'Alperen Aydın',
 'BUĞRA AKÇAGÜN'=>'Buğra Akçagün','ERKAN SASA'=>'Erkan Sasa','ERDEM ERDOĞAN'=>'Erdem Erdoğan',
 'GIFT EMMANUEL ORBAN'=>'Gift Emmanuel Orban','YIRA COLLINS SOR'=>'Yira Collins Sor',
 "DIAA SABI'A"=>"Diaa Sabi'a","N'GOLO"=>"N'Golo",'MEHMET YEŞİL'=>'Mehmet Yeşil',
 'SAMED ALİ KAYA'=>'Samed Ali Kaya','A. SİVRİ'=>'A. Sivri','McDonald'=>'McDonald'
] as $raw=>$expected)check414(pp_tff_display_name($raw)===$expected,$expected);
$cached=pp_read($path);
$cached['official']['lineups']['teams'][1]['players'][10]['name']='GIFT EMMANUEL ORBAN';
$cached['official']['lineups']['teams'][1]['bench'][0]['shortName']='M. BOZAN';
pp_write($path,$cached);
$shown=s3_shared_replay($state,$id,$cfg,$now,fn()=>throw new Exception('must not refresh'));
check414($shown['lineups']['teams'][1]['players'][10]['name']==='Gift Emmanuel Orban','cached XI');
check414($shown['lineups']['teams'][1]['bench'][0]['shortName']==='M. Bozan','cached bench');
check414($r['sharedRevision']===$shown['sharedRevision'] && $shown['targetScore']===[0,4] && pp_read($path)===$cached,'display only');
$n=0;
foreach($seed as $sheet)foreach(array_merge($sheet['xi'],$sheet['bench']) as $row){
 $name=pp_tff_display_name($row[2]);
 check414(preg_match('/\p{Ll}/u',$name) && $name===pp_tff_display_name($name),$row[2]);$n++;
}
echo "V415 $n starters and substitutes checked\n";
