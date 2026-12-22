import {hostPattern, sanitizeOrigins} from './core.js';

export const SCRIPT_ID = 'dsm-movi-launcher';

export async function activeOrigins(api, values) {
  const origins = sanitizeOrigins(values);
  const pairs = await Promise.all(origins.map(async origin => [
    origin, await api.permissions.contains({origins: [hostPattern(origin)]})
  ]));
  return pairs.filter(([,granted]) => granted).map(([origin]) => origin);
}

export async function syncRegistration(api, values) {
  const active = await activeOrigins(api, values);
  const matches = [...new Set(active.map(hostPattern))].sort();
  const existing = await api.scripting.getRegisteredContentScripts({ids: [SCRIPT_ID]});
  if (!matches.length) {
    if (existing.length) await api.scripting.unregisterContentScripts({ids: [SCRIPT_ID]});
    return active;
  }
  const spec = {id: SCRIPT_ID, matches, js: ['launcher.js'], runAt: 'document_idle',
    world: 'ISOLATED', allFrames: false, persistAcrossSessions: true};
  if (existing.length) {
    await api.scripting.updateContentScripts([spec]);
  } else {
    await api.scripting.registerContentScripts([spec]);
  }
  return active;
}
