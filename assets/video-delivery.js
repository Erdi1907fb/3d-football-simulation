/* Keep a rendered video available only in the current page for preview and saving. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Next90VideoDelivery = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const pages = new WeakMap();

  function ios(env) {
    const n = env.navigator || {};
    return !!env.SEKME_PHONE || /iPhone|iPad|iPod/.test(n.userAgent || '') ||
      n.platform === 'MacIntel' && n.maxTouchPoints > 1;
  }

  function page(env) {
    if (!pages.has(env)) pages.set(env, { urls: new Set(), cleanups: new Set() });
    return pages.get(env);
  }

  async function removeLegacy(env) {
    try { env.localStorage?.removeItem('next90.ready-downloads.v1'); } catch {}
    try { env.sessionStorage?.removeItem('next90.pending-download.v1'); } catch {}
    for (const id of ['next90-ready-downloads', 'next90-pending-download', 'next90-download-retry']) {
      env.document?.getElementById(id)?.remove();
    }
    try {
      const directory = await env.navigator?.storage?.getDirectory?.();
      if (!directory?.entries) return;
      for await (const [name, handle] of directory.entries()) {
        const stale = /^sekme-session-export-(\d{13})-[a-z0-9]+\.mp4$/.exec(name);
        if (handle.kind === 'file' && (/^sekme-export-\d{13}-[a-z0-9]+\.mp4$/.test(name) ||
            stale && Date.now() - Number(stale[1]) > 2 * 3600000)) {
          await directory.removeEntry(name).catch(() => {});
        }
      }
    } catch {}
  }

  function prepare(result, job, env = globalThis) {
    if (!result.dispose) return result;
    const state = page(env), dispose = result.dispose;
    let work;
    result.dispose = () => {
      state.cleanups.delete(result.dispose);
      return work ??= Promise.resolve().then(() => dispose.call(result));
    };
    state.cleanups.add(result.dispose);
    return result;
  }

  function link(env, result) {
    const url = env.URL.createObjectURL(result.blob);
    page(env).urls.add(url);
    return url;
  }

  function release(env, url) {
    page(env).urls.delete(url);
    env.URL.revokeObjectURL(url);
  }

  function closePage(env) {
    const state = page(env);
    for (const url of state.urls) release(env, url);
    for (const dispose of state.cleanups) dispose().catch(() => {});
  }

  if (typeof window !== 'undefined') {
    const env = window;
    void removeLegacy(env);
    env.addEventListener('pagehide', () => closePage(env));
  }
  return { prepare, link, ios, release, removeLegacy, closePage };
});
