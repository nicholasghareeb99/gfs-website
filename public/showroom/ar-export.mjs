// AR file for Apple's AR Quick Look, with gates you can work in the yard. Tap a gate to open it, tap it
// again to close it; tap the tiles on the ground beside it to flip which way it swings or to move a
// single gate's hinges to the other post. The model is the Executive App's own (prepareARModel in
// /x3d/gfs/ar-model.mjs); this adds the gates' behaviour. Quick Look runs Apple's "preliminary" USD
// behaviours (a tap trigger plus show, hide and move actions) but keeps no variables, so each gate is
// drawn once per state (hinge post × swing × open or shut) and a tap hides one copy and shows the next,
// while the hinges turn. The copies share one geometry file, so the file barely grows.
import * as T from '/x3d/gfs/vendor/three.module.js';
import { prepareARModel } from '/x3d/gfs/ar-model.mjs';
import { withCompleteFence } from '/x3d/gfs/fence-layers.mjs';
import { captureGateModelReview } from '/x3d/gfs/model-review.mjs';
import { unzipSync, zipSync } from '/x3d/gfs/vendor/fflate.module.js';

export const OPEN_DEG = 85;                 // how far a gate opens, in the preview and in AR
const TURN_S = 1.2;                         // seconds a gate takes to open or close in AR

// Every gate leaf in the model: the group that turns (its hinge pin), which way it opens, and the gate
// it belongs to (both leaves of a double gate share one). What a leaf looked like when first seen is
// kept on it, so flipping the swing or the hinge side can always be undone exactly.
export function gateLeaves(fence) {
  const out = [];
  fence?.traverse(o => {
    if (o.userData?.gateLeafDirection == null) return;
    for (const pivot of o.children.filter(c => c.isGroup)) {
      const leaf = pivot.children.find(c => c.isGroup);
      if (!leaf) continue;
      const u = pivot.userData;
      if (u.gfsHinge == null) {
        // The leaf's middle, seen from its pin: rotating about +y moves a point at +x toward −z. The
        // gate opens toward the side its pin stands out on.
        fence.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(leaf);
        if (box.isEmpty()) continue;
        const mid = box.getCenter(new T.Vector3()), cx = pivot.worldToLocal(mid.clone()).x, pz = pivot.position.z;
        const at = pivot.parent.worldToLocal(mid.clone());
        // Across the opening, the middle of the leaf's body: the parts that span it (rails, frame), not
        // the hinges and latch that stick out past one end. A single gate turned end for end about this
        // line lands on the other post, the same distance in.
        const toGate = pivot.parent.matrixWorld.clone().invert(), spans = [];
        leaf.traverse(m => { if (!m.isMesh || m.isInstancedMesh || !m.geometry) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); spans.push(m.geometry.boundingBox.clone().applyMatrix4(toGate.clone().multiply(m.matrixWorld))); });
        const widest = Math.max(0, ...spans.map(b => b.max.x - b.min.x)), body = new T.Box3();
        for (const b of spans) if (b.max.x - b.min.x >= .6 * widest) body.union(b);
        if (!body.isEmpty()) at.x = (body.min.x + body.max.x) / 2;
        u.gfsHinge = {
          sign: -(Math.sign(pz) || 1) * (Math.sign(cx) || 1), rest: pivot.rotation.y, reach: Math.abs(cx),
          pivot: pivot.position.clone(), leaf: leaf.matrix.clone(),
          mid: at   // in the gate's frame: x the middle of the leaf's body, z the middle of its thickness
        };
      }
      const h = u.gfsHinge;
      out.push({ pivot, leaf, unit: o, sign: u.gfsFlip ? -h.sign : h.sign, rest: h.rest, flip: !!u.gfsFlip, side: !!u.gfsSide, single: true });
    }
  });
  // Each leaf hangs from its own post. The two leaves of a double gate face each other across one
  // opening (along the same line, hinged on opposite posts, reaching to meet in the middle): they
  // open, close and flip together, as one gate.
  for (const a of out) for (const b of out) {
    if (a === b || a.unit === b.unit || a.unit.parent !== b.unit.parent) continue;
    const A = a.unit, B = b.unit, ha = a.pivot.userData.gfsHinge, hb = b.pivot.userData.gfsHinge;
    if (Math.abs(A.rotation.y - B.rotation.y) > 1e-3 || A.userData.gateLeafDirection !== -B.userData.gateLeafDirection) continue;
    const gap = B.position.clone().sub(A.position), span = 2 * (ha.reach + hb.reach), x = new T.Vector3(1, 0, 0).applyEuler(A.rotation);
    if (Math.sign(gap.dot(x)) !== Math.sign(A.userData.gateLeafDirection) || Math.abs(gap.length() - span) > .12 * span) continue;
    const keep = a.unit; for (const g of out) if (g.unit === B) g.unit = keep;
  }
  for (const g of out) g.single = out.filter(x => x.unit === g.unit).length === 1;
  return out;
}
// Turn every gate leaf to a fraction (0 shut, 1 open) of OPEN_DEG.
export function setGates(leaves, f) {
  for (const g of leaves) g.pivot.rotation.y = g.rest + g.sign * f * OPEN_DEG * Math.PI / 180;
}
// How the gates hang, with them shut:
//   side: a single gate moves to the other post. The leaf is turned end for end about its own middle,
//         so its hinges and latch trade places (a double gate already has a hinge on each post).
//   flip: the gate swings the other way. Its hinges move to the other face of the leaf (the pin's
//         offset from the middle of the leaf's thickness is mirrored).
// Either way the leaf is placed back so the shut gate fills the same opening.
export function setHang(leaves, { flip = false, side = false } = {}) {
  const Y = new T.Vector3(0, 1, 0);
  for (const g of leaves) {
    const h = g.pivot.userData.gfsHinge; if (!h) continue;
    const swap = !!side && g.single, rest = new T.Matrix4().makeRotationY(h.rest);
    // the shut leaf in the gate's frame, as first seen
    let M = new T.Matrix4().makeTranslation(h.pivot.x, h.pivot.y, h.pivot.z).multiply(rest).multiply(h.leaf);
    const pin = h.pivot.clone();
    if (swap) {
      const turn = new T.Matrix4().makeTranslation(h.mid.x, 0, h.mid.z).multiply(new T.Matrix4().makeRotationAxis(Y, Math.PI)).multiply(new T.Matrix4().makeTranslation(-h.mid.x, 0, -h.mid.z));
      M = turn.multiply(M); pin.applyMatrix4(turn);
    }
    if (flip) pin.z = 2 * h.mid.z - pin.z;
    g.pivot.position.copy(pin); g.pivot.rotation.y = h.rest;
    new T.Matrix4().makeTranslation(pin.x, pin.y, pin.z).multiply(rest).invert().multiply(M).decompose(g.leaf.position, g.leaf.quaternion, g.leaf.scale);
    g.pivot.userData.gfsFlip = !!flip; g.pivot.userData.gfsSide = swap;
    g.sign = flip ? -h.sign : h.sign; g.flip = !!flip; g.side = swap;
  }
}

const row = (a, o) => `(${a[o]}, ${a[o + 1]}, ${a[o + 2]}, ${a[o + 3]})`;
const usdMatrix = m => { const a = m.elements; return `( ${row(a, 0)}, ${row(a, 4)}, ${row(a, 8)}, ${row(a, 12)} )`; };

// Copy each texture onto a canvas of this page, as the app's exporter does: USDZExporter only reads
// images it recognises from this document.
function ownTextures(scene) {
  const made = new Map();
  for (const mesh of scene.children) {
    const material = mesh.material;
    for (const key of ['map', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
      const original = material[key]; if (!original) continue;
      if (!made.has(original.uuid)) {
        const image = original.image;
        if (!image?.width || !image?.height) throw Error('A fence texture has not loaded. Wait for the model and try again.');
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d');
        if (image.data) {
          const px = ctx.createImageData(image.width, image.height), ch = image.data.length / (image.width * image.height);
          const v = x => original.type === T.FloatType ? Math.round(Math.max(0, Math.min(1, x)) * 255) : x;
          for (let i = 0; i < image.width * image.height; i++) { for (let c = 0; c < 3; c++) px.data[i * 4 + c] = v(image.data[i * ch + (ch === 1 ? 0 : c)]); px.data[i * 4 + 3] = ch === 4 ? v(image.data[i * ch + 3]) : 255; }
          ctx.putImageData(px, 0, 0);
        } else ctx.drawImage(image, 0, 0);
        const t = original.clone(); t.image = canvas; made.set(original.uuid, t);
      }
      material[key] = made.get(original.uuid);
    }
  }
  return made;
}

// The USDZ archive keeps each file's data on a 64-byte boundary, as Quick Look requires.
function zipAligned(files) {
  let offset = 0;
  for (const name in files) {
    const file = files[name], header = 34 + name.length; offset += header;
    const mod = offset & 63;
    if (mod !== 4) files[name] = [file, { extra: { 12345: new Uint8Array(64 - mod) } }];
    offset = file.length;
  }
  return zipSync(files, { level: 0 });
}

const SCENE = '/Root/Scenes/Scene';

// The blue tiles on the ground beside a gate. Tapped in AR, one flips which way the gate swings,
// the other moves a single gate's hinges to the other post.
function tile(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = kind === 'side' ? '#0f6e5a' : '#174e89'; x.beginPath(); x.roundRect(8, 8, 496, 496, 64); x.fill();
  x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.lineWidth = 26; x.lineCap = 'round';
  const head = (px, py, tx, ty) => { x.beginPath(); x.moveTo(px + tx * 40, py + ty * 40); x.lineTo(px - tx * 6 - ty * 34, py - ty * 6 + tx * 34); x.lineTo(px - tx * 6 + ty * 34, py - ty * 6 - tx * 34); x.closePath(); x.fill(); };
  if (kind === 'side') {
    // a gate between two posts, with an arrow across it: the hinges go to the other post
    x.fillRect(96, 110, 34, 190); x.fillRect(382, 110, 34, 190);
    x.beginPath(); x.moveTo(170, 205); x.lineTo(342, 205); x.stroke();
    head(342, 205, 1, 0); head(170, 205, -1, 0);
  } else {
    // two curved arrows, one each way: the gate can swing to either side
    const arc = (a0, a1) => {
      x.beginPath(); x.arc(256, 206, 118, a0, a1, a1 < a0); x.stroke();
      const dir = a1 < a0 ? -1 : 1; head(256 + 118 * Math.cos(a1), 206 + 118 * Math.sin(a1), -Math.sin(a1) * dir, Math.cos(a1) * dir);
    };
    arc(Math.PI * 1.15, Math.PI * 1.85); arc(Math.PI * .85, Math.PI * .15);
  }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 60px system-ui, -apple-system, sans-serif'; x.fillText(kind === 'side' ? 'TAP TO MOVE' : 'TAP TO FLIP', 256, 392);
  x.font = '600 46px system-ui, -apple-system, sans-serif'; x.fillText(kind === 'side' ? 'HINGES' : 'GATE SWING', 256, 452);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(.5, .5); geo.rotateX(-Math.PI / 2);   // flat on the ground, its top edge toward −z
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .85 }));
  mesh.updateMatrixWorld(true);
  return mesh;
}

const xform = (name, m, body = '') => `def Xform "${name}"\n{\n\tmatrix4d xformOp:transform = ${usdMatrix(m)}\n\tuniform token[] xformOpOrder = ["xformOp:transform"]\n${body}}\n\n`;
const list = paths => '[ ' + paths.map(p => `<${p}>`).join(', ') + ' ]';
const visibility = (id, paths, show) => `\t\tdef Preliminary_Action "${id}"\n\t\t{\n\t\t\trel affectedObjects = ${list(paths)}\n\t\t\tdouble duration = 0\n\t\t\ttoken easeType = "none"\n\t\t\ttoken info:id = "Visibility"\n\t\t\ttoken motionType = "none"\n\t\t\tdouble moveDistance = 0\n\t\t\ttoken style = "basic"\n\t\t\ttoken type = "${show ? 'show' : 'hide'}"\n\t\t}\n`;
const move = (id, path, target) => `\t\tdef Preliminary_Action "${id}"\n\t\t{\n\t\t\trel affectedObjects = <${path}>\n\t\t\tdouble duration = ${TURN_S}\n\t\t\ttoken easeType = "inout"\n\t\t\ttoken info:id = "Transform"\n\t\t\ttoken type = "absolute"\n\t\t\trel xformTarget = <${target}>\n\t\t}\n`;
function behavior(id, trigger, actions) {
  const ids = actions.map((a, i) => `${id}_A${i}`);
  return `\tdef Preliminary_Behavior "${id}"\n\t{\n\t\trel triggers = [ <${SCENE}/Behaviors/${id}/Trigger> ]\n\t\trel actions = [ <${SCENE}/Behaviors/${id}/Run> ]\n\t\tuniform bool exclusive = 0\n\n` +
    `\t\tdef Preliminary_Trigger "Trigger"\n\t\t{\n${trigger}\t\t}\n\n` +
    `\t\tdef Preliminary_Action "Run"\n\t\t{\n\t\t\trel actions = ${list(ids.map(i => `${SCENE}/Behaviors/${id}/${i}`))}\n\t\t\ttoken info:id = "Group"\n\t\t\tbool loops = 0\n\t\t\tint performCount = 1\n\t\t\ttoken type = "parallel"\n\t\t}\n\n` +
    actions.map((make, i) => make(ids[i])).join('\n') + '\t}\n\n';
}
const tap = paths => `\t\t\trel affectedObjects = ${list(paths)}\n\t\t\ttoken info:id = "TapGesture"\n`;
const sceneStart = () => '\t\t\ttoken info:id = "SceneTransition"\n\t\t\ttoken type = "enter"\n';

// Cut one object's block out of the scene text. Returns the block, or null.
function cutBlock(text, id) {
  const head = `def Xform "Object_${id}" (`, at = text.indexOf(head); if (at < 0) return null;
  const end = text.indexOf('\n}\n', at); if (end < 0) return null;
  return { block: text.slice(at, end + 3), text: text.slice(0, at) + text.slice(end + 3) };
}
// A copy of an object's block under a new name and transform.
const copyBlock = (block, name, m) => block.replace(/^def Xform "Object_\d+" \(/, `def Xform "${name}" (`).replace(/matrix4d xformOp:transform = [^\n]*/, `matrix4d xformOp:transform = ${usdMatrix(m)}`);

/**
 * How the gates start in AR: open, flip (swinging the other way), side (single gates hinged on the
 * other post). Returns { blob, count, dimensionsFt, gates, interactive }.
 */
export async function exportFenceAR(fence, { open = false, flip = false, side = false, isCurrent = () => true } = {}) {
  const leaves = gateLeaves(fence), current = () => { if (!isCurrent()) throw new DOMException('AR preparation canceled.', 'AbortError'); };
  const { USDZExporter } = await import('/x3d/gfs/vendor/USDZExporter.js'); current();
  const before = leaves.map(g => ({ y: g.pivot.rotation.y, flip: g.flip, side: g.side }));
  // Export with every gate shut and hung the usual way. Each gate's hinges, for every way it can
  // hang, are read here too, in the fence's own coordinates.
  setGates(leaves, 0); setHang(leaves); fence.updateMatrixWorld(true);
  const assertSame = captureGateModelReview(fence);
  let model, owner = [], originals = [];
  const hangs = new Map();
  try {
    model = withCompleteFence(fence, () => {
      const m = prepareARModel(fence);
      const pivots = new Set(leaves.map(g => g.pivot));
      fence.traverseVisible(o => {
        if (!o.isMesh) return;
        let p = o.parent; while (p && !pivots.has(p)) p = p.parent;
        for (let i = 0, n = o.isInstancedMesh ? o.count : 1; i < n; i++) { owner.push(p || null); originals.push(o.isInstancedMesh ? null : o.matrixWorld.clone()); }
      });
      return m;
    });
    for (const g of leaves) {
      const ways = {};
      for (const k of g.single ? [0, 1] : [0]) for (const d of [0, 1]) {
        setHang([g], { side: !!k, flip: !!d }); setGates([g], 0); fence.updateMatrixWorld(true);
        const shut = g.pivot.matrixWorld.clone();
        const way = { shut, pin: new T.Vector3().setFromMatrixPosition(shut), leaf: g.leaf.matrixWorld.clone(), middle: new T.Box3().setFromObject(g.leaf).getCenter(new T.Vector3()) };
        // along: the fence line at the gate, level, in the fence's own coordinates
        way.along = new T.Vector3(1, 0, 0).transformDirection(g.unit.matrixWorld);
        setGates([g], 1); fence.updateMatrixWorld(true); way.open = g.pivot.matrixWorld.clone(); setGates([g], 0);
        ways[`${k}${d}`] = way;
      }
      hangs.set(g.pivot, ways);
    }
  } finally {
    leaves.forEach((g, i) => { setGates([g], 0); setHang([g], before[i]); g.pivot.rotation.y = before[i].y; });
    fence.updateMatrixWorld(true);
  }
  const textures = ownTextures(model.scene);
  const tiles = [];
  try {
    if (owner.length !== model.scene.children.length || !originals.some(m => m && m.determinant() > 0)) owner = [];       // could not match parts to leaves: export it still, without the taps
    const interactive = leaves.length > 0 && owner.some(Boolean);
    let ground = 0;
    if (interactive) {
      ground = new T.Box3().setFromObject(model.scene).min.y;
      tiles.push(tile('flip'), tile('side')); model.scene.add(...tiles);
    }
    current();
    const data = await new USDZExporter().parse(model.scene, { quickLookCompatible: true });
    current(); assertSame();
    let bytes = data;
    if (interactive) {
      // The copied parts are in metres with the fence's middle at the origin: N maps the fence's own
      // coordinates to them. N, read back from any part copied as it was (not instanced, not mirrored).
      const k0 = originals.findIndex(m => m && m.determinant() > 0);
      const N = model.scene.children[k0].matrix.clone().multiply(originals[k0].clone().invert());
      const Ninv = N.clone().invert(), inN = m => N.clone().multiply(m).multiply(Ninv);
      const files = unzipSync(data);
      let usda = new TextDecoder().decode(files['model.usda']);
      // Each leaf's parts, cut out of the scene to be placed under its hinges.
      const parts = new Map(leaves.map(g => [g.pivot, []]));
      model.scene.children.forEach((mesh, k) => {
        const p = owner[k]; if (!p) return;
        const cut = cutBlock(usda, mesh.id); if (!cut) return;
        usda = cut.text; parts.get(p).push({ block: cut.block, id: mesh.id, base: mesh.matrixWorld.clone() });
      });
      const tileBlock = {};
      for (const [t, kind] of [[tiles[0], 'flip'], [tiles[1], 'side']]) { const cut = cutBlock(usda, t.id); usda = cut.text; tileBlock[kind] = cut.block; }
      const units = new Map();
      for (const g of leaves) if (parts.get(g.pivot).length) { if (!units.has(g.unit)) units.set(g.unit, []); units.get(g.unit).push(g); }
      let prims = '', acts = '';
      const hideAtStart = [];
      [...units.values()].forEach((gs, u) => {
        const single = gs.length === 1 && gs[0].single, K = single ? [0, 1] : [0];
        const start = [single && side ? 1 : 0, flip ? 1 : 0, open ? 1 : 0];
        const hingeAt = (i, k, d) => `${SCENE}/Gate${u}_L${i}_S${k}${d}`;
        const groups = (k, d, o) => gs.map((g, i) => `${hingeAt(i, k, d)}/${o ? 'Open' : 'Shut'}`);
        const meshes = (k, d, o) => gs.flatMap((g, i) => parts.get(g.pivot).map(pt => `${hingeAt(i, k, d)}/${o ? 'Open' : 'Shut'}/Part_${pt.id}`));
        const tileAt = (kind, k, d, o) => `${SCENE}/Gate${u}_${kind === 'side' ? 'Side' : 'Flip'}${k}${d}${o}`;
        const tilesOf = (k, d, o) => single ? [tileAt('flip', k, d, o), tileAt('side', k, d, o)] : [tileAt('flip', k, d, o)];
        const where = {};
        gs.forEach((g, i) => {
          const ways = hangs.get(g.pivot), first = ways['00'];
          for (const k of K) for (const d of [0, 1]) {
            const w = ways[`${k}${d}`];
            const turn = inN(w.open.clone().multiply(w.shut.clone().invert()));   // shut → open, about the pin
            const pin = w.pin.clone().applyMatrix4(N), at = new T.Matrix4().makeTranslation(pin.x, pin.y, pin.z);
            const shutM = at, openM = turn.clone().multiply(at), back = at.clone().invert();
            const moved = inN(w.leaf.clone().multiply(first.leaf.clone().invert()));   // this hang's leaf, from the first one's
            const copies = o => xform(o ? 'Open' : 'Shut', new T.Matrix4(), parts.get(g.pivot).map(pt => copyBlock(pt.block, `Part_${pt.id}`, back.clone().multiply(moved).multiply(pt.base))).join(''));
            prims += xform(`Gate${u}_L${i}_S${k}${d}`, start[2] ? openM : shutM, copies(0) + copies(1));   // every hang starts open or shut alike
            prims += xform(`Gate${u}_L${i}_S${k}${d}_ShutAt`, shutM) + xform(`Gate${u}_L${i}_S${k}${d}_OpenAt`, openM);
            if (i === 0) {
              // which side the gate swings to: where its middle goes, across the fence line
              const m0 = w.middle.clone().applyMatrix4(N), v = m0.clone().applyMatrix4(turn).sub(m0).setY(0);
              const along = w.along.clone().transformDirection(N).setY(0).normalize();
              where[`${k}${d}`] = { n: v.sub(along.clone().multiplyScalar(v.dot(along))).normalize(), along };
            }
          }
        });
        const middle = gs.reduce((s, g) => s.add(hangs.get(g.pivot)['00'].middle.clone().applyMatrix4(N)), new T.Vector3()).divideScalar(gs.length);
        for (const k of K) for (const d of [0, 1]) {
          // the tiles lie on the side the gate does not swing to, a metre out, their words facing the gate
          const { n, along } = where[`${k}${d}`];
          const place = shift => { const p = middle.clone().addScaledVector(n, -1).addScaledVector(along, shift); p.y = ground + .008; return new T.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new T.Matrix4().makeRotationY(Math.atan2(-n.x, -n.z))); };
          for (const o of [0, 1]) {
            prims += copyBlock(tileBlock.flip, `Gate${u}_Flip${k}${d}${o}`, place(single ? -.33 : 0));
            if (single) prims += copyBlock(tileBlock.side, `Gate${u}_Side${k}${d}${o}`, place(.33));
          }
        }
        for (const k of K) for (const d of [0, 1]) for (const o of [0, 1]) {
          const now = [...groups(k, d, o), ...tilesOf(k, d, o)];
          if (k !== start[0] || d !== start[1] || o !== start[2]) hideAtStart.push(...now);
          const goTo = (k2, d2, o2) => [id => visibility(id, now, false), id => visibility(id, [...groups(k2, d2, o2), ...tilesOf(k2, d2, o2)], true)];
          // tap the gate: this copy gives way to the other (open ↔ shut) as every hinge of this gate turns
          acts += behavior(`Gate${u}_Tap${k}${d}${o}`, tap(meshes(k, d, o)), [
            ...goTo(k, d, 1 - o),
            ...gs.flatMap((g, i) => K.flatMap(k2 => [0, 1].map(d2 => id => move(id, hingeAt(i, k2, d2), `${hingeAt(i, k2, d2)}_${o ? 'Shut' : 'Open'}At`))))
          ]);
          // tap a tile: the gate swings the other way, or hangs from the other post, staying open or shut
          acts += behavior(`Gate${u}_Flip${k}${d}${o}`, tap([tileAt('flip', k, d, o)]), goTo(k, 1 - d, o));
          if (single) acts += behavior(`Gate${u}_Side${k}${d}${o}`, tap([tileAt('side', k, d, o)]), goTo(1 - k, d, o));
        }
      });
      if (hideAtStart.length) acts = behavior('StartState', sceneStart(), [id => visibility(id, hideAtStart, false)]) + acts;
      const end = '\n\t\t}\n\t}\n}\n', at = usda.indexOf(end);
      if (at < 0) throw Error('The AR file could not be made. Try again.');
      usda = usda.slice(0, at) + '\n' + prims + 'def Scope "Behaviors"\n{\n' + acts + '}\n' + usda.slice(at);
      files['model.usda'] = new TextEncoder().encode(usda);
      const ordered = { 'model.usda': files['model.usda'] };
      for (const name in files) if (name !== 'model.usda') ordered[name] = files[name];
      bytes = zipAligned(ordered);
    }
    if (bytes.byteLength > 80 * 1024 * 1024) throw Error('This model is too large for phone AR. Choose a shorter run.');
    return { blob: new Blob([bytes], { type: 'model/vnd.usdz+zip' }), count: model.count, dimensionsFt: model.dimensionsFt, gates: leaves.length, interactive };
  } finally { textures.forEach(t => t.dispose()); for (const t of tiles) { t.material.map.dispose(); t.geometry.dispose(); } model.dispose(); }
}
