/* Effects for boards with several matches (more than one row):
 *   opening   the two badges of every row collide, one row after the other
 *   goal      a small net catches the changing score and springs back
 *   break     after the half-time and the full-time whistle the rows rise and fall once, top to bottom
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
  function create(env) {
    const { rows, rowOf, orderOf, count, gap } = env;
    const goals = env.goals.map(g => ({ ...g })).sort((a, b) => a.t - b.t);

    /* ----- domino ----- */
    const HIT = i => .17 + orderOf(i) * Math.min(.1, .56 / Math.max(1, rows.length - 1)), HOME = .36;
    const dominoEnd = Math.max(...rows.map(HIT)) + .16 + HOME;
    // How much of the row's text and chart is visible.
    const open = (i, t) => ease((t - HIT(i) - .16) / .3);
    const crestsAway = (i, t) => t < HIT(i) + .13 + HOME;
    function domino(ctx, t) {
      if (t > dominoEnd + .4) return;
      for (const i of rows) {
        const g = rowOf(i);
        const hit = HIT(i), tall = g.h > 288, R = Math.min(g.h * .4, tall ? 92 : 74), mid = 540, cy = g.cy ?? g.y + g.h / 2, age = t - hit, reach = Math.min(g.h, 210);
        if (age > 0 && age < .5) {
          const k = age / .5;
          ctx.save(); ctx.beginPath(); ctx.rect(40, g.y, 1000, g.h); ctx.clip();
          const glow = ctx.createRadialGradient(mid, cy, 0, mid, cy, 420); glow.addColorStop(0, 'rgba(255,248,226,' + .75 * (1 - k) ** 2 + ')'); glow.addColorStop(1, 'rgba(255,248,226,0)');
          ctx.fillStyle = glow; ctx.fillRect(40, g.y, 1000, g.h); ctx.restore();
          ctx.save(); ctx.translate(mid, cy); ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(255,240,205,' + .8 * (1 - k) + ')'; ctx.lineWidth = 5 * (1 - k); ctx.beginPath(); ctx.ellipse(0, 0, 30 + 250 * ease(k), 16 + reach * .55 * ease(k), 0, 0, TAU); ctx.stroke();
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
            x = mix(out, slot.x, k); y = mix(cy, slot.y, k); r = mix(R, slot.r, k);
          }
          if (age < 0 && t > hit * .35) for (let q = 3; q > 0; q--) { ctx.save(); ctx.globalAlpha = .1 * (4 - q) * clamp(t / hit, 0, 1); env.crest(ctx, i, side, x + dir * q * 24 * clamp(t / hit, 0, 1), y, r); ctx.restore(); }
          env.crest(ctx, i, side, x, y, r);
        }
      }
    }

    /* ----- cover image: every row in the last moment before its collision, badges whole, large and lit ----- */
    function poster(ctx) {
      for (const i of rows) {
        const g = rowOf(i), cy = g.y + g.h / 2, R = Math.min(g.h * .44, 150), mid = 540, far = R * 1.42 + 14, x0 = 40, wide = 1000;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, g.y, wide, g.h); ctx.clip();
        for (const side of [0, 1]) {
          const dir = side ? 1 : -1, x = mid + dir * far, glow = ctx.createRadialGradient(x, cy, R * .2, x, cy, R * 2.1);
          glow.addColorStop(0, 'rgba(255,255,255,.55)'); glow.addColorStop(.45, 'rgba(255,255,255,.22)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = glow; ctx.fillRect(x0, g.y, wide, g.h); ctx.lineCap = 'round';
          for (let q = 0; q < 7; q++) {
            const y = cy + (q - 3) * R * .27, from = x + dir * (R * 1.2 + 60 * rnd(q + i * 9 + side * 5)), long = 90 + 150 * rnd(q * 3 + i + side * 11);
            ctx.strokeStyle = 'rgba(255,255,255,' + (.12 + .2 * rnd(q * 7 + i)) + ')'; ctx.lineWidth = 2 + 2 * rnd(q + i); ctx.beginPath(); ctx.moveTo(from, y); ctx.lineTo(from + dir * long, y); ctx.stroke();
          }
        }
        ctx.save(); ctx.translate(mid, cy); ctx.scale(.5, 1); const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.15);
        flare.addColorStop(0, 'rgba(255,250,232,.95)'); flare.addColorStop(.18, 'rgba(255,226,150,.6)'); flare.addColorStop(.5, 'rgba(255,196,96,.18)'); flare.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = flare; ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4); ctx.restore();
        for (const side of [0, 1]) env.crest(ctx, i, side, mid + (side ? 1 : -1) * far, cy, R);
        ctx.restore();
      }
    }

    /* ----- net behind the score ----- */
    const NET = 1.45, spring = a => a < .08 ? Math.sin(Math.PI / 2 * a / .08) : Math.exp(-3.6 * (a - .08)) * Math.cos(15 * (a - .08));
    const netAge = (i, t, side) => { let best = 99; for (const g of goals) if (g.row === i && (side == null || g.side === side) && t >= g.t) best = Math.min(best, t - g.t); return best; };
    function net(ctx, t, i, g) {
      const a = netAge(i, t); if (a > NET || !g) return;
      const hit = goals.filter(q => q.row === i && t >= q.t).at(-1).side, tile = g.tile[hit], show = ease(a / .1) * (1 - ease((a - NET + .4) / .4));
      const [x0, y0, x1, y1] = g.net || [tile.x - tile.w / 2 - 9, g.y + 9, tile.x + 206, g.y + g.h - 3],  pull = spring(a), cols = 17, bars = Math.max(7, Math.round((y1 - y0) / 16));
      const at = (c, r) => {
        let x = mix(x0 + 4, x1 - 6, c / cols), y = mix(y0 + 6, y1, r / bars); const dx = tile.x - x, dy = tile.y - y, near = Math.exp(-(dx * dx / 9800 + dy * dy / 3600));
        return [x + dx * near * .62 * pull, y + dy * near * .5 * pull + near * 9 * pull];
      };
      ctx.save(); ctx.globalAlpha *= show; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const pocket = ctx.createRadialGradient(tile.x, tile.y, 10, tile.x, tile.y, 150); pocket.addColorStop(0, 'rgba(2,8,16,' + .6 * Math.max(0, pull) + ')'); pocket.addColorStop(1, 'rgba(2,8,16,0)'); ctx.fillStyle = pocket; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = 'rgba(236,246,255,.62)'; ctx.lineWidth = 1.7;
      for (let c = 0; c <= cols; c++) { ctx.beginPath(); for (let r = 0; r <= bars; r += .5) { const [x, y] = at(c, r); r ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      for (let r = 0; r <= bars; r++) { ctx.beginPath(); for (let c = 0; c <= cols; c += .5) { const [x, y] = at(c, r); c ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      const sway = 2.4 * pull; ctx.strokeStyle = '#0a1622'; ctx.lineWidth = 11; const frame = () => { ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0 + sway, y0); ctx.lineTo(x1 + sway, y0); ctx.lineTo(x1, y1); ctx.stroke(); }; frame(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; frame();
      ctx.restore();
    }
    // The score itself is the ball: thrown into the net, sent back, at rest.
    const punch = (i, side, t) => { const a = netAge(i, t, side); return a > 1.2 ? 1 : 1 - .3 * spring(a); };

    /* ----- wave: once after the half-time whistle, once after the full-time whistle ----- */
    const STEP = Math.min(.07, .72 / Math.max(1, count - 1)), WIDE = .7, LENGTH = STEP * (count - 1) + WIDE;
    // Neighbours never touch: the difference between two rows stays below the gap between them.
    const rise = Math.min(22, .7 * gap * WIDE / (Math.PI * STEP));
    const waves = env.pauses.map(([from, to]) => { const at = from + Math.min(.62, (to - from) * .24); return { at, pace: Math.max(1, LENGTH / Math.max(.3, to - at - .08)) }; });
    // The first lines of the board sit right under the timeline, so they move less.
    const NEAR = [.55, .7, .88];
    const lift = (order, t) => {
      for (const w of waves) { const u = ((t - w.at) * w.pace - order * STEP) / WIDE; if (u > 0 && u < 1) return Math.sin(Math.PI * u) ** 2 * (NEAR[order] ?? 1); }
      return 0;
    };
    const cues = rows.map(i => ({ t: HIT(i), kind: 'clack', step: orderOf(i) }));
    return { open, crestsAway, domino, poster, net, punch, lift, rise, cues };
  }
  return { create };
});
