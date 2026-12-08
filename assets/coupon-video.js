/*
 * Günün Kuponu — 1080×1920 animated coupon video (2D canvas, deterministic; same draw path for preview and MP4).
 * V307 look: a printed match slip on kraft paper instead of the glossy dark template — condensed print type, real
 * hand-drawn marker strokes (perfect-freehand, MIT) for circles, ticks and underlines, a handwritten margin note
 * (Caveat, OFL) for the chance, and a rubber stamp for the risk level. Motion is paper-like: slips slide in with a
 * little rotation and settle, the camera breathes slightly, pen strokes draw themselves.
 * create(spec) / createShow(spec) -> { duration, draw(ctx, t), cues, tiers, sections }.
 * Content stays inside the Reels/Shorts safe area: x 60–900, y 260–1500.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./coupon-engine.js'), require('./vendor/perfect-freehand.js'));
  else root.Next90CouponVideo = factory(root.Next90Coupon, root.PerfectFreehand);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, PF) {
  'use strict';

  const W = 1080, H = 1920;
  const SAFE = { x0: 60, x1: 900, y0: 260, y1: 1500 };
  const COND = "'Next90 Cond', 'Barlow Condensed', 'Arial Narrow', 'Roboto Condensed', sans-serif";
  const HAND = "'Next90 Hand', 'Caveat', 'Segoe Print', 'Comic Sans MS', cursive";
  const SERIF = "Georgia, 'Times New Roman', serif";
  const PAPER = '#fbf7ee', KRAFT = '#ddd2bd', INK = '#1c1a17', INK2 = '#57524a', RULE = 'rgba(28,26,23,.22)';
  const ACCENT = { low: '#1f7a4c', medium: '#b5740b', high: '#c0392b', mix: '#2c4b7c', c1: '#1d6a8f', c2: '#7b3f9e', c3: '#b4531c' };
  /* V308: no title slip — the video opens on the first match (the hook note on that card says what the viewer is
   * looking at), so T_INTRO / T_TIER are 0. */
  const T_INTRO = 0, T_LEG = 4.2, T_SUMMARY = 5.2, T_OUTRO = 3.2, T_TIER = 0, T_COMPARE = 5.0;
  /* Video length presets: scale the per-match card and summary times. */
  const PACE = { short: { leg: 0.72, summary: 0.8 }, normal: { leg: 1, summary: 1 }, long: { leg: 1.35, summary: 1.25 } };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  const back = t => { t = clamp(t, 0, 1); const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const fade = (t, a, b, f) => clamp(Math.min((t - a) / f, (b - t) / f), 0, 1);
  const up = (s, lang) => String(s).toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR');
  /* Club names keep their own spelling: Turkish casing (i → İ) only for names that are Turkish. */
  const upName = (s, m) => (/[çğıöşüÇĞİÖŞÜ]/.test(String(s)) || /^Türkiye/.test((m && m.league && m.league.name) || '') ? String(s).toLocaleUpperCase('tr-TR') : String(s).toUpperCase());

  function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* Crisp logo: a 1254 px source drawn at ~60–150 px aliases when scaled in one step; halve it step by step into a
   * cached canvas at the exact device size first. */
  function hdImage(img, px) {
    if (!img || !img.width || img.complete === false) return null;
    if (typeof document === 'undefined' || !document.createElement) return img;
    px = Math.max(8, Math.round(px));
    const cache = img.__hd || (img.__hd = {});
    if (cache[px]) return cache[px];
    let src = img, w = img.width, h = img.height;
    while (w / 2 >= px * 1.01) {
      const c = document.createElement('canvas'); c.width = Math.round(w / 2); c.height = Math.round(h / 2);
      const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
      src = c; w = c.width; h = c.height;
    }
    const out = document.createElement('canvas'); out.width = px; out.height = Math.round(px * img.height / img.width);
    const g = out.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, out.width, out.height);
    return (cache[px] = out);
  }
  function drawLogo(ctx, img, x, y, size, radius) {
    const px = size * (ctx.canvas && ctx.canvas.width ? ctx.canvas.width / W : 1);
    const hd = hdImage(img, px);
    if (!hd) return false;
    ctx.save();
    if (radius) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, size, size, radius); else ctx.rect(x, y, size, size); ctx.clip(); }
    ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(hd, x, y, size, size);
    ctx.restore();
    return true;
  }
  function font(size, kind) { return kind === 'hand' ? '700 ' + Math.round(size) + 'px ' + HAND : kind === 'serif' ? 'italic 400 ' + Math.round(size) + 'px ' + SERIF : '700 ' + Math.round(size) + 'px ' + COND; }
  function fitText(ctx, text, maxW, size, kind, minSize) {
    let s = size;
    ctx.font = font(s, kind);
    while (ctx.measureText(text).width > maxW && s > (minSize || size * 0.6)) { s -= 2; ctx.font = font(s, kind); }
    let t = String(text);
    if (ctx.measureText(t).width > maxW) { while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); t += '…'; }
    return { text: t, size: s };
  }
  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).split(/\s+/), lines = [];
    let cur = '';
    for (const w of words) { const next = cur ? cur + ' ' + w : w; if (ctx.measureText(next).width <= maxW || !cur) cur = next; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      const keep = lines.slice(0, maxLines);
      let last = keep[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      keep[maxLines - 1] = last + '…';
      return keep;
    }
    return lines;
  }

  function fitLine(ctx, text, x, y, maxW, size, kind, color) {
    const f = fitText(ctx, text, maxW, size, kind, size * 0.55);
    ctx.font = font(f.size, kind); ctx.fillStyle = color; ctx.fillText(f.text, x, y);
    return f;
  }

  // ---- fonts (browser): condensed print face + handwriting, loaded once before drawing.
  let fontsPromise = null;
  function loadFonts(base) {
    if (fontsPromise) return fontsPromise;
    if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) return (fontsPromise = Promise.resolve(false));
    const b = base || 'assets/fonts/';
    const hand = (typeof window !== 'undefined' && window.Next90CaveatFont) || { latin: b + 'Caveat-Bold-latin.woff2', latinExt: b + 'Caveat-Bold-latin-ext.woff2' };
    const faces = [
      new FontFace('Next90 Cond', 'url("' + b + 'BarlowCondensed-Bold.ttf")', { weight: '700' }),
      new FontFace('Next90 Hand', 'url("' + hand.latin + '") format("woff2")', { weight: '700', unicodeRange: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215' }),
      new FontFace('Next90 Hand', 'url("' + hand.latinExt + '") format("woff2")', { weight: '700', unicodeRange: 'U+0100-02AF,U+1E00-1E9F,U+20A0-20C0,U+2C60-2C7F,U+A720-A7FF' }),
    ];
    faces.forEach(f => document.fonts.add(f));
    fontsPromise = Promise.race([Promise.all(faces.map(f => f.load().catch(() => null))).then(() => true), new Promise(r => setTimeout(() => r(false), 5000))]);
    return fontsPromise;
  }

  // ---- hand-drawn strokes: point paths with a little seeded wobble, outlined by perfect-freehand and filled.
  function inkStroke(ctx, pts, color, size, progress) {
    const n = Math.max(2, Math.round(pts.length * clamp(progress == null ? 1 : progress, 0, 1)));
    if (progress != null && progress <= 0) return;
    const part = pts.slice(0, n);
    ctx.fillStyle = color; ctx.strokeStyle = color;
    if (PF && PF.getStroke) {
      const out = PF.getStroke(part, { size, thinning: 0.55, smoothing: 0.6, streamline: 0.45, simulatePressure: true, last: n >= pts.length, start: { taper: size * 2 }, end: { taper: n >= pts.length ? size * 3 : 0 } });
      if (out.length < 3) return;
      ctx.beginPath(); ctx.moveTo(out[0][0], out[0][1]);
      for (let i = 1; i < out.length; i++) ctx.lineTo(out[i][0], out[i][1]);
      ctx.closePath(); ctx.fill();
      return;
    }
    ctx.lineWidth = size * 0.7; ctx.beginPath(); ctx.moveTo(part[0][0], part[0][1]);
    for (let i = 1; i < part.length; i++) ctx.lineTo(part[i][0], part[i][1]);
    ctx.stroke();
  }
  /* A loop drawn by hand: a bit more than one turn, uneven radius, start/end overshoot. */
  function loopPts(cx, cy, rx, ry, seed) {
    const r = rng(seed), pts = [], a0 = -2.2 + r() * 0.5, turns = 1.12 + r() * 0.08, N = 64;
    const wob = [r() * 0.06, r() * 0.05, r() * 6.28];
    for (let i = 0; i <= N; i++) {
      const k = i / N, a = a0 + k * turns * Math.PI * 2;
      const s = 1 + wob[0] * Math.sin(a * 2 + wob[2]) + wob[1] * Math.cos(a * 3) + (k - 0.5) * 0.05;
      pts.push([cx + Math.cos(a) * rx * s, cy + Math.sin(a) * ry * s]);
    }
    return pts;
  }
  function linePts(x0, y0, x1, y1, seed, bow) {
    const r = rng(seed), pts = [], N = 24, b = (bow == null ? 6 : bow) * (r() - 0.3);
    for (let i = 0; i <= N; i++) { const k = i / N; pts.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * b + (r() - 0.5) * 1.2]); }
    return pts;
  }
  function tickPts(x, y, s, seed) {
    const r = rng(seed), j = () => (r() - 0.5) * s * 0.08;
    return [[x, y], [x + s * 0.18 + j(), y + s * 0.2], [x + s * 0.34, y + s * 0.42 + j()], [x + s * 0.55 + j(), y + s * 0.05], [x + s * 0.8, y - s * 0.3 + j()], [x + s, y - s * 0.55]];
  }
  function arrowPts(x0, y0, x1, y1, seed) {
    const body = linePts(x0, y0, x1, y1, seed, 18);
    return body;
  }
  function arrowHead(x1, y1, ang, s) { return [[x1 - Math.cos(ang - 0.5) * s, y1 - Math.sin(ang - 0.5) * s], [x1, y1], [x1 - Math.cos(ang + 0.5) * s, y1 - Math.sin(ang + 0.5) * s]]; }

  // ---- paper
  function grain(ctx, x, y, w, h, seed, alpha) {
    const r = rng(seed);
    ctx.save(); ctx.globalAlpha = alpha;
    for (let i = 0; i < 420; i++) { ctx.fillStyle = i % 3 ? '#6b5d45' : '#ffffff'; ctx.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 1.5); }
    ctx.restore();
  }
  function desk(ctx, t, accent) {
    ctx.fillStyle = KRAFT; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H * 0.45, 200, W / 2, H * 0.5, 1250);
    v.addColorStop(0, 'rgba(255,255,255,.18)'); v.addColorStop(1, 'rgba(60,45,25,.28)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    grain(ctx, 0, 0, W, H, 7, 0.25);
    // A strip of masking tape colour at the very top, the only accent on the desk.
    ctx.fillStyle = accent; ctx.globalAlpha = 0.85; ctx.fillRect(0, 0, W, 18); ctx.globalAlpha = 1;
  }
  /* The slip: off-white sheet with zig-zag torn ends and a soft shadow. */
  function slip(ctx, x, y, w, h, seed) {
    const r = rng(seed), teeth = 28, tw = w / teeth;
    const path = () => {
      ctx.beginPath(); ctx.moveTo(x, y + 8);
      for (let i = 0; i < teeth; i++) { ctx.lineTo(x + tw * (i + 0.5), y + (r() * 3)); ctx.lineTo(x + tw * (i + 1), y + 8 + r() * 2); }
      ctx.lineTo(x + w, y + h - 8);
      for (let i = teeth - 1; i >= 0; i--) { ctx.lineTo(x + tw * (i + 0.5), y + h - r() * 3); ctx.lineTo(x + tw * i, y + h - 8 - r() * 2); }
      ctx.closePath();
    };
    ctx.save(); ctx.fillStyle = 'rgba(40,28,12,.22)'; ctx.translate(10, 16); path(); ctx.fill(); ctx.restore();
    ctx.fillStyle = PAPER; path(); ctx.fill();
    grain(ctx, x, y, w, h, seed + 1, 0.12);
  }
  function perforation(ctx, x0, x1, y) { ctx.fillStyle = RULE; for (let x = x0; x < x1; x += 22) ctx.fillRect(x, y, 12, 3); }
  /* Rubber stamp: double border, slightly faded ink. */
  function stamp(ctx, text, cx, cy, size, color, rot, k, seed) {
    if (k <= 0) return;
    const s = 1 + (1 - back(k)) * 0.35;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 1.6, 0, 1) * 0.92;
    ctx.font = font(size, 'cond');
    const w = ctx.measureText(text).width + size * 0.9, h = size * 1.45;
    ctx.strokeStyle = color; ctx.lineWidth = size * 0.07;
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.stroke();
    ctx.lineWidth = size * 0.03; const m = size * 0.14;
    ctx.beginPath(); ctx.moveTo(-w / 2 + m, -h / 2 + m); ctx.lineTo(w / 2 - m, -h / 2 + m); ctx.lineTo(w / 2 - m, h / 2 - m); ctx.lineTo(-w / 2 + m, h / 2 - m); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * 0.04);
    // Worn ink: a few paper-coloured specks over the stamp.
    const r = rng(seed); ctx.fillStyle = PAPER;
    for (let i = 0; i < 40; i++) ctx.fillRect(-w / 2 + r() * w, -h / 2 + r() * h, 2 + r() * 3, 1 + r() * 2);
    ctx.restore();
  }

  function create(spec) {
    const coupon = spec.coupon;
    const lang = spec.lang === 'en' ? 'en' : 'tr', tr = lang === 'tr';
    const accent = ACCENT[coupon.tier] || ACCENT.mix;
    const legs = coupon.legs;
    const pace = PACE[spec.pace] || PACE.normal;
    const body = spec.part === 'body';
    const TL = T_LEG * pace.leg, TS = T_SUMMARY * pace.summary, TI = body ? T_TIER : T_INTRO;
    const tLegs = TI, tSummary = tLegs + legs.length * TL, tOutro = tSummary + TS;
    const duration = tOutro + (body ? 0 : T_OUTRO);
    const timeOf = spec.timeOf || (() => '');
    const pctTxt = p => (tr ? '%' + Math.round(p * 100) : Math.round(p * 100) + '%');
    const seed0 = hash(coupon.tier + legs.map(l => l.selection.key || l.match.id).join());
    const iddaa = coupon.source === 'iddaa';
    const oddsWord = iddaa ? (tr ? 'İDDAA ORANI' : 'IDDAA ODDS') : (tr ? 'ORTALAMA ORAN' : 'AVERAGE ODDS');
    /* V312 custom coupons: the user's own picks — the coupon's name instead of a risk level, no chance, no analysis. */
    const custom = !!coupon.custom;
    /* V320: the viewer can hide the per-match chance and/or the coupon hit chance. */
    /* V323 result mode ("biz ne dedik, ne oldu"): coupon.result = { legs: [{status, actual:{tr,en}}], verdict } from
     * Next90CouponResults; the card shows what happened and a TUTTU / YATTI stamp instead of chances. */
    const RES = coupon.result || null;
    const legChanceEnabled = !RES && !custom && spec.legChance !== false, couponChance = !RES && !custom && spec.couponChance !== false && Number.isFinite(coupon.hitChance);
    const nameOf = c => (c.titles ? c.titles[lang] || c.titles.tr : C.title ? C.title(c, lang) : c.custom ? C.customName(c, lang) : C.tierName(c.tier, lang));
    const tierUp = up(nameOf(coupon), lang);
    const legsTxt = legs.length + (tr ? ' maç' : legs.length === 1 ? ' match' : ' matches');

    /* Slip transform: slides in from below (or the side), settles with a small overshoot, then lifts away. */
    function slipIn(ctx, t, len, from, settled) {
      const kin = settled ? 1 : back(t / 0.55), kout = ease((t - (len - 0.35)) / 0.35);
      const dx = from === 'side' ? (1 - kin) * 900 - kout * 1000 : 0;
      const dy = from === 'side' ? kout * -40 : (1 - kin) * 1400 - kout * 60;
      const rot = (from === 'side' ? (1 - kin) * 0.08 - kout * 0.06 : (1 - kin) * -0.05) - 0.012 + Math.sin(t * 0.8) * 0.002;
      ctx.translate(W / 2 + dx, H / 2 + dy); ctx.rotate(rot); ctx.translate(-W / 2, -H / 2);
      return clamp(1 - kout, 0, 1);
    }

    function header(ctx, noDate) {
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = INK;
      let x = SAFE.x0;
      if (spec.logo && spec.logo.complete !== false && spec.logo.width && drawLogo(ctx, spec.logo, x, SAFE.y0 - 6, 56, 10)) x += 70;
      ctx.font = font(40, 'cond'); ctx.fillText('next90sim', x, SAFE.y0 + 36);
      ctx.textAlign = 'right'; ctx.fillStyle = accent;
      if (noDate) { ctx.textAlign = 'left'; return; } // the hook note carries the date on the first card
      const d = fitText(ctx, spec.dateLabel || '', 420, 44, 'hand', 30);
      ctx.font = font(d.size, 'hand'); ctx.fillText(d.text, SAFE.x1, SAFE.y0 + 38);
      ctx.textAlign = 'left';
    }
    function footer(ctx) {
      ctx.fillStyle = INK2; ctx.font = font(27, 'cond'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      fitLine(ctx, custom ? (tr ? '+18 · BAHİS TAVSİYESİ DEĞİLDİR!' : '18+ · NOT BETTING ADVICE!') : tr ? '+18 · İSTATİSTİKSEL ANALİZ · BAHİS TAVSİYESİ DEĞİLDİR!' : '18+ · STATISTICAL ANALYSIS · NOT BETTING ADVICE!', (SAFE.x0 + SAFE.x1) / 2, SAFE.y1 - 6, SAFE.x1 - SAFE.x0, 27, 'cond', INK2);
      ctx.textAlign = 'left';
    }
    function background(ctx, t) { desk(ctx, t, accent); }

    /* Hook: a yellow sticky note on the first match card of each coupon says what the viewer is watching (date, how
     * many matches, which coupon, its total) — the video starts on a real match, not on a title slip. */
    const hookIndex = spec.hookIndex || 0, hookCount = spec.hookCount || 1;
    function hookNote(ctx, t) {
      const k = back((t - 0.1) / 0.45);
      if (k <= 0) return;
      const x = 300, y = 270, w = 590, h = 116;
      ctx.save();
      ctx.globalAlpha = clamp((t - 0.1) / 0.2, 0, 1);
      ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.025 + (1 - k) * 0.12); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.translate(-(x + w / 2), -(y + h / 2));
      ctx.fillStyle = 'rgba(40,28,12,.25)'; ctx.fillRect(x + 6, y + 10, w, h);
      ctx.fillStyle = '#f7e27c'; ctx.fillRect(x, y, w, h);
      grain(ctx, x, y, w, h, seed0 + 77, 0.10);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + w / 2 - 60, y - 12, 120, 26);
      const n = legs.length, tot = coupon.totalOdds.toFixed(2), tn = nameOf(coupon);
      const l1 = RES && hookIndex === 0 ? (tr ? 'Biz ne dedik, ne oldu?' : 'What we said, what happened')
        : hookIndex === 0
        ? (spec.dateLabel ? spec.dateLabel + ' · ' : '') + n + (tr ? ' maç' : n === 1 ? ' match' : ' matches') + (hookCount > 1 ? (tr ? ', ' + hookCount + ' kupon' : ', ' + hookCount + ' coupons') : '')
        : (tr ? 'Sıradaki: ' + tn : 'Next up: ' + tn);
      const l2 = hookIndex === 0
        ? (hookCount > 1 && !(custom && !coupon.name) ? (tr ? '1. kupon ' : 'Coupon 1 ') : '') + tn + (tr ? ' · toplam oran ' : ' · total odds ') + tot
        : custom || coupon.mix ? (tr ? n + ' seçim · toplam oran ' : n + ' ' + (n === 1 ? 'pick' : 'picks') + ' · total odds ') + tot
        : (tr ? 'Aynı ' + n + ' maç · toplam oran ' : 'Same ' + n + ' ' + (n === 1 ? 'match' : 'matches') + ' · total odds ') + tot;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      fitLine(ctx, l1, x + 24, y + 50, w - 48, 46, 'hand', INK);
      fitLine(ctx, l2, x + 24, y + 96, w - 48, 40, 'hand', accent);
      ctx.restore();
    }

    function crestOf(name) { const img = spec.crests && spec.crests[name]; return img && img.width && img.height && img.complete !== false ? img : null; }
    function crest(ctx, name, x, y, r, seed) {
      const img = crestOf(name);
      if (img) {
        /* HD: step the crest down to its device size (same as the brand logo) so small summary crests stay sharp. */
        const s = r * 2 / Math.max(img.width, img.height), w = img.width * s, h = img.height * s;
        const hd = hdImage(img, w * (ctx.canvas && ctx.canvas.width ? ctx.canvas.width / W : 1)) || img;
        ctx.save(); ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(hd, x - w / 2, y - h / 2, w, h); ctx.restore();
        return;
      }
      inkStroke(ctx, loopPts(x, y, r * 0.95, r * 0.95, seed), INK2, 5, 1);
      const words = String(name).replace(/\b(FC|CF|SC|AC|AFC|SK|FK|SV|AS)\b/g, '').trim().split(/\s+/).filter(Boolean);
      const ini = (words.length === 1 ? words[0].slice(0, 3) : words.slice(0, 2).map(w => w[0]).join('')).toLocaleUpperCase('tr-TR');
      ctx.fillStyle = INK; ctx.font = font(r * 0.8, 'cond'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ini || '?', x, y + 2);
      ctx.textBaseline = 'alphabetic';
    }

    function legCard(ctx, tReal, i) {
      const leg = legs[i], m = leg.match, s = leg.selection, sd = seed0 + i * 101;
      /* The very first frame of the video (also its thumbnail) is a finished match card with the hook note: no slide-in,
       * no counting odds. Its exit still follows the real clock. */
      const first = i === 0 && hookIndex === 0, t = first ? Math.max(tReal, 2.4) : tReal;
      ctx.save();
      const a = slipIn(ctx, tReal, TL, 'side', first);
      ctx.globalAlpha = a;
      /* V320: with the chances hidden the card carries no ruler or analysis text, so the slip is shorter and re-centred. */
      const legChance = legChanceEnabled && Number.isFinite(s.p);
      const plain = !custom && !legChance && !RES;
      if (plain) ctx.translate(0, 110);
      slip(ctx, 40, 350, 880, plain ? 870 : 1090, sd);
      const x0 = 100, x1 = 860;
      // Meta row.
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      /* V318: only "MAÇ 2 / 6" here (no coupon kind / name); a bare "2 / 6" next to odds read like a price. */
      ctx.fillStyle = accent; ctx.font = font(40, 'cond'); ctx.fillText((tr ? 'MAÇ ' : 'MATCH ') + (i + 1) + ' / ' + legs.length, x0, 430);
      const league = C.leagueLabel(m.league, lang);
      const meta = fitText(ctx, up((league ? league + ' · ' : '') + timeOf(m), lang), 400, 30, 'cond', 20);
      ctx.fillStyle = INK2; ctx.font = font(meta.size, 'cond'); ctx.textAlign = 'right'; ctx.fillText(meta.text, x1, 428);
      ctx.fillStyle = INK; ctx.fillRect(x0, 450, x1 - x0, 3);
      // Teams, one per line like a printed fixture.
      ctx.textAlign = 'left';
      [[m.home, 530], [m.away, 660]].forEach(([name, y], j) => {
        crest(ctx, name, x0 + 46, y, 46, sd + j);
        const f = fitText(ctx, upName(name, m), x1 - x0 - 120, 64, 'cond', 34);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = font(f.size, 'cond'); ctx.textBaseline = 'middle'; ctx.fillText(f.text, x0 + 116, y + 3);
      });
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = INK2; ctx.font = font(34, 'hand'); ctx.fillText(tr ? 'karşı' : 'vs', x0 + 116, 606);
      perforation(ctx, x0, x1, 730);
      // The pick.
      ctx.fillStyle = INK2; ctx.font = font(30, 'cond'); ctx.fillText(RES ? (tr ? 'BİZ NE DEDİK?' : 'WHAT WE SAID') : tr ? 'SEÇİM' : 'PICK', x0, 790);
      ctx.fillStyle = INK; ctx.font = font(58, 'cond');
      const pl = wrap(ctx, C.label(s, m, lang), x1 - x0, 2);
      pl.forEach((ln, j) => ctx.fillText(ln, x0, 856 + j * 62));
      const yb = 856 + (pl.length - 1) * 62;
      // Odds, circled by hand.
      const k = ease((t - 0.35) / 0.6);
      const oddsY = yb + 210;
      ctx.fillStyle = INK; ctx.font = font(190, 'cond'); ctx.textAlign = 'left';
      const ot = (1 + (s.odds - 1) * k).toFixed(2), ow = ctx.measureText(s.odds.toFixed(2)).width;
      ctx.fillText(ot, x0 + 20, oddsY);
      inkStroke(ctx, loopPts(x0 + 20 + ow / 2, oddsY - 66, ow / 2 + 44, 104, sd + 7), accent, 11, ease((t - 0.6) / 0.55));
      ctx.fillStyle = INK2; ctx.font = font(28, 'cond'); ctx.fillText(oddsWord, x0 + 24, oddsY + 64);
      if (custom) {
        /* Running total of the coupon so far, in handwriting — prices only. */
        const run = legs.slice(0, i + 1).reduce((v, l) => v * l.selection.odds, 1);
        const nk = ease((t - 0.95) / 0.45);
        ctx.save(); ctx.globalAlpha = a * nk; ctx.translate(690, oddsY - 120); ctx.rotate(-0.07);
        ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.font = font(44, 'hand');
        ctx.fillText(i === 0 ? (tr ? 'ilk seçim' : 'first pick') : (tr ? 'şu ana kadar' : 'so far'), 0, -10);
        ctx.font = font(92, 'hand'); ctx.fillText('×' + (i === 0 ? s.odds : run).toFixed(2), 0, 76);
        ctx.restore();
        ctx.restore();
        if (i === 0) hookNote(ctx, first ? Math.max(tReal, 1) : tReal);
        return;
      }
      const ry = oddsY + 140;
      if (RES) resultBlock(ctx, t, i, x0, x1, oddsY, ry, sd, a);
      if (legChance) {
      // Margin note: the chance, in handwriting, with an arrow to the odds.
      const nk = ease((t - 0.95) / 0.45);
      ctx.save(); ctx.globalAlpha = a * nk; ctx.translate(690, oddsY - 120); ctx.rotate(-0.07);
      ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.font = font(92, 'hand'); ctx.fillText('~' + pctTxt(s.p * k), 0, 0);
      ctx.font = font(44, 'hand'); ctx.fillText(tr ? 'ihtimal' : 'chance', 0, 52);
      ctx.restore();
      const ax0 = 600, ay0 = oddsY - 70, ax1 = x0 + ow + 90, ay1 = oddsY - 40;
      if (ax0 > ax1 + 20) {
        inkStroke(ctx, arrowPts(ax0, ay0, ax1, ay1, sd + 11), accent, 6, ease((t - 1.1) / 0.35));
        if (t > 1.45) inkStroke(ctx, arrowHead(ax1, ay1, Math.atan2(ay1 - ay0, ax1 - ax0), 26), accent, 6, 1);
      }
      // Chance ruler: ten hand ticks, highlighter up to p.
      const rw = x1 - x0;
      ctx.globalAlpha = a * 0.35;
      inkStroke(ctx, linePts(x0, ry, x0 + Math.max(16, rw * s.p * k), ry, sd + 13, 2), accent, 30, 1);
      ctx.globalAlpha = a;
      for (let j = 0; j <= 10; j++) { const x = x0 + rw * j / 10; ctx.fillStyle = INK2; ctx.fillRect(x - 1.5, ry + (j % 5 ? 4 : -6), 3, j % 5 ? 18 : 30); }
      ctx.fillRect(x0, ry + 22, rw, 2);
      }
      // Why, in a quiet italic (left out with the chances hidden).
      ctx.globalAlpha = a * ease((t - 1.2) / 0.5);
      ctx.fillStyle = INK2; ctx.font = font(34, 'serif'); ctx.textAlign = 'left';
      if (legChance) wrap(ctx, C.reason(s, m, lang), x1 - x0, 3).forEach((ln, j) => ctx.fillText(ln, x0, ry + 100 + j * 46));
      ctx.restore();
      if (i === 0) hookNote(ctx, first ? Math.max(tReal, 1) : tReal);
    }

    const GOOD = '#1d8a4a', BAD = '#c0392b', WAIT = '#8a7a52';
    function resWord(st) {
      return st === 'won' ? (tr ? 'TUTTU' : 'WON') : st === 'lost' ? (tr ? 'YATTI' : 'LOST') : st === 'void' ? (tr ? 'İPTAL' : 'VOID') : (tr ? 'BEKLİYOR' : 'PENDING');
    }
    const resColor = st => (st === 'won' ? GOOD : st === 'lost' ? BAD : WAIT);
    /* Hand-drawn verdict mark: a tick for a win, a cross for a loss. */
    function verdictMark(ctx, st, x, y, s, seed, k) {
      if (k <= 0) return;
      if (st === 'won') inkStroke(ctx, tickPts(x, y, s, seed), GOOD, Math.max(5, s * 0.16), k);
      else if (st === 'lost') {
        inkStroke(ctx, linePts(x - s / 2, y - s / 2, x + s / 2, y + s / 2, seed, 3), BAD, Math.max(5, s * 0.14), clamp(k * 2, 0, 1));
        inkStroke(ctx, linePts(x + s / 2, y - s / 2, x - s / 2, y + s / 2, seed + 1, 3), BAD, Math.max(5, s * 0.14), clamp(k * 2 - 1, 0, 1));
      }
    }
    function resultBlock(ctx, t, i, x0, x1, oddsY, ry, sd, a) {
      const r = RES.legs[i] || { status: 'pending', actual: { tr: '', en: '' } }, st = r.status;
      const k = ease((t - 0.9) / 0.45);
      ctx.save(); ctx.globalAlpha = a * k;
      ctx.fillStyle = INK2; ctx.font = font(30, 'cond'); ctx.textAlign = 'left'; ctx.fillText(tr ? 'NE OLDU?' : 'WHAT HAPPENED?', x0, ry - 6);
      ctx.fillStyle = INK; ctx.font = font(50, 'cond');
      wrap(ctx, (r.actual && (tr ? r.actual.tr : r.actual.en)) || '', x1 - x0, 2).forEach((ln, j) => ctx.fillText(ln, x0, ry + 52 + j * 56));
      ctx.restore();
      ctx.save(); ctx.globalAlpha = a;
      const word = resWord(st); ctx.font = font(58, 'cond');
      stamp(ctx, word, 680, oddsY - 70, 58, resColor(st), -0.08, ease((t - 1.25) / 0.3), sd + 61);
      verdictMark(ctx, st, 690, oddsY + 60, 70, sd + 63, ease((t - 1.45) / 0.35));
      ctx.restore();
    }

    function summary(ctx, t) {
      ctx.save();
      const a = slipIn(ctx, t, TS, 'up');
      ctx.globalAlpha = a;
      slip(ctx, 40, 340, 880, 1110, seed0 + 5);
      const x0 = 100, x1 = 860;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK; ctx.font = font(72, 'cond');
      ctx.fillText(tr ? 'KUPON ÖZETİ' : 'COUPON SUMMARY', x0, 440);
      ctx.font = font(34, 'cond'); const stw = ctx.measureText(tierUp).width;
      stamp(ctx, tierUp, 720, 410, stw > 230 ? Math.max(20, 34 * 230 / stw) : 34, accent, 0.09, ease((t - 0.2) / 0.3), seed0 + 6);
      ctx.fillStyle = INK; ctx.fillRect(x0, 466, x1 - x0, 3);
      const rowH = Math.min(118, 600 / Math.max(1, legs.length));
      legs.forEach((leg, i) => {
        const k = ease((t - 0.15 - i * 0.12) / 0.4);
        const y = 480 + i * rowH;
        ctx.globalAlpha = a * k;
        const fs = Math.min(38, rowH * 0.34);
        /* V309: printed-fixture style crests: home crest right of the tick and left of the home name, away crest right
         * of the away name. */
        const cs = Math.round(Math.min(48, rowH * 0.42)), gap = 12, ty = y + rowH * 0.42, cy = ty - fs * 0.36;
        const teams = fitText(ctx, leg.match.home + ' – ' + leg.match.away, x1 - x0 - 230 - 2 * (cs + gap), fs, 'cond', 20);
        crest(ctx, leg.match.home, x0 + 56 + cs / 2, cy, cs / 2, seed0 + 50 + i * 2);
        ctx.fillStyle = INK; ctx.font = font(teams.size, 'cond'); ctx.textAlign = 'left';
        ctx.fillText(teams.text, x0 + 56 + cs + gap, ty);
        crest(ctx, leg.match.away, x0 + 56 + cs + gap + ctx.measureText(teams.text).width + gap + cs / 2, cy, cs / 2, seed0 + 51 + i * 2);
        ctx.fillStyle = INK; ctx.textAlign = 'left';
        const sl = fitText(ctx, C.shortLabel(leg.selection, leg.match, lang), x1 - x0 - 230 - cs - gap, Math.min(40, rowH * 0.36), 'hand', 22);
        ctx.fillStyle = accent; ctx.font = font(sl.size, 'hand'); ctx.fillText(sl.text, x0 + 56 + cs + gap, y + rowH * 0.8);
        // Dotted leader to the price.
        ctx.fillStyle = RULE; for (let x = x0 + 56 + cs + gap + Math.min(ctx.measureText(sl.text).width, 400) + 16; x < x1 - 140; x += 14) ctx.fillRect(x, y + rowH * 0.76, 4, 4);
        ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = font(Math.min(54, rowH * 0.48), 'cond');
        ctx.fillText(leg.selection.odds.toFixed(2), x1, y + rowH * 0.66);
        if (RES) verdictMark(ctx, (RES.legs[i] || {}).status, x0 + 18, y + rowH * 0.45, 34, seed0 + 20 + i, ease((t - 0.25 - i * 0.12) / 0.3));
        else inkStroke(ctx, tickPts(x0, y + rowH * 0.45, 36, seed0 + 20 + i), accent, 7, ease((t - 0.25 - i * 0.12) / 0.3));
      });
      ctx.globalAlpha = a; ctx.textAlign = 'left';
      const yb = 480 + legs.length * rowH + 40;
      ctx.fillStyle = INK; ctx.fillRect(x0, yb, x1 - x0, 3); ctx.fillRect(x0, yb + 8, x1 - x0, 3);
      const k = ease((t - 0.6) / 1.2);
      ctx.fillStyle = INK2; ctx.font = font(34, 'cond'); ctx.fillText(tr ? 'TOPLAM ORAN' : 'TOTAL ODDS', x0, yb + 70);
      ctx.fillStyle = INK; ctx.font = font(150, 'cond');
      const tt = (1 + (coupon.totalOdds - 1) * k).toFixed(2);
      ctx.fillText(tt, x0, yb + 210);
      const tw = ctx.measureText(coupon.totalOdds.toFixed(2)).width;
      inkStroke(ctx, linePts(x0, yb + 236, x0 + tw + 20, yb + 230, seed0 + 31, 5), accent, 10, ease((t - 1.8) / 0.35));
      inkStroke(ctx, linePts(x0 + 10, yb + 256, x0 + tw + 6, yb + 252, seed0 + 32, 5), accent, 8, ease((t - 2.05) / 0.35));
      if (RES) {
        const v = RES.verdict, word = v === 'won' ? (tr ? 'KUPON TUTTU!' : 'COUPON WON!') : v === 'lost' ? (tr ? 'KUPON YATTI' : 'COUPON LOST') : v === 'void' ? (tr ? 'İPTAL' : 'VOID') : (tr ? 'MAÇLAR SÜRÜYOR' : 'STILL OPEN');
        ctx.font = font(54, 'cond'); const ww = ctx.measureText(word).width;
        stamp(ctx, word, 650, yb + 150, ww > 380 ? 54 * 380 / ww : 54, v === 'won' ? GOOD : v === 'lost' ? BAD : WAIT, -0.09, ease((t - 1.9) / 0.35), seed0 + 71);
      }
      if (couponChance) {
      ctx.save(); ctx.globalAlpha = a * ease((t - 1.9) / 0.4); ctx.translate(700, yb + 150); ctx.rotate(-0.06);
      ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.font = font(84, 'hand'); ctx.fillText('~' + pctTxt(coupon.hitChance * k), 0, 0);
      ctx.font = font(40, 'hand'); ctx.fillText(tr ? 'tutma ihtimali' : 'hit chance', 0, 50);
      ctx.restore();
      }
      ctx.fillStyle = INK2; ctx.font = font(28, 'serif'); ctx.textAlign = 'left';
      const note = fitText(ctx, C.oddsNote(coupon, lang), x1 - x0, 28, 'serif', 20);
      ctx.font = font(note.size, 'serif'); ctx.fillText(note.text, x0, yb + 296); // V309: lifted off the torn edge
      ctx.restore();
    }

    function outro(ctx, t) {
      ctx.save();
      const a = slipIn(ctx, t, T_OUTRO + 1, 'up');
      ctx.globalAlpha = a;
      slip(ctx, 40, 560, 880, 700, seed0 + 8);
      const cx = (SAFE.x0 + SAFE.x1) / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK; ctx.font = font(104, 'hand');
      const head = tr ? 'Sorumlu oyna.' : 'Play responsibly.';
      fitLine(ctx, head, cx, 740, 780, 104, 'hand', INK);
      const hw = Math.min(700, ctx.measureText(head).width);
      inkStroke(ctx, linePts(cx - hw / 2, 772, cx + hw / 2, 766, seed0 + 40, 8), ACCENT[coupon.tier] || ACCENT.mix, 10, ease((t - 0.4) / 0.5));
      ctx.fillStyle = INK2; ctx.font = font(36, 'serif');
      const lines = custom ? (tr ? ['Bu kupon kesin sonuç veya', 'kazanç vaadi içermez.', 'Oranlar değişebilir. +18'] : ['This coupon promises', 'no result or winnings.', 'Odds can change. 18+'])
        : tr ? ['Bu video istatistiksel bir analizdir;', 'kesin sonuç veya kazanç vaadi içermez.', 'Oranlar değişebilir. +18'] : ['This video is a statistical analysis;', 'it promises no result or winnings.', 'Odds can change. 18+'];
      lines.forEach((l, i) => fitLine(ctx, l, cx, 860 + i * 54, 780, 36, 'serif', INK2));
      // Brand line: the HD logo next to the name.
      ctx.font = font(64, 'cond');
      const bw = ctx.measureText('next90sim').width, ls = 120, gap = 26, has = !!(spec.logo && spec.logo.width && spec.logo.complete !== false);
      const bx = cx - ((has ? ls + gap : 0) + bw) / 2;
      if (has) drawLogo(ctx, spec.logo, bx, 1062, ls, 22);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.font = font(64, 'cond');
      ctx.fillText('next90sim', bx + (has ? ls + gap : 0), 1124);
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
      ctx.restore();
    }

    function draw(ctx, t) {
      t = clamp(t, 0, duration);
      ctx.save();
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
      background(ctx, t);
      header(ctx, t < tLegs + TL - 0.35);
      if (t < tSummary) { const i = Math.min(legs.length - 1, Math.floor((t - tLegs) / TL)); legCard(ctx, t - tLegs - i * TL, i); }
      else if (t < tOutro) summary(ctx, t - tSummary);
      else outro(ctx, t - tOutro);
      if (t < tOutro) footer(ctx);
      ctx.restore();
    }

    /* Sound cues (seconds): moments the soundtrack accents (slip whoosh, odds pop, chance note, ticks, totals). */
    const cues = [{ t: 0, kind: body ? 'tier' : 'intro', tier: coupon.tier }];
    legs.forEach((leg, i) => {
      const t0 = tLegs + i * TL;
      cues.push({ t: t0, kind: 'card', tier: coupon.tier }, { t: t0 + 0.6, kind: 'odds', tier: coupon.tier, odds: leg.selection.odds });
      if (legChanceEnabled && Number.isFinite(leg.selection.p)) cues.push({ t: t0 + 0.95, kind: 'prob', tier: coupon.tier, p: leg.selection.p });
    });
    cues.push({ t: tSummary, kind: 'card', tier: coupon.tier });
    legs.forEach((leg, i) => cues.push({ t: tSummary + 0.25 + i * 0.12, kind: 'tick', tier: coupon.tier }));
    cues.push({ t: tSummary + 0.6, kind: 'count', tier: coupon.tier, until: tSummary + 1.8 }, { t: tSummary + 1.8, kind: 'chime', tier: coupon.tier });
    if (RES) legs.forEach((leg, i) => cues.push({ t: tLegs + i * TL + 1.25, kind: 'tick', tier: coupon.tier }));
    if (!body) cues.push({ t: tOutro, kind: 'outro', tier: coupon.tier });
    return { duration, draw, background, header, footer, outro, cues, tiers: [{ t: 0, tier: coupon.tier }], sections: { intro: [0, tLegs], legs: [tLegs, tSummary], summary: [tSummary, tOutro], outro: [tOutro, duration] } };
  }

  /* One video with several coupons in the order chosen by the user (V308: no intro): per coupon its match slips — the
   * first one carrying the hook note — and its summary; a comparison slip when there is more than one; one outro. */
  function createShow(spec) {
    const coupons = (spec.coupons || (spec.coupon ? [spec.coupon] : [])).filter(Boolean);
    if (!coupons.length) return null;
    if (coupons.length === 1) return create(Object.assign({}, spec, { coupon: coupons[0], coupons: undefined }));
    const lang = spec.lang === 'en' ? 'en' : 'tr', tr = lang === 'tr';
    const parts = coupons.map((c, i) => create(Object.assign({}, spec, { coupon: c, coupons: undefined, part: 'body', hookIndex: i, hookCount: coupons.length })));
    const neutral = create(Object.assign({}, spec, { coupon: Object.assign({}, coupons[0], { tier: 'mix' }), coupons: undefined }));
    const starts = [];
    let t = T_INTRO;
    for (const p of parts) { starts.push(t); t += p.duration; }
    const tCompare = t, tOutro = tCompare + T_COMPARE, duration = tOutro + T_OUTRO;
    const seed0 = hash(coupons.map(c => c.tier + c.totalOdds).join());
    const pct = p => (tr ? '%' + Math.round(p * 100) : Math.round(p * 100) + '%');
    const custom = coupons.some(c => c.custom), results = coupons.some(c => c.result), noChance = custom || results || spec.couponChance === false || coupons.every(c => !Number.isFinite(c.hitChance));

    function enter(ctx, t, len) {
      const kin = back(t / 0.55), kout = ease((t - (len - 0.35)) / 0.35);
      ctx.translate(W / 2, H / 2 + (1 - kin) * 1400 - kout * 60); ctx.rotate((1 - kin) * -0.05 - 0.012 + Math.sin(t * 0.8) * 0.002); ctx.translate(-W / 2, -H / 2);
      return clamp(1 - kout, 0, 1);
    }
    function compare(ctx, t) {
      ctx.save();
      const a = enter(ctx, t, T_COMPARE); ctx.globalAlpha = a;
      slip(ctx, 40, 340, 880, 1110, seed0 + 1);
      const x0 = 100, x1 = 860;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = INK; ctx.font = font(72, 'cond');
      ctx.fillText(custom ? (tr ? 'KUPONLAR' : 'COUPONS') : tr ? 'KARŞILAŞTIRMA' : 'COMPARISON', x0, 440);
      fitLine(ctx, results ? (tr ? 'biz ne dedik, ne oldu' : 'what we said, what happened') : noChance ? (tr ? coupons.length + ' kupon' : coupons.length + ' coupons') : tr ? 'oran yükseldikçe ihtimal düşer' : 'higher odds, lower chance', x0, 500, 760, 40, 'hand', INK2);
      ctx.fillStyle = INK; ctx.fillRect(x0, 524, x1 - x0, 3);
      const rowH = Math.min(260, 780 / coupons.length);
      coupons.forEach((c, i) => {
        const k = ease((t - 0.2 - i * 0.2) / 0.45);
        ctx.globalAlpha = a * k;
        const y = 550 + i * rowH, acc = ACCENT[c.tier] || ACCENT.mix, mid = y + rowH / 2;
        const sn = up(c.titles ? c.titles[lang] || c.titles.tr : C.title ? C.title(c, lang) : c.custom ? C.customName(c, lang) : C.tierName(c.tier, lang), lang), ss = Math.min(40, rowH * 0.17);
        ctx.font = font(ss, 'cond'); const sw = ctx.measureText(sn).width;
        stamp(ctx, sn, x0 + 150, mid - 18, sw > 220 ? Math.max(18, ss * 220 / sw) : ss, acc, (i % 2 ? 0.05 : -0.06), k, seed0 + 20 + i);
        ctx.globalAlpha = a * k;
        ctx.fillStyle = INK2; ctx.font = font(Math.min(30, rowH * 0.13), 'cond'); ctx.textAlign = 'left';
        ctx.fillText(c.legs.length + (tr ? ' MAÇ' : c.legs.length === 1 ? ' MATCH' : ' MATCHES'), x0 + 50, mid + rowH * 0.26);
        ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = font(Math.min(96, rowH * 0.4), 'cond');
        ctx.fillText(c.totalOdds.toFixed(2), noChance ? x1 : x1 - 200, mid + rowH * 0.12);
        if (c.result) { const v = c.result.verdict; ctx.fillStyle = v === 'won' ? '#1d8a4a' : v === 'lost' ? '#c0392b' : '#8a7a52'; ctx.font = font(Math.min(30, rowH * 0.13), 'cond'); ctx.fillText(v === 'won' ? (tr ? 'TUTTU ✓' : 'WON ✓') : v === 'lost' ? (tr ? 'YATTI ✗' : 'LOST ✗') : (tr ? 'SÜRÜYOR' : 'OPEN'), x1, mid + rowH * 0.32); }
        if (!noChance && Number.isFinite(c.hitChance)) { ctx.fillStyle = acc; ctx.font = font(Math.min(64, rowH * 0.28), 'hand'); ctx.fillText('~' + pct(c.hitChance), x1, mid + rowH * 0.1); }
        if (i < coupons.length - 1) perforation(ctx, x0, x1, y + rowH - 4);
      });
      ctx.globalAlpha = a; ctx.textAlign = 'left'; ctx.fillStyle = INK2;
      const note = fitText(ctx, C.oddsNote(coupons[0], lang), x1 - x0, 28, 'serif', 20);
      ctx.font = font(note.size, 'serif'); ctx.fillText(note.text, x0, 550 + coupons.length * rowH + 40);
      ctx.restore();
    }
    function draw(ctx, t) {
      t = clamp(t, 0, duration);
      let i = -1;
      for (let j = 0; j < parts.length; j++) if (t >= starts[j]) i = j;
      if (t >= T_INTRO && t < tCompare && i >= 0) { parts[i].draw(ctx, t - starts[i]); return; }
      ctx.save();
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
      neutral.background(ctx, t);
      neutral.header(ctx);
      if (t < tOutro) compare(ctx, t - tCompare);
      else neutral.outro(ctx, t - tOutro);
      if (t < tOutro) neutral.footer(ctx);
      ctx.restore();
    }
    const sections = { intro: [0, T_INTRO], coupons: starts.map((s0, j) => [s0, s0 + parts[j].duration]), compare: [tCompare, tOutro], outro: [tOutro, duration] };
    const cues = [{ t: 0, kind: 'intro', tier: coupons[0].tier }];
    parts.forEach((p, j) => { for (const c of p.cues) if (!(j === 0 && c.t === 0 && c.kind === 'tier')) cues.push(Object.assign({}, c, { t: c.t + starts[j] })); });
    cues.push({ t: tCompare, kind: 'card', tier: 'mix' });
    coupons.forEach((c, i) => cues.push({ t: tCompare + 0.2 + i * 0.2, kind: 'tick', tier: c.tier }));
    cues.push({ t: tCompare + 1, kind: 'chime', tier: 'mix' }, { t: tOutro, kind: 'outro', tier: 'mix' });
    const tiers = [{ t: 0, tier: coupons[0].tier }].concat(starts.map((s0, j) => ({ t: s0, tier: coupons[j].tier })), [{ t: tCompare, tier: 'mix' }]);
    return { duration, draw, sections, coupons, cues, tiers };
  }

  return { create, createShow, loadFonts, W, H, SAFE, ACCENT, PACE, timing: { T_INTRO, T_LEG, T_SUMMARY, T_OUTRO, T_TIER, T_COMPARE } };
});
