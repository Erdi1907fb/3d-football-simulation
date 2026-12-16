<?php
declare(strict_types=1);
require_once __DIR__.'/iddaa.php';

const BB_LEAGUES=['nba','euroleague'];
const BB_NBA='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
const BB_EURO='https://api-live.euroleague.net/v2/competitions/E/seasons/';
function bb_catalog():array {
    static $catalog=null;
    return $catalog??=pp_read(__DIR__.'/../assets/basketball-clubs.json');
}
function bb_seed():array {
    static $data=null;
    return $data??=pp_read(__DIR__.'/../assets/basketball-season.json');
}
function bb_nba_stage(array $event, array $contest): string {
    $note=implode(' ',array_column($contest['notes']??[],'headline'));
    $cup=stripos($note,'NBA Cup')!==false;
    return match(true) {
        $cup&&str_contains(strtolower($note),'group')=>'cup-group',
        $cup&&preg_match('/quarter.?final/i',$note)===1=>'cup-quarterfinal',
        $cup&&preg_match('/semi.?final/i',$note)===1=>'cup-semifinal',
        $cup&&stripos($note,'final')!==false=>'cup-final',
        $cup=>'cup',
        preg_match('/play.?in/i',$note)===1=>'play-in',
        preg_match('/conference final/i',$note)===1=>'conference-final',
        preg_match('/(conference semi|second round)/i',$note)===1=>'conference-semifinal',
        preg_match('/(nba finals|championship)/i',$note)===1=>'final',
        preg_match('/(first|1st) round/i',$note)===1=>'first-round',
        (int)($event['season']['type']??0)===3=>'playoffs',
        default=>'regular',
    };
}
function bb_euro_stage(array $match): string {
    $name=implode(' ',[$match['roundName']??'',$match['roundAlias']??'',$match['phaseType']['name']??'',$match['group']['rawName']??'']);
    return match(true) {
        preg_match('/third.place|3rd.place/i',$name)===1=>'third-place',
        preg_match('/quarter.?final/i',$name)===1=>'quarterfinal',
        preg_match('/semi.?final/i',$name)===1=>'semifinal',
        preg_match('/play.?in/i',$name)===1||($match['phaseType']['code']??'')==='PI'=>'play-in',
        preg_match('/final four/i',$name)===1=>preg_match('/(championship|\bfinal\b)(?!\s+four)/i',$name)===1?'final':'final-four',
        preg_match('/play.?off/i',$name)===1||($match['phaseType']['code']??'')==='PO'=>'playoffs',
        preg_match('/\bfinal\b/i',$name)===1=>'final',
        default=>'regular',
    };
}
function bb_stage_game(string $text):?int {
    return preg_match('/\b(?:game|leg)\s*#?\s*([1-7])\b/i',$text,$m)?(int)$m[1]:null;
}
function bb_nba_rows(array $data):array {
    $rows=[];
    foreach ($data['events']??[] as $e) {
        $c=$e['competitions'][0]??[];
        $side=array_column($c['competitors']??[],null,'homeAway');
        $kick=strtotime($c['date']??$e['date']??'')?:0;
        if (!$kick || !isset($side['home']['id'],$side['away']['id']) || !in_array((int)($e['season']['type']??0),[2,3],true) || empty($e['id'])) continue;
        $status=$c['status']['type']??$e['status']['type']??[];
        if (in_array($status['name']??'',['STATUS_CANCELED','STATUS_CANCELLED','STATUS_POSTPONED'],true)) {
            $rows[$e['id']]=['id'=>(string)$e['id'],'kickoff'=>$kick,'inactive'=>true];continue;
        }
        $row=['id'=>(string)$e['id'],'kickoff'=>$kick,'home'=>(string)$side['home']['id'],'away'=>(string)$side['away']['id'],
            'inactive'=>false,'neutral'=>!empty($c['neutralSite']),'stage'=>bb_nba_stage($e,$c)];
        if ($game=bb_stage_game(implode(' ',array_column($c['notes']??[],'headline')))) $row['stageGame']=$game;
        if (!empty($e['week']['number'])) $row['week']=(int)$e['week']['number'];
        if (!empty($status['completed']) && is_numeric($side['home']['score']??null) && is_numeric($side['away']['score']??null)) {
            $row['score']=[(int)$side['home']['score'],(int)$side['away']['score']];
            foreach (['home','away'] as $s) {
                $stats=array_column($side[$s]['statistics']??[],'displayValue','name');
                $stats=array_intersect_key($stats,array_flip(['rebounds','assists','turnovers','threePointFieldGoalsMade','fieldGoalsAttempted','freeThrowsAttempted','offensiveRebounds']));
                $leader=array_column($side[$s]['leaders']??[],'leaders','name')['points'][0]??null;
                if ($leader && isset($leader['athlete']['displayName'],$leader['value'])) $row['leaders'][$s]=[$leader['athlete']['displayName'],(float)$leader['value']];
                $row['stats'][$s]=array_filter($stats,'is_numeric');
            }
        }
        $rows[$row['id']]=$row;
    }
    return $rows;
}
function bb_euro_rows(array $data):array {
    $rows=[];
    foreach ($data['data']??[] as $m) {
        $kick=strtotime($m['utcDate']??'')?:0;
        if (!$kick || !isset($m['identifier'],$m['local']['club']['code'],$m['road']['club']['code'])) continue;
        $row=['id'=>$m['identifier'],'kickoff'=>$kick,'home'=>$m['local']['club']['code'],'away'=>$m['road']['club']['code'],
            'round'=>$m['round']??null,'stage'=>bb_euro_stage($m),'neutral'=>!empty($m['isNeutralVenue'])];
        if ($game=bb_stage_game(($m['roundName']??'').' '.($m['roundAlias']??''))) $row['stageGame']=$game;
        if (!empty($m['played']) && is_numeric($m['local']['score']??null) && is_numeric($m['road']['score']??null))
            $row['score']=[(int)$m['local']['score'],(int)$m['road']['score']];
        $rows[$row['id']]=$row;
    }
    return $rows;
}
function bb_compact_iddaa(string $path,array $d):?array {
    $out=[];
    foreach ($d['events']??[] as $e) {
        $id=(int)($e['i']??0);
        $league=match((int)($e['ci']??0)){138,43345=>'nba',251000=>'euroleague',default=>null};
        if (!$id || !$league || (int)($e['sid']??0)!==2 || empty($e['hn']) || empty($e['an']) || empty($e['d'])) continue;
        $line=[];
        foreach ($e['m']??[] as $m) {
            if ((int)($m['st']??0)===114 && is_numeric($m['sov']??null)) $line['total']=(float)$m['sov'];
            if ((int)($m['st']??0)!==2) continue;
            $odd=array_column($m['o']??[],'odd','n');
            if (($odd['1']??0)>1 && ($odd['2']??0)>1) $line['homeWin']=(1/$odd['1'])/(1/$odd['1']+1/$odd['2']);
        }
        $out[$id]=['id'=>'iddaa-'.$id,'league'=>$league,'kickoff'=>(int)$e['d'],'home'=>$e['hn'],'away'=>$e['an'],'line'=>$line,
            'stage'=>(int)$e['ci']===43345?'cup':null];
    }
    return $out;
}
function bb_iddaa(array $cfg, DateTimeImmutable $now):array {
    $key='events?st=2&type=0&version=0';
    return idd_get_many([$key],$cfg,$now,120,'bb_compact_iddaa')[$key]??[];
}
function bb_refresh(array $cfg,string $league,DateTimeImmutable $now,?DateTimeImmutable $fixtureDay=null):array {
    $dir=$cfg['storage_dir'];
    $month=($fixtureDay??$now)->format('Ym');
    $year=(int)$now->format('Y')-((int)$now->format('n')<7?1:0);
    $key=$league==='nba'?"nba-$month":"euroleague-$year";
    $file="$dir/basketball-$key.json";
    $old=pp_read($file);
    if ($now->getTimestamp()-(int)($old['checked']??0)<300) return $old['rows']??[];
    $lock=fopen($file.'.lock','c');
    if (!$lock||!flock($lock,LOCK_EX|LOCK_NB)) {if($lock)fclose($lock);return $old['rows']??[];}
    try {
        $cfg['source_hosts'][]='api-live.euroleague.net';
        $cfg['request_timeout_seconds']=5;
        $cfg['max_download_bytes']=12000000;
        $fresh=$league==='nba'?bb_nba_rows(pp_fetch(BB_NBA."scoreboard?dates=$month&limit=1000",$cfg))
            :bb_euro_rows(pp_fetch(BB_EURO."E$year/games",$cfg));
        if (!$fresh) throw new RuntimeException('Basketball fixtures unavailable');
        $old=['checked'=>$now->getTimestamp(),'asOf'=>$now->format(DATE_ATOM),'rows'=>bb_merge($old['rows']??[],$fresh)];
        pp_write($file,$old);
    } catch (Throwable $e) {
        $old['checked']=$now->getTimestamp();
        pp_write($file,$old);
    } finally {fclose($lock);}
    return $old['rows']??[];
}
function bb_team_id(array $teams,string $name):?string {
    $key=pp_club_key(['name'=>$name]);
    $match=[];
    foreach ($teams as $id=>$team) foreach ($team['aliases'] as $alias) {
        if ($alias && pp_club_key(['name'=>$alias])===$key) {$match[]=(string)$id;break;}
    }
    return count($match)===1?$match[0]:null;
}
function bb_data(array $cfg,string $league, DateTimeImmutable $now):array {
    $rows=bb_seed()[$league]??[];
    $pattern=$league==='nba'?'nba-*':'euroleague-*';
    foreach (glob($cfg['storage_dir']."/basketball-$pattern.json")?:[] as $path) $rows=bb_merge($rows,pp_read($path)['rows']??[]);
    $rows=bb_merge($rows,bb_refresh($cfg,$league,$now));
    $start=$now->setDate((int)$now->format('Y')-((int)$now->format('n')<7?1:0),7,1)->setTime(0,0)->getTimestamp();
    return array_filter($rows,static fn($g)=>empty($g['inactive'])&&$g['kickoff']>=$start);
}
function bb_merge(array $old,array $fresh):array {
    foreach ($fresh as $id=>$row) if (isset($row['score']) || !isset($old[$id]['score'])) $old[$id]=array_replace($old[$id]??[],$row);
    return $old;
}
function bb_boxes(array $cfg,string $league):array {
    $key=$league==='nba'?'nbaBoxes':'euroBoxes';
    return array_replace(bb_seed()[$key]??[],pp_read($cfg['storage_dir']."/basketball-boxes-$league.json")['rows']??[]);
}
function bb_nba_box(array $data):array {
    $out=[];
    foreach ($data['boxscore']['teams']??[] as $t) {
        $id=(string)$t['team']['id'];
        $totals=array_column($t['statistics']??[],'displayValue','name');
        $out[$id]=['totals'=>array_intersect_key($totals,array_flip(['rebounds','assists','turnovers','threePointFieldGoalsMade',
            'fieldGoalsAttempted','freeThrowsAttempted','offensiveRebounds','fouls','freeThrowPct'])),'players'=>[]];
    }
    foreach ($data['boxscore']['players']??[] as $t) foreach ($t['statistics']??[] as $s) {
        $id=(string)$t['team']['id'];
        $index=array_search('points',$s['keys']??[],true);
        if (!isset($out[$id])||$index===false) continue;
        foreach ($s['athletes']??[] as $a) {
            $points=$a['stats'][$index]??null;
            if (empty($a['didNotPlay']) && is_numeric($points) && !empty($a['athlete']['displayName']))
                $out[$id]['players'][]=[$a['athlete']['displayName'],(int)$points];
        }
    }
    return $out;
}
function bb_euro_box(array $data):array {
    if (!empty($data['Live'])) return [];
    $out=[];
    foreach ($data['Stats']??[] as $t) {
        $players=$t['PlayersStats']??[];
        $id=array_values(array_filter(array_column($players,'Team')))[0]??null;
        if (!$id) continue;
        $out[$id]=['totals'=>array_filter($t['totr']??[],'is_numeric'),'players'=>[]];
        foreach ($players as $a) if (!empty($a['Player']) && is_numeric($a['Points']??null)
            && preg_match('/^(?!00:00$)\d+:\d+$/D',$a['Minutes']??''))
            $out[$id]['players'][]=[$a['Player'],(int)$a['Points']];
    }
    return $out;
}
function bb_warm_box(array $cfg,string $league,DateTimeImmutable $now):?string {
    $file=$cfg['storage_dir']."/basketball-boxes-$league.json";
    $lock=fopen($file.'.lock','c');
    if (!$lock||!flock($lock,LOCK_EX|LOCK_NB)) {if($lock)fclose($lock);return null;}
    try {
        $known=bb_boxes($cfg,$league);
        $cache=pp_read($file);
        $games=bb_data($cfg,$league,$now);
        uasort($games,static fn($a,$b)=>$b['kickoff']<=>$a['kickoff']);
        foreach ($games as $id=>$g) {
            if (!isset($g['score']) || isset($known[$id]) || ($cache['retry'][$id]??0)>$now->getTimestamp()) continue;
            $id=(string)$id;
            $cfg['source_hosts'][]='live.euroleague.net';
            $cfg['request_timeout_seconds']=4;
            $cfg['max_download_bytes']=4000000;
            try {
                $box=[];
                if ($league==='nba' && ctype_digit($id)) $box=bb_nba_box(pp_fetch(BB_NBA.'summary?event='.$id,$cfg));
                elseif (preg_match('/^(E\d{4})_(\d+)$/D',$id,$m)) $box=bb_euro_box(pp_fetch(
                    'https://live.euroleague.net/api/Boxscore?gamecode='.$m[2].'&seasoncode='.$m[1],$cfg));
                if (empty($box[$g['home']]['players'])||empty($box[$g['away']]['players'])) throw new RuntimeException('Incomplete box score');
                $cache['rows'][$id]=$box;
                unset($cache['retry'][$id]);
            } catch (Throwable $e) {$cache['retry'][$id]=$now->getTimestamp()+3600;}
            pp_write($file,$cache);
            return isset($cache['rows'][$id])?$id:null;
        }
        return null;
    } finally {fclose($lock);}
}
function bb_summary(array $fixtures,int $cut,array $boxes=[],array $discipline=[]):array {
    $teams=[];$leaders=[];
    uasort($fixtures,static fn($a,$b)=>$a['kickoff']<=>$b['kickoff']);
    foreach ($fixtures as $g) {
        if ($g['kickoff']>=$cut || !isset($g['score']) || min($g['score'])<25 || $g['score'][0]===$g['score'][1]) continue;
        foreach (['home','away'] as $i=>$side) {
            $id=$g[$side];$op=$g[$i?'home':'away'];
            $for=$g['score'][$i];$against=$g['score'][1-$i];
            $o=&$teams[$id];
            $prev=$o['games']??0;
            $o['games']=$prev+1;$o['wins']=($o['wins']??0)+(int)($for>$against);
            $o['scored']=($o['scored']??0)+$for;$o['allowed']=($o['allowed']??0)+$against;
            $o['logs'][]=[$g['kickoff'],$for,$against,!empty($g['neutral'])?'neutral':$side,$op];
            $b=$boxes[$g['id']][$id]??[];
            $totals=$b['totals']??[];
            $metrics=array_replace($g['stats'][$side]??[],array_intersect_key($totals,
                array_flip(['rebounds','assists','turnovers','threePointFieldGoalsMade','fieldGoalsAttempted','freeThrowsAttempted','offensiveRebounds'])));
            foreach (['TotalRebounds'=>'rebounds','Assistances'=>'assists','Turnovers'=>'turnovers','FieldGoalsMade3'=>'threePointFieldGoalsMade',
                'FreeThrowsAttempted'=>'freeThrowsAttempted','FoulsCommited'=>'fouls','fouls'=>'fouls'] as $key=>$name)
                if (isset($totals[$key])) $metrics[$name]=$totals[$key];
            $sample=$discipline[$g['id']][$id]??[];
            $metrics['fouls']??=$sample[0]??null;
            $metrics['foulsDrawn']=$discipline[$g['id']][$op][0]??$boxes[$g['id']][$op]['totals']['fouls']??$boxes[$g['id']][$op]['totals']['FoulsCommited']??null;
            $metrics['freeThrowPct']=isset($totals['freeThrowPct'])?(float)$totals['freeThrowPct']:(isset($totals['FreeThrowsMade'])&&($totals['FreeThrowsAttempted']??0)>0
                ?100*$totals['FreeThrowsMade']/$totals['FreeThrowsAttempted']: (isset($sample[1])?100*$sample[1]:null));
            foreach ($metrics as $key=>$value) {
                if (!is_numeric($value)) continue;
                $o['metrics'][$key]['sum']=($o['metrics'][$key]['sum']??0)+(float)$value;
                $o['metrics'][$key]['n']=($o['metrics'][$key]['n']??0)+1;
            }
            if (!empty($b['players'])) $o['boxGames']=($o['boxGames']??0)+1;
            $samples=!empty($b['players'])?$b['players']:(isset($g['leaders'][$side])?[$g['leaders'][$side]]:[]);
            $group=empty($b['players'])?'leaderOnly':'box';
            foreach ($samples as [$name,$points]) {
                $v=&$leaders[$id][$group][$name];$v['n']=($v['n']??0)+1;$v['points']=($v['points']??0)+(float)$points;unset($v);
            }
            unset($o);
        }
    }
    uasort($teams,static fn($a,$b)=>($b['wins']/$b['games'])<=>($a['wins']/$a['games'])
        ?: (($b['scored']-$b['allowed'])/$b['games'])<=>(($a['scored']-$a['allowed'])/$a['games']));
    $rank=0;
    foreach ($teams as $id=>&$t) {
        $t['rank']=++$rank;
        $t['leaders']=[];
        foreach ($leaders[$id]['box']??$leaders[$id]['leaderOnly']??[] as $name=>$v) $t['leaders'][]=['name'=>$name,'games'=>$v['n'],'points'=>round($v['points']/$v['n'],1)];
        usort($t['leaders'],static fn($a,$b)=>($b['points']*min(1,$b['games']/4))<=>($a['points']*min(1,$a['games']/4)));
        $t['leaders']=array_slice($t['leaders'],0,5);
        $t['metrics']=array_map(static fn($s)=>round($s['sum']/$s['n'],1),$t['metrics']??[]);
    }
    unset($t);
    return $teams;
}
function bb_project(array $fixture,array $teams,string $league, array $market=[]):?array {
    [$home,$away]=[$teams[$fixture['home']]??null,$teams[$fixture['away']]??null];
    if (!$home || !$away) return null;
    $baseline=$league==='nba'?115:85;
    $cut=$fixture['kickoff'];
    $rates=[];
    $stats=[];
    foreach ([$home,$away] as $i=>$team) {
        $side=$i?'away':'home';
        $sum=[0,0];$weights=0;
        foreach ($team['logs'] as [$when,$for,$against,$venue,$op]) {
            $w=exp(-max(0,$cut-$when)/(86400*42))*($venue===$side?1.26:.88);
            $other=$teams[$op]??null;
            $def=$other?max(-7,min(7,$other['allowed']/$other['games']-$baseline)):0;
            $off=$other?max(-7,min(7,$other['scored']/$other['games']-$baseline)):0;
            $sum[0]+=$w*($for-.32*$def);$sum[1]+=$w*($against-.32*$off);$weights+=$w;
        }
        $recent=array_filter($team['logs'],fn($entry)=>$entry[0]<$cut && $cut-$entry[0]<7*86400);
        $last=end($team['logs']);
        $rates[]=[($sum[0]+3*$baseline)/($weights+3),($sum[1]+3*$baseline)/($weights+3),($cut-$last[0])/86400];
        $stats[]=['played'=>$team['games'],'rank'=>$team['rank'],'wins'=>$team['wins'],'pf'=>round($team['scored']/$team['games'],1),
            'pa'=>round($team['allowed']/$team['games'],1),'metrics'=>$team['metrics'],'leaders'=>$team['leaders'],
            'lastSevenDays'=>count($recent),'boxGames'=>$team['boxGames']??0,'rest'=>round(($cut-$last[0])/86400,1)];
    }
    $edge=empty($fixture['neutral'])?($league==='nba'?1.4:1.8):0;
    $edge+=max(-1.8,min(1.8,.8*(min(4,$rates[0][2])-min(4,$rates[1][2]))));
    $h=.54*$rates[0][0]+.46*$rates[1][1]+$edge;$a=.54*$rates[1][0]+.46*$rates[0][1]-$edge;
    // A short turnaround already affects the edge. This separate capped
    // term measures accumulated games beyond the normal weekly schedule.
    foreach([0,1] as $i){
        $load=max(0,$stats[$i]['lastSevenDays']-($league==='nba'?3:2));
        $cost=min(1.2,.45*$load)*max(0,min(1,(4-$rates[$i][2])/2));
        if($i===0)$h-=$cost;else $a-=$cost;
    }
    $total=$h+$a;$margin=$h-$a;
    if (isset($market['total']) && abs($market['total']-$total)<28) $total=.80*$total+.20*$market['total'];
    if (isset($market['homeWin'])) $margin=.84*$margin+.16*max(-18,min(18,6.5*log($market['homeWin']/(1-$market['homeWin']))));
    return ['mean'=>[round(($total+$margin)/2,1),round(($total-$margin)/2,1)],'homeWin'=>round(100/(1+exp(-$margin/8)),1),
        'teams'=>$stats,'market'=>$market];
}
function bb_window(array $cfg,DateTimeImmutable $now,?string $day=null):array {
    $zone=new DateTimeZone('Europe/Istanbul');
    $now=$now->setTimezone($zone);$today=$now->setTime(0,0);
    $first=$today;$last=$today->modify('+7 days');
    if ($day!==null) {
        if (!cp_valid_date($day)) throw new InvalidArgumentException('DATE');
        $first=new DateTimeImmutable($day,$zone);
        if ($first<$today||$first>$last) throw new InvalidArgumentException('DATE');
        $last=$first;
    }
    try {$idd=bb_iddaa($cfg,$now);} catch(Throwable $e) {$idd=[];}
    $catalog=bb_catalog();
    $end=$last->modify('+1 day')->getTimestamp();$start=$first->getTimestamp();
    $discipline=pp_read(__DIR__.'/../assets/basketball-fouls.json');
    $rows=[];$notes=[];$reviews=[];
    foreach (BB_LEAGUES as $lg) {
        $clubs=$catalog['teams'][$lg]??[];
        $fixtures=bb_data($cfg,$lg,$now);
        if ($lg==='nba' && $last->format('Ym')!==$now->format('Ym'))
            $fixtures=bb_merge($fixtures,bb_refresh($cfg,$lg,$now,$last));
        if ($lg==='nba' && (int)$now->format('j')<=3)
            $fixtures=bb_merge($fixtures,bb_refresh($cfg,$lg,$now,$now->modify('-4 days')));
        $fixtures=array_filter($fixtures,static fn($g)=>empty($g['inactive']));
        $opener=null;$leagueZone=new DateTimeZone('America/New_York');
        if ($lg==='nba') foreach ($fixtures as $g) {
            $kick=(new DateTimeImmutable('@'.$g['kickoff']))->setTimezone($leagueZone);
            if ($kick->format('m')==='10' && ($opener===null||$kick<$opener)) $opener=$kick;
        }
        $advanced=bb_boxes($cfg,$lg);
        $target=[];$market=[];
        foreach ($fixtures as $g) if ($g['kickoff']>=$start&&$g['kickoff']<$end) $target[$g['id']]=$g;
        $matched=0;
        foreach ($idd['data']??[] as $g) {
            if ($g['league']!==$lg||$g['kickoff']<$start||$g['kickoff']>=$end) continue;
            $h=bb_team_id($clubs,$g['home']);$a=bb_team_id($clubs,$g['away']);
            if (!$h||!$a||$h===$a) continue;
            $id=null;
            foreach ($target as $p) if ($p['home']===$h&&$p['away']===$a&&abs($p['kickoff']-$g['kickoff'])<=7200) {$id=$p['id'];break;}
            $id??=$g['id'];
            $matchedFixture=$target[$id]??[];
            $target[$id]=array_replace($matchedFixture,['id'=>$id,'home'=>$h,'away'=>$a,'kickoff'=>$g['kickoff'],'listing'=>'İddaa',
                'stage'=>$matchedFixture['stage']??$g['stage']??'regular']);
            $market[$id]=$g['line'];$matched++;
        }
        $summary=bb_summary($fixtures,$now->getTimestamp(),$advanced,$discipline[$lg]??[]);
        foreach ($target as $g) {
            if (empty($clubs[$g['home']])||empty($clubs[$g['away']])) continue;
            if (isset($g['score']) || $g['kickoff']<=$now->getTimestamp()) continue;
            $p=bb_project($g,$summary,$lg,$market[$g['id']]??[]);
            $kick=new DateTimeImmutable('@'.$g['kickoff']);
            if ($opener && empty($g['week']) && ($g['stage']??'regular')==='regular') {
                $monday=$opener->modify('monday this week')->setTime(0,0);
                $days=(int)$monday->diff($kick->setTimezone($leagueZone)->setTime(0,0))->format('%r%a');
                if ($days>=0) $g['week']=intdiv($days,7)+1;
            }
            $g['day']=$kick->setTimezone($zone)->format('Y-m-d');
            $rows[]=$g+['league'=>$lg,'projection'=>$p,'listing'=>$lg==='nba'?'ESPN':'EuroLeague'];
        }
        $reviews[$lg]=bb_review($cfg,$lg,$fixtures,$rows,$now);
        $notes[$lg]=['iddaa'=>$matched,'finalsUsed'=>count(array_filter($fixtures,static fn($g)=>isset($g['score'])&&$g['kickoff']<$now->getTimestamp())),
            'boxScores'=>count(array_intersect_key($advanced,$fixtures))];
    }
    usort($rows,static fn($a,$b)=>$a['kickoff']<=>$b['kickoff']?:strcmp($a['id'],$b['id']));
    return ['date'=>$day??$first->format('Y-m-d'),'days'=>array_values(array_unique(array_column($rows,'day'))),
        'rows'=>$rows,'reviews'=>$reviews,'coverage'=>$notes,'iddaaAsOf'=>$idd['asOf']??null,'iddaaStale'=>$idd['stale']??true];
}

// Match the video's deterministic overtime draw after eight quarter weights.
function bb_video_score(string $lg,string $id,array $p):array {
    $score=array_map(static fn($x)=>(int)round($x),$p['mean']);
    if ($score[0]!==$score[1]) return $score;
    $v=2166136261;
    foreach(str_split($lg.'|'.$id.'|'.implode(',',$p['mean'])) as $ch)
        $v=(($v^ord($ch))*16777619)&0xffffffff;
    $random=static function() use (&$v):float {
        $v=(1664525*$v+1013904223)&0xffffffff;
        return $v/4294967296;
    };
    for($i=0;$i<8;$i++) $random();
    $winner=$random()<$p['homeWin']/100?0:1;
    $high=($lg==='nba'?11:9)+(int)($random()*4);
    $score[$winner]+=$high;
    $score[1-$winner]+=$high-1-(int)($random()*4);
    return $score;
}

function bb_rounds(array $fixtures,string $lg,array $predictions,int $now):array {
    $zone=new DateTimeZone($lg==='nba'?'America/New_York':'Europe/Istanbul');
    $groups=[];
    uasort($fixtures,static fn($a,$b)=>$a['kickoff']<=>$b['kickoff']);
    foreach($fixtures as $g){
        $date=(new DateTimeImmutable('@'.$g['kickoff']))->setTimezone($zone);
        $key=$lg==='euroleague'&&!empty($g['round'])
            ?($g['stage']??'regular').'-'.$g['round'].'-'.($g['stageGame']??0)
            :$date->format('o-W');
        $groups[$key]??=['start'=>$g['kickoff'],'monday'=>$date->modify('monday this week')->format('d.m.Y'),'round'=>$g['round']??null,'stage'=>$lg==='nba'?'regular':($g['stage']??'regular'),
            'stageGame'=>$g['stageGame']??null,'total'=>0,'matches'=>[],'count'=>0,'correct'=>0,'exact'=>0,'error'=>0];
        $r=&$groups[$key];
        $r['total']++;
        $score=$g['score']??null;
        if($g['kickoff']>=$now||!$score||min($score)<25||$score[0]===$score[1])continue;
        $saved=$predictions[$g['id']]??null;
        $guess=$saved&&$saved['at']<$g['kickoff']&&$saved['home']===$g['home']&&$saved['away']===$g['away']?$saved['score']:null;
        $r['matches'][]=['home'=>$g['home'],'away'=>$g['away'],'kickoff'=>$g['kickoff'],'actual'=>$score,'forecast'=>$guess,'mean'=>$guess?($saved['mean']??$guess):null];
        if(!$guess)continue;
        $r['count']++;
        $r['correct']+=(int)(($guess[0]>$guess[1])===($score[0]>$score[1]));
        $r['exact']+=(int)($guess===$score);
        $r['error']+=abs($score[0]-$guess[0])+abs($score[1]-$guess[1]);
    }
    unset($r);
    $latest=null;$bias=[];$archive=[];
    foreach($groups as $key=>$r){
        if(!$r['matches'])continue;
        $r['complete']=count($r['matches'])===$r['total'];
        $r['mae']=$r['count']?round($r['error']/(2*$r['count']),1):null;
        $latest=$r;
        if(!$r['complete']||!$r['count'])continue;
        $archive[$key]=$r;
        foreach($r['matches'] as $m){
            if(!$m['forecast'])continue;
            $weight=exp(-($now-$m['kickoff'])/(86400*60));
            foreach(['home','away'] as $i=>$side){
                $delta=max(-12,min(12,$m['actual'][$i]-$m['mean'][$i]));
                foreach(['side:'.$side,'attack:'.$m[$side],'defence:'.$m[$i?'home':'away']] as $k){
                    $bias[$k]??=[0,0];$bias[$k][0]+=$weight*$delta;$bias[$k][1]+=$weight;
                }
            }
        }
    }
    foreach($bias as $key=>[$sum,$weight])$bias[$key]=round($sum/($weight+5),4);
    return [$latest,$archive,$bias];
}

function bb_adjust(array $p,array $g,array $bias):array {
    if(!$bias)return $p;
    foreach(['home','away'] as $i=>$side){
        $delta=.15*($bias['side:'.$side]??0)+.24*($bias['attack:'.$g[$side]]??0)+.19*($bias['defence:'.$g[$i?'home':'away']]??0);
        $p['mean'][$i]=round($p['mean'][$i]+max(-3,min(3,$delta)),1);
    }
    $p['homeWin']=round(100/(1+exp(($p['mean'][1]-$p['mean'][0])/8)),1);
    return $p;
}

function bb_review(array $cfg,string $lg,array $fixtures,array &$rows,DateTimeImmutable $now):?array {
    $year=(int)$now->format('Y')-(int)($now->format('n')<7);
    $file=$cfg['storage_dir']."/bb-review-$year-$lg.json";
    $lock=fopen($file.'.lock','c');
    if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException('Review lock unavailable');
    try{
        $old=pp_read($file);
        if(is_file($file)&&!isset($old['predictions']))throw new RuntimeException('Unreadable basketball archive');
        $saved=$old['predictions']??[];
        $ts=$now->getTimestamp();
        if(($old['checked']??0)>$ts)return $old['latest']??null;
        [$latest,$archive,$bias]=bb_rounds($fixtures,$lg,$saved,$ts);
        foreach($rows as &$g){
            if($g['league']!==$lg||!$g['projection'])continue;
            $g['projection']=bb_adjust($g['projection'],$g,$bias);
            $id=$g['id'];
            if($ts>=min($g['kickoff'],$fixtures[$id]['kickoff']??PHP_INT_MAX)||isset($fixtures[$id]['score']))continue;
            $saved[$id]=['at'=>$ts,'home'=>$g['home'],'away'=>$g['away'],'mean'=>$g['projection']['mean'],'score'=>bb_video_score($lg,(string)$id,$g['projection'])];
        }
        unset($g);
        pp_write($file,['checked'=>$ts,'predictions'=>$saved,'latest'=>$latest,'reports'=>$archive,'bias'=>$bias]);
        return $latest;
    }finally{fclose($lock);}
}
