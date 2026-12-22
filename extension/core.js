/* Pure validation helpers. No network, storage or browser API calls. */
export const PLAYER_APP = 'SYNO.SDS.VideoPlayer2.Application';

export function normalizeNasOrigin(value) {
  if (typeof value !== 'string') throw new Error('Enter a complete HTTPS NAS address.');
  const raw = value.trim();
  if (!/^https:\/\/[^/?#]+\/?$/i.test(raw) || /[\u0000-\u0020\u007f*]/.test(raw)) {
    throw new Error('Enter a complete HTTPS NAS address without wildcards or spaces.');
  }
  let url;
  try { url = new URL(raw); }
  catch { throw new Error('Enter a valid HTTPS NAS address.'); }
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash || /[*]/.test(url.hostname)) {
    throw new Error('Use only the HTTPS origin, including the port if needed.');
  }
  return url.origin;
}

// Browser permissions are requested for the exact hostname, not all websites.
// The configured port is independently checked by the worker and page adapter.
export function hostPattern(origin) {
  const normalized = normalizeNasOrigin(origin);
  return 'https://' + new URL(normalized).hostname + '/*';
}

export function validFilePath(path) {
  return typeof path === 'string' && path.startsWith('/') && path.length > 1 &&
    !/[\u0000-\u001f\u007f]/.test(path) &&
    !path.split('/').some(part => part === '.' || part === '..') &&
    !path.endsWith('/');
}

export function parsePlayerLaunch(href) {
  let url;
  try { url = new URL(href); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.searchParams.getAll('launchApp').length !== 1 ||
      url.searchParams.get('launchApp') !== PLAYER_APP ||
      url.searchParams.getAll('launchParam').length !== 1) return null;
  const params = new URLSearchParams(url.searchParams.get('launchParam'));
  const path = params.get('path');
  if (params.getAll('path').length !== 1 || !validFilePath(path)) return null;
  return {origin: url.origin, path};
}

export function buildStreamUrl(origin, path) {
  const normalized = normalizeNasOrigin(origin);
  if (!validFilePath(path)) throw new Error('Invalid file path.');
  return new URL('/webapi/entry.cgi?' + new URLSearchParams({
    api: 'SYNO.FileStation.Download',
    version: '2',
    method: 'download',
    path: JSON.stringify([path]),
    mode: '"open"'
  }), normalized).href;
}

export function sanitizeOrigins(values) {
  if (!Array.isArray(values)) return [];
  const result = new Set();
  for (const value of values) {
    try { result.add(normalizeNasOrigin(value)); } catch { /* fail closed */ }
    if (result.size >= 32) break;
  }
  return [...result].sort();
}
