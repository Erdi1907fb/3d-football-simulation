<?php
declare(strict_types=1);
/* 11v11 summary of a finished match: the real line-ups, shots, goal build-ups, cards, substitutions and the
 * numbers of one archived final, ready for the 3D film builder (assets/match-summary.js).
 * Everything here is copied from the source; nothing is guessed and no score, forecast or coupon is changed. */
require_once __DIR__.'/finished-matches.php';

const MATCH_SUMMARY_VERSION=2;
/* Average position on the pitch for each place of a formation line, right to left. */
const MS_WIDTH=[1=>[0],2=>[8,-8],3=>[13,0,-13],4=>[20,8,-8,-20],5=>[24,12,0,-12,-24],6=>[25,15,5,-5,-15,-25]];

/* Eleven places for any formation, in the order the source lists its players (goalkeeper, then right to left, back to front). */
function ms_slots(string $formation):?array {
    $lines=array_map('intval',explode('-',$formation));
    if (!preg_match('/^\d(-\d){1,4}$/',$formation) || array_sum($lines)!==10 || min($lines)<1 || max($lines)>6) return null;
    $slots=[['id'=>'GK','role'=>'GK','line'=>'G','x'=>-50,'z'=>0]];$last=count($lines)-1;
    foreach ($lines as $i=>$n) {
        $line=$i===0?'D':($i===$last?'F':'M');$count=$last-1;
        $x=$i===0?-19:($i===$last?16:($count===1?0:-8+16*($i-1)/max(1,$count-1)));
        foreach (MS_WIDTH[$n] as $k=>$z) {
            $side=$z>0?'R':($z<0?'L':'');$wide=abs($z)>=20;
            if ($line==='D') $role=$wide?($n===5?$side.'WB':$side.'B'):'CB';
            elseif ($line==='F') $role=$n>=3&&$z!==0?$side.'W':'ST';
            elseif ($wide) $role=$lines[0]===3||$lines[0]===5&&$n>=5?$side.'WB':($i===$last-1&&$count>1?$side.'W':$side.'M');
            elseif ($n===3 && $z!==0 && $i===$last-1 && $count>1) $role=$side.'W';
            elseif ($count>1 && $i===1) $role='DM';
            elseif ($count>1 && $i===$last-1) $role='AM';
            else $role='CM';
            $slots[]=['id'=>$side.$role.($k+1),'role'=>$role,'line'=>$line,
                'x'=>$x+($line==='D'&&$wide?6:0)+($line==='F'&&$z!==0&&$n>=3?-5:0),
                'z'=>$line==='F'&&$n>=3?$z*1.7:($line==='M'&&$n===3&&$z!==0&&$role!=='CM'&&$role!=='DM'?$z*1.7:$z)];
        }
    }
    return $slots;
}

/* A source player joined to the squad entry that carries the photo and the birth date. */
function ms_player(array $p,array $slot,array $pool,array $registry,string $team,array &$seen):array {
    $row=['n'=>(string)$p['name'],'j'=>is_numeric($p['jersey_number']??null)?(int)$p['jersey_number']:null];
    $free=static fn($list)=>array_values(array_filter($list,static fn($q)=>!isset($seen[(string)($q['id']??'')])));
    $found=idl_player($row,$free($pool),$team,$slot['role'],$free($registry));
    if (isset($seen[(string)$found['id']])) $found=['id'=>'src-'.$p['id'],'number'=>$row['j'],'appearance'=>null,'portrait'=>null];
    $seen[(string)$found['id']]=true;
    $keep=array_intersect_key($found,array_flip(['id','number','dateOfBirth','appearance','portrait','physical','shirtName','playingName','providerIds']));
    return ['ref'=>(int)$p['id'],'name'=>(string)$p['name'],'shortName'=>(string)($p['short_name']??$p['name']),'roles'=>[$slot['role']],
        'position'=>$slot['role'],'isCaptain'=>!empty($p['captain'])]+$keep;
}

/* V446: players of an older record who had no squad entry (another form of the name) are looked up again. */
function ms_relink(array $kept,string $comp,array $cfg):array {
    foreach (['home','away'] as $t=>$k) {
        $list=&$kept['lineups']['teams'][$t];if (!is_array($list)) { unset($list);continue; }
        $side=['name'=>(string)($kept['fixture'][$k]['name']??'')];$entry=idl_club_entry($side,$side['name'],$comp);$espn=(string)($entry['espnId']??'');
        $pool=idl_pool(['home'=>$side+['espnId'=>$espn],'competitionId'=>$comp],'home',null,$cfg,$side['name']);$registry=idl_registry_pool($espn,$pool);
        $seen=[];foreach (['players','bench'] as $b) foreach ($list[$b]??[] as $p) $seen[(string)$p['id']]=true;
        foreach (['players','bench'] as $b) foreach ($list[$b]??[] as $i=>$p) {
            if (!preg_match('/^(?:idd|src)-/',(string)$p['id'])) continue;
            $free=static fn($l)=>array_values(array_filter($l,static fn($q)=>!isset($seen[(string)($q['id']??'')])));
            $q=idl_player(['n'=>(string)$p['name'],'j'=>$p['number']??null],$free($pool),'x',(string)($p['position']??'CM'),$free($registry));
            if (str_starts_with((string)$q['id'],'idd-')||isset($seen[(string)$q['id']])) continue;
            $seen[(string)$q['id']]=true;$list[$b][$i]=array_merge($p,array_filter(array_intersect_key($q,array_flip(['id','dateOfBirth','appearance','portrait','physical','providerIds'])),static fn($v)=>$v!==null));
        }
        unset($list);
    }
    return $kept;
}

function ms_team(array $raw,array $side,string $comp,array $cfg,array $average):?array {
    $slots=ms_slots((string)($raw['formation']??''));
    if (!$slots || count($raw['players']??[])!==11 || ($raw['players'][0]['position']??'')!=='G') return null;
    $entry=idl_club_entry($side,(string)($raw['team_name']??''),$comp);$espn=(string)($entry['espnId']??'');
    $pool=idl_pool(['home'=>$side+['espnId'=>$espn],'competitionId'=>$comp],'home',null,$cfg,(string)($raw['team_name']??''));
    $registry=idl_registry_pool($espn,$pool);$key=preg_replace('/[^a-z0-9]/','',pp_public_name($side['name']))?:'team';$seen=[];
    $players=$bench=[];
    $spot=static function(int $id)use($average):?array{foreach($average as $a)if(($a['player_id']??null)===$id&&is_numeric($a['x']??null)&&is_numeric($a['y']??null))return[(float)$a['x'],(float)$a['y']];return null;};
    foreach ($raw['players'] as $i=>$p) $players[]=ms_player($p,$slots[$i],$pool,$registry,$key,$seen)+['slot'=>$slots[$i],'average'=>$spot((int)$p['id'])];
    foreach ($raw['substitutes']??[] as $p) {
        $role=['G'=>'GK','D'=>'CB','M'=>'CM','F'=>'ST'][$p['position']??'']??'CM';
        $bench[]=ms_player($p,['role'=>$role],$pool,$registry,$key,$seen)+['line'=>$p['position']??'M'];
    }
    return ['teamId'=>$espn,'formation'=>$raw['formation'],'players'=>$players,'bench'=>$bench,
        'source'=>['name'=>'BSD','status'=>'provider-lineup','selectionBasis'=>'finished-match','stale'=>false]];
}

/* Provider answers reduced to what the film needs. Positions become [distance to the attacked goal, across from the
 * attack's left], both 0..100, for shots and for every step of a goal. The source counts the goal mouth from the other
 * post (V446: the point where 1259 blocked shots were stopped lies on the mirrored line in 97 % of cases). */
function ms_convert(array $lineups,array $stats,array $incidents,array $plays,array $people,array $game):array {
    $num=static fn($v)=>is_numeric($v)?(float)$v:null;
    $second=[];
    foreach ($plays['commentary']??[] as $x) if (is_int($x['second']??null) && isset($x['minute']))
        $second[]=['type'=>(string)$x['type'],'side'=>($x['team']??'')==='home'?0:1,'min'=>(int)$x['minute'],'added'=>(int)($x['added_time']??0),'sec'=>$x['second'],'player'=>$x['player']['id']??null];
    $at=static function(string $kind,int $side,array $row,?int $player)use($second):?int{foreach($second as $s)if(str_contains($s['type'],$kind)&&$s['min']===$row['min']&&$s['added']===$row['added']&&($player===null?$s['side']===$side:$s['player']===$player))return $s['sec'];return null;};
    $shots=$goals=$cards=$subs=$reviews=$missed=[];
    foreach ($stats['shotmap']??[] as $s) {
        $x=$num($s['pos']['x']??null);$y=$num($s['pos']['y']??null);
        if (($s['sit']??'')==='shootout' || $x===null || $y===null || !isset($s['home'],$s['min'])) continue;
        $row=['side'=>$s['home']?0:1,'min'=>(int)$s['min'],'added'=>max(0,(int)($s['added']??0)),'at'=>[round($x,1),round($y,1)],
            'end'=>[round(100-($num($s['gm']['y']??null)??50),1),round(max(0,$num($s['gm']['z']??null)??0)/38*2.44,2)],
            'type'=>(string)($s['type']??'miss'),'situation'=>(string)($s['sit']??'regular'),'body'=>($s['body']??'')==='head'?'head':(($s['body']??'')==='left-foot'?'left':'right'),
            'xg'=>round((float)($s['xg']??0),3),'xgot'=>round((float)($s['xgot']??0),3),'ref'=>isset($s['player_id'])?(int)$s['player_id']:null,'own'=>($s['gtype']??'')==='own'];
        if (is_numeric($s['block']['x']??null) && is_numeric($s['block']['y']??null)) $row['stop']=[round((float)$s['block']['x'],1),round((float)$s['block']['y'],1)];
        $shots[]=$row;
    }
    foreach ($incidents['incidents']??[] as $x) {
        if (!isset($x['minute'],$x['is_home']) || !is_bool($x['is_home'])) continue;
        $row=['side'=>$x['is_home']?0:1,'min'=>(int)$x['minute'],'added'=>max(0,(int)($x['added_time']??0))];$type=$x['type']??'';
        if ($type==='goal') {
            $flip=static fn(array $p)=>$row['side']===0?[round(100-(float)$p['x'],1),round(100-(float)$p['y'],1)]:[round((float)$p['x'],1),round((float)$p['y'],1)];
            $path=[];
            foreach ($x['sequence']??[] as $p) {
                if (!is_numeric($p['pos']['x']??null) || !is_numeric($p['pos']['y']??null)) continue;
                $step=['ref'=>(int)($p['pid']??0),'event'=>(string)($p['event']??'pass'),'at'=>$flip($p['pos']),'body'=>($p['body']??'')==='head'?'head':(($p['body']??'')==='left-foot'?'left':(($p['body']??'')==='right-foot'?'right':''))];
                if (is_numeric($p['end']['x']??null) && is_numeric($p['end']['y']??null)) $step['to']=$flip($p['end']);
                if (is_numeric($p['gk']['x']??null) && is_numeric($p['gk']['y']??null)) { $k=$flip($p['gk']);$step['keeper']=$k[0]>50?[round(100-$k[0],1),round(100-$k[1],1)]:$k; }
                $path[]=$step;
            }
            $kind=(string)($x['goal_type']??'');
            $goals[]=$row+['kind'=>$kind==='penalty'?'penalty':($kind==='ownGoal'?'own':'open'),'ref'=>isset($x['player_id'])?(int)$x['player_id']:null,
                'name'=>$x['player']??null,'assist'=>isset($x['assist_id'])?(int)$x['assist_id']:null,'assistName'=>$x['assist']??null,'sec'=>$at('goal',$row['side'],$row,isset($x['player_id'])?(int)$x['player_id']:null),'path'=>$path];
        } elseif ($type==='card') {
            $cards[]=$row+['kind'=>in_array($x['card_type']??'',['red','yellowRed'],true)?'red':'yellow','second'=>($x['card_type']??'')==='yellowRed','ref'=>isset($x['player_id'])?(int)$x['player_id']:null,'name'=>$x['player']??null];
        } elseif ($type==='substitution' && isset($x['player_in_id'],$x['player_out_id'])) {
            $subs[]=$row+['in'=>(int)$x['player_in_id'],'out'=>(int)$x['player_out_id']];
        } elseif ($type==='penalty_missed') {
            $missed[]=$row+['ref'=>isset($x['player_id'])?(int)$x['player_id']:null];
        } elseif ($type==='varDecision') {
            $reviews[]=$row+['decision'=>(string)($x['decision']??''),'confirmed'=>(bool)($x['confirmed']??false),'ref'=>isset($x['player_id'])?(int)$x['player_id']:null,'name'=>$x['player']??null];
        }
    }
    $order=static fn($a,$b)=>[$a['min'],$a['added']]<=>[$b['min'],$b['added']];
    foreach ([&$shots,&$goals,&$cards,&$subs,&$reviews,&$missed] as &$list) usort($list,$order);
    unset($list);
    $corners=[];
    foreach ($second as $s) if ($s['type']==='corner') $corners[]=['side'=>$s['side'],'min'=>$s['min'],'added'=>$s['added'],'sec'=>$s['sec']];
    usort($corners,$order);
    $errors=[];$takers=[[],[]];
    foreach ($people['player_stats']??[] as $p) {
        $id=(int)($p['player_id']??0);$side=($p['team_id']??0)===($game['home_team_id']??-1)?0:1;
        foreach (['error_lead_to_a_goal'=>'goal','clearance_off_line'=>'line'] as $from=>$kind) for ($i=0;$i<min(3,(int)($p[$from]??0));$i++) $errors[]=['kind'=>$kind,'side'=>$side,'ref'=>$id];
        if (($p['total_cross']??0)>=2) $takers[$side][$id]=(int)$p['total_cross'];
    }
    foreach ($takers as &$list) { arsort($list);$list=array_slice(array_keys($list),0,4); }
    unset($list);
    $pick=static function(array $s)use($num):array{$out=[];foreach(['possession'=>'ball_possession','shots'=>'total_shots','on'=>'shots_on_target','xg'=>'expected_goals','passes'=>'passes','completedPasses'=>'accurate_passes','corners'=>'corner_kicks','saves'=>'goalkeeper_saves','fouls'=>'fouls','offsides'=>'offsides','yellow'=>'yellow_cards','red'=>'red_cards']as$k=>$f){$v=$s[$f]??null;$v=$num(is_array($v)?($v['value']??null):$v);if($v!==null)$out[$k]=$v;}return$out;};
    $both=static fn(array $set)=>[$pick($set['home']??[]),$pick($set['away']??[])];
    $added=[];
    foreach ($incidents['incidents']??[] as $x) if (($x['type']??'')==='injuryTime' && is_numeric($x['length']??null)) $added[(int)($x['minute']??0)]=(int)$x['length'];
    $shootout=$game['penalty_shootout']??null;
    return ['shots'=>$shots,'goals'=>$goals,'cards'=>$cards,'subs'=>$subs,'reviews'=>$reviews,'missed'=>$missed,'corners'=>$corners,'errors'=>$errors,'takers'=>$takers,
        'stats'=>$both($stats['stats']??[]),'half'=>$both($stats['stats']['first_half']??[]),'added'=>['45'=>$added[45]??null,'90'=>$added[90]??null],
        'shootout'=>is_array($shootout)&&is_int($shootout['home']??null)&&is_int($shootout['away']??null)?[$shootout['home'],$shootout['away']]:null];
}

function ms_find(array $cfg,string $comp,string $id):?array {
    foreach (fm_archive_rounds($cfg) as $round) if ($round['competition']===$comp) foreach ($round['matches'] as $m) if ($m['id']===$id) return $m+['round'=>$round['round']??null];
    return null;
}

/* Small clubs' line-ups can miss a substitute who scored: he joins the bench under the name the goal carries. */
function ms_complete(array $teams,array $doc):array {
    foreach ($doc['goals'] as $g) {
        if (empty($g['ref']) || empty($g['name'])) continue;
        $t=$g['kind']==='own'?1-$g['side']:$g['side'];
        if (in_array($g['ref'],array_column(array_merge($teams[0]['players'],$teams[0]['bench'],$teams[1]['players'],$teams[1]['bench']),'ref'),true)) continue;
        $name=(string)$g['name'];$parts=preg_split('/\s+/u',trim($name));$short=count($parts)>1?mb_substr($parts[0],0,1).'. '.implode(' ',array_slice($parts,1)):$name;
        $teams[$t]['bench'][]=['ref'=>$g['ref'],'name'=>$name,'shortName'=>$short,'roles'=>['ST'],'position'=>'ST','isCaptain'=>false,'id'=>'src-'.$g['ref'],'number'=>null,'appearance'=>null,'portrait'=>null,'line'=>'F'];
    }
    return $teams;
}

/* The film's score and scorers have to be the archived ones. */
/* The film ends on the score after extra time; the results list keeps the 90-minute score of a cup tie. Null = the sources disagree. */
function ms_score(array $doc,array $m):?array {
    $all=$regular=[0,0];
    foreach ($doc['goals'] as $g) if (!empty($g['ref'])) { $all[$g['side']]++;if ($g['min']<=90) $regular[$g['side']]++; }
    $listed=array_map('intval',array_values($m['score']));
    return $all===$listed || (!empty($m['story']['post']['extraTime']) && $regular===$listed) ? $all : null;
}

function ms_match(array $cfg,string $comp,string $id,DateTimeImmutable $now,?callable $fetcher=null):array {
    if (!isset(GD_LEAGUES[$comp])) return ['error'=>'summary_unavailable'];
    $m=ms_find($cfg,$comp,$id);
    if (!$m) return ['error'=>'unknown_match'];
    $file=$cfg['storage_dir'].'/match-summary-'.substr(hash('sha256',$comp.'|'.$id),0,24).'.json';
    $kept=pp_read($file);$ts=$now->getTimestamp();$kick=strtotime($m['kickoff']);
    // V446: records kept before the goal mouth was read the right way round are turned, not asked for again.
    if (($kept['version']??0)===1) { foreach ($kept['shots'] as &$s) $s['end'][0]=round(100-$s['end'][0],1);unset($s);$kept=ms_relink($kept,$comp,$cfg);$kept['version']=2;pp_write($file,$kept); }
    $valid=($kept['version']??0)===MATCH_SUMMARY_VERSION && $kept['listed']===array_values($m['score']);
    // Providers correct positions in the hours after a match.
    if ($valid && ($kept['at']>=$kick+21600 || $ts-$kept['at']<600)) return $kept;
    try {
        $event=gd_event($cfg,$comp,$m,$now,$fetcher);
        if (!$event) return $valid?$kept:['error'=>'summary_preparing'];
        $n=(int)$event['id'];$get=static fn(string $part)=>gd_fetch("/api/v2/events/$n/$part/",$cfg,$now,$fetcher);
        $optional=static function(string $part)use($get):array{try{return $get($part);}catch(Throwable $e){return[];}};
        $lineups=$get('lineups');$stats=$get('stats');$incidents=$get('incidents');
        if (empty($stats['shotmap'])) return ['error'=>'summary_unavailable'];
        $doc=ms_convert($lineups,$stats,$incidents,$optional('commentary'),$optional('player-stats'),$event);
        $teams=[];
        foreach (['home','away'] as $i=>$side) $teams[$i]=ms_team($lineups['lineups'][$side]??[],['name'=>$m[$side]],$comp,$cfg,$stats['average_positions'][$side]??[]);
        if (!$teams[0] || !$teams[1]) return ['error'=>'summary_unavailable'];
        $teams=ms_complete($teams,$doc);
        $score=ms_score($doc,$m);
        if (!$score) return $valid?$kept:['error'=>'summary_preparing'];
    } catch (Throwable $e) {
        error_log('Match summary '.$comp.': '.$e->getMessage());
        return $valid?$kept:['error'=>'summary_preparing'];
    }
    $out=['version'=>MATCH_SUMMARY_VERSION,'at'=>$ts,'score'=>$score,'listed'=>array_values($m['score']),'seed'=>(int)hexdec(substr(hash('sha256',$id),0,7)),
        'fixture'=>['id'=>$id,'date'=>(new DateTimeImmutable($m['kickoff']))->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('Y-m-d'),'kickoff'=>$m['kickoff'],'competitionId'=>$comp,
            'home'=>['name'=>$m['home'],'espnId'=>$teams[0]['teamId']?:null],'away'=>['name'=>$m['away'],'espnId'=>$teams[1]['teamId']?:null],
            'neutral'=>!empty($event['is_neutral_ground']),'round'=>$m['round'],'finished'=>true],
        'lineups'=>['teams'=>$teams]]+$doc;
    pp_write($file,$out);ms_prune($cfg['storage_dir']);
    return $out;
}

/* Shared hosting: keep the sixty newest summaries. */
function ms_prune(string $dir):void {
    $files=glob($dir.'/match-summary-*.json')?:[];
    if (count($files)<=60) return;
    usort($files,static fn($a,$b)=>filemtime($b)<=>filemtime($a));
    foreach (array_slice($files,60) as $f) @unlink($f);
}
