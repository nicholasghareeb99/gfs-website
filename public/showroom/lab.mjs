// Fence Lab. Installation details come from GFS field practice (Dec 2026).
// Brochure references below are to /assets/brochure/gfs-fence-brochure.pdf.
// The animations use illustrative inputs. They are not field tests or ratings.
import { $, $$, esc, clamp, icons, reduced, gesture, digNumbers, DIG, MIX, concreteMix } from './ui.mjs';
import { webglOK } from './lab3d-ok.mjs';
import { PLACES, MONTHS, WINTERS, POSTS, frozenAt, lift } from './frost-plan.mjs';
import { sag, gateGeom, LATCH } from './gate-plan.mjs';
import { YEARS as BUILD_YEARS } from './build-plan.mjs';
import { flowField, streamlines, leanAt } from './wind-plan.mjs';
import { bends, BOX_IN, POSTS as VINYL_POSTS } from './vinyl-plan.mjs';
function showUnavailable(host) {
  host.hidden = true;
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  message.textContent = "3D view isn't available right now. Try again.";
  const panel = host.closest('.lab-live')?.querySelector('.lab-panel');
  if (panel) panel.prepend(message);
  else host.before(message);
}

export { digNumbers } from './ui.mjs';
import { visit } from './visit.mjs';
import { HELP } from './help.mjs';

let app, root, D, current = null, stop = null;

const TOOLS = [
  { id: 'dig', name: 'No-dig vs dug', line: 'See how much dirt and concrete a run of fence takes',
    how: [['tap', 'Tap <b>Pause</b>, or slide <b>Install day</b> to any moment.'], ['slide', 'Slide <b>Your fence</b> to the length of your fence.'], ['drag', 'Drag sideways on a yard to turn it. Pinch to zoom, double-tap to reset.'], ['look', 'Check the table for the bags and dirt on your length of fence.']],
    take: 'We can put the fence up the same day either way. Driven posts leave no dirt to rake out.' },
  { id: 'build', name: 'Our build vs prefab', line: 'Compare two 8 ft sections and see where trouble can start',
    how: [['slide', 'Tap <b>Pause</b>, or move the <b>Demo</b> slider to look at the damage.'], ['tap', 'Switch <b>Wood</b> or <b>Vinyl</b>, how the prefab posts are set, and a flat or sloped yard.'], ['tap', 'Tap a part in the lists below to point it out.'], ['drag', 'Drag sideways on a yard to turn it. Pinch to zoom, double-tap to reset.']],
    take: 'After storms we often see wood posts snap where they’ve started to rot. Sometimes the rails pull out of the next post over.' },
  { id: 'frost', name: 'Frost & posts', line: 'Compare three post depths as the ground freezes and thaws',
    how: [['tap', 'Pick <b>Toledo</b> or <b>Michigan</b>, and a <b>shallow</b> or <b>deep</b> freeze.'], ['look', 'Watch the top of the shallow footing rise above the orange line in the close-up.'], ['slide', 'Tap <b>Pause</b>, or slide to any <b>month</b> and <b>winter</b>.'], ['drag', 'Drag sideways on the yard to turn it. Pinch to zoom, double-tap to reset.']],
    take: 'We drive steel 48 in deep in clay. That’s 12 in past the frost depth we use in Lucas County and 6 in past it in Monroe County, Michigan.' },
  { id: 'grade', name: 'Grade Lab', line: 'Shape the yard and see where gaps can open under the fence',
    how: [['tap', 'Pick a yard with a <b>low spot</b>, a <b>hump</b> or a <b>slope</b>.'], ['tap', 'Tap <b>Smooth the top</b> to see how the fence follows the yard.'], ['drag', 'Drag <b>up or down</b> on the yard to change its shape.'], ['look', "Check the gap that's left in the close-up."]],
    take: 'We follow the grade and never step the fence. A pressure-treated 2×6 kickboard sits at ground level or just above it. Grading is separate and only done if you ask and pay for it.' },
  { id: 'gate', name: 'Gate sag', line: 'See how the gate width and brace affect the latch',
    how: [['slide', 'Move the <b>Demo</b> slider or tap <b>Play demo</b>.'], ['tap', 'Try each <b>frame</b> and both kinds of <b>gate posts</b>, and slide the <b>gate width</b>.'], ['look', 'Watch the close-up of the latch: when the rod on the gate sits too low for the latch on the post, the gate won\'t latch.'], ['drag', 'Drag sideways on a view to turn it. Pinch to zoom, double-tap to reset.']],
    take: 'On a wood gate the compression brace runs from the bottom hinge up toward the latch. We also offer a welded steel frame.' },
  { id: 'life', more: true, name: 'Lifespan', line: 'Compare planning estimates and see what to check in your yard',
    how: [['tap', 'Tap a <b>material</b> to see its planning estimate.'], ['tap', 'Flip the switches under <b>This yard</b> to match your yard.'], ['drag', 'Drag sideways to turn the 3D fence. Pinch to zoom, double-tap to reset.']],
    take: 'On wood posts, check for soft spots where the wood meets the ground. In clay we drive steel for wood privacy fences. Split rail uses mortised cedar posts.' },
  { id: 'vinyl', more: true, name: 'Vinyl walls', line: 'Compare a vinyl post on its own with one over steel',
    how: [['slide', 'Slide <b>Gust speed</b> to push on both fences.'], ['look', 'Compare the bend at the tops of the posts.'], ['drag', 'Drag sideways to turn the view. Pinch to zoom, double-tap to reset.']],
    take: 'In clay we fit the vinyl post over driven steel with adapters. In sand we set the post in concrete.' },
  { id: 'wind', more: true, name: 'Wind', line: 'How hard wind pushes on each style',
    how: [['tap', 'Pick a <b>style</b> and a <b>height</b>.'], ['slide', 'Slide <b>Gust speed</b>, or tap a speed to see the load on a line post.'], ['look', 'Compare the air behind a solid fence and an open one.'], ['drag', 'Drag sideways to turn the view. Pinch to zoom, double-tap to reset.']],
    take: 'Double the gust speed and the calculated push goes up four times. The post examples compare loads. They don’t tell you what gust your fence can take.' },
];

// Small line drawings for the Lab home cards.
const PICT = {
  dig: '<path d="M4 30h56"/><path d="M14 30v12" class="mute"/><path d="M6 30q8-11 16 0" class="mute"/><path d="M44 8v34" class="cu"/><path d="M38 5h12" class="cu"/>',
  build: '<path d="M6 40h52"/><path d="M10 40V16M26 40V16" class="mute"/><path d="M10 20l16 3M10 34l16 1" class="mute"/><path d="M36 40V14M54 40V14"/><path d="M36 18h18M36 26h18M36 34h18"/><path d="M36 14h18" class="cu"/>',
  grade: '<path d="M6 36c8-4 14 3 22 0s14-6 30-2" class="cu"/><path d="M8 14h48"/><path d="M10 14v20M24 14v21M38 14v18M52 14v19"/>',
  vinyl: '<rect x="10" y="10" width="16" height="30" rx="1"/><rect x="38" y="10" width="16" height="30" rx="1" class="cu"/><rect x="41" y="13" width="10" height="24" class="cu"/><rect x="12" y="12" width="12" height="26" class="mute"/>',
  wind: '<path d="M44 8v34"/><path d="M8 14h22M8 22h28M8 30h22" class="cu"/><path d="M30 10l4 4-4 4M36 18l4 4-4 4M30 26l4 4-4 4" class="cu"/>',
  life: '<path d="M8 38h48"/><rect x="10" y="26" width="10" height="12"/><rect x="24" y="18" width="10" height="20"/><rect x="38" y="10" width="10" height="28" class="cu"/>',
  frost: '<path d="M4 18h56"/><path d="M4 30h56" class="cu dash"/><path d="M14 10v14M30 10v18M48 10v30"/>',
  gate: '<path d="M8 8v34"/><rect x="12" y="12" width="42" height="26"/><path d="M12 38L54 12" class="cu"/>'
};

export async function init(a, el) {
  app = a; root = el; D = app.data;
  root.innerHTML = `
    <div class="lab">
      <header class="lab-head">
        <div class="lab-nav" hidden>
          <button class="btn sm" data-nav="home" aria-label="All tools">${icons.grid}<span>All tools</span></button>
          <div class="grow"></div>
          <button class="iconbtn sm" data-nav="-1" aria-label="Previous tool">${icons.back}</button>
          <span class="mono lab-count"></span>
          <button class="iconbtn sm" data-nav="1" aria-label="Next tool">${icons.next}</button>
        </div>
        <div class="eyebrow">FENCE LAB<span class="lab-eb-more"> · POSTS, PANELS AND GATES</span></div>
        <h2 id="labTitle" aria-live="polite"></h2><p id="labLine"></p>
      </header>
      <details class="lab-how" hidden><summary>${icons.help}<span>How to use</span><small></small></summary><ul class="hs-list"></ul></details>
      <div class="lab-body"></div>
      <footer class="lab-foot" hidden>
        <div class="lab-take"><div class="lab-label">Why it matters</div><p></p></div>
        <div class="lab-next"><button class="btn sm" data-nav="home" aria-label="All tools">${icons.grid}<span>All tools</span></button><button class="btn primary" data-nav="1"></button></div>
      </footer>
    </div>`;
  root.addEventListener('click', e => {
    const tile = e.target.closest('.lab-tile'); if (tile) return select(tile.dataset.tool);
    const n = e.target.closest('[data-nav]')?.dataset.nav; if (!n) return;
    if (n === 'home') return select('home');
    const i = TOOLS.findIndex(x => x.id === current);
    select(TOOLS[(i + +n + TOOLS.length) % TOOLS.length].id);
  });
}
let fromLink = false, visible = false, preset = {};
export function show(opts = {}) {
  fromLink = !!opts.fromLink; preset = { len: opts.len };
  // Tapping Lab in the dock while already in the Lab goes back to the Lab home.
  const tool = opts.tool || (opts.via === 'dock' && visible ? 'home' : current || 'home');
  visible = true; select(tool, true);
  // get the 3D engine loading while the customer is still choosing a tool
  if (!show.warmed && webglOK()) { show.warmed = true; setTimeout(() => import('./lab3d.mjs').catch(() => {}), 400); }
}
function stopTool() {
  // A failed scene cleanup must not strand the visitor on a broken tool.
  const dispose = stop;
  stop = null;
  try { dispose?.(); } catch (error) { console.warn('Fence Lab cleanup failed', error); }
}
export function hide() { visible = false; stopTool(); }
export const where = () => ({ opts: { tool: current || 'home' }, label: current && current !== 'home' ? `Fence Lab · ${TOOLS.find(x => x.id === current).name}` : 'Fence Lab', short: current && current !== 'home' ? TOOLS.find(x => x.id === current).name : 'Lab' });
export const help = () => { const t = TOOLS.find(x => x.id === current); return t ? { key: 'lab-' + t.id, extra: { title: t.name, steps: t.how, note: 'Tap <b>All tools</b> to see the other tools, or ‹ › to go to the next one.' } } : { key: 'lab-home', extra: HELP.lab }; };

const RENDER = { dig, build, grade: gradeTool, vinyl, wind, life, frost, gate };
function select(id, force) {
  if (id !== 'home' && !RENDER[id]) id = 'home';
  if (id === current && !force && (stop || id === 'home')) return;
  stopTool(); current = id;
  // Each tool gets a brand-new container: tools hang their tap handlers on it, and reusing one
  // let handlers from tools seen earlier keep firing (wrong redraws, errors, memory growth).
  // Keep the shared instructions and footer when discarding the previous tool.
  const lab = $('.lab', root);
  lab.append($('.lab-how', lab), $('.lab-foot', lab));
  const old = $('.lab-body', root), body = document.createElement('div');
  body.className = 'lab-body';
  old.replaceWith(body);
  const home = id === 'home', t = TOOLS.find(x => x.id === id), i = TOOLS.indexOf(t);
  $('.lab-nav', root).hidden = home; $('.lab-foot', root).hidden = home; $('.lab-how', root).hidden = home;
  $('#labTitle', root).textContent = home ? 'Fence Lab' : t.name;
  $('#labLine', root).textContent = home ? 'Pick a tool to compare how we set posts, build sections and hang gates.' : t.line;
  if (!home) {
    $('.lab-count', root).textContent = `${i + 1} / ${TOOLS.length}`;
    const how = $('.lab-how', root);
    $('ul', how).innerHTML = t.how.map(([g, s]) => `<li>${gesture(g)}<p>${s}</p></li>`).join('');
    $('summary small', how).textContent = `${t.how.length} steps`;
    how.open = false;
    $('.lab-take p', root).textContent = t.take;
    const nx = TOOLS[(i + 1) % TOOLS.length];
    $('.lab-next [data-nav="1"]', root).innerHTML = `<span>Next: ${esc(nx.name)}</span>${icons.next}`;
  }
  lab.classList.toggle('tool', !home);
  if (home) body.innerHTML = homeHTML();
  else { stop = RENDER[id](body) || null; liveWrap(body); if (!fromLink) visit.addLab(id); } // tools opened go in the picks summary and the share link
  root.scrollTo?.({ top: 0 }); $('.lab', root).scrollTop = 0;
  if (app.mode === 'lab') { const h = '#lab' + (home ? '' : '-' + id); if (location.hash !== h) history.replaceState(null, '', h); }
}
// Keep the stage mounted while the controls, explanation and sources scroll together.
function liveWrap(body) {
  const tool = TOOLS.find(t => t.id === current);
  const host = $('.l3d-host', body);
  if (!host) return;
  const figure = document.createElement('div'), panel = document.createElement('div');
  figure.className = 'lab-figure';
  panel.className = 'lab-panel';
  panel.tabIndex = 0;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', tool.name + ' controls and results');
  figure.append(host);
  panel.append(...body.children);
  const last = [...panel.children].filter(k => k.matches('.lab-ctl, .lab-grid, .vs-grid')).at(-1);
  const point = document.createElement('p');
  point.className = 'lab-point';
  point.innerHTML = `<b>Why it matters</b>${esc(tool.take)}`;
  (last || panel.lastElementChild).after($('.lab-how', root), point);
  panel.append($('.lab-foot', root));
  body.classList.add('lab-live');
  body.append(figure, panel);
}
function homeHTML() {
  const tile = (t, i) => `<button class="lab-card lab-tile${t.more ? ' more' : ''}" data-tool="${t.id}">
    <svg viewBox="0 0 64 48" aria-hidden="true">${PICT[t.id]}</svg>
    <span class="lt-b"><span class="mono">${String(i + 1).padStart(2, '0')}${i === 0 ? ' · START HERE' : ''}</span><b>${esc(t.name)}</b><small>${esc(t.line)}</small>
    <span class="lt-how">${[...new Set(t.how.map(h => h[0]).filter(g => g !== 'look'))].map(g => `<em>${{ tap: 'Tap', slide: 'Slide', drag: 'Drag', swipe: 'Swipe' }[g] || ''}</em>`).join('')}</span></span>${icons.next}</button>`;
  const main = TOOLS.filter(t => !t.more), more = TOOLS.filter(t => t.more);
  return `<div class="lab-label">How we build</div><div class="lab-home">${main.map((t, i) => tile(t, i)).join('')}</div>
    <div class="lab-label lab-more-h">Materials and wind</div><div class="lab-home">${more.map((t, i) => tile(t, main.length + i)).join('')}</div>`;
}
// ── shared bits ───────────────────────────────────────────────────
const fmt = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const seg = (name, opts, val) => `<div class="seg" data-name="${name}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(val)}">${esc(l)}</button>`).join('')}</div>`;
const slider = (name, label, min, max, step, val, unit = '') => `<label class="lab-slider"><span>${esc(label)} <b class="mono" data-out="${name}">${val}${unit}</b></span><input type="range" aria-label="${esc(label)}" name="${name}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
function bindSeg(el, fn) { el.addEventListener('click', e => { const b = e.target.closest('.seg button'); if (!b) return; const s = b.closest('.seg'); for (const x of s.children) x.setAttribute('aria-pressed', String(x === b)); fn(s.dataset.name, b.dataset.v); }); }
const math = (html) => `<details class="lab-math"><summary>${icons.spark}<span>Show the math and the sources</span></summary><div class="lab-math-b">${html}</div></details>`;
// Canvas that follows its box size and device pixel ratio.
function sizedCanvas(cv) {
  const g = cv.getContext('2d');
  const fit = () => { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); cv.width = Math.max(1, r.width * k); cv.height = Math.max(1, r.height * k); g.setTransform(k, 0, 0, k, 0, 0); return { w: r.width, h: r.height }; };
  return { g, fit };
}

// ═════════════════════════════════════════════════════════════════
// 1. WIND — ASCE 7 force on freestanding walls, with a flow picture
// ═════════════════════════════════════════════════════════════════
// Wind pressure and force model adapted from ASCE/SEI 7-16 §§26.10, 29.3–4
// https://doi.org/10.1061/9780784414248. Solidity, spans and lever arms are
// example inputs, not measurements of a particular product or site.
const WSTYLES = [
  { id: 'privacy', name: 'Solid privacy', note: 'We count this example as solid.', eps: () => 1, hs: [4, 5, 6, 7], bay: 8, posts: true },
  { id: 'shadowbox', name: 'Shadowbox', note: 'We count both rows together as solid for this comparison.', eps: () => 1, hs: [4, 6], bay: 8, posts: true },
  { id: 'lattice', name: 'Lattice top', note: 'We use 91% solid for this lattice top.', eps: () => .91, hs: [6], bay: 8, posts: true },
  { id: 'picket', name: 'Picket', note: 'With rails included, these examples are 73–76% solid.', eps: h => ({ 3: .76, 4: .74, 5: .73 })[h] ?? .74, hs: [3, 4, 5], bay: 8, posts: true },
  { id: 'split', name: 'Split rail', note: 'We use 20–24% solid and a 10 ft section with mortised cedar posts.', eps: h => h <= 3 ? .2 : .24, hs: [3, 4], bay: 10 },
  { id: 'alu', name: 'Aluminum', note: 'We use 20–22% solid. We set aluminum posts in concrete, 6 ft apart.', eps: h => ({ 4: .22, 5: .21, 6: .2 })[h] ?? .21, hs: [4, 5, 6], bay: 6 },
  { id: 'chain', name: 'Chain link', note: 'We use 15% for the fabric, then add the top rail and line post. We build up to 6 ft with 11.5 gauge fabric, 1⅝ in line posts and 2⅜ in ends, corners and gate posts.', eps: h => .15 + 1.37 / (12 * h) + 1.625 / 120, hs: [4, 5, 6], bay: 10, members: 'round' }
];
// Example open frameworks below 70% solidity. Small round member coefficients are an approximation.
export const OPEN_CF = { flat: [2.0, 1.8, 1.6], round: [1.2, 1.3, 1.5] };   // ε under 0.1, 0.1 to 0.29, 0.3 to 0.7
// Illustrative bending strengths and soil, not allowable loads. Short-pile
// resistance after Broms (1964), Lateral Resistance of Piles in Cohesive Soils,
// https://doi.org/10.1061/JSFEAQ.0000611. The 24 in footing is a comparison,
// not the 36 in hole used by GFS.
export const GROUND_PSF = 1500;
export const WPOSTS = {
  store: { id: 'store', name: 'New 4×4, 2 ft deep', wFt: 10 / 12, depthFt: 2, breakLbFt: 4600 * 3.5 ** 3 / 6 / 12, snaps: true },
  // the same post once rot has taken half its wood at the soil line: a square core with half the area
  // has (1/√2)³ = 35% of the bending strength
  rot: { id: 'rot', name: 'Rotten 4×4, 2 ft deep', wFt: 10 / 12, depthFt: 2, breakLbFt: 4600 * 3.5 ** 3 / 6 / 12 * Math.SQRT1_2 ** 3, snaps: true },
  gfs: { id: 'gfs', name: 'Steel, 4 ft deep', wFt: 2.375 / 12, depthFt: 4, breakLbFt: 50000 * (2.375 ** 3 - 2.185 ** 3) / 6 / 12, snaps: false }
};
// Larger-post example. GFS uses 2⅞ in OD steel at gates and on bigger fences.
export const GFS_BIG = { id: 'gfs', name: 'Steel, 4 ft deep', wFt: 2.875 / 12, depthFt: 4, breakLbFt: 50000 * (2.875 ** 3 - 2.655 ** 3) / 6 / 12, snaps: false, big: true };
export const postFor = (id, h) => id === 'gfs' && h > 6 ? GFS_BIG : WPOSTS[id];
export function postLimit(post, armFt, su = GROUND_PSF) {
  const b = post.wFt, k = 9 * su * b;
  const arm = P => armFt + 1.5 * b + .5 * P / k;                     // from the push down to where the bending is greatest
  const solve = f => { let lo = 0, hi = 50000; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return lo; };
  const tip = solve(P => 2.25 * su * b * Math.max(0, post.depthFt - 1.5 * b - P / k) ** 2 - P * arm(P));
  const bend = solve(P => post.breakLbFt - P * arm(P));
  return tip < bend ? { lb: tip, mode: 'tips' } : { lb: bend, mode: post.snaps ? 'snaps' : 'bends' };
}
// the gust at which a fence's posts give: the push grows with the square of the wind
export function failGust(o, post) {
  const one = windLoad({ ...o, V: 100 }), lim = postLimit(post, one.arm * o.h);
  return { ...lim, V: 100 * Math.sqrt(lim.lb / one.perPost) };
}
const PRESETS = [25, 58, 80, 115];
export function windLoad({ V, h, exposure, style }) {
  const Kz = exposure === 'C' ? 0.85 : 0.57, Kd = 0.85, Kzt = 1, Ke = 1, G = 0.85, Cf = 1.3;
  const q = 0.00256 * Kz * Kzt * Kd * Ke * V * V;              // psf, ASCE 7-16 Eq. 26.10-1
  const eps = clamp(style.eps(h), 0, 1), open = eps < .7;
  // 70% solid and up: a solid wall, less the ASCE 7 allowance for openings (Fig. 29.3-1, note 2)
  const red = open || eps >= .999 ? 1 : 1 - Math.pow(1 - eps, 1.5);
  // under 70% solid: open framework, force on the solid area (Fig. 29.4-1)
  const cfOpen = open ? OPEN_CF[style.members === 'round' ? 'round' : 'flat'][eps < .1 ? 0 : eps < .3 ? 1 : 2] : null;
  const net = open ? cfOpen * eps : Cf * red;                   // force coefficient on the gross area
  const p = q * G * net;                                        // psf on the gross area
  const arm = open ? .5 : .55;                                  // where the push acts, as a share of the height
  const perFt = p * h, perPost = perFt * style.bay, moment = perPost * arm * h;
  return { q, eps, red, open, cfOpen, net, arm, p, perFt, perPost, moment, Kz, Kd, G, Cf };
}

export function windAdvice(load, moving) {
  if (moving) return 'This post moves in the example. Ask about post size and depth for an exposed yard.';
  if (load.open) return 'The openings let wind through, so these posts take less push than a solid fence of the same height.';
  return load.eps === 1
    ? 'Solid fencing catches the most wind, so post size and depth matter in an open yard.'
    : 'Small gaps let some wind through. The posts still take nearly as much push as on a solid fence.';
}
function wind(body) {
  const st = { style: WSTYLES[0], h: 6, V: 58, exposure: 'B', post: 'gfs', side: 'picket' };
  body.innerHTML = `
    <div class="wind-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the fence in 3D…</div></div>
    <div class="lab-ctl vs-ctl">${slider('V', 'Gust speed', 10, 120, 1, st.V, ' mph')}
      <p class="wind-advice" id="wAdvice" aria-live="polite"></p>
      <div id="wPostW" class="wpost">${seg('wpost', Object.values(WPOSTS).map(p => [p.id, p.name]), st.post)}
        <div class="seg" data-name="wside"><button data-v="picket" aria-pressed="true">Wind on the picket side<small>boards press onto the rails</small></button><button data-v="rail" aria-pressed="false">Wind on the rail side<small>wind pulls on the nails</small></button></div></div></div>
    <div class="lab-grid">
      <div class="lab-vis"><canvas class="wind-cv" aria-label="Wind flowing over the fence"></canvas>
        <div class="wind-gauge"><div class="wg-n mono" id="wgN"></div><div class="wg-l">lb per line post</div></div>
        <div class="vis-note">Illustration from the side. Wind blows left to right.</div></div>
      <div class="lab-ctl">
        <div class="lab-label">Style</div>
        <div class="chips wrap" id="wStyle">${WSTYLES.map(s => `<button class="chip" data-s="${s.id}">${esc(s.name)}</button>`).join('')}</div>
        <p class="lab-note" id="wNote"></p>
        <div class="lab-label">Height</div><div id="wH"></div>
        <div class="chips wrap presets">${PRESETS.map(v => `<button class="chip" data-v="${v}">${v} mph</button>`).join('')}</div>
        <div class="lab-label">Yard</div>
        ${seg('exposure', [['B', 'Houses and trees around'], ['C', 'Open field']], st.exposure)}
        <div class="readouts">
          <div id="rFailW" class="wide"><b id="rFail"></b><small id="rFailS"></small></div>
          <div><b class="mono" id="rP"></b><small>lb per sq ft on the fence</small></div>
          <div><b class="mono" id="rF"></b><small>lb per running foot</small></div>
          <div class="wide"><b class="mono" id="rM"></b><small>lb·ft trying to bend a line post at the ground</small></div>
        </div>
      </div>
    </div>
    <div class="lab-card"><div class="lab-label">Same gust, closest height for each style</div><div class="wbars" id="wBars"></div></div>
    ${math(`
      <p><b>Wind pressure.</b> For a 3-second gust in mph we use q = 0.00256 × Kz × 0.85 × V² <span class="mono" id="mQ"></span>. Kz is 0.57 among houses or 0.85 in open country. We assume flat ground and sea level.</p>
      <p><b>How much fence catches the wind?</b> We multiply q by 0.85 and a force factor. For walls at least 70% solid, we use 1.3 times the factor 1 − (1 − ε)<sup>1.5</sup>, where ε is the fraction covered. Below 70% we count just the solid area and use a factor for flat or round parts. <span class="mono" id="mE"></span></p>
      <p>Multiply that pressure by height and post spacing for the load on a line post. We use 8 ft for the wood panel styles, 6 ft for aluminum and 10 ft for the split rail and chain link examples. We apply the load at 55% of the height for walls and halfway up for open fences.</p>
      <p><b>What moves first?</b> We compare the load that turns the footing with the load that breaks the wood or bends the pipe. We assume firm clay with a shear strength of 1,500 lb per square foot. Actual soil and moisture can change the result.</p>
      <p>Both 4×4 examples use a 10 in footing just 2 ft deep. We assume a 3½ in square post with a bending strength of 4,600 psi. For rot we leave half the area in a square core. Our dug line post holes are 3 ft deep.</p>
      <p>In clay we drive 2⅜ in SS20 steel 4 ft. The 7 ft example uses 2⅞ in steel. The model assumes walls of 0.095 and 0.110 in respectively and a yield strength of 50,000 psi. The pipe can start bending before it reaches the model limit.</p>
      <p>We use the same load from either side. Wind from behind the rails can pull on the fasteners. We don’t calculate nail pullout, end loads or corner loads.</p>
      <p class="src">Based on ASCE 7-16, chapters 26 and 29, and Broms’ short pile model for clay. The moving air and damage are illustrations. These estimates aren’t wind ratings.</p>`)}`;
  const cv = $('.wind-cv', body), { g, fit } = sizedCanvas(cv);
  let W = 0, H = 0, raf = 0, live = true, scene = null, field = null, fkey = '';
  const res = () => windLoad(st);
  const flow = () => { const r = res(), k = `${r.eps}|${st.h}|${st.exposure}`; if (k !== fkey) { field = flowField({ eps: r.eps, hFt: st.h, exposure: st.exposure }); fkey = k; } return field; };
  let update = () => {
    const r = res();
    $('#wNote', body).textContent = st.style.note;
    $('#wH', body).innerHTML = seg('h', st.style.hs.map(h => [h, h + ' ft']), st.h);
    $('[data-out=V]', body).textContent = st.V + ' mph';
    $('#rP', body).textContent = fmt(r.p, 1); $('#rF', body).textContent = fmt(r.perFt, 0); $('#rM', body).textContent = fmt(r.moment, 0);
    const fg = st.style.posts ? failGust(st, postFor(st.post, st.h)) : null, down = !!fg && st.V >= fg.V;
    $('#wAdvice', body).textContent = windAdvice(r, down);
    // how far it leans once the posts have given (radians): wind, weight and what holds it, balanced
    const lean = fg ? leanAt({ V: st.V, Vf: fg.V, lbAtLimit: fg.lb, armFt: r.arm * st.h, h: st.h, bay: st.style.bay, style: st.style.id, mode: fg.mode }) : 0;
    $('#wPostW', body).hidden = $('#rFailW', body).hidden = !fg;
    if (fg) {
      for (const b of $$('.seg[data-name=wpost] button', body)) {
        const P = postFor(b.dataset.v, st.h), g = failGust(st, P);
        b.innerHTML = `${esc(P.name)}<small>${st.V >= g.V ? 'Moves in demo' : 'Holds in demo'}</small>`;
        b.classList.toggle('gone', st.V >= g.V);
      }
      const how = { tips: 'the footing turns', snaps: 'the weakened wood breaks', bends: 'the pipe bends' }[fg.mode];
      $('#rFail', body).textContent = down ? 'Moves in demo' : 'Holds in demo';
      $('#rFailS', body).textContent = `In this example ${how} first. Soil and post condition matter. This isn’t a wind rating.`;
      $('#rFailW', body).classList.toggle('bad', down && fg.mode !== 'bends');
    }
    $('#wgN', body).textContent = fmt(r.perPost, 0);
    $('#mQ', body).textContent = `= ${fmt(r.q, 1)} psf at ${st.V} mph`;
    $('#mE', body).textContent = r.open ? `${st.style.name}: ε ≈ ${fmt(r.eps, 2)}, C_f ${fmt(r.cfOpen, 1)} on the solid area.` : `${st.style.name}: ε ≈ ${fmt(r.eps, 2)}, factor ${fmt(r.red, 2)}.`;
    for (const b of $$('#wStyle .chip', body)) b.setAttribute('aria-pressed', String(b.dataset.s === st.style.id));
    for (const b of $$('.presets .chip', body)) b.setAttribute('aria-pressed', String(+b.dataset.v === st.V));
    const all = WSTYLES.map(s => { const h = s.hs.reduce((a, x) => Math.abs(x - st.h) < Math.abs(a - st.h) ? x : a, s.hs[0]); return { s, h, r: windLoad({ ...st, style: s, h }) }; });
    const max = Math.max(...all.map(x => x.r.perFt), 1);
    $('#wBars', body).innerHTML = all.map(x => `<button class="wbar${x.s === st.style ? ' on' : ''}" data-s="${x.s.id}"><span class="wb-n">${esc(x.s.name)} <small>${x.h} ft</small></span><span class="wb-t"><i style="--w:${(x.r.perFt / max * 100).toFixed(1)}%"></i></span><b class="mono">${fmt(x.r.perFt)} <small>lb/ft</small></b></button>`).join('');
    if (scene) scene.set({ style: st.style.id, h: st.h, bay: st.style.bay, eps: r.eps, V: st.V, exposure: st.exposure, p: r.p, perPost: r.perPost, side: st.side, fail: fg ? { down, mode: fg.mode, frac: st.V / fg.V, V: fg.V, post: st.post, lean } : null });
  };
  body.addEventListener('click', e => {
    const s = e.target.closest('[data-s]'); if (s) { st.style = WSTYLES.find(x => x.id === s.dataset.s); if (!st.style.hs.includes(st.h)) st.h = st.style.hs.reduce((a, x) => Math.abs(x - st.h) < Math.abs(a - st.h) ? x : a, st.style.hs[0]); update(); seed(); }
    const p = e.target.closest('.presets [data-v]'); if (p) { st.V = +p.dataset.v; $('[name=V]', body).value = st.V; update(); }
  });
  bindSeg(body, (n, v) => { if (n === 'h') st.h = +v; if (n === 'exposure') st.exposure = v; if (n === 'wpost') st.post = v; if (n === 'wside') st.side = v; update(); });
  $('[name=V]', body).oninput = e => { st.V = +e.target.value; update(); };

  // ── flow picture without 3D: the same smoke lines as the 3D, side on ──
  const geo = () => { const ground = H * .8, hpx = st.h * (H * .5) / 8, fx = W * .22; return { ground, hpx, fx }; };
  let lines = [], lkey = '', T = 0;
  const seed = () => { lkey = ''; };
  const smoke = () => {
    const { hpx, fx } = geo(), F = flow(), k = fkey + '|' + W + '|' + H;
    if (k === lkey) return; lkey = k;
    lines = streamlines(F, { x0: -fx / hpx - .2, x1: (W - fx) / hpx + .2, top: (H * .8 - 8) / hpx });
  };
  // Reduce Motion (an iPhone setting) gets still smoke lines.
  const still = () => { if (W) frame(true); };
  const resize = () => { ({ w: W, h: H } = fit()); seed(); if (reduced.matches) still(); };
  const ro = new ResizeObserver(resize); ro.observe(cv);
  const frame = (once) => {
    if (scene) return;
    const { ground, hpx, fx } = geo(), r = res(), F = flow(); smoke();
    if (once !== true) T = (T + (.55 + 1.25 * st.V / 58) * 1.6 / 60) % 1000;
    g.clearRect(0, 0, W, H);
    const sky = g.createLinearGradient(0, 0, 0, ground); sky.addColorStop(0, '#0d1d31'); sky.addColorStop(1, '#13283f'); g.fillStyle = sky; g.fillRect(0, 0, W, ground);
    g.fillStyle = '#1b2c1e'; g.fillRect(0, ground, W, H - ground); g.fillStyle = '#26402a'; g.fillRect(0, ground, W, 3);
    g.lineCap = 'round'; g.lineWidth = 2;
    const X = x => fx + x * hpx, Y = z => ground - z * hpx;
    for (const L of lines) {
      const P = L.pts, swirl = L.kind === 'swirl';
      g.strokeStyle = swirl ? 'rgba(196,181,255,.25)' : 'rgba(140,199,255,.22)';
      g.beginPath(); P.forEach((p, k) => k ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke();
      // dashes the same time long, moving at the local speed
      for (let k = 1; k < P.length; k++) {
        const p = P[k], ph = ((p[2] * 1.6 - T) % 1 + 1) % 1;
        if (ph > .42) continue;
        const sp = Math.hypot(p[3], p[4]), u0 = F.U0(p[1]);
        g.strokeStyle = swirl || p[3] < -.02 ? 'rgba(196,181,255,.95)' : sp > u0 * 1.12 && p[1] > .8 && p[0] > -1 && p[0] < 4 ? 'rgba(240,168,101,.95)' : 'rgba(159,208,255,.9)';
        g.beginPath(); g.moveTo(X(P[k - 1][0]), Y(P[k - 1][1])); g.lineTo(X(p[0]), Y(p[1])); g.stroke();
      }
    }
    // the fence (dashed when it's open)
    const eps = r.eps;
    g.strokeStyle = '#d9823f'; g.lineWidth = 7; g.setLineDash(eps > .9 ? [] : [Math.max(2, eps * 10), Math.max(2, (1 - eps) * 10)]);
    g.beginPath(); g.moveTo(fx, ground); g.lineTo(fx, ground - hpx); g.stroke(); g.setLineDash([]);
    // pressure arrows on the windward face
    const n = 5, len = clamp(r.p * 1.6, 4, 46);
    g.strokeStyle = 'rgba(239,91,91,.9)'; g.fillStyle = 'rgba(239,91,91,.9)'; g.lineWidth = 2;
    for (let i = 0; i < n; i++) { const y = ground - hpx * (i + .5) / n, x = fx - 6; g.beginPath(); g.moveTo(x - len, y); g.lineTo(x, y); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y - 4); g.lineTo(x - 6, y + 4); g.fill(); }
    g.fillStyle = 'rgba(234,240,247,.85)'; g.font = '600 12px "IBM Plex Mono", monospace';
    g.textAlign = 'right'; g.fillText(`${st.h} FT`, fx - 14, ground - hpx + 4); g.textAlign = 'center';
    if (F.swirl > .5) { const tw = g.measureText('AIR ROLLS BACK').width; g.fillStyle = 'rgba(196,181,255,.95)'; g.fillText('AIR ROLLS BACK', Math.min(fx + hpx * 1.9, W - tw / 2 - 8), ground - hpx * .5); }
    if (once !== true && live && vis.on && !reduced.matches) raf = requestAnimationFrame(frame);
  };
  const vis = onScreen(cv, () => { if (live && !scene && !reduced.matches) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } });
  update(); resize(); frame();
  const upd = update; update = () => { upd(); if (reduced.matches) { if (scene) scene.still(); else still(); } };
  if (webglOK()) {
    const host = $('.wind-3d', body); host.hidden = false; $('.lab-vis', body).hidden = true;
    import('./wind3d.mjs').then(m => { if (!live) return; $('.l3d-wait', host).remove(); cancelAnimationFrame(raf); scene = m.createWindScene(host, { specs: app.live?.specs }); body.__wind = scene; update(); })
      .catch(() => { if (!live) return; showUnavailable(host); $('.lab-vis', body).hidden = false; scene = null; resize(); frame(); });
  }
  return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); vis.stop(); scene?.dispose(); scene = null; };
}

// ═════════════════════════════════════════════════════════════════
// 2. LIFESPAN — planning figures, without inventing years for individual yard conditions.
// GFS brochure pp. 9, 11, 77. PVC: Fannie Mae Form 4099 Appendix F, site improvements
// https://multifamily.fanniemae.com/media/document/pdf/appendix-f-estimated-useful-life-tables
// Wood moisture and decay: USDA Forest Products Laboratory, Wood Handbook, ch. 14
// https://research.fs.usda.gov/download/treesearch/37418.pdf
const LIFE = [
  { id: 'pt', name: 'Pressure-treated wood', range: [0, 15], upTo: true, wood: true, first: 'Look for splits in the boards and soft spots on wood posts near the ground.', src: 'GFS brochure p. 9, up to about 15 years.' },
  { id: 'wrc', name: 'Western Red Cedar', range: [15, 30], wood: true, first: 'Our standard cedar is #2 Western Red Cedar. Turning gray by itself doesn’t mean the wood is rotten.', src: 'GFS brochure pp. 9 and 11.' },
  { id: 'nwc', name: 'Northern White Cedar', range: [15, 30], wood: true, first: 'Our premium cedar is Northern White Cedar. Check the bottoms of the boards where they stay damp.', src: 'GFS brochure pp. 9 and 11.' },
  { id: 'vinyl', name: 'Vinyl', range: [25, 25], first: 'Check the bottoms of the posts for trimmer damage and see if the gate still lines up.', src: 'Fannie Mae, Appendix F. The 25 years is a planning figure for a 6 ft PVC fence.' },
  { id: 'alu', name: 'Aluminum', range: [30, 30], plus: true, first: 'Check the finish for chips and the rails for loose connections.', src: 'GFS brochure p. 77, 30 years or more.' },
  { id: 'cl', name: 'Galvanized chain link', range: [20, 30], first: 'Look for worn coating on the bottom wires, especially under mulch.', src: 'GFS brochure p. 77.' },
  { id: 'clb', name: 'Black vinyl-coated chain link', range: [25, 35], first: 'Check the bottom wire for cuts in the coating.', src: 'GFS brochure p. 77.' },
  { id: 'split', name: 'Cedar split rail', range: [15, 30], wood: true, first: 'Check the cedar posts at ground level and the pockets where the rails fit.', src: 'GFS brochure p. 77.' }
];
const LTOGGLES = [
  { id: 'seal', label: 'Wood has a finish', on: m => m.wood && m.id !== 'split', tip: 'Check the finish where rain hits the boards.' },
  { id: 'steel', label: 'Driven galvanized steel posts', on: m => m.wood && m.id !== 'split', tip: 'Check the wood boxes around the posts.' },
  { id: 'sprink', label: 'Sprinklers hit the fence', on: m => m.wood, tip: 'Aim sprinklers away from the boards.' },
  { id: 'damp', label: 'Mulch or leaves against the bottom', on: () => true, tip: 'Pull mulch and leaves back so you can see the bottom.' },
  { id: 'trim', label: 'String trimmer along the fence', on: m => !m.wood, tip: 'Look for nicks near the ground.' }
];
export function lifeEstimate(m) {
  const [low, high] = m.range;
  const label = m.plus ? low + '+' : m.upTo ? 'Up to ' + high : low === high ? String(low) : low + '–' + high;
  // A single figure gets a marker. An open-ended bar runs to the edge of the chart.
  return { label, years: m.upTo ? high : low };
}
function life(body) {
  let m = LIFE[1]; const on = new Set(['steel']);
  const MAXY = 50;
  body.innerHTML = `
    <div class="life-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the fence in 3D…</div></div>
    <div class="lab-ctl vs-ctl life-mat"><div class="chips wrap" id="lMat">${LIFE.map(x => `<button class="chip" data-m="${x.id}">${esc(x.name)}</button>`).join('')}</div></div>
    <div class="lab-grid">
      <div class="lab-vis life-vis"><div class="life-big" id="lY"><b class="mono"></b><div><span>years</span><br><small class="src"></small></div></div>
        <div class="life-axis"><p class="src life-legend">Planning estimate only. Actual life varies.</p></div><p class="lab-note" id="lFirst"></p></div>
      <div class="lab-ctl">
        <div class="lab-label">This yard</div><div class="toggles" id="lTog"></div>
        <div class="readouts one"><div><b id="lCare"></b><small>What to check</small></div></div>
      </div>
    </div>
    <div class="lab-card"><div class="lab-label">Published estimates in years</div><div class="lchart" id="lChart"></div></div>
    ${math(`<p>The years are planning estimates. The switches change what to look for in your yard. We don’t have measurements that put a number of years on each condition.</p><div id="lSrc"></div>
      <p>Wood that stays damp can decay. Check near the soil line, especially where leaves or mulch trap moisture against the wood.</p>`)}`;

  let scene = null, live = true;
  const update = () => {
    const e = lifeEstimate(m);
    scene?.set({ id: m.id, steel: m.wood && m.id !== 'split' && on.has('steel') });
    $('#lY b', body).textContent = m.upTo ? '≤' + e.years : e.label;
    $('#lY small', body).textContent = m.wood && m.id !== 'split' ? (on.has('seal') ? 'Finished' : 'Bare wood') : 'Estimate';
    $('#lFirst', body).textContent = m.first;
    $('#lCare', body).textContent = LTOGGLES.filter(x => x.on(m) && on.has(x.id)).map(x => x.tip).join(' ') || 'Check posts and connections after storms.';
    $('#lTog', body).innerHTML = LTOGGLES.filter(x => x.on(m)).map(x => `<label class="tog"><input type="checkbox" data-k="${x.id}" ${on.has(x.id) ? 'checked' : ''}><i></i><span>${esc(x.label)}</span></label>`).join('');
    for (const b of $$('#lMat .chip', body)) { b.setAttribute('aria-pressed', String(b.dataset.m === m.id));
      if (b.dataset.m === m.id) { const box = b.parentElement; if (box.scrollWidth > box.clientWidth + 4) box.scrollLeft += b.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - b.offsetWidth) / 2; } }
    $('#lChart', body).innerHTML = LIFE.map(x => `<button class="lrow${x === m ? ' on' : ''}" data-m="${x.id}"><span>${esc(x.name)}</span><span class="lr-t"><i style="left:${x.range[0] / MAXY * 100}%;width:max(2px, ${((x.plus ? MAXY : x.range[1]) - x.range[0]) / MAXY * 100}%)" class="${x.plus ? 'plus' : ''}"></i></span><b class="mono">${lifeEstimate(x).label}</b></button>`).join('');
    $('#lSrc', body).innerHTML = LIFE.map(x => `<p><b>${esc(x.name)}</b> · ${esc(x.src)}</p>`).join('');
  };
  body.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { m = LIFE.find(x => x.id === b.dataset.m); update(); } });
  body.addEventListener('change', e => { const c = e.target.closest('[data-k]'); if (c) { c.checked ? on.add(c.dataset.k) : on.delete(c.dataset.k); update(); } });
  update();
  if (webglOK()) {
    const host = $('.life-3d', body); host.hidden = false;
    import('./life3d.mjs').then(x => { if (!live) return; $('.l3d-wait', host).remove(); scene = x.createLifeScene(host, { specs: app.live?.specs }); body.__life = scene; update(); })
      .catch(() => { if (!live) return; showUnavailable(host); scene = null; });
  }
  return () => { live = false; scene?.dispose(); scene = null; };
}

// ═════════════════════════════════════════════════════════════════
// 4. FROST & POSTS — cross-section through a winter
// ═════════════════════════════════════════════════════════════════
// GFS local reference depths. Ice lenses: FHWA, Geotechnical Aspects of Pavements
// https://www.fhwa.dot.gov/engineering/geotech/pubs/05037/01.cfm
// Lift and retention are frost-plan.mjs illustration settings, not frost records.
function frost(body) {
  let place = PLACES[0], mi = 3, winters = 1, soil = 'clay', winter = WINTERS[0];
  body.innerHTML = `
    <div class="frost-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the yard in 3D…</div></div>
    <div class="lab-ctl vs-ctl">
      <div class="vs-years"><button class="btn primary" id="frPlay">Play</button>${slider('m', 'Month', 0, 5, 1, mi)}</div>
      ${slider('w', 'Winters', 1, 10, 1, winters)}
    </div>
    <div class="lab-grid">
      <div class="lab-vis"><svg class="frost-svg" viewBox="0 0 420 330" aria-label="Soil cross-section with three posts"></svg>
        <div class="vis-note">The footing moves to scale.</div></div>
      <div class="lab-ctl">
        <div class="lab-label">Where</div>${seg('place', PLACES.map(p => [p.id, p.name]), place.id)}
        <div class="lab-label">Winter</div>${seg('winter', WINTERS.map(w => [w.id, w.id === 'typical' ? 'Shallow freeze' : 'Deep freeze']), winter.id)}
        <div class="readouts one"><div><b id="fWhy"></b><small id="fWhyS"></small></div></div>
        <div class="vis-note f3d-note" hidden>The orange mark stays at ground level. The white mark follows the concrete. Only the camera zooms in.</div>
      </div>
    </div>
    ${math(`<p>We use 36 in for Lucas County and 42 in for Michigan, including Monroe County. These are reference depths. How far the ground actually freezes changes from winter to winter.</p>
      <p>In wet soil, water can collect and freeze in layers of ice that lift the ground. Frozen soil can grip a post and pull it up too. It may settle only partway back when the ground thaws.</p>
      <p>The two winters here reach half or all of the reference depth. For each foot frozen, the drawing uses ½ in of ground lift in this example. It leaves 35% of each post’s peak lift after the thaw.</p>
      <p>In this example lift starts once frost reaches more than halfway down a footing. The model holds posts still if they reach at least 4 in past the reference depth. Those are drawing rules. They can’t predict how far a post will move in your yard.</p>
      <p class="src">GFS local depths, Michigan rule R 408.30522 and North Dakota Geological Survey, Frost Heave (2011). Freeze depth, grip and the share left after thaw are illustration assumptions. The 24 and 36 in solid footings are examples. We tamp dirt over the concrete in our dug holes.</p>`)}`;
  const svg = $('.frost-svg', body);
  let scene = null;
  const update = () => {
    const mName = MONTHS[Math.round(mi)];
    $('[data-out=m]', body).textContent = mName; $('[data-out=w]', body).textContent = winters;
    const ls = POSTS.map(p => lift(p, mi, winters, place.frost, soil, winter.reach));
    if (scene) scene.set({ m: mi, winter: winters, frost: place.frost, soil, reach: winter.reach });
    else {
      const fz = frozenAt(mi, place.frost * winter.reach), ppi = 230 / 60, top = 70, gx = y => top + y * ppi;
      const xs = [64, 178, 292];
      svg.innerHTML = `
        <defs><linearGradient id="soilG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${soil === 'clay' ? '#5b4532' : '#8a7550'}"/><stop offset="1" stop-color="${soil === 'clay' ? '#3d2d20' : '#6b5a3c'}"/></linearGradient>
          <pattern id="ice" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 5h9" stroke="#bfe3ff" stroke-width="2" opacity=".55"/></pattern></defs>
        <rect x="0" y="0" width="420" height="${top}" fill="#0f2034"/>
        <rect x="0" y="${top}" width="420" height="${330 - top}" fill="url(#soilG)"/>
        ${fz.depth > fz.thawed ? `<rect x="0" y="${gx(fz.thawed)}" width="420" height="${(fz.depth - fz.thawed) * ppi}" fill="#9fd0ff" opacity=".16"/>${soil === 'clay' ? `<rect x="0" y="${gx(fz.thawed)}" width="420" height="${(fz.depth - fz.thawed) * ppi}" fill="url(#ice)"/>` : ''}` : ''}
        <line x1="0" x2="420" y1="${gx(place.frost)}" y2="${gx(place.frost)}" stroke="#8cc7ff" stroke-dasharray="6 6" stroke-width="1.5"/>
        <text x="414" y="${gx(place.frost) - 6}" text-anchor="end" class="svg-l blue halo">FROST LINE ${place.frost}″</text>
        ${fz.depth > fz.thawed ? `<text x="6" y="${gx(fz.depth) - 6}" class="svg-l halo">FROZEN TO ${Math.round(fz.depth)}″ · ${esc(mName.toUpperCase())}</text>` : `<text x="6" y="${top + 16}" class="svg-l">${esc(mName.toUpperCase())} · GROUND THAWED</text>`}
        ${POSTS.map((p, i) => { const L = ls[i].lift * ppi, x = xs[i], bot = gx(p.depthIn) - L, w = p.pipe ? 9 : 16; return `
          ${p.pipe ? '' : `<path d="M${x - 20},${gx(0) - L} L${x + 20},${gx(0) - L} L${x + 17},${bot} L${x - 17},${bot} Z" fill="#9aa3ab" opacity=".9"/>`}
          <rect x="${x - w / 2}" y="${top - 52 - L}" width="${w}" height="${(p.pipe ? bot : gx(p.postBotIn) - L) - (top - 52 - L)}" fill="${p.pipe ? '#c8d2dc' : '#a68b60'}" rx="${p.pipe ? 4 : 1}" ${p.pipe ? 'stroke="#eef3f7" stroke-width=".8"' : ''}/>
          ${L > 1.5 ? `<path d="M${x},${top - 60 - L} v-14 m-6 6 l6 -6 l6 6" stroke="#ef5b5b" stroke-width="2.2" fill="none"/>` : ''}
          <text x="${x}" y="${top - 74 - Math.min(L, 16)}" text-anchor="middle" class="svg-n">${p.pipe ? esc(p.name) : 'Concrete'}</text>
          <text x="${x}" y="${328}" text-anchor="middle" class="svg-l">${esc(p.sub)}</text>`; }).join('')}`;
    }
    const fz = frozenAt(mi, place.frost * winter.reach), up = ls.map(l => l.lift > 0);
    $('#fWhy', body).textContent = up[0] && up[1] ? 'Both footings lifted in the model' : up[0] ? 'The 24 in footing lifted' : fz.depth - fz.thawed > 1 ? 'No lift shown' : 'The ground is thawed';
    $('#fWhyS', body).textContent = `The shallow footing is up ${+ls[0].lift.toFixed(2)} in. The deeper one is up ${+ls[1].lift.toFixed(2)} in. The steel post stays put in this example.`;
  };
  bindSeg(body, (n, v) => { if (n === 'place') place = PLACES.find(p => p.id === v); if (n === 'winter') winter = WINTERS.find(w => w.id === v); update(); });
  // The winters play by themselves: one after another, with a short pause each spring, until the
  // tenth. Touching a slider or the button takes over.
  let raf = 0, live = true, playing = false, last = 0, auto = !reduced.matches, wait = 0;
  const stopPlay = (label = 'Play') => { playing = false; cancelAnimationFrame(raf); clearTimeout(wait); $('#frPlay', body).textContent = label; };
  const run = () => {
    playing = true; $('#frPlay', body).textContent = 'Pause'; last = performance.now();
    const step = now => { if (!playing || !live) return; mi = Math.min(5, mi + Math.min(now - last, 100) / 1100); last = now; $('[name=m]', body).value = Math.round(mi); update();
      if (mi >= 5) {
        if (winters >= 10) { auto = false; stopPlay('Play again'); return; }
        playing = false; wait = setTimeout(() => { if (!live || !auto) return; winters++; $('[name=w]', body).value = winters; mi = 0; update(); run(); }, 700);
        return;
      }
      raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  $('[name=m]', body).oninput = e => { auto = false; stopPlay(); mi = +e.target.value; update(); };
  $('[name=w]', body).oninput = e => { auto = false; stopPlay(); winters = +e.target.value; update(); };
  $('#frPlay', body).onclick = () => {
    if (playing || wait && auto && $('#frPlay', body).textContent === 'Pause') { auto = false; return stopPlay(); }
    if (reduced.matches) { mi = 3; $('[name=m]', body).value = 3; update(); return; }
    if (winters >= 10 && mi >= 5) { winters = 1; $('[name=w]', body).value = 1; }
    if (mi >= 5) mi = 0;
    auto = true; run();
  };
  const start = () => { if (!live || !auto || playing) return; winters = 1; $('[name=w]', body).value = 1; mi = 0; update(); run(); };
  if (webglOK()) {
    const host = $('.frost-3d', body); host.hidden = false; $('.lab-vis', body).hidden = true; $('.f3d-note', body).hidden = false;
    import('./frost3d.mjs').then(m => { if (!live) return; $('.l3d-wait', host).remove(); scene = m.createFrostScene(host, { specs: app.live?.specs }); body.__frost = scene; update(); setTimeout(start, 900); })
      .catch(() => { if (!live) return; showUnavailable(host); $('.lab-vis', body).hidden = false; $('.f3d-note', body).hidden = true; scene = null; update(); start(); });
  } else setTimeout(start, 600);
  update();
  return () => { live = false; stopPlay(); scene?.dispose(); scene = null; };
}

// ═════════════════════════════════════════════════════════════════
// 5. GATE SAG — the gate's weight on its hinges, the frame, the brace, the hinge post, frost
// ═════════════════════════════════════════════════════════════════
// Hinge force from moment balance: OpenStax, University Physics vol. 1 §12.2
// https://openstax.org/books/university-physics-volume-1/pages/12-2-examples-of-static-equilibrium
// Frame slip, creep and latch thresholds are gate-plan.mjs assumptions.
// The scenes use different internal time scales. Show progress without predicting failure dates.
function demoProgress(body, name, value) {
  const control = $(`[name=${name}]`, body);
  const progress = Math.round(value / control.max * 100) + '%';
  $(`[data-out=${name}]`, body).textContent = progress;
  control.setAttribute('aria-valuetext', progress);
}
const G_BRACES = [['none', 'No brace'], ['wrong', 'Reverse diagonal'], ['right', 'Compression brace'], ['steel', 'Welded steel']];
function gate(body) {
  const st = { w: 4, brace: 'right', post: 'steel', y: 0, playing: false };
  body.innerHTML = `
    <div class="gate-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the gate in 3D…</div></div>
    <div class="lab-ctl vs-ctl">
      <div class="vs-years"><button class="btn primary" id="gtPlay">Play demo</button>${slider('y', 'Demo', 0, 15, .05, 0)}</div>
    </div>
    <div class="lab-grid">
      <div class="lab-vis"><svg class="gate-svg" viewBox="0 0 420 300" aria-label="A wood gate on its hinges"></svg>
        <div class="vis-note">Movement shown at 4× the model estimate.</div></div>
      <div class="lab-ctl">
        ${slider('gw', 'Gate width', 3, 6, .5, st.w, ' ft')}
        <div class="lab-label">Frame</div>${seg('brace', G_BRACES, st.brace)}
        <div class="lab-label">Gate posts</div>${seg('gpost', [['wood', 'Example 4×4 in concrete'], ['steel', 'GFS 2⅞ in steel, driven']], st.post)}
        <div class="readouts">
          <div><b class="mono" id="gWt"></b><small>lb estimated gate weight</small></div>
          <div><b class="mono" id="gPull"></b><small>lb estimated pull at the top hinge</small></div>
          <div><b class="mono" id="gDrop"></b><small>estimated drop at the latch</small></div>
          <div><b id="gState"></b><small id="gStateS"></small></div>
        </div>
        <p class="vis-note g3d-note" hidden>These are estimates for the gate shown. Actual latch clearance varies.</p>
      </div>
    </div>
    ${math(`<p><b>What pulls on the hinges?</b> A wider gate puts its weight farther out. Multiply the weight by the distance from the hinges to the gate’s center of gravity, then divide by the distance between the two hinges. That gives the sideways pull at the top hinge.</p>
      <p>We use a pressure-treated 2×4 frame with a Z-brace or a welded steel frame. The wood brace slopes up from the bottom hinge so the weight squeezes the brace against the frame. Turn it around and the fasteners have to hold it in tension.</p>
      <p>Wood can shrink as it dries and joints can shift under load. The drawing holds the welded frame square so you can see how much the post alone can move the latch.</p>
      <p>We use two black butterfly hinges per wood gate leaf and a black latch on the post. In clay we drive 2⅞ in steel gate posts. In sand we set 4×6 treated posts in concrete. The 4×4 in a 30 in footing is here for comparison.</p>
      <p>The model allows for post bending, joint movement and uneven frost lift. GFS adjusts a gate that sags ¼ in. The latch misses past ${LATCH.maxIn} in of offset in this example. Loose hardware and soil movement can change that in a real yard.</p>
      <p class="src">Hinge forces follow the balance of moments in OpenStax University Physics, vol. 1, section 12.2. The demo shows how the latch can slip out of line. It can’t tell you when that will happen.</p>`)}`;
  const svg = $('.gate-svg', body);
  let scene = null, raf = 0, live = true;
  const frac = v => { const n = Math.round(Math.abs(v) * 16); if (!n) return '0'; const w = Math.floor(n / 16), r = n % 16; let f = ''; if (r) { let a = r, d = 16; while (a % 2 === 0) { a /= 2; d /= 2; } f = `${a}/${d}`; } return [w || '', f].filter(Boolean).join(' '); };
  // without 3D: the gate face-on from the rail side, movement drawn 4 times bigger
  const drawSvg = r => {
    const K = 4, ppi = 2.6, pw = st.w * 12 * ppi * .82, h = 66 * ppi, x0 = 210 - pw / 2, gy = 250, y0 = gy - 8 - h;
    const lift = [r.liftH, r.liftL].map(v => v * ppi * K), drop = r.drop * ppi * K;
    const at = (x, y) => [x, y + (x - x0) / pw * drop - lift[0]];
    const pts = [at(x0, y0), at(x0 + pw, y0), at(x0 + pw, y0 + h), at(x0, y0 + h)], P = p => p.map(v => v.toFixed(1)).join(',');
    const n = Math.max(4, Math.round(pw / 15));
    const pickets = Array.from({ length: n }, (_, i) => { const x = x0 + pw * (i + .5) / n, [tx, ty] = at(x, y0 - 10), [, by] = at(x, y0 + h + 4); return `<line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#c98a5b" stroke-width="${(pw / n - 1.5).toFixed(1)}"/>`; }).join('');
    const steel = st.brace === 'steel', frame = steel ? '#1c1e21' : '#7a4f2f';
    const brace = st.brace === 'right' || steel ? [pts[3], pts[1]] : st.brace === 'wrong' ? [pts[0], pts[2]] : null;
    const postX = [x0 - 14, x0 + pw + 14], postW = st.post === 'steel' ? 22 : 14;
    svg.innerHTML = `
      <rect x="0" y="${gy}" width="420" height="${300 - gy}" fill="#1b2c1e"/>
      ${postX.map((x, k) => `<rect x="${x - postW / 2}" y="${y0 - 22 - lift[k]}" width="${postW}" height="${gy - y0 + 22}" fill="${st.post === 'steel' ? '#b99a68' : '#8f6a46'}"/>`).join('')}
      ${pickets}
      <polyline points="${P(pts[0])} ${P(pts[1])}" stroke="${frame}" stroke-width="9" fill="none"/>
      <polyline points="${P(pts[3])} ${P(pts[2])}" stroke="${frame}" stroke-width="9" fill="none"/>
      ${steel ? `<polygon points="${pts.map(P).join(' ')}" fill="none" stroke="${frame}" stroke-width="6"/>` : ''}
      ${brace ? `<line x1="${brace[0][0].toFixed(1)}" y1="${brace[0][1].toFixed(1)}" x2="${brace[1][0].toFixed(1)}" y2="${brace[1][1].toFixed(1)}" stroke="${steel ? frame : st.brace === 'right' ? '#3ecf8e' : '#ef5b5b'}" stroke-width="7" stroke-linecap="round"/>` : ''}
      <rect x="${postX[1] - postW / 2 - 9}" y="${(y0 + h * .4 - lift[1]).toFixed(1)}" width="9" height="7" fill="#20262c"/>
      <rect x="${(x0 + pw - 10).toFixed(1)}" y="${(at(x0 + pw, y0 + h * .4)[1] + 1).toFixed(1)}" width="10" height="5" fill="#20262c"/>
      <text x="210" y="22" text-anchor="middle" class="svg-n">${st.w} ft gate · latch side ${r.drop < 1 / 32 ? 'hasn’t dropped' : 'down ' + frac(r.drop) + ' in'}</text>`;
  };
  const draw = () => {
    const r = scene ? scene.numbers() : sag(gateGeom(st.w, st.brace), st);
    $('[data-out=gw]', body).textContent = st.w + ' ft';
    demoProgress(body, 'y', st.y);
    $('#gWt', body).textContent = fmt(r.weightLb); $('#gPull', body).textContent = fmt(r.pullLb);
    $('#gDrop', body).textContent = r.drop < 1 / 32 ? '0 in' : frac(r.drop) + ' in';
    const off = r.offset;
    $('#gState', body).textContent = off < 1 / 16 ? 'Aligned in the model' : off <= LATCH.cleanIn ? 'Still latches' : off <= LATCH.maxIn ? 'Latches, but needs adjusting' : 'Won’t latch';
    $('#gStateS', body).textContent = off < 1 / 16 ? 'The rod lines up with the latch.' : `The rod on the gate now sits ${frac(off)} in lower than the latch on the post${r.liftL > .05 ? ', partly because frost has lifted the posts unevenly' : ''}.`;
    if (!scene) drawSvg(r);
  };
  const setOpt = o => { Object.assign(st, o); if (scene) scene.set({ w: st.w, brace: st.brace, post: st.post, y: st.y }); draw(); };
  const play = () => {
    if (st.playing) { st.playing = false; $('#gtPlay', body).textContent = 'Play demo'; return; }
    if (st.y >= 14.9) st.y = 0;
    if (reduced.matches) { setOpt({ y: 15 }); $('[name=y]', body).value = 15; return; }
    st.playing = true; $('#gtPlay', body).textContent = 'Pause';
    let last = performance.now();
    const step = now => { if (!st.playing || !live) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      setOpt({ y: Math.min(15, st.y + dt * 1.2) }); $('[name=y]', body).value = st.y;
      if (st.y >= 15) { st.playing = false; $('#gtPlay', body).textContent = 'Play again'; return; } raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  $('#gtPlay', body).onclick = play;
  $('[name=y]', body).oninput = e => { st.playing = false; $('#gtPlay', body).textContent = 'Play demo'; setOpt({ y: +e.target.value }); };
  $('[name=gw]', body).oninput = e => setOpt({ w: +e.target.value });
  bindSeg(body, (n, v) => { if (n === 'brace') setOpt({ brace: v }); if (n === 'gpost') setOpt({ post: v }); });
  if (webglOK()) {
    const host = $('.gate-3d', body); host.hidden = false; $('.lab-vis', body).hidden = true; $('.g3d-note', body).hidden = false;
    import('./gate3d.mjs').then(m => { if (!live) return; $('.l3d-wait', host).remove(); scene = m.createGateScene(host, { specs: app.live?.specs }); body.__gate = scene; scene.set({ w: st.w, brace: st.brace, post: st.post, y: st.y }); draw(); })
      .catch(() => { if (!live) return; showUnavailable(host); $('.lab-vis', body).hidden = false; $('.g3d-note', body).hidden = true; scene = null; draw(); });
  }
  draw();
  return () => { live = false; st.playing = false; cancelAnimationFrame(raf); scene?.dispose(); scene = null; };
}

// ═════════════════════════════════════════════════════════════════
// 0. OUR BUILD VS PREFAB — one section of each, aged year by year
// ═════════════════════════════════════════════════════════════════
// GFS field practice takes precedence over older brochure copy on fasteners
// and pipe type. Brochure pp. 6, 14 and 31 for King Plus, prefab examples
// and vinyl. Weathering and collapse are scripted in build-plan.mjs.
const GFS_PARTS = [
  { k: 'steel', n: 'Driven steel in clay', d: 'We use 8 ft galvanized SS20 posts, 2⅜ in outside diameter. We drive them 4 ft and space them 8 ft apart.' },
  { k: 'box', n: 'Wood box over steel', d: 'We nail the rails to the face of the wood box around the steel post.' },
  { k: 'plus', n: 'Extra top rail', d: 'The extra rail runs flat across the tops of the boxes behind the pickets.' },
  { k: 'rails', n: 'Three rails on 6 ft privacy', d: 'We use 3 in Paslode galvanized ring-shank nails on the rails.' },
  { k: 'pickets', n: 'Tight dog-ear pickets', d: 'Each board is a full ¾ in thick, 6 in wide and 6 ft long. We butt them together with the finished side out unless you ask otherwise.' },
  { k: 'grade', n: 'Following a slope', d: 'Where the slope gets too steep to follow cleanly, we rack the section to match the grade.' }
];
const PRE_PARTS = [
  { k: 'post', n: '4×4 wood post', d: 'Try two example depths, 2 ft in tamped dirt or 2½ ft in concrete.' },
  { k: 'staples', n: 'Typical store panel', d: 'The pickets are nailed to the rails. The panel hangs on the posts with nails or screws.' },
  { k: 'gap', n: 'Panel joints', d: 'Look where the ends of two panels meet on a post.' },
  { k: 'slope', n: 'Level panel on a slope', d: 'A level section leaves a gap at the low end. How much depends on the slope.' },
  { k: 'sag', n: 'Sag between posts', d: 'Watch the middle of the panel in this example. The drawing exaggerates the sag.' }
];
const GFS_PARTS_V = [
  { k: 'steel', n: 'Vinyl over steel in clay', d: 'We drive galvanized steel 4 ft and use adapters inside the vinyl post.' },
  { k: 'wall', n: 'Post wall', d: 'The privacy fence drawing calls for a 5 in square post with a 0.150 in wall.' },
  { k: 'uv', n: 'Vinyl finish', d: 'We leave this side white to compare the two sections. The animation doesn’t test the finish.' },
  { k: 'grade', n: 'Nominal 8 ft sections', d: 'We rack the section to follow the grade on a steep slope.' }
];
const PRE_PARTS_V = [
  { k: 'footing', n: 'Concrete footing', d: 'The example shows a 2½ ft footing. Our dug holes are 3 ft deep.' },
  { k: 'heave', n: 'Uneven lift', d: 'If frost lifts one post more than the other, the panel can twist out of square.' },
  { k: 'crack', n: 'Post at ground level', d: 'This example shows a crack near the top of the footing. The model doesn’t predict cracking.' },
  { k: 'yellow', n: 'Color change', d: 'Yellowing is drawn for comparison. We haven’t measured which finish changes color first.' },
  { k: 'slope', n: 'Stepped on a slope', d: 'Level panels on sloped ground leave a gap underneath.' }
];
// Shared scenery for the side-by-side drawings: sky, tree line, soil with stones, grass, frost.
const BLADES = Array.from({ length: 96 }, (_, i) => [((i * 37) % 7) - 3, 5 + ((i * 53) % 7)]);
function scene(id, gy, fr, G, S) {
  const gpath = `M0,${gy(0)} L380,${gy(380)} L380,460 L0,460 Z`;
  return `<defs>
    <linearGradient id="${id}sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0c2036"/><stop offset="1" stop-color="#21466b"/></linearGradient>
    <linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6b4f36"/><stop offset=".4" stop-color="#4f3a28"/><stop offset="1" stop-color="#2a1e15"/></linearGradient>
    <pattern id="${id}p" width="44" height="34" patternUnits="userSpaceOnUse"><ellipse cx="7" cy="9" rx="2.4" ry="1.6" fill="#a08c73" opacity=".55"/><ellipse cx="29" cy="5" rx="1.6" ry="1.2" fill="#2a1b10" opacity=".6"/><ellipse cx="20" cy="24" rx="3" ry="2" fill="#7d654b" opacity=".5"/><ellipse cx="38" cy="28" rx="1.4" ry="1" fill="#b39d80" opacity=".5"/><circle cx="12" cy="30" r="1" fill="#2a1b10" opacity=".5"/></pattern>
    <pattern id="${id}i" width="12" height="8" patternUnits="userSpaceOnUse"><path d="M0 4h8" stroke="#bfe3ff" stroke-width="2" opacity=".55"/></pattern>
    <pattern id="${id}g" width="16" height="64" patternUnits="userSpaceOnUse"><path d="M4 0C6 16 2 32 5 64M11 0C9 22 13 40 10 64" stroke="rgba(90,55,25,.16)" stroke-width=".7" fill="none"/></pattern>
    <linearGradient id="${id}s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>
    <linearGradient id="${id}v" x1="0" x2="1"><stop offset="0" stop-color="#d9ddda"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd4d1"/></linearGradient>
    <linearGradient id="${id}st" x1="0" x2="1"><stop offset="0" stop-color="#9aa7b3"/><stop offset=".5" stop-color="#e8eef3"/><stop offset="1" stop-color="#8b98a4"/></linearGradient>
    <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#8d959b"/><stop offset=".5" stop-color="#b9c0c4"/><stop offset="1" stop-color="#848c92"/></linearGradient>
  </defs>
  <rect width="380" height="460" fill="url(#${id}sky)"/>
  <path d="M0,${G - 40} ${Array.from({ length: 20 }, (_, i) => `Q${i * 20 + 10},${G - 70 - ((i * 29) % 23)} ${i * 20 + 20},${G - 44 - ((i * 13) % 11)}`).join(' ')} L380,${G} L0,${G} Z" fill="#0a1a2a" opacity=".75"/>
  <path d="${gpath}" fill="url(#${id})"/><path d="${gpath}" fill="url(#${id}p)"/>
  ${fr.w > .05 ? `<path d="M0,${gy(0)} L380,${gy(380)} L380,${gy(380) + fr.depth} L0,${gy(0) + fr.depth} Z" fill="url(#${id}i)" opacity="${fr.w}"/><text x="370" y="${gy(380) + fr.depth - 6}" text-anchor="end" class="svg-l blue">FROST</text>` : ''}
  <line x1="0" x2="380" y1="${G + 3 * S}" y2="${G + 3 * S}" stroke="#8cc7ff" stroke-dasharray="5 6" opacity=".55"/><text x="80" y="${G + 3 * S - 5}" class="svg-l blue">FROST LINE ~3 FT</text>
  <path d="M0,${gy(0)} L380,${gy(380)}" stroke="#3f6b33" stroke-width="4"/>
  <path d="${BLADES.map(([dx, h], i) => { const x = i * 4 + 1; return `M${x},${gy(x) + 1}q${dx * .4},${-h * .6} ${dx},${-h}`; }).join('')}" stroke="#4f8a3c" stroke-width="1.3" fill="none"/>`;
}
function build(body) {
  const st = { years: 0, set: 'concrete', slope: false, focus: null, playing: false, mat: 'wood' };
  body.innerHTML = `
    <div class="build-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the two yards in 3D…</div></div>
    <div class="vs-grid">
      <figure class="vs-card pre"><figcaption><span class="vs-tag bad" id="vsPreT">Prefab example</span><b id="vsPreB">Panel on 4×4 wood posts</b><small id="vsPreC"></small></figcaption><svg class="vs-svg" id="vsPre" viewBox="0 64 380 396"></svg><p class="vs-status" id="vsPreS"></p></figure>
      <figure class="vs-card gfs"><figcaption><span class="vs-tag good" id="vsGfsT">GFS wood</span><b id="vsGfsB">Driven steel, built board by board</b><small>Steel driven 4 ft, no concrete</small></figcaption><svg class="vs-svg" id="vsGfs" viewBox="0 64 380 396"></svg><p class="vs-status" id="vsGfsS"></p></figure>
    </div>
    <div class="lab-ctl vs-ctl">
      <div class="vs-years"><button class="btn sm primary" id="vsPlay">Play demo</button>${slider('yr', 'Demo', 0, BUILD_YEARS, .05, 0)}</div>
    </div>
    <div class="lab-ctl">
      <div class="vs-opts">
        <div><div class="lab-label">Fence</div>${seg('mat', [['wood', 'Wood'], ['vinyl', 'Vinyl']], st.mat)}</div>
        <div id="vsSet"><div class="lab-label">Prefab posts</div>${seg('set', [['dirt', 'In dirt, ~2 ft'], ['concrete', 'In concrete, ~2½ ft']], st.set)}</div>
        <div><div class="lab-label">Yard</div>${seg('slope', [['0', 'Flat'], ['1', 'Sloped']], '0')}</div>
      </div>
      <p class="vis-note-inline" id="vsNote">View from the rail side. The drawing exaggerates wear and holds one side still for comparison. The demo can’t tell you when damage will happen.</p>
    </div>
    <div class="vs-parts">
      <div class="lab-card"><div class="lab-label">Our build (tap one)</div><div class="vs-list" id="vsG"></div></div>
      <div class="lab-card"><div class="lab-label" id="vsPL">Prefab example (tap one)</div><div class="vs-list" id="vsP"></div></div>
    </div>
    ${math(`<p><b>Our wood privacy fence.</b> We use cedar or pressure-treated wood. We fasten the pickets with 1¾ in galvanized ring-shank coil nails, two per picket at each rail and three where a rail crosses a post box.</p>
      <p>In clay we drive steel. In sand we set treated 4×4 line posts and 4×6 gate posts in concrete. Steel set in concrete is an upgrade. We also set vinyl posts in concrete in sand. We rake the dirt from the holes across the yard. Driven posts leave no dirt to spread.</p>
      <p><b>What can go wrong?</b> If wood stays wet near the ground, it can decay. Frost can lift a footing unevenly. A level panel can leave a gap on a slope.</p>
      <p class="src">GFS installation details and brochure, pages 6, 14 and 31. The slider shows one possible sequence of damage. It doesn’t measure how long either fence lasts.</p>`)}`;
  const pre = $('#vsPre', body), gfs = $('#vsGfs', body);
  const S = 34, G = 300; // px per ft, ground line
  const groundY = (x) => st.slope ? G - (x - 40) * 0.16 : G; // slope rises to the right
  function frostBand(season, y) {
    const w = clamp(Math.sin(Math.PI * clamp((season - .62) / .36, 0, 1)), 0, 1);
    return { w, depth: w * 3 * S };
  }
  let draw = function () {
    const y = st.years, yi = Math.floor(y), season = y - yi, fr = y < .01 ? { w: 0, depth: 0 } : frostBand(season, y);
    // competitor post movement
    const dirt = st.set === 'dirt';
    const heave = Math.min(18, (dirt ? 1.3 : .9) * yi + (dirt ? 4 : 3) * fr.w);
    const lean = Math.min(dirt ? .07 : .04, (dirt ? .006 : .003) * y);
    const rot = clamp((y - (dirt ? 3 : 5)) / 8, 0, 1);
    const sag = clamp((y - 3) / 10, 0, 1) * 16;
    const fade = clamp(y / 6, 0, 1);
    const hl = k => st.focus === k ? ' hl' : '';
    const soil = id => scene(id, groundY, fr, G, S);
    if (st.mat === 'vinyl') return drawVinyl(y, yi, fr, hl, fade);
    // ── prefab ──
    {
      const px = [56, 324], top = G - 6 * S, tilt = (x, yy, sgn) => [x + Math.sin(lean * sgn) * (G - yy), yy - heave];
      const postW = 13, depth = (dirt ? 2 : 2.5) * S;
      let s = soil('ps');
      for (const [i, x] of px.entries()) {
        const sgn = i ? -1 : 1, gy = groundY(x);
        if (!dirt) s += `<path d="M${x - 22},${gy - heave * .6} L${x + 22},${gy - heave * .6} L${x + 16},${gy + depth - heave * .6} L${x - 16},${gy + depth - heave * .6} Z" fill="#9aa3ab" opacity=".9"/>`;
        const [tx, ty] = tilt(x, top, sgn);
        s += `<g class="part${hl('post')}"><path d="M${x - postW / 2},${gy + depth - heave} L${x + postW / 2},${gy + depth - heave} L${tx + postW / 2},${ty} L${tx - postW / 2},${ty} Z" fill="#8f7a52"/>
          <rect x="${x - postW / 2 - 1}" y="${gy - 10 - heave}" width="${postW + 2}" height="22" fill="#2b1a0e" opacity="${rot * .9}"/></g>`;
        if (rot > .6) s += `<path d="M${x + 9},${gy - 4 - heave} l10 -8" stroke="#ef5b5b" stroke-width="2"/>`;
      }
      // panel: level rectangle between posts; sags in the middle, stays level on a slope
      const x0 = 62, x1 = 318, ptop = top + 4 - heave, pbot = Math.max(groundY(x0), groundY(x1)) - 4 - heave + (st.slope ? -2 : 0);
      const lvl = st.slope ? Math.min(groundY(x0), groundY(x1)) - 6 - heave : pbot;
      const sagAt = x => sag * Math.sin(Math.PI * (x - x0) / (x1 - x0));
      const rails = [ptop + 16, (ptop + lvl) / 2, lvl - 16];
      s += `<g class="part${hl('staples')}">`;
      for (const ry of rails) s += `<path d="M${x0},${ry} Q${(x0 + x1) / 2},${ry + sag * 2} ${x1},${ry}" stroke="#a48a5c" stroke-width="7" fill="none"/>`;
      const n = 15;
      for (let i = 0; i < n; i++) { const x = x0 + 3 + (x1 - x0 - 6) * i / (n - 1), dy = sagAt(x), cup = clamp((y - 2) / 10, 0, 1) * (i % 3 === 1 ? 4 : i % 4 === 0 ? -3 : 1);
        const xl = x - 8.5 + cup, xr = x + 8.5 + cup, yt = ptop + dy, yb = lvl, e = S / 12, d = `M${xl},${yb} L${xr},${yb} L${xr},${yt + e} L${xr - e},${yt} L${xl + e},${yt} L${xl},${yt + e} Z`;
        s += `<path d="${d}" fill="${mixHex('#d4bf8f', '#9a958c', fade)}" stroke="#6f5d3b" stroke-width=".6"/><path d="${d}" fill="url(#psg)"/><path d="${d}" fill="url(#pss)"/>`;
        for (const ry of [rails[0], rails[2]]) s += `<rect x="${x - 2}" y="${ry + dy - 1}" width="4" height="2" fill="#5a5a5a"/>`; }
      s += `</g>`;
      s += `<g class="part${hl('gap')}">${px.map(x => `<rect x="${x + 6}" y="${ptop}" width="3" height="${lvl - ptop}" fill="#0f2034"/>`).join('')}</g>`;
      if (st.slope) s += `<g class="part${hl('slope')}"><path d="M${x0},${lvl + sagAt(x0)} L${x1},${lvl} L${x1},${groundY(x1)} L${x0},${groundY(x0)} Z" fill="#ef5b5b" opacity=".25"/><text x="${(x0 + x1) / 2}" y="${(lvl + groundY(x0)) / 2 + 30}" text-anchor="middle" class="svg-l red">GAP UNDER THE PANEL</text></g>`;
      if (sag > 3) s += `<g class="part${hl('sag')}"><path d="M190,${ptop - 12} v${sag + 6}" stroke="#ef5b5b" stroke-width="2"/><text x="198" y="${ptop - 2}" class="svg-l red">SAG</text></g>`;
      $('#vsPreC', body).textContent = dirt ? 'Posts about 2 ft deep in dirt' : 'Posts about 2.5 ft deep in concrete';
      pre.innerHTML = s;
      $('#vsPreS', body).innerHTML = y < .5 ? 'Looks fine the day it goes in.' : [rot > .6 ? 'Posts rotting at the ' + (dirt ? 'soil line' : 'top of the concrete') : '', heave > 4 ? 'posts pushed up and leaning' : '', sag > 3 ? 'panel sagging' : '', st.slope ? 'gap under the panel' : '', fade > .5 ? 'pickets cupping' : ''].filter(Boolean).join(' · ').replace(/^./, c => c.toUpperCase()) || 'Starting to move.';
    }
    // ── GFS ──
    {
      const px = [56, 324], top = G - 6 * S, boxTop = top + 6 + 12;
      let s = soil('gs');
      const x0 = 43, x1 = 337, g0 = groundY(x0), g1 = groundY(x1), lineAt = (x, off) => (g0 + (g1 - g0) * (x - x0) / (x1 - x0)) - off;
      const railOffs = [6 * S - 30, 3.1 * S, .7 * S];
      // pickets, seen from the back, nailed one at a time and following the ground
      s += `<g class="part${hl('pickets')}${hl('grade')}">`;
      const pw = 6 / 12 * S, n = Math.round((x1 - x0) / pw), w = (x1 - x0) / n, ear = S / 12; // 6 in dog-ear pickets, 1 in clips
      for (let i = 0; i < n; i++) { const xl = x0 + i * w, xr = xl + w, bl = lineAt(xl, 3), br = lineAt(xr, 3), tl = lineAt(xl, 6 * S - 4), tr = lineAt(xr, 6 * S - 4);
        const d = `M${xl},${bl} L${xr},${br} L${xr},${tr + ear} L${xr - ear},${tr} L${xl + ear},${tl} L${xl},${tl + ear} Z`;
        s += `<path d="${d}" fill="${mixHex('#d4bf8f', '#a8a39a', fade)}" stroke="#6f5d3b" stroke-width=".6"/><path d="${d}" fill="url(#gsg)"/><path d="${d}" fill="url(#gss)"/>`; }
      s += `</g>`;
      // steel post in the ground, wood box around it above ground
      for (const x of px) {
        const gy = groundY(x), bt = lineAt(x, 6 * S - 30) + 4;
        s += `<g class="part${hl('steel')}"><rect x="${x - 5}" y="${gy - 4}" width="10" height="${4 * S + 4}" rx="2" fill="#c8d2dc" stroke="#eef3f7" stroke-width=".8"/><text x="${x}" y="${gy + 4 * S + 16}" text-anchor="middle" class="svg-l">4 FT</text></g>
          <g class="part${hl('box')}"><rect x="${x - 14}" y="${bt}" width="28" height="${gy - bt}" fill="${mixHex('#b99a68', '#a29d93', fade * .7)}" stroke="#5e4c30" stroke-width="1.2"/><line x1="${x}" x2="${x}" y1="${bt + 3}" y2="${gy - 2}" stroke="#5e4c30" stroke-width=".8" opacity=".6"/></g>`;
      }
      // rails run across the face of the boxes, nailed with 3 in galvanized nails
      s += `<g class="part${hl('rails')}">${railOffs.map(o => `<line x1="${x0}" y1="${lineAt(x0, o)}" x2="${x1}" y2="${lineAt(x1, o)}" stroke="#a48a5c" stroke-width="10"/>${px.map(x => `<circle cx="${x - 6}" cy="${lineAt(x, o)}" r="1.8" fill="#d7dde3"/><circle cx="${x + 6}" cy="${lineAt(x, o)}" r="1.8" fill="#d7dde3"/>`).join('')}`).join('')}</g>`;
      // the flat 2x4 that lies across the tops of the boxes
      s += `<g class="part plus${hl('plus')}"><line x1="${x0 - 14}" y1="${lineAt(x0, 6 * S - 30) - 12}" x2="${x1 + 14}" y2="${lineAt(x1, 6 * S - 30) - 12}" stroke="#d9823f" stroke-width="7"/><text x="190" y="${lineAt(190, 6 * S) - 18}" text-anchor="middle" class="svg-plus">Extra top rail</text></g>`;
      gfs.innerHTML = s;
      $('#vsGfsS', body).textContent = y < .5 ? 'Straight on day one.' : fade > .5 ? 'Wood shown weathering to gray.' : 'Posts held straight for comparison.';
    }
    demoProgress(body, 'yr', st.years);
    for (const b of $$('.vs-item', body)) b.classList.toggle('on', b.dataset.k === st.focus);
  };
  let raf = 0, live = true;
  const play = () => {
    if (st.playing) { st.playing = false; $('#vsPlay', body).textContent = 'Play demo'; return; }
    if (st.years >= BUILD_YEARS - .1) st.years = 0;
    st.playing = true; $('#vsPlay', body).textContent = 'Pause';
    let last = performance.now();
    const step = now => { if (!st.playing || !live) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      st.years = Math.min(BUILD_YEARS, st.years + dt * (reduced.matches ? 4 : 1.5)); $('[name=yr]', body).value = st.years; draw();
      if (st.years >= BUILD_YEARS) { st.playing = false; $('#vsPlay', body).textContent = 'Play again'; return; } raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  $('#vsPlay', body).onclick = play;
  $('[name=yr]', body).oninput = e => { st.playing = false; $('#vsPlay', body).textContent = 'Play demo'; st.years = +e.target.value; draw(); };
  bindSeg(body, (n, v) => { if (n === 'set') st.set = v; if (n === 'slope') st.slope = v === '1'; if (n === 'mat') { st.mat = v; lists(); } draw(); });
  lists();
  body.addEventListener('click', e => { const b = e.target.closest('.vs-item'); if (!b) return; st.focus = st.focus === b.dataset.k ? null : b.dataset.k; draw(); });
  function lists() {
    const v = st.mat === 'vinyl', G1 = v ? GFS_PARTS_V : GFS_PARTS, P1 = v ? PRE_PARTS_V : PRE_PARTS;
    $('#vsG', body).innerHTML = G1.map((p, i) => `<button class="vs-item" data-k="${p.k}"><i>${i + 1}</i><span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span></button>`).join('');
    $('#vsP', body).innerHTML = P1.map((p, i) => `<button class="vs-item bad" data-k="${p.k}"><i>${String.fromCharCode(65 + i)}</i><span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span></button>`).join('');
    $('#vsPL', body).textContent = v ? 'Concrete example (tap one)' : 'Prefab example (tap one)';
    $('#vsPreT', body).textContent = v ? 'Vinyl example' : 'Prefab example'; $('#vsPreB', body).textContent = v ? 'Vinyl post in concrete' : 'Panel on 4×4 wood posts';
    $('#vsGfsT', body).textContent = v ? 'GFS vinyl' : 'GFS wood'; $('#vsGfsB', body).textContent = v ? 'Vinyl over driven steel' : 'Driven steel, built board by board';
    $('#vsSet', body).hidden = v; st.focus = null;
  }
  // Vinyl: example set in concrete vs vinyl over a driven steel post.
  function drawVinyl(y, yi, fr, hl, fade) {
    const soil = id => scene(id, groundY, fr, G, S), top = G - 6 * S, px = [56, 324], depth = 2.5 * S;
    // competitor: each footing lifts a different amount every winter; posts tip; the panel racks
    const h1 = Math.min(16, 1.1 * yi + 3 * fr.w), h2 = Math.min(10, .55 * yi + 1.6 * fr.w), hv = [h1, h2];
    const lean = [Math.min(.05, .0045 * y), -Math.min(.03, .0025 * y)];
    const crack = clamp((y - 4) / 6, 0, 1), yellow = clamp(y / 10, 0, 1);
    let s = soil('pv');
    const pw = 17;
    const topOf = i => { const x = px[i], gy = groundY(x); return [x + Math.sin(lean[i]) * (gy - top), top - hv[i]]; };
    for (const [i, x] of px.entries()) {
      const gy = groundY(x), h = hv[i];
      s += `<g class="part${hl('footing')}${hl('heave')}"><path d="M${x - 20},${gy - h} L${x + 20},${gy - h} L${x + 25},${gy + depth - h} L${x - 25},${gy + depth - h} Z" fill="url(#pvc)" stroke="#6f777d"/></g>`;
      const [tx, ty] = topOf(i);
      s += `<g class="part${hl('crack')}"><path d="M${x - pw / 2},${gy + depth * .8 - h} L${x + pw / 2},${gy + depth * .8 - h} L${tx + pw / 2},${ty} L${tx - pw / 2},${ty} Z" fill="${mixHex('#ffffff', '#efe3bd', yellow)}" stroke="#aab3b0"/>
        <rect x="${tx - pw / 2 - 2}" y="${ty - 6}" width="${pw + 4}" height="7" rx="2" fill="${mixHex('#f7f7f5', '#ece0b8', yellow)}" stroke="#aab3b0"/>
        ${crack > .05 ? `<path d="M${x - pw / 2 + 2},${gy - h - 2} l4,-6 l-3,-5 l5,-7 l-2,-6" stroke="#ef5b5b" stroke-width="${1 + crack}" fill="none" opacity="${crack}"/>` : ''}</g>`;
    }
    // panel hangs between the two posts at their (different) heights
    const [ta, tb] = [topOf(0), topOf(1)], xa = ta[0] + pw / 2, xb = tb[0] - pw / 2;
    const ya = ta[1] + 10, yb = tb[1] + 10, panelH = 6 * S - 26;
    const lvlA = ya + panelH, lvlB = yb + panelH;
    s += `<g class="part${hl('yellow')}"><path d="M${xa},${ya} L${xb},${yb} L${xb},${lvlB} L${xa},${lvlA} Z" fill="${mixHex('#fbfbf9', '#efe3bd', yellow)}"/>`;
    for (let k = 1; k < 14; k++) { const t = k / 14, x = xa + (xb - xa) * t; s += `<line x1="${x}" y1="${ya + (yb - ya) * t + 14}" x2="${x}" y2="${lvlA + (lvlB - lvlA) * t - 12}" stroke="rgba(150,140,110,.45)" stroke-width=".8"/>`; }
    for (const off of [0, panelH - 12]) s += `<path d="M${xa},${ya + off} L${xb},${yb + off} L${xb},${yb + off + 12} L${xa},${ya + off + 12} Z" fill="${mixHex('#f2f3f1', '#e6d9b2', yellow)}" stroke="rgba(150,150,140,.6)"/>`;
    s += `</g>`;
    if (st.slope) s += `<g class="part${hl('slope')}"><path d="M${xa},${lvlA} L${xb},${lvlB} L${xb},${groundY(xb)} L${xa},${groundY(xa)} Z" fill="#ef5b5b" opacity=".25"/><text x="190" y="${(lvlA + groundY(xa)) / 2 + 24}" text-anchor="middle" class="svg-l red">GAP UNDER THE PANEL</text></g>`;
    else if (y > .5) { const ga = groundY(xa) - lvlA, gb = groundY(xb) - lvlB; if (Math.max(ga, gb) > 3) s += `<path d="M${xa},${lvlA} L${xb},${lvlB} L${xb},${groundY(xb)} L${xa},${groundY(xa)} Z" fill="#ef5b5b" opacity=".22"/>`; }
    pre.innerHTML = s;
    $('#vsPreC', body).textContent = 'Example with 2½ ft footings';
    $('#vsPreS', body).textContent = y < .5 ? 'Looks fine the day it goes in.' : [h1 > 4 ? 'Footings lifting by different amounts, panel racking' : '', crack > .4 ? 'post cracking at the concrete' : '', yellow > .5 ? 'vinyl yellowing' : '', st.slope ? 'gap under the panel' : ''].filter(Boolean).join(' · ').replace(/^./, c => c.toUpperCase()) || 'Starting to move.';
    // GFS: vinyl over a driven steel post, following the ground
    let g2 = soil('gv');
    const x0 = 56 + pw / 2, x1 = 324 - pw / 2, b0 = groundY(x0) - 6, b1 = groundY(x1) - 6, tt0 = b0 - (6 * S - 26), tt1 = b1 - (6 * S - 26);
    g2 += `<g class="part${hl('grade')}${hl('uv')}"><path d="M${x0},${tt0} L${x1},${tt1} L${x1},${b1} L${x0},${b0} Z" fill="#fdfdfb"/>`;
    for (let k = 1; k < 14; k++) { const t = k / 14, x = x0 + (x1 - x0) * t; g2 += `<line x1="${x}" y1="${tt0 + (tt1 - tt0) * t + 14}" x2="${x}" y2="${b0 + (b1 - b0) * t - 12}" stroke="rgba(140,150,160,.45)" stroke-width=".8"/>`; }
    for (const off of [0, 6 * S - 38]) g2 += `<path d="M${x0},${tt0 + off} L${x1},${tt1 + off} L${x1},${tt1 + off + 12} L${x0},${tt0 + off + 12} Z" fill="#f2f3f1" stroke="rgba(140,150,160,.6)"/>`;
    g2 += `</g>`;
    for (const x of px) {
      const gy = groundY(x), ptop = gy - 6 * S - 4;
      g2 += `<g class="part${hl('steel')}"><rect x="${x - 5}" y="${ptop + 20}" width="10" height="${gy - ptop - 20 + 4 * S}" rx="2" fill="url(#gvst)" stroke="#eef3f7" stroke-width=".6"/><text x="${x}" y="${gy + 4 * S + 16}" text-anchor="middle" class="svg-l">4 FT</text></g>
        <g class="part${hl('wall')}"><rect x="${x - pw / 2}" y="${ptop}" width="${pw}" height="${gy - ptop}" fill="url(#gvv)" stroke="#aab3b0" opacity=".9"/>
        <rect x="${x - pw / 2 + 2}" y="${gy - 2.2 * S}" width="${pw - 4}" height="${1.6 * S}" rx="2" fill="#0f2034" opacity=".55"/><rect x="${x - 5}" y="${gy - 2.2 * S}" width="10" height="${1.6 * S}" fill="url(#gvst)"/><rect x="${x - 7.5}" y="${gy - 2.2 * S + 6}" width="15" height="7" rx="1.5" fill="#5d6a76"/><rect x="${x - 7.5}" y="${gy - .6 * S - 13}" width="15" height="7" rx="1.5" fill="#5d6a76"/>
        <rect x="${x - pw / 2 - 2}" y="${ptop - 6}" width="${pw + 4}" height="7" rx="2" fill="#f7f7f5" stroke="#aab3b0"/></g>`;
    }
    g2 += `<text x="190" y="${G - 6 * S - 22}" text-anchor="middle" class="svg-l">CUTAWAY: STEEL POST AND ADAPTERS INSIDE</text>`;
    gfs.innerHTML = g2;
    $('#vsGfsS', body).textContent = y < .5 ? 'Straight on day one.' : 'Finish held white for comparison.';
    demoProgress(body, 'yr', st.years);
    for (const b of $$('.vs-item', body)) b.classList.toggle('on', b.dataset.k === st.focus);
  }
  // The yards in 3D, with the Executive App's own models; the drawings stay for devices without 3D.
  let yard3d = null;
  const draw2 = draw;
  draw = () => {
    if (!yard3d) return draw2();
    yard3d.set({ y: st.years, mat: st.mat, set: st.set, slope: st.slope }); yard3d.focus(st.focus);
    demoProgress(body, 'yr', st.years);
    for (const b of $$('.vs-item', body)) b.classList.toggle('on', b.dataset.k === st.focus);
  };
  if (webglOK()) {
    const host = $('.build-3d', body); host.hidden = false; $('.vs-grid', body).hidden = true;
    $('#vsNote', body).textContent = 'View from the rail side. The animation holds our posts still and shows possible damage on the other side. The demo can’t tell you when damage will happen.';
    import('./build3d.mjs').then(m => { if (!live) return; $('.l3d-wait', host).remove(); yard3d = m.createBuildScene(host, { specs: app.live?.specs }); body.__build = yard3d; draw();
      // the years start rolling by themselves; touching the slider or the button takes over
      setTimeout(() => { if (live && !st.playing && st.years === 0 && !reduced.matches) play(); }, 1400); })
      .catch(() => { if (!live) return; showUnavailable(host); $('.vs-grid', body).hidden = false; yard3d = null; draw(); });
  }
  draw();
  return () => { live = false; st.playing = false; cancelAnimationFrame(raf); yard3d?.dispose(); yard3d = null; };
}
function mixHex(a, b, t) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join('');
}

// ═════════════════════════════════════════════════════════════════
// 6. VINYL WALLS — section properties of a 5×5 post, .150 vs .135 wall
// ═════════════════════════════════════════════════════════════════
// The Lab scenes use Kingston. Rafab Kingston Privacy Fence CAD, 4/13/2020,
// https://rafabinc.com/wp-content/uploads/2023/04/kingston.pdf
// POST 5 × 5 × .150 wall. Nominal 8 × 6 ft section, finishes 90.5 × 70 in.
// The .135 comparison is illustrative (GFS brochure p. 31). Cantilever bending:
// MIT 2.002 lecture 2, https://ocw.mit.edu/courses/2-002-mechanics-and-materials-ii-spring-2004/bc25a56b5a91ad29ca5c7419616686f7_lec2.pdf
// vinyl-plan.mjs assumes fixed bases and full coupling over the steel height.
export function tube(b, t) { const i = b - 2 * t; return { A: b * b - i * i, I: (b ** 4 - i ** 4) / 12 }; }
// Runs an animation only while its picture is on screen (saves the iPad's battery when you scroll down to read).
function onScreen(el, resume) {
  const s = { on: true }; const io = new IntersectionObserver(([e]) => { const was = s.on; s.on = e.isIntersecting; if (s.on && !was) resume(); }); io.observe(el);
  s.stop = () => io.disconnect(); return s;
}
function vinyl(body) {
  const B = BOX_IN, reinforcedWall = VINYL_POSTS.gfs.wall, exampleWall = VINYL_POSTS.big.wall;
  let V = 58, wob = 0, raf = 0, live = true, scene = null;
  const h = tube(B, reinforcedWall), g = tube(B, exampleWall), stiff = h.I / g.I, more = h.A / g.A;
  body.innerHTML = `
    <div class="vinyl-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the posts in 3D…</div></div>
    <div class="lab-ctl vs-ctl">${slider('V', 'Gust speed', 20, 90, 1, V, ' mph')}</div>
    <div class="lab-grid">
      <div class="lab-vis"><svg class="vinyl-svg" viewBox="0 0 420 330" aria-label="Two vinyl posts bending in the wind"></svg>
        <div class="vis-note">Walls drawn thicker so you can see the difference. Bend shown at twice the calculated size.</div></div>
      <div class="lab-ctl">
        <div class="readouts">
          <div><b class="mono" id="vBig"></b><small>estimated bend at top, vinyl alone</small></div>
          <div><b class="mono" id="vGfs"></b><small>estimated bend at top, vinyl over steel</small></div>
          <div><b class="mono">${fmt((stiff - 1) * 100, 0)}%</b><small>more bending stiffness from the thicker wall alone</small></div>
          <div><b class="mono" id="vLoad"></b><small>lb estimated push on a 6 ft × 8 ft section</small></div>
        </div>
        <svg class="vinyl-sec" viewBox="0 0 320 150" aria-label="The two posts cut across at the ground"></svg>
        <p class="lab-note">The privacy fence drawing shows a 5 in square post with a 0.150 in wall. The 0.135 in wall on the other 5 in post is a typical example. The percentage compares the walls alone. The bend includes the steel.</p>
      </div>
    </div>
    ${math(`<p><b>Wall thickness.</b> For the same vinyl, bending stiffness depends on the shape of the cross section. For a square tube with outside width b and wall t, I = [b⁴ − (b − 2t)⁴] ÷ 12. At 0.135 in we get ${fmt(g.I, 2)} in⁴. At 0.150 in we get ${fmt(h.I, 2)} in⁴, with about ${fmt((more - 1) * 100)}% more vinyl per foot.</p>
      <p><b>Wind.</b> The drawing lists a finished panel 90½ in wide and 70 in tall. For the wind estimate we use the full nominal 8 ft by 6 ft section among houses. The rails share the push so it acts 55% of the way up.</p>
      <p><b>Support.</b> Both bases stay fixed. One post bends on its own. On the other we assume the vinyl and a 2⅜ in steel post with an assumed 0.095 in wall bend together for the first 4 ft above ground. Above that only the vinyl bends.</p>
      <p>We calculate curvature as bending moment divided by stiffness (E × I). We use about 392,000 psi for vinyl and 29 million psi for steel. Real soil, connections and materials vary.</p>
      <p class="src">Post dimensions from the privacy fence drawing dated April 13, 2020. The thinner wall is an example. The calculation compares two setups. It doesn’t rate either fence for wind.</p>`)}`;
  const svg = $('.vinyl-svg', body), sec = $('.vinyl-sec', body);
  // the two posts cut across at the ground, walls drawn 4 times thicker so the difference shows
  sec.innerHTML = [[80, exampleWall, false, 'EXAMPLE .135 IN'], [240, reinforcedWall, true, '.150 IN + STEEL']].map(([cx, t, steel, lab]) => {
    const s = B * 15, w = t * 15 * 4, y = 12;
    return `<rect x="${cx - s / 2}" y="${y}" width="${s}" height="${s}" fill="#eef0f1"/><rect x="${cx - s / 2 + w}" y="${y + w}" width="${s - 2 * w}" height="${s - 2 * w}" fill="#0f2034"/>
      ${steel ? `<circle cx="${cx}" cy="${y + s / 2}" r="${2.375 / 2 * 15}" fill="#9fb0bd"/><circle cx="${cx}" cy="${y + s / 2}" r="${(2.375 / 2 - .095 * 2) * 15}" fill="#0f2034"/>` : ''}
      <text x="${cx}" y="${y + s + 18}" text-anchor="middle" class="svg-l">${lab}</text>`;
  }).join('') + `<text x="160" y="128" text-anchor="middle" class="svg-l" opacity=".7">CUT ACROSS AT THE GROUND</text><text x="160" y="144" text-anchor="middle" class="svg-l" opacity=".7">WALLS DRAWN 4× THICKER</text>`;
  const draw = () => {
    const load = windLoad({ V, h: 6, exposure: 'B', style: WSTYLES[0] });
    $('[data-out=V]', body).textContent = V + ' mph'; $('#vLoad', body).textContent = fmt(load.perPost, 0);
    if (scene) {
      const r = scene.set({ V, perPost: load.perPost });
      $('#vBig', body).textContent = fmt(r.big.top, 1) + ' in'; $('#vGfs', body).textContent = fmt(r.gfs.top, 1) + ' in';
      return;
    }
    // without 3D: the same beam numbers, drawn twice as big as life (the posts are 2.3 px to the inch)
    const r = bends(load.perPost), k = 2.3 * 2 * (reduced.matches ? 1 : 1 + .08 * Math.sin(wob));
    $('#vBig', body).textContent = fmt(r.big.top, 1) + ' in'; $('#vGfs', body).textContent = fmt(r.gfs.top, 1) + ' in';
    const post = (x, bend, t, label, good) => {
      const top = 70, gy = 250, tipX = x + bend;
      const sec = (cx, cy) => { const s = B * 8, w = t * 8 * 6; return `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" fill="${good ? '#f4f6f8' : '#e6e8ea'}"/><rect x="${cx - s / 2 + w}" y="${cy - s / 2 + w}" width="${s - 2 * w}" height="${s - 2 * w}" fill="#0f2034"/>${good ? `<circle cx="${cx}" cy="${cy}" r="9.5" fill="none" stroke="#9fb0bd" stroke-width="2.4"/>` : ''}`; };
      return `<path d="M${x - 11},${gy} Q${x - 11},${(gy + top) / 2} ${tipX - 11},${top} L${tipX + 11},${top} Q${x + 11},${(gy + top) / 2} ${x + 11},${gy} Z" fill="${good ? '#f4f6f8' : '#e6e8ea'}" stroke="#9aa8b6"/>
        <rect x="${tipX - 13}" y="${top - 8}" width="26" height="8" rx="2" fill="${good ? '#f4f6f8' : '#e6e8ea'}" stroke="#9aa8b6"/>
        ${bend > 1 ? `<path d="M${x},${top - 18} h${bend}" stroke="${good ? '#3ecf8e' : '#ef5b5b'}" stroke-width="2"/><path d="M${x + bend},${top - 22} v8" stroke="${good ? '#3ecf8e' : '#ef5b5b'}" stroke-width="2"/>` : ''}
        ${sec(x, gy + 40)}
        <text x="${x}" y="${gy + 78}" text-anchor="middle" class="svg-n">${label}</text>
        <text x="${x}" y="${gy + 94}" text-anchor="middle" class="svg-l">${t.toFixed(3).replace(/^0/, '')}″ WALL</text>`;
    };
    svg.innerHTML = `<rect width="420" height="250" fill="#0f2034"/><rect y="250" width="420" height="80" fill="#1b2c1e"/>
      ${post(120, r.big.top * k, exampleWall, 'Vinyl alone', false)}${post(300, r.gfs.top * k, reinforcedWall, 'GFS over steel', true)}
      <text x="210" y="34" text-anchor="middle" class="svg-big">${V} mph →</text>`;
  };
  const tick = () => { wob += .08; draw(); if (live && !scene && vis.on && !reduced.matches) raf = requestAnimationFrame(tick); };
  const vis = onScreen($('.vinyl-svg', body), () => { if (live && !scene && !reduced.matches) { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } });
  $('[name=V]', body).oninput = e => { V = +e.target.value; if (reduced.matches || scene) draw(); };
  if (webglOK()) {
    const host = $('.vinyl-3d', body); host.hidden = false; $('.lab-vis', body).hidden = true;
    import('./vinyl3d.mjs').then(m => { if (!live) return; $('.l3d-wait', host).remove(); scene = m.createVinylScene(host, { specs: app.live?.specs }); body.__vinyl = scene; cancelAnimationFrame(raf); draw(); })
      .catch(() => { if (!live) return; showUnavailable(host); $('.lab-vis', body).hidden = false; scene = null; tick(); });
  }
  tick();
  return () => { live = false; cancelAnimationFrame(raf); vis.stop(); scene?.dispose(); scene = null; };
}

// Grade Lab lives in its own file; it loads the first time it's opened.
function gradeTool(body) {
  let stopFn = null, gone = false;
  body.innerHTML = '<div class="lab-loading" role="status">Loading Grade Lab…</div>';
  import('./gradelab.mjs').then(m => {
    if (gone || current !== 'grade') return;
    body.replaceChildren();
    stopFn = m.grade(body, { seg, bindSeg, math, fmt, specs: app.live?.specs });
    liveWrap(body);
  }).catch(() => {
    if (!gone) body.innerHTML = '<p role="status">Grade Lab could not load. Tap All tools and try again.</p>';
  });
  return () => { gone = true; stopFn?.(); };
}

// ── No-dig vs dug ────────────────────────────────────────────────
const { line: LINE_BAGS, lb: BAG_LB, ft3: BAG_FT3 } = MIX;
export { concreteMix };
export function linePostEstimate(lengthFt) {
  const estimate = digNumbers(lengthFt);
  return { ...estimate, concFt3: LINE_BAGS * BAG_FT3 };
}
// Cone volume = π r² h / 3. A slope of 0.7 is approximately 35 degrees.
export function spoilPile(looseFt3) {
  const radius = Math.cbrt(3 * looseFt3 / (Math.PI * .7));
  return { radius, height: radius * .7 };
}
function dig(body) {
  const st = { len: preset.len ? clamp(Math.round(preset.len / 10) * 10, 40, 2000) : 150, p: 0, playing: false };
  body.innerHTML = `
    <div class="dig-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the two yards in 3D…</div></div>
    <div class="vs-grid">
      <figure class="vs-card pre"><figcaption><span class="vs-tag bad">Dug &amp; concrete</span><b>Holes dug, posts set in concrete</b><small>Dirt tamped on top</small></figcaption>
        <svg class="vs-svg dig-a" viewBox="0 36 380 214" role="img" aria-label="A crew digging post holes and setting posts in concrete"></svg><p class="vs-status" id="dgA"></p></figure>
      <figure class="vs-card gfs"><figcaption><span class="vs-tag good">GFS no-dig</span><b>Steel posts driven 4 ft</b><small>No holes, no concrete</small></figcaption>
        <svg class="vs-svg dig-b" viewBox="0 36 380 214" role="img" aria-label="Steel posts driven into the ground with no digging"></svg><p class="vs-status" id="dgB"></p></figure>
    </div>
    <div class="lab-ctl vs-ctl">
      <div class="vs-years"><button class="btn primary" id="dgPlay">Play install day</button>${slider('p', 'Install day', 0, 100, 1, 0, '%')}</div>
      ${slider('len', 'Your fence', 40, Math.max(400, st.len), 10, st.len, ' ft')}
    </div>
    <div class="lab-card dig-sum">
      <div class="lab-label">A <span id="dgLen"></span> straight run without gates</div>
      <div class="dig-t" role="table">
        <div class="dig-h" role="row"><span></span><span class="bad">Dug</span><span class="good">GFS no-dig</span></div>
        <div role="row"><span>Dirt to rake out</span><b id="dgDirt"></b><b class="g">None</b></div>
        <div role="row"><span>Regular mix in ${BAG_LB} lb bags</span><b id="dgConc"></b><b class="g">None</b></div>
        <div role="row"><span>Holes dug in the lawn</span><b id="dgHoles"></b><b class="g">0</b></div>
        <div role="row"><span>In winter</span><b>Protect fresh concrete from freezing</b><b class="g">We drive even in frozen ground</b></div>
      </div>
    </div>
    <div class="lab-card">
      <div class="lab-label">How much dirt we rake out</div>
      <svg class="dig-pile" viewBox="0 0 380 170" role="img" aria-label="The dirt from every post hole in one pile, next to a 6 foot person"></svg>
      <p class="lab-note" id="dgPileT"></p>
      <div class="dig-barrows" id="dgBar" aria-hidden="true"></div>
      <p class="lab-note">We show one pile for scale. Whenever we dig post holes, we rake the extra dirt out across the yard. No-dig leaves no dirt behind. We only grade the yard if you ask for it and pay for it separately.</p>
    </div>
    ${math(`<p><b>One line post.</b> We dig a hole 10 in across and 36 in deep. Before the post goes in, that’s π × 5² × 36 ÷ 1,728 = <span class="mono" id="mH"></span> cu ft.</p>
      <p>We use regular 60 lb concrete mix. The bag lists a yield of about ${fmt(BAG_FT3, 2)} cu ft. We use two bags around a treated 4×4 line post (about ${fmt(concreteMix(1).mixFt3, 2)} cu ft).</p>
      <p>At a gate we dig 12 in across and 36 in deep for a treated 4×6. Three bags make about ${fmt(concreteMix(0, 1).mixFt3, 2)} cu ft. We tamp dirt over the concrete. Galvanized steel in concrete is an upgrade.</p>
      <p><b>Bag count.</b> We count one post every 8 ft or less plus the other end post. This straight run uses the line post count throughout. That’s about <span id="dgMix"></span> cu ft of concrete. GFS crews count bags by post. The drawing uses an approximate fill height. Actual holes vary.</p>
      <p><b>Dirt to rake out.</b> We figure the concrete comes about three quarters of the way up. That leaves about 9 in for dirt around a post 3½ in square. <span id="dgSpoil"></span> For this estimate we allow 30% more volume once dug, 110 lb per cubic foot before digging and 6 cubic feet per wheelbarrow. Soil and loads vary.</p>
      <p class="src">Hole sizes and bag counts come from GFS crews. The dirt allowance is an estimate. The pile shows a cone about 35° from level beside a 6 ft person for scale. The dotted line marks the 36 in Lucas County frost depth. We drive galvanized steel 4 ft deep, 8 ft apart except for shorter end sections. The pipe is 2⅜ in across on the line and 2⅞ in at gates. Driven posts suit most yards around Toledo. Where the ground calls for it, we set posts in concrete. We check before quoting. The animation shows the steps. Both methods allow same-day construction.</p>`)}`;
  const A = $('.dig-a', body), B = $('.dig-b', body), pile = $('.dig-pile', body);
  const G = 168, S = 12, PX = [46, 142, 238, 334];
  const cl = (v, a = 0, b = 1) => clamp(v, a, b);
  const sky = id => `<defs><linearGradient id="${id}k" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0c2036"/><stop offset="1" stop-color="#22486e"/></linearGradient>
      <linearGradient id="${id}s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6b4f36"/><stop offset="1" stop-color="#2f2218"/></linearGradient>
      <linearGradient id="${id}t" x1="0" x2="1"><stop offset="0" stop-color="#8b98a4"/><stop offset=".5" stop-color="#eef3f7"/><stop offset="1" stop-color="#7d8a96"/></linearGradient></defs>
    <rect width="380" height="${G}" fill="url(#${id}k)"/>
    <path d="M0,${G - 34} ${Array.from({ length: 19 }, (_, i) => `Q${i * 20 + 10},${G - 60 - ((i * 29) % 21)} ${i * 20 + 20},${G - 38 - ((i * 13) % 11)}`).join(' ')} L380,${G} L0,${G} Z" fill="#0a1a2a" opacity=".8"/>
    <rect y="${G}" width="380" height="${250 - G}" fill="url(#${id}s)"/>
    <path d="M0,${G} H380" stroke="#3f6b33" stroke-width="4"/>
    <path d="${Array.from({ length: 95 }, (_, i) => { const x = i * 4 + 1, h = 3 + ((i * 7) % 5); return `M${x},${G - 1}q${((i * 3) % 5) - 2},${-h * .6} ${((i * 5) % 7) - 3},${-h}`; }).join('')}" stroke="#4f8a3c" stroke-width="1.2" fill="none"/>`;
  const ear = (x, top, bot, w) => `M${x},${bot} L${x},${top + 2.5} L${x + 2.5},${top} L${x + w - 2.5},${top} L${x + w},${top + 2.5} L${x + w},${bot} Z`;
  const pickets = (o, x0, x1) => { let s = ''; for (let x = x0; x < x1 - 1; x += 6) s += `<path d="${ear(x, G - 72, G - 3, 5.6)}" fill="#c98a5b" stroke="#7a4f2f" stroke-width=".5" opacity="${o}"/>`; return s; };
  const mound = (x, f) => { if (f <= 0) return ''; const w = 26 * Math.sqrt(f), h = 11 * Math.sqrt(f); return `<path d="M${x},${G + 1} Q${x + w * .2},${G - h * 1.05} ${x + w * .5},${G - h} Q${x + w * .8},${G - h * .95} ${x + w},${G + 1} Z" fill="#6a4a2e" stroke="#3d2a19" stroke-width=".8"/><circle cx="${x + w * .35}" cy="${G - h * .55}" r="1.6" fill="#8a6440"/><circle cx="${x + w * .62}" cy="${G - h * .7}" r="1.3" fill="#4a3220"/>`; };
  const drawA = p => {
    let s = sky('da'), bags = 0;
    // bags of concrete delivered, used as each post is set
    const perPost = LINE_BAGS;
    let used = 0;
    PX.forEach((x, i) => {
      const t0 = .02 + i * .1, dg = cl((p - t0) / .08), pour = cl((p - (.46 + i * .035)) / .03);
      used += perPost * pour;
      if (dg > 0) {
        const depth = 3 * S * dg;
        s += `<rect x="${x - 5}" y="${G}" width="10" height="${depth}" fill="${pour > 0 ? '#9aa3ab' : '#1b130c'}"/>`;
        if (pour > 0) s += `<rect x="${x - 5}" y="${G}" width="10" height="${depth * (1 - DIG.concShare * pour)}" fill="${pour < 1 ? '#1b130c' : '#644a34'}"/>`;
        s += mound(x + 8, dg * cl((.98 - p) / .16));
        if (dg < 1) s += `<g><rect x="${x - 2}" y="${G - 70}" width="4" height="${70 + depth}" fill="#5c6670"/><path d="M${x - 6},${G + depth - 4} l12,-6 m-12,0 l12,-6 m-12,0 l12,-6" stroke="#9aa3ab" stroke-width="2"/><rect x="${x - 10}" y="${G - 84}" width="20" height="14" rx="3" fill="#d6823f"/></g>`;
      }
      if (pour > 0) s += `<rect x="${x - DIG.postIn / 2}" y="${G - 72}" width="${DIG.postIn}" height="${72 + DIG.postDepthIn}" fill="#a68b60" stroke="#6e5638" stroke-width=".5"/>`;
    });
    const total = perPost * PX.length; bags = Math.max(0, Math.round(total - used));
    for (let b = 0; b < bags; b++) { const bx = 6 + (b % 3) * 11, by = G - 7 - Math.floor(b / 3) * 7; s += `<rect x="${bx}" y="${by}" width="10" height="7" rx="1.5" fill="#cfc7b6" stroke="#8d8576" stroke-width=".6"/>`; }
    const fenceOn = cl((p - .82) / .12);
    if (fenceOn > 0) {
      for (const y of [G - 12, G - 38, G - 64]) s += `<rect x="${PX[0]}" y="${y}" width="${PX[3] - PX[0]}" height="4" fill="#b98757" opacity="${fenceOn}"/>`;
      s += pickets(fenceOn, PX[0] - 3, PX[3] + 3);
      s += `<path d="M10,${G} H370" stroke="#8a6440" stroke-width="2" opacity="${fenceOn}"/>`;
    }
    if (p >= .99) s += `<text x="190" y="${G + 72}" text-anchor="middle" class="svg-l halo" fill="#ffd2b0">DIRT RAKED ACROSS THE YARD</text>`;
    A.innerHTML = s;
    const holes = PX.filter((x, i) => p > .02 + i * .1).length;
    $('#dgA', body).textContent = p <= 0 ? 'A clean yard, before anyone digs.' : p < .45 ? `Digging hole ${Math.min(4, holes)} of 4. Each line post takes two 60 lb bags.` : p < .82 ? 'Setting each post in concrete and tamping dirt over it.' : 'We rake the dirt from the holes out across the yard.';
  };
  const drawB = p => {
    let s = sky('db');
    PX.forEach((x, i) => {
      const t0 = .02 + i * .07, dv = cl((p - t0) / .06);
      if (p < t0) return;
      const sink = 4 * S * dv, topY = G - 4 * S - (4 * S - sink), shake = dv > 0 && dv < 1 ? ((Math.floor(p * 900) % 2) ? 1 : -1) : 0;
      s += `<rect x="${x - DIG.pipeOdIn / 2 + shake}" y="${topY}" width="${DIG.pipeOdIn}" height="${8 * S}" rx="1" fill="url(#dbt)"/>`;
      if (dv < 1) s += `<rect x="${x - 8 + shake}" y="${topY - 22}" width="16" height="22" rx="3" fill="#2a3644" stroke="#8cc7ff" stroke-width=".8"/><rect x="${x - 3 + shake}" y="${topY - 30}" width="6" height="9" fill="#d6823f"/>`;
    });
    const box = cl((p - .32) / .1), fence = cl((p - .44) / .14);
    if (box > 0) PX.forEach(x => { s += `<rect x="${x - 3.5}" y="${G - 69.5}" width="7" height="67" fill="#b98757" stroke="#7a4f2f" stroke-width=".6" opacity="${box}"/>`; });
    if (fence > 0) {
      for (const y of [G - 14, G - 40, G - 64]) s += `<rect x="${PX[0]}" y="${y}" width="${PX[3] - PX[0]}" height="4" fill="#b98757" opacity="${fence}"/>`;
      s += `<rect x="${PX[0] - 4}" y="${G - 73}" width="${PX[3] - PX[0] + 8}" height="3" fill="#a8774b" opacity="${fence}"/>`;
      s += pickets(fence, PX[0] - 3, PX[3] + 3);
    }
    if (p >= .99 || p === 0) s += `<text x="190" y="${G + 72}" text-anchor="middle" class="svg-l halo" fill="#b5f3d4">${p === 0 ? 'SAME YARD' : 'NO DIRT LEFT OVER'}</text>`;
    B.innerHTML = s;
    $('#dgB', body).textContent = p <= 0 ? 'The same yard.' : p < .32 ? 'Driving each steel post 4 ft into the ground. No hole to backfill.' : p < .6 ? 'Building the fence on the posts right away.' : 'Fence up, no dirt left over.';
  };
  const drawPile = n => {
    const Gp = 150, { radius: R, height: H } = spoilPile(n.looseFt3), ft = Math.min(18, 109 / R);
    const cx = 150 + R * ft, w = R * ft, h = H * ft;
    pile.innerHTML = `<rect width="380" height="170" fill="#0f2034"/><path d="M0,${Gp} H380" stroke="#3f6b33" stroke-width="4"/>
      <g transform="translate(64 ${Gp}) scale(${ft / 18})" stroke-linejoin="round">
        <ellipse cx="2" cy="-1" rx="23" ry="2" fill="#071120"/>
        <path d="M-10-52L-13-5H-5L1-40L7-5H15L11-52Z" fill="#557994"/>
        <path d="M-14-9H-5L-3 0H-16ZM7-9H15Q23-5 21 0H6Z" fill="#966136"/>
        <path d="M-11-81Q-23-77-22-58L-17-46M9-79L19-61L32-65" fill="none" stroke="#728da6" stroke-width="8" stroke-linecap="round"/>
        <path d="M-13-80Q0-89 13-80L12-48H-12Z" fill="#db792a"/>
        <path d="M-8-82L-5-53M7-82L5-53M-12-57H12" stroke="#ffea98" stroke-width="3"/>
        <path d="M-7-97H8L10-89L6-84H-5Z" fill="#c18b60"/>
        <path d="M-9-97Q-9-108 0-108Q9-108 10-99L14-96H-9Z" fill="#fdbb39"/>
        <path d="M29-80L40-9" stroke="#bf9461" stroke-width="3"/>
        <path d="M28-80Q27-89 33-87L35-81Z" fill="none" stroke="#eaa647" stroke-width="3"/>
        <path d="M32-22L46-24Q49-4 42 0Q35-1 32-22" fill="#98acbc"/>
        <path d="M30-65L34-65M-17-47L-16-44" stroke="#dfac63" stroke-width="7" stroke-linecap="round"/>
      </g>
      <path d="M40,${Gp - 6 * ft} h48 M44,${Gp} V${Gp - 6 * ft}" stroke="rgba(140,199,255,.5)" stroke-dasharray="3 3"/><text x="30" y="${Gp - 6 * ft / 2}" class="svg-l blue" text-anchor="middle" transform="rotate(-90 30 ${Gp - 6 * ft / 2})">6 FT</text>
      <path d="M${cx - w},${Gp + 1} C${cx - w * .55},${Gp - h * .75} ${cx - w * .2},${Gp - h} ${cx},${Gp - h} C${cx + w * .2},${Gp - h} ${cx + w * .55},${Gp - h * .75} ${cx + w},${Gp + 1} Z" fill="#6a4a2e" stroke="#3d2a19"/>
      ${Array.from({ length: 26 }, (_, i) => { const a = (i * 37) % 100 / 100, b = (i * 61) % 100 / 100, x = cx - w * .8 + a * w * 1.6, yTop = Gp - h * (1 - Math.abs(x - cx) / w) ** 1.1; return `<circle cx="${x}" cy="${Gp - (Gp - yTop) * b * .9}" r="${1.2 + (i % 3) * .6}" fill="${i % 2 ? '#8a6440' : '#4a3220'}"/>`; }).join('')}
      <text x="${cx}" y="${Gp + 16}" text-anchor="middle" class="svg-l">${fmt(R * 2, 1)} FT ACROSS · ${fmt(H, 1)} FT TALL</text>`;
  };
  const update = () => {
    const n = linePostEstimate(st.len);
    $('[data-out=len]', body).textContent = st.len + ' ft'; $('#dgLen', body).textContent = st.len + ' ft';
    $('#dgDirt', body).textContent = `${fmt(n.looseYd3, 2)} cu yd · about ${fmt(Math.ceil(n.barrows))} wheelbarrow loads · ${fmt(Math.round(n.lb / 100) * 100)} lb`;
    $('#dgConc', body).textContent = `${n.bags} bags · ${fmt(n.concLb)} lb`;
    $('#dgSpoil', body).textContent = `For ${n.posts} holes, we dig out about ${fmt(n.hole * n.posts, 1)} cu ft and put back ${fmt(n.backFt3 * n.posts, 1)} cu ft. That leaves ${fmt(n.dirtFt3, 1)} cu ft before the dirt loosens up.`;
    $('#dgMix', body).textContent = fmt(n.mixFt3, 2);
    $('#dgHoles', body).textContent = n.posts;
    $('#dgPileT', body).textContent = `${n.posts} holes for a ${st.len} ft fence. About ${fmt(n.lb / 2000, 1)} tons of dirt, ${fmt(Math.ceil(n.barrows))} wheelbarrow loads.`;
    $('#dgBar', body).innerHTML = Array.from({ length: Math.min(40, Math.ceil(n.barrows)) }, () => `<svg viewBox="0 0 32 20"><path d="M3,6 h20 l-3,7 h-14 z" fill="#5d6b78"/><path d="M5,6 q9,-7 18,0 z" fill="#6a4a2e"/><circle cx="22" cy="16" r="3" fill="none" stroke="#9fb4c8" stroke-width="1.6"/><path d="M20,13 l2,3 M3,6 l-2,-3" stroke="#9fb4c8" stroke-width="1.6"/></svg>`).join('') + (n.barrows > 40 ? `<span class="mono">+${Math.ceil(n.barrows) - 40}</span>` : '');
    $('#mH', body).textContent = fmt(n.hole, 2);
    drawPile(n);
  };
  let scene = null;
  const paint = () => { if (scene) scene.set(st.p); else { drawA(st.p); drawB(st.p); } $('[data-out=p]', body).textContent = Math.round(st.p * 100) + '%'; $('[name=p]', body).value = Math.round(st.p * 100); };
  let raf = 0, live = true, last = 0;
  // The Executive App's own fence models in 3D; the line drawings stay for devices that can't draw 3D.
  if (webglOK()) {
    const host = $('.dig-3d', body); host.hidden = false; $('.vs-grid', body).hidden = true;
    import('./dig3d.mjs').then(m => {
      if (!live) return;
      $('.l3d-wait', host).remove();
      scene = m.createDigScene(host, { len: st.len, specs: app.live?.specs }); body.__dig = scene; dur = m.DUR; paint();
      setTimeout(() => { if (live && !st.playing && st.p === 0 && !reduced.matches) play(); }, 1400);   // the install day plays by itself
    }).catch(() => { if (!live) return; showUnavailable(host); $('.vs-grid', body).hidden = false; scene = null; paint(); });
  }
  let dur = 9000;
  const play = () => {
    if (st.playing) { st.playing = false; $('#dgPlay', body).textContent = 'Play install day'; return; }
    if (st.p >= 1) st.p = 0;
    if (reduced.matches) { st.p = 1; paint(); return; }
    st.playing = true; $('#dgPlay', body).textContent = 'Pause'; last = performance.now();
    const step = now => { if (!st.playing || !live) return; st.p = Math.min(1, st.p + Math.min(now - last, 100) / dur); last = now; paint();
      if (st.p >= 1) { st.playing = false; $('#dgPlay', body).textContent = 'Play again'; return; } raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  $('#dgPlay', body).onclick = play;
  $('[name=p]', body).oninput = e => { st.playing = false; $('#dgPlay', body).textContent = 'Play install day'; st.p = +e.target.value / 100; paint(); };
  $('[name=len]', body).oninput = e => { st.len = +e.target.value; update(); scene?.setLen(st.len); };
  update(); paint();
  return () => { live = false; st.playing = false; cancelAnimationFrame(raf); scene?.dispose(); scene = null; };
}
