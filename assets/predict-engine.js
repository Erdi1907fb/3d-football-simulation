/* V323 Skor Tahmini · 90 Dakika — prediction engine (no DOM).
 * For each selected iddaa match:
 *   - expected goals from the iddaa prices (1X2 + total-goals lines, margin removed, fitted with a Dixon–Coles
 *     Poisson grid) blended with the statistics model of the coupon engine (league table attack/defence, last results,
 *     head-to-head); the price is the strong prior,
 *   - a predicted score: the most likely result (draw only when it is really close), then the most likely score of
 *     that result near the expected total,
 *   - a 90-minute story: goal minutes, and a pressure ("momentum") curve per minute shaped by the expected-goals
 *     share, the goals (pressure builds before a goal, the side that concedes pushes after) and seeded noise.
 * Deterministic: the same match always gets the same story. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./coupon-engine.js'));
  else root.Next90Predict = factory(root.Next90Coupon);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* Fair (margin-free) probabilities of one market's outcomes. */
  function fair(mk) { const inv = mk.outcomes.map(o => 1 / o.odds), s = inv.reduce((a, b) => a + b, 0); return mk.outcomes.map((o, i) => ({ name: o.name, p: inv[i] / s })); }
  function marketTargets(ev) {
    const ms = (ev && ev.markets) || [];
    const t = {};
    const r = ms.find(m => m.st === 1 && m.outcomes.length === 3);
    if (r) for (const o of fair(r)) t['r' + o.name] = o.p;
    for (const m of ms) if (m.st === 101 && m.line != null && m.outcomes.length === 2 && [1.5, 2.5, 3.5].includes(m.line)) { const f = fair(m), u = f.find(x => x.name === 'Üst'); if (u) t['o' + m.line] = u.p; }
    const kg = ms.find(m => m.st === 89 && m.outcomes.length === 2);
    if (kg) { const f = fair(kg), y = f.find(x => x.name === 'Var' || x.name === 'Evet'); if (y) t.btts = y.p; }
    return t;
  }
  /* Expected goals implied by the prices: least squares over a coarse then fine grid. */
  function marketLambdas(ev) {
    const t = marketTargets(ev);
    if (t.r1 == null && t['o2.5'] == null) return null;
    const err = (lh, la) => {
      const g = C.poissonGrid(lh, la); let e = 0;
      if (t.r1 != null) { e += 2 * (C.gridP(g, (h, a) => h > a) - t.r1) ** 2 + 2 * (C.gridP(g, (h, a) => h === a) - t.r0) ** 2 + 2 * (C.gridP(g, (h, a) => h < a) - t.r2) ** 2; }
      for (const l of [1.5, 2.5, 3.5]) if (t['o' + l] != null) e += (C.gridP(g, (h, a) => h + a > l) - t['o' + l]) ** 2;
      if (t.btts != null) e += 0.5 * (C.gridP(g, (h, a) => h > 0 && a > 0) - t.btts) ** 2;
      return e;
    };
    let best = [1.3, 1.1], be = Infinity;
    for (let lh = 0.2; lh <= 3.6; lh += 0.1) for (let la = 0.2; la <= 3.4; la += 0.1) { const e = err(lh, la); if (e < be) { be = e; best = [lh, la]; } }
    const [h0, a0] = best;
    for (let lh = h0 - 0.1; lh <= h0 + 0.1; lh += 0.02) for (let la = a0 - 0.1; la <= a0 + 0.1; la += 0.02) { if (lh <= 0.1 || la <= 0.1) continue; const e = err(lh, la); if (e < be) { be = e; best = [lh, la]; } }
    return { lh: best[0], la: best[1], targets: t };
  }

  function formOf(list) { return (list || []).slice(0, 5).map(x => x.res).join(''); }
  function points(list) { return (list || []).slice(0, 5).reduce((v, x) => v + (x.res === 'W' ? 3 : x.res === 'D' ? 1 : 0), 0); }

  /* One match -> prediction. match has iddaa fields (+ stats from the coupon API); ev = its odds entry. */
  function predict(match, ev, sharedStory) {
    const mk = marketLambdas(ev);
    const md = match.stats ? C.matchModel(match) : null;
    let lh, la, source;
    if (mk && md) { lh = 0.65 * mk.lh + 0.35 * md.lh; la = 0.65 * mk.la + 0.35 * md.la; source = 'blend'; }
    else if (mk) { lh = mk.lh; la = mk.la; source = 'market'; }
    else if (md) { lh = md.lh; la = md.la; source = 'model'; }
    else { lh = 1.35; la = 1.1; source = 'default'; }
    /* Head-to-head nudges (small): the side that has dominated the fixture gets a little more. */
    const h2h = (match.stats && match.stats.h2h) || [], iq = match.stats && match.stats.insight;
    if (h2h.length >= 3 && !(iq && iq.model)) { // V326: the iddaa model already weighs the head-to-head
      const d = h2h.slice(0, 5).reduce((v, x) => v + clamp(x.hs - x.as, -3, 3), 0) / Math.min(5, h2h.length);
      lh *= 1 + clamp(d, -2, 2) * 0.03; la *= 1 - clamp(d, -2, 2) * 0.03;
    }
    lh = clamp(lh, 0.2, 3.8); la = clamp(la, 0.15, 3.5);
    /* V327: one score per fixture. When the 11v11 analysis has already published this match, its score and expected
     * goals are used here too (the studio, the coupon and the 11v11 match never disagree). */
    const fc = match.stats && match.stats.forecast;
    const shared = fc?.expectedGoals?.home > 0 && fc?.expectedGoals?.away > 0 && !!fc.score;
    if (shared) { lh = +fc.expectedGoals.home; la = +fc.expectedGoals.away; source = 'published'; }
    const grid = C.poissonGrid(lh, la, shared);
    const published = fc?.probabilities;
    const p1 = published?.home ?? C.gridP(grid, (h, a) => h > a);
    const px = published?.draw ?? C.gridP(grid, (h, a) => h === a);
    const p2 = published?.away ?? C.gridP(grid, (h, a) => h < a);
    // Fallback fixtures use the complete joint distribution. A shared
    // forecast always takes precedence over this deterministic sample.
    let best;
    if (fc?.score) {
      const h = +fc.score.home, a = +fc.score.away;
      best = {h,a,p:grid[h]?.[a] || 0};
    } else {
      const weights=grid.map((row,h)=>row.map((p,a)=>{
        const tail=Math.max(0,Math.abs(h-a-(lh-la))-1.25);
        return p**1.22*(h>a?p1:h<a?p2:px)**.45*Math.exp(-.11*tail**2);
      }));
      let u=rng(hash('score|' + match.id + '|' + match.home))()*weights.flat().reduce((x,y)=>x+y,0);
      best={h:0,a:0,p:grid[0][0]};
      sample: for(let h=0;h<grid.length;h++)for(let a=0;a<grid[h].length;a++){
        if((u-=weights[h][a])<=0){best={h,a,p:grid[h][a]};break sample;}
      }
    }
    const st = match.stats || {};
    const info = {
      lh: Math.round(lh * 100) / 100, la: Math.round(la * 100) / 100, p1, px, p2, source,
      over25: published?.over25 ?? C.gridP(grid, (h, a) => h + a > 2.5), btts: published?.btts ?? C.gridP(grid, (h, a) => h > 0 && a > 0),
      formH: formOf(st.home && st.home.recent), formA: formOf(st.away && st.away.recent),
      cupStandings: fc?.cupStandings,
      rankH: st.home && st.home.table ? st.home.table.rank : null, rankA: st.away && st.away.table ? st.away.table.rank : null,
      ptsH: st.home && st.home.table ? st.home.table.pt : null, ptsA: st.away && st.away.table ? st.away.table.pt : null,
      h2h: h2h.slice(0, 5).map(x => x.hs + '-' + x.as),
      /* V326 iddaa insight: readable facts (TR/EN), model factors, the two scorers to watch */
      facts: iq ? iq.facts || [] : [], iddaaFacts: iq ? iq.iddaaFacts || [] : [], factors: iq && iq.model ? iq.model.factors : [],
      scorers: iq ? [0, 1].map(s => ((iq[s ? 'away' : 'home'].squad || {}).topScorers || [])[0] || null) : [null, null],
    };
    const story = sharedStory === undefined ? timeline(match, best.h, best.a, lh, la, iq) : sharedStory;
    const res = best.h > best.a ? '1' : best.h < best.a ? '2' : '0';
    return { match, score: [best.h, best.a], scoreP: best.p, result: res, info, story };
  }

  /* The 90-minute story. V326 with the iddaa insight:
   *   - goal minutes: each goal falls in the first half with that team's own first-half scoring share (iddaa recent
   *     results with half-time scores), later goals a little more likely inside a half;
   *   - goal type: penalty (team's iddaa penalty rate), set piece (corner volume) or open play; scorer drawn from the
   *     season goal counts (top scorers, the rest of the squad as "others");
   *   - cards: yellows from the team's iddaa yellow-card average (more after the break), a straight red or a second
   *     yellow from its red-card rate; substitutions in the usual windows (46', ~60', ~70', late);
   *   - momentum: expected-goals share, pressure before each goal, the conceding side pushing after, a set-piece
   *     build-up, and a side down to ten men losing ground.
   * Deterministic per match. */
  function studioAverage(insight, side, key, fallback, opponentWeight = .35) {
    const opponent = side === 'home' ? 'away' : 'home';
    const own = insight?.[side]?.studioStats?.own?.[key];
    const opposed = insight?.[opponent]?.studioStats?.opponent?.[key];
    let estimate = fallback;
    for (const [sample, share] of [[own, 1 - opponentWeight], [opposed, opponentWeight]]) {
      if (!sample || !Number.isFinite(sample.average)) continue;
      estimate += (sample.average - fallback) * share * clamp(sample.sampleMatches / 4, 0, 1);
    }
    return estimate;
  }

  function pressureRaw(match, lh, la, goals, end = 90) {
    /* Open-play pressure, before any sending-off is applied. */
    const flow = rng(hash(match.id + '|pressure'));
    const base = clamp((lh - la) / (lh + la || 1) * 0.75, -0.55, 0.55);
    const ph = [flow() * 6.28, flow() * 6.28, flow() * 6.28], fq = [0.11 + flow() * 0.05, 0.27 + flow() * 0.08, 0.6 + flow() * 0.2];
    const raw = [];
    for (let m = 0; m <= end; m++) {
      let v = base + 0.32 * Math.sin(m * fq[0] + ph[0]) + 0.22 * Math.sin(m * fq[1] + ph[1]) + 0.16 * Math.sin(m * fq[2] + ph[2]) + (flow() - 0.5) * 0.5;
      for (const g of goals) {
        const s = g.side === 0 ? 1 : -1, d = g.min - m;
        const build = g.kind === 'setpiece' ? 1.1 : g.kind === 'penalty' ? 0.75 : 0.95;
        if (d >= 0 && d <= 6) v += s * build * Math.exp(-((d - 1) ** 2) / (g.kind === 'penalty' ? 2.5 : 5));
        if (d < 0 && d >= -9) v -= s * 0.4 * Math.exp(-((d + 4) ** 2) / 10);
      }
      raw.push(v);
    }
    return raw;
  }

  function shapePressure(raw, events) {
    const sentOff = [null, null];
    for (const e of events) if ((e.type === 'red' || e.type === 'second-yellow') && sentOff[e.side] == null) sentOff[e.side] = e.min;
    /* Spiky like a pressure chart: soft-clip, then sharpen the peaks. */
    return raw.map((v, m) => {
      for (const side of [0, 1]) if (sentOff[side] != null && m > sentOff[side]) v += (side === 0 ? -1 : 1) * 0.28 * Math.min(1, (m - sentOff[side]) / 6);
      const c = Math.tanh(v * 1.1);
      const k = Math.sign(c) * Math.pow(Math.abs(c), 1.35);
      return m === 0 || m === 45 ? k * 0.3 : k;
    });
  }

  function predictionMomentum(match, expected, story) {
    return shapePressure(pressureRaw(match, Number(expected?.home) || 0, Number(expected?.away) || 0,
      story.goals, story.endMinute || 90), story.events);
  }

  function timeline(match, gh, ga, lh, la, iq) {
    const r = rng(hash(String(match.id) + '|' + match.home + '|' + match.away));
    const style = iq && iq.style || {}, sides = ['home', 'away'];
    const people = rng(hash(match.id + '|lineup-events'));
    const eleven = sides.map(key => [...new Map((iq?.eventPlayers?.[key] || []).filter(player => player.n).map(player => [player.n, player])).values()]);
    const isKeeper = p => /^(gk|g|kaleci|goalkeeper)$/i.test(p.pos || '');
    const fieldPlayers = eleven.map(list => list.filter(p => !isKeeper(p)));
    function cardWeight(player, pressure, type) {
      const position = player.pos || '';
      const positionalWeight = isKeeper(player) ? .09
        : /^(?:d|savunma|stoper|bek)/i.test(position) ? 1.15 + pressure * .85
        : /^(?:m|orta ?saha)/i.test(position) ? 1.24 + pressure * .42 : .73;
      const count = type === 'red' ? player.red : player.yellow;
      const apps = Number(player.apps);
      // Use the position prior for small samples and leave unavailable card counts neutral.
      const history = count != null && apps > 0
        ? clamp((count + (type === 'red' ? .14 : 1.12)) / ((apps + 7) * (type === 'red' ? .02 : .16)), .55, 2.8)
        : 1;
      const foulWeight = player.fouls != null && apps > 0
        ? clamp((player.fouls + 7) / (apps + 7), .6, 2) : 1;
      return positionalWeight * history * (1 + .25 * (foulWeight - 1));
    }
    function cardPlayer(pool, pressure, type) {
      const weights = pool.map(player => cardWeight(player, pressure, type));
      let pick = people() * weights.reduce((sum, weight) => sum + weight, 0);
      return pool.findIndex((_, i) => (pick -= weights[i]) < 0);
    }
    function playerFrom(list) {
      return list.length ? list[Math.floor(people() * list.length)].n : null;
    }
    const minutes = [];
    const free = (m, gapMin) => minutes.every(x => Math.abs(x - m) >= gapMin);
    const pickMinute = side => {
      const fh = (style[sides[side]] && style[sides[side]].firstHalfShare) || 0.44;
      for (let k = 0; k < 60; k++) {
        const first = r() < fh, u = Math.pow(r(), 0.85);
        const m = first ? Math.round(2 + 42 * u) : Math.round(47 + 43 * u);
        if (m === 45 || m === 46) continue;
        if (free(m, 4)) { minutes.push(m); return m; }
      }
      const m = 3 + Math.floor(r() * 86); minutes.push(m); return m;
    };
    const penaltyShare = side => {
      const rate = style[sides[side]]?.penaltyRate;
      return rate != null ? clamp(rate * 0.18, 0.03, 0.16) : 0.07;
    };
    const kindOf = side => {
      const st = style[sides[side]] || {}, pen = penaltyShare(side), sp = st.setPieceWeight != null ? st.setPieceWeight : 0.14;
      const u = r(); return u < pen ? 'penalty' : u < pen + sp ? 'setpiece' : 'open';
    };
    const scorerOf = side => {
      const t = iq && iq[sides[side]], sq = t && t.squad, pool = (sq && sq.topScorers) || [];
      const unavailable = new Set((sq?.xi?.missingKey || []).map(player => player.name));
      const list = pool.filter(player => !unavailable.has(player.name));
      if (!list.length) return null;
      const known = list.reduce((v, p) => v + p.goals, 0), other = Math.max(1, (sq.goals || known) - known);
      let u = r() * (known + other);
      for (const p of list) { u -= p.goals; if (u <= 0) return p.name; }
      return null;
    };
    const goals = [];
    for (const [side, count] of [gh, ga].entries()) {
      for (let i = 0; i < count; i++) {
        const min = pickMinute(side);
        let kind = kindOf(side);
        let scorer = scorerOf(side);
        const defenders = fieldPlayers[1 - side].filter(p => /^(?:d|df|def|defence|defense|defender|savunma|stoper|bek)/i.test(p.pos || ''));
        if (kind === 'open' && people() < .018) {
          kind = 'own-goal';
          scorer = playerFrom(defenders);
        } else if (!scorer && fieldPlayers[side].length) {
          const attackers = fieldPlayers[side].filter(p => /^(?:f|a|st|cf|forward|attack|forvet|h.ucum)/i.test(p.pos || ''));
          scorer = playerFrom(attackers.length ? attackers : fieldPlayers[side]);
        }
        goals.push({ min, side, kind, scorer });
      }
    }
    goals.sort((x, y) => x.min - y.min);
    const raw = pressureRaw(match, lh, la, goals);
    const against = (side, min) => {
      const recent = (raw[min - 2] + raw[min - 1] + raw[min]) / 3;
      return clamp((side ? recent : -recent), 0, 1);
    };
    /* Cards and substitutions. */
    const events = [];
    const busy = m => goals.some(g => Math.abs(g.min - m) < 2) || events.some(e => e.type !== 'sub' && Math.abs(e.min - m) < 3);
    function cardMinute(side, occupied = []) {
      for (let k = 0; k < 30; k++) {
        const min = r() < .36 ? 8 + Math.floor(r() * 36) : 48 + Math.floor(r() * 42);
        if (!busy(min) && !occupied.some(m => Math.abs(m - min) < 3) && r() < .48 + .52 * against(side, min)) return min;
      }
      return 30 + Math.floor(r() * 55);
    }
    const poissonDraw = l => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 8); return k - 1; };
    for (const side of [0, 1]) {
      const c = iq && iq[sides[side]] && iq[sides[side]].cards;
      const yAvg = studioAverage(iq, sides[side], 'yellow', c?.yellow ?? 1.9, .22);
      const rAvg = studioAverage(iq, sides[side], 'red', c?.red ?? .08, .15);
      const ny = Math.min(5, poissonDraw(clamp(yAvg * 0.9, 0.6, 3.6)));
      const ym = []; for (let i = 0; i < ny; i++) ym.push(cardMinute(side, ym));
      ym.sort((a, b) => a - b);
      const unbooked = [...eleven[side]];
      const booked = ym.map(min => {
        const i = cardPlayer(unbooked, against(side, min), 'yellow');
        const player = i >= 0 ? unbooked.splice(i, 1)[0].n : null;
        return { min, side, type: 'yellow', player };
      });
      events.push(...booked);
      const red = r() < clamp(rAvg, 0.02, 0.3);
      if (red) {
        const eligibleAfter = min => eleven[side].filter(player => !goals.some(goal => goal.scorer === player.n && goal.min >= min));
        if (ym.length >= 2 && ym.at(-1) < 89 && r() < 0.55) {
          const min = Math.min(89, Math.max(ym.at(-1) + 1, cardMinute(side)));
          const eligible = eligibleAfter(min).filter(player => booked.some(event => event.player === player.n));
          events.push({ min, side, type: 'second-yellow', player: eligible[cardPlayer(eligible, against(side, min), 'yellow')]?.n || null });
        } else {
          const min = cardMinute(side);
          const eligible = eligibleAfter(min).filter(player => !booked.some(event => event.player === player.n && event.min >= min));
          events.push({ min, side, type: 'red', player: eligible[cardPlayer(eligible, against(side, min), 'red')]?.n || null });
        }
      }
      /* Substitutions: up to five changes in three or four windows. */
      const wins = [[46, 46], [55, 64], [66, 76], [78, 87]];
      const nSub = 3 + Math.floor(r() * 3); // shown per window (2–3 icons), the badge carries the count
      let used = 0;
      for (const [a, b] of wins) {
        if (used >= nSub) break;
        if (a === 46 && r() > 0.35) continue;
        const k = Math.min(nSub - used, 1 + (r() < 0.6 ? 1 : 0));
        const m = a + Math.floor(r() * (b - a + 1));
        events.push({ min: m, side, type: 'sub', count: k }); used += k;
      }
    }
    // Misses are independent of the published score and of the other event draws.
    const penaltyRng = rng(hash(match.id + '|missed-penalty'));
    for (const side of [0, 1]) {
      if (penaltyRng() >= penaltyShare(side) * .8) continue;
      const candidates = [];
      for (let min = 8; min <= 89; min++) {
        if (min !== 45 && min !== 46 && !goals.some(g => Math.abs(g.min - min) < 4)
            && !events.some(e => Math.abs(e.min - min) < 3)) candidates.push(min);
      }
      if (!candidates.length) continue;
      const min = candidates[Math.floor(penaltyRng() * candidates.length)];
      const squad = iq?.[sides[side]]?.squad;
      const missing = new Set((squad?.xi?.missingKey || []).map(p => p.name));
      const sentOff = events.filter(e => e.side === side && e.min <= min && (e.type === 'red' || e.type === 'second-yellow'));
      for (const e of sentOff) if (e.player) missing.add(e.player);
      const scorer = squad?.topScorers?.find(p => !missing.has(p.name))?.name;
      const pool = fieldPlayers[side].filter(p => !missing.has(p.n));
      const player = scorer || pool[Math.floor(penaltyRng() * pool.length)]?.n || null;
      events.push({ min, side, type: 'penalty-miss', player, saved: penaltyRng() < .68 });
    }
    events.sort((x, y) => x.min - y.min || x.side - y.side);
    const momentum = shapePressure(raw, events);
    return { goals, events, momentum };
  }

  function singleStats(prediction) {
    const { match, info, story } = prediction;
    if (story.stats) return story.stats;
    const insight = match.stats?.insight;
    const sides = ['home', 'away'];
    const random = rng(hash(match.id + '|single-match-stats'));
    const passRandom = rng(hash(match.id + '|single-match-passes'));
    const stats = Array.from({ length: 91 }, () => sides.map(() => ({
      possession: 0, passes: 0, shots: 0, onTarget: 0, corners: 0, offsides: 0, yellow: 0, red: 0, expected: 0
    })));
    function distribute(count, side, metric, curve) {
      const total = curve.reduce((sum, value) => sum + value, 0);
      for (let n = 0; n < count; n++) {
        let draw = random() * total, minute = 1;
        while (minute < 90 && (draw -= curve[minute - 1]) > 0) minute++;
        stats[minute][side][metric]++;
        if (metric === 'onTarget') stats[minute][side].shots++;
      }
    }
    const possessionBias = (studioAverage(insight, 'home', 'possession', 50) - studioAverage(insight, 'away', 'possession', 50)) * .5;
    for (let minute = 1; minute <= 90; minute++) {
      const pressure = story.momentum[minute] || 0;
      stats[minute][0].possession = clamp(50 + possessionBias + pressure * 22, 22, 78);
      stats[minute][1].possession = 100 - stats[minute][0].possession;
    }
    for (const [side, key] of sides.entries()) {
      const rate = Number(side ? info.la : info.lh) || 1.2;
      const curve = stats.slice(1).map(frame => frame[side].possession / 100);
      const share = curve.reduce((sum, value) => sum + value, 0) / curve.length;
      const prior = (side ? 413 : 427) * share * 2;
      const expectedPasses = studioAverage(insight, key, 'passes', prior);
      for (const [i, possession] of curve.entries()) {
        const count = expectedPasses / 90 * (possession / share) * (.75 + .5 * passRandom());
        stats[i + 1][side].passes = Math.floor(count + passRandom());
      }
      const goals = story.goals.filter(goal => goal.side === side && goal.kind !== 'own-goal');
      for (const goal of goals) { stats[goal.min][side].shots++; stats[goal.min][side].onTarget++; }
      const missed = story.events.filter(e => e.side === side && e.type === 'penalty-miss');
      for (const event of missed) {
        stats[event.min][side].shots++;
        if (event.saved) stats[event.min][side].onTarget++;
      }
      const knownOnTarget = goals.length + missed.filter(e => e.saved).length;
      const wide = missed.filter(e => !e.saved).length;
      const onTarget = clamp(Math.round(studioAverage(insight, key, 'onTarget', 3 + rate * 2) + random() * 2 - 1), knownOnTarget, Math.max(24, knownOnTarget));
      const shots = clamp(Math.round(studioAverage(insight, key, 'shots', 8 + rate * 4) + random() * 4 - 2), onTarget + wide, Math.max(45,onTarget + wide));
      const priorCorners = (side ? 4.4 : 5.3) + clamp((rate-1.35)*.75,-1.4,2);
      const cardMean=(name,field)=>{
        const c=insight?.[name]?.cards;
        return Number.isFinite(c?.[field])?priorCorners+(c[field]-priorCorners)*clamp((c.matches||0)/8,0,1):priorCorners;
      };
      const corners=studioAverage(insight,key,'corners',.65*cardMean(key,'cornersFor')+.35*cardMean(sides[1-side],'cornersAgainst'));
      distribute(onTarget - knownOnTarget, side, 'onTarget', curve);
      distribute(shots - onTarget - wide, side, 'shots', curve);
      distribute(clamp(Math.round(corners + (random()+random()+random()-1.5)*3.5), 0, 18), side, 'corners', curve);
      distribute(clamp(Math.round(studioAverage(insight, key, 'offsides', 1.5) + random() * 3 - 1.5), 0, 12), side, 'offsides', curve);
      // Spread the match's predicted xG across its simulated shots. Neither the published xG nor the final score changes.
      const shotWeights = curve.map((possession, i) => {
        const frame = stats[i + 1][side];
        return (frame.shots + .5 * frame.onTarget) * (.7 + possession);
      });
      const totalWeight = shotWeights.reduce((sum, weight) => sum + weight, 0);
      for (const [i, weight] of shotWeights.entries()) stats[i + 1][side].expected = totalWeight ? rate * weight / totalWeight : rate / 90;
    }
    for (const event of story.events) {
      const frame = stats[event.min][event.side];
      if (event.type === 'yellow' || event.type === 'second-yellow') frame.yellow++;
      if (event.type === 'red' || event.type === 'second-yellow') frame.red++;
    }
    for (let m = 1; m <= 90; m++) for (const side of [0, 1]) {
      for (const key of Object.keys(stats[m][side])) stats[m][side][key] += stats[m - 1][side][key];
    }
    return stats.map((frame, m) => frame.map(s => ({
      ...s, possession: m ? Math.round(s.possession / m) : 50,
      expected: Math.round(s.expected * 100) / 100
    })));
  }

  /* Score at a match minute (goals up to and including that minute). */
  function scoreAt(story, minute) { const s = [0, 0]; for (const g of story.goals) if ((g.tick ?? g.min) <= minute) s[g.side]++; return s; }

  /* Visual theme from the competition name (original designs in each competition's colours). */
  const THEMES = [
    { re: /^UEFA Şampiyonlar Ligi|^UEFA Champions League/i, key: 'ucl', logo: 'assets/competitions/ucl.png', tr: 'ŞAMPİYONLAR LİGİ', en: 'CHAMPIONS LEAGUE', bg: ['#0b1d6e', '#040a33'], accent: '#3fd0ff', accent2: '#ffffff', home: '#43d3ff', away: '#8f7bff', streak: ['#3fd0ff', '#d34dff', '#ffffff'] },
    { re: /^UEFA Avrupa Ligi|^UEFA Europa League/i, key: 'uel', logo: 'assets/competitions/uel.png', tr: 'AVRUPA LİGİ', en: 'EUROPA LEAGUE', bg: ['#2b1300', '#0b0602'], accent: '#ff7a00', accent2: '#ffffff', home: '#ff8a1f', away: '#ffd29a', streak: ['#ff7a00', '#ffb056', '#ffffff'] },
    { re: /^UEFA (?:Avrupa )?Konferans Ligi|^UEFA (?:Europa )?Conference League/i, key: 'uecl', logo: 'assets/competitions/uecl.png', tr: 'KONFERANS LİGİ', en: 'CONFERENCE LEAGUE', bg: ['#032816', '#010d07'], accent: '#19e27a', accent2: '#ffffff', home: '#19e27a', away: '#9dffcb', streak: ['#19e27a', '#0fb4a2', '#ffffff'] },
    { re: /^Türkiye Süper Lig$/i, key: 'tsl', logo: 'assets/competitions/tr.1.png', tr: 'SÜPER LİG', en: 'SÜPER LIG', bg: ['#3a050c', '#0d0a14'], accent: '#ff2b3a', accent2: '#ffffff', home: '#ff4652', away: '#f3f3f3', streak: ['#ff2b3a', '#ffffff', '#ff8a92'] },
    { re: /^Türkiye 1\. Lig$/i, key: 'tr1', tr: '1. LİG', en: 'TFF 1. LIG', bg: ['#0c2b4e', '#06121f'], accent: '#ffb400', accent2: '#ffffff', home: '#ffb400', away: '#8fd0ff', streak: ['#ffb400', '#ffffff', '#8fd0ff'] },
    { re: /^İngiltere Premier Lig$/i, key: 'epl', logo: 'assets/competitions/en.1.png', tr: 'PREMIER LİG', en: 'PREMIER LEAGUE', bg: ['#3d0042', '#14001a'], accent: '#00ff85', accent2: '#04f5ff', home: '#00ff85', away: '#04f5ff', streak: ['#00ff85', '#04f5ff', '#e90052'] },
    { re: /^İspanya La Liga$/i, key: 'liga', logo: 'assets/competitions/es.1.png', tr: 'LA LİGA', en: 'LALIGA', bg: ['#262626', '#0b0b0b'], accent: '#ff4b44', accent2: '#ffffff', home: '#ff4b44', away: '#ffd23f', streak: ['#ff4b44', '#ffd23f', '#ffffff'] },
    { re: /^İtalya Serie A$/i, key: 'seriea', logo: 'assets/competitions/it.1.png', tr: 'SERIE A', en: 'SERIE A', bg: ['#04224a', '#020b1a'], accent: '#2fb8ff', accent2: '#ffffff', home: '#2fb8ff', away: '#9be15d', streak: ['#2fb8ff', '#9be15d', '#ffffff'] },
    { re: /^Almanya Bundesliga$/i, key: 'bl', logo: 'assets/competitions/de.1.png', tr: 'BUNDESLİGA', en: 'BUNDESLIGA', bg: ['#2a0306', '#0b0b0b'], accent: '#ff2b2b', accent2: '#ffffff', home: '#ff3b3b', away: '#f0f0f0', streak: ['#ff2b2b', '#ffffff', '#ff9a9a'] },
    { re: /^(?:Portekiz Premier Lig|Liga Portugal(?: Betclic)?|(?:Portekiz |Portuguese )?Primeira Liga)$/i, key:'ptl',logo:'assets/competitions/pt.1.png',tr:'LIGA PORTUGAL',en:'LIGA PORTUGAL',bg:['#142c50','#070e1b'],accent:'#ffcc35',accent2:'#ffffff',home:'#ffcc35',away:'#56ceea',streak:['#ffcc35','#ffcc35','#56ceea'] },
    { re: /^Fransa Ligue 1$/i, key: 'l1', logo: 'assets/competitions/fr.1.png', tr: 'LIGUE 1', en: 'LIGUE 1', bg: ['#0e1e33', '#050b14'], accent: '#dae025', accent2: '#ffffff', home: '#dae025', away: '#7fd6ff', streak: ['#dae025', '#7fd6ff', '#ffffff'] },
    { re: /^UEFA Uluslar Ligi|^UEFA Nations League/i, key: 'unl', logo: 'assets/competitions/unl.png', tr: 'ULUSLAR LİGİ', en: 'NATIONS LEAGUE', bg: ['#0a1f3d', '#040b17'], accent: '#5ad1ff', accent2: '#ffffff', home: '#5ad1ff', away: '#c3e9ff', streak: ['#5ad1ff', '#ffffff', '#2f7fd0'] },
  ];
  const DEFAULT_THEME = { key: 'default', bg: ['#0d2a36', '#06141b'], accent: '#7fe3c0', accent2: '#ffffff', home: '#7fe3c0', away: '#8fb8ff', streak: ['#7fe3c0', '#8fb8ff', '#ffffff'] };
  function theme(leagueName) {
    const t = THEMES.find(x => x.re.test(leagueName || ''));
    if (t) return t;
    const n = String(leagueName || '').toLocaleUpperCase('tr-TR');
    return Object.assign({}, DEFAULT_THEME, { tr: n, en: n });
  }

  const greek=/^(?:Yunanistan Süper Ligi?|Greek Super League(?: 1)?|Super League Greece)$/i;
  THEMES.push({...DEFAULT_THEME,key:'gr.1',re:greek,logo:'assets/competitions/gr.1.png',tr:'YUNANİSTAN SÜPER LİGİ',en:'SUPER LEAGUE GREECE',bg:['#102c61','#050b1e'],accent:'#65bcff'});
  const competitions = [
    ['gr.1','gr.1','Yunanistan Süper Ligi','Super League Greece',greek],
    ['tr.1', 'tsl', 'Trendyol Süper Lig', 'Trendyol Süper Lig', /^(?:Türkiye |Trendyol |Turkish )?Süper Lig(?:i)?$/i],
    ['en.1', 'epl', 'Premier Lig', 'Premier League', /^(?:İngiltere |English )?Premier L(?:igi?|eague)$/i],
    ['es.1', 'liga', 'La Liga', 'La Liga', /^(?:İspanya |Spanish )?La\s?Liga$/i],
    ['de.1', 'bl', 'Bundesliga', 'Bundesliga', /^(?:Almanya |German )?Bundesliga$/i],
    ['it.1', 'seriea', 'Serie A', 'Serie A', /^(?:İtalya |Italian )?Serie A$/i],
    ['pt.1','ptl','Liga Portugal','Liga Portugal',THEMES.find(t=>t.key==='ptl').re],
    ['fr.1', 'l1', 'Ligue 1', 'Ligue 1', /^(?:Fransa |French )?Ligue 1$/i],
    ['ucl', 'ucl', 'UEFA Şampiyonlar Ligi', 'UEFA Champions League', /^(?:UEFA )?(?:Şampiyonlar Ligi|Champions League)$/i],
    ['uel', 'uel', 'UEFA Avrupa Ligi', 'UEFA Europa League', /^(?:UEFA )?(?:Avrupa Ligi|Europa League)$/i],
    ['uecl', 'uecl', 'UEFA Konferans Ligi', 'UEFA Conference League', /^(?:UEFA )?(?:(?:Avrupa )?Konferans Ligi|(?:Europa )?Conference League)$/i]
  ].map(([id, themeKey, tr, en, pattern]) => ({ id, tr, en, pattern, theme: THEMES.find(t => t.key === themeKey) }));
  for (const [id,c] of Object.entries((typeof module==='object'&&module.exports?require('./domestic-cups.json'):globalThis.Next90Cups||{}))) {
    const labels = [c.tr,c.en,...c.aliases].map(n=>n.toLocaleLowerCase('tr-TR'));
    const pattern = {test:n=>labels.includes(String(n).trim().toLocaleLowerCase('tr-TR'))};
    const theme={key:id,logo:c.logo,re:pattern,tr:c.tr.toLocaleUpperCase('tr-TR'),en:c.en.toUpperCase(),
      bg:[c.dark,'#080e19'],accent:c.accent,accent2:'#fff',home:c.accent,away:'#edf3ff',streak:[c.accent,'#fff',c.accent]};
    THEMES.unshift(theme);
    competitions.push({id,tr:c.tr,en:c.en,theme,pattern,cup:true});
  }
  function competitionFor(league) {
    const name = String(league?.name || '').trim();
    return competitions.find(c => c.id === league?.id || c.pattern.test(name));
  }
  function competitionGroups(preds) {
    const groups = new Map();
    preds.forEach((prediction, index) => {
      const competition = competitionFor(prediction.match.league);
      if (!competition) return;
      if (!groups.has(competition.id)) groups.set(competition.id, { competition, indices: [] });
      groups.get(competition.id).indices.push(index);
    });
    return [...groups.values()];
  }

  /* Short reasons for the caption / page (TR/EN). */
  function reason(pr, lang) {
    const tr = lang !== 'en', i = pr.info, m = pr.match;
    const pc = p => (tr ? '%' : '') + Math.round(p * 100) + (tr ? '' : '%');
    const parts = [];
    parts.push((tr ? 'Gol beklentisi ' : 'Expected goals ') + i.lh.toFixed(1) + '–' + i.la.toFixed(1));
    parts.push((tr ? '1/X/2 ' : '1/X/2 ') + pc(i.p1) + ' / ' + pc(i.px) + ' / ' + pc(i.p2));
    const levels = i.cupStandings;
    if (levels?.home?.rank && levels?.away?.rank) {
      const place = r => {
        const league = r.tier === 1 ? 'Süper Lig' : (r.tier - 1) + '. Lig';
        const estimate = r.source === 'TFF-results' ? (tr ? 'yaklaşık ' : 'est. ') : '';
        return league + ' ' + estimate + (tr ? r.rank + '. sıra' : '#' + r.rank);
      };
      parts.push(place(levels.home) + ' / ' + place(levels.away));
    } else if (i.rankH && i.rankA) parts.push((tr ? 'Sıralama ' : 'Table ') + i.rankH + '. vs ' + i.rankA + '.');
    if (i.formH && i.formA) parts.push((tr ? 'Form ' : 'Form ') + (tr ? i.formH.replace(/W/g, 'G').replace(/D/g, 'B').replace(/L/g, 'M') : i.formH) + ' / ' + (tr ? i.formA.replace(/W/g, 'G').replace(/D/g, 'B').replace(/L/g, 'M') : i.formA));
    if (i.h2h.length) parts.push((tr ? 'Son maçlar arası ' : 'H2H ') + i.h2h.slice(0, 3).join(', '));
    /* V326: the sharpest iddaa facts (streaks, key scorers, absences, bogey side) */
    const keyFacts = (i.facts || []).filter(f => ['streak', 'scorer', 'absent', 'bogey'].includes(f.kind)).slice(0, 3);
    for (const f of keyFacts) parts.push(tr ? f.tr : f.en);
    return parts.join(' · ');
  }

  return { predict, timeline, predictionMomentum, singleStats, scoreAt, marketLambdas, theme, THEMES, competitions, competitionFor, competitionGroups, reason, hash };
});
