<?php
declare(strict_types=1);

// User-supplied published video frames, reconciled with the fixture and İddaa IDs.
// Never rewrite a forecast, an observed result, or a model input with these records.
function vr_evidence(): array {
    return [
        3385092 => ['uecl',1797537600,'7dbc43381a5c0aa962ce75cc','Ajax','Getafe CF',[2,0]],
        3385097 => ['uecl',1797537600,'3b03f59f50f3617e45f0c264','AS Monaco','Lincoln Red Imps',[3,0]],
        3385091 => ['uecl',1797537600,'cc8f2d80345ecc8f437e3dfc','Atalanta','Mjällby',[2,1]],
        3385099 => ['uecl',1797537600,'a87a2e72a40d9639ea80f654','Lugano','Sint-Truidense VV',[0,2]],
        3385095 => ['uecl',1797537600,'188b4e40e91fc51ed0c4dc1f','FC Midtjylland','Hajduk Split',[0,1]],
        3385088 => ['uecl',1797537600,'1ef89176f29406a689691467','FC Nordsjælland','KuPS',[3,1]],
        3385094 => ['uecl',1797537600,'5b78c3c6c1c7811bea17cac5','Twente','Kairat',[1,0]],
        3385086 => ['uecl',1797537600,'7e6666210aaafe2db8e78ccc','Borac Banja Luka','Riga',[1,1]],
        3385084 => ['uecl',1797537600,'fc3a714108f56a96ff5bb585','Crvena Zvezda','Trabzonspor',[0,1]],
        3385087 => ['uecl',1797537600,'6a14112c7690255cfdf5406e','Jablonec','Iberia',[1,1]],
        3385085 => ['uecl',1797537600,'3f80c88bedf082eac83a9f3d','Kauno Žalgiris','SC Freiburg',[0,2]],
        3385098 => ['uecl',1797537600,'49d284720a9c2341b9969424','Inter Escaldes','AGF',[0,1]],
        3385096 => ['uecl',1797537600,'d8bb9da5ab5f18b46f980c6f','KAA Gent','Brann',[1,2]],
        3385090 => ['uecl',1797537600,'18d6b0f29c8878a5b548d4a6','Pafos','Hearts',[0,1]],
        3385093 => ['uecl',1797537600,'6b7258a013b068ef26d13482','Panathinaikos','Brighton',[0,2]],
        3385083 => ['uecl',1797537600,'addc7ccc1197400133c66289','CSKA-Sofia','Thun',[1,1]],
        3385089 => ['uecl',1797537600,'55b51558fc0ed4f09429bc9f','SC Braga','Egnatia',[3,0]],
        3385100 => ['uecl',1797537600,'290b289a7ef8199e56ff9c39','Universitatea Craiova','F.C. Copenhagen',[0,2]],
        3425430 => ['es.cup',1797537600,'d75cecd0d9c1175fd891ac0d','Real Avila CF','Real Madrid CF',[0,3]],
        3387114 => ['tr.1',1797613200,'472762271c9e81e9fd52f46b','Kasımpaşa','Fenerbahçe',[1,3]],
    ];
}

function vr_resolve(string $dir,string $comp,array $row,array &$days):?array {
    $kick=(int)($row['kickoff']??0);
    if (!$kick) return null;
    $event=(int)($row['result']['eventId']??$row['prediction']['eventId']??0);
    $home=$row['home'];$away=$row['away'];
    foreach(vr_evidence() as $id=>[$league,$time,$fixture,$h,$a,$score]){
        if($comp===$league && $time===$kick && ($fixture===($row['prediction']['id']??null)
            || ($h===$home && $a===$away) || ($id===$event && idl_team_same($home,$h) && idl_team_same($away,$a))))
            return ['source'=>'published-video','id'=>$id,'score'=>fr_score($score)];
    }
    if(isset($row['videoPrediction'])) return $row['videoPrediction'];
    $day=pp_bulletin_day(new DateTimeImmutable('@'.$kick));
    $days[$day]??=fr_studio_read("$dir/forecast-studio-$day.json");
    $legacy=[];$exports=[];
    foreach($days[$day] as $p){
        if(($p['kind']??'')!=='90-minute'||($p['competition']??null)!==$comp||
            ($p['kickoff']??null)!==$kick||!($at=strtotime($p['savedAt']??''))||$at>=$kick||
            !($score=fr_score($p['score']??null)))continue;
        if($event && $event!==(int)$p['id'])continue;
        if(!$event && (empty($p['home'])||empty($p['away'])||
            !idl_team_same($home,$p['home'])||!idl_team_same($away,$p['away'])))continue;
        $record=['id'=>$p['id'],'score'=>$score,'savedAt'=>$p['savedAt']];
        if(($p['stage']??null)==='export'){
            // The first successful render wins, even if another device renders a new version.
            $exports[$p['id']]??=$record+['source'=>'video-export','edited'=>!empty($p['edited'])];
        }elseif(!isset($p['stage'])){
            $legacy[json_encode([$p['id'],$score])]=$record+['source'=>'legacy-studio'];
        }
    }
    if($exports)return count($exports)===1?reset($exports):null;
    return count($legacy)===1?reset($legacy):null;
}

function vr_attach(array $rows,string $dir,string $comp):array {
    $days=[];
    foreach($rows as &$row){
        $video=vr_resolve($dir,$comp,$row,$days);
        if($video)$row['videoPrediction']=$video;
    }
    return $rows;
}

// Only a completed export or explicit publication is evidence of a video.
// Old preview records are retained but never counted as exports.
function vr_video_score(array $row):?array {
    $v=$row['videoPrediction']??[];
    if(!in_array($v['source']??'', ['published-video','video-export'],true))return null;
    if(isset($v['savedAt']) && (!( $at=strtotime($v['savedAt'])) || $at>=($row['kickoff']??0)))return null;
    return fr_score($v['score']??null);
}

function vr_public_fields(array $row):array {
    $model=fr_score($row['prediction']['score']??null);
    $video=vr_video_score($row);
    // Historical or manually edited films are evidence, never an official forecast.
    return ['prediction'=>$model, 'modelPrediction'=>$model,'videoPrediction'=>$video,
        'predictionSource'=>'model','videoSource'=>$video?$row['videoPrediction']['source']:null,
        'editedVideo'=>$video&&!empty($row['videoPrediction']['edited'])];
}

function vr_metrics(array $rows):array {
    $sample=[];
    foreach($rows as $row){
        $video=vr_video_score($row);
        if($video)$sample[]=['prediction'=>['score'=>$video],'result'=>$row['result']??null];
    }
    return array_intersect_key(fr_metrics($sample),array_flip(['evaluated','correctOutcomes','exactScores']));
}

function vr_round(array $round,string $dir,string $comp):array {
    $rows=vr_attach($round['matches'],$dir,$comp);
    $round['matches']=$rows;
    if(isset($round['evaluatedAt'])){
        $round['summary']=fr_metrics($rows);
        $round['videoSummary']=vr_metrics($rows);
        $round['teams']=fr_team_reports($rows);
        $round['lessons']=fr_round_lessons($rows);
        if(array_column($rows,'videoPrediction')) $round['studio']=fr_studio_metrics($rows,$dir);
    }
    return $round;
}
