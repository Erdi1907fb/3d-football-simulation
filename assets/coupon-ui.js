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
    pace: ['Video uzunluğu', 'Video length'], paceShort: ['Kısa (maç başı ~3 sn)', 'Short (~3 s per match)'], paceNormal: ['Normal (maç başı ~4 sn)', 'Normal (~4 s per match)'], paceLong: ['Uzun (maç başı ~6 sn)', 'Long (~6 s per match)'], speed: ['Video hızı (hızlı = daha kısa, daha hızlı üretim)', 'Video speed (faster = shorter, quicker export)'], tierLow: ['Düşük Risk', 'Low Risk'], tierMedium: ['Orta Risk', 'Medium Risk'], tierHigh: ['Yüksek Risk', 'High Risk'],
    videoLang: ['Video dili', 'Video language'], export: ['Videoyu üret', 'Create video'], cancel: ['İptal', 'Cancel'], download: ['İndir', 'Download'], share: ['Paylaş', 'Share'],
    step4: ['4 · Kendi kuponun', '4 · Your own coupon'],
    ownIntro: ['Oranlar çekildikten sonra kendi kuponunu kur: her maç için iddaa’daki istediğin pazarı ve seçimi seç (1.5 üst, handikap, korner, oyuncu golü…). En fazla 3 kupon. Bu kuponlarda ihtimal, risk seviyesi ve analiz yoktur; yalnızca seçim, oran ve toplam oran gösterilir.', 'After fetching odds, build your own coupon: pick any iddaa market and outcome for each match (over 1.5, handicap, corners, player to score…). Up to 3 coupons. No chance, risk level or analysis here; only the picks, their odds and the total.'],
    ownEmpty: ['Önce maç seçip oranları çek.', 'Select matches and fetch the odds first.'],
    ownAdd: ['+ Kupon ekle', '+ Add coupon'], source: ['Videoda', 'In the video'], srcAuto: ['Analiz kuponları (risk seviyeleri)', 'Analysis coupons (risk levels)'], srcOwn: ['Kendi kuponlarım', 'My own coupons'],
    order: ['Videodaki maç sırası (işaretleme sırası)', 'Match order in the video (tick order)'],
    batch: ['Hepsini üret · 3 kupon × TR/EN = 6 video', 'Create all · 3 coupons × TR/EN = 6 videos'], captionLabel: ['Paylaşım metni', 'Post caption'], copy: ['Metni kopyala', 'Copy caption'],
  };
  for (const el of document.querySelectorAll('[data-text]')) { const v = TEXT[el.dataset.text]; if (v) el.textContent = tr(v[0], v[1]); }
  $('kpSearch').placeholder = tr('Takım ara (ör. Galatasaray)', 'Search team (e.g. Arsenal)');
  if (en) { document.documentElement.lang = 'en'; document.title = 'next90sim · Daily Picks'; $('kpLang').value = 'en'; }

  const canvas = $('kpCanvas'), ctx = canvas.getContext('2d');
  const logo = new Image(); logo.src = 'assets/next90sim.png';
  let picked = [], own = [];
  let day = null, odds = null, result = null, excluded = new Set(), video = null, clock = 0, playing = false, last = 0, busy = false, controller = null, url = null, produced = null;
  const batchUrls = [];

  const status = s => { $('kpStatus').textContent = s; };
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
      odds = null; result = null; excluded = new Set(); picked = []; own = []; renderCoupons(); renderOwn(); renderMatches();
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
      excluded = new Set();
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
  function rebuild() {
    /* V308: every selected match is in every coupon; iddaa statistics (form, table, goals) feed the analysis. */
    const stats = (odds && odds.stats) || {};
    const ms = chosenMatches().map(m => Object.assign({}, m, { stats: stats[String(m.id)] || null }));
    result = C.build(ms, (odds && odds.events) || {}, { excluded, order: selectedIds() });
    renderCoupons();
    renderOwn();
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
        const b = document.createElement('b'); b.textContent = (picked.indexOf(leg.match.id) + 1 || '•') + '. ' + leg.match.home + ' – ' + leg.match.away;
        const sm = document.createElement('small'); sm.textContent = C.label(leg.selection, leg.match, lang) + ' · ' + tr('ihtimal %', 'chance ') + Math.round(leg.selection.p * 100) + (en ? '%' : '') + ' · ' + timeOf(leg.match, lang, C.spansDays(c));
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
  $('kpSource').onchange = () => { $('kpSlots').hidden = ownMode(); prepareVideo(); };

  // ---- club crests from the site's own logo archive (BSD id -> catalog id, else name)
  let bsdMap = null;
  const crestImages = new Map(), crests = {};
  async function clubMap() {
    if (bsdMap) return bsdMap;
    try {
      const d = await (await fetch('assets/bsd-clubs.json?v=313')).json();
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
  function videoCoupons(tiers) { return ownMode() ? ownCoupons() : (tiers || []).map(k => result && result.coupons[k]).filter(Boolean); }
  function spec(tiers, lang) {
    const coupons = videoCoupons(tiers);
    if (!coupons.length) return null;
    const multi = coupons.some(c => C.spansDays(c));
    const dates = [...new Set(coupons.flatMap(c => c.legs.map(l => localDate(l.match))))].sort();
    return { coupons, coupon: coupons[0], lang, logo, crests, pace: $('kpPace').value, dateLabel: multi ? rangeLabel(dates, lang) : dateLabel(dates[0] || day.date, lang), timeOf: m => timeOf(m, lang, multi) };
  }
  function clockText(sec) { sec = Math.round(sec); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function showDuration() {
    const sp = Number($('kpSpeed').value) || 1;
    $('kpDuration').textContent = video ? tr('Video süresi: ', 'Video length: ') + clockText(video.duration / sp) + (sp > 1 ? ' (' + sp + '×)' : '') : '';
  }
  function prepareVideo() {
    const tiers = chosenTiers();
    const s = spec(tiers, $('kpLang').value);
    video = s ? V.createShow(s) : null;
    if (result && ownMode() && !s) status(tr('Kendi kuponunda henüz seçim yok: 4. adımda maçlara pazar ve seçim ekle.', 'Your own coupon has no picks yet: add markets in step 4.'));
    else if (result && tiers.length && !s) status(tr('Seçilen risk seviyeleri için kupon yok; başka seviye seç.', 'No coupon for the chosen risk levels; pick another level.'));
    clock = 0; playing = false; stopVoice(); $('kpPlay').textContent = tr(TEXT.play[0], TEXT.play[1]);
    const ok = !!video && !busy;
    $('kpPlay').disabled = $('kpSeek').disabled = $('kpExport').disabled = !ok;
    $('kpBatch').disabled = busy || !result || ownMode() || !C.ORDER.some(k => result.coupons[k]);
    $('kpCopy').disabled = !s;
    $('kpCaption').value = s ? C.caption(s.coupons, s.lang, { dateLabel: s.dateLabel, time: s.timeOf }) : '';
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
  $('kpSlot1').onchange = $('kpSlot2').onchange = $('kpSlot3').onchange = $('kpLang').onchange = $('kpPace').onchange = prepareVideo;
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
    for (const id of ['kpLoad', 'kpDate', 'kpScope', 'kpAll', 'kpNone', 'kpSearch', 'kpSlot1', 'kpSlot2', 'kpSlot3', 'kpPace', 'kpSpeed', 'kpAudio', 'kpLang', 'kpSoftware']) $(id).disabled = v || ((id === 'kpAll' || id === 'kpNone' || id === 'kpSearch') && !day);
    for (const i of document.querySelectorAll('#kpMatches input,.coupon button,[data-preset]')) i.disabled = v;
    $('kpBuild').disabled = v || !selectedIds().length;
    const ok = !!video && !v;
    $('kpPlay').disabled = $('kpSeek').disabled = $('kpExport').disabled = !ok;
    $('kpBatch').disabled = v || !result || ownMode() || !C.ORDER.some(k => result && result.coupons[k]);
    $('kpSource').disabled = v; $('kpOwnAdd').disabled = v || !ownMatches().length || own.length >= OWN_MAX;
    for (const i of document.querySelectorAll('#kpOwn input,#kpOwn select,#kpOwn button')) i.disabled = v;
    renderOrder();
  }

  function fileName(tiers, lang, noSpeed) {
    const cs = videoCoupons(tiers);
    const dates = cs.length ? [...new Set(cs.flatMap(c => c.legs.map(l => localDate(l.match))))].sort() : [day ? day.date : ''];
    const tag = dates.length > 1 ? dates[0] + '_' + dates[dates.length - 1] : dates[0];
    const sp = Number($('kpSpeed').value) || 1;
    return 'next90sim-kupon-' + tag + '-' + (ownMode() ? 'kendi-' + cs.length : tiers.join('-')) + '-' + lang + (sp > 1 && !noSpeed ? '-' + sp.toFixed(1) + 'x' : '') + '.mp4';
  }
  async function render(tiers, lang, onProgress) {
    const s = spec(tiers, lang);
    if (!s) return null;
    await fontsReady;
    const v = V.createShow(s);
    const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
    const octx = out.getContext('2d');
    // Speed is applied here (not by withSpeed) so the soundtrack is built for the final timeline: same music tempo, accents on the sped-up cards.
    const sp = Math.min(3, Math.max(1, Number($('kpSpeed').value) || 1)), dur = v.duration / sp;
    let withAudio = false, audioBuffers = {}, events = [];
    if ($('kpAudio').checked && A) {
      const ctx = audioCtx();
      const buf = ctx ? await A.render({ duration: v.duration, cues: v.cues, tiers: v.tiers, speed: sp }) : null;
      if (buf) { withAudio = true; audioBuffers = { couponTrack: buf }; events = [{ type: 'kickoff', elapsed: 0, at: 0, audioKey: 'couponTrack', audioGain: 1, audioDuration: dur }]; }
    }
    const job = { downloadName: fileName(tiers, lang), canvas: out, duration: dur, speed: 1, appliedSpeed: sp > 1 ? sp : undefined, orientation: 'portrait', quality: SekmeVideo.quality(), fps: 60, withAudio, audioBuffers, audioContext: withAudio ? ac : null, forceNative: false, signal: controller.signal, events, draw: t => v.draw(octx, Math.min(v.duration, t * sp)), isCut: () => false, onProgress };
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
    const tiers = chosenTiers(), lang = $('kpLang').value;
    try {
      status(tr('1080×1920 / 60 FPS video hazırlanıyor…', 'Preparing 1080×1920 / 60 FPS video…'));
      produced = await render(tiers, lang, p => status(tr('Video hazırlanıyor · ', 'Preparing video · ') + Math.round(p * 100) + '%'));
      url = SekmeVideo.resultUrl(produced);
      $('kpVideo').src = url; $('kpVideo').hidden = false;
      $('kpDownload').href = url; $('kpDownload').download = fileName(tiers, lang).replace(/\.mp4$/, '.' + (produced.extension || 'mp4'));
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
        const r = await render([tier], lang, p => status((i + 1) + '/' + jobs.length + ' · ' + name + ' · ' + Math.round(p * 100) + '%'));
        const u = SekmeVideo.resultUrl(r); batchUrls.push(u);
        const a = document.createElement('a'); a.className = 'primary'; a.href = u; a.download = fileName([tier], lang).replace(/\.mp4$/, '.' + (r.extension || 'mp4'));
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
