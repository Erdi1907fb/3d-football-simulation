/* Newcastle 1-2 Manchester City, 26.12.2026: facts from the source, filler marked (f). */
(function(r){r.OzFilm=function(base,src){
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const XI=[{f:'4-1-4-1',xi:[['Horníček','GK'],['Miley','RB'],['Thiaw','RCB'],['Burn','LCB'],['Hall','LB'],['Nico González','DM'],['Murphy','RW'],['Joelinton','RCM'],['Ramsey','LCM'],['Barnes','LW'],['Fernández-Pardo','ST']],cap:'Burn'},
 {f:'4-2-3-1',xi:[['Donnarumma','GK'],['Khusanov','RB'],['Dias','RCB'],['Guéhi','LCB'],['Gvardiol','LB'],['Bouaddi','RDM'],['Anderson','LDM'],['Semenyo','RW'],['Enzo Fernández','AM'],['Doku','LW'],['Haaland','ST']],cap:'Dias'}];
const POS={GK:[-50,0],RB:[-13,20],RCB:[-19,8],LCB:[-19,-8],LB:[-13,-20],DM:[-8,0],RDM:[-6,8],LDM:[-6,-8],RCM:[0,8],LCM:[0,-8],AM:[8,0],RW:[10,23],LW:[10,-23],ST:[17,0]},ROLE={GK:'G',RB:'D',RCB:'D',LCB:'D',LB:'D',DM:'M',RDM:'M',LDM:'M',RCM:'M',LCM:'M',AM:'M',RW:'W',LW:'W',ST:'F'},CB={RCB:'CB',LCB:'CB',RDM:'CM',LDM:'CM',RCM:'CM',LCM:'CM'};
const lineups=base.lineups.map((L,t)=>{const all=[...L.players,...(L.bench||[])],find=n=>all.find(p=>fold(p.name).endsWith(fold(n)))||all.find(p=>fold(p.name).includes(fold(n)));const missing=[];if(t===0&&!find('Dedić'))all.push({id:'fm-958010',name:'Amar Dedić',shortName:'A. Dedić',number:null,roles:['RB'],position:'RB'});
 const players=XI[t].xi.map(([n,slot])=>{let p=find(n);if(!p){missing.push(n);p={id:'src-'+fold(n),name:n,number:null};}return{...p,isCaptain:n===XI[t].cap,slot:{id:slot,role:CB[slot]||slot,x:POS[slot][0]*2,z:POS[slot][1]}};});if(missing.length)console.log('EKSIK',t,missing.join());
 return{...L,formation:XI[t].f,players,bench:all.filter(p=>!players.some(q=>q.id===p.id))};});
const slotOf=[0,1].map(t=>Object.fromEntries(lineups[t].players.map(p=>[p.name,p.slot.id])));
const avg=[src.avg.home,src.avg.away],line={};
function shape(t,name){const slot=slotOf[t][name],b=POS[slot],a=avg[t].find(p=>fold(name).endsWith(fold(p.name.split(/\.\s*/).pop())));if(!a||slot==='GK')return[(b[0]+52.5)/1.05,50-b[1]/.68];const same=avg[t].filter(p=>p.pos===a.pos),m=same.reduce((s,p)=>s+p.x,0)/same.length;return[(b[0]+52.5)/1.05+(a.x-m)*.35,(50-b[1]/.68)*.55+a.y*.45];}
const role=(t,name)=>ROLE[slotOf[t][name]];
/* the ball crosses the line at gm (y,height) and carries on into the net or beyond */
const beyond=(p,y,h,d)=>[-d,y+(y-p[1])*d/p[0],h];
const cornerAtt=[[8,56],[7.4,51],[9.4,46],[6.4,41.5],[6,60],[17,57],[20,42],[34,62],[36,38]],cornerDef=[[5,57],[5,52],[5,46.5],[5.4,41.5],[1.2,54],[9.6,54],[9.8,49],[10,43],[17,55],[24,48]];
const chapters=[
 {minute:17,clock:17*60+39,half:1,team:1,celebrate:10,scorer:'Haaland',lead:[58,78],touches:[
  {a:'Haaland',p:[60.3,72.1],to:[67.6,54.1],hold:.3},
  {a:'Dias',p:[67.2,55.8],to:[58,55.8],hold:.5},
  {a:'Bouaddi',p:[59.7,57],to:[46.6,41.4],hold:.55},
  {a:'Gvardiol',p:[43.6,46.9],to:[22.1,62.8],hold:.75,foot:'left',T:1.65},
  {a:'Haaland',p:[11.2,59.1],to:beyond([11.2,59.1],49.3,.45,1.7),shot:true,main:true,foot:'left',speed:24,end:'net',gk:[5,54.9],pace:6.4}]},
 {minute:26,clock:26*60+30,half:1,team:0,focus:'Fernández-Pardo',xg:.28,lead:[34,16],touches:[
  {a:'Hall',p:[31,17],to:[18,12],hold:.3},/*f*/
  {a:'Barnes',p:[9,20],to:[3.3,45.2],hold:.5,speed:19,pace:6.2,foot:'left'},/*f*/
  {a:'Fernández-Pardo',p:[3.3,45.2],to:beyond([3.3,45.2],56.6,.27,4.2),shot:true,main:true,first:true,speed:19,end:'wide',lunge:true}],tail:1.5},
 {minute:41,clock:41*60+56,half:1,team:0,scorer:'Murphy',lead:[53.8,19.7],solo:2.9,touches:[
  {a:'Horníček',p:[53.8,19.7],to:[18.2,52.4,2.15],hold:.3,loft:true,T:2.15},
  {a:'Burn',p:[18.2,52.4,2.15],y:2.15,to:[7.1,55.7,.95],head:true,first:true,loft:true,T:1.0},
  {a:'D:0',p:[9.4,57.9],to:[26.6,72.4],hold:1.7,hands:1.15,T:1.45},
  {a:'Murphy',p:[25.2,71.7],to:beyond([25.2,71.7],49.3,1.06,1.7),hold:.42,shot:true,main:true,style:'outside-foot',curl:-1.3,T:1.62,end:'net',gk:[9.4,57.9],beaten:false}]},
 {minute:44,clock:44*60+1,half:1,team:1,scorer:'Doku',lead:[14,76],cues:[{who:'Haaland',t:.1,p:[25,31]},{who:'Doku',t:.1,p:[29,13]}],touches:[
  {a:'D:Hall',p:[17,72],to:[20.5,49.5],hold:.35},/*f*/
  {a:'D:Burn',p:[20.2,47.6],to:[16.4,33.9],hold:.62,speed:8.5},/* error flagged by the source; its shape (f) */
  {a:'Haaland',p:[15.9,32.8],to:[15.3,20.8],hold:.32},
  {a:'Doku',p:[16.9,32.3],to:beyond([16.9,32.3],46.1,1.30,1.7),hold:.5,pace:5.4,bend:-1.4,shot:true,main:true,speed:26,curl:.5,end:'net',gk:[2.3,47.8]}],halfAfter:4.4},
 {minute:49,clock:49*60+38,half:2,team:1,focus:'Semenyo',pattern:'corner',setup:{attack:cornerAtt,defend:cornerDef},lead:[.4,.8],keeperOut:1.0,touches:[
  {a:'Enzo Fernández',p:[.5,.9],to:[4.7,57,.5],hold:.55,loft:true,T:1.75,curl:1.5},/*f*/
  {a:'Semenyo',p:[4.5,56],to:[.75,51.7,.42],hold:.30,shot:true,main:true,speed:15,end:'line'},
  {a:'D:Burn',p:[.75,51.7,.42],y:.42,volley:true,first:true,lunge:true,foot:'left',to:[27,79],loft:true,T:1.5,end:'dead'}],tail:.5},
 {minute:62,clock:62*60+20,half:2,team:0,focus:'Joelinton',pattern:'corner',setup:{attack:cornerAtt,defend:cornerDef},lead:[.4,99.2],keeperOut:1.6,touches:[
  {a:'Murphy',p:[.5,99.1],to:[5.5,40.6,2.35],hold:.55,loft:true,T:1.95,curl:1.2},/*f*/
  {a:'Joelinton',p:[5.5,40.6,2.35],y:2.35,to:[1.5,46.8,1.34],head:true,first:true,shot:true,main:true,speed:15,end:'parry',gk:[1.6,49.4]},
  {a:'D:0',auto:true,p:[1.5,46.8,1.34],y:1.34,to:[15.9,49.1],loft:true,T:1.15},
  {a:'Fernández-Pardo',p:[15.9,49.1],to:[12.5,48.9,.5],hold:.12,shot:true,speed:21,end:'block'},
  {a:'D:Dias',auto:true,p:[12.5,48.9,.5],y:.5,to:[25,68],loft:true,T:1.2,end:'dead'}],blocks:[{touch:3,who:'D:Dias'}],tail:.4},
 {minute:65,clock:65*60+30,half:2,team:1,focus:"O'Reilly",xg:.76,lead:[24,84],touches:[
  {a:'Khusanov',p:[27,84],to:[15,88],hold:.3},/*f*/
  {a:'Ndiaye',p:[5.5,79],to:[4.6,59,.3],hold:.5,speed:18,pace:6.2,end:'deflect'},/*f*/
  {a:'D:Burn',auto:true,p:[4.6,59,.3],y:.3,to:[1.8,51.5],T:.62},/*f*/
  {a:"O'Reilly",p:[1.8,51.5],to:[-.55,74.5,.5],shot:true,main:true,first:true,foot:'left',speed:15,end:'wide',lunge:true,gk:[1.0,46.8]}],blocks:[{touch:1,who:'D:Burn',kind:'slide'}],tail:1.5},
 {minute:77,clock:77*60+30,half:2,team:0,focus:'Fernández-Pardo',lead:[44,50],touches:[
  {a:'Willock',p:[36,52],to:[18,66],hold:.7,T:1.25},/*f*/
  {a:'Fernández-Pardo',p:[10.1,64.6],to:[1.2,52.7,1.75],hold:.5,pace:6.2,shot:true,main:true,speed:24,end:'parry',gk:[2.4,55]},
  {a:'D:0',auto:true,p:[1.2,52.7,1.75],y:1.75,to:[3.5,33],loft:true,T:1.25,end:'dead'}],tail:.9}
];
const subs=[{team:1,at:63,out:'Semenyo',in:'Ndiaye'},{team:1,at:64,out:'Enzo Fernández',in:"O'Reilly"},{team:0,at:72,out:'Thiaw',in:'Schär'},{team:0,at:73,out:'Murphy',in:'Elanga'},{team:0,at:73,out:'Nico González',in:'Dedić'},{team:0,at:73,out:'Joelinton',in:'Willock'},{team:1,at:81,out:'Doku',in:'Cherki'},{team:0,at:85,out:'Barnes',in:'Osula'}];
const near=(x)=>x.min+(x.added||0)/100,done=(x,q)=>{const m=q.chapter.minute+(q.chapter.added||0)/100;return near(x)<m-.001||(Math.abs(near(x)-m)<.6&&q.after&&near(x)<=m+.99);};
const corners=[[0,45.01],[0,45.02],[0,51],[0,62],[0,80],[1,13],[1,49],[1,90.02],[1,90.03]];
const S=src.stats,full=['home','away'].map(k=>{const s=S[k];return{possession:s.ball_possession,shots:s.total_shots,on:s.shots_on_target,xg:s.expected_goals,passes:s.passes,completedPasses:s.accurate_passes,accuracy:Math.round(s.accurate_passes/s.passes*100),corners:s.corner_kicks,saves:s.goalkeeper_saves??s.total_saves,fouls:s.fouls,yellow:s.yellow_cards||0,red:s.red_cards||0};});
const halfRest=[{passes:191,corners:3,fouls:8,yellow:0,red:0,possession:47},{passes:222,corners:1,fouls:8,yellow:0,red:0,possession:53}];
function stats(q){if(q.rest==='full')return full;return[0,1].map(t=>{const mine=src.shots.filter(x=>x.home===(t===0)&&(q.rest==='half'?x.min<=45:done(x,q))),m=q.chapter.minute,p=m<=45?halfRest[0].possession:mix2(halfRest[0].possession,full[0].possession,(m-45)/45),cs=corners.filter(c=>c[0]===t&&(q.rest==='half'?c[1]<=45.9:c[1]<=m+.001)).length;return{...(q.rest==='half'?halfRest[t]:{}),possession:Math.round(t?100-p:p),shots:mine.length,on:mine.filter(x=>x.type==='goal'||x.type==='save').length,xg:Math.min(full[t].xg,mine.reduce((n,x)=>n+x.xg,0)),corners:q.rest==='half'?halfRest[t].corners:cs};});}
function mix2(a,b,k){return a+(b-a)*k;}
const note=(m,...n)=>{chapters.find(c=>c.minute===m).notices=n;};
note(26,{touch:2,dt:.62,text:'DIŞARIDA',en:'WIDE'});
note(41,{touch:3,dt:.45,length:2.4,text:'KALECİ HATASI',en:'KEEPER ERROR'});
note(44,{touch:1,dt:.35,length:2.2,text:'SAVUNMA HATASI',en:'DEFENSIVE ERROR'});
note(49,{touch:0,dt:-2,length:3.6,text:'KORNER',en:'CORNER',tone:'restart'},{touch:2,dt:0,length:2.6,text:'ÇİZGİDEN ÇIKTI',en:'OFF THE LINE'});
note(62,{touch:0,dt:-2,length:3.7,text:'KORNER',en:'CORNER',tone:'restart'},{touch:2,dt:0,length:.92,text:"KURTARIŞ",en:'SAVED'},{touch:3,dt:-.33,length:1.05,text:'DÖNEN TOP',en:'REBOUND'},{touch:4,dt:.0,length:2.5,text:'BLOK',en:'BLOCKED'});
note(65,{touch:3,dt:.3,length:2.6,text:'DIŞARIDA',en:'WIDE'});
note(77,{touch:2,dt:0,length:2.6,text:'KURTARIŞ',en:'SAVED'});
const notes=[{chapter:65,dt:.35,length:2.9,kind:'sub',text:"64′  Nico O'Reilly girdi · Enzo Fernández çıktı",en:"64′  Nico O'Reilly on · Enzo Fernández off"},{chapter:77,dt:.35,length:2.9,kind:'sub',text:'73′  Joe Willock girdi · Joelinton çıktı',en:'73′  Joe Willock on · Joelinton off'},{end:true,dt:.1,length:1.9,kind:'yellow',text:'90+8′  Rayan Cherki · Sarı kart',en:'90+8′  Rayan Cherki · Yellow card'}];
return{lineups,shape,role,chapters,subs,stats,notes,intro:1.6,full:5,added:[3,8]};
};})(typeof globalThis!=='undefined'?globalThis:this);
