<?php
require __DIR__.'/../server/lib.php';
foreach([[2.7,1.2],[1.9,.9],[1.35,1.35],[3.6,1.3]] as [$h,$a]){
    $counts=[];
    foreach([false,true] as $mode){
        $home=$away=$draw=$four=$reverse=0;
        for($i=1;$i<=3000;$i++){
            $s=pp_scenario_score_v2($h,$a,$i,null,[],$mode);
            if($i===1 && $s!==pp_scenario_score_v2($h,$a,$i,null,[],$mode))throw new Exception('unstable');
            ['home'=>$x,'away'=>$y]=$s['score'];
            $home+=$x>$y;$draw+=$x===$y;$away+=$x<$y;
            $four+=max($x,$y)>=4;$reverse+=$y-$x>=2;
        }
        $counts[]=[$home,$draw,$away,$four,$reverse];
        if(min($home,$draw,$away,$four)<1)throw new Exception('missing outcome');
    }
    echo "$h / $a ".json_encode($counts)."\n";
    if($h>$a && ($counts[1][0]<=$counts[0][0]||$counts[1][4]>=$counts[0][4]))throw new Exception('tail');
}
