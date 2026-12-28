<?php
declare(strict_types=1);
/*
 * V427 score engine. One forecast per fixture from three independent readings of the match:
 *   market - goal rates implied by iddaa's 1X2 (power margin removal), over 2.5 and both-teams-score prices
 *   power  - club strength on one scale across leagues, cups and Europe (assets/club-power.json + own learning)
 *   table  - the iddaa statistics model (tables, form, motivation, probable XI, head-to-head)
 * The side is the one with the best supported score. V445: the score inside that side follows the round. Every match adds
 * its own score chances to what the round is owed; a score or goal total the round is owed most goes to the match that
 * supports it best. No dice, and high scores appear about as often as the forecasts themselves expect them.
 * Weights were chosen on 2018-23 matches and checked on 2023-26 (docs/ai/HANDOFF.md, V427 and V445).
 */
const SE_VERSION='score-engine-445';
const SE_POLICY='round-score-v445';
const SE_OWED=.5;    // weight of a score the round is still owed
const SE_TOTAL=.5;   // weight of a goal total (0-1, 2, 3, 4, 5+) the round is still owed
const SE_FLOOR=.3;   // a score needs this share of the support of the best score of its side
const SE_KEEP=.25;   // a published score only gives way to a clearly better one
const SE_RHO=-.06;
const SE_SIDE=.3;
const SE_WEIGHTS=['market'=>.85,'power'=>.10,'table'=>.05];

function se_grid(float $h,float $a,array $cal=[]):array {
    $cal+=['rho'=>SE_RHO];$ph=pp_poisson($h,10);$pa=pp_poisson($a,10);$g=[];$sum=0.;
    foreach($ph as $i=>$x)foreach($pa as $j=>$y){$v=$x*$y*sc_factor($i,$j,$h,$a,$cal);$g[$i][$j]=$v;$sum+=$v;}
    foreach($g as $i=>$row)foreach($row as $j=>$v)$g[$i][$j]=$v/$sum;
    return $g;
}
function se_sides(array $g):array {
    $p=['home'=>0.,'draw'=>0.,'away'=>0.,'over25'=>0.,'btts'=>0.];
    foreach($g as $i=>$row)foreach($row as $j=>$v){$p[$i>$j?'home':($i===$j?'draw':'away')]+=$v;if($i+$j>2)$p['over25']+=$v;if($i&&$j)$p['btts']+=$v;}
    return $p;
}
/** Fair 1X2 chances. The power method removes the favourite-longshot bias a proportional split keeps. */
function se_fair(array $odds):array {
    $q=[];foreach(['home','draw','away'] as $k)$q[$k]=1/(float)$odds[$k];
    $lo=.4;$hi=3.;
    for($n=0;$n<40;$n++){$m=($lo+$hi)/2;$s=0.;foreach($q as $v)$s+=$v**$m;if($s>1)$lo=$m;else $hi=$m;}
    return array_map(fn($v)=>$v**$lo,$q);
}
/** $over is the fair chance of more than $line goals (a whole line leaves the exact total out). */
function se_market(array $odds,?float $over=null,?float $btts=null,float $line=2.5):?array {
    if(!pp_market_valid($odds))return null;
    $t=se_fair($odds);
    $loss=function(float $total,float $sup)use($t,$over,$btts,$line):float{
        $h=($total+$sup)/2;$a=($total-$sup)/2;if(min($h,$a)<.12||max($h,$a)>5.5)return INF;
        $g=se_grid($h,$a);$p=se_sides($g);$e=0.;
        if($over!==null&&$line!==2.5){$up=$push=0.;foreach($g as $i=>$row)foreach($row as $j=>$v){if($i+$j>$line)$up+=$v;elseif((float)($i+$j)===$line)$push+=$v;}$p['over25']=$up/max(.01,1-$push);}
        foreach(['home','draw','away'] as $k)$e+=($p[$k]-$t[$k])**2;
        // Without a goals price the draw chance alone fixes the total only weakly; keep it near a normal match.
        $e+=$over!==null?.64*($p['over25']-$over)**2:.0004*($total-2.75)**2;
        if($btts!==null)$e+=.25*($p['btts']-$btts)**2;
        return $e;
    };
    $x=[2.75,2.4*($t['home']-$t['away'])];$best=$loss(...$x);
    for($step=.6;$step>.004;$step/=2)for($moved=true,$n=0;$moved&&$n<12;$n++){
        $moved=false;
        foreach([[1,0],[-1,0],[0,1],[0,-1]] as [$u,$v]){
            $y=[$x[0]+$u*$step,$x[1]+$v*$step];$e=$loss(...$y);
            if($e<$best){$best=$e;$x=$y;$moved=true;}
        }
    }
    return is_finite($best)?['home'=>($x[0]+$x[1])/2,'away'=>($x[0]-$x[1])/2]:null;
}

function se_state(string $dir):array {
    static $cache=[];$epoch=$GLOBALS['se_epoch'][$dir]??0;
    return $cache[$dir][$epoch]??=($dir!==''?pp_read($dir.'/score-engine.json'):[]);
}
/** Name of a club in the power table, or null when it is unknown or ambiguous. */
function se_club(string $name,string $comp):?string {
    static $base=null,$fold=[],$hit=[];
    if($base===null){$doc=pp_read(__DIR__.'/../assets/club-power.json');$base=$doc['teams']??[];foreach($base as $k=>$v)$fold[trim(idl_fold((string)$k))]=(string)$k;foreach($doc['alias']??[] as $k=>$v)$fold[trim(idl_fold((string)$k))]=$v;}
    if($name==='')return null;
    if(array_key_exists($name.'|'.$comp,$hit))return $hit[$name.'|'.$comp];
    $found=$fold[trim(idl_fold($name))]??null;
    if($found===null){
        // Same country first: "Al-Ahli" or "Arsenal" must not jump to another league.
        $land=strtok($comp,'.');$pool=[];
        foreach($base as $k=>$v)if(!str_contains($comp,'.')||($v[3]!==''&&strtok($v[3],'.')===$land))$pool[]=(string)$k;
        $same=array_values(array_filter($pool,fn($k)=>idl_team_same($k,$name)));
        $found=count($same)===1?$same[0]:null;
    }
    return $hit[$name.'|'.$comp]=$found;
}
function se_power(string $dir,array $match):?array {
    static $table=null;$table??=pp_read(__DIR__.'/../assets/club-power.json');
    $comp=(string)($match['competitionId']??'');$own=se_state($dir)['clubs']??[];$r=[];
    foreach(['home','away'] as $side){
        $k=se_club((string)($match[$side]['name']??''),$comp);if($k===null)return null;
        $v=$table['teams'][$k];$d=$own[$k]??[0,0];$r[$side]=[$v[0]+$d[0],$v[1]+$d[1],$k];
    }
    if($r['home'][2]===$r['away'][2])return null;
    $b=$table['base'][$comp]??[.42,.17];
    $final=in_array($comp,['sa.super','tr.super','es.super','it.super','fr.super','de.super','en.shield'],true)||!empty($match['neutral']);
    if($final)$b=[array_sum($b)/2,array_sum($b)/2];
    $cap=fn($x)=>max(.2,min(4.5,exp($x)));
    return ['home'=>$cap($b[0]+$r['home'][0]-$r['away'][1]),'away'=>$cap($b[1]+$r['away'][0]-$r['home'][1]),'clubs'=>[$r['home'][2],$r['away'][2]]];
}
/** Weighted geometric blend of whatever is available. */
function se_mix(array $parts,array $weights):?array {
    $h=$a=$w=0.;
    foreach($parts as $k=>$r)if($r&&($weights[$k]??0)>0){$h+=$weights[$k]*log($r['home']);$a+=$weights[$k]*log($r['away']);$w+=$weights[$k];}
    return $w>0?['home'=>max(.2,min(4.5,exp($h/$w))),'away'=>max(.2,min(4.5,exp($a/$w)))]:null;
}
/** ESPN's own price for this fixture, when it is recent. */
function se_snapshot(array $match,?DateTimeImmutable $now):?array {
    $s=$match['marketSnapshot']??null;$at=is_array($s)?strtotime((string)($s['capturedAt']??'')):false;
    return $now&&$at&&$at<=$now->getTimestamp()&&$now->getTimestamp()-$at<8*86400&&is_array($s['odds']??null)&&pp_market_valid($s['odds'])?$s:null;
}
function se_blend(array $match,array $table,string $dir,bool $informed=true,?DateTimeImmutable $now=null):array {
    $in=$match['authorizedInputs']??[];$mk=$match['iddaaInsight']['market']['probabilities']??[];$odds=$in['marketOdds']??null;$source=null;
    $snap=se_snapshot($match,$now);$goals=null;$line=2.5;
    if(is_array($odds)&&pp_market_valid($odds)&&(isset($mk['1x2'])||!$snap))$source=isset($mk['1x2'])?'iddaa':($match['analysis']['market']['provider']??'market');
    else{
        // Until iddaa lists the match (often only a day or two ahead), the price ESPN carries for the same fixture is used.
        $odds=$snap['odds']??null;
        if($odds){$source=(string)($snap['provider']??'ESPN');if(!isset($mk['over25'])&&isset($snap['total'])){$goals=(float)$snap['total']['over'];$line=(float)$snap['total']['line'];}}
    }
    if(isset($mk['over25']))$goals=(float)$mk['over25'];
    $market=is_array($odds)?se_market($odds,$goals,isset($mk['btts'])?(float)$mk['btts']:null,$line):null;
    $power=se_power($dir,$match);
    $cup=isset(DC_FEEDS[$match['competitionId']??''])&&!in_array($match['competitionId'],DC_LEAGUES,true);
    $w=$market?(se_state($dir)['weights']??SE_WEIGHTS):['power'=>$cup?.5:.75,'table'=>$cup?.5:.25];
    if($market&&isset($in['floorPrices']))$w=['market'=>.6,'power'=>.2,'table'=>.2]; // minimum prices, not a full market
    $known=$informed?$table:null;$parts=['market'=>$market,'power'=>$power,'table'=>$known];$mix=se_mix($parts,$w)??$table;
    $r=fn($x)=>$x?['home'=>round($x['home'],4),'away'=>round($x['away'],4)]:null;
    return [$mix,['version'=>SE_VERSION,'market'=>$r($market),'power'=>$r($power),'table'=>$r($known),'source'=>$market?$source:null,'goalsPrice'=>$market&&$goals!==null,'weights'=>$w,'clubs'=>$power['clubs']??null]];
}
/** The scores other matches of the same round already show, and the score this match showed before. */
function se_slate(?array $predictions=null,?array $keep=null):array {
    static $all=[],$own=null;if($predictions!==null){$all=$predictions;$own=$keep;}
    return [$all,$own];
}
function se_total(int $i,int $j):int { return max(1,min(5,$i+$j)); }
function se_result(int $i,int $j):string { return $i>$j?'home':($i===$j?'draw':'away'); }
/** Chances of the scores of one side (up to six goals each) and of its goal totals. */
function se_given(array $g,string $side,array $learned=[]):array {
    $c=[];$t=array_fill(1,5,0.);$sum=0.;
    for($i=0;$i<=6;$i++)for($j=0;$j<=6;$j++)if(se_result($i,$j)===$side){$c["$i-$j"]=$g[$i][$j];$sum+=$g[$i][$j];}
    foreach($c as $k=>$v){[$i,$j]=array_map('intval',explode('-',$k));$c[$k]=$v/$sum;$t[se_total($i,$j)]+=$c[$k];}
    if($learned){foreach($t as $n=>$v)$t[$n]=$v*($learned[$n]??1.);$sum=array_sum($t);foreach($t as $n=>$v)$t[$n]=$v/$sum;}
    return [$c,$t];
}
/** What the round of this match still owes: the chances of its other forecasts minus the scores they already show. */
function se_used(array $m,array $learned=[]):array {
    [$all,$keep]=se_slate();$owed=[];$total=array_fill(1,5,0.);$kick=strtotime((string)($m['kickoff']??$m['date']??''));
    if($kick)foreach($all as $id=>$p){
        if($id===($m['id']??null)||($p['competitionId']??'')!==($m['competitionId']??'')||($p['quality']['inputs']['engine']['version']??'')!==SE_VERSION
            ||!isset($p['publishedScore']['home'],$p['publishedScore']['away'],$p['expectedGoals']['home'],$p['expectedGoals']['away']))continue;
        if(abs(strtotime((string)($p['kickoff']??$p['date']??''))-$kick)>60*3600)continue;
        [$h,$a]=[(int)$p['publishedScore']['home'],(int)$p['publishedScore']['away']];
        [$c,$t]=se_given(se_grid((float)$p['expectedGoals']['home'],(float)$p['expectedGoals']['away'],$p['scoreSelection']['calibration']??[]),se_result($h,$a),$learned);
        foreach($c as $k=>$v)$owed[$k]=($owed[$k]??0.)+$v;
        foreach($t as $n=>$v)$total[$n]+=$v;
        $owed["$h-$a"]=($owed["$h-$a"]??0.)-1;$total[se_total($h,$a)]-=1;
    }
    return ['owed'=>$owed,'total'=>$total,'keep'=>$keep?$keep['home'].'-'.$keep['away']:null,'learned'=>$learned];
}
/** The best supported score on its own: exact chance plus a share for the right side. */
function se_best(array $g,array $p,float $h,float $a,float $side):array {
    $best=-1.;$pick=[0,0,'draw'];
    foreach($g as $i=>$row)foreach($row as $j=>$v){$u=$v+$side*$p[se_result($i,$j)];if($u>$best){$best=$u;$pick=[$i,$j,se_result($i,$j)];}}
    // Among practically equal scores of that side, take the one closest to the expected goals.
    [$x,$y,$s]=$pick;$top=$g[$x][$y];$near=INF;
    foreach($g as $i=>$row)foreach($row as $j=>$v)if(se_result($i,$j)===$s&&$v>=.95*$top){$d=($i-$h)**2+($j-$a)**2;if($d<$near){$near=$d;$pick=[$i,$j,$s];}}
    return $pick;
}
/** Side from the evidence of the match, score from what the round is owed. Same evidence, same score. */
function se_pick(float $h,float $a,array $cal=[],?float $side=null,array $round=[]):array {
    $side??=SE_SIDE;$g=se_grid($h,$a,$cal);$p=se_sides($g);$pick=se_best($g,$p,$h,$a,$side);$s=$pick[2];
    [$c,$t]=se_given($g,$s,$round['learned']??[]);$top=max($c);$best=-INF;$value=[];
    foreach($c as $k=>$v){
        if($v<SE_FLOOR*$top)continue;
        [$i,$j]=array_map('intval',explode('-',$k));$n=se_total($i,$j);
        $value[$k]=$v/$top+SE_OWED*($v+($round['owed'][$k]??0.))+SE_TOTAL*($t[$n]+($round['total'][$n]??0.));
        if($value[$k]>$best+1e-9){$best=$value[$k];[$x,$y]=[$i,$j];}
    }
    $keep=$round['keep']??null;
    if($keep!==null&&isset($value[$keep])&&$value[$keep]>=$best-SE_KEEP)[$x,$y]=array_map('intval',explode('-',$keep));
    return ['score'=>['home'=>$x,'away'=>$y],'selection'=>['policy'=>SE_POLICY,'sideWeight'=>$side,'probability'=>$g[$x][$y],
        'resultProbability'=>$p[$s],'forcedHighScores'=>false,'calibration'=>$cal]+([$x,$y]!==[$pick[0],$pick[1]]?['roundAlternativeTo'=>$pick[0].'-'.$pick[1]]:[])];
}
/** Goal totals learned from closed rounds: how often 0-1, 2, 3, 4 and 5+ goals came compared with what was forecast. */
function se_goal_habit(string $dir,string $competition):array {
    $s=se_state($dir)['goals']??[];
    return array_map('floatval',$s['by'][$competition]??$s['all']??[]);
}
function se_learn_goals(array $rows):array {
    $sum=['all'=>[array_fill(1,5,0.),array_fill(1,5,0.)]];
    foreach($rows as $r){
        if(empty($r['rates']['home'])||empty($r['rates']['away']))continue;
        $n=se_total((int)$r['score']['home'],(int)$r['score']['away']);
        $x=array_fill(1,5,0.);foreach(se_grid((float)$r['rates']['home'],(float)$r['rates']['away']) as $i=>$row)foreach($row as $j=>$v)$x[se_total($i,$j)]+=$v;
        foreach(['all',$r['competition']] as $k){$sum[$k]??=[array_fill(1,5,0.),array_fill(1,5,0.)];$sum[$k][0][$n]++;foreach($x as $q=>$v)$sum[$k][1][$q]+=$v;}
    }
    // Shrunk: about 200 matches move the shared habit half way, 120 matches a league away from it.
    $fit=function(array $s,array $prior,float $weight):array{
        $n=array_sum($s[1]);$out=[];
        foreach($s[1] as $q=>$x){$share=$n>0?$x/$n:.2;$out[$q]=round(max(.7,min(1.4,($s[0][$q]+$weight*$share*$prior[$q])/max(1e-9,$x+$weight*$share))),4);}
        return $out;
    };
    $all=$fit($sum['all'],array_fill(1,5,1.),200);$by=[];
    foreach($sum as $k=>$s)if($k!=='all')$by[$k]=$fit($s,$all,120);
    return ['matches'=>(int)array_sum($sum['all'][0]),'all'=>$all,'by'=>$by];
}
function se_side_weight(string $dir):float { return (float)(se_state($dir)['side']??SE_SIDE); }

/* ---- learning from closed rounds ---- */
function se_rows(string $dir):array {
    $out=[];
    foreach(glob($dir.'/forecast-review-*.json')?:[] as $file)foreach(pp_read($file)['rounds']??[] as $round)foreach($round['matches']??[] as $r){
        $e=$r['prediction']['engine']??null;$s=fr_score($r['result']['score']??null);
        if(!$e||!$s||($r['prediction']['at']??PHP_INT_MAX)>=($r['kickoff']??0))continue;
        $out[$r['prediction']['id']]=['t'=>(int)$r['kickoff'],'id'=>$r['prediction']['id'],'score'=>$s,'engine'=>$e,'rates'=>$r['prediction']['early']['rates']??se_mix($e,$e['weights']??SE_WEIGHTS),
            'competition'=>preg_replace('/^forecast-review-|(-\d{4}-\d{2})?\.json$/','',basename($file))];
    }
    usort($out,fn($a,$b)=>$a['t']<=>$b['t']?:strcmp($a['id'],$b['id']));
    return $out;
}
function se_judge(array $rows,array $weights,float $side):array {
    $ll=0.;$hit=0;$exact=0;
    foreach($rows as $r){
        $x=se_mix($r['engine'],$weights);$s=$r['score'];
        $p=se_grid($x['home'],$x['away']);$q=se_sides($p);
        $o=$s['home']>$s['away']?'home':($s['home']===$s['away']?'draw':'away');
        $ll-=log(max(1e-9,$q[$o]))+.3*log(max(1e-9,$p[min(10,$s['home'])][min(10,$s['away'])]));
        [$i,$j]=se_best($p,$q,$x['home'],$x['away'],$side);
        $hit+=(int)(($i<=>$j)===($s['home']<=>$s['away']));$exact+=(int)([$i,$j]===[(int)$s['home'],(int)$s['away']]);
    }
    return ['loss'=>$ll/max(1,count($rows)),'sides'=>$hit,'exact'=>$exact];
}
/**
 * Club strength follows the price of every finished match (a price already contains form, injuries and transfers);
 * without a price the goals count, lightly. Blend and side weight change only when the newer quarter confirms them.
 */
function se_learn(string $dir,DateTimeImmutable $now):bool {
    $files=glob($dir.'/forecast-review-*.json')?:[];
    $sign=hash('sha256',implode('|',array_map(fn($f)=>basename($f).filemtime($f).filesize($f),$files)));
    $st=pp_read($dir.'/score-engine.json');
    if(!$files||($st['sign']??'')===$sign)return false;
    $rows=array_values(array_filter(se_rows($dir),fn($r)=>$r['t']<$now->getTimestamp()));
    $clubs=$st['clubs']??[];$seen=$st['seen']??[];
    foreach($rows as $r){
        $e=$r['engine'];if(isset($seen[$r['id']])||empty($e['power'])||empty($e['clubs']))continue;
        $seen[$r['id']]=$r['t'];$err=[];
        foreach(['home','away'] as $s)$err[$s]=!empty($e['market'])
            ?.18*max(-.8,min(.8,log($e['market'][$s]/$e['power'][$s])))
            :.02*max(-2,min(2,(min(6,$r['score'][$s])-$e['power'][$s])/max(.8,$e['power'][$s])));
        [$h,$a]=$e['clubs'];$clubs[$h]??=[0.,0.];$clubs[$a]??=[0.,0.];
        $clubs[$h][0]+=$err['home'];$clubs[$a][1]-=$err['home'];$clubs[$a][0]+=$err['away'];$clubs[$h][1]-=$err['away'];
        foreach([$h,$a] as $k)$clubs[$k]=array_map(fn($v)=>round(max(-.8,min(.8,$v)),4),$clubs[$k]);
    }
    $full=array_values(array_filter($rows,fn($r)=>!empty($r['engine']['market'])&&!empty($r['engine']['power'])&&!empty($r['engine']['table'])));
    $weights=$st['weights']??SE_WEIGHTS;$side=$st['side']??SE_SIDE;$note=['matches'=>count($rows),'priced'=>count($full),'status'=>'collecting'];
    if(count($full)>=200&&count($full)>=($st['fitted']??0)+40){
        $cut=(int)floor(.75*count($full));$train=array_slice($full,-min(900,count($full)),$cut);$test=array_slice($full,$cut);
        $best=se_judge($train,$weights,$side);$pick=$weights;
        foreach([.95,.85,.75,.65,.5] as $m)foreach([.2,.5,.8] as $share){
            $w=['market'=>$m,'power'=>round((1-$m)*$share,3),'table'=>round((1-$m)*(1-$share),3)];$j=se_judge($train,$w,$side);
            if($j['loss']<$best['loss']-1e-9){$best=$j;$pick=$w;}
        }
        $old=se_judge($test,$weights,$side);$new=se_judge($test,$pick,$side);$note['status']='kept';
        if($pick!==$weights&&$new['loss']<$old['loss']-.002){$weights=$pick;$note['status']='updated';}
        $value=fn($j)=>$j['sides']+2*$j['exact'];$ks=$side;$bk=$value(se_judge($train,$weights,$side));
        foreach([.2,.25,.3,.35,.4] as $k)if(($v=$value(se_judge($train,$weights,$k)))>$bk){$bk=$v;$ks=$k;}
        if($ks!==$side&&$value(se_judge($test,$weights,$ks))>$value(se_judge($test,$weights,$side))){$side=$ks;$note['status']='updated';}
        $st['fitted']=count($full);
    }
    if(count($seen)>4000){arsort($seen);$seen=array_slice($seen,0,4000,true);}
    pp_write($dir.'/score-engine.json',['sign'=>$sign,'updatedAt'=>$now->format(DATE_ATOM),'weights'=>$weights,'side'=>$side,'goals'=>se_learn_goals($rows),'clubs'=>$clubs,'seen'=>$seen,'fitted'=>$st['fitted']??0,'learning'=>$note]);
    $GLOBALS['se_epoch'][$dir]=($GLOBALS['se_epoch'][$dir]??0)+1;
    return true;
}

/* ---- one-time move of upcoming forecasts to this engine ---- */
function se_upgrade_due(array $p,array $m,DateTimeImmutable $now):bool {
    $kick=strtotime((string)($m['kickoff']??$p['kickoff']??''));
    $e=$p['quality']['inputs']['engine']??null;
    return (!$e||(isset($e['version'])&&$e['version']!==SE_VERSION)||se_price_new($p,$m,$now))&&($m['date']??$p['date']??'')>='2026-12-24'&&$kick&&$kick>$now->getTimestamp()+900&&isset($p['seed'],$p['expectedGoals'])
        &&se_open($p,$m);
}
/** ESPN has opened a price, or its goals line, that this forecast has not seen yet. */
function se_price_new(array $p,array $m,DateTimeImmutable $now):bool {
    $e=$p['quality']['inputs']['engine']??[];$s=se_snapshot($m,$now);
    return $s&&empty($e['national'])&&($e['source']??null)!=='iddaa'&&(($e['source']??null)===null||(empty($e['goalsPrice'])&&isset($s['total'])));
}
function se_open(array $p,array $m):bool {
    return empty($p['engineChecked'])&&empty($p['result'])&&empty($m['result'])&&!pp_forecast_protected($p)&&empty($p['weeklyPublished'])&&empty($p['manualScore'])&&empty($p['videoPrediction']);
}
/** A forecast made before iddaa opened the match is settled once with iddaa's price, table and probable XI. */
function se_price_due(array $p,array $m,DateTimeImmutable $now):bool {
    $e=$p['quality']['inputs']['engine']??null;$kick=strtotime((string)($m['kickoff']??$p['kickoff']??''));$t=$now->getTimestamp();
    if(!$e||!empty($e['national'])||($e['source']??null)==='iddaa'||!$kick||$kick<$t+900||$kick>$t+5*86400||!se_open($p,$m))return false;
    // Building or revising it already asked iddaa once.
    foreach(['priceCheckedAt','revisedAt','createdAt'] as $k)if($t-(strtotime((string)($p[$k]??''))?:0)<3600)return false;
    return true;
}
function se_upgrade_pending(array $state,DateTimeImmutable $now):bool {
    foreach($state['predictions']??[] as $id=>$p)if(($m=$state['matches'][$id]??null)&&(se_upgrade_due($p,$m,$now)||se_price_due($p,$m,$now)))return true;
    return false;
}
/** Rebuild with fresh iddaa evidence; the stored evidence is used when iddaa does not answer. */
function se_upgrade(array $p,array $m,array $history,DateTimeImmutable $now,array $cfg,?callable $fetcher,array &$days):array {
    $row=['kickoff'=>strtotime($m['kickoff']??$p['kickoff']),'home'=>$p['home']['name'],'away'=>$p['away']['name'],
        'prediction'=>['id'=>$p['id'],'eventId'=>$p['analysis']['iddaa']['eventId']??0]];
    if(vr_resolve($cfg['storage_dir'],$p['competitionId'],$row,$days)){$p['engineChecked']='video-kept';return $p;} // already rendered: keep its score
    $em=$m;if(isset($p['analysis']))$em['analysis']=$p['analysis'];
    if(isset($p['iddaaInsight']))$em['iddaaInsight']=$p['iddaaInsight'];
    $em['authorizedInputs']=$p['inputSnapshot']??[];
    $p['priceCheckedAt']=$now->format(DATE_ATOM);$old=$p['quality']['inputs']['engine']??null;$first=!$old||($old['version']??SE_VERSION)!==SE_VERSION||se_price_new($p,$m,$now);$priced=false;
    [$slate]=se_slate();se_slate($slate,($old['version']??null)===SE_VERSION?($p['publishedScore']??null):null);
    try{[$live,$ok]=pp_iq_pipeline($m,$history,['analysis_network_enabled'=>false]+$cfg,$now,$fetcher,PHP_INT_MAX,true);
        if($ok&&(isset($live['authorizedInputs']['marketOdds'])||!isset($em['authorizedInputs']['marketOdds']))){$em=$live;$priced=isset($live['authorizedInputs']['marketOdds']);}
    }catch(Throwable $e){}
    if(!$first&&!$priced)return $p; // iddaa has not opened it yet; look again later
    $new=pp_build_prediction($em,$history,$now,$cfg);
    foreach(['weeklyPrepared','weeklyPreparedAt','weeklyRound','weeklyPolicy','nationalProvisional','cupRevision413','createdAt','officialLocked','priceCheckedAt'] as $k)if(array_key_exists($k,$p))$new[$k]=$p[$k];
    $new['previousPublishedScore']=$p['publishedScore']??null;$new['revision']=(int)($p['revision']??0)+1;
    $new['revisedAt']=$now->format(DATE_ATOM);$new['revisionReason']=!$old||($old['version']??SE_VERSION)!==SE_VERSION?SE_VERSION:($priced?'iddaa-opened':'market-opened');
    return $new;
}
