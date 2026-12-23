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
  // Keep the kit hues, but separate text luminance from its outline at phone sizes.
  function statInk([edge,fill]){
    const rgb=hex=>[16,8,0].map(n=>(parseInt(hex.slice(1),16)>>n)&255);
    const luminance=channels=>channels.reduce((sum,v,i)=>{
      const x=v/255;
      return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0);
    function tone(hex,min,max){
      const base=rgb(hex),level=luminance(base);
      if(level>=min&&level<=max)return hex;
      const lighter=level<min,target=lighter?min:max;
      let lo=0,hi=1,result;
      for(let i=0;i<10;i++){
        const mix=(lo+hi)/2;
        result=base.map(x=>Math.round(x+((lighter?255:0)-x)*mix));
        if((luminance(result)<target)===lighter)lo=mix;else hi=mix;
      }
      return '#'+result.map(x=>x.toString(16).padStart(2,'0')).join('');
    }
    return {number:tone(fill,.49,1),outline:tone(edge,.045,.115),
      rim:tone(edge,.095,1),core:tone(fill,.045,1)};
  }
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
    const pressureTheme = spec.layout==='single' && spec.singleView==='pressure' && P.competitionFor(preds[0].match.league)?.theme;
    const th = pressureTheme || spec.theme || P.theme(preds[0].match.league && preds[0].match.league.name);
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
        const post=!single&&story.post?{...story.post,goals:story.goals.filter(g=>g.min>90)}:story.post;
        return {...p,story:{...story,post,goals:story.goals.filter(g=>extra||g.min<=90).map(map),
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
    const tH2 = tHT + Math.max(single&&spec.singleView==='pressure'?1.85:1.1, T_HT / SP), tReg2 = tH2 + 45 * minuteDuration;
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
      const normal=finished&&!single&&p.match.score?p.match.score:P.scoreAt(p.story,p.story.endMinute||regulationEnd);
      const full=normal.map((n,i)=>n+(after.goals||[]).filter(g=>g.side===i).length);
      const kicks=after.shootoutScore?.length===2?after.shootoutScore:[0,1].map(i=>pens.filter(k=>k.side===i&&k.scored).length);
      const prior=p.replaySource?.replay?.fixture?.videoTie?.prior||[0,0];
      const deciding=hasPens?kicks:full.map((v,i)=>v+prior[i]);
      const winner=deciding[0]===deciding[1]?'':deciding[0]>deciding[1]?p.match.home:p.match.away;
      const line=["90′  "+normal.join('–')];
      if(after.extraTime)line.push("120′  "+full.join('–'));
      if(hasPens)line.push((tr?'PEN.  ':'PENS  ')+kicks.join('–'));
      return {winner,line:line.join('   ·   '),match:p.match,normal,full,kicks,pens,hasPens,after};
    }
    // Each tie owns its time on the common video clock. Seeking or exporting
    // a frame must show exactly the same kicks as playing through to it.
    const decisions=finished&&single?[]:preds.map(finishInfo).filter(Boolean);
    const pace=Math.max(1.36,2.1/SP), reveal=pace*.52;
    let duration=boardEnd;
    const endings=single?[]:decisions.map(d=>{
      const row=preds.findIndex(p=>p.match===d.match);
      const start=duration, goals=d.after.goals||[];
      const extraStart=start+1.45, step=Math.max(1.2,1.7/SP);
      const extraEnd=d.after.extraTime?extraStart+Math.max(1,goals.length)*step+.95:start;
      const firstKick=extraEnd+(d.hasPens?1.65:0);
      const result=firstKick+d.pens.length*pace;
      duration=result+3.35;
      return {...d,row,start,extraStart,extraEnd,step,goals,firstKick,result,end:duration};
    });
    function decisionBoard(ctx,t){
      const d=endings.find(e=>t<e.end)||endings.at(-1);
      const {match,pens,normal,full,after,goals}=d;
      const group=groups.find(g=>g.indices.includes(d.row));
      const comp=group?.competition||P.competitionFor(match.league);
      const badge=group?.logo||leagueLogo;
      const names=[match.home,match.away], display=names.map(n=>spec.localizedNames?.[n]||n);
      const x=486,left=68,w=836, cols=[276,696], mint='#70f2c3',red='#ff697b',white='#f6f9ff',gray='#b6c7d9';
      const local=(a,b)=>tr?a:b, panel='#081223ed';
      const final=t>=d.result, inPens=d.hasPens&&t>=d.extraEnd;
      const k=Math.floor((t-d.firstKick)/pace),kick=inPens?pens[k]:null;
      const age=t-d.firstKick-k*pace, resolved=kick&&age>=reveal;
      const shown=final?pens.length:clamp(k+(resolved?1:0),0,pens.length);
      const taken=pens.slice(0,shown), sides=[0,1].map(i=>taken.filter(p=>p.side===i));
      const score=final?d.kicks:sides.map(s=>s.filter(p=>p.scored).length);
      const hits=goals.slice(0,clamp(Math.floor((t-d.extraStart)/d.step)+1,0,goals.length));
      const running=normal.map((v,i)=>v+hits.filter(g=>g.side===i).length);
      const box=(xx,y,b,h,r,color)=>{rr(ctx,xx,y,b,h,r);ctx.fillStyle=color;ctx.fill()};
      const label=(str,xx,y,size,color=white,max=760,align='center')=>{
        ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;
        ctx.fillText(fit(ctx,String(str),max,size,22),xx,y);
      };
      const person=p=>typeof p==='string'?p:p?.name||'';
      const mark=(xx,y,ok)=>{
        ctx.beginPath();ctx.arc(xx,y,18,0,Math.PI*2);ctx.fillStyle=ok?mint:red;ctx.fill();
        ctx.strokeStyle='#071324';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
        if(ok){ctx.moveTo(xx-9,y);ctx.lineTo(xx-3,y+6);ctx.lineTo(xx+9,y-7)}
        else{ctx.moveTo(xx-6,y-6);ctx.lineTo(xx+6,y+6);ctx.moveTo(xx+6,y-6);ctx.lineTo(xx-6,y+6)}
        ctx.stroke();
      };
      ctx.save();
      const enter=clamp((t-d.start)/.32,0,1);
      ctx.translate(0,24*(1-enter)**2);
      if(badge?.width)leagueBadge(ctx,left,226,82,badge);
      label(up(comp?.[lang]||match.league?.name||title,lang),badge?.width?168:left,251,43,white,620,'left');
      label(sub,badge?.width?168:left,295,26,mint,610,'left');
      if(endings.length>1)label((endings.indexOf(d)+1)+' / '+endings.length,866,268,30,gray,92);
      box(left,340,w,366,32,panel);
      const phase=inPens?local('SERİ PENALTILAR','PENALTY SHOOT-OUT'):local('UZATMA','EXTRA TIME');
      label(phase,x,395,35,mint);
      names.forEach((name,i)=>{
        crest(ctx,name,cols[i],514,74,themeColors[i]);
        label(upName(display[i]),cols[i],631,39,white,365);
      });
      const tally=inPens?score:running;
      const pop=resolved?Math.max(0,1-(age-reveal)/.28):0;
      label(tally[0]+' – '+tally[1],x,514,78+pop*9,white,240);
      box(left+36,677,w-72,2,0,'#30405a');
      const timeLine=['90′   '+normal.join('–')];
      if(after.extraTime&&(inPens||final))timeLine.push('120′   '+full.join('–'));
      if(inPens&&final)timeLine.push('PEN.   '+score.join('–'));
      label(timeLine.join('     ·     '),x,734,37,white);
      box(left,785,w,456,26,panel);
      if(inPens&&pens.length){
        // Scroll both columns together during sudden death. Each new pair
        // stays aligned even if the match finishes before the second kick.
        const count=Math.max(5,...sides.map((s,side)=>s.length+Number(!!kick&&!resolved&&kick.side===side)));
        const first=Math.max(0,count-6);
        for(let i=0;i<6;i++){
          const index=first+i,y=829+i*66;
          if(index>=count)break;
          label(index+1,x,y,27,gray,48);
          cols.forEach((cx,side)=>{
            const item=sides[side][index], waiting=kick&&!resolved&&kick.side===side&&index===sides[side].length;
            const active=waiting||(resolved&&item===kick);
            const color=waiting?'#ffdb83':item?.scored?mint:red;
            box(cx-179,y-28,358,56,10,active?hexA(color,.18):'#132037');
            const xx=cx-148;
            if(item)mark(xx,y,item.scored);
            else{ctx.beginPath();ctx.arc(xx,y,13,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle=waiting?color:'#50627a';ctx.stroke()}
            if(item||waiting)label(person((item||kick).player)||display[side],cx-115,y,31,active?color:white,280,'left');
          });
        }
      }else if(!inPens&&goals.length){
        hits.slice(-5).forEach((g,i)=>{
          const y=850+i*80;
          crest(ctx,names[g.side],133,y,26,themeColors[g.side]);
          label(eventMinute(g.min,g.added),230,y,33,mint,110);
          label(person(g.scorer)||display[g.side],313,y,37,white,537,'left');
        });
        if(!hits.length)label(local('UZATMA BAŞLIYOR','EXTRA TIME BEGINS'),x,1000,42);
      }else{
        label(inPens?local('PENALTI SONUCU','SHOOT-OUT RESULT'):local('UZATMADA GOL YOK','NO GOALS IN EXTRA TIME'),x,951,34,gray);
        label((inPens?score:full).join(' – '),x,1057,94);
      }
      const color=final?mint:resolved?(kick.scored?mint:red):'#ffdb83';
      box(left,1260,w,155,24,panel);
      const verdict=final?(d.winner?local('KAZANAN','WINNER'):local('MAÇ SONU','FULL TIME')):kick?(resolved?(kick.scored?local('GOL','GOAL'):kick.saved?local('KURTARIŞ','SAVED'):local('KAÇTI','MISSED')):local('PENALTI ATIŞI','UP TO TAKE')):inPens?local('SERİ BAŞLIYOR','SHOOT-OUT BEGINS'):phase;
      label(verdict,x,1300,31,color);
      const winner=names.indexOf(d.winner);
      const detail=final&&winner>=0?display[winner]:kick?(person(kick.player)||display[kick.side]):inPens?local('İlk atış','First kick'):hits.length?local('Uzatma golü','Extra-time goal'):local('90 dakika tamamlandı','End of regulation');
      const highlight=final?winner:kick?.side;
      if(highlight>=0)crest(ctx,names[highlight],146,1340,43,mint);
      label(detail,x,1361,49,white,560);
      if(kick&&!resolved)box(left+36,1400,(w-72)*age/reveal,5,2,color);
      if(spec.logo?.width)avatar(ctx,spec.logo,x-59,1481);
      label('next90sim',spec.logo?.width?x+45:x,1481,41);
      ctx.restore();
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
      const minute = minuteAt(t), sc = p.story.summaryOnly ? p.score : t < tGame ? [0, 0] : P.scoreAt(p.story, minute + 1e-7);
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
      if(p.story.summaryOnly){
        ctx.fillStyle='#fff';ctx.font=font(28);ctx.textAlign='center';
        ctx.fillText(tr?'MAÇ SONU':'FULL TIME',cx0+cw/2,cy);ctx.restore();return;
      }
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
      if (finished) return;
      ctx.save();
      if (t >= tFT && !finished && !single) { // full-time call to action, in place of a separate outro
        ctx.globalAlpha = clamp((t - tFT - 0.35) / 0.3, 0, 1); ctx.fillStyle = '#fff'; ctx.font = font(36); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tr ? 'SENİN TAHMİNİN NE? YORUMLARA YAZ!' : 'WHAT IS YOUR PREDICTION? COMMENT BELOW!', 540, 1722); ctx.globalAlpha = 1;
      } ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = font(24, '600'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tr ? '+18 · İSTATİSTİKSEL TAHMİNDİR · KESİN SONUÇ DEĞİLDİR' : '18+ · STATISTICAL PREDICTION · NOT A RESULT', single ? 486 : 540, y);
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
      const whole = Math.min(totals.length - 1, Math.floor(minute + 1e-7)), score = p.story.summaryOnly ? p.score : P.scoreAt(p.story, minute + 1e-7);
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

      if(p.story.summaryOnly){text(tr?'YALNIZCA MAÇ SONUCU':'FINAL SCORE ONLY',mid,740,26,th.accent,'center');return}
      panel(883, 224);
      text(finished&&!p.story.points.length?(tr?'MAÇ AKIŞI':'MATCH EVENTS'):'MOMENTUM', x + 25, 911, 26, th.accent);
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

    // The presentation clock may pause, but all data stays on the shared match clock.
    const pressureView = single && spec.singleView === 'pressure';
    const story = preds[0].story;
    const kits = [0,1].map(i=>spec.kits?.[i] || [teamColors[i],i?'#edbe42':'#ec476f']);
    const statColors=pressureView?kits.map(statInk):null;
    const timed = e=>({...e,tick:e.tick??(chartMinute(e.min)+(e.added||0))});
    const reviews=[];
    if(pressureView) for(const raw of story.reviews||[]){
      const e=timed(raw);
      if(![0,1].includes(e.side)||!Number.isFinite(e.tick)||e.tick<0||e.tick>lastMinute) continue;
      if(e.allowed){
        const goal=story.goals.find(g=>g.side===e.side&&g.min===e.min&&(g.added||0)===(e.added||0));
        if(!goal)continue;
        e.tick=tick(goal);e.player=goal.scorer||e.player;
      }
      if(!reviews.some(r=>r.tick===e.tick&&r.side===e.side))reviews.push({...e,type:'var',at:timeOf(e.tick)});
    }
    reviews.sort((a,b)=>a.at-b.at);
    const reviewLength=5.2,decisionAt=3.45;
    const incidents3D=pressureView?[...feed.flat(),...(story.events||[]).filter(e=>e.type==='sub'),...reviews.filter(r=>!r.allowed)].sort((a,b)=>tick(a)-tick(b)):[];
    const shots3D=pressureView?(story.shots||[]).map(timed):[];
    const heat=Array.from({length:17},()=>new Float32Array(49));
    if(pressureView){
      // With no shot coordinates, show time-integrated pressure by depth only.
      for(let j=0;j<=16;j++)for(let i=0;i<=48;i++){
        const u=i/48,v=j/16;
        if(shots3D.length){
          for(const s of shots3D){
            const dx=u-(s.side?1-s.x:s.x),dy=v-(s.side?1-s.y:s.y);
            heat[j][i]+=(.32+s.xg)*Math.exp(-160*dx*dx-58*dy*dy);
          }
        }else{
          for(let m=1;m<=lastMinute;m++){
            const a=pressureAt(story.momentum,m);
            heat[j][i]+=Math.abs(a)*Math.exp(-65*(u-.5-.41*a)**2);
          }
        }
      }
      const peak=Math.max(.001,...heat.map(row=>Math.max(...row)));
      for(const row of heat)for(let i=0;i<row.length;i++)row[i]*=57/peak;
    }
    function drawPitch(c,t,power,flat,final){
      const edge=v=>(flat||final) ? .5 :clamp(.5+.387*power+(.064-.034*Math.abs(power))*Math.sin(v*6+t*2.7)+.025*Math.cos(v*10-t*2),.055,.945);
      function height(u,v){
        if(flat)return 0;
        if(final){
          const x=u*48,y=v*16,i=Math.min(47,Math.floor(x)),j=Math.min(15,Math.floor(y));
          const lerp=row=>row[i]+(row[i+1]-row[i])*(x-i);
          return lerp(heat[j])*(1-y+j)+lerp(heat[j+1])*(y-j);
        }
        // A broad lifting front travels with the attacking side. Keep the top edge below the labels.
        const strength=Math.abs(power),r=(u-edge(v)+.065*power)/(.145+.04*strength);
        const ridge=(14+66*strength)*(1+.48*Math.sin(Math.PI*v))*
          Math.exp(-r*r)*(.92+.08*Math.cos(v*6+u*3+t*2));
        return Math.min(42+152*v,4+ridge*(.4+.6*Math.sin(v*Math.PI*.77))+6*Math.sin(u*10+v*3-t*3)+3*Math.sin(u*15-v*11+t*2));
      }
      // Interpolate between ordered heights so a wave cannot fold over a stripe.
      const point=(u,v)=>{
        const top=height(u,0),bottom=height(u,1);
        const middle=Math.min(top+74,Math.max(bottom-74,height(u,.5)));
        const lift=v<.5?top+2*v*(middle-top):middle+(2*v-1)*(bottom-middle);
        return [44+584*u,496+182*v-lift];
      };
      function curve(fn,n=48){
        c.beginPath();
        for(let i=0;i<=n;i++){const [u,v]=fn(i/n);c.lineTo(...point(u,v));}
      }
      c.save();c.fillStyle='#050b15';c.fillRect(44,500,584,189);
      // One continuous screen-space boundary shared by all six stripes.
      // Extend beyond both edges, including the trough below a raised front.
      const boundary=[];
      for(let i=0;i<=96;i++){
        const v=i/96;
        const [x,y]=point(edge(v),v);
        boundary.push([x,Math.max(y,(boundary.at(-1)?.[1]??400)+.25)]);
      }
      for(let k=0;k<6;k++){
        const a=k/6,b=(k+1)/6;
        curve(u=>[u,a]);
        for(let i=48;i>=0;i--)c.lineTo(...point(i/48,b));
        c.closePath();c.save();c.clip();
        c.fillStyle=kits[0][k%2];c.fillRect(43,410,588,290);
        c.beginPath();c.moveTo(boundary[0][0],405);
        for(const [x,y] of boundary)c.lineTo(x,y);
        c.lineTo(boundary.at(-1)[0],700);c.lineTo(629,700);c.lineTo(629,405);c.closePath();
        c.fillStyle=kits[1][k%2];c.fill();
        const light=c.createLinearGradient(44,0,628,0);
        for(let i=0;i<=24;i++){
          const u=i/24,v=(a+b)/2,slope=height(Math.min(1,u+.02),v)-height(Math.max(0,u-.02),v);
          light.addColorStop(u,slope>0?'rgba(255,255,255,'+Math.min(.26,slope*.028)+')':'rgba(2,7,25,'+Math.min(.38,.055-slope*.035)+')');
        }
        c.fillStyle=light;c.fillRect(43,410,588,290);c.restore();

      }
      function mark(fn,n=32){
        curve(fn,n);c.strokeStyle='rgba(5,18,39,.49)';c.lineWidth=2;c.stroke();
        c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.05;c.stroke();
      }
      for(const k of [0,1]){
        const side=u=>k?1-u:u;
        mark(v=>[k,v]);mark(u=>[u,k],60);
        for(const [w,h] of [[.157,.297],[.052,.135]]){
          mark(v=>[side(w),.5-h+2*h*v]);
          for(const sign of [-1,1])mark(u=>[side(w*u),.5+sign*h],12);
        }
        mark(z=>[side(.105+.087*Math.cos(1.82*(z-.5))),.5+.135*Math.sin(1.82*(z-.5))]);
        c.fillStyle='#fff';c.beginPath();c.arc(...point(side(.105),.5),1.8,0,7);c.fill();
      }
      mark(v=>[.5,v]);mark(z=>[.5+.087*Math.cos(2*Math.PI*z),.5+.135*Math.sin(2*Math.PI*z)],60);
      c.restore();
    }
    function fieldFrame(c,t,review,cover){
      const m=preds[0].match,names=[m.home,m.away],clock=minuteAt(t);
      const pending=review&&review.age<decisionAt;
      const mm=pending?Math.max(0,review.tick-.0001):clock+1e-7;
      const score=story.summaryOnly?preds[0].score:P.scoreAt(story,mm),shown=incidents3D.filter(e=>tick(e)<=mm);
      const flat=isBreak(t)||(extra&&t>=tExtraHalf&&t<tExtraSecond),final=t>=tFT;
      const en=(a,b)=>tr?a:b,ink='#f8faff',muted='#bcc9db',mint='#74eac6',rule='#354259';
      const text=(s,x,y,z,col=ink,align='center',max=580,stroke=null)=>{
        c.textBaseline='middle';c.textAlign=align;c.font=font(z);
        if(stroke){c.strokeStyle=stroke;c.lineWidth=1.95;c.lineJoin="round";c.strokeText(String(s),x,y,max)}
        c.fillStyle=col;c.fillText(String(s),x,y,max);
      };
      const box=(x,y,w,h,col,r=0)=>{c.fillStyle=col;rr(c,x,y,w,h,r);c.fill()};
      const label=e=>e.scorer?.name||e.scorer||e.player?.name||e.player||'';
      const stamp=e=>eventMinute(e.min,e.added);
      const badge=(e,x,y,r)=>{
        c.save();c.translate(x,y);
        if(e.type==='goal')goalIcon(c,e,0,0,r,kits[e.side][0],.28);
        else if(e.type==='var'){box(-10,-7,20,14,'#ff6571',2);text('VAR',0,0,10,'#081126')}
        else eventIcon(c,e,r*1.82,kits[e.side][0]);
        c.restore();
      };
      // Keep header and footer inside the shared Reels / Shorts viewport.
      background(c,t);
      if(cover)profileInset(c);
      c.save();c.scale(1.5,1.5);c.translate(0,24);
      const glow=c.createRadialGradient(312,202,8,312,202,470);
      glow.addColorStop(0,hexA(th.accent,.22));glow.addColorStop(1,hexA(th.accent,0));
      box(0,0,720,690,glow);
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(-10,290+i*30);c.quadraticCurveTo(320,70+i*29,730,260+i*30);
        c.lineWidth=4;c.strokeStyle=hexA(th.accent,.09);c.stroke();
      }
      box(34,182,604,282,'rgba(5,12,26,.82)',16);
      if(leagueLogo)leagueBadge(c,44,125,42);
      text(up(title,lang),leagueLogo?96:44,137,25,th.accent,'left',300);
      text(spec.subtitle||sub,leagueLogo?96:44,162,16,ink,'left',300);
      text([spec.dateLabel,spec.roundLabel].filter(Boolean).join(' · '),628,125,15,muted,'right',224);
      if(spec.logo?.width){c.save();c.translate(628,158);c.scale(.53,.53);avatar(c,spec.logo,0,0);c.restore()}
      text('next90sim',585,158,21,ink,'right');
      box(44,183,584,1,rule);
      for(const k of [0,1]){
        const x=k?514:158,[fill,edge]=kits[k];
        crest(c,names[k],x,225,34,fill);
        text(upName(spec.localizedNames?.[names[k]]||names[k]),x,277,24,ink,'center',204);
        box(x-57,293,57,4,fill);box(x,293,57,4,edge);
        text(score[k],k?386:286,253,69,ink,'center',79);
        const rows=shown.filter(e=>e.side===k&&e.type!=='sub');
        // Balance actual line heights, including a second line for VAR / missed kicks.
        const special=e=>e.type==='var'?en('VAR · GOL İPTAL','VAR · NO GOAL'):e.type==='penalty-miss'?en('PENALTI KAÇTI','MISSED PENALTY'):'';
        const weight=list=>list.reduce((n,e)=>n+(special(e)?1.78:1),0);
        let cols=[rows];
        if(rows.length>6){
          let cut=1,best=Infinity;
          for(let i=1;i<rows.length;i++){
            const size=Math.max(weight(rows.slice(0,i)),weight(rows.slice(i)));
            if(size<best){best=size;cut=i}
          }
          cols=[rows.slice(0,cut),rows.slice(cut)];
        }
        const narrow=cols.length===2,dy=Math.min(22,128/Math.max(1,...cols.map(weight)));
        cols.forEach((list,col)=>{
          const left=44+k*300+col*145+(narrow?0:20);
          if(col)box(left-3,309,1,122,rule);
          let y=317;
          for(const e of list){
            const z=Math.min(narrow?16:19,dy*.85);
            badge(e,left+9,y,Math.min(7,dy*.34));
            text(stamp(e),left+57,y,z*.88,muted,'right',31);
            const suffix=e.kind==='own-goal'?en(' (KK)',' (OG)'):e.kind==='penalty'?' (P)':'';
            const what={yellow:en('Sarı kart','Yellow'),red:en('Kırmızı kart','Red'),'second-yellow':en('İkinci sarı','2nd yellow'),goal:en('Gol','Goal')};
            text((label(e)||what[e.type]||'—')+suffix,left+62,y,z,ink,'left',narrow?79:192);
            if(special(e)){
              text(special(e),left+26,y+dy*.76,Math.min(14,z*.82),'#ff919b','left',narrow?114:190);
              y+=dy*.78;
            }
            y+=dy;
          }
        });
      }
      text('–',336,252,35,muted);box(291,190,90,28,mint,5);
      text(final?en('MS','FT'):flat?en('İY','HT'):matchClock(t),336,204,21,'#0a1924','center',86);
      box(336,309,1,127,rule);
      if(story.summaryOnly){text(en('YALNIZCA MAÇ SONUCU','FINAL SCORE ONLY'),336,401,23,muted);c.restore();return}
      // Animate the run-up without advancing the real event, score or momentum trace.
      const signal=pressureAt(story.momentum,Math.min(mm,story.graphEnd??lastMinute));
      let impulse=0;
      for(const e of shots3D){
        const age=mm-e.tick;
        if(age>=0&&age<3)impulse+=(e.side?-1:1)*(.12+.32*e.xg)*Math.exp(-age);
      }
      const attack=shown.filter(e=>['goal','penalty-miss','var'].includes(e.type)).at(-1);
      if(attack&&mm-tick(attack)<2){
        const boost=.86*Math.exp(-(mm-tick(attack))*1.6);
        impulse+=((attack.side?-1:1)-signal)*boost;
      }
      let power=clamp(signal+impulse,-1,1);
      if(!flat&&!final){
        const period=x=>x<=split?0:x<=regulationEnd?1:x<=extraSplit?2:3;
        let strongest=0,target=0;
        for(const e of incidents3D){
          if(e.type!=='goal'&&e.type!=='var')continue;
          const when=tick(e),delta=when-mm;
          if(delta>3.6||delta< -1.55||period(when)!==period(mm))continue;
          const u=1-Math.abs(delta)/(delta>0?3.6:1.55);
          const weight=u*u*(3-2*u);
          if(weight>strongest){strongest=weight;target=e.side?-1:1}
        }
        power+=(target-power)*strongest;
      }
      const tag=review?en('GOL KONTROLÜ','GOAL CHECK'):final?(shots3D.length?en('ŞUT YOĞUNLUĞU','SHOT DENSITY'):en('BASKI YOĞUNLUĞU','PRESSURE DENSITY')):
        flat?en('DEVRE ARASI','HALF TIME'):Math.abs(power)<.16?en('DENGELİ OYUN','EVEN PLAY'):
        (spec.localizedNames?.[names[+(power<0)]]||names[+(power<0)])+en(' BASKISI',' PRESSURE');
      c.save();c.translate(0,118);c.scale(1,.755);drawPitch(c,t,power,flat,final);c.restore();
      text(up(tag,lang),44,448,17,muted,'left',242);
      const latest=shown.at(-1);
      const resultColor=pending?'#ffdc79':review?.allowed?mint:'#ff7581';
      if(review){
        const state=review.age<.85?en('Gol','Goal'):pending?en('VAR inceliyor','VAR checking'):review.allowed?en('VAR onayladı','VAR confirmed'):en('VAR iptal etti','VAR disallowed');
        text([review.player,state].filter(Boolean).join(' · '),628,448,18,resultColor,'right',328);
      }else if(!flat&&!final&&latest&&mm-tick(latest)<3){
        const activity={goal:en('GOL','GOAL'),sub:en('Değişiklik','Substitution'),yellow:en('Sarı kart','Yellow card'),red:en('Kırmızı kart','Red card'),'second-yellow':en('İkinci sarı','Second yellow'),'penalty-miss':en('Penaltı kaçtı','Missed penalty'),var:en('Gol iptal','No goal')};
        text([label(latest),activity[latest.type]].filter(Boolean).join(' · '),628,448,18,ink,'right',325);
      }else text(final?en('MAÇ SONU','FULL TIME'):flat?'':t<tHT?en('1. YARI','1ST HALF'):extra&&t>=tRegEnd?en('UZATMALAR','EXTRA TIME'):en('2. YARI','2ND HALF'),628,448,17,muted,'right');
      c.translate(0,-43);
      if(review&&review.age>=.85){
        box(44,508,584,177,'#040a17aa');box(115,503,442,144,'#09162a',11);box(134,503,404,3,resultColor);
        if(pending){
          c.strokeStyle=resultColor;c.lineWidth=3;rr(c,147,542,79,54,6);c.stroke();
          text('VAR',187,569,28,resultColor);box(185,596,4,11,resultColor);box(170,606,34,3,resultColor);
        }else{
          c.lineWidth=5;c.strokeStyle=resultColor;c.beginPath();c.arc(187,570,32,0,Math.PI*2);c.stroke();
          c.beginPath();
          if(review.allowed){c.moveTo(171,570);c.lineTo(182,581);c.lineTo(203,558)}
          else{c.moveTo(174,557);c.lineTo(200,583);c.moveTo(174,583);c.lineTo(200,557)}
          c.stroke();
        }
        text(pending?en('GOL KONTROLÜ','GOAL CHECK'):en('VAR KARARI','VAR DECISION'),252,535,17,resultColor,'left');
        text(pending?en('İNCELENİYOR','CHECKING'):review.allowed?en('GOL ONAYLANDI','GOAL CONFIRMED'):en('GOL İPTAL','GOAL DISALLOWED'),252,568,32,ink,'left',292);
        text(stamp(review)+'  '+(review.player||names[review.side]),252,603,21,muted,'left',290);
        box(144,626,383*clamp((review.age-.85)/(decisionAt-.85),0,1),3,resultColor);
      }else if(flat){
        box(174,552,324,62,'#081426f5',9);
        text(t>=tExtraHalf&&extra?en('UZATMA DEVRE ARASI','EXTRA TIME INTERVAL'):en('İLK YARI SONU','HALF TIME'),336,583,30,mint,'center',304);
      }else if(hasShootout&&t>=tPlayEnd){
        const count=final?shootout.length:clamp(Math.floor((t-tPens)/kickPace),0,shootout.length);
        const taken=shootout.slice(0,count);
        const scores=final&&shootoutScore.length===2?shootoutScore:[0,1].map(k=>taken.filter(e=>e.side===k&&e.scored).length);
        box(64,517,544,132,'#081426f5',9);
        text(en('SERİ PENALTILAR','PENALTY SHOOT-OUT'),336,543,18,muted);
        text(scores.join(' – '),336,578,34);
        for(const k of [0,1]){
          const row=taken.filter(e=>e.side===k),step=Math.min(21,169/Math.max(row.length,1));
          row.forEach((e,i)=>box((k?497:174)+(i-(row.length-1)/2)*step-5,575,Math.min(11,step-1),11,e.scored?mint:'#ff5767',3));
        }
        text(final?(decisions[0]?.winner||''):shootout[count]?.player||'',336,620,22,mint,'center',486);
      }else if(final&&decisions[0]){box(86,604,500,49,'#081426e8',6);text(decisions[0].line,336,628,21,ink,'center',470)}
      const stats=totals[Math.min(totals.length-1,Math.floor(mm))];
      c.translate(0,-14);
      box(38,696,596,111,'#0a1326e8',12);
      if(finished)text(en('MAÇ SONU VERİLERİ','FULL-TIME STATS'),336,715,13,muted);
      // The pitch layout is scaled from 720 units. Snap both borders to physical pixels.
      const scale=c.canvas.width/720;
      function chip(x,y,w,k){
        const {rim,core}=statColors[k];
        const left=Math.round(x*scale),width=Math.round((x+w)*scale)-left;
        const border=Math.round(2*scale),height=Math.round(12*scale);
        if(width<=0)return;
        c.fillStyle=rim;c.fillRect(left/scale,y,width/scale,height/scale);
        if(width>2*border){
          c.fillStyle=core;
          c.fillRect((left+border)/scale,y+border/scale,(width-2*border)/scale,(height-2*border)/scale);
        }
      }
      const metrics=[['possession',en('TOPLA OYNAMA','POSSESSION')],['shots',en('ŞUT','SHOTS')],['onTarget',en('İSABETLİ ŞUT','ON TARGET')],['corners',en('KORNER','CORNERS')],['expected','xG']];
      metrics.forEach(([key,name],j)=>{
        const x=108+j*114,values=stats.map(a=>a[key]),sum=values[0]+values[1];
        text(name,x,736,16,muted,'center',104);
        const frac=values.every(Number.isFinite)&&sum?values[0]/sum:.5;
        values.forEach((v,k)=>{
          const {number,outline}=statColors[k];
          const value=!Number.isFinite(v)?'—':key==='expected'?v.toFixed(2).replace('.',tr?',':'.'):v+(key==='possession'?'%':'');
          text(value,x+(k?26:-26),762,26,number,'center',48,outline);
          const w=(k?1-frac:frac)*88-1,xx=x-44+(k?frac*88+1:0);
          if(w>0&&Number.isFinite(v))chip(xx,780,w,k);
        });
      });
      c.translate(0,-4);box(38,814,596,221,'#090f21e8',12);
      text(finished&&!story.points.length?en('MAÇ AKIŞI','MATCH EVENTS'):'MOMENTUM',44,835,23,th.accent,'left');
      names.forEach((n,k)=>{
        const x=262+k*186;chip(x,830,26,k);
        text(upName(spec.localizedNames?.[n]||n),x+32,835,17,ink,'left',147);
      });
      const base=931,left=55,width=562,at=x=>left+width*x/lastMinute;
      const until=Math.min(mm,story.graphEnd??lastMinute);
      const ticks=[0,15,30,45,60,75,90,...(extra?[105,120]:[])];
      for(const n of ticks){
        const add=n===45?addedFirst:n===90?addedSecond:n===105?extraFirst:n===120?extraSecond:0;
        const end=n===45?split:n===90?regulationEnd:n===105?extraSplit:n===120?lastMinute:chartMinute(n);
        const x=at(end);
        if(add)box(at(end-add),883,add*width/lastMinute,96,'#ffffff12');
        box(x,883,.8,96,rule);text(eventMinute(n,add),x,1022,16,muted);
      }
      for(let k=0;k<2;k++){
        c.save();c.beginPath();c.rect(left-1,k?base:base-49,width+2,49);c.clip();
        c.beginPath();c.moveTo(left,base);
        for(let x=0;x<until;x+=.5)c.lineTo(at(x),base-pressureAt(story.momentum,x)*46);
        c.lineTo(at(until),base-pressureAt(story.momentum,until)*46);
        c.lineTo(at(until),base);c.fillStyle=kits[k][1];c.fill();
        c.lineJoin="round";c.lineWidth=2.5;c.strokeStyle=kits[k][0];c.stroke();c.restore();
      }
      box(left,base,width,1,'#8994aa');box(at(until),882,1,98,ink);
      const taken=[[],[]];
      for(const e of shown){
        const x=markerX(at(tick(e)),taken[e.side],19,50,620);
        taken[e.side].push(x);badge(e,x,e.side?992:869,8);
      }
      if(!finished)text(en('+18 · İSTATİSTİKSEL TAHMİNDİR · KESİN SONUÇ DEĞİLDİR','18+ · STATISTICAL PREDICTION · NOT A RESULT'),336,1049,16,muted);
      c.restore();
    }
    function withReviews(show){
      if(!reviews.length)return show;
      const pauses=reviews.map((e,i)=>({...e,start:e.at+i*reviewLength}));
      const shift=t=>t+reviews.filter(e=>e.at<=t).length*reviewLength;
      function position(time){
        let t=time;
        for(const e of pauses){
          if(time<e.start)break;
          if(time<e.start+reviewLength)return [e.at,{...e,age:time-e.start}];
          t-=reviewLength;
        }
        return [t,null];
      }
      const audio=show.cues.filter(c=>c.kind!=='goal'||!reviews.some(e=>e.allowed&&e.at===c.t&&e.side===c.side)).map(c=>({...c,t:shift(c.t)}));
      for(const e of pauses)audio.push({t:e.start,kind:'goal',row:0,side:e.side},{t:e.start+.85,kind:'whistleFoul'},
        {t:e.start+decisionAt,kind:e.allowed?'goal':'whistleFoul',side:e.side,row:0});
      const length=shift(show.duration);
      return {...show,duration:length,reviews:pauses,cues:audio.sort((a,b)=>a.t-b.t),
        sections:Object.fromEntries(Object.entries(show.sections).map(([k,v])=>[k,v.map(shift)])),
        intensity:Array.from({length:Math.ceil(length)+1},(_,i)=>{const [t,r]=position(i);return r?.age<decisionAt ? .18 :show.intensity[Math.floor(t)]??.4}),
        draw:(ctx,time)=>{const [t,r]=position(time);drawFrame(ctx,t,false,r)},
        matchClock:time=>matchClock(position(time)[0])};
    }
    // The centred 3:4 profile crop of a portrait cover spans y=240..1680.
    function profileInset(ctx){
      ctx.translate(100,211);
      ctx.scale(.88,.88);
    }
    function drawFrame(ctx, t, cover, review=null) {
      t = single&&preds[0].story.summaryOnly ? duration : clamp(t, 0, duration);
      ctx.save();
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
      if(pressureView){fieldFrame(ctx,t,review,cover);ctx.restore();return}
      background(ctx, t);
      if(!single&&!cover&&decisions.length&&t>=boardEnd){
        decisionBoard(ctx,t);ctx.restore();return;
      }
      if (single) {
        if(cover)profileInset(ctx);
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
    for(const d of endings){
      if(d.after.extraTime){
        cues.push({t:d.start+.2,kind:'whistleStart'});
        d.goals.forEach((g,i)=>cues.push({t:d.extraStart+i*d.step,kind:'goal',side:g.side,row:d.row}));
      }
      d.pens.forEach((kick,i)=>{
        const t=d.firstKick+i*pace;
        cues.push({t,kind:'whistleRestart',shootout:true});
        if(kick.scored)cues.push({t:t+reveal,kind:'goal',side:kick.side,row:d.row});
      });
      cues.push({t:d.result+.33,kind:'whistleFull'});
    }
    for (const g of goalTimes) cues.push({ t: g.t, kind: 'goal', side: g.side, row: g.row });
    cues.sort((a, b) => a.t - b.t);
    const intensity = [];
    for (let s = 0; s <= Math.ceil(duration); s++) {
      if (s < tGame) { intensity.push(0.35); continue; }
      if (endings.length&&s>=boardEnd) { intensity.push(.78); continue; }
      if (s > tFT) { intensity.push(0.45); continue; }
      if (isBreak(s)) { intensity.push(0.28); continue; }
      const mm = minuteAt(s); let v = 0;
      for (const p of preds) v += Math.abs(pressureAt(p.story.momentum, mm));
      intensity.push(clamp(0.3 + 0.7 * v / n, 0, 1));
    }
    if(single&&preds[0].story.summaryOnly)return {duration:5,draw,drawCover,cues:[],intensity:()=>0,matchClock:()=>tr?"MS":"FT",addedTime:[0,0],sections:{intro:[0,0],game:[0,0],halfTime:[0,0],ft:[0,5]},speed:SP,theme:th};
    return withReviews({ duration, endings, draw, drawCover, cues, intensity, matchClock, addedTime: [addedFirst, addedSecond], sections: { intro: [0, tGame], game: [tGame, tFT], halfTime: [tHT, tH2], ft: [tFT, duration] }, speed: SP, theme: th });
  }

  return { createShow, W, H };
});
