import {isPoolGateStyle} from './aluminum-gate-hardware.mjs';

// Corrects known legacy dimensions at read time. Call before per-job/per-run
// overlays so explicit specifications keep priority.
const spaced = new Set(["PT/CEDAR spaced picket 4'", "3'/4' wood spaced picket",
  "6' spaced 4in/w pickets P/T", "6' spaced cedar 4in picket"]);
const ranch = new Map([["4' ranch rail 3 boards blk welded wire",3],
  ["4' ranch rail 4 boards blk welded wire",4]]);
const treatedSplitRail = new Map([
  ["3' P/T Split Rail", {post: 42, rails: [12, 36]}],
  ["4' P/T Split Rail", {post: 54, rails: [12, 30, 48]}],
]);
export function applyAuditedModelCorrection(name, profile, raw = null) {
  if (!profile) return profile;
  const out = {...profile};
  if (Array.isArray(out.rails)) out.rails = out.rails.slice();
  const n=String(name||'');
  if (!out.wood && (/^Rockport-Midrail - (Adobe|Tan|White) [78]ft$/.test(n) || /^Vinyl [78]' Rockport Tan$/.test(n))) {
    if (raw?.secFt == null || +raw.secFt === 8) out.secFt=6;
  }
  if (spaced.has(n) && out.wood) {
    // Replace audited nominal/stale dimensions; respect a later custom width.
    if (raw?.boardIn == null || [3.5,5.5].includes(+raw.boardIn)) out.boardIn=4;
    if (raw?.gapIn == null || [2,2.5,6.5].includes(+raw.gapIn)) out.gapIn=2;
    if (out.boardIn===4 && out.gapIn===2) out.fixedPicketGap=true;
  }
  if (out.wood && out.topper === 'lattice' && out.mode === 'shadowbox' &&
      (n === 'Pressure Treated Lattice Top shadowbox' || n === "6' Pt-lattice top shadowbox"))
    out.kingPlusLattice = true;
  if (n === 'Pressure Treated Lattice Top shadowbox' && +raw?.postHIn === 15.75 && +raw?.editH === 4) {
    delete out.postHIn;
    delete out.postHeightMode;
  }
  if (n === 'Shadowbox 6ft (PT/Cedar)' && (!raw?.railTIn || +raw.railTIn === 0.1)) {
    Object.assign(out, {railTIn: 1.5, railHIn: 3.5});
  }
  if (n === 'Board on Board 4ft (PT)') {
    out.boardIn = 5.5;
    out.noDig = false;
    out.exactBoardOnBoardWidth = true;
    if (out.woodSupport === 'driven-box') delete out.woodSupport;
  }
  if (n.toLowerCase() === 'cedar horizontal' && out.horiz) out.supportTopCourse = true;
  if (n === 'Standard Privacy 4ft (PT)' && +raw?.pkZIn === 0.625) delete out.pkZIn;
  if (n === "PT/CEDAR spaced picket 4'") {
    if (+raw?.pkZIn === 3.625) delete out.pkZIn;
    if (+raw?.railTIn === 0.5) out.railTIn = 1.5;
    if (+raw?.postHIn === 43.25) out.postHIn = 44;
  }
  if (n === 'Full Cedar Shadowbox 6ft' && +raw?.postHIn === 66 && Array.isArray(raw.rails) && raw.rails.includes(65)) {
    out.postHIn = 66.75;
  }
  if (n === 'Full Cedar Shadowbox Lattice Top 6ft' && +raw?.pkHIn === 61 &&
      Array.isArray(raw.rails) && raw.rails.length === 4 && raw.rails.includes(81.125) && raw.rails.includes(65)) {
    out.rails = raw.rails.filter(y => y !== 81.125);
    out.railsN = out.rails.length;
    delete out.pkHIn;
    if (+raw.pkZIn === 0.125) delete out.pkZIn;
    out.topBandIn = 12;
  }
  if (n === 'Lattice Top' && out.wood && out.topper === 'lattice' &&
      +raw?.latIn === 12 && raw.topBandIn == null) out.topBandIn = 12;
  const split = treatedSplitRail.get(n);
  if (split && out.wood && out.mode === 'split' && raw?.postIn === 5 &&
      (raw.postHIn == null || raw.postHIn === split.post) &&
      raw.rails?.length === split.rails.length && split.rails.every((y, i) => raw.rails[i] === y)) {
    // This saved catalog recipe predates the West Virginia 3 × 6 line posts,
    // 4 × 4 terminal posts and 16 in mortise spacing. Use the stock plan.
    delete out.postIn;
    delete out.postHIn;
    delete out.rails;
  }
  const count=ranch.get(n);
  const staleRanch=count===3 && +raw?.editH===6 && +raw?.postHIn===50.75 &&
    Array.isArray(raw?.rails) && raw.rails.length===3 && Math.abs(raw.rails[0]-7.625)<1e-8 && Math.abs(raw.rails[2]-37.44)<1e-8;
  if (count && (!raw || staleRanch)) {
    const face=5.5, top=48-face/2, bottom=(count===3?9.5:5)+face/2;
    Object.assign(out,{editH:4,postIn:3.5,postHIn:52,postHeightMode:'custom',
      boardIn:face,boardTIn:1.5,railWIn:face,railHIn:face,railTIn:1.5,
      railsN:count,railsAuto:false,rails:Array.from({length:count},(_,i)=>bottom+(top-bottom)*i/(count-1)),
      wire:'2x4',meshCol:'black'});
    // These belonged to the stale six-foot privacy recipe, not ranch infill.
    delete out.pkHIn;
  }
  if (/^Kingston-Concave Top - (Adobe|Tan|White) 6ft$/.test(n) && out.topper==='scallop') {
    out.topper='spindle';
    out.arch=null;
  }
  // The legacy alias explicitly identifies component colors; other two-tone
  // names lack component roles and remain owner decisions.
  if (/Rockport.*white post\/rail.*Adobe picket/i.test(n) && !out.wood && !raw) {
    out.cPost=out.cRail=16053487; out.cPanel=14272944;
  }
  // Widths embedded in legacy labels are panel widths, not a second height.
  if (!raw?.secFt && !out.wood && /^(?:Vinyl|Bedford|Cascade|Midland)/i.test(n)) {
    const width=n.match(/(?:\b|\s)(6|8)\s*(?:ft|')\s*(?:panels?\b|p\))/i);
    if (width) out.secFt=+width[1];
  }
  return out;
}

export function fixedSpacedPicketLayout(sp,inner,width,gap) {
  if (!sp?.fixedPicketGap || !sp.wood || sp.horiz || !['spaced','picket'].includes(sp.mode)) return null;
  if (![inner,width,gap].every(Number.isFinite) || inner<=0 || width<=0 || gap<0) return null;
  const w=Math.min(width,inner), pitch=w+gap, n=Math.max(1,Math.floor((inner+gap)/pitch));
  const used=n*w+(n-1)*gap;
  return {n,width:w,pitch,gap,start:(inner-used)/2};
}

export function auditedCatalogSummary(name, generated, resolved) {
  if (!resolved || (!spaced.has(name) && !ranch.has(name))) return generated;
  const out={...generated};
  for(const k of ['mode','wood','boardIn','gapIn','editH'])if(resolved[k]!=null)out[k]=resolved[k];
  if(ranch.has(name))out._note=(resolved.rails?.length||resolved.railsN)+'-rail, black 2 × 4 in welded wire';
  return out;
}

// The direction of each segment matters: two adjacent runs may have been drawn
// from their common corner. Walk each closed component in a consistent order.
export function enclosureSwings(runs) {
  const nodes = new Map(), paths = new Map();
  function node(p) {
    const key = Math.round(p.x*100)+','+Math.round(p.z*100);
    if (!nodes.has(key)) nodes.set(key,{...p,edges:[]});
    return nodes.get(key);
  }
  const edges = [];
  for (const run of runs) {
    const path = [];
    let end = 0;
    for (let i=1;i<run.pts.length;i++) {
      const a=node(run.pts[i-1]), b=node(run.pts[i]);
      if (a === b) continue;
      end += Math.hypot(a.x-b.x,a.z-b.z);
      const edge = {a,b,end};
      a.edges.push(edge); b.edges.push(edge); edges.push(edge); path.push(edge);
    }
    paths.set(run,path);
  }
  const visited = new Set();
  for (const start of edges) {
    if (visited.has(start)) continue;
    const loop = [];
    let from=start.a, edge=start, area=0;
    while (edge && !visited.has(edge)) {
      visited.add(edge);
      const to=edge.a===from ? edge.b : edge.a;
      loop.push([edge,edge.a===from]);
      area += from.x*to.z-to.x*from.z;
      if (to.edges.length!==2) { edge=null; break; }
      edge=to.edges.find(other=>other!==edge);
      from=to;
    }
    if (from!==start.a || edge!==start || loop.length<3 || Math.abs(area)<.001) continue;
    for (const [segment,forward] of loop) segment.outward=(area>0)===forward ? 'in' : 'out';
  }
  return runs.map(run => {
    const path=paths.get(run);
    return (run.gates || []).map(gate=>{
      const at=gate.at ?? (gate.t ?? .5)*(path.at(-1)?.end || 0);
      return path.find(edge=>edge.end>=at)?.outward || null;
    });
  });
}

export function gateModelSwing(run, opening, spec) {
  // A checked enclosure has already found the physical outward side for this
  // run. A named pool style without an enclosure uses its outward convention.
  if (run.poolLayout) return {direction:opening.swing === 'in' ? 'in' : 'out', locked:true};
  if (isPoolGateStyle(run.styleName) || isPoolGateStyle(run.sourceStyleName)) {
    return {direction:'out', locked:true};
  }
  return {direction:(opening.swing ?? spec.gSwing) === 'out' ? 'out' : 'in', locked:false};
}

// Pool settings are a job-wide preview. Derive a fresh profile on every build so
// switching the checker off restores the drawing, including any custom dimensions.
export function poolBarrierRun(run, options, swings = run.pts ? enclosureSwings([run])[0] : []) {
  const original = run.spec;
  const spec = {...original};
  const chain = spec.mode === 'chain', rail = ['ranch','split'].includes(spec.mode);
  const vinyl = !chain && !spec.wood && spec.mode !== 'alu';
  const h = Math.max(4, run.h);
  const bottomKey = chain ? 'clBotIn' : 'pkBotIn';
  const bottom = Number(spec[bottomKey] ?? (spec.wood && spec.noDig ? 2.5 : 2));
  if (bottom > 2) spec[bottomKey] = 2;
  const shortBody = spec.pkHIn > 0 && spec.pkHIn < 48;
  if (shortBody) spec.pkHIn = 48;
  if (spec.postHIn > 0 && spec.postHIn < 48) spec.postHIn = 48;
  if (spec.gRiseIn < 0) spec.gRiseIn = 0;
  // A scallop/concave cut can leave the middle below the nominal top.
  const drop = Math.max(spec.arch==='cc' || spec.arch==='cv' ? (spec.archIn ?? 5) : 0,
    spec.topper==='scallop' ? (spec.scalIn ?? 6) : 0);
  const lowCrown = drop > 0 && (spec.pkHIn || h*12)-drop < 48;
  if (lowCrown) spec.pkHIn = 48+drop;
  let heightChanged = h !== run.h || shortBody || lowCrown || chain && spec.clMeshFt > 0 && spec.clMeshFt < 4;
  const closePickets = +spec.gapIn >= 4 || +spec.gGapIn >= 4 || +spec.topGapIn >= 4;
  for (const key of ['gapIn','gGapIn','topGapIn']) if (+spec[key] >= 4) spec[key] = 3.75;
  if (spec.kickIn > 2) spec.kickIn = 2;
  const meshChanged = chain && (spec.clMeshIn || 2) > 1.75;
  if (chain) {
    spec.clMeshIn = Math.min(spec.clMeshIn || 2, 1.75);
    spec.clMeshFt = Math.max(spec.clMeshFt || h, 4);
  }
  let railChanged = false;
  if (rail && vinyl) {
    // Midland uses 5½-inch rails in both its field panels and its leaves.
    const face = 5.5, first = 2 + face/2, last = h * 12 - face/2;
    const existing = spec.rails?.slice().sort((a,b)=>a-b);
    if (!existing?.length || existing[0]-face/2 > 2 || existing.at(-1)+face/2 < 48 ||
        existing.some((y,i)=>i && y-existing[i-1]-face >= 4)) {
      const intervals = Math.ceil((last-first)/(face+3.75));
      spec.rails = Array.from({length:intervals+1}, (_,i)=>first+(last-first)*i/intervals);
      spec.railsN = spec.rails.length;
      railChanged = true;
    }
  } else if (rail) {
    const meshFits = ['2x3','2x4'].includes(spec.wire) && spec.srMesh!=='none';
    railChanged = !meshFits || !spec.gMesh || (spec.wireRollIn || 0) < 48;
    if (!meshFits) Object.assign(spec,{wire:'2x3', srMesh:'welded', srMeshIn:'2x2'});
    spec.gMesh = true;
    spec.wireRollIn = Math.max(h*12, spec.wireRollIn || 0);
    // The wire ends at the upper rail. Raising just the posts leaves the top open.
    const top = h*12, rails=spec.rails?.slice().sort((a,b)=>a-b);
    if (spec.mode==='split') {
      const count=Math.max(2,Math.min(4,spec.railsN || 3));
      if (!rails?.length || rails.at(-1)<top) {
        spec.rails=Array.from({length:count},(_,i)=>12+(top-12)*i/(count-1));
        spec.postHIn=Math.max(spec.postHIn || 0,top+6);
        heightChanged=true;
      }
    } else if (rails?.length && rails.at(-1)+(spec.railWIn || 5.5)/2<48) {
      rails[rails.length-1]=top-(spec.railWIn || 5.5)/2;
      spec.rails=rails; spec.editH=h; heightChanged=true;
    }
  }
  if (vinyl) spec.gHinges = 2;
  spec.gDrop = true;
  const bottomChanged = bottom > 2 || original.kickIn > 2 || railChanged;
  const gapsChanged = closePickets || railChanged;
  const gates = (run.gates || []).map((gate,i) => {
    const side = swings[i];
    const outward = (side || 'out') === 'out';
    return {...gate, swing:outward !== (options.flipped === true) ? 'out' : 'in'};
  });
  return {...run, h, spec, gates, ...(vinyl ? {hingesPerLeaf:2} : {}),
    poolLayout:{sourceHeight:run.h,heightChanged,bottomChanged,gapsChanged,meshChanged,chain,rail,swings,originalGates:run.gates || [],
      quoteMismatch:heightChanged || bottomChanged || gapsChanged || meshChanged}};
}
