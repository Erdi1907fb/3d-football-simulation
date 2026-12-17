<?php
declare(strict_types=1);
require_once __DIR__.'/finished-matches.php';

const DC_FEEDS=[
    'tr.cup'=>[151,'cup'],'tr.super'=>[166,'super-cup'],
    'en.fa'=>[132,'fa-cup'],'en.efl'=>[133,'efl-cup'],'en.shield'=>[247,'community-shield'],
    'es.cup'=>[138,'copa-del-rey'],'es.super'=>[139,'super-cup'],
    'de.cup'=>[209,'dfb-pokal'],'de.super'=>[8924,'super-cup'],
    'it.cup'=>[141,'coppa-italia'],'it.super'=>[222,'super-cup'],
    'fr.cup'=>[134,'coupe-de-france'],'fr.super'=>[207,'super-cup']
];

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
        $round=dc_round((string)($e['round']??''));$id=$e['id']??null;
        if(!$round||!$id)continue;
        $e['stage']=$round;$e['kick']=strtotime($e['status']['utcTime']??'')?:0;
        $out[$id]=$e;
        $pairs[$round][$e['home']['id'].'-'.$e['away']['id']]=$id;
    }
    foreach($out as $id=>&$e){
        $r=$e['stage'];$rev=$pairs[$r][$e['away']['id'].'-'.$e['home']['id']]??null;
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
        $events=dc_calendar($comp,fm_league_index($cfg,$comp,$now,$fetcher));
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
        if(!$level[$side])return null;
    }
    $gap=$level['away']['tier']-$level['home']['tier'];
    if(!$gap)return null;
    // A prior on the log rate ratio. Prices already reflect divisions.
    $weight=$match['quality']['inputs']['marketWeight']??null;
    if($weight===null)$weight=isset($match['authorizedInputs']['marketOdds']) && pp_market_valid($match['authorizedInputs']['marketOdds'])?.65:0;
    $coverage=min(1,min($level['home']['games'],$level['away']['games'])/5);
    $shift=max(-.82,min(.82,.28*$gap))*(.5+.5*$coverage)*(1-min(1,max(0,$weight)))**2;
    return $level+['logHome'=>$shift,'marketWeight'=>$weight];
}
