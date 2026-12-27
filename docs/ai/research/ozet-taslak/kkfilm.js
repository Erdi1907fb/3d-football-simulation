/* Two real own goals: the ball path comes from the source, positions of the others are filled in. */
(function(r){
const POS={GK:[-50,0],RB:[-13,20],RCB:[-19,8],LCB:[-19,-8],CB:[-20,0],LB:[-13,-20],RDM:[-6,8],LDM:[-6,-8],AM:[8,0],RW:[10,23],LW:[10,-23],ST:[17,0],RCB3:[-18,13],LCB3:[-18,-13],RWB:[-2,25],LWB:[-2,-25],RAM:[9,10],LAM:[9,-10]},ROLE={GK:'G',RB:'D',RCB:'D',LCB:'D',CB:'D',LB:'D',RCB3:'D',LCB3:'D',RDM:'M',LDM:'M',AM:'M',RWB:'W',LWB:'W',RW:'W',LW:'W',RAM:'F',LAM:'F',ST:'F'};
const beyond=(p,y,h,d)=>[-d,y+(y-p[1])*d/p[0],h],fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const F4=['GK','RB','RCB','LCB','LB','RDM','LDM','RW','AM','LW','ST'],F3=['GK','RCB3','CB','LCB3','RWB','RDM','LDM','LWB','RAM','LAM','ST'];
const FILMS={auxerre:{score:[0,1],form:[['4-2-3-1',F4],['4-2-3-1',F4]],
 xi:[[['Nardi',1],['Senaya',29],['Diomandé',20],['Telli Siwe',13],['Oppegård',22],['Ahamada',8],['Mandengue',32],['Zossou',77],['Piedfort',46],['Danny Namaso',10],['Archer',9]],
  [['Restes',16],['Diallo',94],['Koumbassa',5],['McKenzie',3],['Tapé',12],['Sigur',14],['Cásseres',23],['Ilyas Azizi',37],['Jørgensen',8],['Russell-Rowe',13],['Tengstedt',20]]],
 chapters:[{minute:79,clock:79*60,half:2,team:0,ownGoal:true,scorerTeam:1,scorer:'Tapé',focus:'Archer',celebrate:2,lead:[36,8],keeperOut:1.2,
  cues:[{who:'Archer',touch:3,p:[6.2,52.5]},{who:'Danny Namaso',touch:3,p:[5.6,62.5]},{who:'Zossou',touch:3,p:[12,57]},{who:'D:Koumbassa',touch:3,p:[5.4,48]},{who:'D:McKenzie',touch:3,p:[5.0,53.5]}],
  touches:[{a:'Mandengue',p:[30.9,9.4],to:[15.9,13.2],hold:.45,foot:'left'},{a:'Oppegård',p:[15.9,13.2],to:[27.1,22],hold:.6,foot:'left'},
   {a:'Ahamada',p:[27,21.9],to:[4.5,58.5,.42],hold:.5,loft:true,T:1.55,curl:1.2},
   {a:'D:Tapé',p:[4.4,58.5,.42],y:.42,volley:true,first:true,lunge:true,shot:true,main:true,speed:15,to:beyond([4.4,58.5],51.8,.18,1.7),end:'net',gk:[1.0,51.4]}]}]},
augsburg:{score:[1,1],form:[['3-4-2-1',F3],['3-4-2-1',F3]],
 xi:[[['Finn Dahmen',1],['Abdulai Juma Bah',35],['Yannik Keitel',14],['Calvin Brackelmann',2],['Marius Wolf',27],['Robin Fellhauer',19],['Fabian Rieder',32],['Hennes Behrens',16],['Anton Kade',30],['Alexis Claude-Maurice',20],['Michael Gregoritsch',11]],
  [['Nahuel Noll',15],['Felix Götze',20],['Tjark Scheller',25],['Jonah Sticker',3],['Jano ter Horst',21],['Santiago Castañeda',5],['Tom Baack',6],['Raphael Obermair',23],['Gabriel Vidović',40],['Oliver Batista Meier',7],['Marvin Pieringer',18]]],
 chapters:[{minute:71,clock:71*60,half:2,team:0,ownGoal:true,scorerTeam:1,scorer:'Jano ter Horst',focus:'Alexis Claude-Maurice',celebrate:4,lead:[60,66],
  touches:[{a:'Abdulai Juma Bah',p:[53.9,71.8],to:[45,96.4],hold:.35},{a:'Marius Wolf',p:[42.4,96.4],to:[24.9,75.3],hold:.5},{a:'Robin Fellhauer',p:[24.9,75.3],to:[29.1,81.1],hold:.35},{a:'Anton Kade',p:[28.9,81.6],to:[15,49.6],hold:.55,speed:15},
   {a:'Alexis Claude-Maurice',p:[14.9,49.8],to:[13.9,48.0],hold:.10,first:true,T:.24},
   {a:'D:Jano ter Horst',p:[13.9,48],first:true,lunge:true,shot:true,main:true,speed:19,to:beyond([13.9,48],46.6,.18,1.7),end:'net',gk:[2.9,50]}]}]}};
r.KkFilm=function(base,key,payload){const K=FILMS[key],pool=(payload.lineups?.teams||[]).map(L=>[...L.players,...(L.bench||[])]),slotOf=[{},{}];
 const lineups=[0,1].map(t=>({...(payload.lineups?.teams?.[t]||base.lineups[t]),formation:K.form[t][0],bench:[],players:K.xi[t].map(([n,num],i)=>{const slot=K.form[t][1][i],p=(pool[t]||[]).find(p=>fold(p.name).endsWith(fold(n)))||(pool[t]||[]).find(p=>fold(p.name).includes(fold(n)));if(!p)console.log('kadroda yok',n);const q={...(p||{id:'src-'+fold(n),name:n,shortName:n}),number:p?.number??num,slot:{id:slot,role:slot.replace('3',''),x:POS[slot][0]*2,z:POS[slot][1]}};slotOf[t][q.name]=slot;return q;})}));
 const st=[0,1].map(()=>({possession:50,shots:0,on:0,xg:0,passes:0,corners:0}));
 return{lineups,score:K.score,strip:[],chapters:K.chapters,subs:[],notes:[],intro:0,full:1,added:[1,4],stats:()=>st,shape:(t,n)=>{const b=POS[slotOf[t][n]];return[(b[0]+52.5)/1.05,50-b[1]/.68];},role:(t,n)=>ROLE[slotOf[t][n]]};};
})(typeof globalThis!=='undefined'?globalThis:this);
