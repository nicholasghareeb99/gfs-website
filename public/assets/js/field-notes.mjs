import { projects } from './field-projects.mjs';
import { examples, fieldVisits } from './fence-tours.mjs';

const root = document.querySelector('[data-field-notes]');
if (root) init(root);

function init(root) {
  const find = selector => root.querySelector(selector);
  const photo = (hash, size = 960) => '/assets/img/performance-v12/' + hash + '-' + size + '.webp';
  const gallery = root.dataset.fieldNotes === 'gallery';
  const params = new URLSearchParams(location.search);
  const questions = new Map(projects.flatMap(p => p.details.map(([key,,,,,q]) => [p.id+'-'+key, q])));
  const storage = 'gfs-site-visit-v1';
  const saved = new Set();
  try {
    const keys = JSON.parse(sessionStorage.getItem(storage));
    if (Array.isArray(keys)) for (const key of keys) if (questions.has(key)) saved.add(key);
  } catch { /* The checklist also works in memory. */ }

  root.innerHTML = `
    <div class="fn-bar">
      <button class="fn-toggle" aria-expanded="false" aria-controls="fn-body">
        <img loading="lazy" width="76" height="54" alt="">
        <span><small></small><strong id="fn-title"></strong></span>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m5 8 5 5 5-5"/></svg>
      </button>
      <label hidden><select aria-label="Choose an installation"></select></label>
    </div>
    <div id="fn-body" hidden>
      <div class="fn-pair">
        <div class="fn-stage">
          <div class="fn-crop">
            <img class="fn-job" decoding="async" width="960" height="720" alt="">
            <div class="fn-pins" role="group" aria-label="Photo details"></div>
          </div>
          <div class="fn-controls">
            <button class="fn-zoom"></button>
            <div class="fn-step">
              <button aria-label="Previous detail">←</button>
              <span></span>
              <button aria-label="Next detail">→</button>
            </div>
            <button class="fn-open">Open gates</button>
          </div>
        </div>
        <div class="fn-info">
          <div aria-live="polite" aria-atomic="true"><h3></h3><p class="fn-lesson"></p></div>
          <details class="fn-ask">
            <summary>Site visit question</summary>
            <p></p><button class="fn-save"></button>
          </details>
          <div class="fn-next"><a>Yard planner</a><a>Similar styles in 3D</a></div>
        </div>
      </div>
      <details class="fn-notes">
        <summary></summary>
        <p>Copy your list before leaving this tab.</p>
        <ol></ol><button class="fn-copy">Copy questions</button> <span role="status"></span>
        <textarea readonly hidden aria-label="Questions to copy"></textarea>
      </details>
    </div>`;
  const select = find('select'), job = find('.fn-job'), pins = find('.fn-pins');
  const zoom = find('.fn-zoom'), open = find('.fn-open'), save = find('.fn-save');
  const copy = find('.fn-copy'), fallback = find('textarea'), status = find('[role=status]');
  let project, index, selected, enlarged = false, alternate = false;

  const disclosure = find('.fn-toggle'), body = find('#fn-body');
  for (const p of projects) select.add(new Option(p.title, p.id));

  function caption() {
    return find('.fn-toggle small').textContent + ', ' + find('#fn-title').textContent;
  }

  function expand(visible) {
    body.hidden = find('label').hidden = !visible;
    disclosure.setAttribute('aria-expanded', String(visible));
    disclosure.setAttribute('aria-label', visible ? 'Close project details' : caption());
    if (visible) view();
    else {
      alternate = enlarged = false;
      find('.fn-ask').open = find('.fn-notes').open = false;
    }
  }

  function syncLink() {
    if (!gallery) return;
    const link = new URL(location.href);
    if (body.hidden) {
      link.searchParams.delete('detail');
      link.searchParams.delete('point');
      if (link.hash === '#field-notes') link.hash = '';
    } else {
      link.searchParams.set('detail', project.id);
      link.searchParams.set('point', project.details[index][0]);
      link.hash = 'field-notes';
    }
    history.replaceState(history.state,'',link);
  }

  disclosure.onclick = () => {
    expand(body.hidden);
    syncLink();
  };

  function view() {
    const [,x,y] = project.details[index];
    const hash = alternate ? '223c5d1eaf9bf9ba' : project.photo;
    if (job.getAttribute('src') !== photo(hash)) job.src = photo(hash);
    job.alt = alternate ? 'The two wood gates swung apart across the driveway.' : project.alt;
    // Center the selected feature unless that would reveal the edge of the image.
    const scale = 2.3;
    const origin = value => Math.max(0, Math.min(100,(scale * value - 50) / (scale - 1)));
    job.style.transformOrigin = origin(x) + '% ' + origin(y) + '%';
    job.style.transform = enlarged ? 'scale(' + scale + ')' : '';
    pins.hidden = enlarged || alternate;
    zoom.hidden = alternate;
    zoom.textContent = enlarged ? 'Full photo' : 'Zoom in';
    open.hidden = project.id !== 'drive' || enlarged;
    open.textContent = alternate ? 'Close gates' : 'Open gates';
    pins.querySelectorAll('button').forEach((b,i) => b.setAttribute('aria-pressed', i === index));
  }

  function show(p, step) {
    if (project !== p) {
      enlarged = false;
      project = p;
      select.value = p.id;
      find('.fn-toggle img').src = photo(p.photo,480);
      find('.fn-toggle small').textContent = p.title;
      pins.replaceChildren(...p.details.map(([,x,y,title], i) => {
        const pin = document.createElement('button');
        pin.textContent = i+1;
        pin.setAttribute('aria-label', (i+1) + '. ' + title);
        pin.style.left = x + '%';
        pin.style.top = y + '%';
        pin.onclick = () => show(p,i);
        return pin;
      }));
      const source = params.get('example');
      const style = fieldVisits[source] === p.id ? source : p.example;
      find('.fn-next a').href = '/quote/ballpark/?plan=yard&style=' + encodeURIComponent(examples[style][0]) + '#plan';
      find('.fn-next a:last-child').href = '/fences/' + p.tour + '/?example=' + p.example + '#explore-3d';
    }
    index = step;
    alternate = false;
    if (!body.hidden) view();
    const [key,,,title,lesson,question] = p.details[index];
    find('#fn-title').textContent = title;
    if (body.hidden) disclosure.setAttribute('aria-label', caption());
    selected = p.id + '-' + key;
    find('.fn-step span').textContent = (index+1) + ' of ' + p.details.length;
    find('h3').textContent = title;
    find('.fn-lesson').textContent = lesson;
    find('.fn-ask p').textContent = question;
    syncSave();
    if (!root.hidden) syncLink();
  }

  function move(by) {
    // The arrows stay within the photo. Only an explicit choice changes projects.
    const count = project.details.length;
    show(project, (index + by + count) % count);
  }

  function syncSave() {
    save.setAttribute('aria-pressed', saved.has(selected));
    save.textContent = saved.has(selected) ? 'Remove from saved questions' : 'Save question';
  }

  function checklist() {
    syncSave();
    status.textContent = '';
    fallback.hidden = true;
    copy.hidden = !saved.size;
    find('.fn-notes').hidden = !saved.size;
    find('.fn-notes summary').textContent = 'Saved questions (' + saved.size + ')';
    find('ol').replaceChildren(...Array.from(saved, (key,i) => {
      const li = document.createElement('li');
      li.textContent = questions.get(key);
      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove question ' + (i+1));
      remove.onclick = () => {
        toggle(key);
        const items = root.querySelectorAll('ol button');
        (items[i] || items[i-1] || find('.fn-ask summary')).focus();
      };
      li.append(remove);
      return li;
    }));
  }

  function toggle(key) {
    if (!saved.delete(key)) saved.add(key);
    try { sessionStorage.setItem(storage,JSON.stringify([...saved])); } catch {}
    checklist();
  }

  save.onclick = () => toggle(selected);
  copy.onclick = async () => {
    const list = Array.from(saved, (key,i) => (i+1) + '. ' + questions.get(key)).join('\n');
    try {
      await navigator.clipboard.writeText(list);
      status.textContent = 'Questions copied';
    } catch {
      status.textContent = 'Select and copy your list below.';
      fallback.value = list;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
    }
  };
  zoom.onclick = () => { enlarged = !enlarged; view(); };
  open.onclick = () => { alternate = !alternate; view(); };
  select.onchange = () => show(projects[select.selectedIndex],0);
  find('.fn-step button').onclick = () => move(-1);
  find('.fn-step button:last-child').onclick = () => move(1);
  const filters = {all:'drive', wood:'drive', cedar:'walk', aluminum:'pool', vinyl:'vinyl', chainlink:'chain', splitrail:'rail'};
  const restored = gallery && filters[history.state?.gallery?.material];
  const start = params.get('detail') || restored || root.dataset.fieldNotes;
  const initial = projects.find(p => p.id === start) || projects[0];
  show(initial,Math.max(0,initial.details.findIndex(([id]) => id === params.get('point'))));
  checklist();
  expand(location.hash === '#field-notes' || params.has('detail'));
  // Start with the work itself. CSS spans the note across the next row at each breakpoint.
  if (gallery || root.closest('#gallery')) {
    root.parentElement.querySelector('.photo-showcase > .gallery-item')?.after(root);
  }
  root.hidden = false;
  window.addEventListener('hashchange', () => {
    if (location.hash === '#field-notes') expand(true);
  });

  // Let the material filter choose a related example without opening the guide.
  if (gallery) {
    for (const chip of document.querySelectorAll('[data-gfilter]')) {
      chip.addEventListener('click', () => {
        const match = projects.find(p => p.id === filters[chip.dataset.gfilter]);
        if (!match) return;
        expand(false);
        show(match,0);
      });
    }
  }
}
