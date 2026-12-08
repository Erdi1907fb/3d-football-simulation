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

  const brand = 'Next90Sim';
  const modeLabels = {
    eleven: ['11’e 11 maç', '11v11 Match'],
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
    footvolley: '⚽ 🎾', bowling: '⚽ 🎳', footbasket: '⚽ 🏀', foosball: '⚽',
    carball: '🏎️ ⚽', japon: '⚽', aylik: '⚽'
  };

  const modeDescriptions = {
    eleven: ['Maçın hücumlarını, kurtarışlarını ve dönüm noktalarını izle.', 'Watch the attacks, saves and turning points of the match.'],
    five: ['Küçük sahada hızlı paslaşmaları ve kaleye gelişleri izle.', 'Watch quick passing and chances on a small pitch.'],
    penalties: ['Sırayla penaltı noktasına gelen oyuncuları ve kalecilerin hamlelerini izle.', 'Watch the players step up and the keepers react from the spot.'],
    freekick: ['Barajın üzerinden veya yanından kaleyi arayan serbest vuruşları izle.', 'Watch free kicks bend over or around the wall.'],
    crossbar: ['Oyuncular şutlarını üst direğe isabet ettirmeye çalışıyor.', 'The players take aim at the crossbar.'],
    shootout: ['Hücumcular kaleciyle bire bir kalıyor. Vuruş anına ve kalecinin hamlesine bak.', 'The attackers go one-on-one with the keeper. Watch the finish and the keeper’s response.'],
    footvolley: ['Oyuncular topu filenin üzerinden geçirerek ralli kuruyor.', 'The players rally by sending the ball over the net.'],
    bowling: ['Oyuncular futbol topuyla labutları devirmeye çalışıyor.', 'The players try to knock down the pins with a football.'],
    footbasket: ['Oyuncular topu ayakla potaya göndermeye çalışıyor.', 'The players try to kick the ball into the hoop.'],
    foosball: ['Dev masada oyuncular çubuklar üzerinde hareket ediyor ve dönerken topa vuruyor.', 'In this Pinball match, players slide along the rods and spin to strike the ball.'],
    carball: ['Arabalar topa yetişmek, pası kesmek ve kaleye yönelmek için yarışıyor.', 'The cars race to reach the ball, cut out passes and attack the goal.'],
    japon: ['Birden fazla kalenin olduğu sahada takımlar aynı top için mücadele ediyor.', 'The teams chase one ball on a pitch with multiple goals.'],
    aylik: ['Oyuncular kafa ve vole vuruşlarıyla kaleyi hedefliyor.', 'The players aim for goal with headers and volleys.']
  };

  function simulationTitle(groups, mode, format, competition, lang) {
    const emoji = mode === 'footvolley' && lang === 'en' ? '⚽ 🏓' : modeEmoji[mode];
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

  function simulationCopy({ groups, mode, analysis, competition }, lang) {
    const en = lang === 'en';
    const format = modeLabels[mode]?.[en ? 1 : 0];
    const participants = groups.map(group => group.map(name => String(name || '').replace(/\s+/g, ' ').trim()).filter(Boolean))
      .filter(group => group.length >= 2);
    const matches = [...new Set(participants.map(group => group.join(group.length === 2 ? ' – ' : ' · ')))];
    if (!format || !matches.length) return { title: '', description: '' };
    const context = analysis
      ? (en ? 'Pre-match information informs this simulated scenario.' : 'Maç öncesi veriler simülasyon senaryosuna yön verir.')
      : '';
    const simulation = en
      ? 'Produced with ' + brand + '. The action and match events were digitally simulated.'
      : brand + ' ile hazırlandı. Sahadaki oyun ve pozisyonlar dijital ortamda canlandırıldı.';
    const hashtags = en
      ? '#Football #Soccer #FootballSimulation #Matchday #Next90Sim'
      : '#Football #Futbol #FutbolSimülasyonu #MaçGünü #Next90Sim';
    return {
      title: simulationTitle(matches.length === 1 ? participants.slice(0, 1) : participants, mode, format, competition, lang),
      description: [format + (competition ? ' · ' + competition : ''), matches.map(name => '• ' + name).join('\n'), modeDescriptions[mode][en ? 1 : 0], simulation, context, hashtags].filter(Boolean).join('\n\n')
    };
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
    const preview = champions && mode === 'predict' ? (en ? ' Preview' : ' Ön Bakış') : '';
    const heading = mode === 'predict'
      ? (en ? 'How Could the 90 Minutes Play Out?' : '90 Dakika Nasıl Geçebilir?')
      : (en ? 'Matchday Breakdown' : 'Maç Günü Analizi');
    const intro = mode === 'predict'
      ? (en ? 'Watch how the balance of play could shift over 90 minutes in a Next90Sim football simulation.' : 'Next90Sim simülasyonunda maçın dengesinin 90 dakika boyunca nasıl değişebileceğini izle.')
      : (en ? 'Next90Sim looks at the numbers behind the featured fixtures and explores how each match could unfold.' : 'Next90Sim, seçilen karşılaşmaların verilerini inceliyor ve her maçın nasıl gelişebileceğine bakıyor.');
    const question = en ? 'Which fixture are you most looking forward to?' : 'En çok hangi maçı bekliyorsun?';
    const eventTag = champions
      ? (en ? '#ChampionsLeague' : '#ŞampiyonlarLigi')
      : (en ? '#Matchday' : '#MaçGünü');
    const tags = (en ? '#Football #Soccer #FootballAnalysis #MatchPreview' : '#Football #Futbol #MaçAnalizi #FutbolAnalizi') + ' ' + eventTag;
    const simulation = en ? 'The match scenarios are digitally simulated.' : 'Maç senaryoları dijital ortamda canlandırıldı.';
    return {
      title: subject + preview + ' | ' + heading + ' ⚽',
      description: [intro, dateLabel, entries.map(m => '• ' + m.home + ' – ' + m.away).join('\n'), simulation, question, tags].filter(Boolean).join('\n\n')
    };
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
    panel.append(label, titleLabel, copyTitle, descriptionLabel, copyDescription, hints);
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
      const ctx = visible === false ? null : getContext();
      const lang = en ? 'en' : 'tr';
      const groups = ctx?.groups.map(group => group.map(name => name && (env.SekmeCatalog?.localName?.(name, lang) || name)));
      const post = ctx ? simulationCopy({ ...ctx, groups }, lang) : null;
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
    panel.addEventListener('toggle', update);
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
    const showCopy = (post, output = '') => {
      title.value = post.title;
      description.value = post.description;
      copyTitle.disabled = !post.title;
      copyDescription.disabled = !post.description;
      label.textContent = output;
      label.hidden = !output;
    };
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

    function save(event, result, name, url) {
      if (!ios && event.currentTarget.tagName === 'A') return;
      event.preventDefault();
      clearHelp();
      const source = result?.blob;
      const fallbackUrl = result?.downloadUrl || url;
      try {
        if (source && env.File && env.navigator.share) {
          const type = result.extension === 'webm' ? 'video/webm' : 'video/mp4';
          const file = source.name === name && source.type === type ? source : new env.File([source], name, { type });
          const data = { files: [file] };
          if (env.navigator.canShare?.(data)) {
            env.navigator.share(data).catch(error => {
              if (error.name !== 'AbortError') fallback(result?.downloadUrl || fallbackUrl);
            });
            return;
          }
        }
      } catch {
        // Some iOS installations expose Web Share without allowing this file.
      }
      fallback(fallbackUrl);
    }

    if (ios) doc.addEventListener('click', event => {
      const link = event.target.closest?.('#next90-ready-downloads a[href]');
      if (!link) return;
      event.preventDefault();
      fallback(link.href);
    });

    function appendBatch(anchor, name, post) {
      const row = doc.createElement('div');
      row.className = 'actions';
      const show = doc.createElement('button');
      show.textContent = tr('Başlık ve açıklama', 'Title and description');
      show.setAttribute('aria-label', show.textContent + ' · ' + name);
      show.onclick = () => {
        showCopy(post, name);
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

  return { socialCopy, simulationCopy, mountSimulation, bind };
});
