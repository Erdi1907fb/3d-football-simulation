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
  'free-football.js', 'match.js?v=356'
);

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
    kind: e.pattern === 'penalty' ? 'penalty' : ['freeKick','corner'].includes(e.pattern) ? 'setpiece' : 'open'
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
      corners:s.corners, offsides:s.offsides, yellow:s.yellow, red:s.red, expected:Math.round(s.xg * 100) / 100
    }));
  });
  const momentum = Array(endMinute + 1).fill(0);
  for (const e of match.events) {
    const weight = ({ attack:.28, shot:.38, goal:.5, interception:.12 })[e.type];
    if (!weight || ![0,1].includes(e.team)) continue;
    const at = minute(e);
    for (let offset = -2; offset <= 2; offset++) {
      const target = at + offset;
      if (target > 0 && target <= endMinute) momentum[target] += (e.team === 0 ? 1 : -1) * weight * (1 - Math.abs(offset) * .28);
    }
  }
  const lineups = match.lineups.map(team => ({
    formation:team.formation, players:team.players.map(p => p.name || p.shortName)
  }));
  return { goals, events, stats, lineups, endMinute, momentum: momentum.map(v => Math.tanh(v)) };
}
self.onmessage = ({data}) => {
  const { token, replay, teams, lineups } = data;
  try {
    const match = SekmeMatch.create(replay.seed, SekmeMatch.officialReplayOptions(replay, teams, lineups));
    if (match.lineups?.filter(Boolean).length !== 2) throw Error('lineups');
    self.postMessage({ token, story:summarize(match) });
  } catch (error) {
    self.postMessage({ token, error:error.message });
  }
};
