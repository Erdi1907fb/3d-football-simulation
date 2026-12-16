/* Source roster identities, deterministic simulation choices; no invented names. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.SekmeSubstitutions=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 /* V330: bench rows that only carry a broad line (iddaa: MID/DEF/FWD) can cover every role of that line. */
 const DURATION=4.2;
 const GENERIC={GK:['GK'],GOA:['GK'],DEF:['CB','LB','RB','LWB','RWB'],MID:['DM','CM','AM','LM','RM'],FWD:['ST','LW','RW','CF'],ATT:['ST','LW','RW','CF'],FOR:['ST','LW','RW','CF']},roleSet=rs=>[...new Set((rs||[]).flatMap(r=>GENERIC[String(r).toUpperCase()]||[r]))];
 function prepare(lineups,chances,options,seed){
  if(!lineups)return[];const automatic=options.mode==='personal'||options.mode==='concept'||options.fixture?.date>='2026-10-24',explicit=Array.isArray(options.substitutions)?options.substitutions:null;if(!automatic&&!explicit)return[];
  const live=lineups.map(t=>t?{...t,players:t.players.map(p=>({...p})),bench:(t.bench||[]).map(p=>({...p})),sidelineBench:(t.bench||[]).slice()}:null),plan=[],counts=[0,0],windows=[new Set(),new Set()],sent=new Set(options.initialDismissed||[]);
  for(const c of chances){const batch=[];
   const requests=explicit?explicit.filter(s=>!s.used&&s.minute<=c.minute):c.minute>=58&&c.minute<91&&plan.length<3?[{team:(seed+plan.length)%2,minute:c.minute}]:[];
   for(const request of requests){const team=Number(request.team),roster=live[team];if(!roster||counts[team]>=5||!roster.bench.length||windows[team].size>=3&&!windows[team].has(c.minute))continue;
    const pairs=[];for(let i=1;i<roster.players.length;i++){const out=roster.players[i];if(sent.has(team*11+i)||request.outId&&request.outId!==out.id||out.isCaptain)continue;for(const incoming of roster.bench){if(request.inId&&request.inId!==incoming.id||!roleSet(incoming.roles).includes(out.slot.role)||incoming.number==null||out.number==null)continue;pairs.push({i,out,incoming,priority:['CM','LW','RW','ST','LM','RM','AM'].includes(out.slot.role)?1:0});}}
    // Adjacent natural roles are eligible only when no exact-role change exists.
    if(!pairs.length&&(options.mode==='personal'||options.mode==='concept'||explicit)){const groups=[['DM','CM'],['CM','AM'],['LW','LM'],['RW','RM'],['LB','LWB'],['RB','RWB']];for(let i=1;i<roster.players.length;i++){const out=roster.players[i];if(out.isCaptain||sent.has(team*11+i)||request.outId&&request.outId!==out.id||chances.some(f=>f.minute>=c.minute&&f.team===team&&f.result==='goal'&&[f.finisher??9,f.wideActor??7,f.midActor??5].includes(i)))continue;for(const incoming of roster.bench){if(request.inId&&request.inId!==incoming.id||incoming.number==null||out.number==null)continue;const rs=roleSet(incoming.naturalRoles?.length?incoming.naturalRoles:incoming.roles||[]);if(groups.some(g=>g.includes(out.slot.role)&&rs.some(r=>g.includes(r))))pairs.push({i,out,incoming,priority:['CM','AM','LW','RW','LM','RM'].includes(out.slot.role)?1:0});}}}
    pairs.sort((a,b)=>b.priority-a.priority||((a.i+seed)%11)-((b.i+seed)%11));const pair=pairs[0];if(!pair)continue;
    const record={team,minute:c.minute,slot:pair.i,out:{...pair.out},incoming:{...pair.incoming,slot:{...pair.out.slot},isCaptain:false},simulated:!explicit};roster.players[pair.i]=record.incoming;const seat=roster.sidelineBench.findIndex(p=>p.id===record.incoming.id);roster.sidelineBench[seat]={...record.out,substitutedOut:true};roster.bench=roster.bench.filter(p=>p.id!==pair.incoming.id);counts[team]++;windows[team].add(c.minute);batch.push(record);plan.push(record);if(explicit)request.used=true;
   }
   if(c.card==='red'&&c.cardActor!=null)sent.add(c.cardActor);c.substitutions=batch;c.activeLineups=live.map(t=>t?{...t,players:t.players.map(p=>({...p})),bench:t.bench.map(p=>({...p})),sidelineBench:t.sidelineBench.slice()}:null);
  }
  return plan;
 }
 function at(c,time){if(!c.substitutions?.length||time>=(c.sequenceStart??c.start)||time<c.substitutionStart)return null;const index=Math.min(c.substitutions.length-1,Math.floor((time-c.substitutionStart+1e-8)/DURATION)),event=c.substitutions[index];return{...event,age:Math.max(0,time-c.substitutionStart-index*DURATION),duration:DURATION};}
 return{prepare,at,DURATION};
});
