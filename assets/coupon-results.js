/* V323 Kupon Sonucu — "what we said, what happened".
 * 1) pack(): the coupons of a video as a small file the user keeps (next90-kupon-*.json): every pick with its iddaa
 *    event id, market type (st), line, outcome, odds and the labels shown in the video.
 * 2) settle(): grades one pick against iddaa's own results feed (full-time and half-time goals, corners, cards).
 *    Markets the feed cannot decide (player goals and shots, first goal, offsides, throw-ins...) come back 'manual':
 *    the page asks the user to mark them.
 * Pure functions, no DOM; used by kupon.html (download) and kupon-sonuc.html (check + video). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Next90CouponResults = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const FORMAT = 'next90-coupon';
  const VERSION = 2;

  /* Coupons -> file object. C is Next90Coupons (labels in both languages are stored so the file reads on its own). */
  function pack(coupons, C, extra) {
    const list = (coupons || []).filter(Boolean).map((c, i) => ({
      title: { tr: C && C.title ? C.title(c, 'tr') : (c.name || 'Kupon ' + (i + 1)), en: C && C.title ? C.title(c, 'en') : (c.name || 'Coupon ' + (i + 1)) },
      tier: c.tier || null, custom: !!c.custom, mix: !!c.mix, source: c.source, name: c.name, totalOdds: c.totalOdds, hitChance: c.hitChance ?? null,
      legs: c.legs.map(l => ({
        match: { id: l.match.id, homeId: l.match.homeId, awayId: l.match.awayId, home: l.match.home, away: l.match.away, kickoff: l.match.kickoff, league: l.match.league ? { id: l.match.league.id, name: l.match.league.name, nameEn: l.match.league.nameEn } : null },
        pick: { st: l.selection.st ?? null, marketKey: l.selection.market, key: l.selection.key, line: l.selection.line == null ? null : l.selection.line, outcome: l.selection.outcome, odds: l.selection.odds,
          market: l.selection.marketName || null, p: l.selection.p ?? null,
          reason: C && !c.custom && l.selection.p != null ? { tr: C.reason(l.selection, l.match, 'tr'), en: C.reason(l.selection, l.match, 'en') } : null,
          label: { tr: C ? C.label(l.selection, l.match, 'tr') : l.selection.outcome, en: C ? C.label(l.selection, l.match, 'en') : l.selection.outcome } },
      })),
    }));
    return Object.assign({ format: FORMAT, version: VERSION, created: new Date().toISOString(), coupons: list }, extra || {});
  }

  /* File text -> validated object (throws a readable error). Only the fields above are kept. */
  function unpack(text) {
    let d;
    try { d = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { throw new Error('bad-json'); }
    if (!d || d.format !== FORMAT || !Array.isArray(d.coupons) || !d.coupons.length || d.coupons.length > 6) throw new Error('bad-format');
    const str = (v, n) => String(v == null ? '' : v).slice(0, n);
    const number = (v, min, max = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
    const localized = (v, n) => ({ tr: str(v?.tr, n), en: str(v?.en, n) });
    const coupons = d.coupons.map(c => {
      if (!Array.isArray(c?.legs) || !c.legs.length || c.legs.length > 40) throw new Error('bad-format');
      return {
        title: { tr: str(c.title && c.title.tr, 60), en: str(c.title && c.title.en, 60) }, tier: c.tier ? str(c.tier, 12) : null, custom: !!c.custom, mix: !!c.mix,
        source: c.source === 'bsd' ? 'bsd' : 'iddaa', name: str(c.name, 60), totalOdds: number(Number(c.totalOdds), 1) ?? 1, hitChance: number(c.hitChance, 0, 1),
        legs: c.legs.map(l => {
          const m = l?.match || {}, p = l?.pick || {};
          const id = Number(m.id);
          const st = p.st == null && p.marketKey && p.marketKey !== 'iddaa' ? null : Number(p.st ?? 0);
          if (!Number.isSafeInteger(id) || id < 1 || (st !== null && (!Number.isSafeInteger(st) || st < 0)) || !m.home || !m.away || !localDay(m.kickoff) || !p.outcome || number(Number(p.odds), 1) === null) throw new Error('bad-format');
          return {
            match: { id, homeId: number(Number(m.homeId), 1), awayId: number(Number(m.awayId), 1), home: str(m.home, 60), away: str(m.away, 60), kickoff: str(m.kickoff, 30), league: m.league ? { id: m.league.id, name: str(m.league.name, 120), nameEn: str(m.league.nameEn, 120) } : null },
            pick: { st, marketKey: str(p.marketKey, 40), key: str(p.key, 250), line: p.line == null || p.line === '' ? null : number(Number(p.line), -Infinity), outcome: str(p.outcome, 80), odds: Number(p.odds) || 1, market: p.market ? str(p.market, 80) : null,
              p: number(p.p, 0, 1), label: localized(p.label, 250), reason: p.reason ? localized(p.reason, 700) : null },
          };
        }),
      };
    });
    return { format: FORMAT, version: Number(d.version) || 1, created: str(d.created, 40), lang: d.lang === 'en' || d.lang === 'tr' ? d.lang : null, video: videoOptions(d.video), coupons };
  }

  function videoOptions(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    for (const key of ['legChance', 'couponChance', 'audio']) if (typeof raw[key] === 'boolean') out[key] = raw[key];
    if (['short', 'normal', 'long'].includes(raw.pace)) out.pace = raw.pace;
    if (['1080', '1440'].includes(raw.quality)) out.quality = raw.quality;
    if (typeof raw.speed === 'number' && raw.speed >= 1 && raw.speed <= 3) out.speed = raw.speed;
    return out;
  }

  function restore(c, i) {
    return {
      tier: c.tier || 'c' + (i + 1), index: i + 1, custom: c.custom, mix: c.mix, source: c.source, name: c.name,
      titles: c.title, totalOdds: c.totalOdds, hitChance: c.hitChance,
      legs: c.legs.map(({ match, pick: p }) => ({
        match, selection: { market: p.marketKey || 'iddaa', st: p.st, line: p.line, outcome: p.outcome,
          odds: p.odds, p: p.p, marketName: p.market, labels: p.label, reasons: p.reason || {},
          key: p.key || [match.id, p.st, p.line ?? '', p.outcome].join('|') },
      })),
    };
  }

  /* Istanbul calendar day of a kick-off (the results feed is grouped by it). */
  function localDay(iso) { const t = Date.parse(iso); return isFinite(t) ? new Date(t + 3 * 3600000).toISOString().slice(0, 10) : null; }
  function days(file) {
    const s = new Set();
    for (const c of file.coupons) for (const l of c.legs) { const d = localDay(l.match.kickoff); if (d) s.add(d); }
    return [...s].sort();
  }

  /* ---- grading ---------------------------------------------------------------------------------------------- */
  const FINISHED = 6;
  /* Feed event -> plain numbers. null fields = the feed has no such figure for this match. */
  function facts(ev) {
    if (!ev || !ev.home || !ev.away) return null;
    const n = v => (v == null || !isFinite(v) ? null : Number(v));
    const ft = [n(ev.home.g), n(ev.away.g)], ht = [n(ev.home.ht), n(ev.away.ht)];
    const co = [n(ev.home.co), n(ev.away.co)], hco = [n(ev.home.hco), n(ev.away.hco)];
    const yc = [n(ev.home.yc), n(ev.away.yc)], rc = [n(ev.home.rc), n(ev.away.rc)];
    return { finished: ev.s === FINISHED || ev.phase === 2, cancelled: ev.phase === 3 && ev.s !== FINISHED && ev.s > 60, live: ev.s > 0 && ev.s !== FINISHED && !(ev.phase === 3 && ev.s > 60),
      minute: ev.min || 0, ft, ht, sh: ft[0] != null && ht[0] != null ? [ft[0] - ht[0], ft[1] - ht[1]] : [null, null], co, hco, yc, rc };
  }
  const has = a => a && a[0] != null && a[1] != null;
  const res = (h, a) => (h > a ? '1' : h < a ? '2' : '0');
  const DC = { '1 ve 0': ['1', '0'], '0 ve 2': ['0', '2'], '1 ve 2': ['1', '2'] };
  const over = (x, v, l) => (x === 'Üst' ? v > l : x === 'Alt' ? v < l : null);
  const yes = x => (x === 'Var' || x === 'Evet' ? true : x === 'Yok' || x === 'Hayır' ? false : null);
  const W = v => (v == null ? null : v ? 'won' : 'lost');

  /* Grades a pick. Returns { status: 'won'|'lost'|'pending'|'live'|'manual'|'void'|'missing', actual: {tr,en}, value }. */
  function settle(pick, match, ev) {
    const f = facts(ev);
    if (!f) return ev ? { status: 'pending', actual: { tr: 'Henüz oynanmadı', en: 'Not played yet' } } : { status: 'missing', actual: { tr: 'Sonuç bulunamadı', en: 'No result found' } };
    if (f.cancelled) return { status: 'void', actual: { tr: 'Maç oynanmadı / ertelendi', en: 'Not played / postponed' } };
    if (!f.finished) {
      const sc = has(f.ft) ? f.ft[0] + '-' + f.ft[1] : '';
      return f.live ? { status: 'live', actual: { tr: 'Oynanıyor ' + sc + (f.minute ? " · " + f.minute + "'" : ''), en: 'Live ' + sc + (f.minute ? " · " + f.minute + "'" : '') } }
        : { status: 'pending', actual: { tr: 'Henüz oynanmadı', en: 'Not played yet' } };
    }
    const g = grade(pick, f);
    const score = f.ft[0] + '-' + f.ft[1];
    if (!g) return { status: 'manual', actual: { tr: 'Maç ' + score + ' bitti · bu pazarı sen işaretle', en: 'Full time ' + score + ' · mark this market yourself' }, score };
    return { status: g.won == null ? 'manual' : g.won ? 'won' : 'lost', actual: g.text, score };
  }

  /* Pure market logic on the final facts; null = this market cannot be decided from the feed. */
  function grade(p, f) {
    const o = p.outcome, l = p.line, st = p.st;
    const [h, a] = f.ft, [hh, ha] = f.ht, [sh, sa] = f.sh;
    const T = (tr, en) => ({ tr, en });
    const sc = T('Maç ' + h + '-' + a + ' bitti', 'Full time ' + h + '-' + a);
    const htT = T('İY ' + hh + '-' + ha, 'HT ' + hh + '-' + ha);
    const goals = n => T(n + ' gol (' + h + '-' + a + ')', n + ' goals (' + h + '-' + a + ')');
    const corners = (n, half) => T((half ? 'İY ' : '') + n + ' korner', n + (half ? ' first-half' : '') + ' corners');
    switch (st) {
      case 1: return { won: res(h, a) === o, text: sc };
      case 92: return DC[o] ? { won: DC[o].includes(res(h, a)), text: sc } : null;
      case 100: { if (l == null) return null; const hcp = l; return { won: res(h + hcp, a) === o, text: sc }; }
      case 11: {
        if (o === '0') return { won: h === a, text: sc };
        const m = /^(Ev|Dep)\s+(\d)(\+?)$/.exec(o); if (!m) return null;
        const d = m[1] === 'Ev' ? h - a : a - h, k = +m[2];
        return { won: m[3] ? d >= k : d === k, text: sc };
      }
      case 101: return l == null ? null : { won: over(o, h + a, l), text: goals(h + a) };
      case 603: return l == null ? null : { won: over(o, h, l), text: T(h + ' gol (ev sahibi)', h + ' home goals') };
      case 604: return l == null ? null : { won: over(o, a, l), text: T(a + ' gol (deplasman)', a + ' away goals') };
      case 4: { const m = /^(\d+)(?:-(\d+)|\+)/.exec(o); if (!m) return null; const t = h + a, lo = +m[1], hi = m[2] != null ? +m[2] : 99; return { won: t >= lo && t <= hi, text: goals(t) }; }
      case 89: return yes(o) == null ? null : { won: (h > 0 && a > 0) === yes(o), text: sc };
      case 698: { const [r, k] = o.split(' ve '); if (yes(k) == null) return null; return { won: res(h, a) === r && (h > 0 && a > 0) === yes(k), text: sc }; }
      case 700: { const [x, k] = o.split(' ve '); if (l == null || yes(k) == null) return null; return { won: over(x, h + a, l) && (h > 0 && a > 0) === yes(k), text: goals(h + a) }; }
      case 7: { const [r, x] = o.split(' ve '); if (l == null || !x) return null; return { won: res(h, a) === r && over(x, h + a, l), text: goals(h + a) }; }
      case 86: { const m = /^(\d+):(\d+)$/.exec(o); return m ? { won: h === +m[1] && a === +m[2], text: sc } : null; }
      case 87: if (o === 'Gol Olmaz') return { won: h + a === 0, text: sc }; return h + a === 0 ? { won: false, text: sc } : null;
      case 6: { if (hh == null) return null; const g1 = hh + ha, g2 = sh + sa; const w = g1 > g2 ? '1.' : g2 > g1 ? '2.' : 'Eşit'; return { won: o === w || (o === 'Eşit' && w === 'Eşit'), text: T('İY ' + g1 + ' gol, 2Y ' + g2 + ' gol', '1st half ' + g1 + ', 2nd half ' + g2) }; }
      case 861: case 862: { if (hh == null || yes(o) == null) return null; const both = st === 861 ? hh > 0 && sh > 0 : ha > 0 && sa > 0; return { won: both === yes(o), text: T(htT.tr + ' · ' + sc.tr, htT.en + ' · ' + sc.en) }; }
      case 88: return hh == null ? null : { won: res(hh, ha) === o, text: htT };
      case 36: return hh == null ? null : { won: res(sh, sa) === o, text: T('2. yarı ' + sh + '-' + sa, '2nd half ' + sh + '-' + sa) };
      case 60: return hh == null || l == null ? null : { won: over(o, hh + ha, l), text: T('İY ' + (hh + ha) + ' gol', (hh + ha) + ' first-half goals') };
      case 722: return hh == null || l == null ? null : { won: over(o, hh, l), text: htT };
      case 723: return hh == null || l == null ? null : { won: over(o, ha, l), text: htT };
      case 77: return hh == null || !DC[o] ? null : { won: DC[o].includes(res(hh, ha)), text: htT };
      case 90: { if (hh == null) return null; const m = /^(\S+)\s*\/\s*(\S+)$/.exec(o); if (!m) return null; return { won: res(hh, ha) === m[1] && res(h, a) === m[2], text: T(htT.tr + ' · ' + sc.tr, htT.en + ' · ' + sc.en) }; }
      case 720: return hh == null || yes(o) == null ? null : { won: (hh > 0 && ha > 0) === yes(o), text: htT };
      case 821: return hh == null || yes(o) == null ? null : { won: (sh > 0 && sa > 0) === yes(o), text: T('2. yarı ' + sh + '-' + sa, '2nd half ' + sh + '-' + sa) };
      case 699: { if (hh == null) return null; const [r, k] = o.split(' ve '); if (yes(k) == null) return null; return { won: res(hh, ha) === r && (hh > 0 && ha > 0) === yes(k), text: htT }; }
      case 724: { if (hh == null || l == null) return null; const [r, x] = o.split(' ve '); return { won: res(hh, ha) === r && over(x, hh + ha, l), text: htT }; }
      case 727: case 728: { if (hh == null || yes(o) == null) return null; const w = st === 727 ? hh > ha || sh > sa : ha > hh || sa > sh; return { won: w === yes(o), text: T(htT.tr + ' · 2Y ' + sh + '-' + sa, htT.en + ' · 2H ' + sh + '-' + sa) }; }
      case 69: case 72: { if (hh == null || yes(o) == null) return null; const w = st === 69 ? hh > ha && sh > sa : ha > hh && sa > sh; return { won: w === yes(o), text: T(htT.tr + ' · 2Y ' + sh + '-' + sa, htT.en + ' · 2H ' + sh + '-' + sa) }; }
      case 717: { if (hh == null) return null; const m = /^(\d+):(\d+)$/.exec(o); return m ? { won: hh === +m[1] && ha === +m[2], text: htT } : null; }
      case 729: return hh == null || yes(o) == null ? null : { won: (hh + ha < 1.5 && sh + sa < 1.5) === yes(o), text: T('İY ' + (hh + ha) + ' · 2Y ' + (sh + sa) + ' gol', '1st half ' + (hh + ha) + ' · 2nd half ' + (sh + sa) + ' goals') };
      case 730: return hh == null || yes(o) == null ? null : { won: (hh + ha > 1.5 && sh + sa > 1.5) === yes(o), text: T('İY ' + (hh + ha) + ' · 2Y ' + (sh + sa) + ' gol', '1st half ' + (hh + ha) + ' · 2nd half ' + (sh + sa) + ' goals') };
      case 91: { const t = h + a; if (o !== 'Tek' && o !== 'Çift') return null; return { won: (t % 2 === 1) === (o === 'Tek'), text: goals(t) }; }
      case 719: { if (hh == null || (o !== 'Tek' && o !== 'Çift')) return null; const t = hh + ha; return { won: (t % 2 === 1) === (o === 'Tek'), text: htT }; }
      /* Corners */
      case 48: return has(f.co) && l != null ? { won: over(o, f.co[0] + f.co[1], l), text: corners(f.co[0] + f.co[1]) } : null;
      case 49: return has(f.hco) && l != null ? { won: over(o, f.hco[0] + f.hco[1], l), text: corners(f.hco[0] + f.hco[1], true) } : null;
      case 822: return has(f.co) && l != null ? { won: over(o, f.co[0], l), text: T(f.co[0] + ' korner (ev sahibi)', f.co[0] + ' home corners') } : null;
      case 823: return has(f.co) && l != null ? { won: over(o, f.co[1], l), text: T(f.co[1] + ' korner (deplasman)', f.co[1] + ' away corners') } : null;
      case 52: return has(f.co) ? { won: res(f.co[0], f.co[1]) === o, text: T('Korner ' + f.co[0] + '-' + f.co[1], 'Corners ' + f.co[0] + '-' + f.co[1]) } : null;
      case 53: return has(f.hco) ? { won: res(f.hco[0], f.hco[1]) === o, text: T('İY korner ' + f.hco[0] + '-' + f.hco[1], 'First-half corners ' + f.hco[0] + '-' + f.hco[1]) } : null;
      case 67: case 68: {
        const c = st === 67 ? f.co : f.hco; if (!has(c)) return null;
        const t = c[0] + c[1], m = /^(\d+)\s*-\s*(\d+)$/.exec(o) || /^(\d+)\+$/.exec(o) || /^(\d+)\s*ve\s*(?:alt|altı)$/i.exec(o);
        if (!m) return null; const lo = /\+$/.test(o) ? +m[1] : /alt/i.test(o) ? 0 : +m[1], hi = /\+$/.test(o) ? 99 : /alt/i.test(o) ? +m[1] : +m[2];
        return { won: t >= lo && t <= hi, text: corners(t, st === 68) };
      }
      case 737: { if (!has(f.co) || (o !== 'Tek' && o !== 'Çift')) return null; const t = f.co[0] + f.co[1]; return { won: (t % 2 === 1) === (o === 'Tek'), text: corners(t) }; }
      case 863: case 864: { const c = st === 863 ? f.co : f.hco; if (!has(c) || l == null) return null; return { won: res(c[0] + l, c[1]) === o, text: T('Korner ' + c[0] + '-' + c[1], 'Corners ' + c[0] + '-' + c[1]) }; }
      /* Cards: with no red card the total is the yellow count; a red card's weight differs between iddaa's card markets,
       * so a match with a red card is left to the user. */
      case 658: { if (!has(f.yc) || !has(f.rc) || l == null || f.rc[0] + f.rc[1] > 0) return null; const t = f.yc[0] + f.yc[1]; return { won: over(o, t, l), text: T(t + ' sarı kart', t + ' yellow cards') }; }
      case 17: return has(f.rc) && yes(o) != null ? { won: (f.rc[0] + f.rc[1] > 0) === yes(o), text: T((f.rc[0] + f.rc[1]) + ' kırmızı kart', (f.rc[0] + f.rc[1]) + ' red cards') } : null;
      default: return null;
    }
  }

  /* Coupon verdict from leg statuses (after manual marks). */
  function verdict(statuses) {
    const s = statuses.filter(x => x !== 'void');
    if (s.some(x => x === 'lost')) return 'lost';
    if (s.length && s.every(x => x === 'won')) return 'won';
    if (!s.length) return 'void';
    return 'open';
  }
  /* Total odds after void legs (counted as 1.00). */
  function settledOdds(legs, statuses) { return legs.reduce((v, l, i) => v * (statuses[i] === 'void' ? 1 : l.pick.odds), 1); }

  return { FORMAT, VERSION, pack, unpack, restore, days, localDay, facts, settle, grade, verdict, settledOdds };
});
