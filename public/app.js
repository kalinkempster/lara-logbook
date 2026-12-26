// ---------- Things you are likely to change ----------
// Fields on every logbook entry. Add a line here to add a field.
const LOG_FIELDS = [
  { key: 'ur', label: 'UR', type: 'text', required: true },
  { key: 'date', label: 'Date', type: 'date', required: true, today: true },
  { key: 'details', label: 'Details', type: 'area' },
];
const LISTS = {
  followup: { title: 'Follow Up', one: 'result', icon: 'flask', name: 'result', fields: [
    { key: 'ur', label: 'UR', type: 'text', required: true },
    { key: 'result', label: 'Results', type: 'text', required: true },
    { key: 'due', label: 'Date sent', type: 'date', required: true, today: true, past: true }, // stored as `due`, but it is the date sent
    { key: 'context', label: 'Comment', type: 'area' },
    { key: 'status', label: 'Status', type: 'status', required: true }], empty: 'No results to follow up.' },
  assessments: { title: 'Assessments', one: 'assessment', icon: 'clip', name: 'name', fields: [
    { key: 'name', label: 'Name', type: 'text', required: true },
    { key: 'due', label: 'Date due', type: 'date' }], empty: 'No assessments yet.' },
  tasks: { title: 'Tasks', one: 'task', icon: 'list', name: 'task', fields: [
    { key: 'task', label: 'Task', type: 'text', required: true },
    { key: 'due', label: 'Due date', type: 'date' }], empty: 'No tasks yet.' },
};
const STATUS = ['Sent', 'Pending', 'Completed']; // red, yellow, green. Completed clears the reminder.
const CHASE_AFTER = 7; // a result joins the reminders once it was sent more than this many days ago
const TILES = ['Caesarean', 'Delivery', 'Forceps', 'Vacuum'];
const Y1 = 'Due by 52 weeks of training time (end of Year 1)';
// Source: ranzcog.edu.au/training/franzcog/training-requirements, checked 23/12/2026
const ASSESSMENTS = [
  ['Three-monthly appraisal (3MA), Semester 1', '2027-05-30', 'Period ending 02/05/2027'],
  ['Prospective approval, Semester 2', '2027-06-07', ''],
  ['Six-monthly assessment (6MA), Semester 1', '2027-08-29', 'Period ending 01/08/2027'],
  ['Mini-MSF, Semester 2', '2027-11-28', 'Period ending 31/10/2027'],
  ['Six-monthly assessment (6MA), Semester 2', '2028-03-05', 'Period ending 06/02/2028'],
  ['Mini-CEX 1 to 3', '', 'Three per 26 weeks of training time'],
  ['Mini-CEX 4 to 6', '', 'Three per 26 weeks of training time'],
  ['APSS: Spontaneous vaginal birth', '', Y1],
  ['APSS: Episiotomy and second-degree tear repair', '', Y1],
  ['APSS: Minor perineal and vulval surgery', '', Y1],
  ['Workshop: Foundations of Surgery', '', Y1],
  ['Workshop: Basic Obstetric Skills', '', Y1],
  ['Workshop: Fetal Surveillance (face to face)', '', Y1],
  ['Workshop: Neonatal Resuscitation', '', Y1],
  ['eLearning: Ultrasound modules', '', Y1],
  ['eLearning: Family and Domestic Violence', '', Y1],
];

// ---------- Small helpers ----------
const $ = s => document.querySelector(s);
const ICONS = {
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9',
  clip: 'M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M9 3h6v4H9zM9 14l2 2 4-4',
  list: 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 20l1.5 1.5L8 19M12 6h8M12 13h8M12 20h8',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', tick: 'M5 12l5 5 9-10', close: 'M6 6l12 12M18 6L6 18',
};
function icon(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[n]); s.append(p); return s;
}
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return e;
}
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const au = s => s ? s.split('-').reverse().join('/') : '';
const plural = (n, w, many = w + 's') => `${n} ${n === 1 ? w : many}`;
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- Theme ----------
const pref = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const darkMq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = pref('theme') || 'system', dark = t === 'dark' || (t === 'system' && darkMq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]').content = dark ? '#191118' : '#fbf8f5';
}
darkMq.addEventListener('change', applyTheme); applyTheme();

// ---------- Device storage (holds only the encrypted copy and a locked-down key) ----------
const dbp = new Promise(res => {
  try { const r = indexedDB.open('logbook', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); }
});
async function kv(mode, fn) {
  const db = await dbp; if (!db) return undefined;
  return new Promise((res, rej) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q.result); t.onerror = t.onabort = () => rej(t.error); });
}
const kget = k => kv('readonly', s => s.get(k)).catch(() => undefined);
const kset = (k, v) => kv('readwrite', s => s.put(v, k));
const kdel = k => kv('readwrite', s => s.delete(k)).catch(() => {});

// ---------- Encryption ----------
const hex = b => [...new Uint8Array(b)].map(x => pad(x.toString(16))).join('');
const unhex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function derive(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return fromBits(salt, await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 600000 }, base, 512));
}
async function fromBits(salt, bits) {
  raw = bits; // kept in memory only, until locked, so biometrics can be turned on without retyping the password
  return { salt, token: hex(bits.slice(32)), key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64(out);
}
async function unseal(key, s) {
  const u = unb64(s);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12))));
}

// ---------- Face ID / fingerprint ----------
// The phone's passkey gives a secret only after a biometric check (WebAuthn PRF). That secret encrypts the
// login key kept on this device. Without the check, the stored copy is useless. The password always still works.
let raw = null, bio = null, bioOk = false;
const BIO = 'Face ID or fingerprint';
async function bioInit() {
  bio = await kget('bio') || null;
  try {
    bioOk = !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    const caps = bioOk && await PublicKeyCredential.getClientCapabilities?.();
    if (caps && caps['extension:prf'] === false) bioOk = false;
  } catch { bioOk = false; }
}
async function bioKey(secret) {
  const k = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: new TextEncoder().encode('logbook-unlock') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const bioAsk = (id, prf) => navigator.credentials.get({ publicKey: { challenge: rnd(32), rpId: location.hostname, userVerification: 'required', timeout: 60000,
  allowCredentials: [{ type: 'public-key', id, transports: ['internal'] }], extensions: { prf: { eval: { first: prf } } } } }).then(c => c.getClientExtensionResults().prf?.results?.first);
async function bioOn() {
  const s = ses, bits = raw, prf = rnd(32);
  const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { id: location.hostname, name: 'Lara’s Logbook' }, user: { id: rnd(16), name: 'Lara’s Logbook', displayName: 'Lara’s Logbook' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], timeout: 60000,
    authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' }, extensions: { prf: { eval: { first: prf } } } } });
  const ext = c.getClientExtensionResults().prf, id = new Uint8Array(c.rawId);
  const secret = ext?.results?.first || (ext?.enabled ? await bioAsk(id, prf) : null);
  if (!secret) throw new Error('unsupported');
  if (s !== ses) throw new Error('locked');
  const iv = rnd(12), rec = { id, prf, salt: s.salt, iv, box: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await bioKey(secret), bits) };
  await kset('bio', rec); bio = rec;
}
async function bioOpen() {
  const secret = await bioAsk(bio.id, bio.prf);
  if (!secret) throw new Error('unsupported');
  return fromBits(bio.salt, await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bio.iv }, await bioKey(secret), bio.box));
}
async function bioOff() { bio = null; await kdel('bio'); }
const bioErr = e => e.message === 'unsupported' ? 'This phone or browser can’t do this securely. Keep using your password.' : e.name === 'NotAllowedError' ? 'That was cancelled or didn’t match. Try again.' : 'That didn’t work. Try again, or use your password.';
function bioSheet() {
  const needPw = !raw;
  const form = h('form', { onsubmit: async e => {
    e.preventDefault(); const err = form.querySelector('.err'), btn = form.querySelector('.btn');
    err.textContent = ''; btn.disabled = true;
    try {
      if (!raw) {
        const s = await derive(form.querySelector('#bpw').value, ses.salt);
        if (s.token !== ses.token) { raw = null; err.textContent = 'That password isn’t right.'; return; }
      }
      await bioOn(); $('#sheet').close(); toast('Turned on for this device'); render();
    } catch (x) { err.textContent = bioErr(x); } finally { btn.disabled = false; }
  } }, h('p', {}, 'Unlock with this device’s fingerprint or face check. Your password still works, and you’ll need it on other devices, so keep it saved.'),
  h('p', { class: 'note' }, 'Anyone whose face or fingerprint is set up on this device could open the logbook. Depending on the phone, its passcode may work too.'),
  needPw && [h('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'lara', hidden: true }), h('label', { for: 'bpw' }, 'Confirm your password'), h('input', { id: 'bpw', type: 'password', autocomplete: 'current-password' })],
  h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn' }, 'Turn on'));
  form.noValidate = true; sheet(BIO, form);
}

// ---------- State and sync ----------
// state.items: { id: { k: kind, u: updated-at, ...fields } }. Deleted items keep only { k, u, del }.
let state = null, ses = null, etag = null, dirty = false, sync = 'ok', busy = null, again = false, gen = 0;
const uid = () => hex(crypto.getRandomValues(new Uint8Array(8)));
const all = k => Object.entries(state.items).filter(([, i]) => i.k === k && !i.del).map(([id, i]) => ({ id, ...i }));
const lockMins = () => state?.items.settings?.lock || 15;
function merge(a, b) {
  const items = { ...a.items };
  for (const [id, i] of Object.entries(b.items)) if (!items[id] || i.u > items[id].u) items[id] = i;
  return { items };
}
function freshState() {
  const items = {}, u = Date.now();
  TILES.forEach((name, n) => items['t-' + name.toLowerCase()] = { k: 'type', name, n, u });
  ASSESSMENTS.forEach(([name, due, note], n) => items['as-' + n] = { k: 'assessments', name, due, note, n, u });
  items.settings = { k: 'settings', lock: 15, check: true, u };
  return { items };
}
async function api(method, { token, body, setup } = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000), text = body && JSON.stringify(body);
  try {
    const r = await fetch('/api/vault', { method, keepalive: !!text && text.length < 60000, signal: c.signal, cache: 'no-store', headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(setup && { 'X-Setup-Code': setup }), ...(body && { 'Content-Type': 'application/json' }) }, body: text });
    return { status: r.status, ...(await r.json().catch(() => ({}))) };
  } catch { return { status: 0 }; } finally { clearTimeout(t); }
}
async function change(id, item) {
  const prev = state.items[id];
  state.items[id] = { ...item, u: Math.max(Date.now(), (prev?.u || 0) + 1) };
  dirty = true; setSync('saving'); push();
  render();
}
async function keepLocal() { const s = ses; if (!s) return; const data = await seal(s.key, state); if (s === ses) await kset('vault', { salt: s.salt, data, etag, dirty }).catch(() => {}); }
function setSync(s) { if (s === 'bad' && sync !== 'bad') toast('Not synced yet. Saved on this phone.'); sync = s; const e = $('.sync'); if (e) e.replaceWith(syncLine()); }
function push() {
  again = true;
  busy ??= (async () => {
    const g = gen; let clashes = 0;
    try {
      while (again && g === gen) {
        again = false;
        await keepLocal();
        const at = JSON.stringify(state), r = await api('PUT', { token: ses.token, body: { token: ses.token, salt: ses.salt, etag, data: await seal(ses.key, state) } });
        if (g !== gen) return;
        if (r.status === 200) { etag = r.etag; if (JSON.stringify(state) === at) { dirty = false; setSync('ok'); } else again = true; await keepLocal(); }
        else if (r.status === 409) { const p = await pull(); if (p === 'ok' && ++clashes < 6) again = true; else if (p !== 'locked') setSync('bad'); }
        else if (r.status === 401) return lock('The password was changed on another device. Unlock with the new one.', true);
        else setSync('bad');
      }
    } finally { busy = null; }
  })();
  return busy;
}
async function pull() {
  const g = gen, r = await api('GET', { token: ses.token });
  if (g !== gen) return 'locked';
  if (r.status === 401) { await lock('The password was changed on another device. Unlock with the new one.', true); return 'locked'; }
  if (r.status !== 200 || !r.data) return 'offline';
  if (r.etag !== etag) {
    const remote = await unseal(ses.key, r.data);
    if (g !== gen) return 'locked';
    state = state ? merge(state, remote) : remote; etag = r.etag;
  }
  return 'ok';
}
// Pulls in changes from other devices, and from other windows on this phone that closed before finishing their save.
let checking = false;
async function refresh(tries = 0) {
  tries = +tries || 0; // also used as an event listener
  if (!ses || !state || busy || checking) return;
  checking = true;
  const g = gen, before = JSON.stringify(state); let p;
  try {
    p = await pull();
    if (p === 'locked' || g !== gen) return;
    const l = await kget('vault');
    if (g !== gen) return;
    if (l?.dirty && l.salt === ses.salt) try {
      const m = merge(state, await unseal(ses.key, l.data));
      if (g !== gen) return;
      if (Object.keys(m.items).some(id => m.items[id].u !== state.items[id]?.u)) { state = merge(m, state); dirty = true; }
    } catch { /* unreadable copy */ }
  } finally { checking = false; }
  if (dirty) push(); else setSync(p === 'ok' ? 'ok' : 'off');
  if (p === 'ok' && !dirty) keepLocal();
  if (JSON.stringify(state) !== before && !$('#sheet').open && !document.activeElement?.closest('form')) render();
  if (p !== 'ok' && tries < 4 && document.visibilityState === 'visible') setTimeout(refresh, 1200 * (tries + 1), tries + 1);
}
// Waits until everything on this device is saved online.
async function settled() {
  const g = gen;
  for (let n = 0; n < 3 && g === gen; n++) {
    if (busy) await busy;
    if (g !== gen) return false;
    if (!dirty) return true;
    await push();
    if (dirty && n < 2) await new Promise(r => setTimeout(r, 1200));
  }
  return g === gen && !dirty;
}

// ---------- Locking ----------
let seen = Date.now();
const touch = () => { seen = Date.now(); if (ses && seen - (+pref('seen') || 0) > 5000) pref('seen', seen); };
['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, touch, { passive: true }));
const expired = () => Date.now() - Math.max(seen, +pref('seen') || 0) > lockMins() * 60000;
async function lock(msg, noSave) {
  if (ses && dirty && !noSave) await keepLocal();
  gen++; ses = state = etag = raw = null; dirty = again = false;
  await kdel('session');
  $('#sheet').close(); $('#sheet').replaceChildren();
  gate(msg);
}
setInterval(() => { if (state && expired()) lock('Locked after a period of inactivity.'); }, 10000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state) expired() ? lock('Locked after a period of inactivity.') : refresh(); });
['online', 'focus', 'pageshow'].forEach(e => addEventListener(e, () => refresh()));
setInterval(() => { if (state && document.visibilityState === 'visible') refresh(); }, 60000);

async function open(s, remote) {
  const local = await kget('vault');
  let st = null, tag = null, d = false;
  if (local?.salt === s.salt) try { st = await unseal(s.key, local.data); tag = local.etag; d = local.dirty; } catch { /* different password */ }
  if (remote?.data) { const r = await unseal(s.key, remote.data); st = st && d ? merge(r, st) : r; tag = remote.etag; }
  if (!st) return false;
  ses = s; state = st; etag = tag; dirty = d; sync = remote ? 'ok' : 'off';
  seen = Date.now(); pref('seen', seen);
  await kset('session', { ...s, lock: lockMins() }).catch(() => {});
  if (dirty) push(); else keepLocal();
  render(); setTimeout(offerLink); return true;
}

// ---------- Forms ----------
function field(f, v) {
  const id = 'f-' + f.key + '-' + uid(), p = { id, name: f.key, required: f.required, autocomplete: 'off' };
  const val = v ?? (f.today ? today() : '');
  if (f.type === 'status') {
    const inp = h('input', { type: 'hidden', name: f.key }), pick = x => { inp.value = x; seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === x))); };
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': f.label }, STATUS.map(x => h('button', { type: 'button', class: 'st-' + x, onclick: () => pick(x) }, x)));
    pick(val || STATUS[0]);
    return [h('span', { class: 'lab' }, f.label), seg, inp];
  }
  const el = f.type === 'area' ? h('textarea', p) : h('input', { ...p, type: f.type, ...(f.type === 'text' && { autocapitalize: f.key === 'ur' ? 'characters' : 'sentences', spellcheck: f.key === 'ur' ? 'false' : 'true' }) });
  el.value = val;
  return [h('label', { for: id }, f.label + (f.required ? '' : ' (optional)')), el];
}
const statusOf = i => i.done ? 'Completed' : STATUS.slice(0, 2).includes(i.status) ? i.status : 'Pending';
const read = (form, fields) => Object.fromEntries(fields.map(f => [f.key, form.elements[f.key].value.trim()]));
function sheet(title, ...kids) {
  const d = $('#sheet');
  d.setAttribute('aria-label', title);
  d.replaceChildren(h('div', { class: 'top' }, h('div', {}, h('h2', {}, title)), h('button', { class: 'icon', 'aria-label': 'Close', onclick: () => d.close() }, icon('close'))), ...kids);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') e.target.close(); });
$('#sheet').addEventListener('close', e => e.target.replaceChildren());

function edit(kind, id) {
  const cur = id && state.items[id], cfg = kind === 'log' ? { one: 'entry', fields: LOG_FIELDS } : LISTS[kind];
  const form = h('form', { onsubmit: e => {
    e.preventDefault();
    const v = read(form, cfg.fields), miss = cfg.fields.find(f => f.required && !v[f.key]);
    if (miss) { form.querySelector('.err').textContent = `Enter ${miss.label === 'UR' ? 'a UR' : 'the ' + miss.label.toLowerCase()}.`; return; }
    const ahead = cfg.fields.find(f => f.past && v[f.key] > today());
    if (ahead) { form.querySelector('.err').textContent = `${ahead.label} can’t be in the future.`; return; }
    const old = state.items[id] || { k: kind, done: '' };
    if (v.status) v.done = v.status === 'Completed' ? old.done || today() : '';
    $('#sheet').close(); change(id || uid(), { ...old, ...v });
    toast(id ? 'Changes saved' : 'Added');
  } }, cfg.fields.map(f => field(f, f.type === 'status' && cur ? statusOf(cur) : cur?.[f.key])), h('p', { class: 'err', role: 'alert' }),
  h('button', { class: 'btn' }, id ? 'Save changes' : 'Add ' + cfg.one),
  id && h('button', { type: 'button', class: 'btn danger', onclick: e => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to delete. This cannot be undone.'; return; }
    $('#sheet').close(); change(id, { k: kind, del: 1 }); toast('Deleted');
  } }, 'Delete ' + cfg.one));
  sheet((id ? 'Edit ' : 'Add ') + cfg.one, form);
}

// ---------- Pages ----------
const go = p => { location.hash = p; };
function dueText(d) {
  if (!d) return 'No date set';
  const n = Math.round((new Date(d + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
  return n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : n < 0 ? `Overdue, was due ${au(d)}` : `Due ${au(d)}`;
}
const daysSince = d => Math.round((new Date(today() + 'T12:00') - new Date(d + 'T12:00')) / 864e5);
function sentText(d) {
  const n = daysSince(d);
  return (n < 0 ? 'Date sent is in the future' : n === 0 ? 'Sent today' : plural(n, 'day') + ' since sent') + ` (${au(d)})`;
}
const when = (k, i) => k === 'followup' ? (i.due && daysSince(i.due) > CHASE_AFTER ? 'chase' : null) : bucket(i.due);
function bucket(d) {
  if (!d) return null;
  const t = today(), w = new Date(); w.setDate(w.getDate() + 7);
  return d < t ? 'late' : d.slice(0, 7) === t.slice(0, 7) ? 'month' : d <= iso(w) ? 'week' : null;
}
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.n ?? 99) - (b.n ?? 99) || a.u - b.u;
const open_ = k => all(k).filter(i => !i.done).sort(byDue);

function row(kind, i, showKind) {
  const cfg = LISTS[kind], extra = kind === 'followup' ? i.context : i.note;
  return h('div', { class: 'row' + (i.done ? ' done' : '') },
    h('button', { class: 'tick', 'aria-label': (i.done ? 'Reopen ' : 'Mark done: ') + i[cfg.name], 'aria-pressed': String(!!i.done), onclick: () => {
      const { id, ...rest } = i; change(id, { ...rest, done: i.done ? '' : today(), ...(kind === 'followup' && { status: i.done ? 'Pending' : 'Completed' }) }); toast(i.done ? 'Reopened' : 'Marked done');
    } }, h('i', {}, icon('tick'))),
    h('button', { class: 'main', onclick: () => edit(kind, i.id) }, h('b', {}, i[cfg.name]),
      i.ur && h('span', { class: 'sub' }, 'UR ' + i.ur),
      h('span', { class: 'sub' }, showKind && cfg.title + ', ', i.done ? 'Done ' + au(i.done) : h('span', { class: ['late', 'chase'].includes(when(kind, i)) ? 'late' : null }, (kind === 'followup' ? sentText : dueText)(i.due).replace(/^./, c => showKind ? c.toLowerCase() : c))),
      extra && h('span', { class: 'sub' }, extra)),
    kind === 'followup' && h('span', { class: 'pill st-' + statusOf(i) }, statusOf(i)));
}
function top(title, back, extra) {
  return h('header', { class: 'top' }, back && h('button', { class: 'icon back', 'aria-label': 'Back', onclick: () => go(back) }, icon('back')), h('div', {}, h('h1', {}, title), extra && h('p', { class: 'muted small' }, extra)), h('button', { class: 'icon', 'aria-label': 'Settings', onclick: settings }, icon('gear')));
}
function syncLine() {
  const bad = sync === 'bad' || sync === 'off';
  return h('button', { class: 'sync' + (sync === 'bad' ? ' bad' : ''), onclick: () => { if (dirty) { setSync('saving'); push(); } else refresh(); } },
    { ok: 'Saved and encrypted', saving: 'Saving…', bad: 'Saved on this phone only. Tap to try syncing again.', off: 'Offline. Showing this phone’s last copy. Tap to retry.' }[sync], bad ? '' : icon('tick'));
}
function home() {
  const rem = Object.keys(LISTS).flatMap(k => open_(k).map(i => [k, i])).filter(([k, i]) => when(k, i)).sort((a, b) => byDue(a[1], b[1]));
  const group = (b, title) => { const r = rem.filter(([k, i]) => when(k, i) === b); return r.length ? [h('h3', { class: b === 'late' || b === 'chase' ? 'late' : null }, title), h('div', {}, r.map(([k, i]) => row(k, i, true)))] : []; };
  const month = new Date().toLocaleDateString('en-AU', { month: 'long' });
  const tile = (p, ic, t, sub) => h('button', { class: 'tile', onclick: () => go('/' + p) }, icon(ic), h('div', {}, h('b', {}, t), h('span', {}, sub)));
  const waits = toAdd().length;
  const offer = bioOk && !bio && !pref('bioNo') && h('div', { class: 'note' }, 'Unlock with ' + BIO + ' instead of typing your password.', h('div', { class: 'two' }, h('button', { onclick: bioSheet }, 'Turn on'), h('button', { onclick: () => { pref('bioNo', 1); render(); } }, 'Not now')));
  return [top('Lara’s Logbook', null, new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })), waits > 0 && h('div', { class: 'note' }, plural(waits, 'item') + ' waiting to be added.', h('button', { onclick: offerLink }, 'Review and add')), offer,
    h('section', { class: 'panel remind' }, h('h2', {}, 'Upcoming reminders'), rem.length ? [...group('late', 'Overdue'), ...group('chase', `Results sent over ${CHASE_AFTER} days ago`), ...group('month', 'Due in ' + month), ...group('week', 'In the next 7 days')] : h('p', { class: 'muted' }, `Nothing due in ${month} or the next 7 days, and no results to chase.`)),
    h('nav', { class: 'tiles', 'aria-label': 'Menu' }, tile('logbook', 'book', 'Logbook', plural(all('log').length, 'case')),
      ...Object.entries(LISTS).map(([k, c]) => tile(k, c.icon, c.title, open_(k).length + ' open'))), syncLine()];
}
const types = () => all('type').sort((a, b) => a.n - b.n);
function logbook() {
  const logs = all('log');
  return [top('Logbook', '/', plural(logs.length, 'case') + ' logged'), h('div', { class: 'tiles' },
    types().map(t => h('button', { class: 'tile', onclick: () => go('/logbook/' + t.id) }, h('span', { class: 'n' }, String(logs.filter(l => l.type === t.id).length)), h('b', {}, t.name))),
    h('button', { class: 'tile add', onclick: addType }, icon('plus'), h('b', {}, 'Add a tile')))];
}
function addType() {
  const f = [{ key: 'name', label: 'Procedure name', type: 'text', required: true }];
  const form = h('form', { onsubmit: e => {
    e.preventDefault(); const { name } = read(form, f);
    if (!name || types().some(t => t.name.toLowerCase() === name.toLowerCase())) { form.querySelector('.err').textContent = name ? 'There is already a tile with that name.' : 'Enter a name.'; return; }
    $('#sheet').close(); change(uid(), { k: 'type', name, n: Math.max(-1, ...types().map(t => t.n)) + 1 }); toast('Tile added');
  } }, field(f[0]), h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn' }, 'Add tile'));
  sheet('Add a logbook tile', form);
}
function logType(id) {
  const t = state.items[id]; if (!t || t.del || t.k !== 'type') { go('/logbook'); return []; }
  const logs = all('log').filter(l => l.type === id).sort((a, b) => b.date.localeCompare(a.date) || b.u - a.u);
  const form = h('form', { class: 'panel', onsubmit: e => {
    e.preventDefault(); const v = read(form, LOG_FIELDS), miss = LOG_FIELDS.find(f => f.required && !v[f.key]);
    if (miss) { form.querySelector('.err').textContent = miss.key === 'ur' ? 'Enter a UR.' : `Enter the ${miss.label.toLowerCase()}.`; return; }
    form.reset(); change(uid(), { k: 'log', type: id, ...v }); toast(t.name + ' logged');
  } }, LOG_FIELDS.map(f => field(f)), h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn' }, 'Save ' + t.name.toLowerCase()));
  form.noValidate = true;
  const list = h('div', { class: 'panel list' });
  const fill = q => { const m = logs.filter(l => LOG_FIELDS.some(f => (f.type === 'date' ? au(l[f.key]) : l[f.key] || '').toLowerCase().includes(q)));
    list.replaceChildren(...m.map(l => h('div', { class: 'row' }, h('button', { class: 'main', onclick: () => edit('log', l.id) }, h('b', {}, 'UR ' + l.ur), h('span', { class: 'sub' }, au(l.date)), LOG_FIELDS.slice(2).map(f => l[f.key] && h('span', { class: 'sub' }, l[f.key]))))));
    if (!m.length) list.append(h('p', { class: 'muted' }, 'No matches.')); };
  fill('');
  return [top(t.name, '/logbook', plural(logs.length, 'case') + ' logged'), form, h('h2', {}, 'Past entries'),
    logs.length ? [h('input', { type: 'search', placeholder: 'Search UR, date or details', 'aria-label': 'Search past entries', autocomplete: 'off', oninput: e => fill(e.target.value.trim().toLowerCase()) }), h('p', {}, '\u00a0'), list]
      : [h('p', { class: 'muted' }, 'Nothing logged yet.'), !TILES.includes(t.name) && h('button', { class: 'btn danger', onclick: () => { go('/logbook'); change(id, { k: 'type', del: 1 }); toast('Tile removed'); } }, 'Remove this tile')]].flat(Infinity);
}
function list(kind) {
  const c = LISTS[kind], todo = open_(kind), done = all(kind).filter(i => i.done).sort((a, b) => b.done.localeCompare(a.done));
  return [top(c.title, '/', todo.length + ' open'),
    kind === 'assessments' && state.items.settings.check && h('div', { class: 'note' }, 'Draft list from RANZCOG’s 2027 page, assuming a full-time start on 1 February 2027. Check it against your requirement summary on the training platform, and set the missing dates.', h('button', { onclick: () => { const s = state.items.settings; change('settings', { ...s, check: false }); } }, 'I’ve checked these')),
    h('button', { class: 'btn quiet', onclick: () => edit(kind) }, icon('plus'), 'Add ' + c.one),
    kind === 'followup' ? h('p', {}, '\u00a0') : h('button', { class: 'plain', onclick: () => pasteSheet(kind) }, 'Paste a list'),
    todo.length ? h('div', { class: 'panel list' }, todo.map(i => row(kind, i))) : h('p', { class: 'muted center' }, done.length ? 'All done.' : c.empty),
    done.length && h('details', {}, h('summary', {}, `Done (${done.length})`), h('div', { class: 'panel list' }, done.map(i => row(kind, i))))].filter(Boolean);
}
let lastPage = null;
function render() {
  if (!state) return;
  const [, p, id] = location.hash.slice(1).split('/'), wasOpen = $('details')?.open;
  const page = !p ? home() : p === 'logbook' ? (id ? logType(id) : logbook()) : LISTS[p] ? list(p) : home();
  const draft = lastPage === location.hash && $('#app form') ? [...$('#app form').elements].map(e => e.value) : null;
  $('#app').replaceChildren(...page.filter(Boolean), ...(p ? [syncLine()] : []));
  if (draft && id) [...$('#app form')?.elements || []].forEach((e, n) => { if (e.name && draft[n]) e.value = draft[n]; });
  if (wasOpen && $('details')) $('details').open = true;
  if (lastPage !== location.hash) scrollTo(0, 0);
  lastPage = location.hash;
}
addEventListener('hashchange', () => { const link = takeLink(); $('#sheet').close(); render(); if (link) state ? setTimeout(offerLink) : gate(); });

// ---------- Add-by-link ----------
// #add=<base64url JSON [[list, name, due], ...]> offers items to add once unlocked. The part after # never reaches the server.
// The list is kept on this device until it is added or declined, so a reload or an app switch can't lose it.
const DAY = /^\d{4}-\d\d-\d\d$/;
const okRows = rows => Array.isArray(rows) && rows.length > 0 && rows.length <= 50 && rows.every(r => Array.isArray(r) && Object.hasOwn(LISTS, r[0]) && r[0] !== 'followup' && typeof r[1] === 'string' && r[1].trim() && r[1].length <= 200 && (r[2] === '' || DAY.test(r[2]) && !isNaN(new Date(r[2] + 'T12:00'))));
const dropWaiting = () => { try { localStorage.removeItem('add'); } catch { /* ignore */ } waitMem = null; };
let waitMem = null;
function waiting() { try { const r = JSON.parse(pref('add') || waitMem || 'null'); return okRows(r) ? r : []; } catch { return []; } }
const toAdd = () => waiting().filter(([k, name, due]) => !all(k).some(i => i[LISTS[k].name] === name && (i.due || '') === due));
function takeLink() {
  const m = location.hash.match(/^#add=([\w-]+)$/); if (!m) return false;
  history.replaceState(null, '', '/');
  try {
    const rows = JSON.parse(new TextDecoder().decode(unb64(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
    if (!okRows(rows)) throw 0;
    waitMem = JSON.stringify(rows); pref('add', waitMem);
  } catch { toast('That link isn’t valid.'); }
  return true;
}
// Pasted text: one item per line, ending in a date (DD/MM/YYYY) or with no date.
function readLines(kind, text) {
  const link = text.match(/#add=([\w-]+)/);
  if (link) try { const x = JSON.parse(new TextDecoder().decode(unb64(link[1].replace(/-/g, '+').replace(/_/g, '/')))); return okRows(x) ? { rows: x } : { bad: 'that link' }; } catch { return { bad: 'that link' }; }
  const rows = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim(); if (!line) continue;
    const m = line.match(/^(.*?)[\s,;:|–—-]*\b(\d{1,2})\/(\d{1,2})\/(\d{4})$/), name = (m ? m[1] : line).trim(), due = m ? `${m[4]}-${pad(m[3])}-${pad(m[2])}` : '';
    const d = new Date(due + 'T12:00');
    if (!name || name.length > 200 || due && (isNaN(d) || iso(d) !== due)) return { bad: `“${line.slice(0, 60)}”` };
    rows.push([kind, name, due]);
  }
  return rows.length > 50 ? { bad: 'more than 50 lines at once' } : { rows };
}
function pasteSheet(kind) {
  const form = h('form', { onsubmit: e => {
    e.preventDefault(); const { rows, bad } = readLines(kind, form.querySelector('textarea').value), err = form.querySelector('.err');
    if (bad) { err.textContent = `Couldn’t read ${bad}. Check it and try again.`; return; }
    if (!rows.length) { err.textContent = 'Paste at least one line.'; return; }
    waitMem = JSON.stringify(rows); pref('add', waitMem); offerLink();
  } }, h('label', { for: 'pl' }, 'One per line, with the date at the end'), h('textarea', { id: 'pl', rows: 6, placeholder: 'Renew registration, 30/09/2027', autocomplete: 'off' }),
  h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn' }, 'Check the list'));
  form.noValidate = true; sheet('Paste a list', form);
}
// Links can open in a separate browser window, so say plainly when it is safe to close it.
async function saveSheet(title, page) {
  const g = gen;
  sheet('Saving…', h('p', { class: 'muted' }, 'Keep this open for a moment.'));
  const ok = await settled();
  if (g !== gen || !$('#sheet').open) return;
  sheet(ok ? title : 'Not saved online yet', h('p', { role: 'status' }, ok ? 'Saved online.' + (matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '' : ' If this is a pop-up window, you can close it and go back to the app.') : 'Check your connection and keep this window open, or it won’t reach your other devices.'),
    ok ? h('button', { class: 'btn', onclick: () => { $('#sheet').close(); if (page) go('/' + page); } }, 'Done') : h('button', { class: 'btn', onclick: () => saveSheet(title, page) }, 'Try again'));
}
function offerLink() {
  if (!state || !waiting().length) return;
  const rows = toAdd(), n = rows.length;
  if (!n) { dropWaiting(); render(); return saveSheet('Already in your logbook'); }
  sheet(`Add ${n === 1 ? 'this item' : `these ${n} items`}?`, h('div', {}, rows.map(([k, name, due]) => h('div', { class: 'row' }, h('div', { class: 'main' }, h('b', {}, name), h('span', { class: 'sub' }, LISTS[k].title + ', ' + (due ? 'due ' + au(due) : 'no date set')))))),
    h('button', { class: 'btn', onclick: () => {
      const u = Date.now(), list = toAdd();
      list.forEach(([k, name, due], x) => { state.items[uid()] = { k, done: '', [LISTS[k].name]: name, due, u: u + x }; });
      dirty = true; setSync('saving'); push(); dropWaiting(); render();
      saveSheet(plural(list.length, 'item') + ' added', list[0]?.[0]);
    } }, 'Add ' + (n === 1 ? 'it' : 'all ' + n)), h('button', { class: 'btn quiet', onclick: () => { dropWaiting(); $('#sheet').close(); render(); } }, 'Don’t add'));
}

// ---------- Settings ----------
function settings() {
  const cur = pref('theme') || 'system';
  const sel = h('select', { id: 'lockm', onchange: e => { change('settings', { ...state.items.settings, lock: +e.target.value }); kset('session', { ...ses, lock: +e.target.value }).catch(() => {}); } }, [[1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [60, '1 hour'], [480, '8 hours']].map(([v, t]) => h('option', { value: v, selected: v === lockMins() }, t)));
  sheet('Settings', ...[h('label', {}, 'Colour theme'), h('div', { class: 'seg' }, ['system', 'light', 'dark'].map(t => h('button', { 'aria-pressed': String(t === cur), onclick: () => { pref('theme', t); applyTheme(); settings(); } }, t[0].toUpperCase() + t.slice(1)))),
    h('label', { for: 'lockm' }, 'Lock after no activity for'), sel,
    (bioOk || bio) && h('button', { class: 'btn quiet', onclick: async () => { if (!bio) return bioSheet(); await bioOff(); pref('bioNo', 1); toast('Turned off. Use your password.'); settings(); } }, (bio ? 'Turn off ' : 'Turn on ') + BIO),
    h('button', { class: 'btn quiet', onclick: exportCsv }, 'Export logbook as CSV'), h('p', { class: 'muted small' }, 'The exported file is not encrypted and contains URs. Keep it somewhere approved.'),
    h('button', { class: 'btn quiet', onclick: changePass }, 'Change password'), h('button', { class: 'btn', onclick: () => lock() }, 'Lock now')].filter(Boolean));
}
function exportCsv() {
  const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = all('log').sort((a, b) => a.date.localeCompare(b.date)).map(l => [state.items[l.type]?.name, ...LOG_FIELDS.map(f => f.type === 'date' ? au(l[f.key]) : l[f.key])]);
  const url = URL.createObjectURL(new Blob(['\ufeff' + [['Procedure', ...LOG_FIELDS.map(f => f.label)], ...rows].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
  h('a', { href: url, download: `logbook-${today()}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const PASS_HINT = 'At least 8 characters, with a letter and a number.';
function passProblem(a) {
  const need = [a.length < 8 && `${8 - a.length} more ${a.length === 7 ? 'character' : 'characters'}`, !/\p{L}/u.test(a) && 'a letter', !/\p{N}/u.test(a) && 'a number'].filter(Boolean);
  return need.length ? 'Still needs ' + need.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' : '';
}
const newPassFields = () => [h('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'lara', hidden: true }),
  h('label', { for: 'np1' }, 'New password'), h('input', { id: 'np1', type: 'password', autocomplete: 'new-password', required: true }),
  h('p', { class: 'muted small', id: 'npn', 'aria-live': 'polite' }, PASS_HINT),
  h('label', { for: 'np2' }, 'Repeat it'), h('input', { id: 'np2', type: 'password', autocomplete: 'new-password', required: true }),
  h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'nps', onchange: e => { for (const i of e.target.form.querySelectorAll('#np1, #np2')) i.type = e.target.checked ? 'text' : 'password'; } }), h('span', {}, 'Show password'))];
function passHint(e) {
  e.currentTarget.querySelector('.err').textContent = '';
  const f = e.currentTarget, a = f.querySelector('#np1').value, b = f.querySelector('#np2').value;
  f.querySelector('#npn').textContent = !a ? PASS_HINT : passProblem(a) || (b === a ? 'Good, and both match.' : 'Good. Now repeat it below.');
}
function newPassError(f) {
  const a = f.querySelector('#np1').value, b = f.querySelector('#np2').value;
  return passProblem(a) || (a !== b ? 'The two passwords don’t match.' : '');
}
function changePass() {
  const form = h('form', { onsubmit: async e => {
    e.preventDefault(); const err = form.querySelector('.err'), btn = form.querySelector('.btn');
    if ((err.textContent = newPassError(form))) return;
    btn.disabled = true; btn.textContent = 'Changing…';
    const stop = m => { err.textContent = m; btn.disabled = false; btn.textContent = 'Change password'; };
    const g = gen, n = await derive(form.querySelector('#np1').value, uid() + uid());
    if (busy) await busy;
    if (g !== gen) return;
    if (await pull() !== 'ok') return stop('You need to be online to change it.');
    const r = await api('PUT', { token: ses.token, body: { token: n.token, salt: n.salt, etag, data: await seal(n.key, state) } });
    if (g !== gen) return;
    if (r.status !== 200) return stop('That didn’t save. Try again.');
    ses = n; etag = r.etag; dirty = false; await kset('session', { ...n, lock: lockMins() }).catch(() => {}); await keepLocal();
    const had = !!bio; if (had) { await bioOff(); try { localStorage.removeItem('bioNo'); } catch { /* ignore */ } }
    $('#sheet').close(); toast(had ? 'Password changed. Turn biometrics on again.' : 'Password changed'); setSync('ok'); render();
  } }, newPassFields(), h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn' }, 'Change password'), h('p', { class: 'muted small' }, 'Other devices will need the new one.'));
  form.noValidate = true; form.addEventListener('input', passHint); sheet('Change password', form);
}

// ---------- Unlock and first-time setup ----------
async function gate(msg) {
  lastPage = null;
  const app = $('#app'), wrap = (title, text, form) => app.replaceChildren(h('div', { class: 'gate' }, h('img', { src: '/icon.png', alt: '' }), h('h1', {}, title), h('p', { class: 'muted' }, text), form));
  const info = await api('GET'), local = await kget('vault');
  if (state) return;
  const setup = location.hash.match(/^#setup=(.+)$/)?.[1];
  if (info.status === 200 && !info.exists) {
    if (!setup) return wrap('Not set up yet', 'Open the setup link once to choose a password.', '');
    const form = h('form', { class: 'panel', onsubmit: async e => {
      e.preventDefault(); const err = form.querySelector('.err'), btn = form.querySelector('.btn');
      if ((err.textContent = newPassError(form) || (form.querySelector('#okd').checked ? '' : 'Tick the box to continue.'))) return;
      btn.disabled = true; btn.textContent = 'Setting up…';
      const s = await derive(form.querySelector('#np1').value, uid() + uid()), st = freshState();
      const data = await seal(s.key, st), r = await api('PUT', { setup, body: { token: s.token, salt: s.salt, data } });
      if (r.status === 200) { history.replaceState(null, '', '/'); await kdel('vault'); await open(s, { data, etag: r.etag }); return; }
      err.textContent = r.status === 401 ? 'That setup link isn’t valid.' : 'That didn’t work. Check your connection and try again.'; btn.disabled = false; btn.textContent = 'Create my logbook';
    } }, newPassFields(), h('p', { class: 'note' }, 'Save it in your password manager. It encrypts everything, so nobody can recover your logbook if you lose it.'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'okd' }), h('span', {}, 'My health service allows me to record patient URs in this app.')),
    h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn' }, 'Create my logbook'));
    form.noValidate = true; form.addEventListener('input', passHint); return wrap('Set up your logbook', 'Choose the password you’ll use to unlock it.', form);
  }
  if (setup) history.replaceState(null, '', '/');
  const salt = info.salt || local?.salt;
  if (!salt) return wrap('Can’t connect', 'Check your connection, then try again.', h('button', { class: 'btn', onclick: () => gate() }, 'Try again'));
  if (bio && bio.salt !== salt) await bioOff(); // password was changed on another device
  const bioBtn = bio && h('button', { type: 'button', class: 'btn bio', onclick: async () => {
    const err = form.querySelector('.err'); err.textContent = ''; bioBtn.disabled = true;
    try {
      const s = await bioOpen(), r = await api('GET', { token: s.token });
      if ((r.status === 200 || r.status === 0 || r.status >= 500) && await open(s, r.status === 200 ? r : null)) return;
      err.textContent = 'That didn’t work. Use your password.';
    } catch (x) { err.textContent = bioErr(x); }
    bioBtn.disabled = false;
  } }, 'Unlock with ' + BIO);
  const form = h('form', { class: 'panel', onsubmit: async e => {
    e.preventDefault(); const err = form.querySelector('.err'), btn = form.querySelector('.btn.pw'), pw = form.querySelector('#pw');
    if (!pw.value) { err.textContent = 'Enter your password.'; return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'Unlocking…';
    const s = await derive(pw.value, salt), r = await api('GET', { token: s.token });
    if ((r.status === 200 || r.status === 0 || r.status >= 500) && await open(s, r.status === 200 ? r : null).catch(() => false)) return;
    err.textContent = r.status === 429 ? 'Too many tries. Wait 10 minutes.' : r.status === 401 || local ? 'That password isn’t right.' : 'Can’t connect. Try again.';
    btn.disabled = false; btn.textContent = 'Unlock'; pw.select();
  } }, h('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'lara', hidden: true }), h('label', { for: 'pw' }, 'Password'), h('input', { id: 'pw', type: 'password', autocomplete: 'current-password' }), h('p', { class: 'err', role: 'alert' }), h('button', { class: 'btn pw' + (bio ? ' quiet' : '') }, 'Unlock'));
  if (bioBtn) form.prepend(bioBtn);
  wrap('Lara’s Logbook', msg || (waiting().length ? `Unlock to add ${plural(waiting().length, 'item')} to your logbook.` : bio ? 'Unlock to continue.' : 'Enter your password to unlock.'), form);
}
(async () => {
  takeLink();
  await bioInit();
  const s = await kget('session'), last = +pref('seen') || 0;
  if (s?.key && Date.now() - last < s.lock * 60000) {
    const { lock: _, ...k } = s;
    if (await open(k, null).catch(() => false)) { setSync('saving'); return refresh(); }
  }
  await kdel('session'); gate();
})();
