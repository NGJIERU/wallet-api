'use strict';
// Wallet API playground. Plain JavaScript, no libraries. The token lives in this variable only.
// Everything is shown with textContent, never as HTML.
let token = null;
let email = null;
let lastMoney = null;      // { method, path, body, key } for "repeat the last money request"
let nextCursor = null;

const $ = (id) => document.getElementById(id);
const SHOWN_HEADERS = ['x-ratelimit-remaining', 'retry-after', 'x-request-id', 'www-authenticate'];

function newKey() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return 'pg-' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function addEntry(cls, title, meta, body) {
  const div = document.createElement('div');
  div.className = 'entry ' + cls;
  const t = document.createElement('div');
  t.className = 'req';
  t.textContent = title;
  div.appendChild(t);
  if (meta) {
    const m = document.createElement('div');
    m.className = 'meta';
    m.textContent = meta;
    div.appendChild(m);
  }
  if (body) {
    const p = document.createElement('pre');
    p.textContent = body;
    div.appendChild(p);
  }
  const log = $('log');
  log.insertBefore(div, log.firstChild);
}

function pretty(text) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch (e) { return text; }
}

function statusClass(s) {
  if (s >= 200 && s < 300) return 'ok';
  if (s === 429 || s === 409) return 'warn';
  return 'bad';
}

// Sends one request and returns { status, headers, text, ms }. Network errors become status 0.
async function call(method, path, body, opts = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const useToken = opts.token === undefined ? token : opts.token;
  if (useToken) headers.Authorization = 'Bearer ' + useToken;
  if (opts.key) headers['Idempotency-Key'] = opts.key;
  const started = performance.now();
  try {
    const res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text, ms: Math.round(performance.now() - started), method, path, key: opts.key, auth: !!useToken };
  } catch (e) {
    return { status: 0, headers: new Headers(), text: String(e), ms: Math.round(performance.now() - started), method, path, key: opts.key, auth: !!useToken };
  }
}

function show(r, note) {
  const sent = [];
  if (r.key) sent.push('Idempotency-Key: ' + r.key);
  sent.push(r.auth ? 'Authorization: Bearer ***' : 'no Authorization header');
  const got = [];
  for (const h of SHOWN_HEADERS) {
    const v = r.headers.get(h);
    if (v) got.push(h + ': ' + v);
  }
  const meta = 'sent: ' + sent.join(' | ') + '\nanswer: ' + r.status + ' in ' + r.ms + ' ms' + (got.length ? '\n' + got.join('\n') : '');
  addEntry(statusClass(r.status), (note ? note + '  ' : '') + r.method + ' ' + r.path + '  ->  ' + r.status, meta, pretty(r.text));
}

function setWho() {
  $('who').textContent = token ? 'Signed in as ' + email + ' (token lasts 15 minutes)' : 'Not signed in';
}

function needLogin() {
  if (token) return false;
  addEntry('warn', 'Sign in first', 'Click "Register a new demo user and sign in".', '');
  return true;
}

function accountId() {
  return $('account').value;
}

async function refreshAccounts() {
  if (needLogin()) return;
  const r = await call('GET', '/accounts');
  show(r);
  const sel = $('account');
  sel.textContent = '';
  if (r.status === 200) {
    for (const a of JSON.parse(r.text)) {
      const o = document.createElement('option');
      o.value = String(a.id);
      o.textContent = '#' + a.id + ' ' + a.currency + ' balance ' + a.balance;
      sel.appendChild(o);
    }
  }
}

async function register() {
  email = 'demo' + Math.floor(Math.random() * 1e9) + '@example.com';
  const cred = { email, password: 'password123' };
  show(await call('POST', '/auth/register', cred, { token: null }));
  const r = await call('POST', '/auth/login', cred, { token: null });
  show(r);
  if (r.status === 200) {
    token = JSON.parse(r.text).accessToken;
    setWho();
  } else {
    email = null;
  }
}

async function openAccount() {
  if (needLogin()) return;
  show(await call('POST', '/accounts', { currency: 'SGD' }));
  await refreshAccounts();
}

function amount() {
  return parseInt($('amount').value, 10);
}

function keyToUse() {
  return $('key').value.trim() || newKey();
}

async function money(method, path, body) {
  if (needLogin()) return;
  const key = keyToUse();
  lastMoney = { method, path, body, key };
  show(await call(method, path, body, { key }));
  await refreshAccountsQuiet();
}

async function refreshAccountsQuiet() {
  const r = await call('GET', '/accounts');
  if (r.status !== 200) return;
  const keep = accountId();
  const sel = $('account');
  sel.textContent = '';
  for (const a of JSON.parse(r.text)) {
    const o = document.createElement('option');
    o.value = String(a.id);
    o.textContent = '#' + a.id + ' ' + a.currency + ' balance ' + a.balance;
    sel.appendChild(o);
  }
  if (keep) sel.value = keep;
}

function summary(title, results) {
  const counts = {};
  for (const r of results) counts[r.status] = (counts[r.status] || 0) + 1;
  const line = Object.keys(counts).sort().map((s) => s + ' x ' + counts[s]).join(', ');
  const ids = new Set();
  for (const r of results) {
    try { const id = JSON.parse(r.text).id; if (id && r.status === 201) ids.add(id); } catch (e) { /* not JSON */ }
  }
  const first429 = results.find((r) => r.status === 429);
  let body = 'answers: ' + line + '\ndistinct transaction ids among the 201 answers: ' + ids.size;
  if (first429) body += '\nfirst 429: ' + pretty(first429.text) + '\nRetry-After: ' + first429.headers.get('retry-after');
  addEntry(counts[429] ? 'warn' : 'ok', title, '', body);
}

async function sameKeyParallel() {
  if (needLogin()) return;
  if (!accountId()) { addEntry('warn', 'Open an account first', '', ''); return; }
  const key = newKey();
  const path = '/accounts/' + accountId() + '/deposits';
  const body = { amount: amount() };
  lastMoney = { method: 'POST', path, body, key };
  const results = await Promise.all(Array.from({ length: 10 }, () => call('POST', path, body, { key })));
  summary('10 identical deposits at once, key ' + key + ' (money should move once)', results);
  await refreshAccountsQuiet();
}

async function burst() {
  if (needLogin()) return;
  if (!accountId()) { addEntry('warn', 'Open an account first', '', ''); return; }
  const path = '/accounts/' + accountId() + '/deposits';
  const results = await Promise.all(Array.from({ length: 25 }, () => call('POST', path, { amount: 100 }, { key: newKey() })));
  summary('25 deposits with new keys at once (money bucket: 20, then 5 per second)', results);
  await refreshAccountsQuiet();
}

async function history(cursor) {
  if (needLogin()) return;
  if (!accountId()) { addEntry('warn', 'Open an account first', '', ''); return; }
  let path = '/accounts/' + accountId() + '/transactions?limit=5';
  if (cursor) path += '&cursor=' + encodeURIComponent(cursor);
  const r = await call('GET', path);
  show(r);
  nextCursor = r.status === 200 ? JSON.parse(r.text).nextCursor : null;
}

function wire() {
  $('btn-register').onclick = register;
  $('btn-open').onclick = openAccount;
  $('btn-refresh').onclick = refreshAccounts;
  $('btn-deposit').onclick = () => accountId() ? money('POST', '/accounts/' + accountId() + '/deposits', { amount: amount() }) : needLogin() || addEntry('warn', 'Open an account first', '', '');
  $('btn-withdraw').onclick = () => accountId() ? money('POST', '/accounts/' + accountId() + '/withdrawals', { amount: amount() }) : needLogin() || addEntry('warn', 'Open an account first', '', '');
  $('btn-transfer').onclick = () => accountId() ? money('POST', '/transfers', { fromAccountId: Number(accountId()), toAccountId: Number($('to').value), amount: amount() }) : needLogin() || addEntry('warn', 'Open an account first', '', '');
  $('btn-repeat').onclick = async () => {
    if (needLogin()) return;
    if (!lastMoney) { addEntry('warn', 'No money request to repeat yet', '', ''); return; }
    show(await call(lastMoney.method, lastMoney.path, lastMoney.body, { key: lastMoney.key }), 'REPEAT');
    await refreshAccountsQuiet();
  };
  $('btn-parallel').onclick = sameKeyParallel;
  $('btn-burst').onclick = burst;
  $('btn-history').onclick = () => history(null);
  $('btn-older').onclick = () => nextCursor ? history(nextCursor) : addEntry('warn', 'No older page', 'Load the newest 5 first, or this is the last page.', '');
  $('btn-notoken').onclick = async () => show(await call('GET', '/accounts', undefined, { token: null }));
  $('btn-badtoken').onclick = async () => show(await call('GET', '/accounts', undefined, { token: 'not.a.token' }));
  $('btn-badlogin').onclick = async () => show(await call('POST', '/auth/login', { email: 'nobody@example.com', password: 'wrong-password' }, { token: null }));
  $('btn-clear').onclick = () => { $('log').textContent = ''; };
}

wire();
