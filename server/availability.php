<?php
declare(strict_types=1);
/* Dated user-provided absence evidence. Confirmed match XI supersedes an estimate. */
function pp_availability_snapshot(array $snapshot,array $m):array{
 if(!empty($m['concept']))return $snapshot;$rules=pp_read(__DIR__.'/../assets/availability-overrides.json');
 foreach(['home','away']as$i=>$side){if(empty($snapshot['teams'][$i])||($snapshot['teams'][$i]['source']['status']??'')==='provider-lineup')continue;$t=&$snapshot['teams'][$i];$excluded=[];
 $other=$side==='home'?'away':'home';$fixtureAbsences=[];
 foreach($rules['entries']??[] as $r){
  if(pp_public_name($m[$side]['name']??'')!==pp_public_name($r['team']) ||
     ($m['date']??'')<$r['from'] || ($m['date']??'')>$r['until'] ||
     (isset($r['competitionId'])&&($m['competitionId']??'')!==$r['competitionId']) ||
     (isset($r['opponent'])&&pp_public_name($m[$other]['name']??'')!==pp_public_name($r['opponent'])))continue;
  $key=pp_public_name($r['name']);
  $excluded[$key]=$r;
  foreach($r['aliases']??[] as $alias)$excluded[pp_public_name($alias)]=$r;
  if(isset($r['opponent']))$fixtureAbsences[$key]=['name'=>$r['name'],'id'=>null,'status'=>$r['status'],'source'=>$r['source'],'reason'=>$r['note']];
 }
 if($fixtureAbsences){
  $previous=array_column($t['unavailable']??[],null,'name');
  foreach($fixtureAbsences as $absence)$previous[$absence['name']]=$absence;
  $t['unavailable']=array_values($previous);
 }
 $pool=array_merge($t['players']??[],$t['bench']??[]);foreach($pool as$p)if(pp_lineup_out($p))$excluded[pp_public_name($p['name'])]=['source'=>$p['availabilityEvidence']['source']??$t['source']['name']??'provider'];if(!$excluded){unset($t);continue;}$available=[];foreach($pool as$p){if(isset($excluded[pp_public_name($p['name'])])||pp_lineup_out($p))continue;$available[]=$p;}$changed=false;$xi=$t['players'];
 foreach($xi as$j=>$p)if(isset($excluded[pp_public_name($p['name'])])){$used=array_fill_keys(array_column($xi,'id'),true);$candidates=array_values(array_filter($available,fn($q)=>!isset($used[$q['id']])));$fit=pp_lineup_fit([$p['position']??$p['roles'][0]??'CB'],$candidates,[$p]);if(!$fit)continue;$q=$fit[0];$q['roles']=$p['roles'];$q['position']=$p['position'];$xi[$j]=$q;$changed=true;}
 if($changed){$t['players']=$xi;$t['source']['availabilityRepair']=['source'=>'dated-report-or-provider-absence','asOf'=>$fixtureAbsences?$m['date']:($rules['asOf']??null),'excluded'=>array_keys($excluded)];$t['source']['status']='estimated-availability-repair';}$used=array_fill_keys(array_column($t['players'],'id'),true);$t['bench']=array_values(array_filter($t['bench']??[],fn($p)=>!isset($used[$p['id']])&&!isset($excluded[pp_public_name($p['name'])])));unset($t);
 }return $snapshot;
}

// Fixture-specific corrections never mutate a club roster or a past forecast.
function pp_available_xi(array $snapshot,array $fixture):array {
    foreach(['home','away'] as $i=>$side){
        if(empty($snapshot['teams'][$i]['players']))continue;
        $team=$snapshot['teams'][$i];
        $out=$team['unavailable']??[];
        if(($fixture['id']??'')==='fc3a714108f56a96ff5bb585' && $i===1 &&
            (string)($fixture[$side]['espnId']??$team['teamId']??'')==='997' &&
            !in_array('173896',array_column($out,'id'),true)){
            $out[]=['name'=>'Mohamed Salah','id'=>'173896','iddaaName'=>'M.Salah','status'=>'injured','basis'=>'fixture-editor'];
        }
        if(!$out)continue;
        // Prefer the source's announced XI over an old provisional absence.
        if(($team['source']['status']??'')==='provider-lineup'){
            $out=array_filter($out,static fn($a)=>!is_array($a)||($a['basis']??'')!=='fixture-editor');
            $team['unavailable']=array_values($out);
        }
        $blocked=static function($p)use($out){
            foreach($out as $a){
                if(!is_array($a))continue;
                if(!empty($a['id']) && (string)$a['id']===(string)($p['id']??''))return true;
                foreach([$a['name']??'',$a['iddaaName']??''] as $n)
                    if($n!=='' && in_array($n,[$p['name']??null,$p['shortName']??null],true))return true;
            }
            return false;
        };
        $team['unavailable']=$out;
        $team['bench']=array_filter($team['bench']??[],fn($p)=>!$blocked($p));
        foreach($team['players'] as $slot=>$p){
            if(!$blocked($p))continue;
            $best=null;$max=-INF;
            $roles=$p['naturalRoles']??$p['roles']??[];
            foreach($team['bench'] as $j=>$b){
                if(empty($b['id'])||in_array($b['id'],array_column($team['players'],'id'),true))continue;
                $r=$b['naturalRoles']??$b['roles']??[];
                if(in_array('GK',$r,true)!==in_array('GK',$roles,true))continue;
                $weight=3*count(array_intersect($roles,$r))+2*(int)in_array($p['position']??'',$r,true)+min(10,(float)($b['rating']??6))*.2;
                if($weight>$max){$best=$j;$max=$weight;}
            }
            if($best===null){
                // Do not abort unrelated fixtures if a stale source supplied no bench.
                $team['source']['needsRosterRefresh']=true;
                continue;
            }
            $b=$team['bench'][$best];unset($team['bench'][$best]);
            foreach(['position','roles','slot','verticalLayout'] as $key)if(isset($p[$key]))$b[$key]=$p[$key];
            if(!empty($p['captain']))$team['players'][$slot===0?1:0]['captain']=true;
            $team['players'][$slot]=$b;
            $team['source']['replacements'][]=['out'=>$p['name'],'in'=>$b['name'],'basis'=>'availability-role'];
        }
        $team['bench']=array_values($team['bench']);
        $snapshot['teams'][$i]=$team;
    }
    return $snapshot;
}
