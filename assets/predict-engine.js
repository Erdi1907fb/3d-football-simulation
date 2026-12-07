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
  function predict(match, ev) {
    const mk = marketLambdas(ev);
    const md = match.stats ? C.matchModel(match) : null;
    let lh, la, source;
    if (mk && md) { lh = 0.65 * mk.lh + 0.35 * md.lh; la = 0.65 * mk.la + 0.35 * md.la; source = 'blend'; }
    else if (mk) { lh = mk.lh; la = mk.la; source = 'market'; }
    else if (md) { lh = md.lh; la = md.la; source = 'model'; }
    else { lh = 1.35; la = 1.1; source = 'default'; }
    /* Head-to-head nudges (small): the side that has dominated the fixture gets a little more. */
    const h2h = (match.stats && match.stats.h2h) || [];
    if (h2h.length >= 3) {
      const d = h2h.slice(0, 5).reduce((v, x) => v + clamp(x.hs - x.as, -3, 3), 0) / Math.min(5, h2h.length);
      lh *= 1 + clamp(d, -2, 2) * 0.03; la *= 1 - clamp(d, -2, 2) * 0.03;
    }
    lh = clamp(lh, 0.2, 3.8); la = clamp(la, 0.15, 3.5);
    const grid = C.poissonGrid(lh, la);
    const p1 = C.gridP(grid, (h, a) => h > a), px = C.gridP(grid, (h, a) => h === a), p2 = C.gridP(grid, (h, a) => h < a);
    const top = Math.max(p1, p2);
    const result = px >= top - 0.03 ? '0' : p1 >= p2 ? '1' : '2';
    /* The three likeliest scores of that result (weighted toward the expected total), one chosen per match with its
     * own seed so a slate does not read 2-1, 2-1, 2-1. */
    const E = lh + la, cands = [];
    for (let h = 0; h <= 6; h++) for (let a = 0; a <= 6; a++) {
      const r = h > a ? '1' : h < a ? '2' : '0';
      if (r === result) cands.push({ h, a, p: grid[h][a], w: grid[h][a] * Math.exp(-0.3 * Math.abs(h + a - E)) });
    }
    cands.sort((x, y) => y.w - x.w);
    const pool = cands.slice(0, 3), tot = pool.reduce((v, c) => v + c.w * c.w, 0);
    let u = rng(hash('score|' + match.id + '|' + match.home))() * tot, best = pool[0];
    for (const c of pool) { u -= c.w * c.w; if (u <= 0) { best = c; break; } }
    const st = match.stats || {};
    const info = {
      lh: Math.round(lh * 100) / 100, la: Math.round(la * 100) / 100, p1, px, p2, source,
      over25: C.gridP(grid, (h, a) => h + a > 2.5), btts: C.gridP(grid, (h, a) => h > 0 && a > 0),
      formH: formOf(st.home && st.home.recent), formA: formOf(st.away && st.away.recent),
      rankH: st.home && st.home.table ? st.home.table.rank : null, rankA: st.away && st.away.table ? st.away.table.rank : null,
      ptsH: st.home && st.home.table ? st.home.table.pt : null, ptsA: st.away && st.away.table ? st.away.table.pt : null,
      h2h: h2h.slice(0, 5).map(x => x.hs + '-' + x.as),
    };
    const story = timeline(match, best.h, best.a, lh, la);
    return { match, score: [best.h, best.a], scoreP: best.p, result, info, story };
  }

  /* Goal minutes and the pressure curve. momentum[m] in [-1, 1] for minute m = 0..90 (+ home pressing). */
  function timeline(match, gh, ga, lh, la) {
    const r = rng(hash(String(match.id) + '|' + match.home + '|' + match.away));
    const minutes = [];
    const pickMinute = () => {
      for (let k = 0; k < 40; k++) {
        const u = r(), m = Math.round(2 + 88 * Math.pow(u, 0.85)); // slightly more goals late
        if (m === 45 || m === 46) continue;
        if (minutes.every(x => Math.abs(x - m) >= 4)) { minutes.push(m); return m; }
      }
      const m = 3 + Math.floor(r() * 86); minutes.push(m); return m;
    };
    const goals = [];
    for (let i = 0; i < gh; i++) goals.push({ min: pickMinute(), side: 0 });
    for (let i = 0; i < ga; i++) goals.push({ min: pickMinute(), side: 1 });
    goals.sort((x, y) => x.min - y.min);
    /* Scorer order: the predicted winner usually leads; make sure a draw is not a 'leader scores all late' story. */
    const base = clamp((lh - la) / (lh + la) * 0.75, -0.55, 0.55);
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28], fq = [0.11 + r() * 0.05, 0.27 + r() * 0.08, 0.6 + r() * 0.2];
    const raw = [];
    for (let m = 0; m <= 90; m++) {
      let v = base + 0.32 * Math.sin(m * fq[0] + ph[0]) + 0.22 * Math.sin(m * fq[1] + ph[1]) + 0.16 * Math.sin(m * fq[2] + ph[2]) + (r() - 0.5) * 0.5;
      for (const g of goals) {
        const s = g.side === 0 ? 1 : -1, d = g.min - m;
        if (d >= 0 && d <= 6) v += s * 0.95 * Math.exp(-((d - 1) ** 2) / 5);
        if (d < 0 && d >= -9) v -= s * 0.4 * Math.exp(-((d + 4) ** 2) / 10);
      }
      raw.push(v);
    }
    /* Spiky like a pressure chart: soft-clip, then sharpen the peaks. */
    const momentum = raw.map((v, m) => {
      const c = Math.tanh(v * 1.1);
      const k = Math.sign(c) * Math.pow(Math.abs(c), 1.35);
      return m === 0 || m === 45 ? k * 0.3 : k;
    });
    return { goals, momentum };
  }

  /* Score at a match minute (goals up to and including that minute). */
  function scoreAt(story, minute) { const s = [0, 0]; for (const g of story.goals) if (g.min <= minute) s[g.side]++; return s; }

  /* Visual theme from the competition name (original designs in each competition's colours). */
  const THEMES = [
    { re: /^UEFA Şampiyonlar Ligi|^UEFA Champions League/i, key: 'ucl', logo: 'assets/competitions/ucl.png', tr: 'ŞAMPİYONLAR LİGİ', en: 'CHAMPIONS LEAGUE', bg: ['#0b1d6e', '#040a33'], accent: '#3fd0ff', accent2: '#ffffff', home: '#43d3ff', away: '#8f7bff', streak: ['#3fd0ff', '#d34dff', '#ffffff'] },
    { re: /^UEFA Avrupa Ligi|^UEFA Europa League/i, key: 'uel', logo: 'assets/competitions/uel.png', tr: 'AVRUPA LİGİ', en: 'EUROPA LEAGUE', bg: ['#2b1300', '#0b0602'], accent: '#ff7a00', accent2: '#ffffff', home: '#ff8a1f', away: '#ffd29a', streak: ['#ff7a00', '#ffb056', '#ffffff'] },
    { re: /^UEFA Konferans Ligi|^UEFA Conference League/i, key: 'uecl', logo: 'assets/competitions/uecl.png', tr: 'KONFERANS LİGİ', en: 'CONFERENCE LEAGUE', bg: ['#032816', '#010d07'], accent: '#19e27a', accent2: '#ffffff', home: '#19e27a', away: '#9dffcb', streak: ['#19e27a', '#0fb4a2', '#ffffff'] },
    { re: /^Türkiye Süper Lig$/i, key: 'tsl', logo: 'assets/competitions/tr.1.png', tr: 'SÜPER LİG', en: 'SÜPER LIG', bg: ['#3a050c', '#0d0a14'], accent: '#ff2b3a', accent2: '#ffffff', home: '#ff4652', away: '#f3f3f3', streak: ['#ff2b3a', '#ffffff', '#ff8a92'] },
    { re: /^Türkiye 1\. Lig$/i, key: 'tr1', tr: '1. LİG', en: 'TFF 1. LIG', bg: ['#0c2b4e', '#06121f'], accent: '#ffb400', accent2: '#ffffff', home: '#ffb400', away: '#8fd0ff', streak: ['#ffb400', '#ffffff', '#8fd0ff'] },
    { re: /^İngiltere Premier Lig$/i, key: 'epl', logo: 'assets/competitions/en.1.png', tr: 'PREMIER LİG', en: 'PREMIER LEAGUE', bg: ['#3d0042', '#14001a'], accent: '#00ff85', accent2: '#04f5ff', home: '#00ff85', away: '#04f5ff', streak: ['#00ff85', '#04f5ff', '#e90052'] },
    { re: /^İspanya La Liga$/i, key: 'liga', logo: 'assets/competitions/es.1.png', tr: 'LA LİGA', en: 'LALIGA', bg: ['#262626', '#0b0b0b'], accent: '#ff4b44', accent2: '#ffffff', home: '#ff4b44', away: '#ffd23f', streak: ['#ff4b44', '#ffd23f', '#ffffff'] },
    { re: /^İtalya Serie A$/i, key: 'seriea', logo: 'assets/competitions/it.1.png', tr: 'SERIE A', en: 'SERIE A', bg: ['#04224a', '#020b1a'], accent: '#2fb8ff', accent2: '#ffffff', home: '#2fb8ff', away: '#9be15d', streak: ['#2fb8ff', '#9be15d', '#ffffff'] },
    { re: /^Almanya Bundesliga$/i, key: 'bl', logo: 'assets/competitions/de.1.png', tr: 'BUNDESLİGA', en: 'BUNDESLIGA', bg: ['#2a0306', '#0b0b0b'], accent: '#ff2b2b', accent2: '#ffffff', home: '#ff3b3b', away: '#f0f0f0', streak: ['#ff2b2b', '#ffffff', '#ff9a9a'] },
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

  /* Short reasons for the caption / page (TR/EN). */
  function reason(pr, lang) {
    const tr = lang !== 'en', i = pr.info, m = pr.match;
    const pc = p => (tr ? '%' : '') + Math.round(p * 100) + (tr ? '' : '%');
    const parts = [];
    parts.push((tr ? 'Gol beklentisi ' : 'Expected goals ') + i.lh.toFixed(1) + '–' + i.la.toFixed(1));
    parts.push((tr ? '1/X/2 ' : '1/X/2 ') + pc(i.p1) + ' / ' + pc(i.px) + ' / ' + pc(i.p2));
    if (i.rankH && i.rankA) parts.push((tr ? 'Sıralama ' : 'Table ') + i.rankH + '. vs ' + i.rankA + '.');
    if (i.formH && i.formA) parts.push((tr ? 'Form ' : 'Form ') + (tr ? i.formH.replace(/W/g, 'G').replace(/D/g, 'B').replace(/L/g, 'M') : i.formH) + ' / ' + (tr ? i.formA.replace(/W/g, 'G').replace(/D/g, 'B').replace(/L/g, 'M') : i.formA));
    if (i.h2h.length) parts.push((tr ? 'Son maçlar arası ' : 'H2H ') + i.h2h.slice(0, 3).join(', '));
    return parts.join(' · ');
  }

  return { predict, timeline, scoreAt, marketLambdas, theme, THEMES, reason, hash };
});
