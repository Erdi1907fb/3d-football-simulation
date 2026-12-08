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
      entries.push({ home, away, league: match.league });
    }
    return entries;
  }

  function socialCopy(matches, lang, mode, dateLabel = '') {
    const entries = fixtures(matches);
    if (!entries.length) return { title: '', description: '' };
    const en = lang === 'en';
    const champions = entries.every(({ league }) =>
      /champions league|şampiyonlar ligi|^ucl$/i.test(String(league?.name || league || '')) &&
      !/afc|concacaf|caf|women|kadın|asya/i.test(String(league?.name || league || '')));
    const subject = champions
      ? (en ? 'Champions League' : 'Şampiyonlar Ligi')
      : (en ? 'Football Matchday' : 'Futbol Gündemi');
    const heading = mode === 'predict'
      ? (en ? 'How Could the 90 Minutes Play Out?' : '90 Dakika Nasıl Geçebilir?')
      : (en ? 'Matchday Analysis' : 'Maç Analizi');
    const intro = mode === 'predict'
      ? (en ? 'See how these fixtures could unfold in a 90-minute football simulation.' : 'Bu karşılaşmaların nasıl gelişebileceğini 90 dakikalık futbol simülasyonunda izle.')
      : (en ? 'A pre-match look at what the numbers suggest for these fixtures.' : 'Verilerin bu karşılaşmalar hakkında ne söylediğine maç öncesi birlikte bakalım.');
    const question = en ? 'Which fixture are you most looking forward to?' : 'En çok hangi maçı bekliyorsun?';
    const eventTag = champions
      ? (en ? '#ChampionsLeague' : '#ŞampiyonlarLigi')
      : (en ? '#Matchday' : '#MaçGünü');
    const tags = (en ? '#Football #Soccer #FootballAnalysis #MatchPreview' : '#Football #Futbol #MaçAnalizi #FutbolAnalizi') + ' ' + eventTag;
    return {
      title: subject + ' | ' + heading + ' ⚽',
      description: [intro, dateLabel, entries.map(m => '• ' + m.home + ' – ' + m.away).join('\n'), question, tags].filter(Boolean).join('\n\n')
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

  return { socialCopy, bind };
});
