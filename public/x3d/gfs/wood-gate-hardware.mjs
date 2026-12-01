// The approved Fence Lab hardware, in feet. Source: gfs-website 4ca3291,
// public/showroom/gate3d.mjs and gate-plan.mjs. This factory also serves the shared viewer.
const IN = 1 / 12;
const LATCH = {rodIn: .71, lipIn: .6};

export const VINYL_HINGES_PER_LEAF = 2;
export const VINYL_PULL_NAME = 'Black 6 in D-pull — Rafab BL-HANDLE';
export const VINYL_PULL_SKU = 'BL-HANDLE';

// Vinyl is a material, independent of the panel or gate construction.
export function usesVinylGateHardware(spec) {
  return !!spec && !spec.wood && spec.mode !== 'chain' && spec.mode !== 'alu';
}

export function usesWoodGateHardware(spec, styleName = '') {
  return !!spec?.wood && !['chain', 'alu', 'split'].includes(spec.mode) &&
    !(spec.horiz && (spec.pkOverPost === 'between' || spec.cPost === 1777188 && spec.postIn === 3)) &&
    !/^slip\s*fence/i.test(styleName);
}

export function vinylSingleGateIssue(spec, feet, double) {
  if (usesVinylGateHardware(spec) && !double && feet > 6) {
    return {code:'vinyl-single-too-wide', message:'Vinyl single gates are limited to 6 ft. Choose a double gate for this opening.'};
  }
}

// Follow the hardware fitted by the renderer. Split rail
// and Slipfence keep their existing hardware selectors.
export function fixedGateHardware(spec, styleName = '') {
  if (!spec?.mode || ['chain', 'alu'].includes(spec.mode)) return '';
  if (usesVinylGateHardware(spec)) return 'Two Nationwide NW171 self-closing square-leaf hinges per leaf (part number to confirm), black NW38308NUA post latch and 6 in D-pull';
  return usesWoodGateHardware(spec, styleName) ? 'Nationwide NW38943 butterfly hinges and NW38308 post latch' : '';
}

export function hingeStations(first, last, count) {
  return Array.from({length:count}, (_, i) => first + (last - first) * i / (count - 1));
}

export function createWoodGateHardware(THREE) {
  const BFLY = { leafW: 2.3, innerH: 5.5, outerH: 7.1, barrelH: 5, barrelR: .28, t: .09,
    holes: [[1.65, 2.76], [1.42, 0], [1.8, -2.73]] };   // the three lag holes, from the barrel's centre line
  const ring = (pts, sc = IN) => { const p = new THREE.Path(); pts.forEach(([x, y], i) => i ? p.lineTo(x * sc, y * sc) : p.moveTo(x * sc, y * sc)); p.closePath(); return p; };
  function butterflyLeaf() {
    const r = BFLY.barrelR, W = r + BFLY.leafW, a = BFLY.innerH / 2, o = BFLY.outerH / 2, I = IN, sh = new THREE.Shape();
    // top half of the outline, from the barrel out: the top edge climbs to the outer corner, then the
    // outer edge steps in and draws in a little more at the waist
    const half = [[r + .02, a], [W - .2, o], [W, o - .13], [W, o - 1.3], [W - .18, o - 1.5], [W - .18, 1.05], [W - .3, 0]];
    sh.moveTo((r + .02) * I, 0); for (const [x, y] of half) sh.lineTo(x * I, y * I);
    for (const [x, y] of half.slice(0, -1).reverse()) sh.lineTo(x * I, -y * I);
    sh.closePath();
    for (const sy of [1, -1]) sh.holes.push(ring([[1.47, 1.98 * sy], [1.87, .8 * sy], [1.6, .45 * sy], [1.34, .45 * sy], [1.07, .8 * sy]]));
    for (const [x, y] of BFLY.holes) sh.holes.push(ring([[x, y + .17], [x + .17, y], [x, y - .17], [x - .17, y]]));
    const g = new THREE.ExtrudeGeometry(sh, { depth: BFLY.t * IN, bevelEnabled: false }); g.translate(0, 0, -BFLY.t * IN / 2); return g;
  }
  // the barrel: three knuckles with a line between them, and the head of the pin on top
  function butterflyBarrel() {
    const r = BFLY.barrelR, h = BFLY.barrelH / 2, k = h / 3, P = [[0, -h]];
    P.push([r, -h], [r, -k - .03], [r - .04, -k - .01], [r - .04, -k + .01], [r, -k + .03], [r, k - .03], [r - .04, k - .01], [r - .04, k + .01], [r, k + .03], [r, h], [.13, h], [.13, h + .14], [0, h + .14]);
    return creased(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * IN, y * IN)), 32), 40);
  }
  // The post latch, in inches. u runs along the arm from the tip of its hook (0) to the end of its
  // tail (10.63); v is up from the bolt the arm turns on; x is out from the post toward the gate.
  const PL = { uN: 2.44, uPivot: 5.62, t: .12, rise: .3, lip: LATCH.lipIn, rodR: LATCH.rodIn / 2, rodLen: 6.42, past: .35 };
  const circle = (u, v, r) => { const p = new THREE.Path(); p.absarc((u - PL.uN) * IN, v * IN, r * IN, 0, Math.PI * 2, true); return p; };
  const slab = (sh, x0, t) => { const g = new THREE.ExtrudeGeometry(sh, { depth: t * IN, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, x0 * IN); return creased(g, 40); };
  function latchArm(tail) {
    const s = new THREE.Shape(), X = u => (u - PL.uN) * IN, L = (u, v) => s.lineTo(X(u), v * IN), Q = (a, b, u, v) => s.quadraticCurveTo(X(a), b * IN, X(u), v * IN);
    s.moveTo(X(.25), 1.37 * IN); L(tail - .33, 1.27); Q(tail, 1.27, tail, .95); Q(tail, .62, tail - .33, .62);
    L(6.55, .32); Q(6.15, .32, 6.15, 0); L(6.15, -.6); L(5.76, -.94); L(2.83, -.94); L(2.83, 0);              // under the tail, the body
    s.absarc(0, 0, .39 * IN, 0, Math.PI, false);                                                         // the hook, open underneath
    L(1.99, -.41); L(1.85, -.55); L(1.67, -.62); L(.07, .66); Q(0, .71, 0, .95); L(0, 1.12); Q(0, 1.37, .25, 1.37);   // its jaw, and the ramp the rod rides up
    s.holes.push(circle(.36, 1.01, .19), circle(1.96, 1.01, .19), circle(5.85, 1.01, .19), ring([[3.2 - PL.uN, -.45], [3.6 - PL.uN, -.45], [3.6 - PL.uN, .35], [3.2 - PL.uN, .35]]));
    return slab(s, PL.rise, PL.t);
  }
  // The receiver's front plate, 4.53 in wide: the arm turns between it and the bracket on the post. Its
  // left ear is the lip the rod has to clear on its way in; the hook comes down behind the rod above it.
  function latchPlate() {
    const s = new THREE.Shape(), X = u => (u - PL.uN) * IN, L = (u, v) => s.lineTo(X(u), v * IN);
    s.moveTo(X(2.83), .55 * IN); L(6.15, .55); L(6.15, -1.25); L(5.95, -1.45); L(5.6, -1.45); L(5.45, -1); L(2.45, -1); L(2.3, -1.45); L(1.84, -1.45); L(1.64, -1.25); L(1.64, -.72); L(1.79, -PL.lip); L(2.83, -PL.lip); s.closePath();
    s.holes.push(circle(1.96, -1.02, .19), circle(5.85, -1.02, .19), ring([[3.25 - PL.uN, -.25], [3.55 - PL.uN, -.25], [3.55 - PL.uN, .2], [3.25 - PL.uN, .2]]));
    return slab(s, PL.rise + PL.t, .1);
  }
  // The striker rod, from the maker's drawing: 0.71 in round for 2 in, then pressed flat over the next 1.9 in
  // into a tab 0.94 in wide with two square holes. s runs from its round tip back along the gate, v is up,
  // n is out from the gate's face (the rod lies on the face, flat side down).
  function strikerRod() {
    const R = PL.rodR, round = 2, taper = 1.87, a = round + taper, b = PL.rodLen, tw = .47, tt = .12;
    const cyl = new THREE.CylinderGeometry(R * IN, R * IN, round * IN, 32); cyl.rotateZ(Math.PI / 2); cyl.translate(round / 2 * IN, 0, R * IN);
    // the pressed part: a square the size of the rod at one end, the tab's flat section at the other
    const P = [[round, -R, 0], [round, R, 0], [round, R, 2 * R], [round, -R, 2 * R], [a, -tw, 0], [a, tw, 0], [a, tw, tt], [a, -tw, tt]].map(q => q.map(c => c * IN));
    const F = [[0, 1, 2, 3], [5, 4, 7, 6], [1, 0, 4, 5], [3, 2, 6, 7], [2, 1, 5, 6], [0, 3, 7, 4]], pos = [];
    for (const [i, j, k, l] of F) for (const q of [i, k, j, i, l, k]) pos.push(...P[q]);   // wound to face outward
    const wedge = new THREE.BufferGeometry(); wedge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wedge.computeVertexNormals();
    const t = new THREE.Shape(); t.moveTo(a * IN, -tw * IN); t.lineTo((b - .12) * IN, -tw * IN); t.lineTo(b * IN, -.3 * IN); t.lineTo(b * IN, .3 * IN); t.lineTo((b - .12) * IN, tw * IN); t.lineTo(a * IN, tw * IN); t.closePath();
    const holes = [4.28, 5.88];
    for (const h of holes) t.holes.push(ring([[h - .15, -.15], [h + .15, -.15], [h + .15, .15], [h - .15, .15]]));
    return { cyl, wedge, tab: new THREE.ExtrudeGeometry(t, { depth: tt * IN, bevelEnabled: false }), holes };
  }
  // the latch's spring: a coil one foot long up its own y axis, stretched to fit between its two hooks
  class Coil extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * 9; return o.set(Math.cos(a) * .1 * IN, t, Math.sin(a) * .1 * IN); } }
  function springBetween(start, end, frame) {
    const a = new THREE.Vector3(...start).multiplyScalar(IN).applyMatrix4(frame);
    const b = new THREE.Vector3(...end).multiplyScalar(IN).applyMatrix4(frame).sub(a);
    const length = b.length();
    return new THREE.Matrix4().compose(a,
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), b.normalize()),
      new THREE.Vector3(1,length,1));
  }
  // a hex head (a lag screw or a bolt), lying on a face: its axis is local z
  const hexHead = (r, h) => { const g = new THREE.CylinderGeometry(r * IN, r * IN, h * IN, 6); g.rotateX(Math.PI / 2); return g; };
  // The pull handle is 10½ in long; its top is 41% of its height above the latch, and it sits 2½ in in from the gate’s edge.
  const HANDLE = { inIn: 2.5, h: 10.5 };
  // a flat spear-shaped end of the pull handle; sy = 1 points up, −1 down. (0, 0) is its tip.
  function spearEnd(sy) {
    const I = IN, sh = new THREE.Shape(), P = [[-.3, 0], [.3, 0], [.56, -.5], [.5, -1.7], [-.5, -1.7], [-.56, -.5]];
    const pts = sy > 0 ? P : P.map(([x, y]) => [-x, -y]);
    sh.moveTo(pts[0][0] * I, pts[0][1] * I); for (const [x, y] of pts.slice(1)) sh.lineTo(x * I, y * I); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: .1 * I, bevelEnabled: false }); g.translate(0, 0, -.05 * I); return g;
  }
  // the arched grip between the two ends: len long, standing .78 in off the gate at its middle, 0.9 in wide
  function archGrip(len, out) {
    const I = IN, a = len / 2, hgt = .78 * I, t = .28 * I, sh = new THREE.Shape();
    sh.moveTo(-a, 0); sh.quadraticCurveTo(0, 2 * hgt, a, 0); sh.lineTo(a - t * 1.6, 0); sh.quadraticCurveTo(0, 2 * (hgt - t), -a + t * 1.6, 0); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: .9 * I, bevelEnabled: false, curveSegments: 28 }); g.translate(0, 0, -.45 * I);
    // shape x → up the gate, shape y → out from its face, extrusion → across the gate
    g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, out, 0), new THREE.Vector3(0, 0, out), new THREE.Vector3(1, 0, 0)));
    return creased(g, 30);   // one smooth bend, with crisp edges
  }

  function creased(geo, deg = 35) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, cos = Math.cos(deg * Math.PI / 180);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), fn = [], at = new Map(), key = i => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
    for (let i = 0; i < n; i += 3) {
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2);
      const f = B.sub(A).cross(C.sub(A)).clone(); fn.push(f);                    // length = twice the face's area, so big faces count for more
      for (let k = 0; k < 3; k++) { const q = key(i + k); if (!at.has(q)) at.set(q, []); at.get(q).push(i / 3); }
    }
    const unit = fn.map(f => f.clone().normalize()), out = new Float32Array(n * 3), N = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const me = Math.floor(i / 3); N.set(0, 0, 0);
      for (const f of at.get(key(i))) if (unit[f].dot(unit[me]) >= cos) N.add(fn[f]);
      N.normalize(); out[i * 3] = N.x; out[i * 3 + 1] = N.y; out[i * 3 + 2] = N.z;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
    if (g !== geo) geo.dispose();
    return g;
  }

  // Project the actual post/box into the hinge root before the post batches flush.
  function jamb(builder, run, station, root) {
    root.updateMatrix();
    const inverse = root.matrix.clone().invert(), box = new THREE.Box3();
    const obstacles = [], supports = [];
    let material;
    for (const [key, batch] of builder.batch) {
      if (!/^(gatepost|postbox|steelpost|rail|picket|topper|wireH|wireV)\|/.test(key)) continue;
      for (const [index, part] of batch.parts.entries()) {
        if (part.run !== run.i) continue;
        // The post planner treats openings within .03 ft of a corner station as sharing its post.
        const isJamb = ['gatepost','postbox'].includes(part.kind) && !key.includes('|ndpipe') && Math.abs(part.at - station) < .03;
        if (!batch.geo.boundingBox) batch.geo.computeBoundingBox();
        const bounds = batch.geo.boundingBox.clone().applyMatrix4(inverse.clone().multiply(batch.xf[index]));
        obstacles.push(bounds);
        if (isJamb) { box.union(bounds); supports.push(bounds); material = batch.mat; }
      }
    }
    return box.isEmpty() ? null : {box, material, obstacles, supports};
  }

  function add(G, host, geometry, material, matrix, kind, model, unit, component, index = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.applyMatrix4(matrix);
    if (host === G.leaf) mesh.position.sub(G.offset);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = {
      selectable: true, hardwareDetail: true,
      ...(model === 'BL-LATCH' ? { standardPostLatch:true } : { labWoodHardware:true }),
      hardwareModel: model, hardwareUnit: unit, hardwareComponent: component,
      parts: [{...G.part, kind, index}],
    };
    host.add(mesh);
    return mesh;
  }

  const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const front = (box, side) => side > 0 ? box.max.z : box.min.z;
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);

  function exposeFrame(leaf, offset, frame, face, boxes) {
    const mid = (frame.min.z + frame.max.z) / 2;
    if (!boxes.length || boxes.some(box => face * ((box.min.z + box.max.z) / 2 - mid) <= 0)) return;
    // Keep single-sided cladding on the street side for both swings so
    // changing the hardware leaves the leaf and its finish in place.
    for (const mesh of leaf.children) {
      const kind=mesh.userData.parts?.[0]?.kind;
      if (kind !== 'gpicket' && kind !== 'fastener') continue;
      mesh.position.z=2*(mid-offset.z)-mesh.position.z;
      mesh.rotation.y+=Math.PI;
    }
    for (const box of boxes) {
      const min=2*mid-box.max.z;
      box.max.z=2*mid-box.min.z;
      box.min.z=min;
    }
  }

  // Fill only the space between faces. Existing rails or pickets may already
  // occupy part of that space on a gate where the wood is set back.
  function cutAround(stock, obstacle) {
    const inset = stock.clone().intersect(obstacle), size = inset.getSize(new THREE.Vector3());
    if (Math.min(size.x,size.y,size.z) < IN / 64) return [stock];
    const slices = [];
    for (const axis of ['x','y','z']) {
      for (const [end,opposite] of [['min','max'],['max','min']]) {
        const slice = stock.clone();
        slice[opposite][axis] = inset[end][axis];
        stock[end][axis] = inset[end][axis];
        slices.push(slice);
      }
    }
    return slices;
  }

  function backing(G, host, material, x0, x1, y0, y1, z0, z1, obstructions = []) {
    if (!material) return;
    const initial = new THREE.Box3(new THREE.Vector3(x0,y0,Math.min(z0,z1)),new THREE.Vector3(x1,y1,Math.max(z0,z1)));
    const sections = obstructions.reduce((boxes, obstruction) => boxes.flatMap(b=>cutAround(b,obstruction)), [initial]);
    for (const b of sections) {
      const size = b.getSize(new THREE.Vector3());
      if (Math.min(size.x,size.y,size.z) < IN / 64) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z), material);
      b.getCenter(m.position);
      if (host === G.leaf) m.position.sub(G.offset);
      m.castShadow = m.receiveShadow = true;
      m.userData.parts = [{...G.part, kind: 'gmount'}];
      host.add(m);
    }
  }

  function hinges(G, metal, count) {
    const {root, leaf, pivot, dir, swingFace: face, hingeJamb, hingeSurface, hingeFrame, hingeStock, edge, railCenters} = G;
    const post = hingeJamb?.box;
    const thickness = BFLY.t * IN, radius = BFLY.barrelR * IN;
    const flat = pivot.userData.gateMotion.direction === 'out';
    const postFace = post ? front(post,face) : hingeSurface;
    const jambX = post ? (dir > 0 ? post.max.x : post.min.x) : pivot.position.x - dir * radius;
    // On an inward gate the fixed leaf sits on the jamb edge. On an outward
    // gate both leaves face the street and the pin sits between the two edges.
    const pinX = flat ? (jambX+edge)/2 : jambX+dir*radius;
    const faceZ = flat ? face*Math.max(face*postFace,face*hingeSurface) : hingeSurface;
    const pin = new THREE.Vector3(pinX,0,faceZ + face*radius);
    leaf.position.add(pivot.position).sub(pin);
    pivot.position.copy(pin);
    G.offset.copy(leaf.position).add(pivot.position);
    const lower = railCenters[0], upper = railCenters.at(-1);
    const stations = railCenters.length === count ? railCenters : hingeStations(lower, upper, count);
    const up = new THREE.Vector3(0,1,0);
    const fixedZ = post ? face * clamp(face * pin.z,
      face * front(post,-face) + 1.95 * IN,face * front(post,face) + 1.27 * IN) : pin.z;
    const supports=hingeJamb?.supports ?? [];
    const streetTimber=flat ? BFLY.holes.map(([hx])=>{
      const x=pinX-dir*hx*IN;
      const solid=supports.filter(b=>x>=b.min.x && x<=b.max.x && b.max.z-b.min.z>=IN);
      return solid.sort((a,b)=>face*(front(b,face)-front(a,face)))[0] ?? post;
    }) : [];
    const leafTimber=flat ? BFLY.holes.map(([hx])=>{
      const x=pinX+dir*hx*IN;
      const solid=hingeStock.filter(b=>x>=b.min.x && x<=b.max.x);
      return solid.length ? solid : [hingeFrame];
    }) : [];
    const lagMargin=.27*IN;
    let highest=Infinity, lowest=-Infinity;
    for (const [k,[hx,hy]] of BFLY.holes.entries()) {
      const z=fixedZ-face*hx*IN;
      const timber=supports.filter(b=>
        Math.abs((dir>0?b.max.x:b.min.x)-jambX)<.04*IN && z>b.min.z && z<b.max.z);
      const top=flat ? streetTimber[k]?.max.y ?? Infinity :
        timber.length ? Math.max(...timber.map(b=>b.max.y)) : post?.max.y ?? Infinity;
      highest=Math.min(highest,top-hy*IN-lagMargin);
      if(flat){
        const topOfFrame=Math.max(...leafTimber[k].map(b=>b.max.y));
        const foot=Math.max(streetTimber[k]?.min.y ?? -Infinity,Math.min(...leafTimber[k].map(b=>b.min.y)));
        highest=Math.min(highest,topOfFrame-hy*IN-lagMargin);
        lowest=Math.max(lowest,foot-hy*IN+lagMargin);
      }
    }
    // The two outward plates are flat against their own stock. A short steel
    // return at the knuckle spans any depth offset between post and pickets.
    const wings = flat ? [
      {host:root,along:new THREE.Vector3(-dir,0,0),normal:new THREE.Vector3(0,0,face),
        center:new THREE.Vector3(pinX,0,postFace+face*thickness/2),surface:postFace,stock:post},
      {host:leaf,along:new THREE.Vector3(dir,0,0),normal:new THREE.Vector3(0,0,face),
        center:new THREE.Vector3(pinX,0,hingeSurface+face*thickness/2),surface:hingeSurface,stock:hingeFrame},
    ] : [
      {host:root, along:new THREE.Vector3(0,0,-face), normal:new THREE.Vector3(dir,0,0),
        center:new THREE.Vector3(jambX + dir * thickness / 2,0,fixedZ),
        web:face * (pin.z-fixedZ)},
      {host:leaf, along:new THREE.Vector3(dir,0,0), normal:new THREE.Vector3(0,0,face),
        center:new THREE.Vector3(pin.x,0,hingeSurface + face * thickness / 2),web:0},
    ];
    stations.forEach((railY, index) => {
      const target = index === 0 ? G.grade + 7.75 * IN : index === stations.length - 1 ? G.grade + 66.75 * IN : railY;
      const nominal = Math.abs(railY - target) < .7 * IN ? target : railY;
      const y = clamp(nominal,lowest,highest);
      const unit = {};
      const put = (host, geometry, matrix, component) =>
        add(G,host,geometry,metal,matrix,'ghinge','NW38943',unit,component,index);
      put(root,butterflyBarrel(),at(pin.x,y,pin.z),'barrel');
      for (const {host, along, normal, center, web:reach, surface, stock} of wings) {
        const matrix = new THREE.Matrix4().makeBasis(along,up,normal).setPosition(center.x,y,center.z);
        put(host,butterflyLeaf(),matrix,'wing');
        // Bent steel web joins each flush plate to its pin. Neither plate
        // uses a wood spacer or a fictitious extension of the post.
        const start=flat?0:Math.min(0,-reach),end=Math.max((BFLY.barrelR + .04) * IN,flat?0:-reach);
        const depth=flat?face*(pin.z-surface):thickness;
        const web = new THREE.BoxGeometry(end-start, BFLY.barrelH * IN / 3 - .06 * IN,depth);
        web.translate((start+end)/2,host === leaf ? 0 : BFLY.barrelH * IN / 3,flat?(depth-thickness)/2:0);
        put(host,web,matrix,'knuckle web');
        const lags = new THREE.InstancedMesh(hexHead(.25,.2),metal,BFLY.holes.length);
        BFLY.holes.forEach(([hx,hy],k)=>lags.setMatrixAt(k,at(hx*IN,hy*IN,(BFLY.t/2+.1)*IN)));
        lags.applyMatrix4(matrix);
        if (host === leaf) lags.position.sub(G.offset);
        lags.castShadow = lags.receiveShadow = true;
        lags.userData = {selectable:true,hardwareDetail:true,labWoodHardware:true,hardwareModel:'NW38943',hardwareUnit:unit,
          hardwareComponent:'lag',parts:BFLY.holes.map(()=>({...G.part,kind:'ghinge',index}))};
        host.add(lags);
        if (flat && stock) {
          for (const [k,[hx,hy]] of BFLY.holes.entries()) {
            const holeY=y+hy*IN;
            const timber=host===root ? streetTimber[k] :
              leafTimber[k].find(b=>holeY>=b.min.y && holeY<=b.max.y) ?? stock;
            const embed=Math.min(.65*IN,(timber.max.z-timber.min.z)*.65);
            const depth=face*(surface-front(timber,face))+embed+thickness/2;
            const shank=new THREE.CylinderGeometry(.10*IN,.10*IN,depth,8).rotateX(Math.PI/2);
            shank.translate(hx*IN,hy*IN,-depth/2);
            add(G,host,shank,metal,matrix,'fastener','NW38943',unit,'lag shank',index);
          }
        }
      }
    });
  }

  function latch(A, P, metal, y, receiverY, receiverJamb, pullLeaf = A) {
    const {dir, swingFace: face, free, farFace} = A;
    const G = P || A, host = P ? P.leaf : A.root;
    const post = receiverJamb?.box;
    const jambX = P ? (P.dir > 0 ? P.stockBounds.max.x : P.stockBounds.min.x) :
      post ? (dir > 0 ? post.min.x : post.max.x) : free + dir*A.gap;
    // The receiver and strike use separate local frames. They meet at the closed jamb.
    const rodX = P ? free + dir*A.gap + jambX - P.free : jambX;
    const z = farFace + face * PL.rodR * IN;
    const back = P ? P.stockBounds : post;
    // The Lab's nose can pass the jamb when it is outside the wood. When the
    // gate sits inset, stop just shy of the side of the jamb, still past the hook.
    let nose = back && face * farFace < face * front(back,face) ? -.04 : PL.past;
    for (const obstacle of receiverJamb?.obstacles ?? []) {
      if (obstacle.min.y > y || obstacle.max.y < y ||
          obstacle.min.z >= z + PL.rodR*IN || obstacle.max.z <= z - PL.rodR*IN) continue;
      const edge = dir > 0 ? obstacle.min.x : obstacle.max.x;
      const clearance = dir*(edge-jambX)/IN;
      if (clearance >= -.28) nose=Math.min(nose,clearance-.025);
    }
    const L = new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-face), new THREE.Vector3(0,1,0),
      new THREE.Vector3(-dir,0,0)).setPosition(jambX,receiverY,z);
    const K = new THREE.Matrix4().makeBasis(new THREE.Vector3(-dir,0,0), new THREE.Vector3(0,1,0),
      new THREE.Vector3(0,0,face)).setPosition(rodX + dir * nose * IN,y,farFace);
    const unit = {};
    const put = (g, group, geo, matrix, component) => add(g,group,geo,metal,matrix,'glatch','NW38308',unit,component);
    const box = (u0,u1,v0,v1,x0,x1) => new THREE.BoxGeometry((u1-u0)*IN,(v1-v0)*IN,(x1-x0)*IN)
      .translate(((u0+u1)/2-PL.uN)*IN,(v0+v1)/2*IN,(x0+x1)/2*IN);
    const hex = (u,v,x,r,h) => hexHead(r,h).translate((u-PL.uN)*IN,v*IN,(x+h/2)*IN);
    const material = P ? P.leafMaterial : receiverJamb?.material;
    if (back) {
      const z1 = z - face*(2.56-PL.uN)*IN, z2 = z - face*(5.28-PL.uN)*IN;
      const farX = jambX + dir * 1.5 * IN;
      const block = (lo,hi) => {
        for (const [bottom, top] of [[1.55,2.735],[-2.735,-1.55]]) {
          backing(G,host,material,Math.min(jambX,farX),Math.max(jambX,farX),
            receiverY+bottom*IN,receiverY+top*IN,lo,hi,P?.wire || receiverJamb?.obstacles);
        }
      };
      if (Math.min(z1,z2) < back.min.z) block(Math.min(z1,z2),back.min.z);
      if (Math.max(z1,z2) > back.max.z) block(back.max.z,Math.max(z1,z2));
    }
    for (const sign of [1,-1]) {
      const [lo,hi] = sign > 0 ? [1.6,2.735] : [-2.735,-1.6];
      put(G,host,box(2.56,5.28,lo,hi,0,.1),L,'flange');
      put(G,host,box(2.56,5.28,sign*1.6-.05,sign*1.6+.05,0,PL.rise),L,'receiver step');
      put(G,host,hex(4.02,sign*2.3,.1,.25,.2),L,'receiver lag');
    }
    put(G,host,box(2.56,5.28,-1.6,1.6,PL.rise-.1,PL.rise),L,'receiver');
    // Show a low-profile tail with enough reach past the pivot for the release.
    // The hook, striker, and their mounting height stay on the original datum.
    const farSide = back ? front(back,-face) : z - face * 4.7 * IN;
    const tail = clamp(PL.uN + face * (z - farSide) / IN + .65,6.95,8.25);
    put(G,host,latchArm(tail),L,'arm');
    put(G,host,latchPlate(),L,'front plate');
    put(G,host,box(3.3,3.5,-.2,.15,PL.rise,PL.rise+PL.t+.16),L,'stop tab');
    put(G,host,hex(PL.uPivot,0,PL.rise+PL.t+.1,.28,.18),L,'pivot bolt');
    const spring = springBetween([PL.uPivot-.54-PL.uN,2.22,.1],[PL.uPivot+.79-PL.uN,1.15,.36],L);
    put(G,host,new THREE.TubeGeometry(new Coil(),96,.028*IN,5),spring,'spring');
    const rod = strikerRod();
    for (const [geo,component] of [[rod.cyl,'round striker'],[rod.wedge,'striker taper'],[rod.tab,'striker tab']])
      put(A,A.leaf,geo,K,component);
    for (const h of rod.holes) put(A,A.leaf,hexHead(.25,.2).translate(h*IN,0,.22*IN),K,'striker lag');

    const x = pullLeaf.free-pullLeaf.dir*HANDLE.inIn*IN;
    const pullY = pullLeaf === A ? y : receiverY;
    const top = pullY+HANDLE.h*.41*IN, bot = top-HANDLE.h*IN;
    const handleUnit = {}, z0 = pullLeaf.farFace+face*.05*IN;
    const pull = (geo,yy,zz,component) => add(pullLeaf,pullLeaf.leaf,geo,metal,at(x,yy,zz),'ghandle','Arched spear pull',handleUnit,component);
    pull(spearEnd(1),top,z0,'spear');
    pull(spearEnd(-1),bot,z0,'spear');
    pull(archGrip((HANDLE.h-3.2)*IN,face),(top+bot)/2,z0,'arch');
    for (const yy of [top-.9*IN,bot+.9*IN]) pull(hexHead(.25,.2),yy,pullLeaf.farFace+face*.2*IN,'handle lag');
  }

  // Rafab BL-LATCH ("black stainless steel 2 sided lockable latch", invoices 52224 and 53216) is the
  // Nationwide NW38308NUA post latch. Its drawing (2010-07-27), finished dimensions in inches.
  // The nominal 5/8-in strike bar is .60 in on the drawing.
  const vinyl = {
    hook:2.34, corner:2.64, width:2.56, height:5.53, returnDepth:1.55,
    armLength:5.21+3.99, tailReturn:1.75, sheet:.07, strikeRadius:.30,
    strikeWidth:1.75, strikeHeight:3.50, strikeReturn:1.18, strikeLength:4.30,
  };
  function vinylLatchHeight(grade, leafBottom, leafTop, receiverBottom, receiverTop, double) {
    // The pull spans 6 in, wider vertically than the strike. Both leaves of
    // a double have a pull. Keep all of each fitting on its own support.
    const pull = PULL.length / 2 * IN;
    const receiver = double ? pull : vinyl.height / 2 * IN;
    return clamp(grade + 36 * IN, Math.max(leafBottom + pull, receiverBottom + receiver),
      Math.min(leafTop - pull, receiverTop - receiver));
  }
  function vinylArm() {
    const s = new THREE.Shape();
    const x = u => (u-vinyl.hook)*IN, line = (u,v) => s.lineTo(x(u),v*IN);
    s.moveTo(x(.34),1.38*IN);
    line(vinyl.armLength,1.38); line(vinyl.armLength,.51); line(6.28,.25);
    line(6.08,.07); line(6.08,-.36); line(5.48,-.94); line(2.82,-.94); line(2.82,0);
    s.absarc(0,0,.39*IN,0,Math.PI,false);
    line(1.95,-.44); line(1.63,-.59); line(.18,.41);
    s.quadraticCurveTo(x(0),.57*IN,x(0),.97*IN);
    s.quadraticCurveTo(x(0),1.38*IN,x(.34),1.38*IN);
    s.closePath();
    for(const u of [.34,1.97,5.84,7.97]) {
      const hole = new THREE.Path();
      hole.absarc(x(u),.99*IN,.19*IN,0,Math.PI*2,true);
      s.holes.push(hole);
    }
    s.holes.push(ring([[3.2-vinyl.hook,-.52],[3.67-vinyl.hook,-.52],
      [3.58-vinyl.hook,.20],[3.19-vinyl.hook,.20]]));
    return slab(s,.28,.11);
  }

  function vinylKeeper() {
    const s = new THREE.Shape();
    const x = u => (u-vinyl.hook)*IN, line = (u,v) => s.lineTo(x(u),v*IN);
    s.moveTo(x(1.97),-.43*IN);
    line(2.82,-.43); line(2.82,-.94); line(5.48,-.94); line(6.08,-.36);
    line(6.08,.07); line(6.31,.27); line(7.10,.27);
    s.quadraticCurveTo(x(6.66),-.29*IN,x(7.23),-.44*IN);
    line(8.13,-.69);
    s.quadraticCurveTo(x(8.63),-1.35*IN,x(8.13),-1.36*IN);
    line(6.86,-1.36); line(6.86,-1.02); line(6.09,-1.02); line(6.09,-1.36);
    line(5.22,-1.36); line(5.22,-1.61); line(1.91,-1.61); line(1.62,-1.31); line(1.62,-.80);
    s.closePath();
    for(const u of [1.97,5.84,7.97]) {
      const hole = new THREE.Path();
      hole.absarc(x(u),-.99*IN,.19*IN,0,Math.PI*2,true);
      s.holes.push(hole);
    }
    return slab(s,.39,.08);
  }

  function panScrew() {
    const s = new THREE.Shape();
    s.absarc(0,0,.225*IN,0,Math.PI*2,false);
    const a=.036,b=.13;
    s.holes.push(ring([[-a,b],[a,b],[a,a],[b,a],[b,-a],[a,-a],
      [a,-b],[-a,-b],[-a,-a],[-b,-a],[-b,a],[-a,a]]));
    return slab(s,0,.095);
  }

  function vinylLatch(A, P, mats, y, py, face, jamb) {
    const {dir, free} = A;
    const G = P || A, host = P ? P.leaf : A.root;
    const receiver = P?.far || jamb?.box;
    if (!receiver) return;
    const receiverX = P ? P.free : dir > 0 ? receiver.min.x : receiver.max.x;
    const sharedFace = face * Math.max(face*front(A.far,face),face*front(receiver,face));
    // Local u goes through the jamb from its swing face. The strike bar
    // runs across the opening just outside the flush mounting face.
    const L = new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-face),new THREE.Vector3(0,1,0),
      new THREE.Vector3(-dir,0,0)).setPosition(receiverX,py,sharedFace+face*vinyl.strikeRadius*IN);
    const K = new THREE.Matrix4().makeBasis(new THREE.Vector3(dir,0,0),new THREE.Vector3(0,1,0),
      new THREE.Vector3(0,0,face)).setPosition(free,y,sharedFace);
    const metal = mats._mk('nw38308nua-SSB', () => new THREE.MeshStandardMaterial({
      color:0x23262a,roughness:.46,metalness:.55,
    }));
    const fastener = mats.screw(0x1d1f22), unit = {};
    const put = (g, group, geo, matrix, component, material=metal) =>
      add(g,group,geo,material,matrix,'glatch','BL-LATCH',unit,component);
    const receiverPart = (geo, component) => put(G,host,geo,L,component);
    const strikePart = (geo, component) => put(A,A.leaf,geo,K,component);
    const box = (x0,x1,y0,y1,z0,z1) => new THREE.BoxGeometry((x1-x0)*IN,(y1-y0)*IN,(z1-z0)*IN)
      .translate((x0+x1)*IN/2,(y0+y1)*IN/2,(z0+z1)*IN/2);
    const mount = (g, group, material, edge, surface, inwards, centerY, w, h) => {
      const end = edge + inwards*w*IN;
      backing(g,group,material,Math.min(edge,end),Math.max(edge,end),centerY-h*IN/2,centerY+h*IN/2,
        surface,sharedFace,group === A.root ? jamb?.obstacles : g.vinylPanels);
    };
    mount(G,host,P?.leafMaterial || jamb?.material,receiverX,front(receiver,face),dir,py,vinyl.returnDepth,vinyl.height);
    mount(A,A.leaf,A.leafMaterial,free,front(A.far,face),-dir,y,vinyl.strikeWidth,vinyl.strikeHeight);

    const h = vinyl.height/2, c = vinyl.corner-vinyl.hook, t = vinyl.sheet, w = vinyl.width;
    const screw = panScrew(), returnRotation = new THREE.Matrix4().makeRotationY(-Math.PI/2);
    for(const sign of [-1,1]) {
      const [low,high] = sign > 0 ? [1.62,h] : [-h,-1.62];
      receiverPart(box(c,c+w,low,high,0,t),'receiver side flange');
      receiverPart(box(c-t,c,low,high,t-vinyl.returnDepth,t),'receiver face flange');
      receiverPart(box(c,c+w,sign*1.62-t/2,sign*1.62+t/2,t,.28),'receiver step');
      const v = sign*2.415;
      for(const u of [.50,2.00])
        put(G,host,screw,L.clone().multiply(at((c+u)*IN,v*IN,t*IN)),'receiver screw',fastener);
      put(G,host,screw,L.clone().multiply(at((c-t)*IN,v*IN,-.50*IN)).multiply(returnRotation),'receiver screw',fastener);
    }
    receiverPart(box(c,c+w,-1.62,1.62,.21,.28),'receiver');
    receiverPart(vinylArm(),'vinyl arm');
    receiverPart(vinylKeeper(),'vinyl keeper');
    // The arm's tail is bent at 90 degrees into a thumb lift with a round end and a padlock
    // hole, so the latch lifts and locks from the far side of the post too.
    const tail = new THREE.Shape(), r = (1.38-.51)/2, tz = .28-vinyl.tailReturn+r;
    tail.moveTo(.39*IN,.51*IN); tail.lineTo(.39*IN,1.38*IN); tail.lineTo(tz*IN,1.38*IN);
    tail.absarc(tz*IN,(.51+r)*IN,r*IN,Math.PI/2,Math.PI*1.5,false); tail.closePath();
    const lock = new THREE.Path(); lock.absarc(tz*IN,(.51+r)*IN,.17*IN,0,Math.PI*2,true); tail.holes.push(lock);
    const tailGeo = new THREE.ExtrudeGeometry(tail,{depth:t*IN,bevelEnabled:false,curveSegments:12});
    tailGeo.rotateY(-Math.PI/2); tailGeo.translate((vinyl.armLength-vinyl.hook)*IN,0,0);
    receiverPart(creased(tailGeo,40),'rear lever return');
    receiverPart(box(.89,1.07,-.23,.12,.28,.55),'stop tab');
    receiverPart(hexHead(.24,.19).translate((5.55-vinyl.hook)*IN,0,.48*IN),'pivot bolt');
    put(G,host,new THREE.TubeGeometry(new Coil(),96,.028*IN,5),
      springBetween([c+2.40,2.26,.16],[6.42-vinyl.hook,1.19,.40],L),'return spring');

    const strikeH = vinyl.strikeHeight/2;
    strikePart(box(-vinyl.strikeWidth,0,-strikeH,strikeH,0,t),'strike face flange');
    strikePart(box(0,t,-strikeH,strikeH,t-vinyl.strikeReturn,t),'strike edge flange');
    const rod = vinyl.strikeLength-.80;
    const bar = new THREE.CylinderGeometry(vinyl.strikeRadius*IN,vinyl.strikeRadius*IN,rod*IN,32);
    bar.rotateZ(Math.PI/2);
    bar.translate((rod/2-vinyl.strikeWidth+.80)*IN,0,vinyl.strikeRadius*IN);
    strikePart(bar,'vinyl strike bar');
    for(const sign of [-1,1]) {
      for(const [u,v] of [[.38,1.36],[.89,1]])
        put(A,A.leaf,screw,K.clone().multiply(at((u-vinyl.strikeWidth)*IN,sign*v*IN,t*IN)),'strike screw',fastener);
      const edgeHead = K.clone().multiply(at(t*IN,sign*1.375*IN,-.84*IN)).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2));
      put(A,A.leaf,screw,edgeHead,'strike screw',fastener);
    }
  }

  // Rafab BL-HINGE, "black stainless steel adjustable hinges" (Rafab invoices 52224 and 53216): the
  // square-leaf Nationwide NW171-style self-closing hinge GFS hangs vinyl gates on (owner, Nov 29 2026). Drawn from Nationwide's product photo and its NW171SCP
  // install sheet (2010-07-27): a notched post leaf on the post face, the spring barrel in the gap,
  // and a matching notched gate leaf. A threaded rod in a black sleeve joins the barrel to the gate
  // leaf; its nuts are the horizontal adjustment. Inches: x from the barrel toward the gate, y up,
  // z out of the face. Leaves are 3.57 in tall and 0.10 in thick.
  const NW171 = {h:3.57, t:.10, barrelD:.80, barrelL:3.0, collarD:.96, postW:3.30, plateW:2.50};
  function plate(top, holes, sign = 1) {
    const s = new THREE.Shape(), pts = [...top, ...top.slice().reverse().map(([u,v]) => [u,-v])]
      .filter((p,i,a) => i === 0 || p[0] !== a[i-1][0] || p[1] !== a[i-1][1]);
    pts.forEach(([u,v],i) => i ? s.lineTo(sign*u,v) : s.moveTo(sign*u,v));
    s.closePath();
    for (const h of holes) {
      const path = new THREE.Path();
      if (h.length === 3) path.absarc(sign*h[0],h[1],h[2],0,Math.PI*2,true);
      else h.forEach(([u,v],i) => i ? path.lineTo(sign*u,v) : path.moveTo(sign*u,v));
      s.holes.push(path);
    }
    const g = new THREE.ExtrudeGeometry(s,{depth:NW171.t,bevelEnabled:false,curveSegments:10});
    g.translate(0,0,-NW171.t/2);
    return creased(g,40);
  }
  function nw171(H, F, {postEdge, postZ, gateEdge, gateZ}, zinc) {
    const {h, t} = NW171, top = h/2;
    // Post leaf, from GFS's own gate photo (vinyl-brown-gate.jpg, Nov 29 2026): wider than the gate
    // leaf, full height beside the barrel, one shallow V notch top and bottom in its outer half, a
    // shallow V in its outer edge and clipped corners. Five screws: two beside the barrel, one in
    // the middle and the two outer corners.
    const postHoles = [[.55,1.40,.14],[.55,-1.40,.14],[1.60,0,.13],[2.88,1.38,.14],[2.88,-1.38,.14]];
    const post = plate([[0,top],[1.15,top],[1.60,top-.45],[2.05,top],[3.08,top],[3.30,top-.22],
      [3.30,.95],[2.80,0]], postHoles, -1);
    post.translate(postEdge,0,0);
    H.mesh(post,0,0,postZ+t/2);
    for (const [u,v] of postHoles) H.screw(postEdge-u,v,postZ+t,.3);
    // The leaf curls back to the barrel just inside each collar.
    for (const s of [-1,1]) H.box(Math.abs(postEdge)+.12,.42,Math.abs(postZ)+.12,postEdge/2,s*1.22,postZ/2);
    // Spring barrel, its two collars, the tension cam on top and the pin end below.
    H.pin(NW171.barrelD,NW171.barrelL,0,0,0,'y',undefined,24);
    for (const s of [-1,1]) H.pin(NW171.collarD,.2,0,s*(NW171.barrelL/2+.1),0,'y',undefined,24);
    H.pin(.62,.16,0,NW171.barrelL/2+.28,0,'y',undefined,6);
    H.pin(.24,.2,0,-(NW171.barrelL/2+.3),0,'y',zinc,10);

    // Gate leaf, starting just past the gate's hinge edge.
    const x0 = Math.max(gateEdge+.04,.5);
    // GFS hangs vinyl gates on the square-leaf version (owner, Nov 29 2026): the gate leaf is
    // the same notched plate as the post leaf, with no strap.
    // GFS's own gate photo (vinyl-brown-gate.jpg): the gate leaf is notched top and bottom with a
    // straight outer edge, and the adjustment thread sticks out past it.
    const gateHoles = [[.45,1.35,.13],[.45,-1.35,.13],[2.15,1.40,.13],[2.15,-1.40,.13]];
    const gate = plate([[0,top],[.75,top],[1.25,top-.55],[1.75,top],[2.32,top],[2.50,top-.18],
      [2.50,0]], gateHoles);
    gate.translate(x0,0,0);
    F.mesh(gate,0,0,gateZ+t/2);
    for (const [u,v] of gateHoles) F.screw(x0+u,v,gateZ+t,.3);
    // Adjustment rod on the barrel's centre line: zinc thread, black sleeve on a saddle, two nuts.
    const rodStart = NW171.barrelD/2-.05, rodEnd = x0+2.95, sleeve = [x0+.25,x0+2.30];
    F.pin(.36,rodEnd-rodStart,(rodStart+rodEnd)/2,0,0,'x',zinc,12);
    F.pin(.62,sleeve[1]-sleeve[0],(sleeve[0]+sleeve[1])/2,0,0,'x',undefined,20);
    F.box(sleeve[1]-sleeve[0]-.3,.42,Math.max(.05,-gateZ-t),(sleeve[0]+sleeve[1])/2,0,(gateZ+t)/2);
    for (const x of [sleeve[0]-.12,sleeve[1]+.12]) F.pin(.68,.22,x,0,0,'x',undefined,6);
    F.pin(.5,.3,rodStart+.05,0,0,'x',undefined,16);
  }

  // Rafab BL-HANDLE: Nationwide's black stainless 6 in gate handle (NW257-SSB), as on GFS's own
  // gates (vinyl-brown-gate.jpg). A 0.9 in flat strap bent up 1 in off the gate into a straight grip,
  // with lobed feet that take one screw each. Inches; y along the handle, z out of the face. This
  // is the bent strap; the lobed feet are added by the caller.
  const PULL = {length:6, width:.9, depth:1, t:.12, foot:2.32};   // 6 in tip to tip
  function gatePull() {
    const {width:w, depth:d, t} = PULL, s = new THREE.Shape();
    const inner = [[-2.25,0],[-1.80,0],[-1.52,d-t],[1.52,d-t],[1.80,0],[2.25,0]];
    const outer = [[2.25,t],[1.72,t],[1.44,d],[-1.44,d],[-1.72,t],[-2.25,t]];
    [...inner,...outer].forEach(([a,b],i) => i ? s.lineTo(a,b) : s.moveTo(a,b));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});
    g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0)));
    g.translate(-w/2,0,0);
    return creased(g,30);
  }

  return {jamb, hinges, latch, vinylLatch, vinylLatchHeight, nw171, gatePull, PULL, front, clamp, exposeFrame};
}
