/* V307 Günün Kuponu — soundtrack: an original, procedurally synthesised chill lo-fi bed with soft accents placed on the
 * video's own cue list (card whoosh, odds pop, probability rise, total count-up, chime). Nothing is sampled or licensed:
 * every sound is generated here with the Web Audio API, deterministically (same video → same audio).
 * Chord colour follows the coupon on screen: low risk bright major, medium mellow, high risk minor with more tension. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90CouponAudio = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RATE = 48000, BPM = 84, BEAT = 60 / BPM, BAR = BEAT * 4;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  /* Four-bar progressions (voicings in MIDI) and bass roots per mood. */
  const MOODS = {
    low: { chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]], bass: [36, 33, 29, 31], pop: 880, chime: 1046.5 },
    medium: { chords: [[62, 65, 69, 72], [59, 62, 65, 69], [60, 64, 67, 71], [57, 60, 64, 67]], bass: [38, 31, 36, 33], pop: 784, chime: 880 },
    high: { chords: [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 62]], bass: [33, 29, 38, 28], pop: 659.3, chime: 784 },
  };
  MOODS.mix = MOODS.medium;
  MOODS.c1 = MOODS.low; MOODS.c2 = MOODS.medium; MOODS.c3 = MOODS.high; /* V312 custom coupons */

  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function moodAt(tiers, t) { let k = 'medium'; for (const x of tiers || []) if (t >= x.t - 1e-6) k = x.tier; return MOODS[k] || MOODS.medium; }

  /* Builds the soundtrack for one video. spec: {duration, cues, tiers, speed} (times in video seconds before speed-up). */
  async function render(spec, OfflineCtx) {
    const Ctx = OfflineCtx || (typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : null);
    if (!Ctx) return null;
    const speed = Math.max(1, Number(spec.speed) || 1);
    const duration = Math.max(1, spec.duration / speed);
    const cues = (spec.cues || []).map(c => Object.assign({}, c, { t: c.t / speed, until: c.until != null ? c.until / speed : undefined }));
    const tiers = (spec.tiers || []).map(x => ({ t: x.t / speed, tier: x.tier }));
    const ctx = new Ctx(2, Math.ceil(duration * RATE), RATE);
    const rand = rng(Math.round(spec.duration * 1000) + cues.length * 7919);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, 0); master.gain.linearRampToValueAtTime(.9, .35);
    master.gain.setValueAtTime(.9, Math.max(.4, duration - 1.4)); master.gain.linearRampToValueAtTime(0, duration);
    comp.connect(master); master.connect(ctx.destination);
    const music = ctx.createGain(); music.gain.value = .55;
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 3200; warm.Q.value = .4;
    music.connect(warm); warm.connect(comp);
    const sfx = ctx.createGain(); sfx.gain.value = .8; sfx.connect(comp);

    const noise = ctx.createBuffer(1, RATE * 2, RATE);
    { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1; }
    function noiseSrc(at, len) { const s = ctx.createBufferSource(); s.buffer = noise; s.start(at, rand() * 1.2, len + .05); return s; }
    function env(g, at, peak, attack, decay) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + attack + decay); }
    function osc(type, f, at, len, dest, peak, attack, decay, glideTo) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, at);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + len * .8);
      env(g, at, peak, attack, decay); o.connect(g); g.connect(dest); o.start(at); o.stop(at + attack + decay + .05);
    }

    // ---- music bed
    const tOutro = (cues.find(c => c.kind === 'outro') || { t: duration }).t;
    const drumsFrom = Math.min(3.0 / speed, duration);
    const bars = Math.ceil(duration / BAR) + 1;
    const ep = ctx.createBiquadFilter(); ep.type = 'lowpass'; ep.frequency.value = 2200; ep.connect(music);
    const pad = ctx.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 900; pad.connect(music);
    for (let b = 0; b < bars; b++) {
      const at = b * BAR; if (at >= duration) break;
      const mood = moodAt(tiers, at + .01), k = b % 4, chord = mood.chords[k];
      // Rhodes-like chord on beat 1, soft re-strike on the "and" of 3.
      for (const [off, vel] of [[0, 1], [BEAT * 2.5, .55]]) {
        chord.forEach((m, v) => {
          const s0 = at + off + v * .012;
          osc('sine', mtof(m), s0, BAR, ep, .05 * vel, .02, BAR * .9);
          osc('triangle', mtof(m) * 2, s0, .4, ep, .012 * vel, .005, .35);
        });
      }
      // Warm pad underneath.
      chord.slice(0, 3).forEach(m => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m - 12); o.detune.value = (rand() - .5) * 14; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.010, at + .6); g.gain.linearRampToValueAtTime(.0, at + BAR + .2); o.connect(g); g.connect(pad); o.start(at); o.stop(at + BAR + .3); });
      // Bass.
      const root = mtof(mood.bass[k]);
      osc('sine', root, at, BEAT * 1.6, music, .16, .01, BEAT * 1.6);
      osc('sine', root, at + BEAT * 2.5, BEAT, music, .10, .01, BEAT * 1.1);
      // Drums (laid back, swung hats) between intro and outro.
      if (at + .01 >= drumsFrom && at < tOutro - .2) {
        for (const beat of [0, 2]) { const s0 = at + beat * BEAT; osc('sine', 120, s0, .14, music, .32, .003, .32, 46); }
        for (const beat of [1, 3]) {
          const s0 = at + beat * BEAT, src = noiseSrc(s0, .2), bp = ctx.createBiquadFilter(), g = ctx.createGain();
          bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .8; env(g, s0, .09, .003, .17);
          src.connect(bp); bp.connect(g); g.connect(music);
          osc('sine', 190, s0, .08, music, .035, .002, .08);
        }
        for (let e = 0; e < 8; e++) {
          const s0 = at + e * BEAT / 2 + (e % 2 ? BEAT * .09 : 0), src = noiseSrc(s0, .06), hp = ctx.createBiquadFilter(), g = ctx.createGain();
          hp.type = 'highpass'; hp.frequency.value = 7000; env(g, s0, e % 2 ? .018 : .028, .002, .045);
          src.connect(hp); hp.connect(g); g.connect(music);
        }
      }
    }
    // Vinyl texture: faint hiss + sparse crackle.
    { const len = duration, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noise; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = .0035;
      src.connect(lp); lp.connect(g); g.connect(music); src.start(0); src.stop(len);
      for (let t = .2; t < len; t += .15 + rand() * .5) { const s = noiseSrc(t, .006), g2 = ctx.createGain(); env(g2, t, .02 + rand() * .02, .0005, .006); s.connect(g2); g2.connect(music); } }

    // ---- accents on the video's cues
    function whoosh(at, peak) {
      const src = noiseSrc(at, .5), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.setValueAtTime(320, at); bp.frequency.exponentialRampToValueAtTime(2600, at + .38);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .16); g.gain.linearRampToValueAtTime(0, at + .45);
      src.connect(bp); bp.connect(g); g.connect(sfx);
    }
    function chime(at, f, peak) { [[1, 1], [2.01, .45], [3.02, .25], [4.2, .12]].forEach(([r, a]) => osc('sine', f * r, at, 1.6, sfx, peak * a, .004, 1.5)); }
    for (const c of cues) {
      if (c.t >= duration) continue;
      const mood = MOODS[c.tier] || MOODS.medium;
      if (c.kind === 'intro') { whoosh(c.t + .05, .06); chime(c.t + .35, mood.chime, .05); }
      else if (c.kind === 'tier') { osc('sine', 62, c.t, .5, sfx, .22, .005, .5, 44); chime(c.t + .1, mood.chime, .045); }
      else if (c.kind === 'pill') osc('sine', mood.pop * 1.5, c.t, .1, sfx, .05, .003, .14);
      else if (c.kind === 'card') whoosh(c.t, .11);
      else if (c.kind === 'odds') { const f = mood.pop * (c.odds > 2.5 ? .89 : c.odds < 1.4 ? 1.12 : 1); osc('sine', f, c.t, .06, sfx, .11, .003, .2, f * 1.25); osc('triangle', f * 2, c.t, .05, sfx, .025, .002, .1); }
      else if (c.kind === 'prob') { const top = 440 + 440 * Math.max(0, Math.min(1, c.p || .5)); osc('sine', 420, c.t, .7, sfx, .028, .08, .7, top); }
      else if (c.kind === 'tick') osc('sine', 1760, c.t, .03, sfx, .035, .001, .05);
      else if (c.kind === 'count') { const end = Math.min(c.until || c.t + 1.2, duration); let i = 0; for (let t = c.t; t < end; t += .075, i++) osc('sine', 1200 + i * 45, t, .02, sfx, .02, .001, .03); }
      else if (c.kind === 'chime') chime(c.t, mood.chime, .07);
      else if (c.kind === 'outro') { chime(c.t + .1, mood.chime / 2, .06); whoosh(c.t, .05); }
    }
    const out = await ctx.startRendering();
    // Normalise to a fixed peak so the track sits at a comfortable social-video level whatever the cue density.
    let peak = 0; for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
    if (peak > 1e-4) { const k = Math.min(4, .8 / peak); for (let c = 0; c < out.numberOfChannels; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } }
    return out;
  }

  return { render, MOODS, BPM };
});
