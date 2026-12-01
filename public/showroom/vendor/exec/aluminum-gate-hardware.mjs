// Which latch an aluminum gate gets, by name and part number. The 3D model follows the same
// rule (fitGateHardware in fence-engine.mjs, studio.mjs and fence3d.html).
//
// - An explicit choice on the drawn gate wins: lokklatch, magnalatch or trident.
// - An ordinary aluminum gate with no choice gets the LokkLatch.
// - A pool gate with no choice is a saved gate: it keeps its Trident.
// - 'choose' marks a new pool gate whose latch hasn't been picked. It can't be ordered.
//
// None of this checks pool code. A latch's place in the drawing or the 3D model isn't proof
// that the gate meets the local pool rules.
export const ALUMINUM_GATE_LATCHES = Object.freeze({
  lokklatch: Object.freeze({name: 'D&D LokkLatch Magnetic, black', sku: 'LLMKABT'}),
  magnalatch: Object.freeze({name: 'D&D MagnaLatch Series 3 Top Pull', sku: 'ML3TP'}),
  trident: Object.freeze({name: 'Trident pool gate latch, 20 in, black', sku: 'TRIDENT20-BK'}),
  choose: Object.freeze({name: 'Pool gate latch, not chosen yet', sku: ''}),
});

export function isPoolGateStyle(style) {
  return /\bpool\b/i.test(String(style || ''));
}

export function aluminumGateLatch(style, sp, latch) {
  const pool = isPoolGateStyle(style);
  const choice = ['lokklatch', 'magnalatch', 'trident'].includes(latch) ? latch
    : pool ? (latch === 'choose' ? 'choose' : 'trident') : 'lokklatch';
  const {name, sku} = ALUMINUM_GATE_LATCHES[choice];
  return {choice, pool, name, sku, label: sku ? name + ' (' + sku + ')' : name, ready: choice !== 'choose'};
}

const IN = 1 / 12;

export function createAluminumGateHardware(THREE) {
  function jamb(builder, run, station, root) {
    root.updateMatrix();
    const inverse = root.matrix.clone().invert(), box = new THREE.Box3();
    const obstacles = [];
    let material;
    for (const [key, batch] of builder.batch || []) {
      if (!/^(gatepost|postbox|steelpost|rail|picket|topper)\|/.test(key)) continue;
      for (const [index, part] of batch.parts.entries()) {
        if (part.run !== run.i) continue;
        const isJamb = ['gatepost','postbox'].includes(part.kind) && !key.includes('|ndpipe') && Math.abs(part.at - station) <= .001;
        if (!batch.geo.boundingBox) batch.geo.computeBoundingBox();
        const bounds = batch.geo.boundingBox.clone().applyMatrix4(inverse.clone().multiply(batch.xf[index]));
        obstacles.push(bounds);
        if (isJamb) { box.union(bounds); material = batch.mat; }
      }
    }
    return box.isEmpty() ? null : {box, material, obstacles};
  }

  function add(G, host, geometry, material, matrix, model, unit, component) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.applyMatrix4(matrix);
    if (host === G.leaf) mesh.position.sub(G.offset);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = {
      selectable: true, hardwareDetail: true,
      aluminumGateLatch: true,
      hardwareModel: model, hardwareUnit: unit, hardwareComponent: component,
      parts: [{...G.part, kind: 'glatch', index: 0}],
    };
    host.add(mesh);
    return mesh;
  }

  const front = (box, side) => side > 0 ? box.max.z : box.min.z;
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);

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

  // D&D dimensional drawings for LLMKABT and ML3TP. Smaller features
  // called out below use the scale of the corresponding orthographic view.
  const LOKK = {length:8+11/16, height:4.25, gripReach:3+15/16, gripDepth:2.125,
    rearDepth:2.25, jambWidth:1.875, corner:1.125, frameWidth:1.5, frontReach:3.15,
    gripHeight:1.76, cylinder:.63, cylinderInset:.72};
  const MAGNA = {height:20.5, width:1+5/16, depth:2+7/16, knobWidth:1+1/16, knobHeight:1.25,
    strikeWidth:2+3/16, strikeHeight:2.875, strikeDepth:2.5, edgeWrap:1.125,
    floorToHousing:59, lowerMount:2.2, upperMount:14.2};

  function roundedBlock(x0,x1,y0,y1,z0,z1,radius) {
    const r = Math.min(radius,(x1-x0)/2,(y1-y0)/2);
    const X = n => n*IN, s = new THREE.Shape();
    s.moveTo(X(x0+r),X(y0)); s.lineTo(X(x1-r),X(y0));
    s.quadraticCurveTo(X(x1),X(y0),X(x1),X(y0+r)); s.lineTo(X(x1),X(y1-r));
    s.quadraticCurveTo(X(x1),X(y1),X(x1-r),X(y1)); s.lineTo(X(x0+r),X(y1));
    s.quadraticCurveTo(X(x0),X(y1),X(x0),X(y1-r)); s.lineTo(X(x0),X(y0+r));
    s.quadraticCurveTo(X(x0),X(y0),X(x0+r),X(y0)); s.closePath();
    return new THREE.ExtrudeGeometry(s,{depth:(z1-z0)*IN,bevelEnabled:false,curveSegments:6}).translate(0,0,z0*IN);
  }

  function lokkLever(start,end,depth,height) {
    // Plan view from D&D's drawing. The free end curves back toward the
    // frame, with finger clearance inside the grip and a boss at the lock.
    const s = new THREE.Shape(), pt = (x,z) => [x*IN,z*IN];
    s.moveTo(...pt(start,depth-.78));
    s.quadraticCurveTo(...pt(start+.06,depth-.20),...pt(start+.48,depth-.14));
    s.quadraticCurveTo(...pt((start+end)/2,depth+.01),...pt(end,depth-.07));
    s.lineTo(...pt(end,depth-.52));
    s.lineTo(...pt(-.36,depth-.58));
    s.lineTo(...pt(-1.13,LOKK.corner-.03));
    s.lineTo(...pt(-1.94,LOKK.corner-.03));
    s.quadraticCurveTo(...pt(-2.11,depth-.57),...pt(-2.44,depth-.55));
    s.lineTo(...pt(start+.45,depth-.46));
    s.quadraticCurveTo(...pt(start+.21,depth-.46),...pt(start,depth-.78));
    s.closePath();
    return new THREE.ExtrudeGeometry(s,{depth:height*IN,bevelEnabled:false,curveSegments:12})
      .rotateX(Math.PI/2).translate(0,height*IN/2,0);
  }

  function aluminumLatch(A,P,mats,y,py,face,jamb,useMagna,grade,poolLayout = false) {
    const G = P || A, host = P ? P.leaf : A.root, {dir,free} = A;
    const receiver = P?.far || jamb?.box;
    if (!receiver) return;
    const edge = P ? P.free : dir > 0 ? receiver.min.x : receiver.max.x;
    const mountZ = face*Math.max(face*front(A.far,face),face*front(receiver,face));
    A.root.updateMatrix();
    P?.root.updateMatrix();
    const fromReceiver = new THREE.Vector3(edge,0,0);
    if (P) fromReceiver.applyMatrix4(P.root.matrix).applyMatrix4(A.root.matrix.clone().invert());
    const gap = (fromReceiver.x-free)*dir/IN;
    const frame = (x,cy,z,side=face) => new THREE.Matrix4().makeBasis(new THREE.Vector3(dir,0,0),
      new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,side)).setPosition(x,cy,z);
    const metal = mats.screw(A.vinylPanels ? 0x1d1f22 : 0xb3b8be), body = mats.alu(0x191b20);
    const trim = mats._mk('ddLatchTrim',() => new THREE.MeshStandardMaterial({color:0x212329,roughness:.27,metalness:.14}));
    const model = useMagna ? 'ML3TP' : 'LLMKABT', unit = {};
    const put = (g,group,matrix,geo,component,material=body) =>
      add(g,group,geo,material,matrix,model,unit,component);
    const pad = (g,group,material,x,inward,width,cy,height,stock) => {
      const to = x+inward*width*IN;
      backing(g,group,material,Math.min(x,to),Math.max(x,to),cy-height*IN/2,cy+height*IN/2,
        front(stock,face),mountZ,group===A.root ? jamb?.obstacles : g.latchPanels);
    };
    const lock = (attach,x,cy,z,d) => {
      const plate = new THREE.CylinderGeometry(d*IN/2,d*IN/2,.10*IN,32);
      plate.rotateX(Math.PI/2);
      plate.translate(x*IN,cy*IN,z*IN);
      attach(plate,'key cylinder',metal);
      attach(roundedBlock(x-.13,x+.13,cy-.038,cy+.038,z+.05,z+.06,.025),'key slot');
    };
    const jambMaterial = P?.leafMaterial || jamb?.material;

    if (useMagna) {
      const k = MAGNA, offset = py-y;
      // The maker marks 59 in from grade to the knob seat. A short gate
      // lowers that datum so its striker can still land on the actual stile.
      const fittedBase = Math.min(grade+(k.floorToHousing+k.knobHeight-k.height)*IN,
        A.far.max.y-2.62*IN,receiver.max.y-offset-5*IN);
      // A pool preview must never lower the pull to make undersized stock fit.
      if (poolLayout && (fittedBase-grade)/IN+k.height-k.knobHeight < 54) return null;
      const base = fittedBase;
      const K = frame(free,base,mountZ), R = frame(edge,base+offset,mountZ);
      const keeper = (geo,part,mat) => put(A,A.leaf,K,geo,part,mat);
      const post = (geo,part,mat) => put(G,host,R,geo,part,mat);
      const tall = k.height-k.knobHeight, head = tall-3.55, x = k.width/2;
      const upper = Math.min(k.upperMount,(receiver.max.y-base-offset)/IN-1.38);
      for(const cy of [k.lowerMount,upper]) {
        pad(G,host,jambMaterial,edge,dir,k.width,base+offset+cy*IN,2.75,receiver);
        post(roundedBlock(0,k.width,cy-1.375,cy+1.375,0,.16,.08),'post bracket');
      }
      post(roundedBlock(.14,k.width-.14,2.37,head+.08,.16,1.77,.08),'latch column');
      post(roundedBlock(0,k.width,0,2.55,.15,2.125,.15),'latch head');
      post(roundedBlock(0,k.width,head,tall,.13,k.depth,.19),'upper housing',trim);
      const knob = new THREE.CylinderGeometry(k.knobWidth*IN/2,.44*IN,k.knobHeight*IN,24);
      knob.translate(x*IN,(tall+k.knobHeight/2)*IN,(k.depth/2)*IN);
      post(knob,'top pull knob',trim);
      lock(post,x,head+1.13,k.depth,.63);
      post(roundedBlock(x-.16,x+.16,head+2.47,head+2.88,k.depth,k.depth+.025,.13),'lock indicator',metal);
      const strikeStart = -k.strikeWidth, strikeCenter = (2.62-.255)/2;
      pad(A,A.leaf,A.leafMaterial,free,-dir,k.strikeWidth,base+strikeCenter*IN,k.strikeHeight,A.far);
      keeper(roundedBlock(strikeStart,0,-.255,2.62,0,.15,.11),'striker plate');
      keeper(roundedBlock(0,.09,-.255,2.62,-k.edgeWrap,.15,.04),'striker return');
      keeper(roundedBlock(strikeStart,gap+k.width*.5,-.17,2.55,.15,k.strikeDepth-.14,.17),'magnet arm',trim);
      keeper(roundedBlock(gap+.24,gap+k.width*.65,.45,1.96,.32,1.94,.10),'magnet');
      return {releaseIn:(base-grade)/IN+tall, strikeY:base+strikeCenter*IN};
    }

    const k = LOKK, cy = clamp(y,A.far.min.y+k.height*IN/2,A.far.max.y-k.height*IN/2);
    const receiverY = py+cy-y, rearFace = front(A.far,-face);
    const K = frame(free,cy,mountZ), L = frame(edge,receiverY,mountZ), E = frame(free,cy,rearFace,-face);
    const main = (geo,part,mat) => put(A,A.leaf,K,geo,part,mat);
    const outside = (geo,part,mat) => put(A,A.leaf,E,geo,part,mat);
    const post = (geo,part,mat) => put(G,host,L,geo,part,mat);
    pad(A,A.leaf,A.leafMaterial,free,-dir,k.frameWidth,cy,k.height,A.far);
    pad(G,host,jambMaterial,edge,dir,k.jambWidth,receiverY,k.height,receiver);
    for(const attach of [main,outside]) {
      attach(roundedBlock(-k.frameWidth,0,-k.height/2,k.height/2,0,.15,.08),'gate mounting plate');
      attach(roundedBlock(-k.frameWidth,0,-k.height/2+.08,k.height/2-.08,.15,k.corner,.12),'gate housing');
    }
    main(roundedBlock(0,.09,-k.height/2,k.height/2,-k.corner,.16,.04),'gate corner return');
    post(roundedBlock(0,k.jambWidth,-k.height/2,k.height/2,0,k.corner,.16),'post keeper');
    post(roundedBlock(-.09,0,-k.height/2,k.height/2,-k.corner,.16,.04),'keeper corner return');
    post(roundedBlock(-gap*.72,.43,-.59,.59,.60,1.47,.10),'keeper magnet');
    main(roundedBlock(0,gap*.75,-.46,.46,.68,1.42,.12),'latch catch');
    const lever = (attach,start,end,depth) => {
      const h = k.gripHeight/2;
      attach(lokkLever(start,end,depth,k.gripHeight),'lever');
      attach(roundedBlock(start+.12,end-.10,-h+.10,h-.10,depth-.07,depth,.24),'black trim cover',trim);
      lock(attach,-k.cylinderInset,0,depth,k.cylinder);
    };
    lever(main,k.frontReach-k.length,k.frontReach,k.gripDepth);
    lever(outside,-k.frameWidth-k.gripReach,-.04,k.rearDepth);
    const through = face*(rearFace-mountZ)/IN;
    main(roundedBlock(-k.cylinderInset-.12,-k.cylinderInset+.12,-.12,.12,through-.18,.26,.025),
      'through-gate push rod',metal);
  }

  return {jamb, latch:aluminumLatch};
}

// A suggested part in the model is distinct from a choice made on the drawing.
export function poolGateLatch(style, spec, saved) {
  const legacy = spec.mode === 'alu' && /lifegard/i.test(style) &&
    (saved === 'trident' || isPoolGateStyle(style) && saved == null);
  const choice = legacy ? 'trident' : 'magnalatch';
  const {name, sku} = ALUMINUM_GATE_LATCHES[choice];
  return {choice, name, sku, label:name+' ('+sku+')', ready:saved === choice};
}
