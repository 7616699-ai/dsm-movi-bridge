/*
 * This function is serialized by chrome.scripting.executeScript (MAIN world).
 * It deliberately has no dependencies on outer variables, extension APIs,
 * storage, or credentials. Only the authorized origin and selected path
 * are provided by the isolated service worker.
 */
export async function startMovi(expectedOrigin, expectedPath) {
  const url = new URL(location.href);
  if (!window.isSecureContext || window.top !== window || url.origin !== expectedOrigin ||
      url.protocol !== 'https:' || url.username || url.password ||
      url.searchParams.getAll('launchApp').length !== 1 ||
      url.searchParams.get('launchApp') !== 'SYNO.SDS.VideoPlayer2.Application' ||
      url.searchParams.getAll('launchParam').length !== 1) return 'skipped';
  const params = new URLSearchParams(url.searchParams.get('launchParam'));
  const path = params.get('path');
  if (params.getAll('path').length !== 1 || path !== expectedPath ||
      !path || !path.startsWith('/') || path.endsWith('/') ||
      /[\u0000-\u001f\u007f]/.test(path) ||
      path.split('/').some(p => p === '.' || p === '..')) return 'skipped';

  const id = 'dsm-movi-bridge-player';
  if (document.getElementById(id) || document.querySelector('movi-player')) return 'already-running';
  const base = 'chrome-extension://ckleeigcopjnpehkjokijokjegknfgej/';
  const query = new URLSearchParams({
    api: 'SYNO.FileStation.Download',
    version: '2',
    method: 'download',
    path: JSON.stringify([path]),
    mode: '"open"'
  });
  let player;
  try {
    if (!customElements.get('movi-player')) await import(base + 'dist/element.slim.js');
    if (!customElements.get('movi-player') || !document.body) throw new Error('MoviPlayer unavailable');
    if (document.querySelector('movi-player')) return 'already-running';

    player = document.createElement('movi-player');
    player.id = id;
    player.setAttribute('controls', '');
    player.setAttribute('autoplay', '');
    player.setAttribute('wasmurl', base + 'dist/movi.wasm');
    player.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;background:black';
    document.body.appendChild(player);
    player.src = new URL('/webapi/entry.cgi?' + query, expectedOrigin).href;
    console.info('[DSM Movi Bridge] Player initialized.');
    return 'initialized';
  } catch {
    player?.remove();
    console.warn('[DSM Movi Bridge] Initialization failed. Install or enable MoviPlayer and reload.');
    return 'unavailable';
  }
}
