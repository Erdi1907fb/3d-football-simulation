/* Build the shared 11v11 replay in an isolated worker when available. */
'use strict';
importScripts('replay-compat.js?v=365','predict-replay-runtime.js?v=393');
importScripts(...Next90ReplayRuntime.dependencies);
self.onmessage = ({data:{token,replay,teams,lineups}}) => {
  try {
    if(Next90ReplayRuntime.needsFeet(replay)) importScripts('preferred-foot.js?v=393');
    self.postMessage({token,story:Next90ReplayRuntime.build(replay,teams,lineups)});
  } catch (error) {
    self.postMessage({token,error:error.message});
  }
};
