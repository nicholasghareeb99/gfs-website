import {showroomViewerPath} from './viewer-files.mjs';
// 3D · AR mode. The model on screen is the Executive App's own viewer (/x3d/),
// built from the same published style specs. "Place it in the yard" exports that
// exact model at 1:1 scale to USDZ and hands it to Apple's AR Quick Look.
import { $, $$, esc, clamp, icons, toast, niceModel } from './ui.mjs';
import { visit } from './visit.mjs';
import {colorLabel, colorOf, finishSwatch, heightOptions, modelVariants, splitRailModelGroups} from './model-variants.mjs';

let app, root, D, frame, state = { model: null, height: null, layout: 'run24', gate: 'walk', styleId: null, geometry: null, swing: 'shut', direction: 'as-shown', size: 'true' }, ar = { url: null, ticket: 0, key: '' }, mods = null, motion = null;
// In the preview and in AR, gates can stay shut, stand open, or swing open and shut on a loop.
const SWINGS = [['shut', 'Tap to open'], ['open', 'Gate open'], ['swing', 'Gate swinging']];
// In AR the fence is shown at its true size. "Free size" lets a pinch shrink it to fit the space you
// have (Quick Look shows the scale, and snaps back to 100%).
const SIZES = [['true', 'True size'], ['free', 'Resizable']];
const LAYOUTS = [
  { id: 'panel', name: 'One section', detail: true },
  { id: 'run16', name: '16 ft run', length: 16 },
  { id: 'run24', name: '24 ft run', length: 24 },
  { id: 'run40', name: '40 ft run', length: 40 },
  { id: 'corner', name: 'Corner 24 × 16', corner: [24, 16] },
  { id: 'yard', name: 'Your yard', yard: true }
];
const GATES = [['none', 'No gate'], ['walk', 'Walk gate'], ['drive', 'Drive gate'], ['both', 'Walk + drive']];
const canAR = (() => { const a = document.createElement('a'); return !!a.relList?.supports?.('ar'); })();

export function familyOfModel(n) {
  if (/chain/i.test(n)) return 'chainlink';
  if (/alum|ornamental/i.test(n)) return 'aluminum';
  if (/split rail/i.test(n)) return 'split-rail';
  if (/^(HW )?(Kingston|Rockport|Wellington|Whitney|Windsor|Hartford|Bedford|Cascade|Midland|Montgomery)/i.test(n) || /^Shadowbox - /i.test(n)) return 'vinyl';
  return 'wood';
}
const catalogNames = () => app.live.names?.length ? app.live.names : D.models;
const heightsOf = model => heightOptions(model, app.live.specs?.[model]);
const activeHeight = () => {
  const heights = heightsOf(state.model);
  return heights.includes(state.height) ? state.height : heights[0];
};
const dotOf = model => finishSwatch(colorOf(model)) || (familyOfModel(model) === 'wood' ? '#a8865d' : '#8fa3ba');
let loadSequence = 0;

export async function init(a, el) {
  app = a; root = el; D = app.data;
  root.innerHTML = `
    <div class="ar-head">
      <div class="eyebrow">3D · AR · ACTUAL FENCE GEOMETRY</div>
      <div class="ar-title"><h2 id="arName">Choose a fence</h2><button class="btn sm" id="arPick">${icons.layers} All models</button></div>
    </div>
    <div class="ar-stage">
      <i class="corner c1"></i><i class="corner c2"></i><i class="corner c3"></i><i class="corner c4"></i>
      <div class="ar-load"><div class="spin"></div><span id="arLoadText">BUILDING MODEL</span></div>
      <iframe title="3D fence model" allow="fullscreen; xr-spatial-tracking" sandbox="allow-scripts allow-same-origin allow-downloads allow-popups"></iframe>
    </div>
    <div class="ar-bar">
      <div class="ar-row" id="arVariants"></div>
      <div class="ar-row" id="arGates">${GATES.map(([id, n]) => `<button class="chip" data-g="${id}">${n}</button>`).join('')}</div>
      <div class="ar-row" id="arLayouts">${LAYOUTS.map(l => `<button class="chip" data-l="${l.id}">${esc(l.name)}</button>`).join('')}</div>
      <div class="ar-row" id="arSwing" hidden>${SWINGS.map(([id, n]) => `<button class="chip" data-s="${id}">${n}</button>`).join('')}<span class="sep"></span>${SIZES.map(([id, n]) => `<button class="chip" data-z="${id}">${n}</button>`).join('')}</div>
      <label id="arDirection" hidden>Gate swing for AR
        <select><option value="as-shown">As shown in 3D</option><option value="in">Into the yard</option><option value="out">Out of the yard</option></select>
      </label>
      <div class="ar-go">
        <button class="btn primary" id="arGo">${icons.ar} <span>Place it in the yard</span></button>
        <button class="btn" id="arBp">${icons.blueprint} Blueprint</button>
        <button class="btn blue" id="arStyle" hidden>${icons.photos} Style</button>
      </div>
      <div class="ar-notices">
        <p id="arPoolSwing" hidden>Pool gates must swing out.</p>
        <div id="arStatus" role="status"></div>
      </div>
    </div>`;
  frame = $('iframe', root);
  $('#arPick', root).onclick = picker;
  $('#arLayouts', root).onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === 'yard' && !yardGeometry()) { toast('Draw the fence on the Permits map first, then come back here.'); return; } state.layout = b.dataset.l; load(); };
  $('#arDirection select', root).onchange = event => {
    const preview = frame.contentWindow.__f3dGatePreview;
    if (!preview?.canChangeDirection()) return;
    state.direction = event.target.value;
    preview.setDirection(state.direction);
    resetAR();
    void prepareAR();
  };
  $('#arGates', root).onclick = e => { const b = e.target.closest('[data-g]'); if (b) { state.gate = b.dataset.g; load(); } };
  $('#arSwing', root).onclick = e => {
    const s = e.target.closest('[data-s]'), z = e.target.closest('[data-z]');
    if (s) { state.swing = s.dataset.s; save(); render(); moveGates(); resetAR(); setTimeout(prepareAR, 600); }
    if (z) { state.size = z.dataset.z; save(); render(); }
  };
  $('#arVariants', root).onclick = e => { const b = e.target.closest('[data-m]'); if (b) { state.model = b.dataset.m; state.height = Number(b.dataset.h); load(); } };
  $('#arBp', root).onclick = () => import('./blueprint.mjs').then(m => m.openBlueprint(app, state.model, state.styleId ? D.styleById[state.styleId] : null));
  $('#arStyle', root).onclick = () => state.styleId && app.go('styles', { style: state.styleId, detail: true });
  $('#arGo', root).addEventListener('click', goAR);
  addEventListener('showroom:catalog', () => {
    if (app.mode === 'ar' && state.model) {
      if (frame.dataset.key !== key()) load(); else render();
    }
  });
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (frame.contentWindow.location.search !== frame.dataset.load) return;
    if (e.data?.type === 'GFS_F3D_PREVIEW_CHANGED') {
      resetAR();
      void prepareAR();
      return;
    }
    if (e.data?.type !== 'GFS_F3D_READY') return;
    // Showroom supplies the model, gate and AR controls. Keep the viewer's
    // canvas, gestures and gate notice, with either viewer layout.
    const doc = frame.contentDocument;
    if (doc && !doc.getElementById('showroomClean')) {
      const style = doc.createElement('style');
      style.id = 'showroomClean';
      style.textContent = `
        body > :not(canvas, #load, #gateSwingNote, script, style, .job-viewer-shell) { display: none !important; }
        .gfs-job-viewer .job-viewer-shell > :is(header, .job-viewer-summary, .job-viewer-footer),
        .gfs-job-viewer .job-viewer-main > :is(#rail, .job-viewer-drawer) { display: none !important; }
        .gfs-job-viewer .job-viewer-shell { grid-template-rows: minmax(0, 1fr); }
        .gfs-job-viewer .job-viewer-shell:has(#splitRailPreview:not([hidden])) { grid-template-rows: auto minmax(0, 1fr); }
        .gfs-job-viewer .job-viewer-shell > .job-viewer-summary:has(#splitRailPreview:not([hidden])) { display: flex !important; }
        .gfs-job-viewer .job-viewer-summary > #hud { display: none !important; }
        .gfs-job-viewer .job-viewer-main { grid-template-columns: minmax(0, 1fr); gap: 0; padding: 0; }
        .gfs-job-viewer .job-viewer-stage { border-radius: 0; }
      `;
      doc.head.append(style);
    }
    frame.classList.add('ready'); $('.ar-load', root).hidden = true;
    const child = frame.contentWindow;
    child.__f3dGatePreview?.setDirection(state.direction);
    child.addEventListener('gfs:gate-preview', event => {
      if (event.detail === 'hinge') state.direction = 'as-shown';
      if (event.detail !== 'select') {
        motion = null;
        state.swing = 'shut';
      } else {
        moveGates();
      }
      resetAR();
      render();
    });
    motion = null; render(); moveGates(true);
    setTimeout(prepareAR, 900); // build the AR file in the background so the first tap opens it
  });
  try { const saved = JSON.parse(localStorage.getItem('gfs-showroom-ar') || 'null'); if (saved?.model) state = { ...state, ...saved }; } catch {}
}

const yardGeometry = () => state.geometry || visit.get().fence?.geometry || null;
export function show(opts = {}) {
  if (opts.geometry) { state.geometry = opts.geometry; state.layout = 'yard'; if (!opts.model && visit.get().fence?.model) opts.model = visit.get().fence.model; }
  if (opts.model) { state.model = opts.model; state.height = opts.height ?? null; state.styleId = opts.styleId || D.styles.find(s => s.models.includes(opts.model))?.id || null; }
  if (!state.model) { state.model = D.styles[0].models[0]; state.styleId = D.styles[0].id; }
  const fresh = frame.dataset.key !== key();
  if (fresh) load(); else render();
  if (opts.ar) setTimeout(() => toast(canAR ? 'Getting the AR model ready…' : 'AR opens on iPhone and iPad in Safari'), 300);
}
export function hide() {}
export const where = () => ({ opts: state.model ? { model: state.model, height: activeHeight(), styleId: state.styleId } : {}, label: state.model ? `3D · ${niceModel(state.model)}` : '3D · AR', short: '3D' });

const key = () => JSON.stringify([state.model, activeHeight(), state.layout, state.gate,
  app.live.specs?.[state.model] || null, state.layout === 'yard' ? yardGeometry() : null]);
const arKey = () => key() + '|' + (leaves().length ? state.swing : 'shut');
function render() {
  $('#arName', root).textContent = niceModel(state.model);
  for (const b of $$('#arLayouts .chip', root)) b.setAttribute('aria-pressed', String(b.dataset.l === state.layout));
  const L = LAYOUTS.find(l => l.id === state.layout);
  $('#arGates', root).hidden = !!(L?.detail || L?.corner || L?.yard);
  for (const b of $$('#arGates .chip', root)) b.setAttribute('aria-pressed', String(b.dataset.g === state.gate));
  const height = activeHeight(), color = colorOf(state.model);
  const {colors, heights} = modelVariants(catalogNames(), state.model, height, app.live.specs || {});
  const chip = (choice, label, pressed, tone = '') =>
    `<button class="chip${tone}" data-m="${esc(choice.name)}" data-h="${choice.height}" aria-pressed="${pressed}">${esc(label)}</button>`;
  const colorChips = colors.length > 1 ? colors.map(choice => chip(choice, colorLabel(choice.color), choice.color === color)).join('') : '';
  const heightChips = heights.length > 1 ? heights.map(choice => chip(choice, choice.height + ' ft', choice.height === height, ' mono')).join('') : '';
  $('#arVariants', root).innerHTML = colorChips + (colorChips && heightChips ? '<span class="sep"></span>' : '') + heightChips;
  $('#arVariants', root).hidden = !colorChips && !heightChips;
  $('#arStyle', root).hidden = !state.styleId;
  const gates = leaves().length;
  const preview = frame?.classList.contains('ready') && frame.contentWindow.__f3dGatePreview;
  const canReverse = gates > 0 && preview?.canChangeDirection();
  $('#arDirection',root).hidden = !canReverse;
  $('#arDirection select',root).disabled = !canReverse;
  $('#arDirection select',root).value = state.direction;
  $('#arPoolSwing',root).hidden = !preview?.hasPoolGates?.();
  $('#arSwing', root).hidden = !frame?.classList.contains('ready');
  for (const b of $$('#arSwing [data-s]', root)) { b.hidden = !gates; b.setAttribute('aria-pressed', String(b.dataset.s === state.swing)); }
  $('#arSwing .sep', root).hidden = !gates;
  for (const b of $$('#arSwing [data-z]', root)) b.setAttribute('aria-pressed', String(b.dataset.z === state.size));
}

// ── the gates in the preview ──
let exportMods = null, exportLoading = null;
const loadExport = () => exportLoading ||= import('./ar-export.mjs').then(m => (exportMods = m));
const fenceGroup = () => { try { return frame?.contentWindow?.__f3d?.fenceGroup || null; } catch { return null; } };
function leaves() {
  const g = fenceGroup(); if (!g || !exportMods?.gateLeaves) return [];
  return exportMods.gateLeaves(g);
}
// Swing the preview's gates to match the choice: ease to shut or open, or keep swinging.
async function moveGates(first) {
  const E = await loadExport(); if (first) render();
  const list = leaves(); if (!list.length) return;
  const doc = frame.contentDocument, from = motion?.f ?? 0, t0 = performance.now(), id = {};
  motion = { id, f: from };
  const poke = () => { try { doc.dispatchEvent(new Event('input')); } catch {} };     // keeps the viewer drawing every frame
  const step = now => {
    if (motion?.id !== id) return;
    let f;
    if (state.swing === 'swing') { const T = (now - t0) / 1000 % 7, k = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; f = T < 1 ? 0 : T < 2.6 ? k((T - 1) / 1.6) : T < 4.8 ? 1 : T < 6.4 ? 1 - k((T - 4.8) / 1.6) : 0; }
    else { const to = state.swing === 'open' ? 1 : 0, x = Math.min(1, (now - t0) / 900); f = from + (to - from) * (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2); if (x >= 1) { E.setGates(list, to); motion.f = to; poke(); return; } }
    E.setGates(list, f); motion.f = f; poke(); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

async function spec() {
  const L = LAYOUTS.find(l => l.id === state.layout) || LAYOUTS[2];
  const live = app.live.specs && app.live.specs[state.model] ? app.live.specs : undefined;
  const base = { name: state.model, height: activeHeight(), overrides: live };
  if (L.detail) return mods.buildPreviewSpec({ ...base, detail: true });
  if (L.corner) {
    const [a, b] = L.corner, s = mods.buildPreviewSpec({ ...base, length: a });
    s.lines = [{ x1: -a / 2, z1: 0, x2: a / 2, z2: 0, ft: a }, { x1: a / 2, z1: 0, x2: a / 2, z2: -b, ft: b }]; s.gates = [];
    return s;
  }
  if (L.yard) { const g = yardGeometry(); if (!g) throw Error('Draw the fence on the Permits map first.'); return mods.buildPreviewSpec({ ...base, geometry: g }); }
  const single = state.gate === 'walk' || state.gate === 'both' ? 1 : 0, double = state.gate === 'drive' || state.gate === 'both' ? 1 : 0;
  const length = Math.max(L.length, 4 * single + 10 * double + 8);
  return mods.buildPreviewSpec({ ...base, length, singleGates: single, doubleGates: double });
}

function save() { try { localStorage.setItem('gfs-showroom-ar', JSON.stringify({ model: state.model, height: activeHeight(), layout: state.layout === 'yard' ? 'run24' : state.layout, gate: state.gate, styleId: state.styleId, swing: state.swing, size: state.size })); } catch {} }
async function load() {
  render(); resetAR();
  save();
  frame.classList.remove('ready'); $('.ar-load', root).hidden = false; $('#arLoadText', root).textContent = 'BUILDING MODEL';
  const sequence = ++loadSequence;
  try {
    mods ||= await import('/gfs/website-model.mjs');
    if (sequence !== loadSequence) return;
    const modelSpec = await spec();
    if (sequence !== loadSequence) return;
    frame.dataset.key = key();
    frame.dataset.load = '?embed=1&website=1&modelLoad=' + sequence;
    frame.src = showroomViewerPath() + frame.dataset.load + '#' + mods.encodePreview(modelSpec);
  } catch (error) {
    if (sequence === loadSequence) showLoadError();
    return;
  }
  clearTimeout(load.t); load.t = setTimeout(() => { if (!frame.classList.contains('ready')) showLoadError(); }, 15000);
}

function showLoadError() {
  const status = $('#arLoadText', root);
  const retry = document.createElement('button');
  retry.className = 'btn';
  retry.textContent = 'Try again';
  retry.onclick = load;
  status.replaceChildren("3D view isn't available right now. ", retry);
}

function resetAR() {
  ar.ticket++; if (ar.url) URL.revokeObjectURL(ar.url); ar = { url: null, ticket: ar.ticket, key: '', busy: false };
  const go = $('#arGo', root);
  $('span', go).textContent = canAR ? 'Place it in the yard' : 'Save AR file';
  $('#arStatus', root).textContent = canAR ? '' : 'AR opens on iPhone and iPad in Safari.';
}

async function prepareAR() {
  if (ar.url && ar.key === arKey()) return true;
  if (!frame.classList.contains('ready') || frame.dataset.key !== key()) return false;
  if (ar.busy) return ar.busy;
  const ticket = ++ar.ticket, status = $('#arStatus', root);
  ar.busy = (async () => {
    try {
      const fence = frame.contentWindow?.__f3d?.fenceGroup;
      if (!fence) throw Error('The model is still loading.');
      status.textContent = 'Preparing posts, rails, pickets and textures for AR…';
      const { exportFenceAR } = await loadExport();
      const gate = !leaves().length ? 'closed' : state.swing === 'shut' ? 'tap' : state.swing;
      const res = await exportFenceAR(fence, { gate, isCurrent: () => ticket === ar.ticket });
      if (ticket !== ar.ticket) return false;
      ar.url = URL.createObjectURL(res.blob); ar.key = arKey();
      const d = res.dimensionsFt || [], dims = d.length === 3 ? ` · ${Math.round(d[0])} × ${Math.round(d[2])} ft, ${+d[1].toFixed(1)} ft tall` : '';
      status.textContent = `AR ready${dims}${res.gates && gate === 'tap' ? ' · tap the latch or pull to open the gate' : res.seconds ? ' · gate swings every ' + Math.round(res.seconds) + ' s' : ''}`;
      return true;
    } catch (e) {
      if (ticket === ar.ticket) status.textContent = e.message || 'The AR file could not be made. Try a shorter layout.';
      return false;
    } finally { if (ticket === ar.ticket) ar.busy = false; }
  })();
  return ar.busy;
}

// Apple's AR Quick Look opens from an <a rel="ar"> whose only child is an image,
// clicked during the tap. The file is built ahead of time so the first tap works.
// Quick Look shows a banner under the fence: its name, and a button for a free quote. Tapping the
// button sends a message back to this link, which opens the quote form.
let qlLink = null;
function openQuickLook() {
  qlLink?.remove();
  const a = document.createElement('a');
  if (canAR) {
    a.rel = 'ar';
    const p = new URLSearchParams({ allowsContentScaling: state.size === 'free' ? '1' : '0', checkoutTitle: niceModel(state.model), checkoutSubtitle: 'Ghareeb Fencing Solutions · (419) 214-2107', callToAction: 'Get a free quote' });
    a.href = ar.url + '#' + p.toString().replace(/\+/g, '%20');
    const img = document.createElement('img'); img.alt = ''; img.src = 'icon-192.png'; a.append(img);
    a.addEventListener('message', e => { if (e.data === '_apple_ar_quicklook_button_tapped') location.href = '/quote/?from=ar&style=' + encodeURIComponent(niceModel(state.model)); });
  } else { a.href = ar.url; a.download = state.model.replace(/[<>:"/\\|?*]/g, '-').slice(0, 90) + '.usdz'; }
  a.style.display = 'none'; document.body.append(a); a.click(); qlLink = a;
}
// The first time, a short guide to Quick Look's gestures before the camera opens.
function coach() {
  try { if (localStorage.getItem('gfs-ar-coach')) return openQuickLook(); } catch {}
  const el = document.createElement('div'); el.className = 'picker ar-coach';
  const free = state.size === 'free';
  el.innerHTML = `<div class="sheet" role="dialog" aria-label="How to use AR"><div class="grab"></div>
    <div class="hd"><h2 style="font-size:22px">Placing the fence</h2></div>
    <ol class="ar-steps">
      <li><b>Point your phone at the ground</b> and move it slowly until the fence lands on it.</li>
      <li><b>Drag with one finger</b> to move the fence where you want it.</li>
      <li><b>Twist with two fingers</b> to turn it along your property line.</li>
      <li>${free ? '<b>Pinch</b> to shrink or grow it. It snaps back to true size at 100%.' : 'It is shown at <b>true size</b>. Choose <b>Resizable</b> first if you want to shrink it to fit.'}</li>
      ${leaves().length ? `<li>${state.swing === 'swing' ? 'The gate swings open and shut on its own, so you can see the space it needs.' : 'Tap the latch or pull to open and close a gate in AR. You can also choose <b>Gate swinging</b> before you launch.'}</li>` : ''}
      <li>Tap <b>Get a free quote</b> at the bottom when you like what you see.</li>
    </ol>
    <div class="ar-go"><button class="btn primary" data-go>${icons.ar} <span>Place it in the yard</span></button></div></div>`;
  document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
  const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); };
  el.onclick = e => {
    if (e.target === el) return close();
    if (e.target.closest('[data-go]')) { try { localStorage.setItem('gfs-ar-coach', '1'); } catch {} openQuickLook(); close(); }
  };
}
async function goAR() {
  if (ar.url && ar.key === arKey()) return canAR ? coach() : openQuickLook();
  const ok = await prepareAR();
  if (ok) toast(canAR ? 'Ready. Tap again to place it in the yard.' : 'Ready. Tap again to save the AR file.');
}

function picker() {
  const names = catalogNames();
  const el = document.createElement('div'); el.className = 'picker';
  const fams = D.families;
  el.innerHTML = `<div class="sheet" role="dialog" aria-label="Choose a 3D model"><div class="grab"></div>
    <div class="hd"><div class="row"><h2 style="font-size:22px">${names.length} fence models</h2><button class="iconbtn" data-x aria-label="Close">${icons.close}</button></div>
      <label class="search">${icons.search}<input type="search" placeholder="Kingston, cedar, black chain link…" aria-label="Search models"></label>
      <div class="chips">${['all', ...fams.map(f => f.id)].map(f => `<button class="chip" data-f="${f}" aria-pressed="${f === 'all'}">${f === 'all' ? 'All' : esc(D.familyById[f].name)}</button>`).join('')}</div></div>
    <div class="list"></div></div>`;
  document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
  let f = 'all', resolveSupplier; const input = $('input', el), list = $('.list', el);
  const draw = () => {
    const q = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = names.filter(n => (f === 'all' || familyOfModel(n) === f) && q.every(w => (n + " " + niceModel(n) + " " + (resolveSupplier?.(n)?.label ?? "")).toLowerCase().includes(w)));
    list.innerHTML = fams.filter(x => f === 'all' || x.id === f).map(x => {
      const r = rows.filter(n => familyOfModel(n) === x.id); if (!r.length) return '';
      const groups = x.id === 'split-rail' ? splitRailModelGroups(r, resolveSupplier) : [[x.name, r]];
      return Array.from(groups, ([heading, models]) =>
        `<div class="grp">${esc(heading.toUpperCase())} · ${models.length}</div>` + models.map(n =>
          `<button class="item${n === state.model ? ' on' : ''}" data-n="${esc(n)}"><i class="dot" style="background:${dotOf(n)}"></i>${esc(niceModel(n))}<small>${heightsOf(n).join(' / ')} FT</small></button>`
        ).join('')).join('');
    }).join('') || '<div class="empty">No models match.</div>';
  };
  draw();
  import('/x3d/gfs/ranch-model-contract.mjs').then(module => {
    if (typeof module.resolveSplitRailSupplier !== 'function' || !el.isConnected) return;
    resolveSupplier = module.resolveSplitRailSupplier;
    draw();
  }).catch(() => {}); // The picker can use its saved catalog while offline.
  const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); };
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-x]')) return close();
    const c = e.target.closest('[data-f]'); if (c) { f = c.dataset.f; $$('[data-f]', el).forEach(b => b.setAttribute('aria-pressed', String(b === c))); draw(); }
    const it = e.target.closest('[data-n]'); if (it) { state.model = it.dataset.n; state.height = null; state.styleId = D.styles.find(s => s.models.includes(state.model))?.id || null; close(); load(); }
  };
  input.oninput = draw;
}
