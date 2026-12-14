// Register only the two clubs in this tab's match. Do not rewrite the club catalogue.
window.next90CupRosters=async function(registry){
 const q=new URLSearchParams(location.search),theme=q.get('theme'),cup=window.Next90Cups?.[theme];
 if(!cup||!q.has('extras'))return;
 const data=JSON.parse(sessionStorage.getItem('next90.matchExtras')||'null');
 if(!data||!['home','away'].every(side=>String(data[side]?.id)===q.get(side)))throw Error('Match session expired');
 const rows=await Next90CrestLibrary.list();
 window.next90MatchCrests=new Map();
 for(const [i,side] of ['home','away'].entries()){
   const team=data[side],id=String(team.id);
   const image=Next90CrestLibrary.find(rows,team.name,cup.tr,'');
   if(image?.ready)next90MatchCrests.set(team.name,image.src);
   if(Object.hasOwn(registry.teams,id))continue;
   if(!/^[a-f0-9]{24}$/.test(data.fixtureId)||!(id==='cup-'+data.fixtureId+'-'+i||/^\d+$/.test(id))||
      team.players?.length!==11||!team.name)throw Error('Missing cup lineup');
   const normalize=p=>{
     const role=p.slot?.role||p.position||p.roles?.[0]||(p.keeper?'GK':'CM');
     return {...p,id:String(p.id),position:role,roles:p.roles||[role],naturalRoles:p.naturalRoles||[role]};
   };
   registry.teams[id]={espnId:id,name:team.name,competitionId:theme,crest:image?.ready?image.src:null,
     team:{...team,teamId:id,formation:team.formation||'4-2-3-1',players:team.players.map(normalize),
       bench:(team.bench||[]).map(normalize),source:{status:team.announced?'provider-lineup':'provider-predicted'}}};
 }
};
