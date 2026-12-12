// Grade Lab. Both views and the measurements use the same profile in feet.
import { $, $$, clamp, toast, reduced } from './ui.mjs';
import { webglOK } from './lab3d-ok.mjs';

const SEC = 8, N = 4, L = SEC * N, STEP = .25, NS = L / STEP + 1, IN = 1 / 12;
const CLEAR = { wood: 2.5 * IN, vinyl: 2 * IN };
const KICK = 5.5 * IN; // a 5½ in kickboard, as the app draws it
const PRESETS = {
  flat: () => 0,
  slope: x => (x - L / 2) * 3 / L, // 9 inches per section
  hump: x => 5 * IN * Math.exp(-((x - 13) ** 2) / 14),                    // a 5 in rise
  dip: x => -4 * IN * Math.exp(-((x - 19) ** 2) / 12),                    // a 4 in low spot
  rolling: x => (2.6 * Math.sin(x / 3.6) + 1.1 * Math.sin(x / 1.7 + 1)) * IN + x * .012,
  lumpy: x => (1.2 * Math.sin(x * 1.7) + .8 * Math.sin(x * 3.1 + 2) + 1.6 * Math.sin(x / 3)) * IN
};

export function grade(body, kit) {
  const { seg, bindSeg, math, fmt } = kit;
  const st = { yard: 'slope', style: 'wood', kick: false, mode: 'ground', ground: new Float32Array(NS), dirt: new Float32Array(NS), offs: new Float32Array(N + 1) };
  const hist = [];
  const snap = () => { hist.push({ yard: st.yard, kick: st.kick, style: st.style, g: st.ground.slice(), d: st.dirt.slice(), o: st.offs.slice() }); if (hist.length > 60) hist.shift(); };
  const preset = id => { st.yard = id; st.kick = false; for (let j = 0; j < NS; j++) st.ground[j] = PRESETS[id](j * STEP); st.dirt.fill(0); st.offs.fill(0); };
  preset('slope');

  body.innerHTML = `
    <style>
      .gl-tools.lab-ctl {grid-template-columns:minmax(0,1fr);gap:12px}
      .gl-tools :is(button,summary), .lab-body:has(.gl-tools) .lab-math summary {min-height:44px;min-width:44px;font-size:14px}
      .gl-tools #glPre,.gl-tools .gl-acts {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
      .gl-tools #glPre button,.gl-tools .gl-acts button {padding:5px;white-space:normal;line-height:1.2;width:100%;justify-content:center}
      .gl-tools #glPre [aria-pressed=true],.gl-tools #glKick[aria-pressed=true] {background:var(--copper-lt);color:#101b28}
      .gl-tools .gl-acts,.gl-tools .gl-read {grid-template-columns:1fr 1fr}
      .gl-tools .gl-read small {font-size:13px}
      .gl-tools #glSay,.gl-tools .gl-hint {font:normal 15px/1.35 var(--font);color:inherit;margin:0}
      .gl-tools .gl-hint {font-size:14px;color:var(--dim)}
      .grade-3d .l3d-pin:not(.gl-handle) {visibility:hidden}
      .grade-3d .gl-handle>span {min-height:44px;min-width:44px;display:grid;place-content:center}
      .lab-live .grade-3d .l3d-tag {font:600 13px/1.2 var(--font);text-transform:none;letter-spacing:0;background:#0c1b2bde;color:white}
      .lab-live .grade-3d .l3d-status {font-size:14px;text-align:center;background:#0c1b2bde}
      @media(min-width:760px){
        .lab-live:has(.gl-tools) {grid-template-columns:minmax(0,1fr) clamp(334px,35vw,400px);align-items:start}
        .lab-live>.grade-3d:not([hidden]),.lab-live:has(.gl-tools)>.gl-stage {position:sticky;top:calc(var(--top) + var(--sat));--l3d-fit:1}
        .lab-live>.grade-3d:not([hidden]) {height:min(64svh,540px)}
      }
      @media(min-width:760px) and (max-height:700px){
        .lab.tool:has(.gl-tools) .lab-how {order:3}
        .lab.tool:has(.gl-tools) .lab-head {display:flex;align-items:center;gap:12px}
        .lab.tool:has(.gl-tools) .lab-head :is(.eyebrow,#labLine) {display:none}
        .lab.tool:has(.gl-tools) .lab-head h2 {font-size:24px}
        .lab.tool:has(.gl-tools) .lab-nav {flex:1}
      }
    </style>
    <div class="grade-3d l3d-host" hidden><div class="l3d-wait"><span></span>Loading the yard in 3D…</div></div>
    <div class="gl-stage lab-vis"><canvas class="gl-cv" aria-label="A 32 foot fence on a shaped yard, seen from the side"></canvas>
      <div class="gl-zoom"><canvas class="gl-zcv" aria-label="Close-up of the bottom of the fence"></canvas><span class="mono" id="glZl">CLOSE-UP 4×</span></div>
      <div class="gl-hud"><div><b class="mono" id="glGap"></b><small>biggest gap under the fence</small></div><div><b class="mono" id="glTop"></b><small>top line</small></div></div>
      <div class="vis-note" id="glNote"></div></div>
    <div class="gl-tools lab-ctl">
      <div class="gl-row">
        <p class="gl-hint" id="glHint"></p>
        <div class="chips wrap" id="glPre" role="group" aria-label="Yard shape">${[['slope','Slope'],['dip','Low spot'],['hump','Hump'],['rolling','Rolling'],['lumpy','Lumpy'],['flat','Flat']].map(([k,n]) => `<button class="chip" data-pre="${k}">${n}</button>`).join('')}</div>
      </div>
      <div class="gl-row">
        <p id="glSay" role="status"></p>
        <div class="gl-acts">
          <button class="btn primary" data-a="gfs">Smooth &amp; rake</button>
          <button class="btn" data-a="kick" id="glKick">Add kickboard</button>
          <button class="btn ghost" data-a="undo">Undo</button>
          <button class="btn ghost" data-a="reset">Start over</button>
        </div>
      </div>
      <details class="gl-more"><summary>Adjust the fence or ground</summary>
        <div class="gl-more-b">
          <div class="gl-row"><div class="lab-label">Drag to adjust</div>${seg('mode', [['ground', 'Yard'], ['posts', 'Fence height'], ['dirt', 'Dirt']], st.mode)}</div>
          <div class="gl-row"><div class="lab-label">Fence</div>${seg('style', [['wood', 'Wood privacy'], ['vinyl', 'Vinyl privacy']], st.style)}</div>
          <div class="gl-acts">
            <button class="btn sm" data-a="smooth">Smooth the top</button>
            <button class="btn sm" data-a="fill">Rake in dirt</button>
          </div>
          <p class="gl-hint">A kickboard is a pressure-treated 2×6 along the bottom of a wood fence. A dip can still leave space below it.</p>
        </div>
      </details>
      <div class="readouts gl-read">
        <div><b class="mono" id="glOver"></b><small>with a gap over 4 in</small></div>
        <div><b class="mono" id="glBur"></b><small>with over 1 in buried</small></div>
        <div><b class="mono" id="glKink"></b><small>sharpest bend in the top</small></div>
        <div><b class="mono" id="glRise"></b><small>change from left to right</small></div>
      </div>
    </div>
    ${math(`<p><b>On a steep slope</b> we rack the fence to the grade. The rails slope between posts and the pickets stay upright. The slope here rises 9 inches every 8 feet. That’s just an example.</p>
      <p><b>Try Low spot.</b> The fence runs straight between posts. When the ground dips, the gap gets bigger. Smoothing the top can open it up even more. A pressure-treated 2×6 kickboard covers part of that space. We check what’s left on site.</p>
      <p><b>Wood privacy in clay.</b> We butt the dog-ear pickets tight and use three rails on a 6 ft fence. The galvanized steel posts are 8 ft long and 2⅜ in across the outside. We drive them 4 ft into the clay, 8 ft apart.</p>
      <p><b>How the drawing works.</b> We start the wood pickets 2½ in above grade at the posts and the vinyl 2 in up. The kickboard is 5½ in tall. We check gaps every 3 in between posts. Orange marks gaps over 1 in and red marks gaps over 4 in.</p>
      <p>Smoothing adjusts the fence height at the posts. Raking shows how much dirt it would take to meet the bottom. A deep hole may need more work than that.</p>`)}`;

  const cv = $('.gl-cv', body); let g = cv.getContext('2d');
  let W = 0, H = 0, k = 1, sx = 1, sy = 1, ox = 0, oy = 0;
  // fixed random texture so the soil and grass don't shimmer between frames
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const pebbles = Array.from({ length: 260 }, () => ({ x: rnd() * (L + 8) - 4, d: rnd() * 3.4 + .15, r: rnd() * 1.6 + .6, c: rnd() }));
  const blades = Array.from({ length: 700 }, () => ({ x: rnd() * (L + 8) - 4, h: 3 + rnd() * 6, lean: (rnd() - .5) * 3, c: rnd() }));
  const clods = Array.from({ length: 180 }, () => ({ x: rnd() * L, f: rnd(), r: 1 + rnd() * 2 }));
  const grain = Array.from({ length: 64 }, () => rnd());

  const fit = () => {
    const r = cv.getBoundingClientRect(); k = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    W = r.width; sx = (W - 40) / (L + 3); sy = sx;                 // same scale both ways: what you see is what the yard does
    const want = Math.round(clamp(sx * 14 + 65, 215, 520));
    if (Math.abs(r.height - want) > 2) { cv.style.height = want + 'px'; }
    H = want; cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    ox = 20 + sx * 1.5; oy = H - 30 - sy * 4;
    draw();
  };
  const X = x => ox + x * sx, Y = y => oy - y * sy, FX = px => (px - ox) / sx, FY = py => (oy - py) / sy;
  const at = (arr, x) => { const f = clamp(x / STEP, 0, NS - 1), i = Math.floor(f), t = f - i; return i >= NS - 1 ? arr[NS - 1] : arr[i] * (1 - t) + arr[i + 1] * t; };
  const surf = x => at(st.ground, x) + at(st.dirt, x);
  const base = i => at(st.ground, i * SEC) + st.offs[i];
  const lineAt = x => { const i = clamp(Math.floor(x / SEC), 0, N - 1), t = (x - i * SEC) / SEC; return base(i) * (1 - t) + base(i + 1) * t; };
  const bottomAt = x => lineAt(x) + (st.kick && st.style === 'wood' ? 0 : CLEAR[st.style]);

  function metrics() {
    let maxAt = L / 2 - 2, maxGap = Math.max(0, bottomAt(maxAt) - surf(maxAt)), over = 0, bur = 0;
    for (let x = STEP; x < L; x += STEP) {
      const pi = Math.round(x / SEC); if (Math.abs(x - pi * SEC) < .3) continue; // skip the post itself
      const gp = bottomAt(x) - surf(x);
      if (gp > maxGap + 1e-7) { maxGap = gp; maxAt = x; }
      if (gp > 4 * IN) over += STEP;
      if (gp < -1 * IN) bur += STEP;
    }
    let kink = 0, kinkAt = -1;
    for (let i = 1; i < N; i++) { const a1 = Math.atan((base(i) - base(i - 1)) / SEC), a2 = Math.atan((base(i + 1) - base(i)) / SEC), d = Math.abs(a2 - a1) * 180 / Math.PI; if (d > kink) { kink = d; kinkAt = i; } }
    return { maxGap, maxAt, over, bur, kink, kinkAt };
  }

  // ── drawing ──
  // Flat sawn boards: one tone per board with a little variation, not a rounded shading.
  const TONES = ['#cfa674', '#c79d69', '#d4ad7b', '#c39963', '#cca370', '#d0a977'];
  const woodFill = (i, p) => TONES[(i * 7 + p * 3 + (p >> 2)) % TONES.length];
  let scene = null;
  const S = { get style() { return st.style; }, get kick() { return st.kick; }, get mode() { return st.mode; }, get ground() { return st.ground; }, get dirt() { return st.dirt; }, get offs() { return st.offs; },
    NS, STEP, at: (a, x) => at(a, x), groundAt: x => at(st.ground, x), surf: x => surf(x), base: i => base(i), lineAt: x => lineAt(x), bottomAt: x => bottomAt(x) };
  function draw() {
    if (scene) {
      const m = metrics();
      try { scene.update(S, m, brush); }
      catch {
        if (scene.check) simplify();
        else { scene.dispose(); scene = null; drawing(); }
        return;
      }
      readouts(m);
      return;
    }
    if (!W) return;
    const m = metrics();
    paint(m, false);
    closeUp(m);
    readouts(m);
  }
  function paint(m, zoom) {
    g.clearRect(0, 0, W, H);
    // sky and a soft tree line
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0e2440'); sky.addColorStop(.6, '#183a5c'); sky.addColorStop(1, '#22476b'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(10,26,40,.7)'; g.beginPath(); g.moveTo(0, Y(7));
    for (let x = -2; x <= L + 4; x += .5) g.lineTo(X(x), Y(6.4 + .7 * Math.sin(x * .7) + .5 * Math.sin(x * 1.9 + 1) + .3 * Math.sin(x * 4.3)));
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
    // soil cross-section
    const soilTop = x => surf(clamp(x, 0, L));
    g.beginPath(); g.moveTo(0, H); for (let px = 0; px <= W; px += 2) g.lineTo(px, Y(soilTop(FX(px)))); g.lineTo(W, H); g.closePath();
    const soil = g.createLinearGradient(0, Y(2), 0, H); soil.addColorStop(0, '#6b4f36'); soil.addColorStop(.35, '#55402c'); soil.addColorStop(1, '#2f2219'); g.fillStyle = soil; g.fill();
    g.save(); g.clip();
    for (const p of pebbles) { const y = at(st.ground, clamp(p.x, 0, L)) - p.d; g.fillStyle = p.c > .6 ? 'rgba(160,140,115,.55)' : p.c > .3 ? 'rgba(40,28,18,.55)' : 'rgba(120,96,70,.5)'; g.beginPath(); g.ellipse(X(p.x), Y(y), p.r * 1.3, p.r, p.c * 3, 0, 7); g.fill(); }
    g.restore();
    // raked dirt berm with clods
    let anyDirt = false;
    g.beginPath(); for (let j = 0; j < NS; j++) { const x = j * STEP, y = st.ground[j] + st.dirt[j]; j ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); if (st.dirt[j] > .01) anyDirt = true; }
    for (let j = NS - 1; j >= 0; j--) g.lineTo(X(j * STEP), Y(st.ground[j])); g.closePath();
    if (anyDirt) { const dg = g.createLinearGradient(0, Y(1), 0, Y(-1)); dg.addColorStop(0, '#8a6644'); dg.addColorStop(1, '#5d432c'); g.fillStyle = dg; g.fill();
      for (const c of clods) { const d = at(st.dirt, c.x); if (d < .03) continue; g.fillStyle = c.f > .5 ? '#7a5a3c' : '#9b7550'; g.beginPath(); g.arc(X(c.x), Y(at(st.ground, c.x) + d * (.4 + .6 * c.f)), c.r, 0, 7); g.fill(); } }
    // lawn edge and grass blades (not on raked dirt)
    g.strokeStyle = '#3f6b33'; g.lineWidth = 3; g.beginPath(); for (let px = 0; px <= W; px += 2) { const x = FX(px); const y = Y(clamp(x, 0, L) === x ? surf(x) : surf(clamp(x, 0, L))); px ? g.lineTo(px, y) : g.moveTo(px, y); } g.stroke();
    for (const b of blades) { const x = b.x; if (x >= 0 && x <= L && at(st.dirt, x) > .05) continue; const y = Y(surf(clamp(x, 0, L))); g.strokeStyle = b.c > .5 ? '#4f8a3c' : '#3b6d2e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(x), y + 1); g.quadraticCurveTo(X(x) + b.lean * .5, y - b.h * .6, X(x) + b.lean, y - b.h); g.stroke(); }

    // ── fence ──
    const post = i => i * SEC;
    // shadow on the lawn behind the fence
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(X(0), Y(base(0) + 6)); for (let i = 0; i <= N; i++) g.lineTo(X(post(i)) + 10, Y(base(i) + 6.1)); for (let i = N; i >= 0; i--) g.lineTo(X(post(i)) + 4, Y(base(i))); g.fill();
    // posts below ground (driven steel) and stubs where a post is raised
    for (let i = 0; i <= N; i++) { const x = X(post(i)), gr = at(st.ground, post(i)); g.fillStyle = 'rgba(200,210,220,.85)'; g.fillRect(x - 2.5, Y(gr), 5, 4 * sy); }
    // sections
    for (let i = 0; i < N; i++) {
      // Wood is seen from the good side: pickets run continuously, with a box picket covering each post.
      const xa = st.style === 'wood' ? post(i) : post(i) + .35, xb = st.style === 'wood' ? post(i + 1) : post(i + 1) - .35;
      if (st.style === 'wood') {
        // dog-ear pickets: 5½ in boards butted tight, each top corner clipped 1 in at 45°
        const n = Math.round((xb - xa) / (5.5 * IN)), w = (xb - xa) / n, ear = 1 * IN;
        for (let p = 0; p < n; p++) {
          const x0 = xa + p * w, x1 = x0 + w, b0 = bottomAt(x0) + (st.kick ? KICK - IN : 0), b1 = bottomAt(x1) + (st.kick ? KICK - IN : 0), t0 = lineAt(x0) + 74.5 * IN, t1 = lineAt(x1) + 74.5 * IN;
          g.fillStyle = woodFill(i, p);
          g.beginPath(); g.moveTo(X(x0), Y(b0)); g.lineTo(X(x1), Y(b1)); g.lineTo(X(x1), Y(t1 - ear)); g.lineTo(X(x1 - ear), Y(t1)); g.lineTo(X(x0 + ear), Y(t0)); g.lineTo(X(x0), Y(t0 - ear)); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(70,45,20,.75)'; g.lineWidth = .7; g.stroke();
          g.fillStyle = 'rgba(255,240,210,.18)'; g.beginPath(); g.moveTo(X(x0 + ear), Y(t0)); g.lineTo(X(x1 - ear), Y(t1)); g.lineTo(X(x1 - ear), Y(t1) + 1.2); g.lineTo(X(x0 + ear), Y(t0) + 1.2); g.fill(); // light catching the cut top
          // grain
          g.strokeStyle = 'rgba(120,80,40,.22)'; g.lineWidth = .6;
          for (let q = 0; q < 2; q++) { const gx = X(x0) + (X(x1) - X(x0)) * (.3 + .4 * grain[(i * 16 + p + q * 7) % 64]); g.beginPath(); g.moveTo(gx, Y(b0) - 3); g.bezierCurveTo(gx + 1.5, Y(t0) * .6 + Y(b0) * .4, gx - 1.5, Y(t0) * .3 + Y(b0) * .7, gx, Y(t0) + 6); g.stroke(); }
        }
        if (st.kick) { const ka = xa, kb = xb, kg = g.createLinearGradient(0, Y(lineAt(ka) + KICK), 0, Y(lineAt(ka)));
          kg.addColorStop(0, '#9b8a5f'); kg.addColorStop(1, '#6f6340'); g.fillStyle = kg;
          g.beginPath(); g.moveTo(X(ka), Y(lineAt(ka))); g.lineTo(X(kb), Y(lineAt(kb))); g.lineTo(X(kb), Y(lineAt(kb) + KICK)); g.lineTo(X(ka), Y(lineAt(ka) + KICK)); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,30,15,.6)'; g.lineWidth = 1; g.stroke(); }
      } else {
        const b0 = bottomAt(xa), b1 = bottomAt(xb), t0 = lineAt(xa) + 72 * IN, t1 = lineAt(xb) + 72 * IN;
        const vg = g.createLinearGradient(0, Y(t0), 0, Y(b0)); vg.addColorStop(0, '#fdfdfb'); vg.addColorStop(1, '#e4e6e3'); g.fillStyle = vg;
        g.beginPath(); g.moveTo(X(xa), Y(b0)); g.lineTo(X(xb), Y(b1)); g.lineTo(X(xb), Y(t1)); g.lineTo(X(xa), Y(t0)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(140,150,160,.55)'; g.lineWidth = .7;
        for (let p = 1; p < 14; p++) { const x = xa + (xb - xa) * p / 14; g.beginPath(); g.moveTo(X(x), Y(bottomAt(x) + 3 * IN)); g.lineTo(X(x), Y(lineAt(x) + 66 * IN)); g.stroke(); }
        for (const rh of [CLEAR.vinyl + 1.5 * IN, 66 * IN]) { g.fillStyle = '#f2f3f1'; g.strokeStyle = 'rgba(120,130,140,.6)'; g.beginPath(); g.moveTo(X(xa), Y(lineAt(xa) + rh)); g.lineTo(X(xb), Y(lineAt(xb) + rh)); g.lineTo(X(xb), Y(lineAt(xb) + rh + 5 * IN)); g.lineTo(X(xa), Y(lineAt(xa) + rh + 5 * IN)); g.closePath(); g.fill(); g.stroke(); }
      }
    }
    // posts above ground
    for (let i = 0; i <= N; i++) {
      const x = X(post(i)), gr = at(st.ground, post(i)), b = base(i), top = b + (st.style === 'wood' ? 67 * IN : 76 * IN), w = st.style === 'wood' ? 4.5 * IN * sx * 2.2 : 5 * IN * sx * 2.2;
      if (st.style === 'wood') { if (b > gr + .05) { g.fillStyle = 'rgba(200,210,220,.9)'; g.fillRect(x - 2.5, Y(b), 5, Y(gr) - Y(b)); } continue; }
      { const pg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); pg.addColorStop(0, '#dfe2e0'); pg.addColorStop(.5, '#ffffff'); pg.addColorStop(1, '#d4d8d6'); g.fillStyle = pg; g.fillRect(x - w / 2, Y(top), w, Y(Math.min(gr, b)) - Y(top)); g.fillStyle = '#f6f7f5'; g.fillRect(x - w / 2 - 2, Y(top) - 5, w + 4, 6); }
      if (b > gr + .05) { g.fillStyle = 'rgba(200,210,220,.9)'; g.fillRect(x - 2.5, Y(b), 5, Y(gr) - Y(b)); }
    }
    // gaps (red) and fence in the dirt (orange)
    for (let x = STEP; x < L; x += STEP) {
      const pi = Math.round(x / SEC); if (Math.abs(x - pi * SEC) < .4) continue;
      const bt = bottomAt(x), s = surf(x), gp = bt - s;
      if (gp > 1 * IN) { g.fillStyle = gp > 4 * IN ? 'rgba(239,91,91,.75)' : 'rgba(240,168,101,.55)'; g.fillRect(X(x - STEP / 2), Y(bt), sx * STEP + .5, (gp) * sy); }
      else if (gp < -1 * IN) { g.fillStyle = 'rgba(255,170,60,.9)'; g.fillRect(X(x - STEP / 2), Y(s) - 2, sx * STEP + .5, 3); }
    }
    if (zoom) return;
    // biggest-gap callout
    if (m.maxGap > 1 * IN) { const x = X(m.maxAt), yb = Y(bottomAt(m.maxAt)), ys = Y(surf(m.maxAt));
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, yb); g.lineTo(x, ys); g.stroke();
      const label = `${fmt(m.maxGap * 12, 1)}″ gap`; g.font = '700 12px "IBM Plex Mono", monospace'; const tw = g.measureText(label).width + 12;
      g.fillStyle = 'rgba(6,12,20,.85)'; roundRect(x - tw / 2, ys + 8, tw, 20, 6); g.fill(); g.fillStyle = '#ffb3b3'; g.textAlign = 'center'; g.fillText(label, x, ys + 22); }
    // sharpest kink marker
    if (m.kinkAt > 0 && m.kink > 1.5) { const x = X(post(m.kinkAt)), y = Y(base(m.kinkAt) + (st.style === 'wood' ? 74.5 : 76) * IN) - 10; g.fillStyle = '#f0a865'; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x - 6, y - 4); g.lineTo(x + 6, y - 4); g.fill(); }
    // post handles in post mode
    if (st.mode === 'posts') for (let i = 0; i <= N; i++) { const x = X(post(i)), y = Y(base(i) + (st.style === 'wood' ? 74.5 : 76) * IN) - 16;
      g.fillStyle = 'rgba(61,127,224,.95)'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x - 4, y - 2); g.lineTo(x + 4, y - 2); g.fill(); g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x - 4, y + 2); g.lineTo(x + 4, y + 2); g.fill();
      if (Math.abs(st.offs[i]) > .01) { g.font = '600 11px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.fillStyle = '#cfe6ff'; g.fillText(`${st.offs[i] > 0 ? '+' : '−'}${fmt(Math.abs(st.offs[i]) * 12, 1)}″`, x, y - 16); } }
    // brush ring
    if (brush && st.mode !== 'posts') { g.strokeStyle = st.mode === 'dirt' ? 'rgba(240,168,101,.9)' : 'rgba(140,199,255,.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(brush.x), Y(surf(clamp(brush.x, 0, L))), (st.mode === 'dirt' ? 1.2 : 3) * sx, 8, 0, 0, 7); g.stroke(); }
    // scale
    g.font = '600 11px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.fillStyle = 'rgba(234,240,247,.7)';
    for (let i = 0; i <= N; i++) g.fillText(`${i * SEC}′`, X(post(i)) - 6, H - 6);

  }
  const gapText = gap => gap < .001 * IN ? '0 in' : gap < .1 * IN ? 'under 0.1 in' : fmt(gap * 12, 1) + ' in';
  function readouts(m) {
    const gap = gapText(m.maxGap);
    $('#glGap', body).textContent = gap;
    $('#glTop', body).textContent = m.kink < 1 ? 'Smooth' : m.kink < 2.5 ? 'Slight bends' : 'Uneven';
    $('#glOver', body).textContent = `${fmt(m.over, 0)} ft`;
    $('#glBur', body).textContent = `${fmt(m.bur, 0)} ft`;
    $('#glKink', body).textContent = `${fmt(m.kink, 1)}°`;
    const rise = (st.ground[NS - 1] - st.ground[0]) / IN;
    $('#glRise', body).textContent = Math.abs(rise) < .05 ? 'Level' : fmt(Math.abs(rise), 1) + (rise > 0 ? ' in up' : ' in down');
    const hint = {ground:'Drag up or down to shape the yard.', posts:'Drag at a post to adjust the fence height.', dirt:'Drag along the gap to rake in dirt.'}[st.mode];
    $('#glHint', body).textContent = hint;
    $('#glNote', body).textContent = 'Side view · 32 ft';
    const kick = $('#glKick', body);
    kick.disabled = st.style !== 'wood';
    kick.setAttribute('aria-pressed', st.kick);
    kick.textContent = st.kick ? 'Remove board' : 'Add kickboard';
    for (const b of $$('[data-pre]', body)) b.setAttribute('aria-pressed', b.dataset.pre === st.yard);
    for (const b of $$('[data-name=style] button', body)) b.setAttribute('aria-pressed', b.dataset.v === st.style);
    if (scene) {
      const [run, close] = scene.stage.views;
      run.tag.querySelector('.l3d-tag').textContent = '32 ft run · 8 ft between posts';
      const top = m.kink < 1 ? 'Smooth top' : m.kink < 2.5 ? 'Top bends slightly' : 'Uneven top';
      run.tag.querySelector('.l3d-status').textContent = 'Biggest gap ' + gap + ' · ' + top;
      const gx = m.maxGap > .3 * IN ? m.maxAt : L / 2;
      close.tag.querySelector('.l3d-tag').textContent = (st.kick ? 'Kickboard' : 'Close-up') + ' · ' + fmt(gx, Number.isInteger(gx) ? 0 : 2) + ' ft from left';
    }
  }
  // 4× close-up of the bottom of the fence where the gap is biggest (or the middle of the run).
  const zc = $('.gl-zcv', body), zg = zc.getContext('2d');
  function closeUp(m) {
    const r = zc.getBoundingClientRect(); if (!r.width) return;
    zc.width = r.width * k; zc.height = r.height * k; zg.setTransform(k, 0, 0, k, 0, 0);
    const cx = clamp(m.maxGap > .3 * IN ? m.maxAt : L / 2, r.width / sx / 8, L - r.width / sx / 8), cy = (bottomAt(cx) + surf(cx)) / 2;
    const keep = { g, W, H, sx, sy, ox, oy };
    g = zg; W = r.width; H = r.height; sx = keep.sx * 4; sy = keep.sy * 4; ox = W / 2 - cx * sx; oy = H / 2 + cy * sy;
    try { paint(m, true); } finally { ({ g, W, H, sx, sy, ox, oy } = keep); }
    $('#glZl', body).textContent = 'CLOSE-UP 4× · ' + gapText(m.maxGap) + ' gap';
  }
  function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  // ── actions ──
  function smoothTop() {
    const gp = Array.from({ length: N + 1 }, (_, i) => at(st.ground, i * SEC));
    let t = gp.slice();
    for (let r = 0; r < 2; r++) t = t.map((v, i) => i === 0 || i === N ? v : (t[i - 1] + 2 * v + t[i + 1]) / 4);
    for (let i = 0; i <= N; i++) st.offs[i] = clamp(t[i] - gp[i], -2 * IN, 12 * IN);
    // lift any section a hump would still push into (the app's "lift out of the ground")
    for (let pass = 0; pass < 6; pass++) for (let i = 0; i < N; i++) { let worst = 0; for (let x = i * SEC + .5; x < (i + 1) * SEC - .5; x += STEP) worst = Math.max(worst, surf(x) - bottomAt(x)); if (worst > 0) { st.offs[i] = Math.min(st.offs[i] + worst, 12 * IN); st.offs[i + 1] = Math.min(st.offs[i + 1] + worst, 12 * IN); } }
  }
  function fillGaps() {
    for (let j = 0; j < NS; j++) st.dirt[j] = Math.max(0, bottomAt(j * STEP) - st.ground[j]);
  }
  const say = text => { $('#glSay', body).textContent = text; };
  const explain = () => say({
    slope: 'When it’s too steep to follow cleanly, we rack the fence. The rails slope and the pickets stay upright.',
    dip: 'The ground dips between posts. Try a kickboard and check the gap that’s left.',
    hump: 'The ground rises into the fence here. Try smoothing the top to clear the hump.',
    flat: 'The ground is level. Drag down between two posts to make a low spot.',
    rolling: 'Smoothing the top can leave a bigger gap at the bottom. Watch the close-up.',
    lumpy: 'The rails run straight between posts. Small dips leave gaps underneath.'
  }[st.yard] || 'Try smoothing the top and check the gap below it.');
  explain();
  function undo() {
    const h = hist.pop();
    if (!h) return toast('Nothing to undo');
    st.ground.set(h.g); st.dirt.set(h.d); st.offs.set(h.o);
    st.yard = h.yard; st.style = h.style; st.kick = h.kick;
    explain();
  }
  let gfsT = 0;
  body.addEventListener('click', e => {
    const p = e.target.closest('[data-pre]');
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!p && !a) return;
    clearTimeout(gfsT);
    if (a === 'undo') { undo(); draw(); return; }
    snap();
    if (p || a === 'reset') {
      if (a === 'reset') {
        st.mode = 'ground';
        st.style = 'wood';
        for (const b of $$('[data-name=mode] button', body)) b.setAttribute('aria-pressed', b.dataset.v === st.mode);
      }
      preset(p?.dataset.pre || 'slope');
      explain();
    }
    if (a === 'smooth' || a === 'gfs') {
      if (a === 'gfs') st.dirt.fill(0);
      smoothTop();
      say('We adjusted the fence height at the posts. The rails still follow the slope.');
    }
    if (a === 'fill' || a === 'gfs') {
      const fill = () => {
        if (!live) return;
        fillGaps(); draw();
        say((a === 'gfs' ? 'Then dirt raked in ' : 'Dirt raked in ') + 'to meet the bottom in this example. Deep dips may need more work.');
      };
      if (a === 'gfs') gfsT = setTimeout(fill, reduced.matches ? 80 : 1100);
      else return fill();
    }
    if (a === 'kick') {
      st.kick = !st.kick;
      if (st.kick) say('The kickboard is a pressure-treated 2×6. Check the close-up for any gap left under it.');
      else explain();
    }
    draw();
  });
  bindSeg(body, (n, v) => {
    clearTimeout(gfsT);
    if (n === 'mode') { st.mode = v; explain(); }
    if (n === 'style') { snap(); st.style = v; st.kick = false; explain(); }
    draw();
  });

  // ── touch ──
  let drag = null, brush = null, live = true;
  // one repaint per screen frame, however fast the finger sends moves
  let pend = 0; const redraw = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; if (live) draw(); }); };
  // where a finger is, in feet along the run and height: from the drawing, or from the 3D views
  const where = e => { if (scene) return scene.pick(e.clientX, e.clientY); const r = cv.getBoundingClientRect(); return { x: FX(e.clientX - r.left), y: FY(e.clientY - r.top) }; };
  const fingers = new Set();
  const down = e => {
    fingers.add(e.pointerId);
    clearTimeout(gfsT);
    if (fingers.size > 1) { if (drag) undo(); drag = null; draw(); return; }
    const p = where(e); if (!p) return;
    const target = e.currentTarget; try { target.setPointerCapture(e.pointerId); } catch { }
    const { x, y } = p;
    snap();
    if (st.mode === 'posts') { let best = -1, bd = 1e9; for (let i = 0; i <= N; i++) { const d = Math.abs(x - i * SEC); if (d < bd) { bd = d; best = i; } } if (bd > 3) { hist.pop(); return; } drag = { kind: 'post', i: best, y0: y, o0: st.offs[best] }; }
    else drag = { kind: st.mode, x, y };
    move(e);
  };
  cv.addEventListener('pointerdown', down);
  const move = e => {
    if (fingers.size > 1) return;
    const p = where(e); if (!p) return;
    const { x, y } = p;
    brush = { x }; if (!drag) { if (st.mode !== 'posts') redraw(); return; }
    if (drag.kind !== 'ground') say('Check the gap under the fence as you drag.');
    if (drag.kind === 'post') st.offs[drag.i] = Math.round(clamp(drag.o0 + (y - drag.y0) * .4, -4 * IN, 18 * IN) * 48) / 48; // quarter inches
    if (drag.kind === 'ground') { const R = 2.5, dy = (y - drag.y) * .25; drag.y = y; for (let j = 0; j < NS; j++) { const d = j * STEP - x; if (Math.abs(d) > R * 2) continue; const w = Math.exp(-(d * d) / (R * R)); st.ground[j] = clamp(st.ground[j] + dy * w, -1.5, 2); } if (dy) { st.yard = null; explain(); } }
    if (drag.kind === 'dirt') { const R = 1.2; for (let j = 0; j < NS; j++) { const xx = j * STEP, d = xx - x; if (Math.abs(d) > R) continue; const gap = bottomAt(xx) - (st.ground[j] + st.dirt[j]); if (gap > 0) st.dirt[j] += gap * (1 - Math.abs(d) / R) * .5; } }
    redraw();
  };
  cv.addEventListener('pointermove', move);
  const up = e => { if (e?.pointerId != null) fingers.delete(e.pointerId); drag = null; if (pend) { cancelAnimationFrame(pend); pend = 0; draw(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { brush = null; draw(); });
  readouts(metrics());
  const ro = new ResizeObserver(fit); ro.observe(cv);
  const host = $('.grade-3d', body);
  const stage = $('.gl-stage', body);
  function connect(next) {
    scene = next;
    const run = scene.stage.views[0];
    const status = document.createElement('p');
    status.className = 'l3d-status';
    run.tag.append(status);
    run.inset.bottom = 42;
    // Keep the ground visible under the boards and leave room for the controls.
    scene.stage.ground?.pressGrass?.(-L / 2, L / 2, -1, .2);
    run.maxH = 320;
    scene.stage.views[1].maxH = 220;
    scene.stage.layout?.();
    const canvas = $('.l3d-cv', host);
    canvas.setAttribute('aria-label', '32 foot fence and close-up of the ground below it');
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => { brush = null; draw(); });
    body.__grade = { check: () => scene?.check?.() || [], metrics, st, draw, get stage() { return scene?.stage; } };
    draw();
  }
  function drawing() {
    host.hidden = true;
    stage.hidden = false;
    fit();
  }
  async function simplify() {
    scene?.dispose();
    scene = null;
    try {
      const T = await import('/x3d/gfs/vendor/three.module.js');
      if (live) connect(simpleScene(host, T));
    } catch {
      if (live) drawing();
    }
  }
  async function load() {
    host.hidden = false;
    stage.hidden = true;
    let mod;
    try {
      mod = await import('./grade3d.mjs');
    } catch {
      // Distinguish a missing local renderer from a broken shared dependency.
      const shared = await import('./lab3d.mjs').catch(() => null);
      if (!live) return;
      if (shared) drawing();
      else simplify();
      return;
    }
    if (!live) return;
    $('.l3d-wait', host)?.remove();
    try {
      connect(mod.createGradeScene(host, { specs: kit.specs, L, SEC, N }));
    } catch {
      simplify();
    }
  }
  if (webglOK()) load();
  return () => {
    live = false;
    clearTimeout(gfsT);
    cancelAnimationFrame(pend);
    ro.disconnect();
    scene?.dispose();
    scene = null;
    delete body.__grade;
  };
}

// A missing surface export can prevent the entire engine module graph from linking.
// Keep a lightweight, untextured section available using the shared Three.js module.
function simpleScene(host, T) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xa6cce1);
  renderer.setScissorTest(true);
  const world = new T.Scene(), parts = new T.Group();
  const sun = new T.DirectionalLight(0xfff4dd, 2);
  sun.position.set(-4, 7, 5);
  world.add(parts, sun, new T.HemisphereLight(0xffffff, 0xbba28b, 1.8));
  host.innerHTML = '<div class="l3d"><div class="l3d-over"></div></div>';
  const wrap = $('.l3d', host), canvas = renderer.domElement;
  wrap.prepend(canvas);
  canvas.className = 'l3d-cv';
  canvas.style.touchAction = 'none';
  const views = [0, 1].map(() => {
    const tag = document.createElement('div');
    tag.className = 'l3d-view';
    tag.innerHTML = '<span class="l3d-tag"></span>';
    $('.l3d-over', host).append(tag);
    return { tag, inset: {}, camera: new T.OrthographicCamera() };
  });
  const materials = new Map();
  function add(geo, color, z) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(geo, materials.get(color));
    mesh.position.z = z;
    parts.add(mesh);
    return mesh;
  }
  function board(a, b, bottom, top, z, depth, color, ear = 0) {
    const path = new T.Shape();
    path.moveTo(a, bottom(a));
    path.lineTo(b, bottom(b));
    path.lineTo(b, top(b) - ear);
    if (ear) {
      path.lineTo(b - ear, top(b - ear));
      path.lineTo(a + ear, top(a + ear));
    }
    path.lineTo(a, top(a) - ear);
    add(new T.ExtrudeGeometry(path, { depth, bevelEnabled: false }), color, z);
  }
  function clear() {
    for (const part of parts.children) part.geometry.dispose();
    parts.clear();
  }
  function render() {
    const w = host.clientWidth, h = host.clientHeight || 400;
    if (!w) return;
    wrap.style.height = h + 'px';
    renderer.setSize(w, h, false);
    const split = Math.round(h * .6);
    views.forEach((v, i) => {
      const y = i ? split : 0, height = i ? h - split : split;
      Object.assign(v.tag.style, { top: y + 'px', width: '100%', height: height + 'px' });
      v.scale = Math.min(w / (i ? 5 : 34), Math.max(1, height - (i ? 35 : 65)) / (i ? 2 : 14));
      const dx = w / v.scale / 2, dy = height / v.scale / 2;
      Object.assign(v.camera, {left: -dx, right: dx, top: dy, bottom: -dy});
      v.camera.position.set(v.x, v.y + 1.5, 25);
      v.camera.lookAt(v.x, v.y, 0);
      v.camera.updateProjectionMatrix();
      renderer.setViewport(0, h - y - height, w, height);
      renderer.setScissor(0, h - y - height, w, height);
      renderer.render(world, v.camera);
    });
  }
  const observer = new ResizeObserver(render);
  observer.observe(host);
  return {
    stage: { views },
    update(S, m) {
      clear();
      const wood = S.style === 'wood';
      const line = inches => x => S.lineAt(x) + inches * IN;
      const yard = new T.Shape();
      yard.moveTo(0, -7);
      for (let j = 0; j < NS; j++) yard.lineTo(j * STEP, S.surf(j * STEP));
      yard.lineTo(L, -7);
      add(new T.ExtrudeGeometry(yard, {depth: 4, bevelEnabled: false}), 0x825b3e, -4);
      for (let i = 0; i <= N; i++) {
        const a = i * SEC, b = a + SEC;
        const pipe = add(new T.CylinderGeometry(1.1875 * IN, 1.1875 * IN, 8, 16), 0xbcc6cf, 0);
        pipe.position.set(a, S.groundAt(a), 0);
        if (!wood) add(new T.BoxGeometry(5 * IN, 6.3, 5 * IN), 0xfdfdfd, 0).position.set(a, S.base(i) + 3.15, 0);
        if (i === N) break;
        const count = wood ? 18 : 14;
        for (let j = 0; j < count; j++) {
          const x = a + SEC * j / count;
          board(x, a + SEC * (j + 1) / count, S.kick ? line(5.5) : S.bottomAt,
            line(wood ? 74.5 : 72), -.32, .06, wood ? [0xd6b181, 0xcfa876, 0xdab988][j % 3] : 0xffffff, wood ? IN : 0);
        }
        for (const r of wood ? [7, 36, 65] : [2, 67])
          board(a, b, line(r), line(r + (wood ? 3.5 : 5)), -.26, .125, wood ? 0xc69961 : 0xeeeeee);
        if (S.kick) board(a, b, line(0), line(5.5), -.32, .125, 0x978251);
      }
      for (let j = 0; j < NS - 1; j++) {
        const a = j * STEP, gap = S.bottomAt(a) - S.surf(a);
        if (gap > IN) board(a, a + STEP, S.surf, S.bottomAt, -.1, .01, gap > 4 * IN ? 0xde604d : 0xf7a753);
      }
      const x = m.maxGap > .3 * IN ? m.maxAt : L / 2;
      Object.assign(views[0], {x: L / 2, y: 1});
      Object.assign(views[1], {x, y: (S.surf(x) + S.bottomAt(x)) / 2});
      render();
    },
    pick(x, y) {
      for (const v of views) {
        const r = v.tag.getBoundingClientRect();
        if (y >= r.top && y <= r.bottom) return {x: v.x + (x - r.left - r.width / 2) / v.scale, y: v.y - (y - r.top - r.height / 2) / v.scale};
      }
      return null;
    },
    dispose() {
      observer.disconnect(); clear();
      for (const mat of materials.values()) mat.dispose();
      renderer.dispose();
    }
  };
}
