<?php
declare(strict_types=1);
// V445: rounds with a real spread of goals, goal totals learned from results, and calendars with placeholder days.
require __DIR__.'/../server/lib.php';require_once __DIR__.'/../server/season-data.php';require_once __DIR__.'/../server/finished-matches.php';
function ok445(bool $x,string $m):void{if(!$x)throw new RuntimeException($m);}
// 40 rounds of 10 different matches: average goals, share of high scores and variety stay close to what is expected.
mt_srand(445);$goals=$expected=$high=$five=$kinds=0;$sides=0;
for($r=0;$r<40;$r++){
    $list=[];$seen=[];
    for($i=0;$i<10;$i++){
        $h=round(.8+mt_rand(0,170)/100,2);$a=round(.6+mt_rand(0,140)/100,2);$m=['id'=>"m$i",'competitionId'=>'en.1','kickoff'=>'2027-01-02T15:00:00Z'];
        se_slate($list);$p=se_pick($h,$a,[],null,se_used($m));$s=$p['score'];$t=$s['home']+$s['away'];
        $g=se_grid($h,$a);$sides+=se_best($g,se_sides($g),$h,$a,SE_SIDE)[2]===se_result($s['home'],$s['away']);
        $goals+=$t;$expected+=$h+$a;$high+=$t>=4;$five+=$t>=5;$seen[$s['home'].'-'.$s['away']]=1;
        $list["m$i"]=$m+['publishedScore'=>$s,'expectedGoals'=>['home'=>$h,'away'=>$a],'scoreSelection'=>$p['selection'],'quality'=>['inputs'=>['engine'=>['version'=>SE_VERSION]]]];
    }
    $kinds+=count($seen);
}
se_slate([]);
ok445($sides===400,'the side always follows the match');ok445(abs($goals-$expected)/400<.4,'goals '.$goals/400 .' expected '.$expected/400);
ok445($high>=60&&$high<=130&&$five>=15&&$kinds/40>=7,"high $high five $five kinds ".$kinds/40);
// Learned goal totals: neutral without results, pulled by them, bounded, and used by the pick.
$rows=fn($n,$s,$c)=>array_fill(0,$n,['score'=>$s,'rates'=>['home'=>1.4,'away'=>1.2],'competition'=>$c]);
ok445(max(se_learn_goals([])['all'])===1.0&&min(se_learn_goals([])['all'])===1.0,'nothing learned from nothing');
$x=se_learn_goals(array_merge($rows(150,['home'=>3,'away'=>2],'nl.1'),$rows(150,['home'=>1,'away'=>0],'it.1')));
ok445($x['matches']===300&&$x['by']['nl.1'][5]>1&&$x['by']['nl.1'][1]<$x['by']['it.1'][1]&&$x['by']['it.1'][5]<$x['by']['nl.1'][5]&&max($x['by']['nl.1'])<=1.4&&min($x['by']['it.1'])>=.7,'leagues learn their own goals');
$dir=sys_get_temp_dir().'/v445-'.getmypid();mkdir($dir);
$e=['version'=>SE_VERSION,'market'=>['home'=>1.4,'away'=>1.2],'power'=>['home'=>1.4,'away'=>1.2],'table'=>['home'=>1.4,'away'=>1.2],'weights'=>SE_WEIGHTS,'clubs'=>['A','B']];
$matches=[];for($i=0;$i<60;$i++)$matches[]=['kickoff'=>1796000000+$i,'home'=>'A','away'=>'B','prediction'=>['id'=>"p$i",'at'=>1795000000,'engine'=>$e],'result'=>['score'=>['home'=>3,'away'=>2]]];
pp_write("$dir/forecast-review-es.1.json",['season'=>'2026-27','rounds'=>['week-1'=>['matches'=>$matches]]]);
ok445(se_learn($dir,new DateTimeImmutable('2026-12-28T12:00:00Z')),'learned');$habit=se_goal_habit($dir,'es.1');
ok445($habit[5]>1.1&&se_goal_habit($dir,'fr.1')[5]>1&&se_rows($dir)[0]['competition']==='es.1'&&se_goal_habit($dir.'-none','es.1')===[],'stored per league, shared elsewhere');
ok445(!se_learn($dir,new DateTimeImmutable('2026-12-28T12:01:00Z')),'only new results teach');array_map('unlink',glob("$dir/*"));rmdir($dir);
// A placeholder calendar day no longer hides a match played on Friday or Monday; other rounds and unfinished matches do.
$fx=['home'=>'RC Deportivo','away'=>'Real Madrid','kickoff'=>strtotime('2026-12-20T19:00:00Z')];
$ix=fn($day,$round=17,$done=true)=>[['round'=>$round,'home'=>['name'=>'Deportivo A Coruña'],'away'=>['name'=>'Real Madrid'],'status'=>['utcTime'=>$day,'finished'=>$done,'scoreStr'=>'0 - 3','reason'=>['short'=>'FT']]]];
ok445(fm_index_match($ix('2026-12-22T20:00:00Z'),$fx,17)!==null&&fm_index_match($ix('2026-12-18T20:00:00Z'),$fx,17)!==null,'round match found');
ok445(!fm_index_match($ix('2026-12-22T20:00:00Z',18),$fx,17)&&!fm_index_match($ix('2026-12-22T20:00:00Z',17,false),$fx,17)&&!fm_index_match($ix('2027-02-22T20:00:00Z'),$fx,17)&&!fm_index_match($ix('2026-12-22T20:00:00Z'),$fx),'and nothing else');
foreach(['Deportivo A Coruña'=>'rc-deportivo','Freiburg'=>'sc-freiburg','Hoffenheim'=>'tsg-hoffenheim','Rizespor'=>'caykur-rizespor','Monaco'=>'monaco','Milan'=>'milan'] as $n=>$id)ok445(ss_id($n)===$id&&pp_shared_fixture_team(['name'=>$n])===$id,$n);
echo "V445 OK\n";
