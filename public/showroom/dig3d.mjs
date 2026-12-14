// No-dig vs dug, in 3D: the same 8 ft section of 6 ft dog-ear privacy built two ways, side by side
// (stacked on a phone), at the same moment of the install day.
//
//  Dug:    a 10 in auger hole 36 in deep at each post, the 4×4 set
//          32 in down, two bags of regular mix per post, the cutaway about ¾ full, dirt
//          tamped over it, then rails and pickets. The crew rakes out the loose soil.
//  No-dig: an 8 ft galvanized pipe (2⅜ in outside) driven 4 ft, the
//          King Plus box built around it, then rails and pickets. Nothing comes out of the ground.
//
// The fence parts above ground are the Executive App's own models. The whole picture is worked out
// from one number, p (0 = start of the day, 1 = done), so playing and scrubbing show the same thing.
import { THREE, IN, createStage, postPipe, fence, reveal, squarePost, pipe, footingCut, footingTop, cavity, pile, clods, MIX, mats, surfaceMaterial, bagStack, auger, driver, dashLine, ticks, seg, ease, clamp, solids, overlaps } from './lab3d.mjs';
import { DIG, digNumbers } from './ui.mjs';

import { STYLE, STYLE_ND, DUR, DUG, ND } from './dig-plan.mjs';
export { STYLE, STYLE_ND, DUR, DUG, ND };
const XD = -20, XN = 20, BAY = 8;              // the two fences, far enough apart that neither view sees the other
const R_HOLE = DIG.holeIn / 2 * IN, D_HOLE = DIG.depthIn * IN;
const FROST_IN = 36;                         // Toledo frost depth
// what each view shows: from the 4 ft mark below grade to the top of the pickets, a little past both posts
const FRAME = { cy: 1.05, w: 12.4, h: 11 };
const fmt = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });


// One pass across the yard. The teeth leave shallow furrows in the loose
// surface. No change to the grade, the tamped cap or the other (driven) yard.
function rakePass(root, hole) {
  const { side, px, pz } = hole;
  const tool = new THREE.Group(), { toolDark, tool: orange, rubber, pile: soil } = mats();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.1, .09, 1.65), toolDark);
  bar.position.y = .22;
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(.04, .2, .028), toolDark, 16);
  for (let i = 0; i < 16; i++) teeth.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, .1, (i - 7.5) * .105));
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, 4.8, 10), orange);
  handle.position.y = 2.65;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .72, 10), rubber);
  grip.position.y = 4.75;
  tool.add(bar, teeth, handle, grip);
  tool.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.noCheck = true; } });
  tool.userData.what = 'rake';

  const geo = new THREE.PlaneGeometry(1, 1, 14, 48).rotateX(-Math.PI / 2);
  const v = geo.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i) + .5, z = v.getZ(i);
    const edge = Math.sin(Math.PI * x) * Math.cos(Math.PI * z);
    const track = .11 + .024 * Math.cos(z * 32 * Math.PI) + .008 * Math.sin(i * 47);
    v.setXYZ(i, x * (3.2 - z * z + .09 * Math.sin(z * 31)), track * Math.sqrt(Math.max(0, edge)), z * (2.7 + x));
  }
  geo.computeVertexNormals();
  const spread = new THREE.Mesh(geo, soil);
  spread.position.set(px - side * .7, 0, pz);
  if (side < 0) spread.rotation.y = Math.PI;
  spread.userData = { what: 'raked soil', noCheck: true };
  spread.receiveShadow = true;
  root.add(tool, spread);
  return progress => {
    spread.visible = progress > 0;
    spread.scale.x = Math.max(.001, progress);
    tool.visible = progress > 0 && progress < 1;
    const x = spread.position.x + side * 3.15 * progress;
    const { R, H } = hole.pile.userData;
    const lift = H * Math.max(0, 1 - Math.abs(x - px) / R);
    tool.position.set(x, .08 + lift, pz);
    tool.rotation.z = -side * (.48 - .26 * progress);
  };
}

// One instanced mesh per worker. The feet stay planted as the bit descends.
// Body weight shifts back and the elbows bend to keep both gloves on the grips.
function augerCrew(root, side) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10),
    new THREE.MeshStandardMaterial({roughness: .8}), 32);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.userData = {what:'auger operator', unit:'crew' + side};
  root.add(mesh);
  const V = THREE.Vector3, Y = new V(0,1,0), axis = new V(), scale = new V(), center = new V();
  const matrix = new THREE.Matrix4(), rot = new THREE.Quaternion(), paint = new THREE.Color();
  const jacket = side > 0 ? 0x265783 : 0x2d4951, vest = 0xf59326, boot = 0x372a21;
  let i;
  function oval(color, x, y, z, rx, ry, rz, q = rot.identity()) {
    mesh.setMatrixAt(i, matrix.compose(center.set(x,y,z), q, scale.set(rx,ry,rz)));
    mesh.setColorAt(i++, paint.setHex(color));
  }
  function limb(color, a, b, r) {
    axis.subVectors(b,a);
    center.addVectors(a,b).multiplyScalar(.5);
    oval(color, center.x, center.y, center.z, r, axis.length() / 2 + r * .55, r, rot.setFromUnitVectors(Y,axis.normalize()));
  }
  return (x, handleY, walk) => {
    mesh.position.x = x;
    const crouch = clamp((3.7 - handleY) / 2.1, 0, 1);
    const hip = new V(side * (2.30 + .22 * crouch), 3 - .94 * crouch, -.33);
    const shoulder = new V(side * (2.08 - .36 * crouch), hip.y + 1.57 - .25 * crouch, -.27);
    i = 0;
    for (const s of [-1,1]) {
      const step = s * Math.sin(walk * 4 * Math.PI);
      const foot = new V(side * (2.22 + s * .19) + step * .4, .22 + Math.max(0,step) * .17, -.34 + s * .31);
      const knee = new V(side * (2.12 - .59 * crouch) + step * .26, (hip.y + foot.y) / 2, foot.z);
      const elbow = new V(side * (1.93 - .4 * crouch), (shoulder.y + handleY) / 2 - .58, s * .6);
      const hand = new V(side * .89, handleY, s * .34);
      limb(0x263646, hip.clone().add(new V(0,0,s*.24)), knee, .235);
      limb(0x344861, knee, foot, .196);
      oval(boot, foot.x - side * .1, foot.y - .05, foot.z, .37,.17,.19);
      limb(jacket, shoulder.clone().add(new V(0,0,s*.49)), elbow, .18);
      limb(jacket, elbow, hand, .145);
      oval(0xd9ad65, hand.x, hand.y, hand.z, .16,.14,.145);
    }
    limb(jacket,hip,shoulder,.53);
    const torso = hip.clone().lerp(shoulder,.53);
    oval(vest,torso.x,torso.y,torso.z,.50,.82,.69,rot.setFromUnitVectors(Y,axis.subVectors(shoulder,hip).normalize()));
    oval(0xf6e69b,torso.x,torso.y-.21,torso.z,.53,.075,.7);
    const hx = shoulder.x - .16 * side, hy = shoulder.y + .63;
    oval(0x976043,hx + side * .05,hy-.36,-.26,.21,.26,.21);
    oval(side > 0 ? 0xad6944 : 0xc78b66,hx,hy,-.26,.35,.45,.32);
    oval(0x1e3240,hx - side*.16,hy+.04,-.26,.26,.093,.34);
    oval(0xffbf30,hx,hy+.27,-.26,.408,.29,.38);
    oval(0xffad18,hx - side*.07,hy+.17,-.26,.49,.05,.42);
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
}

export function createDigScene(host, { len = 150, specs } = {}) {
  const st = createStage(host, { views: [{ id: 'dug', label: 'Dug &amp; concrete', tone: 'bad' }, { id: 'nodig', label: 'GFS no-dig', tone: 'good' }] });
  const R = st.root, unit = (o, what, id) => { o.traverse(c => { if (c.isMesh) { c.userData.what = what; c.userData.unit = id; } }); return o; };
  const { capIn, backFt3 } = digNumbers(len);
  const conc = { wet: surfaceMaterial(THREE, 'concrete', 0x6e6d69), dry: surfaceMaterial(THREE, 'concrete', 0xaaa8a2) };
  conc.mat = surfaceMaterial(THREE, 'concrete', 0xaaa8a2);

  // ── the two fences (Executive App models) ──
  const dugF = fence(STYLE, XD - BAY / 2, XD + BAY / 2, { noDig: false, specs });
  const ndF = fence(STYLE_ND, XN - BAY / 2, XN + BAY / 2, { noDig: true, z: -2.5 * IN, specs });   // pipe centres on the cut
  R.add(dugF.group, ndF.group);
  const byKind = (F, k) => F.parts.filter(p => p.kind === k);
  // The app draws a dug post from grade up; ours is the same 4×4 carried down 32 in, so it can be set.
  const dugPostParts = byKind(dugF, 'post'); reveal(dugPostParts, () => 0);
  const wood = dugPostParts[0].mesh.material;
  const posts = dugPostParts.sort((a, b) => a.cx - b.cx).map((p, k) => {
    const topIn = p.box.max.y * 12, z = (p.box.min.z + p.box.max.z) / 2;
    const m = unit(squarePost(wood, 3.5, 3.5, topIn, -DIG.postDepthIn), 'dug post', 'post' + k); m.position.set(p.cx, 0, z); R.add(m);
    return { x: p.cx, m };
  });
  // The cutaway animates the shared pipe locations. GFS drives an 8 ft pipe 4 ft
  // (brochure spec sheets, and the app's own site kit), so 4 ft stands above grade inside the box.
  const ndPost = byKind(ndF, 'post');
  const ndPipeParts = ndPost.filter(postPipe); reveal(ndPipeParts, () => 0);
  const ndBoxParts = ndF.parts.filter(p => (p.kind === 'post' && !postPipe(p)) || p.part?.role === 'king-plus-box-head');
  const pipes = ndPipeParts.sort((a, b) => a.cx - b.cx).map((p, k) => {
    const g = unit(pipe(DIG.pipeOdIn, DIG.pipeWallIn, DIG.pipeLenIn), 'driven pipe', 'pipe' + k); g.position.set(p.cx, 0, (p.box.min.z + p.box.max.z) / 2); R.add(g);
    const dr = unit(driver(), 'post driver', 'driver' + k); R.add(dr);
    return { x: p.cx, g, dr };
  });

  // ── dug: holes, concrete, dirt ──
  const vLoose = Math.PI * R_HOLE ** 2 * D_HOLE * DIG.swell, vBack = backFt3 * DIG.swell;   // out of a hole, and tamped back into it
  const CAP = capIn * IN, FILL = DIG.concShare;                                              // the dirt over the concrete; how full the concrete goes
  const dirtCut = surfaceMaterial(THREE, 'soil', 0x5a4636), dirtTop = surfaceMaterial(THREE, 'soil', 0x5f4a37);
  const pickBack = Math.max(...[...byKind(dugF, 'picket'), ...byKind(dugF, 'rail')].map(p => -p.box.min.z));
  const holes = posts.map((P, k) => {
    const side = k === 0 ? -1 : 1;
    const h = { x: P.x, side, face: st.hole(P.x, R_HOLE),
      cav: unit(cavity(DIG.holeIn), 'hole', 'cav' + k), cut: unit(footingCut(DIG.holeIn, DIG.depthIn, 3.5, DIG.postDepthIn, conc.mat), 'concrete', 'cut' + k),
      top: unit(footingTop(DIG.holeIn, 3.5, 3.5, conc.mat), 'concrete', 'top' + k), fill: unit(footingTop(DIG.holeIn, 3.5, 3.5, conc.mat), 'concrete', 'fill' + k),
      fillLow: unit(footingTop(DIG.holeIn, 0, 0, conc.mat), 'concrete', 'fillLow' + k), pile: unit(pile(k + 3), 'dirt pile', 'pile' + k) };
    h.cav.traverse(o => { o.userData.noCheck = true; });   // the inside surface of the hole, not a solid
    // Leave room outside each end post to rake the soil away from the fence.
    const reach = h.pile.userData.reach(vLoose);
    h.px = P.x + side * 1.15; h.pz = -(pickBack + 12 * IN) - reach.R; h.reach = reach;
    h.pile.position.set(h.px, 0, h.pz);
    h.rake = rakePass(R, h);
    // dirt tamped over the concrete: its cut face either side of the post, and its top at the lawn
    h.cap = new THREE.Group(); h.cap.userData = { kind: 'tamped dirt', key: 'cap' + k, noCheck: true };
    const cw = R_HOLE - 1.75 * IN;
    h.capSides = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(cw, 1).translate(0, .5, 0), dirtCut); m.position.set(s * (1.75 * IN + cw / 2), -CAP, .005); m.receiveShadow = true; h.cap.add(m); return m; });
    h.capTop = footingTop(DIG.holeIn, 3.5, 3.5, dirtTop); h.cap.add(h.capTop); h.cap.traverse(o => { o.userData.noCheck = true; });
    for (const o of [h.cav, h.cut, h.top, h.fill, h.fillLow, h.cap]) o.position.x = P.x;
    R.add(h.cav, h.cut, h.top, h.fill, h.fillLow, h.cap, h.pile);
    return h;
  });
  const nBags = MIX.line * posts.length;
  const bags = unit(bagStack(nBags), 'concrete bags', 'bags'); bags.position.set(XD, 0, -(pickBack + 12 * IN) - 2.05); R.add(bags);
  const bagOrder = [...bags.children].reverse();   // the top of the stack goes first
  const aug = unit(auger(DIG.holeIn), 'auger', 'auger'); R.add(aug);
  const crew = new THREE.Group(); R.add(crew);
  const operators = [-1,1].map(side => augerCrew(crew, side));
  const clod = clods(160); clod.userData.noCheck = true; R.add(clod);
  // the frost line and a depth scale on the cut face of each yard
  for (const x of [XD, XN]) { R.add(dashLine(x - 7, x + 7, -FROST_IN * IN)); R.add(ticks(x - 5.4, 4)); }

  // ── labels ──
  const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const L = {
    frostD: st.pin('dug', V3(XD + 4.2, -FROST_IN * IN + .2), 'Frost line · 36 in', 'frost'),
    frostN: st.pin('nodig', V3(XN + 4.2, -FROST_IN * IN + .2), 'Frost line · 36 in', 'frost'),
    hole: st.pin('dug', V3(posts[0].x + .75, -1.5, .1), '10 in × 36 in hole'),
    bags: st.pin('dug', V3(XD, 1.05, bags.position.z), `${MIX.line} bags per line post · ${MIX.lb} lb each`),
    pile: st.pin('dug', V3(holes[0].px, holes[0].reach.H + .35, holes[0].pz), `${fmt(vLoose, 1)} cu ft of loose dirt per hole`),
    concrete: st.pin('dug', V3(posts[1].x + .75, -1.7, .1), 'Concrete to ¾ of the hole'),
    tamped: st.pin('dug', V3(posts[0].x + .75, -.35, .1), 'Dirt tamped over the concrete'),
    run: st.pin('dug', V3(XD, 6.45, .1), ''),
    pipe: st.pin('nodig', V3(pipes[0].x + .55, -2.2, .1), 'Galvanized steel, driven 4 ft'),
    none: st.pin('nodig', V3(XN, -.55, .05), 'No holes · no concrete · no dirt', 'good'),
  };
  for (let f = 1; f <= 4; f++) { st.pin('dug', V3(XD - 5.15, -f + .02), f + ' ft', 'tick'); st.pin('nodig', V3(XN - 5.15, -f + .02), f + ' ft', 'tick'); }
  const status = {};
  for (const v of st.views) { const el = document.createElement('p'); el.className = 'l3d-status'; v.tag.append(el); status[v.id] = el; v.inset.bottom = 54; }

  // ── reveal schedules for the app's rails, pickets and nails ──
  const schedule = (F, rails, pickets) => {
    const rs = byKind(F, 'rail').sort((a, b) => a.box.min.y - b.box.min.y), pk = byKind(F, 'picket').sort((a, b) => a.cx - b.cx), nails = byKind(F, 'fastener');
    const x0 = pk[0].cx, x1 = pk[pk.length - 1].cx, step = (rails[1] - rails[0]) / rs.length;
    rs.forEach((r, i) => { r.t = [rails[0] + i * step, rails[0] + (i + 1) * step]; });
    pk.forEach(p => { const a = pickets[0] + (p.cx - x0) / (x1 - x0 || 1) * (pickets[1] - pickets[0] - .012); p.t = [a, a + .012]; });
    nails.forEach(f => { let best = pk[0]; for (const p of pk) if (Math.abs(p.cx - f.cx) < Math.abs(best.cx - f.cx)) best = p; f.t = [best.t[1], best.t[1] + .002]; });
    return { rs, pk, nails };
  };
  const dugS = schedule(dugF, DUG.rails, DUG.pickets), ndS = schedule(ndF, ND.rails, ND.pickets);
  ndBoxParts.forEach(b => { const k = Math.abs(b.cx - pipes[0].x) < Math.abs(b.cx - pipes[1].x) ? 0 : 1; b.t = ND.box[k]; });

  // ── auger spoil: each clod is thrown from the rim toward that hole's pile ──
  const rng = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(42);
  const throws = holes.map((h, k) => Array.from({ length: 70 }, (_, i) => {
    const q = i < 56 ? .02 + i / 56 * .72 : .8 + (i - 56) / 14 * .15;       // while cutting, then what falls off the flights
    const dir = Math.atan2(h.pz, h.px - h.x) + (rng() - .5) * 1.1;
    return { k, q, dir, y0: .05 + rng() * .3, u: Math.sqrt(rng()) * .85, phi: rng() * Math.PI * 2, T: .34 + rng() * .2, s: .6 + rng() * 1, spin: (rng() - .5) * 30 };
  }));
  const digAt = (k, p) => { const [a, b] = DUG.dig[k], q = seg(p, a, b); return { q, depth: D_HOLE * seg(q, 0, .75) }; };

  // ── where each camera looks: close on the hole or the pipe while it goes in, then the whole section ──
  const full = (x) => ({ cx: x, cy: FRAME.cy, w: FRAME.w, h: FRAME.h }), close = (x, toward = 0) => ({ cx: x + toward * .1, cy: 1.3, w: 7.1, h: 9.8 });
  const DUG_SHOTS = () => [[0, full(XD)], [.035, close(posts[0].x, 1)], [.16, close(posts[0].x, 1)], [.19, close(posts[1].x, -1)], [.31, close(posts[1].x, -1)], [.345, full(XD)]];
  // while a pipe goes in, frame from the 4 ft mark up to the top of its driver
  const drv = (k, p) => { const top = pipes[k].dr.visible ? pipes[k].dr.position.y + 2.32 : 2.5, hi = Math.max(2.5, top + .3), lo = -4.3; return { cx: pipes[k].x, cy: (hi + lo) / 2, w: 6, h: hi - lo }; };
  const ND_SHOTS = p => [[0, full(XN)], [.035, drv(0, p)], [.12, drv(0, p)], [.14, drv(1, p)], [.22, drv(1, p)], [.255, full(XN)]];
  const follow = (shots, p) => {
    let i = 0; while (i < shots.length - 1 && p > shots[i + 1][0]) i++;
    if (i >= shots.length - 1) return shots[shots.length - 1][1];
    const [p0, a] = shots[i], [p1, b] = shots[i + 1], k = ease(seg(p, p0, p1));
    return { cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k };
  };

  // ── the picture at moment p ──
  let P = 0;
  function set(p) {
    P = p = clamp(p, 0, 1);
    // dug: holes and piles
    holes.forEach((h, k) => {
      const { depth } = digAt(k, p), fill = seg(p, ...DUG.pour[k]) * FILL, lowered = seg(p, ...DUG.lower[k]), tamp = ease(seg(p, ...DUG.tamp[k]));
      h.face.set(depth); h.cav.userData.set(depth);
      h.cut.userData.set(fill, lowered >= 1);
      // the concrete's top: rising while it's poured, then resting three-quarters of the way up
      const fy = -D_HOLE + D_HOLE * fill;
      h.fill.visible = fill > 0 && fy > -DIG.postDepthIn * IN && tamp < 1; h.fill.position.y = fy + .004;
      h.fillLow.visible = fill > 0 && fy <= -DIG.postDepthIn * IN; h.fillLow.position.y = fy + .004;
      h.top.visible = false;
      // dirt tamped in over it, up to the lawn
      h.cap.visible = tamp > 0; for (const m of h.capSides) m.scale.y = Math.max(1e-3, CAP * tamp);
      h.capTop.position.y = -CAP + CAP * tamp + .006;
      const cleaned = ease(seg(p, DUG.clean[0] + k * .01, DUG.clean[1] - (1 - k) * .01));
      h.pile.userData.setVolume(Math.max(0, vLoose * depth / D_HOLE - vBack * tamp) * (1 - cleaned));
      h.rake(cleaned);
    });
    posts.forEach((P_, k) => { const l = seg(p, ...DUG.lower[k]); P_.m.visible = l > 0; P_.m.position.y = (1 - ease(l)) * 3.2; });
    // bags used as each hole is filled
    const used = holes.reduce((a, h, k) => a + seg(p, ...DUG.pour[k]) * MIX.line, 0);
    bagOrder.forEach((b, j) => { b.visible = used <= j + .05; });
    // concrete darkens wet and lightens as it cures
    conc.mat.color.lerpColors(conc.wet.color, conc.dry.color, ease(seg(p, DUG.tamp[1][1], DUG.clean[1])));
    // the auger: down into each hole, up, over to the next, then away
    {
      const d0 = digAt(0, p), d1 = digAt(1, p), lift = q => q < .75 ? 0 : seg(q, .8, 1);
      let x = posts[0].x, tip = -.35, spinning = false;
      if (p < DUG.dig[0][0]) tip = -.35;
      else if (p < DUG.dig[0][1]) { tip = d0.q < .8 ? d0.depth : D_HOLE * (1 - lift(d0.q)) - .35 * lift(d0.q); spinning = d0.q < .97; }
      else if (p < DUG.dig[1][0]) { x = posts[0].x + (posts[1].x - posts[0].x) * ease(seg(p, DUG.dig[0][1], DUG.dig[1][0])); }
      else if (p < DUG.dig[1][1]) { x = posts[1].x; tip = d1.q < .8 ? d1.depth : D_HOLE * (1 - lift(d1.q)) - .35 * lift(d1.q); spinning = d1.q < .97; }
      else { x = posts[1].x; tip = -.35 - ease(seg(p, ...DUG.exit)) * 3; }
      aug.visible = p < DUG.exit[1];
      aug.position.set(x, 4.2 - tip, 0);
      crew.visible = p < DUG.exit[0];
      if (crew.visible) for (const move of operators) move(x, aug.position.y + .4, seg(p, DUG.dig[0][1], DUG.dig[1][0]));
      aug.userData.spin.rotation.y = spinning ? -p * DUR / 1000 * Math.PI * 2 * 2.5 : aug.userData.spin.rotation.y;
    }
    // spoil in the air
    {
      const list = [];
      for (const set of throws) for (const c of set) {
        const h = holes[c.k], [a, b] = DUG.dig[c.k], pl = a + (b - a) * c.q, t = (p - pl) * DUR / 1000;
        if (t < 0 || t > c.T) continue;
        const vol = vLoose * digAt(c.k, pl + c.T * 1000 / DUR).depth / D_HOLE, s = h.pile.userData.reach(Math.max(vol, .02));
        const p0 = { x: h.x + Math.cos(c.dir) * (R_HOLE + .04), y: c.y0, z: Math.min(-.02, Math.sin(c.dir) * (R_HOLE + .04)) };
        const land = { x: h.px + Math.cos(c.phi) * c.u * s.R, y: s.H * (1 - c.u) * .92, z: h.pz + Math.sin(c.phi) * c.u * s.R };
        const v = { x: (land.x - p0.x) / c.T, y: (land.y - p0.y + 16.1 * c.T * c.T) / c.T, z: (land.z - p0.z) / c.T };
        list.push({ p0, v, t, T: c.T, s: c.s, spin: c.spin });
      }
      clod.userData.draw(list);
    }
    // the app's rails, pickets and nails go up
    for (const S of [dugS, ndS]) {
      reveal(S.rs, r => seg(p, ...r.t), .6);
      reveal(S.pk, k => seg(p, ...k.t), .9);
      reveal(S.nails, f => seg(p, ...f.t));
    }
    // no-dig: each pipe is stood up and driven; the box goes on after
    pipes.forEach((pp, k) => {
      const q = seg(p, ...ND.drive[k]), drive = DIG.drivenIn * IN * Math.sqrt(seg(q, .14, .94));   // slows as more steel is gripped by clay
      pp.g.visible = q > 0; pp.g.position.y = -drive + (1 - ease(seg(q, 0, .12))) * .6;
      const top = pp.g.position.y + DIG.pipeLenIn * IN, buzz = q > .14 && q < .94 ? Math.sin(p * DUR / 1000 * Math.PI * 2 * 14) * .012 : 0;
      pp.dr.visible = q > .1 && q < 1; pp.dr.position.set(pp.x, top - .85 + buzz + ease(seg(q, .94, 1)) * 1.5, pp.g.position.z);
    });
    reveal(ndBoxParts, b => seg(p, ...b.t), .8);
    // Press the grass along the swept strip so the thin layer of soil
    // remains visible. Reset it when the scrubber goes back.
    const sweep = ease(seg(p, ...DUG.clean));
    const reach = BAY / 2 + .45 + 3.15 * sweep;
    if (sweep > 0) st.ground.pressGrass(XD - reach, XD + reach, holes[0].pz - 1.5, holes[0].pz + 1.5);
    else st.ground.pressGrass();
    // Widen just the dug view for the rake handles beyond the end posts.
    const fd = follow(DUG_SHOTS(), p);
    fd.w += 5 * ease(seg(p, DUG.pickets[1], DUG.clean[0] + .03));
    st.frameView('dug', fd);
    st.frameView('nodig', follow(ND_SHOTS(p), p));
    L.run.show(p >= DUG.clean[1]);
    // labels and words
    L.hole.show(p >= DUG.exit[0] && p < DUG.lower[0][0]);
    L.pile.show(p >= DUG.exit[0] && p < DUG.clean[0]);
    L.pile.set(p >= DUG.tamp[0][1] ? `${fmt(vLoose - vBack, 1)} cu ft to rake per hole` : `${fmt(vLoose, 1)} cu ft of loose dirt per hole`);
    L.bags.show(p >= DUG.exit[1] && p < DUG.pour[1][1]);
    L.concrete.show(p > DUG.pour[1][0] && p < DUG.rails[0]);
    L.tamped.show(p > DUG.tamp[0][1] && p < DUG.rails[0]);
    L.pipe.show(p > ND.drive[0][0] + .05);
    L.none.show(p >= ND.pickets[1]);
    status.dug.textContent = p <= 0 ? 'A clean yard, before anyone digs.'
      : p < DUG.exit[1] ? 'Augering a 10 in hole 36 in deep at each post. The dirt comes out onto the lawn.'
      : p < DUG.tamp[1][1] ? `Regular mix, ${MIX.lb} lb bags. ${MIX.line} per line post, ${MIX.gate} per gate post.`
      : p < DUG.pickets[1] ? 'Rails and pickets go on.'
      : p < DUG.clean[1] ? 'The crew rakes the loose soil across the yard.'
      : 'Done. Raking is included. No piles left behind.';
    status.nodig.textContent = p <= 0 ? 'The same yard.'
      : p < ND.drive[1][1] ? 'Driving each steel post 4 ft into the ground. Nothing comes out of it.'
      : p < ND.box[1][1] ? 'Building the wood box around each steel post.'
      : p < ND.pickets[1] ? 'Rails and pickets go on right away.'
      : 'Done. No holes dug, no loose dirt to rake.';
    st.dirty();
  }
  function setLen(l) {
    const { posts, bags } = digNumbers(l);
    L.run.set(`${fmt(l)} ft · ${posts} line posts · ${bags} bags`);
    set(P);
  }
  setLen(len);
  return {
    set, setLen, get p() { return P; }, stage: st,
    // Every solid that is showing, tested for parts sinking into each other. Nails go into the
    // boards they hold; the parts of one tool or pipe sit inside each other.
    check() {
      return overlaps(solids(R), { allow: (a, b) => a.kind === 'fastener' || (a.unit && a.unit === b.unit) || (a.name === 'post driver' && b.name === 'driven pipe' || (a.name === 'auger operator' && b.ref.mesh.userData.handle)) });
    },
    dispose() { st.dispose(); dugF.lib.dispose?.(); ndF.lib.dispose?.(); for (const m of [conc.wet, conc.dry, conc.mat]) m.dispose(); }
  };
}
