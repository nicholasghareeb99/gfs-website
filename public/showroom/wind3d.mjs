// Wind in 3D: the chosen style, built from the Executive App's own model, three sections long,
// with the wind blowing across it (+x) and the air drawn as smoke lines through the middle of the
// first section, like smoke in a wind tunnel.
//
// The lines are the average flow from wind-plan.mjs (open-yard wind profile, air through an open
// fence by screen loss, the swirl behind a fence under about 30% open, Perera's slow wake, and the
// rest going over the top). The same amount of air flows between neighbouring lines, so they crowd
// where it's fast. Dashes move along them at the local speed, slowed way down.
// Red arrows on the face show the push from ASCE 7; their length goes with lb per sq ft.
import { THREE, IN, createStage, fence, reveal, solids, overlaps } from './lab3d.mjs';
import { flowField, streamlines, footingLean, PIVOT } from './wind-plan.mjs';
import { STYLE, STYLE_ND } from './dig-plan.mjs';

// the app models drawn for each style in the Wind tool
const MODELS = {
  privacy: { name: () => STYLE_ND, noDig: true },
  shadowbox: { name: h => `Shadowbox ${h}ft (PT)` },
  lattice: { name: () => 'Lattice Top' },
  picket: { name: () => "3'/4' wood spaced picket" },
  split: { name: h => (h === 3 ? "3' cedar split rail" : '4’ cedar split rail'), extra: { wire: 'none' } },
  alu: { name: () => 'Aluminum 3-Rail 4ft' },
  chain: { name: h => `Galv Chain Link ${h}ft` }
};
// post: 'store' draws solid privacy on ordinary 4×4 posts (the app's dug-post model) instead of GFS's
// boxed steel, so the fence that goes over is not drawn as ours
export const windModel = (id, h, post) => { const m = MODELS[id]; if (!m) return m; const dug = id === 'privacy' && (post === 'store' || post === 'rot'); return { name: dug ? STYLE : m.name(h), noDig: dug ? false : m.noDig, extra: m.extra }; };

const BAYS = 3, Z0 = -1.5;
// fittings that wrap or plug into a post or rail by design (bands, caps, rails into punched or mortised posts)
const FITTING = /^(tensionband|braceband|loopcap|cap|railend|tensionbar|fabrictie|staple|fastener)$/;
const POSTISH = /^(post|termpost|linepost)$/;

export function createWindScene(host, { specs } = {}) {
  const st = createStage(host, { views: [{ id: 'main' }], soilDepth: 12, width: 320, back: 160, home: { yaw: -.4, pitch: .1 } });
  const R = st.root;
  let built = null, field = null, fkey = '', smokeFor = '', S = null, live = true, clock = 0;
  const concrete = new THREE.MeshStandardMaterial({ color: 0x96938b, roughness: .97 }), holeMat = new THREE.MeshBasicMaterial({ color: 0x1d140c }), stubMat = new THREE.MeshStandardMaterial({ color: 0x3f2c1d, roughness: 1 }), rotFace = new THREE.MeshStandardMaterial({ color: 0x5b4027, roughness: 1 }), clodMat = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 });
  // ── how the fence moves ──
  // Every post has its own angle from plumb and its own speed. Standing, a post is a stiff spring that
  // follows the wind's push, gusts and all (about half a degree at the top for 6 ft privacy in a 58 mph
  // gust, from beam bending). Once it gives it is a falling body: the wind's torque (fading as the fence
  // lays over and shows the wind less of itself) plus its own weight, turning the section about the
  // break. Worked from the mass of one bay (about 62 kg for 6 × 8 ft of pine) that takes 0.35 to 0.7 s,
  // and the top edge lands at 25 to 30 mph, so it bounces once and settles. The posts don't all go in
  // the same instant: one goes, and the load it drops onto its neighbours takes them a moment later,
  // so the run twists as it falls. Boards between two posts take the angle between theirs.
  const DEG = Math.PI / 180, DOWN = 84 * DEG, BOUNCE = .18, ORDER = [.11, 0, .05, .16];
  // Three 2×4 rails tie each post to the next. Bent the weak way over an 8 ft section they pass about
  // 16 lb per inch each (12·E·I/L³, E 1.2 million psi, I 0.98 in⁴); at 1, 3 and 5 ft up that is about
  // 9,000 N·m for every radian one post turns past its neighbour. So a post that lets go drags the
  // next one after it, and a section never twists far: about 10° is where the rails themselves break.
  const RAIL_K = 9000, RAIL_C = 420, STEP = 1 / 240;
  // a run on the ground lies on its own posts and stubs, so not dead flat: each post rests a few degrees short
  const LIE = [0, 1.2, .4, 1.4];
  const Mx = new THREE.Matrix4(), Ma = new THREE.Matrix4(), Mb = new THREE.Matrix4();
  function restAngle(i) {      // where post i ends up once things settle, radians
    const b = built, f = S?.fail;
    if (!f) return .25 * DEG * Math.min(1.5, (S ? S.V / 58 : 0) ** 2);
    if (!f.down) return 1.4 * DEG * Math.min(1, f.frac) ** 2;
    if (f.mode === 'bends') return (2 + 4 * Math.min(1, (f.frac - 1) / .35)) * DEG;
    if (f.mode === 'tips') return footingLean(f.frac * f.frac, weightRatio());      // footings turn in the ground; the fence leans and stays
    return b.partial && (i === 0 || i === BAYS) ? 1.4 * DEG : DOWN - LIE[i % LIE.length] * DEG;
  }
  // the panel's weight about the ground line, over what the ground holds at its limit (both per post)
  function weightRatio() { const hM = S.h * .3048, m = 62 * (S.h / 6) * (built.bay / 8), f = S.fail; return m * 9.81 * hM / 2 / (S.perPost / (f.frac * f.frac) * 4.448 * .55 * hM); }
  function stepPosts(dt) {
    let moving = false;
    for (let left = Math.min(dt, .1); left > 1e-6; left -= STEP) if (stepOnce(Math.min(STEP, left))) moving = true;
    return moving;
  }
  function stepOnce(dt) {
    const b = built, f = S?.fail, flat = !!f?.down && f.mode === 'snaps'; clock += dt;
    // one gust for the whole run: a gust is far longer than three sections of fence
    const gust = 1 + .38 * Math.sin(clock * 2.3) * Math.sin(clock * .71 + 1) + .05 * Math.sin(clock * 21);
    const hM = S.h * .3048, m = 62 * (S.h / 6) * (b.bay / 8), I = m * hM * hM / 3, tg = m * 9.81 * hM / 2;
    const tw = S.perPost * 4.448 * .55 * hM;
    const falls = i => flat && !(b.partial && (i === 0 || i === BAYS)), free = i => i >= 0 && i <= BAYS && falls(i) && b.go[i] >= 0 && clock >= b.go[i] && !b.hit[i];      // once a post has hit the ground its rails have given
    let moving = false;
    for (let i = 0; i <= BAYS; i++) {
      if (!falls(i)) {
        b.go[i] = -1;
        const settled = f?.down && f.mode !== 'snaps';      // a bent pipe or a turned footing stays where the gust left it, and only rocks a little
        const want = restAngle(i) * (settled ? 1 + (gust - 1) * (f.mode === 'tips' ? .04 : .25) : gust);
        b.om[i] += (90 * (want - b.th[i]) - 11 * b.om[i]) * dt;
      } else {
        if (b.go[i] < 0) b.go[i] = clock + ORDER[i % ORDER.length] / (f.frac * f.frac);      // the harder the gust, the closer together they go
        if (clock < b.go[i]) b.om[i] += (90 * (1.4 * DEG * gust - b.th[i]) - 11 * b.om[i]) * dt;
        else if (b.th[i] < DOWN - LIE[i % LIE.length] * DEG || b.om[i] !== 0) {
          let rails = 0;      // the rails to each neighbour that is also on its way down
          if (!b.hit[i]) for (const j of [i - 1, i + 1]) if (free(j)) rails += RAIL_K * (b.th[j] - b.th[i]) + RAIL_C * (b.om[j] - b.om[i]);
          b.om[i] += (tw * Math.cos(b.th[i]) ** 2 + tg * Math.sin(b.th[i]) + rails) / I * dt;      // a snapped post holds nothing
        }
      }
    }
    for (let i = 0; i <= BAYS; i++) {
      b.th[i] += b.om[i] * dt;
      const lie = DOWN - LIE[i % LIE.length] * DEG;
      if (falls(i) && b.th[i] >= lie) { b.th[i] = lie; if (b.om[i] > .5) { if (!b.hit[i]) { b.hit[i] = true; landed(i); } b.om[i] = -b.om[i] * BOUNCE; } else b.om[i] = 0; }
      if (Math.abs(b.om[i]) > 1e-4) moving = true;
    }
    // boards knocked loose when an old fence lands slide on a little
    for (const p of b.loose) if (p.slide < p.slideTo) { p.slide = Math.min(p.slideTo, p.slide + (p.slideTo - p.slide) * Math.min(1, dt * 7) + dt * .2); moving = true; }
    return moving;
  }
  function landed(i) {
    const b = built; if (S?.fail?.post !== 'rot') return;      // a sound fence comes down in one piece
    for (const p of b.parts) if (p.kind === 'picket' && (Math.floor(p.u) === i || Math.floor(p.u) === i - 1) && ((p.i * 7 + i * 3) % 5) === 0) { p.slideTo = .35 + ((p.i * 13) % 10) / 10 * 1.1; if (!b.loose.includes(p)) b.loose.push(p); }
  }
  function settle() {      // straight to where it ends up (a different fence chosen, or Reduce Motion)
    const b = built; clock = 0;
    for (let i = 0; i <= BAYS; i++) { b.th[i] = restAngle(i); b.om[i] = 0; b.go[i] = -1; b.hit[i] = b.th[i] >= DOWN - .1; }
    for (const p of b.loose) { p.slide = p.slideTo = 0; } b.loose.length = 0;
    pose();
  }
  // put every part where its posts' angles say: turned about the ground line (or about the break, 2 in
  // up, when the posts have snapped)
  function pose() {
    // a post in a footing turns with it, about a point 0.7 of the way down; a snapped post turns about
    // its break, 2 in up; steel bends at the ground line
    const b = built, f = S?.fail, foot = b.plugs.length > 0, py = f?.down && f.mode === 'snaps' ? 2 * IN : foot ? -PIVOT * 2 : 0, touched = new Set();
    for (const p of b.parts) {
      let a, skew = 0;
      if (p.post >= 0) a = b.th[p.post];
      else { const i = Math.min(BAYS - 1, Math.max(0, Math.floor(p.u))), t = p.u - i, i0 = b.partial && i === 0 ? 1 : i, i1 = b.partial && i === BAYS - 1 ? BAYS - 1 : i + 1; a = b.th[i0] + (b.th[i1] - b.th[i0]) * Math.min(1, Math.max(0, t));
        // a rail is one straight stick from post to post: where its two posts lie at different angles it
        // runs askew between them, so the boards nailed to it stay on it all the way along
        if (p.long) skew = -Math.atan((p.cy - py) * (b.th[i1] - b.th[i0]) / b.bay); }
      Mx.makeTranslation(0, py, 0).multiply(Ma.makeRotationZ(-a * b.dir)).multiply(Ma.makeTranslation(0, -py, 0));
      if (skew) Mx.multiply(Ma.makeTranslation(p.cx, p.cy, p.cz)).multiply(Ma.makeRotationY(skew)).multiply(Ma.makeTranslation(-p.cx, -p.cy, -p.cz));
      if (p.slide) Mx.multiply(Ma.makeTranslation(0, p.slide, 0));
      p.mesh.setMatrixAt(p.i, Mb.multiplyMatrices(Mx, p.base)); touched.add(p.mesh);
    }
    touched.forEach(o => { o.instanceMatrix.needsUpdate = true; });
    // the grass under a run lying on the lawn is pressed flat (once it has landed; it stands again when the fence does)
    const down = b.hit.some(Boolean);
    if (down !== !!b.pressed) { b.pressed = down; if (down) st.ground.pressGrass(b.face - .2, b.face + S.h + .3, Z0 - BAYS * b.bay, Z0); else st.ground.pressGrass(); }
    // footings turn with their posts about the same point; while the posts stand they stay in the ground.
    // Turning, each shoves the soil up on its downwind side and opens a gap on its upwind side.
    const snapped = f?.down && f.mode === 'snaps';
    for (const pl of b.plugs) {
      const t = snapped ? 0 : b.th[pl.userData.post], q = -PIVOT * 2, ry = -.01 - q;
      pl.rotation.z = -t; pl.position.x = pl.userData.x * Math.cos(t) + ry * Math.sin(t); pl.position.y = q - pl.userData.x * Math.sin(t) + ry * Math.cos(t);      // about the same line the posts turn on
      const lean = Math.max(0, t - 2 * DEG), sh = Math.min(1, lean / (30 * DEG));
      pl.userData.heave.visible = pl.userData.gap.visible = lean > 0;
      pl.userData.heave.scale.set(.7 + .8 * sh, .12 + .45 * sh, .9 + .4 * sh); pl.userData.heave.position.x = pl.position.x + (4 + 4 * sh) * IN;
      pl.userData.gap.scale.set(.3 + 1.2 * sh, 1, 1); pl.userData.gap.position.x = pl.position.x - (5.2 + .6 * sh) * IN;
    }
  }
  // ── the fence ──
  // side: which face of the fence the wind hits, 'picket' or 'rail'. The wind always blows the same way
  // across the picture; the fence is turned end for end to face it.
  function build(style, h, bay, post, side = 'picket') {
    const k = style + '|' + h + '|' + (post === 'store' || post === 'rot' ? post : '') + '|' + side;
    if (built?.k === k) return;
    if (built) { R.remove(built.g, built.holes); built.F.lib?.dispose?.(); built.g.traverse(o => o.geometry?.dispose?.()); built.holes.traverse(o => o.geometry?.dispose?.()); }
    const M = windModel(style, h, post), pts = Array.from({ length: BAYS + 1 }, (_, i) => [0, 0, Z0 - i * bay]);
    const F = fence(M.name, 0, 0, { h, specs, pts, noDig: M.noDig, extra: M.extra });
    // the no-dig steel runs up inside each box; under the ground it's hidden (the yard isn't cut here)
    if (M.noDig) { const pipes = F.parts.filter(p => p.geo === 'CylinderGeometry' && p.kind === 'post'); reveal(pipes, () => 0); for (const p of pipes) p.unseen = true; }
    clearPosts(F);
    const g = new THREE.Group(), turn = new THREE.Group(); turn.add(F.group); g.add(turn); R.add(g);
    // which face the model has toward the wind as built, from where its boards sit against its posts
    const mean = re => { const ps = F.parts.filter(p => re.test(p.kind || '') && !p.hidden); return ps.length ? ps.reduce((a, p) => a + (p.box.min.x + p.box.max.x) / 2, 0) / ps.length : 0; };
    const asBuilt = mean(/^picket$/) <= mean(POSTISH) ? 'picket' : 'rail', flip = side !== asBuilt, zc = Z0 - BAYS * bay / 2;
    if (flip) { turn.position.z = zc; turn.rotation.y = Math.PI; F.group.position.z = -zc; }
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(F.group);
    const posts = F.parts.filter(p => POSTISH.test(p.kind || '')).map(p => flip ? new THREE.Box3(new THREE.Vector3(-p.box.max.x, p.box.min.y, 2 * zc - p.box.max.z), new THREE.Vector3(-p.box.min.x, p.box.max.y, 2 * zc - p.box.min.z)) : p.box);
    // ordinary posts stand in a 10 in concrete plug 2 ft deep. Footings almost never come out of the
    // ground: past the ground's limit a footing turns in place with its post, shoving soil up on the
    // downwind side and opening a gap on the side the wind came from.
    const holes = new THREE.Group(), plugs = []; holes.visible = false; R.add(holes);
    if (post === 'store') for (const b of posts) {
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(5 * IN, 5 * IN, 2, 20).translate(0, -1, 0), concrete); plug.position.set(cx, -.01, cz); plug.castShadow = plug.receiveShadow = true; plug.userData.noCheck = true; plug.userData.post = Math.round((Z0 - cz) / bay); plug.userData.x = cx; g.add(plug); plugs.push(plug);
      // soil heaved up in a low mound where the footing's top pushes downwind, split by a few cracks
      const heave = new THREE.Mesh(new THREE.SphereGeometry(6 * IN, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), clodMat); heave.position.set(cx, 0, cz); heave.userData.noCheck = true; heave.receiveShadow = true; heave.visible = false; g.add(heave);
      // and a gap where it pulls away from the soil on the upwind side
      const gap = new THREE.Mesh(new THREE.BoxGeometry(1 * IN, .04, 9 * IN), holeMat); gap.position.set(cx, .005, cz); gap.userData.noCheck = true; gap.visible = false; g.add(gap);
      plug.userData.heave = heave; plug.userData.gap = gap;
    }
    // Rotted posts snap at the soil line and leave their stubs. Which way the wind came from decides the
    // rest. On the rail side the panel is blown away from its posts, so where a post holds (here the two
    // end ones) the rails pull out of it and the run between goes down. On the picket side the boards and
    // rails are pressed onto the posts and can't pull away, so the run goes over together.
    const zs = posts.map(b => (b.min.z + b.max.z) / 2), z0 = Math.min(...zs), z1 = Math.max(...zs), lz = z => flip ? 2 * zc - z : z;
        if (post === 'rot') posts.forEach((b, i) => { const z = zs[i];
      // Rotted wood breaks short and square across the grain (a "brash" break), not in long splinters:
      // the stub is left nearly flat on top, dark and crumbly.
      const stub = new THREE.Group(), core = new THREE.Mesh(new THREE.BoxGeometry(3.4 * IN, 2 * IN, 3.4 * IN), stubMat); core.position.y = 1 * IN; core.castShadow = true; stub.add(core);
      for (let c = 0; c < 9; c++) { const hh = (.12 + ((c * 37 + i * 11) % 10) / 10 * .38) * IN, w = (.5 + ((c * 13) % 5) / 5 * .5) * IN, nub = new THREE.Mesh(new THREE.BoxGeometry(w, hh, w), c % 3 ? rotFace : stubMat); nub.position.set(((c % 3) - 1) * 1.05 * IN, 2 * IN + hh / 2, (Math.floor(c / 3) - 1) * 1.05 * IN); nub.rotation.y = c * .7; stub.add(nub); }
      stub.position.set((b.min.x + b.max.x) / 2, 0, z); stub.traverse(o => { o.userData.noCheck = true; }); stub.userData.end = Math.abs(z - z0) < .2 || Math.abs(z - z1) < .2; holes.add(stub); });
    // where each part sits along the run, in sections from the first post (a post is a whole number)
    const parts = F.parts.filter(p => p.mesh.isInstancedMesh && p.base && !p.unseen);
    for (const p of parts) { const zg = lz((p.box.min.z + p.box.max.z) / 2); p.u = (Z0 - zg) / bay; p.post = POSTISH.test(p.kind || '') || (p.kind === 'cap' && Math.abs(p.u - Math.round(p.u)) < .08) ? Math.max(0, Math.min(BAYS, Math.round(p.u))) : -1; p.slide = p.slideTo = 0; p.long = p.post < 0 && p.box.max.z - p.box.min.z > 1.5; p.cy = (p.box.min.y + p.box.max.y) / 2; p.cx = (p.box.min.x + p.box.max.x) / 2; p.cz = (p.box.min.z + p.box.max.z) / 2; }
    built = { k, g, F, top: box.max.y, face: box.min.x, back: box.max.x, posts, bay, holes, plugs, parts, loose: [], dir: flip ? -1 : 1, partial: false,
      th: new Float64Array(BAYS + 1), om: new Float64Array(BAYS + 1), go: new Float64Array(BAYS + 1).fill(-1), hit: [] };
  }
  // the app's lattice-top trim board sits ¼ in into the face of each post: set it just in front
  function clearPosts(F) {
    const posts = F.parts.filter(p => POSTISH.test(p.kind || '')), m = new THREE.Matrix4(), moved = new Set();
    for (const p of F.parts) {
      if (p.kind !== 'picket') continue;
      let push = 0, dir = 0;
      for (const q of posts) {
        if (!p.box.intersectsBox(q.box)) continue;
        const cx = (q.box.min.x + q.box.max.x) / 2, pc = (p.box.min.x + p.box.max.x) / 2, s = Math.sign(pc - cx) || -1;
        const sink = s < 0 ? p.box.max.x - q.box.min.x : q.box.max.x - p.box.min.x;
        if (sink > 0 && sink < 1 * IN) { push = Math.max(push, sink + IN / 32); dir = s; }
      }
      if (!push) continue;
      p.mesh.getMatrixAt(p.i, m); m.elements[12] += dir * push; p.mesh.setMatrixAt(p.i, m); p.base.copy(m);
      p.box.translate(new THREE.Vector3(dir * push, 0, 0)); moved.add(p.mesh);
    }
    moved.forEach(o => { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere?.(); });
  }

  // ── the push on the face: red arrows, length by lb per sq ft ──
  const red = new THREE.MeshBasicMaterial({ color: 0xef5b5b, toneMapped: false });
  const shaft = new THREE.CylinderGeometry(.045, .045, 1, 10); shaft.rotateZ(-Math.PI / 2); shaft.translate(.5, 0, 0);
  const head = new THREE.ConeGeometry(.16, .42, 16); head.rotateZ(-Math.PI / 2);
  const arrows = [];
  for (let i = 0; i < 3; i++) { const a = new THREE.Group(), s = new THREE.Mesh(shaft, red), c = new THREE.Mesh(head, red); a.add(s, c); a.userData = { s, c }; s.userData.noCheck = c.userData.noCheck = true; R.add(a); arrows.push(a); }
  function placeArrows(p) {
    const h = S.h, len = Math.min(4.2, .35 + p * .16) * Math.max(.7, h / 6);
    arrows.forEach((a, i) => {
      const y = h * [.22, .5, .78][i], z = zS() + .02;
      const x = built.face - .06 - .21;
      a.position.set(x, y, z); a.userData.s.scale.set(len, 1, 1); a.userData.s.position.x = -len - .21; a.userData.c.position.x = 0;
      a.visible = p > .05 && !(S.fail?.down && S.fail.mode === 'snaps');
    });
  }

  // ── the air: smoke lines through the middle of the first section, with dashes that move at the
  // local speed (each dash is the same time long, so it stretches where the air is fast) ──
  const airMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const uT = { value: 0 };
  airMat.onBeforeCompile = sh => {
    sh.uniforms.uT = uT;
    sh.vertexShader = 'attribute float aTof;\nvarying float vTof;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTof = aTof;');
    sh.fragmentShader = 'uniform float uT;\nvarying float vTof;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat ph = fract(vTof * 1.6 - uT);\ndiffuseColor.a *= .22 + .78 * smoothstep(0., .08, ph) * (1. - smoothstep(.38, .5, ph));');
  };
  airMat.customProgramCacheKey = () => 'wind-dash';
  const air = new THREE.Group(); R.add(air);
  const C = { calm: new THREE.Color(0x9fd0ff), slow: new THREE.Color(0x6f95c2), fast: new THREE.Color(0xf0a865), back: new THREE.Color(0xc4b5ff) };
  function smoke() {
    air.children.forEach(m => m.geometry.dispose()); air.clear();
    const h = S.h, w = .022 * h, zS = Z0 - built.bay / 2, col = new THREE.Color();
    for (const line of streamlines(field, { x0: -3.2, x1: 9 })) {
      const pts = line.pts.filter((_, k) => k % 2 === 0 || k === line.pts.length - 1), n = pts.length;
      if (n < 3) continue;
      const pos = new Float32Array(n * 6), tof = new Float32Array(n * 2), cols = new Float32Array(n * 6), idx = [];
      for (let k = 0; k < n; k++) {
        const [x, z, t, u, v] = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        const sp = Math.hypot(u, v), u0 = field.U0(z);
        col.copy(line.kind === 'swirl' || u < -.02 ? C.back : sp > u0 * 1.12 && z > .8 && x > -1 && x < 4 ? C.fast : sp < u0 * .45 ? C.slow : C.calm);
        for (let sd = 0; sd < 2; sd++) {
          const o = (sd ? 1 : -1) * w / 2;
          pos.set([x * h - tz * o, Math.max(.01, z * h + tx * o), zS], (k * 2 + sd) * 3); tof[k * 2 + sd] = t; cols.set([col.r, col.g, col.b], (k * 2 + sd) * 3);
        }
        if (k) idx.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2 - 1, k * 2 + 1, k * 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aTof', new THREE.BufferAttribute(tof, 1)); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, airMat); m.userData.noCheck = true; m.renderOrder = 3; m.frustumCulled = false; air.add(m);
    }
  }
  let speed = 1, wasFlat = false;

  // ── labels ──
  const zS = () => Z0 - (built?.bay || 8) / 2, V3 = (x, y, z = zS()) => new THREE.Vector3(x, y, z);
  const L = {
    push: st.pin('main', V3(0, 0), ''), post: st.pin('main', V3(0, 0), ''),
    over: st.pin('main', V3(0, 0), 'Faster over the top', 'tick'), swirl: st.pin('main', V3(0, 0), 'Air rolls back', 'tick'),
    slow: st.pin('main', V3(0, 0), 'Slower air behind', 'tick'), down: st.pin('main', V3(0, 0), '', '', { up: 46 })
  };

  // load: { style, h, bay, eps, V, exposure, p (psf), perPost (lb) }
  function set(load) {
    const prev = S; S = load;
    const was = built?.k; build(load.style, load.h, load.bay, load.fail?.post, load.side);
    // A fence that has gone over no longer stands in the wind's way. Steel posts don't go over: past
    // their limit they lean (the pipe bends a little and stays in one piece, box and all).
    const down = !!load.fail?.down, flat = down && load.fail.mode === 'snaps';      // only a snapped fence goes over; a footing that gives just lets it lean
    built.holes.visible = flat; built.partial = flat && load.fail.mode === 'snaps' && load.side === 'rail';
    for (const o of built.holes.children) if (o.userData.end) o.visible = !built.partial;
    // a different fence starts where it ends up; the same fence gets there by the physics
    if (built.k !== was || reducedMotion()) settle();
    else if (!flat) { for (const p of built.loose) p.slide = p.slideTo = 0; built.loose.length = 0; built.hit.length = 0; pose(); }
    const fk = `${flat ? 0 : load.eps}|${load.h}|${load.exposure}`;
    if (fk !== fkey || built.k !== smokeFor) { field = flowField({ eps: flat ? 0 : load.eps, hFt: load.h, exposure: load.exposure }); fkey = fk; smokeFor = built.k; smoke(); }
    speed = .55 + 1.25 * load.V / 58;
    placeArrows(load.p);
    const h = load.h;
    L.push.set(`${fmt1(load.p)} lb per sq ft`); L.push.move(V3(built.face - Math.min(4.2, .35 + load.p * .16) * Math.max(.7, h / 6) * .5, h * .02));
    L.post.set(down ? { tips: 'Footings turned in the ground, fence leaning', snaps: load.side === 'rail' ? 'Rotted posts snapped, rails pulled out' : 'Rotted posts snapped, whole run down', bends: 'Leaning. Steel posts and boxes intact' }[load.fail.mode] : `${Math.round(load.perPost).toLocaleString()} lb on each post`); L.post.show(!down); L.down.set(L.post.el.textContent); L.down.show(down); L.down.move(V3(load.h * .55, .5, Z0 - built.bay));
    L.push.show(!flat); L.post.move(V3((built.face + built.back) / 2, built.top + .15, Z0 - built.bay));
    const nar = (host.clientWidth || innerWidth) < 700;      // on a phone the picture is narrower: keep these labels inside it
    L.over.move(V3(h * (nar ? 1.05 : 1.3), h * 1.6)); L.over.show(field.open < .5 && !flat);
    L.swirl.move(V3(h * (nar ? 1.45 : 1.9), h * .5)); L.swirl.show(field.swirl > .5);
    L.slow.move(V3(h * (nar ? 1.45 : 1.9), h * .45)); L.slow.show(field.swirl <= .5 && !flat);
    // closer on a phone, so the fence reads; and once the fence is on the ground the picture moves in on
    // what is left of it, so the damage can be seen
    const phone = (host.clientWidth || innerWidth) < 700;
    if (!prev || prev.h !== h || prev.bay !== load.bay || flat !== wasFlat) st.frameView('main', flat
      ? (phone ? { cx: h * .62, cy: h * .34, w: h * 2.35, h: h * 1.65, cz: zS() } : { cx: h * .9, cy: h * .45, w: h * 3.3, h: h * 1.8, cz: zS() })
      : (phone ? { cx: h * .95, cy: h * .95, w: h * 3.3, h: h * 2.3, cz: zS() } : { cx: h * 1.4, cy: h * 1.05, w: h * 4.6, h: h * 2.5, cz: zS() }), prev ? (flat ? 900 : 500) : 0);
    wasFlat = flat;
    st.dirty();
  }
  const fmt1 = v => (Math.round(v * 10) / 10).toFixed(1);

  let t0 = 0;
  st.tick(now => {
    if (!live || !S) return live;
    const dt = Math.min(.1, t0 ? (now - t0) / 1000 : .016); t0 = now;
    if (!reducedMotion()) { uT.value = (uT.value + dt * speed * 1.6) % 1000; st.dirty(); }
    // the fence eases toward its lean: a little sway under load, over when the posts give
    if (built && !reducedMotion() && stepPosts(dt)) pose();
    return true;
  });
  const rm = matchMedia('(prefers-reduced-motion: reduce)'), reducedMotion = () => rm.matches;
  // Reduce Motion gets still smoke lines (the dashes stop)
  function still() { st.dirty(); }

  return {
    set, still, settle() { settle(); st.dirty(); }, stage: st, get field() { return field; }, get fence() { return built; },
    check() {
      return overlaps(solids(R), { allow: (a, b) => FITTING.test(a.kind || '') || (a.unit && a.unit === b.unit)
        || (a.kind === 'rail' && POSTISH.test(b.kind || ''))   // rails into punched aluminum posts and mortised split-rail posts
        || (a.kind === 'rail' && b.kind === 'rail' && built.k.startsWith('split'))   // split-rail tenons share the mortise
        || (a.kind === 'picket' && b.kind === 'rail' && built.k.startsWith('alu')) });   // aluminum pickets run through punched rails
    },
    dispose() { live = false; st.dispose(); built?.F.lib?.dispose?.(); concrete.dispose(); holeMat.dispose(); stubMat.dispose(); rotFace.dispose(); clodMat.dispose(); red.dispose(); shaft.dispose(); head.dispose(); airMat.dispose(); air.children.forEach(m => m.geometry.dispose()); }
  };
}
