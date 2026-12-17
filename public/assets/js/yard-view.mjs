import {parcelPaths} from '../../gfs/yard-projection.mjs';
import {buildPreviewSpec, encodePreview} from '../../gfs/website-model.mjs';
import {tradeoff} from './yard-options.mjs';
import {displayStyle} from '../../showroom/style-labels.mjs';

async function boundary(win, paths) {
  const T = await import('/x3d/gfs/vendor/three.module.js');
  const group = new T.Group();
  // Keep cut-outs unfilled. ShapeGeometry uses XY, the yard uses XZ.
  const loop = path => path.map(p => new T.Vector2(p.x,-p.z));
  const lawn = new T.Shape(loop(paths[0]));
  for (const hole of paths.slice(1)) lawn.holes.push(new T.Path(loop(hole)));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#98ac73';
  ctx.fillRect(0,0,256,256);
  let seed = 19;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<42000; i++) {
    ctx.fillStyle = random()>.5?'#455b2538':'#d7d98c40';
    ctx.fillRect(random()*256, random()*256, 1, random()*4);
  }
  const turf = new T.CanvasTexture(canvas);
  turf.colorSpace = T.SRGBColorSpace;
  turf.wrapS = turf.wrapT = T.RepeatWrapping;
  turf.repeat.set(.09,.09);
  const patch = new T.Mesh(new T.ShapeGeometry(lawn),new T.MeshBasicMaterial({map:turf}));
  patch.rotation.x = -Math.PI/2;
  patch.position.y = .035;
  group.add(patch);
  for (const path of paths) {
    const points = [...path,path[0]].map(({x,z}) => new T.Vector3(x, .13, z));
    const stroke = new T.Line(new T.BufferGeometry().setFromPoints(points),
      new T.LineDashedMaterial({color:0xc8520d, dashSize:2, gapSize:.8}));
    stroke.computeLineDistances();
    group.add(stroke);
  }
  win.__f3d.scene.add(group);
  return group;
}

async function dimensions(win,spec) {
  const T = await import('/x3d/gfs/vendor/three.module.js');
  const labels = new T.Group();
  labels.visible = false;
  // Limit labels on complex lots. Exact measurements remain in the map list.
  const longest = [...spec.lines].sort((a,b)=>b.ft-a.ft).slice(0,8);
  const width = Math.max(4, .26*longest[0].ft);
  const anchors = [];
  for (const line of longest) {
    const x=(line.x1+line.x2)/2,z=(line.z1+line.z2)/2;
    if (anchors.some(p=>Math.abs(p.x-x)<width && Math.abs(p.z-z)<width*.55)) continue;
    anchors.push({x,z});
    const canvas = document.createElement('canvas');
    canvas.width = 240; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#102c45';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(0,0,240,96,38);
      ctx.fill();
    } else {
      ctx.fillRect(0,0,240,96);
    }
    ctx.fillStyle = 'white'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(Math.round(line.ft)+' ft',120,65,214);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const sprite = new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));
    sprite.position.set(x,spec.h+1,z);
    sprite.scale.set(width,width*.4,1);
    sprite.renderOrder = 1000;
    labels.add(sprite);
  }
  win.__f3d.scene.add(labels);
  return labels;
}

export function openYard({state, styles, geometry, rings, initial, overrides, ranges, apply, edit}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'yp-view';
  dialog.setAttribute('aria-label','Your 3D fence plan');
  dialog.innerHTML = `
    <header><div><small>FENCE PLANNER</small><h2></h2></div><button type="button" data-close aria-label="Close planner">✕</button></header>
    <div class="yp-window"><div role="status">Building your plan…</div></div>
    <div class="yp-controls">
      <button data-look="yard">Yard</button><button data-look="above">Overhead</button>
      <button data-look="near">Close up</button><button data-lot hidden>Lot line</button>
    </div>
    <div class="yp-body">
      <label>Try a style<select></select></label><strong class="yp-price"></strong>
      <p class="yp-detail"></p><p class="yp-note"></p>
      <footer><button data-edit>Edit map</button><button class="yp-go" data-apply></button></footer>
    </div>`;
  const get = s => dialog.querySelector(s);
  const picker = get('select'), stage = get('.yp-window'), lot = get('[data-lot]');
  const drawing = geometry ? JSON.parse(geometry) : null;
  const paths = parcelPaths(drawing, rings);
  const ids = Object.keys(styles).sort((a,b) => displayStyle(styles[a].name).localeCompare(displayStyle(styles[b].name)));
  if (!ids.length) throw Error('No styles');
  for (const id of ids) picker.add(new Option(displayStyle(styles[id].name),id));
  picker.value = ids.includes(initial) ? initial : ids.find(id=>/privacy.*6\s*ft/i.test(styles[id].name)) || ids[0];
  const notes = [];
  if (!drawing) notes.push('Straight run from entered length. Draw on the map for your actual shape.');
  else {
    notes.push('Flat site preview. ' + (paths.length ? 'Orange dashes show approximate county lines, not a survey.' : 'No lot boundary loaded.'));
    const n = drawing.gates.filter(g => g.type === 'walk').length;
    if (n !== +state.singleGates || drawing.gates.length - n !== +state.doubleGates)
      notes.push('Only mapped gates appear. Your estimate uses the gate counts in step 3.');
  }
  if (state.sections.length) notes.push('3D shows the main style on all runs. Pricing keeps your separate sections.');
  let frame, spec, timer, outline, labels, ready, visible = true;
  const refresh = () => frame?.contentDocument?.dispatchEvent(new Event('input'));
  function camera(mode) {
    if (!ready) return;
    const w = frame.contentWindow, orbit = w.__f3dCam;
    const line = spec.lines[0], gate = spec.gates[0];
    const near = mode === 'near';
    if (labels) labels.visible = mode === 'above';
    const angle = gate?.rot ?? Math.atan2(line.z2-line.z1,line.x2-line.x1);
    const mid = axis => gate ? gate[axis] + gate.ft/2*(axis==='x'?Math.cos(angle):Math.sin(angle)) : (line[axis+'1']+line[axis+'2'])/2;
    const center = axis => {
      const values = spec.lines.flatMap(l => [l[axis+'1'],l[axis+'2']]);
      if (visible && outline) for (const path of paths) for (const p of path) values.push(p[axis]);
      return (Math.min(...values)+Math.max(...values))/2;
    };
    orbit.set({theta:near?angle+1.85:mode==='above'?Math.PI/2:1.05,phi:near?1.32:mode==='above' ? .12 : .8,
      tx:near?mid('x'):center('x'),tz:near?mid('z'):center('z')});
    let distance = near ? Math.max(15,(gate?.ft || 7)*2/w.__cam().aspect) : w.__f3dFraming.fitDistance();
    if (!near && outline && visible) {
      const c = w.__cam();
      const {tx,tz} = orbit.get();
      const radius = paths.reduce((r,path) => path.reduce((v,p) => Math.max(v,Math.hypot(p.x-tx,p.z-tz)),r),0);
      distance = Math.max(distance, radius*1.08/Math.sin(Math.atan(Math.tan(c.fov*Math.PI/360)*Math.min(1,c.aspect))));
    }
    orbit.set({R:distance});
    refresh();
    for (const b of dialog.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed',String(b.dataset.look===mode));
  }
  function setEnabled(enabled) {
    for (const b of dialog.querySelectorAll('[data-look]')) b.disabled = !enabled;
  }
  function fail(text) {
    setEnabled(false);
    clearTimeout(timer);
    frame?.remove(); frame = null; ready = false;
    stage.querySelector('[role=status]').textContent = text;
  }
  function show() {
    fail('Building your plan…');
    labels = outline = null; lot.hidden = true;
    const id = picker.value, name = styles[id].name;
    get('.yp-price').textContent = ranges.get(id) || '';
    get('.yp-detail').textContent = tradeoff(name + ' ' + (styles[id].category || ''));
    get('[data-apply]').textContent = ranges.has(id) && id === state.fenceId ? 'Back to price' : 'Use for ballpark →';
    if (state.priceUnlocked && id !== state.fenceId) get('.yp-detail').textContent += ' Switching requires a project update in step 4.';
    get('h2').textContent = state.linearFeet + ' ft planned';
    get('.yp-note').textContent = notes.join(' ');
    try {
      spec = buildPreviewSpec({name,height:+state.height,length:state.linearFeet,geometry:drawing,
        singleGates:state.singleGates,doubleGates:state.doubleGates,overrides});
      const feet = Math.round(spec.lines.reduce((n,l)=>n+l.ft,0));
      get('h2').textContent = feet + ' ft · ' + spec.h + ' ft high · ' + spec.gates.length + (spec.gates.length===1?' gate':' gates');
      if (drawing && Math.abs(feet-state.linearFeet)>1) get('.yp-note').textContent += ' Estimate uses your edited length of ' + state.linearFeet + ' ft.';
    } catch(e) { fail(e.message); return; }
    frame = document.createElement('iframe');
    frame.title = '3D layout of ' + displayStyle(name);
    frame.style.visibility = 'hidden';
    frame.src = '/x3d/fence3d.html?embed=1&website=1#' + encodePreview(spec);
    stage.append(frame);
    timer = setTimeout(()=>fail('3D unavailable. Try another style or continue with your drawing.'),30000);
  }
  async function receive(e) {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.type !== 'GFS_F3D_READY' || ready) return;
    const active = frame, win = active.contentWindow;
    try {
      const css = win.document.createElement('style');
      css.textContent = 'body > :not(canvas,#load,script,style,.job-viewer-shell),.job-viewer-shell > :is(header,.job-viewer-summary,.job-viewer-footer),.job-viewer-main > :is(#rail,.job-viewer-drawer){display:none!important}.gfs-job-viewer .job-viewer-shell{grid-template-rows:minmax(0,1fr)}.gfs-job-viewer .job-viewer-main{grid-template-columns:minmax(0,1fr);padding:0;gap:0}';
      win.document.head.append(css);
      const result = await dimensions(win,spec).catch(()=>null);
      if (frame !== active) return;
      labels = result;
      if (paths.length) {
        const group = await boundary(win,paths).catch(()=>null);
        if (active !== frame) return;
        outline = group;
        if (group) {
          group.visible = visible; lot.hidden = false;
          lot.setAttribute('aria-pressed',String(visible));
        } else get('.yp-note').textContent = 'Lot outline unavailable. Check your map.';
      }
      clearTimeout(timer);
      ready = true;
      setEnabled(true);
      camera('yard');
      stage.querySelector('[role=status]').textContent = '';
      active.style.visibility = 'visible';
    } catch { fail('Could not display this plan. Your map is still available.'); }
  }
  picker.onchange = show;
  lot.onclick = () => {
    outline.visible = visible = !visible;
    lot.setAttribute('aria-pressed',String(visible));
    camera('yard');
  };
  dialog.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>camera(b.dataset.look));
  get('[data-close]').onclick = () => dialog.close();
  get('[data-edit]').onclick = () => { dialog.close(); edit(); };
  get('[data-apply]').onclick = () => { dialog.close(); apply(picker.value); };
  dialog.onclose = () => {
    clearTimeout(timer); frame = null;
    window.removeEventListener('message',receive);
    dialog.remove();
  };
  window.addEventListener('message',receive);
  document.body.append(dialog);
  dialog.showModal();
  show();
}
