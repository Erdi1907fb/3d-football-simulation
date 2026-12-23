// V424: the numbers of a finished match grow with the clock and end on the official totals.
const assert=require('assert'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'../assets/predict-video.js'),'utf8');
const from=src.indexOf('const liveStats = '),to=src.indexOf('const teamColors = spec.teamColors',from);
assert(from>0&&to>from);
const make=story=>new Function('single','finished','preds','split','lastMinute','chartMinute',src.slice(from,to)+'return liveStats')
  (true,true,[{story}],47,95,m=>m>45?m+2:m);
const shot=(side,min,type,xg,added=0)=>({side,min,added,type,xg});
const story={goals:[],events:[{side:0,min:30,type:'yellow'},{side:0,min:80,type:'second-yellow'}],
  shots:[shot(0,10,'save',.1),shot(0,60,'goal',.4),shot(0,90,'miss',.1,3),shot(1,45,'block',.2,2)],
  corners:[{side:0,min:5,added:0},{side:1,min:70,added:0}],
  half:[{possession:60,passes:200},{possession:40,passes:150}],
  finalStats:[{possession:50,shots:3,onTarget:2,corners:2,expected:.6,passes:420,yellow:2,red:1},{possession:50,shots:1,onTarget:0,corners:1,expected:.2,passes:400,yellow:0,red:0}]};
const f=make(story);
assert.deepStrictEqual([f(0)[0].shots,f(20)[0].shots,f(70)[0].shots,f(95)[0].shots],[0,1,2,3]);
assert.strictEqual(f(46)[1].shots,0);assert.strictEqual(f(47)[1].shots,1);
assert.deepStrictEqual([f(4)[0].corners,f(6)[0].corners,f(94)[0].corners,f(95)[0].corners],[0,1,1,2]);
assert(Math.abs(f(20)[0].expected-.1)<1e-9);
assert.strictEqual(f(20)[0].possession,60);assert(f(70)[0].possession<60&&f(70)[0].possession>50);
assert.strictEqual(f(70)[0].possession+f(70)[1].possession,100);
assert.strictEqual(f(20)[0].passes,undefined);assert.strictEqual(f(60)[0].passes,200);
assert.deepStrictEqual([f(20)[0].red,f(85)[0].red,f(85)[0].yellow],[0,1,2]);
assert.strictEqual(f(95),f(95));assert.deepStrictEqual(f(95),story.finalStats);
// An incomplete list is not shown as if it were the truth.
const poor=make({...story,shots:[],corners:[],half:undefined,finalStats:story.finalStats.map(s=>({...s,shots:9,corners:7}))});
assert.deepStrictEqual([poor(50)[0].shots,poor(50)[0].corners,poor(50)[0].possession,poor(95)[0].shots],[undefined,undefined,undefined,9]);
const php=`require 'server/lib.php';require_once 'server/finished-matches.php';
$d=gd_convert(['stats'=>['first_half'=>['home'=>['ball_possession'=>55],'away'=>['ball_possession'=>45]]],'shotmap'=>[['home'=>true,'min'=>5,'type'=>'miss','pos'=>['x'=>10,'y'=>50]]]],[],
 ['commentary'=>[['type'=>'corner','team'=>'away','minute'=>45,'added_time'=>2],['type'=>'corner','team'=>null,'minute'=>3],['type'=>'offside','team'=>'home','minute'=>9]]]);
$m=['score'=>[0,0],'story'=>['goals'=>[],'finalStats'=>[[],[]]]];
echo json_encode([$d['corners'],$d['half'],gd_merge($m,$d+['at'=>1])['story']]);`;
const [corners,half,merged]=JSON.parse(execFileSync('php',['-r',php],{cwd:path.join(__dirname,'..')}));
assert.deepStrictEqual(corners,[{side:1,min:45,added:2}]);assert.deepStrictEqual(half,[{possession:55},{possession:45}]);
assert.strictEqual(merged.shots.length,1);assert.strictEqual(merged.offsides.length,1);assert.strictEqual(merged.half[1].possession,45);
console.log('v424 OK');
