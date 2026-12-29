<?php
declare(strict_types=1);
/* How the goals of a finished match were scored: shot positions, situation, body part, assist and the
 * supplied build-up passes. Source: BSD. This file only adds detail to matches the archive has already
 * verified; it never changes a score, a scorer, a minute, a forecast or a coupon.
 * Super cups are not covered by BSD and keep the FotMob shot detail. */
require_once __DIR__.'/bsd-provider.php';

const GD_LEAGUES=['tr.1'=>11,'en.1'=>1,'es.1'=>3,'it.1'=>4,'de.1'=>5,'fr.1'=>6,'pt.1'=>2,'gr.1'=>24,'sa.1'=>17,'nl.1'=>10,'be.1'=>14,'sco.1'=>13,
    'ucl'=>7,'uel'=>8,'uecl'=>83,'tr.cup'=>110,'en.fa'=>39,'en.efl'=>40,'es.cup'=>41,'it.cup'=>42,'de.cup'=>43,'fr.cup'=>44];
const GD_HOW=['corner','free-kick','set-piece','throw-in-set-piece','fast-break','penalty'];
const GOAL_DETAIL_VERSION=4;

function gd_file(string $dir,string $comp):string { return "$dir/goal-details-$comp.json"; }

function gd_fetch(string $path,array $cfg,DateTimeImmutable $now,?callable $fetcher,int $ttl=0):array {
    $data=bsd_json($path,['_bsd_own_budget'=>true]+$cfg,$now,$ttl,$fetcher);
    // The converted copy is what we keep; raw answers would pile up on shared hosting.
    if (!$ttl) @unlink($cfg['storage_dir'].'/bsd-'.hash('sha256',$path).'.json');
    return $data;
}

function gd_event(array $cfg,string $comp,array $m,DateTimeImmutable $now,?callable $fetcher=null):?array {
    $league=GD_LEAGUES[$comp]??null;$kick=strtotime($m['kickoff']??'');
    if (!$league || !$kick) return null;
    $day=gmdate('Y-m-d',$kick);
    $list=gd_fetch("/api/v2/events/?league_id=$league&date_from=$day&date_to=$day&limit=100",$cfg,$now,$fetcher,$now->getTimestamp()-$kick<21600?45:0);
    $hits=[];
    foreach ($list['results']??[] as $e) {
        if (($e['status']??'')!=='finished' || !is_int($e['home_score']??null) || !is_int($e['away_score']??null)) continue;
        if (abs((strtotime($e['event_date']??'')?:0)-$kick)>7200) continue;
        $home=fm_same($m['home'],$e['home_team']??'');$away=fm_same($m['away'],$e['away_team']??'');
        // One club cannot play twice in the same window, so a single matching name identifies the fixture.
        if ($home || $away) $hits[]=$e;
    }
    return count($hits)===1?$hits[0]:null;
}

/* Shot coordinates here are attacker based: x 0..1 towards the goal, y 0 = attacker's left. Path points are
 * absolute: u 0..1 with the home side attacking right, v 0 = top touchline. */
function gd_convert(array $stats,array $incidents,array $commentary=[]):array {
    $goals=$shots=[];
    $num=static fn($v)=>is_numeric($v)?(float)$v:null;
    foreach ($incidents['incidents']??[] as $x) {
        if (($x['type']??'')!=='goal' || !isset($x['minute'],$x['is_home'])) continue;
        $seq=array_values(array_filter($x['sequence']??[],static fn($p)=>is_numeric($p['pos']['x']??null)&&is_numeric($p['pos']['y']??null)));
        $last=array_keys(array_column($seq,'event'),'goal',true);
        if ($last) $seq=array_slice($seq,0,end($last)+1);
        $type=(string)($x['goal_type']??'');
        $goals[]=['side'=>$x['is_home']?0:1,'min'=>(int)$x['minute'],'added'=>max(0,(int)($x['added_time']??0)),
            'kind'=>$type==='penalty'?'penalty':($type==='ownGoal'?'own-goal':'open'),'scorer'=>$x['player']??null,'assist'=>$x['assist']??null,
            'path'=>array_map(static fn($p)=>['u'=>round($p['pos']['x']/100,3),'v'=>round(1-$p['pos']['y']/100,3),
                'event'=>(string)($p['event']??'pass'),'player'=>$p['player']??null],array_slice($seq,-9))];
    }
    // Shots name their player by number only; the play-by-play and the line-ups carry the names.
    $names=[];
    foreach (['home','away'] as $side) foreach ($stats['average_positions'][$side]??[] as $p) if (isset($p['player_id'],$p['name'])) $names[$p['player_id']]=(string)$p['name'];
    foreach ($commentary['commentary']??[] as $x) if (isset($x['player']['id'],$x['player']['name'])) $names[$x['player']['id']]=(string)$x['player']['name'];
    foreach ($stats['shotmap']??[] as $s) {
        $x=$num($s['pos']['x']??null);$y=$num($s['pos']['y']??null);
        if (($s['sit']??'')==='shootout' || $x===null || $y===null || !isset($s['home'],$s['min'])) continue;
        $type=(string)($s['type']??'miss');
        $shots[]=['side'=>$s['home']?0:1,'min'=>(int)$s['min'],'added'=>max(0,(int)($s['added']??0)),
            'x'=>round(min(1,max(0,1-$x/100)),4),'y'=>round(min(1,max(0,$y/100)),4),
            'gy'=>round(1-($num($s['gm']['y']??null)??50)/100,4),'gz'=>round(min(1,max(0,($num($s['gm']['z']??null)??0)/38)),3),
            'xg'=>round(min(1,max(0,(float)($s['xg']??0))),3),'type'=>$type==='blocked-off-line'?'block':$type,
            'how'=>in_array($s['sit']??'',GD_HOW,true)?$s['sit']:null,'body'=>($s['body']??'')==='head'?'head':null]
            +($type==='blocked-off-line'?['line'=>true]:[])+(isset($s['player_id'],$names[$s['player_id']])?['player'=>$names[$s['player_id']]]:[]);
    }
    $order=static fn($a,$b)=>($a['min']<=>$b['min'])?:($a['added']<=>$b['added']);
    usort($goals,$order);usort($shots,$order);
    $reviews=gd_reviews($incidents,$goals);
    // How the numbers grew: minutes from the play-by-play, first-half values from the statistics.
    $moments=['corners'=>[],'offsides'=>[]];
    foreach ($commentary['commentary']??[] as $x) {
        $key=['corner'=>'corners','offside'=>'offsides'][$x['type']??'']??null;
        if ($key && in_array($x['team']??'',['home','away'],true) && is_int($x['minute']??null) && $x['minute']>=0 && $x['minute']<=120)
            $moments[$key][]=['side'=>$x['team']==='home'?0:1,'min'=>$x['minute'],'added'=>max(0,(int)($x['added_time']??0))];
    }
    foreach ($moments as &$list) usort($list,$order);
    unset($list);
    $half=[[],[]];
    foreach (['home','away'] as $i=>$side) foreach (GD_HALF as $from=>$to) {
        $v=$stats['stats']['first_half'][$side][$from]??null;
        if (is_numeric($v)) $half[$i][$to]=(float)$v;
    }
    return ['goals'=>$goals,'shots'=>$shots,'reviews'=>$reviews,'half'=>$half]+$moments+gd_story($stats,$incidents);
}
const GD_HALF=['ball_possession'=>'possession','corner_kicks'=>'corners','passes'=>'passes','fouls'=>'fouls','offsides'=>'offsides'];

/* Goals checked by VAR. `decision` names the call on the pitch and `confirmed` says whether it stood, so an
 * unconfirmed "goalAwarded" is a goal that was ruled out. The provider's own sentence says the opposite, which is
 * why the scorers' list has to agree before anything is kept (81 finals checked: 17 of 17 goal reviews agree). */
function gd_reviews(array $incidents,array $goals):array {
    $out=[];
    foreach ($incidents['incidents']??[] as $x) {
        $call=$x['decision']??'';
        if (($x['type']??'')!=='varDecision' || !in_array($call,['goalAwarded','goalNotAwarded'],true) || !isset($x['is_home'],$x['minute'],$x['confirmed'])) continue;
        $side=$x['is_home']?0:1;$min=(int)$x['minute'];$added=max(0,(int)($x['added_time']??0));$player=$x['player']??null;
        $stands=($call==='goalAwarded')===(bool)$x['confirmed'];
        $near=array_values(array_filter($goals,static fn($g)=>$g['side']===$side && abs($g['min']+$g['added']-$min-$added)<=3));
        if ($stands) {
            if (!$near) continue;
            usort($near,static fn($a,$b)=>[$a['scorer']===$player?0:1,abs($a['min']+$a['added']-$min-$added)]<=>[$b['scorer']===$player?0:1,abs($b['min']+$b['added']-$min-$added)]);
            ['min'=>$min,'added'=>$added,'scorer'=>$player]=$near[0];
        } elseif (array_filter($near,static fn($g)=>$g['scorer']===$player && abs($g['min']+$g['added']-$min-$added)<=1)) continue;
        $row=['side'=>$side,'min'=>$min,'added'=>$added,'player'=>$player,'allowed'=>$stands];
        if (!in_array($row,$out,true)) $out[]=$row;
    }
    usort($out,static fn($a,$b)=>($a['min']<=>$b['min'])?:($a['added']<=>$b['added']));
    return $out;
}

/* Cards, substitutions, stoppage time and full-time totals. */
function gd_story(array $stats,array $incidents):array {
    $events=[];$added=[0,0,0,0];
    foreach ($incidents['incidents']??[] as $x) {
        $type=$x['type']??'';$min=(int)($x['minute']??0);$extra=max(0,(int)($x['added_time']??0));
        $half=$min<=45?0:($min<=90?1:($min<=105?2:3));
        if ($type==='injuryTime') { $added[$half]=max($added[$half],(int)($x['length']??0));continue; }
        if (!in_array($type,['card','substitution','goal','penalty_missed'],true) || !isset($x['is_home']) || $min<0 || $min>120) continue;
        $added[$half]=max($added[$half],$extra);
        $base=['min'=>$min,'added'=>$extra,'side'=>$x['is_home']?0:1];
        if ($type==='card') {
            $card=strtolower((string)($x['card_type']??''));
            $card=str_contains($card,'yellowred')?'second-yellow':(in_array($card,['yellow','red'],true)?$card:null);
            if ($card) $events[]=$base+['type'=>$card,'player'=>$x['player']??null];
        } elseif ($type==='substitution') $events[]=$base+['type'=>'sub','player'=>$x['player_in']??null,'out'=>$x['player_out']??null];
        elseif ($type==='penalty_missed') $events[]=$base+['type'=>'penalty-miss','player'=>$x['player']??null];
    }
    usort($events,static fn($a,$b)=>($a['min']<=>$b['min'])?:($a['added']<=>$b['added']));
    $final=[[],[]];$scored=[0,0];
    foreach ($incidents['incidents']??[] as $x) if (($x['type']??'')==='goal' && isset($x['is_home']) && ($x['goal_type']??'')!=='ownGoal') $scored[$x['is_home']?0:1]++;
    foreach (['home','away'] as $i=>$side) {
        $s=$stats['stats'][$side]??[];
        foreach (['possession'=>'ball_possession','passes'=>'passes','shots'=>'total_shots','onTarget'=>'shots_on_target','corners'=>'corner_kicks',
            'fouls'=>'fouls','offsides'=>'offsides','yellow'=>'yellow_cards','red'=>'red_cards'] as $to=>$from) if (is_numeric($s[$from]??null)) $final[$i][$to]=(float)$s[$from];
        $xg=$s['xg']['actual']??$s['expected_goals']??null;
        if (is_numeric($xg)) $final[$i]['expected']=(float)$xg;
    }
    // Small cups are sometimes undercounted: fewer shots on target than goals cannot be right.
    if (($final[0]['onTarget']??INF)<$scored[0] || ($final[1]['onTarget']??INF)<$scored[1]) unset($final[0]['onTarget'],$final[1]['onTarget']);
    return ['events'=>$events,'added'=>$added,'final'=>$final];
}

/* Pair both sources goal by goal. Any disagreement keeps the archive exactly as it was. */
function gd_merge(array $match,array $doc):array {
    $story=$match['story'];
    if (!empty($story['summaryOnly']) || !isset($doc['goals'],$doc['shots'])) return $match;
    if (!$doc['goals'] && ($story['goals'] || (!$doc['shots'] && empty($doc['final'][0])))) return $match;
    // Some cups come without a shot map: the assists are still worth having.
    $shots=$doc['shots'];$bare=!$shots;
    foreach ([0,1] as $side) {
        $mine=array_keys(array_filter($story['goals'],static fn($g)=>$g['side']===$side));
        $theirs=array_values(array_filter($doc['goals'],static fn($g)=>$g['side']===$side));
        $hits=array_keys(array_filter($shots,static fn($s)=>$s['side']===$side&&$s['type']==='goal'));
        if (count($mine)!==count($theirs) || (!$bare && count($hits)!==count($mine))) return $match;
        foreach ($mine as $n=>$key) {
            $g=$story['goals'][$key];$d=$theirs[$n];$s=$bare?$d:$shots[$hits[$n]];
            foreach ([$d,$s] as $other) if (abs($g['min']+$g['added']-$other['min']-$other['added'])>3) return $match;
            if (($g['kind']==='own-goal')!==($d['kind']==='own-goal') || ($g['kind']==='penalty')!==($d['kind']==='penalty')) return $match;
            $assist=$g['kind']==='open'?$d['assist']:null;
            if ($bare) { if ($assist) $story['goals'][$key]['assist']=$assist; continue; }
            $story['goals'][$key]=['how'=>$s['how'],'body'=>$s['body'],'assist'=>$assist,'path'=>$d['path']]+$g;
            $shots[$hits[$n]]=['min'=>$g['min'],'added'=>$g['added']]+$s;
        }
    }
    if (!$bare) $story['shots']=array_values($shots);
    if (empty($story['reviews'])) {
        $reviews=[];
        foreach ($doc['reviews']??[] as $r) {
            // A confirmed goal carries the archive's own minute, so the film can find it.
            if ($r['allowed']) {
                $hit=array_values(array_filter($story['goals'],static fn($g)=>$g['side']===$r['side'] && abs($g['min']+$g['added']-$r['min']-$r['added'])<=3));
                if (!$hit) continue;
                usort($hit,static fn($a,$b)=>abs($a['min']+$a['added']-$r['min']-$r['added'])<=>abs($b['min']+$b['added']-$r['min']-$r['added']));
                $r=['min'=>$hit[0]['min'],'added'=>$hit[0]['added'],'player'=>$hit[0]['scorer']??$r['player']]+$r;
            }
            $reviews[]=$r;
        }
        $story['reviews']=$reviews;
    }
    // The main source has no statistics or cards for some cups.
    $thin=empty($story['finalStats'][0]) && empty($story['finalStats'][1]);
    if ($thin && !empty($doc['final'][0]) && !empty($doc['final'][1])) $story['finalStats']=$doc['final'];
    if ($thin && count($doc['events']??[])>count($story['events']??[])) {
        $kept=array_filter($story['events']??[],static fn($e)=>$e['type']==='penalty-miss');
        $story['events']=array_merge($kept,array_filter($doc['events'],static fn($e)=>!$kept || $e['type']!=='penalty-miss'));
        usort($story['events'],static fn($a,$b)=>($a['min']<=>$b['min'])?:($a['added']<=>$b['added']));
        foreach ($doc['added'] as $i=>$n) $story['added'][$i]=max($story['added'][$i]??0,$n);
    }
    foreach (['corners','offsides'] as $key) if (!empty($doc[$key])) $story[$key]=$doc[$key];
    foreach ([0,1] as $side) if (!empty($doc['half'][$side])) $story['half'][$side]=($story['half'][$side]??[])+$doc['half'][$side];
    $match['story']=$story;
    $match['detailAt']=$doc['at']??null;
    return $match;
}

function gd_apply(array $rounds,string $dir):array {
    foreach ($rounds as &$round) {
        $docs=pp_read(gd_file($dir,$round['competition']))['matches']??[];
        if (!$docs) continue;
        foreach ($round['matches'] as &$m) if (isset($docs[$m['id']]['goals'])) $m=gd_merge($m,$docs[$m['id']]);
        unset($m);
    }
    return $rounds;
}

/* A verified final whose main detail page is not reachable yet: build the same story from BSD so the match is
 * available straight after the whistle. It stays provisional until the main source answers. */
function gd_match(array $cfg,string $comp,array $fixture,array $game,DateTimeImmutable $now,?callable $fetcher=null):?array {
    if (!isset(GD_LEAGUES[$comp],$fixture['actual']) || $fixture['sourceStatus']!=='FT' || (!bsd_key($cfg)&&!$fetcher)) return null;
    $row=['home'=>$fixture['home'],'away'=>$fixture['away'],'kickoff'=>gmdate(DATE_ATOM,$fixture['kickoff'])];
    $event=gd_event($cfg,$comp,$row,$now,$fetcher);
    if (!$event || fr_score([$event['home_score'],$event['away_score']])!==$fixture['actual']) return null;
    $id=(int)$event['id'];
    $stats=gd_fetch("/api/v2/events/$id/stats/",$cfg,$now,$fetcher);
    $inc=gd_fetch("/api/v2/events/$id/incidents/",$cfg,$now,$fetcher);
    $doc=gd_convert($stats,$inc);
    $count=array_count_values(array_column($doc['goals'],'side'));
    if (['home'=>$count[0]??0,'away'=>$count[1]??0]!==$fixture['actual']) return null;
    $points=[];
    foreach ($stats['momentum']??[] as $p) if (is_numeric($p['m']??null)&&is_numeric($p['v']??null)&&$p['m']>=1&&$p['m']<=90.5&&abs($p['v'])<=100) $points[]=[(float)$p['m'],$p['v']/100];
    if (!$points) return null;
    ['events'=>$events,'added'=>$added,'final'=>$final]=$doc;
    $goals=array_map(static fn($g)=>array_intersect_key($g,array_flip(['side','min','added','kind','scorer'])),$doc['goals']);
    return $row+['id'=>'fotmob-'.$game['id'],'competition'=>$comp,'source'=>'https://www.fotmob.com'.explode('#',$game['pageUrl']??'')[0],
        'score'=>array_values($fixture['actual']),'provisional'=>true,
        'fotmobTeamIds'=>['home'=>(int)($game['home']['id']??0),'away'=>(int)($game['away']['id']??0)],
        'story'=>['shots'=>[],'reviews'=>[],'goals'=>$goals,'events'=>$events,'points'=>$points,'added'=>$added,'finalStats'=>$final,'post'=>null]];
}

/* A few matches per tick, the newest finals first. */
function gd_tick(array $cfg,DateTimeImmutable $now,?string $preferred=null,int $limit=2,?callable $fetcher=null):array {
    $dir=$cfg['storage_dir'];$ts=$now->getTimestamp();
    if (!bsd_key($cfg) && !$fetcher) return ['status'=>'no-key'];
    $lock=fopen("$dir/goal-details.lock",'c');
    if (!$lock || !flock($lock,LOCK_EX|LOCK_NB)) { if ($lock) fclose($lock); return ['status'=>'running']; }
    try {
        $files=[];$due=[];
        foreach (fm_archive_rounds($cfg) as $round) {
            $comp=$round['competition'];
            if (!isset(GD_LEAGUES[$comp])) continue;
            $files[$comp]=pp_read(gd_file($dir,$comp))+['matches'=>[]];
            foreach ($round['matches'] as $m) {
                if (!empty($m['story']['summaryOnly'])) continue;
                $kick=strtotime($m['kickoff']);$doc=$files[$comp]['matches'][$m['id']]??[];
                // A new kind of detail is fetched once for the matches already kept.
                $tried=($doc['triedVersion']??0)===GOAL_DETAIL_VERSION?($doc['tried']??0):0;$age=$ts-$kick;
                if (isset($doc['goals']) && ($doc['version']??0)===GOAL_DETAIL_VERSION && gd_merge($m,$doc)!==$m) {
                    // Providers correct details in the hours after a match; look once more.
                    if (($doc['at']??0)>=$kick+14400 || $age<18000) continue;
                    $wait=3600;
                } else $wait=$age<21600?45:($age<3*86400?1800:86400);
                if ($ts-$tried<$wait || $age>21*86400) continue;
                $due[]=['m'=>$m,'comp'=>$comp,'rank'=>[$comp===$preferred?0:1,$tried?1:0,-$kick]];
            }
        }
        usort($due,static fn($a,$b)=>$a['rank']<=>$b['rank']);
        $done=[];$changed=[];
        foreach (array_slice($due,0,$limit) as $row) {
            ['m'=>$m,'comp'=>$comp]=$row;
            $doc=$files[$comp]['matches'][$m['id']]??[];$doc['tried']=$ts;$doc['triedVersion']=GOAL_DETAIL_VERSION;
            try {
                $event=gd_event($cfg,$comp,$m,$now,$fetcher);
                if ($event) {
                    $id=(int)$event['id'];
                    $plays=[];
                    try { $plays=gd_fetch("/api/v2/events/$id/commentary/",$cfg,$now,$fetcher); } catch (Throwable $e) {}
                    $fresh=gd_convert(gd_fetch("/api/v2/events/$id/stats/",$cfg,$now,$fetcher),gd_fetch("/api/v2/events/$id/incidents/",$cfg,$now,$fetcher),$plays);
                    $fresh+=['at'=>$ts,'version'=>GOAL_DETAIL_VERSION,'kickoff'=>strtotime($m['kickoff'])];
                    if (gd_merge($m,$fresh)!==$m) { $doc=$fresh+['tried'=>$ts,'triedVersion'=>GOAL_DETAIL_VERSION];$done[]=$m['id']; }
                }
            } catch (Throwable $e) { error_log('Goal details '.$comp.': '.$e->getMessage()); }
            $files[$comp]['matches'][$m['id']]=$doc;$changed[$comp]=true;
        }
        foreach (array_keys($changed) as $comp) {
            uasort($files[$comp]['matches'],static fn($a,$b)=>($b['kickoff']??$ts)<=>($a['kickoff']??$ts));
            $files[$comp]['matches']=array_slice($files[$comp]['matches'],0,60,true);
            pp_write(gd_file($dir,$comp),$files[$comp]);
        }
        return ['status'=>'ok','added'=>$done,'waiting'=>max(0,count($due)-count($done))];
    } finally { fclose($lock); }
}
