// Shared helpers for the site tests. No dependencies: run with `npm test`.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8');

/** Field names each hidden Netlify form declares. Netlify drops anything else. */
export function declaredForms() {
  const forms = {};
  for (const match of read('public/_netlify-forms.html').matchAll(/<form name="([^"]+)"[^>]*>(.*?)<\/form>/gs)) {
    forms[match[1]] = [...match[2].matchAll(/\sname="([^"]+)"/g)].map(found => found[1]);
  }
  return forms;
}

function storage() {
  const data = new Map();
  return {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); },
  };
}

/**
 * Loads leads.js in a stand-in browser page. The default fetch records form
 * posts in sent. A caller can supply a page, request-flow.js and its own fetch fake.
 */
export function loadLeads({ pathname = '/quote/form/', requestFlow = false, fetcher, document: page = {} } = {}) {
  const sent = [];
  const window = {
    location: { pathname, search: '', href: 'https://ghareebfence.com' + pathname, hostname: 'ghareebfence.com', origin: 'https://ghareebfence.com' },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
    sessionStorage: storage(), localStorage: storage(),
    navigator: { onLine: true, userAgent: 'node-test' },
    crypto: globalThis.crypto,
    fetch: fetcher ?? (async (url, options = {}) => {
      if (url === '/.netlify/functions/ballpark-price') {
        const {receipt} = JSON.parse(options.body);
        return sent.map(s => s.fields).some(fields => 'web_' + fields.submission_id === receipt)
          ? Response.json({received:receipt}) : Response.json({waiting:receipt}, {status:409});
      }
      sent.push({ url: String(url), fields: Object.fromEntries(new URLSearchParams(String(options.body || ''))) });
      return new Response('', { status: 200 });
    }),
  };
  const document = {
    readyState: 'complete', referrer: '', title: 'Test page', cookie: '',
    addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
    ...page,
  };
  const context = vm.createContext({
    window, document, console, URL, URLSearchParams, FormData, Blob, File, Response, TextEncoder, AbortSignal, atob, btoa,
    // Keep awaited receipt checks alive. Only long background timers
    // (the two-hour contact expiry) should outlive the test process.
    setTimeout(callback, delay, ...args) {
      const timer = setTimeout(callback, delay, ...args);
      return delay >= 60000 ? timer.unref() : timer;
    }, clearTimeout,
    location: window.location, navigator: window.navigator, sessionStorage: window.sessionStorage, localStorage: window.localStorage,
    crypto: globalThis.crypto, fetch: window.fetch, CustomEvent: class { constructor(type, init) { this.type = type; Object.assign(this, init); } },
  });
  if (requestFlow) vm.runInContext(read('public/assets/js/request-flow.js'), context, { filename: 'request-flow.js' });
  vm.runInContext(read('public/assets/js/leads.js'), context, { filename: 'leads.js' });
  return { leads: window.GFSLeads, sent, window };
}

// ---- stand-in for Google (token, settings/global, websiteLeads) -------------
import crypto from 'node:crypto';
/** Environment for the price function with a throwaway key; no real account. */
export function priceFunctionEnv(extra = {}) {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  return {
    GFS_FIREBASE_PROJECT_ID: 'test-project',
    GFS_PRICING_SERVICE_ACCOUNT: Buffer.from(JSON.stringify({ client_email: 'test@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) })).toString('base64'),
    ...extra,
  };
}
export function fakeGoogle({ pricing, receipts = [], factors = { remWood: 5, remChain: 3, remOther: 6 }, createdAtMs = Date.now(), commitStatus = 200, leadDelay = 0, leadDoc = null, commitFor = null, onCommit = null }) {
  const calls = [], counts = new Map(), commits = [];
  let leadChecks = 0;
  const fetcher = async (url, options = {}) => {
    calls.push(url);
    if (url.includes('oauth2')) return new Response(JSON.stringify({ access_token: 'token', expires_in: 3600 }));
    if ((options.headers || {}).Authorization !== 'Bearer token') return new Response('', { status: 403 });
    if (url.endsWith('settings/global')) {
      return new Response(JSON.stringify({ fields: { pricing: { stringValue: pricing }, remWood: { integerValue: String(factors.remWood) }, remChain: { doubleValue: factors.remChain }, remOther: { stringValue: String(factors.remOther) } } }));
    }
    if (url.endsWith('documents:commit')) {
      const body = JSON.parse(options.body);
      commits.push(body);
      const forced = commitFor ? commitFor(body, commits.length) : commitStatus;
      if (forced !== 200) return new Response('{}', { status: forced });
      if (onCommit) await onCommit(body);
      return new Response(JSON.stringify({ writeResults: body.writes.map(w => {
        const id = w.update.name.split('/').pop();
        counts.set(id, (counts.get(id) || 0) + Number(w.updateTransforms[0].increment.integerValue));
        return { transformResults: [{ integerValue: String(counts.get(id)) }] };
      }) }));
    }
    const lead = decodeURIComponent(url.split('websiteLeads/')[1] || '');
    // leadDelay: the lead document does not exist yet for the first few checks (the intake function is slow).
    if (receipts.includes(lead) && ++leadChecks <= leadDelay) return new Response('{}', { status: 404 });
    if (leadDoc && receipts.includes(lead)) { const doc = leadDoc(lead); if (doc) return new Response(JSON.stringify(doc)); }
    return receipts.includes(lead) ? new Response(JSON.stringify({ fields: { createdAtMs: { doubleValue: createdAtMs } } })) : new Response('{}', { status: 404 });
  };
  return { calls, fetcher, counts, commits };
}
// Plain values as Firestore's REST answer writes them.
export function asFirestore(value) {
  if (Array.isArray(value)) return { arrayValue: { values: value.map(asFirestore) } };
  if (value && typeof value === 'object') return { mapValue: { fields: firestoreMap(value) } };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return { integerValue: String(value) };
  return { stringValue: String(value) };
}
export const firestoreMap = map => Object.fromEntries(Object.entries(map).map(([key, value]) => [key, asFirestore(value)]));
// The two records the open visit times are read from. settings: undefined = no document. Every request is kept in calls.
export function fakeSchedule({ settings, bookings = [], hoursStatus = 200, searchStatus = 200 } = {}) {
  const calls = [];
  const world = { settings, bookings, hoursStatus, searchStatus, calls };
  world.fetcher = async (url, options = {}) => {
    calls.push({ url, method: options.method || 'GET', body: options.body });
    if (url.includes('oauth2')) return Response.json({ access_token: 'token', expires_in: 3600 });
    if (options.headers?.Authorization !== 'Bearer token') return new Response('{}', { status: 403 });
    if (url.includes('/settings/bookingAvailability?')) {
      if (world.hoursStatus !== 200) return new Response('{}', { status: world.hoursStatus });
      return world.settings ? Response.json({ fields: firestoreMap(world.settings) }) : new Response('{}', { status: 404 });
    }
    if (url.endsWith('/documents:runQuery')) {
      if (world.searchStatus !== 200) return new Response('{}', { status: world.searchStatus });
      const { select, where } = JSON.parse(options.body).structuredQuery;
      const wanted = select.fields.map(f => f.fieldPath), from = where.fieldFilter.value.stringValue;
      const rows = world.bookings.filter(b => b.date >= from).map(b => ({ document: { fields: firestoreMap(Object.fromEntries(Object.entries(b).filter(([key]) => wanted.includes(key)))) } }));
      return Response.json(rows.length ? rows : [{ readTime: '2027-01-01T00:00:00Z' }]);
    }
    throw Error('Unexpected request ' + url);
  };
  return world;
}
