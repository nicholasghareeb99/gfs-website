import {examples, tours, notes, fieldVisits} from './fence-tours.mjs';
import {withStudioStyle} from './studio-quote-context.mjs';

const root = document.querySelector('[data-fence-tour]');
if (root) init(root);

function init(root) {
  const page = root.dataset.fenceTour;
  const [title, ...keys] = tours[page];
  const find = selector => root.querySelector(selector);
  const stage = find('.ft-stage'), poster = find('img'), launch = find('.ft-launch');
  const status = find('[role=status]'), tools = find('.ft-tools');
  let key, frame, timer, spec, motion, engine, open, fraction, generation = 0;
  const visit = document.createElement('a');
  visit.className = 'ft-visit';
  visit.textContent = 'See a finished project';
  find('.ft-links').append(visit);
  const buttons = keys.map(id => {
    const button = document.createElement('button');
    button.textContent = examples[id][2];
    button.onclick = () => { if (id !== key) select(id); };
    find('.ft-options').append(button);
    return button;
  });
  find('h2').textContent = title;
  if (notes[page]) find('.ft-note').textContent = notes[page];

  function select(id) {
    const active = !!frame;
    stop();
    key = id;
    visit.href = '/gallery/?detail=' + fieldVisits[id] + '&example=' + id + '#field-notes';
    const [name, height, label, text] = examples[id];
    poster.src = '/assets/img/fence-tours/' + id + '.webp';
    poster.alt = label + ' with a walk gate';
    find('.ft-size').textContent = height + ' ft high · 4 ft walk gate';
    find('.ft-tip').textContent = text;
    let plan = find('.ft-plan');
    if (!plan) {
      plan = document.createElement('a');
      plan.className = 'ft-plan';
      plan.textContent = 'Plan my yard & compare prices →';
      find('.ft-links').prepend(plan);
    }
    plan.href = '/quote/ballpark/?plan=yard&style=' + encodeURIComponent(name) + '#plan';
    find('.ft-quote').href = withStudioStyle('/quote/', location.href, name);
    find('.ft-ar').href = '/showroom/#ar?model=' + encodeURIComponent(name);
    buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(keys[i] === id)));
    if (active) start();
  }

  function stop(message = '') {
    generation++;
    clearTimeout(timer);
    cancelAnimationFrame(motion);
    frame?.remove();
    frame = null;
    fraction = 0;
    open = false;
    tools.hidden = true;
    poster.hidden = launch.hidden = false;
    launch.textContent = message ? 'Retry 3D' : 'Explore in 3D';
    status.textContent = message;
    find('.ft-swing').textContent = 'Open gate';
  }

  async function start() {
    const ticket = ++generation;
    const fail = () => {
      if (ticket === generation) stop('3D could not load. Try again or open the Showroom.');
    };
    launch.hidden = true;
    status.textContent = 'Preparing the fence…';
    timer = setTimeout(fail, 30000);
    try {
      const [model, ar] = await Promise.all([import('/gfs/website-model.mjs'), import('/showroom/ar-export.mjs')]);
      if (ticket !== generation) return;
      engine = ar;
      const [name,height,label] = examples[key];
      spec = model.buildPreviewSpec({name,height,length:24,singleGates:1});
      if (key === 'driven') Object.assign(spec,{nd:1,ndSet:1});
      frame = document.createElement('iframe');
      frame.title = label + ' interactive fence';
      frame.style.visibility = 'hidden';
      frame.src = '/x3d/fence3d.html?embed=1&website=1&modelLoad=' + ticket + '#' + model.encodePreview(spec);
      stage.append(frame);
    } catch { fail(); }
  }

  function view(mode) {
    const win = frame.contentWindow, camera = win.__cam(), orbit = win.__f3dCam;
    const gate = spec.gates[0], full = mode === 'run';
    const distance = Math.max(spec.h + 1.8, (gate.ft + 3) / camera.aspect) /
      (2 * Math.tan(camera.fov * Math.PI / 360));
    orbit.set({tx:full ? 0 : gate.x + gate.ft / 2, tz:0,
      theta:mode === 'back' ? -1.24 : mode === 'angle' ? .55 : 1.87, phi:1.4});
    orbit.set({R:full ? win.__f3dFraming.fitDistance() : distance});
    frame.contentDocument.dispatchEvent(new Event('input'));
    for (const b of tools.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === mode));
  }

  window.addEventListener('message', e => {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.type !== 'GFS_F3D_READY') return;
    try {
      const doc = frame.contentDocument, style = doc.createElement('style');
      style.textContent = 'body > :not(canvas,#load,script,style,.job-viewer-shell),.job-viewer-shell > :is(header,.job-viewer-summary,.job-viewer-footer),.job-viewer-main > :is(#rail,.job-viewer-drawer){display:none!important}.gfs-job-viewer .job-viewer-shell{grid-template-rows:minmax(0,1fr)}.gfs-job-viewer .job-viewer-main{grid-template-columns:minmax(0,1fr);padding:0;gap:0}';
      doc.head.append(style);
      view('front');
      clearTimeout(timer);
      tools.hidden = false;
      frame.style.visibility = 'visible';
      launch.hidden = poster.hidden = true;
      status.textContent = 'Drag to rotate. Pinch or scroll to zoom.';
    } catch { stop('Use the Showroom to explore this model.'); }
  });

  tools.onclick = event => {
    const button = event.target.closest('button');
    if (!button || !frame) return;
    if (button.dataset.look) return view(button.dataset.look);
    if (button.matches('.ft-stop')) { stop(); launch.focus(); return; }
    const leaves = engine.gateLeaves(frame.contentWindow.__f3d.fenceGroup);
    if (!leaves.length) { status.textContent = 'Gate movement unavailable for this style.'; return; }
    cancelAnimationFrame(motion);
    open = !open;
    button.textContent = open ? 'Close gate' : 'Open gate';
    const start = performance.now(), from = fraction;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function step(now) {
      const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start) / 850));
      fraction = from + (Number(open) - from) * t*t*(3-2*t);
      engine.setGates(leaves, fraction);
      frame.contentDocument.dispatchEvent(new Event('input'));
      if (t < 1) motion = requestAnimationFrame(step);
    }
    motion = requestAnimationFrame(step);
  };
  launch.onclick = start;
  const example = new URLSearchParams(location.search).get('example');
  select(keys.includes(example) ? example : keys[0]);
}
