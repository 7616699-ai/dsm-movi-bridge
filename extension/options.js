import {normalizeNasOrigin, hostPattern} from './core.js';

const form = document.getElementById('nas-form');
const input = document.getElementById('nas-url');
const list = document.getElementById('origins');
const empty = document.getElementById('empty');
const status = document.getElementById('status');
const addButton = document.getElementById('add');

function show(message, error=false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}
async function send(type, origin) {
  const answer = await chrome.runtime.sendMessage({type, origin});
  if (!answer?.ok) throw new Error(answer?.error || 'The extension is unavailable.');
  return answer;
}
function render(entries) {
  list.replaceChildren();
  empty.hidden = entries.length !== 0;
  for (const entry of entries) {
    const li = document.createElement('li');
    li.className = 'origin';
    const group = document.createElement('div');
    group.className = 'name';
    const title = document.createElement('strong');
    title.textContent = entry.origin;
    const text = document.createElement('small');
    text.textContent = entry.granted ? 'Site access granted' : 'Site access required';
    group.append(title, text);
    const buttons = document.createElement('div');
    buttons.className = 'buttons';
    if (!entry.granted) {
      const grant = document.createElement('button');
      grant.type = 'button';
      grant.className = 'authorize';
      grant.textContent = 'Grant access';
      grant.addEventListener('click', () => authorize(entry.origin, grant));
      buttons.append(grant);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      try {
        const answer = await send('remove', entry.origin);
        render(answer.origins);
        show(answer.warning || 'NAS removed.');
      } catch (e) { show(e.message, true); remove.disabled = false; }
    });
    buttons.append(remove);
    li.append(group, buttons);
    list.append(li);
  }
}

async function authorize(raw, button) {
  let origin, pattern;
  try { origin=normalizeNasOrigin(raw); pattern=hostPattern(origin); }
  catch(e) { show(e.message, true); return; }
  button.disabled = true;
  try {
    // No awaited operations before request: the browser requires a user gesture.
    if (!await chrome.permissions.request({origins:[pattern]})) {
      show('Site access was not granted.', true);
      return;
    }
    const answer = await send('add', origin);
    render(answer.origins);
    input.value = '';
    show('NAS enabled. Reopen File Station to test playback.');
  } catch(e) { show(e.message, true); }
  finally { button.disabled = false; }
}
form.addEventListener('submit', e => {
  e.preventDefault();
  void authorize(input.value, addButton);
});
send('state').then(answer => render(answer.origins)).catch(e => show(e.message,true));
