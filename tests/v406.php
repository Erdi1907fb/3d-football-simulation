<?php
require __DIR__.'/../server/lib.php';
require_once __DIR__.'/../server/finished-matches.php';
$f=['home'=>'Barcelona','away'=>'Real Madrid'];
$p=['general'=>['matchId'=>198,'matchTimeUTCDate'=>'2026-12-21T18:00:00Z','finished'=>true,'leagueId'=>pp_public_leagues()['es.1'][0],
 'homeTeam'=>['name'=>$f['home'],'id'=>1],'awayTeam'=>['name'=>$f['away'],'id'=>2]],
 'header'=>['status'=>['reason'=>['short'=>'FT']],'teams'=>[['score'=>1],['score'=>0]]],
 'content'=>['matchFacts'=>['momentum'=>['main'=>['data'=>[['minute'=>1,'value'=>20]]]],'events'=>['events'=>[
 ['time'=>22,'type'=>'VAR','isHome'=>false,'varDecisionKey'=>'goal_disallowed'],
 ['time'=>80,'type'=>'Goal','isHome'=>true,'varDecisionKey'=>'goal_confirmed']]]],
 'shotmap'=>['shots'=>[['teamId'=>1,'x'=>84,'y'=>34,'min'=>80,'period'=>'SecondHalf','eventType'=>'Goal']]]]];
$r=fm_normalize($p,'es.1',$f,'test');
if($r['score']!==[1,0]||array_column($r['story']['reviews'],'allowed')!==[false,true]||$r['story']['shots'][0]['x']!==.8)throw new Exception('VAR, shots');
echo "V406 archive OK\n";
