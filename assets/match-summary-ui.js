/* V439: "Maç Özeti (11v11)". Lists the finished matches of every supported competition and opens the chosen one in the
   match studio (app.js) as a film built from its real record: shots, passes, goals, cards and the line-ups. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const M = window.SekmeMatch, studio = window.Sekme3D;
  if (!studio || !$('fixtures')) return;
  const en = () => studio.lang === 'en';
  const tr = (a, b) => (en() ? b : a);
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const wanted = new URLSearchParams(location.search);
  let rounds = [], supported = [], loading = false, failed = false, busy = false, chosen = null, notice = null;

  const TEXT = {
    lobbyKicker: ['NEXT90 SIM / MAÇ ÖZETİ', 'NEXT90 SIM / MATCH SUMMARY'],
    bulletinTitle: ['Oynanan maçlar', 'Played matches'],
    refreshBulletin: ['Maçları yenile', 'Refresh matches'],
    gateKicker: ['NEXT90 SIM / MAÇ ÖZETİ', 'NEXT90 SIM / MATCH SUMMARY'],
    gateTitle: ['Maçın özeti hazır.', 'The match summary is ready.'],
    gateText: ['Goller ve önemli pozisyonlar, 11’e 11 animasyonla.', 'The goals and the big moments, 11v11 and animated.'],
    start: ['Özeti başlat ▶', 'Play the summary ▶'],
    backMatches: ['← Maçlara dön', '← All matches'],
    exportTitle: ['Maç özetini videoya dönüştür.', 'Turn the summary into a video.'],
    exportDescription: ['Özet baştan sona, skor ve istatistikleriyle hazırlanır.', 'The whole summary is rendered with its score and stats.'],
    detailsLabel: ['Özet neye göre hazırlanıyor?', 'What is the summary based on?'],
    detailsText: ['Dakikalar, golcüler, şutların yeri, gollerdeki bilinen paslar, kadrolar, kartlar ve istatistikler maçın gerçek kaydından gelir. Kayıtta olmayan topsuz koşular ve ara paslar animasyonla tamamlanır.',
      'The minutes, scorers, shot positions, recorded passes before goals, line-ups, cards and stats come from the record of the real match. Runs off the ball and passes that are not on record are filled in by the animation.'],
    footerNote: ['Animasyonlu özet. Gerçek maç görüntüsü değildir.', 'Animated summary. Not real match footage.']
  };
  const NOTICE = {
    loading: ['Özet hazırlanıyor… Bu birkaç saniye sürebilir.', 'Building the summary… This can take a few seconds.'],
    ready: ['Hazır. Aşağıdaki “Özeti başlat” düğmesine bas.', 'Ready. Press “Play the summary” below.'],
    preparing: ['Bu maçın kaydı henüz tamamlanmadı. Birkaç dakika sonra tekrar dene.', 'The record of this match is not complete yet. Try again in a few minutes.'],
    unavailable: ['Bu maçta şutların yeri kayıtlı değil, bu yüzden 11v11 özeti hazırlanamıyor.', 'Shot positions were not recorded for this match, so there is no 11v11 summary.'],
    failed: ['Özet açılamadı. Bağlantını kontrol edip tekrar dene.', 'The summary could not be opened. Check your connection and try again.']
  };
  function texts() {
    for (const [id, pair] of Object.entries(TEXT)) if ($(id)) $(id).textContent = tr(...pair);
    $('lobbyTitle').innerHTML = tr('Oynanan maçı seç.<br><em>Özetini izle.</em>', 'Pick a played match.<br><em>Watch its story.</em>');
    $('lobbyText').innerHTML = tr('Goller, kaçanlar ve kartlar.<br>11’e 11 izle, videonu indir.', 'Goals, misses and cards.<br>Watch it 11v11, download the video.');
    const link = $('finishedStudioLink');
    if (link) { link.textContent = tr('Bitmiş Maçlar', 'Finished Matches'); link.href = 'bitmis-maclar.php' + (en() ? '?lang=en' : ''); }
    document.querySelector('header>a').href = 'index.html' + (en() ? '?lang=en' : '');
    document.title = 'next90sim · ' + tr('Maç Özeti (11v11)', 'Match Summary (11v11)');
  }
  function say(kind) {
    notice = kind;
    const box = $('selectionStatus');
    box.textContent = kind ? tr(...NOTICE[kind]) : '';
    box.classList.toggle('warn', ['preparing', 'unavailable', 'failed'].includes(kind));
    if (chosen && ['preparing', 'failed'].includes(kind)) {
      const again = el('button', tr('Tekrar dene', 'Try again'));
      again.id = 'retrySummary';
      again.type = 'button';
      again.onclick = () => open(chosen);
      box.append(again);
    }
  }

  const all = () => rounds.flatMap(round => round.matches.map(match => ({ ...match, competitionId: round.competition })));
  const hasShots = match => (match.story?.shots || []).length > 0;
  const name = id => M.competitionName({ competitionId: id }, studio.lang) || id;
  const asFixture = match => ({ id: match.id, competitionId: match.competitionId, kickoff: match.kickoff, home: { name: match.home }, away: { name: match.away } });

  /* sources spell clubs differently; the result's own team number finds the catalogue club, or at least its crest */
  const club = (match, side) => window.Next90ClubMatch?.resolve(window.SekmeCatalog, match[side], name(match.competitionId), match.fotmobTeamIds?.[side]);
  const crestUrl = (match, side) => { const id = String(match.fotmobTeamIds?.[side] ?? ''); return /^\d{1,8}$/.test(id) && id !== '0' ? 'logos.php?team=' + id : ''; };
  const entry = (match, side, found = club(match, side)) => ({ name: found?.name || match[side] });

  /* a cup tie that went on: the card shows the score the film ends on */
  const finalScore = match => {
    if (!match.story?.post?.extraTime || !match.story.goals?.length) return match.score;
    const total = [0, 1].map(side => match.story.goals.filter(goal => goal.side === side).length);
    return total.every((n, i) => n >= match.score[i]) ? total : match.score;
  };
  const ending = match => match.story?.post?.shootout?.length ? tr(' · Penaltılar', ' · Penalties') : match.story?.post?.extraTime ? tr(' · Uzatma', ' · Extra time') : '';

  function card(match) {
    const [home, away] = window.SekmeCatalog.pair(entry(match, 'home'), entry(match, 'away'));
    const button = el('button', null, 'fixture' + (chosen?.id === match.id ? ' selected' : ''));
    button.type = 'button';
    const head = el('span', null, 'fixture-meta'), mark = el('small', null, 'fixture-competition');
    const time = el('time', window.Next90StudioSharing.fixtureLabel(asFixture(match), studio.lang));
    time.dateTime = match.kickoff;
    const bare = window.SekmeBroadcast?.visualAssets(asFixture(match)).competitionIconLight, logo = bare || M.competitionLogo(asFixture(match), true);
    if (logo) { const img = el('img', null, bare ? 'bare' : null); img.src = logo; img.alt = ''; img.loading = 'lazy'; img.onerror = () => img.remove(); mark.append(img); }
    mark.append(el('span', name(match.competitionId)));
    head.append(time, mark);
    button.append(head);
    [home, away].forEach((team, i) => {
      const row = el('span', null, 'fixture-team'), src = window.SekmeCatalog.logo(team, true);
      const badge = src ? el('img') : el('i', team.short);
      if (src) { badge.src = src; badge.alt = ''; badge.loading = 'lazy'; badge.onerror = () => badge.remove(); }
      else window.Next90CrestLibrary?.list().then(items => {
        const item = window.Next90CrestLibrary.find(items, i ? match.away : match.home, name(match.competitionId), ''), src = item?.src || crestUrl(match, i ? 'away' : 'home');
        if (!src) return;
        const img = el('img');
        img.alt = '';
        img.onload = () => badge.replaceWith(img);
        img.src = src;
      });
      row.append(badge, el('strong', window.SekmeCatalog.localName?.(i ? match.away : match.home, studio.lang) || team.name), el('b', finalScore(match)[i], 'fixture-score'));
      button.append(row);
    });
    button.append(el('span', hasShots(match) ? tr('Özeti aç ▶', 'Open summary ▶') + ending(match) : tr('Pozisyon kaydı yok', 'No shot record'), 'fixture-cta'));
    button.disabled = busy || !hasShots(match);
    button.onclick = () => open(match);
    return button;
  }
  function render() {
    const filter = $('competitionFilter'), before = filter.value;
    const shown = supported.filter(id => rounds.some(round => round.competition === id && round.matches.length));
    filter.replaceChildren(new Option(tr('Tüm ligler ve kupalar', 'All leagues and cups'), 'all'), ...shown.map(id => new Option(name(id), id)));
    filter.value = shown.includes(before) ? before : 'all';
    const matches = all().filter(match => filter.value === 'all' ? hasShots(match) : match.competitionId === filter.value)
      .sort((a, b) => b.kickoff.localeCompare(a.kickoff)).slice(0, filter.value === 'all' ? 60 : 200);
    const list = $('fixtures');
    list.replaceChildren(...matches.map(card));
    if (!matches.length) list.append(el('p', loading ? tr('Maçlar yükleniyor…', 'Loading matches…') : failed ? tr('Maçlar alınamadı. “Maçları yenile” ile tekrar dene.', 'Matches could not be loaded. Try “Refresh matches”.')
      : tr('Bu ligde henüz oynanmış maç yok.', 'No played matches in this competition yet.'), 'fixture-empty'));
    $('dataStatus').textContent = loading ? tr('Maçlar yükleniyor…', 'Loading matches…')
      : rounds.length ? tr(all().length + ' maç · her ligin son haftası', all().length + ' matches · latest round of each competition') : '';
    $('refreshBulletin').disabled = loading;
  }
  async function load() {
    if (loading) return;
    loading = true;
    render();
    const read = async () => {
      const response = await fetch('api.php?action=finished-matches', { cache: 'no-store' });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const data = await response.json();
      rounds = data.rounds || [];
      supported = data.supported || [];
      failed = false;
      render();
    };
    try {
      await read();
      const picked = $('competitionFilter').value;
      await fetch('api.php?action=finished-refresh' + (picked !== 'all' ? '&competition=' + encodeURIComponent(picked) : ''), { method: 'POST', cache: 'no-store' }).catch(() => null);
      if (!busy) await read();
    } catch { failed = !rounds.length; }
    loading = false;
    render();
  }

  async function record(match) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await wait(2500);
      const response = await fetch('api.php?action=match-summary&competition=' + encodeURIComponent(match.competitionId) + '&id=' + encodeURIComponent(match.id), { cache: 'no-store' });
      const doc = await response.json().catch(() => null);
      if (doc?.lineups && !doc.error) return doc;
      if (['summary_unavailable', 'unknown_match'].includes(doc?.error)) throw Error('unavailable');
      if (!doc?.error || doc.error === 'temporarily_unavailable') { if (attempt === 2) throw Error('failed'); }
    }
    throw Error('preparing');
  }
  const bounded = (task, ms) => Promise.race([Promise.resolve().then(task).catch(() => null), wait(ms)]);
  async function open(match) {
    if (busy || studio.busy) return;
    busy = true;
    chosen = match;
    render();
    say('loading');
    $('selectionStatus').scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    try {
      const doc = await record(match);
      await Promise.all([bounded(() => window.SekmeFaces?.enrich(doc.lineups, doc.fixture), 6000), bounded(() => window.SekmePlayers?.appearance(doc.lineups), 6000)]);
      const teams = window.SekmeCatalog.pair(...['home', 'away'].map(side => ({ ...entry(match, side), ...(doc.fixture[side].espnId ? { espnId: doc.fixture[side].espnId } : {}) })))
        .map((team, i) => ({ ...team, crestUrl: crestUrl(match, i ? 'away' : 'home') }));
      await studio.loadFixture({ fixture: doc.fixture, lineups: doc.lineups, teams, seed: doc.seed, targetScore: doc.score, renderVenue: doc.fixture.neutral ? 'neutral' : 'home', summary: doc, __renderSnapshot: true }, 'summary', doc.score);
      $('bulletinPanel').hidden = true;
      $('matchLobby').hidden = true;
      texts();
      say('ready');
      $('screen').scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    } catch (error) {
      if (!NOTICE[error.message]) console.error('Match summary', error);
      $('studio').hidden = $('matchDetails').hidden = true;
      say(NOTICE[error.message] ? error.message : 'failed');
    } finally {
      busy = false;
      render();
    }
  }

  $('competitionFilter').onchange = () => { chosen = null; say(null); render(); };
  $('refreshBulletin').onclick = load;
  $('backMatches').addEventListener('click', () => { say(null); render(); });
  window.addEventListener('sekme-language', () => setTimeout(() => { texts(); render(); say(notice); }, 0));
  texts();
  load().then(() => {
    const match = all().find(m => m.competitionId === wanted.get('competition') && m.id === wanted.get('id'));
    if (wanted.get('competition') && [...$('competitionFilter').options].some(o => o.value === wanted.get('competition'))) { $('competitionFilter').value = wanted.get('competition'); render(); }
    if (match && hasShots(match)) open(match);
  });
  window.Next90SummaryUI = { open, load, get matches() { return all(); } };
})();
