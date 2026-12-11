/* V306 Günün Kuponu — page controller (independent mode). */
(function () {
  'use strict';
  const C = window.Next90Coupon, V = window.Next90CouponVideo, A = window.Next90CouponAudio;
  const $ = id => document.getElementById(id);
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const tr = (a, b) => (en ? b : a);
  const MAX = 10, NEXT5 = 'next5';
  const TEXT = {
    home: ['← Ana sayfa', '← Home'], eyebrow: ['YENİ MOD · VERİ ANALİZİ', 'NEW MODE · DATA ANALYSIS'], title: ['Günün Kuponu', 'Daily Picks'],
    subtitle: ['Bir gün ve maç seç; iddaa bültenindeki oran ve pazarlardan (skor, oyuncu golü, korner, faul, İY/MS…) üç risk seviyesinde kupon ve Türkçe/İngilizce video üret.', 'Pick a day and matches; build three risk-level coupons from the iddaa bulletin odds and markets (scores, player goals, corners, fouls, HT/FT…), with Turkish/English videos.'],
    search: ['Takım ara', 'Search team'], every: ['Seçtiğin her maç üç kupona da girer; kuponlar seçilen maç sayısına göre kurulur (en fazla 10 maç).', 'Every selected match goes into all three coupons (up to 10 matches).'],
    step1: ['1 · Gün', '1 · Day'], day: ['Gün', 'Day'], scope: ['Ligler', 'Leagues'], scopeSite: ['Öne çıkan ligler (Süper Lig, 1. Lig, 5 büyük lig, Avrupa kupaları)', 'Featured leagues (Süper Lig, 1. Lig, top 5, European cups)'], scopeAll: ['Tüm ligler', 'All leagues'],
    load: ['Maçları getir', 'Load matches'], step2: ['2 · Maçlar', '2 · Matches'], selectAll: ['Hepsini seç', 'Select all'], selectNone: ['Temizle', 'Clear'],
    build: ['Oranları çek ve kuponları oluştur', 'Fetch odds and build coupons'], step3: ['3 · Kuponlar', '3 · Coupons'],
    couponsEmpty: ['Maç seçip kuponları oluştur.', 'Select matches and build the coupons.'],
    disclaimer: ['Oranlar iddaa bülteninden alınır ve maç saatine kadar değişebilir. İhtimal, oranın içindeki marj çıkarılarak hesaplanır; oyuncu ve istatistik pazarlarında tahminidir, kesinlik içermez. İstatistiksel analizdir, bahis tavsiyesi değildir. +18', 'Odds come from the iddaa bulletin and can change before kick-off. Chances are the prices with the margin removed (estimated for player and stat markets) and are not certain. Statistical analysis, not betting advice. 18+'],
    disclaimerBsd: ['Oranlar birçok bahis sitesinin ortalamasıdır (piyasa ortalaması); hiçbir site adı gösterilmez. İhtimaller model tahmini ile piyasanın ortalamasıdır, kesinlik içermez. İstatistiksel analizdir, bahis tavsiyesi değildir. +18', 'Odds are an average across many bookmakers (market average); no bookmaker is named. Probabilities blend the model forecast with the market and are not certain. Statistical analysis, not betting advice. 18+'],
    play: ['Oynat', 'Play'], pause: ['Durdur', 'Pause'], tier: ['Videodaki kuponlar (sırasıyla)', 'Coupons in the video (in order)'], slotNone: ['— yok —', '— none —'],
    pLow: ['Sadece düşük', 'Low only'], pMedium: ['Sadece orta', 'Medium only'], pHigh: ['Sadece yüksek', 'High only'], pUp: ['Üçü: düşük → yüksek', 'All: low → high'], pDown: ['Üçü: yüksek → düşük', 'All: high → low'],
    audio: ['Müzik ve efektler (chill, videoya göre)', 'Music and effects (chill, timed to the video)'],
    counts: ['Her kupona maç seç', 'Pick matches for each coupon'], countsNote: ['Her risk kuponu için hangi maçların gireceğini ayrı ayrı işaretle (örn. düşükte 4, ortada 7, yüksekte 10 maç). Kendi kuponlarında her maçta “bu maç kupona girmesin” seçeneği var. Video ve paylaşım metni buna göre değişir.', 'Tick which matches go into each risk coupon separately (e.g. 4 in low, 7 in medium, 10 in high). In your own coupons each match can be left out. The video and caption follow.'],
    legChance: ['Videoda maç ihtimallerini göster', 'Show per-match chances in the video'], couponChance: ['Videoda kupon tutma ihtimalini göster', 'Show the coupon hit chance in the video'],
    pace: ['Video uzunluğu', 'Video length'], paceShort: ['Kısa (maç başı ~3 sn)', 'Short (~3 s per match)'], paceNormal: ['Normal (maç başı ~4 sn)', 'Normal (~4 s per match)'], paceLong: ['Uzun (maç başı ~6 sn)', 'Long (~6 s per match)'], speed: ['Video hızı (hızlı = daha kısa, daha hızlı üretim)', 'Video speed (faster = shorter, quicker export)'], tierLow: ['Düşük Risk', 'Low Risk'], tierMedium: ['Orta Risk', 'Medium Risk'], tierHigh: ['Yüksek Risk', 'High Risk'],
    videoLang: ['Video dili', 'Video language'], export: ['Videoyu üret', 'Create video'], cancel: ['İptal', 'Cancel'], download: ['İndir', 'Download'], share: ['Paylaş', 'Share'],
    step4: ['4 · Kendi kuponun', '4 · Your own coupon'],
    ownIntro: ['Oranlar çekildikten sonra kendi kuponunu kur: her maç için iddaa’daki istediğin pazarı ve seçimi seç (1.5 üst, handikap, korner, oyuncu golü…). En fazla 3 kupon. Bu kuponlarda ihtimal, risk seviyesi ve analiz yoktur; yalnızca seçim, oran ve toplam oran gösterilir.', 'After fetching odds, build your own coupon: pick any iddaa market and outcome for each match (over 1.5, handicap, corners, player to score…). Up to 3 coupons. No chance, risk level or analysis here; only the picks, their odds and the total.'],
    ownEmpty: ['Önce maç seçip oranları çek.', 'Select matches and fetch the odds first.'],
    ownAdd: ['+ Kupon ekle', '+ Add coupon'], source: ['Videoda', 'In the video'], srcAuto: ['Analiz kuponları (risk seviyeleri)', 'Analysis coupons (risk levels)'], srcOwn: ['Kendi kuponlarım', 'My own coupons'],
    order: ['Videodaki maç sırası (işaretleme sırası)', 'Match order in the video (tick order)'],
    reHint: ['Beğenmediğin maçlara dokun (bir, birkaç ya da hepsi), sonra yeniden analiz et: o maçlara başka pazardan yeni seçim gelir, toplam oran bu risk seviyesinde kalır.', 'Tap the matches you do not like (one, several or all), then re-analyse: those matches get a new pick from another market and the total stays at this risk level.'],
    reRun: ['↻ Seçilenleri yeniden analiz et', '↻ Re-analyse the marked picks'], reAll: ['Hepsini işaretle', 'Mark all'], reReset: ['Analizin ilk hali', 'Original analysis'], reNew: ['YENİ', 'NEW'],
    step5: ['5 · Karma kupon (analiz + kendi seçimin)', '5 · Mixed coupon (analysis + your picks)'],
    mixIntro: ['Analiz kuponundan başla ya da boş başla; her maçta pazarı ve seçimi istediğin gibi değiştir, beğenmediklerini işaretleyip yeniden analiz ettir. Kuponun ihtimali, risk seviyesi ve maç analizleri ortaya çıkan seçimlere göre yeniden hesaplanır ve videoya girer. En fazla 3 kupon.', 'Start from an analysis coupon or from scratch; change any match’s market and pick, mark the ones you do not like and have them re-analysed. The chance, risk level and match analysis are recomputed for the resulting picks and go into the video. Up to 3 coupons.'],
    mixAdd: ['+ Karma kupon ekle', '+ Add mixed coupon'], mixFill: ['Analiz kuponundan doldur', 'Fill from the analysis coupon'], mixFrom: ['Başlangıç', 'Start from'], srcMix: ['Karma kuponlarım (analizli)', 'My mixed coupons (with analysis)'],
    resultLink: ['→ Kupon Sonucu sayfası (biz ne dedik, ne oldu)', '→ Coupon Result page (what we said, what happened)'],
    importFile: ['Kupon JSON’unu yükle', 'Load coupon JSON'], importNote: ['Kaydettiğin kuponu aynı seçimler ve oranlarla yeniden videoya dönüştür.', 'Recreate a saved coupon video with the original picks and odds.'],
    srcSaved: ['Yüklenen kupon', 'Loaded coupon'],
    saveFile: ['Kupon JSON’unu indir', 'Download coupon JSON'], saveNote: ['Bu dosyayla videoyu yeniden üret veya Kupon Sonucu sayfasında sonuçları kontrol et.', 'Recreate the video with this file or use it to check your picks on the Coupon Result page.'],
    batch: ['Hepsini üret · 3 kupon × TR/EN = 6 video', 'Create all · 3 coupons × TR/EN = 6 videos'], postTitle: ['Paylaşım başlığı', 'Post title'], copyTitle: ['Başlığı kopyala', 'Copy title'],
    captionLabel: ['Video açıklaması', 'Video description'], copy: ['Açıklamayı kopyala', 'Copy description'],
    closePreview: ['Önizlemeyi kapat ve maç seç', 'Close preview and pick matches'],
    close: ['Kapat', 'Close'], copyLink: ['Bağlantıyı kopyala', 'Copy link'], downloadLink: ['Video indirme bağlantısı', 'Video download link'],
  };
  for (const el of document.querySelectorAll('[data-text]')) { const v = TEXT[el.dataset.text]; if (v) el.textContent = tr(v[0], v[1]); }
  for (const el of document.querySelectorAll('[data-aria]')) el.setAttribute('aria-label', tr(...TEXT[el.dataset.aria]));
  $('kpSearch').placeholder = tr('Takım ara (ör. Galatasaray)', 'Search team (e.g. Arsenal)');
  if (en) { document.documentElement.lang = 'en'; document.title = 'next90sim · Daily Picks'; $('kpLang').value = 'en'; }

  const canvas = $('kpCanvas'), ctx = canvas.getContext('2d');
  const logo = new Image(); logo.src = 'assets/next90sim-avatar.svg';
  let picked = [], own = [], mixes = [];
  /* V318 re-analysis state per risk level: marked match ids, fixed new picks, turned-down picks, freshly changed ids. */
  let marks = {}, overrides = {}, avoid = {}, fresh = {}, base = null, analysed = [], seq = Math.floor(Math.random() * 1e6);
  function resetRe() { for (const k of ['low', 'medium', 'high']) { marks[k] = new Set(); overrides[k] = new Map(); avoid[k] = new Set(); fresh[k] = new Set(); } }
  resetRe();
  let day = null, odds = null, result = null, excluded = new Set(), video = null, clock = 0, playing = false, last = 0, busy = false, controller = null, url = null, produced = null, stale = false;
  const batchUrls = [];
  let savedCoupons = [];
  const savedMode = () => $('kpSource').value === 'saved';

  const status = s => { $('kpStatus').textContent = s + (stale && !busy ? tr(' · Kupon değişti: yeni video için “Videoyu üret”e tekrar bas.', ' · Coupon changed: press “Create video” again for the new video.') : ''); };
  const Share = window.Next90StudioSharing;
  const sharing = Share.bind(window, { prefix: 'kp', matchPicker: $('kpLoad'), batch: $('kpBatchList'), status, tr });
  const tz = 'Europe/Istanbul';
  function timeOf(m, lang, withDay) {
    const d = new Date(m.kickoff);
    lang = lang || (en ? 'en' : 'tr');
    const hm = new Intl.DateTimeFormat('tr-TR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(d);
    const wd = withDay ? new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'tr-TR', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).format(d) + ' ' : '';
    return wd + (lang === 'en' ? hm + ' UTC+3' : hm + ' TSİ');
  }
  function localDate(m) { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(m.kickoff)); }
  function rangeLabel(dates, lang) {
    const f = d => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'tr-TR', { timeZone: tz, day: 'numeric', month: 'long' }).format(new Date(d + 'T12:00:00+03:00'));
    const a = dates[0], b = dates[dates.length - 1];
    return a === b ? dateLabel(a, lang) : f(a) + ' – ' + f(b);
  }
  function dateLabel(date, lang) {
    const d = new Date(date + 'T12:00:00+03:00');
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'tr-TR', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  }

  // ---- step 1: days
  (function fillDays() {
    const now = new Date();
    const multi = document.createElement('option');
    multi.value = NEXT5;
    multi.textContent = tr('Önümüzdeki 5 gün (bugün dahil) · farklı günlerden seç', 'Next 5 days (incl. today) · mix days');
    $('kpDate').append(multi);
    for (let i = 0; i <= 6; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      const iso = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
      const o = document.createElement('option');
      o.value = iso;
      o.textContent = (i === 0 ? tr('Bugün · ', 'Today · ') : i === 1 ? tr('Yarın · ', 'Tomorrow · ') : '') + dateLabel(iso, en ? 'en' : 'tr');
      $('kpDate').append(o);
    }
    $('kpDate').selectedIndex = 2;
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
  /* V312: matches keep the order in which they were ticked (first ticked = match 1); that order is the order of the
   * coupons and of the video, for the analysis coupons and the custom ones alike. */
  function syncPicked() {
    const on = [...document.querySelectorAll('#kpMatches input:checked')].map(i => Number(i.value));
    picked = picked.filter(id => on.includes(id)).concat(on.filter(id => !picked.includes(id)));
  }
  function selectedIds() { return picked.slice(); }
  function matchById(id) { return day ? day.matches.find(m => m.id === id) : null; }
  function renderOrder() {
    for (const row of document.querySelectorAll('#kpMatches .match-row')) {
      const i = picked.indexOf(Number(row.querySelector('input').value)), b = row.querySelector('.ord');
      b.textContent = i < 0 ? '' : String(i + 1); b.hidden = i < 0;
    }
    const box = $('kpOrder'); box.textContent = '';
    box.hidden = picked.length < 2;
    if (picked.length < 2) return;
    const h = document.createElement('p'); h.className = 'order-head'; h.textContent = tr(TEXT.order[0], TEXT.order[1]); box.append(h);
    const ol = document.createElement('ol');
    picked.forEach((id, i) => {
      const m = matchById(id); if (!m) return;
      const li = document.createElement('li');
      const n = document.createElement('b'); n.textContent = String(i + 1);
      const t = document.createElement('span'); t.textContent = m.home + ' – ' + m.away;
      const upB = document.createElement('button'); upB.type = 'button'; upB.textContent = '▲'; upB.title = tr('Yukarı taşı', 'Move up'); upB.disabled = busy || i === 0;
      const dn = document.createElement('button'); dn.type = 'button'; dn.textContent = '▼'; dn.title = tr('Aşağı taşı', 'Move down'); dn.disabled = busy || i === picked.length - 1;
      upB.onclick = () => movePick(i, -1); dn.onclick = () => movePick(i, 1);
      li.append(n, t, upB, dn); ol.append(li);
    });
    box.append(ol);
  }
  function movePick(i, d) {
    const j = i + d; if (j < 0 || j >= picked.length) return;
    [picked[i], picked[j]] = [picked[j], picked[i]];
    renderOrder();
    if (odds) rebuild();
  }
  function updateCount() {
    syncPicked(); renderOrder();
    const n = selectedIds().length;
    $('kpCount').textContent = tr(n + ' maç seçili (en fazla ' + MAX + ')', n + ' selected (max ' + MAX + ')');
    $('kpBuild').disabled = busy || n === 0;
    renderTierSets();
  }
  const norm = s => String(s || '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  function applySearch() {
    const q = norm($('kpSearch').value.trim());
    const list = $('kpMatches');
    let head = null, shown = 0;
    for (const el of list.children) {
      if (el.tagName === 'H3') { if (head) head.hidden = !shown; head = el; shown = 0; continue; }
      if (!el.dataset.search) continue;
      const hit = !q || el.dataset.search.includes(q) || el.querySelector('input').checked;
      el.hidden = !hit; if (hit) shown++;
    }
    if (head) head.hidden = !shown;
  }
  function renderMatches(keep) {
    const list = $('kpMatches');
    list.textContent = '';
    const ms = visibleMatches();
    if (!ms.length) {
      list.hidden = false;
      const p = document.createElement('p'); p.className = 'note'; p.style.padding = '12px';
      p.textContent = day && day.multi ? tr('Önümüzdeki 5 gün için tahmini olan maç bulunamadı.', 'No forecast matches in the next 5 days.') : tr('Bu gün için tahmini olan maç bulunamadı.', 'No forecast matches for this day.');
      list.append(p); updateCount(); return;
    }
    const groups = new Map();
    const lang = en ? 'en' : 'tr';
    const sorted = day.multi ? ms.slice().sort((a, b) => a.kickoff.localeCompare(b.kickoff)) : ms;
    for (const m of sorted) {
      const k = (day.multi ? dateLabel(localDate(m), lang) + ' · ' : '') + (m.league.name || '—');
      if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m);
    }
    let auto = 0;
    for (const [name, arr] of groups) {
      const h = document.createElement('h3'); h.textContent = name; list.append(h);
      arr.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
      for (const m of arr) {
        const row = document.createElement('label'); row.className = 'match-row';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = m.id;
        if (!day.multi && m.siteLeague && auto < 5) { cb.checked = true; auto++; }
        if (keep && keep.has(m.id)) cb.checked = true;
        row.dataset.search = norm(m.home + ' ' + m.away + ' ' + (m.league.name || ''));
        cb.onchange = () => { if (selectedIds().length > MAX) { cb.checked = false; status(tr('En fazla ' + MAX + ' maç seçilebilir.', 'Up to ' + MAX + ' matches.')); } updateCount(); };
        const t = document.createElement('time'); t.textContent = timeOf(m).split(' ')[0];
        const s = document.createElement('span'); s.textContent = m.home + ' – ' + m.away;
        const ord = document.createElement('b'); ord.className = 'ord'; ord.hidden = true;
        row.append(cb, ord, t, s); list.append(row);
      }
    }
    list.hidden = false;
    $('kpAll').disabled = $('kpNone').disabled = $('kpSearch').disabled = false;
    applySearch();
    updateCount();
  }

  $('kpLoad').onclick = async () => {
    if (busy) return;
    setBusy(true); status(tr('Maçlar getiriliyor…', 'Loading matches…'));
    try {
      if ($('kpDate').value === NEXT5) {
        const dates = [...$('kpDate').options].map(o => o.value).filter(v => v !== NEXT5).slice(0, 5);
        const days = await Promise.all(dates.map(d => getJson('kupon-api.php?action=day&date=' + encodeURIComponent(d)).catch(() => null)));
        if (!days.some(Boolean)) throw new Error(tr('Veri şu an alınamadı, biraz sonra tekrar dene.', 'Data is unavailable right now, try again shortly.'));
        const seen = new Set(), matches = [];
        for (const d of days) for (const m of (d && d.matches) || []) if (!seen.has(m.id)) { seen.add(m.id); matches.push(m); }
        day = { date: dates[0], dates, multi: true, matches, source: (days.find(Boolean) || {}).source };
      } else day = await getJson('kupon-api.php?action=day&date=' + encodeURIComponent($('kpDate').value));
      const dk = day.source === 'iddaa' ? TEXT.disclaimer : TEXT.disclaimerBsd;
      document.querySelector('[data-text="disclaimer"]').textContent = tr(dk[0], dk[1]);
      odds = null; result = null; excluded = new Set(); picked = []; own = []; mixes = []; resetRe(); renderCoupons(); renderOwn(); renderMix(); renderMatches();
      status(tr(visibleMatches().length + ' maç bulundu. Seçimi kontrol et.', visibleMatches().length + ' matches found. Check the selection.'));
    } catch (e) { status(e.message); } finally { setBusy(false); updateCount(); }
  };
  $('kpScope').onchange = () => { if (day) renderMatches(new Set(selectedIds())); };
  $('kpSearch').oninput = applySearch;
  $('kpAll').onclick = () => { let n = selectedIds().length; for (const r of document.querySelectorAll('#kpMatches .match-row:not([hidden]) input')) if (!r.checked && n < MAX) { r.checked = true; n++; } updateCount(); };
  $('kpNone').onclick = () => { for (const i of document.querySelectorAll('#kpMatches input')) i.checked = false; updateCount(); };

  // ---- step 2/3: odds and coupons
  $('kpBuild').onclick = async () => {
    const ids = selectedIds().slice(0, MAX);
    if (!ids.length || busy) return;
    setBusy(true); status(tr('Oranlar çekiliyor…', 'Fetching odds…'));
    try {
      odds = await getJson('kupon-api.php?action=odds&ids=' + ids.join(','));
      await loadCrests(chosenMatches());
      excluded = new Set(); resetRe();
      rebuild();
      const priced = result.pricedMatches;
      status(priced ? tr(priced + ' maçın oranı alındı. Kuponlar hazır.', 'Odds for ' + priced + ' matches. Coupons ready.') : tr('Seçilen maçlar için henüz oran yok.', 'No odds yet for the selected matches.'));
    } catch (e) { status(e.message); } finally { setBusy(false); }
  };

  function chosenMatches() {
    const ids = new Set(selectedIds());
    const ms = day ? day.matches : [];
    return selectedIds().map(id => ms.find(m => m.id === id)).filter(m => m && ids.has(m.id));
  }
  /* V320: optional number of matches per risk level (blank = all selected). */
  /* V322: each risk coupon has its own match list (unticked matches per tier; newly selected matches start ticked). */
  const tierOff = { low: new Set(), medium: new Set(), high: new Set() };
  function tierSets() { const ids = selectedIds(), o = {}; for (const k of C.ORDER) o[k] = ids.filter(id => !tierOff[k].has(id)); return o; }
  function renderTierSets() {
    const box = $('kpTierList'); if (!box) return;
    const open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.k));
    box.textContent = '';
    const ms = chosenMatches();
    $('kpTierSets').hidden = !ms.length;
    const changed = () => { renderTierSets(); if (odds && result) rebuild(); };
    for (const k of C.ORDER) {
      const d = document.createElement('details'); d.dataset.k = k; if (open.has(k)) d.open = true;
      const on = ms.filter(m => !tierOff[k].has(m.id)).length;
      const sm = document.createElement('summary'); sm.textContent = (C.ORDER.indexOf(k) + 1) + '. ' + C.tierName(k, en ? 'en' : 'tr') + ' · ' + on + ' / ' + ms.length + tr(' maç', ' matches'); d.append(sm);
      const tools = document.createElement('div'); tools.className = 'tools';
      const all = document.createElement('button'); all.type = 'button'; all.textContent = tr('Tümü', 'All'); all.onclick = () => { tierOff[k].clear(); changed(); };
      const none = document.createElement('button'); none.type = 'button'; none.textContent = tr('Hiçbiri', 'None'); none.onclick = () => { ms.forEach(m => tierOff[k].add(m.id)); changed(); };
      tools.append(all, none); d.append(tools);
      ms.forEach((m, i) => {
        const l = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !tierOff[k].has(m.id);
        cb.onchange = () => { if (cb.checked) tierOff[k].delete(m.id); else tierOff[k].add(m.id); changed(); };
        const sp = document.createElement('span'); sp.textContent = (i + 1) + '. ' + m.home + ' – ' + m.away; l.append(cb, sp); d.append(l);
      });
      box.append(d);
    }
  }
  function rebuild() {
    /* V308: every selected match is in every coupon; iddaa statistics (form, table, goals) feed the analysis. */
    const stats = (odds && odds.stats) || {};
    const prev = new Map(analysed.map(m => [m.id, m]));
    const ms = chosenMatches().map(m => { const o = prev.get(m.id); return o && o.stats === (stats[String(m.id)] || null) ? o : Object.assign({}, m, { stats: stats[String(m.id)] || null }); });
    analysed = ms;
    const events = (odds && odds.events) || {}, opts = { excluded, order: selectedIds(), sets: tierSets() };
    base = C.build(ms, events, opts);
    result = { pricedMatches: base.pricedMatches, coupons: {} };
    for (const k of C.ORDER) result.coupons[k] = overrides[k] && overrides[k].size ? C.withPicks(base.coupons[k], overrides[k], ms, events, opts) : base.coupons[k];
    const automatic = C.ORDER.flatMap(tier => overrides[tier]?.size ? [] : (base.coupons[tier]?.legs || [])
      .filter(leg => leg.selection.market === 'iddaa')
      .map(({ match, selection }) => ({ id: Number(match.id), kickoff: match.kickoff, tier,
        market: selection.st, outcome: selection.outcome, line: selection.line ?? null,
        probability: selection.p, odds: selection.odds })));
    if (automatic.length) void Next90StudioSharing.archivePredictions('coupon', automatic);
    renderCoupons();
    renderOwn();
    renderMix();
    prepareVideo();
  }
  const COLORS = { low: '#2fd47a', medium: '#f5b630', high: '#ff5a5f' };
  function renderCoupons() {
    const box = $('kpCoupons'); box.textContent = '';
    if (!result) { const p = document.createElement('p'); p.className = 'note'; p.textContent = tr(TEXT.couponsEmpty[0], TEXT.couponsEmpty[1]); box.append(p); return; }
    const lang = en ? 'en' : 'tr';
    const matches = new Map();
    for (const coupon of Object.values(result.coupons)) for (const leg of coupon?.legs || []) {
      if (leg.match.stats?.insight) matches.set(leg.match.id, leg.match);
    }
    if (matches.size) {
      const section = document.createElement('details');
      const heading = document.createElement('summary');
      heading.textContent = tr('Maçların takım defterleri', 'Team notebooks by match');
      section.append(heading);
      for (const match of matches.values()) {
        const notebook = Share.teamNotebook(document, match.home + ' – ' + match.away, ['home', 'away'].map(side => ({ name: match[side], book: match.stats.insight[side]?.notebook })), lang);
        if (notebook) section.append(notebook);
      }
      if (section.children.length > 1) box.append(section);
    }
    for (const key of C.ORDER) {
      const c = result.coupons[key];
      const card = document.createElement('div'); card.className = 'coupon'; card.style.setProperty('--c', COLORS[key]);
      const h = document.createElement('h3'); h.textContent = C.tierName(key, lang); card.append(h);
      const sub = document.createElement('p'); sub.className = 'sub'; sub.textContent = C.tierNote(key, lang); card.append(sub);
      if (!c) { const e = document.createElement('p'); e.className = 'empty'; e.textContent = tr('Bu seviyeye uygun seçim bulunamadı; daha fazla maç seç.', 'No suitable picks for this level; select more matches.'); card.append(e); box.append(card); continue; }
      const ol = document.createElement('ol');
      for (const leg of c.legs) {
        const li = document.createElement('li'); li.className = 're-pick';
        const mid = Number(leg.match.id);
        if (marks[key].has(mid)) li.classList.add('marked');
        li.tabIndex = 0; li.setAttribute('role', 'checkbox'); li.setAttribute('aria-checked', String(marks[key].has(mid)));
        const toggle = ev => { if (busy || ev.target.closest('button')) return; if (marks[key].has(mid)) marks[key].delete(mid); else marks[key].add(mid); renderCoupons(); };
        li.onclick = toggle; li.onkeydown = ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); toggle(ev); } };
        const info = document.createElement('div');
        const b = document.createElement('b'); b.textContent = (picked.indexOf(leg.match.id) + 1 || '•') + '. ' + leg.match.home + ' – ' + leg.match.away;
        if (fresh[key].has(mid)) { const nw = document.createElement('em'); nw.className = 'new'; nw.textContent = tr(TEXT.reNew[0], TEXT.reNew[1]); b.append(' ', nw); }
        const sm = document.createElement('small'); sm.textContent = C.label(leg.selection, leg.match, lang) + ' · ' + tr('ihtimal %', 'chance ') + Math.round(leg.selection.p * 100) + (en ? '%' : '') + ' · ' + timeOf(leg.match, lang, C.spansDays(c));
        info.append(b, sm);
        const odd = document.createElement('span'); odd.className = 'odd'; odd.textContent = leg.selection.odds.toFixed(2);
        const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = tr('Bu seçimi çıkar', 'Remove this pick');
        x.onclick = () => { excluded.add(leg.selection.key); overrides[key].delete(mid); rebuild(); };
        li.append(info, odd, x); ol.append(li);
      }
      card.append(ol);
      const tot = document.createElement('div'); tot.className = 'total';
      const a = document.createElement('span'); a.textContent = tr('Toplam oran ', 'Total odds ') + c.totalOdds.toFixed(2);
      const p = document.createElement('span'); p.textContent = tr('Tutma ihtimali ~%', 'Hit chance ~') + Math.round(c.hitChance * 100) + (en ? '%' : '');
      tot.append(a, p); card.append(tot);
      const bar = document.createElement('div'); bar.className = 're-bar';
      const run = document.createElement('button'); run.type = 'button'; run.className = 'primary';
      run.textContent = tr(TEXT.reRun[0], TEXT.reRun[1]) + (marks[key].size ? ' (' + marks[key].size + ')' : ''); run.disabled = busy || !marks[key].size;
      run.onclick = () => reanalyseTier(key);
      const all = document.createElement('button'); all.type = 'button'; all.textContent = tr(TEXT.reAll[0], TEXT.reAll[1]); all.disabled = busy;
      all.onclick = () => { marks[key] = new Set(c.legs.map(l => Number(l.match.id))); renderCoupons(); };
      bar.append(run, all);
      if (overrides[key].size) { const z = document.createElement('button'); z.type = 'button'; z.textContent = tr(TEXT.reReset[0], TEXT.reReset[1]); z.disabled = busy; z.onclick = () => { overrides[key] = new Map(); avoid[key] = new Set(); fresh[key] = new Set(); marks[key] = new Set(); rebuild(); }; bar.append(z); }
      const hint = document.createElement('p'); hint.className = 'sub re-hint'; hint.textContent = tr(TEXT.reHint[0], TEXT.reHint[1]);
      card.append(bar, hint);
      if (!c.reachedTarget) { const n = document.createElement('p'); n.className = 'sub'; n.style.marginTop = '8px'; n.textContent = tr('Hedef orana ulaşmak için yeterli uygun maç yok.', 'Not enough suitable matches to reach the target odds.'); card.append(n); }
      box.append(card);
    }
    if (excluded.size) {
      const r = document.createElement('button'); r.type = 'button'; r.textContent = tr('Çıkarılanları geri al', 'Restore removed picks');
      r.onclick = () => { excluded = new Set(); rebuild(); }; box.append(r);
    }
  }

  // ---- V312 step 4: the user's own coupons (any market on the bulletin; no chance, no risk level, no analysis)
  const OWN_MAX = 3, OWN_COLORS = ['#3fb6e8', '#b98be0', '#f08a4b'];
  const marketCache = new WeakMap();
  function marketsOf(m) {
    const ev = odds && odds.events && odds.events[String(m.id)];
    if (!ev) return [];
    if (!marketCache.has(ev)) marketCache.set(ev, C.marketList(m, ev));
    return marketCache.get(ev);
  }
  function ownMatches() { return odds ? chosenMatches().filter(m => marketsOf(m).length) : []; }
  function ownLegs(c) {
    const legs = [];
    for (const m of ownMatches()) {
      const p = c.picks[m.id]; if (!p) continue;
      const mk = marketsOf(m).find(x => x.id === p.mk), o = mk && mk.outcomes.find(x => x.name === p.out);
      if (o) legs.push({ match: m, selection: o.sel });
    }
    return legs;
  }
  function ownCoupons() { return own.map((c, i) => C.customCoupon(ownLegs(c), i + 1, c.name)).filter(Boolean); }
  const ownMode = () => $('kpSource').value === 'own';
  function ownTotal(c, el) {
    const cp = C.customCoupon(ownLegs(c), 1, '');
    el.textContent = '';
    const a = document.createElement('span');
    a.textContent = cp ? tr(cp.legs.length + ' seçim · Toplam oran ', cp.legs.length + ' picks · Total odds ') + cp.totalOdds.toFixed(2) : tr('Henüz seçim yok', 'No picks yet');
    el.append(a);
    if (cp && cp.minMbs > cp.legs.length) {
      const w = document.createElement('span'); w.className = 'mbs';
      w.textContent = tr('MBS ' + cp.minMbs + ': iddaa’da en az ' + cp.minMbs + ' maçla oynanır', 'Min. ' + cp.minMbs + ' matches on iddaa (MBS)');
      el.append(w);
    }
  }
  function ownChanged() { if (ownMode()) prepareVideo(); }
  function renderOwn() {
    const box = $('kpOwn'); box.textContent = '';
    const ms = ownMatches();
    $('kpOwnAdd').disabled = busy || !ms.length || own.length >= OWN_MAX;
    if (!ms.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = tr(TEXT.ownEmpty[0], TEXT.ownEmpty[1]); box.append(p); return; }
    if (!own.length) own.push({ name: '', picks: {} });
    own.forEach((c, ci) => {
      const card = document.createElement('div'); card.className = 'coupon own'; card.style.setProperty('--c', OWN_COLORS[ci]);
      const head = document.createElement('div'); head.className = 'own-head';
      const name = document.createElement('input'); name.type = 'text'; name.maxLength = 22; name.value = c.name; name.placeholder = tr('Kupon ', 'Coupon ') + (ci + 1);
      name.setAttribute('aria-label', tr('Kupon adı', 'Coupon name'));
      name.oninput = () => { c.name = name.value; }; name.onchange = ownChanged;
      const del = document.createElement('button'); del.type = 'button'; del.textContent = '✕'; del.title = tr('Kuponu sil', 'Delete coupon');
      del.onclick = () => { own.splice(ci, 1); renderOwn(); ownChanged(); };
      head.append(name, del); card.append(head);
      const ol = document.createElement('ol');
      const tot = document.createElement('div'); tot.className = 'total';
      ms.forEach(m => {
        const li = document.createElement('li'); li.className = 'own-row';
        const b = document.createElement('b'); b.textContent = (picked.indexOf(m.id) + 1) + '. ' + m.home + ' – ' + m.away;
        const sm = document.createElement('small'); sm.textContent = timeOf(m, null, day && day.multi);
        const mkSel = document.createElement('select'); mkSel.setAttribute('aria-label', tr('Pazar', 'Market'));
        const none = document.createElement('option'); none.value = ''; none.textContent = tr('— bu maç kupona girmesin —', '— leave this match out —'); mkSel.append(none);
        const list = marketsOf(m);
        for (const mk of list) { const o = document.createElement('option'); o.value = mk.id; o.textContent = mk.name + (mk.mbs > 1 ? ' · MBS ' + mk.mbs : ''); mkSel.append(o); }
        const outSel = document.createElement('select'); outSel.setAttribute('aria-label', tr('Seçim', 'Pick'));
        const odd = document.createElement('span'); odd.className = 'odd';
        const fillOut = () => {
          outSel.textContent = ''; const p = c.picks[m.id], mk = p && list.find(x => x.id === p.mk);
          outSel.hidden = !mk; odd.textContent = '';
          if (!mk) return;
          for (const oc of mk.outcomes) { const o = document.createElement('option'); o.value = oc.name; o.textContent = C.label(oc.sel, m, en ? 'en' : 'tr') + ' · ' + oc.odds.toFixed(2); outSel.append(o); }
          if (!mk.outcomes.some(x => x.name === p.out)) p.out = mk.outcomes[0].name;
          outSel.value = p.out; odd.textContent = mk.outcomes.find(x => x.name === p.out).odds.toFixed(2);
        };
        const p0 = c.picks[m.id];
        if (p0 && !list.some(x => x.id === p0.mk)) delete c.picks[m.id];
        mkSel.value = c.picks[m.id] ? c.picks[m.id].mk : '';
        mkSel.onchange = () => { if (!mkSel.value) delete c.picks[m.id]; else c.picks[m.id] = { mk: mkSel.value, out: null }; fillOut(); ownTotal(c, tot); ownChanged(); };
        outSel.onchange = () => { c.picks[m.id].out = outSel.value; fillOut(); ownTotal(c, tot); ownChanged(); };
        fillOut();
        const info = document.createElement('div'); info.append(b, sm);
        const pick = document.createElement('div'); pick.className = 'own-pick'; pick.append(mkSel, outSel);
        li.append(info, odd, pick); ol.append(li);
      });
      card.append(ol); ownTotal(c, tot); card.append(tot); box.append(card);
    });
    $('kpOwnAdd').disabled = busy || own.length >= OWN_MAX;
  }
  $('kpOwnAdd').onclick = () => { if (own.length < OWN_MAX) { own.push({ name: '', picks: {} }); renderOwn(); ownChanged(); } };
  $('kpSource').onchange = () => { $('kpSlots').hidden = ownMode() || mixMode() || savedMode(); prepareVideo(); };

  function reanalyseTier(key) {
    const c = result && result.coupons[key], b = base && base.coupons[key];
    if (!c || !b || !marks[key].size || busy) return;
    const events = (odds && odds.events) || {};
    const nc = C.reanalyse(c, marks[key], analysed, events, { avoid: avoid[key], excluded, order: selectedIds(), seed: ++seq, target: Math.max(b.target || 0, b.totalOdds * 0.92) });
    for (const l of c.legs) if (marks[key].has(Number(l.match.id))) avoid[key].add(l.selection.key);
    let changed = 0;
    for (const l of nc.legs) if (marks[key].has(Number(l.match.id))) { overrides[key].set(Number(l.match.id), l.selection.key); changed++; }
    fresh[key] = new Set(marks[key]); marks[key] = new Set();
    rebuild();
    const now = result.coupons[key];
    status(tr(C.tierName(key, 'tr') + ': ' + changed + ' maç yeniden analiz edildi · toplam oran ' + now.totalOdds.toFixed(2) + ' (ilk analiz ' + b.totalOdds.toFixed(2) + ')', C.tierName(key, 'en') + ': ' + changed + ' matches re-analysed · total odds ' + now.totalOdds.toFixed(2) + ' (first analysis ' + b.totalOdds.toFixed(2) + ')'));
  }

  // ---- V318 step 5: mixed coupons (analysis picks + the user's own picks, priced and risk-rated)
  const MIX_MAX = 3, MIX_COLORS = ['#5fd0c0', '#e88fb4', '#c6d45a'], RISK_COLORS = COLORS;
  const mixMode = () => $('kpSource').value === 'mix';
  function newMix() { return { name: '', from: 'medium', picks: {}, marks: new Set(), avoid: new Set(), fresh: new Set() }; }
  function pickOf(m, key) { for (const mk of marketsOf(m)) for (const oc of mk.outcomes) if (oc.sel.key === key) return { mk: mk.id, out: oc.name }; return null; }
  function analysedOf(m) { return analysed.find(x => x.id === m.id) || m; }
  function mixSel(m, p) {
    const mk = p && marketsOf(m).find(x => x.id === p.mk), o = mk && mk.outcomes.find(x => x.name === p.out);
    return o ? C.priceSelection(analysedOf(m), odds.events[String(m.id)], o.sel.key) : null;
  }
  function mixLegs(c) {
    const legs = [];
    for (const m of ownMatches()) { const s = c.picks[m.id] && mixSel(m, c.picks[m.id]); if (s) legs.push({ match: analysedOf(m), selection: s }); }
    return legs;
  }
  function mixCoupons() { return mixes.map((c, i) => C.mixCoupon(mixLegs(c), i + 1, c.name)).filter(Boolean); }
  function mixChanged() { if (mixMode()) prepareVideo(); }
  function seedMix(c) {
    const src = result && result.coupons[c.from];
    if (!src) return;
    c.picks = {}; c.fresh = new Set(); c.marks = new Set();
    for (const l of src.legs) { const p = pickOf(l.match, l.selection.key); if (p) c.picks[l.match.id] = Object.assign(p, { ai: true }); }
  }
  function fillMix(c) { seedMix(c); renderMix(); mixChanged(); }
  function reanalyseMix(c, ci) {
    if (!c.marks.size || busy) return;
    const ADD = { low: 1.3, medium: 1.75, high: 2.6 };
    const cur = C.mixCoupon(mixLegs(c), ci + 1, c.name) || { mix: true, tier: c.from, legs: [], totalOdds: 1, index: ci + 1, name: c.name };
    const tier = cur.legs.length ? cur.tier : c.from;
    const added = [...c.marks].filter(id => !cur.legs.some(l => Number(l.match.id) === id)).length;
    const target = Math.max(1.05, cur.totalOdds * 0.95 * Math.pow(ADD[tier], added));
    const nc = C.reanalyse(Object.assign({}, cur, { tier }), c.marks, analysed, odds.events, { avoid: c.avoid, excluded: new Set(), order: selectedIds(), seed: ++seq, target });
    for (const l of cur.legs) if (c.marks.has(Number(l.match.id))) c.avoid.add(l.selection.key);
    for (const l of nc.legs) if (c.marks.has(Number(l.match.id))) { const p = pickOf(l.match, l.selection.key); if (p) c.picks[l.match.id] = Object.assign(p, { ai: true }); }
    c.fresh = new Set(c.marks); c.marks = new Set();
    renderMix(); mixChanged();
  }
  function mixTotal(c, ci, el) {
    const cp = C.mixCoupon(mixLegs(c), ci + 1, c.name);
    el.textContent = '';
    const a = document.createElement('span');
    a.textContent = cp ? tr(cp.legs.length + ' seçim · Toplam oran ', cp.legs.length + ' picks · Total odds ') + cp.totalOdds.toFixed(2) : tr('Henüz seçim yok', 'No picks yet');
    el.append(a);
    if (cp) {
      const p = document.createElement('span'); p.textContent = tr('Tutma ihtimali ~%', 'Hit chance ~') + (cp.hitChance * 100 < 1 ? (cp.hitChance * 100).toFixed(1) : Math.round(cp.hitChance * 100)) + (en ? '%' : '');
      const r = document.createElement('span'); r.className = 'risk'; r.style.color = RISK_COLORS[cp.tier]; r.textContent = C.tierName(cp.tier, en ? 'en' : 'tr');
      el.append(p, r);
      if (cp.minMbs > cp.legs.length) { const w = document.createElement('span'); w.className = 'mbs'; w.textContent = tr('MBS ' + cp.minMbs + ': iddaa’da en az ' + cp.minMbs + ' maçla oynanır', 'Min. ' + cp.minMbs + ' matches on iddaa (MBS)'); el.append(w); }
    }
  }
  function renderMix() {
    const box = $('kpMix'); if (!box) return; box.textContent = '';
    const ms = result ? ownMatches() : [];
    $('kpMixAdd').disabled = busy || !ms.length || mixes.length >= MIX_MAX;
    if (!ms.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = tr(TEXT.ownEmpty[0], TEXT.ownEmpty[1]); box.append(p); return; }
    if (!mixes.length) { const c = newMix(); mixes.push(c); seedMix(c); }
    const lang = en ? 'en' : 'tr';
    mixes.forEach((c, ci) => {
      const card = document.createElement('div'); card.className = 'coupon own mix'; card.style.setProperty('--c', MIX_COLORS[ci]);
      const head = document.createElement('div'); head.className = 'own-head';
      const name = document.createElement('input'); name.type = 'text'; name.maxLength = 22; name.value = c.name; name.placeholder = tr('Karma ', 'Mix ') + (ci + 1);
      name.setAttribute('aria-label', tr('Kupon adı', 'Coupon name'));
      name.oninput = () => { c.name = name.value; }; name.onchange = mixChanged;
      const del = document.createElement('button'); del.type = 'button'; del.textContent = '✕'; del.title = tr('Kuponu sil', 'Delete coupon');
      del.onclick = () => { mixes.splice(ci, 1); renderMix(); mixChanged(); };
      head.append(name, del); card.append(head);
      const from = document.createElement('div'); from.className = 'mix-from';
      const fl = document.createElement('span'); fl.textContent = tr(TEXT.mixFrom[0], TEXT.mixFrom[1]);
      const fs = document.createElement('select'); fs.setAttribute('aria-label', tr(TEXT.mixFrom[0], TEXT.mixFrom[1]));
      for (const k of C.ORDER) { const o = document.createElement('option'); o.value = k; o.textContent = C.tierName(k, lang); o.disabled = !(result && result.coupons[k]); fs.append(o); }
      fs.value = c.from; fs.onchange = () => { c.from = fs.value; };
      const fb = document.createElement('button'); fb.type = 'button'; fb.textContent = tr(TEXT.mixFill[0], TEXT.mixFill[1]); fb.onclick = () => fillMix(c);
      from.append(fl, fs, fb); card.append(from);
      const ol = document.createElement('ol');
      const tot = document.createElement('div'); tot.className = 'total';
      ms.forEach(m => {
        const li = document.createElement('li'); li.className = 'own-row';
        const mid = Number(m.id);
        if (c.marks.has(mid)) li.classList.add('marked');
        const mark = document.createElement('label'); mark.className = 'mix-mark';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = c.marks.has(mid);
        cb.onchange = () => { if (cb.checked) c.marks.add(mid); else c.marks.delete(mid); renderMix(); };
        const cbt = document.createElement('span'); cbt.textContent = tr('değiştir', 'change');
        mark.append(cb, cbt);
        const b = document.createElement('b'); b.textContent = (picked.indexOf(m.id) + 1) + '. ' + m.home + ' – ' + m.away;
        if (c.fresh.has(mid)) { const nw = document.createElement('em'); nw.className = 'new'; nw.textContent = tr(TEXT.reNew[0], TEXT.reNew[1]); b.append(' ', nw); }
        const sm = document.createElement('small');
        const mkSel = document.createElement('select'); mkSel.setAttribute('aria-label', tr('Pazar', 'Market'));
        const none = document.createElement('option'); none.value = ''; none.textContent = tr('— bu maç kupona girmesin —', '— leave this match out —'); mkSel.append(none);
        const list = marketsOf(m);
        for (const mk of list) { const o = document.createElement('option'); o.value = mk.id; o.textContent = mk.name + (mk.mbs > 1 ? ' · MBS ' + mk.mbs : ''); mkSel.append(o); }
        const outSel = document.createElement('select'); outSel.setAttribute('aria-label', tr('Seçim', 'Pick'));
        const odd = document.createElement('span'); odd.className = 'odd';
        const fillOut = () => {
          outSel.textContent = ''; const p = c.picks[m.id], mk = p && list.find(x => x.id === p.mk);
          outSel.hidden = !mk; odd.textContent = '';
          sm.textContent = timeOf(m, null, day && day.multi);
          if (!mk) return;
          for (const oc of mk.outcomes) { const o = document.createElement('option'); o.value = oc.name; o.textContent = C.label(oc.sel, m, lang) + ' · ' + oc.odds.toFixed(2); outSel.append(o); }
          if (!mk.outcomes.some(x => x.name === p.out)) p.out = mk.outcomes[0].name;
          outSel.value = p.out; odd.textContent = mk.outcomes.find(x => x.name === p.out).odds.toFixed(2);
          const s = mixSel(m, p);
          if (s) sm.textContent = tr('ihtimal %', 'chance ') + Math.round(s.p * 100) + (en ? '%' : '') + ' · ' + (p.ai ? tr('analiz seçimi', 'analysis pick') : tr('senin seçimin', 'your pick')) + ' · ' + timeOf(m, null, day && day.multi);
        };
        const p0 = c.picks[m.id];
        if (p0 && !list.some(x => x.id === p0.mk)) delete c.picks[m.id];
        mkSel.value = c.picks[m.id] ? c.picks[m.id].mk : '';
        mkSel.onchange = () => { if (!mkSel.value) delete c.picks[m.id]; else c.picks[m.id] = { mk: mkSel.value, out: null, ai: false }; c.fresh.delete(mid); fillOut(); mixTotal(c, ci, tot); mixChanged(); };
        outSel.onchange = () => { c.picks[m.id].out = outSel.value; c.picks[m.id].ai = false; c.fresh.delete(mid); fillOut(); mixTotal(c, ci, tot); mixChanged(); };
        fillOut();
        const info = document.createElement('div'); info.append(b, sm);
        const pick = document.createElement('div'); pick.className = 'own-pick'; pick.append(mkSel, outSel);
        li.append(info, odd, mark, pick); ol.append(li);
      });
      card.append(ol); mixTotal(c, ci, tot); card.append(tot);
      const bar = document.createElement('div'); bar.className = 're-bar';
      const run = document.createElement('button'); run.type = 'button'; run.className = 'primary';
      run.textContent = tr(TEXT.reRun[0], TEXT.reRun[1]) + (c.marks.size ? ' (' + c.marks.size + ')' : ''); run.disabled = busy || !c.marks.size;
      run.onclick = () => reanalyseMix(c, ci);
      const all = document.createElement('button'); all.type = 'button'; all.textContent = tr(TEXT.reAll[0], TEXT.reAll[1]);
      all.onclick = () => { c.marks = new Set(ms.map(m => Number(m.id))); renderMix(); };
      bar.append(run, all); card.append(bar);
      box.append(card);
    });
    $('kpMixAdd').disabled = busy || mixes.length >= MIX_MAX;
  }
  $('kpMixAdd').onclick = () => { if (mixes.length < MIX_MAX) { const c = newMix(); mixes.push(c); fillMix(c); } };

  // ---- club crests from the site's own logo archive (BSD id -> catalog id, else name)
  let bsdMap = null;
  const crestImages = new Map(), crests = {};
  async function clubMap() {
    if (bsdMap) return bsdMap;
    try {
      const d = await (await fetch('assets/bsd-clubs.json?v=334')).json();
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
      /* V310: iddaa writes clubs short or in Turkish ("Coventry", "Bayern Münih"); resolve them to the catalog crest. */
      const Match = window.Next90ClubMatch;
      const team = (cid && Cat.all.find(t => t.id === cid)) || (Match ? Match.resolve(Cat, name, m.league && m.league.name) : Cat.find(name));
      const src = team && Cat.logo(team);
      crests[name] = null;
      if (src) jobs.push(loadImage(src).then(img => { crests[name] = img; }));
    }
    await Promise.all(jobs);
  }

  // ---- video
  function chosenTiers() {
    const out = [];
    for (const id of ['kpSlot1', 'kpSlot2', 'kpSlot3']) { const v = $(id).value; if (v !== 'none' && !out.includes(v)) out.push(v); }
    return out;
  }
  function videoCoupons(tiers) { return savedMode() ? savedCoupons : ownMode() ? ownCoupons() : mixMode() ? mixCoupons() : (tiers || []).map(k => result && result.coupons[k]).filter(Boolean); }
  function couponDates(coupons) {
    return [...new Set(coupons.flatMap(c => c.legs.map(l => localDate(l.match))))].sort();
  }
  function couponDateLabel(dates, lang) {
    return dates.length > 1 ? rangeLabel(dates, lang) : dateLabel(dates[0] || day.date, lang);
  }
  function spec(tiers, lang) {
    const coupons = videoCoupons(tiers);
    if (!coupons.length) return null;
    const dates = couponDates(coupons);
    return { coupons, coupon: coupons[0], lang, logo, crests, pace: $('kpPace').value, legChance: $('kpLegChance').checked, couponChance: $('kpCouponChance').checked, dateLabel: couponDateLabel(dates, lang), timeOf: m => timeOf(m, lang, dates.length > 1) };
  }
  function postCopy(s) {
    return Share.socialCopy(s ? s.coupons.flatMap(c => c.legs.map(l => l.match)) : [], s?.lang, 'coupon', s?.dateLabel);
  }
  function clockText(sec) { sec = Math.round(sec); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function showDuration() {
    const sp = Number($('kpSpeed').value) || 1;
    $('kpDuration').textContent = video ? tr('Video süresi: ', 'Video length: ') + clockText(video.duration / sp) + (sp > 1 ? ' (' + sp + '×)' : '') : '';
  }
  function prepareVideo() {
    /* V318: any change to the coupons (re-analysis, mixed picks, tiers, language) makes an already exported MP4 stale:
     * it used to stay on screen with its Save link, so the old coupon was downloaded after a re-analysis. */
    if (!busy && (produced || url)) {
      if (url) { URL.revokeObjectURL(url); url = null; }
      produced = null; sharing.hidePreview(); $('kpDownload').hidden = $('kpShare').hidden = true;
      stale = true;
    }
    const tiers = chosenTiers();
    const s = spec(tiers, $('kpLang').value);
    video = s ? V.createShow(s) : null;
    if (result && mixMode() && !s) status(tr('Karma kuponda henüz seçim yok: 5. adımda analiz kuponundan doldur ya da pazar seç.', 'Your mixed coupon has no picks yet: fill it from an analysis coupon or pick markets in step 5.'));
    else if (result && ownMode() && !s) status(tr('Kendi kuponunda henüz seçim yok: 4. adımda maçlara pazar ve seçim ekle.', 'Your own coupon has no picks yet: add markets in step 4.'));
    else if (result && tiers.length && !s) status(tr('Seçilen risk seviyeleri için kupon yok; başka seviye seç.', 'No coupon for the chosen risk levels; pick another level.'));
    clock = 0; playing = false; stopVoice(); $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]);
    const ok = !!video && !busy;
    $('kpPlay').disabled = $('kpSeek').disabled = $('kpExport').disabled = !ok;
    $('kpBatch').disabled = busy || !result || ownMode() || mixMode() || savedMode() || !C.ORDER.some(k => result.coupons[k]);
    $('kpSave').disabled = busy || !s;
    sharing.showCopy(lang => postCopy(spec(tiers, lang)), '', s?.lang);
    showDuration();
    draw();
  }
  // ---- soundtrack (synthesised per video; cached per video + speed)
  let ac = null, track = null, trackKey = null, trackJob = null, voice = null;
  function audioCtx() {
    if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function soundtrack(v, speed) {
    if (!A || !v) return Promise.resolve(null);
    if (trackKey && trackKey.v === v && trackKey.speed === speed && trackJob) return trackJob;
    trackKey = { v, speed };
    trackJob = A.render({ duration: v.duration, cues: v.cues, tiers: v.tiers, speed }).then(b => { track = b; return b; }).catch(() => null);
    return trackJob;
  }
  function stopVoice() { if (voice) { try { voice.stop(); } catch {} voice = null; } }
  async function startVoice() {
    stopVoice();
    if (!$('kpAudio').checked || !video) return;
    const ctx = audioCtx(); if (!ctx) return;
    const v = video, buf = await soundtrack(v, 1);
    if (!buf || !playing || video !== v) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = .9;
    src.buffer = buf; src.connect(g); g.connect(ctx.destination);
    src.start(0, Math.min(clock, buf.duration - .01)); voice = src;
  }
  $('kpAudio').onchange = () => { if (playing) startVoice(); else stopVoice(); };

  function draw() {
    if (!video) { ctx.fillStyle = '#ddd2bd'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    video.draw(ctx, clock);
    $('kpSeek').value = String(Math.round(clock / video.duration * 1000));
  }
  $('kpSlot1').onchange = $('kpSlot2').onchange = $('kpSlot3').onchange = $('kpLang').onchange = $('kpPace').onchange = $('kpLegChance').onchange = $('kpCouponChance').onchange = prepareVideo;
  $('kpSpeed').onchange = showDuration;
  for (const b of document.querySelectorAll('[data-preset]')) b.onclick = () => {
    const list = b.dataset.preset.split(',');
    ['kpSlot1', 'kpSlot2', 'kpSlot3'].forEach((id, i) => { $(id).value = list[i] || 'none'; });
    prepareVideo();
  };
  $('kpPlay').onclick = () => { if (!video) return; if (clock >= video.duration) clock = 0; playing = !playing; $('kpPlay').textContent = playing ? tr(TEXT.pause[0], TEXT.pause[1]) : tr(TEXT.play[0], TEXT.play[1]); if (playing) { audioCtx(); startVoice(); } else stopVoice(); };
  $('kpSeek').oninput = () => { if (!video) return; playing = false; stopVoice(); $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]); clock = Number($('kpSeek').value) / 1000 * video.duration; draw(); };
  function loop(now) {
    if (playing && video) {
      if (last) { clock = Math.min(video.duration, clock + Math.min(.1, (now - last) / 1000)); draw(); if (clock >= video.duration) { playing = false; stopVoice(); $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]); } }
      last = now;
    } else last = 0;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  logo.onload = () => draw();
  // Print and handwriting faces must be ready before frames are drawn (preview and export use the same draw path).
  const fontsReady = (V.loadFonts ? V.loadFonts() : Promise.resolve()).then(() => draw());
  draw();

  function setBusy(v) {
    busy = v;
    for (const id of ['kpLoad', 'kpDate', 'kpScope', 'kpAll', 'kpNone', 'kpSearch', 'kpSlot1', 'kpSlot2', 'kpSlot3', 'kpPace', 'kpSpeed', 'kpAudio', 'kpLang', 'kpSoftware', 'kpFile', 'kpLegChance', 'kpCouponChance']) $(id).disabled = v || ((id === 'kpAll' || id === 'kpNone' || id === 'kpSearch') && !day);
    for (const i of document.querySelectorAll('#kpMatches input,.coupon button,[data-preset]')) i.disabled = v;
    $('kpBuild').disabled = v || !selectedIds().length;
    const ok = !!video && !v;
    $('kpPlay').disabled = $('kpSeek').disabled = $('kpExport').disabled = !ok;
    $('kpBatch').disabled = v || !result || ownMode() || mixMode() || savedMode() || !C.ORDER.some(k => result && result.coupons[k]);
    $('kpSource').disabled = v; $('kpOwnAdd').disabled = v || !ownMatches().length || own.length >= OWN_MAX;
    for (const i of document.querySelectorAll('#kpOwn input,#kpOwn select,#kpOwn button,#kpMix input,#kpMix select,#kpMix button')) i.disabled = v;
    $('kpMixAdd').disabled = v || !(result && ownMatches().length) || mixes.length >= MIX_MAX;
    renderOrder();
  }

  function fileName(tiers, lang, noSpeed) {
    const cs = videoCoupons(tiers);
    const dates = cs.length ? [...new Set(cs.flatMap(c => c.legs.map(l => localDate(l.match))))].sort() : [day ? day.date : ''];
    const tag = dates.length > 1 ? dates[0] + '_' + dates[dates.length - 1] : dates[0];
    const sp = Number($('kpSpeed').value) || 1;
    return 'next90sim-kupon-' + tag + '-' + (savedMode() ? 'arsiv-' + cs.length : ownMode() ? 'kendi-' + cs.length : mixMode() ? 'karma-' + cs.map(c => c.tier).join('-') : tiers.join('-')) + '-' + lang + (sp > 1 && !noSpeed ? '-' + sp.toFixed(1) + 'x' : '') + '.mp4';
  }
  async function render(tiers, lang, onProgress) {
    const s = spec(tiers, lang);
    if (!s) return null;
    await fontsReady;
    const v = V.createShow(s);
    const q = resolution(), sz = SekmeVideo.size ? SekmeVideo.size(q, 'portrait') : { width: 1080, height: 1920 }; /* V333: 1080p / 1440p from the shared picker */
    const out = document.createElement('canvas'); out.width = sz.width; out.height = sz.height;
    const octx = out.getContext('2d');
    // Speed is applied here (not by withSpeed) so the soundtrack is built for the final timeline: same music tempo, accents on the sped-up cards.
    const sp = Math.min(3, Math.max(1, Number($('kpSpeed').value) || 1)), dur = v.duration / sp;
    let withAudio = false, audioBuffers = {}, events = [];
    if ($('kpAudio').checked && A) {
      const ctx = audioCtx();
      const buf = ctx ? await A.render({ duration: v.duration, cues: v.cues, tiers: v.tiers, speed: sp }) : null;
      if (buf) { withAudio = true; audioBuffers = { couponTrack: buf }; events = [{ type: 'kickoff', elapsed: 0, at: 0, audioKey: 'couponTrack', audioGain: 1, audioDuration: dur }]; }
    }
    const job = { downloadName: fileName(tiers, lang), canvas: out, duration: dur, speed: 1, appliedSpeed: sp > 1 ? sp : undefined, orientation: 'portrait', quality: q, fps: 60, withAudio, audioBuffers, audioContext: withAudio ? ac : null, forceNative: false, signal: controller.signal, events, draw: t => v.draw(octx, Math.min(v.duration, t * sp)), isCut: () => false, onProgress };
    if ($('kpSoftware').checked) job.encodingConfig = { software: true, width: sz.width, height: sz.height };
    try { return await SekmeVideo.create(job); }
    catch (error) {
      if (error.name === 'AbortError' || job.encodingConfig || !SekmeVideo.useSoftware?.(window, '1080')) throw error;
      status(tr('Hızlı kodlayıcı yok; yazılım kodlayıcıyla tamamlanıyor…', 'Fast encoder unavailable; completing with the software encoder…'));
      return await SekmeVideo.create({ ...job, encodingConfig: { software: true, width: sz.width, height: sz.height } });
    }
  }

  $('kpExport').onclick = async () => {
    if (busy || !video) return;
    playing = false; setBusy(true); controller = new AbortController();
    sharing.hidePreview(); $('kpDownload').hidden = $('kpShare').hidden = true; $('kpCancel').hidden = false;
    if (url) { URL.revokeObjectURL(url); url = null; }
    const tiers = chosenTiers(), lang = $('kpLang').value;
    try {
      status(tr('Video hazırlanıyor…', 'Preparing video…'));
      stale = false;
      produced = await render(tiers, lang, p => status(tr('Video hazırlanıyor · ', 'Preparing video · ') + Math.round(p * 100) + '%'));
      url = SekmeVideo.resultUrl(produced);
      sharing.showPreview(url);
      $('kpDownload').href = url; $('kpDownload').download = fileName(tiers, lang).replace(/\.mp4$/, '.' + (produced.extension || 'mp4'));
      $('kpDownload').hidden = false;
      $('kpShare').hidden = !!window.Next90VideoDelivery?.ios(window) || !navigator.canShare;
      status(tr('Video hazır.', 'Video ready.'));
    } catch (e) {
      status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e));
    } finally { $('kpCancel').hidden = true; controller = null; setBusy(false); }
  };
  $('kpCancel').onclick = () => controller?.abort();

  $('kpBatch').onclick = async () => {
    if (busy || !result) return;
    playing = false; setBusy(true); controller = new AbortController(); $('kpCancel').hidden = false;
    for (const u of batchUrls.splice(0)) URL.revokeObjectURL(u);
    $('kpBatchList').replaceChildren();
    const jobs = [];
    for (const tier of C.ORDER) if (result.coupons[tier]) for (const lang of ['tr', 'en']) jobs.push([tier, lang]);
    try {
      for (let i = 0; i < jobs.length; i++) {
        const [tier, lang] = jobs[i], postSpec = spec([tier], lang);
        const name = C.tierName(tier, en ? 'en' : 'tr') + ' · ' + (lang === 'tr' ? 'Türkçe' : 'English');
        const r = await render([tier], lang, p => status((i + 1) + '/' + jobs.length + ' · ' + name + ' · ' + Math.round(p * 100) + '%'));
        const u = SekmeVideo.resultUrl(r); batchUrls.push(u);
        const a = document.createElement('a'); a.className = 'primary'; a.href = u; a.download = fileName([tier], lang).replace(/\.mp4$/, '.' + (r.extension || 'mp4'));
        a.textContent = tr('İndir · ', 'Download · ') + name;
        a.onclick = event => sharing.save(event, r, a.download, u);
        sharing.appendBatch(a, name, shareLang => postCopy({ ...postSpec, lang: shareLang, dateLabel: couponDateLabel(couponDates(postSpec.coupons), shareLang) }), lang);
      }
      status(tr('Tüm videolar hazır.', 'All videos ready.'));
    } catch (e) {
      status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e));
    } finally { $('kpCancel').hidden = true; controller = null; setBusy(false); }
  };

  const saveVideo = event => sharing.save(event, produced, $('kpDownload').download, url);
  $('kpShare').onclick = $('kpDownload').onclick = saveVideo;

  const resolutionSelect = () => document.querySelector('select[data-video-resolution]');
  function resolution() { return resolutionSelect()?.value || SekmeVideo.quality(); }
  $('kpFile').onchange = async () => {
    const field = $('kpFile'), pickedFile = field.files[0];
    if (!pickedFile || busy) return;
    if (pickedFile.size > 400000) {
      field.value = '';
      status(tr('Dosya çok büyük.', 'File too large.'));
      return;
    }
    let loaded = false;
    setBusy(true);
    try {
      const R = window.Next90CouponResults;
      const saved = R.unpack(await pickedFile.text());
      const restored = saved.coupons.map(R.restore);
      savedCoupons = restored;
      loaded = true;
      const option = $('kpSource').querySelector('[value="saved"]');
      option.hidden = option.disabled = false;
      $('kpSource').value = 'saved';
      $('kpSlots').hidden = true;
      if (saved.lang) $('kpLang').value = saved.lang;
      const opts = saved.video || {};
      if (opts.pace) $('kpPace').value = opts.pace;
      if (opts.speed && [...$('kpSpeed').options].some(o => Number(o.value) === opts.speed)) $('kpSpeed').value = String(opts.speed);
      if (opts.quality && resolutionSelect()) resolutionSelect().value = opts.quality;
      for (const [key, id] of [['legChance','kpLegChance'], ['couponChance','kpCouponChance'], ['audio','kpAudio']]) {
        if (key in opts) $(id).checked = opts[key];
      }
      for (const url of batchUrls.splice(0)) URL.revokeObjectURL(url);
      $('kpBatchList').replaceChildren();
      status(tr('Kupon yükleniyor…', 'Loading coupon…'));
      await loadCrests(restored.flatMap(c => c.legs.map(l => l.match))).catch(() => {});
      status(tr('Kupon yüklendi: ', 'Coupon loaded: ') + pickedFile.name);
    } catch { status(tr('Bu dosya bir next90 kupon JSON’u değil.', 'This is not a next90 coupon JSON file.')); }
    finally {
      field.value = '';
      setBusy(false);
      if (loaded) prepareVideo();
    }
  };

  /* V323: the coupons of this video as a file for the result page (kupon-sonuc.html); also kept in this browser. */
  $('kpSave').onclick = () => {
    const R = window.Next90CouponResults, cs = videoCoupons(chosenTiers());
    if (busy || !R || !cs.length) return;
    const lang = $('kpLang').value, file = R.pack(cs, C, { lang, video: {
      pace: $('kpPace').value, speed: Number($('kpSpeed').value) || 1, quality: resolution(),
      legChance: $('kpLegChance').checked, couponChance: $('kpCouponChance').checked, audio: $('kpAudio').checked,
    } });
    const day0 = R.days(file)[0] || 'kupon';
    const name = 'next90-kupon-' + day0 + '-' + (savedMode() ? 'arsiv' : ownMode() ? 'kendi' : mixMode() ? 'karma' : chosenTiers().join('-')) + '.json';
    const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try {
      const key = 'next90-coupon-history', list = JSON.parse(localStorage.getItem(key) || '[]').filter(x => x && x.name !== name);
      list.unshift({ name, saved: new Date().toISOString(), file }); localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
    } catch {}
    status(tr('Kupon dosyası indirildi: ', 'Coupon file downloaded: ') + name);
  };
  window.Next90CouponStudio = { get state() { return { day, odds, result, base, video, mixes, marks, overrides }; }, reanalyse: reanalyseTier, mark: (k, id) => { marks[k].add(Number(id)); renderCoupons(); }, draw: t => { clock = t; draw(); } };
})();
