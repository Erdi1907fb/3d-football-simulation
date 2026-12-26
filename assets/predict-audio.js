/* V323 Skor Tahmini · 90 Dakika — soundtrack. V324: no synthesised crowd any more — the site's own recordings only:
 * the default supporters bed (PULSE_AUDIO.ambient) under the whole video and the goal cheer (PULSE_AUDIO.goal) on every
 * goal, at a calm studio level. V421: single matches play one real recording around each goal (crowd-goal.mp3);
 * plus the site's referee whistles (kick-off, half time, full time). V426 (user request):
 * the site's near-miss reaction after a big chance and a stand booing after a goal is ruled out by VAR.
 * V432 (user request): when the visitors score, the home crowd falls silent and only the far away end is heard. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90PredictAudio = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RATE = 48000;
  /* crowd-goal.mp3: silence, murmur from 0.6 s, build-up from 2 s, the crowd erupts at 4.1 s. That moment is
   * always placed on the frame where the ball crosses the line. */
  const ROAR = 4.1, CHEER = 5.6;
  /* The near-miss recording goes on with the other end celebrating a goal (from 2.45 s to its end);
   * the late part of the goal recording, heard from just as far away, lets that cheer die down naturally.
   * Both sides' celebrations last equally long: CHEER, the length the user settled on by ear (V434). */
  const AWAY = { from: 2.45, gap: .4, shout: 3.45, join: 2.3, tail: 8.5, length: CHEER - .4 };
  function goalWindows(spec) {
    const stops = spec.cues.filter(c => /^whistle(Half|Full|Foul)$/.test(c.kind)).map(c => c.t).sort((a, b) => a - b);
    // Missed chances use the same build-up and held breath, but the recording leaves before its roar.
    const full = [...spec.crowd.hush.map(at => ({ at, away: !!spec.miss && !!(spec.crowd.away || []).includes(at) })), ...(spec.crowd.misses || []).map(at => ({ at, miss: true }))].sort((a, b) => a.at - b.at), windows = [];
    for (const [i, { at, miss, away }] of full.entries()) {
      const before = windows[i - 1];
      // Goals in quick succession: the first one keeps its cheer, the next enters later in the recording.
      const start = Math.max(0, at - ROAR, before ? Math.min(at - .25, before.at + 1.9) : 0);
      const stop = stops.find(t => t > at + .05) ?? Infinity;
      let end = Math.min(spec.duration, at + (miss ? 2.3 : CHEER), away ? Infinity : spec.anticipation.duration - ROAR + at);
      if (stop < end) end = Math.max(at + .3, stop + .25);
      if (before && before.end > start) before.end = Math.max(before.at + .3, start + .35);
      windows.push(miss ? { at, start, end, miss } : away ? { at, start, end, away } : { at, start, end });
    }
    return windows;
  }
  function goalRecording(ctx, out, spec, { at, start, end, miss, away }) {
    const src = ctx.createBufferSource(); src.buffer = spec.anticipation;
    const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 0.5;
    const strike = Math.max(start + .1, at - .45), quiet = at - start < 1;
    // The recording's own rise is kept; the murmur is only lifted enough to be heard on a phone.
    const curve = [[-3.4, 5.5], [-2.1, 4.2], [-1.3, 2], [-.6, 1.5]].filter(p => at + p[0] > start + .06 && at + p[0] < strike);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(curve.length ? curve[0][1] : quiet ? .5 : 1.3, start + Math.min(.5, (strike - start) * .6));
    for (const [d, v] of curve) if (at + d > start + .5) g.gain.linearRampToValueAtTime(v, at + d);
    // Held breath while the shot is in the air: quieter and muffled, never digital silence.
    g.gain.setValueAtTime(curve.length ? curve.at(-1)[1] : quiet ? .5 : 1.3, strike);
    g.gain.linearRampToValueAtTime(.22, strike + (at - strike) * .55);
    if (miss || away) {
      const cut = Math.min(end, at + .02);
      g.gain.setValueAtTime(.22, Math.max(strike + .01, cut - .1)); g.gain.linearRampToValueAtTime(0.0001, cut);
      fl.frequency.setValueAtTime(12000, start); fl.frequency.setValueAtTime(12000, strike);
      fl.frequency.exponentialRampToValueAtTime(900, strike + (at - strike) * .55);
      src.connect(fl); fl.connect(g); g.connect(out);
      src.start(start, Math.max(0, ROAR - (at - start))); src.stop(cut); return;
    }
    g.gain.setValueAtTime(.22, at - .03);
    g.gain.linearRampToValueAtTime(.82, at + .12);
    const fade = Math.min(2.2, (end - at) * .55);
    g.gain.setValueAtTime(.82, Math.max(at + .13, end - fade)); g.gain.linearRampToValueAtTime(0.0001, end);
    fl.frequency.setValueAtTime(12000, start); fl.frequency.setValueAtTime(12000, strike);
    fl.frequency.exponentialRampToValueAtTime(900, strike + (at - strike) * .55);
    fl.frequency.setValueAtTime(900, at - .03); fl.frequency.exponentialRampToValueAtTime(14000, at + .1);
    src.connect(fl); fl.connect(g); g.connect(out);
    src.start(start, Math.max(0, ROAR - (at - start))); src.stop(end);
  }
  /* The visitors' supporters: a small group at the far end. The recording keeps its level, but arrives from one side,
   * without the closeness of the low end and with the echo of an otherwise quiet ground. */
  function awayEnd(ctx, out, spec, at, end, level) {
    const stop = Math.min(end, at + AWAY.length), span = stop - at;
    if (span <= .3) return;
    const node = (type, f, gain = 0, q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = gain; n.Q.value = q; return n; };
    const src = ctx.createBufferSource(), g = ctx.createGain(), shout = Math.min(stop, at + AWAY.shout, at + spec.miss.duration - AWAY.from); src.buffer = spec.miss;
    const voice = ctx.createGain(), lasting = spec.anticipation && stop > at + AWAY.join + .6;
    voice.gain.setValueAtTime(1, at);
    if (lasting) { voice.gain.setValueAtTime(1, at + AWAY.join); voice.gain.linearRampToValueAtTime(0.0001, shout); }
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(level, at + .28);
    const last = lasting ? stop : shout;
    g.gain.setValueAtTime(level, last - Math.min(2.2, (last - at) * .45)); g.gain.linearRampToValueAtTime(0.0001, last);
    const far = [node('highpass', 210), node('peaking', 1300, 2.5, .8), node('lowpass', 4800, 0, .5)];
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) pan.pan.value = .38;
    const chain = [src, voice, ...far, g, ...(pan ? [pan] : [])]; chain.reduce((a, b) => (a.connect(b), b));
    chain.at(-1).connect(out);
    let seed = 11; const len = Math.ceil(RATE * 1.1), ir = ctx.createBuffer(2, len, RATE);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = Math.ceil(RATE * .035); i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741823.5 - 1) * Math.exp(-i / (RATE * .26)); } }
    const room = ctx.createConvolver(), wet = ctx.createGain(); room.buffer = ir; wet.gain.value = .42;
    g.connect(room); room.connect(wet); wet.connect(out);
    src.start(at, AWAY.from); src.stop(shout);
    if (!lasting) return;
    const rest = ctx.createBufferSource(), swell = ctx.createGain(), from = at + AWAY.join; rest.buffer = spec.anticipation;
    swell.gain.setValueAtTime(0.0001, from); swell.gain.linearRampToValueAtTime(1, Math.min(stop, from + 1.1));
    rest.connect(swell); swell.connect(far[0]); rest.start(from, AWAY.tail); rest.stop(stop);
  }
  function restlessSpells(spec, shots, boos = []) {
    if (!spec.boo || !spec.crowd?.restless) return [];
    return spec.crowd.restless.map(r => {
      const limit = [...shots.filter(w => w.at > r.t).map(w => w.start + .5), ...boos.filter(w => w.end > r.t).map(w => w.start), ...(spec.cues || []).filter(c => /^whistle/.test(c.kind) && c.t > r.t).map(c => c.t)];
      // After a goal the cheer comes first.
      const from = Math.max(r.t, ...shots.filter(w => w.at <= r.t && w.end > r.t).map(w => w.end - .8));
      return { start: from, end: Math.min(r.end, ...limit), level: r.level, min: r.min };
    }).filter(r => r.end - r.start >= 1.4);
  }
  // The ball being struck: a short soft thump with a little leather click.
  // `heavy`: the two badges meeting at the start, a deeper and longer thud than a boot on the ball.
  function ballStrike(ctx, out, t, heavy = false) {
    const long = heavy ? .42 : .17;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(heavy ? 120 : 165, t); o.frequency.exponentialRampToValueAtTime(heavy ? 42 : 58, t + (heavy ? .2 : .09));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(heavy ? .8 : .5, t + .004); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + long + .01);
    const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(RATE * .03), RATE), d = b.getChannelData(0);
    let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741823.5 - 1) * Math.exp(-i / (RATE * .005)); }
    const f = ctx.createBiquadFilter(), ng = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .7; ng.gain.value = .3;
    n.buffer = b; n.connect(f); f.connect(ng); ng.connect(out); n.start(t);
  }
  // Two badges knock together: short, dry and quiet, because a board has up to ten of them within a second.
  function clack(ctx, out, t, step) {
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.34, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .13); g.connect(out);
    for (const [f, k] of [[210, .8], [540, .5], [1270, .22]]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = f * (1 + .045 * (step || 0)); v.gain.value = k; o.connect(v); v.connect(g); o.start(t); o.stop(t + .14); }
  }
  // Camera shutter: two clicks a tenth of a second apart.
  function shutter(ctx, out, t) {
    let seed = 91;
    for (const [at, level, tone] of [[0, 1.9, 2600], [.095, 1.4, 1800]]) {
      const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(RATE * .05), RATE), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741823.5 - 1) * Math.exp(-i / (RATE * .009)); }
      const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = tone; f.Q.value = .8; g.gain.value = level; n.buffer = b; n.connect(f); f.connect(g); g.connect(out); n.start(t + at);
    }
  }
  // Overlap the end of the loop with its beginning, so the bed never clicks or jumps in level.
  function seamless(ctx, buf) {
    const x = Math.floor(Math.min(1.5, buf.duration / 4) * buf.sampleRate), skip = Math.floor(.05 * buf.sampleRate), n = buf.length - 2 * skip - x;
    if (n < x * 2) return buf;
    const out = ctx.createBuffer(buf.numberOfChannels, n, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const a = buf.getChannelData(c), b = out.getChannelData(c);
      for (let i = 0; i < n; i++) b[i] = i < x ? a[skip + i] * Math.sqrt(i / x) + a[skip + n + i] * Math.sqrt(1 - i / x) : a[skip + i];
    }
    return out;
  }
  /* spec: { duration, cues:[{t, kind}], whistles:{whistleStart, whistleHalf, whistleFull}, ambient, goal } (AudioBuffers) */
  async function render(spec, OfflineCtx) {
    const Ctx = OfflineCtx || (typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : null);
    if (!Ctx) return null;
    const dur = Math.max(1, spec.duration);
    const ctx = new Ctx(2, Math.ceil(RATE * dur), RATE);
    const master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    // Supporters bed. The recording is dark and boxy, so it is opened up instead of being low-passed:
    // rumble and the 300 Hz boom come down, voices and air come up. The loop seam is cross-faded.
    const JOIN = .5, LEVEL = { bed: 0.2, goal: 0.34, miss: 1.1, boo: 0.6, away: .72, awayBoard: .5, restless: .4 };
    // Single match: one real recording carries the whole goal (murmur, build-up, held breath, roar).
    const shots = spec.crowd && spec.anticipation ? goalWindows(spec) : [];
    // The protest after a disallowed goal; it makes way when the next attack builds up.
    const boos = spec.boo ? (spec.cues || []).filter(c => c.kind === 'boo').map(c => {
      const next = shots.find(w => w.at > c.t && w.start < c.t + spec.boo.duration);
      return { start: c.t, end: Math.min(dur, c.t + spec.boo.duration, next ? Math.max(c.t + 1.2, next.start + .4) : Infinity) };
    }) : [];
    /* Home supporters losing patience: the same stand as after a VAR call, but far quieter, from across the ground,
     * rising slowly. It steps aside for the build-up of an attack, a protest and every whistle. */
    const murmurs = restlessSpells(spec, shots, boos);
    if (spec.ambient) {
      const src = ctx.createBufferSource(); src.buffer = seamless(ctx, spec.ambient); src.loop = true;
      const tone = [['highpass', 85, 0, .7], ['peaking', 290, -5, .9], ['peaking', 1700, 3.5, .7], ['highshelf', 3000, 8, 0], ['lowpass', 10500, 0, .5]].map(([type, f, gain, q]) => {
        const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = gain; if (q) n.Q.value = q; return n;
      });
      const g = ctx.createGain(); g.gain.setValueAtTime(LEVEL.bed * JOIN, 0); g.gain.linearRampToValueAtTime(LEVEL.bed, 1.6);
      g.gain.setValueAtTime(LEVEL.bed, Math.max(1.7, dur - 2.2)); g.gain.linearRampToValueAtTime(LEVEL.bed * JOIN, dur);
      if (spec.crowd) {
        // Single match: the bed breathes with the pressure and leaves the stage to the goal recording.
        const { level, step, hush } = spec.crowd, end = Math.max(1.7, dur - 2.2);
        g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(LEVEL.bed * JOIN, 0);
        let smooth = level[0];
        for (let i = 1; i < level.length && i * step < dur; i++) {
          const t = i * step;
          smooth += (level[i] - smooth) * (level[i] > smooth ? 0.28 : 0.1);
          let v = 0.12 + 0.16 * smooth;
          // The film ends at the level it starts with, so a repeat has no hole in the sound.
          const rim = Math.min(t / 1.2, t > end ? Math.max(0, (dur - t) / (dur - end)) : 1);
          if (rim < 1) v = LEVEL.bed * JOIN * (1 - rim) + v * rim;
          // After an away goal the home end needs a moment longer, over a stunned murmur.
          for (const w of shots) if (t > w.start && t < w.end) v *= Math.max(w.away && t > w.at ? .1 : 0, 1 - (t - w.start) / .7, 1 - (w.end - t) / (w.away ? 2.6 : 1.7));
          for (const w of boos) if (t > w.start && t < w.end) v *= Math.max(0, 1 - (t - w.start) / .3, 1 - (w.end - t) / 1.2);
          for (const w of murmurs) if (t > w.start && t < w.end) v *= 1 - .38 * Math.min(1, (t - w.start) / .8, (w.end - t) / .8);
          if (!shots.length && hush.some(h => t > h - 0.501 && t < h - 0.001)) v = 0.004;
          g.gain.linearRampToValueAtTime(Math.max(0.0001, v), t);
        }
      }
      tone.reduce((from, n) => (from.connect(n), n), src).connect(g); g.connect(master); src.start(0);
    }
    for (const w of shots) { goalRecording(ctx, master, spec, w); if (w.away) awayEnd(ctx, master, spec, w.at + AWAY.gap, w.end, LEVEL.away); }
    for (const w of murmurs) {
      const total = w.end - w.start, piece = spec.boo.duration, lap = .7, g = ctx.createGain(), peak = LEVEL.restless * w.level;
      const far = [['highpass', 260], ['lowpass', 5200]].map(([type, f]) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = .6; return n; });
      g.gain.setValueAtTime(0.0001, w.start); g.gain.linearRampToValueAtTime(peak, w.start + Math.min(1.1, total * .45));
      g.gain.setValueAtTime(peak, w.end - Math.min(.9, total * .35)); g.gain.linearRampToValueAtTime(0.0001, w.end);
      far[0].connect(far[1]); far[1].connect(g); g.connect(master);
      for (let at = w.start; at < w.end - .2; at += piece - lap) {
        const src = ctx.createBufferSource(), join = ctx.createGain(), last = Math.min(w.end, at + piece); src.buffer = spec.boo;
        join.gain.setValueAtTime(at > w.start ? 0.0001 : 1, at); if (at > w.start) join.gain.linearRampToValueAtTime(1, at + lap);
        if (last < w.end) { join.gain.setValueAtTime(1, last - lap); join.gain.linearRampToValueAtTime(0.0001, last); }
        src.connect(join); join.connect(far[0]); src.start(at); src.stop(last);
      }
    }
    const stops=(spec.cues||[]).filter(c=>c.shootout||c.kind==='whistleHalf'||c.kind==='whistleFull'||c.kind==='whistleFoul').map(c=>c.t);
    for (const c of spec.cues || []) {
      if (c.t >= dur) continue;
      if (c.kind === 'goal') {
        // The site's goal cheer, softened: gentle attack, low-passed, faded out after ~3 s.
        if (!spec.goal) continue;
        const shot = shots.find(w => Math.abs(w.at - c.t) < 1e-6), own = !!shot;
        if (shot?.away) continue;
        const src = ctx.createBufferSource(); src.buffer = spec.goal;
        const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 5200; fl.Q.value = 0.5;
        const nextStop=Math.min(Infinity,...stops.filter(t=>t>c.t));
        const end=Math.min(dur,c.t+3.4,c.t+spec.goal.duration,nextStop-.12);
        if(end<=c.t)continue;
        // Several grounds on one board: no silence to play with, only the smaller, distant cheer.
        if(c.away&&spec.miss){awayEnd(ctx,master,spec,c.t,end,LEVEL.awayBoard);continue}
        // Under the real roar the site's own cheer is only a second layer.
        const span=end-c.t,g=ctx.createGain(),peak=own?LEVEL.goal*.5:LEVEL.goal;
        g.gain.setValueAtTime(0,c.t);
        g.gain.linearRampToValueAtTime(peak,c.t+Math.min(.35,span*.25));
        g.gain.setValueAtTime(peak,end-Math.min(1.4,span*.42));
        g.gain.linearRampToValueAtTime(0,end);
        src.connect(fl); fl.connect(g); g.connect(master); src.start(c.t); src.stop(end);
      } else if (c.kind === 'miss') {
        // The site's own near-miss reaction. Silent until .18 s; from 2.1 s on the other end celebrates a goal, so it stops before that.
        if (!spec.miss) continue;
        const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = spec.miss;
        const end = Math.min(dur, c.t + 1.9), span = end - c.t;
        if (span <= .1) continue;
        g.gain.setValueAtTime(0.0001, c.t); g.gain.linearRampToValueAtTime(LEVEL.miss, c.t + .09);
        g.gain.setValueAtTime(LEVEL.miss, end - Math.min(.7, span * .5)); g.gain.linearRampToValueAtTime(0.0001, end);
        src.connect(g); g.connect(master); src.start(c.t, .18); src.stop(end);
      } else if (c.kind === 'boo') {
        // VAR took the goal back: a real stand booing and whistling. The cut ends before a close whistle in the recording.
        if (!spec.boo) continue;
        const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = spec.boo;
        const end = boos.find(w => w.start === c.t).end, span = end - c.t;
        if (span <= .1) continue;
        g.gain.setValueAtTime(0.0001, c.t); g.gain.linearRampToValueAtTime(LEVEL.boo, c.t + .12);
        g.gain.setValueAtTime(LEVEL.boo, end - Math.min(1, span * .4)); g.gain.linearRampToValueAtTime(0.0001, end);
        src.connect(g); g.connect(master); src.start(c.t); src.stop(end);
      } else if (c.kind === 'strike') {
        if (shots.length) ballStrike(ctx, master, c.t);
      } else if (c.kind === 'clash') {
        ballStrike(ctx, master, c.t, true);
      } else if (c.kind === 'clack') {
        clack(ctx, master, c.t, c.step);
      } else if (c.kind === 'shutter') {
        shutter(ctx, master, c.t);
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
  return { render, RATE, ROAR, AWAY, goalWindows, restlessSpells };
});
