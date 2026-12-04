/*
 * V306 Günün Kuponu — 1080×1920 animated coupon video (2D canvas, deterministic).
 * create(spec) -> { duration, draw(ctx, t) }. Same draw path for preview and MP4.
 * Content stays inside the Reels/Shorts safe area: x 60–900, y 260–1500.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./coupon-engine.js'));
  else root.Next90CouponVideo = factory(root.Next90Coupon);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  'use strict';

  const W = 1080, H = 1920;
  const SAFE = { x0: 60, x1: 900, y0: 260, y1: 1500 };
  const FONT = "'Segoe UI', 'Helvetica Neue', Roboto, Arial, sans-serif";
  const ACCENT = { low: '#2fd47a', medium: '#f5b630', high: '#ff5a5f' };
  const T_INTRO = 3.2, T_LEG = 4.2, T_SUMMARY = 5.2, T_OUTRO = 3.0, T_TIER = 2.4, T_COMPARE = 5.0;
  /* Video length presets: scale the per-match card and summary times. */
  const PACE = { short: { leg: 0.72, summary: 0.8 }, normal: { leg: 1, summary: 1 }, long: { leg: 1.35, summary: 1.25 } };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const fade = (t, a, b, f) => clamp(Math.min((t - a) / f, (b - t) / f), 0, 1);

  function hashColor(name) {
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return 'hsl(' + (h % 360) + ',55%,42%)';
  }
  function initials(name) {
    const words = String(name).replace(/\b(FC|CF|SC|AC|AFC|SK|JK|FK|SV|AS|SS|US|CD|UD|RC|OGC|VfB|VfL|TSG|1\.)\b/g, '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    return (words.length === 1 ? words[0].slice(0, 3) : words.slice(0, 2).map(w => w[0]).join('')).toUpperCase();
  }

  function font(size, weight) { return (weight || 700) + ' ' + Math.round(size) + 'px ' + FONT; }

  /* Fit a single line: shrink to minSize, then ellipsis. */
  function fitText(ctx, text, maxW, size, weight, minSize) {
    let s = size;
    ctx.font = font(s, weight);
    while (ctx.measureText(text).width > maxW && s > (minSize || size * 0.6)) { s -= 2; ctx.font = font(s, weight); }
    let t = String(text);
    if (ctx.measureText(t).width > maxW) {
      while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      t += '…';
    }
    return { text: t, size: s };
  }
  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (ctx.measureText(next).width <= maxW || !cur) cur = next;
      else { lines.push(cur); cur = w; }
    }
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
  const up = (s, lang) => String(s).toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR');
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function create(spec) {
    const coupon = spec.coupon;
    const lang = spec.lang === 'en' ? 'en' : 'tr';
    const tr = lang === 'tr';
    const accent = ACCENT[coupon.tier] || '#7fd3f5';
    const legs = coupon.legs;
    const pace = PACE[spec.pace] || PACE.normal;
    const body = spec.part === 'body';
    const TL = T_LEG * pace.leg, TS = T_SUMMARY * pace.summary, TI = body ? T_TIER : T_INTRO;
    const tLegs = TI;
    const tSummary = tLegs + legs.length * TL;
    const tOutro = tSummary + TS;
    const duration = tOutro + (body ? 0 : T_OUTRO);
    const timeOf = spec.timeOf || (() => '');
    const pctTxt = p => tr ? '%' + Math.round(p * 100) : Math.round(p * 100) + '%';

    function background(ctx, t) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#06131c'); g.addColorStop(.55, '#0b2230'); g.addColorStop(1, '#051018');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Slow moving pitch stripes.
      ctx.save();
      ctx.globalAlpha = .05;
      ctx.fillStyle = '#ffffff';
      const off = (t * 22) % 160;
      for (let y = -160 + off; y < H; y += 160) ctx.fillRect(0, y, W, 80);
      ctx.restore();
      // Accent glow.
      const rg = ctx.createRadialGradient(W * .8, 420, 40, W * .8, 420, 700);
      rg.addColorStop(0, accent + '55'); rg.addColorStop(1, accent + '00');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      // Center circle hint.
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(W / 2, 1180, 330 + Math.sin(t * .6) * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 1180); ctx.lineTo(W, 1180); ctx.stroke();
      ctx.restore();
    }

    function header(ctx) {
      const y = SAFE.y0 + 10;
      if (spec.logo && spec.logo.complete !== false && spec.logo.width) ctx.drawImage(spec.logo, SAFE.x0, y, 64, 64);
      ctx.fillStyle = '#e8f4f8'; ctx.font = font(34, 800); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText('next90sim', SAFE.x0 + (spec.logo && spec.logo.width ? 80 : 0), y + 32);
      // Tier pill on the right.
      const name = up(C.tierName(coupon.tier, lang), lang);
      ctx.font = font(28, 800);
      const w = ctx.measureText(name).width + 48;
      roundRect(ctx, SAFE.x1 - w, y + 8, w, 50, 25); ctx.fillStyle = accent; ctx.fill();
      ctx.fillStyle = '#071820'; ctx.textAlign = 'center'; ctx.fillText(name, SAFE.x1 - w / 2, y + 34);
      ctx.textAlign = 'left';
    }

    function footer(ctx) {
      ctx.fillStyle = 'rgba(232,244,248,.72)'; ctx.font = font(26, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tr ? '+18 · İstatistiksel analiz · Bahis tavsiyesi değildir' : '18+ · Statistical analysis · Not betting advice', (SAFE.x0 + SAFE.x1) / 2, SAFE.y1 - 18);
      ctx.textAlign = 'left';
    }

    function intro(ctx, t) {
      const a = fade(t, 0, TI, .35);
      ctx.save(); ctx.globalAlpha = a;
      const cx = (SAFE.x0 + SAFE.x1) / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const k = ease(t / .7);
      ctx.fillStyle = accent; ctx.font = font(36, 800);
      ctx.fillText(spec.dateLabel || '', cx, 560 - (1 - k) * 40);
      const multi = C.spansDays(coupon);
      const title = multi ? (tr ? ['HAFTANIN', 'MAÇ ANALİZİ'] : ['MATCH ANALYSIS', 'OF THE WEEK']) : (tr ? ['GÜNÜN', 'MAÇ ANALİZİ'] : ['MATCH ANALYSIS', 'OF THE DAY']);
      ctx.fillStyle = '#ffffff';
      title.forEach((line, i) => {
        const kk = ease((t - .15 - i * .15) / .6);
        const f = fitText(ctx, line, SAFE.x1 - SAFE.x0, 112, 900, 70);
        ctx.font = font(f.size, 900); ctx.globalAlpha = a * kk;
        ctx.fillText(f.text, cx, 700 + i * 125 + (1 - kk) * 40);
      });
      ctx.globalAlpha = a * ease((t - .7) / .5);
      roundRect(ctx, cx - 300, 930, 600, 92, 46); ctx.fillStyle = accent; ctx.fill();
      ctx.fillStyle = '#071820'; ctx.font = font(48, 900);
      ctx.fillText(up(C.tierName(coupon.tier, lang), lang), cx, 993);
      ctx.fillStyle = '#cfe6ee'; ctx.font = font(36, 600);
      ctx.fillText(C.tierNote(coupon.tier, lang), cx, 1095);
      ctx.globalAlpha = a * ease((t - 1.1) / .5);
      ctx.fillStyle = '#ffffff'; ctx.font = font(44, 800);
      ctx.fillText(legs.length + (tr ? ' maç · Toplam oran ' : (legs.length === 1 ? ' match · Total odds ' : ' matches · Total odds ')) + coupon.totalOdds.toFixed(2), cx, 1210);
      ctx.restore();
    }

    /* Section opener when several coupons share one video. */
    function tierCard(ctx, t) {
      const a = fade(t, 0, TI, .3);
      ctx.save(); ctx.globalAlpha = a;
      const cx = (SAFE.x0 + SAFE.x1) / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (spec.sectionLabel) { ctx.fillStyle = '#b9d3dc'; ctx.font = font(36, 800); ctx.fillText(spec.sectionLabel, cx, 640); }
      const k = ease(t / .5);
      roundRect(ctx, cx - 330, 700 + (1 - k) * 30, 660, 120, 60); ctx.fillStyle = accent; ctx.fill();
      const nm = fitText(ctx, up(C.tierName(coupon.tier, lang), lang), 600, 66, 900, 40);
      ctx.fillStyle = '#071820'; ctx.font = font(nm.size, 900);
      ctx.fillText(nm.text, cx, 783 + (1 - k) * 30);
      ctx.globalAlpha = a * ease((t - .35) / .5);
      ctx.fillStyle = '#cfe6ee'; ctx.font = font(38, 600);
      ctx.fillText(C.tierNote(coupon.tier, lang), cx, 900);
      ctx.fillStyle = '#ffffff'; ctx.font = font(44, 800);
      ctx.fillText(legs.length + (tr ? ' maç · Toplam oran ' : (legs.length === 1 ? ' match · Total odds ' : ' matches · Total odds ')) + coupon.totalOdds.toFixed(2), cx, 1000);
      ctx.restore();
    }

    function crestOf(name) {
      const img = spec.crests && spec.crests[name];
      return img && img.width && img.height && img.complete !== false ? img : null;
    }
    function teamBadge(ctx, name, x, y, r) {
      const img = crestOf(name);
      if (img) {
        // Club crest on a light disc, aspect ratio kept.
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
        const s = r * 1.5 / Math.max(img.width, img.height);
        ctx.drawImage(img, x - img.width * s / 2, y - img.height * s / 2, img.width * s, img.height * s);
        return;
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = hashColor(name); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = font(r * .62, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(initials(name), x, y + 2);
    }

    function legCard(ctx, t, i) {
      const leg = legs[i];
      const m = leg.match, s = leg.selection;
      const enter = ease(t / .55), exit = ease((t - (TL - .4)) / .4);
      const dx = (1 - enter) * 700 - exit * 700;
      const a = clamp(enter - exit, 0, 1);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(dx, 0);
      const x0 = SAFE.x0, w = SAFE.x1 - SAFE.x0;
      // Counter + league line.
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = accent; ctx.font = font(34, 900);
      ctx.fillText((i + 1) + ' / ' + legs.length, x0, 420);
      const league = fitText(ctx, (m.league && m.league.name ? m.league.name + ' · ' : '') + timeOf(m), w - 140, 32, 700, 22);
      ctx.fillStyle = '#b9d3dc'; ctx.font = font(league.size, 700); ctx.textAlign = 'right';
      ctx.fillText(league.text, x0 + w, 420);
      // Card.
      roundRect(ctx, x0, 460, w, 860, 36);
      ctx.fillStyle = 'rgba(10,30,42,.92)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = accent + 'aa'; ctx.stroke();
      // Teams.
      // Crest and name share one centre line per team.
      const hx = x0 + w * 0.25, ax = x0 + w * 0.75, nameW = w * 0.5 - 40;
      teamBadge(ctx, m.home, hx, 585, 78);
      teamBadge(ctx, m.away, ax, 585, 78);
      ctx.fillStyle = '#ffffff'; ctx.font = font(44, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('vs', x0 + w / 2, 585);
      ctx.textBaseline = 'alphabetic';
      const hn = fitText(ctx, m.home, nameW, 40, 800, 24);
      ctx.font = font(hn.size, 800); ctx.fillText(hn.text, hx, 712);
      const an = fitText(ctx, m.away, nameW, 40, 800, 24);
      ctx.font = font(an.size, 800); ctx.fillText(an.text, ax, 712);
      // Market label pill.
      const lab = fitText(ctx, C.label(s, m, lang), w - 80, 46, 900, 26);
      roundRect(ctx, x0 + 30, 760, w - 60, 100, 26); ctx.fillStyle = accent; ctx.fill();
      ctx.fillStyle = '#071820'; ctx.font = font(lab.size, 900); ctx.textBaseline = 'middle';
      ctx.fillText(lab.text, x0 + w / 2, 812);
      // Odds + probability.
      ctx.textBaseline = 'alphabetic';
      const k = ease((t - .5) / .9);
      ctx.fillStyle = '#ffffff'; ctx.font = font(110, 900); ctx.textAlign = 'left';
      ctx.fillText((1 + (s.odds - 1) * k).toFixed(2), x0 + 50, 1000);
      ctx.fillStyle = '#9fbfca'; ctx.font = font(28, 700);
      ctx.fillText(tr ? 'ORTALAMA ORAN' : 'AVERAGE ODDS', x0 + 54, 1046);
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = font(84, 900);
      ctx.fillText(pctTxt(s.p * k), x0 + w - 50, 990);
      ctx.fillStyle = '#9fbfca'; ctx.font = font(28, 700);
      ctx.fillText(tr ? 'TAHMİNİ İHTİMAL' : 'ESTIMATED CHANCE', x0 + w - 54, 1046);
      // Probability bar.
      roundRect(ctx, x0 + 50, 1075, w - 100, 22, 11); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      roundRect(ctx, x0 + 50, 1075, Math.max(22, (w - 100) * s.p * k), 22, 11); ctx.fillStyle = accent; ctx.fill();
      // Reason.
      ctx.textAlign = 'left'; ctx.fillStyle = '#e4f1f5'; ctx.font = font(34, 600);
      const lines = wrap(ctx, C.reason(s, m, lang), w - 100, 4);
      const rk = ease((t - .9) / .6);
      ctx.globalAlpha = a * rk;
      lines.forEach((ln, j) => ctx.fillText(ln, x0 + 50, 1160 + j * 44));
      ctx.restore();
    }

    function summary(ctx, t) {
      const a = fade(t, 0, TS, .35);
      ctx.save(); ctx.globalAlpha = a;
      const x0 = SAFE.x0, w = SAFE.x1 - SAFE.x0;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff'; ctx.font = font(56, 900);
      ctx.fillText(tr ? 'KUPON ÖZETİ' : 'COUPON SUMMARY', x0, 420);
      const rowH = Math.min(112, 560 / Math.max(1, legs.length));
      legs.forEach((leg, i) => {
        const k = ease((t - .15 - i * .12) / .45);
        const y = 470 + i * rowH;
        ctx.globalAlpha = a * k;
        roundRect(ctx, x0, y, w, rowH - 14, 18); ctx.fillStyle = 'rgba(10,30,42,.9)'; ctx.fill();
        const cr = Math.min(26, rowH * .24), cy = y + (rowH - 14) / 2;
        teamBadge(ctx, leg.match.home, x0 + 24 + cr, cy, cr);
        teamBadge(ctx, leg.match.away, x0 + 24 + cr * 3 + 8, cy, cr);
        const tx = x0 + 24 + cr * 4 + 24;
        const teams = fitText(ctx, leg.match.home + ' – ' + leg.match.away, x0 + w - 150 - tx, Math.min(32, rowH * .32), 800, 18);
        ctx.fillStyle = '#ffffff'; ctx.font = font(teams.size, 800); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(teams.text, tx, y + rowH * .38);
        const sl = fitText(ctx, C.shortLabel(leg.selection, leg.match, lang), x0 + w - 150 - tx, Math.min(28, rowH * .28), 700, 16);
        ctx.fillStyle = accent; ctx.font = font(sl.size, 700);
        ctx.fillText(sl.text, tx, y + rowH * .72);
        ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = font(Math.min(44, rowH * .42), 900);
        ctx.fillText(leg.selection.odds.toFixed(2), x0 + w - 24, y + rowH * .6);
      });
      ctx.globalAlpha = a;
      const k = ease((t - .6) / 1.2);
      const yb = 470 + legs.length * rowH + 30;
      roundRect(ctx, x0, yb, w, 220, 30); ctx.fillStyle = accent; ctx.fill();
      ctx.fillStyle = '#071820'; ctx.textAlign = 'left'; ctx.font = font(32, 800);
      ctx.fillText(tr ? 'TOPLAM ORAN' : 'TOTAL ODDS', x0 + 36, yb + 62);
      ctx.font = font(104, 900);
      ctx.fillText((1 + (coupon.totalOdds - 1) * k).toFixed(2), x0 + 30, yb + 172);
      ctx.textAlign = 'right'; ctx.font = font(32, 800);
      ctx.fillText(tr ? 'TUTMA İHTİMALİ' : 'HIT CHANCE', x0 + w - 36, yb + 62);
      ctx.font = font(84, 900);
      ctx.fillText('~' + pctTxt(coupon.hitChance * k), x0 + w - 30, yb + 168);
      ctx.textAlign = 'center'; ctx.fillStyle = '#b9d3dc'; ctx.font = font(28, 600);
      const asOf = tr ? 'Oranlar piyasa ortalamasıdır' : 'Average market odds';
      const f = fitText(ctx, asOf, w, 28, 600, 20);
      ctx.font = font(f.size, 600);
      ctx.fillText(f.text, x0 + w / 2, yb + 275);
      ctx.restore();
    }

    function outro(ctx, t) {
      const a = fade(t, 0, T_OUTRO + 1, .35);
      ctx.save(); ctx.globalAlpha = a;
      const cx = (SAFE.x0 + SAFE.x1) / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff'; ctx.font = font(64, 900);
      ctx.fillText(tr ? 'Sorumlu oyna.' : 'Play responsibly.', cx, 760);
      ctx.fillStyle = '#cfe6ee'; ctx.font = font(36, 600);
      const lines = tr
        ? ['Bu video istatistiksel bir analizdir;', 'kesin sonuç veya kazanç vaadi içermez.', 'Oranlar değişebilir. +18']
        : ['This video is a statistical analysis;', 'it promises no result or winnings.', 'Odds can change. 18+'];
      lines.forEach((l, i) => ctx.fillText(l, cx, 860 + i * 54));
      ctx.fillStyle = accent; ctx.font = font(48, 900);
      ctx.fillText('next90sim', cx, 1120);
      ctx.restore();
    }

    function draw(ctx, t) {
      t = clamp(t, 0, duration);
      ctx.save();
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
      background(ctx, t);
      header(ctx);
      if (t < tLegs) (body ? tierCard : intro)(ctx, t);
      else if (t < tSummary) { const i = Math.min(legs.length - 1, Math.floor((t - tLegs) / TL)); legCard(ctx, t - tLegs - i * TL, i); }
      else if (t < tOutro) summary(ctx, t - tSummary);
      else outro(ctx, t - tOutro);
      if (t < tOutro) footer(ctx);
      ctx.restore();
    }

    /* Sound cues (seconds): moments the soundtrack accents (card whoosh, odds pop, probability rise, totals). */
    const cues = [{ t: 0, kind: body ? 'tier' : 'intro', tier: coupon.tier }];
    if (!body) cues.push({ t: .7, kind: 'pill', tier: coupon.tier });
    legs.forEach((leg, i) => {
      const t0 = tLegs + i * TL;
      cues.push({ t: t0, kind: 'card', tier: coupon.tier }, { t: t0 + .5, kind: 'odds', tier: coupon.tier, odds: leg.selection.odds }, { t: t0 + .9, kind: 'prob', tier: coupon.tier, p: leg.selection.p });
    });
    cues.push({ t: tSummary, kind: 'card', tier: coupon.tier });
    legs.forEach((leg, i) => cues.push({ t: tSummary + .15 + i * .12, kind: 'tick', tier: coupon.tier }));
    cues.push({ t: tSummary + .6, kind: 'count', tier: coupon.tier, until: tSummary + 1.8 }, { t: tSummary + 1.8, kind: 'chime', tier: coupon.tier });
    if (!body) cues.push({ t: tOutro, kind: 'outro', tier: coupon.tier });
    return { duration, draw, background, header, footer, intro, outro, cues, tiers: [{ t: 0, tier: coupon.tier }], sections: { intro: [0, tLegs], legs: [tLegs, tSummary], summary: [tSummary, tOutro], outro: [tOutro, duration] } };
  }

  /* One video with several coupons in the order chosen by the user: shared intro, then per coupon an opener card, its
   * match cards and its summary; a side-by-side comparison when there is more than one; one shared outro. */
  function createShow(spec) {
    const coupons = (spec.coupons || (spec.coupon ? [spec.coupon] : [])).filter(Boolean);
    if (!coupons.length) return null;
    if (coupons.length === 1) return create(Object.assign({}, spec, { coupon: coupons[0], coupons: undefined }));
    const lang = spec.lang === 'en' ? 'en' : 'tr', tr = lang === 'tr';
    const first = create(Object.assign({}, spec, { coupon: coupons[0], coupons: undefined }));
    const parts = coupons.map((c, i) => create(Object.assign({}, spec, { coupon: c, coupons: undefined, part: 'body', sectionLabel: (tr ? 'KUPON ' : 'COUPON ') + (i + 1) + ' / ' + coupons.length })));
    const NEUTRAL = '#7fd3f5';
    const neutral = create(Object.assign({}, spec, { coupon: Object.assign({}, coupons[0], { tier: 'mix' }), coupons: undefined }));
    const starts = [];
    let t = T_INTRO;
    for (const p of parts) { starts.push(t); t += p.duration; }
    const tCompare = t, tOutro = tCompare + T_COMPARE, duration = tOutro + T_OUTRO;
    const pill = tr ? coupons.length + ' KUPON' : coupons.length + ' COUPONS';

    function header(ctx, accent) {
      const y = SAFE.y0 + 10;
      if (spec.logo && spec.logo.complete !== false && spec.logo.width) ctx.drawImage(spec.logo, SAFE.x0, y, 64, 64);
      ctx.fillStyle = '#e8f4f8'; ctx.font = font(34, 800); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText('next90sim', SAFE.x0 + (spec.logo && spec.logo.width ? 80 : 0), y + 32);
      ctx.font = font(28, 800);
      const w = ctx.measureText(pill).width + 48;
      roundRect(ctx, SAFE.x1 - w, y + 8, w, 50, 25); ctx.fillStyle = accent; ctx.fill();
      ctx.fillStyle = '#071820'; ctx.textAlign = 'center'; ctx.fillText(pill, SAFE.x1 - w / 2, y + 34);
      ctx.textAlign = 'left';
    }
    function intro(ctx, t) {
      const a = fade(t, 0, T_INTRO, .35);
      ctx.save(); ctx.globalAlpha = a;
      const cx = (SAFE.x0 + SAFE.x1) / 2;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const k = ease(t / .7);
      ctx.fillStyle = NEUTRAL; ctx.font = font(36, 800);
      ctx.fillText(spec.dateLabel || '', cx, 560 - (1 - k) * 40);
      const multi = coupons.some(c => C.spansDays(c));
      const title = multi ? (tr ? ['HAFTANIN', 'MAÇ ANALİZİ'] : ['MATCH ANALYSIS', 'OF THE WEEK']) : (tr ? ['GÜNÜN', 'MAÇ ANALİZİ'] : ['MATCH ANALYSIS', 'OF THE DAY']);
      ctx.fillStyle = '#ffffff';
      title.forEach((line, i) => {
        const kk = ease((t - .15 - i * .15) / .6);
        const f = fitText(ctx, line, SAFE.x1 - SAFE.x0, 112, 900, 70);
        ctx.font = font(f.size, 900); ctx.globalAlpha = a * kk;
        ctx.fillText(f.text, cx, 700 + i * 125 + (1 - kk) * 40);
      });
      const pw = SAFE.x1 - SAFE.x0, gap = 18, n = coupons.length, bw = (pw - gap * (n - 1)) / n;
      coupons.forEach((c, i) => {
        ctx.globalAlpha = a * ease((t - .7 - i * .15) / .45);
        const x = SAFE.x0 + i * (bw + gap);
        roundRect(ctx, x, 930, bw, 92, 46); ctx.fillStyle = ACCENT[c.tier] || NEUTRAL; ctx.fill();
        const f = fitText(ctx, up(C.tierName(c.tier, lang), lang), bw - 30, 40, 900, 22);
        ctx.fillStyle = '#071820'; ctx.font = font(f.size, 900); ctx.fillText(f.text, x + bw / 2, 990);
      });
      ctx.globalAlpha = a * ease((t - 1.2) / .5);
      ctx.fillStyle = '#cfe6ee'; ctx.font = font(38, 600);
      const ids = new Set(); coupons.forEach(c => c.legs.forEach(l => ids.add(l.match.id)));
      ctx.fillText(ids.size + (tr ? ' maç · ' + n + ' farklı risk seviyesi' : (ids.size === 1 ? ' match' : ' matches') + ' · ' + n + ' risk levels'), cx, 1110);
      ctx.restore();
    }
    function compare(ctx, t) {
      const a = fade(t, 0, T_COMPARE, .35);
      ctx.save(); ctx.globalAlpha = a;
      const x0 = SAFE.x0, w = SAFE.x1 - SAFE.x0;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#ffffff'; ctx.font = font(56, 900);
      ctx.fillText(tr ? 'KARŞILAŞTIRMA' : 'COMPARISON', x0, 420);
      ctx.fillStyle = '#b9d3dc'; ctx.font = font(30, 700);
      ctx.fillText(tr ? 'Oran yükseldikçe tutma ihtimali düşer' : 'Higher odds, lower hit chance', x0, 472);
      const rowH = Math.min(250, 760 / coupons.length);
      coupons.forEach((c, i) => {
        const k = ease((t - .2 - i * .2) / .5);
        ctx.globalAlpha = a * k;
        const y = 520 + i * rowH, acc = ACCENT[c.tier] || NEUTRAL;
        roundRect(ctx, x0, y, w, rowH - 24, 28); ctx.fillStyle = 'rgba(10,30,42,.92)'; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = acc; ctx.stroke();
        const mid = y + (rowH - 24) / 2;
        ctx.fillStyle = acc; ctx.font = font(Math.min(44, rowH * .2), 900); ctx.textAlign = 'left';
        ctx.fillText(up(C.tierName(c.tier, lang), lang), x0 + 32, mid - rowH * .08);
        ctx.fillStyle = '#cfe6ee'; ctx.font = font(Math.min(30, rowH * .14), 700);
        ctx.fillText(c.legs.length + (tr ? ' maç' : (c.legs.length === 1 ? ' match' : ' matches')), x0 + 32, mid + rowH * .14);
        ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = font(Math.min(70, rowH * .3), 900);
        ctx.fillText(c.totalOdds.toFixed(2), x0 + w - 250, mid + rowH * .1);
        ctx.fillStyle = acc; ctx.font = font(Math.min(56, rowH * .26), 900);
        ctx.fillText('~' + (tr ? '%' + Math.round(c.hitChance * 100) : Math.round(c.hitChance * 100) + '%'), x0 + w - 32, mid + rowH * .1);
      });
      ctx.globalAlpha = a;
      ctx.textAlign = 'center'; ctx.fillStyle = '#b9d3dc'; ctx.font = font(28, 600);
      ctx.fillText(tr ? 'Oranlar piyasa ortalamasıdır' : 'Average market odds', x0 + w / 2, 520 + coupons.length * rowH + 30);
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
      header(ctx, NEUTRAL);
      if (t < T_INTRO) intro(ctx, t);
      else if (t < tOutro) compare(ctx, t - tCompare);
      else neutral.outro(ctx, t - tOutro);
      if (t < tOutro) first.footer(ctx);
      ctx.restore();
    }
    const sections = { intro: [0, T_INTRO], coupons: starts.map((s0, j) => [s0, s0 + parts[j].duration]), compare: [tCompare, tOutro], outro: [tOutro, duration] };
    const cues = [{ t: 0, kind: 'intro', tier: coupons[0].tier }];
    coupons.forEach((c, i) => cues.push({ t: .7 + i * .15, kind: 'pill', tier: c.tier }));
    parts.forEach((p, j) => { for (const c of p.cues) cues.push(Object.assign({}, c, { t: c.t + starts[j] })); });
    cues.push({ t: tCompare, kind: 'card', tier: 'mix' });
    coupons.forEach((c, i) => cues.push({ t: tCompare + .2 + i * .2, kind: 'tick', tier: c.tier }));
    cues.push({ t: tCompare + 1, kind: 'chime', tier: 'mix' }, { t: tOutro, kind: 'outro', tier: 'mix' });
    const tiers = [{ t: 0, tier: coupons[0].tier }].concat(starts.map((s0, j) => ({ t: s0, tier: coupons[j].tier })), [{ t: tCompare, tier: 'mix' }]);
    return { duration, draw, sections, coupons, cues, tiers };
  }

  return { create, createShow, W, H, SAFE, ACCENT, PACE, timing: { T_INTRO, T_LEG, T_SUMMARY, T_OUTRO, T_TIER, T_COMPARE } };
});
