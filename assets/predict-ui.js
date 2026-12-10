/* V323 Skor Tahmini · 90 Dakika — page controller: iddaa bulletin of the next days, pick a competition and its days,
 * up to 10 matches, analyse (iddaa prices + statistics), edit scores if wanted, render the 90-minute video (TR/EN). */
(function () {
  'use strict';
  const P = window.Next90Predict, PV = window.Next90PredictVideo, PA = window.Next90PredictAudio, CV = window.Next90CouponVideo;
  const $ = id => document.getElementById(id);
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const tr = (a, b) => (en ? b : a);
  const MAX = 10, DAYS = 8;
  const TEXT = {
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
    editNote: ['Skoru değiştirmek istersen kutulara yaz; video ve gol dakikaları ona göre yeniden kurulur.', 'Type another score if you want; the video and goal minutes follow.'],
    disclaimer: ['Tahmin, iddaa bülteninin oranları (marj çıkarılmış 1/X/2 ve gol çizgileri) ile iddaa istatistiklerinin (puan durumu, son maçlar, aralarındaki maçlar) birleşimidir. Momentum grafiği bu tahmine göre çizilen bir senaryodur; gerçek maç verisi değildir. +18', 'Predictions combine the iddaa prices (margin-free 1/X/2 and goal lines) with iddaa statistics (table, recent results, head-to-head). The momentum chart is a scenario drawn from that prediction, not live data. 18+'],
    play: ['Oynat', 'Play'], pause: ['Durdur', 'Pause'], vTitle: ['Video başlığı (boşsa turnuva adı)', 'Video title (blank = competition)'], vSub: ['Alt başlık', 'Subtitle'],
    videoLang: ['Video dili', 'Video language'], speed: ['Video hızı (1× = 90 dakika 45 sn, video ~50 sn)', 'Video speed (1× = 90 minutes in 45 s, video ~50 s)'],
    framing: ['Video yerleşimi', 'Video framing'], framingOriginal: ['Orijinal yerleşim · 9:16', 'Original framing · 9:16'], framingSafe: ['Reels güvenli alanı · 9:16', 'Reels safe area · 9:16'],
    reviewTitle: ['Tur sonu tahmin performansı', 'Forecast performance by round'], reviewRound: ['Hafta / tur', 'Matchweek / round'],
    export: ['Videoyu üret', 'Create video'], both: ['TR + EN ikisini üret', 'Create TR + EN'], cancel: ['İptal', 'Cancel'], audio: ['Taraftar sesi, gol sevinci ve düdükler', 'Crowd, goal cheer and whistles'],
    download: ['Videoyu kaydet', 'Save video'], postTitle: ['Paylaşım başlığı', 'Post title'], copyTitle: ['Başlığı kopyala', 'Copy title'],
    cover: ['Kapak fotoğrafını indir · 9:16', 'Download cover image · 9:16'],
    captionLabel: ['Video açıklaması', 'Video description'], copy: ['Açıklamayı kopyala', 'Copy description'],
    closePreview: ['Önizlemeyi kapat ve maç seç', 'Close preview and pick matches'],
    close: ['Kapat', 'Close'], copyLink: ['Bağlantıyı kopyala', 'Copy link'], downloadLink: ['Video indirme bağlantısı', 'Video download link'],
  };
  for (const el of document.querySelectorAll('[data-text]')) { const v = TEXT[el.dataset.text]; if (v) el.textContent = tr(v[0], v[1]); }
  for (const el of document.querySelectorAll('[data-aria]')) el.setAttribute('aria-label', tr(...TEXT[el.dataset.aria]));
  document.documentElement.lang = en ? 'en' : 'tr';
  if (en) $('prLang').value = 'en';
  const canvas = $('prCanvas'), ctx = canvas.getContext('2d');
  const logo = new Image(); logo.src = 'assets/next90sim.png';
  const ballSprite = new Image(); ballSprite.onload = () => draw(); ballSprite.src = window.NEXT90_BALL_SPIN || 'assets/predict/ball-spin.png?v=334';
  const leagueLogos = {};
  const status = s => { $('prStatus').textContent = s; };
  const Share = window.Next90StudioSharing;
  const sharing = Share.bind(window, { prefix: 'pr', matchPicker: $('prComp'), batch: $('prList'), status, tr });

  let all = [], picked = [], preds = [], video = null, clock = 0, playing = false, last = 0, busy = false, controller = null;
  const outs = [], crests = {};
  let produced = null;
  let building = false;
  const isSingle = () => $('prLayout').value === 'single';
  const isMixed = () => $('prLayout').value === 'mixed';
  const competitionId = m => P.competitionFor(m.league)?.id;
  const competitionName = c => tr(c.tr, c.en);
  let mixedLeagues = [];
  const clubName = (name, lang) => window.SekmeCatalog?.localName?.(name, lang) || name;
  const istDay = iso => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10);
  const hhmm = iso => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(11, 16);
  const dayName = (d, lang) => new Date(d + 'T12:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  $('prLoad').onclick = async () => {
    if (busy) return;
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

  function comps() {
    const map = new Map();
    for (const m of all) { const k = String(m.league.id); if (!map.has(k)) map.set(k, { id: k, name: m.league.name, prio: m.league.priority, site: m.siteLeague, n: 0 }); map.get(k).n++; }
    return [...map.values()].sort((a, b) => (b.site - a.site) || /^UEFA (Şampiyonlar|Avrupa|Konferans) Ligi/.test(b.name) - /^UEFA (Şampiyonlar|Avrupa|Konferans) Ligi/.test(a.name) || a.prio - b.prio || a.name.localeCompare(b.name, 'tr'));
  }
  function renderComps() {
    const sel = $('prComp'); sel.textContent = '';
    for (const c of comps()) { const o = document.createElement('option'); o.value = c.id; o.textContent = c.name + ' (' + c.n + ')'; sel.append(o); }
    sel.disabled = !all.length;
    picked = []; mixedLeagues = []; preds = [];
    renderFilters(); renderPreds(); prepareVideo();
  }
  $('prLayout').onchange = () => {
    if (isSingle()) picked = picked.filter(id => compMatches().some(m => m.id === id)).slice(0, 1);
    renderFilters();
    syncPreparedOrder();
  };
  $('prComp').onchange = () => { picked = []; renderDays(); };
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
  function renderFilters() {
    $('prCompControl').hidden = isMixed();
    $('prMixLeagues').hidden = !isMixed();
    if (isMixed()) {
      const list = $('prMixLeagueList');
      list.replaceChildren();
      const available = new Set(all.map(competitionId));
      for (const c of P.competitions) {
        if (!available.has(c.id)) continue;
        const label = document.createElement('label'), input = document.createElement('input'), name = document.createElement('span');
        input.type = 'checkbox'; input.value = c.id; input.checked = mixedLeagues.includes(c.id);
        name.textContent = competitionName(c);
        input.onchange = () => {
          mixedLeagues = input.checked ? [...mixedLeagues, c.id] : mixedLeagues.filter(id => id !== c.id);
          renderDays(true);
          syncPreparedOrder();
        };
        label.append(input, emblem(c), name); list.append(label);
      }
    }
    renderDays();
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

  async function publishedReplay(id) {
    const load = async action => {
      const response = await fetch('api.php?action=' + action + '&id=' + encodeURIComponent(id), {
        cache:'no-store', signal:AbortSignal.timeout(25000)
      });
      if (!response.ok) throw Error(action);
      return response.json();
    };
    const [replay, snapshot] = await Promise.all([load('replay'), load('lineups')]);
    const lineups = await window.SekmeClubRosters.complete(snapshot, replay.fixture) || snapshot;
    if (lineups?.teams?.filter(team => team?.players?.length === 11).length !== 2) throw Error('lineups');
    return { replay, lineups };
  }

  async function syncReplayPredictions(predictions, odds) {
    if (!predictions.some(p => p.match.stats?.forecast?.id)) return predictions;
    let worker;
    try { worker = new Worker('assets/predict-replay-worker.js?v=354'); }
    catch { return predictions.map(p => p.match.stats?.forecast?.id ? { ...p,replayUnavailable:true } : p); }
    let weather = 'clear';
    try { weather = localStorage.getItem('next90.weather.v2:index') || 'clear'; } catch {}
    const pending = new Map();
    let workerError;
    worker.onmessage = ({data}) => {
      const request = pending.get(data.token);
      if (!request) return;
      pending.delete(data.token);
      data.error ? request.reject(Error(data.error)) : request.resolve(data.story);
    };
    worker.onerror = () => {
      workerError = Error('replay-worker');
      for (const request of pending.values()) request.reject(workerError);
      pending.clear();
    };
    try {
      return await Promise.all(predictions.map(async (prediction, token) => {
        const { match } = prediction, forecast = match.stats?.forecast;
        if (!forecast?.id) return prediction;
        try {
          const { replay, lineups } = await publishedReplay(forecast.id);
          if (workerError) throw workerError;
          const teams = window.SekmeCatalog.pair(replay.home || replay.fixture.home, replay.away || replay.fixture.away);
          const story = await new Promise((resolve, reject) => {
            pending.set(token,{resolve,reject});
            worker.postMessage({token,replay,teams,lineups,weather});
          });
          const current = { ...forecast, score:{home:replay.targetScore[0],away:replay.targetScore[1]},
            expectedGoals:replay.expectedGoals, probabilities:replay.probabilities || forecast.probabilities };
          const p = P.predict({ ...match, stats:{...match.stats, forecast:current} }, odds[String(match.id)]);
          return { ...p, story, replaySynced:true };
        } catch { return { ...prediction, replayUnavailable:true }; }
      }));
    } finally { worker.terminate(); }
  }

  $('prBuild').onclick = async () => {
    if (busy || building || !picked.length) return;
    building = true;
    $('prLayout').disabled = true;
    setOrderDisabled(true);
    const ms = orderedMatches(picked).slice(0, isSingle() ? 1 : MAX);
    const selectionMode = $('prLayout').value;
    const selection = ms.map(m => m.id);
    $('prBuild').disabled = true; status(tr('Oranlar ve istatistikler çekiliyor…', 'Fetching prices and statistics…'));
    try {
      const r = await fetch('kupon-api.php?action=odds' + (isSingle() ? '&studio=single' : '') + '&ids=' + selection.join(','), { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const odds = await r.json(), stats = odds.stats || {};
      if (selectionMode === 'mixed' && selection.join(',') !== orderedMatches(picked).map(m => m.id).join(',')) {
        status(tr('Maç seçimi değişti. Tahminleri yeniden hazırla.', 'Match selection changed. Analyse again.'));
        return;
      }
      const prices = odds.events || {};
      const forecasts = ms.map(m => P.predict({ ...m, stats:stats[String(m.id)] || null }, prices[String(m.id)]));
      status(tr('11-11 maç olayları eşleştiriliyor…', 'Matching the 11v11 replay events…'));
      const synced = await syncReplayPredictions(forecasts,prices);
      if (selectionMode === 'mixed' && selection.join(',') !== orderedMatches(picked).map(m => m.id).join(',')) {
        status(tr('Maç seçimi değişti. Tahminleri yeniden hazırla.', 'Match selection changed. Analyse again.'));
        return;
      }
      preds = synced;
      const snapshots = preds.filter(p => p.info.source !== 'default').map(p => ({
        id: Number(p.match.id), kickoff: p.match.kickoff, score: p.score,
        probabilities: { home: p.info.p1, draw: p.info.px, away: p.info.p2 }
      }));
      if (snapshots.length) void Next90StudioSharing.archivePredictions('90-minute', snapshots);
      status(tr(preds.length + ' maç için tahmin hazır.', 'Predictions ready for ' + preds.length + ' matches.'));
      await loadCrests();
      renderPreds(); prepareVideo();
    } catch (e) { status(tr('Oranlar alınamadı; tekrar dene.', 'Could not load the prices; try again.')); }
    finally { building = false; $('prLayout').disabled = false; setOrderDisabled(busy); count(); }
  };

  function renderPreds() {
    const box = $('prPreds'); box.textContent = '';
    preds.forEach((p, i) => {
      const d = document.createElement('div'); d.className = 'pred';
      const top = document.createElement('div'); top.className = 'top';
      const b = document.createElement('b'); b.textContent = hhmm(p.match.kickoff) + ' · ' + p.match.home + ' – ' + p.match.away;
      const sc = document.createElement('div'); sc.className = 'sc';
      const mk = side => { const inp = document.createElement('input'); inp.type = 'number'; inp.min = 0; inp.max = 9; inp.value = p.score[side]; inp.setAttribute('aria-label', side ? p.match.away : p.match.home);
        inp.onchange = () => { const v = Math.max(0, Math.min(9, Math.round(Number(inp.value) || 0))); inp.value = v; const s = p.score.slice(); s[side] = v; preds[i] = Object.assign({}, p, { score: s, story: P.timeline(p.match, s[0], s[1], p.info.lh, p.info.la, p.match.stats?.insight), edited: true }); renderPreds(); prepareVideo(); };
        return inp; };
      const dash = document.createElement('span'); dash.textContent = '–'; dash.style.margin = '0';
      sc.append(mk(0), dash, mk(1)); top.append(b, sc);
      const sm = document.createElement('small'); sm.textContent = P.reason(p, en ? 'en' : 'tr') + (p.edited ? tr(' · skor elle değiştirildi', ' · score edited') : '');
      d.append(top, sm);
      if (p.story.lineups) {
        const lineup = document.createElement('details'), summary = document.createElement('summary');
        summary.textContent = tr('11-11 ile ortak ilk 11’ler', 'Starting XIs shared with 11v11');
        lineup.append(summary);
        for (const [side, team] of p.story.lineups.entries()) {
          const roster = document.createElement('p');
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
    const jobs = [];
    for (const p of preds) for (const side of ['home', 'away']) {
      const name = p.match[side];
      if (crests[name]) continue;
      const team = Cat && (Match ? Match.resolve(Cat, name, p.match.league?.name) : Cat.find(name));
      const src = team && Cat.logo(team);
      const browse = p.match.stats?.insight?.[side]?.logo;
      const remote = /^https:\/\/smart-images\.iddaa\.com\//.test(browse || '') ? browse : '';
      jobs.push(Promise.all([loadImage(src), loadImage(remote)]).then(images => {
        const best = images.filter(Boolean).sort((a, b) => Math.min(b.naturalWidth, b.naturalHeight) - Math.min(a.naturalWidth, a.naturalHeight))[0];
        if (best) crests[name] = best;
      }));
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
    const theme = competition?.theme || P.theme(p.match.league?.name);
    const remote = preds.filter(row => row.match.league?.id === p.match.league?.id)
      .map(row => row.match.stats?.league?.logo).find(u => /^https:\/\/smart-images\.iddaa\.com\//.test(u || '')) || '';
    leagueLogos[key] = (theme.logo && await loadImage(theme.logo + '?v=340')) || await loadImage(remote);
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
  function spec(lang) {
    if (!preds.length) return null;
    const layout = $('prLayout').value;
    const th = isMixed() ? { ...P.theme(''), key: 'mix' } : P.theme(preds[0].match.league?.name);
    const teamColors = isSingle() ? matchupColors(preds[0].match) : null;
    const safeFraming = !isSingle() && $('prFraming').value === 'safe';
    const groups = isMixed() ? P.competitionGroups(preds).map(g => ({
      ...g, logo: leagueLogoFor(preds[g.indices[0]], g.competition), date: dateLabel(lang,g.indices.map(i => preds[i]))
    })) : null;
    const localizedNames = isMixed() ? Object.fromEntries(preds.flatMap(({match}) =>
      [match.home,match.away].map(name => [name,clubName(name,lang)]))) : null;
    return { preds, layout, groups, localizedNames, safeFraming, teamColors, theme: th, lang, logo, crests, leagueLogo: isMixed() ? null : leagueLogoFor(), ball: ballSprite.complete && ballSprite.width ? ballSprite : null, speed: Number($('prSpeed').value) || 1, dateLabel: dateLabel(lang), title: isMixed() ? (lang === 'en' ? 'Match Day' : 'Maç Günü') : $('prTitle').value.trim() || null, subtitle: $('prSub').value.trim() || null };
  }
  function postCopy(s) {
    const matches = s ? s.preds.map(({ match }) => {
      const competition = s.layout === 'mixed' ? P.competitionFor(match.league) : null;
      return { ...match, league: competition ? competition[s.lang] : match.league, home: clubName(match.home,s.lang), away: clubName(match.away,s.lang) };
    }) : [];
    return Share.socialCopy(matches, s?.lang, s?.layout === 'single' ? 'predict-single' : s?.layout === 'mixed' ? 'predict-mixed' : 'predict', s?.dateLabel);
  }
  function setOrderDisabled(disabled) {
    for (const id of ['prFixtureOrder','prMixLeagues','prMixOrder']) $(id).disabled = disabled;
  }
  function prepareVideo() {
    const s = spec($('prLang').value);
    video = s ? PV.createShow(s) : null;
    clock = Math.min(clock, video ? video.duration : 0); playing = false; stopVoice(); $('prPlay').textContent = tr(TEXT.play[0], TEXT.play[1]);
    const ok = !!video && !busy;
    $('prLarge').disabled = $('prPlay').disabled = $('prSeek').disabled = $('prExport').disabled = $('prBoth').disabled = $('prCover').disabled = !ok;
    $('prLayout').disabled = busy || building;
    $('prFramingControl').hidden = isSingle();
    $('prFraming').disabled = busy;
    $('prTitleControl').hidden = isMixed();
    setOrderDisabled(busy || building);
    sharing.showCopy(lang => postCopy(spec(lang)), '', s?.lang);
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
  $('prLang').onchange = $('prSpeed').onchange = $('prFraming').onchange = prepareVideo;
  $('prTitle').oninput = $('prSub').oninput = () => { if (video) prepareVideo(); };

  // ---- sound
  let ac = null, voice = null, trackFor = null, trackJob = null, whistles = null;
  function audioCtx() { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); } if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
  async function loadWhistles() {
    if (whistles) return whistles;
    const c = audioCtx(); whistles = {};
    if (!c) return whistles;
    await Promise.all(['whistleStart', 'whistleHalf', 'whistleFull'].map(async k => { try { const b = await (await fetch('assets/audio/' + k + '.mp3')).arrayBuffer(); whistles[k] = await c.decodeAudioData(b); } catch {} }));
    // V324: the site's own supporters bed and goal cheer (the same recordings the matches use), loaded only when sound is needed
    try {
      if (!window.PULSE_AUDIO) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'assets/audio-data.js?v=334'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      for (const k of ['ambient', 'goal']) { const raw = window.PULSE_AUDIO?.[k]; if (raw) whistles[k] = await c.decodeAudioData(Uint8Array.from(atob(raw), ch => ch.charCodeAt(0)).buffer); }
    } catch {}
    return whistles;
  }
  async function trackOf(v) {
    if (trackFor === v && trackJob) return trackJob;
    trackFor = v; trackJob = loadWhistles().then(w => PA.render({ duration: v.duration, cues: v.cues, whistles: w, ambient: w.ambient, goal: w.goal })).catch(() => null);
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
    return 'next90sim-tahmin-' + (s.layout === 'single' ? 'tek-mac-' : '') + (s.theme.key || 'lig') + '-' + day + '-' + s.lang + (s.safeFraming ? '-reels' : '') + (v.speed > 1 ? '-' + v.speed + 'x' : '') + '.mp4';
  }
  function portraitSize(quality) {
    return SekmeVideo.size ? SekmeVideo.size(quality, 'portrait') : { width: 1080, height: 1920 };
  }
  async function downloadCover(show, size, name) {
    try {
      await Promise.all([fontsReady, logo.decode ? logo.decode().catch(() => {}) : null]);
      const cover = document.createElement('canvas');
      cover.width = size.width;
      cover.height = size.height;
      show.drawCover(cover.getContext('2d'));
      const png = await new Promise(resolve => cover.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('PNG');
      const url = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = url;
      link.download = name.replace(/\.mp4$/, '-cover.png');
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      status(tr('Kapak fotoğrafı hazırlanamadı.', 'Could not create the cover image.'));
    }
  }
  $('prCover').onclick = () => {
    if (!video || busy) return;
    const s = spec($('prLang').value);
    return downloadCover(video, portraitSize(SekmeVideo.quality()), videoName(s, video));
  };

  // ---- export (1080p or 1440p from the shared resolution picker, 60 FPS)
  async function render(lang, onProgress) {
    const s = spec(lang); if (!s) return null;
    await fontsReady;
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
    try { return { r: await SekmeVideo.create(job), name, cover: () => downloadCover(v, sz, name) }; }
    catch (error) {
      if (error.name === 'AbortError' || job.encodingConfig || !SekmeVideo.useSoftware?.(window, q)) throw error;
      status(tr('Hızlı kodlayıcı yok; yazılım kodlayıcıyla tamamlanıyor…', 'Fast encoder unavailable; completing with the software encoder…'));
      return { r: await SekmeVideo.create({ ...job, encodingConfig: { software: true, width: sz.width, height: sz.height } }), name, cover: () => downloadCover(v, sz, name) };
    }
  }
  async function exportLangs(langs) {
    if (busy || !video) return;
    busy = true; playing = false; controller = new AbortController(); $('prCancel').hidden = false; prepareVideo();
    sharing.hidePreview(); produced = null; $('prDownload').hidden = $('prDownloadCover').hidden = true;
    for (const u of outs.splice(0)) URL.revokeObjectURL(u);
    $('prList').replaceChildren();
    try {
      for (let i = 0; i < langs.length; i++) {
        const lang = langs[i], postSpec = spec(lang);
        const makeCopy = shareLang => postCopy({ ...postSpec, lang: shareLang, dateLabel: dateLabel(shareLang, postSpec.preds) });
        const { r, name, cover } = await render(lang, p => status((langs.length > 1 ? (i + 1) + '/' + langs.length + ' · ' : '') + tr('Video hazırlanıyor · ', 'Preparing video · ') + Math.round(p * 100) + '%'));
        const u = SekmeVideo.resultUrl(r); outs.push(u);
        const file = name.replace(/\.mp4$/, '.' + (r.extension || 'mp4'));
        if (langs.length === 1) {
          produced = r; sharing.showPreview(u); $('prDownload').href = u; $('prDownload').download = file; $('prDownload').hidden = false;
          $('prDownloadCover').onclick = cover; $('prDownloadCover').hidden = false;
        } else {
          const a = document.createElement('a'), language = lang === 'tr' ? 'Türkçe' : 'English';
          a.className = 'primary'; a.href = u; a.download = file; a.textContent = tr('Kaydet · ', 'Save · ') + language;
          a.onclick = event => sharing.save(event, r, file, u);
          sharing.appendBatch(a, language, makeCopy, lang);
          const coverButton = document.createElement('button');
          coverButton.type = 'button';
          coverButton.textContent = tr(...TEXT.cover);
          coverButton.setAttribute('aria-label', coverButton.textContent + ' · ' + language);
          coverButton.onclick = cover;
          a.after(coverButton);
        }
      }
      status(tr('Video hazır.', 'Video ready.'));
    } catch (e) { status(e.name === 'AbortError' ? tr('İptal edildi.', 'Cancelled.') : tr('Video üretilemedi: ', 'Video failed: ') + (e.message || e)); }
    finally { busy = false; controller = null; $('prCancel').hidden = true; prepareVideo(); }
  }
  $('prExport').onclick = () => exportLangs([$('prLang').value]);
  $('prBoth').onclick = () => exportLangs(['tr', 'en']);
  $('prCancel').onclick = () => controller?.abort();
  $('prDownload').onclick = event => sharing.save(event, produced, $('prDownload').download, $('prDownload').href);
  const review = $('prReview'), reviewComp = $('prReviewComp'), reviewRound = $('prReviewRound');
  const reviewStatus = $('prReviewStatus'), reviewChart = $('prReviewChart');
  for (const c of P.competitions) reviewComp.add(new Option(competitionName(c), c.id));
  let report = null, request = 0;
  function drawReview() {
    reviewChart.replaceChildren();
    const selected = reviewRound.value === 'total' ? report?.competitionReport : report?.rounds?.[reviewRound.value];
    if (!selected?.lessons?.outcomes) return;
    const {summary, lessons} = selected;
    const {forecast, actual, correct} = lessons.outcomes;
    const total = Object.values(actual).reduce((sum, count) => sum + count, 0);
    const barKinds = [['forecast',forecast,tr('Tahmin','Forecast')], ['actual',actual,tr('Gerçekleşen','Actual')], ['correct',correct,tr('Doğru','Correct')]];
    reviewStatus.textContent = tr(
      `${summary.evaluated}/${total} maç değerlendirildi · ${summary.correctOutcomes} doğru sonuç · ${summary.exactScores} tam skor. Renkler sırasıyla tahmin, gerçekleşen ve doğru sayısını gösterir.`,
      `${summary.evaluated}/${total} matches evaluated · ${summary.correctOutcomes} correct outcomes · ${summary.exactScores} exact scores. Bars show forecast, actual and correct counts in order.`);
    const nextPhase = reviewRound.value !== 'total' && !reviewRound.value.startsWith('week-') ? 'knockout' : 'league-phase';
    const learning = report.earlyAdjustments?.[nextPhase] || report.earlyAdjustments?.league;
    if (learning?.sample > 0) {
      const info = document.createElement('p');
      info.className = 'note';
      info.textContent = tr(`${learning.sample} maç, sonraki tahminlerdeki küçük düzeltmelere veri sağlıyor.`,
        `${learning.sample} matches inform small adjustments to upcoming forecasts.`);
      reviewChart.append(info);
    }
    if (selected.earlyAssessment?.evaluated > 0) {
      const a = selected.earlyAssessment, comparison = document.createElement('p');
      comparison.className = 'note';
      comparison.textContent = tr(
        `${a.evaluated} maçta olasılık hatası · önce ${a.baselineLogLoss} · düzeltmeyle ${a.adjustedLogLoss} · düşük değer daha iyi.`,
        `Probability error across ${a.evaluated} matches · before ${a.baselineLogLoss} · adjusted ${a.adjustedLogLoss} · lower is better.`);
      reviewChart.append(comparison);
    }
    for (const [key, label] of [['home',tr('Ev sahibi','Home win')], ['draw',tr('Beraberlik','Draw')], ['away',tr('Deplasman','Away win')]]) {
      const row = document.createElement('div'), title = document.createElement('strong'), bars = document.createElement('div');
      row.className = 'review-row'; title.textContent = label; bars.className = 'review-bars';
      for (const [kind, values, category] of barKinds) {
        const inner = document.createElement('div'), track = document.createElement('span'), fill = document.createElement('i'), count = document.createElement('b');
        inner.className = 'review-bar ' + kind; track.className = 'review-track'; count.textContent = values[key];
        inner.setAttribute('aria-label', label + ' · ' + category + ' ' + values[key]);
        fill.style.width = Math.min(100, 100 * values[key] / Math.max(1,total)) + '%';
        track.append(fill); inner.append(track,count); bars.append(inner);
      }
      row.append(title,bars); reviewChart.append(row);
    }
    if (selected.results?.length) {
      const details = document.createElement('details'), heading = document.createElement('summary'), list = document.createElement('ul');
      heading.textContent = tr('Maç bazında karşılaştırma','Match-by-match comparison');
      const formatted = score => score ? score.home + '–' + score.away : '—';
      for (const match of selected.results) {
        const line = document.createElement('li');
        line.textContent = match.home + ' – ' + match.away + ' · ' + tr('Tahmin ','Forecast ') + formatted(match.prediction)
          + ' · ' + tr('Sonuç ','Result ') + formatted(match.result?.score);
        list.append(line);
      }
      details.append(heading,list); reviewChart.append(details);
    }
  }
  async function loadReview() {
    const current = ++request;
    reviewRound.replaceChildren(); reviewRound.disabled = true; reviewChart.replaceChildren();
    reviewStatus.textContent = tr('Rapor yükleniyor…','Loading report…');
    try {
      const response = await fetch('api.php?action=forecast-review&competition=' + reviewComp.value, {cache:'no-store'});
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      if (request !== current) return;
      report = data;
      const rounds = Object.entries(data.rounds || {}).reverse();
      if (!rounds.length) { reviewStatus.textContent = tr('Henüz kapanmış tur raporu yok.','No completed round report yet.'); return; }
      reviewRound.add(new Option(tr('Tüm kapanan turlar','All completed rounds'), 'total'));
      for (const [key] of rounds) {
        const label = key.startsWith('week-') ? tr('Hafta ','Matchweek ') + key.slice(5) : key;
        reviewRound.add(new Option(label,key));
      }
      reviewRound.value = rounds[0][0]; reviewRound.disabled = false;
      drawReview();
    } catch {
      if (request === current) reviewStatus.textContent = tr('Rapor yüklenemedi.', 'Could not load the report.');
    }
  }
  review.addEventListener('toggle', () => { if (review.open) loadReview(); });
  reviewComp.onchange = loadReview;
  reviewRound.onchange = drawReview;
  draw();
  window.Next90PredictStudio = { get state() { return { all, picked, preds, video }; }, set clock(v) { clock = v; draw(); } };
})();
