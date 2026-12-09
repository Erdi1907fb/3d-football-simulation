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
    const [trHook, enHook, modeTag] = modeDescriptions[mode];
    const title = simulationTitle(matches.length === 1 ? participants.slice(0, 1) : participants, mode, format, competition, lang);
    const listed = participants.filter(group => !group.every(name => title.includes(name)));
    const fixturesOutsideTitle = [...new Set(listed.map(group => '• ' + group.join(group.length === 2 ? ' – ' : ' · ')))].join('\n');
    const simulation = analysis
      ? (en ? 'We took the pre-match numbers and played out one possible scenario on Next90Sim.' : 'Maç öncesi verilerden yola çıkıp olası bir senaryoyu Next90Sim’de oynattık.')
      : (en ? 'Played out in Next90Sim, our football simulation.' : 'Bu karşılaşmayı Next90Sim’de canlandırdık.');
    const hashtags = (en ? '#Football #Soccer #FootballSimulation #FootballShorts ' : '#Futbol #Football #FutbolSimülasyonu #FutbolShorts ') + modeTag;
    return { title, description: [en ? enHook : trHook, simulation, fixturesOutsideTitle, hashtags].filter(Boolean).join('\n\n') };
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
      ? (en ? 'What could the first goal change? We used the pre-match numbers to play out a possible 90 minutes on Next90Sim.' : 'İlk gol oyunu nasıl değiştirir? Maç önü verilerinden yola çıkıp olası bir 90 dakikayı Next90Sim’de oynattık.')
      : (en ? 'Which matchup looks closest? We looked at form and the pre-match numbers to see what stood out on Next90Sim.' : 'Hangi maç ortada görünüyor? Next90Sim’de son forma ve maç önü verilerine bakıp öne çıkan ihtimalleri derledik.');
    const question = en ? 'Which fixture are you most looking forward to?' : 'En çok hangi maçı bekliyorsun?';
    const eventTag = champions
      ? (en ? '#ChampionsLeague' : '#ŞampiyonlarLigi')
      : (en ? '#Matchday' : '#MaçGünü');
    const tags = (en ? '#Football #Soccer #FootballAnalysis #MatchPreview' : '#Football #Futbol #MaçAnalizi #FutbolAnalizi') + ' ' + eventTag;
    return {
      title: subject + preview + ' | ' + heading + ' ⚽',
      description: [intro, dateLabel, entries.map(m => '• ' + m.home + ' – ' + m.away).join('\n'), question, tags].filter(Boolean).join('\n\n')
    };
  }

  async function archivePredictions(kind, rows) {
    if (!rows.length) return true;
    const body = JSON.stringify({ kind, rows });
    for (const wait of [0, 1500]) {
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
      try {
        const response = await fetch('kupon-api.php?action=archive-predictions', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true
        });
        if (response.ok) return Number((await response.json()).accepted) > 0;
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

  return { socialCopy, simulationCopy, mountSimulation, archivePredictions, bind };
});
