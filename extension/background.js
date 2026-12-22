import {normalizeNasOrigin, hostPattern, sanitizeOrigins, parsePlayerLaunch} from './core.js';
import {syncRegistration, activeOrigins} from './registration.js';
import {startMovi} from './player.js';

const KEY = 'nasOrigins';
const optionsUrl = chrome.runtime.getURL('options.html');

const readOrigins = async () => sanitizeOrigins((await chrome.storage.local.get(KEY))[KEY]);
const writeOrigins = origins => chrome.storage.local.set({[KEY]: origins});

let queue = Promise.resolve();
function serialized(fn) {
  const task = queue.then(fn);
  queue = task.catch(() => {});
  return task;
}

async function state() {
  const origins = await readOrigins();
  const active = new Set(await activeOrigins(chrome, origins));
  return {origins: origins.map(origin => ({origin, granted: active.has(origin)}))};
}

async function addOrigin(value) {
  const origin = normalizeNasOrigin(value);
  if (!await chrome.permissions.contains({origins: [hostPattern(origin)]})) {
    throw new Error('Site access was not granted.');
  }
  const old = await readOrigins();
  if (!old.includes(origin) && old.length >= 32) throw new Error('Maximum 32 NAS origins.');
  const next = sanitizeOrigins([...old, origin]);
  await writeOrigins(next);
  try {
    await syncRegistration(chrome, next);
  } catch {
    await writeOrigins(old);
    // Fail closed: the worker always validates against the actual stored list.
    if (!old.some(v => hostPattern(v) === hostPattern(origin))) {
      await chrome.permissions.remove({origins: [hostPattern(origin)]}).catch(() => {});
    }
    await syncRegistration(chrome, old).catch(() => {});
    throw new Error('Could not enable the launcher. Check browser site access.');
  }
  return state();
}

async function removeOrigin(value) {
  const origin = normalizeNasOrigin(value);
  const old = await readOrigins();
  const next = old.filter(v => v !== origin);
  await writeOrigins(next); // disable the exact origin before cleaning permissions
  const pattern = hostPattern(origin);
  const warnings = [];
  if (!next.some(v => hostPattern(v) === pattern)) {
    try {
      await chrome.permissions.remove({origins: [pattern]});
      if (await chrome.permissions.contains({origins: [pattern]})) {
        warnings.push('Site access remains granted in browser settings.');
      }
    } catch { warnings.push('Could not clear site access in browser settings.'); }
  }
  try { await syncRegistration(chrome, next); }
  catch { warnings.push('Launcher registration could not be refreshed. Reload the extension.'); }
  return {...await state(), warning: warnings.join(' ')};
}

async function launch(sender) {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 ||
      !Number.isInteger(sender.tab?.id) || typeof sender.documentId !== 'string') return {status:'skipped'};
  const request = parsePlayerLaunch(sender.url);
  if (!request || !(await readOrigins()).includes(request.origin) ||
      !await chrome.permissions.contains({origins: [hostPattern(request.origin)]})) {
    return {status:'skipped'};
  }
  // Document targeting prevents a tab-navigation race.
  const results = await chrome.scripting.executeScript({
    target: {tabId: sender.tab.id, documentIds: [sender.documentId]},
    world: 'MAIN',
    func: startMovi,
    args: [request.origin, request.path]
  });
  return {status: results[0]?.result || 'unknown'};
}

function reconcile() {
  void serialized(async () => syncRegistration(chrome, await readOrigins())).catch(() =>
    console.warn('[DSM Movi Bridge] Could not refresh launcher registration.'));
}
chrome.runtime.onInstalled.addListener(reconcile);
chrome.runtime.onStartup.addListener(reconcile);
chrome.permissions.onRemoved.addListener(reconcile);
chrome.permissions.onAdded.addListener(reconcile);
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message || sender.id !== chrome.runtime.id) return false;
  let task;
  if (message.type === 'launch') {
    task = launch(sender);
  } else if (sender.url === optionsUrl) {
    const type = message.type;
    if (type === 'state') task = serialized(state);
    else if (type === 'add') task = serialized(() => addOrigin(message.origin));
    else if (type === 'remove') task = serialized(() => removeOrigin(message.origin));
  }
  if (!task) return false;
  task.then(value => respond({ok:true, ...value}), () => respond({ok:false,
    error:'Operation failed. Check the HTTPS address and browser site access, then try again.'}));
  return true;
});
