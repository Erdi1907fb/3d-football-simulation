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
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./predict-engine.js'), require('./predict-concepts.js'), require('./board-fx.js'));
  else root.Next90PredictVideo = factory(root.Next90Predict, root.Next90PredictConcepts, root.Next90BoardFx);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (P, Concepts, BoardFx) {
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
    // A single match also stops for VAR and for chances. The whistle waits for those too, even in the last minute.
    const periodEnd=e=>e.min<=45?split:e.min<=90?regulationEnd:e.min<=105?extraSplit:lastMinute;
    const eventTick=e=>Math.min(periodEnd(e),e.tick??(chartMinute(e.min)+(e.added||0)));
    const stopTicks=single?[...(preds[0].story.reviews||[]),...(preds[0].story.chances||[]),...(preds[0].story.shots||[]),
      ...(preds[0].story.events||[]).filter(e=>e.type==='penalty-miss')].map(eventTick).filter(Number.isFinite):[];
    function closePeriod(start,from,to,added=0) {
      const end=start+(to-from+added)*minuteDuration;
      const last=Math.max(-Infinity,...goalTicks.filter(m=>m>from&&m<=to));
      const stop=Math.max(-Infinity,...stopTicks.filter(m=>m>from&&m<=to));
      return Math.max(end,start+(last-from)*minuteDuration+1.65,start+(stop-from)*minuteDuration+1.2);
    }
    const tHT = closePeriod(tGame,0,split,finished?0:addedFirst);
    // Half time and full time light up every shot so far; the pause is only as long as that needs.
    const MAP={wait:.62,hold:1.35,span:n=>clamp(.07*n,.55,1.5)};
    const mapped=single&&spec.singleView==='pressure'&&!preds[0].story.summaryOnly&&(!finished||(preds[0].story.shots||[]).length>0);
    const shotsUntil=m=>finished?(preds[0].story.shots||[]).filter(s=>eventTick(s)<=m).length:m<=split?12:24;
    const mapLength=count=>count?MAP.wait+MAP.span(count)+MAP.hold:0;
    const tH2 = tHT + Math.max(single&&spec.singleView==='pressure'?1.85:1.1, T_HT / SP, mapped?mapLength(shotsUntil(split))+.25:0), tReg2 = tH2 + 45 * minuteDuration;
    const tRegEnd = closePeriod(tH2,split,regulationEnd,finished||sharedEnd?0:addedSecond);
    const tExtra = extra ? tRegEnd + Math.max(1.5,1.65/SP) : tRegEnd;
    const tExtraHalf = extra ? closePeriod(tExtra,regulationEnd,extraSplit) : tExtra;
    const tExtraSecond = tExtraHalf + (extra ? Math.max(1,1.1/SP) : 0);
    const tPlayEnd = extra ? closePeriod(tExtraSecond,extraSplit,lastMinute) : tRegEnd;
    const tPens = tPlayEnd + (hasShootout ? 1.5 : 0);
    const kickPace = Math.max(.85,1.15/SP);
    const tFT = tPens + shootout.length*kickPace;
    const fullMap=mapped&&!hasShootout;
    const boardEnd=tFT+Math.max(1.7,T_FT/SP,fullMap?mapLength(shotsUntil(lastMinute))+1.05:0);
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
    const LOOP=.7;
    if(!(single&&preds[0].story.summaryOnly))duration+=LOOP;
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
    /* A board of matches: every match stops in its own added time and its score locks there. Matches that end
     * together lock one after another, a tenth of a second apart. Locks are silent; the one full-time whistle belongs
     * to the last match (user decision). */
    const locks=preds.map((p,i)=>{
      const own=Math.max(finished?p.story.graphEnd??regulationEnd:p.story.endMinute||regulationEnd,0,...[...p.story.goals,...(p.story.events||[])].map(tick).filter(m=>m<=regulationEnd));
      const last=Math.max(0,...p.story.goals.map(g=>timeOf(tick(g))));
      return {i,own,at:own>=regulationEnd-1e-6?tRegEnd:Math.min(tRegEnd-.12,Math.max(timeOf(own),last+.95))};
    });
    for(const at of new Set(locks.map(l=>l.at)))locks.filter(l=>l.at===at).forEach((l,k)=>{l.at+=k*.11});
    const lockAt=i=>single?tFT:locks[i].at;
    /* The stamp that lands between the two scores, and the frame that snaps shut around them. */
    function lockStamp(ctx,t,i,{x,y,w,h,frame,palette}){
      const age=t-lockAt(i);if(single||age<0)return;
      const p=preds[i],k=clamp(age/.2,0,1),e=k*k*(3-2*k),hit=Math.max(0,1-(age-.2)/.5),post=p.story.post;
      const txt=post?.shootout?.length||post?.shootoutScore?.length===2||post?.extraTime?(tr?'UZ':'ET'):tr?'MS':'FT';
      if(frame){
        const grow=26*(1-e);
        ctx.save();ctx.globalAlpha*=e;rr(ctx,frame.x-grow,frame.y-grow,frame.w+2*grow,frame.h+2*grow,frame.r+grow*.5);
        ctx.strokeStyle=palette.accent;ctx.lineWidth=3+3*(k<1?0:hit);ctx.shadowColor=palette.accent;ctx.shadowBlur=k<1?0:22*hit;ctx.stroke();ctx.restore();
      }
      // It grows with the gap that opens for it, so it is never on top of a number, not even while landing.
      const grown=ease((age-.02)/.17)*(1+.1*Math.sin(Math.PI*clamp((age-.19)/.22,0,1)));if(grown<.02)return;
      ctx.save();ctx.translate(x,y);ctx.scale(grown,grown);
      rr(ctx,-w/2,-h/2,w,h,Math.min(9,h*.3));ctx.shadowColor='rgba(3,8,20,.8)';ctx.shadowBlur=8;ctx.fillStyle=palette.accent;ctx.fill();ctx.shadowBlur=0;
      if(k>=1&&hit>0){ctx.fillStyle='rgba(255,255,255,'+.75*hit+')';ctx.fill()}
      ctx.font=font(h*.86);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#071022';ctx.fillText(txt,0,h*.05);
      ctx.restore();
    }
    // The row takes the knock of the stamp.
    const knock=(t,i)=>{const a=t-lockAt(i)-.2;return single||a<0||a>.45?0:5*Math.exp(-a*9)*Math.sin(a*55)};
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
    const defaultRowH = (bottom - top - gap * (n - 1)) / n;
    const y0 = top + Math.max(0, (bottom - top - (defaultRowH * n + gap * (n - 1))) / 2);
    const title = (spec.title || (mixed ? (tr ? 'Maç Günü' : 'Match Day') : (tr ? th.tr : th.en)) || '').trim();
    // Fewer matches: taller rows, larger competition bars and more air, never an empty lower half.
    const listed = groups.reduce((k, g) => k + g.indices.length, 0);
    const roomy = mixed ? clamp((9 - listed - groups.length * .5) / 5, 0, 1) : 0;
    const groupGap = 12 + 10 * roomy, groupHeader = 42 + 26 * roomy, matchGap = 6 + 8 * roomy;
    const mixedRowH = mixed ? (1164 - groups.length * groupHeader -
      (groups.length - 1) * groupGap - (listed - groups.length) * matchGap) / listed : 0;
    const sub = spec.subtitle || (finished ? (mixed ? (tr ? 'MAÇ AKIŞI' : 'MATCH TIMELINE') : (tr ? 'MAÇ SONUÇLARI' : 'MATCH RESULTS')) : tr ? 'SKOR TAHMİNLERİ' : 'SCORE PREDICTIONS');
    const goalTimes = [];
    preds.forEach((p, i) => p.story.goals.forEach(g => goalTimes.push({ t: timeOf(tick(g)), row: i, side: g.side })));

    function crestImg(name) { const im = spec.crests && spec.crests[name]; return im && im.width && im.height && im.complete !== false ? im : null; }
    /* Badges whose shape is lost on the dark panels (Juventus, Tottenham, Hellas Verona) get a thin light rim, drawn
     * once and kept. Clubs shipped in assets/logos already have it in the file and are left alone here. */
    const litCrests = new Map();
    const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    function litCrest(im) {
      if (litCrests.has(im)) return litCrests.get(im);
      let out = null;
      const make = (w, h) => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      try {
        const N = 64, probe = make(N, N), g = probe && probe.getContext('2d', { willReadFrequently: true });
        if (g) {
          g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, N, N);
          const d = g.getImageData(0, 0, N, N).data, solid = (x, y) => x >= 0 && y >= 0 && x < N && y < N && d[(y * N + x) * 4 + 3] > 128;
          let all = 0, seen = 0, rimAll = 0, rimSeen = 0;
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (solid(x, y)) {
            const k = (y * N + x) * 4, [R, G, B] = [d[k], d[k + 1], d[k + 2]], top = Math.max(R, G, B);
            // Contrast with the panel (#080e1e), or a strong colour that is not blue on navy.
            const see = (.2126 * lin(R) + .7152 * lin(G) + .0722 * lin(B) + .05) / .0545 > 1.9 || top > 125 && top - Math.min(R, G, B) > 95 && B <= top - 20;
            all++; if (see) seen++;
            if (!(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) { rimAll++; if (see) rimSeen++; }
          }
          const body = seen / all, edge = rimSeen / rimAll;
          if (all > 60 && (edge < .35 && body < .62 || body < .42 && edge < .65)) {
            const zoom = 512 / Math.max(im.width, im.height), w = im.width * zoom, h = im.height * zoom, rim = 13, pad = rim + 2;
            const shape = make(Math.ceil(w), Math.ceil(h)), q = shape.getContext('2d'); q.imageSmoothingQuality = 'high';
            q.drawImage(im, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f2f5fa'; q.fillRect(0, 0, w, h);
            out = make(Math.ceil(w) + 2 * pad, Math.ceil(h) + 2 * pad); out.zoom = zoom;
            const o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
            for (let i = 0; i < 32; i++) o.drawImage(shape, pad + rim * Math.cos(i * Math.PI / 16), pad + rim * Math.sin(i * Math.PI / 16));
            o.drawImage(im, pad, pad, w, h);
          }
        }
      } catch (e) { out = null; }
      litCrests.set(im, out);
      return out;
    }
    function crest(ctx, name, x, y, r, color) {
      const im = crestImg(name);
      if (im) {
        const s = (r * 2) / Math.max(im.width, im.height);
        ctx.save(); ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        const lit = litCrest(im);
        if (lit) ctx.drawImage(lit, x - lit.width / lit.zoom * s / 2, y - lit.height / lit.zoom * s / 2, lit.width / lit.zoom * s, lit.height / lit.zoom * s);
        else ctx.drawImage(im, x - im.width * s / 2, y - im.height * s / 2, im.width * s, im.height * s);
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.fillStyle = hexA(color, 0.18); ctx.strokeStyle = hexA(color, 0.9); ctx.lineWidth = Math.max(2, r * 0.1);
      ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const words = String(name).replace(/\b(FC|CF|SC|AC|AFC|SK|FK|SV|AS|FCSB)\b/g, '').trim().split(/\s+/).filter(Boolean);
      const ini = (words.length === 1 ? upName(words[0]).slice(0, 3) : words.slice(0, 2).map(w => upName(w)[0]).join(''));
      ctx.fillStyle = '#fff'; ctx.font = font(r * 0.78); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ini || '?', x, y + 1);
      ctx.restore();
    }

    /* Backdrop: the competition's colours, a soft top glow and sweeping light ribbons (bottom-left and top-right). */
    /* Optional concept (Christmas and so on): it fills the empty edges only and draws behind every panel. */
    const look = spec.concept && Concepts ? Concepts.create(spec.concept, {
      lang, artwork: spec.prestige, colours: spec.kits?.map(k=>k[0]) || spec.teamColors || themeColors,
      trim: spec.kits?.map(k=>k[1]) || ['#ffffff','#ffffff'], theme: { bg: mixed ? ['#122d35', '#070d13'] : th.bg, accent: mixed ? graphTheme.accent : th.accent }, sceneTop: single ? 1580 : finished ? 1700 : 1748,
      ball: (c, x, y, r) => ball(c, x, y, r, 'rgba(0,0,0,0)', .1) }) : null;
    // Board effects (assets/board-fx.js) for more than one match. `live` is empty on covers.
    const rowPlan = rowH => {
      const cr = Math.min(42, rowH * 0.17), bw = Math.min(82, rowH * 0.36), bh = Math.min(92, rowH * 0.38), crestX = 82 + Math.max(0, cr - 30);
      return { cr, bw, bh, crestX, nameX: crestX + cr + 16, scoreX: 486 - momentumShift };
    };
    const spots = [];
    if (!single) {
      let y = top, order = 0;
      if (!mixed) preds.forEach((_, i) => { spots[i] = { y: y0 + i * (defaultRowH + gap), h: defaultRowH, order: i }; });
      else for (const g of groups) { y += groupHeader; order++; for (const i of g.indices) { spots[i] = { y, h: mixedRowH, order: order++ }; y += mixedRowH + matchGap; } y += groupGap - matchGap; }
    }
    // Boards of up to four matches: the scoreboard on top of a tall card.
    const tallPlan = h => {
      const size = clamp((h - 290) / 420, 0, 1), cr = 38 + 68 * size, under = h >= 480, headH = under ? 118 + 170 * size + 30 : 104 + 40 * size;
      return { size, cr, under, headH, mid: 540, bw: 74 + 58 * size, bh: 84 + 62 * size, cy: under ? 34 + cr : headH / 2 + 8, cx: under ? 250 + 20 * size : 430 - (cr - 38) };
    };
    const spotOf = i => {
      const { y, h } = spots[i];
      if (h >= 290 && !preds[i].story.summaryOnly) {
        const q = tallPlan(h), cy = y + q.cy, half = q.bw + 12;
        return { y, h, cy, crest: [-1, 1].map(d => ({ x: q.mid + d * q.cx, y: cy, r: q.cr })), tile: [-1, 1].map(d => ({ x: q.mid + d * (q.bw / 2 + 12), y: cy, w: q.bw, h: q.bh })),
          net: [q.mid - half - 34, cy - q.bh / 2 - 17, q.mid + half + 34, cy + q.bh / 2 + 12] };
      }
      const q = rowPlan(h), at = side => y + h * (side ? .72 : .3);
      return { y, h, q, crest: [0, 1].map(k => ({ x: q.crestX, y: at(k), r: q.cr })), tile: [0, 1].map(k => ({ x: q.scoreX, y: at(k) + 1, w: q.bw, h: q.bh })) };
    };
    const shown = spots.map((_, i) => i).filter(i => spots[i]); // a match outside the listed competitions has no row
    const fx = shown.length && BoardFx ? BoardFx.create({
      rows: shown, gap: mixed ? Math.min(6, matchGap) : gap, count: n + groups.length, rowOf: spotOf, pauses: [[tHT, tH2], [tFT, boardEnd]],
      orderOf: i => shown.filter(k => spots[k].y < spots[i].y).length,
      goals: preds.flatMap((p, row) => p.story.goals.map(g => ({ t: timeOf(tick(g)), row, side: g.side }))),
      crest: (c, i, side, x, y, r) => crest(c, side ? preds[i].match.away : preds[i].match.home, x, y, r, side ? th.away : th.home)
    }) : null;
    let live = null;
    // The solid panels of this frame in canvas pixels.
    // How a cover (or a safe-framed video) sits on the canvas; the crest cover fills more of the 3:4 crop used by profile grids.
    const placing = cover => cover === 'clash' ? (single ? [.98, 46, 66] : [.92, 48, 104]) : single ? (cover ? [.88, 100, 211] : [1, 0, 0]) : cover || spec.safeFraming ? [.78, 68, 178] : [1, 0, 0];
    function lookCards(cover) {
      const [z, ox, oy] = placing(cover);
      if (pressureView) { return (preds[0].story.summaryOnly ? [[34, 182, 604, 282, 16]] : [[34, 182, 604, 282, 16], [38, 639, 596, 111, 12], [38, 753, 596, 221, 12]]).map(([x, y, w, h, r]) => ({ x: ox + x * 1.5 * z, y: oy + (y + 24) * 1.5 * z, w: w * 1.5 * z, h: h * 1.5 * z, r: r * 1.5 * z })); }
      return lookRows().map(k => ({ x: ox + k.x * z, y: oy + k.y * z, w: k.w * z, h: k.h * z, r: k.r * z }));
    }
    function lookRows() {
      if (single) return [[358, 507], [883, 224], [1125, 377]].map(([y, h]) => ({ x: 76, y, w: 820, h, r: 28 }));
      if (!mixed) return preds.map((_, i) => ({ x: 40, y: y0 + i * (defaultRowH + gap), w: 1000, h: defaultRowH, r: 22 }));
      const list = []; let y = top;
      for (const g of groups) { list.push({ x: 40, y, w: 1000, h: groupHeader - 6, r: 9 }); y += groupHeader; for (const _ of g.indices) { list.push({ x: 40, y, w: 1000, h: mixedRowH, r: 22 }); y += mixedRowH + matchGap; } y += groupGap - matchGap; }
      return list;
    }
    const played = t => clamp(minuteAt(t) / lastMinute, 0, 1);
    const lastGoal = (p, t) => Math.min(Infinity, ...p.story.goals.map(g => t - timeOf(tick(g))).filter(a => a >= 0));
    // tint: a colour wash for the backdrop. It stays behind the scenery of a concept, which keeps its own colours.
    function background(ctx, t, cover, party, tint) {
      wall(ctx, t); tint?.(); if (!look) return;
      const since = single && pressureView ? (party >= 0 ? party : Infinity) : Math.min(...preds.map(p => lastGoal(p, t)));
      const [scale,,topInset]=placing(cover);
      const footerY=single?1518:finished?0:topInset+1756*scale;
      look.behind(ctx, t, { cards: lookCards(cover), footerY, cheer: clamp(1 - since / 1.6, 0, 1) });
    }
    function wall(ctx, t) {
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
      if (look && icon === leagueLogo) look.edge(ctx, { x, y, w: s, r: s * .2 }, { max: s * .085, drip: s * .05, seed: 3 });
    }

    function avatar(ctx,logo,right,y) {
      ctx.save();ctx.beginPath();ctx.arc(right-34,y,34,0,Math.PI*2);ctx.clip();
      drawContain(ctx,logo,right-68,y-34,68,68);ctx.restore();
      if(look)look.hat(ctx,right-15,y-20,21,.72);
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
      const dayTitle = cover === 'clash' && mixed; // the crest cover of several leagues always says Match Day
      const tt = fit(ctx, dayTitle ? (tr ? 'MAÇ GÜNÜ' : 'MATCH DAY') : up(title, lang), 746 - tx, 104, 35);
      ctx.fillStyle = hexA(th.accent, 0.35); ctx.fillText(tt, 6, 6);
      ctx.fillStyle = '#fff'; ctx.fillText(tt, 0, 0);
      ctx.restore();
      // Subtitle (V326: no extra 'prediction' chip; the subtitle already says it)
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(36, '600'); ctx.fillStyle = th.accent;
      const st = up(dayTitle && finished ? (tr ? 'Maç Sonuçları' : 'Match Results') : sub, lang); ctx.fillText(st, tx + 2, 308, 740-tx);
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

    /* Old stadium board: the upper leaf of the previous number falls and uncovers the new one. */
    const FLAP=.62;
    function flapScore(ctx,{x,y,w,h,r,size,value,age,fill,ink,flash}){
      const k=clamp(age/FLAP,0,1),leaf=(n,top,bend=1)=>{
        ctx.save();ctx.scale(1,bend);
        ctx.beginPath();ctx.rect(-w/2-2,top?-h/2-2:0,w+4,h/2+2);ctx.clip();
        rr(ctx,-w/2,-h/2,w,h,r);ctx.fillStyle=k<1?flash:fill;ctx.fill();
        ctx.font=font(size);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=k<1?'#0a0e1c':ink;ctx.fillText(String(n),0,h*.035);
        if(bend<1){ctx.fillStyle='rgba(5,10,24,'+.45*(1-bend)+')';ctx.fillRect(-w/2,-h/2,w,h)}
        ctx.restore();
      };
      const grow=1+.16*Math.sin(Math.PI*clamp(age/.8,0,1));
      ctx.save();ctx.translate(x,y);ctx.scale(grow,grow);
      if(k>=1){
        rr(ctx,-w/2,-h/2,w,h,r);ctx.fillStyle=fill;ctx.fill();
        ctx.font=font(size);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;ctx.fillText(String(value),0,h*.035);
      }else{
        const e=k<.5?2*k*k:1-Math.pow(2-2*k,2)/2,turn=Math.cos(Math.PI*e);
        leaf(value,true);leaf(value-1,false);
        if(turn>0)leaf(value-1,true,Math.max(.02,turn));else leaf(value,false,Math.max(.02,-turn));
        ctx.fillStyle='rgba(6,12,28,.75)';ctx.fillRect(-w/2,-1.5,w,3);
      }
      ctx.restore();
    }
    // The row stays lit for half a second after a goal, then fades.
    const glowOf=age=>age<0?0:age<.5?1:Math.max(0,1-(age-.5)/.45);
    function row(ctx, t, i, y = y0 + i * (defaultRowH + gap), rowH = defaultRowH, palette = th, order = i) {
      const p = preds[i], m = p.match, th = palette;
      if (rowH >= 290 && !p.story.summaryOnly) return tallRow(ctx, t, p, y, rowH, th, i, order);
      const kin = 1;
      if (kin <= 0) return;
      ctx.save();
      const up = live ? live.lift(order, t) : 0;
      ctx.translate((1 - kin) * 700, knock(t, i) - (up && live.rise * up)); if (up) { ctx.translate(540, y + rowH / 2); ctx.scale(1 + .022 * up, 1); ctx.translate(-540, -y - rowH / 2); } ctx.globalAlpha = clamp(kin * 1.4, 0, 1);
      const minute = minuteAt(t), sc = p.story.summaryOnly ? p.score : t < tGame ? [0, 0] : P.scoreAt(p.story, minute + 1e-7);
      // Goal flash on the row
      let flash = 0;
      for (const g of p.story.goals) { const tg = timeOf(tick(g)); flash = Math.max(flash, glowOf(t - tg)); }
      flash = Math.max(flash, up * .9);
      rr(ctx, 40, y, 1000, rowH, Math.min(22, rowH * 0.2));
      ctx.fillStyle = 'rgba(255,255,255,' + (0.065 + flash * 0.17) + ')'; ctx.fill();
      ctx.strokeStyle = flash > 0 ? hexA(th.accent, 0.4 + 0.6 * flash) : 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke();
      if (look) look.edge(ctx, { x: 40, y, w: 1000, r: Math.min(22, rowH * .2) }, { progress: played(t), since: lastGoal(p, t), seed: i + 11, max: mixed ? Math.max(4, matchGap) : gap, drip: rowH > 130 ? 9 : 6 });
      ctx.fillStyle = th.accent; rr(ctx, 40, y + rowH * 0.18, 6, rowH * 0.64, 3); ctx.fill();
      // Teams + score
      const { cr, bw, bh, crestX, nameX, scoreX } = rowPlan(rowH), fs = Math.min(48, rowH * (mixed ? 0.34 : 0.25)), ss = Math.min(78, rowH * 0.34);
      if (live) { live.net(ctx, t, i, spotOf(i)); ctx.globalAlpha *= live.open(i, t); }
      const nameWidth = Math.min(318, scoreX - bw * (momentumShift || bw > 62 ? 1.22 : 1) / 2 - 12 - nameX);
      // At the end of the match both halves of the row move apart, so the stamp has a place of its own between the scores.
      const part = single ? 0 : ease((t - lockAt(i) - .02) / .17), stampH = clamp(rowH * .18, 20, 34), middle = y + rowH * .51;
      const tileH = bh * (1 - .14 * part), apart = stampH / 2 + Math.max(4, rowH * .032) + tileH / 2;
      const place = (from, dir) => from + (middle + dir * apart - from) * part;
      const lines = [[m.home, place(y + rowH * 0.3, -1), 0], [m.away, place(y + rowH * 0.72, 1), 1]];
      const ft = t >= lockAt(i), win = sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1;
      for (const [name, ly, side] of lines) {
        if (!live?.crestsAway(i, t)) crest(ctx, name, crestX, ly - up * 7, cr * (1 + .14 * up), side ? th.away : th.home);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = ft && win !== -1 && win !== side ? 'rgba(255,255,255,.62)' : '#fff';
        const nm = fit(ctx, upName(spec.localizedNames?.[name] || name), nameWidth, fs, 20);
        // Up to six matches: the scorer appears under the club for two seconds.
        const last = n <= 7 ? p.story.goals.filter(g => g.side === side && t >= timeOf(tick(g)) && t < timeOf(tick(g)) + 2).at(-1) : null;
        const who = last && (last.scorer?.name || last.scorer), said = who ? t - timeOf(tick(last)) : 0;
        const up1 = who ? ease(said / .22) * (1 - ease((said - 1.75) / .25)) : 0;
        ctx.fillText(nm, nameX, ly + 1 - up1 * rowH * .075);
        if (up1 > 0) {
          const small = Math.min(30, rowH * .165), note = last.kind === 'own-goal' ? (tr ? ' (KK)' : ' (OG)') : last.kind === 'penalty' ? ' (P)' : '';
          ctx.save(); ctx.globalAlpha = up1; ctx.fillStyle = hexA(th.accent, 1);
          ctx.fillText(fit(ctx, eventMinute(last.min, last.added) + ' ' + who + note, nameWidth, small, 15, '700'), nameX, ly + rowH * .13);
          ctx.restore();
        }
        const age = Math.min(9, ...p.story.goals.filter(g => g.side === side && t >= timeOf(tick(g))).map(g => t - timeOf(tick(g))));
        const lost = ft && win !== -1 && win !== side;
        const hit = live ? live.punch(i, side, t) : 1;
        flapScore(ctx, { x: scoreX, y: ly + 1, w: bw * hit, h: tileH * hit, r: 8, size: ss * hit, value: sc[side], age, flash: th.accent,
          fill: ft && win === side ? '#ffffff' : 'rgba(255,255,255,.9)', ink: lost ? 'rgba(10,14,28,.55)' : '#0a0e1c' });
      }
      if (!p.story.summaryOnly) lockStamp(ctx, t, i, { x: scoreX, y: middle + 1, w: Math.max(36, Math.min(bw, stampH * 1.75)), h: stampH, palette: th,
        frame: { x: scoreX - bw / 2 - 4, y: middle + 1 - apart - tileH / 2 - 3.5, w: bw + 8, h: 2 * apart + tileH + 7, r: 11 } });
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
      if (t >= tGame && t < lockAt(i)) { const ex = xAt(upto); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(ex - 1, cy - hh - 4, 2, hh * 2 + 8); }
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

    /* One to four matches: a scoreboard on top, scorers under it, and the momentum chart across the full width. */
    function tallRow(ctx, t, p, y, h, th, i, order) {
      const m = p.match, minute = minuteAt(t), sc = t < tGame ? [0, 0] : P.scoreAt(p.story, minute + 1e-7);
      const { size, cr, under, headH, mid, bw, bh, cy: boardY } = tallPlan(h), cy = y + boardY, up = live ? live.lift(order, t) : 0, ft = t >= lockAt(i), win = sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1;
      const goals = p.story.goals.filter(g => t >= timeOf(tick(g)));
      const since = side => Math.min(9, ...goals.filter(g => side == null || g.side === side).map(g => t - timeOf(tick(g))));
      const flash = Math.max(glowOf(since()), up * .9);
      ctx.save(); ctx.translate(0, knock(t, i) - (up && live.rise * up)); if (up) { ctx.translate(540, 0); ctx.scale(1 + .022 * up, 1); ctx.translate(-540, 0); }
      rr(ctx, 40, y, 1000, h, 26); ctx.fillStyle = 'rgba(255,255,255,' + (.065 + flash * .15) + ')'; ctx.fill();
      ctx.strokeStyle = flash ? hexA(th.accent, .4 + .6 * flash) : 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke();
      if (look) look.edge(ctx, { x: 40, y, w: 1000, r: 26 }, { progress: played(t), since: lastGoal(p, t), seed: i + 11, max: mixed ? Math.max(4, matchGap) : 13, drip: 10 });
      ctx.fillStyle = th.accent; rr(ctx, 40, y + h * .12, 6, h * .76, 3); ctx.fill();
      ctx.textBaseline = 'middle';
      // Scoreboard. Compact boards put the name beside the crest, tall ones under it.
      if (live) { live.net(ctx, t, i, spotOf(i)); ctx.globalAlpha *= live.open(i, t); }
      for (const side of [0, 1]) {
        const dir = side ? 1 : -1, name = side ? m.away : m.home, shown = upName(spec.localizedNames?.[name] || name);
        const bx = mid + dir * (bw / 2 + 12);
        const cx = under ? mid + dir * (250 + 20 * size) : mid + dir * (430 - (cr - 38));
        if (!live?.crestsAway(i, t)) crest(ctx, name, cx, cy - up * 7, cr * (1 + .1 * up), side ? th.away : th.home);
        ctx.fillStyle = ft && win !== -1 && win !== side ? 'rgba(255,255,255,.62)' : '#fff';
        if (under) { ctx.textAlign = 'center'; ctx.fillText(fit(ctx, shown, 430, 44 + 18 * size, 26), cx, cy + cr + 34 + 8 * size); }
        else { ctx.textAlign = side ? 'right' : 'left'; ctx.fillText(fit(ctx, shown, 430 - 2 * cr - bw - 24, 46, 24), cx - dir * (cr + 16), cy + 1); }
        const lost = ft && win !== -1 && win !== side;
        const hit = live ? live.punch(i, side, t) : 1;
        flapScore(ctx, { x: bx, y: cy, w: bw * hit, h: bh * hit, r: 10, size: (72 + 50 * size) * hit, value: sc[side], age: since(side), flash: th.accent,
          fill: ft && win === side ? '#fff' : 'rgba(255,255,255,.9)', ink: lost ? 'rgba(10,14,28,.55)' : '#0a0e1c' });
      }
      lockStamp(ctx, t, i, { x: mid, y: cy + bh / 2 + 15 + 5 * size, w: 54 + 32 * size, h: 32 + 14 * size, palette: th,
        frame: { x: mid - bw - 18, y: cy - bh / 2 - 6, w: 2 * bw + 36, h: bh + 12, r: 14 } });
      // Scorers, when there is room for them
      let chartTop = y + headH + 18;
      const lines = Math.max(0, ...[0, 1].map(side => p.story.goals.filter(g => g.side === side).length));
      // Every scorer or none: a cut list would hide goals.
      const step = Math.min(34 + 8 * size, (h - headH - 190) / Math.max(1, lines)), rows = step >= 25 ? lines : 0;
      const named = p.story.goals.some(g => g.scorer);
      if (h < 700 && lines && named) {
        // Two to four matches: one line per side keeps the momentum chart large.
        const yy = chartTop + 10;
        for (const side of [0, 1]) {
          const list = goals.filter(g => g.side === side); if (!list.length) continue;
          const byName = new Map();
          for (const g of list) { const who = String(g.scorer?.name || g.scorer || (tr ? 'Gol' : 'Goal')).replace(/^(\S\. )+/, ''); byName.set(who, [...(byName.get(who) || []), eventMinute(g.min, g.added)]); }
          const line = [...byName].map(([who, mins]) => who + ' ' + mins.join(' ')).join('  ·  ');
          ctx.fillStyle = '#e3eaf4'; ctx.textAlign = side ? 'right' : 'left';
          ctx.fillText(fit(ctx, line, 424, h > 480 ? 32 : 28, 17, '600'), side ? 1006 : 80, yy);
        }
        chartTop += h > 480 ? 40 : 34;
      } else if (rows && named) {
        for (const side of [0, 1]) {
          const list = goals.filter(g => g.side === side), cx = side ? 560 : 86;
          list.slice(-rows).forEach((g, k) => {
            const yy = chartTop + 14 + k * step;
            goalIcon(ctx, g, cx + 12, yy, 11 + 2 * size, themeColors[side], .28);
            ctx.textAlign = 'left'; ctx.font = font(Math.min(27 + 5 * size, step * .86), '600'); ctx.fillStyle = '#c3d0de'; ctx.fillText(eventMinute(g.min, g.added), cx + 40, yy);
            ctx.fillStyle = '#fff'; ctx.fillText(fit(ctx, g.scorer?.name || g.scorer || (tr ? 'Gol' : 'Goal'), 300, Math.min(30 + 6 * size, step * .92), 20), cx + 124 + 10 * size, yy);
          });
        }
        chartTop += rows * step + 10;
      }
      // Momentum
      const x0 = 74, x1 = 1012, axis = h >= 360 ? 38 : 8, bottomY = y + h - 16 - axis, hh = (bottomY - chartTop) / 2 - 16, base = (bottomY + chartTop) / 2;
      const xAt = mm => x0 + (x1 - x0) * mm / lastMinute;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, x0, chartTop, x1 - x0, bottomY - chartTop, 12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x0, base - 1, x1 - x0, 2);
      for (const q of [15, 30, 45, 60, 75]) { ctx.fillStyle = q === 45 ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.07)'; ctx.fillRect(xAt(q === 45 ? split : chartMinute(q)), chartTop, 2, bottomY - chartTop); }
      if (axis > 20) {
        ctx.font = font(22, '600'); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.55)';
        for (const q of [15, 30, 45, 60, 75]) ctx.fillText(q + '′', xAt(q === 45 ? split : chartMinute(q)), bottomY + 21);
      }
      const upto = t < tGame ? 0 : Math.min(minute, p.story.graphEnd ?? lastMinute);
      pulse(ctx, p.story.momentum, upto, xAt, x0, x1 - x0, base, hh, themeColors);
      if (t >= tGame && t < lockAt(i)) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(xAt(upto) - 1, chartTop, 2, bottomY - chartTop); }
      const br = 14 + 5 * size, ih = 22 + 7 * size, taken = [[], []];
      for (const g of p.story.goals) taken[g.side].push(xAt(tick(g)));
      for (const g of goals) {
        const k = back((t - timeOf(tick(g))) / .35);
        ctx.save(); ctx.translate(xAt(tick(g)), g.side ? bottomY - br - 4 : chartTop + br + 4); ctx.scale(k, k);
        goalIcon(ctx, g, 0, 0, br, themeColors[g.side], Math.min(1.5, (t - timeOf(tick(g))) / .6)); ctx.restore();
      }
      for (const e of p.story.events || []) {
        const te = timeOf(tick(e)); if (t < te) continue;
        const k = back((t - te) / .3), ex = markerX(xAt(tick(e)), taken[e.side], ih * 1.15, x0 + ih, x1 - ih);
        ctx.save(); ctx.translate(ex, e.side ? bottomY - br - 4 : chartTop + br + 4); ctx.scale(k, k); eventIcon(ctx, e, ih, themeColors[e.side]); ctx.restore();
      }
      ctx.restore();
    }

    function mixedRows(ctx, t) {
      let y = top, order = 0;
      for (const group of groups) {
        const { competition, logo, indices, date, roundLabel } = group;
        const { accent } = competition.theme;
        const bar = groupHeader - 6, up1 = live ? live.lift(order++, t) : 0;
        ctx.save(); if (up1) ctx.translate(0, -live.rise * up1);
        rr(ctx, 40, y, 1000, bar, 9);
        ctx.fillStyle = '#1b313c'; ctx.fill(); if (up1) { ctx.fillStyle = 'rgba(255,255,255,' + .16 * up1 + ')'; ctx.fill(); }
        ctx.fillStyle = accent; rr(ctx, 40, y + 5, 5, bar - 10, 2); ctx.fill();
        const badge = logo?.width > 0;
        if (badge) leagueBadge(ctx, 58, y + 3, bar - 6, logo);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, up(competition[lang], competition.id === 'tr.1' ? 'tr' : lang), 650, 28 + 10 * roomy, 21, '700'), badge ? 74 + bar : 58, y + bar / 2);
        const showDate = date && date !== spec.dateLabel;
        if (showDate || roundLabel) {
          ctx.fillStyle = '#d1e3e4'; ctx.textAlign = 'right';
          const twoLines = showDate && roundLabel, my = y + (bar - 36) / 2;
          if (showDate) ctx.fillText(fit(ctx, date, 265, twoLines ? 15 : 22, twoLines ? 13 : 17, '600'), 1020, my + (twoLines ? 10 : 18));
          if (roundLabel) ctx.fillText(fit(ctx, roundLabel, 265, twoLines ? 18 : 22, 15, '600'), 1020, my + (twoLines ? 25 : 18));
        }
        ctx.restore();
        y += groupHeader;
        for (const i of indices) {
          row(ctx, t, i, y, mixedRowH, competition.theme, live ? order++ : i);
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
    // V436: the foot of a prediction film stays empty until the closing question.
    function footer(ctx, t) {
      if (finished) return;
      ctx.save();
      if (t >= tFT && !single) { // full-time call to action, in place of a separate outro
        ctx.globalAlpha = clamp((t - tFT - 0.35) / 0.3, 0, 1); ctx.fillStyle = '#fff'; ctx.font = font(36); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tr ? 'SENİN TAHMİNİN NE? YORUMLARA YAZ!' : 'WHAT IS YOUR PREDICTION? COMMENT BELOW!', 540, 1722);
      }
      ctx.restore();
    }
    const totals = single ? (finished ? [preds[0].story.finalStats] : P.singleStats(preds[0])) : null;
    /* A finished match shows its numbers as they were at that minute. Shots, corners, offsides and cards are counted
     * from their own minutes; possession is supplied per half; the rest appears at half-time and full-time.
     * Nothing is estimated, and the last frame is always the official total. */
    const liveStats = single && finished ? (() => {
      const { story } = preds[0], final = [0, 1].map(k => story.finalStats?.[k] || {});
      const at = e => Math.min(e.min <= 45 ? split : lastMinute, e.tick ?? chartMinute(e.min) + (e.added || 0));
      const rows = (list, keep = () => true) => (list || []).filter(keep).map(e => ({ side: e.side, at: at(e), xg: e.xg || 0 }));
      const shots = rows(story.shots), typed = (story.shots || []).some(s => s.type);
      const lists = {
        shots, onTarget: typed ? rows(story.shots, s => s.type === 'goal' || s.type === 'save') : [],
        corners: rows(story.corners), offsides: rows(story.offsides),
        yellow: rows(story.events, e => e.type === 'yellow' || e.type === 'second-yellow'), red: rows(story.events, e => e.type === 'red' || e.type === 'second-yellow')
      };
      const cards = { yellow: true, red: true }, usable = {};
      for (const [key, list] of Object.entries(lists)) {
        // Providers may differ by one or two; a larger gap means the list is incomplete.
        usable[key] = final.every((f, k) => Number.isFinite(f[key]) && Math.abs(list.filter(e => e.side === k).length - f[key]) <= 2)
          && (cards[key] || list.length > 0 || final.every(f => f[key] === 0));
      }
      const sum = [0, 1].map(k => shots.filter(e => e.side === k).reduce((n, e) => n + e.xg, 0));
      const xg = usable.shots && final.every((f, k) => Number.isFinite(f.expected) && Math.abs(sum[k] - f.expected) <= Math.max(.35, f.expected * .3));
      const keys = [...new Set(final.flatMap(f => Object.keys(f)))];
      return mm => {
        if (mm >= lastMinute - 1e-6) return final;
        return final.map((f, k) => {
          const half = story.half?.[k] || {}, out = {};
          for (const key of keys) {
            if (!Number.isFinite(f[key])) continue;
            if (key === 'expected') {
              if (xg) out[key] = sum[k] ? shots.filter(e => e.side === k && e.at <= mm).reduce((n, e) => n + e.xg, 0) / sum[k] * f[key] : 0;
            } else if (key === 'possession') {
              if (!Number.isFinite(half[key])) continue;
              // Time-weighted: the first-half share, then what the whole match had reached by this minute.
              const second = (f[key] * lastMinute - half[key] * split) / (lastMinute - split);
              out[key] = mm <= split ? half[key] : Math.round((half[key] * split + second * (mm - split)) / mm);
            } else if (usable[key]) out[key] = Math.min(f[key], lists[key].filter(e => e.side === k && e.at <= mm).length);
            else if (mm >= split && Number.isFinite(half[key])) out[key] = half[key];
          }
          return out;
        });
      };
    })() : null;
    const teamColors = spec.teamColors || themeColors;
    const feed = single ? [0, 1].map(side => [
      ...preds[0].story.goals.map(goal => ({ ...goal, type: 'goal' })),
      ...(preds[0].story.events || []).filter(event => event.type !== 'sub')
    ].filter(event => event.side === side).sort((a, b) => tick(a) - tick(b))) : [];
    function singleDraw(ctx, t) {
      const p = preds[0], m = p.match, minute = minuteAt(t);
      const now = liveStats ? liveStats(minute + 1e-7) : totals[Math.min(totals.length - 1, Math.floor(minute + 1e-7))], score = p.story.summaryOnly ? p.score : P.scoreAt(p.story, minute + 1e-7);
      const x = 76, w = 820, right = x + w, mid = x + w / 2;
      const text = (s, xx, y, size, col = '#fff', align = 'left', max = w) => {
        ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
        ctx.fillText(fit(ctx, String(s), max, size, Math.min(size, 20)), xx, y);
      };
      const panel = (y, h) => {
        rr(ctx, x, y, w, h, 28);
        ctx.fillStyle = 'rgba(5,12,26,.81)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = hexA(th.accent, .29); ctx.stroke();
        if (look) look.edge(ctx, { x, y, w, r: 28 }, { progress: played(t), since: lastGoal(p, t), seed: Math.round(y), max: 9, drip: 5 });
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
      text(finished && minute >= lastMinute - 1e-6 ? (tr ? 'MAÇ SONU İSTATİSTİKLERİ' : 'FULL-TIME STATISTICS') : extra && !finished ? (tr ? '90 DAKİKA İSTATİSTİKLERİ' : '90-MINUTE STATISTICS') : (tr ? 'İSTATİSTİKLER' : 'STATISTICS'), x + 25, 1150, 25, th.accent);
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
        if((finished?totals[0]:now).some(side=>Number.isFinite(side[row[0]]))) rows.push(row);
      for (const [i, [key, turkish, english]] of rows.entries()) {
        const yy = 1182 + i * (rows.length>9?305/(rows.length-1):35), a = now[0][key], b = now[1][key];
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
    const timed = e=>({...e,tick:eventTick(e)});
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
    /* Goal attacks. Coordinates are shared pitch units: u 0..1 (home attacks right), v 0..1 (top..bottom).
     * Finished matches only ever show supplied positions; a forecast is a simulation and draws its own. */
    const jitter=(...key)=>{let h=2166136261;for(const c of key.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
      h^=h>>>13;h=Math.imul(h,1540483477);h^=h>>>15;return (h>>>0)/4294967296};
    if(pressureView&&!finished&&!shots3D.length){
      const seed=preds[0].match.id||names2();
      for(let m=1;m<totals.length;m++)for(const side of [0,1]){
        const now=totals[m][side],before=totals[m-1][side];
        const goals=story.goals.filter(g=>g.side===side&&g.min===m).length;
        const count=now.shots-before.shots,target=now.onTarget-before.onTarget;
        for(let i=goals;i<count;i++){
          const r=n=>jitter(seed,m,side,i,n),near=r(1)**1.4;
          shots3D.push({side,min:m,tick:Math.max(.5,m-.15-.7*r(2)),x:.93-.22*near,y:clamp(.5+(r(3)-.5)*(.34+.5*near),.12,.88),
            gy:i<target?.462+.076*r(4):r(4)<.5?.415+.02*r(5):.565+.02*r(5),gz:.15+.7*r(6),xg:.05+.2*(1-near),type:i<target?'save':'miss'});
        }
      }
      shots3D.sort((a,b)=>a.tick-b.tick);
    }
    function names2(){return preds[0].match.home+preds[0].match.away}
    const flip=(side,x,y)=>side?[1-x,1-y]:[x,y];
    /* How a forecast goal is scored: the engine decides penalty / set piece / open play, the finer split follows
     * the shares seen in real finals (272 goals, seven competitions). Finished matches use supplied data only. */
    function howOf(g){
      if(finished||g.kind==='penalty'||g.kind==='own-goal')return g;
      const r=n=>jitter(names2(),g.min,g.side,g.scorer?.name||g.scorer||'','how',n),u=r(1);
      let how=null,head=.11,far=false;
      if(g.kind==='setpiece'||g.pattern==='corner'||g.pattern==='freeKick'){
        how=g.pattern==='corner'?'corner':g.pattern==='freeKick'?(u<.4?'free-kick':'set-piece'):u<.59?'corner':u<.78?'set-piece':u<.9?'free-kick':'throw-in-set-piece';
        head={corner:.45,'set-piece':.45,'throw-in-set-piece':.2,'free-kick':0}[how];
      }else if(g.pattern==='counter'||(!g.pattern&&u<.16)){how='fast-break';head=0}
      const body=r(2)<head?'head':null;
      if(!how&&!body)far=r(3)<.1;
      return {...g,how,body,far};
    }
    const SPOT=[.895,.5];
    function attackOf(goal){
      const g=howOf(goal);
      const own=goal.shot||shots3D.find(s=>s.type==='goal'&&s.side===g.side&&s.min===g.min&&(s.added||0)===(g.added||0));
      const target=()=>{const e=missEnd(g.side,own);return {mouth:flip(g.side,e.x,e.y),gz:e.gz,shot:own}};
      if(g.kind==='penalty'){
        // Always struck from the spot. Finished matches keep the supplied end point; without one the ball goes down the middle.
        if(own)[own.x,own.y]=SPOT;
        const [u,v]=flip(g.side,...SPOT),path=[{u,v,player:g.scorer}],n=k=>jitter(names2(),g.min,g.side,k);
        if(goal.shot)return {path,...target()};
        if(finished)return {path,mouth:flip(g.side,1,own?clamp(own.gy??.5,.452,.548):.5),gz:own?.gz??.3,shot:own};
        return {path,mouth:flip(g.side,1,n(1)<.5?.462:.538),gz:.25+.4*n(2)};
      }
      if(finished){
        if(!own)return null;
        const origin=flip(g.side,own.x,own.y);
        const path=(g.path||[]).map(p=>({...p}));
        if(path.length)path.at(-1).u=origin[0],path.at(-1).v=origin[1];
        else path.push({u:origin[0],v:origin[1],player:g.scorer});
        if(goal.shot)return {path,...target()};
        const [mu,mv]=flip(g.side,1,own.gy??.5);
        // Sources round the crossing point; a goal always ends between the posts.
        return {path,mouth:[mu,clamp(mv,.452,.548)],gz:own.gz??.3,shot:own};
      }
      const r=n=>jitter(names2(),g.min,g.side,n);
      const wing=r(3)<.5?-1:1,wide=g.body==='head'||r(4)<.55,path=[];
      const add=(x,y,event='pass',player)=>{const [u,v]=flip(g.side,x,clamp(y,.03,.97));path.push({u,v,event,player})};
      if(g.how==='free-kick')add(.74+.06*r(6),.5+wing*(.05+.12*r(7)),'pass',g.scorer);
      else{
        if(g.how==='corner')add(.995,wing<0?.03:.97);
        else if(g.how==='set-piece')add(.7+.12*r(5),.5+wing*(.26+.12*r(10)));
        else if(g.how==='throw-in-set-piece'){add(.78+.1*r(5),wing<0?.03:.97);add(.86+.04*r(6),.5+wing*(.2+.08*r(10)))}
        else if(g.how==='fast-break'){
          add(.24+.1*r(5),.5+wing*.12*r(10));add(.45+.06*r(6),.5+wing*(.18+.14*r(11)),'ball-movement');add(.76+.05*r(12),.5+wing*(.1+.14*r(13)));
        }else{
          const n=3+Math.floor(r(5)*2);
          for(let i=0;i<n;i++)
            add(.34+.5*i/n+.05*r(10+i),.5+wing*(wide?.12+.3*Math.sin(i/n*2.1):.16*Math.cos(i*2.4))+(r(20+i)-.5)*.12,i&&r(30+i)<.3?'ball-movement':'pass');
        }
        const near=g.body==='head';
        add(g.far?.72+.05*r(6):near?.91+.035*r(6):.88+.06*r(6),.5+(r(7)-.5)*(near?.14:.24),'pass',g.scorer);
      }
      if(goal.shot){[own.x,own.y]=flip(g.side,path.at(-1).u,path.at(-1).v);return {path,...target()}}
      return {path,mouth:flip(g.side,1,.455+.09*r(8)),gz:.15+.7*r(9)};
    }
    /* Plain goals carry no label; anything special gets one short line. V451: a corner and a counter are felt on the map, never written:
     * a corner met with the head is a headed goal, any other one a plain goal. */
    function goalKind(goal,shot){
      const g=howOf(goal),head=(g.body??shot?.body)==='head',how=g.how??shot?.how,L=(a,b)=>tr?a:b;
      if(g.kind==='own-goal')return L('KENDİ KALESİNE','OWN GOAL');
      if(g.kind==='penalty')return L('PENALTI','PENALTY');
      if(how==='free-kick')return L('SERBEST VURUŞ GOLÜ','FREE-KICK GOAL');
      if(how==='set-piece')return head?L('SERBEST VURUŞ · KAFA GOLÜ','FREE KICK · HEADER'):L('SERBEST VURUŞ ORGANİZASYONU','FREE-KICK ROUTINE');
      if(how==='throw-in-set-piece')return head?L('TAÇ ATIŞI · KAFA GOLÜ','THROW-IN · HEADER'):L('TAÇ ATIŞINDAN GOL','GOAL FROM A THROW-IN');
      if(head)return L('KAFA GOLÜ','HEADED GOAL');
      const distance=shot&&finished?Math.hypot((1-shot.x)*105,(shot.y-.5)*68):0;
      return g.far||distance>=22?L('UZAKTAN GOL','LONG-RANGE GOAL'):'';
    }
    // "L. Rota" from the shot list is "Lazaros Rota" in the scorers' list: show one spelling.
    const fullName=(side,name)=>{
      const m=String(name||'').match(/^(\p{L})\S*\.\s*(.+)$/u);if(!m)return name||null;
      const known=[...story.goals,...story.events||[]].filter(e=>e.side===side).flatMap(e=>[e.scorer?.name||e.scorer,e.player?.name||e.player]);
      const hits=[...new Set(known.filter(n=>n&&n!==name&&String(n).startsWith(m[1])&&String(n).endsWith(' '+m[2])))];
      return hits.length===1?hits[0]:name;
    };
    /* The best chances that stayed out, played like a goal attack so the ending is never given away.
     * Finished matches: supplied shots only. Forecasts: the replay's own chances, otherwise the simulated shots. */
    function missedChances(goals){
      // The usual number of chances for the scoreline, plus every clear one: no fixed ceiling, no filler.
      const CLEAR=.25,room=goals>6?0:goals>4?1:goals?2:3,busy=[...story.goals,...reviews].map(tick);
      const spread=(list,limit,worth)=>{
        const out=[];
        for(const c of list){
          if(out.length>=limit&&worth(c)<CLEAR)break; // sorted by danger
          if(c.kind==='penalty'){
            // The rebound may go in during the same minute: the spot kick comes first.
            const next=busy.find(m=>Math.abs(m-tick(c))<.25);if(next!=null)c.tick=c.shot.tick=next-.25;
            out.push(c);continue;
          }
          if(busy.every(m=>Math.abs(m-tick(c))>=(out.length>=limit?6:c.kind==='penalty'?.6:2.5))&&out.every(o=>Math.abs(tick(o)-tick(c))>=(finished?3:out.length<limit?18:8)))out.push(c);
        }
        return out;
      };
      const taker=s=>s.player||s.how==='penalty'&&(story.events||[]).find(e=>e.type==='penalty-miss'&&e.side===s.side&&Math.abs(e.min-s.min)<=1)?.player||null;
      const card=(s,extra={})=>({side:s.side,min:s.min,added:s.added||0,tick:s.tick,scorer:fullName(s.side,taker(s)?.name||taker(s)),
        kind:s.how==='penalty'?'penalty':'open',how:s.how||null,body:s.body||null,shot:s,...extra});
      if(finished){
        const danger=s=>(s.xg||0)+(s.how==='penalty'?1:0)+(s.type==='post'?.16:0)+(s.line?.25:0);
        // A missed penalty without shot data: the fact is known, where the ball went is not.
        const bare=(story.events||[]).filter(e=>e.type==='penalty-miss'&&Number.isFinite(eventTick(e))&&
          !shots3D.some(s=>s.how==='penalty'&&s.side===e.side&&Math.abs(s.min-e.min)<=1))
          .map(e=>({side:e.side,min:e.min,added:e.added||0,tick:eventTick(e),player:e.player?.name||e.player,how:'penalty',type:'miss',unknown:true}));
        return spread([...bare,...shots3D].filter(s=>(['save','miss','post'].includes(s.type)||s.line)&&danger(s)>=.15)
          .sort((a,b)=>danger(b)-danger(a)).map(s=>card(s)),room,c=>danger(c.shot));
      }
      const seed=preds[0].match.id||names2(),people=preds[0].match.stats?.insight?.eventPlayers||{};
      const squad=side=>{
        const all=(people[side?'away':'home']||[]).filter(p=>p.n&&!/^(gk|g|kaleci|goalkeeper)$/i.test(p.pos||''));
        const front=all.filter(p=>/^(?:f|a|st|cf|forward|attack|forvet|h.ucum)/i.test(p.pos||''));
        return front.length?front:all;
      };
      const wanted=[];
      for(const e of story.events||[])if(e.type==='penalty-miss')wanted.push({...e,type:e.saved?'save':'miss',pattern:'penalty',weight:2});
      for(const c of story.chances||[])if(c.pattern!=='penalty')wanted.push({...c,weight:(c.xg||0)+(c.type==='post'?.1:0)+(c.type==='save'?.04:0)+(c.line?.25:0)});
      if(!story.chances){
        const pool=shots3D.filter(s=>['save','miss'].includes(s.type)&&s.min>3&&s.min<89&&s.min!==45&&s.min!==46);
        for(const s of pool){
          const u=jitter(seed,s.min,s.side,'outcome'),list=squad(s.side);
          wanted.push({min:s.min,tick:s.tick,side:s.side,type:s.type==='miss'&&u<.3?'post':s.type,weight:s.xg*(.6+.8*jitter(seed,s.min,s.side,'pick')),
            player:list.length?list[Math.floor(jitter(seed,s.min,s.side,'who')*list.length)].n:null});
        }
      }
      wanted.sort((a,b)=>b.weight-a.weight);
      const made=wanted.map(w=>{
        // Reuse the shot already counted in the statistics for that minute.
        const fits=s=>s.side===w.side&&Math.abs(s.min-w.min)<=1&&['save','miss'].includes(s.type);
        const when=eventTick(w);
        const own=shots3D.find(s=>fits(s)&&s.min===w.min&&(s.type==='save')===(w.type==='save'))||shots3D.find(fits);
        return card({...(own||{}),side:w.side,min:w.min,added:w.added||0,tick:when,type:w.type,player:w.player?.name||w.player,
          how:w.pattern==='penalty'?'penalty':null,body:w.head?'head':null,line:!!w.line,xg:w.xg||own?.xg||.2},{pattern:w.pattern,own,weight:w.weight});
      });
      // Shots drawn only from the statistics never go past the usual number.
      const picked=spread(made,room,c=>story.chances||c.weight>=2?c.weight:0);
      for(const c of picked){
        const r=n=>jitter(seed,c.min,c.side,'miss',n),s=c.shot;
        const g=howOf(c);c.how=g.how||c.how;c.body=g.body||c.body;c.far=g.far;
        if(s.type==='save')s.gy=.462+.076*r(1),s.gz=.15+.6*r(2);
        else if(s.type==='post')s.gy=r(1)<.4?.5+.06*(r(3)-.5):r(1)<.7?.446:.554,s.gz=r(1)<.4?1:.2+.6*r(2);
        else s.gy=r(1)<.35?.47+.06*r(3):r(1)<.68?.4+.03*r(3):.57+.03*r(3),s.gz=r(1)<.35?1:.1+.6*r(2);
        const at=c.own?shots3D.indexOf(c.own):-1;
        if(at>=0)shots3D[at]=s;else shots3D.push(s);
      }
      shots3D.sort((a,b)=>a.tick-b.tick);
      return picked;
    }
    // Where a shot that stays out ends: on the keeper, the frame, the line, or past the goal.
    function missEnd(side,s){
      const gy=s.gy??.5,inside=gy>.44&&gy<.56;
      if(s.unknown)return {x:.985,y:.5,gz:.3};
      if(s.type==='save')return {x:.984,y:clamp(gy,.455,.545),gz:Math.min(.8,s.gz??.3)};
      if(s.type==='post')return Math.abs(gy-.5)<.045?{x:1,y:gy,gz:1}:{x:1,y:gy<.5?.446:.554,gz:Math.min(.9,s.gz??.4)};
      if(s.line)return {x:.992,y:clamp(gy,.46,.54),gz:.1};
      return inside?{x:1.035,y:gy,gz:1.7}:{x:1.035,y:clamp(gy,.3,.7),gz:Math.min(1.3,s.gz??.3)};
    }
    const missWord=(s,L=(a,b)=>tr?a:b)=>s.type==='post'?L('DİREKTEN DÖNDÜ','OFF THE WOODWORK'):s.line?L('ÇİZGİDEN ÇIKTI','CLEARED OFF THE LINE'):
      s.how==='penalty'?(s.type==='save'?L('KALECİ KURTARDI','PENALTY SAVED'):L('PENALTI KAÇTI','PENALTY MISSED')):
      s.type==='save'?L('KALECİ KURTARDI','SAVED'):L('GOL KAÇTI','CHANCE MISSED');
    function chanceKind(c){
      const L=(a,b)=>tr?a:b,parts=[];
      const how={'free-kick':L('Serbest vuruş','Free kick'),'set-piece':L('Serbest vuruş','Free kick'),
        'throw-in-set-piece':L('Taç atışı','Throw-in'),penalty:L('Penaltı','Penalty')}[c.how];
      if(how)parts.push(how);
      if(c.body==='head')parts.push(L('Kafa vuruşu','Header'));
      return parts.join(' · ');
    }
    // How long the crowd celebrates before the referee stops the game for VAR.
    const CHEERED=2.3;
    /* A penalty has its own stages before the strike: award (whistle), taker at the ball, second whistle, run-up. */
    const PENALTY={build:5,award:.1,taker:1.9,whistle:3.25,run:3.6};
    const stages=(e,K)=>e.kind==='penalty'?{build:PENALTY.build*K,penalty:Object.fromEntries(['award','taker','whistle','run'].map(k=>[k,PENALTY[k]/PENALTY.build]))}:null;
    const goalHolds=[];
    if(pressureView&&!story.summaryOnly){
      const list=story.goals.filter(g=>Number.isFinite(tick(g))),K=1/Math.sqrt(SP);
      for(const g of list){
        const attack=attackOf(g),legs=(attack?.path.length||1)-1;
        // The attack is drawn over the crowd's build-up, which lasts about 3.5 s in the recording.
        const build=attack?(legs?Math.min(3.1,1.2+legs*.65):1.5):.5;
        const review=reviews.some(r=>r.allowed&&r.side===g.side&&r.tick===tick(g));
        goalHolds.push({goal:g,side:g.side,attack,build:build*K,strike:(attack?.42:.12)*K,after:(review?CHEERED:1.9)*K,review,at:timeOf(tick(g)),...stages(g,K)});
      }
      // Long scorelines keep a watchable length; every goal still gets its full celebration.
      // A goal that VAR takes back is played as a real goal first: approach, roar, score. The check comes after.
      for(const e of reviews){
        if(e.allowed)continue;
        const goal={side:e.side,min:e.min,added:e.added||0,tick:e.tick,scorer:fullName(e.side,e.player),kind:'open',ruledOut:true};
        const attack=attackOf(goal),legs=(attack?.path.length||1)-1;
        goalHolds.push({goal,side:e.side,attack,ruledOut:true,review:true,build:(attack&&legs?Math.min(3.1,1.2+legs*.65):1.9)*K,strike:.42*K,after:CHEERED*K,at:e.at});
      }
      for(const c of missedChances(list.length)){
        const attack=attackOf(c),legs=attack.path.length-1;
        const build=legs?Math.min(3.1,1.2+legs*.65):1.9;
        goalHolds.push({goal:c,side:c.side,attack,miss:c.shot.type,build:build*K,strike:.42*K,after:1.5*K,at:timeOf(tick(c)),...stages(c,K)});
      }
      const total=goalHolds.reduce((n,h)=>n+h.build+h.strike,0),scale=Math.min(1,(18+2.2*Math.max(0,goalHolds.filter(h=>h.miss).length-2)+3.4*goalHolds.filter(h=>h.penalty).length)/Math.max(total,.01));
      for(const h of goalHolds){h.build*=scale;h.impact=h.build+h.strike;h.length=h.impact+h.after}
    }
    // The badges meet exactly on the kick-off whistle, so the opening adds no time.
    const CLASH={hit:tGame,stop:tGame+.045,end:tGame+.6};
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
    function drawPitch(c,t,power,flat,final,fx={}){
      const waves=fx.waves||[];
      // A strike hits the surface like a drum: the ring runs out from the goal mouth and dies away.
      const bounce=(u,v)=>{
        let sum=0;
        for(const w of waves){
          const d=Math.hypot(u-w.u,(v-w.v)*.42),front=w.age*1.5;
          if(d>front)continue;
          sum+=w.size*Math.sin(d*21-w.age*13)*Math.exp(-w.age*1.75-d*1.9)*Math.min(1,(front-d)*7);
        }
        return sum;
      };
      // V440: at a whistle the surface settles, and it rises again with the restart; both used to happen in a single frame.
      const live=fx.live??(flat||final?0:1);
      const edge=v=>live<=0?.5:.5*(1-live)+live*clamp(.5+.387*power+(.064-.034*Math.abs(power))*Math.sin(v*6+t*2.7)+.025*Math.cos(v*10-t*2),.055,.945);
      // The corner flags hold the far corners down, so a wave never lifts them into the labels above.
      const pin=(u,v)=>v>=.5?1:1-.68*(1-2*v)*Math.exp(-((Math.min(u,1-u)/.075)**2));
      const height=(u,v)=>raised(u,v)*pin(u,v);
      function raised(u,v){
        if(live>=1)return played(u,v);
        const rest=flat?0:final?density(u,v):0;
        return live<=0?rest:rest*(1-live)+live*played(u,v);
      }
      function density(u,v){
        const x=u*48,y=v*16,i=Math.min(47,Math.floor(x)),j=Math.min(15,Math.floor(y));
        const lerp=row=>row[i]+(row[i+1]-row[i])*(x-i);
        return (lerp(heat[j])*(1-y+j)+lerp(heat[j+1])*(y-j))*(1-(fx.level||0));
      }
      function played(u,v){
        const spring=waves.length?bounce(u,v):0;
        // A broad lifting front travels with the attacking side. Keep the top edge below the labels.
        const strength=Math.abs(power),r=(u-edge(v)+.065*power)/(.145+.04*strength);
        const ridge=(14+66*strength)*(1+.48*Math.sin(Math.PI*v))*
          Math.exp(-r*r)*(.92+.08*Math.cos(v*6+u*3+t*2));
        const rest=1-.94*(fx.calm||0);
        return Math.min(42+152*v,spring*Math.max(.4,rest)+rest*(4+ridge*(.4+.6*Math.sin(v*Math.PI*.77))+6*Math.sin(u*10+v*3-t*3)+3*Math.sin(u*15-v*11+t*2)));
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
      fx.overlay?.(point,edge);
      c.restore();
    }
    function fieldFrame(c,t,state,cover){
      const review=state?.type==='var'?state:null,hold=state?.type==='hold'?state:null;
      const m=preds[0].match,names=[m.home,m.away],clock=minuteAt(t);
      const building=hold&&hold.age<hold.impact;
      const pending=(review&&review.age<decisionAt)||building;
      // The goal stands on the board until the referee takes it back.
      const provisional=hold?.ruledOut&&!building?hold.goal:review&&!review.allowed&&review.age<decisionAt?
        goalHolds.find(h=>h.ruledOut&&h.at===review.at&&h.side===review.side)?.goal:null;
      const missed=hold?.miss?hold.age-hold.impact:-1;
      const party=hold&&!hold.miss?hold.age-hold.impact:review?.allowed?review.age-decisionAt:-1;
      const scoredBy=hold?.miss?null:hold?.goal||(review?.allowed?story.goals.find(g=>g.side===review.side&&tick(g)===review.tick):null);
      const partySide=hold?.side??review?.side??0;
      const attackOpen=hold?ease(hold.age/.45)*(1-ease((hold.age-hold.length+.35)/.35)):0;
      // The period's shots, lit up after the whistle.
      const mapAt=mapped&&t>=tHT&&t<tH2?tHT:fullMap&&t>=tFT?tFT:null;
      let map=null;
      if(mapAt!=null){
        const list=shots3D.filter(s=>s.tick<=(mapAt===tHT?split:lastMinute)+1e-6);
        if(list.length)map={age:t-mapAt,list,span:MAP.span(list.length),leave:t>=tFT?0:ease((t-(tH2-.28))/.28),full:t>=tFT,
          best:list.reduce((a,b)=>(b.xg||0)>(a.xg||0)?b:a)};
      }
      // The pitch grows for the lights and gives the numbers below their place back.
      const mapOpen=map?ease((map.age-.38)/.34)*(1-ease((t-(map.full?tFT+mapLength(map.list.length):tH2-.36))/.32)):0;
      const open=Math.max(attackOpen,mapOpen);
      const teamInk=statColors[partySide].core;
      const poster=cover==='clash',clash=poster?CLASH.hit*.8:!cover&&!story.summaryOnly&&t<CLASH.end&&!state?t:null;
      const mm=building||provisional?Math.max(0,(review?review.tick:tick(hold.goal))-.0001):clock+1e-7;
      const score=[...(story.summaryOnly?poster?[0,0]:preds[0].score:P.scoreAt(story,mm))],shown=incidents3D.filter(e=>tick(e)<=mm);
      if(provisional){score[provisional.side]++;shown.push({...provisional,type:'goal'})}
      const flat=isBreak(t)||(extra&&t>=tExtraHalf&&t<tExtraSecond),final=t>=tFT;
      const settle=at=>1-ease((t-at)/.4),rise=at=>ease((t-at)/.55);
      const live=final?settle(tFT):extra&&t>=tExtraSecond?rise(tExtraSecond):extra&&t>=tExtraHalf?settle(tExtraHalf):t>=tH2?rise(tH2):t>=tHT?settle(tHT):1;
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
      background(c,t,cover,party,()=>{
        if(party<0)return;
        // The scoring side floods the backdrop from the goal mouth, under every panel.
        const gx=partySide?70:930,gy=905,reach=60+2300*ease(party/.6);
        const flood=c.createRadialGradient(gx,gy,0,gx,gy,reach);
        const a=.7*clamp(1-(party-.45)/1.2,0,1);
        flood.addColorStop(0,hexA(teamInk,a));flood.addColorStop(.72,hexA(teamInk,a*.62));flood.addColorStop(1,hexA(teamInk,0));
        c.fillStyle=flood;c.fillRect(0,0,W,H);
      });
      if(cover)profileInset(c,cover);
      c.save();c.scale(1.5,1.5);c.translate(0,24);
      if(clash>=CLASH.hit){const a=clash-CLASH.hit,q=8*Math.exp(-a*9);c.translate(q*Math.sin(a*70),q*.7*Math.cos(a*58))}
      const ambience=spec.concept==='prestige'?'#b18b54':th.accent;
      const glow=c.createRadialGradient(312,202,8,312,202,470);
      glow.addColorStop(0,hexA(ambience,spec.concept==='prestige'?.08:.22));glow.addColorStop(1,hexA(ambience,0));
      box(0,0,720,690,glow);
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(-10,290+i*30);c.quadraticCurveTo(320,70+i*29,730,260+i*30);
        c.lineWidth=4;c.strokeStyle=hexA(ambience,.09);c.stroke();
      }
      box(34,182,604,282,'rgba(5,12,26,.82)',16);
      if(look)look.edge(c,{x:34,y:182,w:604,r:16},{progress:played(t),since:party>=0?party:Infinity,seed:21,max:7,drip:5,puff:.25});
      if(leagueLogo)leagueBadge(c,44,125,42);
      text(up(title,lang),leagueLogo?96:44,137,25,th.accent,'left',300);
      text(spec.subtitle||sub,leagueLogo?96:44,162,16,ink,'left',300);
      text([spec.dateLabel,spec.roundLabel].filter(Boolean).join(' · '),628,125,15,muted,'right',224);
      if(spec.logo?.width){c.save();c.translate(628,158);c.scale(.53,.53);avatar(c,spec.logo,0,0);c.restore()}
      text('next90sim',585,158,21,ink,'right');
      box(44,183,584,1,rule);
      for(const k of [0,1]){
        const x=k?514:158,[fill,edge]=kits[k];
        if(clash==null)crest(c,names[k],x,225,34,fill);
        text(upName(spec.localizedNames?.[names[k]]||names[k]),x,277,24,ink,'center',204);
        box(x-57,293,57,4,fill);box(x,293,57,4,edge);
        const jump=party>=0&&k===partySide?.62*Math.exp(-party*2.6)*(1+.35*Math.cos(party*13)):0;
        if(jump>.01){
          c.save();c.translate(k?386:286,253);c.scale(1+jump,1+jump);c.shadowColor=teamInk;c.shadowBlur=36*jump/.62;
          text(score[k],0,0,69,ink,'center',79);c.restore();
        }else text(score[k],k?386:286,253,69,ink,'center',79);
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
      // The front overshoots and settles when momentum swings, like a stretched sheet.
      const late=pressureAt(story.momentum,Math.max(0,Math.min(mm,story.graphEnd??lastMinute)-1.4));
      let power=clamp(signal+impulse+.32*(signal-late)*Math.cos(t*4.2),-1,1);
      const period=x=>x<=split?0:x<=regulationEnd?1:x<=extraSplit?2:3;
      const half=t<tH2?0:!extra||t<tRegEnd?1:t<tExtraSecond?2:3; // what is on the clock now: nothing from the half before is news any more
      if(live>0){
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
        upName(spec.localizedNames?.[names[+(power<0)]]||names[+(power<0)])+en(' BASKISI',' PRESSURE');
      const spot=building&&hold.penalty;
      if(hold){
        const man=hold.manner||(hold.manner=mannerOf(hold.attack,hold.goal)),dir=partySide?-1:1,z=hold.age/Math.max(.3,hold.build*.9);
        // A counter begins under pressure: the front first leans on the team that is about to break, then flips over.
        if(man.counter){const w=ease(clamp((z-.20)/.5,0,1));power+=(-dir*.55-power)*ease(z/.14)*(1-w);power+=(dir*.97-power)*w}
        else power+=(dir*.97-power)*ease(z);
      }
      const waves=[];
      if(party>=0&&party<3){const at=hold?.attack?.mouth||[partySide?0:1,.5];waves.push({u:at[0],v:at[1],age:party,size:46})}
      if(missed>=0&&missed<2.4){const [u,v]=hold.attack.mouth;waves.push({u:clamp(u,0,1),v,age:missed,size:20})}
      const recent=live<=0||hold||review?[]:shots3D.filter(s=>s.type!=='goal'&&!goalHolds.some(h=>h.miss&&h.attack.shot===s)&&mm>=s.tick&&(mm-s.tick)*minuteDuration<1.1&&period(s.tick)>=half);
      const liveShots=flat||final?[]:recent;
      for(const s of recent){
        const age=(mm-s.tick)*minuteDuration-.3;
        if(age>0)waves.push({u:s.side?0:1,v:.5,age,size:9+26*(s.xg||0)});
      }
      const push=hold?ease((hold.age-hold.build*(hold.penalty?.07:.72))/(hold.penalty?1:.6))*open:0;
      const close=hold?.penalty?push:0;
      const zoom=1+(close?1.75:.42)*push,pitchScale=.755+.52*open+.72*close;
      c.save();
      if(open>0){c.beginPath();c.rect(34,458+22*close,604,302-26*close);c.clip();box(34,480,604,276,'rgba(4,9,20,'+.9*open+')',12)}
      const anchor=partySide?-18:690;
      const kick=party>=0&&hold?7*Math.exp(-party*4.2):0;
      c.translate(kick*Math.sin(party*47),kick*.6*Math.cos(party*39));
      c.translate(anchor,0);c.scale(zoom,1);c.translate(-anchor,0);
      const deep=pitchScale;
      const lift=492+(17+17*push)*open-496*deep;
      c.translate(0,lift+(612-589*deep-lift)*close);c.scale(1,deep);
      drawPitch(c,t,power,flat,final,{waves,live,calm:close,level:.7*mapOpen,overlay:(point,edge)=>attackLayer(c,{map,open,point,edge,t,mm,power,live,final,hold,review,party,missed,partySide,liveShots,
        squash:zoom/deep,zoom,text,close})});
      c.restore();
      const lit=map?map.list.filter((s,i)=>map.age>=MAP.wait+map.span*(map.list.length>1?i/(map.list.length-1):0)):[];
      const swap=map?ease((map.age-.45)/.25)*(map.full?1-map.leave:1-ease((t-(tH2-.5))/.16)):0,targets=[];
      if(map&&swap>0){
        // Each side's count stands above the goal it shot at, in its own colour, and how many were on target beside the title.
        // Counted with the lights; once they are all on, both numbers are those of the statistics below.
        c.save();c.globalAlpha=swap;
        const told=liveStats?liveStats(mm):totals[Math.min(totals.length-1,Math.floor(mm))],all=lit.length===map.list.length,typed=map.list.some(s=>s.type);
        const upTo=(n,most)=>Number.isFinite(most)?all?most:Math.min(n,most):n;
        for(const k of [0,1]){
          const x=k?44:628,own=lit.filter(s=>s.side===k),count=upTo(own.length,told[k]?.shots),target=upTo(own.filter(onTarget).length,told[k]?.onTarget);
          const word=tr?' ŞUT':count===1?' SHOT':' SHOTS',ink=statColors[k].number;
          text(upName(spec.localizedNames?.[names[k]]||names[k])+'  '+count+word,x,448,18,ink,k?'left':'right',285);
          if(typed||Number.isFinite(told[k]?.onTarget))targets[k]={label:target+en(' İSABETLİ',' ON TARGET'),ink};
        }
        c.restore();
      }
      if(!spot&&(!map||map.age<.45)){c.save();c.globalAlpha=map?1-ease((map.age-.3)/.15):1;text(tag,44,448,17,muted,'left',242);c.restore()}
      const latest=party>=0&&scoredBy&&!review?{...scoredBy,type:'goal'}:shown.at(-1); // a rebound shares its minute with the missed penalty
      const resultColor=pending?'#ffdc79':review?.allowed?mint:'#ff7581';
      if(review){
        const state=review.age<.85?en('Gol','Goal'):pending?en('VAR inceliyor','VAR checking'):review.allowed?en('VAR onayladı','VAR confirmed'):en('VAR iptal etti','VAR disallowed');
        text([review.player,state].filter(Boolean).join(' · '),628,448,18,resultColor,'right',328);
      }else if(spot){ // the band above says it all
      }else if(!flat&&!final&&latest&&mm-tick(latest)<3&&period(tick(latest))>=half){
        const activity={goal:en('GOL','GOAL'),sub:en('Değişiklik','Substitution'),yellow:en('Sarı kart','Yellow card'),red:en('Kırmızı kart','Red card'),'second-yellow':en('İkinci sarı','Second yellow'),'penalty-miss':en('Penaltı kaçtı','Missed penalty'),var:en('Gol iptal','No goal')};
        text([label(latest),activity[latest.type]].filter(Boolean).join(' · '),628,448,18,ink,'right',325);
      }else if(liveShots.length){
        const s=liveShots.at(-1),what={save:en('KURTARIŞ','SAVED'),block:en('ŞUT BLOKLANDI','BLOCKED'),post:en('DİREK','OFF THE POST'),miss:en('ŞUT DIŞARI','OFF TARGET')}[s.type]||en('ŞUT','SHOT');
        text([fullName(s.side,s.player),what].filter(Boolean).join(' · '),628,448,18,statColors[s.side].number,'right',325);
      }else if(swap<=0)text(final?en('MAÇ SONU','FULL TIME'):flat?'':t<tHT?en('1. YARI','1ST HALF'):extra&&t>=tRegEnd?en('UZATMALAR','EXTRA TIME'):en('2. YARI','2ND HALF'),628,448,17,muted,'right');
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
      }else if(map){
        // The whistle's own sign first, then the lights go down behind it.
        const a=ease(map.age/.16)*(1-ease((map.age-.42)/.24));
        if(a>0){c.save();c.globalAlpha=a;box(174,552,324,62,'#081426f5',9);text(map.full?en('MAÇ SONU','FULL TIME'):en('İLK YARI SONU','HALF TIME'),336,583,30,mint,'center',304);c.restore()}
        if(swap>0&&!(final&&decisions[0])){c.save();c.globalAlpha=swap;const label=map.full?en('MAÇIN ŞUTLARI','FULL-MATCH SHOTS'):en('İLK YARININ ŞUTLARI','FIRST-HALF SHOTS');c.font=font(17);const w=c.measureText(label).width+22;box(336-w/2,528,w,24,'#081426f0',6);text(label,336,540.5,17,mint,'center',w-10);
          // Beside the title, outside the pitch: a filled mark like the ones on it, and the number on target.
          targets.forEach((x,k)=>{
            c.font=font(17);const wide=Math.min(150,c.measureText(x.label).width),left=k?44:628-wide-18;
            c.beginPath();c.arc(left+6,540,5,0,7);c.fillStyle=x.ink;c.fill();c.strokeStyle='#fff';c.lineWidth=1.3;c.stroke();text(x.label,left+18,540.5,17,x.ink,'left',150);
          });
          c.restore()}
        if(final&&decisions[0]){box(86,604,500,49,'#081426e8',6);text(decisions[0].line,336,628,21,ink,'center',470)}
      }else if(flat){
        const late=extra&&t>=tExtraHalf,[from,to]=late?[tExtraHalf,tExtraSecond]:[tHT,tH2];
        c.save();c.globalAlpha=ease((t-from)/.16)*(1-ease((t-to+.16)/.16));box(174,552,324,62,'#081426f5',9);
        text(late?en('UZATMA DEVRE ARASI','EXTRA TIME INTERVAL'):en('İLK YARI SONU','HALF TIME'),336,583,30,mint,'center',304);c.restore();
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
      const stats=liveStats?liveStats(mm):totals[Math.min(totals.length-1,Math.floor(mm))];
      c.translate(0,-14);
      c.save();c.globalAlpha=map?1-ease(mapOpen/.32):1-open; // the map and the numbers never lie over each other
      box(38,696,596,111,'#0a1326e8',12);
      if(look)look.edge(c,{x:38,y:696,w:596,r:12},{progress:played(t),since:party>=0?party:Infinity,seed:22,max:5,drip:4,puff:0});
      if(finished)text(mm>=lastMinute-1e-6?en('MAÇ SONU VERİLERİ','FULL-TIME STATS'):en('MAÇ İSTATİSTİKLERİ','MATCH STATS'),336,715,13,muted);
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
      const choices=[['possession',en('TOPLA OYNAMA','POSSESSION')],['shots',en('ŞUT','SHOTS')],['onTarget',en('İSABETLİ ŞUT','ON TARGET')],['corners',en('KORNER','CORNERS')],['expected','xG'],
        ['yellow',en('SARI KART','YELLOW')],['fouls',en('FAUL','FOULS')],['offsides',en('OFSAYT','OFFSIDES')],['red',en('KIRMIZI KART','RED')]];
      // Some cups are published without shots or xG: use the numbers that exist instead of empty columns.
      const known=finished?choices.filter(([key])=>totals[0].every(side=>Number.isFinite(side?.[key]))):[];
      const metrics=(known.length?known:choices).slice(0,5);
      metrics.forEach(([key,name],j)=>{
        const x=336+(j-(metrics.length-1)/2)*114,values=stats.map(a=>a[key]),sum=values[0]+values[1];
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
      c.restore();
      // Goal: the graph takes the hit and rings.
      c.save();
      if(party>=0){const a=9*Math.exp(-party*3.1);c.translate(a*Math.sin(party*43),a*.8*Math.cos(party*37))}
      c.translate(0,-4);box(38,814,596,221,'#090f21e8',12);
      if(look)look.edge(c,{x:38,y:814,w:596,r:12},{progress:played(t),since:party>=0?party:Infinity,seed:23,max:4,drip:4,puff:0});
      if(party>=0){c.save();rr(c,38,814,596,221,12);c.strokeStyle=hexA(teamInk,clamp(1-party/1.5,0,1));c.lineWidth=3.5;c.stroke();c.restore()}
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
      if(party>=0){
        // A spike in club colour grows out of the goal minute and settles into the curve.
        const x=at(Math.min(tick(scoredBy||hold.goal),lastMinute)),dir=partySide?1:-1,peak=50*Math.exp(-party*1.5)*Math.abs(Math.cos(party*8));
        c.beginPath();c.moveTo(x-15,base);c.quadraticCurveTo(x-3,base+dir*peak*.35,x,base+dir*peak);c.quadraticCurveTo(x+3,base+dir*peak*.35,x+15,base);
        c.fillStyle=kits[partySide][1];c.fill();c.strokeStyle=kits[partySide][0];c.lineWidth=2;c.stroke();
        const ring=clamp(party/.7,0,1);
        c.beginPath();c.arc(x,partySide?988:873,8+34*ring,0,7);c.strokeStyle='rgba(255,255,255,'+(1-ring)+')';c.lineWidth=3;c.stroke();
      }
      box(left,base,width,1,'#8994aa');box(at(until),882,1,98,ink);
      const taken=[[],[]];
      for(const e of shown){
        const x=markerX(at(tick(e)),taken[e.side],19,50,620);
        taken[e.side].push(x);badge(e,x,e.side?992:869,8);
      }
      c.restore();
      c.translate(0,57);
      if(spot)penaltyBanner(c,{hold,text,box,label,stamp,en});
      if(party>=0&&scoredBy&&hold)goalBanner(c,{party,side:partySide,goal:scoredBy,shot:hold?.attack?.shot,left:hold.length-hold.age,text,box,label,stamp,en});
      if(missed>=0)missBanner(c,{age:missed,hold,left:hold.length-hold.age,text,box,label,stamp,en});
      c.restore();
      if(clash!=null)crestClash(c,clash,names,poster);
    }
    /* Opening: both badges charge in from the sides, collide on the kick-off whistle and spring back to their places. */
    // Cover image: the last moment before the collision, both badges whole, large and lit, in a box 604 wide at x=34.
    function posterBadges(c,names,colors,y,h,cy){
      const cx=336;c.save();rr(c,34,y,604,h,16);c.clip();
      for(const k of [0,1]){
        const x=cx+(k?1:-1)*150,g=c.createRadialGradient(x,cy,20,x,cy,205),tint=colors[k][1];
        g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(.42,'rgba(255,255,255,.26)');g.addColorStop(.7,hexA(tint,.24));g.addColorStop(1,hexA(tint,0));
        c.fillStyle=g;c.fillRect(34,y,604,h);
      }
      const f=c.createRadialGradient(cx,cy,0,cx,cy,120);
      f.addColorStop(0,'rgba(255,250,232,.95)');f.addColorStop(.16,'rgba(255,226,150,.62)');f.addColorStop(.5,'rgba(255,196,96,.2)');f.addColorStop(1,'rgba(255,190,90,0)');
      c.save();c.translate(cx,cy);c.scale(.62,1.3);c.translate(-cx,-cy);c.fillStyle=f;c.fillRect(cx-200,cy-200,400,400);c.restore();
      for(const k of [0,1]){c.save();c.translate(cx+(k?1:-1)*150,cy);c.rotate((k?-1:1)*.05);crest(c,names[k],0,0,108,colors[k][0]);c.restore()}
      c.restore();
    }
    function crestClash(c,t,names,poster=false){
      const {hit,stop,end}=CLASH,cx=336,cy=332,big=92,a=t-hit;
      c.save();c.scale(1.5,1.5);c.translate(0,24);
      c.save();rr(c,34,182,604,282,16);c.clip();
      c.fillStyle='rgba(4,8,20,'+.94*(1-ease((a-.16)/.36))+')';c.fillRect(34,182,604,282);
      // Each side floods its half in the club colour until they meet.
      for(const k of [0,1]){
        const g=c.createLinearGradient(k?638:34,0,cx,0),v=(.22+.3*ease(t/hit))*(a<0?1:Math.exp(-a*5));
        g.addColorStop(0,hexA(statColors[k].core,v));g.addColorStop(1,hexA(statColors[k].core,v*.12));
        c.fillStyle=g;c.fillRect(k?cx:34,182,302,282);
        // Speed lines behind the charging badge.
        if(a<0){
          c.lineCap='round';
          for(let i=0;i<9;i++){
            const y=cy-84+i*21,q=((i*.618)%1),x=(k?cx+40+q*250:cx-40-q*250)+(k?1:-1)*(-t*260),long=(50+70*q)*ease(t/.2);
            c.strokeStyle='rgba(255,255,255,'+(.1+.22*q)*clamp(t/.12,0,1)+')';c.lineWidth=1.4+1.6*q;
            c.beginPath();c.moveTo(x,y);c.lineTo(x+(k?long:-long),y);c.stroke();
          }
        }
      }
      if(a>=0){
        const f=c.createRadialGradient(cx,cy,0,cx,cy,330),v=.95*Math.exp(-a*8);
        f.addColorStop(0,'rgba(255,255,255,'+v+')');f.addColorStop(.35,'rgba(255,232,170,'+.55*v+')');f.addColorStop(1,'rgba(255,200,110,0)');
        c.fillStyle=f;c.fillRect(34,182,604,282);
      }
      c.restore();
      const place=(k,time)=>{
        const dir=k?1:-1,home=[k?514:158,225],touch=cx+dir*big*.74;
        if(time<hit){
          const w=.05*Math.sin(Math.PI*clamp(time/.13,0,1)),q=clamp((time-.09)/(hit-.09),0,1),e=q*q*(2.4*q-1.4+1)/2;
          return {x:cx+dir*(238+w*300)+(touch-cx-dir*(238+w*300))*e,y:cy,r:big,turn:dir*(-.13*q),sx:1+.1*q,sy:1-.06*q};
        }
        if(time<stop)return {x:touch-dir*5,y:cy,r:big,turn:0,sx:.84,sy:1.1};
        const q=clamp((time-stop)/(end-stop),0,1),e=back(q),settle=ease(q*1.1);
        return {x:touch+(home[0]-touch)*e,y:cy+(home[1]-cy)*settle,r:big+(34-big)*ease(q*1.3),turn:dir*.16*Math.sin(Math.PI*q*2)*(1-q),sx:1-.16*Math.exp(-q*14),sy:1+.1*Math.exp(-q*14)};
      };
      if(poster){posterBadges(c,names,kits.map((k,i)=>[k[0],statColors[i].core]),182,282,cy);c.restore();return}
      const put=(k,s,alpha)=>{c.save();c.globalAlpha=alpha;c.translate(s.x,s.y);
        if(alpha===1&&s.r>40){
          // A soft light behind the badge keeps a red one readable on red.
          const g=c.createRadialGradient(0,0,s.r*.2,0,0,s.r*1.35),v=.34*(s.r-34)/(big-34);
          g.addColorStop(0,'rgba(255,255,255,'+v+')');g.addColorStop(.6,'rgba(255,255,255,'+v*.45+')');g.addColorStop(1,'rgba(255,255,255,0)');
          c.fillStyle=g;c.fillRect(-s.r*1.4,-s.r*1.4,s.r*2.8,s.r*2.8);
        }
        c.rotate(s.turn);c.scale(s.sx,s.sy);crest(c,names[k],0,0,s.r,kits[k][0]);c.restore()};
      c.save();rr(c,34,182,604,282,16);c.clip();
      if(a<0&&t>.12)for(const k of [0,1])for(let i=4;i;i--)put(k,place(k,Math.max(0,t-i*.018)),.13*(1-i/6));
      c.restore();
      for(const k of [0,1])put(k,place(k,t),1);
      if(a>=0){
        c.save();rr(c,34,182,604,282,16);c.clip();
        c.lineCap='round';
        for(const w of [0,.07]){const z=clamp((a-w)/.42,0,1);if(z>0&&z<1){c.beginPath();c.ellipse(cx,cy,30+230*ease(z),30+150*ease(z),0,0,7);c.strokeStyle='rgba(255,240,205,'+.8*(1-z)+')';c.lineWidth=5*(1-z)+.6;c.stroke()}}
        for(let i=0;i<64;i++){
          const q=(i*i*.137+i*.271)%1,life=.28+.34*((i*.733)%1),z=a/life;if(z>=1)continue;
          const turn=i*2.399,speed=260+640*q,go=(1-Math.exp(-a*4.5))/4.5,x=u=>cx+Math.cos(turn)*speed*u,y=u=>cy+Math.sin(turn)*speed*.72*u+190*u*u;
          const tail=Math.max(0,go-.03-.02*q),col=i%4===0?'#ffffff':i%4===1?'#ffd166':i%4===2?statColors[0].number:statColors[1].number;
          c.globalAlpha=1-z*z;c.strokeStyle=col;c.lineWidth=(3.4-1.6*q)*(1-.5*z);c.beginPath();c.moveTo(x(tail),y(tail));c.lineTo(x(go),y(go));c.stroke();
        }
        c.restore();
      }
      c.restore();
    }
    /* Penalty: first the award, then the taker's name while the referee gets ready. */
    function penaltyBanner(c,{hold,text,box,label,stamp,en}){
      const {side,goal,penalty,build,age}=hold,dir=side?1:-1,gold='#ffd166',club=side?preds[0].match.away:preds[0].match.home;
      const team=upName(spec.localizedNames?.[club]||club),who=label(goal),step=build*penalty.taker;
      const second=age>=step,local=second?age-step:age-build*penalty.award;
      if(local<0)return;
      c.save();c.beginPath();c.rect(35,301,602,134);c.clip();c.save();c.translate(dir*620*(1-ease(age/.32)),0);
      box(35,301,602,134,'#0b1526');
      const flash=second?.2:.24+.5*Math.exp(-local*2.4)*Math.abs(Math.cos(local*9)),glow=c.createLinearGradient(35,0,637,0);
      glow.addColorStop(0,hexA(gold,side?.05:flash));glow.addColorStop(1,hexA(gold,side?flash:.05));
      c.fillStyle=glow;c.fillRect(35,301,602,134);box(side?629:35,301,8,134,statColors[side].core);
      c.translate(0,second?26*(1-ease(local/.3)):0);c.globalAlpha=second?ease(local/.25):1;
      if(!second){
        const punch=1+.55*Math.exp(-local*7);
        text(stamp(goal)+'  ·  '+en('HAKEM ORTA NOKTAYI GÖSTERDİ','THE REFEREE POINTS TO THE SPOT'),336,325,19,'#bcc9db','center',560);
        c.save();c.translate(336,369);c.scale(punch,punch);text(en('PENALTI!','PENALTY!'),0,0,64,gold,'center',560);c.restore();
        text(en(team+' PENALTI KAZANDI','PENALTY TO '+team),336,418,23,statColors[side].number,'center',560);
      }else{
        text(stamp(goal)+'  ·  '+en('PENALTI','PENALTY'),336,327,20,gold,'center',560);
        text(who||team,336,372,48,'#ffffff','center',560);
        text(age<build*penalty.whistle?en('TOPUN BAŞINDA','STEPS UP'):en('VURUŞ İÇİN GELİYOR','STARTS THE RUN-UP'),336,417,22,statColors[side].number,'center',560);
      }
      c.restore();c.restore();
    }
    /* The chance stayed out: a dark, quieter band with the club's edge colour. */
    function missBanner(c,{age,hold,left,text,box,label,stamp,en}){
      const {side,goal,attack}=hold,s=attack.shot,enter=ease(age/.3),leave=clamp(left/.28,0,1),dir=side?1:-1;
      const {number}=statColors[side],mark=s.type==='post'||s.line?'#ffd166':s.type==='save'?'#74d4ff':'#ff8a94';
      c.save();c.globalAlpha=leave;c.beginPath();c.rect(35,301,602,134);c.clip();c.translate(dir*620*(1-enter),0);
      box(35,301,602,134,'#0b1526');
      const glow=c.createLinearGradient(35,0,637,0);glow.addColorStop(0,hexA(mark,side?.04:.26));glow.addColorStop(1,hexA(mark,side?.26:.04));
      c.fillStyle=glow;c.fillRect(35,301,602,134);
      box(side?629:35,301,8,134,statColors[side].core);
      const who=label(goal)||upName(spec.localizedNames?.[side?preds[0].match.away:preds[0].match.home]||(side?preds[0].match.away:preds[0].match.home));
      const kind=chanceKind(goal);
      text([stamp(goal),goal.kind==='penalty'?en('PENALTI','PENALTY'):en('TEHLİKELİ ATAK','BIG CHANCE'),goal.kind==='penalty'?'':kind].filter(Boolean).join('  ·  '),336,327,20,'#bcc9db','center',560);
      const punch=1+.22*Math.exp(-age*7);
      c.save();c.translate(336,371);c.scale(punch,punch);text(missWord(s),0,0,50,mark,'center',560);c.restore();
      text(who,336,416,25,number,'center',560);
      c.restore();
    }
    /* The scorer is announced on a captain's-style armband in the club colours: a roll runs across, the cloth pulls tight
     * around the arm, and it is rolled up again at the end. */
    function goalBanner(c,{party,side,goal,shot,left,text,box,label,stamp,en}){
      const dir=side?1:-1,[rim,core]=[statColors[side].rim,statColors[side].core];
      const lum=[16,8,0].map(n=>parseInt(core.slice(1),16)>>n&255).reduce((n,v,i)=>n+v*[.299,.587,.114][i],0);
      const ink=lum>150?'#0a1222':'#ffffff',edge=ink==='#ffffff'?'rgba(5,10,24,.55)':'rgba(255,255,255,.5)';
      const X=35,Y=301,WW=602,HH=134,roll=party<.46?1-Math.pow(1-clamp(party/.46,0,1),2.2):1,shut=1-ease(left/.3),open=Math.min(roll,1-shut);
      if(open<=0)return;
      const from=side?X+WW:X,head=from-dir*(WW+30)*open,rolling=open<1;
      // The cloth is loose while it unrolls, then snaps tight with a short spring.
      const snap=party-.44,tight=snap<0?0:1-Math.exp(-7*snap)*Math.cos(17*snap),loose=(1-clamp(tight,0,1))*3.4;
      const top=Y+9,tall=HH-25,bow=x=>{const q=(x-X-WW/2)/(WW/2);return 11*tight*q*q+loose*Math.sin(x*.021-party*11)};
      const line=(y,a=X-4,b=X+WW+4)=>{for(let k=0;k<=36;k++){const x=a+(b-a)*k/36;c.lineTo(x,y+bow(x))}};
      const cloth=(y0,y1)=>{c.beginPath();line(y0);line(y1,X+WW+4,X-4);c.closePath()};
      c.save();c.beginPath();c.rect(X,Y,WW,HH);c.clip();
      const cut=()=>{c.beginPath();if(dir>0)c.rect(head,Y-10,X+WW+10-head,HH+20);else c.rect(X-10,Y-10,head-X+10,HH+20);c.clip()};
      c.save();cut();box(X,Y,WW,HH,'#081120');
      c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=14;c.shadowOffsetY=6;cloth(top,top+tall);c.fillStyle=core;c.fill();c.restore();
      c.save();cloth(top,top+tall);c.clip();
      // Knitted ribs, the two trim stripes and their stitching.
      c.lineWidth=1;c.strokeStyle='rgba(255,255,255,.07)';for(let y=top+3;y<top+tall;y+=4){c.beginPath();line(y);c.stroke()}
      for(const y of [top+5,top+tall-11]){cloth(y,y+6);c.fillStyle=rim;c.fill()}
      c.setLineDash([7,5]);c.lineWidth=1.5;c.strokeStyle=ink==='#ffffff'?'rgba(255,255,255,.6)':'rgba(10,18,34,.5)';
      for(const y of [top+14,top+tall-14]){c.beginPath();line(y);c.stroke()}
      c.setLineDash([]);
      // Round the arm: light in the middle, both ends turning away into the shade, with the pull lines of a tight band.
      const round=c.createLinearGradient(X,0,X+WW,0),dark=.2+.42*clamp(tight,0,1.1);
      for(const [q,a] of [[0,dark],[.09,dark*.42],[.2,0],[.8,0],[.91,dark*.42],[1,dark]])round.addColorStop(q,'rgba(0,0,0,'+a+')');
      c.fillStyle=round;c.fillRect(X,Y,WW,HH);
      const sheen=c.createLinearGradient(0,top,0,top+tall);sheen.addColorStop(0,'rgba(255,255,255,.2)');sheen.addColorStop(.35,'rgba(255,255,255,.05)');sheen.addColorStop(1,'rgba(0,0,0,.24)');
      c.fillStyle=sheen;c.fillRect(X,Y,WW,HH);
      c.lineCap='round';
      for(const k of [0,1])for(let i=0;i<4;i++){
        const x=k?X+WW-9-i*8:X+9+i*8,y=top+24+i*17;
        c.beginPath();c.moveTo(x,y+bow(x));c.quadraticCurveTo(x+(k?-16:16),y+4+bow(x),x+(k?-34:34),y-3+bow(x));c.strokeStyle='rgba(0,0,0,'+.2*clamp(tight,0,1)+')';c.lineWidth=2.4;c.stroke();
      }
      const shine=clamp((party-.5)/.7,0,1);
      if(shine>0&&shine<1){const x=X-120+(WW+240)*shine,g=c.createLinearGradient(x-60,0,x+60,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(X,Y,WW,HH)}
      c.restore();
      const punch=1+.32*Math.exp(-Math.max(0,snap)*8)*(snap>0?1:0),mid=top+tall/2+3;
      c.save();c.translate(136,mid+1);c.scale(punch,punch);text(en('GOL','GOAL'),0,0,tr?80:66,ink,'center',152,edge);c.restore();
      c.save();c.globalAlpha=.35;c.fillStyle=ink;c.fillRect(224,top+24,2,tall-46);c.restore();
      const who=label(goal)||upName(spec.localizedNames?.[side?preds[0].match.away:preds[0].match.home]||(side?preds[0].match.away:preds[0].match.home));
      const kind=goalKind(goal,shot),assist=goal.assist?en('Asist: ','Assist: ')+goal.assist:'';
      text(stamp(goal)+(kind?'  ·  '+kind:''),242,mid-(assist?30:23),20,ink,'left',350,edge);
      // A long name gets smaller letters before the canvas would squeeze them.
      const fitted=(s,z,max,least)=>{c.font=font(z);return Math.max(least,Math.min(z,z*max/Math.max(1,c.measureText(s).width)))};
      text(who,242,assist?mid-1:mid+14,fitted(who,assist?35:42,356,25),ink,'left',356,edge);
      if(assist)text(assist,242,mid+25,fitted(assist,18,350,15),ink,'left',350,edge);
      c.restore();
      if(rolling){
        // What is left of the roll, thinner as the cloth runs out.
        const r=11+17*(1-open),x=head,g=c.createLinearGradient(x-r,0,x+r,0);
        c.fillStyle='rgba(0,0,0,.4)';c.fillRect(x-r-7*(dir<0?-1:1)-r*.2,top+4,r*2.2,tall-2);
        g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.38,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(0,0,0,.55)');
        for(const f of [core,g]){rr(c,x-r,top-3,2*r,tall+6,Math.min(r,7));c.fillStyle=f;c.fill()}
        for(const y of [top+3,top+tall-9]){c.fillStyle=rim;c.fillRect(x-r,y,2*r,6);c.fillStyle=g;c.fillRect(x-r,y,2*r,6)}
        c.lineWidth=1.4;c.strokeStyle='rgba(0,0,0,.45)';for(const q of [.35,.68]){c.beginPath();c.moveTo(x-r+2*r*q,top);c.lineTo(x-r+2*r*q,top+tall);c.stroke()}
      }
      c.restore();
    }
    /* The goalkeeper's glove stays printed in the air for half a second where the ball was stopped. */
    function glovePrint(c,age,tall,flip=1){
      const life=.62;if(age<0||age>=life)return;
      const k=tall/40,pop=1+.5*Math.exp(-age*24)-.1*Math.exp(-age*9)*Math.sin(age*30),a=1-ease((age-.36)/(life-.36));
      c.save();c.globalAlpha*=a;c.scale(flip*k*pop,k*pop);c.rotate(-.1+.07*Math.exp(-age*8)*Math.sin(age*48));
      const g=c.createRadialGradient(0,0,2,0,0,34),v=.2+.6*Math.exp(-age*10);
      g.addColorStop(0,'rgba(116,212,255,'+v+')');g.addColorStop(1,'rgba(116,212,255,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,34,0,7);c.fill();
      // Four fingers, the thumb, the palm and the wrist strap; one outline behind, latex and seams in front.
      const fingers=[[-8.4,-3,-11.4,-14.5,5.6],[-2.9,-5,-4,-19,6],[2.9,-5,3.8,-18.4,6],[8.3,-3,10.8,-13.4,5.4],[8.6,8,16.6,-1,6]];
      const shape=(grow,col)=>{
        c.lineCap='round';c.strokeStyle=c.fillStyle=col;
        for(const [x1,y1,x2,y2,w] of fingers){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=w+grow*2;c.stroke()}
        rr(c,-11.4-grow,-6-grow,22.8+2*grow,20+2*grow,6+grow);c.fill();rr(c,-9-grow,13-grow,18+2*grow,7+2*grow,2+grow);c.fill();
      };
      shape(2.1,'#061222');shape(0,'#f4fbff');
      c.strokeStyle='#39b8f2';for(const [x1,y1,x2,y2,w] of fingers){c.beginPath();c.moveTo(x1+(x2-x1)*.42,y1+(y2-y1)*.42);c.lineTo(x2,y2);c.lineWidth=w*.46;c.stroke()}
      rr(c,-7.6,-2.2,15.2,11.6,4);c.fillStyle='#39b8f2';c.fill();rr(c,-9,14.2,18,4.6,1.6);c.fillStyle='#ff9a2e';c.fill();
      c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-5.2,.8+i*3);c.lineTo(5.2,.8+i*3);c.stroke()}
      c.restore();
    }
    /* A defender in the way: a small shield in his colours takes the knock where the shot was stopped. */
    function blockShield(c,age,tall,col,flip=1){
      const life=.62;if(age<0||age>=life)return;
      const k=tall/40,pop=1+.42*Math.exp(-age*22)-.1*Math.exp(-age*8)*Math.sin(age*30),a=1-ease((age-.36)/(life-.36)),push=5*Math.exp(-age*10)*Math.cos(age*34);
      const shield=g=>{c.beginPath();c.moveTo(0,-19-g);c.quadraticCurveTo(8,-14.5-g,15+g,-14.5-g);c.lineTo(15+g,0);c.quadraticCurveTo(14.4+g,12+g*.6,0,20+g*1.2);c.quadraticCurveTo(-14.4-g,12+g*.6,-15-g,0);c.lineTo(-15-g,-14.5-g);c.quadraticCurveTo(-8,-14.5-g,0,-19-g);c.closePath()};
      c.save();c.globalAlpha*=a;c.translate(flip*push*k,0);c.scale(k*pop,k*pop);
      const g=c.createRadialGradient(0,0,2,0,0,36);g.addColorStop(0,hexA(col.core,.25+.55*Math.exp(-age*10)));g.addColorStop(1,hexA(col.core,0));c.fillStyle=g;c.beginPath();c.arc(0,0,36,0,7);c.fill();
      shield(4.2);c.fillStyle='#061222';c.fill();shield(2.2);c.fillStyle='#fff';c.fill();shield(0);c.fillStyle=col.core;c.fill();
      c.save();shield(0);c.clip();c.fillStyle='rgba(255,255,255,.2)';c.fillRect(-20,-24,20,50);
      const z=clamp(age/.34,0,1)*70-35;c.rotate(.5);c.fillStyle='rgba(255,255,255,.55)';c.fillRect(z-4,-40,8,80);c.restore();
      // The knock itself: a short burst on the side the ball came from.
      const burst=clamp(age/.2,0,1);if(burst<1){c.strokeStyle='rgba(255,255,255,'+(1-burst)+')';c.lineWidth=2.6;c.lineCap='round';for(let i=-2;i<=2;i++){const n=(flip>0?Math.PI:0)+i*.42,r=19+15*burst;c.beginPath();c.moveTo(Math.cos(n)*r,Math.sin(n)*r);c.lineTo(Math.cos(n)*(r+7),Math.sin(n)*(r+7));c.stroke()}}
      c.restore();
    }
    // The part of the frame that was struck: the bar in the middle, one of the posts otherwise.
    const struck=s=>Math.abs((s.gy??.5)-.5)<.045?'bar':((s.side?1-s.gy:s.gy)<.5?0:1); // the post on the map, whichever goal it is
    /* Taker, goalkeeper and referee around the spot. Heights are in pitch pixels, feet at the origin. */
    function figure(c,h,{shirt,shorts,face=1,run=0,stride=0,kick=0,arm=0,spread=0,lie=0}){
      const limb=(x1,y1,x2,y2,w,col)=>{
        for(const [ww,cc] of [[w+3.4,'rgba(255,255,255,.8)'],[w+1.7,'#071324'],[w,col]]){c.strokeStyle=cc;c.lineWidth=ww;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
      };
      c.save();c.scale(face*h/30,h/30);
      if(lie)c.rotate(lie);
      const skin='#dca982',swing=Math.sin(run)*stride,lean=2.2*stride;
      const hip=-13,neck=-24;
      const leg=(z,front)=>{const x=front&&kick?-5+14*kick:z*6;limb(0,hip,x,-Math.max(0,front&&kick?5*Math.abs(kick-.4):-z*2.5),3.1,skin);limb(0,hip,x*.45,hip*.62,4,shorts)};
      leg(-swing-(stride?0:.35),false);leg(swing+(stride?0:.35),true);
      limb(0,hip,lean,neck+2,6.4,shirt);
      if(spread){limb(lean,neck+3,-8*spread,neck-3*spread,2.6,shirt);limb(lean,neck+3,8*spread,neck-3*spread,2.6,shirt)}
      else{
        limb(lean,neck+3,lean-4*Math.cos(run)*stride-2.5,neck+10,2.4,shirt);
        // The referee's raised or pointing arm.
        if(arm)limb(lean,neck+3,lean+9*Math.cos(arm),neck+3-9*Math.sin(arm),2.4,shirt);
        else limb(lean,neck+3,lean+4*Math.cos(run)*stride+2.5,neck+10,2.4,shirt);
      }
      c.beginPath();c.arc(lean*1.3,neck-3.6,3.9,0,7);c.fillStyle='#071324';c.fill();
      c.beginPath();c.arc(lean*1.3,neck-3.6,3.1,0,7);c.fillStyle=skin;c.fill();
      c.beginPath();c.arc(lean*1.3,neck-4.4,3.1,Math.PI,0);c.fillStyle='#2a1d17';c.fill();
      c.restore();
    }
    function penaltyScene(c,{hold,at,upright,mouth,done,fade,text,size}){
      const {side,build,age,penalty,goal,attack}=hold,f=side?-1:1,T=k=>build*penalty[k],[su,sv]=flip(side,...SPOT);
      const [shirt,shorts]=kits[side],keeperShirt='#ff8a1f',ref='#c8ff3d';
      const near=ease((age-T('award'))/.4),pulse=.5+.5*Math.sin(age*7);
      // The box lights up and the spot calls for attention until the ball is struck.
      if(age<build){
        const u0=side?.157:.843,edge=[[side?0:1,.203],[u0,.203],[u0,.797],[side?0:1,.797]];
        c.beginPath();
        for(let i=0;i<3;i++)for(let j=0;j<=10;j++){const z=j/10,a=edge[i],b=edge[i+1];c.lineTo(...at(a[0]+(b[0]-a[0])*z,a[1]+(b[1]-a[1])*z))}
        const glow=near*(age<T('taker')?.55+.45*pulse:.45);
        c.fillStyle='rgba(255,209,102,'+.16*glow+')';c.fill();c.strokeStyle='rgba(255,209,102,'+glow+')';c.lineWidth=2.6;c.lineJoin='round';c.stroke();
        const [x,y]=at(su,sv),z=(age*1.1)%1;
        if(age<T('whistle'))upright(x,y,()=>{c.beginPath();c.arc(0,0,5+20*z,0,7);c.strokeStyle='rgba(255,209,102,'+(1-z)*near+')';c.lineWidth=2.4;c.stroke()});
      }
      const body=(u,v,h,o)=>{h*=size;const [x,y]=at(u,v);upright(x,y,()=>{c.fillStyle='rgba(3,8,20,.42)';c.beginPath();c.ellipse(0,0,h*.27,h*.09,0,0,7);c.fill();figure(c,h,o)})};
      c.globalAlpha=near*fade;
      // Goalkeeper on the line: small steps, then one dive towards the ball; only a save reaches it.
      const s=attack.shot,go=s?.unknown?0:ease((age-build-.02)/(hold.strike*1.05)),off=mouth[1]-.5,wide=Math.abs(off)>.012;
      const reach=hold.miss?clamp(off,-.05,.05):off*.5,sway=age<build?.006*Math.sin(age*5):0;
      body(side?.006:.994,.5+sway+reach*go,21,{shirt:keeperShirt,shorts:'#20242e',face:-f,spread:age<build?.75:1,lie:wide?go*.95:0});
      // Referee: points to the spot, then raises an arm for the second whistle.
      const calls=[T('award'),T('whistle')].map(t=>age-t),blow=calls.find(a=>a>=0&&a<.55);
      const ru=flip(side,.845,.5)[0],rv=.83,[rx,ry]=at(ru,rv);
      body(ru,rv,25,{shirt:ref,shorts:'#14181f',face:f,arm:age<T('taker')?-.35:calls[1]>=-.35?1.35:0});
      if(blow!=null)upright(rx,ry,()=>{for(const w of [0,.16]){const z=clamp((blow-w)/.4,0,1);if(z>0&&z<1){c.beginPath();c.arc(4*f,-24*size,4+15*z,0,7);c.strokeStyle='rgba(255,255,255,'+(1-z)+')';c.lineWidth=2;c.stroke()}}});
      // Taker: walks up behind the ball, waits, runs on the whistle and strikes through it.
      const walk=ease((age-T('award')-.5)/Math.max(.2,T('taker')-T('award')-.4)),run=clamp((age-T('run'))/(build-T('run')),0,1),e=run*run*(3-2*run);
      const back=.05+.04*(1-walk),through=clamp((age-build)/.3,0,1);
      const tu=su-f*(back*(1-e)+.012-.022*through),tv=sv+.075*(1-e)+.012;
      const moving=run>0&&run<1?1:walk>0&&walk<1?.55:0;
      c.globalAlpha=ease((age-T('award')-.35)/.4)*fade;
      if(c.globalAlpha>.01){
        body(tu,tv,28,{shirt,shorts,face:f,run:age*(run>0?17:9),stride:moving,kick:age>build-.12&&age<build+.5?clamp((age-build+.12)/.2,0,1):0});
        const name=String(goal.scorer?.name||goal.scorer||'').split(' ').slice(-1)[0];
        if(name&&done<0&&age>=T('taker')&&age<build){
          const [x,y]=at(tu,tv);
          upright(x,y,()=>{c.font=font(17);const w=c.measureText(name).width+14;rr(c,-w/2,-32*size-21,w,21,5);c.fillStyle='rgba(5,12,28,.92)';c.fill();text(name,0,-32*size-10,17,'#ffffff','center',150)});
        }
      }
      c.globalAlpha=1;
    }
    /* Half time and full time: the lights go down and every shot of the period comes back on, one after another, with a
     * beam to where it went. Size is the quality of the chance, a filled mark was on target; the best one of the period
     * is named. */
    function onTarget(s){return s.type==='goal'||s.type==='save'}
    function shotMap(c,{map,at,upright,dot,text}){
      const {age,list,span,leave}=map,night=ease(age/.5)*(1-leave),n=list.length;
      if(age<.5)for(const s of list){dot(s,.8*(1-ease(age/.35)))}
      c.save();
      c.beginPath();for(let i=0;i<=40;i++)c.lineTo(...at(i/40,0));for(let i=40;i>=0;i--)c.lineTo(...at(i/40,1));c.closePath();
      c.fillStyle='rgba(4,9,24,'+.74*night+')';c.fill();
      const best=map.best,born=i=>MAP.wait+span*(n>1?i/(n-1):0);
      const items=list.map((s,i)=>({s,a:age-born(i)})).filter(x=>x.a>=0);
      for(const {s,a} of items){
        const [u,v]=flip(s.side,s.x,s.y),goal=s.type==='goal',blocked=s.type==='block';
        const end=blocked?[u+(s.side?-.05:.05),v]:flip(s.side,1.004,clamp(s.gy??.5,.36,.64)),glow=statColors[s.side].number;
        const beam=(goal?.95:.16)+(goal?.05:.75)*Math.exp(-a*3.4),k=ease(a/.22);
        const p0=at(u,v),p1=at(u+(end[0]-u)*k,v+(end[1]-v)*k,blocked?0:8*(s.gz??.3)*k);
        c.globalCompositeOperation='lighter';c.lineCap='round';
        for(const [w,q] of goal?[[9,.18],[4.5,.35],[1.8,1]]:[[6,.16],[1.6,.8]]){
          c.beginPath();c.moveTo(...p0);c.lineTo(...p1);c.strokeStyle=hexA(glow,beam*q*(1-leave));c.lineWidth=w;c.stroke();
        }
        c.globalCompositeOperation='source-over';
      }
      for(const {s,a} of [...items].sort((x,y)=>(x.s.type==='goal')-(y.s.type==='goal')||(x.s.xg||0)-(y.s.xg||0))){
        const [u,v]=flip(s.side,s.x,s.y),[x,y]=at(u,v),goal=s.type==='goal',on=onTarget(s),glow=statColors[s.side].number;
        const r=3+7.5*Math.sqrt(s.xg||.04),pop=back(a/.3),halo=r*(2.5+2.2*Math.exp(-a*4.5))+(goal?6:0),light=(.5+.5*Math.exp(-a*4)+.07*Math.sin(a*5+x))*(1-leave);
        upright(x,y,()=>{
          c.globalCompositeOperation='lighter';
          const g=c.createRadialGradient(0,0,0,0,0,halo);g.addColorStop(0,hexA(glow,clamp(light,0,1)));g.addColorStop(.45,hexA(glow,.32*light));g.addColorStop(1,hexA(glow,0));
          c.fillStyle=g;c.beginPath();c.arc(0,0,halo,0,7);c.fill();c.globalCompositeOperation='source-over';
          c.globalAlpha=1-leave*.2;c.scale(pop,pop);
          if(goal)ball(c,0,0,r+2.5,'#fff',.28+Math.min(1,a)*.5);
          else{c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=on?glow:'rgba(5,12,28,.72)';c.fill();c.strokeStyle=on?'#fff':glow;c.lineWidth=on?1.3:1.7;c.stroke()}
          if(a<.4&&!goal){c.globalAlpha=1-a/.4;c.fillStyle='#fff';c.beginPath();c.arc(0,0,r*.8,0,7);c.fill()}
          c.globalAlpha=1;
        });
      }
      const told=age-MAP.wait-span-.12;
      if(best&&told>0&&leave<1){
        const [u,v]=flip(best.side,best.x,best.y),[x,y]=at(u,v),r=3+7.5*Math.sqrt(best.xg||.04),a=ease(told/.25)*(1-leave);
        upright(x,y,()=>{
          for(const w of [0,.5]){const z=((told*.95+w)%1);c.beginPath();c.arc(0,0,r+3+20*z,0,7);c.strokeStyle='rgba(255,221,130,'+(1-z)*a+')';c.lineWidth=2.4;c.stroke()}
          const name=fullName(best.side,best.player);
          if(!name)return;
          // Under the shot unless it was taken low on the pitch: after full time the pitch shrinks right up to the two counters.
          const label=(best.type==='goal'?'':tr?'En net: ':'Best chance: ')+name;
          c.font=font(17);const w=Math.min(210,c.measureText(label).width+16),low=v<.62,shift=clamp(0,50-x+w/2,622-x-w/2);
          c.globalAlpha=a;rr(c,shift-w/2,low?r+9:-r-31,w,22,5);c.fillStyle='#ffdd82';c.fill();text(label,shift,low?r+20.5:-r-19.5,17,'#0a1530','center',w-12);c.globalAlpha=1;
        });
      }
      c.restore();
    }
    /* A goal net is a small sheet hanging between the bar and the ground. The ball pushes it out where it went in; the
     * sheet then swings back past its place and settles. Lengths are pitch units, `out` points away from the field. */
    const attackOpenOf=(hold,open)=>hold?open:0;
    const NET={half:.054,rise:.075};
    const netWide=(grown,close)=>1+.65*grown*(1-close);
    const netDepth=grown=>7+5*grown;
    const netPush=(party,grown)=>party<0?0:(5+8*grown)*(party<NET.rise?ease(party/NET.rise):Math.exp(-2.7*(party-NET.rise))*Math.cos(9.5*(party-NET.rise)));
    // Along the sheet: s=0 at the bar, .28 at the back of the roof, 1 on the ground.
    const netShape=s=>s<.28?[.6*s/.28,1-.06*s/.28]:[.6+.4*(s-.28)/.72,.94*(1-(s-.28)/.72)];
    const netEntry=([v,z],wide=1)=>[clamp(.5+(v-.5)/(2*NET.half*wide),.1,.9),.28+.72*(1-clamp(z,.06,.9)/.94)];
    function goalNet(c,{k,at,GH,squash,grown,party,entry,wide,hit=null}){
      const out=k?1:-1,D=netDepth(grown),amp=netPush(party,grown),[q0,s0]=netEntry(entry,wide),from=.5-NET.half*wide,span=2*NET.half*wide;
      const knot=(q,s)=>{
        const [d,h]=netShape(s),dq=q-q0,ds=s-s0,far=Math.hypot(dq*1.1,ds);
        const hang=Math.sin(Math.PI*clamp(q,0,1))*.5+.5,held=Math.min(1,s/.16)*Math.min(1,(1-s)/.1+.25); // bar and ground hold their edges
        let push=amp*Math.exp(-(dq*dq)/.075-(ds*ds)/.11)*held;
        if(party>0)push+=(.6+.9*grown)*Math.exp(-2.1*party)*Math.sin(far*15-party*17)*clamp(party*9-far*2,0,1)*held*hang;
        const [x,y]=at(k,from+span*q);
        return [x+out*(D*d+push),y-GH*h*squash+.22*Math.abs(push)*(s<.4?1:0)];
      };
      const cols=grown>.02?11:5,rows=grown>.02?8:4;
      const path=list=>{c.beginPath();for(const p of list)c.lineTo(...p)};
      const lit=party>=0?Math.exp(-party*2.6):0;
      c.save();c.lineJoin='round';c.lineCap='round';
      const outline=[];
      for(let i=0;i<=12;i++)outline.push(knot(0,i/12));for(let i=1;i<=12;i++)outline.push(knot(i/12,1));
      for(let i=11;i>=0;i--)outline.push(knot(1,i/12));for(let i=11;i>0;i--)outline.push(knot(i/12,0));
      path(outline);c.closePath();c.fillStyle='rgba(8,16,36,'+.3*grown+')';c.fill();c.fillStyle='rgba(255,255,255,'+(.16+.3*lit)+')';c.fill();
      c.strokeStyle='rgba(255,255,255,'+(.55+.25*grown)+')';c.lineWidth=.6+.15*grown;
      for(let i=0;i<=cols;i++){path(Array.from({length:13},(_,j)=>knot(i/cols,j/12)));c.stroke()}
      for(let j=1;j<=rows;j++){path(Array.from({length:13},(_,i)=>knot(i/12,j/rows)));c.stroke()}
      // Side walls, then the frame on top.
      for(const q of [0,1]){
        const [x,y]=at(k,from+span*q);
        for(let j=1;j<4;j++){const [a,b]=knot(q,.28+.72*j/4);c.beginPath();c.moveTo(x,y-GH*squash*(1-j/4));c.lineTo(a,b);c.stroke()}
      }
      const a=at(k,from),b=at(k,from+span),h=GH*squash,shake=party>=0?1.1*Math.exp(-party*5)*Math.sin(party*52):0;
      // Struck by the ball, the frame hums: the beam bows and rings out, the rest only trembles.
      const ring=hit?Math.exp(-hit.age*3.4)*Math.sin(hit.age*74+1.1):0,big=(2.2+5.2*grown)*ring,sway=shake+.22*big;
      const beam=(p,q,bow)=>Array.from({length:9},(_,i)=>{const z=i/8,w=Math.sin(Math.PI*z)*bow;return [p[0]+(q[0]-p[0])*z+w*out,p[1]+(q[1]-p[1])*z]});
      const frame=[...beam(a,[a[0]+sway,a[1]-h],hit?.part===0?big:0),...beam([a[0]+sway,a[1]-h],[b[0]+sway,b[1]-h],hit?.part==='bar'?big:0),...beam([b[0]+sway,b[1]-h],b,hit?.part===1?big:0)];
      if(hit)path(frame);else path([[a[0],a[1]],[a[0]+shake,a[1]-h],[b[0]+shake,b[1]-h],[b[0],b[1]]]);
      c.strokeStyle='rgba(5,12,28,.75)';c.lineWidth=2+1.6*grown;c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
      if(hit){
        const lit=Math.exp(-hit.age*2.6),part=hit.part===0?frame.slice(0,9):hit.part==='bar'?frame.slice(9,18):frame.slice(18);
        c.save();c.shadowColor='#ffd166';c.shadowBlur=12*lit;path(part);c.strokeStyle='rgba(255,209,102,'+lit+')';c.lineWidth=2.4+1.6*grown*lit;c.stroke();c.restore();
      }
      c.restore();
    }
    // The ball rides the bulge, then drops down the inside of the net.
    function netBall(at,GH,side,party,entry,grown,wide){
      const out=side?-1:1,D=netDepth(grown),[d]=netShape(netEntry(entry,wide)[1]),rise=clamp(party/NET.rise,0,1);
      const fall=clamp((party-.16)/.34,0,1),bounce=party>.5?1.6*Math.abs(Math.sin((party-.5)*9))*Math.exp(-(party-.5)*5):0;
      const deep=(D*d+Math.max(0,netPush(party,grown))*.9)*rise*(1-fall)+D*.72*fall;
      return at((side?0:1)+out*(deep-3)/584,entry[0],GH*entry[1]*(1-fall*fall)+bounce);
    }
    /* Four corner flags, planted on the moving surface itself: the foot is always the corner of the pitch, the pole
     * stays upright and the cloth flies in one wind that freshens with the pressure. */
    function cornerFlags(c,{at,upright,t,power,alpha,close=0,far=1}){
      const wind=.55+.45*Math.abs(power);
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
        // The penalty camera moves in until the far corners leave the frame; their flags go with them, never cut in half.
        // The shot map writes its numbers up there, so the far flags make room for them too.
        const seen=alpha*(v?1:far*(1-ease(close*3.2)));if(seen<.02)continue;
        const [x,y]=at(u,v),phase=t*7.5-u*2-v*3.1;
        upright(x,y,()=>{
          c.globalAlpha=seen;c.lineCap='round';c.lineJoin='round';
          c.fillStyle='rgba(3,8,20,.45)';c.beginPath();c.ellipse(0,.4,3.6,1.3,0,0,7);c.fill();
          for(const [w,col] of [[3.6,'#071324'],[1.7,'#ffffff']]){c.beginPath();c.moveTo(0,0);c.lineTo(0,-FLAG.pole);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
          const wave=i=>[i/6*FLAG.long*(.9+.1*wind),i/6*(1.1+1.5*wind)*Math.sin(phase-i*.95)*.75+i*(1-wind)*.5];
          c.beginPath();
          for(let i=0;i<=6;i++){const [a,b]=wave(i);c.lineTo(a,-FLAG.pole+b)}
          for(let i=6;i>=0;i--){const [a,b]=wave(i);c.lineTo(a,-FLAG.pole+FLAG.high+b)}
          c.closePath();c.strokeStyle='#071324';c.lineWidth=2;c.stroke();
          const g=c.createLinearGradient(0,0,FLAG.long,0);for(let i=0;i<=6;i++)g.addColorStop(i/6,Math.cos(phase-i*.95)>0?'#ffe14d':'#ffb21f');
          c.fillStyle=g;c.fill();c.globalAlpha=1;
        });
      }
    }
    const FLAG={pole:18,long:10,high:7};
    /* V450 every attack keeps its own manner, on the same lines and in the same time: a corner bends in, a cross hangs, a header comes down on the goal,
     * a direct free kick curls, a counter starts under pressure and then runs. Only the course between the known points is drawn. */
    function mannerOf(attack,goal){
      if(!attack)return {};
      const path=attack.path,how=goal?.how??attack.shot?.how??(finished?null:howOf(goal||{}).how),head=(goal?.body??attack.shot?.body??(finished?null:howOf(goal||{}).body))==='head';
      // Supplied passes say themselves when they are crosses; a forecast knows its corner and its wide deliveries from where they start.
      const legs=path.slice(0,-1).map((a,i)=>{
        const b=path[i+1],end=i===path.length-2,edge=Math.min(a.u,1-a.u),deep=Math.abs(a.v-.5);
        if(a.event==='ball-movement')return 'carry';
        if(edge<.03&&deep>.42)return Math.hypot((a.u-b.u)*1.55,a.v-b.v)>.2?'corner':'pass';
        if(a.event==='cross'||end&&head)return 'cross';
        return !finished&&end&&deep>.26&&edge<.3&&Math.abs(b.v-.5)<.24&&Math.min(b.u,1-b.u)<.2?'cross':'pass';
      });
      return {legs,head,counter:how==='fast-break'&&path.length>2,curl:how==='free-kick'&&goal?.kind!=='penalty'};
    }
    /* Legs already covered at a moment of the build-up. A counter first shows the ball being won, then the break gets faster and faster. */
    const progressOf=(hold,legs,man)=>{
      const z=clamp(hold.age/hold.build,0,1);
      if(!man.counter)return z*legs;
      const w=clamp((z-.16)/.84,0,1);return legs*(.35*w+.65*w*w);
    };
    /* Everything that lives on the moving surface: attack flow, shots, the ball and both nets. */
    function attackLayer(c,{point,t,mm,power,live,final,hold,review,party,missed=-1,partySide,liveShots,squash,zoom,text,edge,close=0,open=0,map=null}){
      const grown=attackOpenOf(hold,open),wide=netWide(grown,close),GH=9+6*grown+6*grown*(1-close),HEAD=GH*.72; // goal height; taller when the camera is close to the box
      const at=(u,v,h=0)=>{const [x,y]=point(clamp(u,0,1),clamp(v,0,1));return [x+(u-clamp(u,0,1))*584,y-h*squash]};
      const upright=(x,y,fn)=>{c.save();c.translate(x,y);c.scale(1/zoom,squash/zoom);fn();c.restore()};
      const hitOf=k=>{
        const s=hold?.attack?.shot;if(partySide!==k&&missed>=0&&missed<1.5&&s?.type==='post')return {age:missed,part:struck(s)};
        const live=liveShots.find(s=>s.type==='post'&&s.side!==k),age=live?(mm-live.tick)*minuteDuration-.32:-1;
        return age>=0&&age<1.2?{age,part:struck(live)}:null;
      };
      for(const k of [0,1])goalNet(c,{k,hit:hitOf(k),at,GH:partySide!==k?GH:9,wide:partySide!==k?wide:1,squash,grown:partySide!==k?grown:0,party:partySide!==k?party:-1,entry:hold?.attack?[.5+(hold.attack.mouth[1]-.5)*wide,hold.attack.gz]:[.5,.3]});
      if(!map)cornerFlags(c,{at,upright,t,power,alpha:1,close});
      // Attack flow: light runs with the pressing side, faster and brighter as it pushes on.
      const force=Math.abs(power);
      if(live>0&&party<0&&force>.12&&!close){
        const dir=power>0?1:-1,front=edge(.5);
        for(let i=0;i<11;i++){
          const v=.06+.88*((i*.618)%1),phase=(t*(.34+.5*force)+i*.37)%1;
          const from=dir>0?0:1,span=Math.abs(front-from)+.05,head=from+dir*span*phase,long=.05+.1*force;
          const a=Math.min(.85,.3+.75*force)*Math.sin(Math.PI*phase)*(hold?.5:1)*live;
          for(let j=0;j<6;j++){
            const u1=head-dir*long*j/6,u2=head-dir*long*(j+1)/6;
            if(u1<0||u1>1||u2<0||u2>1)continue;
            c.beginPath();c.moveTo(...at(u1,v));c.lineTo(...at(u2,v));
            c.strokeStyle='rgba(255,255,255,'+a*(1-j/6)+')';c.lineWidth=3*(1-j/8);c.lineCap='round';c.stroke();
          }
        }
      }
      const dot=(s,alpha)=>{
        const [u,v]=flip(s.side,s.x,s.y),[x,y]=at(u,v),r=2.6+4.4*Math.sqrt(s.xg||.04),on=s.type==='save'||s.type==='goal'||s.type==='post';
        upright(x,y,()=>{
          c.globalAlpha=alpha;c.beginPath();c.arc(0,0,r,0,7);
          if(s.type==='goal'){ball(c,0,0,r+2.5,'#fff',.28)}
          else{c.fillStyle=on?statColors[s.side].core:'rgba(5,14,32,.5)';c.fill();c.lineWidth=1.5;c.strokeStyle='#071324';c.stroke();
            c.beginPath();c.arc(0,0,r+1.1,0,7);c.strokeStyle=on?'#fff':'rgba(255,255,255,.75)';c.lineWidth=1.3;c.stroke()}
          c.globalAlpha=1;
        });
      };
      const flying=new Set(liveShots);
      if(map){shotMap(c,{map,at,upright,dot,text});const night=ease(map.age/.5)*(1-map.leave);cornerFlags(c,{at,upright,t,power,alpha:1-.6*night,far:1-night})}
      else for(const s of shots3D)if(s.tick<=mm&&!flying.has(s))dot(s,hold||review?.28*(1-close):final?1-.2*live:.8);
      const trail=(pts,from,to,width,col)=>{
        c.lineCap='round';
        for(let i=from;i<to;i++){const q=(i-from+1)/(to-from);c.beginPath();c.moveTo(...pts[i]);c.lineTo(...pts[i+1]);
          c.strokeStyle='rgba(4,10,24,'+.5*q+')';c.lineWidth=(width+2.4)*q;c.stroke();c.strokeStyle=hexA(col,q);c.lineWidth=width*q;c.stroke()}
      };
      const flight=(a,b,top,k,man)=>{
        // Sampled arc from the boot to the goal mouth.
        const n=26,pts=Array.from({length:n+1},(_,i)=>{const q=i/n;return at(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q+(man?.curl?(b[1]<.5?1:-1)*.045*Math.sin(Math.PI*q):0),man?.head?HEAD*(1-q)+GH*top*q+2.5*Math.sin(Math.PI*q):GH*top*q+(man?.curl?17:10)*Math.sin(Math.PI*q)*.6)});
        const head=Math.round(n*k);trail(pts,Math.max(0,head-22),head,3.2,'#ffffff');return pts[head];
      };
      const drawBall=([x,y],r,spin)=>upright(x,y,()=>{c.shadowColor='rgba(255,255,255,.9)';c.shadowBlur=14;ball(c,0,-r*.5,r,'#ffffff',spin);c.shadowBlur=0});
      for(const s of liveShots){
        const age=(mm-s.tick)*minuteDuration,k=clamp(age/.32,0,1),from=flip(s.side,s.x,s.y);
        const blocked=s.type==='block',end=blocked?[from[0]+(s.side?-.05:.05),from[1]]:flip(s.side,s.type==='save'?.985:1.012,s.gy??.5);
        dot(s,1);c.globalAlpha=1-clamp((age-.6)/.45,0,1);
        const p=flight(from,end,s.gz??.3,k),stop=s.type==='save'&&!s.line&&k===1?age-.32:-1;
        if(stop>=0){
          upright(p[0],p[1],()=>glovePrint(c,stop,29,s.side?-1:1));
          const z=ease((stop-.07)/.5),dir=s.side?1:-1,to=at(end[0]+dir*.05,clamp(end[1]+((s.gy??.5)<.5?-.11:.11),.03,.97),0);
          drawBall([p[0]+(to[0]-p[0])*z,p[1]+(to[1]-p[1])*z-7*Math.sin(Math.PI*z)*squash],5.2,1-stop*3);
        }else if((blocked||s.line)&&k===1){
          const off=age-.32,z=ease((off-.05)/.45),dir=s.side?1:-1,to=at(end[0]+dir*.045,clamp(end[1]+(end[1]<.5?-.09:.09),.03,.97),0);
          upright(p[0],p[1],()=>blockShield(c,off,27,statColors[1-s.side],-dir));
          drawBall([p[0]+(to[0]-p[0])*z,p[1]+(to[1]-p[1])*z-6*Math.sin(Math.PI*z)*squash],5.2,1-off*3);
        }else drawBall(p,5.2,age*3);
        if(k===1&&!blocked){const q=clamp((age-.32)/.4,0,1);upright(p[0],p[1],()=>{c.beginPath();c.arc(0,0,5+16*q,0,7);c.strokeStyle='rgba(255,255,255,'+(1-q)+')';c.lineWidth=2.2;c.stroke()})}
        c.globalAlpha=1;
      }
      if(hold&&!hold.attack&&party>=0){
        // No supplied position for this goal: only the ball in the net, nothing invented before it.
        c.globalAlpha=clamp(1-(party-.9)/.6,0,1);drawBall(netBall(at,GH,partySide,party,[.5,.3],grown,wide),6.8,hold.age*4);c.globalAlpha=1;
      }
      if(!hold||!hold.attack)return;
      // The goal is drawn larger during an attack; the end of the shot moves with its posts.
      const man=hold.manner||(hold.manner=mannerOf(hold.attack,hold.goal));
      const {path,gz}=hold.attack,mouth=[hold.attack.mouth[0],.5+(hold.attack.mouth[1]-.5)*wide],n=path.length,legs=n-1,build=legs?hold.build:0;
      const shoot=hold.build,q=legs?progressOf(hold,legs,man):0,leg=Math.min(legs-1,Math.floor(q));
      const done=Math.max(party,missed),fade=done>=0?clamp(1-done/1.4,0,1)*.75:1;
      c.globalAlpha=fade;
      const col=statColors[partySide].number;
      // The ball on leg i at z 0..1: along the ground while carried, a low pass, a hanging cross or a corner that bends towards the goal.
      const course=(i,z)=>{
        const a=path[i],b=path[i+1],kind=man.legs[i],corner=kind==='corner',lifted=corner||kind==='cross',bow=Math.sin(Math.PI*z),falls=man.head&&i===legs-1;
        const far=Math.min(1,Math.hypot((b.u-a.u)*1.55,b.v-a.v)/.45),side=corner?(a.u<.5?-1:1)*.05*far*bow*(1-.25*z):0,rise=kind==='carry'?0:lifted?(corner?25:20)*(.45+.55*far)*bow+(falls?HEAD*z*z:0):5*bow;
        return [a.u+(b.u-a.u)*z-side,a.v+(b.v-a.v)*z,rise];
      };
      const taking=man.counter&&done<0?clamp(hold.age/(build*.30),0,1):1;
      if(taking<1){
        // The ball is won: two rivals' rings close on it, then the break begins.
        const p=path[0],[x,y]=at(p.u,p.v),rival=statColors[1-partySide].core,z=ease(taking/.6),out=clamp(1-(taking-.6)/.4,0,1);
        upright(x,y,()=>{for(let i=0;i<3;i++){const a=i*2.094+.5,r=30-17*z;c.globalAlpha=fade*out*.9;c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*.7,4.2,0,7);c.fillStyle=rival;c.fill();c.strokeStyle='#fff';c.lineWidth=1.2;c.stroke()}
          const w=clamp((taking-.5)/.5,0,1);if(w>0){c.globalAlpha=fade*(1-w);c.beginPath();c.arc(0,0,7+26*w,0,7);c.strokeStyle=col;c.lineWidth=3;c.stroke()}});
        c.globalAlpha=fade;
      }
      for(let i=0;i<legs;i++){
        const part=clamp(q-i,0,1);if(part<=0)break;
        const a=path[i],b=path[i+1],carry=a.event==='ball-movement',pts=[];
        const e=part<1&&!man.counter?ease(part*.8)/ease(.8):part;
        if(man.legs[i]==='corner'||man.legs[i]==='cross'){
          // The shadow under a ball in the air makes its height readable.
          c.beginPath();for(let j=0;j<=18;j++){const [u,v]=course(i,e*j/18);c.lineTo(...at(u,v))}
          c.strokeStyle='rgba(4,10,24,.30)';c.lineWidth=4;c.lineCap='round';c.stroke();
        }
        for(let j=0;j<=18;j++){const z=e*j/18,[u,v,h]=course(i,z);pts.push(at(u,v+(carry?.012*Math.sin(z*26):0),h))}
        c.beginPath();pts.forEach(p=>c.lineTo(...p));c.setLineDash(carry?[3,4]:[]);
        c.strokeStyle='rgba(4,10,24,.75)';c.lineWidth=5.4;c.lineCap='round';c.stroke();c.strokeStyle='#ffffff';c.lineWidth=2.6;c.stroke();c.setLineDash([]);
      }
      if(hold.penalty)penaltyScene(c,{hold,at,upright,mouth,done,fade,text,size:1+1.05*close});
      const reached=legs?Math.min(legs,Math.floor(q+.001)):0;
      for(let i=0;i<=reached&&!hold.penalty;i++){
        const p=path[i],[x,y]=at(p.u,p.v);
        upright(x,y,()=>{
          c.beginPath();c.arc(0,0,5.4,0,7);c.fillStyle=col;c.fill();c.strokeStyle='#071324';c.lineWidth=2;c.stroke();
          const show=p.player&&done<0&&(i===reached||(i===reached-1&&p.player!==path[reached].player&&Math.hypot((p.u-path[reached].u)*2.6,p.v-path[reached].v)>.22));
          if(show){
            const name=String(p.player).split(' ').slice(-1)[0];
            c.font=font(17);const w=c.measureText(name).width+14,shift=clamp(0,48-x+w/2,624-x-w/2),low=p.v<.3;
            rr(c,shift-w/2,low?10:-31,w,21,5);c.fillStyle='rgba(5,12,28,'+(i===reached?.92:.6)+')';c.fill();
            text(name,shift,low?21:-20,17,i===reached?'#ffffff':'#c3d0e2','center',150);
          }
        });
      }
      c.globalAlpha=1;
      const last=path.at(-1);
      if(hold.age<shoot){
        let p=at(last.u,last.v);
        if(legs){const a=path[leg],b=path[leg+1],k=q-leg,e=man.counter?k:ease(k*.8)/ease(.8),[u,v,h]=course(leg,e);p=at(u,v,h);
          if(h>7){const g=at(u,v);upright(g[0],g[1],()=>{c.beginPath();c.ellipse(0,0,6.5-h*.08,3.2,0,0,7);c.fillStyle='rgba(4,10,24,'+(.5-h*.008)+')';c.fill()})}
          if(man.counter&&k>0&&taking>=1){
            // Speed lines behind the break, longer as it gets faster.
            const back=.05+.08*q/legs,dir=Math.sign(b.u-a.u)||1;
            for(const o of [-1,0,1]){const z=((hold.age*3.1+o*.37)%1+1)%1,x0=u-dir*(.016+back*z);c.beginPath();c.moveTo(...at(x0,v+o*.028));c.lineTo(...at(x0-dir*back*.55,v+o*.028));c.strokeStyle='rgba(255,255,255,'+.55*(1-z)+')';c.lineWidth=2.2;c.lineCap='round';c.stroke()}
          }}
        drawBall(p,6.4,hold.age*(man.counter?4:2.4)*(man.legs[leg]==='corner'?1.6:1));
      }else if(hold.miss&&missed>=0){
        if(hold.attack.shot.unknown)return;
        // Off the keeper, the frame or a defender it comes back; past the goal it keeps running and fades.
        const s=hold.attack.shot,back=s.type==='miss'?0:1,glove=s.type==='save'&&!s.line,q=ease((missed-(glove?.09:0))/.7),dir=partySide?1:-1;
        const wide=mouth[1]<.5?-1:1,from=at(mouth[0],mouth[1],GH*gz);
        const to=back?at(mouth[0]+dir*(s.type==='post'?.1:.055),mouth[1]+wide*(s.type==='post'?.1:.13),0):at(mouth[0]-dir*.02,mouth[1]+wide*.02,GH*gz);
        const p=[from[0]+(to[0]-from[0])*q,from[1]+(to[1]-from[1])*q-(back?9*Math.sin(Math.PI*q)*squash:0)];
        const ring=clamp(missed/.55,0,1),col=s.type==='post'||s.line?'255,209,102':s.type==='save'?'116,212,255':'255,138,148';
        c.globalAlpha=1;
        upright(from[0],from[1],()=>{
          for(const w of [0,.28]){const z=clamp(ring-w,0,1);c.beginPath();c.arc(0,0,6+30*z,0,7);c.strokeStyle='rgba('+col+','+(1-ring)+')';c.lineWidth=3;c.stroke()}
          if(glove)glovePrint(c,missed,46,wide*dir);
          else if(s.line)blockShield(c,missed,42,statColors[1-partySide],-dir);
        });
        c.globalAlpha=clamp(1-(missed-.8)/.5,0,1);drawBall(p,6.4,(hold.age-missed)*4+missed*(back?-3:3));c.globalAlpha=1;
      }else{
        const k=clamp((hold.age-shoot)/hold.strike,0,1);
        c.globalAlpha=party>=0?clamp(1-(party-.9)/.6,0,1):1;
        if(hold.attack.shot?.unknown)c.globalAlpha=1-ease((k-.35)/.6);
        const p=flight([last.u,last.v],[mouth[0]+(partySide?-.012:.012)*k,mouth[1]],gz,k*k*(3-2*k),man);
        if(party>=0){
          [p[0],p[1]]=netBall(at,GH,partySide,party,[mouth[1],gz],grown,wide);
          for(let i=0;i<16;i++){
            const a=i*2.399,far=(18+46*((i*.37)%1))*ease(party/.55),alpha=clamp(1-party/.75,0,1);
            upright(p[0]+Math.cos(a)*far,p[1]+Math.sin(a)*far*.7*squash,()=>{c.fillStyle=i%3?hexA(col,alpha):'rgba(255,255,255,'+alpha+')';c.beginPath();c.arc(0,0,2.6,0,7);c.fill()});
          }
        }
        drawBall(p,6.8,hold.age*4);c.globalAlpha=1;
      }
    }
    // Finals and super cups are played in front of both sets of supporters, so neither goal is an away goal there.
    function neutralGround(m){
      if(!m)return true;
      if(typeof m.neutral==='boolean')return m.neutral;
      const id=P.competitionFor?.(m.league)?.id||m.competition||'';
      return /\.shield$|^(?!de\.)[a-z]+\.super$/.test(id)||m.round==='final';
    }
    /* The presentation clock stops for each goal attack and each VAR check, in match order. */
    function withReviews(show){
      const stops=[...goalHolds.map(h=>({...h,type:'hold'})),...reviews.map(e=>({...e,type:'var',length:reviewLength}))]
        .sort((a,b)=>a.at-b.at||(a.type==='hold'?-1:1));
      let gone=0;
      const pauses=stops.map(e=>{const p={...e,start:e.at+gone};gone+=e.length;return p});
      const shift=t=>t+stops.reduce((n,e)=>n+(e.at<=t?e.length:0),0);
      function position(time){
        let t=time;
        for(const e of pauses){
          if(time<e.start)break;
          if(time<e.start+e.length)return [e.at,{...e,age:time-e.start}];
          t-=e.length;
        }
        return [t,null];
      }
      const held=c=>goalHolds.some(h=>!h.miss&&h.at===c.t&&h.side===c.side);
      const audio=show.cues.filter(c=>c.kind!=='goal'||(!held(c)&&!reviews.some(e=>e.allowed&&e.at===c.t&&e.side===c.side))).map(c=>({...c,t:shift(c.t)}));
      const strikes=[],misses=[];
      for(const e of pauses){
        if(e.penalty)audio.push({t:e.start+e.build*e.penalty.award,kind:'whistleFoul',penalty:'award',side:e.side},{t:e.start+e.build*e.penalty.whistle,kind:'whistleRestart',penalty:'go',side:e.side});
        if(e.miss){misses.push(e.start+e.impact);audio.push({t:e.start+e.build,kind:'strike',row:0,side:e.side},{t:e.start+e.impact,kind:'miss',row:0,side:e.side});if(e.attack?.shot?.type==='post')audio.push({t:e.start+e.impact,kind:'clang',row:0,side:e.side})}
        else if(e.type==='hold'){strikes.push(e.start+e.impact);if(e.attack)audio.push({t:e.start+e.build,kind:'strike',row:0,side:e.side});audio.push({t:e.start+e.impact,kind:'goal',row:0,side:e.side})}
        else{
          const attack=goalHolds.some(h=>!h.miss&&h.at===e.at&&h.side===e.side);
          if(!attack){strikes.push(e.start);audio.push({t:e.start,kind:'goal',row:0,side:e.side})}
          audio.push({t:e.start+.85,kind:'whistleFoul'},{t:e.start+decisionAt,kind:e.allowed?'goal':'whistleFoul',side:e.side,row:0});
          // Ruled out: the referee's whistle, then the crowd protests.
          if(!e.allowed)audio.push({t:e.start+decisionAt+.3,kind:'boo',side:e.side,row:0});
        }
      }
      const length=shift(show.duration);
      for(const c of audio)if(c.kind==='goal'&&!c.shootout&&c.side===1&&!neutralGround(preds[c.row||0]?.match))c.away=true;
      if(single)for(const g of audio)if(g.kind==='goal'&&!g.shootout&&!strikes.includes(g.t)&&!pauses.some(e=>e.type==='var'&&g.t===e.start+decisionAt))strikes.push(g.t);
      // Crowd level for the single-match soundtrack: it follows the pressure and holds its breath before a goal.
      /* A home crowd loses patience when its team has been pinned back for minutes: faint whistles under the bed.
       * Never with a comfortable lead, never on neutral ground, and always gone before the next attack is shown. */
      const restless=[];
      if(single&&!neutralGround(preds[0]?.match)&&preds[0].story.momentum?.length){
        const st=preds[0].story,mean=(m,w)=>{let sum=0;for(let i=0;i<w;i++)sum+=pressureAt(st.momentum,Math.max(0,m-i));return sum/w};
        let open=null;const spells=[];
        for(let m=5;m<=regulationEnd;m+=.5){
          const half=m<=split?0:1,early=m-(half?split:0)<5,[h,a]=P.scoreAt(st,m);
          const calm=st.goals.some(g=>g.side===0&&m-tick(g)>=0&&m-tick(g)<7);
          const cold=!early&&!calm&&h-a<2&&mean(m,5)<(h<a?-.36:-.44);
          if(cold&&!open)open={half,from:m,to:m,low:0};
          if(open&&(open.half!==half||(!cold&&mean(m,3)>-.22)||calm)){spells.push(open);open=null}
          else if(open){open.to=m;open.low=Math.min(open.low,mean(m,5));open.behind=h<a}
        }
        if(open)spells.push(open);
        for(const e of spells){
          // Freeze frames cut a spell in pieces; the longest quiet stretch carries the whistles.
          const from=timeOf(e.from),to=Math.min(timeOf(e.to)+.6,e.half?tRegEnd:tHT);
          const cuts=stops.filter(x=>x.at>from-.01&&x.at<to).map(x=>x.at),edges=[from,...cuts,to];
          let pick=null;
          for(let i=1;i<edges.length;i++){const a=shift(edges[i-1]+1e-6),b=shift(edges[i]-1e-6);if(!pick||b-a>pick[1]-pick[0])pick=[a,b]}
          if(pick&&pick[1]-pick[0]>=1.7)restless.push({t:pick[0],end:Math.min(pick[1],pick[0]+5.2),level:clamp(-e.low,.36,.8)+(e.behind?.12:0),min:e.from});
        }
        restless.sort((a,b)=>b.level-a.level).splice(3);restless.sort((a,b)=>a.t-b.t);
      }
      const visitors=new Set(audio.filter(c=>c.kind==='goal'&&c.away).map(c=>c.t));
      const crowd=single?{step:.1,restless,hush:strikes.sort((a,b)=>a-b),away:strikes.filter(t=>visitors.has(t)),misses,level:Array.from({length:Math.ceil(length*10)+1},(_,i)=>{
        const time=i/10,[t,e]=position(time);
        if(t<tGame)return .25;
        if(e?.type==='var')return e.age<decisionAt?.12:e.allowed?.8:.3;
        if(e)return e.age<e.impact?.45+.55*ease(e.age/e.impact):e.miss?.35:1;
        if(t>=tFT)return .4;
        if(isBreak(t))return .15;
        const mm=minuteAt(t);
        return clamp(.1+1.05*Math.abs(pressureAt(preds[0].story.momentum,mm)),0,1);
      })}:null;
      if(!stops.length)return {...show,crowd,cues:audio.sort((a,b)=>a.t-b.t)};
      return {...show,duration:length,crowd,reviews:pauses.filter(e=>e.type==='var'),chances:pauses.filter(e=>e.miss).map(e=>({start:e.start,impact:e.start+e.impact,length:e.length,side:e.side,player:e.goal.scorer,min:e.goal.min,type:e.miss,label:missWord(e.attack.shot),kind:chanceKind(e.goal)})),
        goalMoments:pauses.filter(e=>e.type==='hold'&&!e.miss).map(e=>({...e,label:goalKind(e.goal,e.attack?.shot)})),cues:audio.sort((a,b)=>a.t-b.t),
        sections:Object.fromEntries(Object.entries(show.sections).map(([k,v])=>[k,v.map(shift)])),
        intensity:Array.from({length:Math.ceil(length)+1},(_,i)=>{const [t,r]=position(i);return r?.type==='var'&&r.age<decisionAt ? .18 :show.intensity[Math.floor(t)]??.4}),
        draw:(ctx,time)=>{const [t,r]=position(time);drawFrame(ctx,t,false,r)},
        matchClock:time=>matchClock(position(time)[0])};
    }
    // The centred 3:4 profile crop of a portrait cover spans y=240..1680.
    function profileInset(ctx,cover){
      const [z,ox,oy]=placing(cover);
      ctx.translate(ox,oy);
      ctx.scale(z,z);
    }
    function drawFrame(ctx, t, cover, review=null) {
      t = single&&preds[0].story.summaryOnly ? duration : clamp(t, 0, duration);
      ctx.save();
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
      if(pressureView){fieldFrame(ctx,t,review,cover);ctx.restore();return}
      const poster = cover === 'clash' && !single;
      live = cover && !poster ? null : fx;
      background(ctx, t, cover);
      if(!single&&!cover&&decisions.length&&t>=boardEnd){
        decisionBoard(ctx,t);ctx.restore();return;
      }
      if (single) {
        if(cover)profileInset(ctx,cover);
        singleDraw(ctx, t);
        if (cover === 'clash') { // classic view: the score card becomes the badge box
          ctx.save(); rr(ctx, 76, 358, 820, 507, 28); ctx.fillStyle = '#0b1322'; ctx.fill(); ctx.translate(76, 358); ctx.scale(820 / 604, 820 / 604); ctx.translate(-34, 0);
          posterBadges(ctx, [preds[0].match.home, preds[0].match.away], kits.map(k => [k[0], k[0]]), 0, 507 * 604 / 820, 186); ctx.restore();
        }
      }
      else {
        if (cover || spec.safeFraming) {
          // Keep all ten rows, the logos and the footer clear of portrait platform overlays.
          profileInset(ctx, cover);
        }
        header(ctx, t, cover);
        clockBar(ctx, t, cover);
        if (mixed) mixedRows(ctx, t);
        else for (let i = 0; i < n; i++) row(ctx, t, i);
        htBanner(ctx, t);
        ftBanner(ctx, t);
        footer(ctx, t);
        if (poster) live?.poster(ctx);
        else if (live) live.domino(ctx, t);
      }
      ctx.restore();
    }
    const draw = (ctx, t) => drawFrame(ctx, t, false);
    /* The last LOOP seconds melt into the opening frame, so a repeating Reel has no visible cut. */
    let sheet=null;
    function looped(show){
      const paint=show.draw,end=show.duration-LOOP;
      return {...show,loop:LOOP,draw:(ctx,t)=>{
        const x=clamp((t-end)/(LOOP-.05),0,1),k=x*x*(3-2*x);
        if(k>=1)return paint(ctx,0);
        paint(ctx,Math.min(t,show.duration));
        if(k<=0)return;
        const {width,height}=ctx.canvas;
        sheet??=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(width,height):typeof document!=='undefined'?document.createElement('canvas'):null;
        const under=sheet?.getContext('2d');if(!under)return;
        if(sheet.width!==width||sheet.height!==height){sheet.width=width;sheet.height=height}
        paint(under,0);
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=k;ctx.drawImage(sheet,0,0);ctx.restore();
      }};
    }
    const drawCover = ctx => drawFrame(ctx, timeOf(1) + minuteDuration * 1e-7, true);
    // Second cover: the lit badges of the opening, just before they collide (rows still closed on boards).
    const drawClashCover = ctx => drawFrame(ctx, single ? timeOf(1) + minuteDuration * 1e-7 : .01, 'clash');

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
    if(pressureView&&!preds[0].story.summaryOnly)cues.push({t:CLASH.hit,kind:'clash'});
    if (fx) cues.push(...fx.cues);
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
    if(single&&preds[0].story.summaryOnly)return {duration:5,draw,drawCover,drawClashCover,cues:[],intensity:()=>0,matchClock:()=>tr?"MS":"FT",addedTime:[0,0],sections:{intro:[0,0],game:[0,0],halfTime:[0,0],ft:[0,5]},speed:SP,theme:th};
    return looped(withReviews({ duration, endings, draw, drawCover, drawClashCover, cues, intensity, matchClock, addedTime: [addedFirst, addedSecond], locks: single?null:locks.map(l=>l.at), sections: { intro: [0, tGame], game: [tGame, tFT], halfTime: [tHT, tH2], ft: [tFT, duration] }, speed: SP, theme: th }));
  }

  return { createShow, W, H };
});
