/* Effects for boards with several matches (more than one row). Every effect is separate and only runs when its name is
 * in spec.boardFx, so any of them can be kept or dropped on its own:
 *   led     the board opens as a coarse stadium LED screen and sharpens
 *   domino  the two badges of every row collide, one row after the other
 *   ball    one ball travels to the score that changes, then becomes the goal mark on that chart
 *   net     a small goal net catches the changing score
 *   city    skyline of every competition along the foot of the frame; its windows light up on a goal
 *   wave    after full time the rows rise and fall once, top to bottom
 *   photo   shutter, flash, and the finished board becomes a photograph
 * Nothing here changes the length of the film or a minute, a name or a score. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90BoardFx = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const W = 1080, H = 1920, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const sheetOf = (w, h) => { if (typeof document === 'undefined') return typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---------- Skylines. Local units: x from the middle of the building, y up from the ground (negative). ---------- */
  const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  const box = (c, x, y, w, h) => { c.beginPath(); c.rect(x, y, w, h); };
  const both = c => { c.fill(); c.stroke(); };
  const minaret = (c, x, h) => { box(c, x - 2.6, -h, 5.2, h); both(c); for (const k of [.56, .78]) { box(c, x - 4.6, -h * k, 9.2, 3); c.fill(); } poly(c, [[x - 3.6, -h], [x, -h - 21], [x + 3.6, -h]]); both(c); };
  const SIGHTS = {
    mosque: { w: 168, h: 142, draw(c) {
      minaret(c, -78, 104); minaret(c, 78, 104); minaret(c, -55, 118); minaret(c, 55, 118);
      box(c, -66, -34, 132, 34); both(c);
      for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 37, -34, 22, Math.PI, 0); both(c); }
      box(c, -31, -56, 62, 24); both(c); c.beginPath(); c.ellipse(0, -55, 31, 30, 0, Math.PI, 0); both(c); box(c, -.9, -98, 1.8, 14); c.fill();
    }, lights: [...Array(9)].map((_, i) => [-54 + i * 13.5, -20, 4, 9]).concat([...Array(6)].map((_, i) => [-23 + i * 9.2, -51, 3, 6]), [[-78, -61, 5, 3], [78, -61, 5, 3], [-55, -69, 5, 3], [55, -69, 5, 3]]) },
    galata: { w: 44, h: 128, draw(c) { box(c, -14, -84, 28, 84); both(c); box(c, -17, -92, 34, 10); both(c); poly(c, [[-16, -92], [0, -126], [16, -92]]); both(c); },
      lights: [[-8, -78, 4, 8], [0, -78, 4, 8], [8, -78, 4, 8], [-6, -56, 3, 6], [6, -40, 3, 6], [-13, -88, 3, 4], [-6, -88, 3, 4], [1, -88, 3, 4], [8, -88, 3, 4]] },
    bosphorus: { w: 250, h: 96, back: true, draw(c) {
      for (const s of [-1, 1]) { box(c, s * 62 - 7, -92, 4, 92); both(c); box(c, s * 62 + 3, -92, 4, 92); both(c); box(c, s * 62 - 7, -78, 14, 4); c.fill(); }
      box(c, -125, -31, 250, 5); both(c); c.lineWidth = 2;
      c.beginPath(); c.moveTo(-62, -91); c.quadraticCurveTo(0, -2, 62, -91); c.moveTo(-62, -91); c.lineTo(-125, -31); c.moveTo(62, -91); c.lineTo(125, -31); c.stroke();
      c.lineWidth = .8; for (let x = -50; x <= 50; x += 10) { const y = -91 + 89 * .5 * (1 - (x / 62) ** 2); c.beginPath(); c.moveTo(x, y); c.lineTo(x, -31); c.stroke(); }
    }, lights: [...Array(17)].map((_, i) => [-120 + i * 15, -33, 3, 3]).concat([[-62, -94, 4, 4], [62, -94, 4, 4]]) },
    bigben: { w: 34, h: 150, draw(c) { box(c, -11, -98, 22, 98); both(c); box(c, -13.5, -122, 27, 26); both(c); poly(c, [[-13, -122], [-7, -136], [7, -136], [13, -122]]); both(c); poly(c, [[-6, -136], [0, -156], [6, -136]]); both(c); },
      lights: [[0, -109, 17, 17, 1], [-6, -88, 2.4, 26], [0, -88, 2.4, 26], [6, -88, 2.4, 26], [-6, -52, 2.4, 26], [0, -52, 2.4, 26], [6, -52, 2.4, 26]] },
    eye: { w: 118, h: 122, draw(c) {
      c.save(); c.lineWidth = 4; c.beginPath(); c.arc(0, -64, 54, 0, TAU); c.stroke(); c.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(0, -64); c.lineTo(54 * Math.cos(a), -64 + 54 * Math.sin(a)); c.stroke(); }
      c.lineWidth = 4; c.beginPath(); c.moveTo(-24, 0); c.lineTo(0, -64); c.lineTo(24, 0); c.stroke(); c.restore(); c.beginPath(); c.arc(0, -64, 6, 0, TAU); c.fill();
    }, lights: [...Array(16)].map((_, i) => [57 * Math.cos(i * TAU / 16), -64 + 57 * Math.sin(i * TAU / 16), 6, 6, 1]) },
    towerbridge: { w: 158, h: 98, draw(c) {
      for (const s of [-1, 1]) { box(c, s * 34 - 11, -74, 22, 74); both(c); for (const d of [-9, 9]) { poly(c, [[s * 34 + d - 3, -74], [s * 34 + d, -88], [s * 34 + d + 3, -74]]); both(c); } poly(c, [[s * 34 - 8, -74], [s * 34, -98], [s * 34 + 8, -74]]); both(c); }
      box(c, -24, -66, 48, 5); both(c); box(c, -24, -56, 48, 4); both(c); box(c, -79, -24, 158, 6); both(c);
      c.lineWidth = 2.4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 45, -62); c.quadraticCurveTo(s * 60, -28, s * 79, -26); c.stroke(); }
    }, lights: [-34, 34].flatMap(x => [[x - 4, -64, 3, 8], [x + 4, -64, 3, 8], [x - 4, -46, 3, 8], [x + 4, -46, 3, 8]]).concat([...Array(11)].map((_, i) => [-72 + i * 14.4, -26, 3, 3])) },
    shard: { w: 54, h: 152, back: true, draw(c) { poly(c, [[-26, 0], [-4, -146], [-1, -138], [2, -152], [26, 0]]); both(c); },
      lights: [...Array(9)].flatMap((_, i) => [-1, 0, 1].map(k => [k * (6.4 - i * .52), -14 - i * 12.5, 2.4, 6])) },
    alcala: { w: 150, h: 76, draw(c) {
      c.beginPath(); c.rect(-75, -44, 150, 44); for (const [x, w, h] of [[0, 20, 34], [-29, 17, 31], [29, 17, 31], [-57, 13, 24], [57, 13, 24]]) { c.moveTo(x - w / 2, 0); c.lineTo(x - w / 2, -h + w / 2); c.arc(x, -h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, 0); c.closePath(); } c.fill('evenodd'); c.stroke();
      box(c, -77, -49, 154, 6); both(c); box(c, -23, -62, 46, 14); both(c); poly(c, [[-25, -62], [0, -76], [25, -62]]); both(c); for (const x of [-66, -44, 44, 66]) { box(c, x - 2, -56, 4, 8); c.fill(); }
    }, lights: [[0, -3, 18, 5], [-29, -3, 15, 5], [29, -3, 15, 5], [-57, -3, 11, 5], [57, -3, 11, 5], [-14, -55, 3, 6], [-5, -55, 3, 6], [5, -55, 3, 6], [14, -55, 3, 6]] },
    metropolis: { w: 74, h: 134, draw(c) { box(c, -34, -70, 68, 70); both(c); box(c, -18, -90, 36, 22); both(c); c.beginPath(); c.ellipse(0, -89, 17, 23, 0, Math.PI, 0); both(c); box(c, -3, -119, 6, 8); both(c); poly(c, [[-9, -124], [0, -119], [9, -124], [3, -128], [0, -134], [-3, -128]]); both(c); },
      lights: [...Array(5)].flatMap((_, i) => [0, 1, 2].map(k => [-24 + i * 12, -58 + k * 19, 4, 9])).concat([[-9, -80, 4, 9], [0, -80, 4, 9], [9, -80, 4, 9]]) },
    kio: { w: 116, h: 104, back: true, draw(c) { for (const s of [-1, 1]) { poly(c, [[s * 54, 0], [s * 26, 0], [s * 8, -104], [s * 36, -104]]); both(c); } },
      lights: [-1, 1].flatMap(s => [...Array(8)].flatMap((_, i) => [0, 1, 2].map(k => [s * (47 - k * 7 - i * 2.1), -10 - i * 12, 3, 5]))) },
    torres: { w: 96, h: 146, back: true, draw(c) { [[-38, 132], [-13, 146], [13, 126], [38, 140]].forEach(([x, h]) => { box(c, x - 9, -h, 18, h); both(c); }); },
      lights: [-38, -13, 13, 38].flatMap((x, n) => [...Array(9)].flatMap((_, i) => [-4, 4].filter((_, k) => rnd(n * 40 + i * 3 + k) > .25).map(k => [x + k, -118 + i * 12.5, 3, 5]))) }
  };
  // Behind first; x in parts of the half width of the competition's section.
  const CITIES = {
    istanbul: [['bosphorus', -.34], ['mosque', .4], ['galata', -.4]],
    london: [['shard', .1], ['eye', -.56], ['towerbridge', .53], ['bigben', -.1]],
    madrid: [['torres', -.52], ['kio', .56], ['alcala', -.36], ['metropolis', .34]]
  };
  const CITY_OF = { 'tr.1': 'istanbul', 'en.1': 'london', 'es.1': 'madrid' };
  const GROUND = 1866, SKY = 1690;

  function create(names, env) {
    const on = new Set(names), { n, tGame, tFT, rowOf, orderOf, count, gap } = env;
    const goals = env.goals.map(g => ({ ...g })).sort((a, b) => a.t - b.t);

    /* ----- domino ----- */
    const HIT = i => .17 + orderOf(i) * Math.min(.1, .56 / Math.max(1, n - 1)), HOME = .36;
    const dominoes = on.has('domino'), dominoEnd = dominoes ? HIT(env.lastRow) + .16 + HOME : 0;
    // How much of the row's text and chart is visible.
    const open = (i, t) => dominoes ? .0 + ease((t - HIT(i) - .16) / .3) : 1;
    const crestsAway = (i, t) => dominoes && t < HIT(i) + .13 + HOME;
    function domino(ctx, t) {
      if (!dominoes || t > dominoEnd + .4) return;
      for (let i = 0; i < n; i++) {
        const g = rowOf(i); if (!g) continue;
        const hit = HIT(i), R = Math.min(g.h * .4, 74), mid = 540, cy = g.y + g.h / 2, age = t - hit;
        if (age > 0 && age < .5) {
          const k = age / .5;
          ctx.save(); ctx.beginPath(); ctx.rect(40, g.y, 1000, g.h); ctx.clip();
          const glow = ctx.createRadialGradient(mid, cy, 0, mid, cy, 420); glow.addColorStop(0, 'rgba(255,248,226,' + .75 * (1 - k) ** 2 + ')'); glow.addColorStop(1, 'rgba(255,248,226,0)');
          ctx.fillStyle = glow; ctx.fillRect(40, g.y, 1000, g.h); ctx.restore();
          ctx.save(); ctx.translate(mid, cy); ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(255,240,205,' + .8 * (1 - k) + ')'; ctx.lineWidth = 5 * (1 - k); ctx.beginPath(); ctx.ellipse(0, 0, 30 + 250 * ease(k), 16 + g.h * .55 * ease(k), 0, 0, TAU); ctx.stroke();
          for (let s = 0; s < 30; s++) {
            const a = (s + rnd(s + i * 31)) / 30 * TAU, v = 90 + 250 * rnd(s * 3 + i), d = v * ease(k), x = Math.cos(a) * d * 1.35, y = Math.sin(a) * d * .5 + 70 * k * k;
            ctx.strokeStyle = s % 3 ? 'rgba(255,214,120,' + (1 - k) + ')' : 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 3.4 * (1 - k * .6);
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 24 * (1 - k), y + Math.sin(a) * 9 * (1 - k)); ctx.stroke();
          }
          ctx.restore();
        }
        if (!crestsAway(i, t)) continue;
        for (const side of [0, 1]) {
          const dir = side ? 1 : -1, slot = g.crest[side], touch = mid + dir * R * .92;
          let x, y = cy, r = R;
          if (age < 0) { const k = Math.pow(clamp(t / hit, 0, 1), 2.3); x = mix(mid + dir * 392, touch, k); }
          else {
            const out = touch + dir * 46 * Math.sin(Math.PI * .5 * clamp(age / .13, 0, 1)), k = smooth((age - .13) / HOME);
            x = mix(out, slot.x, k); y = mix(cy, slot.y, k) - (side ? 0 : 0); r = mix(R, slot.r, k);
          }
          if (age < 0 && t > hit * .35) for (let q = 3; q > 0; q--) { ctx.save(); ctx.globalAlpha = .1 * (4 - q) * clamp(t / hit, 0, 1); env.crest(ctx, i, side, x + dir * q * 24 * clamp(t / hit, 0, 1), y, r); ctx.restore(); }
          env.crest(ctx, i, side, x, y, r);
        }
      }
    }

    /* ----- one ball ----- */
    const FLIGHT = .62, LAND = on.has('ball') ? .44 : 0;
    const flights = [];
    if (on.has('ball')) goals.forEach((g, k) => {
      const prev = flights[k - 1], twin = prev && g.t - prev.t < .3;
      flights.push({ ...g, from: twin ? prev.from : k ? goals[k - 1] : null, start: twin ? Math.min(prev.start, g.t - .3) : Math.max(tGame, g.t - FLIGHT, Math.min(g.t - .26, k ? goals[k - 1].t + LAND : 0)) });
    });
    function comet(ctx, at, u, r, t) {
      for (let q = 9; q > 0; q--) { const v = u - q * .035; if (v < 0) continue; const p = at(v); ctx.globalAlpha = .34 * (1 - q / 10); ctx.fillStyle = q % 2 ? '#ffffff' : '#ffe6a4'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - q * .075), 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1; const p = at(u);
      ctx.save(); ctx.shadowColor = 'rgba(255,240,200,.9)'; ctx.shadowBlur = 26; ctx.fillStyle = 'rgba(255,245,215,.9)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .9, 0, TAU); ctx.fill(); ctx.restore();
      env.ball(ctx, p.x, p.y, p.r, t * 2.4);
    }
    function ball(ctx, t) {
      if (!flights.length || t >= env.end) return;
      const first = flights[0];
      ctx.save();
      if (t < first.start) { const c = env.clock(t); ctx.globalAlpha = ease((t - .3) / .5); env.ball(ctx, c.x, c.y, 15, c.x / 95); ctx.restore(); return; }
      for (const f of flights) {
        const tile = f.tile(), mark = f.mark();
        if (t >= f.start && t < f.t) {
          const o = f.from ? f.from.mark() : { ...env.clock(f.start), r: 15 }, far = Math.hypot(tile.x - o.x, tile.y - o.y), lift = 90 + far * .22;
          const cx = (o.x + tile.x) / 2 + (o.x < tile.x ? 60 : -60), cy = Math.min(o.y, tile.y) - lift;
          comet(ctx, v => ({ x: (1 - v) ** 2 * o.x + 2 * v * (1 - v) * cx + v * v * tile.x, y: (1 - v) ** 2 * o.y + 2 * v * (1 - v) * cy + v * v * tile.y, r: mix(o.r, tile.h * .44, v) * (1 + 1.05 * Math.sin(Math.PI * Math.min(1, v * 1.04))) }), Math.pow((t - f.start) / (f.t - f.start), 1.25), 0, t);
        } else if (t >= f.t && t < f.t + LAND) {
          const u = (t - f.t) / LAND, k = smooth(u);
          const x = mix(tile.x, mark.x, k), y = mix(tile.y, mark.y, k) - 74 * Math.sin(Math.PI * u);
          ctx.strokeStyle = 'rgba(255,255,255,' + .9 * (1 - u) + ')'; ctx.lineWidth = 6 * (1 - u); ctx.beginPath(); ctx.arc(tile.x, tile.y, tile.h * (.5 + 1.1 * ease(u)), 0, TAU); ctx.stroke();
          for (let s = 0; s < 14; s++) { const a = s / 14 * TAU + rnd(s), d = tile.h * (.6 + 1.5 * ease(u) * (.5 + rnd(s * 7))); ctx.fillStyle = 'rgba(255,226,150,' + (1 - u) + ')'; ctx.beginPath(); ctx.arc(tile.x + Math.cos(a) * d, tile.y + Math.sin(a) * d, 3.6 * (1 - u) + .6, 0, TAU); ctx.fill(); }
          env.ball(ctx, x, y, mix(tile.h * .44, mark.r, k), t * 2.4);
        }
      }
      // Where the ball rests now.
      const last = flights.filter(f => t >= f.t + LAND).at(-1), next = flights.find(f => t < f.t);
      if (last && t < tFT && !(next && t >= next.start)) { const m = last.mark(), b = (t - last.t - LAND) % 1.1 / 1.1; ctx.strokeStyle = 'rgba(255,236,180,' + .75 * (1 - b) + ')'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * (1.2 + 1.1 * b), 0, TAU); ctx.stroke(); }
      ctx.restore();
    }

    /* ----- net behind the score ----- */
    const NET = 1.45, spring = a => a < .08 ? Math.sin(Math.PI / 2 * a / .08) : Math.exp(-3.6 * (a - .08)) * Math.cos(15 * (a - .08));
    const netAge = (i, t, side) => { let best = 99; if (on.has('net')) for (const g of goals) if (g.row === i && (side == null || g.side === side) && t >= g.t) best = Math.min(best, t - g.t); return best; };
    function net(ctx, t, i, g) {
      const a = netAge(i, t); if (a > NET || !g) return;
      const hit = goals.filter(q => q.row === i && t >= q.t).at(-1).side, tile = g.tile[hit], show = ease(a / .1) * (1 - ease((a - NET + .4) / .4));
      const x0 = tile.x - tile.w / 2 - 9, x1 = tile.x + 206, y0 = g.y + 9, y1 = g.y + g.h - 3, pull = spring(a), cols = 17, rows = Math.max(7, Math.round((y1 - y0) / 16));
      const at = (c, r) => {
        let x = mix(x0 + 4, x1 - 6, c / cols), y = mix(y0 + 6, y1, r / rows); const dx = tile.x - x, dy = tile.y - y, near = Math.exp(-(dx * dx / 9800 + dy * dy / 3600));
        return [x + dx * near * .62 * pull, y + dy * near * .5 * pull + near * 9 * pull];
      };
      ctx.save(); ctx.globalAlpha *= show; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const pocket = ctx.createRadialGradient(tile.x, tile.y, 10, tile.x, tile.y, 150); pocket.addColorStop(0, 'rgba(2,8,16,' + .6 * Math.max(0, pull) + ')'); pocket.addColorStop(1, 'rgba(2,8,16,0)'); ctx.fillStyle = pocket; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = 'rgba(236,246,255,.62)'; ctx.lineWidth = 1.7;
      for (let c = 0; c <= cols; c++) { ctx.beginPath(); for (let r = 0; r <= rows; r += .5) { const [x, y] = at(c, r); r ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      for (let r = 0; r <= rows; r++) { ctx.beginPath(); for (let c = 0; c <= cols; c += .5) { const [x, y] = at(c, r); c ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      const sway = 2.4 * pull; ctx.strokeStyle = '#0a1622'; ctx.lineWidth = 11; const frame = () => { ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0 + sway, y0); ctx.lineTo(x1 + sway, y0); ctx.lineTo(x1, y1); ctx.stroke(); }; frame(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; frame();
      ctx.restore();
    }
    // The score itself is the ball: thrown into the net, sent back, at rest.
    const punch = (i, side, t) => { const a = netAge(i, t, side); return a > 1.2 ? 1 : 1 - .3 * spring(a); };

    /* ----- wave ----- */
    const WAVE = tFT + .75, STEP = Math.min(.085, .7 / Math.max(1, count - 1)), WIDE = .52, RISE = Math.min(22, gap * WIDE / (Math.PI * STEP));
    const lift = (order, t) => { if (!on.has('wave')) return 0; const u = (t - WAVE - order * STEP) / WIDE; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2 * (order ? 1 : .55); };

    /* ----- skylines ----- */
    let town = null;
    function build(scale) {
      const h = GROUND - SKY + 20, make = () => { const s = sheetOf(Math.ceil(W * scale), Math.ceil(h * scale)); if (!s) return null; const c = s.getContext('2d'); c.scale(scale, scale); c.translate(0, h); return [s, c]; };
      const dark = make(), lit = make(); if (!dark || !lit) return null;
      const list = env.leagues.map(l => ({ ...l, city: CITIES[CITY_OF[l.id]] || [] })), w = W / list.length, d = dark[1], l = lit[1];
      l.shadowColor = 'rgba(255,200,100,.95)'; l.shadowBlur = 7 * scale;
      const lamp = (x, y, a, b, round) => { l.fillStyle = '#ffdf97'; l.beginPath(); if (round) l.arc(x, y, a / 2, 0, TAU); else l.rect(x - a / 2, y - b / 2, a, b); l.fill(); };
      list.forEach((q, k) => {
        const mid = (k + .5) * w;
        // Ordinary houses fill the gaps, lower towards the borders of the section.
        for (const layer of [0, 1]) for (let x = k * w - 4, s = k * 97 + layer * 41; x < (k + 1) * w; s++) {
          const bw = 17 + 23 * rnd(s), bh = (layer ? 20 : 38) + (layer ? 26 : 48) * rnd(s + .37); d.fillStyle = layer ? '#0e2835' : '#17404f'; d.strokeStyle = 'rgba(140,205,220,.16)'; d.lineWidth = 1;
          box(d, x, -bh, bw, bh); both(d);
          for (let yy = -bh + 8; yy < -8; yy += 11) for (let xx = x + 6; xx < x + bw - 4; xx += 8) if (rnd(xx * 3.1 + yy * 1.7 + s) > .52) lamp(xx, yy, 2.8, 4.6);
          x += bw + 2 * rnd(s + .7);
        }
        for (const back of [true, false]) for (const [name, at] of q.city) {
          const s = SIGHTS[name]; if (Boolean(s.back) !== back) continue; const z = Math.min(1.12, w / 330);
          for (const c of [d, l]) { c.save(); c.translate(mid + at * w / 2, 0); c.scale(z, z); }
          d.fillStyle = back ? '#1c4a5b' : '#07151e'; d.strokeStyle = back ? 'rgba(160,220,232,.3)' : 'rgba(170,228,240,.62)'; d.lineWidth = 1.5; d.lineJoin = 'round'; s.draw(d);
          l.save(); l.globalCompositeOperation = 'destination-out'; if (!back) { l.shadowBlur = 0; l.fillStyle = '#000'; l.strokeStyle = 'transparent'; l.lineWidth = 0; s.draw(l); } l.restore();
          s.lights.forEach(v => lamp(...v)); for (const c of [d, l]) c.restore();
        }
      });
      // The lit copy, cut per competition, so only the city of the goal wakes up.
      return { dark: dark[0], lit: lit[0], h, w, list, scale };
    }
    function city(ctx, t) {
      if (!on.has('city')) return;
      const scale = Math.min(2, ctx.canvas.width / W); if (!town || town.scale !== scale) town = build(scale); if (!town) return;
      const { dark, lit, h, w, list } = town, top = GROUND - h;
      const sky = ctx.createLinearGradient(0, SKY - 70, 0, GROUND); sky.addColorStop(0, 'rgba(58,140,160,0)'); sky.addColorStop(1, 'rgba(70,160,180,.5)'); ctx.fillStyle = sky; ctx.fillRect(0, SKY - 70, W, GROUND - SKY + 70);
      const joy = list.map(q => Math.max(0, ...goals.filter(g => q.rows.includes(g.row) && t >= g.t).map(g => { const a = t - g.t; return a < .9 ? Math.min(1, a / .08) : Math.max(0, 1 - (a - .9) / .9); })));
      list.forEach((q, k) => { if (joy[k] <= 0) return; const x = (k + .5) * w, g = ctx.createRadialGradient(x, GROUND - 20, 0, x, GROUND - 20, w * .62); g.addColorStop(0, env.hexA(q.accent, .85 * joy[k])); g.addColorStop(1, env.hexA(q.accent, 0)); ctx.fillStyle = g; ctx.fillRect(x - w * .62, SKY - 90, w * 1.24, GROUND - SKY + 90); });
      const paint = () => {
        ctx.drawImage(dark, 0, top, W, h);
        list.forEach((q, k) => { ctx.save(); ctx.globalAlpha *= .3 + .7 * joy[k] + .05 * Math.sin(t * 1.7 + k * 2); ctx.drawImage(lit, k * w * scale, 0, w * scale, lit.height, k * w, top, w, h); ctx.restore(); });
      };
      paint();
      // Still water under the quay.
      ctx.fillStyle = '#081a24'; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.save(); ctx.beginPath(); ctx.rect(0, GROUND, W, H - GROUND); ctx.clip(); ctx.translate(0, GROUND * 1.42); ctx.scale(1, -.42); ctx.globalAlpha = .42; paint(); ctx.restore();
      ctx.fillStyle = 'rgba(190,235,245,.5)'; ctx.fillRect(0, GROUND - 1, W, 2);
      const fade = ctx.createLinearGradient(0, GROUND, 0, H); fade.addColorStop(0, 'rgba(5,14,20,0)'); fade.addColorStop(1, 'rgba(5,14,20,.95)'); ctx.fillStyle = fade; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = 'rgba(200,240,250,.16)'; for (let s = 0; s < 26; s++) { const x = (rnd(s) * W + t * (6 + 9 * rnd(s + 5))) % W; ctx.fillRect(x, GROUND + 7 + 44 * rnd(s + 9), 20 + 46 * rnd(s + 3), 1.6); }
    }

    /* ----- whole-frame effects; ctx is in canvas pixels here ----- */
    let copy = null, tiny = null;
    const grab = ctx => { const { width, height } = ctx.canvas; if (!copy || copy.width !== width || copy.height !== height) copy = sheetOf(width, height); if (!copy) return null; const c = copy.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.drawImage(ctx.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; return copy; };
    const STEPS = [[0, 34], [.17, 24], [.31, 16], [.43, 10]], LED = .56, masks = new Map();
    function mask(size, px) {
      const key = size + '/' + px; if (masks.has(key)) return masks.get(key);
      const s = sheetOf(px, px), c = s.getContext('2d'), g = c.createRadialGradient(px / 2, px / 2, px * .3, px / 2, px / 2, px * .47); g.addColorStop(0, 'rgba(2,5,9,0)'); g.addColorStop(1, 'rgba(2,5,9,1)'); c.fillStyle = g; c.fillRect(0, 0, px, px); masks.set(key, s); return s;
    }
    function led(ctx, t) {
      if (!on.has('led') || t >= LED) return;
      const src = grab(ctx); if (!src) return;
      const size = STEPS.filter(([a]) => t >= a).at(-1)[1], { width, height } = ctx.canvas, px = Math.round(size * width / W), cols = Math.ceil(width / px), rows = Math.ceil(height / px);
      if (!tiny) tiny = sheetOf(8, 8); if (tiny.width !== cols || tiny.height !== rows) { tiny.width = cols; tiny.height = rows; }
      const c = tiny.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'copy'; c.drawImage(src, 0, 0, cols * px, rows * px, 0, 0, cols, rows);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .85; c.drawImage(tiny, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      const out = 1 - ease((t - LED + .13) / .13);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = out; ctx.imageSmoothingEnabled = false; ctx.drawImage(tiny, 0, 0, cols * px, rows * px);
      ctx.fillStyle = ctx.createPattern(mask(size, px), 'repeat'); ctx.fillRect(0, 0, width, height);
      const y = (t / LED) * height * 1.15, scan = ctx.createLinearGradient(0, y - 200 * width / W, 0, y); scan.addColorStop(0, 'rgba(190,240,255,0)'); scan.addColorStop(1, 'rgba(190,240,255,.3)'); ctx.fillStyle = scan; ctx.fillRect(0, y - 200 * width / W, width, 200 * width / W);
      ctx.restore();
    }
    const SHOT = tFT + 1.3;
    function photo(ctx, t) {
      if (!on.has('photo') || t < SHOT) return;
      const src = grab(ctx); if (!src) return;
      const a = t - SHOT, k = ease(a / .42), z = ctx.canvas.width / W, y0 = 112, h = 1530, pad = 26, foot = 96, flash = a < .05 ? 1 : Math.exp(-(a - .05) / .1);
      ctx.save(); ctx.setTransform(z, 0, 0, z, 0, 0); env.backdrop(ctx, t); ctx.fillStyle = 'rgba(3,9,14,' + .34 * k + ')'; ctx.fillRect(0, 0, W, H);
      const s = mix(1, .84, k), cx = 540, cy = mix(y0 + h / 2, 852, k);
      ctx.translate(cx, cy); ctx.rotate(-.042 * k); ctx.scale(s, s);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 60 * z; ctx.shadowOffsetY = 26 * z; ctx.fillStyle = '#f5f2ea'; ctx.fillRect(-W / 2 - pad * k, -h / 2 - pad * k, W + 2 * pad * k, h + (pad + foot) * k); ctx.restore();
      ctx.drawImage(src, 0, y0 * z, src.width, h * z, -W / 2, -h / 2, W, h);
      const shine = ctx.createLinearGradient(-W / 2, -h / 2, W / 2, h / 2), m = clamp(a / .9, 0, 1); shine.addColorStop(clamp(m - .16, 0, 1), 'rgba(255,255,255,0)'); shine.addColorStop(m, 'rgba(255,255,255,' + .2 * (1 - m) + ')'); shine.addColorStop(clamp(m + .16, 0, 1), 'rgba(255,255,255,0)'); ctx.fillStyle = shine; ctx.fillRect(-W / 2, -h / 2, W, h);
      ctx.globalAlpha = k; ctx.fillStyle = '#18222b'; ctx.textBaseline = 'middle'; ctx.font = env.font(46); ctx.textAlign = 'left'; ctx.fillText(env.caption, -W / 2 + 14, h / 2 + foot / 2 + 2); ctx.textAlign = 'right'; ctx.fillText('next90sim', W / 2 - 14, h / 2 + foot / 2 + 2);
      ctx.restore();
      if (flash > .01) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,255,255,' + flash + ')'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
    }
    const cues = [];
    if (dominoes) for (let i = 0; i < n; i++) cues.push({ t: HIT(i), kind: 'clack', step: orderOf(i) });
    if (on.has('photo')) cues.push({ t: SHOT, kind: 'shutter' });
    return { on, open, crestsAway, domino, ball, land: LAND, net, punch, lift, rise: RISE, city, led, photo, cues, landAt: g => g };
  }
  return { create };
});
