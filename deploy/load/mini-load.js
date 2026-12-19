// One small load run against the production-style stack (see the README benchmark section).
// Run it on the server, inside the Compose network, so the home network does not distort it:
//   docker run --rm --network wallet-prod_default -v "$PWD/deploy/load/mini-load.js:/s.js:ro" \
//     grafana/k6:latest run /s.js
// It creates 12 throwaway users (k6-<timestamp>-N@example.com) that stay in the database.
import http from 'k6/http';
import { sleep } from 'k6';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';

const BASE = __ENV.BASE || 'http://app:8080';
const USERS = 12;
const RUN = Date.now();                       // makes the emails unique per run
const denied = new Counter('rate_limited_429');
const bad = new Counter('unexpected_errors'); // anything except 2xx and 429

export const options = {
  setupTimeout: '5m',
  scenarios: {
    load: {
      executor: 'ramping-vus', startVUs: 0,
      stages: [
        { duration: '30s', target: USERS },   // ramp up
        { duration: '4m',  target: USERS },   // steady
        { duration: '30s', target: 0 },       // ramp down
      ],
    },
  },
  thresholds: {
    // abort the whole run once 50 requests got an unexpected answer (not 2xx, not 429)
    unexpected_errors: [{ threshold: 'count<50', abortOnFail: true, delayAbortEval: '20s' }],
    http_req_duration: ['p(95)<1000'],
  },
};

const json = { headers: { 'Content-Type': 'application/json' } };

// auth limit is 10 burst + 10/min per address, so setup waits on 429 (Retry-After)
function authCall(path, body) {
  for (let i = 0; i < 20; i++) {
    const r = http.post(`${BASE}${path}`, JSON.stringify(body), json);
    if (r.status !== 429) return r;
    sleep(Number(r.headers['Retry-After'] || 6) + 0.5);
  }
  throw new Error('auth still rate limited: ' + path);
}

export function setup() {
  const users = [];
  for (let i = 0; i < USERS; i++) {
    const email = `k6-${RUN}-${i}@example.com`;
    const cred = { email, password: 'password123' };
    if (authCall('/auth/register', cred).status !== 201) throw new Error('register failed');
    users.push(cred);
  }
  for (const u of users) {
    const login = authCall('/auth/login', u);
    if (login.status !== 200) throw new Error('login failed');
    u.token = login.json('accessToken');
    const h = { headers: { Authorization: `Bearer ${u.token}`, 'Content-Type': 'application/json' } };
    const acc = http.post(`${BASE}/accounts`, JSON.stringify({ currency: 'SGD' }), h);
    if (acc.status !== 201) throw new Error('account failed');
    u.accountId = acc.json('id');
  }
  return users;
}

function track(r) {
  if (r.status === 429) denied.add(1);
  else if (r.status < 200 || r.status > 299) bad.add(1);
  return r;
}

export default function (users) {
  const me = users[(exec.vu.idInTest - 1) % USERS];
  const other = users[Math.floor(Math.random() * USERS)];
  const h = (key) => ({ headers: {
    Authorization: `Bearer ${me.token}`, 'Content-Type': 'application/json',
    ...(key ? { 'Idempotency-Key': key } : {}) } });
  const k = `${RUN}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}`;

  track(http.post(`${BASE}/accounts/${me.accountId}/deposits`,
    JSON.stringify({ amount: 5000 }), h(`d-${k}`)));

  if (other.accountId !== me.accountId) {
    track(http.post(`${BASE}/transfers`,
      JSON.stringify({ fromAccountId: me.accountId, toAccountId: other.accountId, amount: 100 }), h(`t-${k}`)));
  }

  track(http.get(`${BASE}/accounts/${me.accountId}`, h(null)));
  sleep(0.5);
}
