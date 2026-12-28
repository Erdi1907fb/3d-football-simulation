(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90StudioSharing = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function fixtures(matches) {
    const seen = new Set();
    const entries = [];
    for (const match of matches) {
      const home = String(match?.home || '').replace(/\s+/g, ' ').trim();
      const away = String(match?.away || '').replace(/\s+/g, ' ').trim();
      if (!home || !away) continue;
      const kickoff = Date.parse(match.kickoff);
      const key = [home, away, Number.isFinite(kickoff) ? kickoff : ''].join('|').toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({ home, away, kickoff, league: match.league });
    }
    return entries;
  }

  function fixtureLabel(fixture, lang, localZone) {
    if (!fixture) return '';
    const en = lang === 'en';
    const locale = en ? 'en-GB' : 'tr-TR';
    const dateOptions = { weekday: 'long', day: 'numeric', month: 'long' };
    const kickoff = new Date(fixture.kickoff || '');
    if (Number.isFinite(+kickoff)) {
      const timeZone = en ? localZone : 'Europe/Istanbul';
      const date = new Intl.DateTimeFormat(locale, { ...dateOptions, timeZone }).format(kickoff);
      const time = new Intl.DateTimeFormat(locale, {
        timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        ...(en ? { timeZoneName: 'short' } : {})
      }).format(kickoff);
      return date + ' · ' + time + (en ? '' : ' TSİ');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fixture.date || '')) return '';
    const date = new Date(fixture.date + 'T12:00:00Z');
    return Number.isFinite(+date)
      ? new Intl.DateTimeFormat(locale, { ...dateOptions, timeZone: 'UTC' }).format(date) + (en ? ' · Time TBC' : ' · Saat bekleniyor')
      : '';
  }

  function teamNotebook(doc, label, sides, lang) {
    if (!sides.some(({ book }) => book?.competitions?.some(group => group.kind !== 'friendly'))) return null;
    const en = lang === 'en';
    const panel = doc.createElement('details');
    panel.className = 'team-notebook';
    const title = doc.createElement('summary');
    title.textContent = label;
    panel.append(title);
    for (const { name, book } of sides) {
      const heading = doc.createElement('h4');
      heading.textContent = name;
      panel.append(heading);
      if (!book?.competitions?.length) {
        const missing = doc.createElement('p');
        missing.textContent = en ? 'No verified recent match history.' : 'Doğrulanmış yakın maç geçmişi bulunamadı.';
        panel.append(missing);
        continue;
      }
      const groups = book.competitions.slice().sort((a, b) => (b.key === book.target) - (a.key === book.target));
      for (const group of groups) {
        if (group.kind === 'friendly') continue;
        const section = doc.createElement('details');
        const summary = doc.createElement('summary');
        const form = group.form.last5.replace(/[WDL]/g, result => en ? result : { W: 'G', D: 'B', L: 'M' }[result]);
        const current = group.key === book.target ? (en ? ' · This competition' : ' · Bu turnuva') : '';
        summary.textContent = (group.name || (en ? 'Unclassified' : 'Turnuva bilgisi eksik')) + current + ' · ' +
          group.form.n + (en ? ' matches' : ' maç') + ' · ' + form;
        const averages = doc.createElement('p');
        averages.textContent = en
          ? 'Per match · ' + group.form.gf + ' scored · ' + group.form.ga + ' conceded'
          : 'Maç başına · ' + group.form.gf + ' atılan gol · ' + group.form.ga + ' yenilen gol';
        const list = doc.createElement('ul');
        for (const row of group.matches.slice(0, 12)) {
          const item = doc.createElement('li');
          const date = new Intl.DateTimeFormat(en ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short' }).format(row.t * 1000);
          item.textContent = date + ' · ' + row.opp + ' · ' + row.gf + '–' + row.ga + ' · ' +
            (row.home ? (en ? 'Home' : 'İç saha') : (en ? 'Away' : 'Deplasman'));
          if (row.source) {
            const source = doc.createElement('a');
            source.href = row.source;
            source.target = '_blank';
            source.rel = 'noopener noreferrer';
            source.textContent = en ? 'Source' : 'Kaynak';
            item.append(' · ', source);
          }
          list.append(item);
        }
        section.append(summary, averages, list);
        panel.append(section);
      }
    }
    return panel;
  }

  const brand = 'Next90Sim';
  const modeLabels = {
    eleven: ['11’e 11 maç', '11v11 Match'],
    summary: ['Animasyonlu Maç Özeti', 'Animated Match Summary'],
    five: ['5v5 maç', '5v5 Match'],
    penalties: ['Penaltılar', 'Penalties'],
    freekick: ['Serbest Vuruş', 'Free Kicks'],
    crossbar: ['Üst Direk Kapışması', 'Crossbar Challenge'],
    shootout: ['Karşı Karşıya', 'One-on-One with the Keeper'],
    footvolley: ['Ayak Tenisi', 'Foot Tennis'],
    bowling: ['Futbol Bowlingi', 'Football Bowling'],
    footbasket: ['Ayak Basketbolu', 'Foot Basketball'],
    foosball: ['Langırt', 'Pinball'],
    carball: ['Araba Futbolu', 'Car Football'],
    japon: ['Japon Kale', 'Multi-Goal Football'],
    aylik: ['Aylık', 'Headers and Volleys']
  };

  const modeEmoji = {
    penalties: '⚽', freekick: '⚽', crossbar: '⚽', shootout: '⚽',
    footvolley: '⚽ 🥎', bowling: '⚽ 🎳', footbasket: '⚽ 🏀', foosball: '⚽',
    carball: '🏎️ ⚽', japon: '⚽', aylik: '⚽'
  };

  const modeDescriptions = {
    eleven: ['İlk golü kim bulur, oyun nerede döner?', 'Who scores first, and where does the game turn?', '#MatchPreview'],
    five: ['Küçük sahada boşluk bir anlığına açılıyor. Kim daha çabuk davranacak?', 'Space opens up for a split second on a small pitch. Who gets there first?', '#5v5Football'],
    penalties: ['Top bir yanda, kaleci öbür yanda. Baskı arttıkça kim sakin kalacak?', 'The ball goes one way and the keeper has to pick a side. Who holds their nerve?', '#PenaltyShootout'],
    freekick: ['Barajın üstünden mi, yanından mı? Her vuruşta başka bir yol var.', 'Over the wall or around it? There’s a different route with every kick.', '#FreeKick'],
    crossbar: ['Bu kez ağlar değil, üst direk hedef. İlk sesi kim çıkaracak?', 'This time the bar is the target. Who’ll make it ring first?', '#CrossbarChallenge'],
    shootout: ['Kaleci açıyı kapatıyor, hücumcunun karar vermek için bir anı var. Sen olsan nasıl bitirirdin?', 'The keeper closes the angle and the striker has a split second. How would you finish it?', '#Goalkeeper'],
    footvolley: ['Top filenin üstünde kaldıkça tempo artıyor. Sence ralliyi hangi dokunuş bitirir?', 'The longer the ball stays up, the quicker it gets. What touch will end the rally?', '#FootTennis'],
    bowling: ['Bir vuruş, on labut. Hepsi devrilecek mi?', 'One kick, ten pins. Can they clear the lane?', '#FootballBowling'],
    footbasket: ['Bu kez şutun hedefi pota. Sence en zor vuruş hangisi?', 'The hoop is the target this time. Which shot looks toughest?', '#FootBasketball'],
    foosball: ['Bu dev masada tek bir seken top bütün pozisyonu değiştirebilir.', 'One rebound can change everything on this giant Pinball table.', '#Pinball'],
    carball: ['Top ortaya düşünce herkes gaza basıyor. İlk boşluğu kim bulacak?', 'When the ball drops, everyone hits the throttle. Who finds the first opening?', '#CarFootball'],
    japon: ['Bir top, birden fazla kale. Hücuma kalkarken arkayı kim kollayacak?', 'One ball, several goals. Who covers the back when everyone pushes forward?', '#SmallSidedFootball'],
    aylik: ['Top havadayken karar vermek gerek. Sence kafa mı, vole mi?', 'The ball’s still in the air. Would you head it or go for the volley?', '#HeadersAndVolleys']
  };

  function simulationTitle(groups, mode, format, competition, lang) {
    const emoji = modeEmoji[mode];
    const suffix = mode === 'eleven' ? ' 🏟️' : mode === 'five' ? ' 5v5 🏟️' : ' / ' + format + ' ' + emoji;
    if (groups.length !== 1) return (competition || brand) + suffix;
    const participants = groups[0];
    const matchup = participants.join(' - ');
    if (matchup.length + suffix.length <= 100) return matchup + suffix;
    let shorter = '';
    for (const name of participants) {
      const next = shorter ? shorter + ' - ' + name : name;
      if (next.length + suffix.length + 2 > 100) break;
      shorter = next;
    }
    return (shorter ? shorter + ' …' : brand) + suffix;
  }

  // V439: the 11v11 summary of a match that has been played. Same rules as the finished-match films: a short name,
  // plain words, five tags, and the score is never given away. It says that the film is drawn.
  function summaryCopy(group, competition, kickoff, en) {
    const [home, away] = group;
    const tag = name => String(name || '').normalize('NFC').replace(/^(UEFA|Trendyol)\s+/, '').replace(/\s+(FC|FK|SK|JK)$/i, '').replace(/[^\p{L}\p{N}]+/gu, '');
    const when = new Date(kickoff || '');
    const date = Number.isFinite(+when) ? new Intl.DateTimeFormat(en ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }).format(when) : '';
    const suffix = ' | ' + modeLabels.summary[en ? 1 : 0] + ' ⚽';
    const tags = [en ? 'Football' : 'Futbol', en ? 'MatchSummary' : 'MaçÖzeti', tag(competition) || (en ? 'Matchday' : 'MaçGünü'), tag(home), tag(away)];
    return {
      title: home + ' - ' + away + suffix,
      description: [
        '⚽ ' + home + ' – ' + away + '\n' + [competition, date].filter(Boolean).join(' · '),
        en ? '🎬 The goals and the big moments of the match, retold as an 11v11 animation. These are not real match pictures.'
          : '🎬 Maçın golleri ve önemli pozisyonları, 11’e 11 animasyonla. Gerçek maç görüntüsü değildir.',
        en ? 'Which moment stayed with you?' : 'Aklında en çok hangi pozisyon kaldı?',
        tags.map(name => '#' + name).join(' ')
      ].join('\n\n')
    };
  }

  function simulationCopy({ groups, mode, analysis, competition, kickoff }, lang) {
    const en = lang === 'en';
    if (mode === 'summary') {
      const [group] = groups.map(names => names.map(name => String(name || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
      return group?.length === 2 ? summaryCopy(group, competition, kickoff, en) : { title: '', description: '' };
    }
    const format = modeLabels[mode]?.[en ? 1 : 0];
    const participants = groups.map(group => group.map(name => String(name || '').replace(/\s+/g, ' ').trim()).filter(Boolean))
      .filter(group => group.length >= 2);
    const matches = [...new Set(participants.map(group => group.join(group.length === 2 ? ' – ' : ' · ')))];
    if (!format || !matches.length) return { title: '', description: '' };
    const [trHook, enHook, modeTag] = modeDescriptions[mode];
    const title = simulationTitle(matches.length === 1 ? participants.slice(0, 1) : participants, mode, format, competition, lang);
    const listed = participants.filter(group => !group.every(name => title.includes(name)));
    const fixturesOutsideTitle = [...new Set(listed.map(group => '• ' + group.join(group.length === 2 ? ' – ' : ' · ')))].join('\n');
    const upcoming = Date.parse(kickoff) > Date.now();
    const lead = upcoming ? (en ? '⚽ Kickoff is still to come. ' : '⚽ Maç henüz oynanmadı. ') : '';
    const simulation = analysis || upcoming
      ? (en ? '📊 We looked at the pre-match numbers and ran one possible scenario in Next90Sim.' : '📊 Maç önü verilerine bakıp olası bir senaryoyu Next90Sim’de canlandırdık.')
      : (en ? '🎮 We played this one out in Next90Sim. The action is simulated.' : '🎮 Bu karşılaşmayı Next90Sim’de canlandırdık. Pozisyonlar simülasyona ait.');
    const hashtags = (en ? '#Football #Soccer #FootballSimulation #FootballShorts ' : '#Futbol #Football #FutbolSimülasyonu #FutbolShorts ') + modeTag;
    return { title, description: [lead + simulation, en ? enHook : trHook, fixturesOutsideTitle, hashtags].filter(Boolean).join('\n\n') };
  }

  function matchdayCompetition(league, en) {
    const name = String(league?.name || league || '').trim();
    const names = [
      [/^(?:ucl|(?:UEFA )?(?:Champions League|Şampiyonlar Ligi))$/i, 'UEFA Şampiyonlar Ligi', 'UEFA Champions League'],
      [/^(?:uel|(?:UEFA )?(?:Europa League|Avrupa Ligi))$/i, 'UEFA Avrupa Ligi', 'UEFA Europa League'],
      [/^(?:uecl|(?:UEFA )?(?:Europa Conference League|Conference League|(?:Avrupa )?Konferans Ligi))$/i, 'UEFA Konferans Ligi', 'UEFA Conference League'],
      [/^(?:tr\.1|(?:(?:Türkiye|Trendyol) )?Süper Li[gğ]i?)$/i, 'Trendyol Süper Lig', 'Trendyol Süper Lig'],
      [/^(?:en\.1|(?:İngiltere )?Premier Li(?:g[i]?|eague))$/i, 'Premier Lig', 'Premier League'],
      [/^(?:es\.1|(?:İspanya )?La\s?Liga)$/i, 'La Liga', 'La Liga'],
      [/^(?:de\.1|(?:Almanya )?Bundesliga)$/i, 'Bundesliga', 'Bundesliga'],
      [/^(?:it\.1|(?:İtalya )?Serie A)$/i, 'Serie A', 'Serie A'],
      [/^(?:pt\.1|Portekiz Premier Lig|Liga Portugal|Primeira Liga)$/i, 'Liga Portugal','Liga Portugal'],
      [/^(?:fr\.1|(?:Fransa )?Ligue 1)$/i, 'Ligue 1', 'Ligue 1']
    ];
    const known = names.find(([pattern]) => pattern.test(name));
    if (known) return known[en ? 2 : 1];
    // Cups and the leagues that share their calendar (Greece, Saudi Arabia, Netherlands, Belgium) carry their own two names.
    const cups = typeof module === 'object' && module.exports ? require('./domestic-cups.json') : globalThis.Next90Cups || {};
    const key = value => value.toLocaleLowerCase('tr-TR');
    const cup = cups[name] || Object.values(cups).find(c => [c.tr, c.en, ...c.aliases].some(label => key(label) === key(name)));
    return cup ? cup[en ? 'en' : 'tr'] : name;
  }

  function socialCopy(matches, lang, mode, dateLabel = '') {
    const entries = fixtures(matches);
    if (!entries.length) return { title: '', description: '' };
    const en = lang === 'en';
    const champions = entries.every(({ league }) =>
      /champions league|şampiyonlar ligi|^ucl$/i.test(String(league?.name || league || '')) &&
      !/afc|concacaf|caf|women|kadın|asya/i.test(String(league?.name || league || '')));
    let subject = champions
      ? (en ? 'Champions League' : 'Şampiyonlar Ligi')
      : (en ? 'Football Matchday' : 'Futbol Gündemi');
    if (mode === 'coupon') {
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: 'numeric', day: 'numeric' });
      const today = day.format();
      const sameDay = entries.every(({ kickoff }) => Number.isFinite(kickoff) && day.format(kickoff) === today);
      subject = sameDay ? (en ? 'Today’s Football Matches' : 'Bugünün Futbol Maçları') : (en ? 'Football Matches' : 'Futbol Maçları');
    }
    const single = mode === 'predict-single' && entries.length === 1;
    const mixed = mode === 'predict-mixed';
    const predict = mode === 'predict' || single || mixed;
    const competition = [...new Set(entries.map(row => matchdayCompetition(row.league, en)).filter(Boolean))].join(' / ');
    const matchday = en ? 'Match Day' : 'Maç Günü';
    const multiTitle = [competition, matchday].filter(Boolean).join(' | ') + ' ⚽';
    const preview = champions && predict ? (en ? ' Preview' : ' Ön Bakış') : '';
    const heading = predict
      ? (en ? 'How Could the 90 Minutes Play Out?' : '90 Dakika Nasıl Geçebilir?')
      : (en ? 'Matchday Breakdown' : 'Maç Günü Analizi');
    const upcoming = entries.every(({ kickoff }) => kickoff > Date.now());
    const lead = single ? '⚽ ' + entries[0].home + ' – ' + entries[0].away + '\n'
      : upcoming && !predict ? (en ? '⚽ Kickoff is still to come. ' : '⚽ Maçlar henüz oynanmadı. ') : '';
    // V436: a prediction film is described as what it is, an animated simulation, and not in the words of a tipster.
    const intro = predict
      ? (en ? '🎮 We played ' + (entries.length === 1 ? 'this match' : 'these matches') + ' out in Next90Sim, our animated football simulation. ' + (entries.length === 1 ? 'The score is simulated, not a real result.' : 'The scores are simulated, not real results.')
        : '🎮 Animasyonlu futbol simülasyonumuz Next90Sim’de ' + (entries.length === 1 ? 'bu maçı canlandırdık. Skor simülasyona ait, gerçek sonuç değil.' : 'bu maçları canlandırdık. Skorlar simülasyona ait, gerçek sonuç değil.'))
      : (en ? '📊 We looked at recent form and pre-match stats to see what stands out in each matchup on Next90Sim.' : '📊 Son formu ve maç önü istatistiklerini karşılaştırıp her eşleşmede nelerin öne çıktığına Next90Sim’de baktık.');
    const question = predict ? (en ? 'Which team are you supporting?' : 'Sen hangi takımı tutuyorsun?')
      : en ? 'Which fixture are you most looking forward to?' : 'En çok hangi maçı bekliyorsun?';
    const eventTag = champions
      ? (en ? '#ChampionsLeague' : '#ŞampiyonlarLigi')
      : (en ? '#Matchday' : '#MaçGünü');
    const leagueTag = '#' + competition.replace(/^(?:UEFA|Trendyol)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, '');
    const tags = predict
      ? (en ? '#Football #Soccer ' : '#Football #Futbol ') + (champions || mixed || leagueTag.length < 3 || competition.includes(' / ') ? eventTag : leagueTag) + (en ? ' #FootballSimulation #Next90Sim' : ' #FutbolSimülasyonu #Next90Sim')
      : (en ? '#Football #Soccer #FootballAnalysis #MatchPreview' : '#Football #Futbol #MaçAnalizi #FutbolAnalizi') + ' ' + eventTag;
    if (mixed) {
      const groups = new Map();
      for (const m of entries) {
        const key = matchdayCompetition(m.league, en);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(m.home + ' – ' + m.away);
      }
      const list = [...groups].map(([name, matches]) => [name, ...matches].join('\n')).join('\n\n');
      return { title: matchday + ' ⚽', description: [matchday + ' ⚽', dateLabel, list, lead + intro, question, tags].filter(Boolean).join('\n\n') };
    }
    return {
      title: single ? simulationTitle([[entries[0].home, entries[0].away]], 'eleven', '', '', lang) : predict ? multiTitle : subject + preview + ' | ' + heading + ' ⚽',
      description: [predict && !single && multiTitle, lead + intro, dateLabel, !single && entries.map(m => (predict ? '' : '• ') + m.home + ' – ' + m.away).join('\n'), question, tags].filter(Boolean).join('\n\n')
    };
  }

  async function archivePredictions(kind, rows) {
    if (!rows.length) return true;
    const body = JSON.stringify({ kind, rows });
    for (const wait of [0, 1500]) {
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
      try {
        const response = await fetch('kupon-api.php?action=archive-predictions', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true,
          signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
        });
        if (response.ok) {
          const result = await response.json(), count = Number(result.accepted);
          if (result.differentExport && count === rows.length) return 'existing-export';
          if (kind !== '90-minute' || count === rows.length) return count > 0;
          continue;
        }
        if (response.status < 500 && response.status !== 429) return false;
      } catch {}
    }
    return false;
  }

  async function copyField(env, field) {
    try {
      await env.navigator.clipboard.writeText(field.value);
      return true;
    } catch {
      field.focus();
      field.select();
      field.setSelectionRange?.(0, field.value.length);
      try { return !!env.document.execCommand?.('copy'); } catch { return false; }
    }
  }

  function publicationLanguage(doc) {
    const label = doc.createElement('label');
    label.className = 'publication-language';
    const text = doc.createElement('span');
    const select = doc.createElement('select');
    for (const [value, name] of [['tr', 'Türkçe'], ['en', 'English']]) {
      const option = doc.createElement('option');
      option.value = value;
      option.textContent = name;
      select.append(option);
    }
    label.append(text, select);
    return {
      label, select,
      updateLabel: en => { text.textContent = en ? 'Post language' : 'Paylaşım dili'; }
    };
  }

  function mountSimulation(anchor, getContext, env = globalThis) {
    const doc = env.document;
    const panel = doc.createElement('details');
    panel.className = 'simulation-post';
    panel.open = true;
    panel.hidden = true;
    const label = doc.createElement('summary');
    const title = doc.createElement('input');
    const description = doc.createElement('textarea');
    title.readOnly = description.readOnly = true;
    title.type = 'text';
    description.rows = 7;
    const copyTitle = doc.createElement('button');
    const copyDescription = doc.createElement('button');
    copyTitle.type = copyDescription.type = 'button';
    const hints = doc.createElement('p');
    hints.setAttribute('role', 'status');
    const titleLabel = doc.createElement('label'), descriptionLabel = doc.createElement('label');
    const titleText = doc.createElement('span'), descriptionText = doc.createElement('span');
    titleLabel.append(titleText, title);
    descriptionLabel.append(descriptionText, description);
    const language = publicationLanguage(doc);
    let chosenLanguage;
    let lastVisible = true;
    panel.append(label, language.label, titleLabel, copyTitle, descriptionLabel, copyDescription, hints);
    const delivery = anchor.closest('.delivery, .stage-column');
    if (delivery) delivery.append(panel);
    else anchor.after(panel);

    const isEnglish = () => doc.documentElement.lang === 'en';
    async function copy(field) {
      update();
      if (panel.hidden) return;
      const ok = await copyField(env, field);
      hints.textContent = ok ? (isEnglish() ? 'Copied.' : 'Kopyalandı.')
        : (isEnglish() ? 'Text selected. Use Copy.' : 'Metin seçildi. Kopyala’yı kullan.');
    }
    copyTitle.onclick = () => copy(title);
    copyDescription.onclick = () => copy(description);

    function update(visible = true) {
      const en = isEnglish();
      if (typeof visible === 'boolean') lastVisible = visible;
      const ctx = lastVisible ? getContext() : null;
      const lang = chosenLanguage || (en ? 'en' : 'tr');
      language.updateLabel(en);
      language.select.value = lang;
      const groups = ctx?.groups.map(group => group.map(name => name && (env.SekmeCatalog?.localName?.(name, lang) || name)));
      const competition = Array.isArray(ctx?.competition) ? ctx.competition[lang === 'en' ? 1 : 0] : ctx?.competition;
      const params = new URLSearchParams(env.location?.search || '');
      const kickoff = ctx?.kickoff || (params.get('extras') === '1' ? params.get('kickoff') : null);
      const post = ctx ? simulationCopy({ ...ctx, groups, competition, kickoff }, lang) : null;
      panel.hidden = !post?.title;
      title.value = post?.title || '';
      description.value = post?.description || '';
      label.textContent = en ? 'Video title and description' : 'Video başlığı ve açıklaması';
      titleText.textContent = en ? 'Post title' : 'Paylaşım başlığı';
      descriptionText.textContent = en ? 'Video description' : 'Video açıklaması';
      copyTitle.textContent = en ? 'Copy title' : 'Başlığı kopyala';
      copyDescription.textContent = en ? 'Copy description' : 'Açıklamayı kopyala';
      hints.textContent = '';
    }
    language.select.addEventListener('change', () => {
      chosenLanguage = language.select.value;
      update(lastVisible);
    });
    panel.addEventListener('toggle', () => update(lastVisible));
    update();
    return update;
  }

  function bind(env, { prefix, matchPicker, batch, status, tr }) {
    const doc = env.document;
    const bySuffix = suffix => doc.getElementById(prefix + suffix);
    const title = bySuffix('PostTitle'), description = bySuffix('Caption');
    const copyTitle = bySuffix('CopyTitle'), copyDescription = bySuffix('Copy');
    const panel = bySuffix('SaveHelp'), message = bySuffix('SaveMessage');
    const linkField = bySuffix('SaveLink'), linkButton = bySuffix('CopyLink');
    const preview = bySuffix('Video'), closePreview = bySuffix('ClosePreview');
    const label = bySuffix('PostOutput');
    const ios = !!env.Next90VideoDelivery?.ios(env);
    const language = publicationLanguage(doc);
    (title.closest('label') || title).before(language.label);
    let selectedLanguage;
    let currentCopy;
    const showCopy = (makeCopy, output = '', defaultLanguage) => {
      currentCopy = { makeCopy, output, defaultLanguage };
      const lang = selectedLanguage || defaultLanguage || (doc.documentElement.lang === 'en' ? 'en' : 'tr');
      language.updateLabel(doc.documentElement.lang === 'en');
      language.select.value = lang;
      const post = makeCopy(lang);
      title.value = post.title;
      description.value = post.description;
      copyTitle.disabled = !post.title;
      copyDescription.disabled = !post.description;
      label.textContent = output;
      label.hidden = !output;
    };
    language.select.addEventListener('change', () => {
      selectedLanguage = language.select.value;
      if (currentCopy) showCopy(currentCopy.makeCopy, currentCopy.output, currentCopy.defaultLanguage);
    });
    const copy = async (field, success) => {
      const copied = await copyField(env, field);
      status(copied ? success : tr('Metin seçildi. Kopyala’yı kullanabilirsin.', 'Text selected. Use Copy to copy it.'));
    };
    copyTitle.onclick = () => copy(title, tr('Başlık kopyalandı.', 'Title copied.'));
    copyDescription.onclick = () => copy(description, tr('Açıklama kopyalandı.', 'Description copied.'));
    linkButton.onclick = async () => {
      message.textContent = await copyField(env, linkField)
        ? tr('Bağlantı kopyalandı. Safari’ye yapıştırıp videoyu indir.', 'Link copied. Paste it into Safari to download the video.')
        : tr('Bağlantıyı kopyala ve Safari’ye yapıştır.', 'Copy the link and paste it into Safari.');
    };

    function clearHelp() {
      panel.hidden = true;
      linkField.value = '';
      linkField.hidden = linkButton.hidden = true;
    }

    bySuffix('CloseSaveHelp').onclick = clearHelp;
    closePreview.onclick = () => {
      preview.pause();
      preview.hidden = closePreview.hidden = true;
      clearHelp();
      matchPicker.focus();
      matchPicker.scrollIntoView({ block: 'center' });
    };

    function fallback(url) {
      const local = url ? new URL(url, env.location.href) : null;
      const usable = local && local.origin === env.location.origin && /^https?:$/.test(local.protocol);
      linkField.value = usable ? local.href : '';
      linkField.hidden = linkButton.hidden = !usable;
      message.textContent = usable
        ? tr('Dosya paylaşımı bu oturumda açılamadı. Bağlantıyı Safari’de kullanabilirsin.', 'File sharing was unavailable in this session. Use the link in Safari.')
        : tr('Dosya paylaşımı açılamadı. Görünüyorsa hazır indirme bağlantısını oluşturup tekrar dene.', 'File sharing was unavailable. If offered, prepare a download link and try again.');
      panel.hidden = false;
      panel.scrollIntoView({ block: 'nearest' });
    }

    const shareFailed = new WeakMap();
    function save(event, result, name, url) {
      if (!ios && event.currentTarget.tagName === 'A') return;
      clearHelp();
      const source = result?.blob;
      const fallbackUrl = result?.downloadUrl || url;
      const target = event.currentTarget;
      if (shareFailed.get(target) === result && target.tagName === 'A') return;
      try {
        if (source && env.File && env.navigator.share) {
          const type = result.extension === 'webm' ? 'video/webm' : 'video/mp4';
          const file = source.name === name && source.type === type ? source : new env.File([source], name, { type });
          const data = { files: [file] };
          if (env.navigator.canShare?.(data)) {
            const share = env.navigator.share(data);
            event.preventDefault();
            share.catch(error => {
              if (error.name !== 'AbortError') {
                shareFailed.set(target,result);
                if (target.tagName === 'A') status(tr('Dosya paylaşımı açılamadı. İndirmek için Kaydet’e tekrar dokun.', 'File sharing could not open. Tap Save again to download.'));
                else fallback(fallbackUrl);
              }
            });
            return;
          }
        }
      } catch {
        // Some iOS installations expose Web Share without allowing this file.
      }
      if (target.tagName !== 'A') {
        event.preventDefault();
        fallback(fallbackUrl);
      }
    }

    function appendBatch(anchor, name, makeCopy, defaultLanguage) {
      const row = doc.createElement('div');
      row.className = 'actions';
      const show = doc.createElement('button');
      show.textContent = tr('Başlık ve açıklama', 'Title and description');
      show.setAttribute('aria-label', show.textContent + ' · ' + name);
      show.onclick = () => {
        showCopy(makeCopy, name, defaultLanguage);
        title.focus();
      };
      row.append(anchor, show);
      batch.append(row);
    }

    function showPreview(url) {
      preview.src = url;
      preview.hidden = closePreview.hidden = false;
    }

    function hidePreview() {
      preview.pause();
      preview.removeAttribute('src');
      preview.hidden = closePreview.hidden = true;
      clearHelp();
    }

    return { showCopy, save, appendBatch, showPreview, hidePreview };
  }

  return { socialCopy, simulationCopy, fixtureLabel, teamNotebook, mountSimulation, archivePredictions, bind };
});
