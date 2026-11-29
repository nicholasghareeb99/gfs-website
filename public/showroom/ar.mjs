// 3D · AR mode. The model on screen is the Executive App's own viewer (/x3d/),
// built from the same published style specs. "Place it in the yard" exports that
// exact model at 1:1 scale to USDZ and hands it to Apple's AR Quick Look.
import { $, $$, esc, clamp, icons, toast, niceModel } from './ui.mjs';
import { visit } from './visit.mjs';

let app, root, D, frame, state = { model: null, layout: 'run24', gate: 'walk', styleId: null, geometry: null, swing: 'shut', flip: false, side: false, size: 'true' }, ar = { url: null, ticket: 0, key: '', label: '' }, mods = null, motion = null;
// Gates start shut or open, can be flipped to swing the other way, and a single gate can hang from
// the other post. In AR the customer taps the gate to open and close it, and taps the tiles beside it
// to flip the swing or move the hinges.
const SWINGS = [['shut', 'Gate shut'], ['open', 'Gate open']];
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
// Color and height of a model, read from its Executive App name.
const COLORS = ['Mocha Walnut', 'Chai Gray', 'Dark Gray', 'Aspen Latte', 'White/tan', 'White', 'Tan', 'Adobe', 'Bronze', 'Black', 'BLK', 'Galv', 'Cedar-tone', 'Cedartone', 'Cedar', 'P/T', 'PT'];
const colorOf = n => { const c = COLORS.find(c => new RegExp('(^|[^a-z])' + c.replace(/[/-]/g, '\\$&') + '([^a-z]|$)', 'i').test(n)) || ''; return ({ BLK: 'Black', Galv: 'Galvanized', 'P/T': 'Pressure-treated', PT: 'Pressure-treated', Cedartone: 'Cedar-tone', 'White/tan': 'White/Tan' })[c] || c; };
const canAR = (() => { const a = document.createElement('a'); return !!a.relList?.supports?.('ar'); })();

export function familyOfModel(n) {
  if (/chain/i.test(n)) return 'chainlink';
  if (/alum|ornamental/i.test(n)) return 'aluminum';
  if (/split rail/i.test(n)) return 'split-rail';
  if (/^(HW )?(Kingston|Rockport|Wellington|Whitney|Windsor|Hartford|Bedford|Cascade|Midland|Montgomery)/i.test(n) || /^Shadowbox - /i.test(n)) return 'vinyl';
  return 'wood';
}
const heightOf = n => { const m = n.match(/(\d+(?:\.\d)?)\s*(?:ft|'|’)/i); return m ? +m[1] : 6; };
const DOT = { White: '#f4f5f2', Tan: '#d9c7a3', Adobe: '#c9a984', 'Mocha Walnut': '#6b4b35', 'Chai Gray': '#9c978e', 'Dark Gray': '#5b5d5f', 'Aspen Latte': '#b89c7c', Black: '#151515', BLK: '#151515', Bronze: '#5a4632', Galv: '#b9c2cb', Galvanized: '#b9c2cb', Cedar: '#c98a4b', cedar: '#c98a4b' };
const dotOf = n => { for (const [k, v] of Object.entries(DOT)) if (n.includes(k)) return v; return familyOfModel(n) === 'wood' ? '#a8865d' : '#8fa3ba'; };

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
      <div class="ar-row" id="arSwing" hidden>${SWINGS.map(([id, n]) => `<button class="chip" data-s="${id}">${n}</button>`).join('')}<button class="chip" data-f>⇄ Flip swing</button><button class="chip" data-h>⇆ Hinge side</button><span class="sep"></span>${SIZES.map(([id, n]) => `<button class="chip" data-z="${id}">${n}</button>`).join('')}</div>
      <div class="ar-go">
        <button class="btn primary" id="arGo">${icons.ar} <span>Place it in the yard</span></button>
        <button class="btn" id="arBp">${icons.blueprint} Blueprint</button>
        <button class="btn blue" id="arStyle" hidden>${icons.photos} Style</button>
      </div>
      <div class="ar-status" id="arStatus"></div>
    </div>`;
  frame = $('iframe', root);
  $('#arPick', root).onclick = picker;
  $('#arLayouts', root).onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === 'yard' && !yardGeometry()) { toast('Draw the fence on the Permits map first, then come back here.'); return; } state.layout = b.dataset.l; load(); };
  $('#arGates', root).onclick = e => { const b = e.target.closest('[data-g]'); if (b) { state.gate = b.dataset.g; load(); } };
  $('#arSwing', root).onclick = e => {
    const s = e.target.closest('[data-s]'), f = e.target.closest('[data-f]'), h = e.target.closest('[data-h]'), z = e.target.closest('[data-z]');
    if (s || f || h) { if (s) state.swing = s.dataset.s; else if (f) state.flip = !state.flip; else state.side = !state.side; save(); render(); moveGates(); resetAR(); setTimeout(prepareAR, 1900); }
    if (z) { state.size = z.dataset.z; save(); render(); }
  };
  $('#arVariants', root).onclick = e => { const b = e.target.closest('[data-m]'); if (b) { state.model = b.dataset.m; load(); } };
  $('#arBp', root).onclick = () => import('./blueprint.mjs').then(m => m.openBlueprint(app, state.model, state.styleId ? D.styleById[state.styleId] : null));
  $('#arStyle', root).onclick = () => state.styleId && app.go('styles', { style: state.styleId, detail: true });
  $('#arGo', root).addEventListener('click', goAR);
  addEventListener('message', e => {
    if (e.source !== frame.contentWindow || e.data?.type !== 'GFS_F3D_READY') return;
    if (performance.now() - (load.at || 0) < 400) return; // the page being replaced, not the new one
    try { // keep the viewer clean: the showroom has its own controls around it
      const doc = frame.contentDocument;
      if (doc && !doc.getElementById('showroomClean')) { const st = doc.createElement('style'); st.id = 'showroomClean'; st.textContent = 'body>*:not(canvas):not(#c):not(#load):not(script):not(style){display:none!important}'; doc.head.append(st); }
    } catch {}
    frame.classList.add('ready'); $('.ar-load', root).hidden = true;
    motion = null; render(); moveGates(true);
    setTimeout(prepareAR, 900); // build the AR file in the background so the first tap opens it
  });
  try { const saved = JSON.parse(localStorage.getItem('gfs-showroom-ar') || 'null'); if (saved?.model) state = { ...state, ...saved, swing: saved.swing === 'open' ? 'open' : 'shut', flip: !!saved.flip, side: !!saved.side }; } catch {}
}

const yardGeometry = () => state.geometry || visit.get().fence?.geometry || null;
export function show(opts = {}) {
  if (opts.geometry) { state.geometry = opts.geometry; state.layout = 'yard'; if (!opts.model && visit.get().fence?.model) opts.model = visit.get().fence.model; }
  if (opts.model) { state.model = opts.model; state.styleId = opts.styleId || D.styles.find(s => s.models.includes(opts.model))?.id || null; }
  if (!state.model) { state.model = D.styles[0].models[0]; state.styleId = D.styles[0].id; }
  const fresh = frame.dataset.key !== key();
  if (fresh) load(); else render();
  if (opts.ar) setTimeout(() => toast(canAR ? 'Getting the AR model ready…' : 'AR opens on iPhone and iPad in Safari'), 300);
}
export function hide() {}
export const where = () => ({ opts: state.model ? { model: state.model, styleId: state.styleId } : {}, label: state.model ? `3D · ${niceModel(state.model)}` : '3D · AR', short: '3D' });

const key = () => `${state.model}|${state.layout}|${state.gate}|${state.layout === 'yard' ? JSON.stringify(yardGeometry()).length : ''}`;
const arKey = () => key() + '|' + (leaves().length ? state.swing + (state.flip ? '|flip' : '') + (state.side ? '|side' : '') : 'shut');
function render() {
  $('#arName', root).textContent = niceModel(state.model);
  for (const b of $$('#arLayouts .chip', root)) b.setAttribute('aria-pressed', String(b.dataset.l === state.layout));
  const L = LAYOUTS.find(l => l.id === state.layout);
  $('#arGates', root).hidden = !!(L?.detail || L?.corner || L?.yard);
  for (const b of $$('#arGates .chip', root)) b.setAttribute('aria-pressed', String(b.dataset.g === state.gate));
  // Color and height chips: the other models of this style, switched in place.
  const s = state.styleId && D.styleById[state.styleId], list = s ? s.models : [];
  const cur = { c: colorOf(state.model), h: heightOf(state.model) };
  const colors = [...new Set(list.map(colorOf).filter(Boolean))], hs = [...new Set(list.map(heightOf))].sort((a, b) => a - b);
  const pick = (c, h) => list.find(m => colorOf(m) === c && heightOf(m) === h) || list.find(m => colorOf(m) === c) || list.find(m => heightOf(m) === h);
  $('#arVariants', root).innerHTML = (colors.length > 1 ? colors.map(c => `<button class="chip" data-m="${esc(pick(c, cur.h))}" aria-pressed="${c === cur.c}">${esc(c)}</button>`).join('') : '') +
    (hs.length > 1 ? `<span class="sep"></span>` + hs.map(h => `<button class="chip mono" data-m="${esc(pick(cur.c, h))}" aria-pressed="${h === cur.h}">${h % 1 ? h.toFixed(1) : h} ft</button>`).join('') : '');
  $('#arVariants', root).hidden = !(colors.length > 1 || hs.length > 1);
  $('#arStyle', root).hidden = !state.styleId;
  const gates = leaves().length;
  $('#arSwing', root).hidden = !frame?.classList.contains('ready');
  for (const b of $$('#arSwing [data-s]', root)) { b.hidden = !gates; b.setAttribute('aria-pressed', String(b.dataset.s === state.swing)); }
  const fb = $('#arSwing [data-f]', root); fb.hidden = !gates; fb.setAttribute('aria-pressed', String(state.flip));
  const hb = $('#arSwing [data-h]', root); hb.hidden = !leaves().some(g => g.single); hb.setAttribute('aria-pressed', String(state.side));
  $('#arSwing .sep', root).hidden = !gates;
  for (const b of $$('#arSwing [data-z]', root)) b.setAttribute('aria-pressed', String(b.dataset.z === state.size));
}

// ── the gates in the preview ──
let exportMods = null, exportLoading = null;
const loadExport = () => exportLoading ||= import('./ar-export.mjs').then(m => (exportMods = m));
const fenceGroup = () => { try { return frame?.contentWindow?.__f3d?.fenceGroup || null; } catch { return null; } };
let leafCache = { group: null, list: [] };
function leaves() {
  const g = fenceGroup(); if (!g || !exportMods?.gateLeaves) return [];
  if (leafCache.group !== g) leafCache = { group: g, list: exportMods.gateLeaves(g) };
  return leafCache.list;
}
// Move the preview's gates to match the choice: ease to shut or open. To flip the swing or move the
// hinges, close the gates, rehang them, and open them again if they were open.
let moveGen = 0;
async function moveGates(first) {
  const E = await loadExport(), gen = ++moveGen; if (first) { leafCache = { group: null, list: [] }; render(); }
  const list = leaves(); if (!list.length) return;
  const hang = { flip: state.flip, side: state.side };
  if (first) { motion = null; E.setGates(list, 0); E.setHang(list, hang); }
  if (list.some(g => g.flip !== state.flip || g.side !== (state.side && g.single))) {
    await turnGates(E, list, 0); if (gen !== moveGen) return;
    E.setHang(list, hang);
  }
  await turnGates(E, list, state.swing === 'open' ? 1 : 0);
}
function turnGates(E, list, to) {
  return new Promise(done => {
    const doc = frame.contentDocument, from = motion?.f ?? 0, t0 = performance.now(), id = {};
    const poke = () => { try { doc.dispatchEvent(new Event('input')); } catch {} };     // keeps the viewer drawing every frame
    motion = { id, f: from };
    if (from === to) { E.setGates(list, to); poke(); return done(); }
    const step = now => {
      if (motion?.id !== id) return done();
      const x = Math.min(1, (now - t0) / 900), f = from + (to - from) * (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
      E.setGates(list, f); motion.f = f; poke();
      if (x >= 1) return done();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

async function spec() {
  mods ||= await import('/gfs/website-model.mjs');
  const L = LAYOUTS.find(l => l.id === state.layout) || LAYOUTS[2];
  const live = app.live.specs && app.live.specs[state.model] ? app.live.specs : undefined;
  const base = { name: state.model, height: heightOf(state.model), overrides: live };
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

function save() { try { localStorage.setItem('gfs-showroom-ar', JSON.stringify({ model: state.model, layout: state.layout === 'yard' ? 'run24' : state.layout, gate: state.gate, styleId: state.styleId, swing: state.swing, flip: state.flip, side: state.side, size: state.size })); } catch {} }
async function load() {
  render(); resetAR();
  save();
  frame.classList.remove('ready'); $('.ar-load', root).hidden = false; $('#arLoadText', root).textContent = 'BUILDING MODEL';
  let s;
  try { s = await spec(); } catch (e) { $('#arLoadText', root).textContent = e.message.toUpperCase(); return; }
  frame.dataset.key = key();
  const url = '/x3d/fence3d.html?embed=1&website=1#' + mods.encodePreview(s);
  // The viewer reads its design once, so a hash-only change must reload the page.
  load.at = performance.now();
  const same = (frame.getAttribute('src') || '').split('#')[0] === url.split('#')[0];
  frame.src = url;
  if (same) try { frame.contentWindow.location.reload(); } catch { frame.src = 'about:blank'; requestAnimationFrame(() => { frame.src = url; }); }
  clearTimeout(load.t); load.t = setTimeout(() => { if (!frame.classList.contains('ready')) $('#arLoadText', root).textContent = navigator.onLine ? 'STILL LOADING…' : 'THE 3D VIEWER NEEDS A CONNECTION THE FIRST TIME'; }, 15000);
}

function resetAR() {
  ar.ticket++; if (ar.url) URL.revokeObjectURL(ar.url); ar = { url: null, ticket: ar.ticket, key: '', label: '', busy: false };
  const go = $('#arGo', root);
  $('span', go).textContent = canAR ? 'Place it in the yard' : 'Save AR file';
  $('#arStatus', root).textContent = canAR ? '' : 'AR opens on iPhone and iPad in Safari.';
}

async function prepareAR() {
  if (ar.url && ar.key === arKey()) return true;
  if (ar.busy) return ar.busy;
  const ticket = ++ar.ticket, status = $('#arStatus', root);
  // The catalog name of the model being exported, kept with the file for the quote button.
  const label = (state.styleId && D.styleById[state.styleId]?.name) || niceModel(state.model);
  ar.busy = (async () => {
    try {
      const fence = frame.contentWindow?.__f3d?.fenceGroup;
      if (!fence) throw Error('The model is still loading.');
      status.textContent = 'Preparing posts, rails, pickets and textures for AR…';
      const { exportFenceAR } = await loadExport();
      const res = await exportFenceAR(fence, { open: state.swing === 'open', flip: state.flip, side: state.side, isCurrent: () => ticket === ar.ticket });
      if (ticket !== ar.ticket) return false;
      ar.url = URL.createObjectURL(res.blob); ar.key = arKey(); ar.label = label;
      const d = res.dimensionsFt || [], dims = d.length === 3 ? ` · ${Math.round(d[0])} × ${Math.round(d[2])} ft, ${+d[1].toFixed(1)} ft tall` : '';
      status.textContent = `AR ready${dims}${res.interactive ? ' · tap the gate in AR to open it' : ''}`;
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
const quoteLink = style => import('/assets/js/studio-quote-context.mjs')
  .then(m => m.withStudioStyle('/quote/?from=ar', location.href, style))
  .catch(() => '/quote/?from=ar');
function openQuickLook() {
  qlLink?.remove();
  const a = document.createElement('a');
  if (canAR) {
    a.rel = 'ar';
    const p = new URLSearchParams({ allowsContentScaling: state.size === 'free' ? '1' : '0', checkoutTitle: niceModel(state.model), checkoutSubtitle: 'Ghareeb Fencing Solutions · (419) 214-2107', callToAction: 'Get a free quote' });
    a.href = ar.url + '#' + p.toString().replace(/\+/g, '%20');
    const img = document.createElement('img'); img.alt = ''; img.src = 'icon-192.png'; a.append(img);
    // The quote pages read the style from studio-style (shared helper); from=ar stays on the chooser link.
    let quote = '/quote/?from=ar';
    quoteLink(ar.label).then(href => { quote = href; });
    a.addEventListener('message', e => { if (e.data === '_apple_ar_quicklook_button_tapped') location.href = quote; });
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
      ${leaves().length ? `<li><b>Tap the gate</b> to open it, and tap it again to close it. <b>Tap the blue tile</b> on the ground beside it to flip which way it swings${leaves().some(g => g.single) ? ', and the <b>green tile</b> to move the hinges to the other post' : ''}.</li>` : ''}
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
  const names = app.live.names?.length ? app.live.names : D.models;
  const el = document.createElement('div'); el.className = 'picker';
  const fams = D.families;
  el.innerHTML = `<div class="sheet" role="dialog" aria-label="Choose a 3D model"><div class="grab"></div>
    <div class="hd"><div class="row"><h2 style="font-size:22px">${names.length} fence models</h2><button class="iconbtn" data-x aria-label="Close">${icons.close}</button></div>
      <label class="search">${icons.search}<input type="search" placeholder="Kingston, cedar, black chain link…" aria-label="Search models"></label>
      <div class="chips">${['all', ...fams.map(f => f.id)].map(f => `<button class="chip" data-f="${f}" aria-pressed="${f === 'all'}">${f === 'all' ? 'All' : esc(D.familyById[f].name)}</button>`).join('')}</div></div>
    <div class="list"></div></div>`;
  document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
  let f = 'all'; const input = $('input', el), list = $('.list', el);
  const draw = () => {
    const q = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const rows = names.filter(n => (f === 'all' || familyOfModel(n) === f) && q.every(w => (n + " " + niceModel(n)).toLowerCase().includes(w)));
    list.innerHTML = fams.filter(x => f === 'all' || x.id === f).map(x => {
      const r = rows.filter(n => familyOfModel(n) === x.id); if (!r.length) return '';
      return `<div class="grp">${esc(x.name.toUpperCase())} · ${r.length}</div>` + r.map(n => `<button class="item${n === state.model ? ' on' : ''}" data-n="${esc(n)}"><i class="dot" style="background:${dotOf(n)}"></i>${esc(niceModel(n))}<small>${heightOf(n)} FT</small></button>`).join('');
    }).join('') || '<div class="empty">No models match.</div>';
  };
  draw();
  const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); };
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-x]')) return close();
    const c = e.target.closest('[data-f]'); if (c) { f = c.dataset.f; $$('[data-f]', el).forEach(b => b.setAttribute('aria-pressed', String(b === c))); draw(); }
    const it = e.target.closest('[data-n]'); if (it) { state.model = it.dataset.n; state.styleId = D.styles.find(s => s.models.includes(state.model))?.id || null; close(); load(); }
  };
  input.oninput = draw;
}
