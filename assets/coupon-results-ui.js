/* V323 Kupon Sonucu — page controller: load a coupon file (from Günün Kuponu), read iddaa's results, grade every pick,
 * let the user mark the markets the feed cannot decide, and render the "what we said, what happened" video (TR/EN). */
(function () {
  'use strict';
  const C = window.Next90Coupon, V = window.Next90CouponVideo, A = window.Next90CouponAudio, R = window.Next90CouponResults;
  const $ = id => document.getElementById(id);
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const tr = (a, b) => (en ? b : a);
  const TEXT = {
    home: ['← Ana sayfa', '← Home'], coupon: ['Günün Kuponu', 'Daily Picks'], title: ['Kupon Sonucu', 'Coupon Result'], eyebrow: ['BİZ NE DEDİK · NE OLDU', 'WHAT WE SAID · WHAT HAPPENED'],
    subtitle: ['Günün Kuponu’nda indirdiğin kupon dosyasını yükle; maç sonuçları iddaa’dan çekilir, her seçim tuttu/yattı diye işaretlenir ve Türkçe/İngilizce sonuç videosu hazırlanır.', 'Load the coupon file you downloaded on Daily Picks; results come from iddaa, every pick is marked won/lost and a Turkish/English result video is made.'],
    step1: ['1 · Kupon dosyası', '1 · Coupon file'], drop: ['Kupon dosyasını seç (next90-kupon-….json)', 'Choose the coupon file (next90-kupon-….json)'],
    step2: ['2 · Sonuçlar', '2 · Results'], check: ['Sonuçları iddaa’dan çek', 'Fetch results from iddaa'], empty: ['Önce kupon dosyasını yükle.', 'Load a coupon file first.'],
    manualNote: ['Oyuncu golü, isabetli şut, ilk gol gibi pazarları iddaa maç sonrası yayımlamaz: bu seçimleri “Tuttu / Yattı” düğmeleriyle sen işaretle. Maçlar bitmeden de bakabilirsin; biten maçlar işaretlenir.', 'iddaa does not publish player goals, shots on target, first goal and similar markets after the match: mark those picks with the Won / Lost buttons. You can check before every match is over; finished ones are graded.'],
    play: ['Oynat', 'Play'], pause: ['Durdur', 'Pause'], videoLang: ['Video dili', 'Video language'], pace: ['Video uzunluğu', 'Video length'],
    paceShort: ['Kısa', 'Short'], paceNormal: ['Normal', 'Normal'], paceLong: ['Uzun', 'Long'],
    export: ['Videoyu üret', 'Create video'], both: ['TR + EN ikisini üret', 'Create TR + EN'], cancel: ['İptal', 'Cancel'], audio: ['Müzik ve efektler', 'Music and effects'],
    download: ['Videoyu kaydet', 'Save video'], captionLabel: ['Paylaşım metni', 'Post caption'], copy: ['Metni kopyala', 'Copy caption'],
  };
  for (const el of document.querySelectorAll('[data-text]')) { const v = TEXT[el.dataset.text]; if (v) el.textContent = tr(v[0], v[1]); }
  document.documentElement.lang = en ? 'en' : 'tr';
  const canvas = $('ksCanvas'), ctx = canvas.getContext('2d');
  const logo = new Image(); logo.src = 'assets/next90sim.png';
  const status = s => { $('ksStatus').textContent = s; };
  const COLORS = { low: '#3fbf7f', medium: '#f0a830', high: '#ef6b5b', c1: '#5fb6dd', c2: '#b57ad6', c3: '#ee8a4c' };

  let file = null, feed = {}, manual = {}, graded = null, video = null, clock = 0, playing = false, last = 0, busy = false, controller = null, url = null;
  const outs = [];

  /* ---- saved coupons (kept by Günün Kuponu in this browser) */
  function savedList() { try { return JSON.parse(localStorage.getItem('next90-coupon-history') || '[]'); } catch { return []; } }
  function renderSaved() {
    const box = $('ksSaved'); box.textContent = '';
    const list = savedList();
    if (!list.length) return;
    const p = document.createElement('p'); p.className = 'note'; p.textContent = tr('Bu tarayıcıda kaydedilen kuponlar:', 'Coupons saved in this browser:'); box.append(p);
    for (const it of list.slice(0, 10)) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = it.name;
      b.onclick = () => use(it.file, it.name); box.append(b);
    }
  }
  function use(raw, name) {
    try { file = R.unpack(raw); } catch (e) { status(tr('Bu dosya bir next90 kupon dosyası değil.', 'This is not a next90 coupon file.')); return; }
    feed = {}; manual = {}; graded = null;
    if (file.lang) $('ksLang').value = file.lang;
    status(tr('Yüklendi: ', 'Loaded: ') + (name || '') + ' · ' + file.coupons.length + tr(' kupon', ' coupon(s)'));
    $('ksCheck').disabled = false;
    regrade();
  }
  $('ksFile').onchange = async () => {
    const f = $('ksFile').files[0]; if (!f) return;
    if (f.size > 400000) { status(tr('Dosya çok büyük.', 'File too large.')); return; }
    use(await f.text(), f.name);
  };

  /* ---- results */
  $('ksCheck').onclick = async () => {
    if (!file || busy) return;
    $('ksCheck').disabled = true; status(tr('Sonuçlar iddaa’dan çekiliyor…', 'Fetching results from iddaa…'));
    const days = new Set(R.days(file));
    for (const d of [...days]) { const n = new Date(Date.parse(d + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10); days.add(n); } // late kick-offs
    const today = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    let asOf = '', fails = 0;
    for (const d of [...days].sort()) {
      if (d > today) continue;
      try {
        const r = await fetch('kupon-api.php?action=results&date=' + d, { cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        const j = await r.json();
        Object.assign(feed, j.events || {}); asOf = j.asOf || asOf;
      } catch { fails++; }
    }
    $('ksAsOf').textContent = asOf ? tr('Sonuçlar: ', 'Results as of: ') + new Date(asOf).toLocaleString(en ? 'en-GB' : 'tr-TR') : '';
    status(fails ? tr('Bazı günlerin sonuçları alınamadı; tekrar dene.', 'Some days could not be read; try again.') : tr('Sonuçlar alındı.', 'Results loaded.'));
    $('ksCheck').disabled = false;
    regrade();
  };

  function regrade() {
    if (!file) return;
    graded = file.coupons.map((c, ci) => {
      const legs = c.legs.map((l, li) => {
        const g = R.settle(l.pick, l.match, feed[String(l.match.id)]);
        const m = manual[ci + ':' + li];
        if (m && (g.status === 'manual' || g.status === 'missing' || m.force)) return Object.assign({}, g, { status: m.status, auto: g.status,
          actual: m.status === 'won' ? { tr: (g.score ? 'Maç ' + g.score + ' · ' : '') + 'tuttu', en: (g.score ? 'FT ' + g.score + ' · ' : '') + 'won' } : m.status === 'lost' ? { tr: (g.score ? 'Maç ' + g.score + ' · ' : '') + 'tutmadı', en: (g.score ? 'FT ' + g.score + ' · ' : '') + 'lost' } : { tr: 'İptal / iade', en: 'Void' } });
        return Object.assign({ auto: g.status }, g);
      });
      const st = legs.map(x => (x.status === 'manual' || x.status === 'missing' || x.status === 'live' ? 'pending' : x.status));
      return { legs, statuses: st, verdict: R.verdict(st.map(s => (s === 'pending' ? 'open' : s))), odds: R.settledOdds(c.legs, st) };
    });
    renderCoupons();
    prepareVideo();
  }

  const MARK = { won: '✅', lost: '❌', void: '↩️', pending: '⏳', live: '🔴', manual: '❓', missing: '❔' };
  function renderCoupons() {
    const box = $('ksCoupons'); box.textContent = '';
    if (!file) return;
    file.coupons.forEach((c, ci) => {
      const g = graded[ci];
      const card = document.createElement('div'); card.className = 'coupon'; card.style.setProperty('--c', COLORS[c.tier] || COLORS['c' + (ci + 1)] || '#7fb6c9');
      const h = document.createElement('h3'); const tt = document.createElement('span'); tt.textContent = (en ? c.title.en : c.title.tr) + ' · ' + c.totalOdds.toFixed(2);
      const v = document.createElement('span'); v.className = 'verdict ' + g.verdict; v.textContent = g.verdict === 'won' ? tr('TUTTU ✅', 'WON ✅') : g.verdict === 'lost' ? tr('YATTI ❌', 'LOST ❌') : g.verdict === 'void' ? tr('İPTAL', 'VOID') : tr('SÜRÜYOR ⏳', 'OPEN ⏳');
      h.append(tt, v); card.append(h);
      const ol = document.createElement('ol');
      c.legs.forEach((l, li) => {
        const r = g.legs[li], li_ = document.createElement('li');
        const mk = document.createElement('span'); mk.className = 'mark'; mk.textContent = MARK[r.status] || '⏳';
        const mid = document.createElement('div');
        const b = document.createElement('b'); b.textContent = l.match.home + ' – ' + l.match.away;
        const said = document.createElement('small'); said.className = 'said'; said.textContent = tr('Dedik: ', 'We said: ') + (en ? l.pick.label.en : l.pick.label.tr);
        const got = document.createElement('small'); got.textContent = tr('Oldu: ', 'Happened: ') + (en ? r.actual.en : r.actual.tr);
        mid.append(b, said, got);
        const odd = document.createElement('span'); odd.className = 'odd'; odd.textContent = l.pick.odds.toFixed(2);
        li_.append(mk, mid, odd);
        const need = r.auto === 'manual' || r.auto === 'missing' || manual[ci + ':' + li];
        if (need || r.auto === 'won' || r.auto === 'lost') {
          const bar = document.createElement('div'); bar.className = 'manual';
          const cur = manual[ci + ':' + li] && manual[ci + ':' + li].status;
          for (const [k, lab] of [['won', tr('Tuttu', 'Won')], ['lost', tr('Yattı', 'Lost')], ['void', tr('İptal', 'Void')]]) {
            const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = lab; if (cur === k) bt.className = 'on';
            bt.onclick = () => { if (cur === k) delete manual[ci + ':' + li]; else manual[ci + ':' + li] = { status: k, force: !need }; regrade(); };
            bar.append(bt);
          }
          if (!need) bar.hidden = true;
          if (!need) { const fx = document.createElement('button'); fx.type = 'button'; fx.textContent = tr('Düzelt', 'Override'); fx.onclick = () => { bar.hidden = !bar.hidden; }; mid.append(fx); fx.style.cssText = 'padding:3px 8px;font-size:12px;margin-top:4px'; }
          li_.append(bar);
        }
        ol.append(li_);
      });
      card.append(ol);
      box.append(card);
    });
  }

  /* ---- video */
  function toCoupon(c, ci) {
    const g = graded[ci];
    return {
      tier: c.tier || ['c1', 'c2', 'c3'][ci % 3], custom: c.custom, mix: c.mix, source: 'iddaa', titles: c.title, totalOdds: c.totalOdds, hitChance: c.hitChance || 0,
      legs: c.legs.map(l => ({ match: { id: l.match.id, home: l.match.home, away: l.match.away, kickoff: l.match.kickoff, league: l.match.league || null },
        selection: { market: 'iddaa', st: l.pick.st, line: l.pick.line, outcome: l.pick.outcome, odds: l.pick.odds, p: l.pick.p || 0.5, marketName: l.pick.market, key: l.match.id + '|' + l.pick.st + '|' + (l.pick.line == null ? '' : l.pick.line) + '|' + l.pick.outcome } })),
      result: { legs: g.legs.map(x => ({ status: x.status === 'manual' || x.status === 'missing' || x.status === 'live' ? 'pending' : x.status, actual: x.actual })), verdict: g.verdict },
    };
  }
  function dateLabel(lang) {
    const ds = R.days(file); if (!ds.length) return '';
    const f = d => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    return ds.length > 1 ? f(ds[0]) + ' – ' + f(ds[ds.length - 1]) : new Date(ds[0] + 'T12:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });
  }
  const crests = {};
  async function loadCrests() {
    const Cat = window.SekmeCatalog, Match = window.Next90ClubMatch; if (!Cat || !file) return;
    const jobs = [];
    for (const c of file.coupons) for (const l of c.legs) for (const name of [l.match.home, l.match.away]) {
      if (name in crests) continue; crests[name] = null;
      const team = Match ? Match.resolve(Cat, name, l.match.league && l.match.league.name) : Cat.find(name);
      const src = team && Cat.logo(team);
      if (src) jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { crests[name] = im; res(); }; im.onerror = () => res(); im.src = src; setTimeout(res, 8000); }));
    }
    await Promise.all(jobs);
  }
  function spec(lang) {
    if (!file || !graded) return null;
    const coupons = file.coupons.map(toCoupon);
    const tz = d => new Date(Date.parse(d) + 3 * 3600000).toISOString().slice(11, 16) + (lang === 'en' ? ' TRT' : ' TSİ');
    return { coupons, coupon: coupons[0], lang, logo, crests, pace: $('ksPace').value, legChance: false, couponChance: false, dateLabel: dateLabel(lang), timeOf: m => (m.kickoff ? tz(m.kickoff) : '') };
  }
  function caption(lang) {
    if (!file || !graded) return '';
    const T = lang === 'en';
    const L = [(T ? '📊 What we said, what happened · ' : '📊 Biz ne dedik, ne oldu · ') + dateLabel(lang), ''];
    file.coupons.forEach((c, ci) => {
      const g = graded[ci];
      if (file.coupons.length > 1) L.push('▪️ ' + (T ? c.title.en : c.title.tr).toLocaleUpperCase(T ? 'en-GB' : 'tr-TR'));
      c.legs.forEach((l, li) => {
        const r = g.legs[li], s = r.status;
        L.push((s === 'won' ? '✅ ' : s === 'lost' ? '❌ ' : s === 'void' ? '↩️ ' : '⏳ ') + l.match.home + ' – ' + l.match.away);
        L.push('   ' + (T ? 'We said: ' + l.pick.label.en : 'Dedik: ' + l.pick.label.tr) + ' (' + l.pick.odds.toFixed(2) + ') · ' + (T ? 'Happened: ' + r.actual.en : 'Oldu: ' + r.actual.tr));
      });
      L.push((T ? 'Total odds: ' : 'Toplam oran: ') + c.totalOdds.toFixed(2) + ' · ' + (g.verdict === 'won' ? (T ? 'COUPON WON ✅' : 'KUPON TUTTU ✅') : g.verdict === 'lost' ? (T ? 'coupon lost ❌' : 'kupon yattı ❌') : (T ? 'still open ⏳' : 'maçlar sürüyor ⏳')), '');
    });
    L.push(T ? 'Results from the iddaa results feed. Statistical analysis, not betting advice. 18+' : 'Sonuçlar iddaa sonuç servisinden. İstatistiksel analizdir, bahis tavsiyesi değildir. +18');
    L.push('', T ? '#football #matchanalysis #next90sim' : '#futbol #maçanalizi #next90sim');
    return L.join('\n');
  }
  function prepareVideo() {
    const s = spec($('ksLang').value);
    video = s ? V.createShow(s) : null;
    clock = Math.min(clock, video ? video.duration : 0); playing = false; stopVoice(); $('ksPlay').textContent = tr(TEXT.play[0], TEXT.play[1]);
    const ok = !!video && !busy;
    $('ksPlay').disabled = $('ksSeek').disabled = $('ksExport').disabled = $('ksBoth').disabled = !ok;
    $('ksCaption').value = caption($('ksLang').value); $('ksCopy').disabled = !video;
    draw();
    loadCrests().then(draw);
  }
  function draw() {
    if (!video) { ctx.fillStyle = '#ddd2bd'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    video.draw(ctx, clock);
    $('ksSeek').value = String(Math.round(clock / video.duration * 1000));
  }
  let ac = null, voice = null, trackFor = null, trackJob = null;
  function audioCtx() { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
  function stopVoice() { if (voice) { try { voice.stop(); } catch {} voice = null; } }
  async function startVoice() {
    stopVoice(); if (!$('ksAudio').checked || !video || !A) return;
    const c = audioCtx(); if (!c) return;
    const v = video;
    if (trackFor !== v) { trackFor = v; trackJob = A.render({ duration: v.duration, cues: v.cues, tiers: v.tiers, speed: 1 }).catch(() => null); }
    const buf = await trackJob; if (!buf || !playing || video !== v) return;
    const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start(0, Math.min(clock, buf.duration - .01)); voice = src;
  }
  $('ksLang').onchange = $('ksPace').onchange = prepareVideo;
  $('ksPlay').onclick = () => { if (!video) return; if (clock >= video.duration) clock = 0; playing = !playing; $('ksPlay').textContent = playing ? tr(TEXT.pause[0], TEXT.pause[1]) : tr(TEXT.play[0], TEXT.play[1]); if (playing) { audioCtx(); startVoice(); } else stopVoice(); };
  $('ksSeek').oninput = () => { if (!video) return; playing = false; stopVoice(); clock = Number($('ksSeek').value) / 1000 * video.duration; draw(); };
  function loop(now) {
    if (playing && video) { if (last) { clock = Math.min(video.duration, clock + Math.min(.1, (now - last) / 1000)); draw(); if (clock >= video.duration) { playing = false; stopVoice(); $('ksPlay').textContent = tr(TEXT.play[0], TEXT.play[1]); } } last = now; } else last = 0;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  logo.onload = () => draw();
  const fontsReady = (V.loadFonts ? V.loadFonts() : Promise.resolve()).then(() => draw());

  async function render(lang, onProgress) {
    const s = spec(lang); if (!s) return null;
    await fontsReady; await loadCrests();
    const v = V.createShow(s);
    const q = SekmeVideo.quality(), sz = SekmeVideo.size ? SekmeVideo.size(q, 'portrait') : { width: 1080, height: 1920 }; /* V333: 1080p / 1440p from the shared picker */
    const out = document.createElement('canvas'); out.width = sz.width; out.height = sz.height; const octx = out.getContext('2d');
    let withAudio = false, audioBuffers = {}, events = [];
    if ($('ksAudio').checked && A) {
      const c = audioCtx();
      const buf = c ? await A.render({ duration: v.duration, cues: v.cues, tiers: v.tiers, speed: 1 }) : null;
      if (buf) { withAudio = true; audioBuffers = { couponTrack: buf }; events = [{ type: 'kickoff', elapsed: 0, at: 0, audioKey: 'couponTrack', audioGain: 1, audioDuration: v.duration }]; }
    }
    const name = 'next90sim-kupon-sonuc-' + (R.days(file)[0] || 'x') + '-' + lang + '.mp4';
    const job = { downloadName: name, canvas: out, duration: v.duration, speed: 1, orientation: 'portrait', quality: q, fps: 60, withAudio, audioBuffers, audioContext: withAudio ? ac : null, forceNative: false, signal: controller.signal, events, draw: t => v.draw(octx, Math.min(v.duration, t)), isCut: () => false, onProgress };
    if ($('ksSoftware').checked) job.encodingConfig = { software: true, width: sz.width, height: sz.height };
    try { return { r: await SekmeVideo.create(job), name }; }
    catch (error) {
      if (error.name === 'AbortError' || job.encodingConfig || !SekmeVideo.useSoftware?.(window, '1080')) throw error;
      return { r: await SekmeVideo.create({ ...job, encodingConfig: { software: true, width: sz.width, height: sz.height } }), name };
    }
  }
  async function exportLangs(langs) {
    if (busy || !video) return;
    busy = true; playing = false; controller = new AbortController(); $('ksCancel').hidden = false; prepareVideo();
    for (const u of outs.splice(0)) URL.revokeObjectURL(u);
    $('ksList').textContent = ''; $('ksVideo').hidden = $('ksDownload').hidden = true;
    try {
      for (let i = 0; i < langs.length; i++) {
        const lang = langs[i];
        const { r, name } = await render(lang, p => status((langs.length > 1 ? (i + 1) + '/' + langs.length + ' · ' : '') + tr('Video hazırlanıyor · ', 'Preparing video · ') + Math.round(p * 100) + '%'));
        const u = SekmeVideo.resultUrl(r); outs.push(u);
        if (langs.length === 1) { $('ksVideo').src = u; $('ksVideo').hidden = false; $('ksDownload').href = u; $('ksDownload').download = name.replace(/\.mp4$/, '.' + (r.extension || 'mp4')); $('ksDownload').hidden = false; }
        else { const a = document.createElement('a'); a.className = 'primary'; a.href = u; a.download = name.replace(/\.mp4$/, '.' + (r.extension || 'mp4')); a.textContent = tr('İndir · ', 'Download · ') + (lang === 'tr' ? 'Türkçe' : 'English'); $('ksList').append(a); }
      }
      status(tr('Video hazır.', 'Video ready.'));
    } catch (e) { status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e)); }
    finally { busy = false; controller = null; $('ksCancel').hidden = true; prepareVideo(); }
  }
  $('ksExport').onclick = () => exportLangs([$('ksLang').value]);
  $('ksBoth').onclick = () => exportLangs(['tr', 'en']);
  $('ksCancel').onclick = () => controller?.abort();
  $('ksCopy').onclick = async () => { try { await navigator.clipboard.writeText($('ksCaption').value); status(tr('Metin kopyalandı.', 'Caption copied.')); } catch { $('ksCaption').select(); } };

  renderSaved();
  draw();
  window.Next90CouponResultStudio = { get state() { return { file, feed, graded, video }; }, use, regrade };
})();
