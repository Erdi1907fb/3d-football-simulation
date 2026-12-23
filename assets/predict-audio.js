/* V323 Skor Tahmini · 90 Dakika — soundtrack. V324: no synthesised crowd any more — the site's own recordings only:
 * the default supporters bed (PULSE_AUDIO.ambient) under the whole video and the goal cheer (PULSE_AUDIO.goal) on every
 * goal, both softened (low-pass, low level, slow fades) for a calm, "chill" studio feel rather than a live stadium;
 * plus the site's referee whistles (kick-off, half time, full time). No miss/anger sounds. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90PredictAudio = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RATE = 48000;
  /* spec: { duration, cues:[{t, kind}], whistles:{whistleStart, whistleHalf, whistleFull}, ambient, goal } (AudioBuffers) */
  async function render(spec, OfflineCtx) {
    const Ctx = OfflineCtx || (typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : null);
    if (!Ctx) return null;
    const dur = Math.max(1, spec.duration);
    const ctx = new Ctx(2, Math.ceil(RATE * dur), RATE);
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    // Calm supporters bed: the site's default crowd loop, low-passed and kept low and steady.
    const LEVEL = { bed: 0.2, goal: 0.34 };
    if (spec.ambient) {
      const src = ctx.createBufferSource(); src.buffer = spec.ambient; src.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1900; fl.Q.value = 0.5;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(LEVEL.bed, 1.6);
      g.gain.setValueAtTime(LEVEL.bed, Math.max(1.7, dur - 2.2)); g.gain.linearRampToValueAtTime(0.0001, dur);
      if (spec.crowd) {
        // Single match: the same calm loop breathes with the pressure (never far above its usual level) and stops
        // for half a second before the ball goes in.
        const { level, step, hush } = spec.crowd, end = Math.max(1.7, dur - 2.2);
        g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(0.0001, 0);
        fl.frequency.setValueAtTime(1500, 0);
        let smooth = level[0];
        for (let i = 1; i < level.length && i * step < dur; i++) {
          const t = i * step;
          smooth += (level[i] - smooth) * (level[i] > smooth ? 0.28 : 0.1);
          let v = 0.1 + 0.23 * smooth;
          if (t < 1.2) v *= t / 1.2;
          if (t > end) v *= Math.max(0, (dur - t) / (dur - end));
          if (hush.some(h => t > h - 0.501 && t < h - 0.001)) v = 0.004;
          g.gain.linearRampToValueAtTime(Math.max(0.0001, v), t);
          fl.frequency.linearRampToValueAtTime(1450 + 1250 * smooth, t);
        }
      }
      src.connect(fl); fl.connect(g); g.connect(master); src.start(0);
    }
    const stops=(spec.cues||[]).filter(c=>c.shootout||c.kind==='whistleHalf'||c.kind==='whistleFull'||c.kind==='whistleFoul').map(c=>c.t);
    for (const c of spec.cues || []) {
      if (c.t >= dur) continue;
      if (c.kind === 'goal') {
        // The site's goal cheer, softened: gentle attack, low-passed, faded out after ~3 s.
        if (!spec.goal) continue;
        const src = ctx.createBufferSource(); src.buffer = spec.goal;
        const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2600; fl.Q.value = 0.5;
        const nextStop=Math.min(Infinity,...stops.filter(t=>t>c.t));
        const end=Math.min(dur,c.t+3.4,c.t+spec.goal.duration,nextStop-.12);
        if(end<=c.t)continue;
        const span=end-c.t,g=ctx.createGain();
        g.gain.setValueAtTime(0,c.t);
        g.gain.linearRampToValueAtTime(LEVEL.goal,c.t+Math.min(.35,span*.25));
        g.gain.setValueAtTime(LEVEL.goal,end-Math.min(1.4,span*.42));
        g.gain.linearRampToValueAtTime(0,end);
        src.connect(fl); fl.connect(g); g.connect(master); src.start(c.t); src.stop(end);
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
