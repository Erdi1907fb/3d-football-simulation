/* V323 Skor Tahmini · 90 Dakika — the 9:16 video (1080×1920 layout, drawn at any export size).
 * Header: competition title in its own colours, "score predictions" line, a 90-minute timeline with the running clock.
 * Body: up to 10 matches, one row each — crests, names and the running score on the left, a pressure ("momentum")
 * chart on the right that is drawn minute by minute (home above, away below, half-time marker), goal markers on the
 * chart edge when a goal goes in. Full time holds the predicted scores with a call to comment.
 * Half time is a real pause: the clock stops at 45' for a couple of seconds (two-blow whistle), then the second half
 * kicks off with its own whistle; full time uses the three-blow whistle (the site's own recordings, assets/audio).
 * The competition logo (local HD file or iddaa's logo) sits in the header like the club crests; goal markers use a
 * shaded football sprite (assets/predict/ball-spin.png, CC0) that spins in when the goal goes in. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./predict-engine.js'));
  else root.Next90PredictVideo = factory(root.Next90Predict);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (P) {
  'use strict';
  const W = 1080, H = 1920;
  const COND = '"Next90 Cond", "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
  /* At 1x: kick-off almost at once (0.4 s so the whistle is heard), 90 minutes in 45 s, a 2.4 s half-time break,
   2.6 s at full time with the whistle -> about 50 s. Video speed (1x-3x) scales the whole timeline. */
  const T_INTRO = 0.4, T_GAME = 45, T_HT = 2.4, T_FT = 2.6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = x => { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); };
  const back = x => { x = clamp(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const font = (s, w) => (w || '700') + ' ' + Math.round(s) + 'px ' + COND;
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  function fit(ctx, text, maxW, size, min, w) { let s = size; ctx.font = font(s, w); while (ctx.measureText(text).width > maxW && s > min) { s -= 1; ctx.font = font(s, w); } if (ctx.measureText(text).width > maxW) { let t = text; while (t.length > 3 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; } return text; }
  const up = (s, lang) => String(s || '').toLocaleUpperCase(lang === 'en' ? 'en-GB' : 'tr-TR');
  /* Club names: Turkish casing only for names with Turkish letters ("Leeds United" must not become "UNİTED"). */
  const upName = s => String(s || '').toLocaleUpperCase(/[çğıöşüÇĞİÖŞÜ]/.test(String(s || '')) ? 'tr-TR' : 'en-GB');
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }

  function createShow(spec) {
    let preds = (spec.preds || []).slice(0, 10);
    const finished = !!spec.finished;
    if (!preds.length) return null;
    const lang = spec.lang === 'en' ? 'en' : 'tr', tr = lang === 'tr';
    const th = spec.theme || P.theme(preds[0].match.league && preds[0].match.league.name);
    const n = preds.length, single = spec.layout === 'single' && n === 1;
    const maxMomentumShift = n >= 9 ? 40 : n >= 5 ? 20 : 16;
    const momentumShift = spec.momentumWidth === 'wide' ? maxMomentumShift
      : spec.momentumWidth === 'medium' ? maxMomentumShift / 2 : 0;
    const groups = spec.layout === 'mixed' ? (spec.groups || P.competitionGroups(preds)) : [];
    const mixed = groups.length > 0;
    // Only a board with multiple competitions needs a neutral broadcast palette.
    const graphTheme = groups.length > 1 ? P.theme('UEFA Champions League') : (groups[0]?.competition.theme || th);
    const themeColors = [graphTheme.home, graphTheme.away];
    const SP = clamp(Number(spec.speed) || 1, 1, 3), D = T_GAME / SP;
    const incidents = single ? [...preds[0].story.goals, ...(preds[0].story.events || [])] : [];
    const delay = incident => incident.type === 'sub' ? (incident.count || 1) * 0.3
      : ['red', 'second-yellow'].includes(incident.type) ? 1 : incident.type === 'yellow' ? 0.24 : 0.55;
    const added = (half, max) => single ? Math.min(max, Math.round(incidents
      .filter(e => (e.min <= 45 ? 1 : 2) === half).reduce((sum, e) => sum + delay(e), 0))) : 0;
    const sharedEnd = Math.max(0, ...preds.map(p => p.story.endMinute || 0));
    const addedFirst = finished ? Math.max(...preds.map(p => p.story.added[0])) : sharedEnd ? 0 : added(1, 3);
    const addedSecond = finished ? Math.max(...preds.map(p => p.story.added[1])) : sharedEnd ? sharedEnd - 90 : added(2, 6);
    const split = 45 + (finished ? addedFirst : 0);
    const regulationEnd = finished ? 90 + addedFirst + addedSecond : sharedEnd || 90;
    const post = single ? preds[0].story.post : null;
    const extra = !!post?.extraTime;
    const shootout = post?.shootout || [];
    const shootoutScore = post?.shootoutScore || [];
    const hasShootout = shootout.length > 0 || shootoutScore.length === 2;
    const extraAdded = extra ? (finished ? preds[0].story.added.slice(2) : post.added) : [];
    const extraFirst = extraAdded?.[0] || 0, extraSecond = extraAdded?.[1] || 0;
    const extraSplit = regulationEnd + 15 + extraFirst;
    const lastMinute = extra ? regulationEnd + 30 + extraFirst + extraSecond : regulationEnd;
    const tick = event => event.tick ?? event.min;
    const eventMinute = (minute, extra = 0) => extra ? minute + '+' + extra + '′' : minute > 90 && !post ? '90+' + (minute - 90) + '′' : minute + '′';
    const chartMinute = mm => mm > 90 && extra ? regulationEnd + mm - 90 + (mm > 105 ? extraFirst : 0)
      : finished && mm > 45 ? mm + addedFirst : mm;
    if (finished) {
      preds = preds.map(p => {
        const {story} = p;
        const map = e => ({...e,tick:chartMinute(e.min)+(e.added || 0)});
        const [first, second] = story.added;
        const momentum = [[0,0]];
        for (const [m,v] of story.points) {
          if (m > (extra ? 120.5 : 90.5)) continue;
          if ([45.5,90.5,105.5,120.5].includes(m)) {
            const at = chartMinute(Math.floor(m));
            const add = ({45.5:first,90.5:second,105.5:extraFirst,120.5:extraSecond})[m];
            if (add) {
              momentum.push([at + Math.min(.5,add),v]);
              if (add > .5) momentum.push([at+add,v]);
            }
          } else momentum.push([chartMinute(m),v]);
        }
        return {...p,story:{...story,goals:story.goals.filter(g=>extra||g.min<=90).map(map),
          events:story.events.filter(e=>extra||e.min<=90).map(map),momentum,
          graphEnd:extra?Math.min(lastMinute,momentum.at(-1)[0]):90+addedFirst+second}};
      });
    } else if (extra) {
      const p = preds[0], story = p.story;
      const map = e => ({...e,extraTime:true,tick:chartMinute(e.min)+(e.added || 0)});
      const goals = [...story.goals,...post.goals.map(map)], events = [...story.events,...post.events.map(map)];
      const generated = P.predictionMomentum(p.match,{home:p.info.lh,away:p.info.la},
        {goals:goals.map(g=>({...g,min:tick(g)})),events,endMinute:lastMinute});
      const momentum = Array.from({length:lastMinute+1},(_,m)=>m<=regulationEnd
        ? (story.momentum[m] || 0) : generated[m]);
      preds = [{...p,story:{...story,goals,events,momentum}}];
    }
    const minuteDuration = D / (90 + addedFirst + addedSecond);
    const tGame = T_INTRO / SP, tReg1 = tGame + 45 * minuteDuration;
    // Use the latest goal across all visible rows. Real seconds are independent of playback speed.
    const goalTicks=preds.flatMap(p=>p.story.goals.map(tick));
    function closePeriod(start,from,to,added=0) {
      const end=start+(to-from+added)*minuteDuration;
      const last=Math.max(-Infinity,...goalTicks.filter(m=>m>from&&m<=to));
      return Math.max(end,start+(last-from)*minuteDuration+1.65);
    }
    const tHT = closePeriod(tGame,0,split,finished?0:addedFirst);
    const tH2 = tHT + Math.max(1.1, T_HT / SP), tReg2 = tH2 + 45 * minuteDuration;
    const tRegEnd = closePeriod(tH2,split,regulationEnd,finished||sharedEnd?0:addedSecond);
    const tExtra = extra ? tRegEnd + Math.max(1.5,1.65/SP) : tRegEnd;
    const tExtraHalf = extra ? closePeriod(tExtra,regulationEnd,extraSplit) : tExtra;
    const tExtraSecond = tExtraHalf + (extra ? Math.max(1,1.1/SP) : 0);
    const tPlayEnd = extra ? closePeriod(tExtraSecond,extraSplit,lastMinute) : tRegEnd;
    const tPens = tPlayEnd + (hasShootout ? 1.5 : 0);
    const kickPace = Math.max(.85,1.15/SP);
    const tFT = tPens + shootout.length*kickPace;
    const boardEnd=tFT+Math.max(1.7,T_FT/SP);
    function finishInfo(p){
      const after=p.story.post;
      if(!after)return null;
      const pens=after.shootout||[], hasPens=pens.length||after.shootoutScore?.length===2;
      if(!after.extraTime&&!hasPens)return null;
      const normal=P.scoreAt(p.story,p.story.endMinute||90);
      const full=normal.map((n,i)=>n+(after.goals||[]).filter(g=>g.side===i).length);
      const kicks=after.shootoutScore?.length===2?after.shootoutScore:[0,1].map(i=>pens.filter(k=>k.side===i&&k.scored).length);
      const prior=p.replaySource?.replay?.fixture?.videoTie?.prior||[0,0];
      const deciding=hasPens?kicks:full.map((v,i)=>v+prior[i]);
      const winner=deciding[0]===deciding[1]?'':deciding[0]>deciding[1]?p.match.home:p.match.away;
      const line=["90′  "+normal.join('–')];
      if(after.extraTime)line.push("120′  "+full.join('–'));
      if(hasPens)line.push((tr?'PEN.  ':'PENS  ')+kicks.join('–'));
      return {winner,line:line.join('   ·   '),match:p.match};
    }
    const decisions=finished?[]:preds.map(finishInfo).filter(Boolean);
    const duration=boardEnd+(single?0:Math.ceil(decisions.length/5)*4);
    function decisionBoard(ctx,t){
      const page=Math.min(Math.ceil(decisions.length/5)-1,Math.floor((t-boardEnd)/4));
      const items=decisions.slice(page*5,page*5+5);
      ctx.textAlign='center';ctx.textBaseline='middle';
      function label(s,y,size,color){ctx.fillStyle=color;ctx.fillText(fit(ctx,s,824,size,22),W/2,y);}
      label(tr?'ELEME SONUÇLARI':'KNOCKOUT RESULTS',354,59,'#ffffff');
      items.forEach(({match,winner,line},i)=>{
        const y=447+i*220;
        rr(ctx,96,y,W-192,196,24);ctx.fillStyle='rgba(5,12,26,.82)';ctx.fill();
        label(match.home+' – '+match.away,y+42,39,'#ffffff');
        label(line,y+99,36,'#c3d2df');
        if(winner)label((tr?'Kazanan  ·  ':'Winner  ·  ')+winner,y+154,37,th.accent);
      });
      label('next90sim',1610,31,'#ffffff');
    }
    const minuteAt = t => {
      if (t < tHT) return clamp((t-tGame)/minuteDuration,0,split);
      if (t < tH2) return split;
      if (t < tRegEnd) return clamp(split+(t-tH2)/minuteDuration,split,regulationEnd);
      if (!extra || t < tExtra) return regulationEnd;
      if (t < tExtraHalf) return Math.min(extraSplit,regulationEnd+(t-tExtra)/minuteDuration);
      if (t < tExtraSecond) return extraSplit;
      return clamp(extraSplit+(t-tExtraSecond)/minuteDuration,extraSplit,lastMinute);
    };
    const timeOf = mm => mm > regulationEnd && extra ? (mm <= extraSplit
      ? tExtra + (mm-regulationEnd)*minuteDuration : tExtraSecond+(mm-extraSplit)*minuteDuration)
      : mm <= split ? tGame + mm * minuteDuration : tH2 + (mm - split) * minuteDuration;
    const isBreak = t => t >= tHT && t < tH2;
    function matchClock(t) {
      const m = minuteAt(t);
      const firstAdded = addedFirst && t >= tReg1 && t < tHT;
      const secondAdded = addedSecond && t >= tReg2 && t < tRegEnd;
      let prefix = firstAdded ? '45+' : secondAdded ? '90+' : '';
      let elapsed = firstAdded ? Math.min(addedFirst,(t-tReg1)/minuteDuration) : secondAdded ? Math.min(addedSecond,(t-tReg2)/minuteDuration) : (finished&&t>=tH2?m-addedFirst:m);
      if (extra && t >= tExtra) {
        const secondHalf = t >= tExtraSecond;
        const progress = m - (secondHalf ? extraSplit : regulationEnd);
        prefix = progress >= 15 && (secondHalf ? extraSecond : extraFirst) ? (secondHalf ? '120+' : '105+') : '';
        elapsed = prefix ? progress - 15 : (secondHalf ? 105 : 90) + progress;
      }
      const seconds = Math.floor(elapsed * 60 + 1e-7);
      return prefix + String(Math.floor(seconds/60)).padStart(prefix ? 1 : 2,'0') + ':' + String(seconds%60).padStart(2,'0');
    }
    const top = 452, bottom = 1622, gap = n > 8 ? 10 : 14;
    const defaultRowH = Math.min(214, (bottom - top - gap * (n - 1)) / n);
    const y0 = top + Math.max(0, (bottom - top - (defaultRowH * n + gap * (n - 1))) / 2);
    const title = (spec.title || (mixed ? (tr ? 'Maç Günü' : 'Match Day') : (tr ? th.tr : th.en)) || '').trim();
    const groupGap = 12, groupHeader = 42, matchGap = 6;
    const mixedRowH = mixed ? Math.min(174, (1164 - groups.length * groupHeader -
      (groups.length - 1) * groupGap - (n - groups.length) * matchGap) / n) : 0;
    const sub = spec.subtitle || (finished ? (mixed ? (tr ? 'MAÇ AKIŞI' : 'MATCH TIMELINE') : (tr ? 'MAÇ SONUÇLARI' : 'MATCH RESULTS')) : tr ? 'SKOR TAHMİNLERİ' : 'SCORE PREDICTIONS');
    const goalTimes = [];
    preds.forEach((p, i) => p.story.goals.forEach(g => goalTimes.push({ t: timeOf(tick(g)), row: i, side: g.side })));

    function crestImg(name) { const im = spec.crests && spec.crests[name]; return im && im.width && im.height && im.complete !== false ? im : null; }
    function crest(ctx, name, x, y, r, color) {
      const im = crestImg(name);
      if (im) {
        const s = (r * 2) / Math.max(im.width, im.height);
        ctx.save(); ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(im, x - im.width * s / 2, y - im.height * s / 2, im.width * s, im.height * s); ctx.restore();
        return;
      }
      ctx.save();
      ctx.fillStyle = hexA(color, 0.18); ctx.strokeStyle = hexA(color, 0.9); ctx.lineWidth = Math.max(2, r * 0.1);
      ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const words = String(name).replace(/\b(FC|CF|SC|AC|AFC|SK|FK|SV|AS|FCSB)\b/g, '').trim().split(/\s+/).filter(Boolean);
      const ini = (words.length === 1 ? words[0].slice(0, 3) : words.slice(0, 2).map(w => w[0]).join('')).toLocaleUpperCase('tr-TR');
      ctx.fillStyle = '#fff'; ctx.font = font(r * 0.78); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ini || '?', x, y + 1);
      ctx.restore();
    }

    /* Backdrop: the competition's colours, a soft top glow and sweeping light ribbons (bottom-left and top-right). */
    function background(ctx, t) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mixed ? '#122d35' : th.bg[0]); g.addColorStop(1, mixed ? '#070d13' : th.bg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (mixed) {
        ctx.strokeStyle = 'rgba(157,226,196,.09)'; ctx.lineWidth = 3;
        rr(ctx, 26, 35, W - 52, H - 70, 32); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(26, H / 2); ctx.lineTo(W - 26, H / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W / 2, H / 2, 218, 0, Math.PI * 2); ctx.stroke();
        return;
      }
      // Faint mowing stripes, like a pitch seen from the stand
      for (let k = 0; k < 12; k++) if (k % 2) { ctx.fillStyle = 'rgba(255,255,255,.018)'; ctx.fillRect(0, k * H / 12, W, H / 12); }
      ctx.save(); ctx.lineCap = 'round';
      const ph = t * 0.25;
      for (let k = 0; k < 8; k++) {
        const col = th.streak[k % th.streak.length];
        ctx.strokeStyle = hexA(col, 0.07 + (k % 3) * 0.03); ctx.lineWidth = 3 + (k % 3);
        const o = k * 26 + Math.sin(ph + k) * 6;
        ctx.beginPath(); ctx.moveTo(-60, H - 380 + o); ctx.bezierCurveTo(260, H - 240 + o, 420, H + 40 + o * 0.4, 760, H + 120); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W + 60, 60 + o * 0.7); ctx.bezierCurveTo(W - 220, 120 + o, W - 330, -40 + o * 0.3, W - 620, -90); ctx.stroke();
      }
      ctx.restore();
    }
    const leagueLogo = spec.leagueLogo && spec.leagueLogo.width ? spec.leagueLogo : null;
    function drawContain(ctx, im, x, y, w, h) {
      const s = Math.min(w / im.width, h / im.height);
      ctx.save(); ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); ctx.restore();
    }
    /* Competition badge: the logo on a white tile, sized like a big club crest. */
    function leagueBadge(ctx, x, y, s, icon = leagueLogo) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = s * 0.12; ctx.shadowOffsetY = s * 0.04;
      rr(ctx, x, y, s, s, s * 0.2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      drawContain(ctx, icon, x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
    }

    function avatar(ctx,logo,right,y) {
      ctx.save();ctx.beginPath();ctx.arc(right-34,y,34,0,Math.PI*2);ctx.clip();
      drawContain(ctx,logo,right-68,y-34,68,68);ctx.restore();
    }
    function header(ctx, t, cover) {
      const k = 1;
      ctx.save(); ctx.globalAlpha = k;
      // Date and brand share the right edge above the competition title.
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right'; ctx.fillStyle = hexA('#ffffff', 0.8); ctx.font = font(32, '600');
      ctx.fillText(fit(ctx, up(spec.dateLabel || '', lang), 355, 32, 22, '600'), 1020, 161);
      if (spec.roundLabel) {
        ctx.fillStyle = '#d1e3e4';
        ctx.fillText(fit(ctx, spec.roundLabel, 330, 26, 18, '600'), 1020, 197);
      }
      const brandY = spec.roundLabel ? 254 : 231, logo = spec.logo?.width ? spec.logo : null;
      if (logo) avatar(ctx,logo,1020,brandY);
      ctx.fillStyle = '#fff'; ctx.font = font(35); ctx.fillText('next90sim', logo ? 939 : 1020, brandY);
      // Competition badge + title, italic and heavy
      const tx = leagueLogo ? 214 : 60;
      if (leagueLogo) { const kb = cover ? 1 : back((t - 0.1) / 0.6); ctx.save(); ctx.translate(60 + 68, 190 + 68); ctx.scale(kb, kb); leagueBadge(ctx, -68, -68, 136); ctx.restore(); }
      ctx.save(); ctx.translate(tx, 262); ctx.transform(1, 0, -0.14, 1, 0, 0);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const tt = fit(ctx, up(title, lang), 746 - tx, 104, 35);
      ctx.fillStyle = hexA(th.accent, 0.35); ctx.fillText(tt, 6, 6);
      ctx.fillStyle = '#fff'; ctx.fillText(tt, 0, 0);
      ctx.restore();
      // Subtitle (V326: no extra 'prediction' chip; the subtitle already says it)
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(36, '600'); ctx.fillStyle = th.accent;
      const st = up(sub, lang); ctx.fillText(st, tx + 2, 308, 740-tx);
      ctx.restore();
    }

    /* The 90-minute timeline with the moving clock. */
    function clockBar(ctx, t, cover) {
      const m = minuteAt(t), x0 = 62, x1 = 1018, y = 404;
      ctx.save(); ctx.globalAlpha = cover ? 1 : ease((t - 0.3) / 0.6);
      rr(ctx, x0, y - 6, x1 - x0, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      const fx = x0 + (x1 - x0) * m / lastMinute;
      const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, th.accent); g.addColorStop(1, th.accent2 || '#fff');
      if (m > 0) { rr(ctx, x0, y - 6, Math.max(12, fx - x0), 12, 6); ctx.fillStyle = g; ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.55)'; const halfX = x0 + (x1 - x0) * split / lastMinute;
      ctx.fillRect(halfX - 1.5, y - 14, 3, 28);
      ctx.font = font(22, '600'); ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.fillText("0'", x0, y + 14); ctx.textAlign = 'center'; ctx.fillText("45'", halfX, y + 14); ctx.textAlign = 'right'; ctx.fillText(eventMinute(finished ? 90 : lastMinute, finished ? addedSecond : 0), x1, y + 14);
      // Clock pill
      const label = cover ? "1'" : t >= tFT ? (tr ? 'MAÇ SONU' : 'FULL TIME') : t < tGame ? "0'" : isBreak(t) ? (tr ? 'İLK YARI SONU' : 'HALF TIME') : (finished ? (m > 90 + addedFirst ? eventMinute(90, Math.ceil(m - (90 + addedFirst)))
        : m > 45 && m <= split ? eventMinute(45, Math.ceil(m - 45))
        : eventMinute(Math.max(1, Math.ceil(m - (m > split ? addedFirst : 0))))) : eventMinute(Math.max(1, Math.ceil(m))));
      ctx.font = font(30); const pw = ctx.measureText(label).width + 30;
      const px = clamp(fx, x0 + pw / 2, x1 - pw / 2);
      rr(ctx, px - pw / 2, y - 52, pw, 40, 20); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.fillStyle = th.bg[1]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, px, y - 31);
      ctx.restore();
    }

    const sprite = spec.ball && spec.ball.width >= spec.ball.height * 2 ? spec.ball : null;
    /* Goal marker: the shaded ball sprite (8 spin frames side by side), a fine coloured ring for the side. */
    function ball(ctx, x, y, r, ring, spin) {
      if (sprite) {
        const nF = Math.max(1, Math.round(sprite.width / sprite.height)), fw = sprite.width / nF, f = Math.floor(((spin || 0) % 1 + 1) % 1 * nF) % nF;
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y + r * 0.08, r * 1.08, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
        ctx.strokeStyle = ring; ctx.lineWidth = Math.max(2, r * 0.16); ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, Math.PI * 2); ctx.stroke();
        ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sprite, f * fw, 0, fw, sprite.height, x - r, y - r, r * 2, r * 2);
        ctx.restore(); return;
      }
      ctx.save();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = ring; ctx.lineWidth = Math.max(2, r * 0.28);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; ctx.lineTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42); } ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    function goalIcon(ctx, goal, x, y, r, color, spin) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-.23);
      ball(ctx, 0, 0, r, color, spin);
      ctx.restore();
      const own = goal.kind === 'own-goal', missed = goal.kind === 'penalty-miss';
      if (!own && !missed && goal.kind !== 'penalty') return;
      const px = x + r * .89, py = y - r * .83;
      ctx.beginPath(); ctx.arc(px, py, r * (own ? .82 : .64), 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.fillStyle = '#08152c'; ctx.font = font(r * (own ? .9 : 1.01)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(own ? (tr ? 'KK' : 'OG') : 'P', px, py + .3);
      if (missed) {
        const mx = x + r * 1.04, my = y + r * .62;
        ctx.beginPath(); ctx.arc(mx, my, r * .68, 0, Math.PI * 2);
        ctx.fillStyle = '#101625'; ctx.fill();
        ctx.fillStyle = '#ff5264'; ctx.font = font(r * 1.6);
        ctx.fillText('×', mx, my);
      }
    }

    function pressureAt(values, minute) {
      if (!finished) {
        const m = Math.floor(minute), f = minute - m;
        return (values[m] ?? 0) * (1 - f) + (values[m + 1] ?? values[m] ?? 0) * f;
      }
      let lo = 0, hi = values.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (values[mid][0] <= minute) lo = mid;
        else hi = mid;
      }
      const [start, a] = values[lo], [end, b] = values[hi];
      return end === start ? a : a + (b - a) * clamp((minute - start) / (end - start), 0, 1);
    }

    function pulse(ctx, mom, upto, xAt, cx0, cw, cy, hh, colors) {
      if (upto <= 0) return;
      const pts = [];
      for (let m = 0; m < upto; m += .5) pts.push([xAt(m), cy - pressureAt(mom, m) * hh]);
      pts.push([xAt(upto), cy - pressureAt(mom, upto) * hh]);
      for (const [clipY, clipH, col] of [[cy - hh - 6, hh + 6, colors[0]], [cy, hh + 6, colors[1]]]) {
        ctx.save(); ctx.beginPath(); ctx.rect(cx0 - 2, clipY, cw + 4, clipH); ctx.clip();
        ctx.beginPath(); ctx.moveTo(xAt(0), cy); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.lineTo(xAt(upto), cy); ctx.closePath();
        ctx.fillStyle = hexA(col, .88); ctx.fill(); ctx.restore();
      }
    }

    function markerX(anchor, taken, size, left, right) {
      let x = clamp(anchor, left, right);
      for (let i = 1; i < 12 && taken.some(at => Math.abs(at - x) < size); i++) {
        x = clamp(anchor + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * size, left, right);
      }
      taken.push(x);
      return x;
    }

    function row(ctx, t, i, y = y0 + i * (defaultRowH + gap), rowH = defaultRowH, palette = th) {
      const p = preds[i], m = p.match, th = palette;
      const kin = 1;
      if (kin <= 0) return;
      ctx.save();
      ctx.translate((1 - kin) * 700, 0); ctx.globalAlpha = clamp(kin * 1.4, 0, 1);
      const minute = minuteAt(t), sc = t < tGame ? [0, 0] : P.scoreAt(p.story, minute + 1e-7);
      // Goal flash on the row
      let flash = 0;
      for (const g of p.story.goals) { const tg = timeOf(tick(g)); if (t >= tg && t < tg + 1.2) flash = Math.max(flash, 1 - (t - tg) / 1.2); }
      rr(ctx, 40, y, 1000, rowH, Math.min(22, rowH * 0.2));
      ctx.fillStyle = 'rgba(255,255,255,' + (0.065 + flash * 0.12) + ')'; ctx.fill();
      ctx.strokeStyle = flash > 0 ? hexA(th.accent, 0.4 + 0.6 * flash) : 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = th.accent; rr(ctx, 40, y + rowH * 0.18, 6, rowH * 0.64, 3); ctx.fill();
      // Teams + score
      const cr = Math.min(30, rowH * 0.17), fs = Math.min(40, rowH * (mixed ? 0.34 : 0.25)), ss = Math.min(56, rowH * 0.34);
      const bw = Math.min(62, rowH * 0.36), bh = Math.min(66, rowH * 0.38);
      const nameX = 82 + cr + 16, scoreX = 486 - momentumShift;
      const nameWidth = momentumShift ? Math.min(318, scoreX - bw * 1.22 / 2 - 16 - nameX) : 318;
      const lines = [[m.home, y + rowH * 0.3, 0], [m.away, y + rowH * 0.72, 1]];
      const ft = t >= tFT, win = sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1;
      for (const [name, ly, side] of lines) {
        crest(ctx, name, 82, ly, cr, side ? th.away : th.home);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = ft && win !== -1 && win !== side ? 'rgba(255,255,255,.62)' : '#fff';
        const nm = fit(ctx, upName(spec.localizedNames?.[name] || name), nameWidth, fs, 20);
        ctx.fillText(nm, nameX, ly + 1);
        // Score digit with a pop when it changes
        let pop = 0;
        for (const g of p.story.goals) { if (g.side !== side) continue; const tg = timeOf(tick(g)); if (t >= tg && t < tg + 0.7) pop = Math.max(pop, 1 - (t - tg) / 0.7); }
        // Score in a white box, like a stadium scoreboard; it flashes the competition colour on a goal
        ctx.save(); ctx.translate(scoreX, ly + 1); ctx.scale(1 + pop * 0.22, 1 + pop * 0.22);
        rr(ctx, -bw / 2, -bh / 2, bw, bh, 8); ctx.fillStyle = pop > 0 ? th.accent : ft && win === side ? '#ffffff' : 'rgba(255,255,255,.9)'; ctx.fill();
        ctx.font = font(ss); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = ft && win !== -1 && win !== side ? 'rgba(10,14,28,.55)' : '#0a0e1c';
        ctx.fillText(String(sc[side]), 0, 3); ctx.restore();
      }
      // Momentum chart
      const cx0 = 530 - momentumShift, cx1 = 1022, cw = cx1 - cx0, cy = y + rowH / 2, hh = rowH * 0.34;
      const xAt = mm => cx0 + cw * mm / lastMinute;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, cx0, cy - hh - 4, cw, hh * 2 + 8, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(cx0, cy - 1, cw, 2);
      ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(xAt(split), cy - hh - 4, 1, hh * 2 + 8);
      const upto = t < tGame ? 0 : Math.min(minute, p.story.graphEnd ?? lastMinute);
      pulse(ctx, p.story.momentum, upto, xAt, cx0, cw, cy, hh, themeColors);
      // Live edge
      if (t >= tGame && t < tFT) { const ex = xAt(upto); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(ex - 1, cy - hh - 4, 2, hh * 2 + 8); }
      // Goal markers on the chart edge (home on top, away below)
      const br = Math.max(8, Math.min(13, rowH * 0.085));
      for (const g of p.story.goals) {
        const tg = timeOf(tick(g)); if (t < tg) continue;
        const k = back((t - tg) / 0.35);
        const gx = xAt(tick(g)), gy = g.side === 0 ? cy - hh + br * 0.2 : cy + hh - br * 0.2;
        const spin = Math.min(1.5, (t - tg) / 0.6);
        ctx.save(); ctx.translate(gx, gy); ctx.scale(k, k); goalIcon(ctx, g, 0, 0, br, themeColors[g.side], spin);
        ctx.restore();
      }
      // V326 cards and substitutions inside the chart: home along the top edge, away along the bottom edge (the same
      // sides as the goals), nudged sideways so they never sit on a goal ball or on each other.
      const ih = Math.max(12, Math.min(22, rowH * 0.15));
      const taken = [[], []];
      for (const g of p.story.goals) taken[g.side].push(xAt(tick(g)));
      for (const e of (p.story.events || [])) {
        const te = timeOf(tick(e)); if (t < te) continue;
        const k = back((t - te) / 0.3);
        const ex = markerX(xAt(tick(e)), taken[e.side], ih * 1.05, cx0 + ih / 2, cx1 - ih / 2);
        const ey = e.side === 0 ? cy - hh + ih * 0.55 : cy + hh - ih * 0.55;
        ctx.save(); ctx.translate(ex, ey); ctx.scale(k, k); eventIcon(ctx, e, ih, themeColors[e.side]); ctx.restore();
      }
      ctx.restore();
    }

    function mixedRows(ctx, t) {
      let y = top;
      for (const group of groups) {
        const { competition, logo, indices, date, roundLabel } = group;
        const { accent } = competition.theme;
        rr(ctx, 40, y, 1000, 36, 9);
        ctx.fillStyle = '#1b313c'; ctx.fill();
        ctx.fillStyle = accent; rr(ctx, 40, y + 5, 5, 26, 2); ctx.fill();
        const badge = logo?.width > 0;
        if (badge) leagueBadge(ctx, 58, y + 3, 30, logo);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, up(competition[lang], competition.id === 'tr.1' ? 'tr' : lang), 650, 28, 21, '700'), badge ? 104 : 58, y + 18);
        const showDate = date && date !== spec.dateLabel;
        if (showDate || roundLabel) {
          ctx.fillStyle = '#d1e3e4'; ctx.textAlign = 'right';
          const twoLines = showDate && roundLabel;
          if (showDate) ctx.fillText(fit(ctx, date, 265, twoLines ? 15 : 22, twoLines ? 13 : 17, '600'), 1020, y + (twoLines ? 10 : 18));
          if (roundLabel) ctx.fillText(fit(ctx, roundLabel, 265, twoLines ? 18 : 22, 15, '600'), 1020, y + (twoLines ? 25 : 18));
        }
        y += groupHeader;
        for (const i of indices) {
          row(ctx, t, i, y, mixedRowH, competition.theme);
          y += mixedRowH + matchGap;
        }
        y += groupGap - matchGap;
      }
    }

    /* Broadcast-style match-event icons (drawn as vectors, sharp at any export size). */
    function card(ctx, h, color, dx, dy, rot) {
      const w = h * 0.7;
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot);
      rr(ctx, -w / 2, -h / 2, w, h, h * 0.12); ctx.fillStyle = color; ctx.fill();
      ctx.lineWidth = Math.max(1, h * 0.08); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.28)'; rr(ctx, -w / 2 + h * 0.1, -h / 2 + h * 0.1, w * 0.32, h * 0.8, h * 0.06); ctx.fill();
      ctx.restore();
    }
    function eventIcon(ctx, e, h, color) {
      const Y = '#ffd21f', R = '#e8202a';
      if (e.type === 'penalty-miss') { goalIcon(ctx, {kind:e.type}, 0, 0, h * .55, color, .28); return; }
      if (e.type === 'yellow') { card(ctx, h, Y, 0, 0, -0.14); return; }
      if (e.type === 'red') { card(ctx, h, R, 0, 0, -0.14); return; }
      if (e.type === 'second-yellow') { card(ctx, h, Y, -h * 0.16, -h * 0.04, -0.32); card(ctx, h, R, h * 0.14, h * 0.04, 0.06); return; }
      if (e.type === 'sub') {
        const rad = h * 0.56;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fillStyle = 'rgba(8,14,26,.88)'; ctx.fill();
        ctx.lineWidth = Math.max(1, h * 0.07); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke();
        const arrow = (x, up, col) => {
          const s = h * 0.34, d = up ? -1 : 1;
          ctx.beginPath(); ctx.moveTo(x, d * s); ctx.lineTo(x - s * 0.62, d * s * 0.05); ctx.lineTo(x - s * 0.24, d * s * 0.05); ctx.lineTo(x - s * 0.24, -d * s);
          ctx.lineTo(x + s * 0.24, -d * s); ctx.lineTo(x + s * 0.24, d * s * 0.05); ctx.lineTo(x + s * 0.62, d * s * 0.05); ctx.closePath();
          ctx.fillStyle = col; ctx.fill();
        };
        arrow(-h * 0.19, true, '#2fd35c'); arrow(h * 0.19, false, '#ff4d4d');
        if (e.count > 1) {
          ctx.beginPath(); ctx.arc(rad * 0.82, -rad * 0.82, h * 0.3, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.fillStyle = '#0a0e1c'; ctx.font = font(Math.round(h * 0.42)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(e.count), rad * 0.82, -rad * 0.8);
        }
      }
    }

    /* Half-time break: a short banner, the clock waits at 45'. */
    function htBanner(ctx, t) {
      if (!isBreak(t)) return;
      const a = Math.min(1, (t - tHT) / 0.25, (tH2 - t) / 0.25), k = back((t - tHT) / 0.45);
      ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
      const txt = tr ? 'DEVRE ARASI' : 'HALF TIME', y = 1668;
      ctx.translate(540, y); ctx.scale(k, k);
      ctx.font = font(34); const w = ctx.measureText(txt).width + 50;
      rr(ctx, -w / 2, -26, w, 52, 26); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.fillStyle = th.bg[1]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2);
      ctx.restore();
    }
    function ftBanner(ctx, t) {
      return; // V326: no 'predictions · full time' pill; the header and the timeline already say it
      if (t < tFT) return;
      const k = back((t - tFT) / 0.5);
      ctx.save(); ctx.globalAlpha = clamp((t - tFT) / 0.3, 0, 1);
      const y = 1668, txt = tr ? 'TAHMİNLER · MAÇ SONU' : 'PREDICTIONS · FULL TIME';
      ctx.translate(540, y); ctx.scale(k, k);
      ctx.font = font(34); const w = ctx.measureText(txt).width + 50;
      rr(ctx, -w / 2, -26, w, 52, 26); ctx.fillStyle = th.accent; ctx.fill();
      ctx.fillStyle = th.bg[1]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2);
      ctx.restore();
    }
    function footer(ctx, t, y = 1672) {
      ctx.save();
      if (t >= tFT && !finished && !single) { // full-time call to action, in place of a separate outro
        ctx.globalAlpha = clamp((t - tFT - 0.35) / 0.3, 0, 1); ctx.fillStyle = '#fff'; ctx.font = font(36); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tr ? 'SENİN TAHMİNİN NE? YORUMLARA YAZ!' : 'WHAT IS YOUR PREDICTION? COMMENT BELOW!', 540, 1722); ctx.globalAlpha = 1;
      } ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = font(24, '600'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(finished ? 'Next90Sim' : tr ? '+18 · İSTATİSTİKSEL TAHMİNDİR · KESİN SONUÇ DEĞİLDİR' : '18+ · STATISTICAL PREDICTION · NOT A RESULT', single ? 486 : 540, y);
      ctx.restore();
    }
    const totals = single ? (finished ? [preds[0].story.finalStats] : P.singleStats(preds[0])) : null;
    const teamColors = spec.teamColors || themeColors;
    const feed = single ? [0, 1].map(side => [
      ...preds[0].story.goals.map(goal => ({ ...goal, type: 'goal' })),
      ...(preds[0].story.events || []).filter(event => event.type !== 'sub')
    ].filter(event => event.side === side).sort((a, b) => tick(a) - tick(b))) : [];
    function singleDraw(ctx, t) {
      const p = preds[0], m = p.match, minute = minuteAt(t);
      const whole = Math.min(totals.length - 1, Math.floor(minute + 1e-7)), score = P.scoreAt(p.story, minute + 1e-7);
      const x = 76, w = 820, right = x + w, mid = x + w / 2;
      const text = (s, xx, y, size, col = '#fff', align = 'left', max = w) => {
        ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
        ctx.fillText(fit(ctx, String(s), max, size, Math.min(size, 20)), xx, y);
      };
      const panel = (y, h) => {
        rr(ctx, x, y, w, h, 28);
        ctx.fillStyle = 'rgba(5,12,26,.81)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = hexA(th.accent, .29); ctx.stroke();
      };
      // Original venue silhouette and lighting using the current competition's palette.
      const bloom = ctx.createRadialGradient(mid, 295, 10, mid, 295, 570);
      bloom.addColorStop(0, hexA(th.accent, .25));
      bloom.addColorStop(1, hexA(th.accent, 0));
      ctx.fillStyle = bloom; ctx.fillRect(0, 0, W, 910);
      for (let tier = 0; tier < 5; tier++) {
        ctx.beginPath(); ctx.moveTo(-50, 460 + tier * 44);
        ctx.quadraticCurveTo(mid, 145 + tier * 62, W + 50, 455 + tier * 46);
        ctx.lineWidth = 10; ctx.strokeStyle = hexA(th.accent, .09 + tier * .018); ctx.stroke();
      }
      const european = ['ucl', 'uel', 'uecl'].includes(th.key);
      if (leagueLogo) leagueBadge(ctx, x, 258, 71);
      const tournamentX = leagueLogo ? x + 91 : x;
      if (european) text('UEFA', tournamentX, 272, 24, '#d9e9fd');
      text(up(title.replace(/^UEFA\s+/i, ''), lang), tournamentX, european ? 309 : 294, 43, th.accent, 'left', 520);
      const logo = spec.logo?.width ? spec.logo : null;
      if(spec.dateLabel) text(up(spec.dateLabel || '', lang), right, 231, 29, '#e5edf8', 'right', 490);
      if (spec.roundLabel) text(spec.roundLabel, right, 263, 23, '#d1e3e4', 'right', 390);
      const brandY=spec.roundLabel?312:296;
      if (logo) avatar(ctx,logo,right,brandY);
      text('next90sim', right - (logo ? 82 : 0), brandY, 34, '#ffffff', 'right', 150);
      if (spec.subtitle) text(spec.subtitle, tournamentX, 337, 19, '#dce9f6', 'left', 520);

      panel(358, 507);
      const state = t < tGame ? m.home + ' – ' + m.away : t >= tFT ? (tr ? 'MAÇ SONU' : 'FULL TIME')
        : hasShootout && t >= tPlayEnd ? (tr ? 'SERİ PENALTILAR' : 'PENALTY SHOOT-OUT')
        : extra && t >= tRegEnd && t < tExtra ? (tr ? 'UZATMALAR' : 'EXTRA TIME')
        : extra && t >= tExtraHalf && t < tExtraSecond ? (tr ? 'UZATMA DEVRE ARASI' : 'EXTRA TIME INTERVAL')
        : isBreak(t) ? (tr ? 'DEVRE ARASI' : 'HALF TIME') : matchClock(t);
      const kick=hasShootout&&t>=tPens&&t<tFT?shootout[Math.floor((t-tPens)/kickPace)]:null;
      const end=t>=tFT&&decisions[0];
      const headline=end?end.line:state;
      text(headline,mid,399,29,th.accent,'center',w-50);
      if(kick?.player)text(kick.player,teamCentresX(kick.side),654,22,'#fff','center',290);
      if(end?.winner)text((tr?'Kazanan  ·  ':'Winner  ·  ')+end.winner,mid,546,21,th.accent,'center',207);
      function teamCentresX(side){return side?right-w*.22:x+w*.22;}
      const teamCentres = [x + w * .22, right - w * .22];
      for (const [side, name] of [m.home, m.away].entries()) {
        const xx = teamCentres[side], color = teamColors[side];
        crest(ctx, name, xx, 465, 55, color);
        text(spec.localizedNames?.[name] || name, xx, 539, 32, '#ffffff', 'center', w / 2 - 42);
        ctx.fillStyle = color; ctx.fillRect(xx - 27, 560, 54, 4);
        text(score[side], mid + (side ? 62 : -62), 469, 101, '#fff', 'center', 100);
      }
      text('–', mid, 469, 36, '#b6cade', 'center');
      ctx.fillStyle = 'rgba(210,230,255,.17)';
      ctx.fillRect(x + 24, 581, w - 48, 1);
      const penaltiesVisible = hasShootout && t >= tPlayEnd;
      if (penaltiesVisible) {
        const shown = t >= tFT ? shootout.length : clamp(Math.floor((t-tPens)/kickPace),0,shootout.length);
        const attempts = [0,1].map(side => shootout.slice(0,shown).filter(k=>k.side===side));
        const totals = shown || shootoutScore.length !== 2 ? attempts.map(a=>a.filter(k=>k.scored).length) : shootoutScore;
        text(tr ? 'SERİ PENALTILAR' : 'PENALTY SHOOT-OUT',mid,604,19,'#d3deeb','center',155);
        text(totals.join(' – '),mid,632,26,th.accent,'center',145);
        for(const [side,row] of attempts.entries()) {
          const step = Math.min(28, 270 / Math.max(1,shootout.filter(k=>k.side===side).length));
          for(const [i,k] of row.entries()) {
            const xx = teamCentres[side]+(i-(row.length-1)/2)*step;
            const r = Math.min(9,step*.38);
            ball(ctx,xx,620,r,k.scored?'#61e3a1':'#ff5264',0);
            ctx.beginPath(); ctx.arc(xx+r*.9,620-r*.85,Math.max(4,r*.64),0,Math.PI*2);
            ctx.fillStyle='#141b26'; ctx.fill();
            text(k.scored?'✓':'×',xx+r*.9,620-r*.85,Math.max(9,r*1.3),k.scored?'#72ffad':'#ff5b70','center',20);
          }
        }
      }
      const feedTop = penaltiesVisible ? 680 : 598;
      ctx.fillRect(mid,feedTop,1,836-feedTop);
      for (const [side, series] of feed.entries()) {
        const shown = series.filter(event => tick(event) <= minute + 1e-7);
        const left = x + 26 + side * w / 2;
        const rowH = Math.min(34, (843-feedTop) / Math.max(1, shown.length));
        for (const [i, event] of shown.entries()) {
          const yy = feedTop + 9 + i * rowH, size = Math.min(24, rowH * .83);
          text((event.extraTime || finished || event.min <= 90) ? eventMinute(event.min,event.added) : eventMinute(90,event.min-90), left, yy, size, '#bacbdd', 'left', 57);
          ctx.save(); ctx.translate(left + 57, yy);
          if (event.type === 'goal') goalIcon(ctx, event, 0, 0, Math.min(11, rowH * .34), teamColors[side], .28);
          else eventIcon(ctx, event, Math.min(19, rowH * .78), teamColors[side]);
          ctx.restore();
          const names = {
            yellow: tr ? 'Sarı kart' : 'Yellow card',
            'second-yellow': tr ? 'İkinci sarı' : 'Second yellow',
            red: tr ? 'Kırmızı kart' : 'Red card',
            'penalty-miss': tr ? 'Penaltı kaçtı' : 'Missed penalty'
          };
          const label = event.type === 'penalty-miss' && event.player ? event.player + ' · ' + names[event.type]
            : event.type === 'goal'
            ? (event.scorer || (tr ? 'Gol' : 'Goal')) + (event.kind === 'own-goal' ? (tr ? ' (KK)' : ' (OG)') : '')
            : event.player || names[event.type];
          text(label, left + 81, yy, size, '#fff', 'left', w / 2 - 123);
        }
      }

      panel(883, 224);
      text('MOMENTUM', x + 25, 911, 26, th.accent);
      const left = x + 25, grid = w - 50, base = 1002;
      ctx.fillStyle = 'rgba(255,255,255,.17)'; ctx.fillRect(left, base, grid, 2);
      const graphX = m => left + m * grid / lastMinute;
      pulse(ctx, p.story.momentum, Math.min(minute, p.story.graphEnd ?? lastMinute), graphX, left, grid, base, 47, teamColors);
      const ticks = (extra ? [0,15,30,45,60,75,90,105,120] : [0,15,30,45,60,75,90]).map(m => [chartMinute(m),m+'′']);
      if (extra) {
        ticks[ticks.length-1]=[lastMinute,eventMinute(120,extraSecond)];
        ctx.fillStyle=hexA(th.accent,.7); ctx.fillRect(graphX(regulationEnd),base-53,2,106);
      } else if (finished && addedSecond) ticks[ticks.length-1]=[lastMinute,eventMinute(90,addedSecond)];
      for (const [m, label] of ticks) {
        const xx = graphX(m);
        ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(xx, base - 53, 1, 106);
        text(label, xx, 1081, 20, '#c0d0de', 'center');
      }
      for (const goal of p.story.goals) if (tick(goal) <= minute + 1e-7) {
        const xx = graphX(tick(goal) - (finished ? 0 : .5));
        goalIcon(ctx, goal, xx, base + (goal.side ? 57 : -57), 10, teamColors[goal.side], .28);
      }

      const taken = [[], []];
      for (const goal of p.story.goals) if (tick(goal) <= minute + 1e-7) taken[goal.side].push(graphX(tick(goal)));
      for (const event of p.story.events) if (tick(event) <= minute + 1e-7) {
        const anchor = graphX(tick(event) - (finished ? 0 : .5));
        const xx = markerX(anchor, taken[event.side], 15, left + 7, left + grid - 7);
        ctx.save(); ctx.translate(xx, base + (event.side ? 49 : -49));
        eventIcon(ctx, event, 13, teamColors[event.side]); ctx.restore();
      }

      panel(1125, 377);
      text(finished ? (tr ? 'MAÇ SONU İSTATİSTİKLERİ' : 'FULL-TIME STATISTICS') : extra ? (tr ? '90 DAKİKA İSTATİSTİKLERİ' : '90-MINUTE STATISTICS') : (tr ? 'İSTATİSTİKLER' : 'STATISTICS'), x + 25, 1150, 25, th.accent);
      const rows = [
        ['expected', 'Gol beklentisi (xG)', 'Expected goals (xG)'],
        ['possession', 'Topa sahip olma', 'Possession'],
        ['passes', 'Pas', 'Passes'],
        ['shots', 'Şut', 'Shots'],
        ['onTarget', 'İsabetli şut', 'Shots on target'],
        ['corners', 'Korner', 'Corners'],
        ['offsides', 'Ofsayt', 'Offsides'],
        ['yellow', 'Sarı kart', 'Yellow cards'],
        ['red', 'Kırmızı kart', 'Red cards']
      ];
      for(const row of [['fouls','Faul','Fouls'],['saves','Kurtarış','Saves'],['accuracy','Pas isabeti','Pass accuracy']])
        if(totals[whole].some(side=>Number.isFinite(side[row[0]]))) rows.push(row);
      for (const [i, [key, turkish, english]] of rows.entries()) {
        const yy = 1182 + i * (rows.length>9?305/(rows.length-1):35), a = totals[whole][0][key], b = totals[whole][1][key];
        const format = v => v == null ? '—' : key === 'expected' ? v.toFixed(2) : String(v) + (['possession','accuracy'].includes(key) ? '%' : '');
        const fs=rows.length>9?21:25; text(format(a), left, yy, fs); text(format(b), right - 25, yy, fs, '#fff', 'right');
        text(tr ? turkish : english, mid, yy, fs, '#d2ddec', 'center');
        const frac = a + b ? a / (a + b) : 0;
        rr(ctx, left, yy + 13, grid, 4, 3); ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
        if (a + b) {
          ctx.fillStyle = teamColors[0]; ctx.fillRect(left, yy + 13, grid * frac, 4);
          ctx.fillStyle = teamColors[1]; ctx.fillRect(left + grid * frac, yy + 13, grid * (1 - frac), 4);
        }
      }

    }

    function drawFrame(ctx, t, cover) {
      t = clamp(t, 0, duration);
      ctx.save();
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
      background(ctx, t);
      if(!single&&!cover&&decisions.length&&t>=boardEnd){
        decisionBoard(ctx,t);ctx.restore();return;
      }
      if (single) {
        singleDraw(ctx, t);
        if (!finished) footer(ctx, t, 1551);
      }
      else {
        if (cover || spec.safeFraming) {
          // Keep all ten rows, the logos and the footer clear of portrait platform overlays.
          ctx.translate(68, 178);
          ctx.scale(.78, .78);
        }
        header(ctx, t, cover);
        clockBar(ctx, t, cover);
        if (mixed) mixedRows(ctx, t);
        else for (let i = 0; i < n; i++) row(ctx, t, i);
        htBanner(ctx, t);
        ftBanner(ctx, t);
        footer(ctx, t);
      }
      ctx.restore();
    }
    const draw = (ctx, t) => drawFrame(ctx, t, false);
    const drawCover = ctx => drawFrame(ctx, timeOf(1) + minuteDuration * 1e-7, true);

    /* Audio: whistles, goals, crowd intensity per second (mean pressure of the visible matches). */
    const cues = [{t:tGame,kind:'whistleStart'},{t:tHT,kind:'whistleHalf'},{t:tH2,kind:'whistleStart'},{t:tRegEnd,kind:'whistleFull'}];
    if (extra) cues.push({t:tExtra,kind:'whistleStart'},{t:tExtraHalf,kind:'whistleHalf'},
      {t:tExtraSecond,kind:'whistleStart'},{t:tPlayEnd,kind:'whistleFull'});
    if (shootout.length) shootout.forEach((kick,i)=>{
      cues.push({t:tPens+i*kickPace,kind:'whistleRestart'});
      if (kick.scored) cues.push({t:tPens+(i+1)*kickPace,kind:'goal',side:kick.side,row:0});
    });
    for (const g of goalTimes) cues.push({ t: g.t, kind: 'goal', side: g.side, row: g.row });
    cues.sort((a, b) => a.t - b.t);
    const intensity = [];
    for (let s = 0; s <= Math.ceil(duration); s++) {
      if (s < tGame) { intensity.push(0.35); continue; }
      if (s > tFT) { intensity.push(0.45); continue; }
      if (isBreak(s)) { intensity.push(0.28); continue; }
      const mm = minuteAt(s); let v = 0;
      for (const p of preds) v += Math.abs(pressureAt(p.story.momentum, mm));
      intensity.push(clamp(0.3 + 0.7 * v / n, 0, 1));
    }
    return { duration, draw, drawCover, cues, intensity, matchClock, addedTime: [addedFirst, addedSecond], sections: { intro: [0, tGame], game: [tGame, tFT], halfTime: [tHT, tH2], ft: [tFT, duration] }, speed: SP, theme: th };
  }

  return { createShow, W, H };
});
