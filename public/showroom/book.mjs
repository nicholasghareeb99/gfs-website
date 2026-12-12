import { $, esc, icons, pageImg } from './ui.mjs';
import { visit, openRecap } from './visit.mjs';
import * as viewer from './ar.mjs';

// Local job photos for use while the public catalog is loading or offline.
const photos = {
  'wood-dogear': 'pine-privacy-yard-run', 'wood-bob': 'cedar-captop-boardonboard',
  'wood-shadowbox': 'cedar-shadowbox-garden', 'wood-captrim': 'cedar-captop-boardonboard',
  'wood-lattice': 'cedar-lattice-top', 'wood-picket': 'cedar-picket-corner',
  'vinyl-kingston': 'vinyl-white-privacy',
  'vinyl-woodgrain': 'vinyl-woodgrain-run', 'vinyl-square-picket': 'vinyl-picket-white-run',
  'vinyl-midland': 'vinyl-ranch-rail-3-rail-white', 'alu-flat': 'aluminum-pool-winter',
  'alu-spear': 'aluminum-spear-top', 'split-wire': 'splitrail-4rail-wire',
  'chain-black': 'chainlink-black', 'split-cedar': 'splitrail-front-yard'
};

const references = {
  'chain-galv': '/assets/img/style-references/chain-link-galvanized.jpg',
  'vinyl-semi': '/assets/img/styles/wellington-v2/wellington-white-6ft.webp'
};

// Photo regions in the printed pages, in fractional page coordinates.
const crops = {
  'wood-steelgate': [23, .52, .15, .40, .17],
  'wood-ranch': [17, .55, .79, .43, .16],
  'wood-semi': [20, .55, .79, .43, .16],
  'vinyl-rockport': [34, .55, .79, .43, .16],
  'split-pt': [64, .06, .26, .42, .14]
};

let app, root, styles, current, contents;
export const where = () => ({ opts: { style: current.id }, label: current.name, short: 'Styles' });
export const help = () => ({ key: 'styles' });

function photo() {
  const img = $('.book-photo img', root);
  const name = photos[current.id];
  const local = name ? `/assets/img/work/${name}.jpg` : references[current.id];
  const url = app.photosFor(current.models)[0];
  const crop = crops[current.id];
  const fallback = () => {
    img.onerror = () => img.hidden = true;
    if (local) img.src = local;
    else if (crop) {
      const [n, x, y, w, h] = crop;
      img.src = pageImg(n, true);
      // Fit the crop to the page without stretching the photograph.
      img.style.width = `max(${100/w}cqw, ${100*1500/1941/h}cqh)`;
      img.style.transform = `translate(${-100*(x+w/2)}%, ${-100*(y+h/2)}%)`;
    } else img.hidden = true;
  };
  img.hidden = false;
  img.removeAttribute('style');
  img.onerror = fallback;
  if (url) img.src = url;
  else fallback();
}

function specs(style) {
  // Keep qualifiers like "Posts in sand" and "Gate posts" intact.
  const priority = key => {
    const i = [/picket|boards/i, /rail/i, /post/i, /gates/i, /sections/i].findIndex(re => re.test(key));
    return i < 0 ? 5 : i;
  };
  return [...style.specs].sort(([a], [b]) => priority(a) - priority(b)).slice(0, 4)
    .map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
}

export function show({ style } = {}) {
  current = app.data.styleById[style] || current || styles[0];
  const index = styles.indexOf(current), model = current.models[0];
  setContents(false);
  $('.book-photo', root).innerHTML = `
    <span class="book-missing">No photo available</span><div class="book-image"><img alt=""></div>
    <div class="book-nav">
      <button data-action="contents">${icons.grid} Contents</button>
      <a href="/">${icons.home} Home</a>
    </div>
    <div class="book-copy" aria-live="polite">
      <b>${esc(app.data.familyById[current.family].name)}</b>
      <h1>${esc(current.name)}</h1><p>${esc(current.line)}</p>
    </div>
    <div class="book-turn">
      <button data-action="prev" aria-label="Previous style" ${index ? '' : 'disabled'}>${icons.back}</button>
      <span>Page ${index + 1} of ${styles.length}</span>
      <button data-action="next" aria-label="Next style" ${index === styles.length - 1 ? 'disabled' : ''}>${icons.next}</button>
    </div>
    <small>Swipe to turn the page - pinch out for all pages</small>`;
  photo();
  root.classList.toggle('book-no-model', !model);
  $('.book-info', root).innerHTML = `
    <div class="book-caption">${model ? 'Turn it with one finger' : 'No 3D model for this style'}</div>
    <table aria-label="Build specs"><tbody>${specs(current)}</tbody></table>
    <div class="book-actions">
      ${model ? '<button data-action="ar">See it in your yard</button>' : ''}
      <button data-action="lab">Fence Lab</button>
      ${model ? '<button data-action="bp">Blueprint</button>' : ''}
      <button data-action="permits">Where can it go?</button>
      <button data-action="quote">Get a free quote on this style</button>
    </div>`;
  if (model) viewer.show({ model, styleId: current.id });
}

function turn(delta) {
  const next = styles[styles.indexOf(current) + delta];
  if (next) show({ style: next.id });
}

function setContents(open) {
  contents.hidden = !open;
  for (const el of root.querySelectorAll('.book-info,.book-photo,.ar-stage')) el.inert = open;
}

function overview() {
  setContents(true);
  const active = contents.querySelector('[aria-current]');
  active?.removeAttribute('aria-current');
  const selected = contents.querySelector(`[data-style="${current.id}"]`);
  selected.setAttribute('aria-current', 'page');
  selected.focus();
  selected.scrollIntoView({ block: 'nearest' });
}

function gestures(el) {
  let start, distance;
  const gap = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  el.addEventListener('touchstart', e => {
    if (app.mode !== 'book' || !contents.hidden) return;
    start = e.touches.length === 1 ? e.touches[0] : null;
    distance = e.touches.length === 2 ? gap(e.touches) : 0;
  });
  el.addEventListener('touchmove', e => {
    if (distance && e.touches.length === 2 && gap(e.touches) > distance + 36) {
      distance = 0;
      overview();
    }
  });
  el.addEventListener('touchcancel', () => { start = null; distance = 0; });
  el.addEventListener('touchend', e => {
    distance = 0;
    if (!start) return;
    const end = e.changedTouches[0], dx = end.clientX - start.clientX, dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) turn(dx < 0 ? 1 : -1);
  });
}

export function hide() { setContents(false); }

export function init(a, el) {
  app = a; root = el; styles = app.data.styles;
  root.insertAdjacentHTML('beforeend', `
    <section class="book-photo"></section><section class="book-info"></section>
    <section class="book-contents" hidden aria-label="Contents">
      <h2>Contents</h2><button data-action="close">Back to style</button>
      <div>${styles.map((s, i) => `<button data-style="${esc(s.id)}"><span>${i + 1}</span>${esc(s.name)}</button>`).join('')}</div>
    </section>`);
  contents = $('.book-contents', root);
  gestures(root);
  addEventListener('showroom:catalog', () => { if (app.mode === 'book') photo(); });
  root.addEventListener('click', e => {
    if (app.mode !== 'book') return;
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.style) return show({ style: button.dataset.style });
    const model = current.models[0];
    switch (button.dataset.action) {
      case 'contents': return overview();
      case 'close': return setContents(false);
      case 'prev': return turn(-1);
      case 'next': return turn(1);
      case 'ar': return app.go('ar', { model, styleId: current.id, ar: true });
      case 'bp': return import('./blueprint.mjs').then(m => m.openBlueprint(app, model, current));
      case 'lab': return app.go('lab');
      case 'permits': return app.go('permits');
      case 'quote':
        if (!visit.hasStyle(current.id)) visit.toggleStyle(current.id);
        openRecap();
        $('.recap form.lead').parentElement.scrollIntoView({ block: 'start' });
    }
  });
}
