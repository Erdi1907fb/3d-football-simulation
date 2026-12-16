/* Shared knockout continuation for the match centre and the 90-minute studio. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./penalty-engine.js'), require('./competition-presentation.js'));
  else root.Next90KnockoutReplay = factory(root.Next90Penalties, root.Next90CompetitionPresentation);
})(globalThis, function (Penalties, Presentation) {
  'use strict';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const pair = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const tied = (a, b) => a[0] + b[0] === a[1] + b[1];
  function finalTeams(match, lineups, evidence) {
    const frame = match.sample(match.duration);
    return [0, 1].map(side => {
      const snapshot = lineups?.teams?.[side] || {};
      const records = [...(snapshot.players || []), ...(snapshot.bench || [])];
      const people = frame.players.filter(p => p.team === side).map((p, i) => {
        const source = records.find(r => String(r.id) === String(p.playerId))
          || records.find(r => r.name === p.playerName) || {};
        const id = String(p.playerId || source.id || side + '-slot-' + i);
        const name = p.playerName || source.name || p.name || id;
        const record = evidence?.[id] || {};
        return { ...source, id, name, roles:source.roles || [p.keeper ? 'GK' : p.slot?.role || 'CM'],
          scoringWeight:source.scoringWeight || p.scoringWeight, dismissed:!!p.dismissed,
          penaltyRecord:record.penaltyRecord || source.penaltyRecord,
          penaltySaveRecord:record.penaltySaveRecord || source.penaltySaveRecord };
      });
      const used=new Set([...people.map(p=>String(p.id)),...(match.substitutionPlan||[])
        .filter(s=>s.team===side).flatMap(s=>[String(s.incoming.id),String(s.out.id)])]);
      return { ...snapshot, players:people, bench:(snapshot.bench||[]).filter(p=>!used.has(String(p.id))) };
    });
  }

  function extraProjection(match, options, teams) {
    const end = match.events.find(e => e.type === 'fulltime')?.minute || 94;
    const xg = options.expectedGoals || {};
    const before = match.statsAtMinute(72,true), after = match.statsAtMinute(end,true);
    const lambda = ['home','away'].map((side,i) => {
      const recent = clamp(after[i].xg - before[i].xg,0,1.5);
      const players = teams[i].players.filter(p => !p.dismissed).length;
      return clamp(Number(xg[side] || 1.2) * .29 * (1 + .17*(recent-.35)) * Math.pow(.86,11-players),.07,1.4);
    });
    const draw = Penalties.random(match.seed ^ 0x45a581);
    const score = lambda.map(rate => {
      const threshold = Math.exp(-rate);
      let product = draw(), goals = 0;
      while (product > threshold && goals < 4) { goals++; product *= draw(); }
      return goals;
    });
    return { score, expectedGoals:{home:lambda[0]*3,away:lambda[1]*3} };
  }

  function penaltyContest(match, options, teams) {
    const sides = teams.map(t => ({players:t.players.filter(p => !p.dismissed),bench:[]}));
    const size = Math.min(...sides.map(t => t.players.length));
    if (size < 7) return null;
    const history = options.fixture.videoTie.history || [];
    const adjustments = sides.map((_, i) => {
      const record = history[i] || {};
      const rate = (Number(record.scored || 0) + 15*.76) / (Number(record.attempts || 0) + 15);
      const defended = history[1-i] || {};
      const concede = (Number(defended.conceded || 0) + 18*.76) / (Number(defended.faced || 0) + 18);
      return clamp((rate-.76)*.20+(concede-.76)*.15,-.045,.045);
    });
    return Penalties.create({seed:match.seed ^ 0x924b182,mode:'team',lineups:sides,eligibleCount:size,
      sideAdjustment:adjustments,startingTeam:(match.seed >>> 2) % 2,naturalDecisions:false});
  }

  const nominal = minute => minute > 90 ? 120 + (minute - 90)/2 : 90 + minute/3;
  const extraIncident = (event, regulationEnd, offset, videoOffset) => {
    const clock = nominal(event.minute);
    const minute = Math.round(clock);
    const added = Math.max(0, minute - 120);
    return { ...event, at:event.at + offset, videoAt:event.videoAt + videoOffset, minute:Math.min(120,minute), added,
      knockoutMinute:regulationEnd + clock - 90, extraTime:true, clockLabel:added ? '120+'+added+'′' : minute+'′' };
  };

  function extend(base, options, build) {
    const tie = options.fixture?.videoTie;
    if (!tie || !Array.isArray(tie.prior) || !Array.isArray(options.targetScore) || !tied(tie.prior,options.targetScore)) return base;
    const teams = finalTeams(base,options.lineups,tie.players);
    const regulationEnd = base.events.find(e => e.type==='fulltime').minute;
    const startExtra = base.duration;
    let extended = null, extraEvents = [], endScore = options.targetScore.slice(), lastMinute = regulationEnd;
    if (tie.decider === 'extra-time') {
      const projection = extraProjection(base,options,teams);
      const initialDismissed = teams.flatMap((t,side) => t.players.flatMap((p,i) => p.dismissed ? [side*11+i] : []));
      const payload = { ...options.lineups, teams:teams.map(t => ({...t,players:t.players.map(({dismissed,...p})=>p)})) };
      extended = build(base.seed ^ 0x28973c,{...options,extraPeriod:true,goalLedger:undefined,preMatchDuration:0,
        fixture:{...options.fixture,videoTie:null},lineups:payload,substitutions:teams.flatMap((t,team)=>{
          const previous=(base.substitutionPlan||[]).filter(s=>s.team===team);
          if(!t.bench.length||previous.length>=(tie.maxChanges||5))return [];
          const eligible=t.players.filter((p,i)=>i&&!p.dismissed&&!previous.some(s=>s.slot===i));
          const out=eligible.find(p=>t.bench.some(q=>q.roles?.some(r=>p.roles?.includes(r))));
          return out?[{team,minute:45,outId:out.id}]:[];
        }),initialDismissed,
        targetScore:projection.score,expectedGoals:projection.expectedGoals});
      endScore = pair(endScore,projection.score);
      extraEvents = extended.events.map(e => extraIncident(e,regulationEnd,startExtra,base.videoDuration));
      lastMinute = regulationEnd + 32;
    } else if (tie.decider !== 'penalties') return base;
    const contest = tied(tie.prior,endScore) ? penaltyContest(extended || base,options,finalTeams(extended || base,extended?.lineups ? {teams:extended.lineups} : options.lineups,tie.players)) : null;
    const startPens = startExtra + (extended?.duration || 0);
    const startExtraVideo = base.videoDuration, startPensVideo = startExtraVideo + (extended?.videoDuration || 0);
    const regulationEvents = base.events.map(e => e.type==='fulltime' ? {...e,periodEnd:'regulation'} : e);
    const kickEvents = contest ? contest.kicks.flatMap(k => [
      {type:'penalty',team:k.team,at:startPens+k.whistleAt,minute:extended?120:90,shootout:true},
      {type:'shot',team:k.team,at:startPens+k.start+k.contact,minute:extended?120:90,shootout:true},
      {type:k.outcome==='goal'?'shootout_goal':k.outcome,team:k.team,at:startPens+k.resolvedAt,minute:extended?120:90,shootout:true,...(k.outcome==='goal'?{audioKey:'goal'}:{})}
    ]) : [];
    const events = [...regulationEvents,...extraEvents,...kickEvents.map(e=>({...e,videoAt:startPensVideo+e.at-startPens}))];
    const duration = startPens+(contest?.duration || 0), videoDuration = startPensVideo+(contest?.duration || 0);
    const template = (extended || base).sample((extended || base).duration);
    const regularStats = base.statsAtMinute(regulationEnd,true);
    function combinedStats(additional) {
      return regularStats.map((side,i) => {
        const updated = Object.fromEntries(Object.entries(side).map(([key,value])=>[key,value+(additional?.[i]?.[key] || 0)]));
        if (updated.passes) updated.accuracy = Math.round(updated.completedPasses/updated.passes*100);
        return updated;
      });
    }
    const finalStats = combinedStats(extended?.statsAtMinute(94,true));
    const stages = { regulationEnd,lastMinute,extraTime:!!extended,
      events:extraEvents.filter(e => ['goal','yellow','red','substitution'].includes(e.type)),
      shootout:contest?.kicks.map(k => ({side:k.team,scored:k.outcome==='goal',player:k.shooter?.name||k.shooter?.playerName||''})) || [] };
    const localToVideo = t => t < startExtra ? base.toVideoTime(t) : extended && t < startPens ?
      startExtraVideo+extended.toVideoTime(t-startExtra) : startPensVideo+(t-startPens);
    const videoToLocal = t => t < startExtraVideo ? base.fromVideoTime(t) : extended && t < startPensVideo ?
      startExtra+extended.fromVideoTime(t-startExtraVideo) : startPens+t-startPensVideo;
    function sample(time) {
      const t=clamp(time,0,duration);
      if (contest && t >= startPens) {
        const {s,f}=Presentation.penalty(contest,template,t-startPens);
        return {...s,time:t,presentationTime:localToVideo(t),score:endScore,minute:extended?120:90,phase:f.finished?'finished':'play',
          clockLabel:'PEN',stats:finalStats,events:events.filter(e=>e.at<=t),shootoutBoard:{score:f.score,kicks:f.revealed.map(k=>({side:k.team,scored:k.outcome==='goal'}))}};
      }
      if (extended && t >= startExtra) {
        const s=extended.sample(t-startExtra),clock=nominal(s.minute), minute=Math.floor(clock);
        const added=minute-120;
        const clockLabel=s.phase==='halftime'?'105′':added>0?'120+'+added+'′':String(minute).padStart(2,'0')+':'+String(Math.floor((clock-minute)*60)).padStart(2,'0');
        return {...s,time:t,presentationTime:localToVideo(t),fixture:base.fixture,minute,clockLabel,score:pair(options.targetScore,s.score),stats:combinedStats(s.stats),
          events:events.filter(e=>e.at<=t),knockoutPhase:s.phase==='halftime'?'extra-half':'extra'};
      }
      const s=base.sample(t);
      return s.phase==='finished'?{...s,phase:'play',endSequence:null,knockoutPhase:extended?'extra-break':'penalty-break'}:s;
    }
    return {...base,regulation:base,knockout:stages,duration,videoDuration,activeVideoDuration:videoDuration,
      sample,toVideoTime:localToVideo,fromVideoTime:videoToLocal,events};
  }

  return {extend};
});
