import { $, esc, icons } from './ui.mjs';
import { visit, openRecap } from './visit.mjs';
import * as viewer from './ar.mjs';

let app, root, styles, current, contents;
export const where = () => ({ opts: { style: current.id }, label: current.name, short: 'Styles' });
export const help = () => ({ key: 'styles' });

// Photos come only from the Executive App, through the same catalog as Styles.
function photo() {
  const img = $('.book-photo img', root);
  const missing = $('.book-missing', root);
  const url = app.photosFor(current.models)[0];
  function showPhoto(loaded) {
    img.hidden = !loaded;
    missing.hidden = loaded;
  }
  showPhoto(false);
  if (!url) {
    img.removeAttribute('src');
    return;
  }
  img.onload = () => showPhoto(true);
  img.onerror = () => showPhoto(false);
  img.src = url;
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
    <img class="book-image" hidden alt="">
    <div class="book-nav">
      <button data-action="contents">${icons.grid} Contents</button>
      <a href="/">${icons.home} Home</a>
    </div>
    <div class="book-missing">${icons.noPhoto}No photo available</div>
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
      ${model && viewer.canAR ? '<button data-action="ar">See it in your yard</button>' : ''}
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
  if (root === el) return; // A timed-out import can finish alongside its retry.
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
