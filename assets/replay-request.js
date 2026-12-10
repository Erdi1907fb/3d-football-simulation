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
