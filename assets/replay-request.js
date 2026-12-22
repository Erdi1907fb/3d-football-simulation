/* Timed replay requests for browsers with AbortController, including older Safari. */
(function (root) {
  'use strict';
  async function get(url, options = {}, timeout = 25000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(url, { ...options, signal:controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  root.Next90ReplayRequest = { get };
})(globalThis);

// Private video choices never replace the published prediction. Discard a
// choice if the server has issued another revision for the same fixture.
(function(root){
  'use strict';
  const key=r=>'next90.videoScore.'+r.fixture.id;
  const valid=s=>Array.isArray(s)&&s.length===2&&s.every(n=>Number.isInteger(n)&&n>=0&&n<=10);
  function read(r){
    if(!r?.sharedRevision)return null;
    try{
      const item=JSON.parse(root.localStorage.getItem(key(r)));
      if(item?.revision && (item.revision===r.sharedRevision || item.revision===r.priorRosterRevision) && valid(item.score))return item.score;
    }catch{}
    return null;
  }
  function save(r,score){
    if(!r?.sharedRevision||!valid(score))return;
    try{
      if(score.every((n,i)=>n===r.targetScore[i]))root.localStorage.removeItem(key(r));
      else root.localStorage.setItem(key(r),JSON.stringify({revision:r.sharedRevision,score}));
    }catch{}
  }
  function scenario(r,score){
    if(!valid(score)||score.every((n,i)=>n===r.targetScore[i]))return r;
    return {...r,targetScore:score.slice(),goalLedger:undefined};
  }
  function watch(refresh){
    root.addEventListener('storage',e=>{
      if(e.key===null||e.key.startsWith('next90.videoScore.'))refresh();
    });
    root.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  }
  function label(r,score,en){
    const base=(en?'Model forecast ':'Analiz tahmini ')+r.targetScore.join('–');
    return score.some((n,i)=>n!==r.targetScore[i])
      ? base+(en?' · Custom video ':' · Özel video ')+score.join('–') : base;
  }
  root.Next90VideoScore={read,save,scenario,watch,label};
})(globalThis);
