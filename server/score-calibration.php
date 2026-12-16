<?php
declare(strict_types=1);

// A shared tempo shock preserves both goal means. Dixon-Coles transfers mass
// between 0-0/1-1 and 1-0/0-1 without changing either marginal distribution.
function sc_factor(int $i,int $j,float $h,float $a,array $model):float {
    if(empty($model['rho'])&&empty($model['tempo']))return 1.;
    $r=min(.9/max(1,$h*$a),max(-.9/max(1,$h,$a),$model['rho']??0));
    $base=match(true){
        !$i&&!$j=>1-$h*$a*$r,
        !$i&&$j===1=>1+$h*$r,
        $i===1&&!$j=>1+$a*$r,
        $i===1&&$j===1=>1-$r,
        default=>1.
    };
    $d=$model['tempo']??0;
    if(!$d)return $base;
    $n=$i+$j;$x=$d*($h+$a);
    return .5*$base+.25*(exp(-$x)*(1+$d)**$n+exp($x)*(1-$d)**$n);
}
function sc_fit(array $rows):array {
    $n=count($rows);
    $default=['rho'=>0.,'tempo'=>0.,'training'=>$n,'validation'=>0];
    if($n<60)return $default;
    // Newest closed rounds first. Never split one round between fit and check.
    $edge=$rows[(int)floor(.25*$n)][4];
    $best=0.;$choice=$default;
    foreach([0.,-.05,-.1,.05] as $rho)foreach([0.,.22,.36] as $tempo){
        $model=compact('rho','tempo');$gain=[0.,0.];$count=[0,0];
        foreach($rows as [$i,$j,$h,$a,$time,$w]){
            $k=(int)($time>=$edge);
            $gain[$k]+=$w*log(sc_factor($i,$j,$h,$a,$model));$count[$k]++;
        }
        if($count[0]>=40&&$count[1]>=15&&$gain[0]>$best){
            $best=$gain[0];$choice=$model+['training'=>$count[0],'validation'=>$count[1],'holdoutGain'=>$gain[1]];
        }
    }
    if(($choice['holdoutGain']??0)<log(3.) || $best<log(3.))return $default;
    return $choice;
}

// Only known absences with observed scoring production count. Do not infer
// injuries from an uncertain bench or use a lineup fetched after publication.
function sc_availability(string $dir,array $match,int $cut,array &$play):array {
    $id=$match['id']??'';
    if(!preg_match('/^[a-f0-9]{24}$/D',$id))return [];
    $snap=pp_read("$dir/players-match-$id.json");
    if(!$snap)return [];
    $snap=pp_available_xi($snap,$match);
    $logs=[];
    foreach($snap['teams']??[] as $i=>$team){
        $time=strtotime($team['source']['asOf']??$snap['asOf']??'');
        if(!$time||$time>$cut||$cut-$time>86400||!isset($play['scorers'][$i]))continue;
        $names=[];
        foreach($team['unavailable']??[] as $p)if(is_array($p))foreach(['name','iddaaName'] as $key)
            if(!empty($p[$key]))$names[]=pp_public_name($p[$key]);
        $loss=0;$creator=0;
        $names=array_unique($names);
        $bench=[];$starters=[];
        foreach(['bench','players'] as $section)foreach($team[$section]??[] as $p){
            foreach(['name','shortName'] as $key)if(!empty($p[$key])){
                $keyName=pp_public_name($p[$key]);
                if($section==='bench')$bench[$keyName]=true;else $starters[$keyName]=true;
            }
        }
        foreach($play['scorers'][$i] as $k=>$p){
            $n=pp_public_name($p['name']);
            $out=in_array($n,$names,true);
            $reserve=isset($bench[$n])&&!isset($starters[$n]);
            if(!$out&&!$reserve)continue;
            $weight=$out?1.:((($team['source']['status']??'')==='provider-lineup')?.55:.25);
            $loss+=$weight*min(1,$p['goals']/($p['apps']+6));
            $creator+=$weight*min(1,($p['assists']??0)/($p['apps']+8));
            if($out)unset($play['scorers'][$i][$k]);
        }
        $play['scorers'][$i]=array_values($play['scorers'][$i]);
        $logs[$i]=-min(.045,.055*$loss+.025*$creator);
    }
    return $logs;
}
