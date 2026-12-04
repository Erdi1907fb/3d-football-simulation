/* V306 Günün Kuponu — page controller (independent mode). */
(function () {
  'use strict';
  const C = window.Next90Coupon, V = window.Next90CouponVideo;
  const $ = id => document.getElementById(id);
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const tr = (a, b) => (en ? b : a);
  const MAX = 30;
  const TEXT = {
    home: ['← Ana sayfa', '← Home'], eyebrow: ['YENİ MOD · VERİ ANALİZİ', 'NEW MODE · DATA ANALYSIS'], title: ['Günün Kuponu', 'Daily Picks'],
    subtitle: ['Bir gün ve maç seç; model tahmini ile piyasa ortalaması oranlarından üç risk seviyesinde kupon ve Türkçe/İngilizce video üret.', 'Pick a day and matches; build three risk-level coupons from model forecasts and average market odds, with Turkish/English videos.'],
    step1: ['1 · Gün', '1 · Day'], day: ['Gün', 'Day'], scope: ['Ligler', 'Leagues'], scopeSite: ['Sitenin ligleri (Süper Lig, 5 büyük lig, Avrupa kupaları)', 'Site leagues (Süper Lig, top 5, European cups)'], scopeAll: ['Tüm ligler', 'All leagues'],
    load: ['Maçları getir', 'Load matches'], step2: ['2 · Maçlar', '2 · Matches'], selectAll: ['Hepsini seç', 'Select all'], selectNone: ['Temizle', 'Clear'],
    build: ['Oranları çek ve kuponları oluştur', 'Fetch odds and build coupons'], step3: ['3 · Kuponlar', '3 · Coupons'],
    couponsEmpty: ['Maç seçip kuponları oluştur.', 'Select matches and build the coupons.'],
    disclaimer: ['Oranlar birçok bahis sitesinin ortalamasıdır (piyasa ortalaması); hiçbir site adı gösterilmez. İhtimaller model tahmini ile piyasanın ortalamasıdır, kesinlik içermez. İstatistiksel analizdir, bahis tavsiyesi değildir. +18', 'Odds are an average across many bookmakers (market average); no bookmaker is named. Probabilities blend the model forecast with the market and are not certain. Statistical analysis, not betting advice. 18+'],
    play: ['Oynat', 'Play'], pause: ['Durdur', 'Pause'], tier: ['Video kuponu', 'Video coupon'], tierLow: ['Düşük Risk', 'Low Risk'], tierMedium: ['Orta Risk', 'Medium Risk'], tierHigh: ['Yüksek Risk', 'High Risk'],
    videoLang: ['Video dili', 'Video language'], export: ['Videoyu üret (1080×1920)', 'Create video (1080×1920)'], cancel: ['İptal', 'Cancel'], download: ['İndir', 'Download'], share: ['Paylaş', 'Share'],
    batch: ['Hepsini üret · 3 kupon × TR/EN = 6 video', 'Create all · 3 coupons × TR/EN = 6 videos'], captionLabel: ['Paylaşım metni', 'Post caption'], copy: ['Metni kopyala', 'Copy caption'],
  };
  for (const el of document.querySelectorAll('[data-text]')) { const v = TEXT[el.dataset.text]; if (v) el.textContent = tr(v[0], v[1]); }
  if (en) { document.documentElement.lang = 'en'; document.title = 'next90sim · Daily Picks'; $('kpLang').value = 'en'; }

  const canvas = $('kpCanvas'), ctx = canvas.getContext('2d');
  const logo = new Image(); logo.src = 'assets/next90sim.png';
  let day = null, odds = null, result = null, excluded = new Set(), video = null, clock = 0, playing = false, last = 0, busy = false, controller = null, url = null, produced = null;
  const batchUrls = [];

  const status = s => { $('kpStatus').textContent = s; };
  const tz = 'Europe/Istanbul';
  function timeOf(m, lang) {
    const d = new Date(m.kickoff);
    const hm = new Intl.DateTimeFormat('tr-TR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(d);
    return (lang || (en ? 'en' : 'tr')) === 'en' ? hm + ' UTC+3' : hm + ' TSİ';
  }
  function dateLabel(date, lang) {
    const d = new Date(date + 'T12:00:00+03:00');
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'tr-TR', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  }
  function asOfLabel(lang) {
    if (!odds || !odds.asOf) return '';
    const d = new Date(odds.asOf);
    if (isNaN(d)) return '';
    const parts = {};
    for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d)) parts[x.type] = x.value;
    const s = parts.day + '.' + parts.month + '.' + parts.year + ' ' + parts.hour + ':' + parts.minute;
    return lang === 'en' ? s + ' (UTC+3)' : s + ' TSİ';
  }

  // ---- step 1: days
  (function fillDays() {
    const now = new Date();
    for (let i = 0; i <= 6; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      const iso = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
      const o = document.createElement('option');
      o.value = iso;
      o.textContent = (i === 0 ? tr('Bugün · ', 'Today · ') : i === 1 ? tr('Yarın · ', 'Tomorrow · ') : '') + dateLabel(iso, en ? 'en' : 'tr');
      $('kpDate').append(o);
    }
    $('kpDate').selectedIndex = 1;
  })();

  async function getJson(url) {
    const r = await fetch(url, { cache: 'no-store' });
    let body = null;
    try { body = await r.json(); } catch { body = null; }
    if (!r.ok) {
      const code = body && body.error;
      if (code === 'source_not_configured') throw new Error(tr('Veri kaynağı anahtarı sunucuda tanımlı değil (BSD).', 'Data source key is not configured on the server (BSD).'));
      throw new Error(tr('Veri şu an alınamadı, biraz sonra tekrar dene.', 'Data is unavailable right now, try again shortly.'));
    }
    return body;
  }

  function visibleMatches() {
    if (!day) return [];
    return $('kpScope').value === 'all' ? day.matches : day.matches.filter(m => m.siteLeague);
  }
  function selectedIds() { return [...document.querySelectorAll('#kpMatches input:checked')].map(i => Number(i.value)); }
  function updateCount() {
    const n = selectedIds().length;
    $('kpCount').textContent = tr(n + ' maç seçili (en fazla ' + MAX + ')', n + ' selected (max ' + MAX + ')');
    $('kpBuild').disabled = busy || n === 0;
  }
  function renderMatches() {
    const list = $('kpMatches');
    list.textContent = '';
    const ms = visibleMatches();
    if (!ms.length) {
      list.hidden = false;
      const p = document.createElement('p'); p.className = 'note'; p.style.padding = '12px';
      p.textContent = tr('Bu gün için tahmini olan maç bulunamadı.', 'No forecast matches for this day.');
      list.append(p); updateCount(); return;
    }
    const groups = new Map();
    for (const m of ms) { const k = m.league.name || '—'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    let auto = 0;
    for (const [name, arr] of groups) {
      const h = document.createElement('h3'); h.textContent = name; list.append(h);
      arr.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
      for (const m of arr) {
        const row = document.createElement('label'); row.className = 'match-row';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = m.id;
        if (m.siteLeague && auto < 12) { cb.checked = true; auto++; }
        cb.onchange = () => { if (selectedIds().length > MAX) { cb.checked = false; status(tr('En fazla ' + MAX + ' maç seçilebilir.', 'Up to ' + MAX + ' matches.')); } updateCount(); };
        const t = document.createElement('time'); t.textContent = timeOf(m).split(' ')[0];
        const s = document.createElement('span'); s.textContent = m.home + ' – ' + m.away;
        row.append(cb, t, s); list.append(row);
      }
    }
    list.hidden = false;
    $('kpAll').disabled = $('kpNone').disabled = false;
    updateCount();
  }

  $('kpLoad').onclick = async () => {
    if (busy) return;
    setBusy(true); status(tr('Maçlar getiriliyor…', 'Loading matches…'));
    try {
      day = await getJson('kupon-api.php?action=day&date=' + encodeURIComponent($('kpDate').value));
      odds = null; result = null; excluded = new Set(); renderCoupons(); renderMatches();
      status(tr(visibleMatches().length + ' maç bulundu. Seçimi kontrol et.', visibleMatches().length + ' matches found. Check the selection.'));
    } catch (e) { status(e.message); } finally { setBusy(false); updateCount(); }
  };
  $('kpScope').onchange = () => { if (day) renderMatches(); };
  $('kpAll').onclick = () => { let n = 0; for (const i of document.querySelectorAll('#kpMatches input')) { i.checked = n < MAX; if (i.checked) n++; } updateCount(); };
  $('kpNone').onclick = () => { for (const i of document.querySelectorAll('#kpMatches input')) i.checked = false; updateCount(); };

  // ---- step 2/3: odds and coupons
  $('kpBuild').onclick = async () => {
    const ids = selectedIds().slice(0, MAX);
    if (!ids.length || busy) return;
    setBusy(true); status(tr('Oranlar çekiliyor…', 'Fetching odds…'));
    try {
      odds = await getJson('kupon-api.php?action=odds&ids=' + ids.join(','));
      await loadCrests(chosenMatches());
      excluded = new Set();
      rebuild();
      const priced = result.pricedMatches;
      status(priced ? tr(priced + ' maçın oranı alındı. Kuponlar hazır.', 'Odds for ' + priced + ' matches. Coupons ready.') : tr('Seçilen maçlar için henüz oran yok.', 'No odds yet for the selected matches.'));
    } catch (e) { status(e.message); } finally { setBusy(false); }
  };

  function chosenMatches() {
    const ids = new Set(selectedIds());
    return (day ? day.matches : []).filter(m => ids.has(m.id));
  }
  function rebuild() {
    result = C.build(chosenMatches(), (odds && odds.events) || {}, { excluded });
    renderCoupons();
    prepareVideo();
  }
  const COLORS = { low: '#2fd47a', medium: '#f5b630', high: '#ff5a5f' };
  function renderCoupons() {
    const box = $('kpCoupons'); box.textContent = '';
    if (!result) { const p = document.createElement('p'); p.className = 'note'; p.textContent = tr(TEXT.couponsEmpty[0], TEXT.couponsEmpty[1]); box.append(p); return; }
    const lang = en ? 'en' : 'tr';
    for (const key of C.ORDER) {
      const c = result.coupons[key];
      const card = document.createElement('div'); card.className = 'coupon'; card.style.setProperty('--c', COLORS[key]);
      const h = document.createElement('h3'); h.textContent = C.tierName(key, lang); card.append(h);
      const sub = document.createElement('p'); sub.className = 'sub'; sub.textContent = C.tierNote(key, lang); card.append(sub);
      if (!c) { const e = document.createElement('p'); e.className = 'empty'; e.textContent = tr('Bu seviyeye uygun seçim bulunamadı; daha fazla maç seç.', 'No suitable picks for this level; select more matches.'); card.append(e); box.append(card); continue; }
      const ol = document.createElement('ol');
      for (const leg of c.legs) {
        const li = document.createElement('li');
        const info = document.createElement('div');
        const b = document.createElement('b'); b.textContent = leg.match.home + ' – ' + leg.match.away;
        const sm = document.createElement('small'); sm.textContent = C.label(leg.selection, leg.match, lang) + ' · ' + tr('ihtimal %', 'chance ') + Math.round(leg.selection.p * 100) + (en ? '%' : '') + ' · ' + timeOf(leg.match);
        info.append(b, sm);
        const odd = document.createElement('span'); odd.className = 'odd'; odd.textContent = leg.selection.odds.toFixed(2);
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = tr('Bu seçimi çıkar', 'Remove this pick');
        x.onclick = () => { excluded.add(leg.selection.key); rebuild(); };
        li.append(info, odd, x); ol.append(li);
      }
      card.append(ol);
      const tot = document.createElement('div'); tot.className = 'total';
      const a = document.createElement('span'); a.textContent = tr('Toplam oran ', 'Total odds ') + c.totalOdds.toFixed(2);
      const p = document.createElement('span'); p.textContent = tr('Tutma ihtimali ~%', 'Hit chance ~') + Math.round(c.hitChance * 100) + (en ? '%' : '');
      tot.append(a, p); card.append(tot);
      if (!c.reachedTarget) { const n = document.createElement('p'); n.className = 'sub'; n.style.marginTop = '8px'; n.textContent = tr('Hedef orana ulaşmak için yeterli uygun maç yok.', 'Not enough suitable matches to reach the target odds.'); card.append(n); }
      box.append(card);
    }
    if (excluded.size) {
      const r = document.createElement('button'); r.type = 'button'; r.textContent = tr('Çıkarılanları geri al', 'Restore removed picks');
      r.onclick = () => { excluded = new Set(); rebuild(); }; box.append(r);
    }
  }

  // ---- club crests from the site's own logo archive (BSD id -> catalog id, else name)
  let bsdMap = null;
  const crestImages = new Map(), crests = {};
  async function clubMap() {
    if (bsdMap) return bsdMap;
    try {
      const d = await (await fetch('assets/bsd-clubs.json?v=306')).json();
      bsdMap = new Map(Object.values(d.teams || {}).map(t => [Number(t.bsdId), t.catalogId]));
    } catch { bsdMap = new Map(); }
    return bsdMap;
  }
  function loadImage(src) {
    if (crestImages.has(src)) return crestImages.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      const t = setTimeout(() => resolve(null), 8000);
      img.onload = () => { clearTimeout(t); resolve(img); };
      img.onerror = () => { clearTimeout(t); resolve(null); };
      img.src = src;
    });
    crestImages.set(src, p);
    return p;
  }
  async function loadCrests(ms) {
    const Cat = window.SekmeCatalog;
    if (!Cat) return;
    const map = await clubMap();
    const jobs = [];
    for (const m of ms) for (const [name, id] of [[m.home, m.homeId], [m.away, m.awayId]]) {
      if (name in crests) continue;
      const cid = map.get(Number(id));
      const team = (cid && Cat.all.find(t => t.id === cid)) || Cat.find(name);
      const src = team && Cat.logo(team);
      crests[name] = null;
      if (src) jobs.push(loadImage(src).then(img => { crests[name] = img; }));
    }
    await Promise.all(jobs);
  }

  // ---- video
  function spec(tier, lang) {
    const coupon = result && result.coupons[tier];
    if (!coupon) return null;
    return { coupon, lang, logo, crests, dateLabel: dateLabel(day.date, lang), asOfLabel: asOfLabel(lang), timeOf: m => timeOf(m, lang) };
  }
  function prepareVideo() {
    const s = spec($('kpTier').value, $('kpLang').value);
    video = s ? V.create(s) : null;
    clock = 0; playing = false; $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]);
    const ok = !!video && !busy;
    $('kpPlay').disabled = $('kpSeek').disabled = $('kpExport').disabled = !ok;
    $('kpBatch').disabled = busy || !result || !C.ORDER.some(k => result.coupons[k]);
    $('kpCopy').disabled = !s;
    $('kpCaption').value = s ? C.caption(s.coupon, s.lang, { dateLabel: s.dateLabel, asOf: s.asOfLabel, time: s.timeOf }) : '';
    draw();
  }
  function draw() {
    if (!video) { ctx.fillStyle = '#0b2230'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    video.draw(ctx, clock);
    $('kpSeek').value = String(Math.round(clock / video.duration * 1000));
  }
  $('kpTier').onchange = $('kpLang').onchange = prepareVideo;
  $('kpPlay').onclick = () => { if (!video) return; if (clock >= video.duration) clock = 0; playing = !playing; $('kpPlay').textContent = playing ? tr(TEXT.pause[0], TEXT.pause[1]) : tr(TEXT.play[0], TEXT.play[1]); };
  $('kpSeek').oninput = () => { if (!video) return; playing = false; $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]); clock = Number($('kpSeek').value) / 1000 * video.duration; draw(); };
  function loop(now) {
    if (playing && video) {
      if (last) { clock = Math.min(video.duration, clock + Math.min(.1, (now - last) / 1000)); draw(); if (clock >= video.duration) { playing = false; $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]); } }
      last = now;
    } else last = 0;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  logo.onload = () => draw();
  draw();

  function setBusy(v) {
    busy = v;
    for (const id of ['kpLoad', 'kpDate', 'kpScope', 'kpAll', 'kpNone', 'kpTier', 'kpLang', 'kpSoftware']) $(id).disabled = v || ((id === 'kpAll' || id === 'kpNone') && !day);
    for (const i of document.querySelectorAll('#kpMatches input,.coupon button')) i.disabled = v;
    $('kpBuild').disabled = v || !selectedIds().length;
    const ok = !!video && !v;
    $('kpPlay').disabled = $('kpSeek').disabled = $('kpExport').disabled = !ok;
    $('kpBatch').disabled = v || !result || !C.ORDER.some(k => result && result.coupons[k]);
  }

  function fileName(tier, lang) { return 'next90sim-kupon-' + (day ? day.date : '') + '-' + tier + '-' + lang + '.mp4'; }
  async function render(tier, lang, onProgress) {
    const s = spec(tier, lang);
    if (!s) return null;
    const v = V.create(s);
    const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
    const octx = out.getContext('2d');
    const job = { downloadName: fileName(tier, lang), canvas: out, duration: v.duration, speed: 1, orientation: 'portrait', quality: '1080', fps: 60, withAudio: false, audioBuffers: {}, audioContext: null, forceNative: false, signal: controller.signal, events: [], draw: t => v.draw(octx, t), isCut: () => false, onProgress };
    if ($('kpSoftware').checked) job.encodingConfig = { software: true, width: 1080, height: 1920 };
    try { return await SekmeVideo.create(job); }
    catch (error) {
      if (error.name === 'AbortError' || job.encodingConfig || !SekmeVideo.useSoftware?.(window, '1080')) throw error;
      status(tr('Hızlı kodlayıcı yok; yazılım kodlayıcıyla tamamlanıyor…', 'Fast encoder unavailable; completing with the software encoder…'));
      return await SekmeVideo.create({ ...job, encodingConfig: { software: true, width: 1080, height: 1920 } });
    }
  }

  $('kpExport').onclick = async () => {
    if (busy || !video) return;
    playing = false; setBusy(true); controller = new AbortController();
    $('kpVideo').hidden = $('kpDownload').hidden = $('kpShare').hidden = true; $('kpCancel').hidden = false;
    if (url) { URL.revokeObjectURL(url); url = null; }
    const tier = $('kpTier').value, lang = $('kpLang').value;
    try {
      status(tr('1080×1920 / 60 FPS video hazırlanıyor…', 'Preparing 1080×1920 / 60 FPS video…'));
      produced = await render(tier, lang, p => status(tr('Video hazırlanıyor · ', 'Preparing video · ') + Math.round(p * 100) + '%'));
      url = SekmeVideo.resultUrl(produced);
      $('kpVideo').src = url; $('kpVideo').hidden = false;
      $('kpDownload').href = url; $('kpDownload').download = fileName(tier, lang).replace(/\.mp4$/, '.' + (produced.extension || 'mp4'));
      $('kpDownload').hidden = $('kpShare').hidden = false;
      status(tr('Video hazır. iPhone’da Kaydet paylaşım menüsünü açar.', 'Video ready. On iPhone, Save opens the share sheet.'));
    } catch (e) {
      status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e));
    } finally { $('kpCancel').hidden = true; controller = null; setBusy(false); }
  };
  $('kpCancel').onclick = () => controller?.abort();

  $('kpBatch').onclick = async () => {
    if (busy || !result) return;
    playing = false; setBusy(true); controller = new AbortController(); $('kpCancel').hidden = false;
    for (const u of batchUrls.splice(0)) URL.revokeObjectURL(u);
    const list = $('kpBatchList'); list.textContent = '';
    const jobs = [];
    for (const tier of C.ORDER) if (result.coupons[tier]) for (const lang of ['tr', 'en']) jobs.push([tier, lang]);
    try {
      for (let i = 0; i < jobs.length; i++) {
        const [tier, lang] = jobs[i];
        const name = C.tierName(tier, en ? 'en' : 'tr') + ' · ' + (lang === 'tr' ? 'Türkçe' : 'English');
        const r = await render(tier, lang, p => status((i + 1) + '/' + jobs.length + ' · ' + name + ' · ' + Math.round(p * 100) + '%'));
        const u = SekmeVideo.resultUrl(r); batchUrls.push(u);
        const a = document.createElement('a'); a.className = 'primary'; a.href = u; a.download = fileName(tier, lang).replace(/\.mp4$/, '.' + (r.extension || 'mp4'));
        a.textContent = tr('İndir · ', 'Download · ') + name;
        a.addEventListener('click', ev => shareFile(ev, r, a.download));
        list.append(a);
      }
      status(tr('Tüm videolar hazır.', 'All videos ready.'));
    } catch (e) {
      status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e));
    } finally { $('kpCancel').hidden = true; controller = null; setBusy(false); }
  };

  async function shareFile(event, res, name) {
    if (!res?.blob) return;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent || '');
    if (event && event.currentTarget && event.currentTarget.tagName === 'A' && !ios) return;
    const file = new File([res.blob], name, { type: res.blob.type });
    if (navigator.canShare?.({ files: [file] })) { event?.preventDefault(); try { await navigator.share({ files: [file] }); } catch {} }
  }
  $('kpShare').onclick = e => shareFile(e, produced, $('kpDownload').download);
  $('kpDownload').addEventListener('click', e => shareFile(e, produced, $('kpDownload').download));

  $('kpCopy').onclick = async () => {
    try { await navigator.clipboard.writeText($('kpCaption').value); status(tr('Metin kopyalandı.', 'Caption copied.')); }
    catch { $('kpCaption').select(); document.execCommand?.('copy'); }
  };

  window.Next90CouponStudio = { get state() { return { day, odds, result, video }; }, draw: t => { clock = t; draw(); } };
})();
