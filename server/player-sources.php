<?php
declare(strict_types=1);
require_once __DIR__.'/bench-policy.php';
require_once __DIR__.'/lineup-selection.php';
/* Public, server-rendered football pages. No account, token or bypass is used. */
function pp_public_leagues():array{return ['gr.1'=>[135,'super-league'],'tr.1'=>[71,'super-lig'],'en.1'=>[47,'premier-league'],'es.1'=>[87,'laliga'],'de.1'=>[54,'bundesliga'],'it.1'=>[55,'serie'],'pt.1'=>[61,'liga-portugal'],'fr.1'=>[53,'ligue-1'],'ucl'=>[42,'champions-league'],'uel'=>[73,'europa-league'],'uecl'=>[10216,'conference-league'],'unl'=>[9806,'uefa-nations-league'],'intl'=>[114,'friendlies'] ]+(defined('DC_FEEDS')?array_replace(DC_FEEDS,[
 'tr.cup'=>[151,'turkish-cup'],'es.super'=>[139,'supercopa-de-espana'],
 'it.super'=>[222,'supercoppa'],'fr.super'=>[207,'trophee-des-champions']
]):[]);}
function pp_public_name(string $s):string{
 $s=strtr(mb_strtolower_safe($s),['ı'=>'i','ğ'=>'g','ş'=>'s','ç'=>'c','ö'=>'o','ü'=>'u','é'=>'e','è'=>'e','á'=>'a','à'=>'a','ã'=>'a','ø'=>'o','å'=>'a','æ'=>'ae','ñ'=>'n','í'=>'i','ó'=>'o','ú'=>'u']);
 $s=preg_replace('/\b(fc|cf|ac|afc|sk|fk|as|aş|calcio|club|football|futbol)\b/u',' ',$s);$s=preg_replace('/[^a-z0-9]/','',$s);
 $base=['caykurrizespor'=>'rizespor','amed'=>'amedsportif','amedsk'=>'amedsportif','amedsportiffaaliyetler'=>'amedsportif','svelversberg'=>'elversberg','scpaderborn'=>'paderborn','rcdespanyol'=>'espanyol','havre'=>'lehavre','ogcnice'=>'nice','angerssco'=>'angers','estactroyes'=>'troyes','rracing'=>'racingsantander','rcstrasbourg'=>'strasbourg','ajauxerre'=>'auxerre','galatasarayistanbul'=>'galatasaray','levanteud'=>'levante','lilleosc'=>'lille','rclens'=>'lens','ofikreta'=>'oficrete','scutorreense'=>'torreense','gnkdinamozagreb'=>'dinamozagreb','staderennais'=>'rennes','unionsaintgilloise'=>'unionstgilloise','olympiquemarseille'=>'marseille','tsghoffenheim'=>'hoffenheim','olympiquelyonnais'=>'lyon','rccelta'=>'celtavigo','rscanderlecht'=>'anderlecht','celje'=>'nkcelje','spartaprag'=>'spartaprague','omonoianicosia'=>'omonianicosia','kairat'=>'kairatalmaty','iberia'=>'iberia1999','fccopenhagen'=>'kobenhavn','brighton'=>'brightonhovealbion','interescaldes'=>'interdescaldes','scfreiburg'=>'freiburg','sinttruidensevv'=>'sttruiden','scbraga'=>'braga','kaagent'=>'gent','copenhagen'=>'kobenhavn','losc'=>'lille','losclille'=>'lille','internazionale'=>'inter','intermilan'=>'inter','bayernmunich'=>'bayernmunchen','bayernmuenchen'=>'bayernmunchen','atleticodemadrid'=>'atleticomadrid','psg'=>'parissaintgermain','manchesterunited'=>'manchesterunited','bodoglimt'=>'bodoglimt','fenerbahceistanbul'=>'fenerbahce','besiktasistanbul'=>'besiktas','vikingstavanger'=>'viking','roma'=>'roma','sportingcp'=>'sporting','slaviapraha'=>'slaviaprague','slaviaprag'=>'slaviaprague','köln'=>'koln','fckoln'=>'koln','athleticbilbao'=>'athletic'][$s]??$s;static $aliases=null;$aliases??=json_decode(file_get_contents(__DIR__.'/../assets/club-name-map-v83.json'),true);return $aliases[$base]??$base;
}
function mb_strtolower_safe(string $s):string{return function_exists('mb_strtolower')?mb_strtolower($s,'UTF-8'):strtolower(strtr($s,['İ'=>'i','Ş'=>'ş','Ğ'=>'ğ','Ü'=>'ü','Ö'=>'ö','Ç'=>'ç','É'=>'é','Á'=>'á','Ø'=>'ø','Å'=>'å']));}
function pp_public_page(string $url,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array{
 static $calls=0,$start=null;$start=$start??microtime(true);
 if(!preg_match('~^https://www\.fotmob\.com/(?:leagues/\d+/(?:table|fixtures)/[a-z0-9-]+|teams/\d+/squad/[a-z0-9-]+|matches/[a-z0-9-]+/[a-z0-9]+)$~D',$url))throw new RuntimeException('Invalid public page URL');
 $path=$cfg['storage_dir'].'/players-public-'.hash('sha256',$url).'.json';$old=pp_read($path);$at=strtotime($old['fetchedAt']??'')?:0;$ttl=str_contains($url,'/fixtures/')?300:(str_contains($url,'/leagues/')?21600:(str_contains($url,'/teams/')?900:90));
 if(!empty($cfg['_finishPoll']))$ttl=min($ttl,40);
 if($at&&$at<=$now->getTimestamp()&&$now->getTimestamp()-$at<$ttl)return $old;
 try{
  if(isset($cfg['_lineup_deadline'])&&microtime(true)>$cfg['_lineup_deadline']-1)throw new RuntimeException('Lineup deadline');
  // Matchday collection has its own small allowance. Other cron work can
  // exhaust the shared player budget before we reach the results archive.
  if(isset($cfg['_matchdayBudget'])){
   if(--$cfg['_matchdayBudget']->remaining<0)throw new RuntimeException('Matchday page budget');
  }elseif(++$calls>($cfg['players_public_budget']??8)||microtime(true)-$start>($cfg['players_public_seconds']??28))throw new RuntimeException('Public page budget');
  $net=$cfg;$net['request_timeout_seconds']=isset($cfg['_lineup_deadline'])?max(1,min(5,(int)($cfg['_lineup_deadline']-microtime(true)))):5;$net['max_download_bytes']=4000000;$net['source_hosts']=array_values(array_unique(array_merge($net['source_hosts']??[],['www.fotmob.com'])));
  $raw=$fetcher?$fetcher($url,$net):pp_fetch_raw($url,$net);
  if(!is_string($raw)||strlen($raw)>4000000||!preg_match('~<script\b[^>]*\bid=["\']__NEXT_DATA__["\'][^>]*>~',$raw,$m,PREG_OFFSET_CAPTURE))throw new RuntimeException('Public page data missing');
  // Slice the bounded script instead of backtracking over megabyte-sized JSON.
  $begin=$m[0][1]+strlen($m[0][0]);$end=stripos($raw,'</script>',$begin);if($end===false)throw new RuntimeException('Unclosed public page data');
  $doc=json_decode(substr($raw,$begin,$end-$begin),true,100,JSON_THROW_ON_ERROR);$page=$doc['props']['pageProps']??null;if(!is_array($page))throw new RuntimeException('Invalid page data');
  $out=['page'=>$page,'fetchedAt'=>$now->format(DATE_ATOM),'url'=>$url,'stale'=>false];pp_write($path,$out);return $out;
 }catch(Throwable $e){if($at&&$at<=$now->getTimestamp()&&$now->getTimestamp()-$at<21600)return array_merge($old,['stale'=>true]);throw $e;}
}
function pp_public_roles(string $formation,array $starters):?array{
 $rows=['4-3-2-1'=>[['RB','CB','CB','LB'],['CM','DM','CM'],['AM','AM'],['ST']],'4-2-3-1'=>[['RB','CB','CB','LB'],['DM','DM'],['RW','AM','LW'],['ST']],'4-3-3'=>[['RB','CB','CB','LB'],['CM','DM','CM'],['RW','ST','LW']],'4-4-2'=>[['RB','CB','CB','LB'],['RM','CM','CM','LM'],['ST','ST']],'4-1-4-1'=>[['RB','CB','CB','LB'],['DM'],['RM','CM','CM','LM'],['ST']],'4-3-1-2'=>[['RB','CB','CB','LB'],['CM','DM','CM'],['AM'],['ST','ST']],'3-5-2'=>[['CB','CB','CB'],['RWB','CM','DM','CM','LWB'],['ST','ST']],'3-4-3'=>[['CB','CB','CB'],['RWB','CM','CM','LWB'],['RW','ST','LW']],'4-4-1-1'=>[['RB','CB','CB','LB'],['RM','CM','CM','LM'],['AM'],['ST']],'4-2-2-2'=>[['RB','CB','CB','LB'],['DM','DM'],['AM','AM'],['ST','ST']],'5-3-2'=>[['RWB','CB','CB','CB','LWB'],['CM','DM','CM'],['ST','ST']],'5-4-1'=>[['RWB','CB','CB','CB','LWB'],['RM','CM','CM','LM'],['ST']],'3-4-2-1'=>[['CB','CB','CB'],['RWB','CM','CM','LWB'],['AM','AM'],['ST']],'3-4-1-2'=>[['CB','CB','CB'],['RWB','CM','CM','LWB'],['AM'],['ST','ST']],'3-1-4-2'=>[['CB','CB','CB'],['DM'],['RM','CM','CM','LM'],['ST','ST']],'4-5-1'=>[['RB','CB','CB','LB'],['RM','CM','DM','CM','LM'],['ST']],'4-2-1-3'=>[['RB','CB','CB','LB'],['DM','DM'],['AM'],['RW','ST','LW']]];
 if(!isset($rows[$formation])||count($starters)!==11)return null;
 foreach($starters as $p)if(!isset($p['verticalLayout']['x'],$p['verticalLayout']['y']))return null;
 usort($starters,fn($a,$b)=>($a['verticalLayout']['y']<=>$b['verticalLayout']['y'])?:($a['verticalLayout']['x']<=>$b['verticalLayout']['x']));
 // Fullbacks may stand higher than CBs. Sort each formation band laterally.
 $out=[];$offset=0;foreach(array_merge([['GK']],$rows[$formation])as$roles){$band=array_slice($starters,$offset,count($roles));usort($band,fn($a,$b)=>$a['verticalLayout']['x']<=>$b['verticalLayout']['x']);foreach($band as$i=>$p){$p['_role']=$roles[$i];$out[]=$p;}$offset+=count($roles);}return $out;
}
function pp_public_player(array $p,array $squad,array $existing):array{
 $id=(string)($p['id']??'');$s=$squad[$id]??[];$number=$p['shirtNumber']??$s['shirtNumber']??null;$number=is_numeric($number)?(int)$number:null;$name=trim((string)($p['name']??$s['name']??''));$dob=$s['dateOfBirth']??null;$match=null;
 foreach($existing as$e){$nameMatch=pp_public_name($e['name']??$e['displayName']??'')===pp_public_name($name);$birthMatch=$dob&&substr($e['dateOfBirth']??'',0,10)===$dob;$num=$e['number']??$e['jersey']??null;
  if(($nameMatch&&(!$dob||empty($e['dateOfBirth'])||$birthMatch)&&($number===null||$num===null||(int)$num===$number))||($birthMatch&&$number!==null&&$num!==null&&(int)$num===$number)){$match=$e;break;}}
 $espnOnly=str_starts_with($id,'espn-');$usedId=$match['id']??($espnOnly?substr($id,5):('fm-'.$id));$parts=preg_split('/\s+/u',$name);$short=count($parts)>1?(function_exists('mb_substr')?mb_substr($parts[0],0,1,'UTF-8'):preg_replace('/^(.).*$/us','$1',$parts[0])).'. '.end($parts):$name;
 return array_merge($match??[],['id'=>(string)$usedId,'name'=>$name,'shortName'=>$short,'number'=>$number,'dateOfBirth'=>$dob,'positionIdsDesc'=>$s['positionIdsDesc']??$p['positionIdsDesc']??null,'availability'=>pp_lineup_doubtful($s)?'doubtful':(pp_lineup_out($s)?'unavailable':'not-flagged'),'availabilityEvidence'=>pp_lineup_doubtful($s)?['source'=>'FotMob','expectedReturn'=>$s['injury']['expectedReturn']??null]:null,'seasonMinutes'=>$s['minutesPlayed']??$s['minutes']??null,'seasonStarts'=>$s['seasonStarts']??$p['seasonStarts']??$match['seasonStarts']??null,'appearances'=>$s['appearances']??null,'rating'=>$s['rating']??null,'naturalRoles'=>pp_lineup_natural_roles($s?:$p),'roles'=>[$p['_role']??'MID'],'position'=>$p['_role']??'MID','providerIds'=>['fotmob'=>$espnOnly?null:$id,'espn'=>str_starts_with((string)$usedId,'fm-')?null:(string)$usedId],'captain'=>(bool)($p['isCaptain']??$p['captain']??false),'portrait'=>$match['portrait']??('portrait.php?id='.$usedId),'appearance'=>$match['appearance']??null]);
}
function pp_public_repair(array $xi,array $squad,array $unavailable,bool $inferPositions=false):?array{
 $byId=[];foreach($xi as$p)$byId[(string)$p['id']]=$p;$pool=[];
 foreach($squad as$aid=>$a){$id=(string)($a['id']??$aid);if((isset($unavailable[$id])&&!pp_lineup_doubtful($a))||pp_lineup_out($a))continue;$p=array_merge($byId[$id]??[],$a,['id'=>$a['id']??$aid]);if(!is_numeric($p['shirtNumber']??null))continue;if(!pp_lineup_natural_roles($p)&&isset($byId[$id]['_role']))$p['naturalRoles']=[$byId[$id]['_role']];$pool[$id]=$p;}
 if($inferPositions)return pp_lineup_fit(array_column($xi,'_role'),array_values($pool),$xi);
 // Exact match predictions may deliberately use a false nine; repair absences only.
 $out=$xi;$missing=[];foreach($xi as$i=>$p){$id=(string)$p['id'];if(isset($pool[$id])){unset($pool[$id]);continue;}$missing[$i]=$p;}if(!$missing)return $out;
 $repair=pp_lineup_fit(array_column(array_values($missing),'_role'),array_values($pool),array_values($missing));if(!$repair)return null;$j=0;foreach($missing as$i=>$p)$out[$i]=$repair[$j++];return $out;
}
function pp_public_enrich(array $m,array $teams,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array{
 $none=['teams'=>$teams,'venue'=>null,'source'=>null];$league=pp_public_leagues()[$m['competitionId']??'']??null;if(!$league)return $none;
 try{
  $index=pp_public_page('https://www.fotmob.com/leagues/'.$league[0].'/table/'.$league[1],$cfg,$now,$fetcher);$page=$index['page'];$season=(int)$now->format('Y')-((int)$now->format('n')<7?1:0);
  if((int)($page['details']['id']??0)!==$league[0]||substr($page['details']['latestSeason']??'',0,4)!==(string)$season)return $none;
  $event=null;foreach($page['fixtures']['allMatches']??[]as$e){$time=strtotime($e['status']['utcTime']??'');if($time&&abs($time-(strtotime($m['kickoff']??'')?:0))<61&&pp_public_name($e['home']['name']??'')===pp_public_name($m['home']['name']??'')&&pp_public_name($e['away']['name']??'')===pp_public_name($m['away']['name']??'')){$event=$e;break;}}
  if(!$event)return $none;$path=explode('#',$event['pageUrl']??'')[0];$data=pp_public_page('https://www.fotmob.com'.$path,$cfg,$now,$fetcher);$p=$data['page'];$g=$p['general']??[];
  if((string)($g['matchId']??'')!==(string)$event['id']||(int)($g['parentLeagueId']??$g['leagueId']??0)!==$league[0]||abs((strtotime($g['matchTimeUTCDate']??'')?:0)-(strtotime($m['kickoff']??'')?:0))>=61)return $none;
  foreach(['home','away']as$i=>$side)if((string)($g[$side.'Team']['id']??'')!==(string)($event[$side]['id']??''))return $none;
  $lineup=$p['content']['lineup']??[];$actual=in_array($lineup['lineupType']??'',['standard','confirmed'],true);$before=$now->getTimestamp()<(strtotime($m['kickoff']??'')?:0);
  foreach(['home','away']as$i=>$side){try{
   if(($teams[$i]['source']['status']??'')==='provider-lineup'&&!$actual)continue;
   if(in_array($teams[$i]['source']['name']??'',['Misli','Mackolik'],true)&&($teams[$i]['source']['status']??'')==='provider-predicted'&&!$actual&&!($teams[$i]['source']['stale']??false)&&$now->getTimestamp()-(strtotime($teams[$i]['source']['asOf']??'')?:0)<900)continue;
   if(($teams[$i]['source']['name']??'')==='Nesine'&&count($teams[$i]['players']??[])===11&&!$actual&&($lineup['lineupType']??'')!=='predicted')continue;
   $teamId=(string)$event[$side]['id'];$raw=$lineup[$side.'Team']??['id'=>$teamId];if((string)($raw['id']??'')!==$teamId)continue;
   $teamPath='/teams/'.$teamId.'/squad/'.preg_replace('/[^a-z0-9-]/','-',strtolower($side==='home'?$event['home']['name']:$event['away']['name']));$teamDoc=['page'=>[],'fetchedAt'=>$data['fetchedAt'],'stale'=>true];try{$teamDoc=pp_public_page('https://www.fotmob.com'.$teamPath,$cfg,$now,$fetcher);}catch(Throwable $e){}$team=$teamDoc['page']['fallback']['team-'.$teamId]??[];
   if($team&&((string)($team['details']['id']??'')!==$teamId||substr($team['details']['latestSeason']??'',0,4)!==(string)$season))continue;
   $squad=[];$coach=$raw['coach']??null;foreach($team['squad']['squad']??[]as$group){if(($group['title']??'')==='coach'){$coach=$coach??($group['members'][0]??null);continue;}foreach($group['members']??[]as$a)$squad[(string)$a['id']]=$a;}
   $er=[];$existing=$teams[$i]['players']??[];$code=pp_players_code($m);try{$er=pp_players_json('https://site.api.espn.com/apis/site/v2/sports/soccer/'.$code.'/teams/'.($m[$side]['espnId']??'').'/roster',$cfg,$now,$fetcher);if((string)($er['team']['id']??'')!==(string)($m[$side]['espnId']??'')){$er=[];throw new RuntimeException('Roster team mismatch');}foreach($er['athletes']??[]as$a)$existing[]=['id'=>(string)$a['id'],'name'=>$a['displayName']??$a['fullName']??'','number'=>is_numeric($a['jersey']??null)?(int)$a['jersey']:null,'dateOfBirth'=>$a['dateOfBirth']??null];}catch(Throwable $e){}
   $xi=pp_public_roles((string)($raw['formation']??''),$raw['starters']??[]);$derived=!$actual&&($lineup['lineupType']??'')!=='predicted';
   if(!$xi){$raw=$team['overview']['lastLineupStats']??[];$xi=pp_public_roles((string)($raw['formation']??''),$raw['starters']??[]);$derived=true;if(!$xi)continue;}
   $unavailable=[];foreach($lineup[$side.'Team']['unavailable']??[]as$a)if(!pp_lineup_doubtful($a))$unavailable[(string)$a['id']]=true;
   if(!empty($teams[$i]['nesineRoster']))foreach($squad as $aid=>$a)$squad[$aid]=pp_nesine_participation($a,$teams[$i]['nesineRoster']);
   if(!$actual&&$squad){$repair=pp_public_repair($xi,$squad,$unavailable,$derived);if(!$repair)continue;if(array_column($repair,'id')!==array_column($xi,'id'))$derived=true;$xi=$repair;}$players=[];foreach($xi as$a)$players[]=pp_public_player($a,$squad,$existing);if(count($players)!==11)continue;
   if(!$before&&!empty($teams[$i]['players'])){foreach($teams[$i]['players']as&$e){foreach($players as$a)if($a['id']===$e['id']){$e['name']=$a['name'];$e['shortName']=$a['shortName'];}}unset($e);$players=$teams[$i]['players'];}
   $selected=array_fill_keys(array_map(fn($a)=>(string)($a['providerIds']['fotmob']??''),$players),true);$bench=[];if(!$squad&&!empty($er['athletes']))foreach($er['athletes']as$a){if(!($a['injured']??false)&&!in_array(strtolower($a['status']['type']??'active'),['inactive','injured','suspended','out'],true))$squad['espn-'.$a['id']]=['id'=>'espn-'.$a['id'],'name'=>$a['displayName']??$a['fullName']??'','shirtNumber'=>$a['jersey']??null,'dateOfBirth'=>isset($a['dateOfBirth'])?substr($a['dateOfBirth'],0,10):null,'positionIdsDesc'=>$a['position']['abbreviation']??null];}$rawSubs=$lineup[$side.'Team']['subs']??[];$benchActual=!empty($rawSubs)&&$actual;
   foreach($rawSubs?:array_values($squad)as$a){$sid=(string)$a['id'];if(isset($selected[$sid])||in_array(pp_public_name($a['name']??''),array_map(fn($b)=>pp_public_name($b['name']),$players),true)||(!$benchActual&&(isset($unavailable[$sid])||pp_lineup_out($squad[$sid]??[])))||!is_numeric($a['shirtNumber']??null))continue;$bench[]=pp_public_player($a,$squad,$existing);}
   $recentBench=[];foreach($team['overview']['lastLineupStats']['subs']??[]as$sub)$recentBench[(string)($sub['id']??'')]=true;$bench=pp_bench_select($bench,$players,$m['competitionId'], $benchActual,$recentBench,$benchActual?null:pp_bench_travel($m,$side));$captain=null;foreach($players as$a)if($a['captain']??false)$captain=$a['id'];
   $teams[$i]=array_merge($teams[$i]??[],['teamId'=>(string)($m[$side]['espnId']??''),'formation'=>$raw['formation'],'players'=>$players,'bench'=>$bench,'coach'=>$coach?['id'=>'fm-'.($coach['id']??''),'name'=>$coach['name'],'source'=>'FotMob current team/match']:null,'captainId'=>$captain??($teams[$i]['captainId']??null),'source'=>['selectionVersion'=>PP_LINEUP_SELECTION_VERSION,'selectionBasis'=>$actual?'exact-match-confirmed':($derived?'natural-role-repair-of-recent-XI':'exact-match-probable'),'name'=>'FotMob','status'=>$actual?'provider-lineup':($derived?'estimated-from-recent-start':'provider-predicted'),'asOf'=>$data['fetchedAt'],'url'=>$data['url'],'stale'=>$data['stale']||$teamDoc['stale'],'benchStatus'=>$benchActual?'match-bench':'club-roster-reserves','recentBenchIds'=>array_keys($recentBench),'benchAsOf'=>$teamDoc['fetchedAt'],'providerTeamId'=>$teamId]]);
  }catch(Throwable $e){/* Preserve the last validated team if this provider is incomplete. */}}
  $v=$p['content']['matchFacts']['infoBox']['Stadium']??null;$venue=!empty($v['name'])?['fullName'=>$v['name'],'city'=>$v['city']??null,'country'=>$v['country']??null,'source'=>'FotMob exact match']:null;
  $teams=pp_bench_snapshot(['teams'=>$teams],$m)['teams'];return ['teams'=>$teams,'venue'=>$venue,'source'=>['name'=>'FotMob','url'=>$data['url'],'asOf'=>$data['fetchedAt']]];
 }catch(Throwable $e){return $none;}
}
