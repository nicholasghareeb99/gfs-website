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
    <div class="fn-inner">
      <div class="fn-top">
        <div><span class="fn-kicker">Ghareeb field notes</span><h2 id="fn-title">What an installer sees</h2><p>Tap a number to see why that detail matters.</p></div>
        <label>Choose an installation<select></select></label>
      </div>
      <div class="fn-pair">
        <div class="fn-stage">
          <div class="fn-photo">
            <div class="fn-crop"><img class="fn-job" loading="lazy" decoding="async" width="960" height="720" alt="">
            <div class="fn-pins" role="group" aria-label="Photo details"></div></div>
            <button class="fn-zoom"></button>
            <button class="fn-open">See gates open</button>
          </div>
          <div class="fn-strip" role="group" aria-label="More installations"></div>
        </div>
        <div class="fn-info">
          <div class="fn-step"><span class="fn-kicker"></span>
            <button aria-label="Previous detail">←</button><button aria-label="Next detail">→</button>
          </div>
          <div aria-live="polite" aria-atomic="true"><h3></h3><p class="fn-lesson"></p></div>
          <div class="fn-ask"><span class="fn-kicker">Ask on your site visit</span>
            <p></p><button class="fn-save"></button>
          </div>
          <div class="fn-next"><a>Plan my yard →</a><a>Explore similar styles in 3D</a></div>
        </div>
      </div>
      <details class="fn-notes">
        <summary></summary>
        <p>Save questions as you explore. Copy your list before leaving this tab.</p>
        <ol></ol><button class="fn-copy">Copy questions</button> <span role="status"></span>
        <textarea readonly hidden aria-label="Questions to copy"></textarea>
      </details>
    </div>`;
  const select = find('select'), job = find('.fn-job'), pins = find('.fn-pins');
  const zoom = find('.fn-zoom'), open = find('.fn-open'), save = find('.fn-save');
  const copy = find('.fn-copy'), fallback = find('textarea'), status = find('[role=status]');
  let project, index, selected, enlarged = false, alternate = false;

  const thumbs = projects.map(p => {
    select.add(new Option(p.title, p.id));
    const button = document.createElement('button');
    button.setAttribute('aria-label', p.title);
    button.title = p.title;
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = '';
    img.src = photo(p.photo,480);
    button.append(img);
    button.onclick = () => show(p,0);
    find('.fn-strip').append(button);
    return button;
  });

  function view() {
    const [key,x,y] = project.details[index];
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
    zoom.textContent = enlarged ? '− Full photo' : '+ Zoom detail';
    open.hidden = project.id !== 'drive' || enlarged;
    open.textContent = alternate ? 'See gates closed' : 'See gates open';
    pins.querySelectorAll('button').forEach((b,i) => b.setAttribute('aria-pressed', i === index));
    selected = project.id + '-' + key;
  }

  function show(p, step) {
    if (project !== p) {
      project = p;
      select.value = p.id;
      thumbs.forEach((b,i) => b.setAttribute('aria-pressed', projects[i] === p));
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
    alternate = enlarged = false;
    view();
    const [key,,,title,lesson,question] = p.details[index];
    find('.fn-step span').textContent = 'Detail 0' + (index+1) + ' / 0' + p.details.length;
    find('h3').textContent = title;
    find('.fn-lesson').textContent = lesson;
    find('.fn-ask p').textContent = question;
    syncSave();
    if (gallery && !root.hidden) {
      const link = new URL(location.href);
      link.searchParams.set('detail',p.id);
      link.searchParams.set('point',key);
      link.hash = 'field-notes';
      history.replaceState(history.state,'',link);
    }
  }

  function move(by) {
    const step = index + by;
    if (step >= 0 && step < project.details.length) return show(project,step);
    const p = projects[(projects.indexOf(project)+by+projects.length)%projects.length];
    show(p, by > 0 ? 0 : p.details.length-1);
  }

  function syncSave() {
    save.setAttribute('aria-pressed', saved.has(selected));
    save.textContent = saved.has(selected) ? '✓ Saved · Remove' : '+ Save question';
  }

  function checklist() {
    syncSave();
    status.textContent = '';
    fallback.hidden = true;
    copy.hidden = !saved.size;
    find('summary').textContent = 'My site visit questions (' + saved.size + ')';
    find('ol').replaceChildren(...Array.from(saved, (key,i) => {
      const li = document.createElement('li');
      li.textContent = questions.get(key);
      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove question ' + (i+1));
      remove.onclick = () => {
        toggle(key);
        const items = root.querySelectorAll('ol button');
        (items[i] || items[i-1] || find('summary')).focus();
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
  const start = params.get('detail') || root.dataset.fieldNotes;
  const initial = projects.find(p => p.id === start) || projects[0];
  show(initial,Math.max(0,initial.details.findIndex(([id]) => id === params.get('point'))));
  checklist();
  root.hidden = false;
}
