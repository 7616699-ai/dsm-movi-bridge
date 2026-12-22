/*
 * Isolated-world entry point. It runs only on granted hostnames.
 * No NAS paths or credentials are passed in the request. The worker derives
 * the selected file from the browser-provided sender URL.
 */
(() => {
  'use strict';
  if (window !== window.top || !window.isSecureContext) return;
  const u = new URL(location.href);
  if (u.searchParams.get('launchApp') !== 'SYNO.SDS.VideoPlayer2.Application') return;
  chrome.runtime.sendMessage({type: 'launch'}).catch(() => {
    console.warn('[DSM Movi Bridge] Launcher unavailable. Reload after configuring the NAS.');
  });
})();
