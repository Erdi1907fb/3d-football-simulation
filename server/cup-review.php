<?php
declare(strict_types=1);
require_once __DIR__.'/finished-matches.php';

const DC_FEEDS=[
    'sa.super'=>[10074,'super-cup'],
    'tr.cup'=>[151,'cup'],'tr.super'=>[166,'super-cup'],
    'en.fa'=>[132,'fa-cup'],'en.efl'=>[133,'efl-cup'],'en.shield'=>[247,'community-shield'],
    'es.cup'=>[138,'copa-del-rey'],'es.super'=>[139,'super-cup'],
    'de.cup'=>[209,'dfb-pokal'],'de.super'=>[8924,'super-cup'],
    'it.cup'=>[141,'coppa-italia'],'it.super'=>[222,'super-cup'],
    'fr.cup'=>[134,'coupe-de-france'],'fr.super'=>[207,'super-cup'],
    'gr.1'=>[135,'super-league'],'sa.1'=>[536,'saudi-pro-league'],
    'nl.1'=>[57,'eredivisie'],'be.1'=>[40,'belgian-pro-league'],
    'sco.1'=>[64,'premiership']
];
// Leagues followed through their public calendar: weekly rounds, no legs, no knockout rules.
const DC_LEAGUES=['gr.1','sa.1','nl.1','be.1','sco.1'];

function dc_round(string $raw):?string {
    $raw=strtolower(trim($raw));
    if(preg_match('/^(\d+)(?:st|nd|rd|th)?(?: round)?$/',$raw,$m))return 'round-'.$m[1];
    if(preg_match('/^group stage.*?([0-9]+)$/',$raw,$m))return 'group-'.$m[1];
    return match($raw){
        '1/2','semi-finals','semifinals'=>'semi-final','1/4','quarter-finals','quarterfinals'=>'quarter-final',
        '1/8','8th finals','round of 16'=>'round-of-16','1/16','16th finals','round of 32'=>'round-of-32',
        '1/32','32nd finals','round of 64'=>'round-of-64','1/64','64th finals'=>'round-of-128',
        'final'=>'final','preliminary round'=>'preliminary',default=>null
    };
}
function dc_calendar(string $comp,array $events):array {
    $out=[];$pairs=[];
    foreach($events as $e){
        $league=in_array($comp,DC_LEAGUES,true);$week=(string)($e['round']??'');
        $round=$league&&ctype_digit($week)&&(int)$week>0?'week-'.(int)$week:dc_round($week);$id=$e['id']??null;
        if(!$round||!$id)continue;
        $e['stage']=$round;$e['kick']=strtotime($e['status']['utcTime']??'')?:0;
        $out[$id]=$e;
        $pairs[$round][$e['home']['id'].'-'.$e['away']['id']]=$id;
    }
    foreach($out as $id=>&$e){
        $r=$e['stage'];if(str_starts_with($r,'week-'))continue;
        $rev=$pairs[$r][$e['away']['id'].'-'.$e['home']['id']]??null;
        if($rev && $rev!=$id && $e['kick'] && $out[$rev]['kick'] && $out[$rev]['kick']!==$e['kick'])
            $e['stage'].=$e['kick']<$out[$rev]['kick']?'-leg-1':'-leg-2';
        elseif($r==='semi-final'&&in_array($comp,['en.efl','es.cup','it.cup'],true))$e['stage'].='-leg-1';
    }
    return $out;
}
function dc_same(string $a,string $b):bool {
    $strip=static fn($s)=>preg_replace('/^(?:US|SSC|ACF|ASD|UD|CD|CF|RC|Real) +/iu','',$s);
    return fm_same($a,$b)||fm_same($strip($a),$strip($b));
}
function dc_match(array $events,array $p):?array {
    $hits=[];$kick=strtotime($p['kickoff']??'');
    foreach($events as $e){
        if(!$kick||abs($kick-$e['kick'])>7200)continue;
        foreach(['home','away'] as $side){
            $label=$p[$side]['name']??'';
            if(($p['competitionId']??'')==='sa.super'){
                $label=match(idl_fold($label)){'ahli saudi'=>'Al Ahli','al nassr'=>'Al Nassr FC',default=>$label};
            }
            if(!dc_same($label,$e[$side]['name']??'')&&!dc_same($label,$e[$side]['shortName']??''))continue 2;
        }
        $hits[]=$e;
    }
    return count($hits)===1?$hits[0]:null;
}
function dc_final(array $e,string $comp,array $cfg,DateTimeImmutable $now,?callable $fetcher):?array {
    $s=$e['status'];$code=$s['reason']['short']??'';
    if(empty($s['finished'])||!empty($s['awarded'])||!empty($s['cancelled'])||$e['kick']+5400>$now->getTimestamp())return null;
    $score=null;
    if($code==='FT'&&preg_match('/^(\d+)\s*-\s*(\d+)$/D',$s['scoreStr']??'',$m))$score=fr_score([(int)$m[1],(int)$m[2]]);
    if(in_array($code,['AET','Pen'],true)){
        // A shootout or extra-time score is never a 90-minute result.
        $path=explode('#',$e['pageUrl']??'')[0];
        $page=pp_public_page('https://www.fotmob.com'.$path,$cfg,$now,$fetcher)['page'];
        if(($page['general']['matchId']??null)!=$e['id']||empty($page['general']['finished']))return null;
        foreach(['home','away'] as $side)if(($page['general'][$side.'Team']['id']??null)!=$e[$side]['id'])return null;
        foreach($page['content']['matchFacts']['events']['events']??[] as $ev)
            if(($ev['type']??'')==='Half'&&(int)($ev['time']??0)===90&&($ev['halfStrShort']??'')==='FT')
                $score=fr_score([$ev['homeScore']??null,$ev['awayScore']??null]);
    }
    return $score?['score'=>$score,'source'=>'FotMob 90','providerId'=>(string)$e['id'],'eventId'=>null,'stats'=>null,'finish'=>$code]:null;
}
function dc_review(array $cfg,string $comp,DateTimeImmutable $now,?callable $fetcher=null,?callable $results=null):array {
    if(!isset(DC_FEEDS[$comp]))throw new InvalidArgumentException('Unknown cup');
    $dir=$cfg['storage_dir'];$file="$dir/forecast-review-$comp.json";$lock=fopen($file.'.lock','c');
    if(!$lock)return ['status'=>'locked'];
    if(!flock($lock,LOCK_EX|LOCK_NB)){fclose($lock);return ['status'=>'locked'];}
    try{
        $state=pp_read("$dir/state.json");$cut=$now->getTimestamp();
        $preds=array_filter($state['predictions']??[],fn($p)=>($p['competitionId']??'')===$comp&&abs((strtotime($p['kickoff']??'')?:0)-$cut)<100*86400);
        if(!$preds)return ['status'=>'idle'];
        $calendar=fm_league_index($cfg,$comp,$now,$fetcher);
        $events=dc_calendar($comp,$calendar);
        if(!$events)throw new RuntimeException('Cup fixtures unavailable');
        $records=[];$target=[];$roundMap=[];
        foreach($preds as $p){
            $event=dc_match($events,$p);
            if(!$event)continue;
            $roundMap[$p['id']]=$event['stage'];
            $target[$event['stage']]=$p['season'];
            $prior=fr_snapshot($p,$event['kick']);
            if(!isset($records[$event['id']])||($prior['at']??0)>($records[$event['id']][1]['at']??0))
                $records[$event['id']]=[$p,$prior];
        }
        if(!$records)return ['status'=>'unmatched'];
        pp_write("$dir/cup-stages-$comp.json",$roundMap+pp_read("$dir/cup-stages-$comp.json"));
        $season=max($target);
        $data=pp_read($file,['rounds'=>[],'partial'=>[],'models'=>[]]);
        if(!empty($data['season'])&&$data['season']!==$season){
            if($season<$data['season'])return ['status'=>'older'];
            pp_write("$dir/forecast-review-$comp-".$data['season'].'.json',$data);
            $data=['rounds'=>[],'partial'=>[],'models'=>[]];
        }
        $weekEnd=static function(array $games):int{$k=array_column($games,'kick');sort($k);return $k[intdiv(count($k),2)]??0;};
        $data['season']=$season;$groups=[];$days=[];$changed=false;
        foreach($events as $e)if(($target[$e['stage']]??null)===$season)$groups[$e['stage']][]=$e;
        foreach($groups as $key=>$games){
            $old=$data['rounds'][$key]??$data['partial'][$key]??[];
            $previous=array_column($old['matches']??[],null,'providerId');
            $minimum=match(explode('-leg-',$key)[0]){
                'final'=>1,'semi-final'=>2,'quarter-final'=>4,'round-of-16'=>8,'round-of-32'=>16,
                default=>1
            };
            $pending=max(0,$minimum-count($games));$void=$finished=0;$rows=[];
            foreach($games as $e){
                $id=$e['id'];$at=$e['kick'];$s=$e['status'];
                if(!empty($s['cancelled'])||!empty($s['awarded'])){$void++;continue;}
                [$p,$prior]=$records[$id]??[null,null];
                $prev=$previous[$id]??null;
                $actual=null;
                // A fixture moved out of its week must not keep the whole week open. It joins the round once played.
                if(in_array($comp,DC_LEAGUES,true)&&empty($s['finished'])&&(!$at||!empty($s['postponed'])||$at>$weekEnd($games)+5*86400)){$void++;continue;}
                if($at && $at+5400<=$cut && empty($s['postponed'])){
                    try{$actual=dc_final($e,$comp,$cfg,$now,$fetcher);}catch(Throwable $ignore){}
                    if(!$actual&&!empty($s['finished']))$actual=$prev['result']??null;
                    if($p && $cut-$at<30*86400 && (!$actual||empty($prev['result']['stats']))){
                        $day=pp_bulletin_day(new DateTimeImmutable('@'.$at));
                        if(!isset($days[$day])&&count($days)<4){
                            $days[$day]=[];
                            try{$days[$day]=($results?$results($day):idd_results($cfg,$day,$now))['events']??[];}catch(Throwable $ignore){}
                        }
                        $ir=fr_result($p,$days[$day]??[],(string)($p['source']['eventId']??''),$at);
                        if($ir&&$actual&&$ir['score']===$actual['score']){
                            $actual['stats']=$ir['stats'];$actual['eventId']=$ir['eventId'];
                        }
                        elseif($ir&&!$actual&&empty($s['finished'])&&empty($s['postponed'])&&
                            !empty($p['source']['eventId'])&&(string)$p['source']['eventId']===$ir['eventId'])$actual=$ir;
                    }
                }
                if($actual){
                    $actual['eventId']??=$p['source']['eventId']??$prev['result']['eventId']??null;
                    if(!$actual['stats']&&$actual['score']===($prev['result']['score']??null))$actual['stats']=$prev['result']['stats'];
                    $finished++;
                }else $pending++;
                $rows[]=['providerId'=>$id,'home'=>$p['home']['name']??$e['home']['name'],'away'=>$p['away']['name']??$e['away']['name'],
                    'kickoff'=>$at,'prediction'=>$prev['prediction']??$prior,'result'=>$actual];
            }
            if(!$finished)continue;
            $rows=vr_attach($rows,$dir,$comp);
            // New fixtures added to a previously complete provider calendar must reopen that round.
            if($pending && isset($data['rounds'][$key]) && count($games)>count($previous)+($old['void']??0)){
                unset($data['rounds'][$key]);$changed=true;
            }
            if(isset($data['rounds'][$key])&&count($games)<count($previous))continue;
            $round=['round'=>$key,'season'=>$season,'matches'=>$rows,'expected'=>max($minimum-$void,count($rows)),'void'=>$void,'buildVersion'=>pp_build_version(),
                'completedAfter'=>max(array_map(fn($r)=>$r['result']?$r['kickoff']+5400:0,$rows))];
            if($pending){
                if(!isset($data['rounds'][$key]))$data['partial'][$key]=$round;
                continue;
            }
            if(isset($data['rounds'][$key])&&$old['matches']===$rows)continue;
            unset($data['partial'][$key]);
            $data['rounds'][$key]=$round+['evaluatedAt'=>$now->format(DATE_ATOM),'summary'=>fr_metrics($rows),'videoSummary'=>vr_metrics($rows),
                'lessons'=>fr_round_lessons($rows),'teams'=>fr_team_reports($rows),'earlyAssessment'=>fr_early_assessment($rows),
                'studio'=>fr_studio_metrics($rows,$dir)];
            $changed=true;
        }
        if($changed)fr_train_closed($data,$now);
        pp_write($file,$data);
        // Reuse this exact provider snapshot. Never wait for the archive rotation
        // or let a video detail outage block an already verified review.
        if ($data['rounds'] || $data['partial']) {
            try {
                fm_collect_days(['_finishDeadline'=>microtime(true)+6]+$cfg,$comp,$now,$fetcher,$calendar);
            } catch (Throwable $e) { error_log('Cup video archive '.$comp.': '.$e->getMessage()); }
        }
        if($changed)$GLOBALS['fr_epoch'][$dir]=($GLOBALS['fr_epoch'][$dir]??0)+1;
        return ['status'=>'checked','competition'=>$comp,'closed'=>count($data['rounds']),'inProgress'=>count($data['partial'])];
    }finally{fclose($lock);}
}
function dc_latest(array $data):?array{
    $all=($data['rounds']??[])+($data['partial']??[]);
    if(!$all)return null;
    uasort($all,fn($a,$b)=>$a['completedAfter']<=>$b['completedAfter']);
    $last=end($all);
    return fr_public_round($last)+['expected'=>$last['expected']??count($last['matches']),'inProgress'=>!isset($last['evaluatedAt'])];
}

// Rotate by last attempt rather than minute modulo, even when hPanel runs every 5/15 minutes.
function dc_tick(array $cfg,DateTimeImmutable $now):array{
    $dir=$cfg['storage_dir'];$ts=$now->getTimestamp();
    $path="$dir/cup-checks.json";$times=pp_read($path);$due=[];
    foreach(pp_read("$dir/state.json")['predictions']??[] as $p){
        $id=$p['competitionId']??'';
        if(!isset(DC_FEEDS[$id]))continue;
        $age=$ts-(strtotime($p['kickoff']??'')?:0);
        if($age>95*86400||$age < -8*86400)continue;
        $period=$age>=5400&&$age<86400?240:($age>7*86400?43200:1800);
        $gap=($ts-($times[$id]??0))/$period;
        if($gap>=1)$due[$id]=max($due[$id]??0,$gap);
    }
    if(!$due)return ['status'=>'idle'];
    arsort($due);$comp=array_key_first($due);
    $times[$comp]=$ts;pp_write($path,$times);
    return dc_review($cfg,$comp,$now);
}

function dc_squad(array $page,int $id,int $year,array $xi):?array{
    $team=$page['fallback']['team-'.$id]??$page;
    if(($team['details']['id']??0)!=$id||(int)substr($team['details']['latestSeason']??'',0,4)!==$year)return null;
    $players=[];$known=[];$total=0;
    foreach($team['squad']['squad']??[] as $group){
        if(($group['title']??'')==='coach')continue;
        foreach($group['members']??[] as $p){
            if(empty($p['name'])||empty($p['id'])||isset($players[$p['id']]))continue;
            $v=$p['transferValue']??null;
            if(!is_numeric($v)||$v<=0||$v>1e9)$v=null;
            if($v!==null){$known[]=$v;$total+=$v;}
            $players[$p['id']]=['name'=>$p['name'],'value'=>$v,'goals'=>$p['goals']??null,
                'assists'=>$p['assists']??null,'rating'=>$p['rating']??null,'position'=>$p['positionIdsDesc']??null];
        }
    }
    $n=count($known);
    if($n<14||$n<count($players)*.7)return null;
    $starters=[];
    if(count($xi)===11)foreach($xi as $p){
        $name=pp_public_name($p['name']??$p['n']??'');
        $hit=array_filter($players,fn($r)=>$name!==''&&pp_public_name($r['name'])===$name);
        if(count($hit)===1&&reset($hit)['value'])$starters[array_key_first($hit)]=reset($hit);
    }
    return ['teamId'=>$id,'players'=>$players,'known'=>$n,'coverage'=>$n/count($players),'knownValue'=>$total,
        'xiCount'=>count($starters),'xiKnownValue'=>array_sum(array_column($starters,'value')),
        'xiIds'=>array_keys($starters),'rating'=>array_values(array_filter(array_column($starters,'rating'),fn($v)=>is_numeric($v)&&$v>0&&$v<=10))];
}
function dc_value_factor(string $dir,array $m,int $cut):?array{
    if(!preg_match('/^[a-f0-9]{24}$/D',$m['id']??''))return null;
    $doc=pp_read("$dir/squad-values-".$m['id'].'.json');
    $ts=$doc['at']??0;
    if(!$ts||$ts>$cut||$cut-$ts>2*86400||($doc['kickoff']??null)!==$m['kickoff'])return null;
    $a=$doc['home'];$b=$doc['away'];
    if($a['teamId']===$b['teamId'])return null;
    // Compare the same number of players. Unpriced squad members are not assigned a zero value.
    $n=min(20,$a['known'],$b['known']);
    $value=static function($s)use($n){$vs=array_column($s['players'],'value');rsort($vs,SORT_NUMERIC);return array_sum(array_slice($vs,0,$n));};
    $squadRatio=log($value($a)/$value($b));
    $xi=min($a['xiCount'],$b['xiCount'])>=9;
    $ratio=$xi?.35*$squadRatio+.65*log(($a['xiKnownValue']/$a['xiCount'])/($b['xiKnownValue']/$b['xiCount'])):$squadRatio;
    $rating=0;
    if(min(count($a['rating']),count($b['rating']))>=9){
        $avg=fn($s)=>array_sum($s['rating'])/count($s['rating']);
        $rating=.006*tanh(($avg($a)-$avg($b))/.5);
    }
    $confidence=min($a['coverage'],$b['coverage'])*($xi?1:.55);
    $log=$confidence*(.018*tanh($ratio/1.8)+$rating);
    return ['at'=>$ts,'source'=>'FotMob','log'=>$log,'matchedXI'=>$xi,'compared'=>$n,'confidence'=>$confidence,
        'home'=>array_diff_key($a,['players'=>1,'rating'=>1]),'away'=>array_diff_key($b,['players'=>1,'rating'=>1])];
}
function dc_warm_values(array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array{
    $dir=$cfg['storage_dir'];$ts=$now->getTimestamp();
    $path="$dir/squad-checks.json";$checks=array_filter(pp_read($path),fn($t)=>$t>$ts);
    $due=[];
    foreach(pp_read("$dir/state.json")['predictions']??[] as $p){
        $kick=strtotime($p['kickoff']??'');
        if(!fr_supported($p['competitionId']??'')||$kick<=$ts||$kick>$ts+8*86400||isset($checks[$p['id']]))continue;
        $due[]=$p;
    }
    if(!$due)return ['status'=>'idle'];
    usort($due,fn($a,$b)=>strcmp($a['kickoff'],$b['kickoff']));
    $p=$due[0];$id=$p['id'];$comp=$p['competitionId'];
    $checks[$id]=$ts+3600;pp_write($path,$checks);
    $doc=['at'=>$ts,'kickoff'=>$p['kickoff']];
    $lineups=pp_read("$dir/players-match-$id.json")['teams']??[];
    $eid=(int)($p['source']['eventId']??$p['analysis']['iddaa']['eventId']??0);
    if($eid){
        $query=iq_paths($eid)['lineup'];
        $xi=idd_get_many([$query],$cfg,$now,900,'iq_compact',$fetcher)[$query]['data']??[];
    }
    $event=null;
    foreach(['home','away'] as $i=>$side){
        $entry=pp_club_entry($p[$side])??idl_club_entry($p[$side],'',isset(DC_FEEDS[$comp])?substr($comp,0,2).'.1':$comp);
        if(empty($entry['fotmobId'])||empty($entry['url'])){
            $event??=dc_match(dc_calendar($comp,fm_league_index($cfg,$comp,$now,$fetcher)),$p);
            if(!$event)return ['status'=>'team-unmatched'];
            $team=$event[$side];
            $slug=trim(preg_replace('/[^a-z0-9]+/','-',iq_fold($team['name'])),'-');
            $entry=['fotmobId'=>$team['id'],'url'=>'https://www.fotmob.com/teams/'.$team['id'].'/squad/'.$slug];
        }
        $source=pp_public_page($entry['url'],$cfg,$now,$fetcher);
        if(!empty($source['stale'])||strtotime($source['fetchedAt'])>$ts)return ['status'=>'stale'];
        $doc['sources'][$side]=['url'=>$entry['url'],'asOf'=>$source['fetchedAt']];
        $list=$lineups[$i]['players']??[];
        if(count($xi[$side]['p']??[])===11&&dc_same($xi[$side]['n'],$p[$side]['name']))$list=$xi[$side]['p'];
        $doc[$side]=dc_squad($source['page'],(int)$entry['fotmobId'],(int)$p['season'],$list);
        if(!$doc[$side])return ['status'=>'insufficient'];
    }
    pp_write("$dir/squad-values-$id.json",$doc);
    $checks[$id]=$ts+(strtotime($p['kickoff'])-$ts<10800?1800:21600);pp_write($path,$checks);
    return ['status'=>'ready','fixture'=>$id];
}

/** Resolve domestic levels from dated league games only. Never infer relegation
 * or a low level from a missing club, badge, price or empty history. */
function dc_level(array $book,string $country,int $cut):?array {
    $levels=[
        'tr'=>['super lig|trendyol super lig','1 lig|tff 1 lig|trendyol 1 lig','2 lig|tff 2 lig','3 lig|tff 3 lig'],
        'en'=>['premier league|premier lig','championship|efl championship','league one|efl league one|lig 1|1 lig','league two|efl league two|lig 2|2 lig','national league'],
        'es'=>['laliga|la liga|primera division','segunda division|laliga 2|laliga2|laliga hypermotion','primera federacion|primera rfef','segunda federacion|segunda rfef','tercera federacion|tercera rfef'],
        'de'=>['bundesliga','2 bundesliga|bundesliga 2','3 liga','regionalliga','oberliga'],
        'it'=>['serie a','serie b','serie c','serie d'],
        'fr'=>['ligue 1','ligue 2','national|championnat national','national 2','national 3']
    ];
    $prefix=['tr'=>'turkiye','en'=>'ingiltere','es'=>'ispanya','de'=>'almanya','it'=>'italya','fr'=>'fransa'];
    if(!isset($levels[$country]))return null;
    $samples=[];
    foreach($book['competitions']??[] as $group){
        if(($group['kind']??'other')!=='other')continue;
        $name=str_replace("\u{0307}",'',iq_fold($group['name']??''));
        $name=trim(preg_replace('/[^a-z0-9]+/',' ',$name));
        $name=preg_replace('/^'.$prefix[$country].' /','',$name);
        $name=preg_replace('/ (?:group|grup|grupo|girone) [a-z0-9]+$/','',$name);
        foreach($levels[$country] as $i=>$labels){
            if(!in_array($name,explode('|',$labels),true) && !($i===0 && ($group['key']??'')===$country.'.1'))continue;
            foreach($group['matches']??[] as $game){
                $at=(int)($game['t']??0);
                if($at>0 && $at>$cut-120*86400 && $at<=$cut-3*3600)$samples[$at]=$i+1;
            }
        }
    }
    krsort($samples);
    $recent=array_slice($samples,0,8);
    if(count($recent)<2 || $recent[0]!==$recent[1])return null;
    return ['tier'=>$recent[0],'games'=>count(array_keys($recent,$recent[0],true))];
}

function dc_level_adjustment(array $match,int $cut):?array {
    $id=$match['competitionId']??'';
    if(!isset(DC_FEEDS[$id]))return null;
    $books=$match['analysis']['iddaa']['notebooks']??[];
    foreach(['home','away'] as $side){
        $level[$side]=dc_level($books[$side]??[],substr($id,0,2),$cut);
        $row=$match['analysis']['cupStandings'][$side]??null;
        if($id==='tr.cup' && $row && (!$level[$side]||$level[$side]['tier']===$row['tier']))$level[$side]=$row;
        if(!$level[$side])return null;
    }
    $gap=$level['away']['tier']-$level['home']['tier'];
    if(!$gap && ($id!=='tr.cup'||!isset($level['home']['rank'],$level['away']['rank'])))return null;
    // A prior on the log rate ratio. Prices already reflect divisions.
    $weight=$match['quality']['inputs']['marketWeight']??null;
    if($weight===null)$weight=isset($match['authorizedInputs']['marketOdds']) && pp_market_valid($match['authorizedInputs']['marketOdds'])?.65:0;
    $coverage=min(1,min($level['home']['games'],$level['away']['games'])/5);
    $shift=max(-.82,min(.82,.28*$gap))*(.5+.5*$coverage)*(1-min(1,max(0,$weight)))**2;
    if($id==='tr.cup'){
        // Relative position is an intra-division signal. A second-division leader
        // closes part of the gap, but is never ranked first in the top flight.
        $position=static fn($row)=>isset($row['rank']) ? (.5-($row['rank']-1)/max(1,$row['teams']-1))*min(1,$row['games']/12):0.;
        $trust=1-max(0,min(1,$weight));
        $shift=max(-.95,min(.95,$trust*(max(-.9,min(.9,.34*$gap))*(.5+.5*$coverage)
            +.20*($position($level['home'])-$position($level['away'])))));
    }
    return $level+['logHome'=>$shift,'marketWeight'=>$weight];
}

// Federation club IDs survive sponsor changes. Only exact aliases are accepted.
function dc_tr_id(string $name):?int {
    $aliases=[
        3600=>'konyaspor|tumosankonyaspor',3661=>'umraniyespor',39=>'kasimpasa',
        4844=>'malatyayesilyurtsk|malatyayesilyurtspor|malatyayesilyurtbelediyespor|malatyayesilyurt',
        9498=>'adana01fk|adana01',3678=>'amedspor|amedsportif|amedsportiffaaliyetler',
        3665=>'basaksehir|istanbulbasaksehir|istanbulbasaksehirfk|basaksehirfk',3601=>'bursaspor',
        3592=>'fenerbahce',2035=>'erzincanfy|erzincanspor|24erzincanspor|erzincanfutbolyatirimlari',
        130=>'bandirmaspor',3606=>'genclerbirligi',74=>'sivasspor',3597=>'samsunspor',
        4123=>'erzurumspor|erzurumsporfk|bberzurumspor',52=>'antalyaspor',
        3611=>'fatihkaragumruk|karagumruk',3631=>'caykurrizespor|rizespor',
        51=>'alanyaspor',2375=>'1461trabzon|1461trabzonfk|kct1461trabzonfk|duzyurtspor',
        3604=>'galatasaray',8722=>'musspor|mussporkulubu|mus1984musspor|mus1984',
        3672=>'gaziantepfk|gaziantepfutbolkulubu',135=>'balikesirspor',6=>'ankarakeciorengucu|keciorengucu',
        132=>'kocaelispor',3688=>'goztepe',3199=>'corumfk|arcacorumfk|corum',
        3596=>'trabzonspor',10300=>'sebatgenclikspor|sebatspor|sebatgenclik|sebatsk|sebatsporkulubu',
        3590=>'besiktas',3=>'eskisehirspor'
    ];
    $key=preg_replace('/[^a-z0-9]/','',iq_fold($name));
    foreach($aliases as $id=>$list)if(in_array($key,explode('|',$list),true))return $id;
    return null;
}

// Parse scored fixtures only. Different groups on the same page never share a ranking.
function dc_tr_table(string $html,int $tier):array {
    $stats=$links=$seen=$official=[];
    foreach(preg_split('~</tr>~i',$html) as $row){
        if(preg_match('~kulupid=(\d+)">\s*(\d+)\.~i',$row,$m))$official[$m[1]]=(int)$m[2];
        if(!preg_match('~macid=(\d+)">\s*(\d+)\s*-\s*(\d+)\s*<~i',$row,$m)||isset($seen[$m[1]]))continue;
        if(preg_match_all('~kulupid=(\d+)"~i',$row,$teams)!==2)continue;
        $seen[$m[1]]=true;
        foreach($teams[1] as $i=>$id){
            $latest[$id]=(int)$m[1];
            $links[$id][$teams[1][1-$i]]=true;
            $f=(int)$m[2+$i];$a=(int)$m[3-$i];
            $stats[$id]??=[0,0,0,0];
            $stats[$id][0]+=$f>$a?3:(int)($f===$a);
            $stats[$id][1]+=$f-$a;$stats[$id][2]+=$f;$stats[$id][3]++;
        }
    }
    $out=[];
    foreach($links as $id=>$peers){
        if(isset($out[$id]))continue;
        $group=[$id=>true];
        do{$size=count($group);foreach($group as $k=>$_)$group+=$links[$k];}while(count($group)>$size);
        if($size<10||$size>24)continue;
        $rows=array_intersect_key($stats,$group);arsort($rows);
        $i=0;
        foreach($rows as $key=>[$points,$gd,$gf,$played]){
            ++$i;
            if($played<3||$played>2*($size-1))continue;
            $out[$key]=['tier'=>$tier,'rank'=>$official[$key]??$i,'teams'=>$size,'games'=>$played,
                'latestMatch'=>$latest[$key],'points'=>$points,'source'=>isset($official[$key])?'TFF':'TFF-results'];
        }
    }
    return $out;
}

// Short-lived TFF fallbacks for round 5. Keys are federation IDs, never fixture scores.
function dc_tr_december():array {
    return [
        3600=>[1,12,18,16,17,"TFF"],
        3661=>[2,11,20,19,25,"TFF"],
        39=>[1,7,18,16,28,"TFF"],
        4844=>[4,1,18,17,40,"TFF-results"],
        9498=>[3,7,17,16,26,"TFF-results"],
        3678=>[1,4,18,16,33,"TFF"],
        3665=>[1,8,18,16,25,"TFF"],
        3601=>[2,1,20,19,45,"TFF"],
        3592=>[1,6,18,16,28,"TFF"],
        2035=>[3,2,17,16,33,"TFF-results"],
        130=>[2,15,20,19,18,"TFF"],
        3606=>[1,11,18,16,18,"TFF"],
        74=>[2,19,20,19,13,"TFF"],
        3597=>[1,16,18,16,14,"TFF"],
        4123=>[1,14,18,16,16,"TFF"],
        52=>[2,8,20,19,27,"TFF"],
        3611=>[2,10,20,19,26,"TFF"],
        3631=>[1,9,18,16,23,"TFF"],
        51=>[1,15,18,16,14,"TFF"],
        2375=>[3,10,17,16,24,"TFF-results"],
        3604=>[1,1,18,16,39,"TFF"],
        8722=>[3,2,18,17,39,"TFF"],
        3672=>[1,17,18,16,9,"TFF"],
        135=>[4,5,18,17,33,"TFF-results"],
        6=>[2,7,20,19,33,"TFF"],
        132=>[1,5,18,16,30,"TFF"],
        3688=>[1,10,18,16,22,"TFF"],
        3199=>[1,13,18,16,16,"TFF"],
        3596=>[1,3,18,16,34,"TFF"],
        10300=>[3,8,18,17,25,"TFF"],
        3590=>[1,2,18,16,35,"TFF"],
        3=>[4,1,18,17,40,"TFF-results"],

    ];
}

function dc_tr_standings(array $m,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):array {
    $cut=$now->getTimestamp();
    if(($m['competitionId']??'')!=='tr.cup'||$cut>=strtotime($m['kickoff']??''))return [];
    $out=[];
    foreach(['home','away'] as $side){
        $id=dc_tr_id($m[$side]['name']??'');
        $book=dc_level($m['analysis']['iddaa']['notebooks'][$side]??[],'tr',$cut);
        $seed=dc_tr_december()[$id]??null;
        $inRound=$seed && $cut>=strtotime('2026-12-22 07:43 UTC') && strtotime($m['kickoff'])<strtotime('2026-12-25 UTC');
        $tier=$book['tier']??($inRound?$seed[0]:null);
        if(!$tier)continue;
        $table=$m['analysis']['iddaa']['tables'][$side]??[];
        if(($table['played']??0)>=3 && ($table['rank']??0)>0 && $table['rank']<=($table['teams']??0)
            && ($table['teams']??0)>=14 && ($tier===1||$tier===2) && $table['teams']===($tier===1?18:20)
            && preg_match($tier===1?'/super lig/':'/1[.]? lig/',iq_fold($m['iddaaInsight']['league']['name']??''))){
            $out[$side]=['tier'=>$tier,'games'=>$table['played'],'rank'=>$table['rank'],'teams'=>$table['teams'],'points'=>$table['points']??null,'source'=>'iddaa'];
            continue;
        }
        if(!$id)continue;
        if($inRound && $tier===$seed[0]){
            $out[$side]=array_combine(['tier','rank','teams','games','points','source'],$seed);
            continue;
        }
        $page=[1=>198,2=>142,3=>976,4=>971][$tier]??null;
        if(!$page||empty($cfg['storage_dir']))continue;
        $file=$cfg['storage_dir']."/cup-tff-$page.json";
        $cache=pp_read($file);
        if(($cache['at']??0)<$cut-21600){
            try{
                $url="https://www.tff.org/default.aspx?pageID=$page";
                $raw=$fetcher?$fetcher($url):pp_fetch_raw($url,['request_timeout_seconds'=>3,'max_download_bytes'=>4000000]+$cfg);
                $year=(int)$now->format('Y')-((int)$now->format('m')<7?1:0);
                if(!is_string($raw)||!str_contains($raw,$year.'-'.($year+1)))continue;
                $rows=dc_tr_table($raw,$tier);
                if(!$rows)continue;
                $cache=['at'=>$cut,'rows'=>$rows];pp_write($file,$cache);
            }catch(Throwable $e){continue;}
        }
        if($cache['at']<=$cut && isset($cache['rows'][$id]))$out[$side]=$cache['rows'][$id];
    }
    return $out;
}

// One-time repair for the requested round only. Preserve previous picks, video
// exports, edits and all settled or kicked-off fixtures. Called under update.lock.
function dc_repair_round413(array &$state,array $cfg,DateTimeImmutable $now,?callable $fetcher=null):bool {
    $ts=$now->getTimestamp();
    if($ts<strtotime('2026-12-22 07:43 UTC')||$ts>=strtotime('2026-12-25 UTC'))return false;
    $changed=false;$days=[];
    foreach($state['predictions']??[] as $id=>$p){
        $kick=strtotime($p['kickoff']??'');
        if(($p['competitionId']??'')!=='tr.cup'||$kick<=$ts||$kick>=strtotime('2026-12-25 UTC')||
            !empty($state['matches'][$id]['result'])||!empty($p['result'])||!empty($p['weeklyPublished'])||
            !empty($p['manualScore'])||!empty($p['videoPrediction'])||!empty($p['cupRevision413'])||
            !isset($p['publishedScore'],$p['forecastReview']['early']['baseline'],$p['seed'])||
            !in_array($p['scoreSelection']['policy']??'',[PP_SCENARIO_POLICY_V2,PP_REPRESENTATIVE_POLICY],true))continue;
        $event=(int)($p['analysis']['iddaa']['eventId']??0);
        if(vr_resolve($cfg['storage_dir'],'tr.cup',['kickoff'=>$kick,'home'=>$p['home']['name'],
            'away'=>$p['away']['name'],'prediction'=>['id'=>$id,'eventId'=>$event]],$days))continue;
        $rows=dc_tr_standings($p,$cfg,$now,$fetcher);
        if(count($rows)!==2 || ($p['scoreSelection']['policy']===PP_REPRESENTATIVE_POLICY && isset($p['analysis']['cupStandings'])))continue;
        $p['analysis']['cupStandings']=$rows;
        $p['cupRevision413']=['score'=>$p['publishedScore'],'expectedGoals'=>$p['expectedGoals'],
            'selection'=>$p['scoreSelection'],'at'=>$now->format(DATE_ATOM)];
        if(empty($p['quality']['inputs']['marketOdds'])&&$event){
            $path='event/'.$event;
            try{$doc=idd_get_many([$path],$cfg,$now,300,'iq_event_compact',$fetcher)[$path]??null;}
            catch(Throwable $e){$doc=null;}
            $ev=$doc['data']??[];
            if(empty($doc['stale']) && ($ev['i']??0)===$event && ($ev['d']??0)===$kick
                && idl_same_meeting($ev['hn'],$ev['an'],$p['home']['name'],$p['away']['name'])){
                $mk=iq_market($ev);
                $odds=$mk['odds']??$mk['fitOdds']??[];
                if(pp_market_valid($odds)){
                    $base=$p['forecastReview']['base']??$p['forecastReview']['early']['baseline'];
                    $blend=isset($mk['floorPrices'])?.5:.65;
                    [$h,$a]=pp_market_fit($base['home'],$base['away'],$odds,$blend);
                    $p['forecastReview']['base']=$p['forecastReview']['early']['baseline']=['home'=>$h,'away'=>$a];
                    $p['quality']['inputs']['marketWeight']=$blend;
                    $p['quality']['inputs']['marketOdds']=true;
                    $p['inputSnapshot']['marketOdds']=$odds;
                    $p['iddaaInsight']['market']=['probabilities'=>$mk,'lambda'=>iq_market_lambdas($mk)];
                    $p['analysis']['iddaa']['marketLambda']=$p['iddaaInsight']['market']['lambda'];
                    $p['analysis']['coverage']['marketOdds']=true;
                    $p['analysis']['market']=['provider'=>'iddaa','capturedAt'=>$doc['asOf'],'prices'=>$mk['floorPrices']??$odds];
                }
            }
        }
        // The previously published version remains auditable under cupRevision413.
        $p['officialLocked']=false;
        $p=fr_refresh_current($p,$p,$cfg['storage_dir'],$now);
        $p['officialLocked']=true;
        if(isset($p['iddaaInsight']['market']['probabilities']['floorPrices'])){
            $p['inputSnapshot']['floorPrices']=$p['iddaaInsight']['market']['probabilities']['floorPrices'];
            foreach(['iddaaInsight','analysis'] as $part){
                if($part==='iddaaInsight')$p[$part]['missing']=array_values(array_diff($p[$part]['missing']??[],['market']));
                else $p[$part]['iddaa']['missing']=array_values(array_diff($p[$part]['iddaa']['missing']??[],['market']));
            }
        }
        $p['analysis']['uncertainty']['scorePolicy']=$p['scoreSelection']['policy'];
        $state['predictions'][$id]=$p;
        $changed=true;
    }
    return $changed;
}
