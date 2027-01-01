/* V323 Skor Tahmini · 90 Dakika — page controller: iddaa bulletin of the next days, pick a competition and its days,
 * up to 10 matches, analyse (iddaa prices + statistics), edit scores if wanted, render the 90-minute video (TR/EN). */
(function () {
  'use strict';
  const P = window.Next90Predict, PV = window.Next90PredictVideo, PA = window.Next90PredictAudio, CV = window.Next90CouponVideo;
  const $ = id => document.getElementById(id);
  const finished = document.body.dataset.studio === 'finished';
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const tr = (a, b) => (en ? b : a);
  const MAX = 10, DAYS = 8;
  const TEXT = {
    finishedNav: ['Bitmiş Maçlar', 'Finished Matches'],
    summaryNav: ['Maç Özeti (11v11)', 'Match Summary (11v11)'],
    forecastNav: ['Skor Tahmini · 90 Dakika', 'Score Predictions · 90 Minutes'],
    home: ['← Ana sayfa', '← Home'], title: ['Skor Tahmini · 90 Dakika', 'Score Predictions · 90 Minutes'], eyebrow: ['YENİ · HAFTANIN MAÇLARI PRO', 'NEW · MATCHES OF THE WEEK PRO'],
    subtitle: ['Turnuvayı ve günü seç (ör. Şampiyonlar Ligi salı / çarşamba), en fazla 10 maç: iddaa oranları ve istatistiklerle skor tahmini, 90 dakikalık momentum grafikli video (TR/EN, 1080p/1440p, 60 FPS).', 'Pick the competition and day (e.g. Champions League Tuesday / Wednesday), up to 10 matches: score predictions from iddaa prices and statistics, a 90-minute momentum video (TR/EN, 1080p/1440p, 60 FPS).'],
    layout: ['Video düzeni', 'Video layout'], multi: ['Çoklu maç', 'Multiple matches'], single: ['Tek maç', 'Single match'],
    mixed: ['Çoklu maç · Çoklu lig', 'Multiple matches · Multiple competitions'],
    mixLeagues: ['Ligleri ve turnuvaları seç', 'Select competitions'], mixOrder: ['Videodaki lig ve maç sırası', 'Competition and match order'],
    large: ['Büyük önizleme', 'Large preview'], closeLarge: ['Önizlemeyi küçült', 'Close large preview'],
    step1: ['1 · Bülten', '1 · Bulletin'], load: ['Önümüzdeki 8 günün maçlarını getir', 'Load the next 8 days'],
    step2: ['2 · Turnuva, gün ve maçlar', '2 · Competition, days and matches'], comp: ['Turnuva / lig', 'Competition / league'],
    fixtureOrder: ['Videoda fikstür sırasını kullan', 'Use fixture order in the video'],
    selectAll: ['İlk 10’u seç', 'Select first 10'], selectNone: ['Temizle', 'Clear'], build: ['Analiz et ve tahminleri hazırla', 'Analyse and predict'],
    step3: ['3 · Tahminler', '3 · Predictions'], empty: ['Maç seçip analiz et.', 'Pick matches and analyse.'],
    editNote: ['Skora dokunarak değiştir. Video senaryosu maç verileriyle yeniden hazırlanır. Kayıtlı tahmin değişmez.', 'Tap a score to rebuild the video using match data. The saved prediction stays unchanged.'],
    disclaimer: ['Tahmin, iddaa bülteninin oranları (marj çıkarılmış 1/X/2 ve gol çizgileri) ile iddaa istatistiklerinin (puan durumu, son maçlar, aralarındaki maçlar) birleşimidir. Momentum grafiği bu tahmine göre çizilen bir senaryodur; gerçek maç verisi değildir. +18', 'Predictions combine the iddaa prices (margin-free 1/X/2 and goal lines) with iddaa statistics (table, recent results, head-to-head). The momentum chart is a scenario drawn from that prediction, not live data. 18+'],
    play: ['Oynat', 'Play'], pause: ['Durdur', 'Pause'], vTitle: ['Video başlığı (boşsa turnuva adı)', 'Video title (blank = competition)'], vSub: ['Alt başlık', 'Subtitle'],
    videoLang: ['Video dili', 'Video language'], speed: ['Video hızı (1× = 90 dakika 45 sn, video ~50 sn)', 'Video speed (1× = 90 minutes in 45 s, video ~50 s)'],
    framing: ['Video yerleşimi', 'Video framing'], framingOriginal: ['Orijinal yerleşim · 9:16', 'Original framing · 9:16'], framingSafe: ['Reels güvenli alanı · 9:16', 'Reels safe area · 9:16'],
    singleView: ['Tek maç görünümü','Single match view'],
    pressureView: ['Baskı sahası · 3D','Pressure pitch · 3D'],
    classicView: ['Klasik','Classic'],
    momentumWidth: ['Momentum grafiği genişliği', 'Momentum chart width'],
    concept: ['Konsept · özel gün görünümü', 'Concept · special look'],
    conceptHelp: ['İsteğe bağlı. Seçmezsen video normal hâliyle çıkar.', 'Optional. Without a choice the video keeps its standard look.'],
    momentumOriginal: ['Orijinal', 'Original'], momentumMedium: ['Orta', 'Medium'], momentumWide: ['Geniş', 'Wide'],
    reviewTitle: ['Hafta ve tur sonuçları', 'Matchweek and round results'],
    reviewNote: ['Maç önü tahminleri, maçların doğrulanmış sonuçları geldikçe karşılaştırılır.', 'Match predictions are compared as verified final scores arrive.'],
    export: ['Videoyu üret', 'Create video'], both: ['TR + EN ikisini üret', 'Create TR + EN'], cancel: ['İptal', 'Cancel'], audio: ['Taraftar sesi, gol sevinci ve düdükler', 'Crowd, goal cheer and whistles'],
    download: ['Videoyu kaydet', 'Save video'], postTitle: ['Paylaşım başlığı', 'Post title'], copyTitle: ['Başlığı kopyala', 'Copy title'],
    cover: ['Kapak indir · Klasik (maç ekranı) · 9:16', 'Download cover · Classic (match screen) · 9:16'],
    coverCrests: ['Kapak indir · Parlayan logolar · 9:16', 'Download cover · Glowing badges · 9:16'],
    captionLabel: ['Video açıklaması', 'Video description'], copy: ['Açıklamayı kopyala', 'Copy description'],
    closePreview: ['Önizlemeyi kapat ve maç seç', 'Close preview and pick matches'],
    close: ['Kapat', 'Close'], copyLink: ['Bağlantıyı kopyala', 'Copy link'], downloadLink: ['Video indirme bağlantısı', 'Video download link'],
  };
  if (finished) {
    Object.assign(TEXT, {
      title: TEXT.finishedNav,
      eyebrow: ['MAÇ ARŞİVİ', 'MATCH ARCHIVE'],
      subtitle: ['Tamamlanan maç günlerinden en fazla 10 maç seç. Gerçek skor, maç olayları ve FotMob momentumuyla bir video hazırla.', 'Pick up to 10 matches from completed matchdays. Create a video using actual scores, match events and FotMob momentum.'],
      step1: ['1 · Sonuç arşivi', '1 · Results archive'],
      load: ['Bitmiş maçları getir', 'Load finished matches'],
      build: ['Maç videosunu hazırla', 'Prepare match video'],
      step3: ['3 · Maç sonuçları', '3 · Match results'],
      empty: ['Video için maç seç.', 'Select matches for the video.'],
      editNote: ['Skor ve olaylar kaynak kaydından alınır.', 'Scores and events come from the source match record.'],
      disclaimer: ['Kaynak: FotMob. Uzatma bölümündeki momentum, sağlayıcının her devre için yayımladığı toplu değeri gösterir. Sesler canlandırmadır.', 'Source: FotMob. Stoppage-time momentum uses the provider’s aggregate for each half. Audio is recreated.'],
      speed: ['Video hızı (1× yaklaşık 50 sn)', 'Video speed (1× about 50 s)']
    });
    $('prReview').hidden = true;
    $('prCanvas').setAttribute('aria-label', tr('Bitmiş maç videosu önizlemesi', 'Finished match video preview'));
  }
  document.title = 'next90sim · ' + tr(...TEXT.title);
  // Concepts live in their own block. Every visit starts without one.
  const conceptId = () => document.querySelector('[name=prConcept]:checked')?.value || '';
  for (const c of [{ id: '', icon: '⚽', name: ['Yok', 'None'], note: ['Normal görünüm', 'Standard look'] }, ...(window.Next90PredictConcepts?.list || [])]) {
    const card = document.createElement('label'), input = document.createElement('input'), icon = document.createElement('i'), words = document.createElement('span'), title = document.createElement('b'), note = document.createElement('small');
    Object.assign(input, { type: 'radio', name: 'prConcept', value: c.id, checked: !c.id, autocomplete: 'off' });
    icon.textContent = c.icon; icon.setAttribute('aria-hidden', 'true'); title.textContent = tr(...c.name); note.textContent = tr(...c.note);
    words.append(title, note); card.append(input, icon, words); $('prConcepts').append(card);
  }
  for (const el of document.querySelectorAll('[data-text]')) { const v = TEXT[el.dataset.text]; if (v) el.textContent = tr(v[0], v[1]); }
  for (const el of document.querySelectorAll('[data-aria]')) el.setAttribute('aria-label', tr(...TEXT[el.dataset.aria]));
  document.documentElement.lang = en ? 'en' : 'tr';
  if (en) $('prLang').value = 'en';
  const canvas = $('prCanvas'), ctx = canvas.getContext('2d');
  const logo = new Image(); logo.src = 'assets/next90sim-avatar.svg';
  const ballSprite = new Image(); ballSprite.onload = () => draw(); ballSprite.src = window.NEXT90_BALL_SPIN || 'assets/predict/ball-spin.png?v=334';
  const prestige = new Image();
  prestige.onload = () => { if(conceptId()==='prestige') draw(); };
  prestige.src = 'assets/predict/prestige.webp?v=458';
  const leagueLogos = {};
  const status = s => { $('prStatus').textContent = s; };
  const Share = window.Next90StudioSharing;
  const sharing = Share.bind(window, { prefix: 'pr', matchPicker: $('prComp'), batch: $('prList'), status, tr });

  let all = [], picked = [], preds = [], video = null, clock = 0, playing = false, last = 0, busy = false, controller = null;
  const outs = [], crests = Object.create(null);
  let produced = null;
  function clearExport() {
    sharing.hidePreview();
    produced = null;
    $('prDownload').hidden = $('prDownloadCover').hidden = $('prDownloadCrests').hidden = true;
    $('prDownload').removeAttribute('href');
    $('prDownloadCover').onclick = $('prDownloadCrests').onclick = null;
    $('prList').replaceChildren();
    for (const { url, result } of outs.splice(0)) {
      if (window.Next90VideoDelivery) window.Next90VideoDelivery.release(window, url);
      else URL.revokeObjectURL(url);
      Promise.resolve(result.dispose?.()).catch(() => {});
    }
  }
  $('prClosePreview').addEventListener('click', clearExport);
  let building = false;
  const isSingle = () => $('prLayout').value === 'single';
  const isMixed = () => $('prLayout').value === 'mixed';
  const competitionId = m => P.competitionFor(m.league)?.id;
  const requiresReplay = m => !finished && !!competitionId(m);
  const competitionName = c => tr(c.tr, c.en);
  let mixedLeagues = [], archiveLeagues = [];
  const clubName = (name, lang) => window.SekmeCatalog?.localName?.(name, lang) || name;
  const istDay = iso => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10);
  const hhmm = iso => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(11, 16);
  const dayName = (d, lang) => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  let archiveLoading=false;
  async function refreshArchive(background=false){
    if(!finished||archiveLoading||busy||building||playing)return;
    archiveLoading=true;
    if(!background){
      $('prLoad').disabled=true;
      status(tr('Sonuç arşivi yükleniyor…','Loading results…'));
    }
    try{
      const preferred=isMixed()?mixedLeagues[0]:$('prComp').value;
      const update=fetch('api.php?action=finished-refresh&competition='+encodeURIComponent(preferred||''),{method:'POST',cache:'no-store'}).catch(()=>null);
      async function readArchive(){
        const response = await fetch('api.php?action=finished-matches', { cache: 'no-store' });
        if (!response.ok) throw Error(response.status);
        const { rounds, supported = [] } = await response.json();
        if(busy||building||playing)return;
        archiveLeagues = supported;
        const next = rounds.flatMap(round => {
          const c = P.competitionFor({ id:round.competition });
          return c ? round.matches.map(match => ({
            ...match, round:match.round || round.round, leagueRound:round.round, season:round.season, siteLeague:true,
            league:{ id:c.id, name:c.tr, priority:c.id === 'ucl' ? 0 : 1 }
          })) : [];
        });
        // Keep a working selection when a new round rolls over mid-edit.
        const ids=new Set(next.map(m=>m.id));
        for(const m of all)if(picked.includes(m.id)&&!ids.has(m.id))next.push(m);
        const changed=all.length!==next.length||next.some((m,i)=>m.id!==all[i]?.id||m.verifiedAt!==all[i]?.verifiedAt||m.detailAt!==all[i]?.detailAt||m.score?.join()!==all[i]?.score?.join());
        all=next;
        $('prLoaded').textContent = tr(all.length + ' maç · ' + rounds.length + ' turnuva',
          all.length + ' matches · ' + rounds.length + ' competitions');
        if(changed||!$('prComp').options.length)renderComps(true);
      }
      if(!all.length)await readArchive();
      await update;
      await readArchive();
      if(!background&&!preds.length)status(all.length?tr('Turnuvayı, günü ve maçları seç.','Choose a competition, day and matches.'):
        tr('Henüz sonuç yok.','No results available yet.'));
    }catch{
      if(!background)status(tr('Sonuç arşivi alınamadı.','Could not load the results archive.'));
    }finally{
      archiveLoading=false;
      $('prLoad').disabled=false;
    }
  }
  $('prLoad').onclick = async () => {
    if (busy || building) return;
    if (finished) return refreshArchive();
    $('prLoad').disabled = true; status(tr('Bülten yükleniyor…', 'Loading the bulletin…'));
    const base = Date.now() + 3 * 3600000, dates = [];
    for (let i = 0; i < DAYS; i++) dates.push(new Date(base + i * 86400000).toISOString().slice(0, 10));
    const got = await Promise.all(dates.map(d => fetch('kupon-api.php?action=day&date=' + d, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null)));
    const seen = new Set(); all = [];
    for (const g of got) for (const m of (g && g.matches) || []) if (!seen.has(m.id)) { seen.add(m.id); all.push(m); }
    $('prLoaded').textContent = all.length ? tr(all.length + ' maç bulundu.', all.length + ' matches found.') : '';
    status(all.length ? tr('Turnuvayı seç.', 'Choose a competition.') : tr('Bülten alınamadı; tekrar dene.', 'Could not load the bulletin; try again.'));
    $('prLoad').disabled = false;
    renderComps();
  };

  const stageNames = {
    playoff: ['Play-off', 'Play-offs'],
    'round-of-16': ['Son 16', 'Round of 16'],
    'quarter-final': ['Çeyrek final', 'Quarter-finals'],
    'semi-final': ['Yarı final', 'Semi-finals'],
    final: ['Final', 'Final']
  };
  function roundLabel(round, lang = en ? 'en' : 'tr') {
    if (typeof round !== 'string') return '';
    const local = (turkish, english) => lang === 'en' ? english : turkish;
    const week = /^week-(\d+)$/.exec(round);
    if (week) return local(week[1] + '. Hafta', 'Matchweek ' + week[1]);
    const [stage, leg] = round.split('-leg-');
    const numbered=/^(round-of|round|group)-(\d+)$/.exec(stage);
    if(numbered){
      const n=numbered[2];
      return numbered[1]==='group'?local('Grup · '+n+'. maç','Group · Matchday '+n):numbered[1]==='round-of'?local('Son '+n,'Round of '+n):local(n+'. Tur','Round '+n);
    }
    if(stage==='preliminary')return local('Ön eleme','Preliminary round');
    const title = stageNames[stage];
    if (!title) return '';
    return local(...title) + (leg && stage !== 'final' ? ' · ' + local(leg + '. maç', 'Leg ' + leg) : '');
  }

  function videoRounds(matches, lang) {
    const rounds = [...new Set(matches.map(({match}) => match.round))];
    const weeks = rounds.map(round => /^week-(\d+)$/.exec(round)?.[1]);
    if (weeks.length > 1 && weeks.every(Boolean)) {
      const compact = weeks.sort((a,b) => Number(a) - Number(b)).join(', ');
      return lang === 'en' ? 'Matchweeks ' + compact : compact + '. Haftalar';
    }
    return rounds.map(round => roundLabel(round,lang)).filter(Boolean).join(' / ');
  }
  function comps() {
    const map = new Map();
    for (const m of all) { const k = String(m.league.id); if (!map.has(k)) map.set(k, { id: k, name: m.league.name, prio: m.league.priority, site: m.siteLeague, round:m.leagueRound || m.round, n: 0 }); map.get(k).n++; }
    if(finished)for(const c of P.competitions)if(archiveLeagues.includes(c.id)&&!map.has(c.id))
      map.set(c.id,{id:c.id,name:c.tr,site:true,n:0,prio:1});
    return [...map.values()].sort((a, b) => (!a.n - !b.n) || (b.site - a.site) || /^UEFA (Şampiyonlar|Avrupa|Konferans) Ligi/.test(b.name) - /^UEFA (Şampiyonlar|Avrupa|Konferans) Ligi/.test(a.name) || a.prio - b.prio || a.name.localeCompare(b.name, 'tr'));
  }
  function renderComps(preserve=false) {
    const prior=$('prComp').value;
    const sel = $('prComp'); sel.textContent = '';
    for (const c of comps()) { const o = document.createElement('option'); o.value = c.id; o.textContent = (finished ? competitionName(P.competitionFor(c)) + ' · ' + (c.n ? roundLabel(c.round) : tr('Sonuç bekleniyor','Awaiting results')) : c.name) + ' (' + c.n + ')'; sel.append(o); }
    sel.disabled = !sel.options.length;
    if(preserve){
      if([...sel.options].some(o=>o.value===prior))sel.value=prior;
      renderFilters(true);return;
    }
    picked = []; mixedLeagues = []; preds = [];
    renderFilters(); renderPreds(); prepareVideo();
  }
  $('prLayout').onchange = () => {
    if (isSingle()) picked = picked.filter(id => compMatches().some(m => m.id === id)).slice(0, 1);
    renderFilters();
    syncPreparedOrder();
  };
  $('prComp').onchange = () => { picked = []; renderDays(); if(finished)refreshArchive(true); };
  function compMatches() {
    const matches = isMixed()
      ? all.filter(m => mixedLeagues.includes(competitionId(m)))
      : all.filter(m => String(m.league.id) === $('prComp').value);
    return matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  }
  function emblem(competition) {
    const image = document.createElement('img');
    image.src = competition.theme.logo;
    image.alt = '';
    image.className = 'mix-emblem';
    return image;
  }
  function renderFilters(preserve=false) {
    $('prCompControl').hidden = isMixed();
    $('prMixLeagues').hidden = !isMixed();
    if (isMixed()) {
      const list = $('prMixLeagueList');
      list.replaceChildren();
      const available = new Set(all.map(competitionId));
      for (const c of P.competitions) {
        const missing = !available.has(c.id);
        if (missing && !(finished && archiveLeagues.includes(c.id))) continue;
        const label = document.createElement('label'), input = document.createElement('input'), name = document.createElement('span');
        input.type = 'checkbox'; input.value = c.id; input.checked = mixedLeagues.includes(c.id);
        input.disabled = missing;
        if (missing) input.checked = false;
        name.textContent = competitionName(c) + (missing ? tr(' · Sonuç bekleniyor', ' · Awaiting results') : '');
        input.onchange = () => {
          mixedLeagues = input.checked ? [...mixedLeagues, c.id] : mixedLeagues.filter(id => id !== c.id);
          renderDays(true);
          syncPreparedOrder();
        };
        label.append(input, emblem(c), name); list.append(label);
      }
    }
    renderDays(preserve);
  }
  function orderedMatches(ids) {
    const allInScope = compMatches(), byId = new Map(allInScope.map(m => [m.id, m]));
    const selected = new Set(ids);
    const ordered = $('prFixtureOrder').checked
      ? allInScope.filter(m => selected.has(m.id))
      : ids.map(id => byId.get(id)).filter(Boolean);
    return isMixed() ? mixedLeagues.flatMap(id => ordered.filter(m => competitionId(m) === id)) : ordered;
  }
  function syncPreparedOrder() {
    if (!preds.length) { prepareVideo(); return; }
    const byId = new Map(preds.map(p => [p.match.id, p]));
    const ordered = orderedMatches(picked);
    preds = ordered.length && (isSingle() || ordered.length === preds.length) && ordered.every(m => byId.has(m.id))
      ? ordered.map(m => byId.get(m.id)) : [];
    renderPreds(); prepareVideo();
  }
  $('prFixtureOrder').onchange = () => { count(); syncPreparedOrder(); };
  function renderDays(preserve = false) {
    const box = $('prDays');
    const old = new Map(preserve ? [...box.querySelectorAll('input')].map(input => [input.value, input.checked]) : []);
    box.replaceChildren();
    const ms = compMatches(), days = [...new Set(ms.map(m => istDay(m.kickoff)))];
    for (const d of days) {
      const l = document.createElement('label'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.value = d; cb.checked = old.get(d) ?? true;
      cb.onchange = () => { renderMatches(); if (isMixed()) syncPreparedOrder(); };
      const s = document.createElement('span'); s.textContent = dayName(d, en ? 'en' : 'tr') + ' · ' + ms.filter(m => istDay(m.kickoff) === d).length;
      l.append(cb, s); box.append(l);
    }
    renderMatches();
  }
  function shownMatches() { const on = new Set([...document.querySelectorAll('#prDays input:checked')].map(i => i.value)); return compMatches().filter(m => on.has(istDay(m.kickoff))); }
  function renderMatches() {
    const box = $('prMatches'); box.textContent = '';
    const ms = shownMatches(); picked = picked.filter(id => ms.some(m => m.id === id));
    let lastDay = '';
    for (const m of ms) {
      const d = istDay(m.kickoff);
      if (d !== lastDay) { const h = document.createElement('h3'); h.textContent = dayName(d, en ? 'en' : 'tr'); box.append(h); lastDay = d; }
      const l = document.createElement('label'); l.className = 'match-row';
      const cb = document.createElement('input'); cb.type = isSingle() ? 'radio' : 'checkbox'; cb.name = 'predictionFixture'; cb.checked = picked.includes(m.id);
      cb.onchange = () => {
        if (isSingle()) { picked = [m.id]; count(); return; }
        if (cb.checked) { if (picked.length >= MAX) { cb.checked = false; status(tr('En fazla 10 maç.', 'Up to 10 matches.')); return; } picked.push(m.id); } else picked = picked.filter(x => x !== m.id); count(); if (isMixed()) syncPreparedOrder(); };
      const t = document.createElement('time'); t.dateTime = m.kickoff; t.textContent = hhmm(m.kickoff);
      const s = document.createElement('span'); s.className = 'match-team-name';
      s.textContent = clubName(m.home, en ? 'en' : 'tr') + ' – ' + clubName(m.away, en ? 'en' : 'tr');
      if (isMixed()) {
        const competition = P.competitionFor(m.league), league = document.createElement('small');
        league.className = 'pr-fixture-league'; league.textContent = competitionName(competition);
        s.append(league);
      }
      if (m.leagueRound && m.round !== m.leagueRound) {
        // Postponed or brought forward: it belongs to another matchweek than the one shown for the league.
        const week = document.createElement('small');
        week.className = 'pr-fixture-league'; week.textContent = roundLabel(m.round) + tr(' maçı', ' fixture');
        s.append(week);
      }
      const position = document.createElement('span');
      position.className = 'pr-video-position';
      position.dataset.matchOrder = m.id;
      position.hidden = true;
      l.append(cb, t, s, position); box.append(l);
    }
    box.hidden = !ms.length;
    $('prOrderControl').hidden = isSingle();
    $('prAll').hidden = isSingle(); $('prAll').disabled = $('prNone').disabled = !ms.length;
    count();
  }
  function count() {
    const positions = new Map(orderedMatches(picked).map((m, i) => [String(m.id), i + 1]));
    for (const badge of $('prMatches').querySelectorAll('[data-match-order]')) {
      const position = positions.get(badge.dataset.matchOrder);
      badge.hidden = isSingle() || !position;
      badge.textContent = position ? String(position) : '';
    }
    $('prCount').textContent = isSingle()
      ? tr(picked.length + '/1 maç seçili', picked.length + '/1 match selected')
      : tr(picked.length + ' maç seçili (en fazla 10)', picked.length + ' selected (max 10)');
    $('prBuild').disabled = busy || building || !picked.length;
    renderMixedOrder();
  }
  function orderButtons(label, index, size, move) {
    const controls = document.createElement('div'); controls.className = 'mix-buttons';
    for (const [step, icon, caption] of [[-1, '↑', tr('Yukarı taşı', 'Move up')], [1, '↓', tr('Aşağı taşı', 'Move down')]]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = icon;
      button.setAttribute('aria-label', caption + ' · ' + label);
      button.disabled = index + step < 0 || index + step >= size;
      button.onclick = () => {
        move(index, index + step);
        count(); syncPreparedOrder();
        const replacement = [...$('prMixGroups').querySelectorAll('button')].find(el => el.getAttribute('aria-label') === button.getAttribute('aria-label'));
        if (replacement?.disabled) replacement.parentElement.querySelector('button:not(:disabled)')?.focus();
        else replacement?.focus();
      };
      controls.append(button);
    }
    return controls;
  }
  function renderMixedOrder() {
    const panel = $('prMixOrder'), box = $('prMixGroups');
    panel.hidden = !isMixed() || !picked.length;
    if (panel.hidden) return;
    box.replaceChildren();
    const ordered = orderedMatches(picked);
    const groups = P.competitionGroups(ordered.map(match => ({match})));
    const swap = (items, i, j) => { [items[i], items[j]] = [items[j], items[i]]; };
    for (const [groupIndex, { competition, indices }] of groups.entries()) {
      const group = document.createElement('section'); group.className = 'mix-group';
      const title = document.createElement('div'); title.className = 'mix-row mix-group-title';
      const name = document.createElement('span'); name.textContent = competitionName(competition);
      title.append(emblem(competition), name, orderButtons(name.textContent, groupIndex, groups.length, (i, j) => {
        swap(mixedLeagues, mixedLeagues.indexOf(groups[i].competition.id), mixedLeagues.indexOf(groups[j].competition.id));
      }));
      group.append(title);
      for (const [i, index] of indices.entries()) {
        const m = ordered[index], row = document.createElement('div'), label = document.createElement('span');
        row.className = 'mix-row mix-match'; label.textContent = m.home + ' – ' + m.away;
        row.append(label, orderButtons(label.textContent, i, indices.length, (from, to) => {
          picked = ordered.map(match => match.id);
          swap(picked, indices[from], indices[to]);
          $('prFixtureOrder').checked = false;
        }));
        group.append(row);
      }
      box.append(group);
    }
  }
  $('prAll').onclick = () => { picked = shownMatches().slice(0, MAX).map(m => m.id); renderMatches(); if (isMixed()) syncPreparedOrder(); };
  $('prNone').onclick = () => { picked = []; renderMatches(); if (isMixed()) syncPreparedOrder(); };

  async function replayRequest(action, method = 'GET') {
    const response = await Next90ReplayRequest.get('api.php?action=' + action, { method, cache:'no-store' });
    if (!response.ok) throw Error(action);
    return response.json();
  }

  async function publishedReplay(id, shared = false, prepared = null) {
    if (shared) {
      const replay = prepared || await replayRequest('replay&shared=1&id=' + encodeURIComponent(id));
      if (replay.fixture?.id!==id || !replay.sharedRevision) throw Error('shared-revision');
      let lineups = replay.lineups;
      try { if(!replay.officialLocked)lineups = await window.SekmeClubRosters.complete(lineups,replay.fixture) || lineups; } catch {}
      return { replay, lineups };
    }
    const [replay, snapshot] = await Promise.all([
      replayRequest('replay&id=' + encodeURIComponent(id)),
      replayRequest('lineups&id=' + encodeURIComponent(id))
    ]);
    const lineups = await window.SekmeClubRosters.complete(snapshot, replay.fixture) || snapshot;
    return { replay, lineups };
  }

  function findReplayFixture(fixtures, match) {
    const cat = window.SekmeCatalog, clubs = window.Next90ClubMatch;
    // true: the same club, false: two different clubs, null: the site does not know one of the spellings.
    const compare = (a,b) => {
      if (clubs.fold(a) === clubs.fold(b)) return true;
      const left = clubs.resolve(cat,a), right = clubs.resolve(cat,b);
      return left && right ? left.id === right.id : null;
    };
    const within = minutes => fixtures.filter(fixture => fixture.competitionId === competitionId(match) &&
      Math.abs(Date.parse(fixture.kickoff) - Date.parse(match.kickoff)) <= minutes * 60000)
      .map(fixture => ({ fixture, home:compare(match.home,fixture.home.name), away:compare(match.away,fixture.away.name) }));
    const exact = within(120).filter(x => x.home && x.away);
    if (exact.length) return exact.length === 1 ? exact[0].fixture : null;
    // A club plays one match at a time: with the same kick-off, one shared club names the fixture.
    const meeting = within(15).filter(x => x.home !== false && x.away !== false && (x.home || x.away));
    return meeting.length === 1 ? meeting[0].fixture : null;
  }
  // Failures that another attempt cannot change.
  const FINAL_FAILURES = ['replay-simulation','score-mismatch','fixture-early','fixture-closed','no-fixture'];
  const awaitsReplay = p => requiresReplay(p.match) && !p.replaySynced && !p.replayUnavailable;
  function replayReason(p) {
    if (p.replayFailure === 'fixture-early') return tr('tahmini henüz açılmadı', 'its forecast is not open yet');
    if (p.replayFailure === 'fixture-closed') return tr('maç başladı', 'the match has started');
    if (['replay-worker','replay-simulation','score-mismatch'].includes(p.replayFailure)) return tr('bu cihazda hazırlanamadı', 'this device could not prepare it');
    return tr('site şu an yanıt vermedi, biraz sonra tekrar dene', 'the site did not answer, try again shortly');
  }

  async function syncReplayPredictions(predictions, odds, override=null) {
    if (!predictions.some(p => requiresReplay(p.match) || p.match.stats?.forecast?.id)) return predictions;
    let bulletin, preparation = Promise.resolve();
    const patience = performance.now() + 90000;
    async function resolveReplay(match) {
      const forecast = match.stats?.forecast;
      if (!competitionId(match)) return publishedReplay(forecast.id);
      const linked = match.stats?.sharedFixture || (forecast?.id ? {id:forecast.id,ready:true} : null);
      if (!linked) bulletin ??= replayRequest('bulletin').then(data => data.matches || []).catch(() => []);
      const fixtures = linked ? null : await bulletin, row = linked || findReplayFixture(fixtures,match);
      if (!row) throw Error(fixtures.length ? 'no-fixture' : 'shared-fixture');
      if (row.ready || row.predictionAvailable) {
        try { return await publishedReplay(row.id,true); } catch {}
      }
      const job = preparation.then(async () => {
        const pauses = [0, 600, 1400, 2800, 4800];
        for (let turn = 0; ; turn++) {
          const pause = pauses[turn] ?? 5000;
          if (pause) await new Promise(resolve => setTimeout(resolve,pause));
          const {replay, reason} = await replayRequest('prepare&shared=1&id=' + encodeURIComponent(row.id), 'POST').catch(() => ({}));
          if (replay?.sharedRevision) return replay;
          if (['early','closed'].includes(reason)) throw Error('fixture-' + reason);
          // The site's own minute update is running: wait for it instead of giving the match up.
          if (turn >= pauses.length - 1 && (reason !== 'busy' || performance.now() > patience)) throw Error('shared-replay');
          if (reason === 'busy' && turn) status(tr('Site bu maçı güncelliyor, bitmesi bekleniyor…', 'The site is updating this match, waiting for it…'));
        }
      });
      preparation = job.catch(() => {});
      return publishedReplay(row.id,true,await job);
    }
    let worker, queue = Promise.resolve(), usePage = typeof Worker !== 'function';
    const resetWorker = () => { worker?.terminate(); worker = null; };
    function workerStory(token, replay, teams, lineups) {
      return new Promise((resolve,reject) => {
        let active;
        try {
          active = worker ??= new Worker('assets/predict-replay-worker.js?v=458');
        } catch {
          reject(Error('replay-worker'));
          return;
        }
        const stop = () => {
          clearTimeout(timer);
          active.onmessage = active.onerror = active.onmessageerror = null;
        };
        const failed = event => { event?.preventDefault?.(); stop(); resetWorker(); reject(Error('replay-worker')); };
        const timer = setTimeout(failed,90000);
        active.onmessage = ({data}) => {
          if (data.token !== token) return;
          stop();
          if (data.error) {
            console.warn('Shared replay worker',token,data.error);
            reject(Error('replay-simulation'));
          }
          else resolve(data.story);
        };
        active.onerror = active.onmessageerror = failed;
        try { active.postMessage({token,replay,teams,lineups}); }
        catch { failed(); }
      });
    }
    function renderStory(token,replay,teams,lineups) {
      const job = queue.then(async () => {
        // Keep failure and retry state local to this fixture. A terminated
        // worker must not force every subsequent simulation onto the UI thread.
        if (!usePage) {
          for (let attempt=0; attempt<2; attempt++) {
            try { return await workerStory(token,replay,teams,lineups); }
            catch (error) {
              resetWorker();
              if(error.message==='replay-simulation') break;
              if(!attempt) await new Promise(resolve=>setTimeout(resolve,300));
            }
          }
          status(tr('Ortak kayıt eşleştiriliyor · uyumlu hazırlama…','Matching the shared replay in compatibility mode…'));
        }
        try {
          await Next90ReplayRuntime.loadInPage(replay);
          await new Promise(resolve=>setTimeout(resolve,0));
          return Next90ReplayRuntime.build(replay,teams,lineups);
        } catch (error) {
          console.error('Shared replay render',error);
          throw Error(error.message==='replay-engine-load'?'replay-worker':'replay-simulation');
        }
      });
      queue = job.catch(() => {});
      return job;
    }
    try {
      return await Promise.all(predictions.map(async (prediction, token) => {
        const { match } = prediction, forecast = match.stats?.forecast;
        if (!forecast?.id && !requiresReplay(match)) return prediction;
        try {
          const source = override ? prediction.replaySource : await resolveReplay(match);
          const {lineups}=source;
          // Keep the published replay immutable. The goal ledger belongs to its original score.
          const replay=Next90VideoScore.scenario(source.replay,override);
          const teams = window.SekmeCatalog.pair(replay.home || replay.fixture.home, replay.away || replay.fixture.away);
          const story = await renderStory(token,replay,teams,lineups);
          const actual=P.scoreAt(story,story.endMinute||90);
          if(actual.some((n,i)=>n!==replay.targetScore[i]))throw Error('score-mismatch');
          story.momentum = P.predictionMomentum({...match,id:replay.fixture.id}, replay.expectedGoals, story);
          if(override)return {...prediction,score:override,story,edited:true,original:prediction};
          const current = { ...forecast, score:{home:replay.targetScore[0],away:replay.targetScore[1]},
            expectedGoals:replay.expectedGoals, probabilities:replay.probabilities || forecast?.probabilities };
          const p = P.predict({ ...match, round:replay.fixture?.videoRound, ...(replay.fixture?.neutral === true ? { neutral:true } : {}), stats:{...match.stats, forecast:current} }, odds[String(match.id)], story);
          return { ...p, replaySynced:true, replaySource:source };
        } catch (e) { return { ...prediction, replayFailure:e.message }; }
      }));
    } finally { resetWorker(); }
  }

  $('prBuild').onclick = async () => {
    if (busy || building || !picked.length) return;
    building = true;
    preds = [];
    renderPreds();
    prepareVideo();
    clearExport();
    $('prLayout').disabled = true;
    setOrderDisabled(true);
    const ms = orderedMatches(picked).slice(0, isSingle() ? 1 : MAX);
    const selectionMode = $('prLayout').value;
    const selection = ms.map(m => m.id);
    $('prBuild').disabled = true; status(tr('Oranlar ve istatistikler çekiliyor…', 'Fetching prices and statistics…'));
    try {
      if (finished) {
        preds = ms.map(match => ({ match, story:match.story, score:match.score, replaySynced:true }));
        await loadCrests();
        renderPreds();
        status(tr(preds.length + ' maç için video hazır.', 'Video ready for ' + preds.length + ' matches.'));
        return;
      }
      const r = await fetch('kupon-api.php?action=odds' + (isSingle() ? '&studio=single' : '') + '&ids=' + selection.join(','), { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const odds = await r.json(), stats = odds.stats || {};
      if (selectionMode === 'mixed' && selection.join(',') !== orderedMatches(picked).map(m => m.id).join(',')) {
        status(tr('Maç seçimi değişti. Tahminleri yeniden hazırla.', 'Match selection changed. Analyse again.'));
        return;
      }
      const prices = odds.events || {};
      const forecasts = ms.map(m => P.predict({ ...m, stats:stats[String(m.id)] || null }, prices[String(m.id)], requiresReplay({...m,stats:stats[String(m.id)]}) ? null : undefined));
      status(tr('11-11 maç olayları eşleştiriliyor…', 'Matching the 11v11 replay events…'));
      let synced = await syncReplayPredictions(forecasts,prices);
      // V441: one slow answer must not cost the film.
      const late = synced.flatMap((p,i) => awaitsReplay(p) && !FINAL_FAILURES.includes(p.replayFailure) ? [i] : []);
      if (late.length) {
        status(tr('Geciken maç yeniden deneniyor…', 'Trying the late match again…'));
        await new Promise(resolve => setTimeout(resolve,1500));
        const second = await syncReplayPredictions(late.map(i => forecasts[i]),prices);
        late.forEach((i,k) => { synced[i] = second[k]; });
      }
      // The 11v11 calendar has no such match, so no published score can disagree with the page's own 90 minutes.
      synced = synced.map((p,i) => p.replayFailure === 'no-fixture'
        ? { ...P.predict({ ...ms[i], stats:stats[String(ms[i].id)] || null }, prices[String(ms[i].id)]), replayUnavailable:true } : p);
      if (selectionMode === 'mixed' && selection.join(',') !== orderedMatches(picked).map(m => m.id).join(',')) {
        status(tr('Maç seçimi değişti. Tahminleri yeniden hazırla.', 'Match selection changed. Analyse again.'));
        return;
      }
      // A match that cannot be prepared is named and left out; the others still make the film.
      const awaiting = synced.filter(awaitsReplay);
      const names = awaiting.map(p => p.match.home + ' – ' + p.match.away + ' (' + replayReason(p) + ')').join(' · ');
      if (awaiting.length === synced.length) {
        preds = [];
        renderPreds();
        prepareVideo();
        status(tr('Hazırlanamadı: ', 'Could not prepare: ') + names);
        return;
      }
      if (selection.join(',') !== orderedMatches(picked).slice(0, isSingle() ? 1 : MAX).map(m => m.id).join(',')) return;
      preds = synced.filter(p => !awaitsReplay(p));
      const snapshots = preds.filter(p => p.info.source !== 'default').map(p => ({
        id: Number(p.match.id), kickoff: p.match.kickoff, score: p.score,
        probabilities: { home: p.info.p1, draw: p.info.px, away: p.info.p2 }
      }));
      if (snapshots.length) void Next90StudioSharing.archivePredictions('90-minute', snapshots);
      // Restore only after the model snapshot has been archived.
      if(!await applySavedScores())return;
      const ready = tr(preds.length + ' maç için tahmin hazır.', 'Predictions ready for ' + preds.length + ' matches.');
      status(awaiting.length ? ready + tr(' Videoya girmeyen: ', ' Left out: ') + names : ready);
      await loadCrests();
      renderPreds();
    } catch (e) { status(finished ? tr('Maç videosu hazırlanamadı.', 'Could not prepare the match video.') : tr('Oranlar alınamadı; tekrar dene.', 'Could not load the prices; try again.')); }
    finally { building = false; prepareVideo(); count(); }
  };

  // Other tabs may edit a fixture while a preview is open. Never export an old preview.
  async function applySavedScores(){
    for(let i=0;i<preds.length;i++){
      const current=preds[i], original=current.original||current;
      const r=original.replaySource?.replay;
      if(!r?.sharedRevision)continue;
      const score=Next90VideoScore.read(r);
      if(!score){preds[i]=original;continue}
      if(score.every((n,k)=>n===current.score[k]))continue;
      const [edited]=await syncReplayPredictions([original],{},score);
      if(!edited.edited||edited.replayFailure){
        preds=[];renderPreds();
        status(tr('Kayıtlı özel skor hazırlanamadı. Yeniden dene.','Could not rebuild the saved score. Please retry.'));
        return false;
      }
      preds[i]=edited;
    }
    return true;
  }
  async function refreshPreview(){
    building=true;
    clearExport();prepareVideo();
    status(tr('Video skoru eşitleniyor…','Updating video score…'));
    try{
      if(await applySavedScores()){
        clock=0;renderPreds();
        status(tr('Video skoru güncellendi.','Video score updated.'));
      }
    }catch{
      preds=[];renderPreds();
      status(tr('Skor eşitlenemedi. Tekrar hazırla.','Score update failed. Rebuild the preview.'));
    }finally{building=false;prepareVideo();count()}
  }
  let refreshNeeded=false;
  function checkScores(){
    if(finished||!refreshNeeded)return false;
    if(busy||building||preds.some(p=>p.pending))return true;
    refreshNeeded=false;
    const changed=preds.some(p=>{
      const r=p.replaySource?.replay;
      if(!r?.sharedRevision)return false;
      const score=Next90VideoScore.read(r)||r.targetScore;
      return p.score.some((n,i)=>n!==score[i]);
    });
    if(changed)void refreshPreview();
    return changed;
  }
  if(!finished)Next90VideoScore.watch(()=>{refreshNeeded=true;checkScores()});
  let edits=Promise.resolve();
  function renderPreds() {
    clearExport();
    preds=preds.map(p=>p.pending?{...p,pending:false}:p);
    const box = $('prPreds'); box.textContent = '';
    preds.forEach((p, i) => {
      const d = document.createElement('div'); d.className = 'pred';
      for (const club of [p.match.home,p.match.away]) if (!crests[club]) {
        const label=document.createElement('label'), file=document.createElement('input');
        label.textContent=club+tr(' · Arma bulunamadı. Görsel seç',' · Crest unavailable. Choose image');
        file.type='file';file.accept='image/png,image/jpeg,image/webp';
        file.onchange=async()=>{
          const item=file.files[0]; if(!item || busy)return;
          const url=URL.createObjectURL(item);
          try {
            const img=await loadImage(url);
            if(img && !busy && label.isConnected){crests[club]=img;label.remove();clearExport();prepareVideo();}
          } finally {URL.revokeObjectURL(url);}
        };
        label.append(file);d.append(label);
      }
      if (finished) {
        const names = document.createElement('b');
        names.textContent = clubName(p.match.home, en ? 'en' : 'tr') + ' – ' + clubName(p.match.away, en ? 'en' : 'tr') + ' · ' + p.score.join('–');
        const detail = document.createElement('small');
        const source = document.createElement('a');
        source.href = p.match.source;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = 'FotMob';
        detail.append(p.match.season + ' · ' + roundLabel(p.match.round) + ' · ', source);
        if(!p.story.points.length)detail.append(p.story.summaryOnly?tr(' · Yalnızca maç sonucu',' · Final score only'):tr(' · Momentum verisi yok',' · No momentum data'));
        d.append(names, detail);
        box.append(d);
        return;
      }

      const top = document.createElement('div'); top.className = 'top';
      const b = document.createElement('b'); b.textContent = hhmm(p.match.kickoff) + ' · ' + p.match.home + ' – ' + p.match.away;
      const sc = document.createElement('div'); sc.className = 'sc';
      const original=p.original||p;
      const teams=original.replaySource?.lineups?.teams;
      const estimates=(teams||[]).flatMap((team,i)=>team?.source?.basis==='previous-league-sheet'?[i?p.match.away:p.match.home]:[]);
      if(estimates.length){
        const notice=document.createElement('small');
        notice.textContent=estimates.join(' · ')+tr(' · Son lig maçının TFF kaydına dayalı tahmini kadro.',' · Estimated squad based on the last TFF league match sheet.');
        b.append(document.createElement('br'),notice);
      }
      const numbered=original.replaySource?.lineups?.numberedSides;
      if(numbered?.length){
        const warning=document.createElement('small');
        const clubs=numbered.map(side=>side?p.match.away:p.match.home).join(' · ');
        warning.textContent=clubs+tr(' · Kadro doğrulanamadı. Oyuncular temsili numaralarla gösteriliyor.',
          ' · Lineup unavailable. Player numbers are illustrative.');
        b.append(document.createElement('br'),warning);
      }
      let active=p,revision=0,timer;
      const sm=document.createElement('small'), reset=document.createElement('button');
      reset.type='button';
      reset.textContent=tr('Tahmine dön','Restore forecast')+' · '+original.score.join('–');
      const reason=()=>Next90VideoScore.label({targetScore:original.score},active.score,en)+' · '+P.reason(original,en?'en':'tr');
      sm.textContent=reason();reset.hidden=!active.edited;
      const inputs=[0,1].map(side=>{
        const input=document.createElement('input');
        input.type='text';input.inputMode='numeric';input.pattern='[0-9]|10';input.autocomplete='off';
        input.enterKeyHint='done';input.value=p.score[side];
        input.setAttribute('aria-label',side?p.match.away:p.match.home);
        input.onfocus=()=>input.select();
        input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
        input.oninput=()=>{
          const digits=input.value.replace(/[^0-9]/g,'');
          input.value=digits==='10'?digits:digits.slice(-1);
          changeScore();
        };
        input.onblur=()=>{if(!input.value){input.value=active.score[side];changeScore()}};
        return input;
      });
      const dash=document.createElement('span');dash.textContent='–';
      sc.append(inputs[0],dash,inputs[1]);top.append(b,sc);d.append(top,sm,reset);
      reset.onclick=()=>{inputs.forEach((el,k)=>el.value=original.score[k]);changeScore()};
      function changeScore(){
        const job=++revision;
        clearTimeout(timer);
        const current=()=>job===revision&&d.isConnected&&preds[i]===active;
        if(!current())return;
        clearExport();
        active={...active,pending:true};preds[i]=active;
        reset.hidden=false;prepareVideo();
        if(inputs.some(el=>el.value==='')){sm.textContent=tr('Skoru gir.','Enter the score.');return}
        const score=inputs.map(el=>Number(el.value));
        function commit(next){
          if(!current())return;
          Next90VideoScore.save(original.replaySource?.replay,next.score);
          active=next;preds[i]=next;reset.hidden=!next.edited;
          sm.textContent=reason();redrawNumbers();clock=0;prepareVideo();
        }
        if(score.every((n,k)=>n===original.score[k]))return commit(original);
        sm.textContent=tr('Senaryo hazırlanıyor…','Rebuilding scenario…');
        timer=setTimeout(()=>{
          edits=edits.then(async()=>{
            if(!current())return;
            const {match,info}=original;
            const next=original.replaySource
              ? (await syncReplayPredictions([original],{},score))[0]
              : {...original,score,original,edited:true,story:P.timeline(match,...score,info.lh,info.la,match.stats?.insight)};
            if(!next.edited||next.replayFailure)throw Error('scenario');
            commit(next);
          }).catch(()=>{
            if(!current())return;
            sm.textContent=tr('Senaryo kurulamadı. Skoru tekrar gir veya tahmine dön.','Scenario unavailable. Re-enter the score or restore the forecast.');
          });
        },380);
      }
      const analysis=document.createElement('details');
      function redrawNumbers(){
        const title=document.createElement('summary');
        title.textContent=tr('Maç istatistikleri · tahmin','Match statistics · projection');
        analysis.replaceChildren(title);
        const frame=P.singleStats(active).at(-1);
        const table=document.createElement('table');
        table.style.cssText='width:100%;text-align:center;font-variant-numeric:tabular-nums;table-layout:fixed;overflow-wrap:anywhere';
        const line=(cells,header=false)=>{
          const row=table.insertRow();
          cells.forEach((value,index)=>{
            const cell=document.createElement(header?'th':'td');
            cell.textContent=value;cell.style.cssText='padding:5px 1px;border-bottom:1px solid #ffffff20;width:'+(index===1?'46%':'27%');
            row.append(cell);
          });
        };
        line([active.match.home,tr('90 dakika','90 minutes'),active.match.away],true);
        for(const [k,a,b] of [['expected','Gol beklentisi','Expected goals'],['possession','Topa sahip olma','Possession'],['passes','Pas','Passes'],['accuracy','Pas isabeti','Pass accuracy'],['shots','Şut','Shots'],['onTarget','İsabetli şut','On target'],['corners','Korner','Corners'],['offsides','Ofsayt','Offsides'],['saves','Kurtarış','Saves'],['fouls','Faul','Fouls'],['yellow','Sarı kart','Yellow cards'],['red','Kırmızı kart','Red cards']]){
          if(!frame.every(s=>Number.isFinite(s[k])))continue;
          const value=s=>k==='expected'?s[k].toFixed(2):s[k]+(['accuracy','possession'].includes(k)?'%':'');
          line([value(frame[0]),tr(a,b),value(frame[1])]);
        }
        analysis.append(table);
        for(const goal of active.story.goals){
          const item=document.createElement('p');
          item.textContent=goal.min+'′ · '+(goal.side?active.match.away:active.match.home)+' · '+(goal.scorer||tr('Gol','Goal'))+(goal.kind==='penalty'?' (P)':goal.kind==='own-goal'?tr(' (KK)',' (OG)'):'');
          analysis.append(item);
        }
        for(const ev of active.story.events.filter(e=>e.type==='penalty-miss')){
          const item=document.createElement('p');
          item.textContent=ev.min+'′ · '+(ev.side?active.match.away:active.match.home)+' · '+tr('Kaçan penaltı','Missed penalty')+' '+(ev.player||'');
          analysis.append(item);
        }
      }
      if(active.story){redrawNumbers();d.append(analysis)}
      if (p.story.lineups) {
        const lineup = document.createElement('details'), summary = document.createElement('summary');
        summary.textContent = tr('11-11 ile ortak ilk 11’ler', 'Starting XIs shared with 11v11');
        lineup.append(summary);
        for (const [side, team] of p.story.lineups.entries()) {
          const roster = document.createElement('p');
          roster.style.textTransform = 'none';
          roster.textContent = p.match[side ? 'away' : 'home'] + (team.formation ? ' · ' + team.formation : '') + ' — ' + team.players.join(', ');
          lineup.append(roster);
        }
        d.append(lineup);
      }
      if (p.replayUnavailable) {
        const note = document.createElement('small');
        note.textContent = tr('11-11 olayları alınamadı. Bu maçta 90 Dakika senaryosu kullanılıyor.',
          '11v11 events could not load. This match uses the 90-minute scenario.');
        d.append(note);
      }
      const insight = p.match.stats?.insight;
      const notebook = Share.teamNotebook(document, tr('Takım analiz defterleri', 'Team notebooks'), ['home', 'away'].map(side => ({ name: p.match[side], book: insight?.[side]?.notebook })), en ? 'en' : 'tr');
      if (notebook) d.append(notebook);
      box.append(d);
    });
  }

  function loadImage(src) {
    return new Promise(resolve => {
      if (!src) { resolve(null); return; }
      const im = new Image();
      const timeout = setTimeout(() => resolve(null), 6000);
      const done = loaded => { clearTimeout(timeout); resolve(loaded ? im : null); };
      if (src.startsWith('https://')) im.crossOrigin = 'anonymous';
      im.onload = () => done(true);
      im.onerror = () => done(false);
      im.src = src;
    });
  }
  async function loadCrests() {
    const Cat = window.SekmeCatalog, Match = window.Next90ClubMatch;
    const library = window.Next90CrestLibrary;
    let archive;
    const jobs = [];
    for (const {match} of preds) for (const side of ['home','away']) {
      const name = match[side], league = match.league?.name;
      if (crests[name]) continue;
      const team = Cat && (Match ? Match.resolve(Cat,name,league,match.fotmobTeamIds?.[side]) : Cat.find(name));
      jobs.push((async () => {
        const comp=competitionId(match);
        const guest=(window.Next90Cups?.[comp]?.league||comp==='sa.super')&&library?.guest(name);
        if(guest){
          const image=await loadImage(guest);
          if(image){crests[name]=image;return}
        }
        // Keep the catalog independent of archive/network failures.
        if (team?.logo) {
          const path = team.logo;
          const local = [path, window.Next90CrestFallbacks?.get(path), Cat.logo(team),
            path.includes('/logos/') ? path.replace('/logos/','/logos/thumbs/') : null];
          for (const url of new Set(local.filter(Boolean))) {
            const img = await loadImage(url);
            if (img?.naturalWidth && img.naturalHeight) { crests[name]=img; return; }
          }
        }
        const browse = match.stats?.insight?.[side]?.logo;
        const remote = /^https:\/\/smart-images\.iddaa\.com\//.test(browse || '') ? browse : '';
        let img;
        if (library) {
          archive ??= Promise.resolve().then(()=>library.list()).catch(()=>[]);
          const rows = await archive;
          for (const alias of new Set([name,team?.name].filter(Boolean))) {
            img = await library.load(rows,alias,league,remote,loadImage).catch(()=>null);
            if (img) break;
          }
        } else img = await loadImage(remote);
        // Sources spell small clubs differently (Muş Spor / Muş Spor Kulübü). The result's own team number is exact.
        const id = String(match.fotmobTeamIds?.[side] ?? '');
        if (!img && /^\d{1,8}$/.test(id)) img = await loadImage('logos.php?team=' + id);
        if (img) crests[name] = img;
      })());
    }
    const groups = isMixed() ? P.competitionGroups(preds) : [];
    const logoJobs = groups.length ? groups.map(g => loadLeagueLogo(preds[g.indices[0]], g.competition)) : [loadLeagueLogo(preds[0])];
    await Promise.all([...jobs, ...logoJobs]);
  }
  /* Competition logo: the site's own HD file for the big competitions, otherwise the logo iddaa shows for the league. */
  function leagueLogoFor(p = preds[0], competition) {
    return p ? leagueLogos[competition?.id ?? String(p.match.league?.id || '')] || null : null;
  }
  async function loadLeagueLogo(p, competition) {
    if (!p) return;
    const key = competition?.id ?? String(p.match.league?.id || '');
    if (leagueLogos[key]) return;
    const theme = competition?.theme || P.competitionFor(p.match.league)?.theme || P.theme(p.match.league?.name);
    const remote = preds.filter(row => row.match.league?.id === p.match.league?.id)
      .map(row => row.match.stats?.league?.logo).find(u => /^https:\/\/smart-images\.iddaa\.com\//.test(u || '')) || '';
    leagueLogos[key] = (theme.logo && await loadImage(theme.logo + '?v=340')) || await (window.Next90CrestLibrary
      ? Next90CrestLibrary.load(await Next90CrestLibrary.list(),p.match.league?.name,'',remote,loadImage,'league')
      : loadImage(remote));
  }
  function dateLabel(lang, matches = preds) {
    const ds = [...new Set(matches.map(p => istDay(p.match.kickoff)))].sort();
    if (!ds.length) return '';
    if (ds.length === 1) return dayName(ds[0], lang);
    const f = d => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return f(ds[0]) + ' – ' + f(ds[ds.length - 1]);
  }
  function matchupColors(match) {
    const catalog = window.SekmeCatalog;
    if (!catalog) return null;
    const distance = window.SekmeKitSelection.distance;
    const resolve = name => window.Next90ClubMatch?.resolve(catalog, name, match.league?.name) || name;
    const [home, away] = catalog.pair(resolve(match.home), resolve(match.away)).map(({kit}) => kit);
    const brighten = color => {
      if (distance(color, 0x091322) >= 33) return color;
      const rgb = [16, 8, 0].map(shift => Math.round(((color >> shift) & 255) * .57 + 95));
      return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
    };
    const h = brighten(home.shirt);
    const candidates = [away.shirt, ...window.SekmeKitSelection.colors(away).map(row => row.color), away.stripe, away.shorts]
      .filter(Number.isInteger).map(brighten);
    const a = candidates.find(color => distance(color, h) >= 35)
      ?? (distance(h, 0x61dfff) > distance(h, 0xffcb69) ? 0x61dfff : 0xffcb69);
    return [h, a].map(color => '#' + color.toString(16).padStart(6, '0'));
  }
  const crestPalettes=new WeakMap();
  function crestPalette(image){
    if(!image?.naturalWidth)return [];
    if(crestPalettes.has(image))return crestPalettes.get(image);
    const bins=new Map();
    try{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,32,32);
      const pixels=ctx.getImageData(0,0,32,32).data;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i+3]<190)continue;
        const rgb=(pixels[i]&240)<<16|(pixels[i+1]&240)<<8|(pixels[i+2]&240);
        bins.set(rgb,1+(bins.get(rgb)||0));
      }
    }catch{} // Cross-origin images cannot be sampled.
    const result=[...bins.keys()].sort((a,b)=>bins.get(b)-bins.get(a));
    crestPalettes.set(image,result);return result;
  }
  // Keep presentation choices outside the replay and score records.
  const kitChoices=new Map();
  const kitHex=n=>'#'+n.toString(16).padStart(6,'0');
  function kitCandidates(team,palette,distance){
    const options=team.id?window.SekmeCatalog.kitOptions(team):[];
    const list=options;
    if(!list.length)list.push({variant:'club',shirt:palette[0]??team.primary});
    return list.flatMap(k=>{
      const template=k.variant!=='home'&&k.variant!=='club'&&!k.texture&&!team.kits?.[k.variant]&&!k.source;
      const a=k.shirt;
      const b=[...palette,...(k.palette||[]).map(p=>p.color),k.stripe,team.primary,team.secondary,k.shorts,k.number]
        .find(v=>Number.isInteger(v)&&distance(a,v)>23)??(distance(a,0xffffff)>50?0xffffff:0x172335);
      return [[a,b],[b,a]].map(([edge,fill],order)=>({variant:k.variant,edge,fill,order,template}));
    });
  }
  function choosePair(options,choices,d){
    let best=-Infinity,pair;
    const pool=options.map((list,i)=>list.filter(k=>
      (!choices[i].variant||choices[i].variant===k.variant)&&
      (choices[i].order==null||choices[i].order===k.order)));
    for(const a of pool[0])for(const b of pool[1]){
      const fill=d(a.fill,b.fill),edge=d(a.edge,b.edge);
      const field=Math.min(fill+edge,d(a.edge,b.fill)+d(a.fill,b.edge))/2;
      const quality=k=>(k.template?-46:0)+(k.variant==='home'?28:k.variant==='away'?5:0)
        +Math.min(55,d(k.fill,0x091322))*.38+(k.order?0:2);
      const score=quality(a)+quality(b)+Math.min(48,fill)+.7*Math.min(38,field)
        -4*Math.max(0,30-fill)-5*Math.max(0,19-field);
      if(score>best){best=score;pair=[a,b]}
    }
    return pair;
  }
  function clubKits(match){
    const cat=window.SekmeCatalog,d=window.SekmeKitSelection?.distance;
    if(!cat||!d)return null;
    const key=JSON.stringify([match.league?.id,match.id,match.kickoff,match.home,match.away]);
    if(!kitChoices.has(key))kitChoices.set(key,[{},{}]);
    const choices=kitChoices.get(key);
    const options=['home','away'].map((side,i)=>{
      const name=match[side],club=window.Next90ClubMatch?.resolve(cat,name,match.league?.name,match.fotmobTeamIds?.[side]);
      const team=cat.team(club||name,i);
      const palette=team.id?[]:crestPalette(crests[name]);
      if(!team.id&&!palette.length)palette.push(i?0xffbb52:0x4dcafb,i?0x732642:0x163065);
      return kitCandidates(team,palette,d);
    });
    // Only the initial contrast calculation is shared. Resolve each override
    // against the original defaults, never against the other side's edits.
    const defaults=choosePair(options,[{},{}],d);
    const pair=choices.map(({variant,order},i)=>{
      if(!variant)return defaults[i];
      const kit=options[i].filter(k=>k.variant===variant);
      if(order!=null)return kit.find(k=>k.order===order)??defaults[i];
      if(variant===defaults[i].variant)return defaults[i];
      return choosePair(i?[[defaults[0]],kit]:[kit,[defaults[1]]],[{},{}],d)[i];
    });
    return {choices,options,pair,kits:pair.map(k=>[kitHex(k.edge),kitHex(k.fill)])};
  }
  function showKitControls(model,locked){
    const root=$('prKits');
    root.hidden=!model;root.inert=locked;
    if(!model)return;
    const {choices,options,pair,kits}=model;
    const names={home:tr('İç saha','Home'),away:tr('Deplasman','Away'),third:tr('Alternatif','Third'),club:tr('Takım renkleri','Club colours')};
    const auto=tr('Otomatik','Auto');
    const caption=k=>names[k.variant]+(k.template?tr(' · şablon',' · template'):'');
    root.replaceChildren();
    pair.forEach((kit,i)=>{
      const row=document.createElement('fieldset'),legend=document.createElement('legend');
      legend.textContent=preds[0].match[i?'away':'home'];
      row.append(legend);
      function select(title,items,value,change){
        const label=document.createElement('label'),input=document.createElement('select');
        label.append(title,input);
        for(const [v,name] of items)input.add(new Option(name,v));
        input.value=value??'';
        input.onchange=()=>{change(input.value);clearExport();prepareVideo()};
        row.append(label);
      }
      select(tr('Forma','Kit'),[['',auto+' · '+caption(kit)],...options[i].filter(x=>!x.order).map(x=>[x.variant,caption(x)])],choices[i].variant,
        variant=>{choices[i]={variant}});
      select(tr('1. Dış çizgi → 2. Dolgu','1. Outline → 2. Fill'),[['',auto],...options[i].filter(x=>x.variant===kit.variant).map(x=>[x.order,kitHex(x.edge)+' → '+kitHex(x.fill)])],choices[i].order,
        v=>{choices[i]={variant:v===''?choices[i].variant:kit.variant,order:v===''?null:Number(v)}});
      const samples=document.createElement('div');
      kits[i].forEach((color,n)=>{
        const sample=document.createElement('span');
        sample.style.borderLeft='24px solid '+color;
        sample.textContent=(n+1)+' · '+color;
        samples.append(sample);
      });
      row.append(samples);root.append(row);
    });
    const [a,b]=pair,d=window.SekmeKitSelection.distance;
    if(d(a.fill,b.fill)<25||d(a.fill,b.edge)+d(a.edge,b.fill)<32)
      root.append(tr('Renkler benzer. Forma veya renk sırasını değiştirebilirsin.','Similar colours. Try changing kit or colour order.'));
  }
  function spec(lang) {
    if (building || !preds.length || preds.some(p => p.pending || awaitsReplay(p))) return null;
    const layout = $('prLayout').value;
    const th = isMixed() ? { ...P.theme(''), key: 'mix' } : P.competitionFor(preds[0].match.league)?.theme || P.theme(preds[0].match.league?.name);
    const teamColors = isSingle() ? matchupColors(preds[0].match) : null;
    const safeFraming = !isSingle() && $('prFraming').value === 'safe';
    const momentumWidth = $('prMomentumWidth').value;
    const roundLabelText = isMixed() ? '' : videoRounds(preds,lang);
    const groups = isMixed() ? P.competitionGroups(preds).map(g => {
      const matches = g.indices.map(i => preds[i]);
      return { ...g, logo: leagueLogoFor(matches[0],g.competition), date:dateLabel(lang,matches) };
    }) : null;
    const localizedNames = isMixed() || finished ? Object.fromEntries(preds.flatMap(({match}) =>
      [match.home,match.away].map(name => [name,clubName(name,lang)]))) : null;
    return { preds, finished, layout, singleView:$('prSingleView').value, kits:isSingle()?clubKits(preds[0].match)?.kits:null, groups, roundLabel:roundLabelText, localizedNames, safeFraming, momentumWidth, concept: conceptId(), prestige, teamColors, theme: th, lang, logo, crests, leagueLogo: isMixed() ? null : leagueLogoFor(), ball: ballSprite.complete && ballSprite.width ? ballSprite : null, speed: Number($('prSpeed').value) || 1, dateLabel: dateLabel(lang), title: isMixed() ? (finished ? (lang === 'en' ? 'Match Results' : 'Maç Sonuçları') : (lang === 'en' ? 'Match Day' : 'Maç Günü')) : $('prTitle').value.trim() || null, subtitle: $('prSub').value.trim() || null };
  }
  function postCopy(s) {
    const matches = s ? s.preds.map(({ match }) => {
      const competition = s.layout === 'mixed' ? P.competitionFor(match.league) : null;
      return { ...match, league: competition ? competition[s.lang] : match.league, home: clubName(match.home,s.lang), away: clubName(match.away,s.lang) };
    }) : [];
    if (finished && s) {
      const english = s.lang === 'en';
      // V437: a short name (the clubs or the league, then the result) and plain words: no analysis or statistics talk.
      const fixtures = matches.map(m => m.home + ' – ' + m.away);
      const groups = new Map();
      s.preds.forEach(({match},i)=>{
        const name=P.competitionFor(match.league)?.[s.lang] || match.league?.name || '';
        if(!groups.has(name)) groups.set(name,[]);
        groups.get(name).push(fixtures[i]);
      });
      const single=matches.length===1, league=groups.size===1 ? [...groups.keys()][0] : '';
      const heading=single ? (english?'Match Result':'Maç Sonucu') : (english?'Match Results':'Maç Sonuçları');
      const title=[single?matches[0].home+' - '+matches[0].away:league,heading].filter(Boolean).join(' | ')+' ⚽';
      const tag=name=>name.normalize('NFC').replace(/^(UEFA|Trendyol)\s+/,'').replace(/\s+(FC|FK|SK|JK)$/i,'').replace(/[^\p{L}\p{N}]+/gu,'');
      const matchday=english?'Matchday':'MaçGünü', animation=english?'FootballAnimation':'FutbolAnimasyonu';
      // The film is drawn, not match footage; the text says so. It never gives the score away.
      const moments=s.preds.some(p=>p.story?.goals?.length||p.story?.events?.length);
      const intro=single
        ? '🎬 '+(moments ? (english?'Watch the key moments from kick-off to the final whistle, shown as an animation.':'Maçın önemli anlarını ilk düdükten son düdüğe kadar animasyonla izle.')
          : (english?'See how the match ended, shown as an animation.':'Maçın nasıl bittiğini animasyonla izle.'))
        : '🎬 '+(english?'Watch the goals and final scores of '+matches.length+' matches on one screen, shown as an animation.':matches.length+' maçın gollerini ve sonuçlarını animasyonla aynı ekranda izle.');
      const question=single?(english?'Who was your man of the match?':'Sence maçın adamı kimdi?'):(english?'Which result surprised you most?':'Seni en çok hangi sonuç şaşırttı?');
      const head=single?'⚽ '+fixtures[0]+'\n'+[league,s.dateLabel].filter(Boolean).join(' · '):title;
      const list=single?'':[...groups].map(([name,rows])=>(league?rows:[name,...rows]).filter(Boolean).join('\n')).join('\n\n');
      const tags=(single?[english?'Football':'Futbol',english?'MatchResult':'MaçSonucu',tag(league)||matchday,tag(matches[0].home),tag(matches[0].away)]
        :[english?'Football':'Futbol',english?'MatchResults':'MaçSonuçları',tag(league)||(english?'Soccer':'Football'),animation,matchday]).map(x=>'#'+x).join(' ');
      return {title,description:[head.trim(),intro,!single&&s.dateLabel,list,question,tags].filter(Boolean).join('\n\n')};
    }
    return Share.socialCopy(matches, s?.lang, s?.layout === 'single' ? 'predict-single' : s?.layout === 'mixed' ? 'predict-mixed' : 'predict', s?.dateLabel);
  }
  function setOrderDisabled(disabled) {
    for (const id of ['prFixtureOrder','prMixLeagues','prMixOrder']) $(id).disabled = disabled;
  }
  function prepareVideo() {
    if(refreshNeeded&&!busy&&!building)queueMicrotask(checkScores);
    $('prPreds').inert=busy||building;
    const locked = busy || building || preds.some(p=>p.pending);
    for (const id of ['prMatches','prDays','prComp','prAll','prNone','prLoad','prBuild']) $(id).inert=locked;
    for (const id of ['prLang','prSpeed','prTitle','prSub','prAudio','prSoftware']) $(id).inert=busy;
    const s = spec($('prLang').value);
    video = s ? PV.createShow(s) : null;
    clock = Math.min(clock, video ? video.duration : 0); playing = false; stopVoice(); $('prPlay').textContent = tr(TEXT.play[0], TEXT.play[1]);
    const ok = !!video && !busy;
    $('prLarge').disabled = $('prPlay').disabled = $('prSeek').disabled = $('prExport').disabled = $('prBoth').disabled = $('prCover').disabled = $('prCoverCrests').disabled = !ok;
    $('prLayout').disabled = locked;
    $('prSingleViewControl').hidden = !isSingle();
    $('prSingleView').disabled = locked;
    showKitControls(s?.layout==='single'&&s.singleView==='pressure'?clubKits(preds[0].match):null,locked);
    $('prFramingControl').hidden = isSingle();
    $('prFraming').disabled = busy;
    $('prMomentumWidthControl').hidden = isSingle();
    $('prMomentumWidth').disabled = busy;
    $('prConceptPanel').disabled = busy;
    $('prTitleControl').hidden = isMixed();
    setOrderDisabled(locked);
    sharing.showCopy(lang => postCopy(spec(lang)), '', s?.lang);
    // V439: a single played match with recorded shots also has an 11v11 summary.
    const summary = $('prSummaryLink'), played = finished && isSingle() && preds[0];
    summary.hidden = !played?.story?.shots?.length;
    if (!summary.hidden) {
      summary.textContent = tr('Bu maçın 11v11 özetini aç ↗', 'Open the 11v11 summary of this match ↗');
      summary.href = 'mac-ozeti.php?competition=' + encodeURIComponent(competitionId(played.match)) + '&id=' + encodeURIComponent(played.match.id) + (en ? '&lang=en' : '');
    }
    $('prDuration').textContent = video ? tr('Video süresi: ', 'Video length: ') + Math.round(video.duration) + tr(' sn', ' s') : '';
    draw();
  }
  const previewPanel = $('prPreviewPanel');
  function closeLargePreview() {
    if (document.fullscreenElement === previewPanel) document.exitFullscreen().catch(() => {});
    previewPanel.classList.remove('large-preview');
    $('prCloseLarge').hidden = true;
    $('prLarge').focus();
  }
  $('prLarge').onclick = async () => {
    $('prCloseLarge').hidden = false;
    if (previewPanel.requestFullscreen) {
      try { await previewPanel.requestFullscreen(); $('prCloseLarge').focus(); return; } catch {}
    }
    previewPanel.classList.add('large-preview');
    $('prCloseLarge').focus();
  };
  $('prCloseLarge').onclick = closeLargePreview;
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !previewPanel.classList.contains('large-preview')) $('prCloseLarge').hidden = true;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && previewPanel.classList.contains('large-preview')) closeLargePreview();
  });
  function draw() {
    if (!video) { ctx.fillStyle = '#0b1e28'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    video.draw(ctx, clock);
    $('prSeek').value = String(Math.round(clock / video.duration * 1000));
  }
  $('prLang').onchange = $('prSpeed').onchange = $('prFraming').onchange = $('prSingleView').onchange = $('prMomentumWidth').onchange = $('prConcepts').onchange = () => {clearExport(); prepareVideo()};
  $('prTitle').oninput = $('prSub').oninput = () => { clearExport(); if (video) prepareVideo(); };

  // ---- sound
  let ac = null, voice = null, trackFor = null, trackJob = null, whistles = null;
  function audioCtx() { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
  let soundJob = null;
  // One shared load: a second video must not be mixed with half of the recordings.
  function loadWhistles() { return soundJob ||= loadSounds().then(w => { if (!w.ambient) soundJob = null; return w; }, e => { soundJob = null; throw e; }); }
  async function loadSounds() {
    const c = audioCtx(); whistles = {};
    if (!c) return whistles;
    await Promise.all(['whistleStart', 'whistleHalf', 'whistleFull', 'whistleRestart', 'whistleFoul', 'crowd-goal'].map(async k => { try { const b = await (await fetch('assets/audio/' + k + '.mp3' + (k === 'crowd-goal' ? '?v=421' : ''))).arrayBuffer(); whistles[k] = await c.decodeAudioData(b); } catch {} }));
    // V324: the site's own supporters bed and goal cheer (the same recordings the matches use), loaded only when sound is needed
    try {
      if (!window.PULSE_AUDIO?.ambient) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'assets/audio-data.js?v=334'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      if (!window.PULSE_AUDIO?.varBoo) await new Promise(ok => { const sc = document.createElement('script'); sc.src = 'assets/var-boo-data.js?v=426'; sc.onload = sc.onerror = ok; document.head.appendChild(sc); });
      for (const k of ['ambient', 'goal', 'miss', 'varBoo']) { const raw = window.PULSE_AUDIO?.[k]; if (raw) whistles[k] = await c.decodeAudioData(Uint8Array.from(atob(raw), ch => ch.charCodeAt(0)).buffer); }
    } catch {}
    return whistles;
  }
  async function trackOf(v) {
    if (trackFor === v && trackJob) return trackJob;
    trackFor = v; trackJob = loadWhistles().then(w => PA.render({ duration: v.duration, cues: v.cues, whistles: w, ambient: w.ambient, goal: w.goal, miss: w.miss, boo: w.varBoo, anticipation: w['crowd-goal'], crowd: v.crowd })).catch(() => null);
    return trackJob;
  }
  function stopVoice() { if (voice) { try { voice.stop(); } catch {} voice = null; } }
  async function startVoice() {
    stopVoice(); if (!$('prAudio').checked || !video || !PA) return;
    const c = audioCtx(); if (!c) return;
    const v = video, buf = await trackOf(v); if (!buf || !playing || video !== v) return;
    const src = c.createBufferSource(); src.buffer = buf; src.connect(c.destination); src.start(0, Math.min(clock, buf.duration - .01)); voice = src;
  }
  $('prPlay').onclick = () => { if (!video) return; if (clock >= video.duration) clock = 0; playing = !playing; $('prPlay').textContent = playing ? tr(TEXT.pause[0], TEXT.pause[1]) : tr(TEXT.play[0], TEXT.play[1]); if (playing) { audioCtx(); startVoice(); } else stopVoice(); };
  $('prSeek').oninput = () => { if (!video) return; playing = false; stopVoice(); clock = Number($('prSeek').value) / 1000 * video.duration; draw(); };
  function loop(now) {
    if (playing && video) { if (last) { clock = Math.min(video.duration, clock + Math.min(.1, (now - last) / 1000)); draw(); if (clock >= video.duration) { playing = false; stopVoice(); $('prPlay').textContent = tr(TEXT.play[0], TEXT.play[1]); } } last = now; } else last = 0;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  const fontsReady = (CV && CV.loadFonts ? CV.loadFonts() : Promise.resolve()).then(() => draw());
  logo.onload = () => draw();

  function videoName(s, v) {
    const day = istDay(s.preds[0].match.kickoff);
    const scores = s.preds.some(p=>p.edited) ? '-' + s.preds.map(p=>p.score.join('-')).join('_') : '';
    if(finished){
      const slug=(s.layout==='single'?[s.preds[0].match.home,s.preds[0].match.away].join('-'):
        s.layout==='mixed'?'mixed':s.theme.key||'league').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-');
      return [s.lang==='en'?'match-results':'mac-sonuclari',slug,day,s.lang,v.speed+'x'].join('-')+'.mp4';
    }
    return 'next90sim-tahmin-' + (s.layout === 'single' ? 'tek-mac-' : '') + (s.theme.key || 'lig') + '-' + day + '-' + s.lang + (s.safeFraming ? '-reels' : '') + (v.speed > 1 ? '-' + v.speed + 'x' : '') + scores + '.mp4';
  }
  function portraitSize(quality) {
    return SekmeVideo.size ? SekmeVideo.size(quality, 'portrait') : { width: 1080, height: 1920 };
  }
  /* Two cover images of the same film: 'classic' (the board at the first minute) and 'crests' (the lit badges just before they collide). */
  async function downloadCover(show, size, name, kind = 'classic') {
    try {
      await Promise.all([fontsReady, logo.decode ? logo.decode().catch(() => {}) : null]);
      const cover = document.createElement('canvas');
      cover.width = size.width;
      cover.height = size.height;
      (kind === 'crests' ? show.drawClashCover : show.drawCover)(cover.getContext('2d'));
      const png = await new Promise(resolve => cover.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('PNG');
      const url = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = url;
      link.download = name.replace(/\.mp4$/, kind === 'crests' ? '-cover-logos.png' : '-cover.png');
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      status(tr('Kapak fotoğrafı hazırlanamadı.', 'Could not create the cover image.'));
    }
  }
  const coverNow = kind => () => {
    if (!video || busy) return;
    const s = spec($('prLang').value);
    return downloadCover(video, portraitSize(SekmeVideo.quality()), videoName(s, video), kind);
  };
  $('prCover').onclick = coverNow('classic');
  $('prCoverCrests').onclick = coverNow('crests');

  // ---- export (1080p or 1440p from the shared resolution picker, 60 FPS)
  async function render(s, onProgress) {
    await fontsReady;
    if(s.concept==='prestige')await prestige.decode();
    const v = PV.createShow(s);
    const q = SekmeVideo.quality(), sz = portraitSize(q);
    const out = document.createElement('canvas'); out.width = sz.width; out.height = sz.height; const octx = out.getContext('2d');
    let withAudio = false, audioBuffers = {}, events = [];
    if ($('prAudio').checked && PA) {
      audioCtx(); const buf = await trackOf(v);
      if (buf) { withAudio = true; audioBuffers = { predictTrack: buf }; events = [{ type: 'kickoff', elapsed: 0, at: 0, audioKey: 'predictTrack', audioGain: 1, audioDuration: v.duration }]; }
    }
    const name = videoName(s, v);
    const job = { downloadName: name, canvas: out, duration: v.duration, speed: 1, orientation: 'portrait', quality: q, fps: 60, withAudio, audioBuffers, audioContext: withAudio ? ac : null, forceNative: false, signal: controller.signal, events, draw: t => v.draw(octx, Math.min(v.duration, t)), isCut: () => false, onProgress };
    if ($('prSoftware').checked) job.encodingConfig = { software: true, width: sz.width, height: sz.height };
    try { return { r: await SekmeVideo.create(job), name, cover: kind => downloadCover(v, sz, name, kind) }; }
    catch (error) {
      if (error.name === 'AbortError' || job.encodingConfig || !SekmeVideo.useSoftware?.(window, q)) throw error;
      status(tr('Hızlı kodlayıcı yok; yazılım kodlayıcıyla tamamlanıyor…', 'Fast encoder unavailable; completing with the software encoder…'));
      return { r: await SekmeVideo.create({ ...job, encodingConfig: { software: true, width: sz.width, height: sz.height } }), name, cover: kind => downloadCover(v, sz, name, kind) };
    }
  }
  async function exportLangs(langs) {
    if (busy || !video || checkScores()) return;
    const snapshots = langs.map(spec);
    if (snapshots.some(s => !s)) return;
    for (const s of snapshots) {
      s.preds = s.preds.slice();
      for (const p of s.preds) {
        if (finished || (!p.edited && !p.replaySynced)) continue;
        const actual = P.scoreAt(p.story, p.story.endMinute || 90);
        if (actual.some((n,i) => n !== p.score[i])) {
          clearExport();
          status(tr('Skor ve gol akışı uyuşmuyor. Skoru tekrar gir.', 'Score and goals differ. Re-enter the score.'));
          return;
        }
      }
    }
    busy = true; playing = false; controller = new AbortController(); $('prCancel').hidden = false; prepareVideo();
    clearExport();
    try {
      let recorded = finished;
      for (let i = 0; i < langs.length; i++) {
        const lang = langs[i], postSpec = snapshots[i];
        const makeCopy = shareLang => postCopy({ ...postSpec, lang: shareLang, dateLabel: dateLabel(shareLang, postSpec.preds) });
        const { r, name, cover } = await render(postSpec, p => status((langs.length > 1 ? (i + 1) + '/' + langs.length + ' · ' : '') + tr('Video hazırlanıyor · ', 'Preparing video · ') + Math.round(p * 100) + '%'));
        if (!recorded) {
          const rows = postSpec.preds.map(p => ({
            id:Number(p.match.id), kickoff:p.match.kickoff, score:p.score.slice(), stage:'export', edited:!!p.edited,
            probabilities:{home:p.info.p1, draw:p.info.px, away:p.info.p2}
          }));
          try { recorded = await Next90StudioSharing.archivePredictions('90-minute',rows); }
          catch { recorded = false; }
        }
        const u = SekmeVideo.resultUrl(r); outs.push({url:u, result:r});
        const file = name.replace(/\.mp4$/, '.' + (r.extension || 'mp4'));
        if (langs.length === 1) {
          produced = r; sharing.showPreview(u); $('prDownload').href = u; $('prDownload').download = file; $('prDownload').hidden = false;
          $('prDownloadCover').onclick = () => cover('classic'); $('prDownloadCrests').onclick = () => cover('crests');
          $('prDownloadCover').hidden = $('prDownloadCrests').hidden = false;
        } else {
          const a = document.createElement('a'), language = lang === 'tr' ? 'Türkçe' : 'English';
          a.className = 'primary'; a.href = u; a.download = file; a.textContent = tr('Kaydet · ', 'Save · ') + language;
          a.onclick = event => sharing.save(event, r, file, u);
          sharing.appendBatch(a, language, makeCopy, lang);
          a.after(...[['cover', 'classic'], ['coverCrests', 'crests']].map(([text, kind]) => {
            const coverButton = document.createElement('button');
            coverButton.type = 'button';
            coverButton.textContent = tr(...TEXT[text]);
            coverButton.setAttribute('aria-label', coverButton.textContent + ' · ' + language);
            coverButton.onclick = () => cover(kind);
            return coverButton;
          }));
        }
      }
      status(recorded === 'existing-export' ?
        tr('Video hazır. Farklı skorla daha önce video hazırlanan maçlarda rapor ilk videoyu koruyor.',
           'Video ready. For matches exported with a different score earlier, the report keeps the first video.') :
        recorded ? tr('Video hazır.', 'Video ready.') :
        tr('Video hazır. Bazı tahminler rapora kaydedilemedi. Maç saati veya bağlantıyı kontrol et.',
           'Video ready. Some predictions could not be archived. Check kickoff time or connection.'));
    } catch (e) { status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e)); }
    finally { busy = false; controller = null; $('prCancel').hidden = true; prepareVideo(); }
  }
  $('prExport').onclick = () => exportLangs([$('prLang').value]);
  $('prBoth').onclick = () => exportLangs(['tr', 'en']);
  $('prCancel').onclick = () => controller?.abort();
  $('prDownload').onclick = event => sharing.save(event, produced, $('prDownload').download, $('prDownload').href);
  const review = $('prReview'), reviewComp = $('prReviewComp');
  const reviewStatus = $('prReviewStatus'), reviewResults = $('prReviewResults');
  const reviewEl = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = content;
    return node;
  };
  const reviewImage = (src, className) => {
    const image = reviewEl('img', className);
    image.alt = '';
    image.src = src;
    return image;
  };
  const dateFormat = new Intl.DateTimeFormat(tr('tr-TR', 'en-GB'), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul'
  });
  const reviewDay = match => Number.isFinite(match.kickoff) ? dateFormat.format(match.kickoff * 1000) : '';
  const outcome = score => Math.sign(score.home - score.away);
  const formatScore = score => score ? score.home + '–' + score.away : '—';
  function reviewTeam(name) {
    const cat = window.SekmeCatalog;
    const club = window.Next90ClubMatch?.resolve(cat, name);
    const label = cat?.localName(club || name, tr('tr', 'en')) || name;
    const team = reviewEl('div', 'review-team');
    const initials = label.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toLocaleUpperCase(tr('tr-TR', 'en-GB'));
    const mark = reviewEl('span', 'review-crest', initials);
    mark.setAttribute('aria-hidden', 'true');
    const logo = club && cat.logo(club);
    if (logo) {
      const img = reviewImage(logo, '');
      img.addEventListener('error', () => img.remove(), {once:true});
      mark.append(img);
    }
    team.append(mark, reviewEl('span', '', label));
    return team;
  }
  function drawRound(competition, round) {
    const heading = reviewEl('div', 'review-heading');
    const labels = reviewEl('div');
    const finalCount = round.results.filter(match => match.actual).length;
    labels.append(reviewEl('h3', '', competitionName(competition)), reviewEl('p', '',
      [roundLabel(round.round) || round.round, round.season, round.inProgress ? tr(`${finalCount}/${round.expected} sonuç geldi`, `${finalCount}/${round.expected} results available`) : null].filter(Boolean).join(' · ')));
    heading.append(reviewImage(competition.theme.logo, 'review-emblem'), labels);

    const filmTotals = {n:0, correct:0, exact:0};
    const totals = {exact:0, outcome:0, missed:0, missing:0, pending:0};
    const actualCounts = [0, 0, 0], forecastCounts = [0, 0, 0];
    const matches = [...round.results].sort((a,b) => (a.kickoff ?? Infinity) - (b.kickoff ?? Infinity));
    const list = reviewEl('div', 'review-days');
    let lastDay, group;
    for (const match of matches) {
      const {actual, videoPrediction:film} = match;
      const prediction = 'modelPrediction' in match ? match.modelPrediction : match.prediction;
      const day = reviewDay(match);
      if (day !== lastDay) {
        group = reviewEl('ul', 'review-matches');
        if (day) list.append(reviewEl('h4', 'review-day', day));
        list.append(group);
        lastDay = day;
      }
      const verdict = !actual ? 'pending' : !prediction ? 'missing' :
        outcome(prediction) !== outcome(actual) ? 'missed' :
        prediction.home === actual.home && prediction.away === actual.away ? 'exact' : 'outcome';
      totals[verdict]++;
      if (actual) actualCounts[1 - outcome(actual)]++;
      if (prediction && actual) forecastCounts[1 - outcome(prediction)]++;
      const item = reviewEl('li', 'review-match');
      const teams = reviewEl('div', 'review-teams');
      teams.append(reviewTeam(match.home), reviewTeam(match.away));
      const scores = reviewEl('dl', 'review-scores');
      const cells = [[tr('Tahminimiz','Prediction'),prediction],[tr('Gerçek sonuç','Final score'),actual]];
      const separate = film && (!prediction || film.home!==prediction.home || film.away!==prediction.away);
      if (separate) {
        item.classList.add('has-film');
        cells.unshift([match.editedVideo ? tr('Video · elle','Video · edited') : 'Video',film]);
      }
      for (const [label, score] of cells) {
        const pair = reviewEl('div');
        pair.append(reviewEl('dt', '', label), reviewEl('dd', '', formatScore(score)));
        scores.append(pair);
      }
      const verdicts = {
        exact: tr('Tam skor doğru', 'Exact score'),
        outcome: tr('Maç sonucu doğru', 'Correct outcome'),
        missed: tr('Tahmin tutmadı', 'Prediction missed'),
        missing: tr('Karşılaştırma yok', 'No comparison'),
        pending: tr('Sonuç bekleniyor', 'Awaiting final score')
      };
      const grades = reviewEl('div','review-grades');
      const grade = (name,kind) => grades.append(reviewEl('span','review-verdict '+kind,name+' · '+verdicts[kind]));
      if (film && actual) {
        const kind = outcome(film)!==outcome(actual) ? 'missed' :
          film.home===actual.home && film.away===actual.away ? 'exact' : 'outcome';
        if(separate)grade('Video',kind);
        filmTotals.n++;
        filmTotals.correct+=Number(kind!=='missed');
        filmTotals.exact+=Number(kind==='exact');
      }
      grade(tr('Model','Model'),verdict);
      item.append(teams,scores,grades);
      group.append(item);
    }

    const stats = reviewEl('dl', 'review-overview');
    for (const [label, value] of [
      [tr('Karşılaştırılan maç', 'Matches compared'), totals.exact + totals.outcome + totals.missed],
      [tr('Doğru maç sonucu', 'Correct outcomes'), totals.exact + totals.outcome],
      [tr('Doğru tam skor', 'Exact scores'), totals.exact]
    ]) {
      const stat = reviewEl('div');
      stat.append(reviewEl('dt', '', label), reviewEl('dd', '', value));
      stats.append(stat);
    }
    const breakdown = reviewEl('div', 'review-breakdown');
    const counts = ([h,d,a]) => tr(
      `${h} ev sahibi galibiyeti · ${d} beraberlik · ${a} deplasman galibiyeti`,
      `${h} home wins · ${d} draws · ${a} away wins`);
    for (const [label, values] of [[tr('Gerçekleşen', 'Actual outcomes'), actualCounts], [tr('Tahmin edilen', 'Predicted outcomes'), forecastCounts]]) {
      const line = reviewEl('p');
      line.append(reviewEl('strong', '', label), reviewEl('span', '', counts(values)));
      breakdown.append(line);
    }
    if (totals.missing || round.void) {
      const notes = [];
      if (totals.missing) notes.push(tr(`Karşılaştırılamayan maç: ${totals.missing}`, `Matches without a comparison: ${totals.missing}`));
      if (round.void) notes.push(tr(`İptal edilen maç: ${round.void}`, `Cancelled matches: ${round.void}`));
      breakdown.append(reviewEl('p', '', notes.join(' · ')));
    }
    const summary = reviewEl('div','review-summary');
    summary.append(reviewEl('strong','',tr('Ortak maç tahmini','Shared match prediction')),stats);
    if (matches.some(m=>m.videoPrediction && formatScore(m.videoPrediction)!==formatScore(m.modelPrediction))) {
      const videoStats=stats.cloneNode(true);
      const values=[filmTotals.n,filmTotals.correct,filmTotals.exact];
      videoStats.querySelectorAll('dd').forEach((el,i)=>el.textContent=values[i]);
      summary.prepend(reviewEl('strong','',tr('Video · İlk kaydedilen skor','Video · First recorded score')),videoStats);
    }
    reviewResults.replaceChildren(heading, summary, list, breakdown);
  }
  let selectedCompetition = P.competitions.find(c => c.id === 'ucl');
  let request = 0, renderedReport = null;
  const reviewButtons = new Map();
  for (const competition of P.competitions) {
    const button = reviewEl('button', 'review-comp');
    button.type = 'button';
    button.append(reviewImage(competition.theme.logo, ''), reviewEl('span', '', competitionName(competition)));
    button.setAttribute('aria-pressed', String(competition === selectedCompetition));
    button.onclick = () => {
      reviewButtons.get(selectedCompetition.id).setAttribute('aria-pressed', 'false');
      selectedCompetition = competition;
      button.setAttribute('aria-pressed', 'true');
      loadReview();
    };
    reviewButtons.set(competition.id, button);
    reviewComp.append(button);
  }
  async function loadReview(background = false) {
    const competition = selectedCompetition, current = ++request;
    if (!background) {
      renderedReport = null;
      reviewResults.replaceChildren();
      reviewStatus.textContent = tr('Sonuçlar yükleniyor…', 'Loading results…');
    }
    try {
      const response = await fetch('api.php?action=forecast-review&view=latest&competition=' + competition.id, {cache:'no-store'});
      if (!response.ok) throw new Error(response.status);
      const {latest, siteVersion} = await response.json();
      if (request !== current) return;
      if (siteVersion) $('prReviewBuild').textContent = siteVersion;
      if (!latest?.results?.length) {
        reviewStatus.textContent = tr('Henüz tamamlanan hafta veya tur için sonuç raporu yok.', 'No completed matchweek or round report yet.');
        return;
      }
      const signature = JSON.stringify(latest);
      if (signature !== renderedReport) {
        drawRound(competition, latest);
        renderedReport = signature;
      }
      reviewStatus.textContent = '';
    } catch {
      if (request === current && !renderedReport) reviewStatus.textContent = tr(
        'Sonuçlar yüklenemedi. Tekrar denemek için turnuvaya dokun.', 'Could not load results. Select the competition to retry.');
    }
  }
  review.addEventListener('toggle', () => { if (!finished && review.open) loadReview(true); });
  document.addEventListener('visibilitychange', () => {
    if (!finished && review.open && !document.hidden) loadReview(true);
  });
  setInterval(() => { if (!finished && review.open && !document.hidden) loadReview(true); }, 60 * 1000);
  if (!finished) loadReview();
  else {
    review.open=false;
    void refreshArchive();
    const poll=()=>{if(!document.hidden)void refreshArchive(true)};
    setInterval(poll,30000);
    document.addEventListener('visibilitychange',poll);
  }
  draw();
  window.Next90PredictStudio = { get state() { return { all, picked, preds, video }; }, set clock(v) { clock = v; draw(); } };
})();
