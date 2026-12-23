<?php
declare(strict_types=1);
require_once __DIR__.'/player-sources.php';
require_once __DIR__.'/lineup-freshness.php';
require_once __DIR__.'/misli-lineups.php';
require_once __DIR__.'/mackolik-lineups.php';
require_once __DIR__.'/nesine-sources.php';
require_once __DIR__.'/club-rosters.php';
require_once __DIR__.'/bsd-provider.php';
require_once __DIR__.'/sofascore-lineups.php';
require_once __DIR__.'/iddaa-lineups.php';
/* Additive player snapshots. Scores and previously published forecasts are never rewritten. */
function pp_preserve_team(?array $fresh,?array $old):?array {
 if(!$old)return $fresh;if(!$fresh||count($fresh['players']??[])!==11)return count($old['players']??[])===11?$old:$fresh;
 if(!empty($fresh['teamId'])&&!empty($old['teamId'])&&(string)$fresh['teamId']!==(string)$old['teamId'])return $fresh;
 $retained=[];if(empty($fresh['coach'])&&!empty($old['coach'])){$fresh['coach']=$old['coach'];$retained[]='coach';}
 if(empty($fresh['bench'])&&!empty($old['bench'])&&($fresh['source']['benchStatus']??'')!=='match-bench'){$starters=array_column($fresh['players'],'id');$fresh['bench']=array_values(array_filter($old['bench'],fn($p)=>!in_array($p['id'],$starters,true)));$retained[]='bench';}
 $prior=[];foreach(array_merge($old['players']??[],$old['bench']??[])as$p)$prior[(string)$p['id']]=$p;
 foreach(['players','bench']as$key)foreach($fresh[$key]??[]as$i=>$p){$oldPlayer=$prior[(string)$p['id']]??null;if(!$oldPlayer)continue;foreach(['physical','appearance','portrait','shirtName','dateOfBirth']as$field)if(empty($p[$field])&&!empty($oldPlayer[$field]))$fresh[$key][$i][$field]=$oldPlayer[$field];}
 if($retained)$fresh['source']['retainedFields']=['fields'=>$retained,'asOf'=>$old['source']['asOf']??null,'reason'=>'provider-field-unavailable'];return $fresh;
}
function pp_players_enabled(array $m):bool{return ($m['date']??'')>='2026-10-21';}
function pp_players_code(array $m):?string{return ['tr.1'=>'tur.1','en.1'=>'eng.1','de.1'=>'ger.1','it.1'=>'ita.1','es.1'=>'esp.1','pt.1'=>'por.1','fr.1'=>'fra.1','ucl'=>'uefa.champions','uel'=>'uefa.europa','uecl'=>'uefa.europa.conf','unl'=>'uefa.nations','intl'=>'fifa.friendly'][$m['competitionId']??'']??null;}
function pp_players_json(string $url,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array{
 static $requests=0,$started=null;$started=$started??microtime(true);$path=$cfg['storage_dir'].'/players-source-'.hash('sha256',$url).'.json';$cache=pp_read($path);$stamp=strtotime($cache['fetchedAt']??'');
 $ttl=strpos($url,'/summary?')!==false?90:(strpos($url,'/roster')!==false?900:1800);
 if($stamp&&$stamp<=$now->getTimestamp()&&$now->getTimestamp()-$stamp<$ttl)return $cache['document']+['_wosSource'=>['url'=>$url,'asOf'=>$cache['fetchedAt']]];
 if(isset($cfg['_lineup_deadline'])&&microtime(true)>$cfg['_lineup_deadline']-1)throw new RuntimeException('Lineup deadline');
 if(++$requests>($cfg['players_request_budget']??12)||microtime(true)-$started>($cfg['players_max_seconds']??35))throw new RuntimeException('Player source budget exhausted');
 $net=$cfg;$net['request_timeout_seconds']=min(isset($cfg['_lineup_deadline'])?max(1,(int)($cfg['_lineup_deadline']-microtime(true))):5,(int)($cfg['request_timeout_seconds']??5));$net['max_download_bytes']=2500000;$doc=$fetcher?$fetcher($url,$net):pp_fetch($url,$net);if(!is_array($doc))throw new RuntimeException('Invalid player source');
 pp_write($path,['fetchedAt'=>$now->format(DATE_ATOM),'document'=>$doc]);return $doc+['_wosSource'=>['url'=>$url,'asOf'=>$now->format(DATE_ATOM)]];
}
function pp_players_role(string $value):?string{
 return ['G'=>'GK','GK'=>'GK','CD'=>'CB','CD-L'=>'CB','CD-R'=>'CB','CB'=>'CB','LB'=>'LB','RB'=>'RB','LWB'=>'LWB','RWB'=>'RWB','DM'=>'DM','DM-L'=>'DM','DM-R'=>'DM','CM'=>'CM','CM-L'=>'CM','CM-R'=>'CM','AM'=>'AM','AM-L'=>'LW','AM-R'=>'RW','LM'=>'LM','RM'=>'RM','LF'=>'LW','RF'=>'RW','LW'=>'LW','RW'=>'RW','F'=>'ST','CF'=>'ST','CF-L'=>'ST','CF-R'=>'ST','ST'=>'ST','D'=>'DEF','M'=>'MID'][$value]??null;
}
function pp_players_coach($value):?array{
 if(!is_array($value))return null;if(isset($value['name'])||isset($value['displayName'])||isset($value['firstName']))$value=[$value];
 $active=array_values(array_filter($value,fn($c)=>is_array($c)&&(($c['isHeadCoach']??false)||($c['current']??false)||($c['active']??false))));
 // Some provider lists contain several historical managers; never pick the first.
 if(count($active)===1)$value=$active;if(count($value)!==1||!is_array($value[0]))return null;$c=$value[0];$name=trim((string)($c['displayName']??$c['name']??trim(($c['firstName']??'').' '.($c['lastName']??''))));
 return $name!==''&&strlen($name)<=160?['id'=>(string)($c['id']??''),'name'=>$name,'source'=>'ESPN']:null;
}
function pp_players_extras(array $doc,string $teamId,array $current=[]):array{
 $bench=[];$coach=null;foreach($doc['rosters']??[]as$r){if((string)($r['team']['id']??'')!==$teamId)continue;$coach=pp_players_coach($r['coach']??$r['coaches']??[]);$seen=[];foreach($r['roster']??[]as$p){if(($p['starter']??null)!==false)continue;$a=$p['athlete']??[];$id=(string)($a['id']??'');$name=trim((string)($a['displayName']??$a['fullName']??''));if(!preg_match('/^\d{1,12}$/',$id)||!$name||strlen($name)>160||isset($seen[$id])||$current&&(!isset($current[$id])||!($current[$id]['available']??false)))continue;$seen[$id]=true;$number=(string)($current[$id]['number']??$p['jersey']??$a['jersey']??'');if(!empty($current[$id]['calledUp']))$name=$current[$id]['name'];$bench[]=['id'=>$id,'name'=>$name,'shortName'=>$a['shortName']??$name,'number'=>preg_match('/^\d{1,3}$/',$number)?(int)$number:null];if(count($bench)>=23)break;}}
 $v=$doc['gameInfo']['venue']??$doc['header']['competitions'][0]['venue']??[];$name=trim((string)($v['fullName']??$v['name']??''));$venue=$name!==''&&strlen($name)<=200?['id'=>(string)($v['id']??''),'fullName'=>$name,'city'=>$v['address']['city']??null,'country'=>$v['address']['country']??null,'source'=>'ESPN']:null;
 return ['bench'=>$bench,'coach'=>$coach,'venue'=>$venue];
}
function pp_players_extract(array $doc,string $teamId,DateTimeImmutable $now,string $status,array $current=[]):?array{
 $supported=['4-2-3-1','4-3-3','4-4-2','4-1-4-1','4-3-1-2','4-3-2-1','3-5-2','3-4-3','4-4-1-1','4-2-2-2','5-3-2','5-4-1','3-4-2-1','3-4-1-2','3-1-4-2','4-5-1','4-2-1-3'];
 foreach($doc['rosters']??[]as$r){if((string)($r['team']['id']??'')!==$teamId)continue;$formation=(string)($r['formation']??'');if(!in_array($formation,$supported,true))return null;$players=[];$ids=[];$gk=0;$starters=[];foreach($r['roster']??[]as$q)if(($q['starter']??false)===true)$starters[(string)($q['athlete']['id']??'')]=true;
  foreach($r['roster']??[]as$p){if(($p['starter']??false)!==true)continue;$a=$p['athlete']??[];$id=(string)($a['id']??'');$name=trim((string)($a['displayName']??$a['fullName']??''));$role=pp_players_role((string)($p['position']['abbreviation']??$a['position']['abbreviation']??''));if(in_array((string)($p['position']['abbreviation']??''),['CF-L','CF-R'],true)&&in_array($formation,['3-4-2-1','4-3-2-1'],true))$role='AM';/* the two behind the striker */if(!preg_match('/^\d{1,12}$/',$id)||!$name||strlen($name)>160||!$role||isset($ids[$id]))return null;
   if($current&&(!isset($current[$id])||!($current[$id]['available']??false))){/* Estimated XI only: swap an unavailable / not-called-up starter for a called-up player of the same position group. */if($status!=='estimated-from-recent-start')return null;$want=pp_players_group($role);$swap=null;$fallback=null;foreach($current as$cid=>$c){$cid=(string)$cid;if(!($c['available']??false)||isset($ids[$cid])||isset($starters[$cid]))continue;$g=['G'=>'G','D'=>'D','M'=>'M','F'=>'F'][strtoupper(substr((string)($c['pos']??''),0,1))]??'';if($g===$want){$swap=$cid;break;}if($fallback===null&&$want!=='G'&&$g!=='G'&&$g!=='')$fallback=$cid;}$swap=$swap??$fallback;if($swap===null)return null;$id=$swap;$name=$current[$swap]['name'];$a=['id'=>$swap,'displayName'=>$name,'shortName'=>$name];$p['jersey']=$current[$swap]['number'];}$ids[$id]=true;$gk+=(int)($role==='GK');$roles=[$role];if(in_array($role,['LM','RM'],true)&&!in_array($formation,['4-4-2','4-1-4-1','4-4-1-1','5-4-1'],true))$roles=array_merge($roles,['CM','DM']);
   $number=(string)($current[$id]['number']??$p['jersey']??$a['jersey']??'');if(!empty($current[$id]['calledUp']))$name=$current[$id]['name'];$players[]=['id'=>$id,'name'=>$name,'shortName'=>$a['shortName']??$name,'number'=>preg_match('/^\d{1,3}$/',$number)?(int)$number:null,'physical'=>$current[$id]['physical']??null,'roles'=>$roles,'position'=>$role,'formationPlace'=>$p['formationPlace']??null,'captain'=>(bool)($p['isCaptain']??$p['captain']??$a['isCaptain']??false),'dateOfBirth'=>$current[$id]['dateOfBirth']??$a['dateOfBirth']??null,'appearance'=>null,'portrait'=>'portrait.php?id='.$id];
  }if(count($players)!==11||$gk!==1)return null;
  $extra=pp_players_extras($doc,$teamId,$current);if($extra['coach'])$extra['coach']+=['asOf'=>$doc['_wosSource']['asOf']??$now->format(DATE_ATOM),'basis'=>$status==='provider-lineup'?'exact-match':'previous-match','url'=>$doc['_wosSource']['url']??null];return ['formation'=>$formation,'teamId'=>$teamId,'players'=>$players,'bench'=>$extra['bench'],'coach'=>$extra['coach'],'source'=>['selectionVersion'=>PP_LINEUP_SELECTION_VERSION,'name'=>'ESPN','status'=>$status,'asOf'=>$now->format(DATE_ATOM),'basisEventId'=>(string)($doc['header']['id']??'')],'setPieceTakers'=>[]];
 }return null;
}
function pp_players_event_ok(array $doc,string $event,array $m):bool{
 if((string)($doc['header']['id']??'')!==$event)return false;$teams=[];foreach($doc['header']['competitions'][0]['competitors']??[]as$t)$teams[(string)($t['homeAway']??'')]=(string)($t['team']['id']??'');
 $kick=strtotime($m['kickoff']??'');$remote=strtotime($doc['header']['competitions'][0]['date']??'');return $kick&&$remote&&abs($kick-$remote)<61&&($teams['home']??'')===(string)($m['home']['espnId']??'')&&($teams['away']??'')===(string)($m['away']['espnId']??'');
}
// V125 national call-ups: an estimated XI may only use players in the current federation squad.
function pp_national_callup(string $team,array $m):?array{
 /* V145 priority: manual edit (kadro.php) > live source (Transfermarkt, else Wikipedia) > editorial file. A live or
    manual list without numbers/coach borrows them from the editorial list of the same team. */
 static $c=null;if($c===null)$c=pp_read(__DIR__.'/../assets/national-callups.json');static $cfgDir=null;$dir=$GLOBALS['pp_nr_storage']??($cfgDir??=(function_exists('pp_config')?pp_config()['storage_dir']:null));
 $day=substr((string)($m['kickoff']??$m['date']??''),0,10);if($day==='')return null;$valid=fn($e)=>$e&&count($e['players']??[])>=11&&$day>=($e['validFrom']??'')&&$day<=($e['validTo']??'');
 $ed=$c['teams'][$team]??null;$manual=$dir?(pp_read($dir.'/national-callups-manual.json')['teams'][$team]??null):null;$live=$dir?(pp_read($dir.'/national-callups-live.json')['teams'][$team]??null):null;
 foreach([$manual,$live,$ed]as$e){if(!$valid($e))continue;if($e!==$ed&&$ed){if(empty($e['coach']))$e['coach']=$ed['coach']??null;$num=[];foreach($ed['squad']??[]as$sq)if(!empty($sq['number']))$num[pp_public_name($sq['name'])]=(int)$sq['number'];$sq=[];$have=[];foreach($e['squad']??[]as$x){$k=pp_public_name($x['name']);$have[$k]=true;if(empty($x['number'])&&isset($num[$k]))$x['number']=$num[$k];$sq[]=$x;}foreach($e['players']as$n){$k=pp_public_name($n);if(!isset($have[$k]))$sq[]=['name'=>$n,'pos'=>null,'number'=>$num[$k]??null];}$e['squad']=$sq;}return $e;}
 return null;}
function pp_national_callup_apply(array $current,string $team,array $m):array{$e=pp_national_callup($team,$m);if(!$e)return $current;$names=array_map('pp_public_name',$e['players']??[]);$proper=array_combine($names,$e['players']??[]);foreach($current as&$c){$k=pp_public_name($c['name']??'');if(!in_array($k,$names,true))$c['available']=false;$c['calledUp']=in_array($k,$names,true);if($c['calledUp']){$c['name']=$proper[$k];foreach($e['squad']??[] as$sq)if(pp_public_name($sq['name'])===$k&&!empty($sq['number']))$c['number']=(int)$sq['number'];}/* federation spelling: Şimşir, Çalhanoğlu */}return $current;}
function pp_national_callup_enrich(array $lineup,array $current,string $team,array $m,DateTimeImmutable $now):array{$e=pp_national_callup($team,$m);if(!$e)return $lineup;$used=[];foreach(array_merge($lineup['players']??[],$lineup['bench']??[])as$p)$used[(string)$p['id']]=true;foreach($current as$id=>$c){$id=(string)$id;if(isset($used[$id])||!($c['available']??false)||!($c['calledUp']??false))continue;$lineup['bench'][]=['id'=>$id,'name'=>$c['name'],'shortName'=>$c['name'],'number'=>$c['number']??null];}if(empty($lineup['coach'])&&!empty($e['coach']))$lineup['coach']=['name'=>$e['coach'],'source'=>'federation call-up','basis'=>'federation-callup','asOf'=>$now->format(DATE_ATOM)];$lineup['source']['callup']=['window'=>$e['window']??null,'players'=>count($e['players']??[]),'source'=>$e['source']??null];return $lineup;}
function pp_callup_roster_player(string $key):?array{static $map=null;if($map===null){$map=[];$doc=pp_read(__DIR__.'/../assets/club-rosters-v75.json');foreach($doc['teams']??[]as$t)foreach(array_merge($t['team']['players']??[],$t['team']['bench']??[])as$p){$k=pp_public_name($p['name']??'');if($k!==''&&(!isset($map[$k])||($p['rating']??0)>($map[$k]['rating']??0)))$map[$k]=$p;}}
 $p=$map[$key]??null;return $p?array_intersect_key($p,array_flip(['id','appearance','portrait','rating','naturalRoles','heightCm','weightKg','dateOfBirth','providerIds','shortName','positionIdsDesc'])):null;}
/* V144: national XI and bench = federation call-up list (who may play) + BSD predicted/confirmed lineup (who is expected
   to start, injuries, suspensions) + the provider XI's formation slots. Players who are not called up never appear, not
   even on the bench. Every player gets a distinct shirt number (federation number, else known national number, else a
   free one). Bench: goalkeepers first, at most 12. */
function pp_national_formations():array{return ['4-2-3-1'=>['GK','RB','CB','CB','LB','DM','DM','RW','AM','LW','ST'],'4-3-3'=>['GK','RB','CB','CB','LB','CM','DM','CM','RW','ST','LW'],'4-4-2'=>['GK','RB','CB','CB','LB','RM','CM','CM','LM','ST','ST'],'4-1-4-1'=>['GK','RB','CB','CB','LB','DM','RM','CM','CM','LM','ST'],'4-4-1-1'=>['GK','RB','CB','CB','LB','RM','CM','CM','LM','AM','ST'],'4-3-1-2'=>['GK','RB','CB','CB','LB','CM','DM','CM','AM','ST','ST'],'4-2-2-2'=>['GK','RB','CB','CB','LB','DM','DM','AM','AM','ST','ST'],'3-4-2-1'=>['GK','CB','CB','CB','RWB','CM','CM','LWB','AM','AM','ST'],'3-4-3'=>['GK','CB','CB','CB','RWB','CM','CM','LWB','RW','ST','LW'],'3-5-2'=>['GK','CB','CB','CB','RWB','CM','DM','CM','LWB','ST','ST'],'5-3-2'=>['GK','RWB','CB','CB','CB','LWB','CM','DM','CM','ST','ST'],'5-4-1'=>['GK','RWB','CB','CB','CB','LWB','RM','CM','CM','LM','ST']];}
function pp_national_known_numbers():array{return ['hakancalhanoglu'=>10,'ardaguler'=>8,'orkunkokcu'=>6,'kenanyildiz'=>19];}
function pp_national_callup_filter(array $snap,array $m,DateTimeImmutable $now,?array $cfg=null):array{
 $bsd=null;$bsdTried=false;
 foreach(['home','away']as$i=>$side){$t=$snap['teams'][$i]??null;if(!$t||($t['source']['status']??'')==='provider-lineup')continue;
  $e=pp_national_callup((string)($m[$side]['espnId']??''),$m);if(!$e||count($e['players']??[])<11)continue;
  if(!$bsdTried&&$cfg&&function_exists('bsd_national_lineup')){$bsdTried=true;$bsd=bsd_national_lineup($m,$cfg,$now);}
  $b=$bsd[$side]??null;
  $names=[];foreach($e['players']as$n)$names[pp_public_name($n)]=$n;$squad=[];foreach($e['squad']??[]as$sq)$squad[pp_public_name($sq['name'])]=$sq;
  $lookup=function(string $name)use($names):?string{$k=pp_public_name($name);if(isset($names[$k]))return $k;$parts=preg_split('/\s+/u',trim($name));$last=pp_public_name(end($parts)?:'');$hit=null;if($last==='')return null;
   foreach($names as$nk=>$n){$np=preg_split('/\s+/u',trim($n));if(pp_public_name(end($np)?:'')===$last&&mb_substr(pp_public_name($parts[0]??''),0,1)===mb_substr($nk,0,1)){if($hit)return null;$hit=$nk;}}return $hit;};
  $key=function(array $p)use($lookup):?string{foreach([$p['name']??'',$p['shortName']??'']as$n)if($n!==''&&($k=$lookup($n)))return $k;return null;};
  $out=[];$unavail=[];foreach($b['unavailable']??[]as$u){$k=$lookup($u['name']);if($k){$out[$k]=true;$unavail[]=$names[$k].' ('.($u['status']==='suspended'?'cezalı':'sakat').')';}}
  $role=fn(array $p)=>(string)($p['position']??($p['roles'][0]??'MID'));$grp=fn(string $r)=>$r==='MID'?'M':pp_players_group($r);$posGroup=['G'=>'G','D'=>'D','M'=>'M','F'=>'F','GK'=>'G','DF'=>'D','MF'=>'M','FW'=>'F'];
  // Known player objects (portrait, rating) from the provider XI/bench and the club rosters.
  $obj=[];foreach(array_merge($t['players']??[],$t['bench']??[])as$p){$k=$key($p);if($k&&!isset($obj[$k]))$obj[$k]=$p;}
  $make=function(string $k,string $r)use(&$obj,$names):array{$base=$obj[$k]??array_merge(['id'=>'callup-'.substr(sha1($names[$k]),0,10),'shortName'=>$names[$k],'naturalRoles'=>[$r],'availability'=>'not-flagged'],pp_callup_roster_player($k)??[]);return array_merge($base,['name'=>$names[$k],'calledUp'=>true]);};
  $groupOf=function(string $k)use(&$obj,$squad,$b,$lookup,$role,$grp,$posGroup):?string{$fed=$posGroup[$squad[$k]['pos']??'']??null;if($fed==='G')return 'G';/* federation list decides goalkeepers; outfield lines come from the player's natural roles */
   $rp=pp_callup_roster_player($k);if($rp&&!empty($rp['naturalRoles'])){$g=$grp((string)$rp['naturalRoles'][0]);if($g!=='G')return $g;}if(isset($obj[$k])){$g=$grp($role($obj[$k]));if($g!=='G'||$fed===null)return $g;}if($fed)return $fed;foreach(array_merge($b['starters']??[],$b['subs']??[])as$x)if($lookup($x['name'])===$k)return $posGroup[$x['pos']]??null;$rp=pp_callup_roster_player($k);return $rp?$grp((string)($rp['naturalRoles'][0]??'MID')):null;};
  $rating=fn(string $k)=>(float)(pp_callup_roster_player($k)['rating']??$obj[$k]['rating']??6.0);/* static source first: the result must not depend on which provider listed the player */
  // Formation slots from the provider XI (roles), players from BSD's expected XI first.
  $slots=array_map(fn($p)=>$role($p),$t['players']??[]);if(count($slots)!==11)continue;$xi=array_fill(0,11,null);$used=[];
  // Formation: manual entry > BSD expected formation > provider XI; a manual XI without one gets the closest shape.
  $tpl=pp_national_formations();$manualXI=count($e['startXI']??[])===11;$form=null;
  if(!empty($e['formation'])&&isset($tpl[$e['formation']]))$form=$e['formation'];elseif(!$manualXI&&!empty($b['formation'])&&isset($tpl[$b['formation']]))$form=$b['formation'];
  elseif($manualXI){$cnt=['D'=>0,'M'=>0,'F'=>0];foreach($e['startXI']as$n){$k=$lookup($n);$g=$k?$groupOf($k):null;if(isset($cnt[$g]))$cnt[$g]++;}$best=null;foreach($tpl as$f=>$rs){$c=['D'=>0,'M'=>0,'F'=>0];foreach($rs as$r){$g=$grp($r);if(isset($c[$g]))$c[$g]++;}$d=abs($c['D']-$cnt['D'])*2+abs($c['M']-$cnt['M'])+abs($c['F']-$cnt['F']);if($best===null||$d<$best){$best=$d;$form=$f;}}}
  if($form){$slots=$tpl[$form];$t['formation']=$form;}
  $pref=[];if(count($e['startXI']??[])===11){/* manual XI from kadro.php wins */$out=[];$unavail=[];foreach($e['startXI']as$n){$k=$lookup($n);if($k&&!isset($pref[$k]))$pref[$k]=$groupOf($k);}}else foreach($b['starters']??[]as$x){$k=$lookup($x['name']);if($k&&!isset($out[$k])&&!isset($pref[$k]))$pref[$k]=$posGroup[$x['pos']]??$groupOf($k);}
  // Expected starters go to the slot that fits their natural roles best (greedy over all player/slot pairs).
  $nat=function(string $k)use(&$obj,$groupOf):array{$src=$obj[$k]??pp_callup_roster_player($k);$r=$src?pp_lineup_natural_roles($src):[];if(!$r)$r=[['G'=>'GK','D'=>'DEF','M'=>'MID','F'=>'FWD'][$groupOf($k)??'M']??'MID'];return $r;};
  $pairs=[];foreach($pref as$k=>$g){$roles=$nat($k);if($g==='G'&&$roles[0]!=='GK')array_unshift($roles,'GK');foreach($slots as$j=>$r){$c=pp_lineup_role_cost($r,$roles);if($c<10000)$pairs[]=[$c+($grp($r)===$g?0:5),$k,$j];}}
  usort($pairs,fn($x,$y)=>$x[0]<=>$y[0]);foreach($pairs as[$c,$k,$j]){if(isset($used[$k])||$xi[$j]!==null)continue;$xi[$j]=$k;$used[$k]=true;}
  foreach($pref as$k=>$g){if(isset($used[$k]))continue;foreach($slots as$j=>$r)if($xi[$j]===null&&($grp($r)==='G')===($g==='G')){$xi[$j]=$k;$used[$k]=true;break;}}
  foreach($slots as$j=>$r){if($xi[$j]!==null)continue;$k=$key($t['players'][$j]);if($k&&!isset($used[$k])&&!isset($out[$k])){$xi[$j]=$k;$used[$k]=true;}}
  foreach($slots as$j=>$r){if($xi[$j]!==null)continue;$g=$grp($r);$c=[];foreach($names as$k=>$n){if(isset($used[$k])||isset($out[$k]))continue;$cg=$groupOf($k);if($cg===null||($g==='G')!==($cg==='G'))continue;$c[$k]=($cg===$g?100:0)+$rating($k);}arsort($c);$k=array_key_first($c);if($k){$xi[$j]=$k;$used[$k]=true;}}
  if(in_array(null,$xi,true))continue;
  $players=[];foreach($xi as$j=>$k)$players[]=array_merge($make($k,$slots[$j]),['position'=>$slots[$j],'roles'=>[$slots[$j]],'captain'=>false]);
  // Bench: BSD substitutes first, then the rest of the call-up; goalkeepers first; at most 12.
  $benchKeys=[];foreach($b['subs']??[]as$x){$k=$lookup($x['name']);if($k&&!isset($used[$k])&&!isset($out[$k])&&!in_array($k,$benchKeys,true))$benchKeys[]=$k;}
  $rest=[];foreach($names as$k=>$n)if(!isset($used[$k])&&!isset($out[$k])&&!in_array($k,$benchKeys,true))$rest[$k]=$rating($k);arsort($rest);$benchKeys=array_merge($benchKeys,array_keys($rest));
  $gks=array_values(array_filter($benchKeys,fn($k)=>$groupOf($k)==='G'));$field=array_values(array_filter($benchKeys,fn($k)=>$groupOf($k)!=='G'));
  $benchKeys=array_merge(array_slice($gks,0,2),array_slice($field,0,12-min(2,count($gks))));$order=['G'=>0,'D'=>1,'M'=>2,'F'=>3];usort($benchKeys,fn($x,$y)=>($order[$groupOf($x)??'M']<=>$order[$groupOf($y)??'M']));
  $bench=[];foreach($benchKeys as$k){$g=$groupOf($k)??'M';$r=['G'=>'GK','D'=>'DEF','M'=>'MID','F'=>'ST'][$g];$o=$make($k,$r);if(!isset($obj[$k])||$grp($role($o))!==$g)$o=array_merge($o,['position'=>$r,'roles'=>[$r]]);$bench[]=$o;}
  // Distinct shirt numbers: federation > provider (national team) > known national number > free number.
  $known=pp_national_known_numbers();$taken=[];$all=array_merge($players,$bench);$num=[];
  foreach($all as$idx=>$p){$k=pp_public_name($p['name']);foreach([$squad[$k]['number']??null,isset($obj[$k])?($obj[$k]['number']??null):null,$known[$k]??null]as$n){if(is_numeric($n)&&(int)$n>0&&(int)$n<100&&!isset($taken[(int)$n])){$num[$idx]=(int)$n;$taken[(int)$n]=true;break;}}}
  foreach($all as$idx=>$p)if(!isset($num[$idx])){$gk=$grp($role($p))==='G';foreach(array_merge($gk?[12,23,25]:[],range(1,99))as$n)if(!isset($taken[$n])){$num[$idx]=$n;$taken[$n]=true;break;}}
  foreach($all as$idx=>&$p)$p['number']=$num[$idx];unset($p);
  $t['players']=array_slice($all,0,11);$t['bench']=array_slice($all,11);if(!empty($b['formation'])&&($b['formation']===($t['formation']??null)))$t['formation']=$b['formation'];
  if(!empty($e['coach'])&&pp_public_name($t['coach']['name']??'')!==pp_public_name($e['coach']))$t['coach']=['name'=>$e['coach'],'source'=>'federation call-up','basis'=>'federation-callup','asOf'=>$now->format(DATE_ATOM)];
  $t['source']['callup']=['window'=>$e['window']??null,'players'=>count($e['players']),'source'=>$e['source']??null,'applied'=>'all-providers','expectedXI'=>count($e['startXI']??[])===11?'manual':($b?('BSD '.$bsd['status']):null),'provider'=>$e['provider']??null,'unavailable'=>$unavail];$snap['teams'][$i]=$t;}
 return $snap;
}
function pp_players_group(string $role):string{return $role==='GK'?'G':(in_array($role,['CB','LB','RB','LWB','RWB','DEF'],true)?'D':(in_array($role,['ST','LW','RW'],true)?'F':'M'));}
function pp_players_recent(array $m,string $side,string $code,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):?array{
 $team=(string)($m[$side]['espnId']??'');if(!preg_match('/^\d{1,12}$/',$team))return null;$root='https://site.api.espn.com/apis/site/v2/sports/soccer/'.$code.'/teams/'.$team;
 $currentDoc=pp_players_json($root.'/roster',$cfg,$now,$fetcher);if((string)($currentDoc['team']['id']??'')!==$team)return null;$current=[];foreach($currentDoc['athletes']??[]as$a){$id=(string)($a['id']??'');$current[$id]=['name'=>trim((string)($a['displayName']??$a['fullName']??'')),'pos'=>(string)($a['position']['abbreviation']??''),'available'=>!in_array(strtolower($a['status']['type']??'active'),['inactive','injured','suspended','out'],true)&&!($a['injured']??false),'dateOfBirth'=>$a['dateOfBirth']??null,'number'=>preg_match('/^\d{1,3}$/',(string)($a['jersey']??''))?(int)$a['jersey']:null,'physical'=>['heightCm'=>isset($a['height'])&&$a['height']>=55&&$a['height']<=90?round($a['height']*2.54,1):null,'weightKg'=>isset($a['weight'])&&$a['weight']>=90&&$a['weight']<=300?round($a['weight']*.45359237,1):null,'source'=>'ESPN roster','verifiedMeasurements'=>true]];}$current=pp_national_callup_apply($current,$team,$m);if(count(array_filter($current,fn($p)=>$p['available']))<11)return null;
 $schedule=pp_players_json($root.'/schedule',$cfg,$now,$fetcher);if((string)($schedule['team']['id']??'')!==$team)return null;$events=[];$cut=min($now->getTimestamp(),strtotime($m['kickoff']??$m['date'])?:0);
 foreach($schedule['events']??[]as$e){$at=strtotime($e['date']??'');$c=$e['competitions'][0]??[];$members=array_map(fn($t)=>(string)($t['team']['id']??$t['id']??''),$c['competitors']??[]);if($at&&$at+7200<$cut&&$cut-$at<45*86400&&($c['status']['type']['completed']??false)&&in_array($team,$members,true))$events[]=$e;}
 usort($events,fn($a,$b)=>strcmp($b['date'],$a['date']));foreach(array_slice($events,0,3)as$e){$id=(string)($e['id']??'');if(!preg_match('/^\d{1,15}$/',$id))continue;$doc=pp_players_json('https://site.api.espn.com/apis/site/v2/sports/soccer/'.$code.'/summary?event='.$id,$cfg,$now,$fetcher);$c=$doc['header']['competitions'][0]??[];if((string)($doc['header']['id']??'')!==$id||!($c['status']['type']['completed']??false))continue;$lineup=pp_players_extract($doc,$team,$now,'estimated-from-recent-start',$current);if($lineup){$lineup=pp_national_callup_enrich($lineup,$current,$team,$m,$now);$lineup['coach']=pp_players_coach($currentDoc['coach']??$currentDoc['coaches']??$currentDoc['team']['coach']??$currentDoc['team']['coaches']??[])??$lineup['coach'];if(!empty($lineup['coach']))$lineup['coach']+=['asOf'=>$currentDoc['_wosSource']['asOf']??$now->format(DATE_ATOM),'basis'=>'current-club','url'=>$root.'/roster'];$lineup['source']['basisDate']=$e['date'];return $lineup;}}
 return null;
}
function pp_players_team_codes(array $m,string $side,array $cfg):array{
 $codes=[pp_players_code($m)];$team=(string)($m[$side]['espnId']??'');
 // European fixtures can use the team's domestic recent XI, too.
 $state=pp_read($cfg['storage_dir'].'/state.json');
 foreach($state['matches']??[]as$p){if(in_array($p['competitionId']??'',['ucl','uel','uecl'],true))continue;foreach(['home','away']as$s)if($team!==''&&(string)($p[$s]['espnId']??'')===$team)$codes[]=pp_players_code($p);}
 // National teams: recent XIs come from Nations League and friendlies alike.
 if(in_array($m['competitionId']??'',['unl','intl'],true)){$codes[]='uefa.nations';$codes[]='fifa.friendly';$codes[]='fifa.worldq.uefa';}
 $codes=array_values(array_unique(array_filter($codes)));if(strpos($codes[0]??'','uefa.')===0&&($m['competitionId']??'')!=='unl'&&count($codes)>1){$cup=array_shift($codes);$codes[]=$cup;}return $codes;
}
function pp_players_warm(array $cfg,DateTimeImmutable $now):void{
 $state=pp_read($cfg['storage_dir'].'/state.json');$today=pp_bulletin_day($now);$end=(new DateTimeImmutable($today))->modify('+5 days')->format('Y-m-d');$queue=[];
 foreach($state['predictions']??[]as$p){if(!pp_players_enabled($p)||($p['date']<$today||$p['date']>$end)||strtotime($p['kickoff']??'')<=$now->getTimestamp())continue;$s=pp_read($cfg['storage_dir'].'/players-match-'.$p['id'].'.json');$confirmed=count(array_filter($s['teams']??[],fn($t)=>($t['source']['status']??'')==='provider-lineup'))===2;$at=strtotime($s['asOf']??'')?:0;if($now->getTimestamp()-$at<90&&($s['version']??0)>=5&&($s['selectionVersion']??0)>=PP_LINEUP_SELECTION_VERSION)continue;$queue[]=['match'=>$p,'at'=>$at];}
 usort($queue,fn($a,$b)=>($a['at']===0?0:1)<=>($b['at']===0?0:1)?:strcmp($a['match']['kickoff']??$a['match']['date'],$b['match']['kickoff']??$b['match']['date']));$cfg['players_request_budget']=10;$cfg['players_max_seconds']=20;
 foreach(array_slice($queue,0,1)as$item)pp_players_snapshot($item['match'],$cfg,$now);
}
function pp_players_preferred_complete(array $teams,int $kick,DateTimeImmutable $now):bool{
 $preferred=count(array_filter($teams,fn($t)=>in_array($t['source']['name']??'',['SofaScore','Misli','Nesine'],true)&&in_array($t['source']['status']??'',['provider-lineup','provider-predicted'],true)&&!($t['source']['stale']??false)&&($at=strtotime($t['source']['asOf']??''))&&$at<=$now->getTimestamp()&&$now->getTimestamp()-$at<900))===2;
 $confirmed=count(array_filter($teams,fn($t)=>($t['source']['status']??'')==='provider-lineup'))===2;return $preferred&&($now->getTimestamp()<$kick-7200||$confirmed);
}
function pp_players_snapshot(array $m,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array{
 pp_lineup_trace('__reset');
 foreach(['home','away']as$side)if(empty($m[$side]['espnId'])){$club=pp_club_entry($m[$side]);if($club)$m[$side]['espnId']=$club['espnId'];}
 $none=['version'=>1,'status'=>'unavailable','teams'=>[null,null],'asOf'=>$now->format(DATE_ATOM)];if(!pp_players_enabled($m))return array_merge($none,['status'=>'legacy']);$id=(string)($m['id']??'');if((function_exists('dc_cups')&&isset(dc_cups()[$m['competitionId']??'']))){
     $roster=pp_club_complete($none,$m,$cfg,$now);
     $roster=pp_tff_complete($roster,$m,$cfg,$now,$fetcher);
     $roster['teams']=pp_iddaa_enrich($m,$roster['teams'],$cfg,$now,$fetcher);
     if(count(array_filter($roster['teams'],fn($t)=>count($t['players']??[])===11))===2)$roster['status']='ready';
     return pp_tff_display_snapshot($roster);
 }
 $code=pp_players_code($m);$cfg['_lineup_deadline']=microtime(true)+min(20,(int)($cfg['players_max_seconds']??20));if(!preg_match('/^[a-f0-9]{24}$/',$id)||!$code)return $none;
 $file=$cfg['storage_dir'].'/players-match-'.$id.'.json';$cached=pp_read($file);$hadCached=!empty($cached);$cached=pp_club_complete(pp_source_fixture_fallback($cached?:$none,$m),$m,$cfg,$now);$cached['version']=$cached['version']??0;$cached['selectionVersion']=$cached['selectionVersion']??0;

 // Starter identities may arrive late. They do not rewrite the analysis/score;
 // current-match goals or other post-kickoff performance are never imported.
 $kick=strtotime($m['kickoff']??($m['date'].'T00:00:00+03:00'));if(!$kick)return pp_coaches_finalize(pp_bench_snapshot($cached?:$none,$m),$m,$cfg,$now);
 // v1 locked estimated XIs too early. Migrate them without touching forecasts.
 $confirmed=fn($s)=>count(array_filter($s['teams']??[],fn($t)=>($t['source']['status']??'')==='provider-lineup'))===2;
 if($now->getTimestamp()>=$kick&&($cached['locked']??false)&&$confirmed($cached)&&($cached['version']??0)>=6&&($cached['presentationComplete']??false))return pp_coaches_finalize(pp_bench_snapshot($cached,$m),$m,$cfg,$now);
 $failed=strtotime($cached['asOf']??'');if($hadCached&&$failed&&$now->getTimestamp()-$failed<90&&($cached['version']??0)>=6&&($cached['selectionVersion']??0)>=PP_LINEUP_SELECTION_VERSION&&count(array_filter($cached['teams']??[],fn($t)=>count($t['players']??[])===11&&!empty($t['coach'])&&!empty($t['bench'])))===2)return pp_coaches_finalize(pp_bench_snapshot($cached,$m),$m,$cfg,$now);
 $lock=fopen($file.'.lock','c');if(!$lock||!flock($lock,LOCK_EX|LOCK_NB)){if($lock)fclose($lock);return pp_coaches_finalize(pp_bench_snapshot($cached?:$none,$m),$m,$cfg,$now);}
 try{$again=pp_read($file);if($now->getTimestamp()>=$kick&&($again['locked']??false)&&$confirmed($again)&&($again['version']??0)>=6&&($again['presentationComplete']??false))return pp_coaches_finalize(pp_bench_snapshot($again,$m),$m,$cfg,$now);$base=pp_club_complete(['teams'=>$again['teams']??$cached['teams']??[null,null]],$m,$cfg,$now,false,$fetcher);$teams=$base['teams'];/* V328: full iddaa mode — SofaScore, BSD, Nesine, Misli, FotMob and ESPN lineup feeds are off; iddaa first, the site's saved club roster as the only fallback. 'analysis_source' => 'legacy' restores the old chain. */$cursor=(int)($again['providerCursor']??$cached['providerCursor']??0);$providers=['iddaa'=>'pp_iddaa_enrich'];$venue=$again['venue']??$cached['venue']??null;$doc=[];if(!iq_enabled($cfg)){$sofaCfg=$cfg;$sofaCfg['sofascore_enabled']=true;$sofaCfg['_lineup_deadline']=min($cfg['_lineup_deadline'],microtime(true)+7);$teams=pp_sofa_enrich($m,$teams,$sofaCfg,$now,$fetcher);$bsdCfg=$cfg;$bsdCfg['_lineup_deadline']=min($cfg['_lineup_deadline'],microtime(true)+4);if(count(array_filter($teams,fn($t)=>pp_sofa_fresh($t,$now)))<2)$teams=bsd_lineups($m,$teams,$bsdCfg,$now,$fetcher);$fallback=pp_sofa_fotmob($m,$teams,$cfg,$now,$fetcher);$teams=$fallback['teams'];$preferredTeams=$teams;$cursor=(int)($again['providerCursor']??$cached['providerCursor']??0);$providers=['Nesine'=>'pp_nesine_enrich','Misli'=>'pp_misli_enrich'];$keys=array_keys($providers);$keys=array_merge(array_slice($keys,$cursor%count($providers)),array_slice($keys,0,$cursor%count($providers)));foreach($keys as$key){if(count(array_filter($teams,fn($t)=>pp_secondary_fresh($t,$now)))===2)break;$local=$cfg;$local['_lineup_deadline']=min($cfg['_lineup_deadline'],microtime(true)+4);pp_lineup_trace($key,'checking');$teams=$providers[$key]($m,$teams,$local,$now,$fetcher);$traces=array_column(pp_lineup_trace(),null,'provider');if(($traces[$key]['status']??'')==='checking')pp_lineup_trace($key,count(array_filter($teams,fn($t)=>($t['source']['name']??'')===$key))?'matched':'no-exact-lineup');}$hasPreferred=pp_players_preferred_complete($teams,$kick,$now);$public=['teams'=>$teams,'venue'=>$fallback['venue']??$cached['venue']??null];$teams=$public['teams'];foreach([0,1]as$i)if(pp_secondary_fresh($preferredTeams[$i]??null,$now)&&(($preferredTeams[$i]['source']['status']??'')==='provider-lineup'||($teams[$i]['source']['status']??'')!=='provider-lineup'))$teams[$i]=$preferredTeams[$i];$event=(string)($m['espnEventId']??(($m['source']['name']??'')==='ESPN'?($m['source']['providerMatchId']??''):''));$doc=[];
  if(!$event){try{$board=pp_players_json('https://site.api.espn.com/apis/site/v2/sports/soccer/'.$code.'/scoreboard?dates='.str_replace('-','',$m['date']).'&limit=1000',$cfg,$now,$fetcher);foreach($board['events']??[]as$e){$candidate=['header'=>['id'=>$e['id']??'','competitions'=>$e['competitions']??[]]];if(pp_players_event_ok($candidate,(string)($e['id']??''),$m)){$event=(string)$e['id'];break;}}}catch(Throwable $e){}}
  try{if(preg_match('/^\d{1,15}$/',$event)){$doc=pp_players_json('https://site.api.espn.com/apis/site/v2/sports/soccer/'.$code.'/summary?event='.$event,$cfg,$now,$fetcher);if(!pp_players_event_ok($doc,$event,$m)||!in_array($doc['header']['competitions'][0]['status']['type']['state']??'',['pre','in','post'],true))$doc=[];}}catch(Throwable $e){}
  foreach(['home','away']as$i=>$side){try{$teamId=(string)($m[$side]['espnId']??'');$exact=pp_players_extract($doc,$teamId,$now,'provider-lineup');if($exact){if($confirmed($cached)&&isset($teams[$i])){if(!empty($exact['bench']))$teams[$i]['bench']=$exact['bench'];if(!empty($exact['coach']))$teams[$i]['coach']=$exact['coach'];}else $teams[$i]=$exact;continue;}
    if(($teams[$i]['source']['status']??'')==='provider-lineup')continue;
    if(in_array($teams[$i]['source']['name']??'',['SofaScore','Misli','Nesine','FotMob'],true)&&($teams[$i]['source']['selectionVersion']??0)>=PP_LINEUP_SELECTION_VERSION&&$now->getTimestamp()-(strtotime($teams[$i]['source']['asOf']??'')?:0)<900)continue;
    if($teams[$i]&&($teams[$i]['source']['selectionVersion']??0)>=PP_LINEUP_SELECTION_VERSION&&$now->getTimestamp()-(strtotime($teams[$i]['source']['asOf']??'')?:0)<21600)continue;
    foreach(pp_players_team_codes($m,$side,$cfg)as$recentCode){try{$recent=pp_players_recent($m,$side,$recentCode,$cfg,$now,$fetcher);if($recent){$teams[$i]=$recent;break;}}catch(Throwable $e){}}
   }catch(Throwable $e){/* Keep the last validated XI through source failures. */}}
  foreach($teams as&$xi){if(!$xi)continue;foreach($now->getTimestamp()<$kick?($doc['leaders']??[]):[]as$group){if((string)($group['team']['id']??'')!==$xi['teamId'])continue;foreach($group['leaders']??[]as$category){if(!in_array($category['name']??'',['goals','goalsLeaders'],true))continue;foreach($category['leaders']??[]as$leader){if(!preg_match('/Goals:\s*(\d{1,2})\b/i',(string)($leader['displayValue']??''),$count))continue;foreach($xi['players']as&$player)if($player['id']===(string)($leader['athlete']['id']??'')){$player['scoringWeight']=round(min(2.5,sqrt(1+(int)$count[1]/5)),3);$player['scoringEvidence']=['source'=>'ESPN pre-match goals leader','goals'=>(int)$count[1]];}unset($player);}}}}unset($xi);
  $venue=pp_players_extras($doc,(string)($m['home']['espnId']??''))['venue']??$public['venue']??$cached['venue']??null;foreach(['home','away']as$i=>$side){if(!$teams[$i]||!empty($teams[$i]['coach'])||iq_enabled($cfg))continue;try{$roster=pp_players_json('https://site.api.espn.com/apis/site/v2/sports/soccer/'.$code.'/teams/'.(string)($m[$side]['espnId']??'').'/roster',$cfg,$now,$fetcher);if((string)($roster['team']['id']??'')===(string)($m[$side]['espnId']??''))$teams[$i]['coach']=pp_players_coach($roster['coach']??$roster['coaches']??[]);}catch(Throwable $e){}}}/* V315: iddaa is the first lineup source whenever it publishes one; the providers above are the fallback. */$iddCfg=$cfg;$iddCfg['_lineup_deadline']=max($cfg['_lineup_deadline'],microtime(true)+5);$teams=pp_iddaa_enrich($m,$teams,$iddCfg,$now,$fetcher);if(iq_enabled($cfg))foreach([0,1]as$i)if(!empty($teams[$i])&&($teams[$i]['source']['name']??'')!=='iddaa'){$teams[$i]['source']['origin']=$teams[$i]['source']['name']??null;$teams[$i]['source']['name']='site-roster';}foreach([0,1]as$i)$teams[$i]=pp_preserve_team($teams[$i]??null,$cached['teams'][$i]??null);$out=['providerCursor'=>($cursor+1)%count($providers),'version'=>7,'selectionVersion'=>PP_LINEUP_SELECTION_VERSION,'venue'=>$venue,'status'=>$teams[0]&&$teams[1]?'ready':($teams[0]||$teams[1]?'partial':'unavailable'),'locked'=>false,'date'=>$m['date'],'teams'=>$teams,'asOf'=>$now->format(DATE_ATOM),'refreshAfterSeconds'=>90];$out['locked']=$confirmed($out);$out['presentationComplete']=$venue&&count(array_filter($teams,fn($t)=>!empty($t['bench'])&&!empty($t['coach'])))===2;$out=pp_club_complete($out,$m,$cfg,$now);$out=pp_coaches_finalize($out,$m,$cfg,$now);$out['presentationComplete']=count(array_filter($out['teams'],fn($t)=>count($t['players']??[])===11&&!empty($t['coach'])&&!empty($t['bench'])))===2;pp_write($file,$out);
  // Registry bounds portrait fetching to identities actually found in a validated XI.
  foreach($teams as$t)foreach(array_merge($t['players']??[],$t['bench']??[])as$p){$path=$cfg['storage_dir'].'/player-'.$p['id'].'.json';if(!is_file($path))pp_write($path,['id'=>$p['id'],'name'=>$p['name'],'dateOfBirth'=>$p['dateOfBirth']??null]);}return $out;
 }finally{flock($lock,LOCK_UN);fclose($lock);}
}

// TFF league sheets are evidence for an estimated XI, never an announced cup XI.
function pp_tff_sheet(string $html,int $club,int $game):?array {
 if(!mb_check_encoding($html,'UTF-8'))$html=mb_convert_encoding($html,'UTF-8','Windows-1254');
 if(!preg_match('~lnkTakim([12])"[^>]*kulupId='.$club.'">~i',$html,$side) ||
    !preg_match('~_lblTarih">\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*-\s*(\d\d):(\d\d)~',$html,$date))return null;
 $at=sprintf('%04d-%02d-%02dT%02d:%02d:00+03:00',$date[3],$date[2],$date[1],$date[4],$date[5]);
 $sheet=['match'=>$game,'kickoff'=>$at];$seen=[];
 foreach(['Kadrolar'=>'xi','Yedekler'=>'bench'] as $kind=>$list){
  $prefix='grdTakim'.$side[1].'_rpt'.$kind.'_ctl';
  preg_match_all('~'.$prefix.'(\d+)_formaNo">\s*(\d+)\.</span>\s*<a [^>]*'.$prefix.'\1_lnkOyuncu"[^>]*kisiId=(\d+)">([^<]+)</a>~i',$html,$rows,PREG_SET_ORDER);
  $sheet[$list]=[];
  foreach($rows as [,$slot,$shirt,$id,$raw]){
   $name=trim(preg_replace('/[\s,]+/u',' ',html_entity_decode($raw,ENT_QUOTES|ENT_HTML5,'UTF-8')));
   if(!preg_match('/\p{L}/u',$name)||isset($seen[$id])||$shirt<1||$shirt>99)return null;
   $seen[$id]=true;
   $sheet[$list][]= [(int)$id,(int)$shirt,$name];
  }
 }
 return count($sheet['xi'])===11?$sheet:null;
}

function pp_tff_recent(array $club,array $m,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):?array {
 if(($m['competitionId']??'')!=='tr.cup'||!($key=dc_tr_id($club['name']??'')))return null;
 static $seed=null;
 $seed??=pp_read(__DIR__.'/../assets/tff-cup-rosters-v414.json');
 $cut=min($now->getTimestamp(),strtotime($m['kickoff']??'')?:0);
 $dir=$cfg['storage_dir'];$file="$dir/cup-sheet-$key.json";
 $best=null;
 $accept=static function($sheet)use(&$best,$cut){
  $stamp=strtotime($sheet['kickoff']??'');
  if($stamp && $stamp+7200<$cut && $stamp>$cut-28*86400 && $stamp>strtotime($best['kickoff']??'') && count($sheet['xi']??[])===11)$best=$sheet;
 };
 $accept($seed[$key]??[]);$accept(pp_read($file));
 $tier=dc_tr_december()[$key][0]??null;
 $page=[1=>198,2=>142,3=>976,4=>971][$tier]??null;
 $cache=pp_read("$dir/cup-tff-$page.json");
 $game=(int)($cache['rows'][$key]['latestMatch']??0);
 if($game && ($cache['at']??0)<=$cut && $game!==($best['match']??null) && $cut===$now->getTimestamp()){
  try{
   $url='https://www.tff.org/Default.aspx?pageID=29&macId='.$game;
   $raw=$fetcher?$fetcher($url):pp_fetch_raw($url,['request_timeout_seconds'=>3,'max_download_bytes'=>2000000]+$cfg);
   if(is_string($raw) && ($new=pp_tff_sheet($raw,$key,$game))){
    $accept($new);
    if($best===$new)pp_write($file,$new);
   }
  }catch(Throwable $e){/* Retain only recent validated data. */}
 }
 return $best;
}

function pp_tff_complete(array $snapshot,array $m,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array {
 if(($m['competitionId']??'')!=='tr.cup')return $snapshot;
 foreach(['home','away'] as $i=>$side){
  $old=$snapshot['teams'][$i]??[];
  if(count($old['players']??[])===11 && !pp_numbered_team($old) &&
     in_array($old['source']['status']??'',['provider-lineup','provider-predicted'],true))continue;
  $club=$m[$side];
  $sheet=pp_tff_recent($club,$m,$cfg,$now,$fetcher);
  if(!$sheet)continue;
  $used=[];
  $pool=array_merge($old['players']??[],$old['bench']??[]);
  $team=['teamId'=>(string)($club['espnId']??$club['id']??'tff-'.dc_tr_id($club['name'])),
    'formation'=>'4-2-3-1','source'=>['name'=>'TFF','status'=>'estimated','basis'=>'previous-league-sheet',
    'asOf'=>$sheet['kickoff'],'url'=>'https://www.tff.org/Default.aspx?pageID=29&macId='.$sheet['match']],
    'unavailable'=>$old['unavailable']??[],'coach'=>$old['coach']??null,'bench'=>[],'players'=>[]];
  foreach(['xi'=>'players','bench'=>'bench'] as $list=>$dest){
   $roles=$list==='xi'?['GK','RB','CB','CB','LB','DM','DM','RW','AM','LW','ST']:['GK','CB','RB','LB','DM','CM','AM','RW','LW','ST'];
   foreach($sheet[$list] as $slot=>[$id,$number,$name]){
    $role=$roles[$slot]??'CM';
    $prior=idl_match(['n'=>$name,'j'=>$number],$pool,85);
    if($prior && isset($used[$prior['id']]))$prior=null;
    if($prior)$used[$prior['id']]=true;
    $parts=explode(' ',$name);
    $short=count($parts)>1?mb_substr($name,0,1).'. '.end($parts):$name;
    $team[$dest][]=['id'=>(string)($prior['id']??'tff-'.$id),'name'=>$name,'shortName'=>$short,
      'number'=>$number,'position'=>$role,'roles'=>[$role],'naturalRoles'=>$prior['naturalRoles']??[$role],
      'providerIds'=>['tff'=>(string)$id]+($prior['providerIds']??[])]+($prior??[]);
   }
  }
  $snapshot['teams'][$i]=$team;
 }
 if(count(array_filter($snapshot['teams'],fn($t)=>count($t['players']??[])===11&&!pp_numbered_team($t)))===2)$snapshot['status']='ready';
 return $snapshot;
}

function pp_numbered_team(array $team):bool {
 foreach($team['players']??[] as $p)if(!empty($p['anonymous'])||preg_match('/^#?\d+$/',trim($p['name']??'')))return true;
 return false;
}

// Only format all-caps TFF names. Turkish and international spellings occur
// on the same sheet, so the locale of the video cannot decide how to read I.
function pp_tff_display_name(string $name):string {
 if(!preg_match('/\p{Lu}/u',$name)||preg_match('/\p{Ll}/u',$name))return $name;
 static $dotless=null;
 $dotless??=array_flip(explode(' ','AKIN ALKIŞ ALTIKARDEŞ ALTINTAŞ ANIL ANTALYALI ARICAN ASLIYÜKSEK ATINÇ AYAYDIN AYDIN AÇIL BAHADIR BAKIRBAŞ BALCI BALCIOĞLU BALTACI BARDAKCI BARIŞ BAYAZIT BAĞCI BAĞLI BUCANCIL DAĞBAŞI ELMALI FAKILI FIRAT FIRATCAN HACI HAYIR ILDIZ KALAYCI KALIN KALPAKLI KAVRAZLI KAYGISIZ KAZIMCAN KILINÇ KILIÇ KIRTAY KIZILATEŞ KIZILDAĞ KURUKALIP MATIŞLI NAZIM OVACIKLI RIDVAN SARI SARIDOĞAN SARIKAYA SATILMIŞ SAZDAĞI SAĞLIK TARIK TATLI TAŞCI TAŞKIRAN TUNALI TUZLACIK YAKIN YALIN YALÇIN YANIK YARDIM YAYIKCI YAZĞILI YAĞIZ YILDIRIM YILDIZ YILMAZ ÇAKIR ÇALIŞAN ÇALIŞKAN ÇINAR ÖZKANLI'));
 return preg_replace_callback("~[\\p{L}]+(?:['’][\\p{L}]+)*~u",static function($match)use($dotless){
  $word=$match[0];
  $tail=mb_substr($word,1);
  if(isset($dotless[$word])||preg_match('/[ÇĞİŞÜ]/u',$word))$tail=str_replace('I','ı',$tail);
  $tail=mb_strtolower(str_replace('İ','i',$tail));
  if(preg_match("~^[’']\\p{L}~u",$tail))$tail=mb_substr($tail,0,1).mb_strtoupper(mb_substr($tail,1,1)).mb_substr($tail,2);
  return mb_substr($word,0,1).$tail;
 },$name);
}

function pp_tff_display_snapshot(array $snapshot):array {
 foreach($snapshot['teams']??[] as $i=>$team){
  $tff=($team['source']['name']??'')==='TFF';
  foreach(['players','bench'] as $list)foreach($team[$list]??[] as $j=>$player){
   if(!$tff && !isset($player['providerIds']['tff']))continue;
   foreach(['name','shortName','playingName','displayName'] as $key){
    if(is_string($player[$key]??null))$snapshot['teams'][$i][$list][$j][$key]=pp_tff_display_name($player[$key]);
   }
  }
 }
 return $snapshot;
}
