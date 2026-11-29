// AR file for Apple's AR Quick Look, with the gates closed, open, or swinging open and shut on a loop.
// The model is the Executive App's own (prepareARModel in /x3d/gfs/ar-model.mjs); this adds the gate's
// motion. Each gate leaf turns about its own hinge pin, toward the side its hinges are on (the side a
// gate swings to). USDZ keeps a part's motion as a list of its transforms over time ("time samples"),
// which Quick Look plays on a loop once the fence is placed.
import * as T from '/x3d/gfs/vendor/three.module.js';
import { prepareARModel } from '/x3d/gfs/ar-model.mjs';
import { withCompleteFence } from '/x3d/gfs/fence-layers.mjs';
import { captureGateModelReview } from '/x3d/gfs/model-review.mjs';
import { unzipSync, zipSync } from '/x3d/gfs/vendor/fflate.module.js';

export const OPEN_DEG = 85;                 // how far a gate opens, in the preview and in AR
const FPS = 24, STEP = 2;                   // a key every other frame while a gate moves
// the loop, in seconds: shut, swing open, stay open, swing shut
const LOOP = [['hold', 1], ['open', 1.6], ['hold', 2.2], ['close', 1.6], ['hold', .6]];
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

// Every gate leaf in the model: the group that turns (its hinge pin) and which way it opens.
export function gateLeaves(fence) {
  const out = [];
  fence?.traverse(o => {
    if (o.userData?.gateLeafDirection == null) return;
    for (const pivot of o.children.filter(c => c.isGroup)) {
      const leaf = pivot.children.find(c => c.isGroup);
      if (!leaf) continue;
      // The leaf's middle, seen from its pin: rotating about +y moves a point at +x toward −z. The gate
      // opens toward the side its pin stands out on.
      fence.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(leaf);
      if (box.isEmpty()) continue;
      const cx = pivot.worldToLocal(box.getCenter(new T.Vector3())).x, pz = pivot.position.z;
      const sign = -(Math.sign(pz) || 1) * (Math.sign(cx) || 1);
      out.push({ pivot, sign, rest: pivot.rotation.y });
    }
  });
  return out;
}
// Turn every gate leaf to a fraction (0 shut, 1 open) of OPEN_DEG.
export function setGates(leaves, f) {
  for (const g of leaves) g.pivot.rotation.y = g.rest + g.sign * f * OPEN_DEG * Math.PI / 180;
}

// The loop as a list of [frame, fraction open].
function keys() {
  const out = []; let f = 0, at = 0;
  for (const [what, sec] of LOOP) {
    const n = Math.round(sec * FPS);
    if (what === 'hold') { out.push([at, f]); at += n; out.push([at, f]); continue; }
    for (let k = 0; k <= n; k += STEP) { const t = ease(Math.min(1, k / n)); out.push([at + Math.min(k, n), what === 'open' ? t : 1 - t]); }
    if (n % STEP) out.push([at + n, what === 'open' ? 1 : 0]);
    at += n; f = what === 'open' ? 1 : 0;
  }
  const seen = new Set();
  return out.filter(([fr]) => !seen.has(fr) && seen.add(fr));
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

/**
 * gate: 'closed' | 'open' | 'swing'. Returns { blob, count, dimensionsFt, seconds }.
 */
export async function exportFenceAR(fence, { gate = 'closed', isCurrent = () => true } = {}) {
  const leaves = gateLeaves(fence), current = () => { if (!isCurrent()) throw new DOMException('AR preparation canceled.', 'AbortError'); };
  const { USDZExporter } = await import('/x3d/gfs/vendor/USDZExporter.js'); current();
  const swing = gate === 'swing' && leaves.length;
  const before = leaves.map(g => g.pivot.rotation.y);
  setGates(leaves, gate === 'open' && leaves.length ? 1 : 0);
  fence.updateMatrixWorld(true);
  const assertSame = captureGateModelReview(fence);
  // Copy the fence, and in the same pass note which gate leaf (if any) each copied part turns with.
  let model, owner = [], originals = [];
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
  } finally { leaves.forEach((g, i) => { g.pivot.rotation.y = before[i]; }); fence.updateMatrixWorld(true); }
  const textures = ownTextures(model.scene);
  try {
    if (owner.length !== model.scene.children.length || !originals.some(m => m && m.determinant() > 0)) owner = [];       // could not match parts to leaves: export it still
    current();
    const data = await new USDZExporter().parse(model.scene, { quickLookCompatible: true });
    current(); assertSame();
    let bytes = data, seconds = 0;
    if (swing && owner.some(Boolean)) {
      // The copied parts are in metres with the fence's middle at the origin: N maps the fence's own
      // coordinates to them. A part that turns with a leaf, at fraction f open, is
      //   N · (pivot at f) · (pivot shut)⁻¹ · N⁻¹ · (its matrix in the copy)
      // N, read back from any part copied as it was (not instanced, not mirrored)
      const k0 = originals.findIndex(m => m && m.determinant() > 0);
      const N = model.scene.children[k0].matrix.clone().multiply(originals[k0].clone().invert());
      const Ninv = N.clone().invert(), K = keys(), end = K.at(-1)[0];
      const world = (g, f) => { const r = g.pivot.rotation.y; g.pivot.rotation.y = g.rest + g.sign * f * OPEN_DEG * Math.PI / 180; g.pivot.updateMatrixWorld(true); const m = g.pivot.matrixWorld.clone(); g.pivot.rotation.y = r; g.pivot.updateMatrixWorld(true); return m; };
      const byPivot = new Map(leaves.map(g => [g.pivot, { g, frames: K.map(([, f]) => world(g, f)), shut: null }]));
      for (const v of byPivot.values()) v.shut = world(v.g, 0).invert();
      const files = unzipSync(data);
      let usda = new TextDecoder().decode(files['model.usda']);
      model.scene.children.forEach((mesh, k) => {
        const p = owner[k]; if (!p) return;
        const v = byPivot.get(p), base = mesh.matrixWorld;
        const samples = K.map(([fr], i) => `\t\t${fr}: ${usdMatrix(N.clone().multiply(v.frames[i]).multiply(v.shut).multiply(Ninv).multiply(base))},`).join('\n');
        const head = `def Xform "Object_${mesh.id}" (`, at = usda.indexOf(head);
        if (at < 0) return;
        const line = usda.indexOf('matrix4d xformOp:transform = ', at), eol = usda.indexOf('\n', line);
        usda = usda.slice(0, line) + `matrix4d xformOp:transform.timeSamples = {\n${samples}\n\t}` + usda.slice(eol);
      });
      // the clock for the whole file: Quick Look plays it from start to end, then again
      usda = usda.replace('\tupAxis = "Y"\n', `\tupAxis = "Y"\n\tstartTimeCode = 0\n\tendTimeCode = ${end}\n\ttimeCodesPerSecond = ${FPS}\n`);
      files['model.usda'] = new TextEncoder().encode(usda);
      const ordered = { 'model.usda': files['model.usda'] };
      for (const name in files) if (name !== 'model.usda') ordered[name] = files[name];
      bytes = zipAligned(ordered); seconds = end / FPS;
    }
    if (bytes.byteLength > 80 * 1024 * 1024) throw Error('This model is too large for phone AR. Choose a shorter run.');
    return { blob: new Blob([bytes], { type: 'model/vnd.usdz+zip' }), count: model.count, dimensionsFt: model.dimensionsFt, seconds, gates: leaves.length };
  } finally { textures.forEach(t => t.dispose()); model.dispose(); }
}
