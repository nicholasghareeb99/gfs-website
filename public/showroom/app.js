import {saveViewerFiles} from './viewer-files.mjs';
// GFS Showroom — app shell: data, modes, dock, offline, live catalog.
import { $, $$, toast, vt, canVT, modal, esc, asset, pageImg, icons } from './ui.mjs';
import { openHelp, helpOnce } from './help.mjs';

const VERSION = 'showroom-1.7 (2026-11-27)';
// Start downloading the brochure page that will open, while the rest of the app is still loading.
try { const h = location.hash.match(/^#brochure-(\d+)/), other = /^#(styles|ar|permits|lab)/.test(location.hash); if (!other) new Image().src = pageImg(Math.max(1, +(h?.[1] || localStorage.getItem('gfs-showroom-page') || 1))); } catch {}
import {useStyleDisplayNames} from './style-labels.mjs';
const PUBLIC_CATALOG = 'https://firestore.googleapis.com/v1/projects/ghareeb-fencing/databases/(default)/documents/settings/public?mask.fieldPaths=styleNames&mask.fieldPaths=styleDisplayNames&mask.fieldPaths=styleSpecs&mask.fieldPaths=stylePhotos&mask.fieldPaths=styleCodes&mask.fieldPaths=publishedAt';
import { bookLayout, landingMode, layoutWatcher } from './book-layout.mjs';

const segments = matchMedia('(horizontal-viewport-segments: 2)');
const touchOnly = matchMedia('(pointer: coarse) and (hover: none)');
function horizontalPanes() {
  const panes = window.viewport?.segments || window.visualViewport?.segments || window.getWindowSegments?.();
  if (panes?.length !== 2) return null;
  const [a, b] = panes;
  const x = a.left ?? a.x, y = b.left ?? b.x;
  return x < y ? [a, b] : y < x ? [b, a] : null;
}
function isBook() {
  return bookLayout(innerWidth, innerHeight, segments.matches || !!horizontalPanes(), touchOnly.matches);
}
// Safari can expose segment rectangles without supporting indexed CSS env().
// Clearing inline values restores the CSS segment values or the 50vw default.
function syncFold() {
  const { style, classList } = document.body;
  const panes = classList.contains('open-book') && horizontalPanes();
  if (panes) {
    const [a, b] = panes;
    const left = a.right ?? (a.left ?? a.x) + a.width;
    const right = b.left ?? b.x;
    if (left > 0 && left <= right && right < innerWidth) {
      style.setProperty('--fold-left', left + 'px');
      style.setProperty('--fold-right', right + 'px');
      return;
    }
  }
  style.removeProperty('--fold-left');
  style.removeProperty('--fold-right');
}
let bookTool = false;
function applyLayout(mode) {
  const splitTool = bookTool && isBook();
  document.body.classList.toggle('book-tool', splitTool);
  document.body.classList.toggle('open-book', mode === 'book' || splitTool);
  syncFold();
}
const modes = {};
const loaders = {
  book: async () => {
    await loadMode('ar');
    return import('./book.mjs');
  },
  brochure: () => import('./brochure.mjs'),
  styles: () => import('./styles.mjs'),
  ar: () => import('./ar.mjs'),
  permits: () => import('./permits.mjs'),
  lab: () => import('./lab.mjs')
};
const app = { data: null, mode: null, live: { names: null, specs: null, from: 'built-in' }, version: VERSION };
window.GFSShowroom = app;

const bar = $('#splashBar');
const setBar = p => { if (bar) bar.style.width = Math.round(p * 100) + '%'; };

async function loadData() {
  setBar(.15);
  let res = await fetch('data.json', { cache: 'no-cache' }).catch(() => null);
  if (!res?.ok) res = (await globalThis.caches?.match('data.json').catch(() => null)) || res; // bad signal: use the saved copy
  if (!res || !res.ok) throw Error('Showroom data could not load.');
  const data = await res.json();
  data.styleById = Object.fromEntries(data.styles.map(s => [s.id, s]));
  data.familyById = Object.fromEntries(data.families.map(f => [f.id, f]));
  data.page = n => data.pages[n - 1];
  app.data = data; setBar(.45);
}

// Same published visual catalog the website and Executive App use (names and
// 3D specs only — the public document never carries prices).
async function loadLiveCatalog() {
  try {
    const cached = JSON.parse(localStorage.getItem('gfs-showroom-catalog') || 'null');
    if (cached?.names?.length) {
      useStyleDisplayNames(cached.names,cached.styleDisplayNames);
      app.live = { ...cached, from: 'saved copy' };
    }
  } catch {}
  try {
    const { decodePublicCatalog } = await import('/assets/js/studio-public-catalog.mjs');
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(PUBLIC_CATALOG, { signal: ctl.signal }); clearTimeout(timer);
    if (!res.ok) throw Error('HTTP ' + res.status);
    const raw = await res.json();
    const doc = decodePublicCatalog(raw);
    const names = doc.styleNames || doc.names || [], specs = doc.styleSpecs || doc.specs || null;
    if (names.length) {
      const photos = readPhotos(raw), codes = readCodes(raw);
      const {styleDisplayNames} = doc;
      useStyleDisplayNames(names,styleDisplayNames);
      app.live = { names, specs, photos, codes, styleDisplayNames, from: 'live', at: new Date().toISOString() };
      try { localStorage.setItem('gfs-showroom-catalog', JSON.stringify({ names, specs, photos, codes, styleDisplayNames, at: app.live.at })); } catch {}
      dispatchEvent(new CustomEvent('showroom:catalog'));
    }
  } catch (e) { console.info('[Showroom] live catalog not loaded:', e.message); }
}

// Style photos come only from the Executive App (settings/public.stylePhotos,
// Firebase Storage stylePhotos/ objects). A style with none shows "No photo available".
const STORAGE = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o\/stylePhotos%2F/;
function readPhotos(raw) {
  const out = {}, f = raw?.fields?.stylePhotos?.mapValue?.fields || {};
  for (const [name, v] of Object.entries(f)) {
    const urls = (v?.arrayValue?.values || []).map(x => x?.mapValue?.fields?.url?.stringValue || x?.stringValue).filter(u => typeof u === 'string' && STORAGE.test(u));
    if (urls.length) out[name] = urls.slice(0, 20);
  }
  return out;
}
function readCodes(raw) {
  const out = {}, f = raw?.fields?.styleCodes?.mapValue?.fields || {};
  for (const [name, v] of Object.entries(f)) { const c = v?.stringValue || v?.mapValue?.fields?.code?.stringValue; if (typeof c === 'string' && /^[A-Z0-9-]{3,24}$/.test(c)) out[name] = c; }
  return out;
}
// Executive App photos for a set of style names, first photo of each name first.
app.photosFor = names => {
  const P = app.live.photos || {}, lists = names.map(n => P[n] || []), out = [];
  for (let i = 0; lists.some(l => l[i]); i++) for (const l of lists) if (l[i] && !out.includes(l[i])) out.push(l[i]);
  return out;
};

// Keep cards and page controls clear of the bottom bar, whatever size Safari makes it.
function dockClear() {
  const r = $('.dock').getBoundingClientRect(), side = r.height > r.width;
  document.documentElement.style.setProperty('--dock-clear', side ? 'calc(var(--sab) + 18px)' : Math.ceil(innerHeight - r.top + 10) + 'px');
}
function moveGlow(btn) {
  dockClear();
  const glow = $('.dock .glow'), dock = $('.dock');
  const r = btn.getBoundingClientRect(), d = dock.getBoundingClientRect();
  glow.style.transform = `translate(${r.left - d.left - 6}px,${r.top - d.top - 6}px)`;
}

// ── Back to where a link came from ──────────────────────────────
let back = null;
function setBack(b) {
  back = b; const el = $('#backPill'); if (!el) return;
  if (b) { $('.l', el).textContent = b.label; $('.s', el).textContent = b.short || b.label; el.setAttribute('aria-label', 'Back to ' + b.label); }
  el.classList.toggle('on', !!b); document.body.classList.toggle('has-back', !!b);
}
// ── New version while the app is open ───────────────────────────
// A tab left open across an update runs the old code, and a screen loaded later would be the
// new code, which doesn't fit ("That screen didn't load"). When we notice an update, the next
// tap reloads into the screen that was tapped instead.
const MY_V = (document.querySelector('script[src*="app.js"]')?.getAttribute('src') || '').match(/v=(\w+)/)?.[1] || '';
let stale = false, lastCheck = 0;
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { stale = true; });
async function checkVersion() {
  if (stale || !MY_V || Date.now() - lastCheck < 120000 || !navigator.onLine) return; lastCheck = Date.now();
  try { const t = await (await fetch('index.html', { cache: 'no-store' })).text(); const v = t.match(/app\.js\?v=(\w+)/)?.[1]; if (v && v !== MY_V) stale = true; } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
setInterval(checkVersion, 600000);
function reloadInto(hash) {
  try { const k = 'gfs-showroom-reloaded', t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 30000) return false; sessionStorage.setItem(k, String(Date.now())); } catch { return false; }
  history.replaceState(null, '', hash); location.reload(); return true;
}
const loading = {}; let goSeq = 0, lastError = '';
addEventListener('error', e => { lastError = String(e.message || ''); });
addEventListener('unhandledrejection', e => { lastError = String(e.reason?.message || e.reason || ''); });
function loadMode(mode) {
  return loading[mode] ||= (async () => {
    const mod = await loaders[mode]();
    await mod.init(app, $('#v-' + (mode === 'book' ? 'ar' : mode)));
    modes[mode] = mod;
  })().catch(error => { delete loading[mode]; throw error; });
}
app.go = async function go(mode, opts = {}) {
  if (!loaders[mode]) mode = 'brochure';
  if (mode === 'styles' || mode === 'book') mode = isBook() ? 'book' : 'styles';
  const route = mode === 'book' ? 'styles' : mode;
  const view = mode === 'book' ? 'ar' : mode;
  const target = '#' + route + (opts.page ? '-' + opts.page : opts.tool ? '-' + opts.tool : '');
  if (stale && app.mode && opts.via !== 'pop' && reloadInto(target)) return;
  const seq = ++goSeq;
  if (!modes[mode]) {
    // one load per mode, even if it's tapped twice while the first load is still running
    loadMode(mode);
    const slow = setTimeout(() => toast(mode === 'ar' ? 'Loading 3D…' : 'Loading…', 2200), 1500);
    try { await Promise.race([loading[mode], new Promise((_, no) => setTimeout(() => no(Error('timed out')), 20000))]); }
    catch (e) {
      clearTimeout(slow); delete loading[mode]; console.error(e); lastError = String(e?.message || e);
      // Most often an update landed while this tab was open: reload once, straight into this screen.
      // (old and new code mixed: Chrome says "does not provide an export", Safari "Importing binding name … is not found")
      if (navigator.onLine && (e instanceof SyntaxError || /export named|binding name|is not found|does not provide/i.test(lastError)) && reloadInto('#' + route + (opts.tool ? '-' + opts.tool : opts.page ? '-' + opts.page : ''))) return; toast((navigator.onLine ? 'That screen didn\'t load. Tap it again.' : 'That screen needs a connection the first time.') + (lastError ? ` (${lastError.slice(0, 80)})` : ''), 4000); return; }
    clearTimeout(slow);
  }
  if (seq !== goSeq) return; // a later tap won while this screen was loading
  const prev = app.mode;
  // Sheets and full-screen panels belong to the screen they were opened on.
  if (prev !== mode) for (const o of $$('.picker,.recap,.cmp,.rv,.bp,.modal')) { o.classList.remove('on'); o.classList.add('out'); o.style.pointerEvents = 'none'; setTimeout(() => o.remove(), 400); }
  const swap = () => {
    if (seq !== goSeq) return; // a newer tap already decided where we're going
    const was = app.mode;
    if (was !== mode) bookTool = was === 'book' && (mode === 'lab' || mode === 'permits');
    applyLayout(mode);
    for (const v of $$('.view')) v.classList.toggle('on', v.id === 'v-' + view);
    document.body.classList.remove('chrome-hidden');
    app.mode = mode;
    for (const b of $$('.dock button')) b.setAttribute('aria-current', b.dataset.mode === route ? 'page' : 'false');
    moveGlow($(`.dock button[data-mode="${route}"]`));
    // A link from inside one screen to another leaves a way back; the dock and Back clear it.
    if (was && was !== mode) {
      const here = modes[was]?.where?.();
      if (opts.via === 'dock' || opts.via === 'back' || opts.via === 'pop') setBack(null);
      else if (here) setBack({ mode: was, opts: here.opts || {}, label: here.label, short: here.short });
      try { modes[was]?.hide?.(); } catch (e) { console.error(e); }
    }
    try { modes[mode].show?.(opts); } catch (e) { console.error(e); lastError = String(e?.message || e); toast('Something on this screen didn\'t load (' + lastError.slice(0, 80) + ')', 4000); }
    { const h = modes[mode].help?.(); if (!h || h.key === mode) helpOnce(mode); } // first visit to this screen on this device (Lab tools have their own how-to)
  };
  // A sideways transition would slide the panels across the hinge.
  if (prev && prev !== mode && prev !== 'book' && mode !== 'book') {
    const order = Object.keys(loaders), dir = order.indexOf(mode) > order.indexOf(prev) ? 'next' : 'prev';
    document.documentElement.dataset.vt = dir;
    if (canVT) await vt(swap);
    else { swap(); const v = $('#v-' + view); v.classList.remove('view-enter'); void v.offsetWidth; v.classList.add('view-enter'); }
  } else swap();
  if (seq !== goSeq) return;
  const hash = '#' + route + (opts.page ? '-' + opts.page : opts.tool ? '-' + opts.tool : '');
  // New screen = new history entry, so Safari's back swipe returns to the last screen.
  if (prev && prev !== mode && opts.via !== 'pop') history.pushState(null, '', hash);
  else if (location.hash !== hash && opts.via !== 'pop') history.replaceState(null, '', hash);
  try { localStorage.setItem('gfs-showroom-mode', route); } catch {}
};

const hashOpts = m => !m[2] ? {} : /^\d+$/.test(m[2]) ? { page: +m[2] } : m[1] === 'lab' ? { tool: m[2] } : {};

function settings() {
  const d = app.data, online = navigator.onLine;
  const { close } = modal(`
    <div class="row"><h2>Showroom</h2><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <p style="margin:0;color:var(--dim)">Save the brochure, photos and 3D to this device so the showroom works with no signal.</p>
    <div class="meter"><i id="offMeter"></i></div>
    <div class="row"><span class="mono" id="offText" style="font-size:13px;color:var(--dim)">Not saved yet</span><button class="btn primary sm" id="offGo">Save for offline</button></div>
    <dl class="kv">
      <dt>Connection</dt><dd>${online ? 'Online' : 'Offline'}</dd>
      <dt>3D models</dt><dd>${(app.live.names || d.models).length}</dd>
      <dt>Brochure</dt><dd>${d.pages.length} pages</dd>
      <dt>Style photos</dt><dd>${Object.values(app.live.photos || {}).reduce((n, l) => n + l.length, 0)}</dd>
      <dt>Town rules checked</dt><dd>${esc(d.rulesChecked)}</dd>
      <dt>Version</dt><dd>${esc(VERSION)}${canVT ? '' : ' · Safari mode'}</dd>${lastError ? `<dt>Last problem</dt><dd style="word-break:break-word">${esc(lastError.slice(0, 160))}</dd>` : ''}
    </dl>
    <div class="row"><span><b>Hand-off mode</b><br><small style="color:var(--dim)">Hides this menu so someone else can flip through freely. To exit, press and hold the logo for 2 seconds.</small></span><button class="btn sm" id="presentGo">Turn on</button></div>
    <p class="src" style="margin:0">The brochure pages and style photos also save to this device on their own when it's online, so most of the showroom works with no signal.</p>
    <button class="btn ghost sm" id="replay">Replay intro</button>`, {
    onOpen: (m) => {
      const meter = m.querySelector('#offMeter'), text = m.querySelector('#offText');
      try { const saved = localStorage.getItem('gfs-showroom-offline'); if (saved) { text.textContent = 'Saved ' + saved; meter.style.width = '100%'; } } catch {}
      m.querySelector('#offGo').onclick = async e => {
        e.target.disabled = true;
        const ok = await saveOffline((done, total) => { meter.style.width = (done / total * 100).toFixed(1) + '%'; text.textContent = `${done} of ${total} files`; });
        text.textContent = ok ? 'Saved for offline use' : 'Some files could not be saved. Try again on Wi-Fi.';
        e.target.disabled = false;
      };
      m.querySelector('#replay').onclick = () => { close(); splash(true); };
      m.querySelector('#presentGo').onclick = () => { close(); present(true); };
    }
  });
}

async function saveOffline(progress, { lite = false } = {}) {
  if (!('caches' in window)) { toast('This browser cannot save files offline.'); return false; }
  const d = app.data, urls = new Set();
  for (const p of d.pages) { urls.add(pageImg(p.n)); if (!lite) urls.add(pageImg(p.n, true)); }
  for (const s of d.styles) for (const u of app.photosFor(s.models).slice(0, lite ? 4 : 12)) urls.add(u);
  for (const u of ['./style-finishes.mjs', '/gfs/website-model.mjs', '/gfs/yard-projection.mjs', '/gfs/studio-catalog.mjs', '/gfs/model-profiles.mjs', '/gfs/owner-model-corrections.mjs', '/assets/js/studio-public-catalog.mjs', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css']) urls.add(u);
  const cache = await caches.open('gfs-showroom-media-v1'), list = [...urls]; let done = 0, failed = 0;
  const worker = async () => { while (list.length) { const u = list.shift(); try { if (!(await cache.match(u))) { const r = await fetch(u, { mode: u.includes('firebasestorage') ? 'no-cors' : u.startsWith('http') ? 'cors' : 'same-origin' }); if (r.ok || r.type === 'opaque') await cache.put(u, r); else failed++; } } catch { failed++; } progress(++done, urls.size); } };
  await Promise.all(Array.from({ length: lite ? 3 : 6 }, worker));
  if (!lite && (!navigator.serviceWorker?.controller || !(await fetchLab()))) failed++;
  try { if (!failed) localStorage.setItem(lite ? 'gfs-showroom-offline-auto' : 'gfs-showroom-offline', lite ? String(Date.now()) : new Date().toLocaleDateString()); } catch {}
  return failed === 0;
}

function splash(replay = false) {
  const s = $('#splash');
  if (replay) { const clone = s.cloneNode(true); s.replaceWith(clone); clone.classList.remove('done'); setTimeout(() => clone.classList.add('done'), 2300); clone.onclick = () => clone.classList.add('done'); return; }
  s.onclick = () => s.classList.add('done');
}

// Hand-off mode: no menu, so someone else can flip through freely.
function present(on) {
  document.body.classList.toggle('present', on);
  try { on ? localStorage.setItem('gfs-showroom-present', '1') : localStorage.removeItem('gfs-showroom-present'); } catch {}
  toast(on ? 'Hand-off mode on. Hold the logo for 2 seconds to exit.' : 'Hand-off mode off');
}
function bindPresentExit() {
  const logo = $('.top .brand'); let t = 0;
  const down = () => { if (!document.body.classList.contains('present')) return; t = setTimeout(() => present(false), 2000); };
  const up = () => clearTimeout(t);
  logo.addEventListener('pointerdown', down); logo.addEventListener('pointerup', up); logo.addEventListener('pointerleave', up); logo.addEventListener('pointercancel', up);
}
// Everything the 3D Fence Lab needs. Fetched quietly after the app opens, so every Lab tool opens
// quickly. Shared models always load from the app when a tool opens.
export const LAB3D_FILES = ['./style-finishes.mjs', 'lab3d.mjs', 'dig3d.mjs', 'dig-plan.mjs', 'frost3d.mjs', 'build3d.mjs', 'gate3d.mjs', 'grade3d.mjs', 'vinyl3d.mjs', 'wind3d.mjs', 'life3d.mjs',
  '/gfs/website-model.mjs', '/gfs/yard-projection.mjs', '/gfs/studio-catalog.mjs', '/gfs/model-profiles.mjs', '/gfs/owner-model-corrections.mjs'];
async function fetchLab() {
  let ok = true;
  for (const file of LAB3D_FILES) {
    try {
      const url = new URL(file, location.href);
      if (!await caches.match(url) && !(await fetch(url)).ok) ok = false;
    } catch { ok = false; }
  }
  try { await saveViewerFiles(); } catch { return false; }
  return ok;
}
function warmLab() {
  if (warmLab.ran) return;
  if (!navigator.onLine || !('caches' in window) || !navigator.serviceWorker || navigator.connection?.saveData) return;
  // on the very first visit the service worker isn't in charge yet: wait for it, or nothing would be kept
  if (!navigator.serviceWorker.controller) { navigator.serviceWorker.addEventListener('controllerchange', warmLab, { once: true }); return; }
  warmLab.ran = true;
  const go = () => fetchLab().catch(() => {});
  ('requestIdleCallback' in window) ? setTimeout(() => requestIdleCallback(go, { timeout: 15000 }), 6000) : setTimeout(go, 8000);
}
// Save the brochure and photos on their own about once a week while online.
function autoOffline() {
  if (autoOffline.ran) return; autoOffline.ran = true;
  if (!navigator.onLine || !('caches' in window)) return;
  try { if (Date.now() - (+localStorage.getItem('gfs-showroom-offline-auto') || 0) < 7 * 864e5) return; } catch { return; }
  navigator.storage?.persist?.().catch(() => {});
  const go = () => saveOffline(() => {}, { lite: true }).catch(() => {});
  ('requestIdleCallback' in window) ? setTimeout(() => requestIdleCallback(go, { timeout: 20000 }), 12000) : setTimeout(go, 15000);
}

function net() { $('#netDot').classList.toggle('off', !navigator.onLine); }

// iPhone Safari ignores user-scalable=no: a stray pinch zooms the whole app and leaves
// buttons off screen with no way back. Block page zoom; screens that zoom do it themselves.
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false });

// Escape (iPad keyboard) closes whatever sheet is on top, the same as its ✕.
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('.help-sheet, .px, .bp, .overview.on')) return; // those close themselves
  const top = [...document.querySelectorAll('.cmp, .rv, .recap, .modal')].filter(x => x.isConnected && !x.classList.contains('closing')).pop();
  top?.querySelector('[data-x], [data-close]')?.click();
});

async function boot() {
  splash(); net();
  addEventListener('online', net); addEventListener('offline', net);
  const t0 = performance.now();
  try { await loadData(); } catch (e) { $('#splash .sub').textContent = e.message; return; }
  loadLiveCatalog();
  const { initVisit } = await import('./visit.mjs'); initVisit(app);
  bindPresentExit(); try { if (localStorage.getItem('gfs-showroom-present')) document.body.classList.add('present'); } catch {}
  for (const b of $$('.dock button')) b.onclick = () => app.go(b.dataset.mode, { via: 'dock' });
  const pill = document.createElement('button'); pill.className = 'backpill'; pill.id = 'backPill';
  pill.innerHTML = `${icons.back}<span class="l"></span><span class="s"></span><i class="x" role="button" aria-label="Dismiss">${icons.close}</i>`;
  pill.onclick = e => { if (e.target.closest('.x')) return setBack(null); const b = back; setBack(null); if (b) app.go(b.mode, { ...b.opts, via: 'back' }); };
  $('.top').prepend(pill);
  const help = document.createElement('button'); help.className = 'pill'; help.id = 'btnHelp'; help.setAttribute('aria-label', 'How to use this screen'); help.innerHTML = icons.help;
  help.onclick = () => { const h = modes[app.mode]?.help?.(); openHelp(h?.key || app.mode, h?.extra); };
  $('#btnSearch').before(help);
  addEventListener('popstate', () => { const m = location.hash.match(/^#(brochure|styles|ar|permits|lab)(?:-(\d+|[a-z]+))?/); if (m) app.go(m[1], { ...hashOpts(m), via: 'pop' }); });
  $('#btnMenu').onclick = settings;
  $('#btnSearch').onclick = () => app.go('brochure', { overview: true, focus: true });
  addEventListener('resize', () => { const b = $('.dock button[aria-current=page]'); if (b) moveGlow(b); });
  visualViewport?.addEventListener('resize', dockClear);
  const m = (location.hash.match(/^#(brochure|styles|ar|permits|lab)(?:-(\d+|[a-z]+))?/) || []);
  let start = m[1]; try { start ||= localStorage.getItem('gfs-showroom-mode'); } catch {}
  setBar(.7);
  const syncLayout = layoutWatcher(() => {
    const mode = app.mode;
    if (bookTool) {
      applyLayout(mode);
      moveGlow($(`.dock button[data-mode="${mode}"]`));
      return;
    }
    if ((mode !== 'book' && mode !== 'styles') || (mode === 'book') === isBook()) return;
    app.go('styles', { style: modes[mode].where().opts.style, via: 'pop' });
  });
  function viewportChanged() {
    // Track the hinge even when the keyboard has frozen the choice of layout.
    if (document.body.classList.contains('open-book')) syncFold();
    syncLayout();
  }
  addEventListener('resize', viewportChanged);
  visualViewport?.addEventListener('resize', viewportChanged);
  window.viewport?.addEventListener?.('segmentschange', viewportChanged);
  window.visualViewport?.addEventListener('segmentschange', viewportChanged);
  segments.addEventListener('change', viewportChanged);
  touchOnly.addEventListener('change', viewportChanged);
  const initial = hashOpts(m);
  // Accept only a public catalog key. A tour link never supplies a layout or customer data.
  if (location.hash.startsWith('#ar?')) {
    const name = new URLSearchParams(location.hash.slice(4)).get('model');
    if (app.data.models.includes(name)) initial.model = name;
  }
  await app.go(landingMode(start, isBook(), location.hash.startsWith('#visit=')), initial);
  setBar(1);
  const wait = Math.max(0, 1900 - (performance.now() - t0));
  setTimeout(() => $('#splash').classList.add('done'), wait);
  addEventListener('showroom:catalog', autoOffline, { once: true }); setTimeout(autoOffline, 30000); warmLab();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { scope: './' }).catch(e => console.info('[Showroom] service worker:', e.message));
}
boot();
