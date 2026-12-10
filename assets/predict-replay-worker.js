/* Read the same 11v11 forecast replay as the match centre, without loading WebGL. */
'use strict';
importScripts(
  'emergent-football.js', 'highlight-intelligence.js', 'football-intelligence.js', 'preferred-foot.js',
  'passing-engine.js', 'stadium-layout.js', 'body-proportions.js', 'celebration-pack.js', 'celebration.js',
  'competition-rules.js', 'end-sequence.js',
  'player-names.js', '../future/lineup-core.js', 'replay-cast.js', 'player-runtime.js',
  'open-football-adapter.js', 'ball-aero.js', 'football-physics.js', 'team-organization.js',
  'openengine-adapter.js', 'formation-coordinator.js', 'football-ai.js', 'forecast-physics.js',
  'pregame-timing.js', 'pregame.js', 'substitutions.js', 'loose-play.js', 'ball-boundary.js',
  'kit-manifest.js', 'kit-selection.js', 'national-kit-profiles.js', 'catalog.js',
  'match-presentation.js', 'player-motion.js', 'transition-play.js', 'steering.js',
  'collective-play.js', 'football-intent.js', 'possession-engine.js', 'recovery-decision.js',
  'free-football.js', 'match.js?v=354'
);

const minute = e => Math.max(1, Math.min(90, Math.round(e.minute)));
const name = e => e.playerName || null;
function summarize(match) {
  const goals = match.events.filter(e => e.type === 'goal').map(e => ({
    min: minute(e), side: e.team, scorer: name(e), playerId: e.playerId ?? null,
    kind: e.pattern === 'penalty' ? 'penalty' : ['freeKick','corner'].includes(e.pattern) ? 'setpiece' : 'open'
  }));
  const events = [];
  for (const [index, e] of match.events.entries()) {
    const entry = { min: minute(e), side: e.team, player: name(e), playerId: e.playerId ?? null };
    if (e.type === 'yellow') {
      const next = match.events[index + 1];
      if (!(next?.type === 'red' && next.secondYellow && next.actor === e.actor && next.minute === e.minute))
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
  const stats = Array.from({length:91}, (_, i) => {
    const frame = match.statsAtMinute(i);
    const total = frame[0].possession + frame[1].possession;
    const possession = total ? Math.round(frame[0].possession * 100 / total) : 50;
    return frame.map((s, side) => ({
      possession: side ? 100 - possession : possession, passes:s.passes, shots:s.shots, onTarget:s.on,
      corners:s.corners, offsides:s.offsides, yellow:s.yellow, red:s.red, expected:Math.round(s.xg * 100) / 100
    }));
  });
  const momentum = Array(91).fill(0);
  for (const e of match.events) {
    const weight = ({ attack:.28, shot:.38, goal:.5, interception:.12 })[e.type];
    if (!weight || ![0,1].includes(e.team)) continue;
    const at = minute(e);
    for (let offset = -2; offset <= 2; offset++) {
      const target = at + offset;
      if (target > 0 && target <= 90) momentum[target] += (e.team === 0 ? 1 : -1) * weight * (1 - Math.abs(offset) * .28);
    }
  }
  const lineups = match.lineups.map(team => ({
    formation:team.formation, players:team.players.map(p => p.name || p.shortName)
  }));
  return { goals, events, stats, lineups, momentum: momentum.map(v => Math.tanh(v)) };
}
self.onmessage = ({data}) => {
  const { token, replay, teams, lineups, weather } = data;
  try {
    const match = SekmeMatch.create(replay.seed, {
      mode:'official', simulationMode:'analysis', presentationRevision:107, fixture:replay.fixture, teams,
      lineups:SekmePlayers.applyFixtureLock(lineups,replay.fixture), weather, preMatchDuration:10,
      venue:replay.fixture.neutral ? 'neutral' : 'home', targetScore:replay.targetScore,
      expectedGoals:replay.expectedGoals, animationProfile:replay.animationProfile || 'classic'
    });
    if (match.lineups?.filter(Boolean).length !== 2) throw Error('lineups');
    self.postMessage({ token, story:summarize(match) });
  } catch (error) {
    self.postMessage({ token, error:error.message });
  }
};
