/* V323 Skor Tahmini · 90 Dakika — soundtrack. A stadium bed synthesised with the Web Audio API (no licensed samples):
 * crowd murmur from filtered noise whose level follows the pressure of the matches on screen, short swells, a roar on
 * every goal, plus the site's own referee whistles (kick-off, half time, full time) when they are passed in.
 * Deterministic: the same video gets the same audio. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90PredictAudio = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RATE = 48000;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function noiseBuffer(ctx, sec, seed, brown) {
    const n = Math.floor(RATE * sec), b = ctx.createBuffer(2, n, RATE), r = rng(seed);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let last = 0;
      for (let i = 0; i < n; i++) { const w = r() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    }
    return b;
  }
  /* spec: { duration, cues:[{t, kind}], intensity:[per second 0..1], whistles:{whistleStart, whistleHalf, whistleFull} } */
  async function render(spec, OfflineCtx) {
    const Ctx = OfflineCtx || (typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : null);
    if (!Ctx) return null;
    const dur = Math.max(1, spec.duration);
    const ctx = new Ctx(2, Math.ceil(RATE * dur), RATE);
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    const pink = noiseBuffer(ctx, 4, 7, false), brown = noiseBuffer(ctx, 4, 11, true);
    // Crowd murmur: band-passed noise, two layers, level from intensity.
    const bed = ctx.createGain(); bed.connect(master);
    const layers = [[pink, 'bandpass', 620, 0.7, 0.22], [brown, 'lowpass', 420, 0.5, 0.6], [pink, 'bandpass', 1500, 1.2, 0.06]];
    for (const [buf, type, f, q, g] of layers) {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const gn = ctx.createGain(); gn.gain.value = g;
      src.connect(fl); fl.connect(gn); gn.connect(bed); src.start(0);
    }
    const iv = spec.intensity || [];
    bed.gain.setValueAtTime(0.0001, 0);
    bed.gain.linearRampToValueAtTime(0.5, 1.2);
    for (let s = 1; s < iv.length && s < dur; s++) bed.gain.linearRampToValueAtTime(0.35 + 0.65 * iv[s], s + 0.5);
    bed.gain.linearRampToValueAtTime(0.0001, dur);
    // Occasional swells ("ooh") on strong pressure.
    const r = rng(23);
    for (let s = 3; s < iv.length - 2 && s < dur - 2; s++) {
      if (iv[s] < 0.62 || r() > 0.35) continue;
      const src = ctx.createBufferSource(); src.buffer = pink;
      const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 2.2; fl.frequency.setValueAtTime(380, s); fl.frequency.linearRampToValueAtTime(640, s + 1.1);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.35, s + 0.5); g.gain.linearRampToValueAtTime(0.0001, s + 1.6);
      src.connect(fl); fl.connect(g); g.connect(master); src.start(s, r() * 2); src.stop(s + 1.7);
    }
    for (const c of spec.cues || []) {
      if (c.t >= dur) continue;
      if (c.kind === 'goal') {
        // Roar: wide noise burst rising in pitch, then a long tail; a soft low thump under it.
        for (const [f0, f1, q, peak] of [[500, 1100, 0.8, 1.1], [900, 2000, 1.4, 0.35]]) {
          const src = ctx.createBufferSource(); src.buffer = pink; src.loop = true;
          const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = q; fl.frequency.setValueAtTime(f0, c.t); fl.frequency.exponentialRampToValueAtTime(f1, c.t + 0.6); fl.frequency.exponentialRampToValueAtTime(f0 * 1.2, c.t + 3.2);
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, c.t); g.gain.linearRampToValueAtTime(peak, c.t + 0.28); g.gain.setTargetAtTime(0.0001, c.t + 1.0, 0.9);
          src.connect(fl); fl.connect(g); g.connect(master); src.start(c.t); src.stop(Math.min(dur, c.t + 4.5));
        }
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, c.t); o.frequency.exponentialRampToValueAtTime(45, c.t + 0.4);
        const og = ctx.createGain(); og.gain.setValueAtTime(0.5, c.t); og.gain.exponentialRampToValueAtTime(0.0001, c.t + 0.5);
        o.connect(og); og.connect(master); o.start(c.t); o.stop(c.t + 0.55);
      } else if (/^whistle/.test(c.kind)) {
        const buf = spec.whistles && spec.whistles[c.kind];
        if (buf) { const src = ctx.createBufferSource(); src.buffer = buf; const g = ctx.createGain(); g.gain.value = 0.8; src.connect(g); g.connect(master); src.start(c.t); }
        else {
          const reps = c.kind === 'whistleFull' ? 3 : c.kind === 'whistleHalf' ? 2 : 1;
          for (let k = 0; k < reps; k++) {
            const t0 = c.t + k * 0.42, len = k === reps - 1 ? 0.55 : 0.28;
            const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 2650;
            const lfo = ctx.createOscillator(); lfo.frequency.value = 32; const lg = ctx.createGain(); lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency);
            const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 2700; fl.Q.value = 6;
            const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.25, t0 + 0.02); g.gain.setValueAtTime(0.25, t0 + len - 0.05); g.gain.linearRampToValueAtTime(0.0001, t0 + len);
            o.connect(fl); fl.connect(g); g.connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + len + 0.02); lfo.stop(t0 + len + 0.02);
          }
        }
      }
    }
    return ctx.startRendering();
  }
  return { render, RATE };
});
