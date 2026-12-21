<?php
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/bulletin.php';
$c=pp_config();
$pt=pp_read(__DIR__.'/../assets/pt-window.json');
$now=new DateTimeImmutable($pt['generatedAt']);
$state=pp_big_seed_apply([],$now);
$ids=array_column(s3_bulletin($state,$c,$now)['matches'],'id');
foreach($pt['matches'] as $row){
 if(!in_array($row['id'],$ids,true))throw new Exception('Missing Portugal fixture '.$row['id']);
}
if(!idl_team_same('SL Benfica','Benfica')||idl_team_same('Benfica','Porto'))throw new Exception('Alias');
echo "Portugal bulletin OK\n";
