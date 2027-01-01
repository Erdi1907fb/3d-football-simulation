/* Optional looks for the score-prediction videos ("Konsept"). A concept only decorates empty space: it draws behind
 * every panel and never touches a name, a score, a crest, a chart or the league's own colours.
 * To add one (another holiday, a derby, a final, one league's own look): write a function like christmas() that returns
 * { behind, edge, hat } and register it in CONCEPTS. The page lists it by itself; "none" always stays the default. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90PredictConcepts = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const W = 1080, H = 1920, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const channels = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, k) => { const x = channels(a), y = channels(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const rgba = (hex, a) => 'rgba(' + channels(hex).join(',') + ',' + a + ')';
  function random(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  // Light falls off quickly and has no visible rim.
  const halo = (g, colour, a) => { for (const [at, v] of [[0, 1], [.1, .72], [.22, .42], [.38, .2], [.58, .075], [.8, .015], [1, 0]]) g.addColorStop(at, rgba(colour, a * v)); };
  function sheet(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }

  function christmas({ theme, sceneTop, props = 1, ball }) {
    const night = theme.bg[1], sky = theme.bg[0];
    const SNOW = '#f4f9ff', cool = mix('#a9c8ee', sky, .28), lit = mix(SNOW, sky, .06), shade = mix('#8fb0dc', night, .38);
    const BULBS = ['#ffd27a', '#ff5f5f', '#ffe9c4', '#58dd8c'];

    /* ---- snowfall: three depths, a few real crystals close to the viewer ---- */
    const r = random(90), flakes = Array.from({ length: 210 }, (_, i) => {
      const depth = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      return { depth, x: r() * (W + 120), y: r() * (H + 80), size: [1.7 + r() * 1.5, 3 + r() * 2, 8 + r() * 7][depth], v: [52, 88, 132][depth] * (.8 + r() * .4),
        sway: [7, 14, 24][depth] * (.6 + r() * .8), w: .5 + r() * .8, p: r() * TAU, a: [.5, .82, .3][depth], star: depth === 1 && i % 4 === 0, spin: (r() - .5) * .9 };
    });
    let soft = null;
    function softDot() {
      if (soft !== null) return soft;
      const c = sheet(64, 64); if (!c) return soft = false;
      const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 1, 32, 32, 31);
      d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.35, 'rgba(255,255,255,.75)'); d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d; g.fillRect(0, 0, 64, 64); return soft = c;
    }
    function crystal(c, x, y, s, turn) {
      c.save(); c.translate(x, y); c.rotate(turn); c.lineWidth = Math.max(1.1, s * .13); c.lineCap = 'round'; c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = k * TAU / 6, dx = Math.cos(a), dy = Math.sin(a); c.moveTo(0, 0); c.lineTo(dx * s, dy * s);
        for (const side of [-1, 1]) { const b = a + side * .75; c.moveTo(dx * s * .55, dy * s * .55); c.lineTo(dx * s * .55 + Math.cos(b) * s * .36, dy * s * .55 + Math.sin(b) * s * .36); }
      }
      c.stroke(); c.restore();
    }
    function snowfall(c, t, cards) {
      const dot = softDot();
      c.save();
      // The panels are solid objects: flakes pass behind them, so nothing moves under a name or a chart.
      if (cards.length) { c.beginPath(); c.rect(0, 0, W, H); for (const k of cards) k.r && c.roundRect ? c.roundRect(k.x, k.y, k.w, k.h, k.r) : c.rect(k.x, k.y, k.w, k.h); c.clip('evenodd'); }
      c.fillStyle = '#fff'; c.strokeStyle = '#fff';
      for (const f of flakes) {
        const y = (f.y + f.v * t) % (H + 80) - 40, x = ((f.x + Math.sin(t * f.w + f.p) * f.sway + t * f.v * .13) % (W + 120) + W + 120) % (W + 120) - 60;
        const text = y > 130 && y < 440 ? .5 : 1; // the title and the clock stay calm
        c.globalAlpha = f.a * text;
        if (f.star) crystal(c, x, y, f.size * 2.1, f.p + t * f.spin);
        else if (dot) c.drawImage(dot, x - f.size * 1.35, y - f.size * 1.35, f.size * 2.7, f.size * 2.7);
        else { c.beginPath(); c.arc(x, y, f.size, 0, TAU); c.fill(); }
      }
      c.restore();
    }

    /* ---- a snow-covered pine, tier by tier ---- */
    function pine(c, x, base, h, { dark, light, snow = .8, tiers = 6, seed = 1 }) {
      const q = random(seed * 7 + 3), wide = h * .34;
      c.fillStyle = mix('#4b3226', night, .35); c.fillRect(x - h * .028, base - h * .1, h * .056, h * .11);
      for (let i = tiers - 1; i >= 0; i--) {
        const k = (i + 1) / tiers, top = base - h + h * .8 * (i / tiers) * .98, bottom = base - h + h * (.2 + .74 * k), half = wide * (.24 + .76 * k);
        const teeth = 5 + i, tip = j => { const u = j / teeth * 2 - 1; return [x + u * half, bottom - Math.abs(u) ** 2 * h * .035 + (j % 2 ? -h * .022 : h * .008)]; };
        const outline = () => { c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + half * .3, top + (bottom - top) * .62, ...tip(teeth)); for (let j = teeth - 1; j >= 0; j--) c.lineTo(...tip(j)); c.quadraticCurveTo(x - half * .3, top + (bottom - top) * .62, x, top); c.closePath(); };
        const g = c.createLinearGradient(x - half, 0, x + half, 0); g.addColorStop(0, light); g.addColorStop(.55, dark); g.addColorStop(1, mix(dark, '#000000', .25));
        outline(); c.fillStyle = g; c.fill();
        const under = c.createLinearGradient(0, top, 0, bottom); under.addColorStop(0, 'rgba(0,0,0,.38)'); under.addColorStop(.5, 'rgba(0,0,0,0)'); if (i) { c.fillStyle = under; c.fill(); }
        if (snow > 0) {
          c.save(); outline(); c.clip();
          c.beginPath(); c.moveTo(x, top - 2); c.quadraticCurveTo(x + half * .3, top + (bottom - top) * .62, x + half * 1.05, bottom);
          const depth = h * .042 * snow, lobes = 5 + i;
          for (let j = lobes; j >= 0; j--) {
            const u = j / lobes * 2 - 1, at = top + (bottom - top) * (.22 + .78 * Math.abs(u) ** .85);
            c.quadraticCurveTo(x + (u + 1 / lobes) * half * .95, at + depth * (2.1 + q() * 1.3), x + u * half * .95, at + depth * (.55 + q() * .5));
          }
          c.quadraticCurveTo(x - half * .3, top + (bottom - top) * .62, x, top - 2); c.closePath();
          const s = c.createLinearGradient(x - half, 0, x + half, 0); s.addColorStop(0, lit); s.addColorStop(1, mix(cool, night, .12)); c.fillStyle = s; c.globalAlpha = .95; c.fill(); c.restore();
        }
      }
    }
    const star = (c, x, y, R, turn = 0) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + turn + i * Math.PI / 5, q = i % 2 ? R * .44 : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
    function bauble(c, x, y, R, colour) {
      c.fillStyle = '#d9b25c'; c.fillRect(x - R * .22, y - R * 1.24, R * .44, R * .34);
      const g = c.createRadialGradient(x - R * .35, y - R * .4, R * .08, x, y, R); g.addColorStop(0, mix(colour, '#ffffff', .7)); g.addColorStop(.35, colour); g.addColorStop(1, mix(colour, '#000000', .55));
      c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = g; c.fill();
      c.beginPath(); c.ellipse(x - R * .36, y - R * .42, R * .2, R * .12, -.7, 0, TAU); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
    }
    function hat(c, x, y, s, tilt = .3) {
      c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
      const g = c.createLinearGradient(-1, -1, 1, .3); g.addColorStop(0, '#ff5552'); g.addColorStop(.6, '#d81f2d'); g.addColorStop(1, '#94101f');
      c.beginPath(); c.moveTo(-.92, .02); c.bezierCurveTo(-.8, -.9, -.1, -1.55, .62, -1.3); c.bezierCurveTo(1.1, -1.12, 1.34, -.62, 1.36, -.2); c.bezierCurveTo(1.12, -.62, .92, -.7, .74, -.62); c.bezierCurveTo(.86, -.4, .92, -.2, .92, .02); c.closePath(); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(90,0,12,.35)'; c.lineWidth = .05; c.beginPath(); c.moveTo(.74, -.62); c.quadraticCurveTo(.4, -.86, .12, -.72); c.stroke();
      const w = c.createLinearGradient(0, -.2, 0, .28); w.addColorStop(0, '#ffffff'); w.addColorStop(1, '#cfdcee'); c.fillStyle = w;
      c.beginPath(); for (let i = 0; i <= 8; i++) { const a = -1 + i * .25; c.moveTo(a + .19, .04); c.arc(a, .04 + (i % 2) * .02, .19, 0, TAU); } c.fill();
      c.beginPath(); c.arc(1.36, -.1, .25, 0, TAU); c.fill(); c.restore();
    }

    /* ---- the winter ground at the foot of the frame ---- */
    const S = H - sceneTop, k = S / 340 * props; // object scale
    const ground = x => H - S * .27 + Math.sin(x * .0052 + .6) * S * .03 + Math.sin(x * .013) * S * .008;
    const tree = { x: 196, h: 268 * k }; tree.base = ground(tree.x) + S * .075;
    const goal = { x: 846, w: 300 * k, h: 122 * k }; goal.base = ground(goal.x) + S * .07;
    function scene(c) {
      // Cool haze, so the league's own colour turns into a winter evening towards the ground.
      const haze = c.createLinearGradient(0, sceneTop - S * .5, 0, H); haze.addColorStop(0, rgba(cool, 0)); haze.addColorStop(.62, rgba(cool, .17)); haze.addColorStop(1, rgba(cool, .34));
      c.fillStyle = haze; c.fillRect(0, sceneTop - S * .5, W, S * 1.5);
      const ridge = (base, amp, len, phase, top, bottom) => {
        c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) c.lineTo(x, H - S * (base + amp * Math.sin(x / len + phase) + amp * .45 * Math.sin(x / len * 2.3 + phase * 2)));
        c.lineTo(W, H); c.closePath(); const g = c.createLinearGradient(0, H - S * (base + amp), 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fill();
      };
      ridge(.52, .05, 210, .4, mix(sky, cool, .3), mix(night, cool, .15));
      // A small ground in the distance with its floodlights on.
      const sx = 545, sy = H - S * .5, u = k * 1.05;
      for (const [dx, tall] of [[-168, 96], [168, 96], [-104, 78], [104, 78]]) {
        const lx = sx + dx * u, ly = sy - tall * u, beam = c.createRadialGradient(lx, ly, 1, lx, ly, 96 * u); halo(beam, '#dfe9ff', .8);
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = beam; c.fillRect(lx - 96 * u, ly - 96 * u, 192 * u, 192 * u); c.restore(); c.fillStyle = mix(sky, cool, .5); c.fillRect(lx - 2 * u, ly, 4 * u, tall * u);
        c.fillStyle = '#fff6dd'; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { c.beginPath(); c.arc(lx + (a - 1) * 8 * u, ly - 4 * u + b * 8 * u, 3 * u, 0, TAU); c.fill(); }
      }
      c.beginPath(); c.moveTo(sx - 150 * u, sy + 24 * u); c.quadraticCurveTo(sx - 146 * u, sy - 34 * u, sx - 92 * u, sy - 40 * u); c.quadraticCurveTo(sx, sy - 54 * u, sx + 92 * u, sy - 40 * u); c.quadraticCurveTo(sx + 146 * u, sy - 34 * u, sx + 150 * u, sy + 24 * u); c.closePath();
      const bowl = c.createLinearGradient(0, sy - 50 * u, 0, sy + 24 * u); bowl.addColorStop(0, mix(sky, cool, .55)); bowl.addColorStop(1, mix(night, cool, .3)); c.fillStyle = bowl; c.fill();
      c.beginPath(); c.moveTo(sx - 118 * u, sy - 32 * u); c.quadraticCurveTo(sx, sy - 58 * u, sx + 118 * u, sy - 32 * u); c.quadraticCurveTo(sx, sy - 46 * u, sx - 118 * u, sy - 32 * u); c.fillStyle = lit; c.fill();
      for (let i = -9; i <= 9; i++) { c.fillStyle = i % 3 ? 'rgba(255,221,150,.72)' : 'rgba(255,240,205,.95)'; c.fillRect(sx + i * 13.5 * u - 3 * u, sy - 14 * u - (81 - i * i) * .09 * u, 6 * u, 8 * u); }
      // The forest in front of it.
      const q = random(41), far = { dark: mix(night, '#123a3a', .5), light: mix(sky, '#2b6a66', .5) };
      for (let x = -10; x < W + 30; x += (20 + q() * 16) * Math.max(.7, k)) {
        const gapAt = Math.abs(x - sx) < 165 * u, h = (gapAt ? 24 + q() * 16 : 62 + q() * 58) * k; pine(c, x, H - S * .4 + q() * S * .02, h, { ...far, snow: .75, tiers: 4, seed: Math.round(x + 60) });
      }
      ridge(.385, .018, 260, 1.7, mix(cool, sky, .1), mix(shade, night, .2));
      const near = { dark: '#0f3b2e', light: '#2c7a57' };
      for (const [x, h, d] of [[-6, 230, 0], [92, 160, .02], [1086, 236, 0], [1000, 150, .01], [322, 118, -.03], [655, 104, -.035]]) pine(c, x, H - S * (.31 - d), h * k, { ...near, snow: 1, seed: Math.round(x) + 9 });
      // The ground itself.
      c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, ground(x)); c.lineTo(W, H); c.closePath();
      const g = c.createLinearGradient(0, H - S * .3, 0, H); g.addColorStop(0, lit); g.addColorStop(.45, mix(SNOW, cool, .45)); g.addColorStop(1, mix(cool, shade, .55)); c.fillStyle = g; c.fill();
      c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.4 * k;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-20, H - S * (.17 - i * .045)); c.bezierCurveTo(260, H - S * (.21 - i * .04), 610, H - S * (.12 - i * .04), 1100, H - S * (.18 - i * .042)); c.globalAlpha = .5 - i * .1; c.stroke(); }
      c.restore();
      const shadow = (x, y, w, a = .3) => { const s = c.createRadialGradient(x, y, 1, x, y, w); s.addColorStop(0, rgba(mix(shade, '#0a1a3a', .45), a)); s.addColorStop(1, rgba(shade, 0)); c.save(); c.translate(x, y); c.scale(1, .2); c.translate(-x, -y); c.fillStyle = s; c.fillRect(x - w, y - w, w * 2, w * 2); c.restore(); };
      goalFrame(c, shadow); snowman(c, goal.x + 4 * k, goal.base - 3 * k, 1.02 * k, shadow);
      shadow(tree.x + 14 * k, tree.base, 118 * k, .5);
      pine(c, tree.x, tree.base, tree.h, { dark: '#0d4a33', light: '#2f8f5e', snow: .5, tiers: 7, seed: 5 });
      for (const [u1, v1, col] of ORNAMENTS) bauble(c, tree.x + u1 * tree.h, tree.base - v1 * tree.h, tree.h * .026, col);
      gifts(c, shadow);
      if (ball) { const bx = 560, by = ground(560) + S * .1; shadow(bx + 3 * k, by + 15 * k, 26 * k, .55); ball(c, bx, by, 16 * k); c.beginPath(); c.ellipse(bx, by + 15 * k, 22 * k, 5 * k, 0, 0, TAU); c.fillStyle = mix(SNOW, cool, .3); c.fill(); }
    }
    const ORNAMENTS = [[-.05, .74, '#e23a41'], [.07, .66, '#f0b93a'], [-.12, .55, '#f0b93a'], [.02, .52, '#e23a41'], [.14, .47, '#4f8df5'], [-.19, .36, '#e23a41'], [-.05, .35, '#4f8df5'], [.1, .31, '#f0b93a'], [.21, .27, '#e23a41'], [-.24, .19, '#4f8df5'], [-.1, .17, '#f0b93a'], [.04, .16, '#e23a41'], [.17, .14, '#f0b93a']];
    function goalFrame(c, shadow) {
      const { x, w, h, base } = goal, l = x - w / 2, e = x + w / 2, top = base - h, dx = 26 * k, dy = 20 * k, post = 6.4 * k;
      shadow(x, base + 2 * k, w * .56, .32);
      c.save(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(.8, 1.05 * k); c.beginPath();
      const bl = l + dx, br = e - dx, bt = top + dy * .55, bb = base - dy;
      for (let i = 0; i <= 18; i++) { const u = i / 18; c.moveTo(bl + (br - bl) * u, bt); c.lineTo(bl + (br - bl) * u, bb); c.moveTo(l + w * u, top); c.lineTo(bl + (br - bl) * u, bt); }
      for (let i = 0; i <= 7; i++) { const v = i / 7; c.moveTo(bl, bt + (bb - bt) * v); c.lineTo(br, bt + (bb - bt) * v); for (const [a, b] of [[l, bl], [e, br]]) { c.moveTo(a, top + h * v); c.lineTo(b, bt + (bb - bt) * v); } }
      for (let i = 1; i < 4; i++) { const v = i / 4; for (const [a, b] of [[l, bl], [e, br]]) { c.moveTo(a + (b - a) * v, top + (bt - top) * v); c.lineTo(a + (b - a) * v, base + (bb - base) * v); } }
      c.stroke();
      c.lineWidth = post; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(35,55,95,.35)'; c.beginPath(); c.moveTo(l + 2 * k, base + 2 * k); c.lineTo(l + 2 * k, top + 2 * k); c.lineTo(e + 2 * k, top + 2 * k); c.lineTo(e + 2 * k, base + 2 * k); c.stroke();
      c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(l, base); c.lineTo(l, top); c.lineTo(e, top); c.lineTo(e, base); c.stroke(); c.restore();
      cap(c, { x: l - 5 * k, y: top - 2 * k, w: w + 10 * k, r: 6 * k }, 11 * k, 77, 5 * k);
      for (const px of [l, e]) { c.beginPath(); c.ellipse(px, base + 1 * k, 15 * k, 5 * k, 0, 0, TAU); c.fillStyle = lit; c.fill(); }
    }
    function snowman(c, x, base, s, shadow) {
      const orb = (y, R) => { const g = c.createRadialGradient(x - R * .35, y - R * .4, R * .1, x, y, R * 1.05); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#e6f0fb'); g.addColorStop(1, '#9db9dc'); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = g; c.fill(); };
      shadow(x + 6 * s, base, 52 * s, .6);
      // Keeper's arms: sticks and a pair of gloves, spread wide.
      c.strokeStyle = '#6b4630'; c.lineWidth = 4.4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 20 * s, base - 56 * s); c.quadraticCurveTo(x - 46 * s, base - 62 * s, x - 66 * s, base - 84 * s); c.moveTo(x + 20 * s, base - 56 * s); c.quadraticCurveTo(x + 46 * s, base - 62 * s, x + 66 * s, base - 84 * s); c.stroke();
      for (const d of [-1, 1]) {
        c.save(); c.translate(x + d * 69 * s, base - 89 * s); c.rotate(d * .62); c.scale(s * d, s);
        c.fillStyle = '#e23a41'; for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect ? c.roundRect(-9 + i * 4.9, -17 + Math.abs(i - 1.5) * 1.6, 4.5, 14, 2.2) : c.rect(-9 + i * 4.9, -17, 4.5, 14); c.fill(); }
        c.beginPath(); c.ellipse(0, -1, 10.5, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-11.5, -1, 3.2, 6.4, -.7, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect ? c.roundRect(-7.5, 6, 15, 6, 2) : c.rect(-7.5, 6, 15, 6); c.fill(); c.beginPath(); c.arc(0, -1, 4, 0, TAU); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); c.restore();
      }
      orb(base - 24 * s, 29 * s); orb(base - 60 * s, 22 * s); orb(base - 90 * s, 16.5 * s);
      c.fillStyle = '#27303f'; for (const y of [-54, -64]) { c.beginPath(); c.arc(x, base + y * s, 2.5 * s, 0, TAU); c.fill(); }
      const scarf = c.createLinearGradient(x - 18 * s, 0, x + 18 * s, 0); scarf.addColorStop(0, mix(theme.accent, '#ffffff', .1)); scarf.addColorStop(1, mix(theme.accent, '#000000', .35));
      c.fillStyle = scarf; c.beginPath(); c.moveTo(x + 5 * s, base - 76 * s); c.lineTo(x + 17 * s, base - 76 * s); c.lineTo(x + 21 * s, base - 46 * s); c.lineTo(x + 10 * s, base - 44 * s); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(x, base - 77 * s, 17.5 * s, 5.6 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#1e2634'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(x + d * 5.6 * s, base - 93 * s, 2.1 * s, 2.7 * s, 0, 0, TAU); c.fill(); }
      c.strokeStyle = '#1e2634'; c.lineWidth = 1.5 * s; c.beginPath(); c.arc(x, base - 87.5 * s, 7 * s, .35, Math.PI - .35); c.stroke();
      c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(x - 1 * s, base - 91 * s); c.lineTo(x + 14 * s, base - 87.5 * s); c.lineTo(x - 1 * s, base - 86.5 * s); c.closePath(); c.fill();
      hat(c, x - 1 * s, base - 103 * s, 15 * s, -.12);
    }
    function gifts(c, shadow) {
      for (const [dx, w, h, a, b, d] of [[104, 58, 44, '#d92d3a', '#ffe1a1', 4], [146, 42, 32, '#1f8a5b', '#ffffff', 9], [-104, 46, 38, '#2f62c9', '#ffd66b', 8]]) {
        const x = tree.x + dx * k, y = tree.base + d * k, ww = w * k, hh = h * k; shadow(x + 4 * k, y, ww * .8, .5);
        const g = c.createLinearGradient(x - ww / 2, 0, x + ww / 2, 0); g.addColorStop(0, mix(a, '#ffffff', .14)); g.addColorStop(1, mix(a, '#000000', .3));
        c.fillStyle = g; c.fillRect(x - ww / 2, y - hh, ww, hh); c.fillStyle = mix(a, '#ffffff', .1); c.fillRect(x - ww * .54, y - hh * 1.1, ww * 1.08, hh * .3); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x - ww / 2, y - hh * .8, ww, hh * .06);
        c.fillStyle = b; c.fillRect(x - ww * .09, y - hh * 1.1, ww * .18, hh * 1.1); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * ww * .17, y - hh * 1.22, ww * .18, hh * .13, s * .42, 0, TAU); c.fill(); } c.beginPath(); c.arc(x, y - hh * 1.16, ww * .07, 0, TAU); c.fillStyle = mix(b, '#000000', .18); c.fill();
        cap(c, { x: x - ww * .54, y: y - hh * 1.1, w: ww * .42, r: 3 * k }, 4 * k, 31 + dx, 2 * k);
      }
    }

    /* ---- fir garland with lamps along the top edge ---- */
    const POSTS = [[-30, 6], [345, 10], [735, 10], [1110, 6]], SAG = [66, 58, 66];
    const swag = i => u => { const [a, b] = [POSTS[i], POSTS[i + 1]]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + SAG[i] * 4 * u * (1 - u)]; };
    const lamps = [0, 1, 2].flatMap(i => Array.from({ length: 6 }, (_, j) => { const [x, y] = swag(i)((j + .5) / 6); return { x, y: y + 17, c: BULBS[(i * 6 + j) % 4], p: ((i * 6 + j) * 1.9) % TAU }; }));
    function garland(c) {
      const q = random(17); c.lineCap = 'round';
      for (let i = 0; i < 3; i++) for (let layer = 0; layer < 3; layer++) for (let n = 0; n < 300; n++) {
        const u = n / 299, [x, y] = swag(i)(u), [x2, y2] = swag(i)(Math.min(1, u + .01)), a = Math.atan2(y2 - y, x2 - x) + (n % 2 ? 1 : -1) * (.45 + q() * .9), len = 12 + q() * 12 - layer * 2;
        c.strokeStyle = mix(['#0b3a29', '#15583c', '#2f8a5b'][layer], night, .08 + q() * .14); c.lineWidth = 2.6 - layer * .4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
        if (layer === 2 && Math.sin(a) < .1 && q() < .34) { c.strokeStyle = 'rgba(244,249,255,.88)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + Math.cos(a) * len * .35, y + Math.sin(a) * len * .35 - 2); c.lineTo(x + Math.cos(a) * len * .95, y + Math.sin(a) * len * .95 - 2); c.stroke(); }
      }
      // A red bow where two swags meet.
      for (const [x, y] of POSTS.slice(1, 3)) {
        for (const d of [-1, 1]) { const g = c.createLinearGradient(x, y, x + d * 34, y); g.addColorStop(0, '#a3121f'); g.addColorStop(1, '#ee3b44'); c.fillStyle = g;
          c.beginPath(); c.moveTo(x, y + 8); c.bezierCurveTo(x + d * 14, y - 14, x + d * 38, y - 8, x + d * 36, y + 8); c.bezierCurveTo(x + d * 38, y + 24, x + d * 14, y + 26, x, y + 10); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(x, y + 12); c.quadraticCurveTo(x + d * 14, y + 34, x + d * 22, y + 56); c.lineTo(x + d * 11, y + 53); c.quadraticCurveTo(x + d * 5, y + 34, x - d * 2, y + 14); c.closePath(); c.fill(); }
        c.beginPath(); c.arc(x, y + 9, 7.5, 0, TAU); c.fillStyle = '#c81d2a'; c.fill();
      }
    }
    const HANGING = [{ x: 34, y: 44, l: 78, R: 24, c: '#d92d3a', p: 0 }, { x: 95, y: 66, l: 62, R: 18, ball: true, p: 1.3 }, { x: 985, y: 66, l: 46, R: 18, ball: true, p: 2.2 }, { x: 1047, y: 44, l: 66, R: 23, c: '#e0a62e', p: .7 }];

    const glows = {};
    function glow(c, x, y, R, colour, a) {
      let s = glows[colour];
      if (s === undefined) { s = sheet(96, 96); if (s) { const g = s.getContext('2d'), d = g.createRadialGradient(48, 48, 2, 48, 48, 47); halo(d, colour, .95); g.fillStyle = d; g.fillRect(0, 0, 96, 96); } glows[colour] = s || null; }
      if (!s) return; c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - R, y - R, R * 2, R * 2); c.restore();
    }
    const twinkle = (t, p, cheer) => clamp(.62 + .38 * Math.sin(t * 2.1 + p) + cheer * (.5 + .5 * Math.sin(t * 22 + p * 3)), .2, 1.25);
    function lights(c, t, cheer) {
      for (const h of HANGING) {
        const a = Math.sin(t * 1.15 + h.p) * .055, x = h.x - Math.sin(a) * h.l, y = h.y + Math.cos(a) * h.l;
        c.strokeStyle = 'rgba(224,190,110,.9)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(h.x, h.y - 14); c.lineTo(x, y - h.R); c.stroke();
        if (h.ball && ball) { c.fillStyle = '#d9b25c'; c.fillRect(x - h.R * .22, y - h.R * 1.26, h.R * .44, h.R * .36); ball(c, x, y, h.R); } else bauble(c, x, y, h.R, h.c || '#d92d3a');
      }
      for (const b of lamps) {
        const v = twinkle(t, b.p, cheer); glow(c, b.x, b.y + 4, 40 + 16 * cheer, b.c, Math.min(1, .5 * v + .1));
        c.fillStyle = '#173a2c'; c.fillRect(b.x - 4, b.y - 11, 8, 8);
        const g = c.createRadialGradient(b.x - 2, b.y + 1, 1, b.x, b.y + 4, 12); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, mix(b.c, '#ffffff', .35 * Math.min(1, v))); g.addColorStop(1, mix(b.c, '#000000', .3 - .22 * Math.min(1, v)));
        c.beginPath(); c.moveTo(b.x - 5, b.y - 4); c.bezierCurveTo(b.x - 11, b.y + 5, b.x - 6, b.y + 15, b.x, b.y + 18); c.bezierCurveTo(b.x + 6, b.y + 15, b.x + 11, b.y + 5, b.x + 5, b.y - 4); c.closePath(); c.fillStyle = g; c.fill();
      }
      // The tree's own chain of lamps, and its star.
      const h = tree.h, top = tree.base - h;
      for (let row = 0; row < 6; row++) for (let j = 0; j <= 3 + row; j++) {
        const n = 3 + row, u = j / n * 2 - 1, half = h * .3 * (.2 + .8 * (row + 1) / 6) * .92, x = tree.x + u * half, y = top + h * (.2 + .125 * row) + (1 - u * u) * h * .035 + u * h * .012, col = BULBS[(row * 3 + j) % 4], v = twinkle(t, row * 2.3 + j * 1.7, cheer);
        glow(c, x, y, h * .05, col, Math.min(1, .8 * v)); c.beginPath(); c.arc(x, y, Math.max(1.4, h * .0085), 0, TAU); c.fillStyle = mix(col, '#ffffff', .55); c.fill();
      }
      glow(c, tree.x, top - h * .01, h * (.2 + .05 * Math.sin(t * 1.7) + .1 * cheer), '#ffd27a', .9);
      star(c, tree.x, top - h * .01, h * .062); const g = c.createLinearGradient(0, top - h * .07, 0, top + h * .05); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#f2ad2e'); c.fillStyle = g; c.fill();
    }

    /* ---- snow lying on top of a card: a smooth, full top and rounded lobes hanging over the edge ---- */
    const drifts = {};
    function drift(seed, span) {
      const key = seed + ':' + Math.round(span); if (drifts[key]) return drifts[key];
      const q = random(seed * 131 + 7), lobes = [], unit = Math.max(10, Math.min(46, span / 9));
      for (let p = 0; p < span;) { const w = unit * (.55 + q() * 1.25); lobes.push([p, Math.min(w, span - p), .3 + q() ** 1.6 * .9]); p += w; }
      return drifts[key] = { lobes, a: q() * TAU, b: q() * TAU, c: q() * TAU };
    }
    function cap(c, { x, y, w, r: round = 12 }, depth, seed = 1, drip = 5) {
      if (depth < .4) return;
      const l = x + round * .22, e = x + w - round * .22, span = e - l, d = drift(seed, span), step = Math.max(2, span / 260), soft = Math.min(span / 2, 10 + depth * 2.2);
      const end = p => { const v = clamp(Math.min(p, span - p) / soft, 0, 1); return Math.sqrt(1 - (1 - v) ** 2); };
      const up = p => depth * end(p) * (.7 + .2 * Math.sin(p / 74 + d.a) + .1 * Math.sin(p / 29 + d.b));
      const corner = p => { const k = Math.min(p, span - p) + round * .22; return k < round ? round - Math.sqrt(Math.max(0, round * round - (round - k) ** 2)) : 0; };
      c.save(); c.beginPath(); c.moveTo(l, y + corner(0));
      for (let p = 0; p <= span; p += step) c.lineTo(l + p, y + corner(p) - up(p));
      c.lineTo(e, y + corner(span));
      for (const [from, wide, deep] of [...d.lobes].reverse()) for (let u = 1; u >= 0; u -= 1 / 9) { const p = from + wide * u; c.lineTo(l + p, y + corner(p) + end(p) * drip * (.12 + deep * Math.sin(Math.PI * u) ** .75)); }
      c.closePath();
      const g = c.createLinearGradient(0, y - depth, 0, y + drip); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, mix(SNOW, cool, .1)); g.addColorStop(1, mix(SNOW, cool, .7));
      c.shadowColor = 'rgba(4,10,28,.5)'; c.shadowBlur = 7; c.shadowOffsetY = 3; c.fillStyle = g; c.fill(); c.restore();
    }
    // A goal shakes the snow off: a puff of powder rises from the edge and is gone in under a second.
    function powder(c, { x, y, w }, age, seed, lift = 1) {
      if (age < 0 || age > .8) return;
      const q = random(seed * 17 + 5), dot = softDot(); if (!dot) return;
      c.save();
      // It stays above the edge: the card itself is never covered.
      c.beginPath(); c.rect(x - 40, y - 80, w + 80, 80); c.clip();
      for (let i = 0; i < 90; i++) {
        const px = x + 10 + q() * (w - 20), vx = (q() - .5) * 110, vy = -(10 + q() * 74) * lift, s = 1.6 + q() * 3.6, f = age / .8;
        c.globalAlpha = .9 * (1 - f) ** 1.2; const R = s * (1 + f * .7); c.drawImage(dot, px + vx * age - R, y - 3 + vy * age * (1 - f * .35) - R, R * 2, R * 2);
      }
      c.restore();
    }

    /* Still parts are drawn once per export size. */
    let still = null, stillAt = 0;
    function backdrop(c) {
      const scale = c.canvas ? c.canvas.width / W : 1;
      if (!still || stillAt !== scale) {
        const s = sheet(Math.round(W * scale), Math.round(H * scale)); if (!s) { garland(c); scene(c); return; }
        const g = s.getContext('2d'); g.scale(scale, scale); g.imageSmoothingQuality = 'high'; scene(g); garland(g); still = s; stillAt = scale;
      }
      c.drawImage(still, 0, 0, W, H);
    }
    return {
      /* Everything behind the panels. cheer: 0..1 right after a goal, the lamps dance. */
      behind(c, t, { cards = [], cheer = 0 } = {}) { c.save(); backdrop(c); snowfall(c, t, cards); lights(c, t, cheer); c.restore(); },
      /* The edge of one card. progress 0..1: more snow lies on it as the match goes on; a goal shakes it off. */
      edge(c, card, { progress = 1, since = Infinity, seed = 1, max = 8, drip = 5, puff = 1 } = {}) {
        const left = since < 60 ? 1 - .85 * Math.exp(-since / 5) : 1;
        cap(c, card, max * (.45 + .55 * smooth(progress)) * left, seed, drip * (.5 + .5 * left)); if (puff) powder(c, card, since, seed, puff);
      },
      hat
    };
  }

  // Only the backdrop is cached. All moving parts use film time (also on seek/export).
  function matchNight(mode, {theme, ball, colours, trim, artwork, sceneTop, lang}) {
    const gold = mode === 'prestige', derby = mode === 'derby';
    const sides = colours || ['#c32739','#185bb7'];
    const r = random(458), dust = Array.from({length: 100}, () => [r()*W, r()*H, r(), r()*TAU]);
    const sky = gold ? '#110d0a' : '#031120';
    const wash = (c,x,y,s,col,a) => {
      const g=c.createRadialGradient(x,y,0,x,y,s);halo(g,col,a);c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s);
    };
    function stand(c) {
      const bg=c.createLinearGradient(0,0,0,H);
      bg.addColorStop(0,sky);bg.addColorStop(.46,gold?'#1a140d':mix(sky,theme.bg[0],.40));bg.addColorStop(1,sky);
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      if(gold){
        for(let i=0;i<11;i++){
          c.lineWidth=i===0?3:1;c.strokeStyle=rgba('#ffe398',.48-i*.03);
          c.beginPath();c.moveTo(-40,1250+i*22);c.bezierCurveTo(410,850,700,430,1140,375+i*16);c.stroke();
        }
        return;
      }
      for(let j=0;j<2;j++){
        c.save();if(j){c.translate(W,0);c.scale(-1,1);}
        wash(c,80,85,780,derby?sides[j]:'#4ba9ef',.85);
        c.translate(0,35);c.rotate(-.31);
        for(let row=0;row<3;row++)for(let i=0;i<13;i++){
          const x=i*24,y=54+row*19;
          c.fillStyle='#152737';c.fillRect(x,y,23,18);
          c.fillStyle='white';c.fillRect(x+3,y+2,17,13);
        }
        c.restore();
      }
    }
    let base, lastY;
    function crowd(c){
      const rand=random(101);
      c.fillStyle='#03070e';
      for(let x=-5;x<1100;x+=15){
        const y=243+rand()*60;
        c.beginPath();c.arc(x,y,10,0,TAU);c.fill();c.fillRect(x-13,y+9,26,104);
        c.lineWidth=8;c.strokeStyle='#03070e';c.beginPath();c.moveTo(x,y+26);c.lineTo(x-19,y-2);c.lineTo(x-15-rand()*21,y-rand()*45);c.stroke();
      }
    }
    function flag(c,j,t,cheer) {
      c.save();if(j){c.translate(W,0);c.scale(-1,1);}
      c.translate(85,43);c.rotate(-.13+(.06+.06*cheer)*Math.sin(t*2+j));
      c.fillStyle='#b5ae97';c.fillRect(-5,-6,6,285);
      const wave=x=>18*Math.sin(x*.021-t*3-j)*(x/295)+x*.18;
      for(let x=0;x<295;x+=3){
        for(let q=0;q<5;q++){c.fillStyle=q%2?trim[j]:sides[j];c.fillRect(x,wave(x)+q*28,3.5,29);}
        c.fillStyle=rgba('#010711',.17+.16*Math.sin(x*.021-t*3-j));c.fillRect(x,wave(x),4,141);
      }
      c.restore();
    }
    function paint(c,Y) {
      stand(c);
      c.save();c.translate(0,Y);c.scale(1,(H-Y)/340);
      if(!gold){
        // draw tiers in footer coordinates
        c.save();c.beginPath();c.rect(0,0,W,222);c.clip();
        const rand=random(241);
        for(let i=0;i<4200;i++){
          const x=rand()*W,y=rand()*182+45-52*((x-540)/540)**2;
          c.fillStyle=rgba(i%5?'#729aba':'#fff',rand()*.7);c.fillRect(x,y,2.5,2.5);
        }
        for(let i=0;i<3;i++){c.strokeStyle=rgba('#c7e7ff',.55-i*.1);c.lineWidth=3;c.beginPath();c.moveTo(0,35+i*51);c.quadraticCurveTo(540,167+i*40,W,35+i*51);c.stroke();}
        c.restore();
        if(!derby){
          const grass=c.createLinearGradient(0,209,0,340);grass.addColorStop(0,'#288867');grass.addColorStop(1,'#063c37');c.fillStyle=grass;c.fillRect(0,209,W,131);
          for(let i=-6;i<6;i+=2){c.fillStyle='#03102a28';c.beginPath();c.moveTo(540+i*100,209);c.lineTo(540+(i+1)*100,209);c.lineTo(540+(i+1)*178,340);c.lineTo(540+i*178,340);c.fill();}
          c.strokeStyle='#d5eee4';c.lineWidth=3;c.beginPath();c.moveTo(540,209);c.lineTo(540,340);c.stroke();
          c.beginPath();c.ellipse(540,270,175,41,0,0,TAU);c.stroke();
        }
      }
      c.restore();
    }
    return {edge(){},hat(){},behind(c,t,{cards=[],cheer=0,footerY=0}={}){
      const end=Math.max(0,...cards.map(a=>a.y+a.h));
      const Y=clamp(Math.max(Math.min(sceneTop-60,1530),end+24,footerY),1518,1810);
      c.save();
      if(lastY!==Y){base=sheet(W,H);lastY=Y;if(base)paint(base.getContext('2d'),Y);}
      if(base)c.drawImage(base,0,0);else paint(c,Y);
      if(gold) {
        if(artwork?.naturalWidth){
          c.drawImage(artwork,0,0,941,174,0,0,W,196);
          // Keep the cup proportional, extending only the two ribbons to
          // the edges on a crowded board or underneath the final caption.
          const h=H-Y,w=h*341/366,left=(W-w)/2;
          c.drawImage(artwork,0,174,300,366,0,Y,left+.5,h);
          c.drawImage(artwork,300,174,341,366,left,Y,w+.5,h);
          c.drawImage(artwork,641,174,300,366,left+w,Y,left,h);
          const fade=c.createLinearGradient(0,Y,0,Y+16);
          fade.addColorStop(0,sky);fade.addColorStop(1,rgba(sky,0));c.fillStyle=fade;c.fillRect(0,Y,W,16);
        }
        wash(c,540,Y+(H-Y)*.55,400,'#ffb042',.09+cheer*.23);
        const x=540+Math.sin(t*1.3)*84;
        wash(c,x,Y+(H-Y)*.18,64,'#fff5cf',.32+.30*Math.sin(t*3));
      }else{
        for(let j=0;j<2;j++){
          c.save();if(j){c.translate(W,0);c.scale(-1,1);}
          const x=140+35*Math.sin(t*.6+j);
          wash(c,x,64,264,'#defaff',.86);
          const g=c.createLinearGradient(0,58,0,524);g.addColorStop(0,'#c3e7ff61');g.addColorStop(1,'#c3e7ff00');
          c.fillStyle=g;c.beginPath();c.moveTo(x,55);c.lineTo(x+600,520);c.lineTo(x+80,520);c.fill();c.restore();
          wash(c,j?940:140,Y+145,494,derby?sides[j]:'#88ccff',.53+.4*cheer);
        }
        if(derby){
          c.save();c.translate(0,Y);c.scale(1,(H-Y)/340);
          for(let j=0;j<2;j++)flag(c,j,t,cheer);crowd(c);c.restore();
          c.save();c.translate(540,94);c.rotate(-.035);
          for(let j=0;j<2;j++){const x=j?0:-560;c.fillStyle=sides[j];c.fillRect(x,-42,560,84);c.fillStyle=trim[j];for(const y of [-37,32])c.fillRect(x,y,560,5);for(let k=0;k<4;k++)c.fillRect((j?1:-1)*(406+k*33),-42,15,84);}
          c.fillStyle='#06101f';c.fillRect(-139,-42,278,84);
          c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff3d0';c.font='700 48px "Next90 Cond",sans-serif';
          c.fillText(lang==='en'?'DERBY DAY':'DERBİ GÜNÜ',0,0,252);c.restore();
        }else ball?.(c,540,Y+.76*(H-Y),Math.min(53,(H-Y)*.145));
      }
      for(const [x,y,v,p] of dust){
        const h=(y+t*(28+v*50))%H;if(h>175&&h<Y&&x>32&&x<1048)continue;
        c.save();c.translate(x+12*Math.sin(p+t),h);c.rotate(t+p);c.fillStyle=gold?'#ffdd8b':derby?sides[+(x>540)]:'#e6faff';c.globalAlpha=.4+v*.5;c.fillRect(0,0,4,3+8*v);c.restore();
      }
      c.restore();
    }};
  }

  const CONCEPTS = { christmas: { icon: '🎄', name: ['Christmas', 'Christmas'], note: ['Kar, ışıklar ve kış sahası', 'Snow, lights and a winter ground'], create: christmas },
    stadium: {icon:'🏟️',name:['Stadyum Gecesi','Stadium Night'],note:['Projektörler ve tribünler','Floodlit pitch'],create:o=>matchNight('stadium',o)},
    derby: {icon:'🚩',name:['Derbi Günü','Derby Day'],note:['Atkı ve taraftar bayrakları','Scarves and flags'],create:o=>matchNight('derby',o)},
    prestige: {icon:'🏆',name:['Altın Prestij','Golden Prestige'],note:['Siyah saten ve kupa','Black satin and trophy'],create:o=>matchNight('prestige',o)}
  };
  return {
    list: Object.entries(CONCEPTS).map(([id, { icon, name, note }]) => ({ id, icon, name, note })),
    create: (id, options) => Object.hasOwn(CONCEPTS, id) ? CONCEPTS[id].create(options) : null
  };
});
