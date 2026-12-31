/* Single replay formatter for the background worker and the page fallback. */
(function (root) {
  'use strict';
  const dependencies = [
  'emergent-football.js', 'highlight-intelligence.js', 'football-intelligence.js',
  'passing-engine.js', 'stadium-layout.js', 'body-proportions.js', 'celebration-pack.js', 'celebration.js',
  'competition-rules.js', 'end-sequence.js',
  'player-names.js', '../future/lineup-core.js', 'replay-cast.js', 'player-runtime.js',
  'open-football-adapter.js', 'ball-aero.js', 'football-physics.js', 'team-organization.js',
  'openengine-adapter.js', 'formation-coordinator.js', 'football-ai.js', 'forecast-physics.js',
  'pregame-timing.js', 'pregame.js', 'substitutions.js', 'loose-play.js', 'ball-boundary.js',
  'kit-manifest.js', 'kit-selection.js', 'national-kit-profiles.js', 'club-kits.js', 'catalog.js?v=457',
  'match-presentation.js', 'player-motion.js', 'transition-play.js', 'steering.js',
  'collective-play.js', 'football-intent.js', 'possession-engine.js', 'recovery-decision.js',
  'free-football.js', 'penalty-engine.js?v=362', 'competition-presentation.js', 'knockout-replay.js?v=362', 'domestic-cups.js?v=448', 'match.js?v=455'
].map(path => path.split('?')[0] + '?v=456');
  // Only shootouts consume the 8 MB preferred-foot dictionary.
  function needsFeet(replay) {
    const prior=replay?.fixture?.videoTie?.prior, score=replay?.targetScore;
    return !root.Next90PreferredFoot && Array.isArray(prior) && Array.isArray(score)
      && prior[0]+score[0]===prior[1]+score[1];
  }
  let loading;
  async function loadInPage(replay) {
    if (needsFeet(replay)) await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='assets/preferred-foot.js?v=393';
      script.onload=resolve;
      script.onerror=()=>{script.remove(); reject(Error('replay-engine-load'));};
      document.head.append(script);
    });
    if (root.SekmeMatch) return Promise.resolve();
    if (!loading) {
      const base = new URL('assets/',document.baseURI);
      const existing = new Set([...document.scripts].filter(s=>s.src).map(s=>new URL(s.src).pathname));
      loading = (async () => {
        for (const path of dependencies) {
          const url = new URL(path,base);
          if (existing.has(url.pathname)) continue;
          await new Promise((resolve,reject) => {
            const script = document.createElement('script');
            script.src = url.href;
            script.onload = resolve;
            script.onerror = () => { script.remove(); reject(Error('replay-engine-load')); };
            document.head.append(script);
          });
        }
        if (!root.SekmeMatch) throw Error('replay-engine-load');
      })().catch(error => { loading = null; throw error; });
    }
    return loading;
  }

  const minute = e => Math.max(1, Math.round(e.minute));
  const name = e => e.playerName || null;
  function summarize(match) {
    const endMinute = Math.max(90, match.events.find(e => e.type === 'fulltime')?.minute || 90);
    const moments = new Map();
    for (const e of match.events) {
      if (!['goal','yellow','red','substitution'].includes(e.type) && !(e.type === 'shot' && e.pattern === 'penalty')) continue;
      const min = minute(e);
      if (!moments.has(min)) moments.set(min, []);
      moments.get(min).push(e);
    }
    const ticks = new Map();
    for (const [min, entries] of moments) entries.forEach((e, index) => {
      const stagger = min === endMinute || entries.length > 1;
      ticks.set(e, stagger ? min - .45 + .4 * (index + 1) / (entries.length + 1) : min);
    });
    const goals = match.events.filter(e => e.type === 'goal').map(e => ({
      min: minute(e), tick:ticks.get(e), side: e.team, scorer: name(e), playerId: e.playerId ?? null,
      kind: e.ownGoal ? 'own-goal' : e.pattern === 'penalty' ? 'penalty' : ['freeKick','corner'].includes(e.pattern) ? 'setpiece' : 'open', pattern: e.pattern
    }));
    const events = [];
    for (const e of match.events) {
      const entry = { min: minute(e), tick:ticks.get(e), side: e.team, player: name(e), playerId: e.playerId ?? null };
      if (e.type === 'yellow') {
        events.push({ ...entry, type: 'yellow' });
      } else if (e.type === 'red') {
        events.push({ ...entry, type: e.secondYellow ? 'second-yellow' : 'red' });
      } else if (e.type === 'substitution') {
        events.push({ ...entry, type: 'sub', player: e.inName, playerId: e.inId, count: 1, out: e.outName });
      } else if (e.type === 'shot' && e.pattern === 'penalty') {
        const chance = match.chances.find(c => c.minute === e.minute && c.team === e.team && c.pattern === 'penalty');
        if (chance && chance.result !== 'goal' && !e.stage)
          events.push({ ...entry, type: 'penalty-miss', saved: chance.result === 'save' });
      }
    }
    const stats = Array.from({length:endMinute + 1}, (_, i) => {
      const frame = match.statsAtMinute(i, true);
      const total = frame[0].possession + frame[1].possession;
      const possession = total ? Math.round(frame[0].possession * 100 / total) : 50;
      return frame.map((s, side) => ({
        possession: side ? 100 - possession : possession, passes:s.passes, shots:s.shots, onTarget:s.on,
        fouls:s.fouls, saves:s.saves, accuracy:s.accuracy, corners:s.corners, offsides:s.offsides, yellow:s.yellow, red:s.red, expected:Math.round(s.xg * 100) / 100
      }));
    });
    const lineups = match.lineups.map(team => ({
      formation:team.formation, players:team.players.map(p => p.name || p.shortName)
    }));
    // Reviews are presentation metadata. Never add them to the scoring ledger.
    const reviews=[];
    for(const e of match.events){
      if(e.type==='goal_disallowed')reviews.push({min:minute(e),side:e.team,player:name(e),allowed:false});
      if(e.type==='goal'&&match.events.some(a=>a.type==='goal_pending'&&a.team===e.team&&a.minute===e.minute))
        reviews.push({min:minute(e),tick:ticks.get(e),side:e.team,player:name(e),allowed:true});
    }
    // The chances this match actually missed: the same shooter, minute and outcome as in the 3D film.
    const chances=[];
    for(const e of match.events){
      if(e.type!=='shot'||e.stage||(match.knockout&&e.minute>90))continue;
      const c=match.chances?.find(c=>c.minute===e.minute&&c.team===e.team&&c.pattern===e.pattern);
      if(!c||c.result==='goal'||match.events.some(a=>['goal','goal_disallowed'].includes(a.type)&&a.team===e.team&&a.minute===e.minute))continue;
      chances.push({min:minute(e),side:e.team,player:name(e),pattern:e.pattern,xg:e.xg,head:/head/i.test(e.finish||''),
        type:c.result==='post'?'post':e.onTarget?'save':'miss',...(c.scene?.kind==='line'?{line:true}:{})});
    }
    return { goals, events, stats, lineups, endMinute, reviews, chances };
  }

  function build(replay, teams, lineups) {
    const match = root.SekmeMatch.create(replay.seed, {...root.SekmeMatch.officialReplayOptions(replay, teams, lineups),summaryOnly:true});
    if (match.lineups?.filter(Boolean).length !== 2) throw Error('lineups');
    const story = summarize(match.regulation || match);
    if (match.knockout) {
      const {extraTime,events,shootout}=match.knockout;
      const extraGoals = [], extraEvents = [];
      for (const event of events) {
        const row = {min:event.minute,added:event.added,side:event.team};
        if (event.type==='goal') extraGoals.push({...row,scorer:name(event),pattern:event.pattern,kind:event.pattern==='penalty'?'penalty':'open'});
        else if (event.type==='substitution') extraEvents.push({...row,type:'sub',player:event.inName,out:event.outName,count:1});
        else extraEvents.push({...row,type:event.secondYellow?'second-yellow':event.type,player:name(event)});
      }
      story.post = {extraTime,shootout,goals:extraGoals,events:extraEvents,added:[0,2]};
    }
    return story;
  }
  root.Next90ReplayRuntime = { dependencies, loadInPage, build, needsFeet };
})(globalThis);
