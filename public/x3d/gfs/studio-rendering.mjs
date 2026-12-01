// Shared by the workspace and the customer-facing standalone viewer.
// Shared helpers for the model geometry, materials and view controls.
import {requireCompleteGateModel} from './model-review.mjs';
import {withCompleteFence} from './fence-layers.mjs';
import {upgradeMatLib} from './real-surfaces.mjs';
export {withStyleFinishes} from './real-surfaces.mjs';
export const RENDER_VERSION = 'studio-8-v3191-real-v3271-catalog-colors';
export function qualityProfile(mode = 'auto', {dpr = 1, mobile = false, maxTextureSize = 4096} = {}) {
  const field = mode === 'field' || (mode === 'auto' && mobile);
  return {mode, pixelRatio: Math.min(dpr, field ? 1.25 : mode === 'presentation' ? 2 : 1.75),
    shadowSize: Math.min(maxTextureSize, field ? 1024 : 2048),
    exportWidth: Math.min(maxTextureSize, mode === 'field' ? 1600 : mobile ? 2400 : 3840)};
}
export function autoBoolean(value, fallback = false) {
  if (value == null || value === '' || value === 'auto') return !!fallback;
  return value === true || value === 1 || value === '1' || value === 'true';
}

// Slipfence uses the same full pickets on every leaf and section. Measure the
// courses in inches, as the material list does, before converting to model feet.
export function slipPicketStack(sp, heightFt) {
  const width = Number.isFinite(+sp.boardIn) && +sp.boardIn > 0 ? +sp.boardIn : 5.5;
  const gap = Math.max(0, +sp.gapIn || 0);
  const base = Math.max(1.5, Number.isFinite(+sp.kickIn) ? +sp.kickIn : 0);
  const pitch = width + gap;
  return {count: Math.max(1, Math.round((heightFt * 12 - base) / pitch)),
    boardHeight: width / 12, base: base / 12, pitch: pitch / 12, gap: gap / 12};
}

// The retired Slipfence profile carried wood post dimensions and colors.
export function slipfenceModelSpec(style, spec, heightFt) {
  if (!/\bslip[ -]?fence\b/i.test(style)) return spec;
  const legacy = Number(spec.postIn) === 3.5 || Number(spec.gPostIn) === 5.5 ||
    spec.cPost === 0xa0956c || String(spec.postCol).toLowerCase() === '#a0956c';
  const standard = legacy && Number(heightFt) === 6
    ? {boardIn: 5.5, boardTIn: 1, gapIn: 0, kickIn: 1.5, pkHIn: null}
    : {};
  const result = {...spec, ...standard, mode: 'solid', wood: true, horiz: true, pkOverPost: 'between',
    postIn: 3, gPostIn: 3, secFt: legacy ? 6.25 : (+spec.secFt || 6.25), cPost: 0x1b1e24, postCol: null};
  const {base, count, pitch, gap} = slipPicketStack(result, heightFt);
  const customHeight = !legacy && spec.postHeightMode === 'custom' && +spec.postHIn > 0 ? +spec.postHIn : null;
  result.postHIn = customHeight ?? (base + count * pitch - gap) * 12 + 3;
  return result;
}

// Match the existing Ordering dimensions. The gate-post footprint is used
// for alignment and clearances, and does not specify a new stock item.
export const ALUMINUM_SECTION_FT = 6;

export function aluminumGatePostIn(spec) {
  const size = Number(spec.gPostIn);
  return Number.isFinite(size) && size > 0 ? size : 2.5;
}

export function aluminumSectionCount(feet) {
  return Math.max(0, Math.ceil(feet / ALUMINUM_SECTION_FT - 1e-7));
}

// Takeoff splits at the measured clear opening. Use that same span to count
// sections, then place the posts at their actual centers in the model.
export function aluminumPostStations(length, segments, holes) {
  // Avoid an extra end post from tiny differences between the saved hinge
  // coordinate and the end of the run.
  const tolerance = .05;
  const boundaries = new Map([[0, 0], [length, length]]);
  for (const segment of segments) boundaries.set(segment.s0, segment.s0);
  for (const hole of holes) {
    if (hole.a > tolerance) boundaries.set(hole.a, hole.oa);
    if (hole.b < length - tolerance) boundaries.set(hole.b, hole.ob);
  }
  const ordered = [...boundaries].sort(([a], [b]) => a - b);
  const stations = [0];
  for (let i = 1; i < ordered.length; i++) {
    const [a, clearA] = ordered[i - 1];
    const [b, clearB] = ordered[i];
    const inOpening = holes.some(hole => a >= hole.a - tolerance && b <= hole.b + tolerance);
    const count = inOpening ? 1 : Math.max(1, aluminumSectionCount(clearB - clearA));
    for (let j = 1; j <= count; j++) stations.push(j === count ? b : a + (b - a) * j / count);
  }
  return stations;
}

export function addSlipGatePickets(T, leaf, select, material, sp, heightFt, {span, x, z, depth, grain, tint, station}) {
  const stack = slipPicketStack(sp, heightFt);
  const bottom = stack.base + (+sp.gRiseIn || 0) / 12;
  for (let i = 0; i < stack.count; i++) {
    const geometry = grain(new T.BoxGeometry(span, stack.boardHeight, depth), span / 2.4);
    const seed = Math.sin((station + 7) * 12.9898 + i * 78.233) * 43758.5453;
    const variation = seed - Math.floor(seed) - .5;
    tint(geometry, [1 + variation * .17, 1 + variation * .13, 1 + variation * .09]);
    const picket = new T.Mesh(geometry, material);
    picket.position.set(x, bottom + i * stack.pitch + stack.boardHeight / 2, z);
    picket.castShadow = picket.receiveShadow = true;
    leaf.add(select(picket, 'gpicket', i));
  }
}

export function shotKey(name, height, options = {}, spec = {}) {
  return JSON.stringify([RENDER_VERSION, "v3284-finishes", name, height, options, spec, spec?.wood ? 'v3283' : null]);
}
const textureSets = new WeakMap();
function random(seed) { return () => ((seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0) >>> 0) / 4294967296; }
function textures(T) {
  if (textureSets.has(T)) return textureSets.get(T);
  const cache = new Map();
  function make(kind, channel) {
    // Height and roughness use identical neutral grain: share the same GPU texture.
    const key = kind + (channel === 'color' ? 'color' : 'surface');
    if (cache.has(key)) return cache.get(key);
    const wood = kind === 'wood' || kind === 'grain', S = wood ? 1024 : 512;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), rand = random(wood ? 2841 : 9137);
    const data = channel !== 'color';
    g.fillStyle = data ? '#bdbdbd' : '#ffffff'; g.fillRect(0, 0, S, S);
    if (wood) {
      // Neutral, continuous long grain. Saved cedar/PT/vinyl colors supply the albedo.
      const knots = Array.from({length: 8}, () => ({x: rand()*S, y: rand()*S, r: 10+rand()*19}));
      for (let i=0; i<1100; i++) {
        const x=rand()*S, phase=rand()*6.28;
        g.strokeStyle=`rgba(0,0,0,${data ? .05+rand()*.18 : .018+rand()*.065})`;
        g.lineWidth=.35+rand()*1.7; g.beginPath();
        for (let y=0; y<=S; y+=8) {
          let bend = Math.sin(y/S*6.28+phase)*2.2;
          for (const k of knots) {const dx=x-k.x, dy=y-k.y; bend += Math.sign(dx)*k.r*.7*Math.exp(-dx*dx/(k.r*k.r*5)-dy*dy/(k.r*k.r*14));}
          if (!y) g.moveTo(x+bend,y); else g.lineTo(x+bend,y);
        }
        g.stroke();
      }
      if (kind === 'wood') for (const k of knots) {
        for (let i=1; i<9; i++) {
          g.strokeStyle=`rgba(0,0,0,${data ? .11 : .045})`; g.lineWidth=.7;
          g.beginPath(); g.ellipse(k.x,k.y,k.r*i/9*.32,k.r*i/9*1.8,0,0,Math.PI*2); g.stroke();
        }
      }
    } else {
      for(let i=0;i<18000;i++) {const a=rand()*(data?.09:.018);g.fillStyle=`rgba(0,0,0,${a})`;g.fillRect(rand()*S,rand()*S,1,1);}
      if (kind === 'galv') for(let i=0;i<300;i++) {
        const x=rand()*S,y=rand()*S,r=4+rand()*19;
        g.fillStyle=`rgba(0,0,0,${data?.08+rand()*.18:.025+rand()*.07})`;g.beginPath();
        for(let j=0;j<6;j++){const a=j*Math.PI/3,rr=r*(.6+rand()*.4);g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();
      }
    }
    const t = new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;
    t.repeat.set(wood?1:3,wood?.42:3); cache.set(key,t);return t;
  }
  textureSets.set(T,make);return make;
}
export function enhanceMaterials(MatLib, T) {
  const p=MatLib.prototype;if(p._studio4)return;p._studio4=true;
  const tex=textures(T);
  function surface(kind,hex) {
    const wood=kind==='wood',grain=kind==='grain',vinyl=kind==='vinyl',galv=kind==='galv';
    return new T.MeshPhysicalMaterial({color:hex,map:tex(kind,'color'),
      bumpMap:tex(kind,'height'),bumpScale:wood?.007:grain?.002:.00035,
      roughnessMap:tex(kind,'roughness'),roughness:wood?.91:grain?.54:vinyl?.48:galv?.48:.64,
      metalness:galv?.88:kind==='metal'?.18:0,envMapIntensity:wood?.4:galv?1:.7,
      clearcoat:vinyl||grain?.12:0,clearcoatRoughness:.5});
  }
  for(const [method,kind] of [['wood','wood'],['vinyl','vinyl'],['vinylGrain','grain'],['alu','metal'],['galv','galv']]) {
    p[method]=function(hex){return this._mk(RENDER_VERSION+kind+hex,()=>surface(kind,hex));};
  }
  // V3-191: physically based surfaces (grain along each board, end grain, per-board look) replace the above.
  upgradeMatLib(MatLib,T);
}
export function flatFenceMaterials(materials,T) {
  const surfaces=['wood','vinyl','vinylGrain','alu','galv','gateIron','screw'];
  for(const name of surfaces) {
    materials[name]=(hex=0x14161a)=>materials._mk(name+hex,()=>new T.MeshLambertMaterial({color:hex}));
  }
  return ()=>{
    materials.dispose();
    for(const name of surfaces)delete materials[name];
  };
}
export function configureQuality(studio, mode = 'auto') {
  const r=studio.renderer;
  const profile=qualityProfile(mode,{dpr:globalThis.devicePixelRatio||1,
    mobile:globalThis.matchMedia?.('(pointer: coarse)').matches||false,maxTextureSize:r.capabilities.maxTextureSize});
  studio.quality=profile;r.setPixelRatio(profile.pixelRatio);
  if(studio.sun) {
    const shadow=studio.sun.shadow;
    if(shadow.mapSize.x!==profile.shadowSize) {shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(profile.shadowSize,profile.shadowSize);}
    shadow.normalBias=.012;shadow.bias=-.00015;
  }
  studio._resize?.();studio.shadowsDirty?.();return profile;
}
export function setShadowVisibility(studio, on) {
  studio.opts.shadows=!!on;studio.renderer.shadowMap.enabled=!!on;
  studio.shadowsDirty();
}
export function captureFrame(studio,T,width,format='png',quality=.92,{aspect=16/9}={}) {
  requireCompleteGateModel(studio.scene);
  const r=studio.renderer, max=Math.max(320,Math.min(Math.round(width||2000),r.capabilities.maxTextureSize));
  const W=Math.max(1,Math.round(max*Math.min(1,aspect))),H=Math.max(1,Math.round(W/aspect));
  const sz=r.getSize(new T.Vector2()),ratio=r.getPixelRatio(),cam=studio.cam;
  const old={aspect:cam.aspect,left:cam.left,right:cam.right};
  try {
    r.setPixelRatio(1);r.setSize(W,H,false);
    if(cam.isOrthographicCamera){const half=Math.abs(cam.top-cam.bottom)/2;cam.left=-half*W/H;cam.right=half*W/H;}else cam.aspect=W/H;
    cam.updateProjectionMatrix();studio._sizeLabels?.();r.shadowMap.needsUpdate=true;
    return withCompleteFence(studio.scene,()=>{r.render(studio.scene,cam);return r.domElement.toDataURL(format==='jpeg'?'image/jpeg':'image/png',quality);});
  } finally {
    r.setPixelRatio(ratio);r.setSize(sz.x,sz.y,false);
    if(cam.isOrthographicCamera){cam.left=old.left;cam.right=old.right;}else cam.aspect=old.aspect;
    cam.updateProjectionMatrix();studio._resize?.();r.shadowMap.needsUpdate=true;studio.invalidate?.();
  }
}
// Treated shadowbox field sections use whole boards: 12 front and 11
// rear per 96 in with standard 5½ in stock. Fit shorter sections without
// crowding in another board. Gate leaves retain their separate fitted layout.
export function isTreatedShadowbox(spec, name) {
  return spec.wood && spec.mode === 'shadowbox' && !spec.horiz && spec.topper !== 'cap' &&
    /\b(?:p\s*\/?\s*t|treated)\b/i.test(name || '');
}

export function treatedShadowboxPickets(spec, lengthIn, {
  leftPostIn = 0, rightPostIn = 0, coverPosts = false, closeEnd = true,
} = {}) {
  const width = Number(spec.boardIn) > 0 ? Number(spec.boardIn) : 5.5;
  const gateGap = Number(spec.gapIn) > 0 ? Number(spec.gapIn) : 3.5;
  const rearLeft = (leftPostIn + width) / 2;
  const rearRight = lengthIn - (rightPostIn + width) / 2;
  const left = coverPosts ? 0 : rearLeft;
  const right = coverPosts ? lengthIn : rearRight;
  const span = right - left;
  if (span < 0) return [];
  if (span < width) return closeEnd ? [{cx: (left + right) / 2, back: false}] : [];

  const target = coverPosts ? Math.floor((span + 1e-7) / (width + 3.2)) : Math.round(span / (width + gateGap));
  let intervals = Math.min(target || 1, Math.floor(span / width));
  if (coverPosts) {
    const rearCapacity = rearRight < rearLeft ? 0 : 1 + Math.floor((rearRight - rearLeft + 1e-7) / width);
    intervals = Math.min(intervals, rearCapacity);
    if (!intervals) return closeEnd ? [{cx: left, back: false}, {cx: right, back: false}] : [{cx: left, back: false}];
  }

  let first = left, last = right;
  if (coverPosts) {
    // Move the whole pattern in just enough for its rear ends to clear the posts.
    // The front ends still cover the posts, including where a larger gate post
    // leaves less room to stagger the boards next to it.
    const steps = 2 * intervals;
    const leftNeed = rearLeft, rightNeed = lengthIn - rearRight;
    const pitch = Math.min(span / steps, (span - leftNeed) / (steps - 1),
      (span - rightNeed) / (steps - 1), intervals > 1 ? (span - leftNeed - rightNeed) / (steps - 2) : Infinity);
    if (2 * pitch > width) {
      first = Math.min(Math.max(0, (width - leftPostIn) / 2), Math.max(0, leftNeed - pitch));
      last -= Math.min(Math.max(0, (width - rightPostIn) / 2), Math.max(0, rightNeed - pitch));
    }
  }

  const pitch = (last - first) / (2 * intervals);
  const firstRear = coverPosts ? Math.max(first + pitch, rearLeft) : first + pitch;
  const lastRear = coverPosts ? Math.min(last - pitch, rearRight) : last - pitch;
  const positions = [];
  for (let i = 0; i < intervals; i++) {
    positions.push({cx: first + 2 * i * pitch, back: false});
    positions.push({cx: intervals === 1 ? (firstRear + lastRear) / 2 : firstRear + (lastRear - firstRear) * i / (intervals - 1), back: true});
  }
  if (closeEnd || !coverPosts) positions.push({cx: last, back: false});
  return positions;
}

export function treatedShadowboxMeshBoards(layout, spec, options) {
  return treatedShadowboxPickets(spec, layout.bayIn, options).map(({cx, back}, i) => ({
    i, cx, back, u: cx / layout.bayIn, top: layout.bodyTop, bot: layout.bot,
    w: layout.bw, len: layout.bodyTop - layout.bot,
  }));
}

// Export the same pitch, phase, wire width, grade and knuckles as the in-app
// fabric mask. Using wire geometry keeps the openings in formats without alpha maps.
export function chainLinkExportGeometry(THREE, source, maxTriangles) {
  const weave = source.userData.chainLinkWeave;
  if (!weave) return null;
  const {heightIn, width, phaseFt, rise, pitch, wire, edge, cells} = weave;
  const widthIn = width * 12, phase = phaseFt * 12;
  const bodyHeight = heightIn - 2 * edge;
  const radius = wire / 2, sides = 6, arcSteps = 8;
  const positions = [], indices = [];
  const clamp = (n, limit) => Math.max(0, Math.min(n, limit));

  function strand(ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const length = Math.hypot(dx, dy);
    if (length < 1e-5) return;
    if (indices.length / 3 + 2 * sides > maxTriangles) {
      throw new Error('This fence is too large to export. Choose a shorter run.');
    }
    const start = positions.length / 3;
    for (const [x, y] of [[ax, ay], [bx, by]]) {
      for (let side = 0; side < sides; side++) {
        const angle = side * 2 * Math.PI / sides;
        const offset = radius * Math.cos(angle);
        const px = clamp(x - dy / length * offset, widthIn) / widthIn;
        const py = clamp(y + dx / length * offset, heightIn);
        positions.push((px - .5) * width, (py - heightIn / 2) / 12 + (px - .5) * rise,
          radius * Math.sin(angle) / 12);
      }
    }
    for (let side = 0; side < sides; side++) {
      const a = start + side, b = start + (side + 1) % sides;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }

  for (const direction of [-1, 1]) {
    const dx = direction * cells * pitch;
    const first = Math.ceil((phase - Math.max(0, dx)) / pitch);
    const last = Math.floor((phase + widthIn - Math.min(0, dx)) / pitch);
    for (let turn = first; turn <= last; turn++) {
      const x = turn * pitch - phase;
      // Clip the centerline to the side of the panel before adding the wire.
      const cuts = [-x / dx, (widthIn - x) / dx].sort((a, b) => a - b);
      const from = Math.max(0, cuts[0]), to = Math.min(1, cuts[1]);
      if (from >= to) continue;
      strand(x + from * dx, edge + from * bodyHeight, x + to * dx, edge + to * bodyHeight);
    }
  }

  const bend = .75 * wire;
  for (const [offset, y] of [[0, edge - bend], [cells * pitch, heightIn - edge + bend]]) {
    const first = Math.ceil((phase - offset - bend) / pitch);
    const last = Math.floor((phase + widthIn - offset + bend) / pitch);
    for (let turn = first; turn <= last; turn++) {
      const x = turn * pitch + offset - phase;
      for (let step = 0; step < arcSteps; step++) {
        const a = step * 2 * Math.PI / arcSteps, b = (step + 1) * 2 * Math.PI / arcSteps;
        const ax = x + bend * Math.cos(a), bx = x + bend * Math.cos(b);
        if (Math.max(ax, bx) < 0 || Math.min(ax, bx) > widthIn) continue;
        strand(clamp(ax, widthIn), y + bend * Math.sin(a), clamp(bx, widthIn), y + bend * Math.sin(b));
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
