import {applyAuditedModelCorrection,fixedSpacedPicketLayout,poolBarrierRun,gateModelSwing} from './audited-model-corrections.mjs';
import {createWoodGateHardware, hingeStations, usesVinylGateHardware, usesWoodGateHardware, VINYL_HINGES_PER_LEAF, vinylSingleGateIssue} from './wood-gate-hardware.mjs';
import {specifiedHingeCount, woodHingesPerLeaf} from './wood-hinge-count.mjs';
import {resolveRanchModelSpec,ranchModelGeometry,ranchWireSandwich} from './ranch-model-contract.mjs';
import {createAluminumGateHardware, aluminumGateLatch, poolGateLatch} from './aluminum-gate-hardware.mjs';
// Generated from the executive viewer by scripts/sync-models.cjs.
import {enhanceMaterials,autoBoolean,slipPicketStack,addSlipGatePickets,slipfenceModelSpec,ALUMINUM_SECTION_FT,aluminumGatePostIn,aluminumPostStations,isTreatedShadowbox,treatedShadowboxMeshBoards,withStyleFinishes} from './studio-rendering.mjs';
export function createFenceEngine(THREE,overrides={}) {const window={};
(function(root){'use strict';
  function placement(hole,segs,holes){
    const tol=.02;
    if(!Number.isFinite(hole.a)||!Number.isFinite(hole.b)||!Number.isFinite(hole.ft)||hole.ft<=0||hole.b-hole.a<hole.ft-tol)return{code:'opening-clipped',message:'The requested gate extends beyond this fence run. Move it within the run or review its width. The gate is not shown.'};
    if((holes||[]).some(other=>other!==hole&&hole.a<other.b-tol&&hole.b>other.a+tol))return{code:'openings-overlap',message:'These gate openings overlap. Separate the openings before reviewing the gates. The affected gates are not shown.'};
    const covered=(segs||[]).filter(s=>s.s0+s.L>hole.a+1e-7&&s.s0<hole.b-1e-7);
    if(!covered.length)return{code:'opening-unresolved',message:'The gate opening could not be located on this run. Review its position. The gate is not shown.'};
    const angle=covered[0].ry,ux=Math.cos(angle),uz=-Math.sin(angle);
    const at=(s,t)=>({x:s.a.x+(s.b.x-s.a.x)*t,z:s.a.z+(s.b.z-s.a.z)*t});
    const first=covered[0],p0=at(first,Math.max(0,(hole.a-first.s0)/first.L));
    for(const s of covered){
      if(Math.cos(s.ry-angle)<0)return{code:'opening-crosses-corner',message:'This gate crosses a corner. Move the full opening onto one straight section. The gate is not shown.'};
      for(const t of [Math.max(0,(hole.a-s.s0)/s.L),Math.min(1,(hole.b-s.s0)/s.L)]){const p=at(s,t),dx=p.x-p0.x,dz=p.z-p0.z;if(Math.abs(dx*uz-dz*ux)>tol)return{code:'opening-crosses-corner',message:'This gate crosses a corner. Move the full opening onto one straight section. The gate is not shown.'};}
    }
    return null;
  }
  function grade(hole,segs){
    const heights=[];
    for(const s of segs||[]){if(s.s0+s.L<=hole.a||s.s0>=hole.b)continue;for(const station of [Math.max(hole.a,s.s0),Math.min(hole.b,s.s0+s.L)]){const t=(station-s.s0)/s.L;heights.push((s.a.y||0)+((s.b.y||0)-(s.a.y||0))*t);}}
    if(heights.length&&Math.max(...heights)-Math.min(...heights)>.02)return{code:'grade-needs-review',message:'Ground level changes across this opening. The gate is shown level; verify its ground clearance and swing on site.'};
    return null;
  }
  function add(B,run,gate,issue){
    const rows=B.group.userData.gateIssues||(B.group.userData.gateIssues=[]),value={run:run.i??0,gate,code:issue.code,message:issue.message};
    if(!rows.some(row=>row.run===value.run&&row.gate===value.gate&&row.code===value.code))rows.push(value);
  }
  function show(host,issues){
    const doc=root.document;if(!host||!doc)return;
    let notice=host.querySelector?.(':scope > [data-gfs-gate-review]');
    if(!issues?.length){notice?.remove();return;}
    if(!notice){notice=doc.createElement('div');notice.dataset.gfsGateReview='';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
      const fixed=host===doc.body;if(!fixed&&root.getComputedStyle?.(host)?.position==='static')host.style.position='relative';
      notice.style.cssText='position:'+(fixed?'fixed':'absolute')+';left:12px;right:12px;bottom:'+(fixed?'var(--gfs-viewer-sheet-clearance,12px)':'12px')+';z-index:45;max-height:28%;overflow:auto;padding:12px 14px;border:1px solid #d4a24b;border-radius:12px;background:rgba(255,248,229,.98);color:#593b0b;font:600 14px/1.45 system-ui;box-shadow:0 6px 24px #142b4020;';host.appendChild(notice);
    }
    notice.replaceChildren();const title=doc.createElement('strong');title.textContent='Gate placement needs review';notice.appendChild(title);
    for(const issue of issues){const row=doc.createElement('p');row.style.cssText='margin:6px 0 0;font-weight:400';row.textContent='Run '+(issue.run+1)+', gate '+(issue.gate+1)+': '+issue.message;notice.appendChild(row);}
  }
  root.GFSGateReview={placement,grade,add,show};
})(window);

const SETTINGS={styleSpecs:overrides};window._bpxPAL={white:16053487,tan:14207395,mocha:6178355,gray:12172996,dgray:6251366,aspen:12100746,adobe:14272944,cedar:11893055,cedartone:12618314,pt:13217910,black:1777188,galv:10134701,chai:9407104,sand:14471093,ashgray:11120048,lightgray:12567494,khaki:13219738,greenteak:8223326,honeymaple:13213802,earlgrey:9080207,chestnut:8015667};window._bpxHOMEWOOD=/mocha walnut|aspen latte|green teak|chai gray|chai grey|honey maple|earl grey|earl gray|chestnut|homewood|wood ?grain/;/*gfsV3273DugPrivacy*/function gfsV3273DugPrivacy(spec) {
  return spec.wood && !spec.noDig && spec.woodSupport !== 'driven-box' && !spec.horiz &&
    (spec.mode === 'bob' || (spec.mode === 'shadowbox' && spec.topper === 'lattice') ||
      (spec.mode === 'solid' && !(Number(spec.gapIn) < -0.02)));
}
function gfsV3273LatticeRailInset(spec) {
  // Existing edited lattice arches keep their established body rail.
  if (!gfsV3273DugPrivacy(spec) || ['cc', 'cv'].includes(spec.arch)) return 5;
  const height = Number(spec.railHIn) || 1.5;
  const depth = Number(spec.railTIn) || 3.5;
  return 6 + (spec.railFlat ? height : Math.max(height, depth)) / 2;
}
window._specParse=name=>{function _bpxBase(name2){const n=String(name2||"").toLowerCase();const sp={mode:"solid",h:null,gapIn:0,boardIn:6,railsN:3,railsAuto:true,topper:null,cPanel:window._bpxPAL.white,cPost:window._bpxPAL.white,cAccent:15722970,wood:false};const hm=n.match(/(\d+(?:\.\d+)?)\s*(?:ft\b|'|’)/);if(hm)sp.h=parseFloat(hm[1]);if(/mocha|walnut/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.mocha;else if(/chai gr[ae]y|\bchai\b/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.chai;else if(/dark gr[ae]y/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.dgray;else if(/aspen|latte/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.aspen;else if(/green teak|\bteak\b/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.greenteak;else if(/honey maple|\bmaple\b/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.honeymaple;else if(/earl gr[ae]y/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.earlgrey;else if(/chestnut/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.chestnut;else if(/ash gr[ae]y/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.ashgray;else if(/light gr[ae]y/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.lightgray;else if(/\bsand\b/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.sand;else if(/khaki/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.khaki;else if(/adobe/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.adobe;if(window._bpxHOMEWOOD.test(n)&&!/cedar|treated|\bwood\b/.test(n))sp.woodgrain=true;else if(/white post\/rail tan picket|white post.*tan/.test(n)){sp.cPost=window._bpxPAL.white;sp.cRail=window._bpxPAL.white;sp.cPanel=window._bpxPAL.tan}else if(/\btan\b/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.tan;else if(/white/.test(n))sp.cPanel=sp.cPost=window._bpxPAL.white;if(/cedar[\s-]?tone/.test(n)){sp.cPanel=sp.cPost=window._bpxPAL.cedartone;sp.wood=true}else if(/cedar/.test(n)){sp.cPanel=sp.cPost=window._bpxPAL.cedar;sp.wood=true}else if(/p\/?t\b|pressure treated|\(pt/.test(n)){sp.cPanel=sp.cPost=window._bpxPAL.pt;sp.wood=true}else if(/\bwood\b|dog ear|stockade/.test(n)&&!/vinyl/.test(n)){sp.cPanel=sp.cPost=window._bpxPAL.pt;sp.wood=true}sp.cAccent=sp.wood?8213552:sp.cPanel===window._bpxPAL.white?15328212:sp.cPanel;if(/no[\s-]?dig/.test(n))sp.noDig=true;if(/chain/.test(n)){sp.mode="chain";sp.meshCol=/blk|black/.test(n)?"black":/green/.test(n)?"green":"";sp.cPost=sp.meshCol==="black"?window._bpxPAL.black:sp.meshCol==="green"?2906680:window._bpxPAL.galv;return sp}if(/alum|lifegard|ua[sfl]|ornamental|wrought|iron/.test(n)){sp.mode="alu";const rm=n.match(/(\d)\s*-\s*rail/);sp.railsN=rm?parseInt(rm[1],10):3;if(rm)sp.railsAuto=false;sp.gapIn=/1-5\/8|-?201\b|-?101\b|tight/.test(n)?1.625:3.8125;sp.spear=/spear|press[\s-]?point|finial|uas|ual/.test(n)&&!/flat/.test(n);if(/flat top w?\/?\s*spear|250/.test(n))sp.spear=true;sp.stagger=/stagger/.test(n);sp.arch=/concave/.test(n)?"cc":/convex/.test(n)?"cv":null;if(/\b1\s*(?:in|")\s*picket|industrial/.test(n))sp.pkIn=1;else if(/3\/4|commercial|heavy/.test(n))sp.pkIn=.75;/*gfsV3142ChainAlu*/if(/lifegard/.test(n)){sp.pkIn=.75;sp.railHIn=1.75;sp.gapIn=3.75}if(/press[\s-]?point/.test(n))sp.aluTop="press";else if(/double[\s-]?(?:top|rail)|majestic/.test(n))sp.aluTop="double";else if(sp.spear)sp.aluTop="spear";/*gfsV3153Owner*/if(/lifegard/.test(n))sp.postIn=2.5;if(/\bball\b/.test(n)&&!/ball cap/.test(n))sp.finial="ball";if(/\brings?\b|circles?/.test(n))sp.rings=true;if(/puppy/.test(n))sp.pkPuppy=true;if(/ball cap/.test(n))sp.cap="ball";const _aluCol=/bronze/.test(n)?3812902:/sandstone|khaki|\btan\b/.test(n)?13153679:/white/.test(n)?window._bpxPAL.white:/\bgreen\b|hunter/.test(n)?2047274:window._bpxPAL.black;sp.cPost=sp.cPanel=_aluCol;sp.cAccent=_aluCol;return sp}if(/slip fence/.test(n)){sp.mode="solid";sp.wood=true;sp.boardIn=5.5;sp.pkOverPost="between";if(sp.cPanel===window._bpxPAL.white){sp.cPanel=sp.cPost=/cedar/.test(n)?window._bpxPAL.cedar:window._bpxPAL.pt;sp.cAccent=8213552}sp.horiz=true;sp.boardTIn=1;sp.postIn=3;sp.gapIn=0;sp.cap="flat";sp.cPost=sp.cAccent=window._bpxPAL.black;return sp}if(/split rail/.test(n)){sp.mode="split";if(!/vinyl|white|\btan\b/.test(n)){sp.wood=true;sp.railKind=sp.railKind||(/cedar/.test(n)?"round":"sawn");if(sp.cPanel===window._bpxPAL.white||sp.cPanel===window._bpxPAL.cedar||sp.cPanel===window._bpxPAL.pt){sp.cPanel=sp.cPost=/cedar/.test(n)?15778958:10119749;sp.cAccent=8213552}}const _srm=n.match(/(\d)\s*-?\s*(?:board|rail)/);sp.railsN=_srm?parseInt(_srm[1],10):sp.h>=4?3:2;if(/black[ -]?(?:coated |vinyl |vc )?(?:welded )?wire|vinyl[ -]coated|black mesh/.test(n))sp.meshCol="black";else if(/green[ -]?(?:coated )?(?:welded )?wire/.test(n))sp.meshCol="green";if(/no wire|without wire|\bbare\b/.test(n))sp.wire="none";return sp}if(/ranch/.test(n)){sp.mode="ranch";const rm=n.match(/(\d)\s*-?\s*(?:board|rail)/);sp.railsN=rm?parseInt(rm[1],10):3;if(!/midland|vinyl|white|\btan\b|adobe/.test(n)&&sp.cPanel===window._bpxPAL.white){sp.wood=true;sp.cPanel=sp.cPost=/cedar/.test(n)?window._bpxPAL.cedar:window._bpxPAL.pt;sp.cAccent=8213552}return sp}if(/wellington/.test(n)){sp.mode="spaced";sp.boardIn=6;sp.gapIn=.5;sp.railHIn=6;sp.railTIn=2;sp.railsN=2;sp.railsAuto=false;sp.topBandIn=12.5;if(/hartford.*top/.test(n)){sp.topPicketIn=1.5;sp.topPicketTIn=1.5;sp.topGapIn=3;}if(/windsor.*top/.test(n)){sp.topPicketIn=3;sp.topPicketTIn=.875;sp.topGapIn=2;}}if(/whitney/.test(n)){sp.mode="spaced";sp.boardIn=3;sp.gapIn=1;sp.railHIn=3.5;sp.railTIn=2}if(/montgomery/.test(n)){sp.mode="spaced";sp.boardIn=6;sp.altBoardIn=1.5;sp.gapIn=1;sp.railHIn=3.5;sp.railTIn=2}if(/windsor picket|cascade/.test(n)){sp.mode="picket";sp.boardIn=3;sp.gapIn=2;sp.railHIn=3.5;sp.railTIn=2;sp.pkThrough=true}if(/rockport/.test(n)){sp.railHIn=5.5;sp.railTIn=1.75}{const rr=n.match(/(\d)\s*-?\s*rails?\b/);if(rr&&!/ranch|split/.test(n)){sp.railsN=parseInt(rr[1],10);sp.railsAuto=false}}if(/french|gothic/.test(n))sp.tip="gothic";else if(/dog ?ear/.test(n))sp.tip="dog";if(/horizontal/.test(n))sp.horiz=true;if(sp.mode==="chain"){if(/blk|black/.test(n))sp.meshCol="black";else if(/green/.test(n))sp.meshCol="green"}if(/lattice top|lattice$/.test(n)){sp.topper="lattice";if(/^\s*lattice top\s*$/.test(n)){sp.wood=true;sp.cPanel=sp.cPost=window._bpxPAL.pt;sp.cAccent=8213552}}else if(/concave/.test(n))sp.topper="scallop";else if(/(hartford|windsor|victorian|traditional|bedford) top/.test(n))sp.topper="spindle";if(/scallop/.test(n))sp.topper=sp.topper||"scallop";if(/white post/.test(n)&&/\btan\b/.test(n)){sp.cPost=window._bpxPAL.white;sp.cPanel=window._bpxPAL.tan}if(sp.wood&&/cap and trim|capped/.test(n))sp.topper=sp.topper||"cap";if(/shadowbox/.test(n)){sp.mode="shadowbox";sp.gapIn=3.5;sp.boardIn=sp.wood?5.5:6;if(!sp.wood){sp.railHIn=6;sp.railTIn=2}return sp}if(/board on board|\bbob\b/.test(n)){sp.mode="bob";sp.gapIn=-1.5;sp.boardIn=sp.wood?5.5:6;return sp}if(/semi.?privacy|semi privacy/.test(n)){sp.mode="spaced";if(/4\s*in\s*\/\s*6\s*in|4in.?\/.?6in/.test(n)){sp.boardIn=5.5;sp.altBoardIn=3.5;sp.gapIn=1.5}else{sp.boardIn=5.5;sp.gapIn=1.5}if(/2 rail/.test(n)){sp.railsN=2;sp.railsAuto=false}return sp}if(/spaced\s+\d?\s*in|\d\s*in\/?w?\s*pickets?|spaced (?:cedar|p\/?t)?\s*\d\s*in picket/.test(n)){sp.mode="picket";sp.boardIn=3.5;sp.gapIn=2;sp.railHIn=1.5;return sp}if(/spaced picket|tight spaced|picket spaced/.test(n)){sp.mode="spaced";sp.gapIn=/tight/.test(n)?1:2.5;sp.boardIn=3.5;return sp}const _topOnly=/(hartford|windsor|bedford|traditional|victorian|concave)\s*top/.test(n);if(/wellington|whitney|montgomery/.test(n))return sp;if(/hartford|windsor|cascade|bedford|dover|picket/.test(n)&&!/privacy|kingston|rockport/.test(n)&&!_topOnly){sp.mode="picket";sp.railHIn=sp.railHIn||3.5;sp.railTIn=sp.railTIn||2;if(/hartford/.test(n)){sp.boardIn=1.5;sp.gapIn=3;sp.boardTIn=1.5;sp.tip="flat"}else if(/bedford|dover/.test(n)){sp.boardIn=1.5;sp.gapIn=2;sp.boardTIn=1.5;sp.tip="flat"}else if(/windsor|cascade/.test(n)){sp.boardIn=3;sp.gapIn=2}else{sp.boardIn=sp.boardIn||3;sp.gapIn=sp.gapIn||2}if(/concave|cascade victorian|victorian/.test(n))sp.topper=sp.topper||"scallop";return sp}if(/t&g|tounge|tongue/.test(n)){sp.mode="solid";sp.boardIn=sp.wood?5.5:6;/*gfsV3152Wood*/if(sp.wood){sp.boardIn=5.125;sp.boardTIn=.656;sp.gapIn=-.25;sp.tip="flat"}return sp}sp.boardIn=sp.wood?5.5:6;if(/cap and trim|capped/.test(n))sp.topper=sp.topper||"cap";return sp}const _base=_bpxBase(name);
  // Rafab CAD / 2025 brochure defaults. Explicit saved profiles below retain priority.
  const productName=String(name||'').toLowerCase();
  if(!_base.wood&&/^(?:hw\s+)?bedford concave\b/.test(productName))_base.picketRailShape="straight";/*gfsV3151Vinyl*/if(!_base.wood){if(/^bedford concave\b/.test(productName)){_base.cadPk8=[24,1.5,2];_base.scalIn=7}else if(/^cascade victorian\b/.test(productName)){_base.cadPk8=[18,3,2];_base.scalIn=5.25}else if(/^whitney\b/.test(productName))_base.cadPk8=[22,3,1];else if(/^montgomery\b/.test(productName))_base.cadPk8=[9,6,1,10,1.5];else if(/^hartford\b/.test(productName))_base.cadPk8=[20,1.5,3];else if(/^windsor\b/.test(productName))_base.cadPk8=[18,3,2]}
  if(!_base.wood){
    if(/^(?:hw\s+)?(?:bedford|hartford|cascade|windsor|whitney|montgomery)\b/.test(productName))_base.midrailHeightFt=5;
    if(/^(?:hw\s+)?(?:bedford|hartford)\b/.test(productName)&&/\bhw\b|mocha\s+walnut|green\s+teak/.test(productName))_base.boardIn=_base.boardTIn=1.375;
    if(/^rockport.*midrail/.test(productName)&&_base.h>=7)_base.secFt=6;
  }
Object.assign(_base,window._bpxCadDefaults(name,_base));
if(!_base.wood&&/^treated board on board$/i.test(String(name||"").trim())){
  _base.wood=true;
  _base.boardIn=5.5;
  _base.cPanel=_base.cPost=window._bpxPAL.pt;
}
if(gfsV3273DugPrivacy(_base)){
  _base.boardTIn=.75;
  _base.tip="dog";
}

// Rafab rockportlattice.pdf, p. 1 lists 1.5 × 5.5 in pocket rails.
if (_base.cadFamily === "Rockport Lattice") _base.railTIn = 1.5;
if (name === "Rockport-Midrail - Tan 7ft") {
  _base._gfsRafabFamily = "Rockport";
}
const ov=typeof SETTINGS!=="undefined"&&SETTINGS.styleSpecs&&SETTINGS.styleSpecs[name]||null;const _out=ov?Object.assign({},_base,ov,ov.railsN!=null&&ov.railsAuto==null?{railsAuto:false}:{}):_base;try{if(_out.railsAuto!==false&&!_out.wood&&/^(solid|spaced|picket|bob|shadowbox)$/.test(_out.mode||"")&&_out.h>0)_out.railsN=window._bpxRailsIn(_out,_out.h).length}catch(_){}const family=vinylPicketFamily(productName);if(family){_out.v3270VinylPicketFamily=family;if(ov?.tip)_out.v3270VinylPicketTip=ov.tip}return applyAuditedModelCorrection(name,resolveRanchModelSpec(_out,name,ov),ov)};window._bpxAboveGrade=(v,Hh)=>{var n=parseFloat(v);if(!(n>0))return n;var plausible=(parseFloat(Hh)||6)*12+18;return n>plausible?Math.max(12,n-30):n};window._bpxWoodPostTopIn=(sp,Hh)=>{try{if(!sp||!sp.wood||/^(split|ranch|chain|alu)$/.test(sp.mode||""))return null;if(sp.topper&&sp.topper!=="none"&&sp.topper!=="scallop")return null;const r=window._bpxRailsIn(sp,Hh);if(!r||!r.length)return null;const rh=+sp.railHIn>0?+sp.railHIn:1.5,rt=+sp.railTIn>0?+sp.railTIn:3.5;const railVert=sp.railFlat?rh:Math.max(rh,rt);return Math.round((Math.max.apply(null,r)+railVert/2)*4)/4}catch(_){return null}};window._bpxIsVinyl=sp=>!!sp&&!sp.wood&&sp.mode!=="alu"&&sp.mode!=="chain";
// Wellington CAD specifies a main-picket gap, not a pitch stretched to fill each cut bay.
// Keep that editable gap and board width; the centered side remainder is illustrative, not a CAD dimension.
window._bpxWellingtonPicketLayout=(sp,inner,width,gap)=>{const fixed=fixedSpacedPicketLayout(sp,inner,width,gap);if(fixed)return fixed;
 if(!sp||sp.wood||sp.mode!=="spaced"||sp.pkOverPost==="over"||+sp.altBoardIn>0||!/^Wellington(?:\s|$)/.test(String(sp.cadFamily||"")))return null;
 if(!Number.isFinite(inner)||!Number.isFinite(width)||!Number.isFinite(gap)||inner<=0||width<=0||gap<0)return null;
 const w=Math.min(width,inner),pitch=w+gap,n=Math.max(1,Math.floor((inner+gap+1e-7)/pitch));
 if(n>10000)return null;
 const used=n*w+(n-1)*gap;return{width:w,gap,pitch,n,start:Math.max(0,(inner-used)/2),used};
};
window._bpxUsesPostHeightMode=sp=>!!sp&&!!(window._bpxIsVinyl(sp)||(sp.wood&&!/^(split|ranch|chain|alu)$/.test(sp.mode||"")));
// Straight shape is documented for Bedford Concave; this mounting height is an
// illustrative contact policy, not an undimensioned CAD post/rail measurement.
window._bpxStraightPicketRailCenter=(sp,H,rh)=>{const pocket=Math.min(2.5,rh*.6),headroom=1+rh-pocket;const drop=Math.max(sp.arch==="cc"||sp.arch==="cv"?(sp.archIn!=null?Math.max(0,+sp.archIn):5):0,sp.topper==="scallop"?(sp.scalIn!=null?Math.max(0,+sp.scalIn):6):0);return window._bpxVinylBodyTopIn(sp,H)-headroom-drop-.25-rh/2;};
window._bpxVinylRailTopIn=(sp,Hh,bayFt)=>{
 const rh=+sp.railHIn||7,Hin=Hh*12;
 if(sp.mode==="ranch"){const n=sp.railsN||3,r=sp.rails&&sp.rails.length?sp.rails:Array.from({length:n},(_,i)=>(.18+(.78-.18)*i/Math.max(1,n-1))*Hin);return Math.max(...r)+2.75/*gfsV3151VinylRanch*/;}
 if(sp.mode==="split"){const n=Math.max(2,Math.min(4,Math.round(+sp.railsN||3))),r=sp.rails&&sp.rails.length?sp.rails.slice(0,n):[Math.max(12+6*(n-1),(+sp.postHIn||12*(n+1)+6)-6)];return Math.max(...r)+(+sp.railHIn||3.75)/2;}
 const band=sp.topper&&!["cap","none","scallop"].includes(sp.topper)?(sp.topBandIn||12):0;
 const body=window._bpxVinylBodyTopIn(sp,Hh),ceil=sp.pkThrough?body-8:body-1-rh/2;
 const rs=window._bpxRailsIn(sp,Hh).map(v=>Math.min(v,ceil)).sort((a,b)=>b-a);
 let top=Math.max(...rs)+rh/2;
 const width=(bayFt||+sp.secFt||8)*12;
 if(sp.horiz){const bw=+sp.boardIn||6,want=+sp.gapIn||0,inner=Math.max(6,width-(sp.pkOverPost==="over"?0:(+sp.postIn||5)+.12));let gap=0,n;if(sp.mode==="bob"){n=Math.max(2,Math.round(inner/Math.max(bw*.45,bw+want)));gap=inner/n-bw;}else if(want>.02&&+sp.altBoardIn>0){const aw=+sp.altBoardIn;let k=Math.max(1,Math.round(inner/(bw+aw+2*want)));while(k>1&&inner/k<bw+aw+.5)k--;gap=(inner/k-bw-aw)/2;}else if(want>.02){n=Math.max(2,Math.round(inner/(bw+want)));while(n>2&&inner/n<bw)n--;gap=inner/n-bw;}else{n=Math.max(1,Math.floor(inner/bw+1e-6));const rem=inner-n*bw;if(rem<1.5&&rem>.01)gap=rem/n;}gap=Math.max(0,gap);const base=Math.max(1,+sp.kickIn||0),count=Math.max(1,Math.floor((body-2-base)/(bw+gap)));return base+(count-1)*(bw+gap)+bw;}
 if(!sp.pkThrough&&sp.picketRailShape!=="straight"&&(sp.topper==="scallop"||sp.arch)){const drop=u=>{const q=u*2-1;let d=sp.arch==="cc"?(sp.archIn!=null?sp.archIn:5)*(1-q*q):sp.arch==="cv"?(sp.archIn!=null?sp.archIn:5)*q*q:0;if(sp.topper==="scallop")d=Math.max(d,(sp.scalIn!=null?sp.scalIn:6)*(1-q*q));return Math.max(0,d);};let curved=-Infinity;for(let i=0;i<14;i++){const a=rs[0]-drop(i/14),b=rs[0]-drop((i+1)/14),dx=width/14,dy=b-a;curved=Math.max(curved,(a+b)/2+Math.abs(dy)*.51+rh*dx/Math.hypot(dx,dy)/2);}top=Math.max(curved,...rs.slice(1).map(v=>v+rh/2));}
 const topper=window._bpxVinylTopper(sp,Hh);if(topper)top=Math.max(top,topper.railTop);
 if(sp.topper==="cap")top=Math.max(top,body+(sp.capTIn!=null?+sp.capTIn:1.5));
 return top;
};
window._bpxCadFamilies={"Bedford Concave":{"heights":{"3":34,"4":46,"5":58,"6":70,"3.5":40},"clearance":null,"projection":null,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/bedfordconcave.pdf"},"Cascade Victorian":{"heights":{"3":34,"4":46,"5":58,"6":70,"3.5":40},"clearance":null,"projection":null,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/cascadevictorian.pdf"},"Dover":{"heights":{"4":46,"5":58,"6":70},"clearance":null,"projection":null,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/dover.pdf"},"Hartford":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/hartford.pdf"},"Kingston":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":7,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingston.pdf"},"Kingston Bedford":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":4,"railH":3.5,"railT":2,"topper":{"picketWidthIn":1.5,"picketDepthIn":1.5,"gapIn":2,"picketCutLengthIn":14.5,"exposedPicketAboveUpperRailIn":4,"clearOpeningBelowUpperRailIn":6,"infillShape":"level rectangular or square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstonbedford.pdf"},"Kingston Concave":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":8.5,"railH":3.5,"railT":2,"topper":{"picketWidthIn":1.5,"picketDepthIn":1.5,"gapIn":2,"tallestPicketCutLengthIn":19,"shortestPicketCutLengthIn":12,"exposedTallestPicketAboveUpperRailIn":8.5,"clearOpeningBelowUpperRailIn":6,"infillShape":"concave rectangular pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstonconcave.pdf"},"Kingston Dover":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":8.5,"railH":3.5,"railT":2,"topper":{"picketWidthIn":1.5,"picketDepthIn":1.5,"gapIn":2,"tallestPicketCutLengthIn":19,"shortestPicketCutLengthIn":13,"exposedTallestPicketAboveUpperRailIn":8.5,"clearOpeningBelowUpperRailIn":6,"infillShape":"stepped concave square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstondover.pdf"},"Kingston Hartford":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"picketWidthIn":1.5,"picketDepthIn":1.5,"gapIn":3,"picketCutLengthIn":14.25,"clearOpeningIn":10,"infillShape":"level rectangular or square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstonhartford.pdf"},"Kingston Lattice":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"latticeCutHeightIn":14,"clearOpeningIn":10,"infillShape":"diagonal lattice","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstonlattice.pdf"},"Kingston Traditional":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":4,"railH":3.5,"railT":2,"topper":{"picketWidthIn":3,"picketDepthIn":0.875,"gapIn":2,"picketCutLengthIn":14.5,"exposedPicketAboveUpperRailIn":4,"clearOpeningBelowUpperRailIn":6,"infillShape":"level rectangular or square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstontraditional.pdf"},"Kingston Victorian":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":8.5,"railH":3.5,"railT":2,"topper":{"picketWidthIn":3,"picketDepthIn":0.875,"gapIn":2,"tallestPicketCutLengthIn":19,"shortestPicketCutLengthIn":13.25,"exposedTallestPicketAboveUpperRailIn":8.5,"clearOpeningBelowUpperRailIn":6,"infillShape":"concave rectangular pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstonvictorian.pdf"},"Kingston Windsor":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"picketWidthIn":3,"picketDepthIn":0.875,"gapIn":2,"picketCutLengthIn":14.25,"clearOpeningIn":10,"infillShape":"level rectangular or square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/kingstonwindsor.pdf"},"Montgomery":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/montgomery.pdf"},"Rockport":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":5.5,"railT":1.75,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/rockport-2.pdf"},"Rockport Lattice":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"latticeCutHeightIn":14.25,"clearOpeningIn":10,"infillShape":"diagonal lattice","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/rockportlattice.pdf"},"Wellington":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":6,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/wellington-2.pdf"},"Wellington Hartford":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"picketWidthIn":1.5,"picketDepthIn":1.5,"gapIn":3,"picketCutLengthIn":15,"clearOpeningIn":10,"infillShape":"level rectangular or square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/well2hartford.pdf"},"Wellington Lattice":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"latticeCutHeightIn":null,"clearOpeningIn":10,"infillShape":"diagonal lattice","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/well2lattice.pdf"},"Wellington Windsor":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":{"picketWidthIn":3,"picketDepthIn":0.875,"gapIn":2,"picketCutLengthIn":15,"clearOpeningIn":10,"infillShape":"level rectangular or square pickets","picketCapsDimensioned":false,"note":"Use rectangular/square section dimensions, never cylinders. CAD cut lengths and visible openings are different; no decorative tip/cap height is dimensioned."},"url":"https://rafabinc.com/wp-content/uploads/2023/04/well2windsor.pdf"},"Windsor":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/windsor.pdf"},"Whitney":{"heights":{"4":46,"5":58,"6":70},"clearance":2.5,"projection":0,"railH":3.5,"railT":2,"topper":null,"url":"https://rafabinc.com/wp-content/uploads/2023/04/whitney.pdf"}};
window._bpxCadStyleMap={"Hartford - Adobe 4ft":"Hartford","Hartford - Adobe 5ft":"Hartford","Hartford - Adobe 6ft":"Hartford","Hartford - Tan 4ft":"Hartford","Hartford - Tan 5ft":"Hartford","Hartford - Tan 6ft":"Hartford","Hartford - White 4ft":"Hartford","Hartford - White 5ft":"Hartford","Hartford - White 6ft":"Hartford","Kingston - Adobe 4ft":"Kingston","Kingston - Adobe 5ft":"Kingston","Kingston - Adobe 6ft":"Kingston","Kingston - Tan 4ft":"Kingston","Kingston - Tan 5ft":"Kingston","Kingston - Tan 6ft":"Kingston","Kingston - White 4ft":"Kingston","Kingston - White 5ft":"Kingston","Kingston - White 6ft":"Kingston","Kingston - White/tan 6ft":"Kingston","Kingston-Bedford Top - Adobe 6ft":"Kingston Bedford","Kingston-Bedford Top - Tan 6ft":"Kingston Bedford","Kingston-Bedford Top - White 6ft":"Kingston Bedford","Kingston-Concave Top - Adobe 6ft":"Kingston Concave","Kingston-Concave Top - Tan 6ft":"Kingston Concave","Kingston-Concave Top - White 6ft":"Kingston Concave","Kingston-Hartford Top - Adobe 6ft":"Kingston Hartford","Kingston-Hartford Top - Tan 6ft":"Kingston Hartford","Kingston-Hartford Top - White 6ft":"Kingston Hartford","Kingston-Lattice Top - Adobe 4ft":"Kingston Lattice","Kingston-Lattice Top - Adobe 5ft":"Kingston Lattice","Kingston-Lattice Top - Adobe 6ft":"Kingston Lattice","Kingston-Lattice Top - Tan 4ft":"Kingston Lattice","Kingston-Lattice Top - Tan 5ft":"Kingston Lattice","Kingston-Lattice Top - Tan 6ft":"Kingston Lattice","Kingston-Lattice Top - White 4ft":"Kingston Lattice","Kingston-Lattice Top - White 5ft":"Kingston Lattice","Kingston-Lattice Top - White 6ft":"Kingston Lattice","Kingston-Traditional Top - Adobe 6ft":"Kingston Traditional","Kingston-Traditional Top - Tan 6ft":"Kingston Traditional","Kingston-Traditional Top - White 6ft":"Kingston Traditional","Kingston-Victorian Top - Adobe 6ft":"Kingston Victorian","Kingston-Victorian Top - Tan 6ft":"Kingston Victorian","Kingston-Victorian Top - White 6ft":"Kingston Victorian","Kingston-Windsor Top - Adobe 6ft":"Kingston Windsor","Kingston-Windsor Top - Tan 6ft":"Kingston Windsor","Kingston-Windsor Top - White 6ft":"Kingston Windsor","Montgomery - Adobe 4ft":"Montgomery","Montgomery - Adobe 5ft":"Montgomery","Montgomery - Adobe 6ft":"Montgomery","Montgomery - Tan 4ft":"Montgomery","Montgomery - Tan 5ft":"Montgomery","Montgomery - Tan 6ft":"Montgomery","Montgomery - White 4ft":"Montgomery","Montgomery - White 5ft":"Montgomery","Montgomery - White 6ft":"Montgomery","Rockport - Adobe 4ft":"Rockport","Rockport - Adobe 5ft":"Rockport","Rockport - Adobe 6ft":"Rockport","Rockport - Tan 4ft":"Rockport","Rockport - Tan 5ft":"Rockport","Rockport - Tan 6ft":"Rockport","Rockport - White 4ft":"Rockport","Rockport - White 5ft":"Rockport","Rockport - White 6ft":"Rockport","Rockport Privacy - Aspen Latte 4ft":"Rockport","Rockport Privacy - Aspen Latte 5ft":"Rockport","Rockport Privacy - Aspen Latte 6ft":"Rockport","Rockport Privacy - Chai Gray 4ft":"Rockport","Rockport Privacy - Chai Gray 5ft":"Rockport","Rockport Privacy - Chai Gray 6ft":"Rockport","Rockport Privacy - Dark Gray 4ft":"Rockport","Rockport Privacy - Dark Gray 5ft":"Rockport","Rockport Privacy - Dark Gray 6ft":"Rockport","Rockport Privacy - Mocha Walnut 4ft":"Rockport","Rockport Privacy - Mocha Walnut 5ft":"Rockport","Rockport Privacy - Mocha Walnut 6ft":"Rockport","Rockport-Lattice Top - Adobe 4ft":"Rockport Lattice","Rockport-Lattice Top - Adobe 5ft":"Rockport Lattice","Rockport-Lattice Top - Adobe 6ft":"Rockport Lattice","Rockport-Lattice Top - Tan 4ft":"Rockport Lattice","Rockport-Lattice Top - Tan 5ft":"Rockport Lattice","Rockport-Lattice Top - Tan 6ft":"Rockport Lattice","Rockport-Lattice Top - White 4ft":"Rockport Lattice","Rockport-Lattice Top - White 5ft":"Rockport Lattice","Rockport-Lattice Top - White 6ft":"Rockport Lattice","Wellington - Adobe 4ft":"Wellington","Wellington - Adobe 5ft":"Wellington","Wellington - Adobe 6ft":"Wellington","Wellington - Tan 4ft":"Wellington","Wellington - Tan 5ft":"Wellington","Wellington - Tan 6ft":"Wellington","Wellington - White 4ft":"Wellington","Wellington - White 5ft":"Wellington","Wellington - White 6ft":"Wellington","Wellington-Hartford Top - Adobe 6ft":"Wellington Hartford","Wellington-Hartford Top - Tan 6ft":"Wellington Hartford","Wellington-Hartford Top - White 6ft":"Wellington Hartford","Wellington-Lattice Top - Adobe 6ft":"Wellington Lattice","Wellington-Lattice Top - Tan 6ft":"Wellington Lattice","Wellington-Lattice Top - White 6ft":"Wellington Lattice","Wellington-Windsor Top - Adobe 6ft":"Wellington Windsor","Wellington-Windsor Top - Tan 6ft":"Wellington Windsor","Wellington-Windsor Top - White 6ft":"Wellington Windsor","Whitney - Adobe 4ft":"Whitney","Whitney - Adobe 5ft":"Whitney","Whitney - Adobe 6ft":"Whitney","Whitney - Tan 4ft":"Whitney","Whitney - Tan 5ft":"Whitney","Whitney - Tan 6ft":"Whitney","Whitney - White 4ft":"Whitney","Whitney - White 5ft":"Whitney","Whitney - White 6ft":"Whitney","Windsor - Adobe 4ft":"Windsor","Windsor - Adobe 5ft":"Windsor","Windsor - Adobe 6ft":"Windsor","Windsor - Tan 4ft":"Windsor","Windsor - Tan 5ft":"Windsor","Windsor - Tan 6ft":"Windsor","Windsor - White 4ft":"Windsor","Windsor - White 5ft":"Windsor","Windsor - White 6ft":"Windsor","Rockport privacy- chai gray 6'":"Rockport"};
window._bpxCadDefaults=(name,sp)=>{if(!window._bpxIsVinyl(sp))return {};const family=window._bpxCadStyleMap[name]??(/^kingston[\s-]+dover\b/i.test(String(name||""))?"Kingston Dover":null),f=window._bpxCadFamilies[family];if(!f)return {};const out={cadFamily:family};if(f.clearance!=null){out.postClearanceIn=f.clearance;out.postTopReference=f.projection>0?"picket":"rail";}if(f.topper){const t=f.topper,projection=f.projection||0,clear=t.clearOpeningIn??t.clearOpeningBelowUpperRailIn;out.topper=/lattice/.test(t.infillShape)?"lattice":"spindle";out.topRailHIn=f.railH;out.topRailTIn=f.railT;out.topProjectionIn=projection;out.topBandIn=clear+projection+f.railH-1;if(t.picketWidthIn)out.topPicketIn=t.picketWidthIn;if(t.picketDepthIn)out.topPicketTIn=t.picketDepthIn;if(t.gapIn!=null)out.topGapIn=t.gapIn;if(/concave/.test(t.infillShape)){out.topPicketArchIn=t.tallestPicketCutLengthIn-t.shortestPicketCutLengthIn;out.topPicketStepped=/stepped/.test(t.infillShape);out.arch=null;}else out.topPicketArchIn=0;}return out;};
window._bpxCadRow=(sp,H)=>{const f=window._bpxCadFamilies[sp.cadFamily];return f&&Object.prototype.hasOwnProperty.call(f.heights,H)?{...f,finish:f.heights[H]}:null;};
window._bpxVinylHasCustomPostHeight=sp=>+sp.postHIn>0&&sp.postHeightMode!=="auto";
window._bpxVinylEnvelopeTopIn=(sp,H)=>{const r=window._bpxCadRow(sp,H);return r&&r.clearance!=null?Math.max(2,+sp.kickIn||0)+r.finish:H*12;};
window._bpxVinylBodyTopIn=(sp,H)=>{if(sp.pkHIn)return+sp.pkHIn;const band=sp.topper&&!['cap','none','scallop'].includes(sp.topper)?(sp.topBandIn||12):0,r=window._bpxCadRow(sp,H);return r&&r.clearance!=null?window._bpxVinylEnvelopeTopIn(sp,H)+(band?-band:1):H*12-band;};
window._bpxVinylTopper=(sp,H)=>{if(!window._bpxIsVinyl(sp)||!['lattice','spindle'].includes(sp.topper))return null;const row=window._bpxCadRow(sp,H),env=window._bpxVinylEnvelopeTopIn(sp,H),projection=+sp.topProjectionIn||0,rh=+sp.topRailHIn||(sp.topPicketIn?3.5:2),rt=+sp.topRailTIn||2,railTop=env-projection+(sp.topRailHIn?0:sp.topPicketIn?0:.4),bodyTop=window._bpxVinylBodyTopIn(sp,H),bottom=bodyTop-1;return{kind:sp.topper,railH:rh,railT:rt,railTop,railY:railTop-rh/2,bottom,picketTop:projection>0?env:railTop-rh,picketW:+sp.topPicketIn||1.4,picketT:+sp.topPicketTIn||+sp.topPicketIn||1.4,gap:sp.topGapIn!=null?Math.max(0,+sp.topGapIn):sp.topPicketIn?3:4.2,round:!sp.topPicketIn,arch:Math.max(0,+sp.topPicketArchIn||0),stepped:!!sp.topPicketStepped,projection};};
/* V3-255 post and cap geometry */
window._gfsRafabPrivacyCuts = {"Rockport":{"face":5.5,"depth":1.75,"cuts":[38,50,62.25],"stockRails":true},"Rockport Lattice":{"face":5.5,"depth":1.5,"cuts":[24.75,36.75,48.75]},"Kingston":{"face":7,"depth":2,"cuts":[35.5,47.5,59.5],"stockRails":true},"Kingston Bedford":{"face":7,"depth":2,"cuts":[22.5,34.5,46.5]},"Kingston Concave":{"face":7,"depth":2,"cuts":[16.5,28.5,40.5]},"Kingston Hartford":{"face":7,"depth":2,"cuts":[22,34,46]},"Kingston Lattice":{"face":7,"depth":2,"cuts":[22,34,46]},"Kingston Traditional":{"face":7,"depth":2,"cuts":[22.5,34.5,46.5]},"Kingston Victorian":{"face":7,"depth":2,"cuts":[16.5,28.5,40.5]},"Kingston Windsor":{"face":7,"depth":2,"cuts":[22,34,46]}};
window._gfsRafabPrivacyProfile = function rafabPrivacyProfile(sp) {
  const data = window._gfsRafabPrivacyCuts[sp.cadFamily || sp._gfsRafabFamily];
  if (!data || sp.wood || sp.mode !== 'solid' || sp.horiz || sp.pkOverPost === 'over') return null;
  if (+sp.boardIn !== 6 || +sp.gapIn !== 0 || +(sp.boardTIn || .875) !== .875 ||
      +(sp.railHIn || 7) !== data.face || +(sp.railTIn || 2) !== data.depth || +(sp.postIn || 5) !== 5) return null;
  return data;
};
window._gfsRafabPocketCut = function rafabPocketCut(sp, lengthIn) {
  if (!window._gfsRafabPrivacyProfile(sp)?.stockRails) return null;
  // B is the distance between post faces. Use stock A when the measured bay
  // matches B, without moving a drawn post or changing a field-cut section.
  const centres = [24.5,36.5,48.5,60.5,72.5,83.5,95.5,107.5];
  const i = centres.findIndex(value => Math.abs(value - lengthIn) < .02);
  return [23.5,35.5,47.5,59.5,71.5,83.5,94.5,107.5][i] ?? null;
};
window._gfsRafabPrivacyBoard = function rafabPrivacyBoard(sp, height, layout) {
  const profile = window._gfsRafabPrivacyProfile(sp);
  const length = profile?.cuts[height - 4];
  if (length == null || sp.pkHIn || sp.pkBotIn != null || +sp.kickIn > 0 || sp.rails?.length) return null;
  const lower = layout.rails[0], upper = layout.rails.at(-1);
  if (!lower || !upper) return null;

  // The cut is documented. The depth inside either pocket is unpublished.
  // Keep the existing start when it fits, or move it just enough to seat both ends.
  const min = Math.max(lower.y - lower.h / 2, upper.y - upper.h / 2 - length);
  const max = Math.min(lower.y + lower.h / 2, upper.y + upper.h / 2 - length);
  if (min > max) return null;
  return {base:Math.max(min, Math.min(max, layout.bot)), length};
};
function vinylPostTopFromFinish(sp, finishTop) {
  const clearance = sp.postClearanceIn;
  return finishTop + (clearance != null && Number.isFinite(+clearance) && +clearance >= 0 ? +clearance : 2.5);
}

function vinylFieldLayout(sp, H, bayFt, name) {
  const layout = vinylPicketField(sp, H, panelLayout(sp, H, bayFt, false), name);
  gfsV3271FieldPickets(layout, sp, H);
  return layout;
}

function vinylFieldFinishTopIn(sp, H, layout, name) {
  if (sp.mode === "ranch") {
    const midland = midlandRailFractions(sp, name);
    return midland ? Math.max(...midland) * H * 12 + 2.75 : window._bpxVinylRailTopIn(sp, H);
  }
  if (sp.horiz || sp.mode === "split") return window._bpxVinylRailTopIn(sp, H, layout.bayFt);
  const rail = layout.rails.at(-1);
  const curved = !layout.v3270VinylPicket && !sp.pkThrough && sp.picketRailShape !== "straight" &&
    (sp.topper === "scallop" || sp.arch);
  const railTop = curved ? window._bpxVinylRailTopIn(sp, H, layout.bayFt) : rail.y + rail.h / 2;
  const cut = window._gfsRafabPrivacyBoard(sp, H, layout);
  const infillTop = cut ? cut.base + cut.length : Math.max(...layout.boards.map(board =>
    layout.bot + (layout.v3270VinylPicket ? board.len : Math.max(.6, Math.round(board.len * 8) / 8))));
  const topper = window._bpxVinylTopper(sp, H);
  const capTop = sp.topper === "cap" ? layout.bodyTopFull + (sp.capTIn ?? 1.5) : -Infinity;
  return Math.max(railTop, infillTop, topper?.railTop ?? -Infinity, topper?.picketTop ?? -Infinity, capTop);
}

window._gfsAluminumRailCenters = (sp, H, A) => {
  if (sp.rails?.length) return sp.rails.map(rail => rail * IN);
  if (A) return A.railsFt;
  const centers = [H - .5*IN, 2.5*IN];
  if ((sp.railsN || 3) >= 3) centers.push(H - 7*IN);
  if ((sp.railsN || 3) >= 4) centers.push(8*IN);
  return centers;
};
window._gfsAluminumPostTopFt = (sp, H) => {
  const layout = window.gvAlu?.(sp, H);
  const centers = window._gfsAluminumRailCenters(sp, H, layout);
  const puppyRail = layout?.puppy ? Math.min(...centers) + layout.puppyIn*IN : -Infinity;
  return Math.max(...centers, puppyRail) + ((sp.railHIn || 1)/2 + 2)*IN;
};
window._bpxVinylPostTopIn=(sp,H)=>window._bpxVinylHasCustomPostHeight(sp)?(sp.postHeightMode==="custom"?+sp.postHIn:window._bpxAboveGrade(+sp.postHIn,sp.editH&&sp.editH!==H?sp.editH:H))*(sp.editH&&sp.editH!==H?H/sp.editH:1):vinylPostTopFromFinish(sp,vinylFieldFinishTopIn(sp,H,vinylFieldLayout(sp,H)));
window._bpxVinylPostNote=(sp,H)=>window._bpxVinylHasCustomPostHeight(sp)||sp.rails?.length||sp.pkHIn||sp.horiz?'Custom dimensions — review against the drawing':window._bpxCadRow(sp,H)?.clearance!=null?'RAFAB post/panel reference available; review custom dimensions. Ground gap is a project setting':sp.picketRailShape==="straight"?'Straight rail shape from RAFAB; automatic post height follows the finished panel':'No matching RAFAB post dimension — automatic height follows the finished panel';
window._bpxPicketRailShapeApplicable=sp=>!!(window._bpxIsVinyl(sp)&&sp.mode==="picket"&&sp.topper==="scallop"&&!sp.pkThrough);
window._bpxSyncPicketRailShape=(prefix,sp)=>{const el=document.getElementById(prefix+"PicketRailShape");if(!el)return;const on=window._bpxPicketRailShapeApplicable(sp),label=el.closest?.("label");el.disabled=!on;if(label){label.hidden=!on;label.style.display=on?"":"none";}el.value=sp.picketRailShape||"curve";el.dataset.loadedValue=el.value;};
window._bpxCollectPicketRailShape=(prefix,sp,ov)=>{const el=document.getElementById(prefix+"PicketRailShape");if(!el||el.disabled||!window._bpxPicketRailShapeApplicable(sp)||el.value===el.dataset.loadedValue)return;if(el.value==="")delete ov.picketRailShape;else if(["straight","curve"].includes(el.value))ov.picketRailShape=el.value;};
window._bpxPostHeightNote=(sp,H)=>window._bpxIsVinyl(sp)?window._bpxVinylPostNote(sp,H):sp?.postHeightMode==="custom"&&+sp.postHIn>0?'Custom post body height above ground':'Automatic post body height follows the fence framing';

window._bpxChainFrameFinish=(sp,hex)=>{sp=sp||{};if(sp.clFrameFinish==="coated"||sp.clFrameFinish==="galvanized")return sp.clFrameFinish;if(sp.clFrameFinish!=null&&sp.clFrameFinish!==""&&sp.clFrameFinish!=="auto")return "galvanized";const c=hex==null?sp.cPost:hex;return c===1777188||c===2906680?"coated":"galvanized";};window._bpxDefaults=(sp,Hh)=>({postIn:sp.wood&&!/^(split|ranch)$/.test(sp.mode||"")?(+sp.postIn>0?+sp.postIn:3.5):sp.postIn||(sp.mode==="alu"?2:sp.mode==="split"?4.5:sp.wood?3.5:sp.mode==="chain"?2.4:5),postHIn:function(){if(sp.mode==="alu")return window._gfsAluminumPostTopFt(sp,Hh)*12;if(window._bpxIsVinyl(sp))return window._bpxVinylPostTopIn(sp,Hh);if(window._bpxUsesPostHeightMode(sp)&&sp.postHeightMode==="custom"&&+sp.postHIn>0)return +sp.postHIn*(sp.editH&&sp.editH!==Hh?Hh/sp.editH:1);const v=sp.postHIn&&!(window._bpxUsesPostHeightMode(sp)&&sp.postHeightMode==="auto")?Math.round(window._bpxAboveGrade(sp.postHIn,sp.editH&&sp.editH!==Hh?sp.editH:Hh)*(sp.editH&&sp.editH!==Hh?Hh/sp.editH:1)):Math.round((Hh+(sp.mode==="alu"?.25:.35))*12);const wt=window._bpxWoodPostTopIn(sp,Hh);return wt!=null&&v>wt?wt:v}(),railHIn:sp.railHIn||(sp.mode==="alu"?1:sp.mode==="split"?3.75:sp.wood?1.5:7),boardTIn:sp.boardTIn||(sp.wood&&!/^(split|ranch)$/.test(sp.mode||"")?.625:.875),secFt:sp.secFt||(sp.mode==="alu"?6:sp.mode==="chain"||sp.mode==="split"||sp.mode==="ranch"?10:8),kickIn:sp.kickIn||0});window._bpxRailsIn=(sp,Hh)=>{if(sp.rails&&sp.rails.length){const k=sp.editH&&sp.editH!==Hh?Hh/sp.editH:1;return sp.rails.map(v=>Math.round(v*k*4)/4)}if(sp.mode==="alu"){if(window.gvAlu)return window.gvAlu(sp,Hh).railsFt.map(v=>Math.round(v*12*4)/4);const a=[Hh*12-.5,2.5];if(sp.railsN>=3)a.push(Hh*12-7);if(sp.railsN>=4)a.push(8);return a}if(sp.mode==="ranch"){const a=[];for(let i=0;i<sp.railsN;i++)a.push((.18+(.78-.18)*i/Math.max(1,sp.railsN-1))*Hh*12);return a}if(!sp.wood&&!/^(alu|ranch|split|chain)$/.test(sp.mode||"")){const rh=+sp.railHIn||7;const Hin=Hh*12;const band=sp.topper&&sp.topper!=="cap"&&sp.topper!=="none"&&sp.topper!=="scallop"?(sp.topBandIn||12):0;const bodyTop=window._bpxVinylBodyTopIn(sp,Hh);const kick=+sp.kickIn||0;const topC=sp.pkThrough?bodyTop-8:sp.picketRailShape==="straight"?window._bpxStraightPicketRailCenter(sp,Hh,rh):bodyTop-1-rh/2;const botC=sp.pkThrough?8:Math.max(2,kick)+rh/2;const privacy=/^(solid|bob|shadowbox)$/.test(sp.mode||"solid");let nV=parseInt(sp.railsN,10);if(sp.railsAuto!==false||!(nV>=2&&nV<=6))nV=privacy?(Hh>6?3:2):(Hh>=(sp.midrailHeightFt||6)?3:2);nV=Math.max(2,Math.min(6,nV));const outV=[];for(let i=0;i<nV;i++)outV.push(Math.round((topC-(topC-botC)*i/(nV-1))*100)/100);return outV}const top=sp.wood&&!sp.horiz&&sp.topper==="lattice"?(+sp.pkHIn>0?+sp.pkHIn:Hh*12-(sp.topBandIn||(+sp.latIn>0?+sp.latIn+3:12)))-gfsV3273LatticeRailInset(sp):Hh*12-(sp.wood?7:11),mid=Hh*12*.5,bot=7.8;const _w41=sp.wood&&!/^(split|ranch)$/.test(sp.mode||"")&&!sp.horiz&&sp.topper!=="lattice";/*gfsV3141Wood*/const _t41=_w41?(+sp.pkHIn>0?+sp.pkHIn:Hh*12+(sp.noDig&&sp.woodSupport!=="driven-box"&&sp.pkBotIn==null?2.5:0))-Math.max(sp.arch==="cc"||sp.arch==="cv"?(sp.archIn!=null?Math.max(0,+sp.archIn):5):0,sp.topper==="scallop"?(sp.scalIn!=null?Math.max(0,+sp.scalIn):6):0)-6-(sp.railFlat?(+sp.railHIn>0?+sp.railHIn:1.5):Math.max(+sp.railHIn>0?+sp.railHIn:1.5,+sp.railTIn>0?+sp.railTIn:3.5))/2:top;const DEFAULT=_w41&&Hh<6?[_t41,bot]:[_t41,mid,bot].slice(0,Hh>=6?3:2);let n=parseInt(sp.railsN,10);if(!(n>=2&&n<=6))return DEFAULT;if(n===DEFAULT.length)return DEFAULT;if(n===2)return _w41?[_t41,bot]:[_t41,mid];if(n===3)return[_t41,mid,bot];const out=[];for(let i=0;i<n;i++)out.push(Math.round((_t41-(_t41-bot)*i/(n-1))*100)/100);return out};(function(){"use strict";function plan(lengthFt,gates,secFt,opts){opts=opts||{};var L=+lengthFt||0,sec=+secFt>0?+secFt:8;var MAX=sec*(opts.maxMult>0?+opts.maxMult:1);var out={stations:[],bays:[],spans:0,posts:0,panels:0,gatePosts:0,short:[]};if(!(L>0))return out;var holes=(gates||[]).map(function(g){var w=Math.max(1,window.gvGateFt?window.gvGateFt(g):+g.ft||4);var c=g.at!=null?+g.at:L*(g.t!=null?+g.t:.5);return{a:Math.max(0,c-w/2),b:Math.min(L,c+w/2)}}).filter(function(h){return h.b>h.a+.05}).sort(function(p,q){return p.a-q.a});var inHole=function(s){return holes.some(function(h){return s>h.a+.02&&s<h.b-.02})};var fx=[0,L];(opts.fixed||[]).forEach(function(v){if(v>.05&&v<L-.05)fx.push(+v)});holes.forEach(function(h){if(h.a>.05&&h.a<L-.05)fx.push(h.a);if(h.b>.05&&h.b<L-.05)fx.push(h.b);out.gatePosts+=2});fx.sort(function(a2,b2){return a2-b2});var F=fx.filter(function(v,i2){return i2===0||v-fx[i2-1]>.05});var st=out.stations;var push=function(v){if(!st.length||Math.abs(st[st.length-1]-v)>.05)st.push(v)};push(F[0]);for(var i=0;i<F.length-1;i++){var a=F[i],b=F[i+1],gap=b-a;if(inHole((a+b)/2)){push(b);continue}var n=Math.max(1,Math.round(gap/sec));if(gap/n>MAX+1e-6)n=Math.ceil(gap/MAX-1e-6);for(var k=1;k<=n;k++){push(a+gap*k/n);out.bays.push(gap/n)}}out.posts=st.length;out.spans=Math.max(0,st.length-1);out.panels=out.bays.length;var minBay=opts.minBay>0?+opts.minBay:3;out.bays.forEach(function(v){if(v<minBay)out.short.push(Math.round(v*100)/100)});return out}function onLine(gx,gy2,ln,ft){var dx=ln.x2-ln.x,dy=ln.y2-ln.y;var len2=dx*dx+dy*dy;if(!(len2>0))return null;var t=((gx-ln.x)*dx+(gy2-ln.y)*dy)/len2;if(t<-.02||t>1.02)return null;var px=ln.x+dx*t,py=ln.y+dy*t;return{t:Math.max(0,Math.min(1,t)),at:Math.max(0,Math.min(1,t))*ft,dist:Math.hypot(gx-px,gy2-py)}}function assign(lines,gates,pxPerFt,snapPx){var snap=snapPx>0?snapPx:Math.max(18,24*(8/(pxPerFt||8)));var perLine=lines.map(function(){return[]});(gates||[]).forEach(function(g){var best=null,bi=-1;lines.forEach(function(ln,i){var ft=ln.lengthFt||Math.hypot(ln.x2-ln.x,ln.y2-ln.y)/(pxPerFt||8);var h=onLine(g.x,g.y,ln,ft);if(!h)return;if(!best||h.dist<best.dist){best=h;bi=i}});if(best&&bi>=0&&best.dist<=snap)perLine[bi].push({at:best.at,ft:Math.max(1,+g.gateFt||(g.type==="gateD"?10:4))})});return perLine}window.gvBayPlan=plan;window.gvGateFt=function(g){if(!g)return 4;var w=+g.ft||+g.gateFt||+g.w||0;if(w>0)return w;var dbl=!!(g.double||g.d||g.type==="gateD"||g.kind==="double");return dbl?10:4};window.gvBayPlan.onLine=onLine;window.gvBayPlan.assign=assign})();const IN=1/12;const tnow=()=>typeof performance!=="undefined"&&performance.now?performance.now():Date.now();const texCache={};function canvasTex(key,size2,draw,repeat){if(texCache[key])return texCache[key];const c=document.createElement("canvas");c.width=c.height=size2;draw(c.getContext("2d"),size2);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat)t.repeat.set(repeat[0],repeat[1]);texCache[key]=t;return t}function dataTex(key,size2,draw,repeat){const k=key+":lin";if(texCache[k])return texCache[k];const c=document.createElement("canvas");c.width=c.height=size2;draw(c.getContext("2d"),size2);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(repeat)t.repeat.set(repeat[0],repeat[1]);texCache[k]=t;return t}const TEX={wood:()=>canvasTex("wood",1024,(g,S)=>{g.fillStyle="#ffffff";g.fillRect(0,0,S,S);for(let i=0;i<26;i++){const y=Math.random()*S,h=18+Math.random()*70;g.fillStyle="rgba(120,84,48,"+(.025+Math.random()*.05)+")";g.fillRect(0,y,S,h);if(y+h>S)g.fillRect(0,y-S,S,h)}for(let i=0;i<420;i++){const x=Math.random()*S;const w=.6+Math.random()*3.4;const a=.03+Math.random()*.1;g.strokeStyle=`rgba(90,58,28,${a})`;g.lineWidth=w;g.beginPath();g.moveTo(x,0);let cx=x;for(let y=0;y<=S;y+=26){cx+=(Math.random()-.5)*5;g.lineTo(cx,y)}g.stroke()}for(let i=0;i<16;i++){const x=Math.random()*S;g.strokeStyle="rgba(255,244,224,"+(.06+Math.random()*.1)+")";g.lineWidth=1+Math.random()*5;g.beginPath();g.moveTo(x,0);let cx2=x;for(let y=0;y<=S;y+=40){cx2+=(Math.random()-.5)*9;g.lineTo(cx2,y)}g.stroke()}for(let i=0;i<11;i++){const x=Math.random()*S,y=Math.random()*S,r=(4+Math.random()*9)*(S/512);const knot=yy=>{const grd=g.createRadialGradient(x,yy,1,x,yy,r);grd.addColorStop(0,"rgba(64,40,18,.55)");grd.addColorStop(1,"rgba(64,40,18,0)");g.fillStyle=grd;g.beginPath();g.ellipse(x,yy,r*.62,r,0,0,7);g.fill()};knot(y);if(y-r<0)knot(y+S);if(y+r>S)knot(y-S)}},[1,1]),woodRough:()=>dataTex("wood",256,(g,S)=>{g.fillStyle="#b4b4b4";g.fillRect(0,0,S,S);for(let i=0;i<260;i++){g.strokeStyle=`rgba(${200+Math.random()*55|0},${200+Math.random()*55|0},${200+Math.random()*55|0},.5)`;g.lineWidth=.5+Math.random()*2;g.beginPath();g.moveTo(Math.random()*S,0);g.lineTo(Math.random()*S,S);g.stroke()}},[1,1]),vinyl:()=>canvasTex("vinyl",128,(g,S)=>{g.fillStyle="#ffffff";g.fillRect(0,0,S,S);for(let i=0;i<2600;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.035})`;g.fillRect(Math.random()*S,Math.random()*S,1,1)}},[3,3]),galv:()=>canvasTex("galv",256,(g,S)=>{g.fillStyle="#ffffff";g.fillRect(0,0,S,S);for(let i=0;i<130;i++){const x=Math.random()*S,y=Math.random()*S,r=6+Math.random()*22;g.fillStyle=`rgba(${150+Math.random()*90|0},${160+Math.random()*85|0},${170+Math.random()*80|0},.28)`;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;g.lineTo(x+Math.cos(a)*r*(.6+Math.random()*.5),y+Math.sin(a)*r*(.6+Math.random()*.5))}g.closePath();g.fill()}},[2,2]),mesh:()=>{if(texCache.meshA)return texCache.meshA;const S=256,c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,S,S);g.strokeStyle="#fff";g.lineCap="round";g.lineWidth=S*.074;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*S,0);g.lineTo(i*S+S,S);g.stroke();g.beginPath();g.moveTo(i*S,S);g.lineTo(i*S+S,0);g.stroke()}g.fillStyle="#fff";[[0,0],[S,0],[0,S],[S,S],[S/2,S/2]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,S*.055,0,6.2832);g.fill()});const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;texCache.meshA=t;return t},weld:()=>{if(texCache.weldA)return texCache.weldA;const S=128,c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,S,S);g.fillStyle="#fff";const w=Math.max(3,S*.06);g.fillRect(0,0,S,w);g.fillRect(0,S-w,S,w);g.fillRect(0,0,w,S);g.fillRect(S-w,0,w,S);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;texCache.weldA=t;return t},lattice:()=>{if(texCache.latA)return texCache.latA;const S=128,c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,S,S);g.strokeStyle="#fff";g.lineWidth=S*.17;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*S,0);g.lineTo(i*S+S,S);g.stroke();g.beginPath();g.moveTo(i*S,S);g.lineTo(i*S+S,0);g.stroke()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;texCache.latA=t;return t},grass:()=>canvasTex("grass",512,(g,S)=>{g.fillStyle="#6f9a58";g.fillRect(0,0,S,S);for(let i=0;i<9e3;i++){const l=30+Math.random()*55;g.fillStyle=`rgb(${70+Math.random()*40|0},${l+55|0},${55+Math.random()*35|0})`;g.fillRect(Math.random()*S,Math.random()*S,1.7,2.6)}for(let i=0;i<26;i++){g.fillStyle=`rgba(255,255,255,${.012+Math.random()*.02})`;g.fillRect(0,i*(S/26),S,S/52)}},[70,70])};class MatLib{constructor(){this.m=new Map}_mk(key,make){if(!this.m.has(key))this.m.set(key,make());return this.m.get(key)}wood(hex){return this._mk("w"+hex,()=>{const m=new THREE.MeshStandardMaterial({color:hex,map:TEX.wood(),roughnessMap:TEX.woodRough(),bumpMap:TEX.wood(),bumpScale:.012,roughness:.94,metalness:0,envMapIntensity:.35});m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;m.map.repeat.set(1,.42);m.map.center.set(.5,.5);return m})}vinyl(hex){const r=hex>>16&255,g=hex>>8&255,bl=hex&255;const lum=.2126*r+.7152*g+.0722*bl;const tinted=lum<232;return this._mk("v"+hex,()=>new THREE.MeshStandardMaterial({color:hex,map:TEX.vinyl(),roughness:tinted?.5:.34,metalness:0,envMapIntensity:tinted?.6:1.05}))}vinylGrain(hex){return this._mk("vg"+hex,()=>{const m=new THREE.MeshStandardMaterial({color:hex,map:TEX.wood(),roughness:.42,metalness:0,envMapIntensity:.9});m.map=m.map.clone();m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;m.map.repeat.set(1,.42);m.map.center.set(.5,.5);m.map.needsUpdate=true;return m})}alu(hex){return this._mk("a"+hex,()=>new THREE.MeshStandardMaterial({color:hex,roughness:.44,metalness:.2,envMapIntensity:.55}))}galv(hex){return this._mk("g"+hex,()=>new THREE.MeshStandardMaterial({color:hex,map:TEX.galv(),roughness:.46,metalness:.82,envMapIntensity:1.15}))}ao(op){const o=op==null?.2:op;return this._mk("ao"+o,()=>new THREE.MeshBasicMaterial({color:1777702,transparent:true,opacity:o,depthWrite:false}))}gateIron(){return this._mk("gi",()=>new THREE.MeshStandardMaterial({color:1316378,roughness:.55,metalness:.35,envMapIntensity:.45}))}screw(hex){return this._mk("sc"+hex,()=>new THREE.MeshStandardMaterial({color:hex,roughness:.68,metalness:.18,envMapIntensity:.28}))}woodVaried(hex){return this._mk("wv"+hex,()=>{const m=this.wood(hex).clone();m.vertexColors=true;return m})}surface(sp,hex){if(sp.mode==="chain")return window._bpxChainFrameFinish(sp,hex)==="coated"?(this.chainCoat?.(hex)??this.vinyl(hex)):this.galv(hex);if(sp.mode==="alu")return this.alu(hex);if(sp.wood)return this.wood(hex);if(sp.woodgrain)return this.vinylGrain(hex,sp);return this.vinyl(hex)}fabric(hex){const coated=hex<6316128;return this._mk("f"+hex,()=>new THREE.MeshStandardMaterial({color:hex,alphaMap:TEX.mesh(),transparent:true,alphaTest:.07,side:THREE.DoubleSide,roughness:coated?.72:.5,metalness:coated?.08:.75,envMapIntensity:coated?.25:1}))}latticeMat(hex){return this._mk("l"+hex,()=>new THREE.MeshStandardMaterial({color:hex,alphaMap:TEX.lattice(),transparent:true,alphaTest:.42,side:THREE.DoubleSide,roughness:.6,metalness:.05}))}dispose(){this.m.forEach(m=>{m.dispose()});this.m.clear()}}enhanceMaterials(MatLib,THREE);function disposeFenceGroup(group) {
  const geometries = new Set();
  group.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometries.add(object.geometry);
  });
  // Geometry and instance buffers have separate lifetimes. Finishes belong to MatLib.
  for (const geometry of geometries) geometry.dispose();
  group.clear();
}
class FenceBuilder{constructor(mats2){this.mats=mats2;this.batch=new Map;this.group=new THREE.Group;this.ctx={kind:"part"}}add(key,geoFn,mat,m4,tint){if(this.routedPost&&(key==="post"||key==="postG")){const route=this.routedPost;key=route.key;geoFn=route.geometry;m4=route.matrix;this.routedPost=null;}key=String(this.ctx.kind||"part")+"|"+key;if(this.ctx.profileVariant)key+="|"+this.ctx.profileVariant;key=key+"|material:"+mat.uuid;let b=this.batch.get(key);if(!b){b={geo:this.ctx.omitPocketCaps?gfsV3271OpenBox(geoFn(),[2,3]):geoFn(),mat,xf:[],parts:[],cols:[]};this.batch.set(key,b)}b.xf.push(m4);b.parts.push(Object.assign({},this.ctx));b.cols.push(tint||null)}flush(){this.batch.forEach(b=>{if(!b.xf.length)return;const im=new THREE.InstancedMesh(b.geo,b.mat,b.xf.length);b.xf.forEach((m,i)=>im.setMatrixAt(i,m));im.instanceMatrix.needsUpdate=true;im.castShadow=im.receiveShadow=true;im.frustumCulled=false;if(b.cols.some(Boolean)){const c=new THREE.Color;b.cols.forEach((t,i)=>{if(t)c.setRGB(t[0],t[1],t[2]);else c.setRGB(1,1,1);im.setColorAt(i,c)});if(im.instanceColor)im.instanceColor.needsUpdate=true}im.userData.parts=b.parts;im.userData.fencePartKind=b.parts[0]?.kind||"part";im.userData.selectable=true;this.group.add(im)});this.batch.clear();this.mats.prepareWoodMeshes?.(this.group);return this.group}dispose(){disposeFenceGroup(this.group)}}const SPIN_RATE=.224;const M4=(x,y,z,ry,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry||0,0)),new THREE.Vector3(sx==null?1:sx,sy==null?1:sy,sz==null?1:sz));function grainWindow(geo,v){try{const uv=geo.attributes&&geo.attributes.uv;if(!uv)return geo;const du=(v&1)*.5;const dv=(v>>1&7)/8;const flip=!!(v&16);for(let k=0;k<uv.count;k++){let a=uv.getX(k),b=uv.getY(k);if(flip)b=1-b;uv.setXY(k,a*.5+du,b*.5+dv)}uv.needsUpdate=true}catch(_e){}return geo}function tintGeo(geo,t){try{const n=geo.attributes.position.count;const col=new Float32Array(n*3);for(let i=0;i<n;i++){col[i*3]=t[0];col[i*3+1]=t[1];col[i*3+2]=t[2]}geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3))}catch(_e){}return geo}function grainAlongX(geo,vRepeat){try{const uv=geo.attributes&&geo.attributes.uv;if(!uv)return geo;const R2=Math.max(.4,vRepeat||1);for(let i=0;i<uv.count;i++){const a=uv.getX(i),b=uv.getY(i);uv.setXY(i,b,a*R2)}uv.needsUpdate=true}catch(_e){}return geo}function splitRailFrac(n,i){if(n<=2)return[.33,.71][i]||.5;if(n===3)return[.22,.5,.78][i];return[.17,.39,.61,.83][i]}window.gvSplitPlan=function(nRails,sp){/*gfsV3150SplitRail*/sp=sp||{};var n=Math.max(2,Math.min(4,Math.round(+nRails||3)));var _P3=window._bpxPAL||{};var round=(sp.railKind==="round"||sp.railKind==="sawn"?sp.railKind:sp.cPanel===_P3.cedar||sp.cPanel===_P3.cedartone||sp.cedar?"round":"sawn")==="round";var botIn=12;var askIn=+sp.postHIn>0?+sp.postHIn:0;var own=!!(askIn||sp.rails&&sp.rails.length);var postAboveIn=askIn||(round||n>3?12*(n+1)+6:n===2?38:54);var topIn=Math.max(botIn+6*(n-1),postAboveIn-6);var wvPattern=!round&&!own&&n<=3;var railsIn=[];for(var i=0;i<n;i++)railsIn.push(wvPattern?postAboveIn-6-16*(n-1-i):botIn+(topIn-botIn)*i/(n-1));if(sp.rails&&sp.rails.length){railsIn=sp.rails.slice(0,n).map(Number);postAboveIn=askIn||Math.max.apply(null,railsIn)+6}var hasP=+sp.postIn>0;var pIn=hasP?+sp.postIn:round?5:4.5;var railWIn=+sp.railWIn>0?+sp.railWIn:round?4:3;var railHIn=+sp.railHIn>0?+sp.railHIn:round?3.75:4;var PAL2=window._bpxPAL||{};var kind=sp.railKind==="round"||sp.railKind==="sawn"?sp.railKind:sp.cPanel===PAL2.cedar||sp.cPanel===PAL2.cedartone||sp.cedar?"round":"sawn";var tipWIn=kind==="round"?railWIn*.55:railWIn*.36;var tipHIn=kind==="round"?railHIn*.3:railHIn*.84;if(kind==="round"){var dia=pIn,endD=hasP?dia*1.1:dia;return{railsIn,postAboveIn,n,kind:"round",lineAlongIn:dia,lineAcrossIn:dia,endAlongIn:endD,endAcrossIn:endD,cornerAlongIn:endD,cornerAcrossIn:endD,gateIn:hasP?Math.max(5,dia*1.15):dia,railWIn,railHIn,mortWIn:Math.min(tipWIn*1.1,dia*.55),mortHIn:Math.min(tipHIn*2.4,dia*.8),tenonIn:Math.max(.9,Math.min(2.5,dia*.42))}}var la=hasP?Math.min(pIn*.72,4):3,lc=hasP?pIn*1.33:6,ea=hasP?pIn*.94:4;return{railsIn,postAboveIn,n,kind:"sawn",lineAlongIn:la,lineAcrossIn:lc,endAlongIn:ea,endAcrossIn:ea,cornerAlongIn:ea,cornerAcrossIn:ea,gateIn:hasP?5.5:4,railWIn,railHIn,mortWIn:Math.min(tipWIn*1.3,ea-1),mortHIn:railHIn*1.3,tenonIn:Math.max(.7,Math.min(2.5,la*.375))}};/*gfsV3222Split*/window.gfsV3222=(function(){var pick=function(v,l){return l.indexOf(v)>=0?v:null};
function perimeter(verts,n){var segs=[],tot=0;for(var i=0;i<verts.length;i++){var a=verts[i],b=verts[(i+1)%verts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);segs.push([a,b,l]);tot+=l}var out=[];for(var k=0;k<n;k++){var d=tot*k/n;for(var j=0;j<segs.length;j++){var s=segs[j];if(d<=s[2]+1e-9){var t=s[2]?d/s[2]:0;out.push([s[0][0]+(s[1][0]-s[0][0])*t,s[0][1]+(s[1][1]-s[0][1])*t]);break}d-=s[2]}}return out}
function profile(kind,w,h){if(kind==="wedge")return perimeter([[0,w/2],[-h/2,w/2],[0,-w/2],[h/2,w/2]],24);var out=[];for(var i=0;i<20;i++){var a=i*2*Math.PI/20,s=Math.sin(a),c=Math.cos(a);if(kind==="diamond"){var k=Math.abs(s)+Math.abs(c);out.push([-s/k*h/2,c/k*w/2])}else out.push([-s*h/2,c*w/2])}return out}
function plan(orig){var wrapped=function(n,sp){var p=orig(n,sp);sp=sp||{};var line=pick(sp.srPost,["round","halfround","square","rect"]),end=pick(sp.srEndPost,["same","round","square"]),rail=pick(sp.srRail,["halflog","round","wedge","square","diamond"]),top=pick(sp.srPostTop,["flat","bevel","dome","point"]),re=pick(sp.srRailEnd,["tenon","lap","paddle"]),lap=typeof sp.srLapIn==="number"&&sp.srLapIn>=0&&sp.srLapIn<=12?sp.srLapIn:null;if(!line&&!end&&!rail&&!top&&!re&&lap==null)return p;var hasP=+sp.postIn>0,L=line||(p.kind==="round"?"round":"rect"),E=end==="same"?L:end||(p.kind==="round"?"round":"square");var size=function(s,endPost){if(s==="round"){var d=hasP?+sp.postIn:5;return[d,d]}if(s==="halfround"){var d2=hasP?+sp.postIn:6;return[d2,d2/2]}if(s==="square"){var q=hasP?+sp.postIn:endPost?4:4;return[q,q]}return hasP?[Math.max(2,+sp.postIn/2),+sp.postIn]:[3,6]};if(line){var l=size(L,false);p.lineAlongIn=l[0];p.lineAcrossIn=l[1]}if(end||line&&!end&&p.kind==="round"){var e=size(E,true);p.endAlongIn=p.cornerAlongIn=e[0];p.endAcrossIn=p.cornerAcrossIn=e[1]}p.shapes={line:L,end:E};p.rail=rail||(p.kind==="round"?"halflog":"square");p.postTop=top||"flat";p.railEnd=re||"tenon";if(lap!=null)p.lapIn=lap;p.railZ=p.railEnd==="lap"?Math.max(p.lineAcrossIn,p.endAcrossIn)/2+p.railWIn/2:0;return p};wrapped.gfsV3222=true;return orig&&orig.gfsV3222?orig:wrapped}
function wire(orig){var wrapped=function(sp){sp=sp||{};if(sp.srMesh==="none")return null;var r=orig(sp.srMesh&&sp.wire==="none"&&sp.mode==="split"?Object.assign({},sp,{wire:""}):sp);if(!r||sp.mode!=="split")return r;var o=pick(sp.srMeshIn,["2x4","2x2","1x2"]);if(o){r.openW=o==="1x2"?1:2;r.openH=o==="2x4"?4:2;r.label=r.label.replace(/\d×\d welded wire/,o.replace("x","×")+" welded wire")}if(sp.srMesh==="horse")r.label=r.label.replace(/welded wire/,"no-climb horse mesh");if(sp.srTension)r.tension=true;return r};wrapped.gfsV3222=true;return orig&&orig.gfsV3222?orig:wrapped}
function capH(t){return t==="point"?.25:t==="dome"?.15:.12}
function cap(T,t,round){var seg=round?28:4,g;if(t==="dome"){g=new T.SphereGeometry(.5,round?24:4,8,0,Math.PI*2,0,Math.PI/2);g.scale(round?1:Math.SQRT2,2,round?1:Math.SQRT2)}else if(t==="point"){g=new T.ConeGeometry(round?.5:Math.SQRT1_2,1,seg);g.translate(0,.5,0)}else{g=new T.CylinderGeometry(round?.3:.3*Math.SQRT2,round?.5:Math.SQRT1_2,1,seg);g.translate(0,.5,0)}if(!round)g.rotateY(Math.PI/4);return g}
return{plan:plan,wire:wire,profile:profile,cap:cap,capH:capH}})();window.gvSplitPlan=window.gfsV3222.plan(window.gvSplitPlan);window.gvAlu=function(sp,H){sp=sp||{};var pkIn=+sp.pkIn>0?+sp.pkIn:.625;var top=sp.aluTop||(sp.spear?"spear":"flat");var spear=top==="spear"||top==="press"||top==="double";var finial=top==="press"?"press":sp.finial==="ball"?"ball":sp.finial==="press"?"press":"quad";var gapIn=sp.gapIn!=null?+sp.gapIn:3.8125;var n=Math.max(2,Math.min(4,Math.round(+sp.railsN||3)));var railHIn=+sp.railHIn>0?+sp.railHIn:1;/*gfsV3142ChainAlu*/var rails=[H-railHIn/2*IN,(2+railHIn/2)*IN];var thirdDrop=(H>=5-.01?9.5:7.5)*IN;if(top==="double")rails.push(H-.5*IN-4.5*IN);else if(n>=3)rails.push(H-thirdDrop);if(n>=4&&top!=="double")rails.push(8*IN);if(n>=4&&top==="double")rails.push(H-thirdDrop);var stagger=!!sp.stagger;var archAmp=sp.archIn!=null?+sp.archIn:4;return{pkIn,pkFt:pkIn*IN,pitchFt:(pkIn+gapIn)*IN,gapIn,railWFt:(+sp.railWIn>0?+sp.railWIn:Math.max(1.125,pkIn+.25))*IN,railHFt:railHIn*IN,railsFt:rails,top,spear,finial,stagger,rings:!!sp.rings,puppy:!!sp.pkPuppy,puppyIn:+sp.puppyIn>0?+sp.puppyIn:12,extIn:function(u,i){var e=0;if(spear)e=stagger?i%2?4.5:3:3;if(top==="press")e=stagger?i%2?3.5:2.5:2.5;if(sp.arch){var q=u*2-1;e+=sp.arch==="cc"?archAmp*q*q:archAmp*(1-q*q)}return e},label:pkIn+'" picket · '+gapIn+'" space · '+n+" rail · "+top+(spear&&finial!=="press"?" ("+finial+")":"")+(sp.rings?" · rings":"")+(sp.pkPuppy?" · puppy picket":"")}};window.gfsAluminumFieldLayout = function gfsV3279AluminumPlan(sp, height, styleName) {
  if (sp.mode !== 'alu' || sp.arch || sp.stagger || sp.rings || sp.pkPuppy || sp.finial) return null;
  const name = String(styleName || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const eff = name === 'aluminum 3-rail 4ft' || name === "5' bronze ornamental aluminum" ||
    name === "aluminum 3 rail 5'" || /^(?:aluminum )?(?:elite )?eff-20\b/.test(name);
  const ultra = name === "aluminum uas-101 4' black";
  const lifePool = /\blifegard\b/.test(name) && /\bpool\b/.test(name);
  const lifeGard = name === 'aluminum 2-rail lifegard 4ft' || lifePool;
  const railCount = lifeGard ? 2 : 3;
  const automaticPoolRails = lifePool && sp.railsAuto && +sp.railsN === 3;
  if (!(eff || ultra || lifeGard) || !!sp.spear !== ultra ||
    (sp.aluTop && sp.aluTop !== (ultra ? 'spear' : 'flat')) ||
    (sp.railsN && +sp.railsN !== railCount && !automaticPoolRails)) return null;

  const railHeight = +sp.railHIn > 0 ? +sp.railHIn : lifeGard ? 1.75 : 1;
  const picketBottom = sp.pkBotIn ?? 2;
  const panelTop = picketBottom + height * 12;
  // Drawing datums refer to the tops of rails. The model stores their centers.
  const tops = ultra ? [panelTop - 4.5, picketBottom + 5.5, picketBottom + 11.5]
    : eff ? [panelTop, picketBottom + 5.5, panelTop - 6]
    : [height * 12, 2 + railHeight];
  const rails = sp.rails?.length ? sp.rails : tops.map(top => top - railHeight / 2);
  const picketWidth = +sp.pkIn > 0 ? +sp.pkIn : lifeGard ? .75 : .625;
  const railDepth = +sp.railWIn > 0 ? +sp.railWIn : Math.max(1.125, picketWidth + .25);
  const picketTop = +sp.pkHIn > 0 ? +sp.pkHIn : Math.max(...rails) + railHeight / 2;
  const shoulder = lifeGard ? .25 : ultra ? .18 : 0;
  // In the raised rails the short picket sits below the shoulder and stays out of sight.
  const shortPicketTop = +sp.pkHIn > 0 ? picketTop : picketTop - shoulder * railHeight - .03;
  const gap = sp.gapIn;
  const standardLifeGap = gap == null || gap === 3.75 || gap === 3.8125;
  const gapIn = Math.max(0, lifeGard && standardLifeGap ? lifePool ? 1.5 : 3.75 : gap ?? 3.8125);
  return {rails, railHeight, railDepth, shoulder, picketBottom, picketTop, shortPicketTop, picketWidth, gapIn, ultra, eff, lifeGard};
};
window.gvPressPointGeo=function(pkFt){var w=pkFt*1.35,h=2.5*IN,t=pkFt*.32;var sh=new THREE.Shape;sh.moveTo(-pkFt/2,-.2*IN);sh.lineTo(pkFt/2,-.2*IN);sh.lineTo(w/2,h*.35);sh.lineTo(0,h);sh.lineTo(-w/2,h*.35);sh.closePath();var g=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.translate(0,0,-t/2);return g};window.gvWireGaugeFt=function(ga){var g=parseFloat(ga);if(!(g>0))g=14;var dia=g<=12.5?.099:g<=14?.08:.0625;return(dia+.03)*IN};window.gvWireRule=function(sp){sp=sp||{};var kind=sp.wire==="none"?null:sp.wire==="2x3"||sp.wire==="2x4"?sp.wire:sp.mode==="split"?"2x4":null;if(!kind)return null;var n=Math.max(2,Math.min(4,Math.round(+sp.railsN||3)));var top=window.gvSplitPlan?Math.max.apply(null,window.gvSplitPlan(n,sp).railsIn):12*(n+1);var rollIn=sp.wireRollIn>0?+sp.wireRollIn:top<=37?36:top<=49?48:60;var ga=parseFloat(sp.wireGa);if(!(ga>0))ga=14;var coat=sp.meshCol==="black"?" black vinyl-coated":sp.meshCol==="green"?" green vinyl-coated":" galvanized";return{kind,openW:2,openH:kind==="2x3"?3:4,rollIn,rollFt:100,gauge:ga,coat:sp.meshCol||"galv",label:rollIn+'" × 100 ft '+kind.replace("x","×")+" welded wire, "+ga+" ga"+coat}};window.gvWireRule=window.gfsV3222.wire(window.gvWireRule);function sawnPostGeo(rTop,rBot,seed,rough){var CN=4,RING=4;var rr=.12;var rnd=function(k){var v3=Math.sin(seed*12.9898+k*78.233)*43758.5453;return v3-Math.floor(v3)-.5};var prof=[];var cs=[[1,1],[-1,1],[-1,-1],[1,-1]];for(var c=0;c<4;c++){var cx=cs[c][0]*(.5-rr),cz=cs[c][1]*(.5-rr);var a0=c*Math.PI/2;for(var q=0;q<=CN;q++){var a=a0+q/CN*Math.PI/2;prof.push([cx+rr*Math.cos(a),cz+rr*Math.sin(a)])}}var NP=prof.length;var pos=[],uvs=[],idx=[];for(var h=0;h<=RING;h++){var v=h/RING,y=v-.5;var sc=rBot+(rTop-rBot)*v;var bow=rough?1+rnd(h*7+1)*.05:1;for(var i=0;i<=NP;i++){var pt=prof[i%NP];var n=rough?1+rnd(h*31+i%NP*3)*.035:1;pos.push(pt[0]*sc*bow*n,y,pt[1]*sc*bow*n);uvs.push(i/NP,v*4)}}var STR=NP+1;for(var h2=0;h2<RING;h2++)for(var i2=0;i2<NP;i2++){var a2=h2*STR+i2,b2=a2+STR;idx.push(a2,b2,a2+1,a2+1,b2,b2+1)}[[-.5,rBot],[.5,rTop]].forEach(function(cap,k){var c0=pos.length/3;pos.push(0,cap[0],0);uvs.push(.5,.5);for(var i3=0;i3<=NP;i3++){var pt3=prof[i3%NP];pos.push(pt3[0]*cap[1],cap[0],pt3[1]*cap[1]);uvs.push(.5+pt3[0],.5+pt3[1])}for(var i4=0;i4<NP;i4++){if(k===0)idx.push(c0,c0+1+i4,c0+2+i4);else idx.push(c0,c0+2+i4,c0+1+i4)}});var g=new THREE.BufferGeometry;g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeVertexNormals();return g}function splitRailGeo(len,w,t,seed,taperFt,sagFt,kind){var ROUND=kind==="round";var SEG,RING=14;var pos=[],idx=[],uvs=[];var rnd=function(k){var v=Math.sin(seed*17.3+k*7.7)*43758.5453;return v-Math.floor(v)-.5};var PADDLE=.72;var taperU=Math.max(.02,Math.min(.35,((taperFt||0)+PADDLE)/Math.max(.01,len)));var sag=sagFt||0;var swellPhase=rnd(101)*6.28,swellRate=1.1+rnd(102)*1.2;var us=[],NT=5,NM=9,q;for(q=0;q<=NT;q++)us.push(taperU*q/NT);for(q=1;q<NM;q++)us.push(taperU+(1-2*taperU)*q/NM);for(q=0;q<=NT;q++)us.push(1-taperU+taperU*q/NT);SEG=us.length-1;for(var i=0;i<=SEG;i++){var u=us[i];var x=(u-.5)*len;var e=Math.min(1,Math.min(u,1-u)/taperU);var sm=e*e*(3-2*e);var kW=ROUND?.55+.45*e:.36+.64*sm;var kH=ROUND?1:.84+.16*sm;var cut=ROUND?.3+.7*e:1;var swell=1+.11*Math.sin(u*Math.PI*swellRate+swellPhase);var jitter=1+rnd(i)*.09*sm;var kk=swell*jitter;var lobeAmp=sm;var dy=-sag*4*u*(1-u);for(var r=0;r<=RING+2;r++){var rr=r<=RING?r:r===RING+1?0:RING;var a=rr/RING*Math.PI;var lobe=1+lobeAmp*(.17*Math.sin(a*3+swellPhase+u*2.1)+.1*Math.sin(a*5-swellPhase*1.7+u*3.3)+.05*Math.sin(a*8+swellPhase*2.3-u*5.1));var yy=(Math.sin(a)-.5)*t*kk*kH*lobe;var zz=Math.cos(a)*(w/2)*kk*kW*lobe;if(ROUND&&cut<1){var top=(cut-.5)*t*kk;if(yy>top)yy=top}pos.push(x,dy+yy,zz);uvs.push(.08+rr/RING*.34,u*(len/4)+seed%1)}}var STRIDE=RING+3;for(var i2=0;i2<SEG;i2++){for(var r2=0;r2<RING;r2++){var a2=i2*STRIDE+r2,b2=a2+STRIDE;idx.push(a2,b2,a2+1,b2,b2+1,a2+1)}var f0=i2*STRIDE+RING+1,f1=f0+1;var g0=f0+STRIDE,g1=f1+STRIDE;idx.push(f0,f1,g0,f1,g1,g0)}(function(){var ends=[0,SEG];for(var q2=0;q2<2;q2++){var base=ends[q2]*STRIDE;for(var r3=1;r3<RING;r3++){if(q2===0)idx.push(base,base+r3,base+r3+1);else idx.push(base,base+r3+1,base+r3)}}})();var g=new THREE.BufferGeometry;g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));var tone=1+rnd(203)*.18;var col=new Float32Array(pos.length);for(var c=0;c<pos.length;c+=3){col[c]=tone;col[c+1]=tone*.995;col[c+2]=tone*.985}g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}function splitPostJoint(plan, p, ry, size, faces, through, IN) {
  const [along, across] = size.map(value => value * IN);
  const _s3222 = plan.shapes ? plan.shapes[plan.__k3222 === "line" ? "line" : "end"] : null;
  const round = _s3222 ? _s3222 === "round" || _s3222 === "halfround" : plan.kind === "round";
  const outline = _s3222 === "halfround"
    ? Array.from({length: 15}, (_, i) => { const a = Math.PI * i / 14; return [Math.cos(a) * along / 2, -across / 2 + Math.sin(a) * across]; })
    : round
    ? Array.from({length: 28}, (_, i) => {
        const a = i * 2 * Math.PI / 28;
        return [Math.cos(a) * along / 2, Math.sin(a) * across / 2];
      })
    : [[-along/2,-across/2],[along/2,-across/2],[along/2,across/2],[-along/2,across/2]];
  const width = Math.min(along, across) * (round ? .50 : .48);
  const centers = plan.railsIn.map(h => h * IN);
  const halfHeight = Math.min((round ? 1.45 : 2.45) * IN,
    ...centers.flatMap((y, i) => centers.slice(i + 1).map(z => Math.abs(z - y) * .45)));
  const slots = faces.map(face => {
    const angle = face - ry;
    const u = [Math.cos(angle), -Math.sin(angle)];
    const v = [-u[1], u[0]];
    const outer = Math.max(...outline.map(([x,z]) => x*u[0] + z*u[1]));
    const inner = through ? -outer - IN : Math.min(along, across) * .13;
    const bounds = [[u, inner], [u.map(x => -x), -outer - IN],
      [v, -width / 2], [v.map(x => -x), -width / 2]];
    return {outer, inner, width, halfHeight, bounds};
  });
  // A line post has one continuous tunnel. Both ends use that tunnel, from opposite faces.
  return {p, ry, outline, centers, halfHeight, slots, through, round};
}

function splitPostGeometry(joint, height) {
  const {outline, centers, halfHeight, slots, through} = joint;
  const cuts = (through ? slots.slice(0, 1) : slots).map(s => s.bounds);
  const position = [], uv = [];
  const distance = ([x,z], [[a,b], d]) => x*a + z*b - d;
  const clip = (poly, plane, sign) => {
    const result = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const da = sign * distance(a, plane), db = sign * distance(b, plane);
      if (da >= 0) result.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        result.push([a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t]);
      }
    });
    return result;
  };
  const subtract = (poly, cut) => {
    const remaining = [];
    for (const plane of cut) {
      const outer = clip(poly, plane, -1);
      if (outer.length > 2) remaining.push(outer);
      poly = clip(poly, plane, 1);
      if (poly.length < 3) break;
    }
    return remaining;
  };
  const ring = cuts.reduce((polys, cut) => polys.flatMap(poly => subtract(poly, cut)), [outline]);
  const cavity = cuts.flatMap((cut, i) => {
    const opening = cut.reduce((poly, plane) => clip(poly, plane, 1), outline);
    return cuts.slice(0, i).reduce((polys, prior) => polys.flatMap(poly => subtract(poly, prior)), [opening]);
  });
  const vertex = ([x,z], y, u, v) => { position.push(x, y, z); uv.push(u, v); };
  const cap = (polys, y, top) => {
    for (const poly of polys) {
      for (let i = 1; i < poly.length - 1; i++) {
        for (const p of [poly[0], poly[i + Number(top)], poly[i + Number(!top)]])
          vertex(p, y, p[0], p[1]);
      }
    }
  };
  const edges = outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const n = [a[1] - b[1], b[0] - a[0]];
    return [n, a[0]*n[0] + a[1]*n[1]];
  });
  const walls = (polys, lo, hi, open) => {
    if (hi <= lo) return;
    for (const poly of polys) poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx,dz);
      if (len < 1e-8) return;
      // Split edges where another cut starts or stops sharing them.
      const breaks = [0, 1];
      if (open) for (const plane of cuts.flat()) {
        const da = distance(a, plane), db = distance(b, plane);
        if (da*db < 0) breaks.push(da/(da-db));
      }
      breaks.sort((a,b) => a-b);
      const point = t => [a[0]+dx*t, a[1]+dz*t];
      for (let j = 1; j < breaks.length; j++) {
        const t0 = breaks[j-1], t1 = breaks[j];
        if (t1-t0 < 1e-8) continue;
        const [x,z] = point((t0+t1)/2);
        const outside = [x + dz/len*1e-6, z - dx/len*1e-6];
        if (!edges.some(plane => distance(outside, plane) < 0) &&
            !(open && cuts.some(cut => cut.every(plane => distance(outside, plane) >= 0)))) continue;
        const p = point(t0), q = point(t1), u = a[0]+a[1]+t0*len, v = u+(t1-t0)*len;
        vertex(p,lo,u,lo); vertex(p,hi,u,hi); vertex(q,hi,v,hi);
        vertex(p,lo,u,lo); vertex(q,hi,v,hi); vertex(q,lo,v,lo);
      }
    });
  };
  let last = 0;
  cap([outline], 0, false);
  for (const y of [...new Set(centers)].sort((a,b) => a-b)) {
    const lo = y-halfHeight, hi = y+halfHeight;
    if (lo < 0 || hi >= height || hi <= lo) continue;
    walls([outline], last, lo, false);
    walls(ring, lo, hi, true);
    cap(cavity, lo, true);
    cap(cavity, hi, false);
    last = hi;
  }
  walls([outline], last, height, false);
  cap([outline], height, true);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  geometry.userData.splitPost = { outline, height, centers, halfHeight, cuts };
  return geometry;
}

function woodRailWireBar(B, mat, x, y, z, yaw, length, rise, height, depth) {
  const pitch = Math.atan2(rise, length);
  B.add("wireH", () => new THREE.BoxGeometry(1,1,1), mat, new THREE.Matrix4().compose(
    new THREE.Vector3(x,y,z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,pitch,"YZX")),
    new THREE.Vector3(Math.hypot(length,rise),height,depth)));
}
function woodRailGateBrace(width, height, face, depth, up, cross) {
  const angle = Math.atan2(height,width);
  const sin = Math.sin(angle), cos = Math.cos(angle), half = face/2;
  const rectangle = [[0,0],[width,0],[width,height],[0,height]];
  const distance = ([x,y], rising) => cos*(y-height/2) - (rising ? sin : -sin)*(x-width/2);
  const clip = (poly, measure) => poly.flatMap((a,i) => {
    const b = poly[(i+1)%poly.length], da = measure(a), db = measure(b);
    const points = da >= 0 ? [a] : [];
    if (da*db < 0) {
      const t = da/(da-db);
      points.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    return points;
  });
  const strip = clip(clip(rectangle, p => half+distance(p,up)), p => half-distance(p,up));
  const extrude = (polygon,z,thickness) => {
    if (polygon.length < 3) return null;
    const shape = new THREE.Shape(polygon.map(([x,y]) => new THREE.Vector2(x,y)));
    const geometry = new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,steps:1});
    geometry.translate(0,0,z);
    return geometry;
  };
  if (!cross) return extrude(strip,-depth/2,depth);
  // The braces share the frame plane. Each loses half its thickness at the
  // crossing, leaving the full board thickness everywhere else.
  const notchZ = up ? -depth/2 : 0;
  const pieces = [
    extrude(strip,up ? 0 : -depth/2,depth/2),
    extrude(clip(strip,p => distance(p,!up)-half),notchZ,depth/2),
    extrude(clip(strip,p => -distance(p,!up)-half),notchZ,depth/2)
  ].filter(Boolean);
  const geometry = new THREE.BufferGeometry();
  for (const name of ["position","normal","uv"]) {
    const attribute = pieces[0].getAttribute(name);
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(
      pieces.flatMap(piece => Array.from(piece.getAttribute(name).array)),attribute.itemSize));
  }
  pieces.forEach(piece => piece.dispose());
  return geometry;
}
function splitRailGeometry({length, a, b, yLeft, yRight, plan, side, seed, IN}) {
  const _rk3222 = plan.rail || (plan.kind === "round" ? "halflog" : "square"), cedar = _rk3222 === "halflog", _x3222 = !cedar && _rk3222 !== "square" ? _rk3222 : "";
  const random = k => {
    const n = Math.sin(seed*17.3+k*7.7)*43758.5453;
    return n - Math.floor(n) - .5;
  };
  const width = plan.railWIn * IN, height = plan.railHIn * IN;
  const wireSide = side === "out" ? -1 : 1;
  const flat = width * (cedar ? .275 : .5);
  const profile = _x3222 ? window.gfsV3222.profile(_x3222, width, height) : Array.from({length: cedar ? 15 : 20}, (_, i) => {
    if (cedar) {
      const angle = -Math.PI/2 + i*Math.PI/14;
      const rough = 1 + random(i+10)*.045;
      return [Math.sin(angle)*width*.5*(1+random(3)*.24)*rough,
        flat - Math.cos(angle)*width*.60*(1+random(4)*.18)*rough];
    }
    const angle = i * 2*Math.PI/20;
    const y = Math.sin(angle), z = Math.cos(angle);
    return [-Math.sign(y)*Math.sqrt(Math.abs(y))*height/2, Math.sign(z)*Math.sqrt(Math.abs(z))*flat];
  });
  // The supplier's standard rail is triangular, with the flat face toward the yard.
  // Blend from the scarfed ends to the full sawn body.
  const sawnFace = plan.kind === "sawn" && !plan.rail ? [[0,flat],[-height/2,flat],[0,-flat],[height/2,flat]] : null;
  const body = sawnFace ? profile.map((_,i) => {
    const edge = i/5, vertex = Math.floor(edge), t=edge-vertex;
    const a=sawnFace[vertex], b=sawnFace[(vertex+1)%sawnFace.length];
    return a.map((v,k)=>v+(b[k]-v)*t);
  }) : profile;
  const tipDepth = Math.max(...profile.map(([,z]) => Math.abs(z)));
  const tip = joint => plan.railEnd === "lap" ? 0 : joint.through ? (plan.lapIn != null ? -plan.lapIn * IN : -joint.slot.outer * .48) : joint.slot.inner + .08*IN;
  const fittedTip = joint => sawnFace && joint.through && plan.lapIn == null && plan.railEnd !== "lap" ? -joint.slot.outer*.86 : tip(joint);
  const x0 = fittedTip(a), x1 = length-fittedTip(b);
  const edgeA = a.slot.outer+.06*IN, edgeB = length-b.slot.outer-.06*IN;
  const taper = Math.min((cedar ? 8 : 10)*IN, Math.max(0, edgeB-edgeA)/2);
  const stations = new Set([x0, edgeA, edgeA+taper, edgeB-taper, edgeB, x1]);
  for (let i = 1; i < 16; i++) stations.add(x0+(x1-x0)*i/16);
  const rings = [...stations].sort((p,q) => p-q);
  const position = [], uv = [], color = [], index = [];
  for (const x of rings) {
    const start = x <= (edgeA+edgeB)/2;
    const joint = start ? a : b;
    const {slot} = joint;
    const depth = start ? x-edgeA : edgeB-x;
    const t = Math.max(0, Math.min(1, depth / Math.max(taper, 1e-6)));
    const blend = plan.railEnd === "lap" ? 1 : t*t*(3-2*t);
    const span = Math.max(edgeB-edgeA, 1e-6);
    const grade = Math.max(0, Math.min(1, (x-edgeA)/span));
    const lap = joint.through && !sawnFace ? (start ? 1 : -1)*slot.halfHeight*.48 : 0;
    const sideLap = sawnFace && joint.through ? (start ? 1 : -1)*slot.width*.25 : 0;
    const y0 = yLeft + (yRight-yLeft)*grade + lap*(1-blend);
    const sway = cedar ? Math.sin(grade*Math.PI)*(1+random(17))*IN*.35 : 0;
    for (let i = 0; i < profile.length; i++) {
      // Reversing the flat face also reverses the section winding.
      const faceIndex = wireSide < 0 ? (profile.length - i) % profile.length : i;
      const [y,tipZ] = profile[faceIndex];
      const ty = plan.railEnd === "paddle" ? Math.max(-slot.halfHeight*.9, Math.min(slot.halfHeight*.9, y)) : y/(cedar ? width : height)*slot.halfHeight*.82;
      const tipHalfWidth = sawnFace ? joint.through ? slot.width*.22 : Math.min(slot.width*.38,slot.inner*.8) : slot.width*.38;
      const tz = tipZ/tipDepth*tipHalfWidth + sideLap;
      const [bodyY,z] = body[faceIndex];
      position.push(x - length/2, y0 + ty*(1-blend) + (bodyY-sway)*blend,
        wireSide*(tz*(1-blend) + z*blend) + (plan.railZ || 0)*IN);
      uv.push(i/profile.length*.45, x/4+seed%1);
      const tone = cedar ? .95 + random(5)*.19 + Math.sin(x+seed)*.025 : .94;
      color.push(tone, tone*.99, tone*.97);
    }
  }
  const n = profile.length;
  const triangle = (a,b,c) => index.push(a,c,b);
  for (let ring = 0; ring < rings.length-1; ring++) {
    for (let i = 0; i < n; i++) {
      const a = ring*n+i, b = (ring+1)*n+i;
      const c = ring*n+(i+1)%n, d = (ring+1)*n+(i+1)%n;
      triangle(a,b,c); triangle(b,d,c);
    }
  }
  for (let i = 1; i < n-1; i++) {
    const end = (rings.length-1)*n;
    triangle(0,i,i+1); triangle(end,end+i+1,end+i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
function mergeGeoms(list){var chunks=[];list.forEach(function(g){var pa=g.getAttribute("position");if(!pa)return;if(g.index){var ix=g.index.array;var tmp=new Float32Array(ix.length*3);for(var i=0;i<ix.length;i++){tmp[i*3]=pa.getX(ix[i]);tmp[i*3+1]=pa.getY(ix[i]);tmp[i*3+2]=pa.getZ(ix[i])}chunks.push(tmp)}else{var t2=new Float32Array(pa.count*3);for(var j=0;j<pa.count;j++){t2[j*3]=pa.getX(j);t2[j*3+1]=pa.getY(j);t2[j*3+2]=pa.getZ(j)}chunks.push(t2)}});var total=0;chunks.forEach(function(c){total+=c.length});if(!total)return null;var out=new Float32Array(total);var o=0;chunks.forEach(function(c){out.set(c,o);o+=c.length});var geo=new THREE.BufferGeometry;geo.setAttribute("position",new THREE.Float32BufferAttribute(out,3));return geo}function picketGeo(w,h,d,tip,opt){opt=opt||{};const s=new THREE.Shape;s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);if(tip==="point"){s.lineTo(w/2,h/2-w*.86);s.lineTo(0,h/2);s.lineTo(-w/2,h/2-w*.86)}else if(tip==="gothic"){s.lineTo(w/2,h/2-w*1.35);s.quadraticCurveTo(w*.46,h/2-w*.86,w*.2,h/2-w*.6);s.lineTo(0,h/2);s.lineTo(-w*.2,h/2-w*.6);s.quadraticCurveTo(-w*.46,h/2-w*.86,-w/2,h/2-w*1.35)}else if(tip==="dog"){const cutIn=opt.dogIn!=null?opt.dogIn:w/IN*.25;const ang=Math.max(12,Math.min(78,opt.dogAng!=null?opt.dogAng:45));let cx=Math.min(cutIn*IN,w*.48);let cy=Math.min(cx*Math.tan(ang*Math.PI/180),h*.45);s.lineTo(w/2,h/2-cy);s.lineTo(w/2-cx,h/2);s.lineTo(-w/2+cx,h/2);s.lineTo(-w/2,h/2-cy)}else{s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2)}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:5});g.translate(0,0,-d/2);g.computeVertexNormals();return g}function vinylTopperDrop(t,i,n){if(!(t.arch>0)||n<2)return 0;const u=i/(n-1),q=u*2-1,d=t.arch*(1-q*q);return t.stepped?Math.round(d*2)/2:d}
// Nominal Kingston panel counts/cut schedules from RAFAB's April 2020 drawings.
// Only unchanged manufacturer topper profiles at documented section widths use
// these schedules. Short field cuts, gates, and custom dimensions keep spacing.
function vinylTopperLayout(sp,t,clear,nominalFt){
 const fallback=Math.max(1,Math.floor((clear+t.gap*IN)/((t.picketW+t.gap)*IN)));
 const family=sp.cadFamily,ref=window._bpxCadFamilies[family]?.topper;
 const tables={"Wellington Hartford":{2:4,3:6,4:9,5:12,6:14,7:17,8:20,9:22},"Wellington Windsor":{2:4,3:6,4:8,5:11,6:13,7:16,8:18,9:20},"Kingston Bedford":{2:6,3:8,4:12,5:16,6:18,7:22,8:24,9:28},"Kingston Hartford":{2:4,3:6,4:9,5:12,6:14,7:17,8:20,9:22},"Kingston Traditional":{2:4,3:6,4:8,5:12,6:14,7:16,8:18,9:20},"Kingston Windsor":{2:4,3:6,4:8,5:11,6:13,7:16,8:18,9:20},"Kingston Concave":{6:18,8:24,9:28},"Kingston Victorian":{8:18},"Kingston Dover":{5:16,6:18,7:22,8:24,9:28}};
 const width=gfsV3271NominalWidth(nominalFt/IN,clear/IN),table=tables[family],count=table?.[width];
 const near=(a,b)=>Math.abs(a-b)<.001;
 const standard=ref&&count&&near(t.picketW,ref.picketWidthIn)&&near(t.picketT,ref.picketDepthIn)&&near(t.gap,ref.gapIn)&&near(t.arch,(ref.tallestPicketCutLengthIn||0)-(ref.shortestPicketCutLengthIn||0))&&t.stepped===/stepped/.test(ref.infillShape)&&count*t.picketW*IN<=clear+1e-6;
 if(!standard)return{count:fallback,drop:i=>vinylTopperDrop(t,i,fallback)};
 let half=null;
 if(family==="Kingston Concave")half=width===6?[19,17.375,16.125,14.875,14.125,13.25,12.625,12.375,12]:width===8?[19,17.8125,16.8125,15.875,15,14.25,13.625,13.125,12.625,12.375,12.125,12]:[19,17.9375,17.0625,16.8125,15.4375,14.75,14.125,13.625,13.125,12.75,12.5,12.25,12.125,12];
 if(family==="Kingston Victorian")half=[19,17.875,17.0625,16.0625,15.375,14.75,14.375,13.5625,13.25];
 if(family==="Kingston Dover")half=Array.from({length:Math.ceil(count/2)},(_,i)=>i<2?19:i===2?17:i===3?15:13);
 return{count,drop:i=>half?half[0]-half[Math.min(i,count-1-i)]:0};
}
// One clipped, solid lattice mesh, with no transparent plane or per-panel
// alpha texture. Pitch/strip width retain the former visual pattern; layer
// thickness is illustrative rendering detail, not a fabrication dimension.
function vinylLatticeGeometry(width,height,slope=0,{pitch=.55,strip=pitch*.17,depth=.125*IN}={}){
 const out=[];
 const tri=(a,b,c)=>out.push(...a,...b,...c);
 const prism=(poly,z0,z1)=>{const point=(p,z)=>[p[0],p[1]+slope*p[0],z];for(let i=1;i<poly.length-1;i++){tri(point(poly[0],z1),point(poly[i],z1),point(poly[i+1],z1));tri(point(poly[0],z0),point(poly[i+1],z0),point(poly[i],z0));}for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];tri(point(a,z0),point(b,z0),point(b,z1));tri(point(a,z0),point(b,z1),point(a,z1));}};
 const clip=arguments[3]?.clip;const edge=width/2+Math.max(height/2,...(clip||[]).flat().map(Math.abs))+pitch,half=strip*Math.SQRT2/2;
 for(const sign of [-1,1])for(let center=-Math.ceil(edge/pitch)*pitch;center<=edge;center+=pitch){for(const [lo,hi] of (clip||[[-height/2,height/2]])){let poly=[[-width/2,lo],[width/2,lo],[width/2,hi],[-width/2,hi]];const diagonal=(poly,offset,greater)=>{const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],va=a[1]-sign*a[0],vb=b[1]-sign*b[0],ina=greater?va>=offset:va<=offset,inb=greater?vb>=offset:vb<=offset;if(ina)result.push(a);if(ina!==inb){const f=(offset-va)/(vb-va);result.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);}}return result;};poly=diagonal(poly,center-half,true);poly=diagonal(poly,center+half,false);if(poly.length>=3)prism(poly,sign<0?-depth:0,sign<0?0:depth);};}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(out,3));const uv=[];for(let i=0;i<out.length;i+=3)uv.push(out[i]/pitch,out[i+1]/pitch);geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();return geometry;
}

/* gfsV3271VinylToppers */
const gfsV3271Compact = globalThis.matchMedia?.("(pointer: coarse) and (max-width: 900px)").matches === true;

// The pocket hides these end faces. The box keeps its positions and dimensions.
function gfsV3271OpenBox(geometry, omit) {
  const index = geometry.getIndex();
  if (!index || geometry.groups.length !== 6) return geometry;
  geometry.setIndex(geometry.groups.flatMap(group =>
    omit.includes(group.materialIndex) ? [] : Array.from(index.array.slice(group.start, group.start + group.count))));
  geometry.clearGroups();
  return geometry;
}

const gfsV3271SpacedProfiles = {
  Wellington: {width: 6, gap: .5, counts: [3, 5, 6, 8, 10, 12, 14, 16], cuts: [37.5, 49.5, 61.5]},
  "Wellington Hartford": {width: 6, gap: .5, counts: [3, 5, 6, 8, 10, 12, 14, 16], cuts: [24, 36, 47.875]},
  "Wellington Lattice": {width: 6, gap: .5, counts: [3, 5, 6, 8, 10, 12, 14, 16], cuts: [24, 36, 47.875]},
  "Wellington Windsor": {width: 6, gap: .5, counts: [3, 5, 6, 8, 10, 12, 14, 16], cuts: [24, 36, 47.875]},
  Whitney: {width: 3, gap: 1, counts: [5, 8, 11, 14, 16, 20, 22, 25], cuts: [44, 56, 68]},
  Montgomery: {width: 6, alternate: 1.5, gap: 1, counts: [2, 3, 4, 6, 7, 8, 9, 11], cuts: [44, 56, 68]}
};

function gfsV3271NominalWidth(length, clear) {
  const width = Math.round(length / 12);
  const drawingFinish = [19.5, 31.5, 43.5, 55.5, 67.5, 78.5, 90.5, 102.5][width - 2];
  return Math.abs(length - width * 12) < .001 || Math.abs(clear - drawingFinish) < .001 ? width : 0;
}

function gfsV3271SeatPickets(layout, cut) {
  const first = layout.rails[0], last = layout.rails.at(-1);
  if (!first || first === last) return null;
  const lowerFace = first.y + first.h / 2, upperFace = last.y - last.h / 2;
  const seat = (cut - (upperFace - lowerFace)) / 2;
  return seat > 0 && seat < Math.min(first.h, last.h) ? lowerFace - seat : null;
}

function gfsV3271FieldPickets(layout, sp, height) {
  const profile = gfsV3271SpacedProfiles[sp.cadFamily];
  if (sp.pkHIn || sp.pkBotIn != null || +sp.kickIn > 0 || sp.rails?.length) return;
  const dover = sp.cadFamily === "Kingston Dover" && sp.mode === "solid" && sp.topper === "spindle" &&
    !sp.wood && !layout.overPost && !sp.horiz && layout.bw === 6 && layout.gap < .12;
  const cut = dover ? [16.5, 28.5, 40.5][height - 4] : profile?.cuts[height - 4];
  if ((sp.cadFamily === "Whitney" || sp.cadFamily === "Montgomery") && !sp.cadPk8) return;
  if (!cut || +(sp.boardTIn ?? .875) !== .875) return;
  if (!dover && (sp.wood || sp.mode !== "spaced" || sp.horiz || sp.arch || sp.pkThrough ||
      layout.overPost || (sp.tip && sp.tip !== "flat") ||
      +sp.railHIn !== (profile.width === 6 && !profile.alternate ? 6 : 3.5) ||
      layout.bw !== profile.width || +(sp.altBoardIn || 0) !== (profile.alternate || 0) ||
      +sp.gapIn !== profile.gap)) return;

  const bottom = gfsV3271SeatPickets(layout, cut);
  if (bottom == null) return;
  let boards = layout.boards;
  const clear = layout.bayIn - layout.postIn;
  const nominalWidth = gfsV3271NominalWidth(layout.bayIn, clear);
  const nominalCount = profile?.counts[nominalWidth - 2];
  if (nominalCount) {
    const count = profile.alternate ? nominalCount * 2 + 1 : nominalCount;
    const stockWidth = nominalCount * profile.width + (profile.alternate ? (nominalCount + 1) * profile.alternate : 0);
    if (stockWidth <= clear && count > 1) {
      // Some printed counts and gaps do not fit together between 5 in posts.
      // Keep stock width and the count, and close only the gap needed to fit.
      const gap = Math.min(profile.gap, (clear - stockWidth) / (count - 1));
      let x = (layout.bayIn - stockWidth - gap * (count - 1)) / 2;
      boards = Array.from({length: count}, (_, i) => {
        const alt = Boolean(profile.alternate && i % 2 === 0), w = alt ? profile.alternate : profile.width;
        const cx = x + w / 2;
        x += w + gap;
        return {i, alt, w, cx, u: cx / layout.bayIn};
      });
      layout.n = count;
      layout.gap = gap;
      layout.pitch = profile.width + (profile.alternate || 0) + (profile.alternate ? 2 : 1) * gap;
    }
  }
  layout.bot = bottom;
  layout.rafabFieldCut = true;
  layout.bodyTop = bottom + cut;
  if (!dover) layout.fixedPicketSpacing = true;
  layout.boards = boards.map(board => ({...board, bot: bottom, top: bottom + cut, len: cut}));
}

const gfsV3271ChannelCuts = {
  "Kingston Bedford": 42.6875, "Kingston Traditional": 42.6875,
  "Kingston Concave": 36.9375, "Kingston Victorian": 36.9375, "Kingston Dover": 36.9375,
  "Kingston Hartford": 42.4375, "Kingston Windsor": 42.4375, "Kingston Lattice": 42.4375,
  "Rockport Lattice": 45.4375
};

function gfsV3271ChannelGeometry(cut) {
  const wall = .100, half = 1.5 / 2, leg = .75; // Leg projection is unpublished.
  const outline = [[0, -half], [leg, -half], [leg, -half + wall], [wall, -half + wall],
    [wall, half - wall], [leg, half - wall], [leg, half], [0, half]];
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x * IN, -z * IN)));
  const result = new THREE.ExtrudeGeometry(shape, {depth: cut * IN, bevelEnabled: false});
  if (gfsV3271Compact) {
    const sides = result.groups[1];
    result.setDrawRange(sides.start, sides.count);
  }
  return result.rotateX(-Math.PI / 2).translate(0, -cut * IN / 2, 0);
}

function gfsV3271Channels(B, run, bay, along, H, sp, layout, leftPost, rightPost, material) {
  const cutAtSix = gfsV3271ChannelCuts[sp.cadFamily];
  if (!cutAtSix || ![4, 5, 6].includes(H) || sp.mode !== "solid" || sp.horiz || layout.overPost ||
      +sp.gapIn !== 0 || layout.bw !== 6 || +(sp.boardTIn ?? .875) > 1.3) return;
  const first = layout.rails[0], last = layout.rails.at(-1);
  if (first === last) return;
  const low = first.y + first.h / 2, high = last.y - last.h / 2;
  const cut = cutAtSix + (H - 6) * 12;
  if (cut > high - low + 1 || cut < 1) return;
  const a = along(bay.a), b = along(bay.b), yaw = -Math.atan2(b.z - a.z, b.x - a.x);
  const offset = ((+sp.railZIn || 0) + (+sp.pkZIn || 0)) * IN;
  const stations = [[bay.a, leftPost, 1], [bay.b, rightPost, -1]].map(([station, size, sign]) => {
    const turn = yaw - along(station).ry;
    const halfPost = size / (2 * Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))));
    return station + sign * halfPost;
  });
  if (stations[1] - stations[0] < 1.5 * IN) return;
  for (const [index, station] of stations.entries()) {
    const p = along(station);
    B.ctx = {kind: "channel", role: "u-channel", run: run.i, bay: bay.i, index};
    B.add("vinyl-u-channel-" + cut, () => gfsV3271ChannelGeometry(cut), material,
      M4(p.x - Math.sin(yaw) * offset, p.y + (low + high) * IN / 2,
        p.z - Math.cos(yaw) * offset, yaw + (index ? Math.PI : 0)));
  }
}

function gfsV3271RailGeometry(height, depth, wall, opening, direction) {
  if (gfsV3271Compact) return gfsV3271OpenBox(new THREE.BoxGeometry(1, 1, 1), [0, 1]);
  const wy = wall / height, wz = wall / depth;
  const a = .5, b = -.5;
  let profile = [[b, b], [a, b], [a, a], [b, a]];
  let internalTop = a - wy;
  if (direction) {
    const slot = opening / depth / 2, throat = Math.min(a - wz, slot + wz);
    const lip = .15 / height, pocket = Math.min(3 / height, .60); // Unpublished profile details.
    profile = [[b, b], [a, b], [a, a], [throat, a], [throat, a - lip], [slot, a - lip],
      [slot, a - pocket], [-slot, a - pocket], [-slot, a - lip], [-throat, a - lip], [-throat, a], [b, a]];
    internalTop = a - pocket - wy;
  }
  const points = coords => coords.map(([z, y]) => new THREE.Vector2(z, direction < 0 ? -y : y));
  const section = new THREE.Shape(points(profile));
  section.holes.push(new THREE.Path(points([[b + wz, b + wy], [b + wz, internalTop],
    [a - wz, internalTop], [a - wz, b + wy]])));
  return new THREE.ExtrudeGeometry(section, {depth: 1, bevelEnabled: false})
    .rotateY(Math.PI / 2).translate(-.5, 0, 0);
}

function gfsV3271FieldRail(sp, face, depth, index, count) {
  const privacy = gfsV3271ChannelCuts[sp.cadFamily];
  const spaced = gfsV3271SpacedProfiles[sp.cadFamily];
  if (sp.wood || sp.horiz || sp.arch || (!privacy && !spaced) || depth < 1.25 || face < 2) return null;
  const wall = face === 3.5 ? .095 : .090;
  const direction = privacy ? (index === 0 ? -1 : index === count - 1 ? 1 : 0) : 0;
  const opening = Math.min(depth - 4 * wall, +(sp.boardTIn ?? .875) + .0625);
  if (opening <= 0) return null;
  return {
    key: [face, depth, wall, opening, direction].join("-"),
    make: () => gfsV3271RailGeometry(face, depth, wall, opening, direction),
  };
}

function gfsV3271RouteFaces(sp, H, run, post, station, neighbors, along, isOpening, width, depth, height) {
  const wall = .15 * IN, clearance = (1 / 32) * IN;
  const faces = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((angle, i) => {
    const onX = i % 2 !== 0;
    return {angle, x: Math.sin(angle), z: Math.cos(angle),
      half: (onX ? width : depth) / 2, span: (onX ? depth - wall * 2 : width) / 2, holes: []};
  });
  const centerX = Math.cos(post.ry), centerZ = Math.sin(post.ry);
  for (const next of neighbors) {
    if (next == null || Math.abs(next - station) < .4 || isOpening((next + station) / 2)) continue;
    const other = along(next), horizontal = Math.hypot(other.x - post.x, other.z - post.z);
    if (horizontal < .4) continue;
    const dx = (other.x - post.x) / horizontal, dz = (other.z - post.z) / horizontal;
    const localX = dx * centerX - dz * centerZ, localZ = dx * centerZ + dz * centerX;
    const sign = Math.sign(next - station);
    // Rail offsets have the same sign on both sides of a straight line post.
    const nx = sign * localZ, nz = -sign * localX;
    const rise = other.y - post.y, slope = run.racked ? rise / horizontal : 0;
    const datum = run.racked ? 0 : rise / 2;
    const offset = (+sp.railZIn || 0) * IN;
    const layout = panelLayout(sp, H, horizontal, false);
    const rails = layout.rails.map(r => ({y: r.y, h: r.h, d: +(sp.railTIn || 2), offset}));
    const topper = window._bpxVinylTopper(sp, H);
    if (topper) {
      const centered = !gfsV3271MatchesTopper(topper, window._bpxCadFamilies[sp.cadFamily]);
      rails.push({y: topper.railY, h: topper.railH, d: topper.railT, offset: centered ? 0 : offset});
    }
    const face = faces.reduce((best, f) =>
      localX * f.x + localZ * f.z > localX * best.x + localZ * best.z ? f : best);
    const advance = localX * face.x + localZ * face.z;
    const uAdvance = localX * face.z - localZ * face.x;
    const crossNormal = nx * face.x + nz * face.z;
    const crossU = nx * face.z - nz * face.x;
    for (const rail of rails) {
      const z0 = rail.offset - rail.d * IN / 2, z1 = rail.offset + rail.d * IN / 2;
      const samples = [z0, z1].flatMap(z => [face.half, face.half - wall].map(w => {
        const x = (w - z * crossNormal) / advance;
        return [x * uAdvance + z * crossU, rail.y * IN + datum + slope * x];
      }));
      const left = Math.min(...samples.map(p => p[0])) - clearance;
      const right = Math.max(...samples.map(p => p[0])) + clearance;
      const halfY = rail.h * IN * Math.hypot(1, slope) / 2;
      const low = Math.min(...samples.map(p => p[1])) - halfY - clearance;
      const high = Math.max(...samples.map(p => p[1])) + halfY + clearance;
      if (left <= -face.span || right >= face.span || low <= 0 || high >= height) return null;
      if (face.holes.some(h => h[0] < right && h[1] > left && h[2] < high && h[3] > low)) return null;
      face.holes.push([left, right, low, high]);
    }
  }
  return faces.some(f => f.holes.length) ? faces : null;
}

function gfsV3271RoutedPostGeometry(faces, height) {
  const wall = .15 * IN;
  const rectangle = (left, right, bottom, top) =>
    [[left,bottom], [right,bottom], [right,top], [left,top]].map(([x,y]) => new THREE.Vector2(x,y));
  const parts = faces.map(face => {
    const span = face.span + (gfsV3271Compact && Math.abs(face.x) > .5 ? wall : 0);
    const outline = new THREE.Shape(rectangle(-span, span, 0, height));
    for (const hole of face.holes) outline.holes.push(new THREE.Path(rectangle(...hole).reverse()));
    const shell = gfsV3271Compact
      ? new THREE.ShapeGeometry(outline).toNonIndexed().translate(0, 0, wall)
      : new THREE.ExtrudeGeometry(outline, {depth: wall, bevelEnabled: false});
    return shell.rotateY(face.angle).translate(face.x * (face.half - wall), 0, face.z * (face.half - wall));
  });
  const geometry = new THREE.BufferGeometry();
  for (const [name, width] of [["position",3], ["normal",3], ["uv",2]]) {
    const attributes = parts.map(part => part.getAttribute(name).array);
    const array = new Float32Array(attributes.reduce((sum, attr) => sum + attr.length, 0));
    let offset = 0;
    for (const attr of attributes) {
      array.set(attr, offset);
      offset += attr.length;
    }
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(array, width));
  }
  for (const part of parts) part.dispose();
  geometry.userData.routeFaces = faces;
  return geometry;
}

function gfsV3271PostRoute(sp, H, run, s, index, stations, along, inHole, wx, wz, postHFt) {
  if (sp.wood || sp.horiz || sp.arch || !["solid", "spaced"].includes(sp.mode) ||
      !(gfsV3271SpacedProfiles[sp.cadFamily] || gfsV3271ChannelCuts[sp.cadFamily]))
    return null;
  const p = along(s);
  let faces = gfsV3271RouteFaces(sp, H, run, p, s, [stations[index - 1], stations[index + 1]],
    along, inHole, wx, wz, postHFt);
  if (!faces) return null;
  let yaw = p.ry;
  if (faces[3].holes.length && !faces.slice(0, 3).some(face => face.holes.length)) {
    // Opposite end posts can share the same instanced shell, rotated in plan.
    faces = faces.map((face, i) => ({...face, holes: faces[(i + 2) % 4].holes}));
    yaw += Math.PI;
  }
  const key = [wx, wz, postHFt, ...faces.flatMap(f => [f.holes.length, ...f.holes.flat()])]
    .map(v => Math.round(v * 1e6 + 1e-7)).join(",");
  return {
    key: "routed-vinyl-post-" + key,
    geometry: () => gfsV3271RoutedPostGeometry(faces, postHFt),
    matrix: M4(p.x, p.y, p.z, yaw),
  };
}

function gfsV3271MatchesTopper(t, reference) {
  const near = (a, b) => Math.abs(a - b) < .001;
  if (!reference?.topper || !near(t.railH, reference.railH) || !near(t.railT, reference.railT) ||
      !near(t.projection, reference.projection || 0)) return false;
  const drawing = reference.topper;
  const clear = drawing.clearOpeningIn ?? drawing.clearOpeningBelowUpperRailIn;
  if (!near(t.railTop - t.railH - t.bottom, clear)) return false;
  if (t.kind === "lattice") return /lattice/.test(drawing.infillShape);
  return !t.round && near(t.picketW, drawing.picketWidthIn) && near(t.picketT, drawing.picketDepthIn) &&
    near(t.gap, drawing.gapIn) && near(t.arch, (drawing.tallestPicketCutLengthIn || 0) - (drawing.shortestPicketCutLengthIn || 0)) &&
    t.stepped === /stepped/.test(drawing.infillShape);
}

function vinylTopperPanel(B, run, bay, along, H, sp, surfPanel) {
  const t = window._bpxVinylTopper(sp, H);
  const reference = window._bpxCadFamilies[sp.cadFamily];
  if (!t || !gfsV3271MatchesTopper(t, reference))
    return gfsV3271LegacyTopperPanel(B, run, bay, along, H, sp, surfPanel);
  const a = along(bay.a), b = along(bay.b);
  const length = Math.hypot(b.x - a.x, b.z - a.z), rise = b.y - a.y;
  const yaw = -Math.atan2(b.z - a.z, b.x - a.x);
  const slope = run.racked ? rise / length : 0;
  const clear = length - (+sp.postIn || 5) * IN;
  const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2, midZ = (a.z + b.z) / 2;
  const normalX = -Math.sin(yaw), normalZ = -Math.cos(yaw);
  const railOffset = (+sp.railZIn || 0) * IN, panelOffset = railOffset + (+sp.pkZIn || 0) * IN;
  const railRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, Math.atan(slope), "YZX"));
  B.ctx = {kind: "topper", role: "rail", run: run.i, bay: bay.i};
  B.add("vinyl-toprail-" + t.railH + "-" + t.railT, () => gfsV3271RailGeometry(t.railH, t.railT, .095, 0, 0),
    B.mats.surface(sp, sp.cRail ?? sp.cPanel),
    new THREE.Matrix4().compose(new THREE.Vector3(midX + normalX * railOffset, midY + t.railY * IN, midZ + normalZ * railOffset),
      railRotation, new THREE.Vector3(Math.hypot(length, slope * length), t.railH * IN, t.railT * IN)));

  const drawing = reference.topper;
  if (clear <= 0) return;
  if (t.kind === "lattice") {
    const opening = t.railTop - t.railH - t.bottom;
    const cut = drawing.latticeCutHeightIn ?? opening + 4; // Wellington cut is unpublished.
    const y = midY + (t.bottom + opening / 2) * IN;
    B.ctx = {kind: "topper", role: "infill", run: run.i, bay: bay.i};
    const panelMatrix = M4(midX + normalX * panelOffset, y, midZ + normalZ * panelOffset, yaw);
    const key = "vinyl-lattice-" + clear + "-" + opening + "-" + slope;
    B.add(key, () => vinylLatticeGeometry(clear, opening * IN, slope), surfPanel, panelMatrix);
    if (gfsV3271Compact) return;
    B.ctx = {kind: "topper", role: "infill-seat", run: run.i, bay: bay.i};
    const half = opening * IN / 2, stockHalf = cut * IN / 2;
    B.add(key + "-seat-" + cut,
      () => vinylLatticeGeometry(clear, opening * IN, slope, {clip: [[-stockHalf, -half], [half, stockHalf]]}),
      surfPanel, panelMatrix);
    return;
  }

  const layout = vinylTopperLayout(sp, t, clear, length);
  const w = t.picketW * IN, d = t.picketT * IN;
  if (clear < w) return;
  const gap = layout.count > 1 ? Math.max(0, Math.min(t.gap * IN, (clear - layout.count * w) / (layout.count - 1))) : 0;
  const used = layout.count * w + (layout.count - 1) * gap;
  const start = (length - used) / 2;
  const cut = drawing.picketCutLengthIn ?? drawing.tallestPicketCutLengthIn;
  // Through-pickets expose their top. Closed toppers distribute the stock
  // behind the two rail faces because Rafab does not dimension each seat.
  const pocket = cut - (t.picketTop - t.bottom);
  const bottom = t.bottom - (t.projection > 0 ? pocket : pocket / 2);
  const top = t.picketTop + (t.projection > 0 ? 0 : pocket / 2);
  for (let i = 0; i < layout.count; i++) {
    const p = along(bay.a + start + w / 2 + i * (w + gap));
    const h = Math.max(.05, (top - layout.drop(i) - bottom) * IN);
    B.ctx = {kind: "topper", role: "picket", run: run.i, bay: bay.i, index: i};
    const through = t.projection > 0;
    B.add("vinyl-top-picket-" + w + "-" + d + "-" + through, () => {
      const geometry = new THREE.BoxGeometry(w, 1, d);
      return gfsV3271Compact ? gfsV3271OpenBox(geometry, through ? [3] : [2, 3]) : geometry;
    }, surfPanel,
      M4(p.x + normalX * panelOffset, p.y + bottom * IN + h / 2, p.z + normalZ * panelOffset, yaw, 1, h, 1));
  }
}

function gfsV3271LegacyTopperPanel(B,run,bay,along,H,sp,surfPanel){
 const t=window._bpxVinylTopper(sp,H);if(!t)return;
 const pa=along(bay.a),pb=along(bay.b),L=Math.hypot(pb.x-pa.x,pb.z-pa.z),yaw=-Math.atan2(pb.z-pa.z,pb.x-pa.x),cy=(pa.y+pb.y)/2;
 const post=(+sp.postIn||5)*IN,clear=Math.max(.05,L-post),drop=pb.y-pa.y,pitch=run.racked?Math.atan2(drop,L):0;
 B.ctx={kind:"topper",role:"rail",run:run.i,bay:bay.i};
 B.add("vinyl-toprail",()=>new THREE.BoxGeometry(1,1,1),B.mats.surface(sp,sp.cRail??sp.cPanel),new THREE.Matrix4().compose(new THREE.Vector3((pa.x+pb.x)/2,cy+t.railY*IN,(pa.z+pb.z)/2),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,pitch,"YZX")),new THREE.Vector3(run.racked?Math.hypot(L,drop):L,t.railH*IN,t.railT*IN)));
 if(t.kind==="lattice"){
  const h=Math.max(.05,(t.railTop-t.railH-t.bottom)*IN),slope=run.racked?drop/L:0;
  B.ctx={kind:"topper",role:"infill",run:run.i,bay:bay.i};
  B.add("vinyl-lattice-"+clear+"-"+h+"-"+slope,()=>vinylLatticeGeometry(clear,h,slope),surfPanel,M4((pa.x+pb.x)/2,cy+t.bottom*IN+h/2,(pa.z+pb.z)/2,yaw));return;
 }
 const layout=vinylTopperLayout(sp,t,clear,L),w=t.picketW*IN,d=t.picketT*IN,g=t.gap*IN,n=layout.count,used=n*w+(n-1)*g,start=(L-used)/2;
 for(let i=0;i<n;i++){const p=along(bay.a+start+w/2+i*(w+g)),top=t.picketTop-layout.drop(i),h=Math.max(.05,(top-t.bottom)*IN);B.ctx={kind:"topper",role:"picket",run:run.i,bay:bay.i,index:i};B.add("vinyl-top-picket-"+t.round+"-"+w+"-"+d,()=>t.round?new THREE.CylinderGeometry(w/2,w/2,1,10):new THREE.BoxGeometry(w,1,d),surfPanel,M4(p.x,p.y+t.bottom*IN+h/2,p.z,p.ry,1,h,1));}
}
function vinylTopperGate(B,leaf,X,sp,H,x0,lw,sW,rise,surfPanel){
 const t=window._bpxVinylTopper(sp,H);if(!t)return;
 const clear=Math.max(.05,lw-2*sW),cx=x0+lw/2;
 const tag=(m,role,index=0)=>{m.castShadow=m.receiveShadow=true;m.userData.selectable=true;m.userData.parts=[{kind:"topper",role,index,gate:true}];leaf.add(m);return m;};
 const rail=new THREE.Mesh(new THREE.BoxGeometry(clear+2*IN,t.railH*IN,t.railT*IN),B.mats.surface(sp,sp.cRail??sp.cPanel));rail.position.set(X(cx),t.railY*IN+rise,0);tag(rail,"rail");
 if(t.kind==="lattice"){
  const h=Math.max(.05,(t.railTop-t.railH-t.bottom)*IN),mesh=new THREE.Mesh(vinylLatticeGeometry(clear,h),surfPanel);mesh.position.set(X(cx),t.bottom*IN+h/2+rise,0);tag(mesh,"infill");return;
 }
 const w=t.picketW*IN,d=t.picketT*IN,g=t.gap*IN,n=Math.max(1,Math.floor((clear+g)/(w+g))),used=n*w+(n-1)*g,start=x0+sW+(clear-used)/2;
 for(let i=0;i<n;i++){const top=t.picketTop-vinylTopperDrop(t,i,n),h=Math.max(.05,(top-t.bottom)*IN),geo=t.round?new THREE.CylinderGeometry(w/2,w/2,h,10):new THREE.BoxGeometry(w,h,d),mesh=new THREE.Mesh(geo,surfPanel);mesh.position.set(X(start+w/2+i*(w+g)),t.bottom*IN+h/2+rise,0);tag(mesh,"picket",i);}
}

// Reflect only an explicitly reversed wood face. Run identities, stations,
// quantities and source sketches are retained. Unspecified faces are untouched.
function buildWoodFacing(B, run, opts, build, THREE) {
  const edges=[];
  for(let i=0;i<run.pts.length-1;i++) {
    const a=run.pts[i],b=run.pts[i+1],dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz;
    if(L2>1e-8)edges.push({a,dx,dz,L2,i,flip:run.woodFinishedSides[i]===-1});
  }
  function reflection(point,axis,hint3152) {
    let best=null,distance=Infinity;if(hint3152!=null){const _e=edges.find(q=>q.i===hint3152);if(_e){best=_e;distance=-1}}
    for(const edge of edges){if(axis&&Math.abs((axis.x*edge.dx+axis.z*edge.dz)/Math.sqrt(edge.L2))<.999)continue;const t=Math.max(0,Math.min(1,((point.x-edge.a.x)*edge.dx+(point.z-edge.a.z)*edge.dz)/edge.L2));const d=(point.x-edge.a.x-t*edge.dx)**2+(point.z-edge.a.z-t*edge.dz)**2;if(d<distance){distance=d;best=edge;}}
    if(!best?.flip)return null;
    const L=Math.sqrt(best.L2),nx=-best.dz/L,nz=best.dx/L,k=nx*best.a.x+nz*best.a.z;
    return new THREE.Matrix4().set(1-2*nx*nx,0,-2*nx*nz,2*k*nx,0,1,0,0,-2*nx*nz,0,1-2*nz*nz,2*k*nz,0,0,0,1);
  }
  const localFlip=new THREE.Matrix4().makeScale(1,1,-1);
  function mirroredGeometry(factory){
    const geometry=factory().clone();geometry.applyMatrix4(localFlip);
    // A local reflection also reverses winding; restore front-facing triangles.
    if(geometry.index){const a=geometry.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t;}geometry.index.needsUpdate=true;}
    else for(const attribute of Object.values(geometry.attributes)){const a=attribute.array,n=attribute.itemSize;for(let i=0;i<attribute.count;i+=3)for(let j=0;j<n;j++){const t=a[(i+1)*n+j];a[(i+1)*n+j]=a[(i+2)*n+j];a[(i+2)*n+j]=t;}attribute.needsUpdate=true;}
    return geometry;
  }
  const proxy=Object.create(B),group=Object.create(B.group);
  proxy.group=group;
  proxy.add=function(key,factory,material,matrix,...rest){
    const reflect=reflection(new THREE.Vector3().setFromMatrixPosition(matrix),null,this.ctx&&this.ctx.edge3152);
    return B.add.call(this,reflect?key+'|wood-face-reversed':key,reflect?()=>mirroredGeometry(factory):factory,material,reflect?reflect.multiply(matrix.clone()).multiply(localFlip):matrix,...rest);
  };
  group.add=function(...objects){
    for(const object of objects){object.updateMatrixWorld(true);const reflect=reflection(object.position,{x:Math.cos(object.rotation.y),z:-Math.sin(object.rotation.y)});if(reflect){
      // Face and swing are independent. Counter the reflection of the moving
      // gate groups so the saved opening direction stays on the same yard side.
      object.traverse(child=>{if(child!==object&&child.isGroup)child.rotation.y=-child.rotation.y;});
      object.applyMatrix4(reflect);
    }}
    return B.group.add(...objects);
  };
  return build(proxy,run,{...opts,__woodFacingApplied:true});
}

function buildDrivenWood(B,run,opts,build,THREE){
 const sp=run.spec,length=Number(sp.pipeLengthFt??8),embed=Number(sp.embedmentIn??48)/12;
 if(!(length>embed&&length<=16&&embed>0&&embed<=8))throw Error('Check driven pipe length and embedment.');
 const diameter=2.375/12,wall=.154/12,pipeTop=length-embed;
 const proxy=Object.create(B),tops=new Map();
 const steel=B.mats.surface({mode:'chain',wood:false},0xb8c5ce);
 const pipeGeometry=()=>new THREE.CylinderGeometry(diameter/2,diameter/2,1,20,1,true);
 proxy.add=function(key,factory,material,matrix,...rest){
  const ctx=this.ctx||{};
  if(ctx.kind==='cap')return; // Box framing has no solid-post decorative cap.
  if(ctx.kind==='post'||ctx.kind==='gatepost'){
   const p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();matrix.decompose(p,q,scale);const ground=p.y-scale.y/2;
   const put=(kind,label,x,y,z,sx,sy,sz,mat,geo)=>{
    const offset=new THREE.Vector3(x,y,z).applyQuaternion(q).add(new THREE.Vector3(p.x,ground,p.z));
    const context=this.ctx;this.ctx={...ctx,kind};B.add.call(this,label,geo,mat,new THREE.Matrix4().compose(offset,q,new THREE.Vector3(sx,sy,sz)));this.ctx=context;
   };
   put('steelpost','driven-pipe',0,pipeTop/2,0,1,pipeTop,1,steel,pipeGeometry);
   put('foundation','driven-embedment',0,-embed/2,0,1,embed,1,steel,pipeGeometry);
   // Two nominal 2x4s (1.5 x 3.5 actual) and one 5.5-inch picket form a U box.
   for(const sign of [-1,1])put('postbox','box-side',sign*2/12,scale.y/2,0,1.5/12,scale.y,3.5/12,material,()=>new THREE.BoxGeometry(1,1,1));
   put('postbox','box-picket',0,scale.y/2,-(1.75+.3125)/12,5.5/12,scale.y,.625/12,material,()=>new THREE.BoxGeometry(1,1,1));
   // Separate annular rim makes the hollow SCH 40 pipe visible with boxes hidden.
   put('hardware','pipe-rim',0,pipeTop,0,1,1,1,steel,()=>{const g=new THREE.RingGeometry(diameter/2-wall,diameter/2,20);g.rotateX(-Math.PI/2);return g;});return;
  }
  if(ctx.kind==='rail'&&sp.flatTopRail===true){
   const key=String(ctx.bay),previous=tops.get(key);
   if(!previous||ctx.yIn>previous.ctx.yIn)tops.set(key,{ctx:{...ctx},matrix:matrix.clone(),material});
  }
  return B.add.call(this,key,factory,material,matrix,...rest);
 };
 const result=build(proxy,run,{...opts,__drivenWoodApplied:true});
 for(const {ctx,matrix,material}of tops.values()){
  const p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();matrix.decompose(p,q,scale);
  p.y+=scale.y/2+.75/12;scale.y=1.5/12;scale.z=3.5/12;
  const prior=B.ctx;B.ctx={...ctx,kind:'rail',railIndex:3,flatTop:true};B.add('fourth-flat-rail',()=>new THREE.BoxGeometry(1,1,1),material,new THREE.Matrix4().compose(p,q,scale));B.ctx=prior;
 }
 return result;
}

function fitPrivacyGateBoards(layout, spec, spanFt) {
  if (!gfsV3276BoardedWood(spec) || spec.horiz || spec.mode !== 'solid' || Math.abs(+spec.gapIn || 0) > .02) return;
  const span = spanFt * 12;
  const count = Math.ceil(span / layout.bw - 1e-7);
  const boards = gfsV3273FitBoards(layout, spec, 0, span, count, topDropIn);
  if (boards) Object.assign(layout, {boards, n: boards.length, fittedPrivacyGate: true});
}

function gfsV3273FitBoards(layout, spec, first, last, count, topDropIn) {
  const span = last - first;
  if (!(span > 0) || count < 1) return null;
  const width = Math.min(layout.bw, span);
  const boards = [];
  const put = (cx, w) => {
    const u = Math.min(1, Math.max(0, cx / layout.bayIn));
    const top = layout.bodyTop - topDropIn(spec, u);
    boards.push({
      i: boards.length, cx, w, u, top, bot: layout.bot,
      len: Math.max(1, top - layout.bot), back: false, rip: w < layout.bw - 0.001,
    });
  };

  // Use the existing stock count. The previous layout is still needed for joint
  // positions where there is insufficient stock to fill the exact end extents.
  if (span > count * width + 0.001 || span < count * width / 2) return null;
  let full = Math.min(count, Math.floor(span / width + 1e-7));
  let cutCount = count - full;
  let remainder = span - full * width;
  while (cutCount > 0 && remainder < cutCount * width / 2) {
    full--;
    cutCount++;
    remainder += width;
  }
  const cut = cutCount ? remainder / cutCount : 0;
  for (let i = 0; i < full; i++) put(first + (i + 0.5) * width, width);
  for (let i = 0; i < cutCount; i++) put(last - (cutCount - i - 0.5) * cut, cut);
  return boards;
}
function gfsV3273NailHead(THREE, builder, material, point, x, y, face, run, bay, edge, role, index, side = 1) {
  const rail = role === 'railNail';
  const radius = (rail ? 0.11 : 0.085) / 12;
  const thickness = 0.022 / 12;
  const nx = -Math.sin(point.ry);
  const nz = -Math.cos(point.ry);
  const outer = face + side * thickness / 2;
  const center = new THREE.Vector3(point.x + Math.cos(point.ry) * x + nx * outer,
    y, point.z - Math.sin(point.ry) * x + nz * outer);
  const aim = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(side * nx, 0, side * nz));
  builder.ctx = { kind: 'fastener', role, lengthIn: rail ? 3 : 1.75, run, bay, edge3152: edge, index };
  // The head sits on the surface, so the buried underside needs no faces.
  builder.add(role, () => new THREE.ConeGeometry(radius, thickness, 8, 1, true),
    material, new THREE.Matrix4().compose(center, aim, new THREE.Vector3(1, 1, 1)));
}
function gfsV3273LatticeBand(THREE, B, start, end, offset, y, band, slope, material, part, latticeGeometry, grainAlongX) {
  const frame = 1.5 / 12;
  const depth = 3.5 / 12;
  const width = Math.hypot(end.x - start.x, end.z - start.z);
  if (width < 0.1) return;
  const clear = band - 2 * frame;
  const yaw = -Math.atan2(end.z - start.z, end.x - start.x);
  const x = (start.x + end.x) / 2 - Math.sin(yaw) * offset;
  const z = (start.z + end.z) / 2 - Math.cos(yaw) * offset;
  const y0 = (start.y + end.y) / 2 + y;
  const key = [width, band, slope].map(n => n.toFixed(4)).join('-');
  const matrix = dy => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y0 + dy, z);
  B.ctx = { ...part, role: 'infill' };
  B.add('wlat-' + key, () => latticeGeometry(width, clear, slope, { pitch: 0.4, strip: 1.5 / 12, depth: 0.19 / 12 }),
    material, matrix(band / 2));
  B.ctx = { ...part, role: 'rail', index: 0 };
  const frameGeometry = () => {
    const box = grainAlongX(new THREE.BoxGeometry(width, frame, depth), width / 2.4);
    const shear = new THREE.Matrix4().set(1, 0, 0, 0, slope, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    return box.applyMatrix4(shear);
  };
  const frameKey = 'wlatFrame-' + key;
  B.add(frameKey, frameGeometry, material, matrix(frame / 2));
  B.ctx = { ...part, role: 'rail', index: 1 };
  B.add(frameKey, frameGeometry, material, matrix(band - frame / 2));
}
/*gfsV3152Wood*/function gfsV3152FaceIn(sp){if(!sp||!sp.wood||/^(split|ranch)$/.test(sp.mode||"")||sp.horiz||sp.noDig||sp.woodSupport==="driven-box")return 0;const t=+sp.railTIn>0?+sp.railTIn:3.5,h=+sp.railHIn>0?+sp.railHIn:1.5;return((+sp.postIn>0?+sp.postIn:3.5)+(sp.railFlat?t:Math.min(t,h)))/2}function gfsV3152Slip(sp){return!!(sp&&sp.wood&&sp.horiz&&sp.pkOverPost==="between")}function buildRun(B,run,opts){
  if (run.poolCode?.enabled === true && !run.poolLayout) {
    const preview = poolBarrierRun(run,run.poolCode,run.poolSwings);
    const checks = B.group.userData.poolChecks ||= [];
    checks.push({run:run.i, style:run.styleName, height:preview.h, ...preview.poolLayout, gates:[]});
    preview.poolLayout.check = checks.at(-1);
    const result = buildRun(B,preview,opts);
    for (const key of ['postCount','bays','bayFt','bayMaxFt']) run[key] = preview[key];
    return result;
  }
  const privacy = run.spec;
  // Match the obsolete 4 ft PT layout by its three saved dimensions.
  if (run.styleName === 'Standard Privacy 4ft (PT)' && +run.h === 4 && gfsV3273DugPrivacy(privacy)
      && privacy.mode === 'solid' && +privacy.boardIn === 7.375 && +privacy.gapIn === .36
      && privacy.pkBotIn != null && +privacy.pkBotIn === 0) {
    run = {...run, spec: {...privacy, boardIn: 5.5, gapIn: 0, pkBotIn: .5}};
  }
  /* V3-274 King Plus pipe */
  if (!opts?.kingPlusPipe && run.spec?.wood && run.spec.noDig && run.spec.woodSupport !== "driven-box"
    && !/^(split|ranch)$/.test(run.spec.mode)) {
    const proxy = Object.create(B);
    const groundAt = run._gfsSh?.ground || window.__gfsGy;
    const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
    proxy.add = function (key, geometry, material, matrix, ...rest) {
      const part = this.ctx;
      const type = part?.kind === "post" ? String(key).split("|", 1)[0] : null;
      if (type !== "ndpipe" && type !== "gfsStub") {
        return B.add.call(this, key, geometry, material, matrix, ...rest);
      }
      if (type === "gfsStub") return;
      matrix.decompose(position, rotation, scale);
      const ground = groundAt?.(position.x, position.z);
      // On a run with no ground sampler, the bottom of the original pipe is at the post station's grade.
      position.y = Number.isFinite(ground) ? ground : position.y - scale.y / 2;
      // Keep the 2 3/8 in diameter drawn by the post builder.
      scale.y = 96 * IN;
      this.ctx = {...part, role: "king-plus-pipe"};
      try {
        return B.add.call(this, key, geometry, material, matrix.compose(position, rotation, scale), ...rest);
      } finally {
        this.ctx = part;
      }
    };
    return buildRun(proxy, run, {...opts, kingPlusPipe: true});
  }
if(!opts?.__woodFacingApplied&&run.spec?.wood&&run.woodFinishedSides?.includes(-1))return buildWoodFacing(B,run,opts,buildRun,THREE);if(!opts?.__drivenWoodApplied&&run.spec?.wood&&run.spec.woodSupport==="driven-box"&&!/^(split|ranch)$/.test(run.spec.mode||""))return buildDrivenWood(B,run,opts,buildRun,THREE);const runSpec=slipfenceModelSpec(run.styleName,run.spec,run.h);const _s3152=withStyleFinishes(resolveRanchModelSpec(runSpec,run.styleName,runSpec,run.h),run.styleName),_f3152=gfsV3152FaceIn(_s3152),_slip3152=gfsV3152Slip(_s3152);const sp=_f3152?Object.assign({},_s3152,{railZIn:Math.max(+_s3152.railZIn||0,_f3152)}):_slip3152&&!(+_s3152.secFt>0)?Object.assign({},_s3152,{secFt:75/12}):_s3152;let _e3152=null;const H=run.h;const ranchShape=ranchModelGeometry(sp,H);const ranchSized=!!ranchShape;const mats2=B.mats;const pts=run.pts;if(!pts||pts.length<2)return;const surfPanel=mats2.surface(sp,sp.cPanel);const surfRail=mats2.surface(sp,sp.cRail??sp.cPanel);const surfPost=mats2.surface(_slip3152?{mode:"alu",wood:false}:sp,sp.cPost);const surfAcc=mats2.surface(sp,sp.cAccent!=null?sp.cAccent:sp.cPanel);const screwMat=mats2.screw(4867132);const aluminumPlan = window.gfsAluminumFieldLayout(sp, H, run.styleName);
const fieldSpec = aluminumPlan ? {
  ...sp, rails: aluminumPlan.rails, railHIn: aluminumPlan.railHeight,
  postIn: sp.postIn || (aluminumPlan.lifeGard ? 2.5 : 2)
} : sp;
const dd=window.GFS&&window.GFS.bpxDefaults?window.GFS.bpxDefaults(fieldSpec,H):{};const secFt=sp.mode==="alu"?ALUMINUM_SECTION_FT:(ranchSized?(+sp.secFt>0?+sp.secFt:8):dd.secFt)||(sp.mode==="chain"?10:sp.mode==="split"||sp.mode==="ranch"?10:sp.mode==="alu"?6:8);const postIn=(ranchSized?(+sp.postIn>0?+sp.postIn:3.5):dd.postIn)||(sp.mode==="alu"?2:sp.wood?3.5:sp.mode==="chain"?2.4:5);const capTop=sp.topper==="cap";let postHFt=window._bpxIsVinyl(sp)?window._bpxVinylPostTopIn(sp,H)/12:capTop&&!(sp.wood&&sp.postHeightMode==="custom"&&+sp.postHIn>0)?bodyTopIn(sp,H)/12:dd.postHIn?dd.postHIn/12:H+(sp.mode==="alu"?.25:.35);if(_slip3152&&runSpec!==run.spec)postHFt=sp.postHIn*IN;else if(_slip3152&&!(+sp.postHIn>0)){const _b=Math.max(1.5,+sp.kickIn||0),_w=+sp.boardIn||5.5;postHFt=(_b+Math.max(1,Math.round((bodyTopIn(sp,H)-_b)/_w))*_w+3)*IN}
if(sp.supportTopCourse)postHFt=Math.max(postHFt,horizontalWoodLayout(sp,panelLayout(sp,H,secFt)).top);
const segs=[];let total=0;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<.4)continue;segs.push({a,b,L,ry:-Math.atan2(b.z-a.z,b.x-a.x),s0:total});total+=L}if(!segs.length)return;const gatePostIn=sp.mode==="alu"?aluminumGatePostIn(sp):sp.gPostIn!=null&&+sp.gPostIn>0?+sp.gPostIn:ranchSized?5.5:sp.mode==="split"&&sp.wood&&window.gvSplitPlan?window.gvSplitPlan(sp.railsN||3,sp).gateIn:sp.mode==="split"||sp.mode==="ranch"?3.5:sp.wood?5.5:postIn;const gpw=gatePostIn*IN;const _gfsGP=(w,dbl)=>sp.mode==="chain"?(sp.clGateIn!=null?+sp.clGateIn:dbl||w>6?2.875:2.375)*IN:sp.mode==="ranch"&&!ranchSized?(window._bpxIsVinyl(sp)?(+sp.postIn||5)*IN:.42):gpw;const holes=modelGateOpenings(run.gates,segs,total,_gfsGP);const inHole=s=>holes.some(h=>s>h.a+.02&&s<h.b-.02);const along=s=>{let seg=segs[segs.length-1];for(const g of segs){if(s<=g.s0+g.L){seg=g;break}}const t=Math.max(0,Math.min(1,(s-seg.s0)/seg.L));const x=seg.a.x+(seg.b.x-seg.a.x)*t;const z=seg.a.z+(seg.b.z-seg.a.z)*t;const y=(seg.a.y||0)+((seg.b.y||0)-(seg.a.y||0))*t;return{x,z,y,ry:seg.ry}};const postStations=sp.mode==="alu"?aluminumPostStations(total,segs,holes).filter(s=>!inHole(s)||holes.some(h=>Math.abs(s-h.a)<.03||Math.abs(s-h.b)<.03)):modelPostStations(sp,total,segs,holes,secFt,inHole);
const vinylLayouts = new Map();
if (window._bpxIsVinyl(sp) && !window._bpxVinylHasCustomPostHeight(sp)) {
  let finishedTop = -Infinity;
  for (let i = 1; i < postStations.length; i++) {
    const a = postStations[i-1], b = postStations[i], length = b-a;
    if (length < .4 || inHole((a+b)/2)) continue;
    if (!vinylLayouts.has(length)) vinylLayouts.set(length, vinylFieldLayout(sp, H, length, run.styleName));
    finishedTop = Math.max(finishedTop, vinylFieldFinishTopIn(sp, H, vinylLayouts.get(length), run.styleName));
  }
  if (Number.isFinite(finishedTop)) postHFt = vinylPostTopFromFinish(sp, finishedTop) * IN;
}
const pw=postIn*IN;const isGatePost=s=>holes.some(h=>Math.abs(s-h.a)<.03||Math.abs(s-h.b)<.03);
const splitPlan = sp.wood && sp.mode === "split" ? window.gvSplitPlan(sp.railsN || 3, sp) : null;
const splitPosts = new Map();
if (splitPlan) for (const [index, station] of postStations.entries()) {
  const p = along(station);
  const gate = isGatePost(station);
  const end = index === 0 || index === postStations.length - 1;
  const before = index > 0 && !holes.some(h => Math.abs(h.b-station) < .03);
  const after = index < postStations.length - 1 && !holes.some(h => Math.abs(h.a-station) < .03);
  const incoming = along(Math.max(0, station-.005)).ry;
  const outgoing = along(Math.min(total, station+.005)).ry;
  const d = outgoing-incoming;
  const corner = before && after && Math.abs(Math.atan2(Math.sin(d),Math.cos(d))) > .035;
  const through = before && after && !corner;
  const kind = gate ? "gate" : corner ? "corner" : end ? "end" : "line";
  const size = gate ? [gatePostIn, gatePostIn] : [splitPlan[kind+"AlongIn"], splitPlan[kind+"AcrossIn"]];
  const faces = [];
  if (before) faces.push(incoming+Math.PI);
  if (after) faces.push(outgoing);
  splitPlan.__k3222 = kind;
  const joint = splitPostJoint(splitPlan, p, p.ry, size, faces, through, IN);
  joint.incoming = before ? joint.slots[0] : null;
  joint.outgoing = after ? joint.slots[joint.slots.length-1] : null;
  Object.assign(joint, { size, gate, end, corner });
  splitPosts.set(station, joint);
}
const splitPostMaterial = splitPlan?.kind === "sawn"
  ? B.mats.surface(sp, new THREE.Color(sp.cPost ?? sp.cPanel ?? 0x886b44).multiplyScalar(.65).getHex())
  : surfPost;
const CL=sp.mode==="chain"?(()=>{const rr=(sp.clRailIn!=null?+sp.clRailIn:1.375)*IN/2,lr=(sp.clLineIn!=null?+sp.clLineIn:1.625)*IN/2,clear=(sp.clBotIn!=null?+sp.clBotIn:2)*IN,fh=chainV3281.height(sp,H),top=clear+fh;return{rr,lr,clear,fh,top,railY:top-.5*IN-rr,railOut:lr-rr+(+sp.railZIn||0)*IN,fabricOut:lr+(+sp.railZIn||0)*IN+.04*IN}})():null;const chainStation=s=>{const first=s<.03,last=total-s<.03,atA=holes.some(h=>Math.abs(s-h.a)<.03),atB=holes.some(h=>Math.abs(s-h.b)<.03),before=along(Math.max(0,s-.05)),after=along(Math.min(total,s+.05)),corner=!first&&!last&&Math.abs(Math.atan2(Math.sin(after.ry-before.ry),Math.cos(after.ry-before.ry)))>.035;const gate=atA||atB,term=first||last||gate||corner,dirs=[];if(!last&&!atA)dirs.push(1);if(!first&&!atB)dirs.push(-1);const radius=(gate?(sp.clGateIn!=null?+sp.clGateIn:holes.some(h=>(Math.abs(s-h.a)<.03||Math.abs(s-h.b)<.03)&&(h.double||h.clear>6))?2.875:2.375):term?(sp.clTermIn!=null?+sp.clTermIn:2.375):(sp.clLineIn!=null?+sp.clLineIn:1.625))*IN/2;return{first,last,gate,corner,term,dirs,radius}};const chainPoint=(s,out,height)=>{const p=along(s);return new THREE.Vector3(p.x-Math.sin(p.ry)*out,p.y+height,p.z-Math.cos(p.ry)*out)};const chainAxis=(s,dr=1)=>{const a=along(Math.max(0,s-.02)),b=along(Math.min(total,s+.02));return new THREE.Vector3(b.x-a.x,b.y-a.y,b.z-a.z).normalize().multiplyScalar(dr)};const chainAdd=(key,fn,matrix)=>B.add(key+"_"+(surfPost.uuid||sp.cPost)+"_"+[CL.rr,CL.lr,sp.clTermIn,sp.clGateIn].join("_"),fn,surfPost,matrix);const chainPipe=(key,a,b,r,open=false)=>{const v=b.clone().sub(a),len=v.length();if(len<1e-6)return;chainAdd(key,()=>new THREE.CylinderGeometry(1,1,1,20,1,open),new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()),new THREE.Vector3(r,len,r)))};postStations.forEach((s,idx)=>{const gatePost=isGatePost(s);B.ctx={kind:gatePost?"gatepost":"post",run:run.i,index:idx,at:s};B.routedPost=gfsV3271PostRoute(sp,H,run,s,idx,postStations,along,inHole,gatePost?gpw:pw,pw,postHFt);const p=along(s);const gy2=p.y;if(sp.mode==="chain"){const cs=chainStation(s),r=cs.radius,term=cs.term,axis=chainAxis(s),slopeCos=Math.hypot(axis.x,axis.z),postTop=p.y+(term?CL.top+2*IN:Math.min(CL.top-2*IN,CL.railY-(CL.rr+.2*IN)/Math.max(.2,slopeCos)));B.ctx={kind:term?"termpost":"linepost",run:run.i,index:idx,at:s,gate:cs.gate,corner:cs.corner};chainAdd("cpost"+(term?"T":"L"),()=>new THREE.CylinderGeometry(1,1,1,20,1),M4(p.x,p.y+(postTop-p.y)/2,p.z,0,r,postTop-p.y,r));if(term){B.ctx={kind:"cap",run:run.i,index:idx,at:s};chainAdd("ccapTs",()=>new THREE.CylinderGeometry(1,1,1,24,1),M4(p.x,postTop+.375*IN,p.z,0,r*1.1,.75*IN,r*1.1));chainAdd("ccapT",()=>new THREE.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI/2),M4(p.x,postTop+.75*IN,p.z,0,r*1.1,r*1.1,r*1.1));const nBands=sp.clTensionBands!=null?Math.max(2,Math.round(sp.clTensionBands)):Math.max(2,Math.round(CL.fh)-1),nBrace=sp.clBraceBands!=null?Math.max(1,Math.round(sp.clBraceBands)):1;cs.dirs.forEach((dr,di)=>{const hd=along(Math.max(0,Math.min(total,s+dr*.05))).ry,dir=new THREE.Vector3(Math.cos(hd),0,-Math.sin(hd)).multiplyScalar(dr),ta=Math.max(0,Math.min(total,s+dr*(r+.2*IN))),tb=chainPoint(ta,CL.fabricOut,CL.clear+CL.fh/2);B.ctx={kind:"tensionbar",run:run.i,index:idx*2+di,at:s};chainAdd("ctbar",()=>new THREE.BoxGeometry(1,1,1),M4(tb.x,tb.y,tb.z,hd,.055,CL.fh,.028));const bandPitch=CL.fh/nBands;
const bandAdjustment=sp.clTensionBands==null?Math.min(bandPitch,15*IN)-bandPitch:0;
for(let bi=0;bi<nBands;bi++){
const bandShift=(bi-(nBands-1)/2)*bandAdjustment;
const yy=p.y+CL.clear+CL.fh*(bi+.5)/nBands+di*1.1*IN;B.ctx={kind:"tensionband",run:run.i,index:idx*20+di*10+bi,at:s};chainAdd("ctband",()=>new THREE.CylinderGeometry(1,1,1,20,1,true),M4(p.x,yy+bandShift,p.z,0,r*1.1,.085,r*1.1));const end=chainPoint(ta,CL.fabricOut,CL.clear+CL.fh*(bi+.5)/nBands+di*1.1*IN),from=new THREE.Vector3(p.x,yy,p.z);from.y+=bandShift;end.y+=bandShift;chainPipe("ctbandtab",from,end,.07*IN);}const base=chainPoint(s+dr*.001,CL.railOut,CL.railY),delta=chainAxis(Math.max(0,Math.min(total,s+dr*.025)),dr),cupA=base.clone().addScaledVector(delta,r+.12*IN),cupB=base.clone().addScaledVector(delta,r+1.7*IN);B.ctx={kind:"railend",run:run.i,index:idx*2+di,at:s};chainPipe("crailend",cupA,cupB,CL.rr+.10*IN,true);chainPipe("crailendback",cupA.clone().addScaledVector(delta,-.06*IN),cupA,CL.rr+.10*IN);chainPipe("crailendtab",new THREE.Vector3(p.x,base.y,p.z),cupA,.12*IN);});for(let bi=0;bi<nBrace;bi++){B.ctx={kind:"braceband",run:run.i,index:idx*10+bi,at:s};chainAdd("cbband",()=>new THREE.CylinderGeometry(1,1,1,20,1,true),M4(p.x,p.y+CL.railY-bi*.55,p.z,0,r*1.15,.11,r*1.15));}}else{const center=chainPoint(s,CL.railOut,CL.railY),tube=.13*IN,hole=CL.rr+.12*IN,torusR=hole+tube;B.ctx={kind:"loopcap",run:run.i,index:idx,at:s};chainAdd("ccapL",()=>new THREE.TorusGeometry(torusR,tube,10,28),new THREE.Matrix4().compose(center,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),axis),new THREE.Vector3(1,1,1)));chainAdd("ccapLb",()=>new THREE.CylinderGeometry(1,1,1,20),M4(p.x,postTop+.325*IN,p.z,0,r*1.1,.65*IN,r*1.1));for(let y=CL.clear+6*IN;y<CL.top-4*IN;y+=12*IN){B.ctx={kind:"fabrictie",run:run.i,index:idx,at:s};chainAdd("cposttie",()=>new THREE.TorusGeometry(1,.035,6,16),new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y+y,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,0)),new THREE.Vector3(r+.04*IN,r+.04*IN,r+.04*IN)));
const tieEnd=CL.clear+chainV3281.strandHeight(sp,CL.fh,s,y-CL.clear);
chainPipe("cpostclip",chainPoint(s,r+.04*IN,y),chainPoint(s,CL.fabricOut,tieEnd),.04*IN)}}}else if (splitPlan) {
  const joint = splitPosts.get(s);
  const round = joint.round;
  const height = (splitPlan.postAboveIn + (joint.gate ? (round ? 2 : 4) : 0)) * IN;
  B.ctx = {kind: joint.gate ? "gatepost" : joint.end || joint.corner ? "termpost" : "post",
    run: run.i, index: idx, at: s, end: joint.end, corner: joint.corner};
  B.add("spost:" + run.i + ":" + idx, () => splitPostGeometry(joint, height),
    splitPostMaterial, M4(p.x, gy2, p.z, p.ry));
  const _t3222 = splitPlan.postTop && splitPlan.postTop !== "flat" ? splitPlan.postTop : "";
  const cap = () => _t3222 ? window.gfsV3222.cap(THREE, _t3222, round) : round ? new THREE.CylinderGeometry(.37,.5,1,28,1) : new THREE.BoxGeometry(1,1,1);
  B.ctx = {kind:"cap", run:run.i, index:idx};
  B.add("splitPostCap:" + splitPlan.kind, cap, splitPostMaterial,
    M4(p.x, gy2+height+(_t3222 ? 0 : .035), p.z, p.ry, joint.size[0]*IN, _t3222 ? window.gfsV3222.capH(_t3222) : .07, joint.size[1]*IN));
} else if(ranchSized){
  const along = (gatePost ? gatePostIn : postIn)*IN;
  const across = (gatePost && +sp.gPostIn>0 ? gatePostIn : postIn)*IN;
  const height = +sp.postHIn>0 ? postHFt : (Math.max(H*12,Math.max(...ranchShape.railsIn)+ranchShape.faceIn/2)+4)*IN;
  B.add("rpost-sized",()=>new THREE.BoxGeometry(1,1,1),surfPost,
    M4(p.x,gy2+height/2,p.z,p.ry,along,height,across));
} else if(sp.mode==="ranch"&&!isMidlandRanch(sp,run.styleName)){B.add(ranchSized?"rpost-sized-"+(gatePost?gatePostIn:sp.postIn):window._bpxIsVinyl(sp)?"rpostV"+(+sp.postIn||5):"rpost",()=>new THREE.BoxGeometry(ranchSized?(gatePost?gatePostIn:sp.postIn)*IN:window._bpxIsVinyl(sp)?(+sp.postIn||5)*IN:.42,1,ranchSized?(gatePost?gatePostIn:sp.postIn)*IN:window._bpxIsVinyl(sp)?(+sp.postIn||5)*IN:.34),surfPost,M4(p.x,gy2+(ranchSized?postHFt:window._bpxIsVinyl(sp)?postHFt:H*.95)/2,p.z,p.ry,1,ranchSized?postHFt:window._bpxIsVinyl(sp)?postHFt:H*.95,1))}else{const midland=isMidlandRanch(sp,run.styleName),wz=midland?(+sp.postIn||5)*IN:gatePost&&sp.mode==="alu"?gpw:pw,wx=gatePost&&!midland?gpw:wz;if(sp.noDig&&sp.wood&&sp.woodSupport!=="driven-box"){const _g=gatePost?1:0,_nr=(_g?1.4375:1.1875)*IN,_pt=(()=>{try{return sp.kingPlusLattice?H+2.5*IN:panelLayout(sp,H).bodyTop*IN}catch(_){return postHFt}})(),_nh=Math.max(.5,_pt-7.75*IN),_ns=Math.max(.5,_pt-7.5*IN),_nl=2.5*IN,_fh=Math.max(.5,_pt-_nl),_no=((_g?1:2.5)-(+sp.railZIn||0))*IN,_nz=d=>[p.x+Math.sin(p.ry)*d,p.z+Math.cos(p.ry)*d],_nx=d=>[p.x+Math.cos(p.ry)*d+Math.sin(p.ry)*_no,p.z-Math.sin(p.ry)*d+Math.cos(p.ry)*_no],_nc=_nz(_no);B.add("ndpipe",()=>new THREE.CylinderGeometry(1,1,1,18,1),B.mats.galv?B.mats.galv(11121337):surfPost,M4(_nc[0],gy2+_nh/2,_nc[1],p.ry,_nr,_nh,_nr));(_g?[-2.125,2.125]:[2.125]).forEach(o=>{const f=_nz(_no+o*IN);B.add("ndface"+_fh.toFixed(3),()=>picketGeo(5.5*IN,_fh,.75*IN,"dog",{dogIn:sp.dogIn,dogAng:sp.dogAng}),surfPost,M4(f[0],gy2+_nl+_fh/2,f[1],p.ry))});[-2,2].forEach(d=>{const s=_nx(d*IN);B.add("ndside",()=>new THREE.BoxGeometry(1.5*IN,1,3.5*IN),surfPost,M4(s[0],gy2+_ns/2,s[1],p.ry,1,_ns,1))})}else B.add(gatePost?"postG":"post",()=>new THREE.BoxGeometry(1,1,1),surfPost,M4(p.x,gy2+postHFt/2,p.z,p.ry,wx,postHFt,wz));const cap=sp.cap||(sp.mode==="alu"||midland?"flat":!sp.wood?"ne":"");B.ctx={kind:"cap",run:run.i,index:idx};const topY=gy2+postHFt;const over=(sp.mode==="alu"?.1:.14)*IN;const skirt=(key,w,h,y)=>B.add(key+(gatePost?"G":""),()=>new THREE.BoxGeometry(1,1,1),surfPost,M4(p.x,y+h/2,p.z,p.ry,w+wx-wz,h,w));const cw=wz+2*over;const hip=(key,base,h,y)=>B.add(key+(gatePost?"G":""),()=>new THREE.ConeGeometry(Math.SQRT1_2,1,4).rotateY(Math.PI/4),surfPost,M4(p.x,y+h/2,p.z,p.ry,base+wx-wz,h,base));/* V3-295 Rafab photo estimates */
    const rafabCap = window._bpxIsVinyl(sp) && wx === 5*IN && wz === 5*IN;
    if(cap==="flat"){skirt("capFs",cw,1*IN,topY);skirt("capFt",cw-.3*IN,.45*IN,topY+1*IN);skirt("capFb",cw-.9*IN,.12*IN,topY+1.45*IN)}else if(cap==="pyr"){const skirtHeight = rafabCap ? 1.15 : 1;
    const capHeight = rafabCap ? 1.7 : 2.5;
    skirt("capPs", cw, skirtHeight*IN, topY);
    hip("capP", cw, (capHeight-skirtHeight)*IN, topY+skirtHeight*IN)}else if(cap==="gothic"){const skirtHeight = rafabCap ? 1.65 : 1;
    const neckHeight = rafabCap ? 2.4 : .5;
    const capHeight = rafabCap ? 9.5 : 5;
    skirt("capGs", cw, skirtHeight*IN, topY);
    skirt("capGb", cw-.4*IN, neckHeight*IN, topY+skirtHeight*IN);
    hip("capGp", cw-.6*IN, (capHeight-skirtHeight-neckHeight)*IN, topY+(skirtHeight+neckHeight)*IN)}else if(cap==="ball"){skirt("capBs",cw,1*IN,topY);skirt("capBp",cw-.5*IN,.75*IN,topY+1*IN);const br=Math.min(pw*.36,1.85*IN);B.add("capBn",()=>new THREE.CylinderGeometry(.55,.75,1,20),surfPost,M4(p.x,topY+2*IN,p.z,p.ry,br,.5*IN,br));B.add("capB",()=>new THREE.SphereGeometry(1,24,18),surfPost,M4(p.x,topY+2.25*IN+br*.92,p.z,p.ry,br,br,br))}else if(cap==="ne"){const bands = rafabCap ? 1.25 : 2.1;
    const capHeight = rafabCap ? 1.8 : 3.85;
    const scale = bands / 2.1;
    skirt("capN1", cw, scale*IN, topY);
    skirt("capN2", cw+.9*IN, .55*scale*IN, topY+scale*IN);
    skirt("capN3", cw+.15*IN, .55*scale*IN, topY+1.55*scale*IN);
    hip("capN4", cw+.15*IN, (capHeight-bands)*IN, topY+bands*IN)}}});const bays=[];for(let i=0;i<postStations.length-1;i++){const a=postStations[i],b=postStations[i+1];if(b-a<.4)continue;if(inHole((a+b)/2))continue;bays.push({a,b,L:b-a,i:bays.length})}run.postCount=postStations.length;run.bays=bays.map(b=>b.L);run.bayFt=bays.length?bays.map(b=>b.L).sort((x,y)=>y-x)[Math.floor(bays.length/2)]:0;run.bayMaxFt=bays.length?Math.max(...bays.map(b=>b.L)):0;const _dir3152=bay=>{const a=along(bay.a),b=along(bay.b),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;let f=1;const g=segs.find(q=>bay.a>=q.s0-.01&&bay.b<=q.s0+q.L+.01),k=g?run.pts.indexOf(g.a):-1;if(k>=0&&run.woodFinishedSides&&run.woodFinishedSides[k]===-1)f=-1;return{ux,uz,nx:uz*f,nz:-ux*f,k,ry:-Math.atan2(dz,dx)}};const _loop3152=bays.length>1&&(()=>{const s=along(bays[0].a),e=along(bays[bays.length-1].b);return Math.hypot(e.x-s.x,e.z-s.z)<.25})();const _nb3152=(bay,end)=>{const j=bays[bay.i+(end?1:-1)];if(j&&Math.abs(end?j.a-bay.b:bay.a-j.b)<.02)return j;if(_loop3152&&(end?bay.i===bays.length-1:bay.i===0))return bays[end?0:bays.length-1];return null};const _kind3152=(bay,end)=>{const j=_nb3152(bay,end);if(!j)return isGatePost(end?bay.b:bay.a)?"gate":"free";const p=_dir3152(bay),q=_dir3152(j);return p.ux*q.ux+p.uz*q.uz>.9994?"line":"corner"};const _ends3152=(bay,hb,hf,free,gate)=>[0,1].map(end=>{const t=_kind3152(bay,end);if(t==="free")return free;if(t==="gate")return gate;if(t==="line")return 0;const j=_nb3152(bay,end),A=_dir3152(end?bay:j),C=_dir3152(end?j:bay),nn=A.nx*C.nx+A.nz*C.nz;if(end){const d=A.ux*C.nx+A.uz*C.nz;if(Math.abs(d)<1e-6)return 0;const v=[hb,hf].map(h=>(hf-h*nn)/d);return Math.min(...v)}const d=C.ux*A.nx+C.uz*A.nz;if(Math.abs(d)<1e-6)return 0;return Math.min(...[hb,hf].map(h=>(h*nn-hb)/d))});const _ext3152=(bay,e)=>{const a=along(bay.a),b=along(bay.b),L=Math.hypot(b.x-a.x,b.z-a.z)||1,P=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,ry:a.ry});return[P(-e[0]/L),P(1+e[1]/L)]};const _p3152=(bay,s)=>{const q=_dir3152(bay);if(s>=bay.a-1e-9&&s<=bay.b+1e-9){const p=along(s);return{x:p.x,y:p.y,z:p.z,ry:q.ry}}const e=along(s<bay.a?bay.a:bay.b),d=s<bay.a?s-bay.a:s-bay.b,x=e.x+q.ux*d,z=e.z+q.uz*d;return{x,z,y:!run.racked&&typeof window.__gfsGy==="function"?window.__gfsGy(x,z):e.y,ry:q.ry}};const bar=(bay,thickFt,heightFt,mat,yOffFn,key,zExtra,geoFn)=>{let pa=along(bay.a),pb=along(bay.b);const _r3152=_e3152||(_f3152&&/^wrail/.test(key)?_ends3152(bay,(sp.railZIn||0)*IN-thickFt/2,(sp.railZIn||0)*IN+thickFt/2,pw/2,gpw/2):null);if(_r3152){const _q=_ext3152(bay,_r3152);pa=_q[0];pb=_q[1]}const dx=pb.x-pa.x,dz=pb.z-pa.z;const L=Math.hypot(dx,dz);if(L<.1)return;const ry=-Math.atan2(dz,dx);const ya=pa.y+yOffFn(0),yb=pb.y+yOffFn(1);const cy=(ya+yb)/2;const rack=run.racked||sp.wood&&sp.mode==="ranch"&&key.startsWith("ranchrail");const pitch=rack?Math.atan2(yb-ya,L):0;const stockPocket=/^vrail[TBM]/.test(key)?window._gfsRafabPocketCut?.(sp,L/IN):null;
const cutScale=stockPocket?stockPocket*IN/L:1;
const len=(rack?Math.hypot(L,yb-ya):L)*cutScale;const zo=(sp.railZIn||0)*IN+(zExtra||0);const znx=zo?-Math.sin(ry)*zo:0,znz=zo?-Math.cos(ry)*zo:0;const m=new THREE.Matrix4().compose(new THREE.Vector3((pa.x+pb.x)/2+znx,cy,(pa.z+pb.z)/2+znz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,pitch,"YZX")),new THREE.Vector3(len,heightFt,thickFt));B.add(key,geoFn||(()=>new THREE.BoxGeometry(1,1,1)),mat,m)};const railsIn=window.GFS&&window.GFS.bpxRailsIn?window.GFS.bpxRailsIn(sp,H):[H*12-7,H*6,7.8];const railHFt=(dd.railHIn||(sp.mode==="alu"?1:sp.wood?1.5:7))*IN;const boardT=(dd.boardTIn||.875)*IN;const _wr=window.gvWireRule?window.gvWireRule(sp):null;const gvWireKind=_wr?_wr.kind:null;const gvWireMat=()=>{const col=sp.meshCol==="black"?1777186:sp.meshCol==="green"?2972214:9934223;const key="ww"+col;return B.mats._mk?B.mats._mk(key,()=>new THREE.MeshStandardMaterial({color:col,roughness:sp.meshCol?.6:.65,metalness:sp.meshCol?.1:.25,envMapIntensity:.08})):new THREE.MeshStandardMaterial({color:col,roughness:.5,metalness:.4})};const gvWireGauge=window.gvWireGaugeFt?window.gvWireGaugeFt(sp.wireGa):.11*IN;const ranchSandwich=ranchWireSandwich(sp,run.styleName,postIn,ranchShape?.depthIn,gvWireGauge/IN);const gvWeldedWire=(bay,topRailFt,setbackFt)=>{};const gvWireRun=(topRailIn,railHIn,railYsIn)=>{if(!gvWireKind)return;const mat=gvWireMat();const oW=_wr.openW*IN,oH=_wr.openH*IN;const roll=((sp.wireRollIn>0?+sp.wireRollIn:0)||(_wr&&_wr.rollIn?_wr.rollIn:48))*IN;const gap=1*IN;const top=Math.min(gap+roll,(topRailIn+railHIn/2)*IN);const fh=top-gap;if(fh<.5)return;const faceOut=ranchSandwich?ranchSandwich.wireCenterIn*IN:postIn*IN*.5+.2*IN;const spans=[];let a0=null;postStations.forEach((st,i)=>{const last=i===postStations.length-1;if(a0==null)a0=st;const nextHole=holes.find(h=>Math.abs(st-h.a)<.03);if(nextHole||last){if(st-a0>.5)spans.push([a0,st]);a0=null}if(nextHole){const after=postStations.find(q=>Math.abs(q-nextHole.b)<.03);a0=after!=null?after:null}});spans.forEach(([sa,sb],si)=>{const pts2=[];postStations.filter(st=>st>=sa-.01&&st<=sb+.01).forEach(st=>pts2.push({s:st,p:along(st)}));for(let k=0;k<pts2.length-1;k++){const pa=pts2[k].p,pb=pts2[k+1].p;const L=Math.hypot(pb.x-pa.x,pb.z-pa.z);if(L<.3)continue;const ry=-Math.atan2(pb.z-pa.z,pb.x-pa.x);const ux=Math.cos(ry),uz=-Math.sin(ry);const zo=-faceOut;const cx=(pa.x+pb.x)/2-Math.sin(ry)*zo,cz=(pa.z+pb.z)/2-Math.cos(ry)*zo;const cy=(pa.y+pb.y)/2+gap+fh/2;const rise=sp.wood?pb.y-pa.y:0;B.ctx={kind:"wire",run:run.i,bay:si};const nv=Math.floor(L/oW);for(let i=0;i<=nv;i++){const d=-L/2+i*oW;if(d>L/2+.01)break;B.add("wireV",()=>new THREE.BoxGeometry(1,1,1),mat,M4(cx+ux*d,cy+rise*d/L,cz+uz*d,ry,gvWireGauge,fh,gvWireGauge))}const nh=Math.floor(fh/oH)+1;for(let j=0;j<nh;j++){const y=(pa.y+pb.y)/2+gap+j*oH;if((sp.wood?gap+j*oH:y)>top+.01)break;if(sp.wood)woodRailWireBar(B,mat,cx,y,cz,ry,L,rise,gvWireGauge,gvWireGauge*1.02);else B.add("wireH",()=>new THREE.BoxGeometry(1,1,1),mat,M4(cx,y,cz,ry,L+oW,gvWireGauge,gvWireGauge*1.02))}const stapleMat=B.mats.galv?B.mats.galv(12173510):mat;const prior=pts2[k-1]?.p,straight=prior&&Math.abs(Math.atan2(pa.z-prior.z,pa.x-prior.x)+ry)<.035;(sp.wood&&straight?[pts2[k+1]]:[pts2[k],pts2[k+1]]).forEach(pt=>{const st=pt.p;for(let y=gap+2*IN;y<top;y+=4*IN){B.ctx={kind:"staple",run:run.i,bay:si};B.add("staple",()=>new THREE.BoxGeometry(1,1,1),stapleMat,M4(st.x-Math.sin(ry)*zo,st.y+y,st.z-Math.cos(ry)*zo,ry,.5*IN,.18*IN,.14*IN))}});if(Array.isArray(railYsIn))railYsIn.forEach(rIn=>{const ry0=rIn*IN;if(ry0<gap||ry0>top)return;const y=gap+Math.round((ry0-gap)/oH)*oH;for(let d=-L/2+6*IN;d<L/2-4*IN;d+=12*IN){B.ctx={kind:"staple",run:run.i,bay:si};B.add("stapleR",()=>new THREE.BoxGeometry(1,1,1),stapleMat,M4(cx+ux*d,(pa.y+pb.y)/2+y,cz+uz*d,ry,.18*IN,.5*IN,.14*IN))}})}})};/*gfsV3153Owner*/const gvWireSplit3153=(topRailIn,railHIn,railYsIn,wp)=>{const mat=gvWireMat(),oW=_wr.openW*IN,oH=_wr.openH*IN;const roll=((sp.wireRollIn>0?+sp.wireRollIn:0)||(_wr&&_wr.rollIn?_wr.rollIn:48))*IN;const gap=1*IN,top=Math.min(gap+roll,(topRailIn+railHIn/2)*IN),fh=top-gap;if(fh<.5)return;const g=gvWireGauge,halfLog3222=wp.rail?wp.rail==="halflog":wp.kind==="round",out3222=sp.srWireSide==="out"?-1:1,flat=(halfLog3222?.275*wp.railWIn:wp.railWIn/2)*IN,bayZ=(wp.railZ||0)*IN+out3222*(flat+g*.51);const stapleMat=B.mats.galv?B.mats.galv(12173510):mat;const cls=st=>{if(holes.some(h=>Math.abs(st-h.a)<.03||Math.abs(st-h.b)<.03))return"gate";if(st<.05||st>total-.05)return"end";const p0=along(Math.max(0,st-.05)),p1=along(Math.min(total,st+.05));return Math.abs(Math.atan2(Math.sin(p1.ry-p0.ry),Math.cos(p1.ry-p0.ry)))>.035?"corner":"line"};const dim=c=>(c==="gate"?[wp.gateIn,wp.gateIn]:c==="end"?[wp.endAlongIn,wp.endAcrossIn]:c==="corner"?[wp.cornerAlongIn,wp.cornerAcrossIn]:[wp.lineAlongIn,wp.lineAcrossIn]).map(v=>v*IN);const piece=(P,Q,zc,si,toWorld=M4)=>{const dx=Q.x-P.x,dz=Q.z-P.z,L=Math.hypot(dx,dz);if(L<.2*IN)return;const ry=-Math.atan2(dz,dx),ux=Math.cos(ry),uz=-Math.sin(ry),sn=Math.sin(ry),cs=Math.cos(ry);const cx=(P.x+Q.x)/2+sn*zc,cz=(P.z+Q.z)/2+cs*zc,y0=(P.y+Q.y)/2,sawnRise=wp.kind==="sawn"?Q.y-P.y:0;B.ctx={kind:"wire",run:run.i,bay:si};/* V3-277 cedar split rail geometry */
// Full-width bars include the horizontal grid and the optional tension wire.
// Add the rise along local X without leaning the vertical wires.
const rise = wp.kind === "round" ? Q.y-P.y : 0;
const M4 = (x,y,z,yaw,width,height,depth) => {
  const matrix = toWorld(x,y,z,yaw,width,height,depth);
  if (width === L) matrix.elements[1] = rise;
  return matrix;
};
const nv=Math.floor((L-g)/oW);for(let i=0;i<=nv;i++){const d=-L/2+g/2+i*oW;if(d>L/2-g/2+.001)break;B.add("wireV",()=>new THREE.BoxGeometry(1,1,1),mat,M4(cx+ux*d,y0+gap+fh/2+sawnRise*d/L+rise*d/L,cz+uz*d,ry,g,fh,g))}const nh=Math.floor(fh/oH)+1;for(let j=0;j<nh;j++){const y=gap+j*oH;if(y>top+.01)break;if(wp.kind==="sawn")woodRailWireBar(B,mat,cx,y0+y,cz,ry,L,sawnRise,g,g*1.02);else B.add("wireH",()=>new THREE.BoxGeometry(1,1,1),mat,M4(cx,y0+y,cz,ry,L,g,g*1.02))}if(_wr&&_wr.tension){B.ctx={kind:"wire",run:run.i,bay:si,tension:true};B.add("wireT",()=>new THREE.BoxGeometry(1,1,1),mat,M4(cx,y0+gap*.6,cz,ry,L,g*1.7,g*1.7))}return{cx,cz,y0,ux,uz,ry,L}};const spans=[];let a0=null;postStations.forEach((st,i)=>{const last=i===postStations.length-1;if(a0==null)a0=st;const nextHole=holes.find(h=>Math.abs(st-h.a)<.03);if(nextHole||last){if(st-a0>.5)spans.push([a0,st]);a0=null}if(nextHole){const after=postStations.find(q=>Math.abs(q-nextHole.b)<.03);a0=after!=null?after:null}});spans.forEach(([sa,sb],si)=>{const S=postStations.filter(st=>st>=sa-.01&&st<=sb+.01),P=S.map(st=>along(st)),C=S.map(cls),D=C.map(dim);const U=[],N=[];for(let k=0;k<S.length-1;k++){const dx=P[k+1].x-P[k].x,dz=P[k+1].z-P[k].z,L=Math.hypot(dx,dz)||1,ry=-Math.atan2(dz,dx);U.push({x:dx/L,z:dz/L});N.push({x:Math.sin(ry),z:Math.cos(ry)})}const inner=j=>j>0&&j<S.length-1&&C[j]==="corner"&&N[j-1].x*U[j].x+N[j-1].z*U[j].z>0;for(let k=0;k<S.length-1;k++){const ha=D[k][0]/2,hb=D[k+1][0]/2;const A={x:P[k].x+U[k].x*ha,y:P[k].y,z:P[k].z+U[k].z*ha},Q={x:P[k+1].x-U[k].x*hb,y:P[k+1].y,z:P[k+1].z-U[k].z*hb};const r=piece(A,Q,bayZ,si);if(r&&Array.isArray(railYsIn))railYsIn.forEach(rIn=>{const y=gap+Math.round((rIn*IN-gap)/oH)*oH;if(rIn*IN<gap||rIn*IN>top)return;for(let d=-r.L/2+6*IN;d<r.L/2-4*IN;d+=(sp.srStapleIn>0?+sp.srStapleIn:12)*IN){B.ctx={kind:"staple",run:run.i,bay:si};B.add("stapleR",()=>new THREE.BoxGeometry(1,1,1),stapleMat,M4(r.cx+r.ux*d,r.y0+y+(wp.kind==="sawn"?(Q.y-A.y)*d/r.L:0)+(wp.kind === "round" ? (Q.y-A.y)*d/r.L : 0),r.cz+r.uz*d,r.ry,.18*IN,.5*IN,.14*IN))}})}S.forEach((st,j)=>{if(inner(j))return;const h=D[j][0]/2,zc=wp.railZ?bayZ:out3222*(D[j][1]/2+g*.51),ext=C[j]==="corner"?h:0;const halves=[];if(j>0)halves.push({k:j-1,from:-h,to:ext});if(j<S.length-1)halves.push({k:j,from:-ext,to:h});halves.forEach((q,hi)=>{const u=U[q.k],n=N[q.k];piece({x:P[j].x+u.x*q.from,y:P[j].y,z:P[j].z+u.z*q.from},{x:P[j].x+u.x*q.to,y:P[j].y,z:P[j].z+u.z*q.to},zc,si);if(hi===0||C[j]==="corner")for(let y=gap+2*IN;y<top;y+=(sp.srStapleIn>0?Math.max(2,sp.srStapleIn/3):4)*IN){B.ctx={kind:"staple",run:run.i,bay:si};B.add("staple",()=>new THREE.BoxGeometry(1,1,1),stapleMat,M4(P[j].x+n.x*zc,P[j].y+y,P[j].z+n.z*zc,-Math.atan2(u.z,u.x),.5*IN,.18*IN,.14*IN))}})})})};if(gvWireKind&&(sp.mode==="split"||sp.mode==="ranch")){try{const _wp=sp.mode==="split"&&window.gvSplitPlan?window.gvSplitPlan(sp.railsN||3,sp):null;const _topIn=_wp?Math.max.apply(null,_wp.railsIn):ranchShape?.railsIn?.length?Math.max(...ranchShape.railsIn):H*12*.78;const _rhIn=_wp?.kind==="sawn"?_wp.railHIn:ranchShape?ranchShape.faceIn:sp.railHIn!=null?+sp.railHIn:+dd.railHIn||3.75;(_wp?gvWireSplit3153(_topIn,_rhIn,_wp.railsIn,_wp):gvWireRun(_topIn,_rhIn,null))}catch(e){console.warn("[3D] wire",e&&e.message)}}/* V3-279 aluminum and Slipfence field bays */
function gfsV3279BayEnds(bay, along, halfPostAt) {
  const a = along(bay.a), b = along(bay.b);
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  if (length < .1) return null;
  const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
  const yaw = -Math.atan2(uz, ux);
  const face = (station, p) => {
    const angle = yaw - p.ry;
    return halfPostAt(station) / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
  };
  const start = face(bay.a, a), end = length - face(bay.b, b);
  return {
    start, end, yaw, slope: (b.y - a.y) / length,
    at: (x, z = 0) => ({x: a.x + ux * x + uz * z, y: a.y + (b.y - a.y) * x / length, z: a.z + uz * x - ux * z}),
  };
}

function gfsV3279RackedBox(B, frame, {key, mat, from, to, y, height, depth, z = 0, geometry}) {
  if (from >= to || height <= 0 || depth <= 0) return;
  const length = to - from;
  const p = frame.at((from + to) / 2, z);
  const matrix = new THREE.Matrix4().makeRotationY(frame.yaw).multiply(new THREE.Matrix4().set(
    length, 0, 0, 0,
    length * frame.slope, height, 0, 0,
    0, 0, depth, 0,
    0, 0, 0, 1,
  ));
  matrix.setPosition(p.x, p.y + y, p.z);
  B.add(key, geometry || (() => new THREE.BoxGeometry(1, 1, 1)), mat, matrix);
}

function gfsV3279RailSection(shoulder) {
  // External silhouettes from the LifeGard and Ultra cross-section illustrations.
  // Wall thickness and hidden internal webs are represented by the source dimensions in the docs.
  const outline = [
    [-.5, -.5], [.5, -.5], [.5, .5 - shoulder], [.3, .5 - shoulder],
    [.15, .5], [-.15, .5], [-.3, .5 - shoulder], [-.5, .5 - shoulder],
  ];
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false})
    .translate(0, 0, -.5).rotateY(Math.PI / 2);
}

function gfsV3279AluminumBay(B, run, bay, frame, sp, plan, mat) {
  const {picketWidth: picket, gapIn: gap, picketBottom: bottom, picketTop: top, railDepth} = plan;
  const inset = (sp.railZIn || 0) * IN;
  const profile = plan.lifeGard ? 'lifegard' : plan.ultra ? 'ultra' : 'eff20';
  plan.rails.forEach((y, i) => {
    B.ctx = {kind: 'rail', run: run.i, bay: bay.i, railIndex: i, yIn: y};
    gfsV3279RackedBox(B, frame, {
      key: 's11-aluminum-rail-' + profile, mat, from: frame.start, to: frame.end, z: inset,
      y: y * IN, height: plan.railHeight * IN, depth: railDepth * IN,
      geometry: plan.eff ? undefined : () => gfsV3279RailSection(plan.shoulder),
    });
  });

  const clear = (frame.end - frame.start) / IN;
  if (clear < picket) return;
  const pitch = picket + gap;
  const maxCount = Math.floor((clear - picket) / pitch + 1e-6) + 1;
  // Keep the existing ornamental picket count for planned/cut bays so the
  // rendering agrees with takeoff. A full stock EFF-20 bay uses the drawing count.
  const stockBay = picket === .625 && gap === 3.8125 && Math.abs(clear - 70.5) < .05;
  const nominalClear = bay.L / IN - (+sp.postIn || 2) - .06 / IN;
  const nominalCount = Math.max(2, Math.round(nominalClear / pitch));
  const snugCount = Math.max(1, Math.ceil((clear - picket - 2 * gap) / pitch - 1e-6) + 1);
  let requested = Math.min(maxCount, snugCount);
  if (plan.eff) requested = Math.min(maxCount, stockBay ? 15 : nominalCount);
  if (plan.ultra) requested = maxCount - (maxCount + 1) % 2;
  const wideEnd = run.poolLayout && (clear-picket-(requested-1)*pitch)/2>=4;
  if (wideEnd) {
    requested = Math.max(1,Math.ceil((clear-3.875)/(picket+3.875)));
    run.poolLayout.check.gapsChanged = run.poolLayout.check.quoteMismatch = true;
  }
  const spacing = wideEnd ? (clear+picket)/(requested+1) : pitch;
  const first = (frame.start + frame.end - (requested - 1) * spacing * IN) / 2;
  for (let i = 0; i < requested; i++) {
    const x = first + i * spacing * IN;
    const p = frame.at(x, inset + (sp.pkZIn || 0) * IN);
    const spear = plan.ultra && i % 2 === 1;
    // Ultra's 4.5 in projection includes the finial. The finial length and
    // silhouette are visual estimates from the drawing detail.
    const crown = spear ? top + 4.5 : plan.shortPicketTop;
    const spearHeight = 2.65;
    const picketTop = crown - (spear ? spearHeight : 0);
    if (picketTop <= bottom) continue;
    const picketFt = picket * IN;
    B.ctx = {kind: 'picket', run: run.i, bay: bay.i, index: i};
    B.add('s11-aluminum-picket', () => new THREE.BoxGeometry(1, 1, 1), mat,
      M4(p.x, p.y + (bottom + picketTop) / 2 * IN, p.z, frame.yaw, picketFt, (picketTop - bottom) * IN, picketFt));
    if (spear) {
      B.ctx = {kind: 'spear', run: run.i, bay: bay.i, index: i};
      B.add('s11-ultra-finial', () => {
        const profile = [[.49, -.05], [.51, .14], [.77, .37], [.62, .58], [.37, .81], [.05, 1], [0, 1]];
        return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 6);
      }, mat, M4(p.x, p.y + picketTop * IN, p.z, frame.yaw, picketFt, spearHeight * IN, picketFt));
    }
  }
}

function gfsV3279SlipBay(B, run, bay, frame, sp, boardT, wood, metal) {
  const {boardHeight, gap, pitch, base, count} = slipPicketStack(sp, run.h);
  const top = base + count * pitch - gap;
  const from = frame.start + .25 * IN, to = frame.end - .25 * IN;
  const offset = ((+sp.railZIn || 0) + (+sp.pkZIn || 0)) * IN;
  const grain = Math.max(.4, (to - from) / 2.4).toFixed(1);
  for (let i = 0; i < count; i++) {
    B.ctx = {kind: 'picket', run: run.i, bay: bay.i, index: i};
    gfsV3279RackedBox(B, frame, {
      key: 's11-slip-board-' + grain, mat: wood, from, to, z: offset,
      y: base + i * pitch + boardHeight / 2, height: boardHeight, depth: boardT,
      geometry: () => grainAlongX(new THREE.BoxGeometry(1, 1, 1), +grain),
    });
  }

  const channelDepth = 1.5 * IN;
  const inside = Math.max(1.125 * IN, boardT + .06 * IN);
  const lip = .1875 * IN;
  const back = .125 * IN;
  // The aluminum channel is vertical. At the low end of a racked bay extend
  // it to the higher edge of the board stack so the lip still captures wood.
  for (const [index, x, direction] of [[0, frame.start, 1], [1, frame.end, -1]]) {
    const length = Math.min(channelDepth, (frame.end - frame.start) / 2);
    if (length <= back) continue;
    const yShift = frame.slope * direction * length;
    const low = base + Math.min(0, yShift);
    const high = top + Math.max(0, yShift);
    const h = high - low;
    const p = frame.at(x + direction * length / 2, offset);
    const y = frame.at(x).y + (low + high) / 2;
    const yaw = frame.yaw + (direction < 0 ? Math.PI : 0);
    const width = inside + 2 * lip;
    const backEdge = -.5 + back / length;
    const mouth = inside / width / 2;
    B.ctx = {kind: 'rail', role: 'channel', run: run.i, bay: bay.i, index};
    B.add('s11-slip-channel-' + length + '-' + width, () => {
      const outline = [[-.5, -.5], [.5, -.5], [.5, -mouth], [backEdge, -mouth],
        [backEdge, mouth], [.5, mouth], [.5, .5], [-.5, .5]];
      const shape = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false})
        .translate(0, 0, -.5).rotateX(-Math.PI / 2);
    }, metal, M4(p.x, y, p.z, yaw, length, h, width));
  }

  B.ctx = {kind: 'topper', role: 'cap', run: run.i, bay: bay.i};
  gfsV3279RackedBox(B, frame, {
    key: 'slipcap', mat: metal, from: frame.start, to: frame.end, z: offset,
    y: top + .5 * IN, height: IN, depth: 1.5 * IN,
  });
}
const halfPostAt = station => {
  const gate = holes.find(h => Math.abs(station - h.a) < .03 || Math.abs(station - h.b) < .03);
  return (gate?.gp || pw) / 2;
};
const slipField = typeof gfsV3152Slip === 'function' && gfsV3152Slip(sp);
bays.forEach(bay=>{
  if (aluminumPlan || slipField) {
    const frame = gfsV3279BayEnds(bay, along, halfPostAt);
    if (frame && aluminumPlan) gfsV3279AluminumBay(B, run, bay, frame, sp, aluminumPlan, surfPost);
    else if (frame) gfsV3279SlipBay(B, run, bay, frame, sp, boardT, surfPanel, surfPost);
    return;
  }
if(sp.mode==="chain"){const sa=chainStation(bay.a),sb=chainStation(bay.b),start=bay.a+(sa.term?sa.radius+.2*IN:0),end=bay.b-(sb.term?sb.radius+.2*IN:0),pa=along(start),pb=along(end),a=chainPoint(start,CL.railOut,CL.railY),b=chainPoint(end,CL.railOut,CL.railY);B.ctx={kind:"rail",run:run.i,bay:bay.i,railIndex:0};chainPipe("ctrail",a,b,CL.rr);const fa=chainPoint(start,CL.fabricOut,CL.clear),fb=chainPoint(end,CL.fabricOut,CL.clear),L=Math.hypot(fb.x-fa.x,fb.z-fa.z),fh=CL.fh;const m=chainV3281.fabric(B.mats,sp,L,fh,fb.y-fa.y,start);m.position.set((fa.x+fb.x)/2,(fa.y+fb.y)/2+fh/2,(fa.z+fb.z)/2);m.rotation.y=-Math.atan2(fb.z-fa.z,fb.x-fa.x);m.castShadow=false;m.receiveShadow=true;m.userData.selectable=true;m.userData.parts=[{kind:"fabric",run:run.i,bay:bay.i}];B.group.add(m);B.ctx={kind:"tensionwire",run:run.i,bay:bay.i};if(autoBoolean(sp.clTensionWire,false))chainPipe("ctension",fa.clone().add(new THREE.Vector3(0,.02,0)),fb.clone().add(new THREE.Vector3(0,.02,0)),.04*IN);for(let d=9*IN;d<L-3*IN;d+=24*IN){const t=d/L,c=a.clone().lerp(b,t),dir=b.clone().sub(a).normalize();B.ctx={kind:"fabrictie",run:run.i,bay:bay.i};chainAdd("crailtie",()=>new THREE.TorusGeometry(CL.rr+.05*IN,.04*IN,6,16),new THREE.Matrix4().compose(c,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir),new THREE.Vector3(1,1,1)));}return}if (splitPlan) {
  const {p: pa, through: throughA, outgoing} = splitPosts.get(bay.a);
  const {p: pb, through: throughB, incoming} = splitPosts.get(bay.b);
  const length = Math.hypot(pb.x-pa.x, pb.z-pa.z);
  const ry = -Math.atan2(pb.z-pa.z, pb.x-pa.x);
  const a = {slot: outgoing, through: throughA}, b = {slot: incoming, through: throughB};
  if (!a.slot || !b.slot) return;
  const grade = (pa.y+pb.y)/2;
  splitPlan.railsIn.forEach((height, ri) => {
    const y = height * IN;
    const geometry = splitRailGeometry({length, a, b, yLeft:pa.y-grade, yRight:pb.y-grade,
      plan:splitPlan, side:sp.srWireSide, seed:ri*13.7+bay.i*7.3+run.i*3.1+1, IN});
    geometry.userData.woodSlope = (pb.y - pa.y) / Math.max(length, 1e-6);
    const material = B.mats.woodVaried ? B.mats.woodVaried(sp.cPanel, sp) : surfPanel;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set((pa.x+pb.x)/2, grade+y, (pa.z+pb.z)/2);
    mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.selectable = true;
    mesh.userData.parts = [{kind:"rail", run:run.i, bay:bay.i, railIndex:ri}];
    B.group.add(mesh);
  });
  return;
}
if(sp.mode==="ranch"){const n2=sp.railsN||3;const fr=midlandRailFractions(sp,run.styleName)??(ranchShape?ranchShape.railsIn.map(v=>v/12/H):sp.rails&&sp.rails.length?sp.rails.map(v=>v/12/H):Array.from({length:n2},(_,i)=>.18+(.78-.18)*i/Math.max(1,n2-1)));fr.forEach((f,i)=>{B.ctx={kind:"rail",run:run.i,bay:bay.i,railIndex:i};bar(bay,(ranchShape?ranchShape.depthIn:window._bpxIsVinyl(sp)?1.5:5)*IN,(ranchShape?ranchShape.faceIn:window._bpxIsVinyl(sp)?5.5:1.2)*IN,surfPanel,()=>H*f,"ranchrail"+(ranchSized?"-sized":"")+i,ranchSandwich?-ranchSandwich.railCenterIn*IN:ranchShape&&sp.railZIn==null?-(postIn+ranchShape.depthIn)*IN/2:undefined)});return}if(sp.mode==="alu"){const A=window.gvAlu?window.gvAlu(sp,H):null;const ys=window._gfsAluminumRailCenters(sp,H,A);const railW=A?A.railWFt:railHFt;ys.forEach((y,i)=>{B.ctx={kind:"rail",run:run.i,bay:bay.i,railIndex:i,yIn:y*12};bar(bay,railW,railHFt,surfPost,()=>y,"arail"+i)});const pk=A?A.pkFt:5/8*IN;const pitch=A?A.pitchFt:(.625+(sp.gapIn!=null?sp.gapIn:3.8125))*IN;const clear2=postIn*IN+.06;const inner2=bay.L-clear2;const n2=Math.max(2,Math.round(inner2/pitch),run.poolLayout?Math.ceil(inner2/(pk+3.875*IN)):0);const bot=(sp.pkBotIn!=null?sp.pkBotIn:2)*IN;const spear=A?A.spear:!!sp.spear;for(let i=0;i<n2;i++){const u=(i+.5)/n2;const s=bay.a+clear2/2+inner2*u;const p=along(s);const extIn=A?A.extIn(u,i):(()=>{let e=0;if(sp.spear)e=sp.stagger?i%2?4.5:3:3;if(sp.arch){const q=u*2-1;const amp=sp.archIn!=null?sp.archIn:4;e+=sp.arch==="cc"?amp*q*q:amp*(1-q*q)}return e})();const top=(sp.pkHIn?sp.pkHIn*IN:H-(spear?0:1*IN))+extIn*IN;const bl=top-bot;B.ctx={kind:"picket",run:run.i,bay:bay.i,index:i};B.add("apk"+(A?A.pkIn:""),()=>new THREE.BoxGeometry(pk,1,pk),surfPost,M4(p.x,p.y+bot+bl/2,p.z,p.ry,1,bl,1));if(spear){const fin=A?A.finial:"quad";B.ctx={kind:"spear",run:run.i,bay:bay.i,index:i};if(fin==="ball"){B.add("aball"+(A?A.pkIn:""),()=>new THREE.SphereGeometry(pk*1.15,12,10),surfPost,M4(p.x,p.y+top+pk*.9,p.z,p.ry));B.add("acollar"+(A?A.pkIn:""),()=>new THREE.CylinderGeometry(pk*.75,pk*.55,.6*IN,10),surfPost,M4(p.x,p.y+top+.3*IN,p.z,p.ry))}else if(fin==="press"){B.add("apress"+(A?A.pkIn:""),()=>window.gvPressPointGeo(pk),surfPost,M4(p.x,p.y+top,p.z,p.ry))}else{B.add("aspear"+(A?A.pkIn:""),()=>new THREE.ConeGeometry(pk*1.5,2.4*IN,4),surfPost,M4(p.x,p.y+top+1.2*IN,p.z,p.ry+Math.PI/4))}}}if(A&&A.rings&&ys.length>=2){const sorted=ys.slice().sort((a,b)=>b-a);const yTop=sorted[0],yNext=sorted[1];const gapY=yTop-yNext-railHFt;const rr=Math.min(pitch-pk,gapY)*.5*.92;if(rr>.6*IN){for(let i=0;i<n2-1;i++){const u=(i+1)/n2;const s=bay.a+clear2/2+inner2*u;const p=along(s);B.ctx={kind:"ring",run:run.i,bay:bay.i,index:i};B.add("aring"+Math.round(rr*1e3),()=>new THREE.TorusGeometry(rr,pk*.35,8,24),surfPost,M4(p.x,p.y+(yTop+yNext)/2,p.z,p.ry))}}}if(A&&A.puppy){const yb=Math.min.apply(null,ys);const yp=yb+A.puppyIn*IN;B.ctx={kind:"rail",run:run.i,bay:bay.i,railIndex:ys.length,yIn:yp*12,puppy:true};bar(bay,railW,railHFt,surfPost,()=>yp,"arailP");for(let i=0;i<n2-1;i++){const u=(i+1)/n2;const s=bay.a+clear2/2+inner2*u;const p=along(s);const bl=yp-bot;B.ctx={kind:"picket",run:run.i,bay:bay.i,index:n2+i,puppy:true};B.add("apkP"+(A?A.pkIn:""),()=>new THREE.BoxGeometry(pk,1,pk),surfPost,M4(p.x,p.y+bot+bl/2,p.z,p.ry,1,bl,1))}}return}const LAY=vinylLayouts.get(bay.L)||vinylFieldLayout(sp,H,bay.L,run.styleName);
const dugPrivacy=typeof _f3152!=="undefined"&&!!_f3152&&gfsV3273DugPrivacy(sp);
const nailMaterial=dugPrivacy?(B.mats.galv?B.mats.galv(0x969fa4):screwMat):null;
const latIn=sp.topper==="lattice"?sp.latIn||12:sp.latIn||0;const bodyTop=LAY.bodyTopFull*IN;const bw=LAY.bw*IN;const gap=Math.max(0,LAY.gap)*IN;const kick=LAY.kick*IN;
  // Standard wood courses bear on the post face. Slipfence has its own channels and stock.
  if (sp.wood && sp.horiz && sp.pkOverPost !== "between") {
    const {bottom, top, joint, capThickness, courses} = horizontalWoodLayout(sp, LAY);
    if (!courses.length) return;
    const panelBack = pw / 2 + (+sp.pkZIn || 0) * IN;
    const panelZ = panelBack + boardT / 2;
    const grain = () => grainAlongX(new THREE.BoxGeometry(1, 1, 1), bay.L / 2.5);
    let y = bottom;
    courses.forEach((height, index) => {
      B.ctx = {kind: "picket", run: run.i, bay: bay.i, index};
      const center = y + height / 2;
      bar(bay, boardT, height, surfPanel, () => center, "wood-horizontal:" + bay.L.toFixed(2), panelZ, grain);
      y += height + joint;
    });
    if (kick > 0) {
      const thickness = 1.5 * IN;
      B.ctx = {kind: "kick", run: run.i, bay: bay.i};
      bar(bay, thickness, kick, surfAcc, () => kick / 2, "wood-horizontal-kick:" + bay.L.toFixed(2),
        panelBack + thickness / 2, grain);
    }
    if (capThickness > 0) {
      const back = -pw / 2 - .25 * IN, front = panelBack + boardT + .25 * IN;
      B.ctx = {kind: "topper", role: "cap", run: run.i, bay: bay.i};
      bar(bay, (+sp.capWIn || (front - back) / IN) * IN, capThickness, surfAcc,
        () => top + capThickness / 2, "wood-horizontal-cap:" + bay.L.toFixed(2), (front + back) / 2, grain);
    }
    if (bay.L > 5.5) {
      const middle = along((bay.a + bay.b) / 2);
      const offset = (sp.railZIn || 0) * IN + panelBack - .75 * IN;
      B.ctx = {kind: "rail", role: "nailer", run: run.i, bay: bay.i};
      B.add("hnail", () => new THREE.BoxGeometry(3.5 * IN, 1, 1.5 * IN), surfAcc,
        M4(middle.x - Math.sin(middle.ry) * offset, middle.y + (top + bottom) / 2,
          middle.z - Math.cos(middle.ry) * offset, middle.ry, 1, top - bottom, 1));
    }
    return;
  }
if(sp.horiz){const p2=bw+gap;const base=Math.max(1*IN,kick);const cnt=Math.max(1,Math.floor((bodyTop-2*IN-base)/p2));for(let i=0;i<cnt;i++){B.ctx={kind:"picket",run:run.i,bay:bay.i,index:i};bar(bay,boardT,bw,surfPanel,()=>base+i*p2+bw/2,"hb")}return}const railTRaw=(sp.railTIn!=null&&+sp.railTIn>0?+sp.railTIn:sp.wood?3.5:2)*IN;const railNomH=(sp.railHIn!=null&&+sp.railHIn>0?+sp.railHIn:sp.wood?1.5:7)*IN;const railOnEdge=!!sp.wood&&!sp.railFlat;const railDepth=railOnEdge?Math.min(railTRaw,railNomH):railTRaw;const railTFt=railTRaw;if(sp.wood){const _ndTop=sp.noDig&&sp.woodSupport!=="driven-box"?LAY.rails.reduce((m,r,i)=>m<0||r.y>LAY.rails[m].y?i:m,-1):-1;LAY.rails.forEach((r,i)=>{B.ctx={kind:"rail",run:run.i,bay:bay.i,railIndex:i,yIn:r.y};const a=r.h*IN;if(i===_ndTop){
  const boxTop = Math.max(.5, (sp.kingPlusLattice ? H + 2.5*IN : LAY.bodyTop*IN) - 7.5*IN);
  const topPairCenter = () => boxTop + .75*IN;
  bar(bay, 3.5*IN, 1.5*IN, surfAcc, topPairCenter, "ndrail0", -2.5*IN);
  // The local offset keeps the two top faces flush when the bay follows a slope.
  B.ctx = {...B.ctx, role: "king-plus-top-mate"};
  bar(bay, 1.5*IN, 3.5*IN, surfAcc, topPairCenter, "ndrail1", 0,
    () => new THREE.BoxGeometry(1, 1, 1).translate(0, -1 / 3.5, 0));
  return;
}
bar(bay,railDepth,railOnEdge?Math.max(a,railTRaw):a,surfAcc,()=>r.y*IN,"wrail"+i)})}else{const rh=railHFt;const rys=(LAY.rails||[]).map(r=>r.y*IN).sort((a,b)=>b-a);const yT=rys.length?rys[0]:bodyTop-rh/2-1*IN;const yB=rys.length?rys[rys.length-1]:rh/2+Math.max(2*IN,kick);const railCurves=!LAY.v3270VinylPicket&&!sp.pkThrough&&sp.picketRailShape!=="straight"&&!sp.wood&&(sp.topper==="scallop"||sp.arch);rys.forEach((ry,ri)=>{B.ctx={kind:"rail",run:run.i,bay:bay.i,railIndex:ri,yIn:ry/IN};if(ri===0&&railCurves){const pa=along(bay.a),pb=along(bay.b);const dx=pb.x-pa.x,dz=pb.z-pa.z,Lb=Math.hypot(dx,dz);if(Lb>.1){const ryaw=-Math.atan2(dz,dx),N=14;const zo=(sp.railZIn||0)*IN;const znx=zo?-Math.sin(ryaw)*zo:0,znz=zo?-Math.cos(ryaw)*zo:0;for(let si=0;si<N;si++){const u0=si/N,u1=(si+1)/N;const y0=ry-topDropIn(sp,u0)*IN,y1=ry-topDropIn(sp,u1)*IN;const x0=pa.x+dx*u0,x1=pa.x+dx*u1,z0=pa.z+dz*u0,z1=pa.z+dz*u1;const gy0=pa.y+(pb.y-pa.y)*u0,gy1=pa.y+(pb.y-pa.y)*u1;const segL=Lb/N,dy=y1+gy1-(y0+gy0);const m=new THREE.Matrix4().compose(new THREE.Vector3((x0+x1)/2+znx,(y0+gy0+y1+gy1)/2,(z0+z1)/2+znz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ryaw,Math.atan2(dy,segL),"YZX")),new THREE.Vector3(Math.hypot(segL,dy)*1.02,rh,railTFt));B.add("vrailT",()=>new THREE.BoxGeometry(1,1,1),surfRail,m)}}}else{const railKey=ri===0?"vrailT":ri===rys.length-1?"vrailB":"vrailM"+ri;const vinylRail=gfsV3271FieldRail(sp,rh/IN,railTFt/IN,ri,rys.length);if(vinylRail)B.ctx.profileVariant=vinylRail.key;bar(bay,railTFt,rh,surfRail,()=>ry,railKey,undefined,vinylRail?.make)}});const rev=mats2.ao(.26),revT=boardT+.05*IN,revH=.45*IN;if(!gfsV3271FieldRail(sp,rh/IN,railTFt/IN,0,rys.length)){B.ctx={kind:"reveal",run:run.i,bay:bay.i};if(!railCurves)bar(bay,revT,revH,rev,()=>yT-rh/2-revH/2+.02*IN,"vrevT");bar(bay,revT,revH,rev,()=>yB+rh/2+revH/2-.02*IN,"vrevB")}}
if(dugPrivacy){
  const center=(sp.railZIn||0)*IN;
  const front=center+railDepth/2;
  const ends=_ends3152(bay,center-railDepth/2,front,pw/2,gpw/2);
  for(const [i,r] of LAY.rails.entries()){
    const height=railOnEdge?Math.max(r.h*IN,railTRaw):r.h*IN;
    for(const end of [0,1]){
      const station=end?bay.b:bay.a, half=(_kind3152(bay,end)==="gate"?gpw:pw)/2;
      const lo=Math.max(bay.a-ends[0],station-half),hi=Math.min(bay.b+ends[1],station+half);
      if(hi-lo<.5*IN)continue;
      const point=_p3152(bay,(lo+hi)/2);
      const stagger=Math.min(.4*IN,(hi-lo)*.2);
      for(const j of [-1,0,1]){
        gfsV3273NailHead(THREE,B,nailMaterial,point,j===0?stagger:-stagger,
          point.y+r.y*IN+j*height*.26,front,run.i,bay.i,_dir3152(bay).k,"railNail",i*6+end*3+j+1);
      }
    }
  }
}
if(latIn>0&&sp.topper!=="lattice"){const pa=along(bay.a),pb=along(bay.b);const L=Math.hypot(pb.x-pa.x,pb.z-pa.z);const li=latIn*IN;const mat=mats2.latticeMat(sp.cPanel);const m=new THREE.Mesh(new THREE.PlaneGeometry(L,li),mat.clone());m.material.alphaMap=TEX.lattice().clone();m.material.alphaMap.wrapS=m.material.alphaMap.wrapT=THREE.RepeatWrapping;m.material.alphaMap.repeat.set(L/.5,li/.5);m.material.alphaMap.needsUpdate=true;m.position.set((pa.x+pb.x)/2,(pa.y+pb.y)/2+bodyTop-(sp.wood?1*IN:2*IN)-li/2,(pa.z+pb.z)/2);m.rotation.y=-Math.atan2(pb.z-pa.z,pb.x-pa.x);m.receiveShadow=true;m.userData.selectable=true;m.userData.parts=[{kind:"topper",run:run.i,bay:bay.i}];B.group.add(m)}const treatedShadowbox = sp.wood && sp.mode === "shadowbox" && isTreatedShadowbox(sp, run.styleName);
const tip=treatedShadowbox ? "dog" : LAY.tip;const bottom=LAY.bot*IN;const overPost=LAY.overPost;const clear=LAY.clear*IN;const inner=LAY.inner*IN;const isBob=sp.mode==="bob";const isSB=sp.mode==="shadowbox";const railZo=(sp.railZIn||0)*IN;const faceZ=sp.wood?railZo+railDepth/2+boardT/2+(sp.pkZIn||0)*IN:railZo+(sp.pkZIn||0)*IN;if(kick>0){B.ctx={kind:"kick",run:run.i,bay:bay.i};
if(dugPrivacy){
  const depth=1.5*IN;
  const back=faceZ-boardT/2;
  _e3152=_ends3152(bay,back,back+depth,pw/2,gpw/2);
  if(_f3152)B.ctx.edge3152=_dir3152(bay).k;
  bar(bay,depth,kick,surfAcc,()=>kick/2,"wood-kickboard",back+depth/2-railZo,
    ()=>grainAlongX(new THREE.BoxGeometry(1,1,1),bay.L/2.4));
  _e3152=null;
}else bar(bay,boardT*1.7,kick,surfAcc,()=>kick/2,"kick",faceZ+boardT*.35-(_f3152?railZo:0))}if (sp.wood && isSB && /shadowbox with trim/i.test(run.styleName || "")) {
  const height = (+sp.capTrimIn || 3.5) * IN;
  const depth = .75 * IN;
  const offset = faceZ + (boardT + depth) / 2 - railZo;
  B.ctx = {kind: "topper", role: "trim", run: run.i, bay: bay.i};
  bar(bay, depth, height, surfAcc, () => bodyTop - height / 2, "wood-shadowbox-trim:" + bay.L.toFixed(2),
    offset, () => grainAlongX(new THREE.BoxGeometry(1, 1, 1), bay.L / 2.5));
}const n=LAY.n;const step=LAY.pitch*IN;const tipOpt={dogIn:sp.dogIn,dogAng:sp.dogAng};const geoBaseF=(LAY.v3270VinylPicket?"v3270bd":"bd")+tip+boardT.toFixed(3)+"_"+(sp.dogIn==null?"a":sp.dogIn)+"_"+(sp.dogAng==null?"a":sp.dogAng);const uvVariant=grainWindow;const mkF=(wq,hq,v)=>()=>uvVariant(vinylPicketMesh(wq,hq,boardT,tip,tipOpt,LAY.v3270VinylPicket),v);const prevBay=bays[bay.i-1];const nextBay=bays[bay.i+1];const loop=function(){if(!bays.length)return false;const pS=along(bays[0].a),pE=along(bays[bays.length-1].b);return Math.hypot(pE.x-pS.x,pE.z-pS.z)<.25}();let needEnd=LAY.overPost&&LAY.boards.length&&(!nextBay||Math.abs(nextBay.a-bay.b)>.02);if(needEnd&&!nextBay&&loop)needEnd=false;if(_f3152&&LAY.overPost&&LAY.boards.length&&_kind3152(bay,1)==="corner")needEnd=true;const endBd=needEnd?sharedEndBoard(LAY,sp):null;const drawList=LAY.boards.slice();if(endBd)drawList.push(endBd);if(_f3152&&LAY.overPost){const _fx=!!LAY.fixedPicketSpacing,_hb=faceZ-boardT/2,_hf=faceZ+boardT/2+(isBob?boardT:0),_ee=_ends3152(bay,_hb,_hf,pw/2+IN/16,gpw/2),_k0=_kind3152(bay,0),_k1=_kind3152(bay,1),_lo=_k0==="corner"||!_fx&&_k0!=="line"?-_ee[0]/IN:-1e9,_hi=_k1==="corner"||!_fx&&_k1!=="line"?LAY.bayIn+_ee[1]/IN:1e9,_bw=LAY.bw,_gl=!_fx&&(isBob||!(LAY.gap>.5));let _o=[];const _tg=sp.wood&&sp.mode==="solid"&&+sp.gapIn<-.02?Math.min(1,-sp.gapIn):0;for(const b0 of drawList){if(isSB&&b0.back)continue;const b=_tg?Object.assign({},b0,{w:b0.w+_tg}):b0,l=b.cx-b.w/2,r=b.cx+b.w/2;if(r<=_lo+1e-6||l>=_hi-1e-6)continue;const L2=Math.max(l,_lo),R2=Math.min(r,_hi);_o.push(L2>l+1e-6||R2<r-1e-6?Object.assign({},b,{w:R2-L2,cx:(L2+R2)/2,endRip:true}):b)}if(_gl&&_o.length){if(_k1==="corner"){const m=_o.reduce((p,b)=>b.cx+b.w/2>p.cx+p.w/2?b:p),l=m.cx-m.w/2;if(m.cx+m.w/2<_hi-.01)_o[_o.indexOf(m)]=Object.assign({},m,{w:_hi-l,cx:(_hi+l)/2,endRip:true})}if(_k0==="corner"){const m=_o.reduce((p,b)=>b.cx-b.w/2<p.cx-p.w/2?b:p),r=m.cx+m.w/2;if(m.cx-m.w/2>_lo+.01)_o[_o.indexOf(m)]=Object.assign({},m,{w:r-_lo,cx:(r+_lo)/2,endRip:true})}}for(const[k,end]of[[_k0,0],[_k1,1]])if(k==="gate"){const B0=end?LAY.bayIn+_ee[1]/IN:-_ee[0]/IN,F=_o.filter(b=>!b.back);if(!F.length)continue;const m=F.reduce((p,b)=>end?(b.cx+b.w/2>p.cx+p.w/2?b:p):(b.cx-b.w/2<p.cx-p.w/2?b:p)),d=B0-(end?m.cx+m.w/2:m.cx-m.w/2);if(Math.abs(d)<.01)continue;if(Math.abs(d)<_bw)_o[_o.indexOf(m)]=Object.assign({},m,{cx:m.cx+d,endRip:true});else _o.push(Object.assign({},m,{i:m.i+(end?.25:-.25),w:_bw,cx:B0-(end?1:-1)*_bw/2,endRip:true,rip:false}))}const _res=[];for(const lay of[false,true]){const g=_o.filter(b=>!!b.back===lay).sort((a,b)=>a.cx-b.cx);for(let q=0;q<g.length;q++){const b=g[q];if(b.endRip&&b.w<_bw/2-.01){const n=q===0?g[1]:q===g.length-1?g[q-1]:null;if(_gl&&!isBob&&n){const l=Math.min(b.cx-b.w/2,n.cx-n.w/2),r=Math.max(b.cx+b.w/2,n.cx+n.w/2);g[g.indexOf(n)]=Object.assign({},n,{w:r-l,cx:(l+r)/2,endRip:true})}g.splice(q,1);q--}}for(const b of g){if(b.w>_bw*1.15){const h=b.w/2;_res.push(Object.assign({},b,{w:h,cx:b.cx-h/2,endRip:true}),Object.assign({},b,{w:h,cx:b.cx+h/2,endRip:true,i:b.i+.5}))}else _res.push(b)}}if(isSB){const T0=LAY.boards.find(b=>b.back)||LAY.boards[0],h0=(_k0==="gate"?gpw:pw)/2/IN,h1=(_k1==="gate"?gpw:pw)/2/IN,S=LAY.bayIn-h0-h1,w=Math.min(_bw,S),g0=Math.max(0,2*LAY.pitch-_bw);const _pk=(b,cx)=>{const u=Math.max(0,Math.min(1,cx/LAY.bayIn)),top=LAY.bodyTop-topDropIn(sp,u);return Object.assign({},b,{cx,u,top,len:Math.max(1,Math.round((top-b.bot)*8)/8),back:true,rip:false,endRip:false})};let _kp=LAY.boards.filter(b=>b.back&&b.cx>0&&b.cx<LAY.bayIn).map(b=>_pk(b,Math.min(LAY.bayIn-h1-b.w/2,Math.max(h0+b.w/2,b.cx)))).sort((p,q)=>p.cx-q.cx);for(let q=1;q<_kp.length;q++){const m=_kp[q-1].cx+_kp[q-1].w/2+_kp[q].w/2;if(_kp[q].cx<m)_kp[q]=_pk(_kp[q],m)}for(let q=_kp.length-1;q>=0;q--){const m=q===_kp.length-1?LAY.bayIn-h1-_kp[q].w/2:_kp[q+1].cx-_kp[q+1].w/2-_kp[q].w/2;if(_kp[q].cx>m)_kp[q]=_pk(_kp[q],m)}if(_kp.length&&_kp[0].cx-_kp[0].w/2>=h0-1e-6&&_kp.every((b,q)=>b.w<=S+1e-6&&(!q||b.cx-b.w/2>=_kp[q-1].cx+_kp[q-1].w/2-1e-6))){_res.push(..._kp)}else if(T0&&w>.5){const nb=Math.max(1,Math.min(Math.floor(S/w+1e-6),Math.round((S+g0)/(w+g0)))),g=nb>1?(S-nb*w)/(nb-1):0;for(let q=0;q<nb;q++){const cx=nb>1?h0+w/2+q*(w+g):h0+S/2,u=Math.max(0,Math.min(1,cx/LAY.bayIn)),top=LAY.bodyTop-topDropIn(sp,u);_res.push(Object.assign({},T0,{i:2*q+1,w,cx,u,top,len:Math.max(1,Math.round((top-T0.bot)*8)/8),back:true,rip:false,endRip:false}))}}}drawList.length=0;drawList.push(..._res)}else if(LAY.overPost&&!LAY.fixedPicketSpacing){const over=(LAY.bw-LAY.postIn)/2;const fieldStart=!prevBay?!loop:Math.abs(bay.a-prevBay.b)>.02;if(over>.05&&over<LAY.bw*.6){const PROUD=1/16;if(fieldStart&&drawList.length){drawList[0]=Object.assign({},drawList[0],{w:drawList[0].w-over+PROUD,cx:drawList[0].cx+(over-PROUD)/2,endRip:true})}if(endBd){drawList[drawList.length-1]=Object.assign({},endBd,{w:endBd.w-over+PROUD,cx:endBd.cx-(over-PROUD)/2,endRip:true})}}}const rafabCut=window._gfsRafabPrivacyBoard?.(sp,H,LAY);

let fittedDugPrivacy=false;
if(dugPrivacy&&LAY.overPost&&!sp.pkProduct&&sp.mode==="solid"&&!(+sp.gapIn>.02)&&!(+sp.altBoardIn>0)){
  const back=faceZ-boardT/2, front=faceZ+boardT/2;
  const ends=_ends3152(bay,back,front,pw/2+IN/16,gpw/2);
  // A board can straddle an intermediate post. Keep that shared seam even
  // when this bay can be fitted and the adjacent bay needs its previous cut list.
  const first=_kind3152(bay,0)==="line"?Math.min(...drawList.map(b=>b.cx-b.w/2)):-ends[0]/IN;
  const last=_kind3152(bay,1)==="line"?Math.max(...drawList.map(b=>b.cx+b.w/2)):LAY.bayIn+ends[1]/IN;
  const fitted=gfsV3273FitBoards(LAY,sp,first,last,drawList.length,topDropIn);
  if(fitted){
    fittedDugPrivacy=true;
    drawList.splice(0,drawList.length,...fitted);
  }
}

const specialtyBoards = treatedShadowbox ? treatedShadowboxMeshBoards(LAY, sp, {
  leftPostIn: _kind3152(bay, 0) === "gate" ? gpw / IN : pw / IN,
  rightPostIn: _kind3152(bay, 1) === "gate" ? gpw / IN : pw / IN,
  coverPosts: LAY.overPost, closeEnd: !!needEnd || _kind3152(bay, 1) === "corner",
}) : sp.wood && isSB ? fitWoodShadowboxBoards(drawList, LAY, sp) : drawList;
const tongueIn = sp.wood && sp.mode === "solid" && LAY.tip === "flat" && +sp.gapIn < -.02
  ? Math.min(1, -sp.gapIn) : 0;
for(const bd of specialtyBoards){const i=bd.i;const u=bd.u;const s=bay.a+bd.cx*IN;const p=_f3152||treatedShadowbox?_p3152(bay,s):along(s);const hq=treatedShadowbox?bd.len*IN:rafabCut?rafabCut.length*IN:LAY.v3270VinylPicket?bd.len*IN:Math.max(.05,Math.round(bd.len*IN*96)/96);const tgVinyl=!sp.wood&&sp.mode==="solid";
const nominalDugPrivacy=dugPrivacy&&!sp.pkProduct&&Math.abs(LAY.bw-5.5)<.001&&
  (isSB||isBob||!(+sp.gapIn>.02));
const boardW=fittedDugPrivacy||nominalDugPrivacy||sp.exactBoardOnBoardWidth?bd.w*IN:bd.w*IN*(_f3152&&bd.endRip?1:isBob?1.04:tgVinyl?1.006:LAY.fixedPicketSpacing?1:.99);const y=p.y+(rafabCut?rafabCut.base*IN:bottom)+hq/2;const backRow=bd.back;const off=(_f3152&&isBob?(backRow?faceZ:faceZ+boardT):backRow?isSB?2*railZo-faceZ:faceZ-boardT*.55:faceZ)+(tgVinyl&&bd.i%2?-.02*IN:0);const nx=-Math.sin(p.ry),nz=-Math.cos(p.ry);const px=p.x+nx*off,pz=p.z+nz*off;const seed=Math.sin((bay.i+1)*12.9898+i*78.233)*43758.5453;const jit=seed-Math.floor(seed)-.5;const seed2=Math.sin((bay.i+3)*39.3467+i*11.913)*24634.6345;const jit2=seed2-Math.floor(seed2)-.5;const tint=sp.wood?[1+jit*.07+jit2*.02,1+jit*.065,1+jit*.06-jit2*.015]:[1+jit*.028,1+jit*.028,1+jit*.028];const gv=sp.wood?Math.abs(Math.round(seed2*31))%16:0;const meshW=LAY.v3270VinylPicket?bd.w*IN:boardW;const meshH=LAY.v3270VinylPicket&&tip==="point"&&Math.abs(meshW-boardT)<1e-6?H:hq;const keyF=geoBaseF+"_w"+meshW.toFixed(4)+"_h"+meshH.toFixed(4)+"_g"+gv;B.ctx={kind:"picket",run:run.i,bay:bay.i,index:i,back:backRow,rip:!!bd.rip,endRip:!!bd.endRip};if(_f3152)B.ctx.edge3152=_dir3152(bay).k;if(gfsV3271Compact&&tip==="flat"&&(LAY.rafabFieldCut||rafabCut&&gfsV3271ChannelCuts[sp.cadFamily])){B.ctx.omitPocketCaps=true;B.ctx.profileVariant="open-stock";}
const exactWoodWidth = sp.wood && (isSB || sp.mode === "picket" || sp.mode === "spaced" || tongueIn);
if (exactWoodWidth) {
  const width = bd.w * IN;
  const joint = Math.min(tongueIn * IN, width / 3);
  const key = keyF + ":wood:" + width.toFixed(6) + ":" + joint.toFixed(6);
  const geometry = joint > 0 ? () => uvVariant(woodTongueAndGroove(width, hq, boardT, joint), gv) : mkF(width, hq, gv);
  B.add(backRow ? key + "B" : key, geometry, surfPanel, M4(px,y,pz,p.ry), tint);
} else B.add(backRow?keyF+"B":keyF,mkF(meshW,meshH,gv),backRow?surfAcc:surfPanel,M4(px,y,pz,p.ry,1,hq/meshH,1),tint);
if(dugPrivacy){
  const direction=isSB&&backRow?-1:1, face=off+direction*boardT/2;
  for(const r of LAY.rails){
    const railY=r.y*IN;
    if(railY<bottom||railY>bottom+hq-.15*IN)continue;
    const offsets=boardW<.6*IN?[0]:[-boardW*.23,boardW*.23];
    offsets.forEach((x,k)=>gfsV3273NailHead(THREE,B,nailMaterial,p,x,p.y+railY,
      face,run.i,bay.i,_dir3152(bay).k,"picketNail",r.i*2+k,direction));
  }
}else if(sp.wood&&!backRow){const heads=sp.wood?LAY.rails.map(r=>r.y):[];heads.forEach(v=>{const ry2=v*IN;if(ry2<bottom||ry2>bottom+hq)return;[-bw*.27,bw*.27].forEach(dx=>{const sx=px+Math.cos(p.ry)*dx,sz=pz-Math.sin(p.ry)*dx;B.ctx={kind:"fastener",run:run.i,bay:bay.i,index:i};if(_f3152)B.ctx.edge3152=_dir3152(bay).k;B.add("screw",()=>new THREE.CylinderGeometry(.17*IN,.17*IN,.04*IN,10),screwMat,new THREE.Matrix4().compose(new THREE.Vector3(sx+nx*(boardT/2+.012*IN),p.y+ry2,sz+nz*(boardT/2+.012*IN)),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,p.ry,"XZY")),new THREE.Vector3(1,1,1)))})});B.ctx={kind:"picket",run:run.i,bay:bay.i,index:i}}}if(window._bpxIsVinyl(sp)&&window._bpxVinylTopper(sp,H)){vinylTopperPanel(B,run,bay,along,H,sp,surfPanel);gfsV3271Channels(B,run,bay,along,H,sp,LAY,isGatePost(bay.a)?gpw:pw,isGatePost(bay.b)?gpw:pw,surfRail)}else{const bandH=sp.topper&&sp.topper!=="cap"&&sp.topper!=="none"&&sp.topper!=="scallop"?Math.max(0,H-LAY.bodyTopFull*IN):0;
if(dugPrivacy&&sp.topper==="lattice"&&bandH>3*IN){
  const offset=pw/2+1.75*IN;
  const ends=_ends3152(bay,offset-1.75*IN,offset+1.75*IN,pw/2,gpw/2);
  const [a,b]=_ext3152(bay,ends);
  const slope=run.racked?(b.y-a.y)/Math.max(.1,Math.hypot(b.x-a.x,b.z-a.z)):0;
  gfsV3273LatticeBand(THREE,B,a,b,offset,bodyTop,bandH,slope,surfPanel,
    {kind:"topper",run:run.i,bay:bay.i,edge3152:_dir3152(bay).k},vinylLatticeGeometry,grainAlongX);
}else if(bandH){const pa=along(bay.a),pb=along(bay.b);const L=Math.hypot(pb.x-pa.x,pb.z-pa.z);const cy=(pa.y+pb.y)/2;if(sp.topper==="lattice"){const mat=mats2.latticeMat(sp.cPanel).clone();mat.alphaMap=TEX.lattice().clone();mat.alphaMap.wrapS=mat.alphaMap.wrapT=THREE.RepeatWrapping;mat.alphaMap.repeat.set(L/.55,(bandH-.12)/.55);mat.alphaMap.needsUpdate=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(L,bandH-.12),mat);m.position.set((pa.x+pb.x)/2+(_f3152?(pb.z-pa.z)/L*(sp.railZIn||0)*IN:0),cy+bodyTop+bandH/2-.06,(pa.z+pb.z)/2-(_f3152?(pb.x-pa.x)/L*(sp.railZIn||0)*IN:0));m.rotation.y=-Math.atan2(pb.z-pa.z,pb.x-pa.x);m.userData.selectable=true;m.userData.parts=[{kind:"topper",run:run.i,bay:bay.i}];B.group.add(m);bar(bay,2*IN,2*IN,surfPanel,()=>bodyTop+bandH-.05,"lattop")}else if(sp.topper==="spindle"&&sp.topPicketIn){const width=+sp.topPicketIn*IN,depth=(+sp.topPicketTIn||+sp.topPicketIn)*IN,gap=(+sp.topGapIn||3)*IN,clear=Math.max(width,L-postIn*IN),cnt=Math.max(1,Math.floor((clear+gap)/(width+gap))),used=cnt*width+(cnt-1)*gap,start=(L-used)/2,low=bodyTop-IN,high=H-3.5*IN;for(let i=0;i<cnt;i++){const p=along(bay.a+start+width/2+i*(width+gap));B.ctx={kind:"topper",run:run.i,bay:bay.i,index:i};B.add("wellington-top-"+width+"-"+depth,()=>new THREE.BoxGeometry(width,1,depth),surfPanel,M4(p.x,p.y+(low+high)/2,p.z,p.ry,1,Math.max(.1,high-low),1))}bar(bay,2*IN,3.5*IN,surfPanel,()=>H-1.75*IN,"wellington-toprail")}else if(sp.topper==="spindle"){const cnt=Math.max(2,Math.round(L/(5.6*IN)));for(let i=0;i<cnt;i++){const p=along(bay.a+bay.L*(i+.5)/cnt);B.ctx={kind:"topper",run:run.i,bay:bay.i,index:i};B.add("spindle",()=>new THREE.CylinderGeometry(.7*IN,.7*IN,1,10),surfPanel,M4(p.x,p.y+bodyTop+bandH/2-.05,p.z,p.ry,1,bandH-.14,1))}bar(bay,2*IN,2*IN,surfPanel,()=>bodyTop+bandH-.05,"sptop")}}}if(sp.topper==="cap"){const capBack=-Math.max(railDepth,pw)/2;const capFront=faceZ+boardT/2+(_f3152&&isBob?boardT:0),_cz3152=_f3152?railZo:0;const span=(capFront-capBack)/IN;const stock=[3.5,5.5,7.25].find(w=>w>=span+.5)||span+1;const capW=(sp.capWIn!=null?+sp.capWIn:stock)*IN;const capT=(sp.capTIn!=null?+sp.capTIn:1.5)*IN;const zc=(capFront+capBack)/2-_cz3152;const trimH=(sp.capTrimIn!=null?+sp.capTrimIn:sp.wood?3.5:0)*IN;const trimT=(sp.capTrimVersion===1?sp.capTrimTIn:.75)*IN;const pa2=along(bay.a),pb2=along(bay.b);const capL=Math.hypot(pb2.x-pa2.x,pb2.z-pa2.z);if(trimH>0){[[capFront+trimT/2,0],[capBack-trimT/2,1]].filter(f=>sp.capTrimVersion!==1||sp.capTrimFaces==="both"||sp.capTrimFaces===(f[1]===0?"front":"back")).forEach(f=>{B.ctx={kind:"topper",run:run.i,bay:bay.i,index:f[1]};_e3152=_f3152?_ends3152(bay,f[1]?capBack-trimT:capFront,f[1]?capBack:capFront+trimT,pw/2,gpw/2):null;bar(bay,trimT,trimH,surfAcc,()=>bodyTop-trimH/2,"ctrim",f[0]-_cz3152);_e3152=null})}B.ctx={kind:"topper",run:run.i,bay:bay.i};const capKey="captop"+capL.toFixed(2)+"_"+capW.toFixed(3)+"_"+capT.toFixed(3);_e3152=_f3152?_ends3152(bay,zc+_cz3152-capW/2,zc+_cz3152+capW/2,pw/2,gpw/2):null;bar(bay,capW,capT,surfAcc,()=>bodyTop+capT/2,capKey,zc,()=>grainAlongX(new THREE.BoxGeometry(1,1,1),capL/3));_e3152=null}});holes.forEach((h,gi)=>{const issue=window.GFSGateReview?.placement(h,segs,holes);if(issue){window.GFSGateReview.add(B,run,h.reviewIndex??gi,issue);return;}const gradeIssue = window.GFSGateReview?.grade(h,segs);
if (gradeIssue) {
  if (run.poolLayout) run.poolLayout.check.gradeReview=true;
  if ((sp.mode === "split" && window.gvSplitPlan?.(sp.railsN || 3,sp)?.kind === "round" && sp.srGate !== "tube") || sp.mode === "alu") {
    gradeIssue.message = "Check gate clearance and swing on this slope.";
  }
  window.GFSGateReview.add(B,run,h.reviewIndex??gi,sp.mode==="chain"?{...gradeIssue,message:"Ground level changes across this opening. Check gate clearance and swing on site."}:gradeIssue);
}buildGate(B,run,h,along,{surfPanel,surfPost:_slip3152 ? surfRail : surfPost,surfAcc,H,sp,boardT,postIn,gatePostIn,mats:mats2});})}function gfsV3276BoardedWood(sp) {
  const slipfence = sp.horiz && sp.pkOverPost === 'between';
  return sp.wood && sp.gStyle !== 'framed' && !/^(chain|alu|split|ranch)$/.test(sp.mode || '') && !slipfence;
}
function gfsV3276Clip(points, distance) {
  const clipped = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const da = distance(a), db = distance(b);
    if (da >= 0) clipped.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return clipped;
}
function gfsV3276Braces(leaf, select, material, ys, frame) {
  const {width, depth, span, x, z, dir, steel, brace} = frame;
  const rails = [...ys].sort((a, b) => a - b);
  const bottom = rails[0] + width / 2, top = rails.at(-1) - width / 2;
  const run = span - 2 * width, rise = top - bottom;
  if (brace === 'none' || !(run > 0 && rise > 0)) return;
  const y = (bottom + top) / 2, length = Math.hypot(run, rise);
  const half = width * .46;
  const hingeLow = ([u, v]) => (v * run - u * rise * dir) / length;
  const hingeHigh = ([u, v]) => (v * run + u * rise * dir) / length;

  const directions = brace === 'cross' ? [hingeLow, hingeHigh] : [brace === 'hh' ? hingeHigh : hingeLow];
  directions.forEach((distance, index) => {
    const shapes = [];
    for (let i = 0; i < rails.length - 1; i++) {
      const low = rails[i] + width / 2 - y, high = rails[i + 1] - width / 2 - y;
      if (high <= low) continue;
      const rect = [[-run / 2, low], [run / 2, low], [run / 2, high], [-run / 2, high]];
      const band = gfsV3276Clip(gfsV3276Clip(rect, p => half - distance(p)), p => half + distance(p));
      const pieces = index === 0 ? [band] : [
        gfsV3276Clip(band, p => hingeLow(p) - half),
        gfsV3276Clip(band, p => -hingeLow(p) - half),
      ];
      for (const piece of pieces) {
        if (piece.length < 3) continue;
        shapes.push(new THREE.Shape(piece.map(([u, v]) => new THREE.Vector2(u, v))));
      }
    }
    if (!shapes.length) return;
    const geometry = new THREE.ExtrudeGeometry(shapes, {depth, bevelEnabled: false});
    geometry.translate(0, 0, -depth / 2);
    if (!steel) {
      const positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
      const sign = distance === hingeLow ? dir : -dir;
      for (let i = 0; i < uv.count; i++) {
        const u = positions.getX(i), v = positions.getY(i);
        uv.setXY(i, .5 + distance([u, v]) / width, (u * run + v * rise * sign) / length / 2.4);
      }
    }
    const mesh = new THREE.Mesh(geometry, material);
    if (!steel) {
      // The wood shader reads the mesh's own long axis. Turn the board flat
      // in geometry space, then return the fitted ends to their original place.
      const angle = Math.atan2(rise * (distance === hingeLow ? dir : -dir), run);
      geometry.rotateZ(-angle);
      mesh.rotation.z = angle;
    }
    mesh.position.set(x, y, z);
    leaf.add(select(mesh, 'gbrace', index));
  });
}
function gfsV3276HorizontalBoards(leaf, select, material, sp, H, frame) {
  const {span, x, faceZ, boardT, station} = frame;
  const slip = gfsV3152Slip(sp) ? slipPicketStack(sp, H) : null;
  const {bottom, joint, courses} = slip
    ? {bottom: slip.base, joint: slip.gap, courses: Array(slip.count).fill(slip.boardHeight)}
    : horizontalWoodLayout(sp, panelLayout(sp, H));
  let y = bottom + (Number(sp.gRiseIn) || 0) * IN;
  for (const [i, height] of courses.entries()) {
    const geometry = grainAlongX(new THREE.BoxGeometry(span, height, boardT), span / (2.1 + (i % 4) * .37));
    const seed = Math.sin((station + 7) * 12.9898 + i * 78.233) * 43758.5453;
    const variation = seed - Math.floor(seed) - .5;
    tintGeo(geometry, [1 + variation * .17, 1 + variation * .13, 1 + variation * .09]);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y + height / 2, -faceZ);
    y += height + joint;
    leaf.add(select(mesh, 'gpicket', i));
  }
}
function gfsV3276Lattice(leaf, select, panelMat, frameMat, frame) {
  const {span, width, depth, x, z, bot, top, steel} = frame;
  const band = top - bot, trim = 1.5 * IN, inner = span - 2 * width;
  if (band <= 4 * IN || inner <= 0) return;
  const fill = new THREE.Mesh(vinylLatticeGeometry(inner, band - 2 * trim, 0, {pitch: .4, strip: 1.5 * IN, depth: .19 * IN}), panelMat);
  fill.position.set(x, bot + band / 2, z);
  leaf.add(select(fill, 'gtopper', 0));
  [bot + trim / 2, top - trim / 2].forEach((y, i) => {
    const geo = new THREE.BoxGeometry(span, trim, steel ? depth : 3.5 * IN);
    const rail = new THREE.Mesh(steel ? geo : grainAlongX(geo, span / 2.4), frameMat);
    rail.position.set(x, y, z);
    leaf.add(select(rail, 'gtopper', i + 1));
  });
  [-1, 1].forEach((side, i) => {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(width, band - 2 * trim, depth), frameMat);
    stile.position.set(x + side * (span - width) / 2, bot + band / 2, z);
    leaf.add(select(stile, 'gtopper', i + 3));
  });
}
function buildWoodGate(B,run,hole,along,ctx){const{surfPanel,surfAcc,H,sp,boardT,postIn}=ctx;
const boardedWood=gfsV3276BoardedWood(sp),steelFrame=boardedWood&&sp.gStyle==="steel",tubeIn=+window.__gfsWoodSteelTubeIn||1.5;const mats2=ctx.mats||B.mats;const leaves=hole.double?2:1;const openRad=(run.gateOpen||0)*Math.PI/180;const hw=mats2.gateIron?mats2.gateIron():mats2.alu(1711136);let activeLeafIndex=0;const sel=(m,kind,i)=>{m.userData.selectable=true;if(steelFrame&&["grail","gstile","gbrace"].includes(kind))m.userData.nativeSteelGateFrame=true;m.userData.parts=[Object.assign({kind,index:i||0,gate:true},sp.mode==="ranch"?{run:run.i,gateIndex:hole.reviewIndex??0,leafIndex:activeLeafIndex}:{})];m.castShadow=m.receiveShadow=true;return m};const wireGate=sp.mode==="split"||sp.mode==="ranch";const _gfsSP=sp.mode==="split"&&sp.wood&&window.gvSplitPlan?window.gvSplitPlan(sp.railsN||3,sp):null;const _gk=_gfsSP?(_gfsSP.kind==="round"?"cedar":"pt"):sp.mode==="ranch"&&sp.wood===true?"ranch":"";const _gM=ctx.mats||B.mats;const _gWood=c=>sp.wood&&_gM.wood?_gM.wood(c):surfPanel;const _gF=-1;const _gBlk=_gM._mk?_gM._mk("gfsGateBlk",()=>new THREE.MeshStandardMaterial({color:1776416,roughness:.5,metalness:.45,envMapIntensity:.4})):null;const ranchSized=sp.mode==="ranch"&&sp.wood===true&&[sp.postIn,sp.railWIn,sp.railTIn].every(v=>typeof v==="number"&&Number.isFinite(v)&&v>0);const ranchShape=ranchModelGeometry(sp,H);const railT=ranchShape?ranchShape.depthIn*IN:wireGate?1.5*IN:(sp.railTIn!=null&&+sp.railTIn>0?+sp.railTIn:3.5)*IN;const railNomH=ranchShape?ranchShape.faceIn*IN:wireGate?3.5*IN:(sp.railHIn!=null&&+sp.railHIn>0?+sp.railHIn:1.5)*IN;const gOnEdge=wireGate?true:!sp.railFlat;const railVert=steelFrame?(+sp.gFrameIn>0?+sp.gFrameIn:tubeIn)*IN:_gk==="cedar"?4*IN:_gk==="pt"?5.5*IN:ranchShape?ranchShape.faceIn*IN:!wireGate&&sp.gFrameIn!=null&&+sp.gFrameIn>0?+sp.gFrameIn*IN:gOnEdge?Math.max(railNomH,railT):railNomH;const railDeep=_gk==="cedar"?4*IN:ranchShape?ranchShape.depthIn*IN:gOnEdge?Math.min(railNomH,railT):railT;const railZo=(sp.railZIn||0)*IN;const faceZ=wireGate?railZo+railDeep/2:railZo+(boardedWood&&sp.horiz?postIn*IN:railDeep)/2+boardT/2+(sp.pkZIn||0)*IN;const frameDepth=!wireGate&&+sp.gFrameTIn>0?+sp.gFrameTIn*IN:steelFrame?tubeIn*IN:railDeep;const frameGap=(sp.gFrameGapIn!=null&&Number.isFinite(+sp.gFrameGapIn)?+sp.gFrameGapIn:+sp.pkZIn||0)*IN;const frameZo=wireGate?railZo:-faceZ+boardT/2+frameGap+frameDepth/2;const GAP=(sp.gGapIn!=null&&+sp.gGapIn>0?+sp.gGapIn:1)*IN;const gpHalf=(hole.gp>0?hole.gp:(ctx.gatePostIn!=null?+ctx.gatePostIn:postIn)*IN)/2;const inset=gpHalf+GAP;if(sp.mode==="ranch"){const ranchLeafFt=hole.ft/leaves-(hole.double?gpHalf+1.5*GAP:2*inset);if(!Number.isFinite(ranchLeafFt)||ranchLeafFt+1e-8<Math.max(.5,railVert*2)){window.GFSGateReview?.add(B,run,hole.reviewIndex??0,{code:"ranch-frame-does-not-fit",message:"The preview frame and edge clearance do not fit this configured opening. Reduce the preview dimensions or clearance. Opening and post centers are unchanged; the gate is not shown."});return}}const hingeRight=hole.hingeRight!=null?!!hole.hingeRight:!!sp.gHingeRight;const swingOut=(hole.swing!=null?hole.swing:sp.gSwing||"in")==="out";const S=swingOut?-1:1;for(let li=0;li<leaves;li++){activeLeafIndex=li;const wFt=hole.ft/leaves;const hingeS=leaves===2?li===0?hole.a:hole.b:hingeRight?hole.b:hole.a;const p=along(hingeS);const dir=leaves===2?li===0?1:-1:hingeRight?-1:1;const root=new THREE.Group;root.position.set(p.x,p.y,p.z);root.rotation.y=p.ry;root.userData.gateLeafDirection=dir;const _g3152=gfsV3152FaceIn(sp),_ob3152=_g3152&&sp.mode==="bob"?boardT:0;const zHW=_g3152&&S<0?(sp.mode==="shadowbox"?-(2*railZo-faceZ)+boardT/2+.09*IN:frameZo+frameDepth/2+.09*IN):-S*(faceZ+boardT/2+_ob3152+.09*IN);const xHinge=dir*(gpHalf+GAP/2);const pivot=new THREE.Group;pivot.position.set(xHinge,0,zHW);pivot.rotation.y=openRad*dir*S;root.add(pivot);const leaf=new THREE.Group;leaf.position.set(-xHinge,0,-zHW);pivot.add(leaf);const spG=Object.assign({},sp,{pkOverPost:"between",postIn:1});let LAY;if(wireGate){const pl=sp.mode==="split"&&window.gvSplitPlan?window.gvSplitPlan(sp.railsN||3,sp):null;const ranchRails=ranchShape?ranchShape.railsIn:null;const topIn=_gk==="pt"&&pl?Math.max(...pl.railsIn)+3:ranchShape?Math.max(...ranchRails)+ranchShape.faceIn/2:(pl?pl.postAboveIn:H*12*.96)+1;const botIn=run.poolLayout?2:3;LAY={bot:botIn,bodyTop:topIn,tip:"flat",boards:[],n:0,rails:_gk==="ranch"?(ranchShape?[{y:botIn+ranchShape.faceIn/2,i:0},{y:Math.max(...ranchRails),i:ranchRails.length-1}]:[{y:botIn+1.75},{y:topIn-1.75}]):_gk==="pt"?[{y:botIn+2.75},{y:topIn-2.75}]:ranchShape?ranchRails.map(y=>({y})):[{y:botIn+1.75},{y:(botIn+topIn)/2},{y:topIn-1.75}]}}else LAY=null;const cedarRadius = _gk === "cedar" ? _gfsSP.railWIn*IN/2 : 0;
const cedarSlope = cedarRadius ? (along(hole.b).y - along(hole.a).y)/(hole.b-hole.a) : 0;
const cedarSurface = color => mats2.surface ? mats2.surface(sp,color) : _gWood(color);
if(_gk==="cedar"&&LAY&&_gfsSP){LAY.bot=2;LAY.rails=_gfsSP.railsIn.map(y=>({y}));LAY.bodyTop=Math.max(..._gfsSP.railsIn)+cedarRadius/IN;LAY.stileTop=Math.max(LAY.bodyTop+2,_gfsSP.postAboveIn)}let bottom=0;const tipOpt={dogIn:sp.dogIn,dogAng:sp.dogAng};const rw=modelGateLeafWidth(hole,inset,GAP);const rx=dir>0?inset+rw/2:-(inset+rw/2);
if(boardedWood&&hole.ft/leaves-(hole.double?inset+GAP/2:2*inset)<=2*railVert){window.GFSGateReview?.add(B,run,hole.reviewIndex??0,{code:"wood-frame-does-not-fit",message:"The frame stock and side gaps do not fit inside this gate opening. Reduce the preview frame stock or side gaps."});continue;}if(!wireGate){LAY=modelGatePanel(sp,H,rw);}bottom=LAY.bot*IN;const treatedShadowbox = sp.wood && sp.mode === "shadowbox" && isTreatedShadowbox(sp, run.styleName);
if (treatedShadowbox) LAY.boards = treatedShadowboxMeshBoards(LAY, sp);
const tip=treatedShadowbox ? "dog" : LAY.tip;const ys=[];const frameMat=wireGate?sp.wood&&mats2.wood?mats2.wood(sp.cPost):surfPanel:steelFrame?mats2.alu(0x23262a):surfAcc;LAY.rails.forEach((r,i)=>{const y=r.y*IN;ys.push(y);if(_gk){let m;if(_gk==="cedar"){// Inset the ends an inch into the stiles so the round stock reads as a fitted rail.
const span = Math.max(.1,rw-2*railVert+2*IN);
m = new THREE.Mesh(new THREE.CylinderGeometry(cedarRadius,cedarRadius,Math.hypot(span,span*cedarSlope),16,1),
  cedarSurface(sp.cRail??sp.cPanel));
m.rotation.z = Math.atan(cedarSlope)-Math.PI/2}else m=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.1,rw-2*railVert+.02*IN),_gk==="pt"?5.5*IN:railVert,railDeep),frameMat);m.position.set(rx,y+cedarSlope*rx,railZo);sel(m,"grail",r.i!=null?r.i:i);leaf.add(m);return}const middle=boardedWood&&i>0&&i<LAY.rails.length-1;
const railLength=middle?rw-2*railVert:rw;
const railGeo=new THREE.BoxGeometry(railLength,railVert,frameDepth);
const m=new THREE.Mesh(boardedWood&&!steelFrame?grainAlongX(railGeo,railLength/2.4):railGeo,frameMat);
m.position.set(rx,y,frameZo);sel(m,"grail",i);leaf.add(m)});if(!wireGate&&ys.length>=2){const yLo=Math.min.apply(null,ys)+railVert/2,yHi=Math.max.apply(null,ys)-railVert/2;const sH=yHi-yLo;if(sH>railVert)[inset+railVert/2,inset+rw-railVert/2].forEach((xx,si)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(railVert,sH,frameDepth),frameMat);m.position.set(dir*xx,(yLo+yHi)/2,frameZo);sel(m,"gstile",si);leaf.add(m)})}if(wireGate){const gTop=LAY.bodyTop*IN,gBot=LAY.bot*IN,gH=gTop-gBot;[inset+railVert/2,inset+rw-railVert/2].forEach((xx,si)=>{let m;if(_gk==="cedar"){const _sh=(LAY.stileTop?LAY.stileTop*IN:gTop+1.5*IN)-gBot;m=new THREE.Mesh(new THREE.BoxGeometry(railVert,_sh,railDeep),cedarSurface(sp.cPost));m.position.set(dir*xx,gBot+_sh/2+cedarSlope*dir*xx,railZo)}else if(_gk==="pt"){const _c=1*IN,_w=railVert,_hh=gH+3*IN,sh=new THREE.Shape;sh.moveTo(-_w/2,0);sh.lineTo(_w/2,0);sh.lineTo(_w/2,_hh-_c);sh.lineTo(_w/2-_c,_hh);sh.lineTo(-_w/2+_c,_hh);sh.lineTo(-_w/2,_hh-_c);sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:railDeep,bevelEnabled:false});g.translate(0,0,-railDeep/2);m=new THREE.Mesh(g,frameMat);m.position.set(dir*xx,gBot,railZo)}else{m=new THREE.Mesh(new THREE.BoxGeometry(railVert,gH,railDeep),frameMat);m.position.set(dir*xx,gBot+gH/2,railZo)}sel(m,"gframe",si);leaf.add(m)});const fenceWire=window.gvWireRule?window.gvWireRule(sp):null;const framedWire = _gk === "pt" || _gk === "ranch";
const wr = (_gk && sp.gMesh === false) ? null : fenceWire ||
  (framedWire && (sp.gMesh === true || sp.wire !== "none" && sp.srMesh !== "none") ? {openW:2,openH:4} : null);if(wr){const col=sp.meshCol==="black"?1777186:sp.meshCol==="green"?2972214:9934223;const wmat=mats2._mk?mats2._mk("ww"+col,()=>new THREE.MeshStandardMaterial({color:col,roughness:sp.meshCol?.6:.65,metalness:sp.meshCol?.1:.25,envMapIntensity:.08})):new THREE.MeshStandardMaterial({color:col});const oW=wr.openW*IN,oH=wr.openH*IN,ga=window.gvWireGaugeFt?window.gvWireGaugeFt(sp.wireGa):.11*IN;const fitWire=_gk==="pt"||_gk==="ranch", wireW=rw-(fitWire?ga:0),wireH=gH-(fitWire?ga:0);const nv=Math.max(2,Math.floor(wireW/oW)+1),nh=Math.max(2,Math.floor(wireH/oH)+1);const grid=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),wmat,nv+nh);const tm=new THREE.Matrix4;let k=0;
if(fitWire){
  const z = railZo+(sp.srWireSide==="out"?-1:1)*(railDeep/2+ga*.51);
  const quaternion = new THREE.Quaternion();
  for(let i=0;i<nv;i++){
    const x = dir*(inset+ga/2+Math.min(wireW,i*oW));
    tm.compose(new THREE.Vector3(x,gBot+gH/2,z),quaternion,new THREE.Vector3(ga,gH,ga));
    grid.setMatrixAt(k++,tm);
  }
  for(let j=0;j<nh;j++){
    const y = gBot+ga/2+Math.min(wireH,j*oH);
    tm.compose(new THREE.Vector3(rx,y,z),quaternion,new THREE.Vector3(rw,ga,ga*1.02));
    grid.setMatrixAt(k++,tm);
  }
}else{const wireSide = sp.srWireSide === "out" ? -1 : 1;
const zW = cedarRadius ? railZo+wireSide*(Math.max(railDeep/2,cedarRadius)+ga/2) : railZo-S*(railDeep/2+ga);
for(let i=0;i<nv;i++){
  const xx=dir*(inset+Math.min(rw,i*oW));
  tm.compose(new THREE.Vector3(xx,gBot+gH/2+cedarSlope*xx,zW),new THREE.Quaternion,new THREE.Vector3(ga,gH,ga));
  grid.setMatrixAt(k++,tm)
}
for(let j=0;j<nh;j++){
  const yy=gBot+Math.min(gH,j*oH);
  tm.compose(new THREE.Vector3(rx,yy+cedarSlope*rx,zW),new THREE.Quaternion,new THREE.Vector3(rw,ga,ga*1.02));
  tm.elements[1] = rw*cedarSlope;
  grid.setMatrixAt(k++,tm)
}}grid.instanceMatrix.needsUpdate=true;grid.castShadow=false;grid.receiveShadow=true;grid.userData.selectable=true;grid.userData.parts=[Object.assign({kind:"wire",gate:true},sp.mode==="ranch"?{run:run.i,gateIndex:hole.reviewIndex??0,leafIndex:activeLeafIndex}:{})];leaf.add(grid)}}if(_gk&&ys.length>=2){const _bm=sp.gBrace==null||sp.gBrace===""?(_gk==="ranch"?"cross":_gk==="cedar"?"built":"auto"):sp.gBrace;if (_bm !== "none" && _gk === "cedar") {
  const low = Math.min(...ys), high = Math.max(...ys);
  const a = rx-rw/2+railVert, b = rx+rw/2-railVert;
  const cross = _bm === "built" || _bm === "cross";
  const addBrace = (index, side, risesRight) => {
    const yA = (risesRight ? low : high) + cedarSlope*a;
    const yB = (risesRight ? high : low) + cedarSlope*b;
    const length = Math.hypot(b-a,yB-yA);
    const shape = new THREE.Shape();
    shape.moveTo(cedarRadius,0);
    shape.absarc(0,0,cedarRadius,0,Math.PI,false);
    shape.lineTo(cedarRadius,0);
    const geometry = new THREE.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:8});
    geometry.translate(0,0,-length/2);
    geometry.rotateX(Math.PI/2);
    if (side < 0) geometry.rotateY(Math.PI);
    const brace = new THREE.Mesh(geometry,cedarSurface(sp.cRail??sp.cPanel));
    brace.rotation.z = Math.atan2(yB-yA,b-a)-Math.PI/2;
    brace.position.set(rx,(yA+yB)/2,railZo+side*cedarRadius);
    sel(brace,"gbrace",index);
    leaf.add(brace);
  };
  addBrace(0,_gF,cross ? _gF > 0 : _bm === "hh" ? dir < 0 : dir > 0);
  if (cross) addBrace(1,-_gF,_gF < 0);
}else if(_bm!=="none"){
  const railFace = _gk==="pt" ? 5.5*IN : railVert;
  const bottom = Math.min(...ys)+railFace/2, top = Math.max(...ys)-railFace/2;
  const width = rw-2*railVert, height = top-bottom;
  if(width>.02 && height>.02){
    const cross = _bm==="cross";
    const addBrace = (up,index) => {
      const geometry = woodRailGateBrace(width,height,3.5*IN,railDeep,up,cross);
      const m = new THREE.Mesh(geometry,frameMat);
      m.scale.x = dir;
      m.position.set(dir*(inset+railVert),bottom,railZo);
      sel(m,"gbrace",index);
      leaf.add(m);
    };
    addBrace(_bm!=="hh",0);
    if(cross) addBrace(false,1);
  }
}}const brace=_gk?"none":sp.gBrace||"auto";
if(boardedWood&&ys.length>=2)gfsV3276Braces(leaf,sel,frameMat,ys,{width:railVert,depth:frameDepth,span:rw,x:rx,z:frameZo,dir,steel:steelFrame,brace});
else if(brace!=="none"&&ys.length>=2){const y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);const framed=!wireGate;const dx=framed?Math.max(rw*.5,rw-2*railVert):rw;const dy=framed?Math.max(railVert,y1-y0-railVert):y1-y0;const len=Math.hypot(dx,dy);const ang=Math.atan2(dy,dx);const mk=a=>{const m=new THREE.Mesh(new THREE.BoxGeometry(len,railVert*.92,wireGate?frameDepth*.9:frameDepth),frameMat);m.position.set(rx,(y0+y1)/2,wireGate?railZo:frameZo);m.rotation.z=a*dir;return m};if(brace==="cross"){const m1=mk(ang),m2=mk(-ang);sel(m1,"gbrace",0);sel(m2,"gbrace",1);leaf.add(m1);leaf.add(m2)}else{const m=mk(brace==="hh"?-ang:ang);sel(m,"gbrace");leaf.add(m)}}const woodM=sp.wood&&mats2.woodVaried?mats2.woodVaried(sp.cPanel,sp):surfPanel;const isSBg=sp.mode==="shadowbox",isBobG=sp.mode==="bob";
const horizontalCourses = sp.horiz && (boardedWood || gfsV3152Slip(sp));
if(horizontalCourses)gfsV3276HorizontalBoards(leaf,sel,woodM,sp,H,{span:rw,x:rx,faceZ,boardT,station:hole.a});(horizontalCourses?[]:LAY.boards).forEach((bd,i)=>{const hq=treatedShadowbox||boardedWood?Math.max(.05,(bd.top-LAY.bot)*IN):Math.max(.05,Math.round(bd.len*IN*96)/96);const bwB=bd.w*IN*(sp.exactBoardOnBoardWidth||LAY.fittedPrivacyGate?1:isBobG?1.04:treatedShadowbox||LAY.fixedPicketSpacing?1:.99);const backRow=!!bd.back;const zB=_ob3152?(backRow?faceZ:faceZ+boardT):backRow?isSBg?2*railZo-faceZ:faceZ-boardT*.55:faceZ;const seed=Math.sin((hole.a+7)*12.9898+i*78.233)*43758.5453;const jit=seed-Math.floor(seed)-.5;const seed2=Math.sin((hole.a+3)*39.3467+i*11.913)*24634.6345;const jit2=seed2-Math.floor(seed2)-.5;const gv=sp.wood?Math.abs(Math.round(seed2*31))%16:0;const g=grainWindow(tip!=="flat"?picketGeo(bwB,hq,boardT,tip,tipOpt):new THREE.BoxGeometry(bwB,hq,boardT),gv);if(sp.wood)tintGeo(g,[1+jit*.07+jit2*.02,1+jit*.065,1+jit*.06-jit2*.015]);const m=new THREE.Mesh(g,backRow?surfAcc:sp.wood?woodM:surfPanel);const bx=dir*(inset+bd.cx*IN);const gateBoardZ=steelFrame&&backRow&&isSBg?frameZo+frameDepth/2+boardT/2+frameGap:-zB;
m.position.set(bx,bottom+hq/2,gateBoardZ);sel(m,"gpicket",i);leaf.add(m);if(sp.wood&&!backRow)ys.forEach((ry2,ri)=>{if(ry2<bottom||ry2>bottom+hq)return;[-bwB*.27,bwB*.27].forEach((ddx,si)=>{const sc=new THREE.Mesh(new THREE.CylinderGeometry(.1875*IN,.1875*IN,.04*IN,10),mats2.screw(0x24262a));sc.rotation.x=Math.PI/2;sc.position.set(bx+ddx,ry2,-(faceZ+boardT/2+_ob3152+.012*IN));sel(sc,"fastener",ri*2+si);leaf.add(sc)})})});(function addWoodGateFinish(THREE, leaf, spec, material, onReview = () => {}) {
  if (spec.capTrimVersion !== 1 || !spec.wood || spec.topper !== 'cap' || !['solid', 'shadowbox', 'bob'].includes(spec.mode)) return [];
  const review = message => {
    const issue = {code: 'cap-trim-needs-review', message: message + ' Gate cap and trim are not shown.'};
    leaf.userData.capTrimIssue = issue;
    onReview(issue);
    return [];
  };
  const dims = ['capWIn', 'capTIn', 'capTrimIn', 'capTrimTIn'].map(k => spec[k]);
  if (!dims.every(v => typeof v === 'number' && Number.isFinite(v) && v > 0) || !['front', 'back', 'both'].includes(spec.capTrimFaces)) return review('Confirm the cap-and-trim dimensions and trimmed faces.');
  const boxes = [];
  leaf.children.forEach(m => {
    if (!m.isMesh || !m.userData.parts?.some(p => p.kind === 'gpicket')) return;
    m.geometry.computeBoundingBox(); m.updateMatrix();
    boxes.push(m.geometry.boundingBox.clone().applyMatrix4(m.matrix));
  });
  if (!boxes.length) return review('The gate picket dimensions could not be resolved.');
  const bounds = boxes.reduce((a, b) => a.union(b), new THREE.Box3());
  const [capW, capT, trimH, trimT] = dims.map(v => v / 12);
  const depth = bounds.clone();
  leaf.children.forEach(m => {
    if (!m.isMesh || !m.userData.parts?.some(p => ['grail', 'gstile', 'gbrace'].includes(p.kind))) return;
    m.geometry.computeBoundingBox(); m.updateMatrix();
    const frame = m.geometry.boundingBox.clone().applyMatrix4(m.matrix);
    // Lower bracing cannot widen the cap or move trim away from the top
    // pickets. Include only frame members intersecting the actual trim course.
    if(frame.max.y >= bounds.max.y - trimH && frame.min.y <= bounds.max.y) depth.union(frame);
  });
  const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
  center.z = (depth.min.z + depth.max.z) / 2;
  if (capW + 1e-7 < depth.max.z - depth.min.z) return review('The chosen cap does not span the gate infill and frame.');
  const result = [];
  const box = (w, h, d, x, y, z, kind, face) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    m.userData.selectable = true; m.userData.parts = [{kind, gate: true, face}];
    leaf.add(m); result.push(m);
  };
  box(size.x, capT, capW, center.x, bounds.max.y + capT / 2, center.z, 'gcap', 'top');
  // The existing wood gate's finished/front picket face is negative local Z.
  if (spec.capTrimFaces !== 'back') box(size.x, trimH, trimT, center.x, bounds.max.y - trimH / 2, depth.min.z - trimT / 2, 'gcaptrim', 'front');
  if (spec.capTrimFaces !== 'front') box(size.x, trimH, trimT, center.x, bounds.max.y - trimH / 2, depth.max.z + trimT / 2, 'gcaptrim', 'back');
  return result;
})(THREE,leaf,sp,surfAcc,issue=>window.GFSGateReview.add(B,run,hole.reviewIndex??0,issue));if(boardedWood&&sp.topper==="lattice")gfsV3276Lattice(leaf,sel,surfPanel,frameMat,{span:rw,width:railVert,depth:frameDepth,x:rx,z:frameZo,bot:LAY.bodyTopFull*IN,top:H+(Number(sp.gRiseIn)||0)*IN,steel:steelFrame});
const gateHFt=(LAY.bodyTop-LAY.bot)/12;const woodCount=woodHingesPerLeaf(sp,sp.gHinges);const nH=woodCount??(sp.gHinges!=null?Math.max(2,Math.min(4,Math.round(sp.gHinges))):gateHFt>=5.5?3:2);const zScrew=zHW-S*.1*IN;const hy=ys.slice().sort((a,b)=>a-b);const bodyTopY=LAY.bodyTop*IN;const HH=8*IN;const BR=.34*IN;const WING=2.4*IN;const wingGeo=(()=>{const t=.16*IN,oh=HH*.23;const sh=new THREE.Shape;sh.moveTo(0,HH/2);sh.quadraticCurveTo(WING*.62,HH*.3,WING,oh);sh.lineTo(WING,-oh);sh.quadraticCurveTo(WING*.62,-HH*.3,0,-HH/2);sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false,curveSegments:4});g.translate(0,0,-t/2);return g})();const screwGeo=new THREE.CylinderGeometry(.15*IN,.15*IN,.3*IN,8);const screwMat=B.mats.screw?B.mats.screw(1777187):hw;if(wireGate&&(_gk==="pt"||_gk==="ranch")){const _hm=_gBlk||hw,_sL=Math.min(rw*.55,(_gk==="pt"?11:13)*IN);hingeStations(Math.min(...ys),Math.max(...ys),woodCount??2).forEach((y,hi)=>{const bar=new THREE.Mesh(new THREE.CylinderGeometry(.3*IN,.3*IN,3.2*IN,10),_hm);bar.position.set(xHinge,y,zHW);sel(bar,"ghinge",hi);root.add(bar);const tp=new THREE.Mesh(new THREE.BoxGeometry(1.4*IN,5.5*IN,.16*IN),_hm);tp.position.set(xHinge-dir*.95*IN,y,zHW);sel(tp,"ghinge",hi);root.add(tp);const sg=new THREE.Shape;sg.moveTo(0,-.85*IN);sg.lineTo(_sL*.82,-.42*IN);sg.lineTo(_sL,0);sg.lineTo(_sL*.82,.42*IN);sg.lineTo(0,.85*IN);sg.closePath();const gg=new THREE.ExtrudeGeometry(sg,{depth:.16*IN,bevelEnabled:false});gg.translate(0,0,-.08*IN);const st=new THREE.Mesh(gg,_hm);st.position.set(xHinge+dir*.25*IN,y,zHW);if(dir<0)st.rotation.y=Math.PI;sel(st,"ghinge",hi);leaf.add(st);[.3,.62,.88].forEach(f=>{const sc=new THREE.Mesh(screwGeo,screwMat);sc.rotation.x=Math.PI/2;sc.position.set(xHinge+dir*(.25*IN+_sL*f),y,zHW-S*.1*IN);sel(sc,"ghinge",hi);leaf.add(sc)})})}else if(wireGate){const PIN=.25*IN,SHANK=.19*IN;const hookY=hingeStations(ys[0]+2.5*IN,ys[ys.length-1]-2.5*IN,woodCount??2);const hookMat=hw;hookY.forEach((y,hi)=>{const shankL=GAP/2+.6*IN;const shank=new THREE.Mesh(new THREE.CylinderGeometry(SHANK,SHANK,shankL,8),hookMat);shank.rotation.z=Math.PI/2;shank.position.set(xHinge-dir*shankL/2,y-1*IN,zHW);sel(shank,"ghinge",hi);root.add(shank);const pin=new THREE.Mesh(new THREE.CylinderGeometry(PIN,PIN,3.2*IN,10),hookMat);pin.position.set(xHinge,y+.5*IN,zHW);sel(pin,"ghinge",hi);root.add(pin);const eye=new THREE.Mesh(new THREE.TorusGeometry(PIN+.16*IN,.14*IN,8,16),hookMat);eye.rotation.x=Math.PI/2;eye.position.set(xHinge,y+.4*IN,zHW);sel(eye,"ghinge",hi);leaf.add(eye);const eyeL=GAP/2+1.4*IN;const eyeShank=new THREE.Mesh(new THREE.CylinderGeometry(SHANK,SHANK,eyeL,8),hookMat);eyeShank.rotation.z=Math.PI/2;eyeShank.position.set(xHinge+dir*(eyeL/2+PIN*.6),y+.4*IN,zHW);sel(eyeShank,"ghinge",hi);leaf.add(eyeShank)})}else for(let hi=0;hi<nH;hi++){const y=hy.length>=nH?hy[Math.round(hi*(hy.length-1)/Math.max(1,nH-1))]:bottom+(hi+.5)/nH*(bodyTopY-bottom);const bl=new THREE.Mesh(new THREE.CylinderGeometry(BR,BR,HH,12),hw);bl.position.set(xHinge,y,zHW);sel(bl,"ghinge",hi);root.add(bl);[-1,0,1].forEach(k=>{const kn=new THREE.Mesh(new THREE.CylinderGeometry(BR*1.18,BR*1.18,HH*.13,12),hw);kn.position.set(xHinge,y+k*HH*.33,zHW);sel(kn,"ghinge",hi);root.add(kn)});const wing=(xdir,host2)=>{const m=new THREE.Mesh(wingGeo,hw);m.position.set(xHinge,y,zHW);if(xdir<0)m.rotation.y=Math.PI;m.castShadow=true;sel(m,"ghinge",hi);host2.add(m);[-1,1].forEach(sy=>{const sc=new THREE.Mesh(screwGeo,screwMat);sc.rotation.x=Math.PI/2;sc.position.set(xHinge+xdir*WING*.68,y+sy*HH*.13,zScrew);sel(sc,"ghinge",hi);host2.add(sc)})};wing(-dir,root);wing(dir,leaf)}const ly=Math.min(bodyTopY-8*IN,bottom+(bodyTopY-bottom)*.62);const xLeafEdge=dir*(inset+rw);const single=!hole.double;const host=single?root:leaf;const recX=single?dir*(wFt-gpHalf-.08*IN):xLeafEdge+dir*.45*IN;if(_gk==="cedar"){const _yL=(LAY.stileTop||LAY.bodyTop)*IN-3*IN;if(single||li===1){const _xs=dir*(inset+rw-railVert/2),_xp=dir*wFt,_R=single?Math.abs(_xp-_xs)/2+Math.max(gpHalf,railVert/2)+.3*IN:GAP/2+railVert+.4*IN,_zR=(single?Math.max(gpHalf,railDeep/2):railDeep/2)+.35*IN;const lp=new THREE.Mesh(new THREE.TorusGeometry(_R,.2*IN,6,28),hw);lp.rotation.x=Math.PI/2;lp.scale.y=_zR/_R;lp.position.set(single?(_xs+_xp)/2:_xp,_yL,railZo);sel(lp,"glatch",0);root.add(lp)}}else if(wireGate){const fx=single?dir*(wFt-gpHalf):xLeafEdge+dir*.45*IN;const fy=ly;const plate=new THREE.Mesh(new THREE.BoxGeometry(1.5*IN,2.6*IN,.16*IN),hw);plate.position.set(fx-dir*.9*IN,fy,zHW);sel(plate,"glatch",0);host.add(plate);const pivot2=new THREE.Mesh(new THREE.CylinderGeometry(.22*IN,.22*IN,.9*IN,8),hw);pivot2.rotation.x=Math.PI/2;pivot2.position.set(fx-dir*.9*IN,fy,zHW+.25*IN*(S>0?1:-1)*0);sel(pivot2,"glatch",1);host.add(pivot2);const barL=6.5*IN;const bar=new THREE.Mesh(new THREE.BoxGeometry(barL,.8*IN,.2*IN),hw);bar.position.set(fx-dir*.9*IN-dir*(barL/2-.4*IN),fy,zHW-S*.22*IN);sel(bar,"glatch",2);host.add(bar);const keep=new THREE.Mesh(new THREE.BoxGeometry(1.2*IN,1.2*IN,.9*IN),hw);keep.position.set(xLeafEdge-dir*1.3*IN,fy-.9*IN,zHW-S*.3*IN);sel(keep,"glatch",3);leaf.add(keep);[-1,1].forEach(sy=>{const sc=new THREE.Mesh(screwGeo,screwMat);sc.rotation.x=Math.PI/2;sc.position.set(fx-dir*.9*IN,fy+sy*.95*IN,zHW-S*.1*IN);sel(sc,"glatch",5);host.add(sc)})}else{const xPostFace=single?dir*(wFt-gpHalf):xLeafEdge+dir*GAP;const zArm=zHW-S*.34*IN;const brk=new THREE.Mesh(new THREE.BoxGeometry(1.5*IN,3.2*IN,.16*IN),hw);brk.position.set(xLeafEdge-dir*2.4*IN,ly,zHW);sel(brk,"glatch",0);leaf.add(brk);const pv=new THREE.Mesh(new THREE.CylinderGeometry(.24*IN,.24*IN,.75*IN,10),hw);pv.rotation.x=Math.PI/2;pv.position.set(xLeafEdge-dir*2.4*IN,ly,zHW-S*.25*IN);sel(pv,"glatch",1);leaf.add(pv);[-1,1].forEach(sy=>{const sc=new THREE.Mesh(screwGeo,screwMat);sc.rotation.x=Math.PI/2;sc.position.set(xLeafEdge-dir*2.4*IN,ly+sy*1.15*IN,zScrew);sel(sc,"glatch",5);leaf.add(sc)});const armL=8*IN;const arm=new THREE.Mesh(new THREE.BoxGeometry(armL,1*IN,.19*IN),hw);arm.position.set(xLeafEdge-dir*2.4*IN+dir*(armL/2-.7*IN),ly,zArm);sel(arm,"glatch",2);leaf.add(arm);const tab=new THREE.Mesh(new THREE.BoxGeometry(.7*IN,.9*IN,.19*IN),hw);tab.position.set(xLeafEdge-dir*.6*IN,ly+.9*IN,zArm);sel(tab,"glatch",3);leaf.add(tab);const cx=xPostFace+dir*2*IN;const cplate=new THREE.Mesh(new THREE.BoxGeometry(1.5*IN,2.8*IN,.16*IN),hw);cplate.position.set(cx,ly-.2*IN,zHW);sel(cplate,"glatch",4);host.add(cplate);const seat=new THREE.Mesh(new THREE.BoxGeometry(1.5*IN,.22*IN,.95*IN),hw);seat.position.set(cx,ly-.61*IN,zHW-S*.4*IN);sel(seat,"glatch",4);host.add(seat);const lip=new THREE.Mesh(new THREE.BoxGeometry(1.5*IN,1.1*IN,.16*IN),hw);lip.position.set(cx,ly-.1*IN,zHW-S*.8*IN);sel(lip,"glatch",4);host.add(lip);[-1,1].forEach(sy=>{const sc=new THREE.Mesh(screwGeo,screwMat);sc.rotation.x=Math.PI/2;sc.position.set(cx,ly-.2*IN+sy*1.05*IN,zScrew);sel(sc,"glatch",5);host.add(sc)});const zBoardFace=-(faceZ+boardT/2),zRailFace=isSBg?faceZ-2*railZo+boardT/2:frameZo+frameDepth/2;const hx=xLeafEdge-dir*(railVert/2+.05*IN),hy2=ly-4.5*IN;[[zBoardFace,-1],[zRailFace,1]].forEach(([hz,fz],k)=>{const stand=1.4*IN;[-1,1].forEach(e=>{const leg=new THREE.Mesh(new THREE.CylinderGeometry(.28*IN,.28*IN,stand,12),hw);leg.rotation.x=Math.PI/2;leg.position.set(hx,hy2+e*2.6*IN,hz+fz*stand/2);sel(leg,"ghandle",k);leaf.add(leg);const foot=new THREE.Mesh(new THREE.CylinderGeometry(.55*IN,.55*IN,.15*IN,14),hw);foot.rotation.x=Math.PI/2;foot.position.set(hx,hy2+e*2.6*IN,hz+fz*.075*IN);sel(foot,"ghandle",k);leaf.add(foot)});const grip=new THREE.Mesh(new THREE.CylinderGeometry(.34*IN,.34*IN,6*IN,14),hw);grip.position.set(hx,hy2,hz+fz*(stand-.1*IN));sel(grip,"ghandle",k);leaf.add(grip)})}const dropRod=autoBoolean(sp.gDrop,hole.double);if(dropRod&&hole.double&&li===1&&(_gk==="cedar"||_gk==="pt")){const _ry=Math.max(6*IN,Math.min(...ys)-(_gk==="pt"?3.5:3)*IN),_rx=xLeafEdge-dir*railVert/2,_rz=railZo+(_gk==="cedar"?_gF:-S)*(railDeep/2+(_gk==="cedar"?.6:.45)*IN);const rod=new THREE.Mesh(new THREE.CylinderGeometry(.3*IN,.3*IN,_ry+1*IN,8),hw);rod.position.set(_rx,(_ry-1*IN)/2,_rz);sel(rod,"gdrop");leaf.add(rod);[.35,.8].forEach((f,k)=>{const g=new THREE.Mesh(new THREE.BoxGeometry(1.3*IN,.8*IN,.9*IN),hw);g.position.set(_rx,_ry*f,_rz);sel(g,"gdrop",1+k);leaf.add(g)})}else if(dropRod&&hole.double&&li===1){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.3*IN,.3*IN,(LAY.bodyTop*IN-bottom)*.66,8),hw);rod.position.set(xLeafEdge-dir*2.2*IN,bottom+(LAY.bodyTop*IN-bottom)*.33,railZo-railT*.7);sel(rod,"gdrop");leaf.add(rod)}B.group.add(root)}}/*gfsV3272VinylGate*/
function rafabGateProfile(sp,H,rise,name) {
  const ranch=sp.mode==="ranch";
  const layout=panelLayout(sp,H);
  setCascadeBottomRail(layout, sp, name);
  const midland=ranch&&typeof midlandRailFractions==="function"?midlandRailFractions(sp):null;
  const railCenters=ranch?(midland?midland.map(frac=>frac*H/IN):sp.rails?.length?sp.rails:window._bpxRailsIn(sp,H)):layout.rails.map(r=>r.y);
  const railH=(ranch?5.5:layout.rails[0].h)*IN;
  const railT=(ranch?1.5:+sp.railTIn||2)*IN;
  const rails=railCenters.map(y=>y*IN).sort((a,b)=>b-a);
  const bottom=rails.at(-1)-railH/2;
  const top=rails[0]+railH/2+rise;
  const topper=window._bpxVinylTopper(sp,H);
  const upperRail=topper?Math.max(top,topper.railTop*IN+rise):top;
  const envelope=topper?Math.max(upperRail,topper.picketTop*IN+rise):upperRail;
  const family = vinylPicketFamily(name) ?? sp.v3270VinylPicketFamily;
  const evenPickets = isBedfordPicketFamily(family) && sp.mode === 'picket' && !sp.wood &&
    !sp.horiz && !sp.altBoardIn && +sp.gapIn === 2 &&
    layout.bw === (family.startsWith('hw ') ? 1.375 : 1.5);
  return {ranch,layout,rails,railH,railT,bottom,top,topper,upperRail,envelope,evenPickets};
}

// Rafab shows J-metal inside both stiles and aluminum inside the top and bottom rails.
// The insert cross sections are illustrative. They fit inside the selected vinyl stock.
function addRafabGateFrame(B,leaf,X,box,sel,sp,profile,x0,lw,sW,rise,surfPost,surfRail) {
  const {ranch,rails,railH,railT,bottom,upperRail,topper}=profile;
  const inside=lw-2*sW, center=x0+lw/2;
  const reveal=(sp.gStileAboveIn!=null?Math.max(0,+sp.gStileAboveIn):1)*IN;
  const stileTop=upperRail+reveal;
  const capH=Math.min(.125*IN,(stileTop-bottom)/4);
  const skin=.125*IN, metal=.08*IN, join=Math.min(IN,sW*.4);
  const stock=sW-2*skin;
  const inserts=[];
  const insert=(role,w,h,d,x,y,z,angle=0)=>{
    inserts.push({role,w,h,d,x:X(x),y,z,angle:X(angle)});
  };
  for(const side of [0,1]){
    const x=x0+(side?lw-sW/2:sW/2);
    const h=stileTop-bottom-capH;
    sel(box(sW,h,sW,x,bottom+h/2,0,surfPost),"gstile",side);
    sel(box(sW-.02*IN,capH,sW-.02*IN,x,stileTop-capH/2,0,surfPost),"gcap",side);

    const web=x+(side?1:-1)*(stock-metal)/2, y=bottom+h/2;
    insert("stile-web",metal,h-.25*IN,stock,web,y,0);
    insert("stile-flange",stock,h-.25*IN,metal,x,y,(stock-metal)/2);
    insert("stile-short-return",stock*.55,h-.25*IN,metal,x+(side?1:-1)*stock*.225,y,-(stock-metal)/2);
  }

  const hasCurvedRail=!ranch&&!sp.pkThrough&&sp.picketRailShape!=="straight"&&(sp.topper==="scallop"||sp.arch);
  const rail=(y,h,d,index,{reinforced=false,curved=false,topCourse=false}={})=>{
    const length=inside+2*join;
    const segments=curved?14:1;
    for(let i=0;i<segments;i++){
      const xa=center-length/2+length*i/segments, xb=xa+length/segments;
      const ya=y-(curved?topDropIn(sp,i/segments)*IN:0);
      const yb=y-(curved?topDropIn(sp,(i+1)/segments)*IN:0);
      const angle=Math.atan2(yb-ya,xb-xa), width=Math.hypot(xb-xa,yb-ya);
      const x=(xa+xb)/2, yy=(ya+yb)/2;
      if(!topCourse)sel(box(width+(curved?.02*IN:0),h,d,x,yy,0,surfRail,angle),ranch?"gframe":"grail",index);
      if(!reinforced)continue;
      // The pocket opens toward the infill. Keep the insert's web and flanges away
      // from the outer shell and let its ends reach the metal inside the stiles.
      const depth=Math.min(d-2*skin,stock), leg=Math.min(h*.28,.85*IN);
      if(depth<=2*metal)continue;
      const open=topCourse||index===0?-1:1;
      const face=yy-open*(h/2-skin-metal/2);
      insert("rail-web",width,metal,depth,x,face,0,angle);
      for(const sign of [-1,1]){
        insert("rail-flange",width,leg,metal,x,face+open*leg/2,sign*(depth-metal)/2,angle);
      }
    }
  };
  rails.forEach((y,i)=>rail(y+(i===0?rise:0),railH,railT,i,{
    reinforced:i===rails.length-1||i===0&&!topper,curved:i===0&&hasCurvedRail
  }));
  if(topper)rail(topper.railY*IN+rise,topper.railH*IN,topper.railT*IN,0,{reinforced:true,topCourse:true});

  const steel=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),B.mats.alu(0xaeb7bc),inserts.length);
  const transform=new THREE.Matrix4(),rotation=new THREE.Quaternion(),zAxis=new THREE.Vector3(0,0,1);
  inserts.forEach(({w,h,d,x,y,z,angle},i)=>{
    steel.setMatrixAt(i,transform.compose(new THREE.Vector3(x,y,z),rotation.setFromAxisAngle(zAxis,angle),new THREE.Vector3(w,h,d)));
  });
  steel.userData.parts=inserts.map(({role},index)=>({kind:"gateReinforcement",role,index,gate:true}));
  leaf.add(steel);
}

function addRafabGateInfill(B,leaf,box,sel,X,sp,H,profile,x0,lw,sW,rise,boardT,surfPanel,surfRail) {
  if(profile.ranch)return;
  const width=lw-2*sW, start=x0+sW;
  const isPrivacy=sp.mode==="solid"||sp.mode==="bob"||!sp.mode;
  // Match panelLayout’s clear span to the opening between the leaf uprights.
  const layout=panelLayout({...sp,pkOverPost:"between"},H,width+(profile.layout.postIn+.12)*IN);
  const dropAt=x=>topDropIn(sp,x/width);
  const spacing = profile.evenPickets ? evenBedfordPickets(layout.boards, layout.x0, width / IN) : null;
  let boards = (spacing?.boards ?? layout.boards).map(b => ({...b, cx:(b.cx - layout.x0) * IN, w:b.w * IN}));
  if(isPrivacy){
    const bw=layout.bw*IN,count=Math.max(1,Math.ceil(width/bw-1e-6));
    const end=(width-Math.max(0,count-2)*bw)/Math.min(2,count);
    let cursor=0;
    boards=Array.from({length:count},(_,i)=>{
      const w=i===0||i===count-1?end:bw, cx=cursor+w/2;
      cursor+=w;
      return {i,cx,w,bot:layout.bot,top:layout.bodyTop-dropAt(cx)};
    });
  }

  for(const {i,cx,w:stockWidth,bot,top} of boards){
    const low=bot*IN, high=top*IN+rise, height=high-low;
    if(height<=0)continue;
    const w=Math.min(stockWidth,width);
    const x=Math.min(width-w/2,Math.max(w/2,cx));
    const tip=isPrivacy?"flat":layout.tip;
    const m=tip==="flat"?box(w+(isPrivacy?.025*IN:0),height,boardT,start+x,low+height/2,0,surfPanel):new THREE.Mesh(picketGeo(w,height,boardT,tip,{dogIn:sp.dogIn,dogAng:sp.dogAng}),surfPanel);
    if(tip!=="flat"){
      m.position.set(X(start+x),low+height/2,0);
      m.castShadow=m.receiveShadow=true;
      leaf.add(m);
    }
    sel(m,"gpicket",i);
    if(isPrivacy&&i>0){
      const seamX=start+cx-w/2;
      for(const sign of [-1,1]){
        const seam=box(.047*IN,height,.018*IN,seamX,low+height/2,sign*boardT/2,B.mats.ao(.28));
        seam.castShadow=false;
      }
    }
  }

  if(isPrivacy){
    // The Rockport drawing specifies the 1.5 in section and .100 in wall.
    // Other styles reuse the same model channel where it fits their infill.
    const channelDepth=Math.max(1.5*IN,boardT+.2*IN),wall=.1*IN;
    [start,start+width].forEach((end,i)=>{
      const t=profile.topper?profile.rails[0]+rise-profile.railH/2:layout.bodyTop*IN+rise;
      const b=profile.bottom+profile.railH, height=t-b;
      if(height<=0)return;
      const sign=i===0?1:-1,x=end+sign*.25*IN;
      for(const face of [-1,1]){
        sel(box(.5*IN,height,wall,x,b+height/2,face*(channelDepth-wall)/2,surfRail),"gchannel",i);
      }
    });
  }
  vinylTopperGate(B,leaf,X,sp,H,x0,lw,sW,rise,surfPanel);
}

function buildVinylGate(B,run,hole,along,ctx){const{surfPanel,surfPost,surfAcc,H,sp,boardT}=ctx;const leaves=hole.double?2:1;const openRad=(run.gateOpen||0)*Math.PI/180;const dd=window.GFS&&window.GFS.bpxDefaults?window.GFS.bpxDefaults(sp,H):{};const postIn=dd.postIn||5;const pw=(hole.gp>0?hole.gp:postIn*IN);const gRise=(sp.gRiseIn!=null?sp.gRiseIn:0)*IN;
const profile=rafabGateProfile(sp,H,gRise,run.styleName);
const {railH,bottom:yBot,top:yTop}=profile;
const gh=profile.envelope-yBot;
const stileWidth=(+sp.gStileIn>0?+sp.gStileIn:3)*IN;
// The existing hardware keeps its horizontal mounting offsets until S14.
const sW=(+sp.gStileIn>0?+sp.gStileIn:3.5)*IN,sT=stileWidth;
const gapH=(sp.gGapIn!=null&&+sp.gGapIn>0?+sp.gGapIn:1)*IN,gapL=gapH;const dropRod=autoBoolean(sp.gDrop,hole.double);const hw=B.mats.alu(2369324);const sel=(m,kind,i)=>{m.userData.selectable=true;m.userData.parts=[{kind,index:i||0,gate:true}];return m};for(let li=0;li<leaves;li++){const W=hole.ft/leaves;const hingeS=li===0?hole.a:hole.b;const p=along(hingeS);const dir=li===0?1:-1;const root=new THREE.Group;root.position.set(p.x,p.y,p.z);root.rotation.y=p.ry;const leaf=new THREE.Group;leaf.rotation.y=openRad*dir*-dir;root.add(leaf);const x0=pw/2+gapH;const lw=W-pw/2-gapH-(hole.double?gapL/2:pw/2+gapL);const X=v=>dir*v;const box=(w,h,d,x,y,z,mat,rz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(X(x),y,z||0);if(rz)m.rotation.z=rz*dir;m.castShadow=m.receiveShadow=true;leaf.add(m);return m};
if(lw<=2*stileWidth+.125*IN||profile.top<=yBot){
  window.GFSGateReview?.add(B,run,hole.reviewIndex??0,{code:"frame-does-not-fit",message:"The selected uprights or rails do not fit this gate. Review the opening and frame dimensions."});
  return;
}
const surfRail=profile.ranch?surfPanel:B.mats.surface(sp,sp.cRail??sp.cPanel);
addRafabGateFrame(B,leaf,X,box,sel,sp,profile,x0,lw,stileWidth,gRise,surfPost,surfRail);
addRafabGateInfill(B,leaf,box,sel,X,sp,H,profile,x0,lw,stileWidth,gRise,boardT,surfPanel,surfRail);
const fl=3.5*IN,flT=.28*IN,barrelR=.58*IN;const zPost=pw/2+flT/2+.01,zGate=sT/2+flT/2+.01,zBarrel=pw/2+barrelR+.02;/* GFS installs each vinyl hinge on the inner edge of an end rail. */const hingeYs=hingeStations(yTop-railH,yBot+railH,specifiedHingeCount(run.hingesPerLeaf)??VINYL_HINGES_PER_LEAF);hingeYs.forEach((y,hi)=>{const pf=new THREE.Mesh(new THREE.BoxGeometry(fl,fl,flT),hw);pf.position.set(X(pw/2-fl/2-.15*IN),y,zPost);pf.castShadow=true;root.add(pf);sel(pf,"ghinge",hi);const gf=new THREE.Mesh(new THREE.BoxGeometry(fl,fl,flT),hw);gf.position.set(X(x0+fl/2+.05*IN),y,zGate);gf.castShadow=true;leaf.add(gf);sel(gf,"ghinge",hi);const bar=new THREE.Mesh(new THREE.CylinderGeometry(barrelR,barrelR,fl*1.04,20),hw);bar.position.set(X(pw/2+gapH/2),y,zBarrel);bar.castShadow=true;leaf.add(bar);sel(bar,"ghinge",hi);[[X(pw/2-.6*IN),zPost],[X(x0+.6*IN),zGate]].forEach(([xx,zz],k)=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(1.2*IN,fl*.55,zBarrel-zz+barrelR*.3),hw);leg.position.set(xx,y,(zBarrel+zz)/2);(k===0?root:leaf).add(leg);sel(leg,"ghinge",hi)});const nut=new THREE.Mesh(new THREE.CylinderGeometry(.42*IN,.42*IN,.35*IN,6),hw);nut.position.set(X(pw/2+gapH/2),y+fl*.52+.17*IN,zBarrel);leaf.add(nut);sel(nut,"ghinge",hi)});const ly=yBot+(yTop-yBot)*.55;const latchPostX=hole.double?null:W;if(latchPostX!=null){const body=new THREE.Mesh(new THREE.BoxGeometry(2.6*IN,3.8*IN,1.25*IN),hw);body.position.set(X(latchPostX-pw/2+1.3*IN+.1*IN),ly,pw/2+.625*IN+.01);body.castShadow=true;root.add(body);sel(body,"glatch",0);const paddle=new THREE.Mesh(new THREE.BoxGeometry(2.2*IN,.35*IN,.9*IN),hw);paddle.position.set(X(latchPostX-pw/2+1.3*IN+.1*IN),ly+1.9*IN+.18*IN,pw/2+1*IN);root.add(paddle);sel(paddle,"glatch",1);const keeper=new THREE.Mesh(new THREE.BoxGeometry(1.6*IN,2.2*IN,.9*IN),hw);keeper.position.set(X(x0+lw-.8*IN-.1*IN),ly,sT/2+.45*IN+.01);keeper.castShadow=true;leaf.add(keeper);sel(keeper,"glatch",2);const striker=new THREE.Mesh(new THREE.CylinderGeometry(.22*IN,.22*IN,gapL+1.4*IN,10),hw);striker.rotation.z=Math.PI/2;striker.position.set(X(x0+lw+gapL*.5+.2*IN),ly,pw/2+.625*IN+.01);leaf.add(striker);sel(striker,"glatch",3);[1,-1].forEach((fz,k)=>{const hz=fz*(sT/2+.01),hx=x0+lw-sW/2,hy=ly-4.5*IN;const stand=1.4*IN;[-1,1].forEach(e=>{const leg=new THREE.Mesh(new THREE.CylinderGeometry(.28*IN,.28*IN,stand,12),hw);leg.rotation.x=Math.PI/2;leg.position.set(X(hx),hy+e*2.6*IN,hz+fz*stand/2);leaf.add(leg);sel(leg,"ghandle",k)});const grip=new THREE.Mesh(new THREE.CylinderGeometry(.34*IN,.34*IN,6*IN,14),hw);grip.position.set(X(hx),hy,hz+fz*(stand-.1*IN));leaf.add(grip);sel(grip,"ghandle",k);[-1,1].forEach(e=>{const foot=new THREE.Mesh(new THREE.CylinderGeometry(.55*IN,.55*IN,.15*IN,14),hw);foot.rotation.x=Math.PI/2;foot.position.set(X(hx),hy+e*2.6*IN,hz+fz*.075*IN);leaf.add(foot);sel(foot,"ghandle",k)})})}else if(li===1){const body=new THREE.Mesh(new THREE.BoxGeometry(2.6*IN,3.8*IN,1.25*IN),hw);body.position.set(X(x0+lw-1.4*IN),ly,sT/2+.625*IN+.01);leaf.add(body);sel(body,"glatch",0)}if(dropRod&&hole.double&&li===1){const lh=yTop-yBot;const rod=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,lh*.6,10),hw);rod.position.set(X(x0+lw-sW/2),yBot+lh*.3,sT/2+.5*IN);leaf.add(rod);sel(rod,"gdrop");[.15,.5].forEach((f,k)=>{const g=new THREE.Mesh(new THREE.BoxGeometry(1.2*IN,.8*IN,.9*IN),hw);g.position.set(X(x0+lw-sW/2),yBot+lh*f,sT/2+.45*IN);leaf.add(g);sel(g,"gdrop",1+k)})}B.group.add(root)}}/*gfsV3225Tube*/function gfsV3225TubeGate(B,run,hole,along,ctx){const{H,sp,postIn}=ctx;const mats2=ctx.mats||B.mats;const leaves=hole.double?2:1;const openRad=(run.gateOpen||0)*Math.PI/180;const black=sp.srGateFin==="black";const metal=black?mats2.alu(1777188):mats2.galv?mats2.galv(10134701):mats2.alu(10134701);const hw=mats2.gateIron?mats2.gateIron():mats2.alu(1711136);const bars=[4,5,6].includes(+sp.srGateBars)?+sp.srGateBars:5;const plan=window.gvSplitPlan?window.gvSplitPlan(sp.railsN||3,sp):null;const topIn=Math.max(30,(plan?plan.postAboveIn:H*12)-2),botIn=4;const R=.8125*IN;const GAP=(sp.gGapIn!=null&&+sp.gGapIn>0?+sp.gGapIn:1)*IN;const gpHalf=(hole.gp>0?hole.gp:(ctx.gatePostIn!=null?+ctx.gatePostIn:postIn)*IN)/2;const inset=gpHalf+GAP;const hingeRight=hole.hingeRight!=null?!!hole.hingeRight:!!sp.gHingeRight;const S=(hole.swing!=null?hole.swing:sp.gSwing||"in")==="out"?-1:1;const sel=(m,kind,i)=>{m.userData.selectable=true;m.userData.parts=[{kind,index:i||0,gate:true}];m.castShadow=m.receiveShadow=true;return m};const tube=len=>new THREE.CylinderGeometry(R,R,Math.max(.05,len),14,1);for(let li=0;li<leaves;li++){const wFt=hole.ft/leaves;const hingeS=leaves===2?li===0?hole.a:hole.b:hingeRight?hole.b:hole.a;const p=along(hingeS);const dir=leaves===2?li===0?1:-1:hingeRight?-1:1;const root=new THREE.Group;root.position.set(p.x,p.y,p.z);root.rotation.y=p.ry;root.userData.gateLeafDirection=dir;const xHinge=dir*(gpHalf+GAP/2),zHW=-S*(R+.09*IN);const pivot=new THREE.Group;pivot.position.set(xHinge,0,zHW);pivot.rotation.y=openRad*dir*S;root.add(pivot);const leaf=new THREE.Group;leaf.position.set(-xHinge,0,-zHW);pivot.add(leaf);const rw=Math.max(.5,hole.double?wFt-inset-GAP/2:wFt-inset*2);const x0=inset+R,x1=inset+rw-R,y0=botIn*IN,y1=topIn*IN,hh=y1-y0;[x0,x1].forEach((xx,si)=>{const m=new THREE.Mesh(tube(hh),metal);m.position.set(dir*xx,y0+hh/2,0);sel(m,"gtube",si);leaf.add(m)});for(let i=0;i<bars;i++){const y=y0+R+(hh-2*R)*i/(bars-1);const m=new THREE.Mesh(tube(x1-x0),metal);m.rotation.z=Math.PI/2;m.position.set(dir*(x0+x1)/2,y,0);sel(m,"gbar",i);leaf.add(m)}if(sp.gMesh===true){const col=black?1777186:9934223;const wmat=mats2._mk?mats2._mk("ww"+col,()=>new THREE.MeshStandardMaterial({color:col,roughness:.6,metalness:.25,envMapIntensity:.08})):new THREE.MeshStandardMaterial({color:col});const oW=2*IN,oH=4*IN,ga=.11*IN,w=x1-x0;const nv=Math.max(2,Math.floor(w/oW)+1),nh=Math.max(2,Math.floor(hh/oH)+1);const grid=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),wmat,nv+nh);const tm=new THREE.Matrix4;let k=0;const zW=-S*(R+ga);for(let i=0;i<nv;i++){tm.compose(new THREE.Vector3(dir*(x0+Math.min(w,i*oW)),y0+hh/2,zW),new THREE.Quaternion,new THREE.Vector3(ga,hh,ga));grid.setMatrixAt(k++,tm)}for(let j=0;j<nh;j++){tm.compose(new THREE.Vector3(dir*(x0+x1)/2,y0+Math.min(hh,j*oH),zW),new THREE.Quaternion,new THREE.Vector3(w,ga,ga*1.02));grid.setMatrixAt(k++,tm)}grid.instanceMatrix.needsUpdate=true;grid.userData.selectable=true;grid.userData.parts=[{kind:"wire",gate:true}];leaf.add(grid)}[y0+hh*.18,y1-hh*.18].forEach((y,hi)=>{const strap=new THREE.Mesh(new THREE.BoxGeometry(4*IN,1.5*IN,.25*IN),hw);strap.position.set(dir*(gpHalf+1*IN),y,zHW);root.add(strap);sel(strap,"ghinge",hi)});if(!hole.double||li===1){const ch=new THREE.Mesh(new THREE.BoxGeometry(1.2*IN,3*IN,1.2*IN),hw);ch.position.set(dir*(x1+R+.6*IN),y0+hh*.6,0);leaf.add(ch);sel(ch,"glatch",0)}B.group.add(root)}}function buildGate(B,run,hole,along,ctx){const{surfPanel,surfPost,surfAcc,H,sp,boardT}=ctx;const mats2=ctx.mats||B.mats;if(sp.mode==="split"&&sp.srGate==="tube")return gfsV3225TubeGate(B,run,hole,along,ctx);const simple=!!sp.wood&&sp.mode!=="chain"&&(sp.mode!=="split"&&sp.mode!=="ranch"&&(sp.gStyle||"site")!=="framed"||sp.mode==="split"||sp.mode==="ranch");if(simple)return buildWoodGate(B,run,hole,along,ctx);if(!sp.wood&&sp.mode!=="chain"&&sp.mode!=="alu"&&sp.mode!=="split"&&sp.mode!=="ranch"&&(sp.gStyle||"panel")!=="framed")return buildVinylGate(B,run,hole,along,ctx);const leaves=hole.double?2:1;const openRad=(run.gateOpen||0)*Math.PI/180;const gRise=(sp.gRiseIn!=null?sp.gRiseIn:0)*IN;const _gPlan=sp.mode==="split"&&window.gvSplitPlan?window.gvSplitPlan(sp.railsN||3,sp):null;let gh=(window._bpxIsVinyl(sp)?window._bpxVinylRailTopIn(sp,H)*IN-.22:_gPlan?_gPlan.postAboveIn*IN-.18:H-.18)+gRise;
if(sp.mode==="chain")gh=Math.min(6,chainV3281.height(sp,H)-.5*IN+gRise);const frameT=sp.wood&&sp.gFrameTIn!=null&&+sp.gFrameTIn>0?+sp.gFrameTIn*IN:Math.max(1.5*IN,boardT);const woodFrameFace=sp.wood?boardT/2+(sp.gFrameGapIn!=null&&Number.isFinite(+sp.gFrameGapIn)?+sp.gFrameGapIn:+sp.pkZIn||0)*IN:0;const frameW=(sp.gFrameIn!=null?sp.gFrameIn:sp.mode==="alu"?1.25:sp.mode==="chain"?1.625:3.2)*IN;const _aluA = aluminumGateLayoutV3280(sp,H,run.styleName,gRise);
const dyAlu = _aluA ? _aluA.bottom - .22 : 0;
if (_aluA) gh = _aluA.topRail - _aluA.bottom;const brace=sp.gBrace||"auto";const nHinge=usesVinylGateHardware(sp)?(specifiedHingeCount(run.hingesPerLeaf)??VINYL_HINGES_PER_LEAF):woodHingesPerLeaf(sp,sp.gHinges)??(sp.gHinges!=null?Math.max(2,Math.min(4,Math.round(sp.gHinges))):gh>5?3:2);const dropRod=autoBoolean(sp.gDrop,hole.double);const sel=(m,kind,i)=>{m.userData.selectable=true;m.userData.parts=[{kind,index:i||0,gate:true}];return m};const _isChainG=sp.mode==="chain",_isAluG=sp.mode==="alu";const _ddG=window.GFS&&window.GFS.bpxDefaults?window.GFS.bpxDefaults(sp,H):{};const _gpIn=hole.gp>0?hole.gp/IN:sp.gPostIn!=null&&+sp.gPostIn>0?+sp.gPostIn:_ddG.postIn||(_isAluG?2:_isChainG?2.375:5);const _gG=(sp.gGapIn!=null&&+sp.gGapIn>0?+sp.gGapIn:_isChainG?1.5:1)*IN;const _rHinge=_isChainG?(sp.clGateIn!=null?sp.clGateIn:hole.double||hole.clear>6?2.875:2.375)*IN/2:_gpIn*IN/2;const ins0=_rHinge+_gG;const ins1=_rHinge+_gG;for(let li=0;li<leaves;li++){const W0=hole.ft/leaves;const w=W0-ins0-(hole.double?_gG/2:ins1);if(_isChainG&&(!Number.isFinite(w)||!Number.isFinite(gh)||w<=frameW*2+.01||gh<=frameW*2+.01)){window.GFSGateReview?.add(B,run,hole.reviewIndex??0,{code:"frame-does-not-fit",message:"The selected frame stock does not fit this gate opening or height. Review the gate width, height and frame size. The gate is not shown."});continue;}const _honorHandedGate=_isChainG||!!sp.wood;const _rightHand=_honorHandedGate&&leaves===1&&(hole.hingeRight!=null?!!hole.hingeRight:!!sp.gHingeRight);const _hingeEnd=_rightHand?1:li;const hingeS=_hingeEnd===0?hole.a:hole.b;const p=along(hingeS);const dir=_hingeEnd===0?1:-1;const ry=_honorHandedGate?along(hingeS+dir*.001).ry:p.ry;const _swingSign=(hole.swing!=null?hole.swing:sp.gSwing||"in")==="out"?-1:1;const swing=openRad*dir;const root=new THREE.Group;root.position.set(p.x,p.y+dyAlu+(_isChainG?(sp.clBotIn!=null?+sp.clBotIn:2)*IN-.22:0),p.z);root.rotation.y=ry;const leaf=new THREE.Group;leaf.rotation.y=_honorHandedGate?swing*_swingSign:swing*-dir;leaf.position.x=dir*ins0;root.add(leaf);if(_isChainG){const pinPivot=new THREE.Group;pinPivot.position.x=dir*(_rHinge+.95*IN);pinPivot.rotation.y=swing*_swingSign;root.remove(leaf);root.add(pinPivot);leaf.position.x-=pinPivot.position.x;leaf.rotation.y=0;pinPivot.add(leaf);}const half=w/2;const mkBox=(w2,h2,d2,x,y,mat,rz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w2,h2,d2),mat);m.position.set(x,y,sp.wood?woodFrameFace+d2/2:0);if(rz)m.rotation.z=rz;m.castShadow=m.receiveShadow=true;leaf.add(m);return m};const x0=dir>0?0:-w;const cx=x0+w/2*(dir>0?1:1)*(dir>0?1:1);const cxx=dir>0?w/2:-w/2;const isChain=sp.mode==="chain",isAlu=sp.mode==="alu";const gFrameT=isAlu?frameW:frameT;const yB=.22+frameW/2,yT=.22+gh-frameW/2;const xL=dir>0?frameW/2:-frameW/2,xR=dir>0?w-frameW/2:-w+frameW/2;const chainGrade=isChain && hole.ft>0 ? (along(hole.b).y-along(hole.a).y)/hole.ft : 0;
const chainLift=x=>chainGrade*(dir*ins0+x);

if (run.poolLayout && _aluA) {
  const inner = w - 2*(sp.gFrameIn ?? 1.5)*IN;
  const pitch = _aluA.pkFt + _aluA.gap;
  const count = Math.floor((inner + _aluA.gap + 1e-9)/pitch);
  if ((inner-_aluA.pkFt-(count-1)*pitch)/2 >= 4*IN) {
    const needed = Math.max(1, Math.ceil((inner-3.875*IN)/(_aluA.pkFt+3.875*IN)));
    _aluA.gap = Math.max(0,(inner+_aluA.pkFt)/(needed+1)-_aluA.pkFt);
    run.poolLayout.check.gapsChanged = run.poolLayout.check.quoteMismatch = true;
  }
}
const rafabFrame=window._bpxIsVinyl(sp)&&sp.mode!=="split";
if(rafabFrame){
  const profile=rafabGateProfile(sp,H,gRise,run.styleName);
  const stileWidth=(+sp.gStileIn>0?+sp.gStileIn:sp.gStyle==="framed"&&+sp.gFrameIn>0?+sp.gFrameIn:3)*IN;
  if(w<=2*stileWidth+.125*IN||profile.top<=profile.bottom){
    window.GFSGateReview?.add(B,run,hole.reviewIndex??0,{code:"frame-does-not-fit",message:"The selected uprights or rails do not fit this gate. Review the opening and frame dimensions."});
    continue;
  }
  const X=v=>dir*v;
  const box=(w,h,d,x,y,z,mat,angle=0)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(X(x),y,z);
    mesh.rotation.z=X(angle);
    mesh.castShadow=mesh.receiveShadow=true;
    leaf.add(mesh);
    return mesh;
  };
  const surfRail=profile.ranch?surfPanel:B.mats.surface(sp,sp.cRail??sp.cPanel);
  addRafabGateFrame(B,leaf,X,box,sel,sp,profile,0,w,stileWidth,gRise,surfPost,surfRail);
  addRafabGateInfill(B,leaf,box,sel,X,sp,H,profile,0,w,stileWidth,gRise,boardT,surfPanel,surfRail);
}else if(isChain){
  const frame=chainV3281.gateFrame(w,gh,frameW,chainGrade,surfPost);
  frame.position.set(cxx,.22+gh/2+chainLift(cxx),0);
  leaf.add(sel(frame,"gframe"));
} else if (isAlu) {
  const stileWidth = (sp.gFrameIn ?? 1.5)*IN;
  if (w > 2*stileWidth) buildAluminumGateFrameV3280(leaf, _aluA, {sp, run, hole, along, li, dir, ins0, w, frameW: stileWidth, dyAlu, surfPost, mkBox, sel});
} else {
const stileRise = isAlu ? 1*IN : window._bpxIsVinyl(sp) ? (sp.gStileAboveIn ?? sp.postClearanceIn ?? 2)*IN : 0;
sel(mkBox(w,frameW,gFrameT,cxx,yB,surfPost),"gframe");sel(mkBox(w,frameW,gFrameT,cxx,yT,surfPost),"gframe");sel(mkBox(frameW,gh+stileRise,gFrameT,xL,.22+gh/2+stileRise/2,surfPost),window._bpxIsVinyl(sp)?"gstile":"gframe");sel(mkBox(frameW,gh+stileRise,gFrameT,xR,.22+gh/2+stileRise/2,surfPost),window._bpxIsVinyl(sp)?"gstile":"gframe")}const metalGate=isAlu||isChain;const braceMat=metalGate?surfPost:surfAcc;const braceKind=window._bpxIsVinyl(sp)?"none":brace==="auto"?isAlu||isChain?"none":"hl":brace;if(braceKind!=="none"){const diag=Math.hypot(w-frameW,gh-frameW);const ang=Math.atan2(gh-frameW,(w-frameW)*dir)*dir;if(braceKind==="rod"){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.19*IN,.19*IN,diag,8),surfPost);rod.rotation.z=-ang+Math.PI/2;rod.position.set(cxx,.22+gh/2,sp.wood?woodFrameFace+.19*IN:0);rod.castShadow=true;leaf.add(rod);sel(rod,"gbrace");const tb=new THREE.Mesh(new THREE.CylinderGeometry(.45*IN,.45*IN,4.5*IN,8),surfPost);tb.rotation.z=-ang+Math.PI/2;tb.position.set(cxx+Math.cos(-ang)*diag*.22,.22+gh/2+Math.sin(-ang)*diag*.22,sp.wood?woodFrameFace+.45*IN:0);leaf.add(tb);sel(tb,"gbrace",1)}else if(braceKind==="hh"){sel(mkBox(diag,frameW*.7,frameT*.8,cxx,.22+gh/2,braceMat,-ang),"gbrace")}else if(braceKind==="cross"){sel(mkBox(diag,frameW*.55,frameT*.7,cxx,.22+gh/2,braceMat,ang),"gbrace");sel(mkBox(diag,frameW*.55,frameT*.7,cxx,.22+gh/2,braceMat,-ang),"gbrace",1)}else{sel(mkBox(diag,frameW*.7,frameT*.8,cxx,.22+gh/2,braceMat,ang),"gbrace")}}if(isChain){
const inner=w-frameW*2;
const m=chainV3281.fabric(B.mats,sp,inner,gh-frameW*2,chainGrade*inner,0,true);
m.position.set(cxx,.22+gh/2+chainLift(cxx),0);
leaf.add(sel(m,"fabric"));[xL,xR].forEach((x,si)=>{const bar=new THREE.Mesh(new THREE.BoxGeometry(.028,gh-frameW*2.2,.055),surfPost);bar.position.set(x+(si===0?1:-1)*dir*frameW*.95,.22+gh/2,0);bar.castShadow=true;leaf.add(bar);sel(bar,"tensionbar",si);for(let bi=0;bi<3;bi++){const band=new THREE.Mesh(new THREE.CylinderGeometry(frameW*.62,frameW*.62,.07,12,1,true),surfPost);band.position.set(x,.22+frameW+(gh-frameW*2)*((bi+.5)/3),0);leaf.add(band);sel(band,"tensionband",si*3+bi)}})}else if(isAlu){if (braceKind !== "none") rackAluminumGateBraceV3280(leaf, hole, along, dir*ins0);}else if(sp.mode==="split"||sp.mode==="ranch"){const inner=gh-frameW*2;if(!rafabFrame){const _midY=.22+gh/2;sel(mkBox(w-frameW*2,frameW*.85,frameT*.9,cxx,_midY,surfPost),"grail",0);}const _gwr=window.gvWireRule?window.gvWireRule(sp):null;const gWire=_gwr?_gwr.kind:sp.gMesh?"2x4":null;if(gWire){const col=sp.meshCol==="black"?1777186:sp.meshCol==="green"?2972214:9934223;const wmat=new THREE.MeshStandardMaterial({color:col,roughness:sp.meshCol?.6:.65,metalness:sp.meshCol?.1:.25,envMapIntensity:.08});const oW=2*IN,oH=(gWire==="2x3"?3:4)*IN,ga=window.gvWireGaugeFt?window.gvWireGaugeFt(sp.wireGa):.11*IN;const gw2=w-frameW*2,gh2=inner;const nv=Math.max(2,Math.floor(gw2/oW)),nh=Math.max(2,Math.floor(gh2/oH)+1);const grid=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),wmat,nv+nh);const tm=new THREE.Matrix4;let k=0;const spanV=(nv-1)*oW,spanH=(nh-1)*oH;for(let i=0;i<nv;i++){tm.compose(new THREE.Vector3(cxx-spanV/2+i*oW,.22+gh/2,-frameT*.6),new THREE.Quaternion,new THREE.Vector3(ga,gh2,ga));grid.setMatrixAt(k++,tm)}for(let j=0;j<nh;j++){tm.compose(new THREE.Vector3(cxx,.22+gh/2-spanH/2+j*oH,-frameT*.6),new THREE.Quaternion,new THREE.Vector3(gw2,ga,ga*1.02));grid.setMatrixAt(k++,tm)}grid.instanceMatrix.needsUpdate=true;grid.castShadow=false;grid.receiveShadow=true;sel(grid,"wire");leaf.add(grid)}}else if (gfsV3152Slip(sp)) {
  addSlipGatePickets(THREE, leaf, sel, surfPanel, sp, H, {span: w, x: cxx, z: 0, depth: boardT, grain: grainAlongX, tint: tintGeo, station: hole.a});
} else if(!rafabFrame){const bw=(sp.boardIn||(sp.wood?5.5:6))*IN;const gap=Math.max(0,(sp.gapIn||0)*IN);const inner=w-frameW*2;const n=Math.max(1,Math.round(inner/(bw+gap)));const tip=sp.tip||(sp.wood||sp.dogEar?"dog":sp.mode==="picket"?"point":"flat");const bh=gh-frameW*1.2;for(let i=0;i<n;i++){const x=(dir>0?frameW:-frameW)+dir*((i+.5)/n)*inner;const g=tip!=="flat"?picketGeo(bw*.98,bh,boardT,tip,{dogIn:sp.dogIn,dogAng:sp.dogAng}):new THREE.BoxGeometry(bw*.98,bh,boardT);const m=new THREE.Mesh(g,surfPanel);m.position.set(x,.22+frameW*.6+bh/2,0);m.castShadow=m.receiveShadow=true;sel(m,"gpicket",i);leaf.add(m)}}const hw=B.mats.alu(2830133);const hingeYs=[];for(let hi=0;hi<nHinge;hi++)hingeYs.push(.22+gh*(nHinge===2?[.22,.8][hi]:.16+hi/(nHinge-1)*.68));const zHW=sp.wood?woodFrameFace+gFrameT+.055:gFrameT*.5+.055;const gLatch=sp.gLatch||(isChain?"fork":isAlu?"magna":"gravity");if(isChain){const rPost=(sp.clGateIn!=null?sp.clGateIn:hole.double||hole.clear>6?2.875:2.375)*IN/2;const gapL_chain=hole.double?_gG/2:ins1-rPost;const chw=surfPost;hingeYs.forEach((y,hi)=>{const up=hi===0?1:-1;const band=new THREE.Mesh(new THREE.CylinderGeometry(rPost*1.16,rPost*1.16,1.25*IN,24,1,true),chw);band.position.set(0,y,0);root.add(band);sel(band,"ghinge",hi);[1,-1].forEach(sd=>{const ear=new THREE.Mesh(new THREE.BoxGeometry(.9*IN,1.25*IN,.5*IN),chw);ear.position.set(-dir*(rPost+.35*IN),y,sd*rPost*.35);root.add(ear);sel(ear,"ghinge",hi)});const pinXr=dir*(rPost+.95*IN);const tab=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(pinXr)+.2*IN,1.25*IN,.45*IN),chw);tab.position.set(pinXr/2,y,0);root.add(tab);sel(tab,"ghinge",hi);const pin=new THREE.Mesh(new THREE.CylinderGeometry(.31*IN,.31*IN,2.4*IN,14),chw);pin.position.set(pinXr,y+up*1.2*IN,0);root.add(pin);sel(pin,"ghinge",hi);const pinX=pinXr-dir*ins0;const fy=y+up*1.55*IN;const fb=new THREE.Mesh(new THREE.CylinderGeometry(frameW*.64,frameW*.64,1.1*IN,24,1,true),chw);fb.position.set(xL,fy,0);leaf.add(fb);sel(fb,"ghinge",hi);const farm=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(pinX-xL)+.1*IN,1.1*IN,.45*IN),chw);farm.position.set((pinX+xL)/2,fy,0);leaf.add(farm);sel(farm,"ghinge",hi);const socket=new THREE.Mesh(new THREE.CylinderGeometry(.52*IN,.52*IN,1.5*IN,16),chw);socket.position.set(pinX,fy,0);leaf.add(socket);sel(socket,"ghinge",hi)});const ly=.22+gh*.55;const fbody=new THREE.Mesh(new THREE.CylinderGeometry(frameW*.66,frameW*.66,1.5*IN,24,1,true),chw);fbody.position.set(xR,ly,0);leaf.add(fbody);sel(fbody,"glatch",0);const reach=rPost*2+frameW*.5+gapL_chain+.5*IN;[-1,1].forEach((side,pi)=>{const prong=new THREE.Mesh(new THREE.BoxGeometry(reach,1.5*IN,.14*IN),chw);prong.position.set(xR+dir*reach/2,ly,side*(rPost+.25*IN));leaf.add(prong);sel(prong,"glatch",1+pi)});const bridge=new THREE.Mesh(new THREE.BoxGeometry(.14*IN,1.5*IN,rPost*2+.64*IN),chw);bridge.position.set(xR+dir*(reach-.07*IN),ly,0);leaf.add(bridge);sel(bridge,"glatch",3)}else if(isAlu){hingeYs.forEach((y,hi)=>{const bodyH=3.6*IN,bodyW=1.3*IN,bodyT=.9*IN;const pb=new THREE.Mesh(new THREE.BoxGeometry(bodyW,bodyH,bodyT),hw);pb.position.set(dir*(_rHinge-bodyW/2-.05*IN),y,_rHinge+bodyT/2+.01);root.add(pb);sel(pb,"ghinge",hi);const gb=new THREE.Mesh(new THREE.BoxGeometry(bodyW,bodyH,bodyT),hw);gb.position.set(dir*(bodyW/2+.05*IN),y,zHW);leaf.add(gb);sel(gb,"ghinge",hi);const bl=new THREE.Mesh(new THREE.CylinderGeometry(.45*IN,.45*IN,bodyH*1.05,16),hw);bl.position.set(-dir*(ins0-_rHinge)/2,y,Math.max(zHW,_rHinge+bodyT/2)+.15*IN);leaf.add(bl);sel(bl,"ghinge",hi)});const lx=xR,ly=.22+gh*.58;if(gLatch==="magna"){const px=dir*W0;const body=new THREE.Mesh(new THREE.BoxGeometry(1.5*IN,8*IN,1.4*IN),hw);body.position.set(px,ly+1.5*IN,zHW+.5*IN);if(!(hole.double&&li===1)){root.add(body);sel(body,"glatch",0)}const knob=new THREE.Mesh(new THREE.CylinderGeometry(.55*IN,.55*IN,1*IN,12),hw);knob.position.set(px,ly+6*IN,zHW+.5*IN);if(!(hole.double&&li===1)){root.add(knob);sel(knob,"glatch",1)}const striker=new THREE.Mesh(new THREE.BoxGeometry(2.2*IN,.9*IN,.6*IN),hw);striker.position.set(lx,ly,zHW);leaf.add(striker);sel(striker,"glatch",2)}else{const body=new THREE.Mesh(new THREE.BoxGeometry(1.6*IN,3.4*IN,1.5*IN),hw);body.position.set(lx,ly,zHW);leaf.add(body);sel(body,"glatch",0);const tongue=new THREE.Mesh(new THREE.BoxGeometry(4.2*IN,.7*IN,.5*IN),hw);tongue.position.set(lx-dir*2.6*IN,ly+.6*IN,zHW);leaf.add(tongue);sel(tongue,"glatch",1);const thumb=new THREE.Mesh(new THREE.CylinderGeometry(.22*IN,.22*IN,1.3*IN,8),hw);thumb.position.set(lx,ly+2.1*IN,zHW);leaf.add(thumb);sel(thumb,"glatch",2)}}else{const vLeafH=4.6*IN,vLeafW=2.1*IN,vLeafT=.5*IN,vBar=.4*IN;const vLeaf=(()=>{const sh=new THREE.Shape;const w2=vLeafW/2,h2=vLeafH/2,r=.5*IN;sh.moveTo(-w2,-h2+r);sh.lineTo(-w2,h2-r);sh.quadraticCurveTo(-w2,h2,-w2+r,h2);sh.lineTo(w2-r,h2);sh.quadraticCurveTo(w2,h2,w2,h2-r);sh.lineTo(w2,-h2+r);sh.quadraticCurveTo(w2,-h2,w2-r,-h2);sh.lineTo(-w2+r,-h2);sh.quadraticCurveTo(-w2,-h2,-w2,-h2+r);const g=new THREE.ExtrudeGeometry(sh,{depth:vLeafT,bevelEnabled:false,curveSegments:3});g.translate(0,0,-vLeafT/2);return g})();hingeYs.forEach((y,hi)=>{const x02=dir>0?.05:-.05;const bl=new THREE.Mesh(new THREE.CylinderGeometry(vBar,vBar,vLeafH,12),hw);bl.position.set(x02,y,zHW);bl.castShadow=true;sel(bl,"ghinge",hi);leaf.add(bl);[-1,1].forEach(side=>{const m=new THREE.Mesh(vLeaf,hw);m.position.set(x02+side*(vLeafW/2+vBar*.5),y,zHW);m.castShadow=true;sel(m,"ghinge",hi);leaf.add(m)})});const lxv=dir>0?w-.1:-w+.1;const lyv=.22+gh*.56;const body=new THREE.Mesh(new THREE.BoxGeometry(1.6*IN,3.4*IN,1.5*IN),hw);body.position.set(lxv,lyv,zHW);body.castShadow=true;sel(body,"glatch");leaf.add(body);const tongue=new THREE.Mesh(new THREE.BoxGeometry(4.2*IN,.7*IN,.5*IN),hw);tongue.position.set(lxv-dir*2.6*IN,lyv+.6*IN,zHW);sel(tongue,"glatch",1);leaf.add(tongue);const thumb=new THREE.Mesh(new THREE.CylinderGeometry(.22*IN,.22*IN,1.3*IN,8),hw);thumb.position.set(lxv,lyv+2.1*IN,zHW);sel(thumb,"glatch",2);leaf.add(thumb)}if(dropRod&&hole.double&&li===1){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,gh*.62,8),hw);rod.position.set(dir*(w-frameW*1.4),.22+gh*.31,frameT*.9);sel(rod,"gdrop");leaf.add(rod)}B.group.add(root)}}/* gfsV3270VinylPickets */
// Rafab width tables in order from 2 ft. The audited profiles supply
// their existing 8 ft counts in cadPk8. Keep the count if it fits the bay.
const vinylPicketCounts = {
  hartford: [4, 6, 9, 12, 14, 17],
  windsor: [4, 6, 8, 11, 13, 16],
  'bedford concave': [6, 8, 12, 16, 18, 22],
  'cascade victorian': [6, 8, 10, 12, 14, 16],
  dover: [5, 8, 12, 15, 18, 22, 25],
};

// Rafab prints the lengths in equal pairs from the ends toward the middle.
// Store the 4 ft lengths and add 12 in for each additional foot. Victorian
// 6 × 8 ft has one differing cut (the second-to-last pair).
const vinylPicketCuts = {
  'bedford concave': {
    8: [42.5, 41.375, 40.375, 39.375, 38.5, 37.75, 37.125, 36.625, 36.125, 35.875, 35.625, 35.5],
    6: [42.5, 41.3125, 40.375, 39.5, 38.875, 38.375, 37.875, 37.625, 37.5],
  },
  'cascade victorian': {
    8: [42.5, 41.375, 40.3125, 39.5625, 38.875, 38.25, 37.875, 37.5625, 37.25],
    6: [42.5, 41.125, 39.75, 38.875, 38.125, 37.625, 37.25],
  },
};

function vinylPicketFamily(name) {
  const match = String(name || '').trim().toLowerCase().match(
    /^(?:(hw|homewood)\s+)?(bedford concave|bedford|cascade traditional|cascade victorian|hartford|windsor|dover|midland ranch)(?=\s|$)/,
  );
  return match ? (match[1] ? 'hw ' : '') + match[2] : null;
}

function isBedfordPicketFamily(family) {
  return /^(?:hw )?bedford(?: concave)?$/.test(family);
}

function evenBedfordPickets(boards, left, clear) {
  if (!boards.length) return null;
  // Rafab's Bedford Concave drawing (p. 1) calls out the gap at the post and
  // depicts the same opening between pickets. Keep the stock widths and count
  // and fit that pattern to the actual opening between faces.
  const totalWidth = boards.reduce((sum, board) => sum + board.w, 0);
  const gap = (clear - totalWidth) / (boards.length + 1);
  if (gap < 0) return null;
  let edge = left + gap;
  const spaced = boards.map(board => {
    const cx = edge + board.w / 2;
    edge += board.w + gap;
    return {...board, cx};
  });
  return {boards: spaced, gap, pitch: boards[0].w + gap};
}

function setCascadeBottomRail(layout, sp, name) {
  if (!/^Cascade Traditional - (Adobe|Tan|White) [345]ft$/.test(name) ||
      sp.wood || sp.mode !== 'picket' || !sp.pkThrough || sp.horiz || sp.arch || layout.overPost ||
      (sp.topper && sp.topper !== 'none') || sp.rails?.length || sp.pkBotIn != null || layout.kick) return;
  // GFS measures the open space to the underside of the lowest panel member.
  const lower = layout.rails[0];
  if (lower) lower.y = 2 + lower.h / 2;
}

function vinylPicketField(sp, height, layout, name) {
  const family = vinylPicketFamily(name) ?? sp.v3270VinylPicketFamily;
  setCascadeBottomRail(layout, sp, name);
  if (!family || sp.wood || sp.mode !== 'picket' || sp.horiz || layout.overPost || sp.arch ||
      sp.picketRailShape === 'curve' ||
      sp.altBoardIn || layout.kick || sp.pkBotIn != null ||
      (sp.pkHIn != null && family !== 'cascade traditional') ||
      (sp.topper && sp.topper !== 'none' && sp.topper !== 'scallop') ||
      (sp.rails?.length || layout.rails.length < 2)) return layout;

  const railFace = layout.rails[0].h;
  if (railFace !== 3.5 || +sp.railTIn !== 2) return layout;
  const hw = family.startsWith('hw ');
  const profile = hw ? family.slice(3) : family;
  const wide = profile.startsWith('cascade') || profile === 'windsor';
  const closedTop = profile === 'hartford' || profile === 'windsor';
  const drawnGap = profile === 'hartford' ? 3 : 2;
  if (layout.bw !== (wide ? 3 : hw ? 1.375 : 1.5) ||
      Math.abs(+sp.gapIn - drawnGap) > 0.01) return layout;
  const table = !hw && vinylPicketCounts[profile];
  const fullBay = sp.cadPk8;
  if (table && profile !== 'dover' &&
      (!fullBay || fullBay[1] !== layout.bw || fullBay[2] !== drawnGap)) return layout;
  const nominalWidth = Math.round(layout.bayFt);
  // GFS uses 8 ft centers. Rafab's nominal 8 ft drawing uses 95.5 in
  // centers. Accept either as a full bay and avoid treating cut bays as full.
  const standardBay = Math.abs(layout.bayIn - 12 * nominalWidth) <= 0.51;
  // A shorter field cut of an 8 ft section keeps the count used by the
  // takeoff. Use the stock table when the section width was selected.
  const stockBay = standardBay && Math.abs(layout.secFt - nominalWidth) < 0.01;
  const target = stockBay && (table?.[nominalWidth - 2] ?? (nominalWidth === 8 ? fullBay?.[0] : null));
  let {boards, gap, pitch} = layout;
  if (table && (target || profile === 'dover')) {
    const fit = Math.floor((layout.inner + drawnGap) / (layout.bw + drawnGap) + 1e-7);
    const availableGap = target > 1 ? (layout.inner - target * layout.bw) / (target - 1) : drawnGap;
    // The 14-wide-picket Victorian 6 ft count needs a slightly smaller gap.
    const easeGap = profile === 'cascade victorian' && nominalWidth === 6 &&
      availableGap >= drawnGap - 0.13;
    const count = target && easeGap ? target : Math.max(1, Math.min(target || fit, fit));
    const width = Math.min(layout.bw, layout.inner);
    gap = count === target && easeGap ? Math.min(drawnGap, availableGap) : drawnGap;
    pitch = width + gap;
    const start = layout.x0 + (layout.inner - count * width - (count - 1) * gap) / 2;
    boards = Array.from({length: count}, (_, i) => ({i, w: width, cx: start + width / 2 + i * pitch}));
  }

  if (isBedfordPicketFamily(family)) {
    const spacing = evenBedfordPickets(boards, layout.postIn / 2, layout.bayIn - layout.postIn);
    if (spacing) ({boards, gap, pitch} = spacing);
  }

  const rails = layout.rails.map(rail => ({...rail}));
  const upper = rails.at(-1);
  // Rafab's bottom clearance is undimensioned. Use the existing two-inch
  // pocket-rail clearance for the drawn exposed profiles.
  if (profile === 'cascade victorian') rails[0].y = 2 + railFace / 2;
  const lowRailTop = rails[0].y + railFace / 2;
  // The Hartford/Windsor drawing finish is rail to rail. Both cuts are two
  // inches shorter than that finish height, split equally into the pockets.
  const bot = closedTop ? lowRailTop - (railFace - 1) : lowRailTop - 1.5;
  const tallestDoverCut = height * 12 - 4.5;
  const pattern = !hw && vinylPicketCuts[profile];
  const pairCount = Math.ceil(boards.length / 2);
  const patternWidth = standardBay && nominalWidth === 6 ? 6 : 8;
  const pairs = pattern?.[patternWidth];
  const maxHeight = closedTop ? upper.y + railFace / 2 - 1 : sp.pkHIn || height * 12;
  boards = boards.map((board, i) => {
    const edge = Math.min(i, boards.length - i - 1);
    let top = maxHeight;
    if (pairs) {
      const index = pairCount > 1 ? edge * (pairs.length - 1) / (pairCount - 1) : pairs.length - 1;
      const j = Math.floor(index);
      const first = height === 6 && profile === 'cascade victorian' && patternWidth === 8 && j === 7 ? 37.3125 : pairs[j];
      const next = pairs[Math.min(j + 1, pairs.length - 1)];
      const cut = first + (next - first) * (index - j);
      top = bot + cut + 12 * (height - 4);
    } else if (profile === 'dover') {
      top = bot + tallestDoverCut - (edge < 2 ? 0 : edge < 4 ? 2 * (edge - 1) : 6);
    } else if (hw && profile === 'bedford concave') {
      top = board.top;
    }
    return {...board, u: boards.length > 1 ? i / (boards.length - 1) : 0.5, bot, top, len: top - bot};
  });

  if (profile === 'dover' && sp.railsAuto !== false && rails.length > 2) {
    rails.splice(1, rails.length - 2);
  }
  const lowestTip = Math.min(...boards.map(board => board.top));
  const highestTip = Math.max(...boards.map(board => board.top));
  if (!closedTop) {
    const projection = profile === 'bedford' ? 4 : profile === 'cascade traditional' ? 3.5 : 2.75;
    upper.y = Math.min(lowestTip - projection - railFace / 2, height * 12 - railFace / 2);
  }
  if (boards.some(board => board.len < 1) || upper.y <= lowRailTop) return layout;
  // Product photos show point profiles on Bedford and Dover, and a short
  // clipped profile on Cascade. An explicit Studio tip takes priority.
  const explicitTip = sp.v3270VinylPicketTip || window.GFS?.SETTINGS?.styleSpecs?.[name]?.tip;
  const defaultTip = closedTop ? 'flat' : wide ? 'dog' : 'point';
  const inferredTip = !wide ? 'flat' : undefined;
  const tip = explicitTip || (sp.tip && sp.tip !== inferredTip ? sp.tip : defaultTip);
  return {...layout, boards, rails, bot, bodyTop: highestTip, bodyTopFull: highestTip,
    n: boards.length, gap, pitch, tip, v3270VinylPicket: true};
}

function vinylPicketMesh(width, height, depth, tip, options, stock) {
  if (tip === 'flat') return new THREE.BoxGeometry(width, height, depth);
  if (!stock) return picketGeo(width, height, depth, tip, options);

  if (tip === 'point' && Math.abs(width - depth) < 1e-6) {
    // A square shaft and four-sided pointed cap. The lower rail conceals
    // the end of the shaft, so it needs no bottom face.
    const corners = [[-width / 2, -depth / 2], [width / 2, -depth / 2],
      [width / 2, depth / 2], [-width / 2, depth / 2]];
    const bottom = -height / 2;
    const top = height / 2;
    const shoulder = top - Math.min(width * 0.86, height * 0.45);
    const positions = [];
    const uv = [];
    for (let i = 0; i < corners.length; i++) {
      const [x, z] = corners[i], [nextX, nextZ] = corners[(i + 1) % corners.length];
      positions.push(
        x, bottom, z, x, shoulder, z, nextX, shoulder, nextZ,
        x, bottom, z, nextX, shoulder, nextZ, nextX, bottom, nextZ,
        x, shoulder, z, 0, top, 0, nextX, shoulder, nextZ,
      );
      uv.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0.5, 1, 1, 0);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    return geometry;
  }

  const geometry = picketGeo(width, height, depth, tip, options);
  if (tip === 'dog') {
    const position = geometry.getAttribute('position');
    const visible = [];
    for (let i = 0; i < position.count; i += 3) {
      if ([i, i + 1, i + 2].some(index => position.getY(index) > -height / 2 + 1e-6)) {
        visible.push(i, i + 1, i + 2);
      }
    }
    geometry.clearGroups();
    geometry.setIndex(visible);
  }
  return geometry;
}

function isMidlandRanch(sp, name) {
  return sp.mode === 'ranch' && !sp.wood &&
    (vinylPicketFamily(name) ?? sp.v3270VinylPicketFamily) === 'midland ranch';
}
function midlandRailFractions(sp, name) {
  if (!isMidlandRanch(sp, name) || sp.rails?.length) return null;
  const count = sp.railsN;
  // Rafab's Midland product images show evenly spaced rails clustered
  // toward the top. These same-height proportions are illustrative.
  const bottom = {2: 0.45, 3: 0.39, 4: 0.33}[count];
  if (bottom == null) return null;
  return Array.from({length: count}, (_, i) => bottom + (0.90 - bottom) * i / (count - 1));
}
/* V3-280 aluminum gate geometry */
function aluminumGateLayoutV3280(sp, H, styleName, rise) {
  if (sp.mode !== "alu") return null;
  const model = window.gvAlu(sp, H);
  const name = (styleName || "").trim().toLowerCase();
  const pool = /\bpool\b/.test(name);
  const eff20 = /^(?:aluminum\s+3[-\s]+rail\s+[45]|[45]['’]\s+bronze ornamental aluminum)/.test(name);
  const ultra101 = /\buas[-\s]?101\b/.test(name) && model.top === "spear" && !model.stagger;
  const picketBottom = (sp.pkBotIn ?? 2) * IN;
  const halfRail = model.railHFt / 2;
  let rails = (sp.rails?.length ? sp.rails.map(inches => inches * IN) : model.railsFt).slice().sort((a, b) => a - b);

  // The standard-bottom panel drawings measure from the picket ends.
  if (!sp.rails?.length && rails.length === 3) {
    if (eff20) rails = [picketBottom + 5.5*IN, picketBottom + H - 6*IN, picketBottom + H].map(top => top - halfRail);
    if (ultra101) rails = [picketBottom + 5.5*IN, picketBottom + 11.5*IN, picketBottom + H - 4.5*IN].map(top => top - halfRail);
  }
  const topRail = Math.max(rails.at(-1), model.puppy ? rails[0] + model.puppyIn*IN : -Infinity);
  rails[rails.length - 1] += rise;
  if (model.puppy) rails.push(rails[0] + model.puppyIn*IN);
  rails.sort((a, b) => a - b);

  const gapIn = ultra101 && model.gapIn === 1.625 ? 1.622 : model.gapIn;
  return {
    ...model, ultra101, picketBottom, rails, referenceTop: topRail + halfRail,
    bottom: rails[0] - halfRail, topRail: rails.at(-1) + halfRail,
    gap: Math.max(0, pool ? Math.min(gapIn, /lifegard/.test(name) ? 1.5 : 1.625) : gapIn) * IN,
  };
}
function buildAluminumGateFrameV3280(leaf, layout, {sp, run, hole, along, li, dir, ins0, w, frameW, dyAlu, surfPost, mkBox, sel}) {
  const {rails, railHFt, railWFt, topRail, bottom, gap, pkFt, picketBottom, ultra101} = layout;
  const inner = w - 2*frameW;
  const slope = (along(hole.b).y - along(hole.a).y) / (hole.b - hole.a);
  // The gate root sits on the hinge post. The leaf starts at the inside gap.
  const base = y => y - dyAlu + slope*dir*ins0;
  const at = (x, y) => base(y) + slope*x;
  const box = (width, height, depth, x, y, kind, index) =>
    sel(mkBox(width, height, depth, x, at(x, y), surfPost), kind, index);
  const middle = dir*w/2;
  const rack = new THREE.Matrix4().set(1, 0, 0, 0, slope, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  const top = topRail + 1*IN;

  [frameW/2, w - frameW/2].forEach((x, i) => {
    const stile = box(frameW, top - bottom, frameW, dir*x, (top + bottom)/2, "gframe", i);
    Object.assign(stile.userData.parts[0], {stile: true, run: run.i, gateIndex: hole.reviewIndex ?? 0, leafIndex: li, hinge: i === 0});
  });
  rails.forEach((y, i) => {
    const edge = i === 0 || i === rails.length - 1;
    const rail = box(inner, railHFt, railWFt, middle, y, edge ? "gframe" : "grail", i);
    if (slope) rail.geometry.applyMatrix4(rack);
  });

  // Keep the supplier pitch fixed in the interior and split the trim space evenly.
  const pitch = pkFt + gap;
  const n = Math.max(0, Math.floor((inner + gap + 1e-9)/pitch));
  if (!n) return;
  const instances = (geometry, parts, kind) => {
    if (!parts.length) {
      geometry.dispose();
      return;
    }
    const mesh = new THREE.InstancedMesh(geometry, surfPost, parts.length);
    const matrix = new THREE.Matrix4();
    parts.forEach(({x, y, height = 1}, i) => {
      matrix.makeScale(1, height, 1).setPosition(x, at(x, y), 0);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.selectable = true;
    mesh.userData.parts = parts.map(({index}) => ({kind, index, gate: true, run: run.i, gateIndex: hole.reviewIndex ?? 0, leafIndex: li}));
    leaf.add(mesh);
  };
  const first = (w - (n-1)*pitch)/2;
  const arch = sp.gArch ?? sp.arch;
  const archOffset = (kind, u) => {
    const q = 2*u - 1;
    return kind ? (sp.archIn ?? 4)*(kind === "cc" ? q*q : 1 - q*q) : 0;
  };
  const tips = [], pickets = [], rings = [];
  const spearHeight = 2.4*IN;
  const rise = topRail - layout.referenceTop;
  const plainTop = (sp.pkHIn != null ? +sp.pkHIn*IN + rise : topRail - railHFt/2);
  const addPicket = (x, yTop, index) => {
    const height = yTop - picketBottom;
    if (height > 0) pickets.push({x, index, height, y: picketBottom + height/2});
  };

  for (let i = 0; i < n; i++) {
    const x = dir*(first + i*pitch);
    const u = (dir*x - frameW)/inner;
    const spear = layout.spear && (!ultra101 || i % 2 === 1);
    const archIn = archOffset(arch, u);
    let yTop = plainTop + archIn*IN;
    if (spear) {
      yTop = ultra101
        ? topRail + (4.5*IN - spearHeight) + archIn*IN
        : (sp.pkHIn != null ? +sp.pkHIn*IN + rise : topRail) +
          (layout.extIn(u, i) + archIn - archOffset(sp.arch, u))*IN;
      tips.push({x, index: i, y: yTop});
    }
    addPicket(x, yTop, i);
    if (i === n - 1) continue;
    const next = x + dir*pitch/2;
    if (layout.puppy) addPicket(next, bottom + railHFt/2 + layout.puppyIn*IN, n + i);
    if (layout.rings) rings.push({x: next, index: i, y: (rails.at(-1) + rails.at(-2))/2});
  }
  instances(new THREE.BoxGeometry(pkFt, 1, pkFt), pickets, "gpicket");
  if (tips.length) {
    let finial;
    if (layout.finial === "ball") {
      finial = new THREE.SphereGeometry(pkFt*1.15, 12, 10).translate(0, pkFt*.9, 0);
    } else if (layout.finial === "press") {
      finial = window.gvPressPointGeo(pkFt);
    } else if (ultra101) {
      // The drawing gives total rise. The visible spear contour is illustrative.
      const profile = [[.40,0], [.51,.45], [.33,.58], [.51,.65], [.30,.85], [0,1]];
      finial = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r*pkFt, y*spearHeight)), 4);
    } else {
      finial = new THREE.ConeGeometry(pkFt*1.5, spearHeight, 4).rotateY(Math.PI/4).translate(0, spearHeight/2, 0);
    }
    instances(finial, tips, "gspear");
  }
  const ringRadius = Math.min(pitch - pkFt, rails.at(-1) - rails.at(-2) - railHFt)*.46;
  if (rings.length && ringRadius > .6*IN) {
    instances(new THREE.TorusGeometry(ringRadius, pkFt*.35, 8, 24), rings, "ring");
  }
}
function rackAluminumGateBraceV3280(leaf, hole, along, offset) {
  const slope = (along(hole.b).y - along(hole.a).y) / (hole.b - hole.a);
  if (!slope) return;
  const rack = new THREE.Matrix4().set(1, 0, 0, 0, slope, 1, 0, slope*offset, 0, 0, 1, 0, 0, 0, 0, 1);
  for (const part of leaf.children) {
    if (part.userData.parts?.[0]?.kind !== "gbrace") continue;
    part.updateMatrix();
    part.geometry.applyMatrix4(part.matrix.clone().invert().multiply(rack).multiply(part.matrix));
  }
}
function topDropIn(sp,u){if(!sp)return 0;const q=u*2-1;let drop=0;if(sp.arch==="cc"){drop=(sp.archIn!=null?sp.archIn:5)*(1-q*q)}else if(sp.arch==="cv"){drop=(sp.archIn!=null?sp.archIn:5)*q*q}if(sp.topper==="scallop")drop=Math.max(drop,(sp.scalIn!=null?sp.scalIn:6)*(1-q*q));return Math.max(0,drop)}const chainV3281=(function chainGeometry(THREE) {
  function height(spec, nominal) {
    const requested = Number(spec.clMeshFt ?? nominal);
    return Number.isFinite(requested) && requested > 0 ? Math.min(6, requested) : 4;
  }

  function weave(spec, heightFt) {
    const requested = Number(spec.clMeshIn);
    const opening = Number.isFinite(requested) && requested > 0 ? requested : 2;
    // Residential fallback diameters. The coated diameter includes its jacket.
    const wire = spec.meshCol ? .148 : .113;
    const pitch = Math.SQRT2 * (opening + wire);
    const heightIn = heightFt * 12;
    const edge = Math.min(2 * wire, heightIn / 4);
    const body = heightIn - 2 * edge;
    // A half-period at either edge lets both adjacent wires meet at a knuckle.
    const cells = Math.max(.5, Math.round(2 * body / pitch) / 2);
    return {opening, wire, pitch, heightIn, edge, cells, scale: cells * pitch / body};
  }

  function strandHeight(spec, heightFt, stationFt, preferredFt) {
    const {pitch, edge, scale} = weave(spec, heightFt);
    const x = stationFt * 12;
    const phase = (preferredFt * 12 - edge) * scale;
    const nearest = shift => shift + pitch * Math.round((phase - shift) / pitch);
    const a = nearest(x), b = nearest(-x);
    const target = Math.abs(a - phase) < Math.abs(b - phase) ? a : b;
    return (edge + target / scale) / 12;
  }

  function fabricMask({heightIn, pitch, wire, edge, cells, scale}) {
    const width = 64;
    const rows = 1024;
    const pixels = new Uint8Array(width * rows * 2);
    const normalLength = Math.hypot(1, scale);
    const sample = Math.max(pitch / width, heightIn / rows);
    const wrapDistance = x => Math.abs(x - Math.round(x / pitch) * pitch);
    for (let r = 0; r < rows; r++) {
      const y = (r + .5) * heightIn / rows;
      const yBody = (y - edge) * scale;
      const selvage = y < edge || y > heightIn - edge;
      for (let c = 0; c < width; c++) {
        const x = (c + .5) * pitch / width;
        let distance;
        if (selvage) {
          const atTop = y > heightIn / 2;
          const dx = wrapDistance(x - (atTop ? cells * pitch : 0));
          const dy = (atTop ? y - (heightIn - edge) : edge - y) - .75 * wire;
          distance = Math.abs(Math.hypot(dx, dy) - .75 * wire);
        } else {
          distance = Math.min(wrapDistance(x - yBody), wrapDistance(x + yBody)) / normalLength;
        }
        const coverage = .5 + (wire / 2 - distance) / sample;
        // Three.js reads the green channel of an alpha map.
        pixels[(r * width + c) * 2 + 1] = Math.round(255 * Math.max(0, Math.min(1, coverage)));
      }
    }
    const mask = new THREE.DataTexture(pixels, width, rows, THREE.RGFormat);
    mask.wrapS = THREE.RepeatWrapping;
    mask.magFilter = THREE.LinearFilter;
    mask.minFilter = THREE.LinearMipmapLinearFilter;
    mask.generateMipmaps = true;
    mask.anisotropy = 4;
    mask.needsUpdate = true;
    return mask;
  }

  function fabric(mats, spec, width, heightFt, rise, phaseFt = 0, gate = false) {
    const color = spec.meshCol === "black" ? 2369581 : spec.meshCol === "green" ? 2906680 :
      !gate && spec.meshCol !== "" ? spec.cPost || 11121337 : 11121337;
    const dimensions = weave(spec, heightFt);
    const {wire, pitch, opening, heightIn} = dimensions;
    const mat = mats._mk("chain-v3281:" + [color, wire, opening, heightIn].join(":"), () => {
      const material = mats.fabric(color).clone();
      const mask = fabricMask(dimensions);
      material.alphaMap = mask;
      material.forceSinglePass = true;
      material.depthWrite = false;
      material.addEventListener("dispose", () => mask.dispose());
      return material;
    });

    const geometry = new THREE.PlaneGeometry(width, heightFt);
    const {position, uv} = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setY(i, position.getY(i) + (uv.getX(i) - .5) * rise);
      uv.setX(i, (phaseFt + uv.getX(i) * width) * 12 / pitch);
    }
    geometry.computeVertexNormals();
    geometry.userData.chainLinkWeave = {...dimensions, width, rise, phaseFt};
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function gateFrame(width, heightFt, stock, grade, mat) {
    const radius = stock / 2;
    const edgeX = width / 2 - radius;
    const edgeY = heightFt / 2 - radius;
    const bend = Math.min(stock, edgeX / 2, edgeY / 2);
    const corners = [[edgeX, edgeY], [-edgeX, edgeY], [-edgeX, -edgeY], [edgeX, -edgeY]];
    const positions = [], indices = [], uv = [];
    const radialSegments = 12;
    const arcSegments = 5;
    const ringCount = corners.length * (arcSegments + 1);
    let ring = 0;
    let distance = 0;
    let lastX, lastY;
    corners.forEach(([x, y], corner) => {
      const cx = x - Math.sign(x) * bend;
      const cy = y - Math.sign(y) * bend;
      for (let step = 0; step <= arcSegments; step++, ring++) {
        const angle = (corner + step / arcSegments) * Math.PI / 2;
        const nx = Math.cos(angle), ny = Math.sin(angle);
        const lineX = cx + nx * bend;
        const lineY = cy + ny * bend + grade * lineX;
        if (ring) distance += Math.hypot(lineX - lastX, lineY - lastY);
        lastX = lineX;
        lastY = lineY;
        for (let side = 0; side < radialSegments; side++) {
          const section = side / radialSegments * Math.PI * 2;
          const radial = bend + Math.cos(section) * radius;
          const px = cx + nx * radial;
          const py = cy + ny * radial;
          positions.push(px, py + grade * px, Math.sin(section) * radius);
          uv.push(section * radius, distance);
          const a = ring * radialSegments + side;
          const b = ring * radialSegments + (side + 1) % radialSegments;
          const next = ring === ringCount - 1 ? -ring : 1;
          indices.push(a, a + next * radialSegments, b, b, a + next * radialSegments, b + next * radialSegments);
        }
      }
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    // Galvanized and coated frame finishes can both sample a surface map.
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  return {height, fabric, gateFrame, strandHeight};
})(THREE);

/* V3-282 Nationwide gate hardware */
function fitGateHardware(T, B, run, hole, along, ctx, roots, chainFinish) {
  const inch = 1 / 12, sp = ctx.sp, mats = ctx.mats || B.mats;
  const chain = sp.mode === 'chain', aluminum = sp.mode === 'alu';
  const split = sp.mode === 'split', tube = split && sp.srGate === 'tube';
  const ranch = sp.mode === 'ranch';
  const slip = /^slip\s*fence/i.test(run.styleName || '') ||
    (sp.wood && sp.horiz && sp.cPost === 1777188 && sp.postIn === 3);
  const vinyl = usesVinylGateHardware(sp);
  const requiredDropRod = !!run.poolLayout || chain || vinyl || (sp.wood && !slip);
  const driven = sp.wood && !split && !ranch && !slip && (sp.noDig || sp.woodSupport === 'driven-box');
  // The Lab uses this kit on both dug timber and the wood boxes around driven pipes.
  const labWood = usesWoodGateHardware(sp, run.styleName);
  const hardware = labWood || vinyl ? createWoodGateHardware(T) : null;
  const lab = labWood ? hardware : null;
  const roundPost = chain || split && (sp.railKind === 'round' || sp.railKind !== 'sawn' && sp.cedar);
  const blackChain = chain && sp.meshCol === 'black';
  const galvanized = (chain && !blackChain && chainFinish(sp) === 'galvanized') || (tube && sp.srGateFin !== 'black');
  const metal = blackChain ? mats.chainCoat(0x1b1e24) : galvanized ? mats.galv(0x9aa4ad) : mats.gateIron();
  const labIron = lab && mats._mk('labWoodGateIron', () => new T.MeshStandardMaterial({color:0x23262a,roughness:.42,metalness:.6}));
  // Vinyl gate screws are black, like the hardware (owner, Nov 29 2026).
  const fastener = blackChain || tube || aluminum || slip ? metal : mats.screw(galvanized ? 0xb8c0c7 : vinyl ? 0x1d1f22 : 0x42464d);
  const housing = mats.alu(0x1b1e24);
  const manufactured = aluminum || (vinyl && run.poolLayout) ? createAluminumGateHardware(T) : null;
  const stockKinds = new Set(['ghinge', 'glatch', 'gdrop', 'ghandle']);
  const frameKinds = new Set(['gstile', 'gframe', 'gtube']);
  const latch = run.poolLayout && (aluminum || vinyl) ? poolGateLatch(run.styleName,sp,hole.latch) :
    aluminum ? aluminumGateLatch(run.styleName, sp, hole.latch) : null;
  const poolSwing = latch?.pool;
  const {direction, locked} = gateModelSwing(run, hole, sp);
  const swing = direction === 'out' ? -1 : 1;
  const latchChoice = latch?.choice;
  const pool = latchChoice === 'trident';
  const hand = !!(hole.hingeRight ?? sp.gHingeRight);
  const openingDirection = Math.sign(hole.b - hole.a) || 1;
  const leaves = [];
  const gateUnits = new Map();

  function bounds(mesh, offset) {
    mesh.updateMatrix();
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix).translate(offset);
  }

  // One mesh per finish in each assembly. Reuse the renderer’s shared materials.
  function assembly(G, host, kind, model, index, x, y, z, dir = 1, face = 1) {
    const pieces = new Map();
    let units = gateUnits.get(model);
    if (!units) gateUnits.set(model, units = new Map());
    const partKey = kind + ':' + (kind === 'ghinge' || kind === 'ghandle' ? G.index : 0) + ':' + (kind === 'ghinge' || kind === 'ghandle' ? index : 0);
    if (!units.has(partKey)) units.set(partKey, {});
    const hardwareUnit = units.get(partKey);
    function put(geometry, mx, my, mz, material, axis) {
      if (axis === 'x') geometry.rotateZ(Math.PI / 2);
      if (axis === 'z') geometry.rotateX(Math.PI / 2);
      geometry.translate(mx * dir, my, mz * face);
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (g !== geometry) geometry.dispose();
      if (!pieces.has(material)) pieces.set(material, []);
      pieces.get(material).push(g);
    }
    return {
      box(w, h, d, x, y, z, material = metal) {
        put(new T.BoxGeometry(w, h, d), x, y, z, material);
      },
      pin(d, l, x, y, z, axis = 'y', material = metal, sides = 12) {
        put(new T.CylinderGeometry(d / 2, d / 2, l, sides), x, y, z, material, axis);
      },
      ring(id, od, length, x, y, z, axis = 'y', material = metal) {
        const s = new T.Shape(), bore = new T.Path();
        s.absarc(0, 0, od / 2, 0, Math.PI * 2, false);
        bore.absarc(0, 0, id / 2, 0, Math.PI * 2, true);
        s.holes.push(bore);
        const g = new T.ExtrudeGeometry(s, {depth: length, curveSegments: 4, bevelEnabled: false});
        g.translate(0, 0, -length / 2);
        if (axis === 'y') g.rotateX(Math.PI / 2);
        put(g, x, y, z, material);
      },
      wing(w, h, t, x, y, z) {
        const s = new T.Shape(), r = Math.min(w, h) * .19;
        s.moveTo(-w / 2, -h / 2 + r); s.lineTo(w / 2 - r, -h / 2);
        s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
        s.lineTo(w / 2, h / 2 - r);
        s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
        s.lineTo(-w / 2, h / 2 - r); s.closePath();
        const g = new T.ExtrudeGeometry(s, {depth: t, bevelEnabled: false, curveSegments: 3});
        g.translate(0, 0, -t / 2);
        if (dir < 0) g.rotateZ(Math.PI);
        put(g, x, y, z, metal);
      },
      screw(x, y, z, d = .3) {
        this.pin(d, .09, x, y, z + .045, 'z', fastener, 8);
      },
      // A shape drawn in the hardware's own frame (x toward the gate, z out of the face).
      mesh(geometry, x, y, z, material = metal) {
        let g = geometry.index ? geometry.toNonIndexed() : geometry;
        if (g !== geometry) geometry.dispose();
        g.scale(dir, 1, face);
        if (dir * face < 0) {
          for (const a of [g.attributes.position.array, g.attributes.normal.array]) {
            for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) {
              const v = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = v;
            }
          }
        }
        put(g, x, y, z, material);
      },
      done() {
        for (const [mat, geos] of pieces) {
          const count = geos.reduce((n, g) => n + g.attributes.position.count * 3, 0);
          const pos = new Float32Array(count), norm = new Float32Array(count);
          let i = 0;
          for (const g of geos) {
            pos.set(g.attributes.position.array, i); norm.set(g.attributes.normal.array, i);
            i += g.attributes.position.array.length; g.dispose();
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
          g.scale(inch, inch, inch);
          const m = new T.Mesh(g, mat);
          m.position.set(x, y, z);
          if (host === G.leaf) m.position.sub(G.offset);
          m.castShadow = m.receiveShadow = true;
          m.userData = {selectable:true, hardwareDetail:true, hardwareModel:model, hardwareUnit,
            ...(requiredDropRod && kind === 'gdrop' ? {approvedGateDropRod:true} : {}),
            parts:[{kind,index,run:run.i,gate:true,gateIndex:hole.reviewIndex ?? 0,leafIndex:G.index}]};
          host.add(m);
        }
      },
    };
  }

  for (const [index, root] of roots.entries()) {
    const first = root.children.find(o => o.isGroup);
    if (!first) continue;
    const leaf = first.children.find(o => o.isGroup) || first;
    let pivot = leaf === first ? null : first;
    const offset = leaf.position.clone();
    if (pivot) offset.add(pivot.position);
    const structural = [], panels = [], pickets = [], wire = [], woodRails = [], railLevels = [], stock = [];
    let leafMaterial;
    for (const mesh of leaf.children) {
      const kind = mesh.userData.parts?.[0]?.kind;
      if (lab && ranch && kind === 'wire' && mesh.isInstancedMesh) {
        mesh.geometry.computeBoundingBox();
        const matrix = new T.Matrix4();
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i,matrix);
          wire.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix).translate(offset));
        }
      }
      if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.geometry) continue;
      if (frameKinds.has(kind)) {
        structural.push(bounds(mesh, offset));
        if (vinyl || aluminum) leafMaterial ||= mesh.material;
      }
      if (kind === 'gpicket' || kind === 'grail') panels.push(bounds(mesh, offset));
      if (kind === 'grail') railLevels.push(mesh.position.y + offset.y);
      if (vinyl && ranch && kind === 'gframe') {
        const rail = bounds(mesh, offset);
        if (rail.max.x - rail.min.x > rail.max.y - rail.min.y) railLevels.push(mesh.position.y + offset.y);
      }
      if (lab && (kind === 'grail' || kind === 'gframe' || kind === 'gpicket')) {
        const box = bounds(mesh, offset);
        if (kind === 'gpicket') pickets.push(box);
        else {
          if (kind === 'grail') woodRails.push(box);
          leafMaterial ||= mesh.material;
          if (kind === 'gframe' && box.max.x - box.min.x > box.max.y - box.min.y) {
            railLevels.push((box.min.y + box.max.y) / 2);
          }
        }
      }
    }
    root.traverse(o => {
      const p = o.userData.parts?.[0];
      if (o.isMesh && stockKinds.has(p?.kind)) stock.push({mesh:o, ...p});
    });
    if (!structural.length && !panels.length) continue;
    const frame = new T.Box3();
    for (const b of structural.length ? structural : panels) frame.union(b);
    const dir = Math.sign(frame.getCenter(new T.Vector3()).x) || (index ? -1 : 1);
    const edge = dir > 0 ? frame.min.x : frame.max.x;
    const free = dir > 0 ? frame.max.x : frame.min.x;
    const bottom = frame.min.y, top = frame.max.y;
    const gap = (+sp.gGapIn > 0 ? +sp.gGapIn : chain ? 1.5 : 1) * inch;
    const postRadius = Math.max(.4 * inch, Math.abs(edge) - gap);
    // Match each end's actual frame surface. Using the complete leaf's depth
    // would land fasteners on wire, decorative boards or a brace.
    const span = frame.max.x - frame.min.x;
    const stiles = structural.filter(b => b.max.y - b.min.y > (top - bottom) * .5 && b.max.x - b.min.x < span * .45);
    const atEdge = x => {
      const stile = stiles.find(b => x >= b.min.x - .03 * inch && x <= b.max.x + .03 * inch);
      if (stile) return stile;
      const contour = frame.clone();
      const width = Math.min(span, (+sp.gFrameIn || (chain || tube ? 1.625 : 3.5)) * inch);
      if (x === frame.min.x) contour.max.x = x + width;
      else contour.min.x = x - width;
      return contour;
    };
    const near = atEdge(edge), far = atEdge(free);
    const zMid = (near.max.z + near.min.z) / 2;
    const face = pivot && Math.abs(pivot.position.z - zMid) > .25 * inch ?
      Math.sign(pivot.position.z - zMid) : -swing;
    const faceOf = (box, side = face) => side > 0 ? box.max.z : box.min.z;
    const onRight = root.userData.gateLeafDirection === -1 || chain && dir < 0;
    // Older vinyl and aluminum renderers only built the left-hand single leaf.
    // Mirror its local assembly onto the right post while leaving the opening fixed.
    if (!hole.double && hand && !onRight && !sp.wood) {
      const p = along(hole.b), left = along(hole.a);
      root.position.set(p.x, p.y + root.position.y - left.y, p.z);
      root.scale.x = -1;
    }
    const mirrored = root.scale.x < 0 ? -1 : 1;
    let postSide = dir * mirrored;
    if (lab && mirrored < 0) {
      // A reversed wood face reflects the model, but never moves its hinge post.
      const distance = p => Math.hypot(root.position.x-p.x,root.position.z-p.z);
      postSide = distance(along(hole.a)) < distance(along(hole.b)) ? openingDirection : -openingDirection;
    }
    const station = (postSide * openingDirection > 0) ? hole.a : hole.b;
    const grade = along(station).y - root.position.y;
    const pinX = pivot ? pivot.position.x : edge - dir * gap / 2;
    const pinZ = pivot ? pivot.position.z : faceOf(near) + face * .37 * inch;
    if (!pivot) {
      pivot = new T.Group();
      pivot.position.set(pinX, 0, pinZ);
      root.add(pivot);
      pivot.add(leaf);
      leaf.position.sub(pivot.position);
      leaf.rotation.y = 0;
    }
    const motion = {
      run: run.i, gate: hole.reviewIndex ?? 0, active: index === 0,
      sign: postSide * swing * mirrored, direction, locked,
    };
    pivot.userData.gateMotion = motion;
    pivot.rotation.y = (motion.locked && !motion.active ? 0 : run.gateOpen || 0) * Math.PI / 180 * motion.sign;
    root.userData.gateLeafDirection = postSide;
    const G = {index,root,leaf,offset,dir,free,far,face,faceOf,gap,
      grade,station,postSide,postRadius,bottom,top,stock,roundLeaf:chain || tube,
      part:{run:run.i, gate:true, gateIndex:hole.reviewIndex ?? 0, leafIndex:index}};
    if (vinyl) Object.assign(G,{leafMaterial,vinylPanels:[...structural,...panels]});
    if (manufactured) Object.assign(G,{leafMaterial,latchPanels:[...structural,...panels]});
    leaves.push(G);
    if (lab) {
      const swingFace = -swing * mirrored;
      lab.exposeFrame(leaf, offset, near, -mirrored, pickets);
      const leafFace = box => swingFace * Math.max(swingFace * lab.front(box,swingFace),
        ...[...pickets,...wire].map(part => swingFace * lab.front(part,swingFace)));
      Object.assign(G, {
        pivot, swingFace, leafMaterial, wire,
        hingeSurface: leafFace(near), hingeFrame: near, hingeStock: [...structural,...woodRails], edge,
        farFace: leafFace(far), stockBounds: far.clone(),
        railCenters: railLevels.length > 1 ? railLevels.sort((a,b) => a-b) : [bottom + 2.5*inch, top - 2.5*inch],
        hingeJamb: lab.jamb(B, run, station, root),
      });
      for (const box of pickets) G.stockBounds.union(box);
      lab.hinges(G, labIron, woodHingesPerLeaf(sp,run.hingesPerLeaf));
      continue;
    }

    const oldHinges = new Map();
    for (const {kind,index,mesh} of stock) if (kind === 'ghinge') {
      const anchor = mesh.parent === leaf ? offset : new T.Vector3();
      const y = mesh.position.y + anchor.y;
      if (!oldHinges.has(index)) oldHinges.set(index,y);
    }
    if (vinyl && ranch && railLevels.length > 1 && oldHinges.size > 1) {
      const positions = hingeStations(Math.min(...railLevels), Math.max(...railLevels), oldHinges.size);
      const indexes = [...oldHinges].sort((a,b)=>a[1]-b[1]).map(([index])=>index);
      indexes.forEach((index, i)=>oldHinges.set(index,positions[i]));
    }
    const height = top - bottom;
    const woodWing = sp.wood && !slip && !driven && !tube && sp.gStyle !== 'steel';
    const length = height < 40 * inch ? 3 : 3.5;
    const mode = vinyl ? 'adjustable' : chain || driven || tube ? 'j-bolt' : woodWing ? (split || ranch ? 'strap' : 'butterfly') : 'adjustable';
    const model = mode === 'j-bolt' ? (chain ? 'WI-BH4JB' : 'Screw Hook & Strap Hinge') :
      mode === 'butterfly' ? 'NW38943T' : mode === 'strap' ? 'RUSH112-BK' :
      vinyl ? 'BL-HINGE' : 'C2H095F-4D-BK';

    const vinylRanchRails = !(vinyl && ranch) ? [] : railLevels.length > 1 ? railLevels :
      structural.filter(b => b.max.x - b.min.x > span * .45 && b.max.y - b.min.y < (top - bottom) * .5)
        .map(b => (b.min.y + b.max.y) / 2);
    const strapStations = mode === 'strap' && oldHinges.size > 2 && railLevels.length > 1
      ? hingeStations(Math.min(...railLevels), Math.max(...railLevels), oldHinges.size) : null;
    const strapOrder = strapStations && [...oldHinges].sort((a,b)=>a[1]-b[1]).map(entry=>entry[0]);
    for (const [index, y] of oldHinges) {
      let cy = y;
      if (mode === 'butterfly' && oldHinges.size === 2) cy = y < (top+bottom)/2 ? bottom+7*inch : top-7*inch;
      if (strapStations) cy = strapStations[strapOrder.indexOf(index)];
      else if (mode === 'strap' && railLevels.length > 1) cy = y < (top+bottom)/2 ? Math.min(...railLevels) : Math.max(...railLevels);
      // Vinyl ranch gates (Midland included) hang the Rafab hinges on their top and bottom rails.
      else if (vinyl && ranch && vinylRanchRails.length > 1) cy = y < (top+bottom)/2 ? Math.min(...vinylRanchRails) : Math.max(...vinylRanchRails);
      const H = assembly(G,root,'ghinge',model,index,pinX,cy,pinZ,dir,face);
      const F = assembly(G,leaf,'ghinge',model,index,pinX,cy,pinZ,dir,face);
      const postX = -Math.abs(pinX) / inch;
      const gateX = ((near.min.x + near.max.x) / 2 - pinX) * dir / inch;
      const postZ = ((face * postRadius) - pinZ) * face / inch;
      const gateZ = (faceOf(near) - pinZ) * face / inch;
      if (mode === 'j-bolt') {
        const bolt = chain ? .375 : .625;
        const collar = (near.max.z - near.min.z) / inch;
        H.pin(bolt, length, 0, 0, 0);
        H.pin(bolt, 4, -2, -length * .28, 0, 'x');
        H.pin(.78, .31, postX - postRadius / inch * .68, -length * .28, 0, 'x', fastener, 6);
        if (roundPost) H.ring(2 * postRadius / inch, 2 * postRadius / inch + .26, 1.2, postX, -length * .28, -pinZ * face / inch);
        else {
          H.box(1.25, 2.35, .18, postX, 0, postZ + .09);
          for (const k of [-.73,.73]) H.screw(postX,k,postZ + .18);
          H.box(Math.abs(postX), .65, Math.abs(postZ) + .25, postX/2, -length * .28,postZ/2);
        }
        F.ring(bolt + .07, .99, length * .68, 0, .12, 0);
        if (G.roundLeaf) {
          F.ring(collar, collar + .24, 1.05, gateX, .12, -pinZ * face / inch);
          F.box(Math.abs(gateX), .88, .32, gateX / 2,.12,-pinZ * face / (2 * inch));
        } else {
          F.box(gateX + .3, 1.45, .18, gateX/2,.12,gateZ+.09);
          F.screw(gateX,.12,gateZ+.18);
        }
      } else if (vinyl) {
        const gateEdge = ((dir > 0 ? near.min.x : near.max.x) - pinX) * dir / inch;
        hardware.nw171(H,F,{postEdge:postX + postRadius / inch,postZ,gateEdge,gateZ},mats.screw(0xc9ced3));
      } else {
        const pin = mode === 'strap' ? .5 : woodWing ? .71 : 1;
        H.pin(pin, length, 0, 0, 0);
        H.pin(.55, .18, 0, length / 2, 0,'y',fastener);
        F.ring(pin + .035, pin + .19, length *.48, 0, 0, 0);
        const postW = woodWing ? Math.min(3.3, postRadius/inch*1.4) : Math.min(2.1, postRadius/inch*1.65);
        const postWingX = -Math.abs(pinX-dir*postRadius*.27)/inch;
        const h = woodWing ? 2.45 : length;
        H.wing(postW,h,.16,postWingX,0,postZ+.08);
        H.box(Math.max(.42, Math.abs(postWingX) - postW*.32),h*.38,Math.abs(postZ)+.2,postWingX/2,0,postZ/2);
        for (const k of [-1,1]) H.screw(postWingX + k*postW*.25,k*h*.31,postZ+.16);
        if (mode === 'strap') {
          // The strap runs along the rail. The through bolt lands on the stile.
          F.wing(12,1.45,.18,6,0,gateZ+.09);
          F.box(1.05,.66,Math.abs(gateZ)+.16,.46,0,gateZ/2);
          for (const x of [gateX,6.1,10.4]) F.screw(x,0,gateZ+.18,x === gateX ? .44 : .27);
        } else {
          const gateW = woodWing ? Math.max(1.4, 8 + postWingX - postW/2) :
            Math.min(2.6,(near.max.x-near.min.x)/inch*.85);
          const wingX = woodWing ? gateW/2 : gateX;
          F.wing(gateW,h,.16,wingX,0,gateZ+.08);
          F.box(Math.max(.42,Math.abs(wingX)-gateW*.32),h*.38,Math.abs(gateZ)+.2,wingX/2,0,gateZ/2);
          for (const k of [-1,1]) {
            F.screw(wingX + k*gateW*.25,k*h*.31,gateZ+.16);
            if (!woodWing) F.screw(wingX - k*gateW*.25,k*h*.31,gateZ+.16);
          }
        }
        if (!woodWing) F.pin(.44,.24,0,-length/2,0,'y',fastener,6);
      }
      H.done(); F.done();
    }
  }

  if (leaves.length !== (hole.double ? 2 : 1)) return;
  const [active, passive] = leaves;
  const A = active, P = passive, toward = A.dir;
  const latchSide = run.poolLayout ? -swing : -A.face;
  const clamp = (x,a,b) => Math.min(Math.max(x,a),b);
  const yOn = (G,h) => clamp(G.grade + h * inch,G.bottom + 1.5 * inch,G.top - 1.5 * inch);
  const fork = chain ? !['gravity','magna'].includes(sp.gLatch) : !aluminum && sp.gLatch === 'fork';
  const magnetic = sp.gLatch === 'magna';
  const model = fork ? (A.roundLeaf ? 'Lock N Latch Gate Fork Latch' : 'Fork Latch Flat Back') : pool ? 'TRIDENT20-BK' : magnetic ?
    'Magnetic Side Pull Latch' :
      (sp.wood && !split && !ranch && !slip ? 'Round Bar Thumb Latch With Handle' : 'NW38204Q');
  const meet = P ? (hole.a + hole.b)/2 : A.postSide > 0 ? hole.b : hole.a;
  const stationGrade = along(meet).y;
  const legacyFrame = sp.wood && !split && !ranch && sp.gStyle === 'framed';
  const oldLatch = legacyFrame && A.stock.find(p => p.kind === 'glatch' && p.index === 0)?.mesh;
  const y = oldLatch ? oldLatch.position.y + A.offset.y :
    clamp(run.poolLayout && pool ? stationGrade - A.root.position.y + 36 * inch : poolSwing ? A.bottom + 34 * inch : stationGrade - A.root.position.y + 36 * inch,
      A.bottom + 1.5 * inch,A.top - 1.5 * inch);
  const postR = (P ? Math.min((P.far.max.x - P.far.min.x)/2,P.postRadius) : A.postRadius) / inch;
  const gap = A.gap / inch;
  const z = A.faceOf(A.far,latchSide);
  const px = P ? P.free : A.free + toward*(gap+postR)*inch;
  const py = y + A.root.position.y - (P?.root.position.y ?? A.root.position.y);
  const pz = P ? P.faceOf(P.far,latchSide) : latchSide*A.postRadius;
  const receiver = P || A, receiverHost = P ? P.leaf : A.root;
  let latchY = y, releaseIn = null;

  if (lab) {
    if (P) lab.latch(P, A, labIron, py, y, null, A);
    else lab.latch(A, null, labIron, y, y, lab.jamb(B, run, meet, A.root));
  } else if (vinyl && !run.poolLayout) {
    // Every vinyl style, Midland ranch included, uses Rafab's BL-LATCH (owner, Nov 30 2026).
    const station = A.station === hole.a ? hole.b : hole.a;
    const jamb = P ? null : hardware.jamb(B,run,station,A.root);
    const receiver = P?.far || jamb?.box || A.far;
    const dy = P ? y-py : 0;
    latchY = hardware.vinylLatchHeight(stationGrade - A.root.position.y,
      A.far.min.y, A.far.max.y, receiver.min.y + dy, receiver.max.y + dy, !!P);
    if (P) hardware.vinylLatch(P,A,mats,latchY-dy,latchY,-swing,null);
    else hardware.vinylLatch(A,null,mats,latchY,latchY,-swing,jamb);
  } else if (latchChoice === 'choose') {
    // Nothing is drawn until someone picks the pool gate's latch.
  } else if (manufactured && latchChoice !== 'trident') {
    const station = A.station === hole.a ? hole.b : hole.a;
    const jamb = P ? null : (vinyl ? hardware : manufactured).jamb(B,run,station,A.root);
    const grade = stationGrade-A.root.position.y;
    const mountY = clamp(grade+36*inch,A.bottom+1.5*inch,A.top-1.5*inch);
    const fit = manufactured.latch(A,P,mats,mountY,py+mountY-y,-swing,jamb,latchChoice === 'magnalatch',grade,!!run.poolLayout);
    if (fit) { releaseIn=fit.releaseIn; if (vinyl) latchY=fit.strikeY; }
  } else if (fork) {
    const F = assembly(A,A.leaf,'glatch',model,0,A.free,y,0,toward,1);
    const mountR = (A.far.max.z - A.far.min.z) / (2 * inch);
    const center = -mountR, end = gap + 2 * postR + .32;
    if (A.roundLeaf) F.ring(2 * mountR, 2 * mountR + .24, 1.48, center,0,0);
    else {
      F.box(1.42,2.4,.18,-.82,0,latchSide*(mountR+.09));
      F.pin(.3,.21,-.82,-.77,latchSide*(mountR+.25),'z',fastener,8);
      F.pin(.3,.21,-.82,.77,latchSide*(mountR+.25),'z',fastener,8);
    }
    F.pin(.38, 2 * mountR + .6, center,.63,0,'z',fastener);
    for (const side of [-1,1]) {
      F.box(end-center,.92,.16,(end+center)/2,0,side*(postR+.16));
      F.pin(.27,.22,center,-.15,side*(postR+.17),'z',fastener,6);
    }
    F.box(.2,.92,2*postR+.49,end,-.03,0);
    F.ring(.32,.66,.14,center-.35,-.79,postR+.18,'z');
    F.done();
  } else {
    const K = assembly(A,A.leaf,'glatch',model,0,A.free,y,z,toward,latchSide);
    const L = assembly(receiver,receiverHost,'glatch',model,0,px,py,pz,toward,latchSide);
    const inset = oldLatch ? Math.abs(A.free - oldLatch.position.x - A.offset.x)/inch :
      Math.min(1.15,(A.far.max.x-A.far.min.x)/(2*inch));
    const receiverX = P ? postR : 0;
    const deltaZ = (pz-z)*latchSide/inch;
    const contactZ = Math.max(.36, .36 + deltaZ);
    if (pool || magnetic) {
      const pillar = pool ? 20 : 3.4;
      // Trident's length is the supplier's nominal length. The pull sits at
      // the top of the body. The installation datum here is a visual fallback.
      const bottom = pool ? 0 : -1.55;
      if (pool) releaseIn = (y+A.root.position.y-stationGrade)/inch + pillar - .62;
      const width = pool ? 1.45 : 1.35;
      L.box(width,pillar-.6,1.08,receiverX,bottom+(pillar-.6)/2,.54,housing);
      L.pin(width*.74,.62,receiverX,bottom+pillar-.31,.57,'y',housing);
      L.box(width*.88,.27,.35,receiverX,bottom+pillar-1.34,1.12,metal);
      for (const ht of [bottom+.65,bottom+2.3]) L.screw(receiverX,ht,1.08,.22);
      L.pin(.38,.08,receiverX,bottom+1.35,1.12,'z',fastener);
      K.box(1.4,1.8,.4,-inset,0,.2,housing);
      K.box(gap+inset+.36,.46,.55,(gap-inset)/2,0,contactZ,housing);
      K.screw(-inset,-.58,.42,.22); K.screw(-inset,.58,.42,.22);
    } else {
      K.box(1.42,2.45,.15,-inset,0,.075);
      for (const yy of [-.85,.85]) K.screw(-inset,yy,.15);
      const reach = Math.min(1.4,postR);
      K.pin(.38,gap+inset+reach,(gap+reach-inset)/2,0,contactZ,'x');
      L.wing(Math.min(1.65,postR*1.7),2.68,.16,receiverX,0,.08);
      L.box(.6,.66,.55,receiverX,-.35,.33);
      L.box(.79,.24,.72,receiverX,.32,.44);
      L.pin(.34,1.05,receiverX,.06,.69,'z',fastener,8);
      L.wing(.76,.95,.13,receiverX,.64,.88);
      L.ring(.31,.65,.14,receiverX,-1.17,.37,'z');
      for (const yy of [-.76,.76]) L.screw(receiverX,yy,.17);
    }
    K.done(); L.done();
  }

  // The approved Nationwide latches on wood and vinyl need no separate stop.
  if (!P && !chain && !vinyl && (!sp.wood || slip)) {
    const S = assembly(A,A.root,'gstop','Gate Stop Bracket',0,px,y - 5.5*inch,pz,toward,latchSide);
    const w = postR + gap + .45;
    S.box(w,1.4,.16,-w/2+.35,0,.08);
    S.box(.38,1.05,.18,-w+.56,0,.24,housing);
    S.screw(0,-.43,.16,.24); S.screw(0,.43,.16,.24);
    S.done();
  }

  if (!lab && ((sp.wood && !split && !ranch) || vinyl)) {
    // Vinyl: one Rafab BL-HANDLE (black stainless, 6 in) per leaf, on the latch side, level with
    // the latch (owner and Rafab invoices, Nov 29 2026). Wood keeps a pull on each face.
    const length = 6;
    const pulls = vinyl ? [A,...(P ? [P] : [])].map(G => [G,-swing]) : [[A,-1],[A,1]];
    for (const [G,side] of pulls) {
      const faceZ = G.faceOf(G.far,side), pull = vinyl ? .75 : 1.25;
      // Clear the latch on the active leaf of a double, or the strike plate.
      const inset = vinyl ? (P && G === A ? 2.64 + 1.05 : 1.75 + 1.05) : Math.min(2,Math.abs(G.far.max.x-G.far.min.x)/(2*inch));
      const H = assembly(G,G.leaf,'ghandle',vinyl ? 'BL-HANDLE' : 'NW257-26Q',
        vinyl ? 0 : side > 0 ? 0 : 1,G.free - G.dir*inset*inch,
        // Pool code: the MagnaLatch sits at 54 in or higher, so the pull stays at the normal
        // 36 in where it opens the gate (owner, Dec 1 2026).
        vinyl ? (run.poolLayout ? clamp(stationGrade-G.root.position.y+36*inch,G.bottom+3.5*inch,G.top-3.5*inch) :
          latchY + A.root.position.y - G.root.position.y) : yOn(G,39),faceZ,G.dir,side);
      const material=metal;
      if (vinyl) {
        // The bent strap, then each lobed foot (a round pad with three small lobes) and its screw.
        const {foot, t} = hardware.PULL;
        H.mesh(hardware.gatePull(),0,0,0,material);
        for (const end of [-1,1]) {
          H.pin(.9,t,0,end*foot,t/2,'z',material,24);
          for (const [x,y] of [[0,.5],[.42,.12],[-.42,.12]]) H.pin(.36,t,x,end*(foot+y),t/2,'z',material,16);
          H.screw(0,end*foot,t,.26);
        }
        H.done();
        continue;
      }
      const diameter=.48;
      H.pin(diameter,length-diameter,0,0,pull-diameter/2,'y',material);
      for (const end of [-1,1]) {
        const yy=end*(length-diameter)/2;
        H.box(1.05,diameter,.14,0,yy,.07,material);
        H.pin(diameter,pull-diameter/2,0,yy,(pull-diameter/2)/2,'z',material);
        H.screw(0,yy-end*.32,.14,.22);
      }
      H.done();
    }
  }

  if (P && (requiredDropRod || ![false,0,'0'].includes(sp.gDrop))) {
    const rodSide = lab ? P.swingFace : latchSide;
    const rodFace = lab ? P.farFace : P.faceOf(P.far,rodSide);
    const rodZ = rodFace + rodSide*.79*inch;
    const oldRod = !lab && legacyFrame && P.stock.find(p => p.kind === 'gdrop' && p.index === 0)?.mesh;
    const stileWidth = (P.far.max.x-P.far.min.x)/inch;
    // Keep the rod guides on the fixed leaf’s stile.
    const setBack = lab ? Math.min(2.5,stileWidth-.65) : Math.min(1.12,stileWidth/2);
    const x = oldRod ? oldRod.position.x + P.offset.x : P.free - P.dir*setBack*inch;
    const ground = along(P.station + x * P.postSide * P.dir).y - P.root.position.y;
    // A 24 in rod clears the wood strike on the fixed leaf when raised.
    const length = !lab && P.top - ground > 35*inch ? 36 : 24;
    const tip = -2.5;
    const R = assembly(P,P.leaf,'gdrop','NW38305-'+length+'Q',0,x,ground,rodZ,P.dir,rodSide);
    const lift = !run.poolLayout && Math.abs(run.gateOpen || 0) > .1 ? 5 : 0;
    R.pin(.625,length,0,tip+lift+length/2,0);
    R.pin(.625,2.9,0,tip+lift+length,1.23,'z');
    const D = assembly(P,P.leaf,'gdrop','NW38305-'+length+'Q',0,x,ground,rodZ,P.dir,rodSide);
    for (const fraction of [.28,.71]) {
      const guide = clamp(tip+length*fraction,(P.bottom-ground)/inch+1,(P.top-ground)/inch-1);
      D.box(1.22,1.8,.14,0,guide,-.72);
      D.box(.65,.48,.75,0,guide,-.41);
      D.ring(.73,1.04,.48,0,guide,0);
      D.screw(0,guide-.61,-.65,.24); D.screw(0,guide+.61,-.65,.24);
    }
    R.done(); D.done();
    const S = assembly(P,P.root,'gdrop','Mushroom Gate Stop',1,x,ground,rodZ);
    S.ring(.76,1.34,2.7,0,-1.35,0);
    S.ring(.76,2.5,.3,0,.05,0);
    S.done();
  }
  if (run.poolLayout) run.poolLayout.check.gates.push({
    index:hole.reviewIndex ?? 0, double:!!P, swing:hole.swing,
    type:aluminum ? 'aluminum' : vinyl ? 'vinyl' : chain ? 'chain link' : 'wood',
    latch:latch?.label, ready:latch?.ready === true, releaseIn
  });
  if (pool) for (const host of new Set([A.leaf,receiverHost])) for (const mesh of host.children)
    if (mesh.userData.hardwareModel === 'TRIDENT20-BK') mesh.userData.aluminumGateLatch = true;
  // The vinyl hinges and handles drawn here are the approved hardware: show them without the
  // Studio details switch, and keep the old placeholders hidden (studio/hardware-kit.mjs).
  if (vinyl) for (const G of leaves) for (const host of [G.root,G.leaf]) for (const mesh of host.children)
    if (['BL-HINGE','BL-HANDLE'].includes(mesh.userData.hardwareModel)) mesh.userData.vinylGateHardware = true;
  for (const G of leaves) {
    for (const {mesh,kind} of G.stock) {
      if (lab && kind !== 'gdrop') mesh.userData.labWoodHardware = true;
      if (requiredDropRod && kind === 'gdrop') mesh.userData.approvedGateDropRod = true;
      if (vinyl && kind === 'glatch') mesh.userData.standardPostLatch = true;
      if (aluminum && kind === 'glatch') mesh.userData.aluminumGateLatch = true;
      if (vinyl && (kind === 'ghinge' || kind === 'ghandle')) mesh.userData.vinylGateHardware = true;
      mesh.userData.hardwareStock = true;
      mesh.visible = false;
    }
  }
}
function instanceGateParts(T, roots) {
  const signatures = new WeakMap();
  function signature(geometry) {
    if (!signatures.has(geometry)) {
      const attributes = Object.keys(geometry.attributes).sort().map(name => {
        const attr = geometry.getAttribute(name);
        return [name, attr.itemSize, attr.normalized, attr.array.join(',')].join(':');
      });
      signatures.set(geometry, [geometry.index?.array.join(','), ...attributes].join('|'));
    }
    return signatures.get(geometry);
  }
  function batch(parent) {
    const bins = new Map();
    for (const mesh of parent.children) {
      if (mesh.isGroup) batch(mesh);
      const {geometry, material, userData} = mesh;
      if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.visible || !material || Array.isArray(material) ||
          material.transparent || userData.hardwareDetail || userData.hardwareStock || mesh.children.length || !mesh.matrixAutoUpdate ||
          mesh.scale.x * mesh.scale.y * mesh.scale.z <= 0) continue;
      const part = userData.parts?.[0];
      // The parent is a rigid gate leaf. Preserve the selection kind and render settings.
      const key = [material.id, part?.kind, userData.selectable, mesh.layers.mask, mesh.renderOrder,
        mesh.castShadow, mesh.receiveShadow, mesh.frustumCulled, geometry.drawRange.start,
        geometry.drawRange.count, signature(geometry)].join('/');
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(mesh);
    }
    if (![...bins.values()].some(meshes => meshes.length > 1)) return;
    parent.children.forEach((child, index) => { child.userData.gfsGatePartOrder = index });
    const replaced = new Set();
    for (const meshes of bins.values()) {
      if (meshes.length < 2) continue;
      const first = meshes[0];
      const merged = new T.InstancedMesh(first.geometry, first.material, meshes.length);
      merged.castShadow = first.castShadow;
      merged.receiveShadow = first.receiveShadow;
      merged.frustumCulled = first.frustumCulled;
      merged.layers.mask = first.layers.mask;
      merged.renderOrder = first.renderOrder;
      merged.userData = {...first.userData};
      merged.userData.gfsGatePartOrder = meshes.map(mesh => mesh.userData.gfsGatePartOrder);
      if (first.userData.parts) merged.userData.parts = meshes.map(mesh => mesh.userData.parts[0]);
      for (const [index, mesh] of meshes.entries()) {
        mesh.updateMatrix();
        merged.setMatrixAt(index, mesh.matrix);
        replaced.add(mesh);
      }
      merged.instanceMatrix.needsUpdate = true;
      parent.add(merged);
    }
    parent.remove(...replaced);
  }
  roots.forEach(batch);
}
const buildGateWithoutHardware = buildGate;
buildGate = function(B, run, hole, along, ctx) {
  const issue = vinylSingleGateIssue(ctx.sp, hole.clear ?? hole.ft, hole.double);
  if (issue) {
    window.GFSGateReview.add(B,run,hole.reviewIndex ?? 0,issue);
    return;
  }
  const swing = gateModelSwing(run, hole, ctx.sp);
  if (swing.locked && hole.swing !== swing.direction) hole = {...hole, swing:swing.direction};
  const start = B.group.children.length;
  const result = buildGateWithoutHardware(B, run, hole, along, ctx);
  if (B instanceof FenceBuilder) {
    const roots = B.group.children.slice(start);
    if (roots.length) fitGateHardware(THREE, B, run, hole, along, ctx, roots, window._bpxChainFrameFinish);
    if (B.mats.gfsBatchGateParts === true) instanceGateParts(THREE, roots);
  }
  return result;
};
function defSecFt(sp){return sp.mode==="chain"?10:sp.mode==="split"||sp.mode==="ranch"?10:sp.mode==="alu"?6:8}function defPostIn(sp){return sp.mode==="alu"?2:sp.wood?3.5:sp.mode==="chain"?2.375:5}function postTopIn(sp,H){return window._bpxIsVinyl(sp)?window._bpxVinylPostTopIn(sp,H):sp.postHIn?+sp.postHIn:H*12+(sp.mode==="alu"?3:4.2)}function bodyTopIn(sp,H){if(window._bpxIsVinyl(sp))return window._bpxVinylBodyTopIn(sp,H);if(sp.pkHIn)return+sp.pkHIn;const band=sp.topper&&sp.topper!=="cap"&&sp.topper!=="none"&&sp.topper!=="scallop"?(sp.topBandIn||12):0;return H*12-band+(sp.noDig&&sp.wood&&!sp.kingPlusLattice&&sp.woodSupport!=="driven-box"&&sp.pkBotIn==null?2.5:0)}function bodyBotIn(sp){return sp.pkBotIn!=null?+sp.pkBotIn:sp.noDig&&sp.wood&&sp.woodSupport!=="driven-box"?2.5:sp.wood?.5:2}function panelLayout(sp,H,bayFt,withPostTop=true){sp=sp||{};const secFt=+sp.secFt||defSecFt(sp);const L=(bayFt||secFt)*12;const postIn=+sp.postIn||defPostIn(sp);const overPost=sp.pkOverPost?sp.pkOverPost==="over":!!sp.wood;const clear=overPost?0:postIn+.12;const inner=Math.max(6,L-clear);const x0=clear/2;const isAlu=sp.mode==="alu";const isBob=sp.mode==="bob";const bw=isAlu?.625:+sp.boardIn||(sp.wood?5.5:6);const wantGap=sp.gapIn==null?isAlu?3.8125:0:+sp.gapIn;const top0=bodyTopIn(sp,H);const _kickIn=+sp.kickIn||0;const vinylPocket=!sp.wood&&!isAlu&&!sp.pkThrough;const _rhIn=+sp.railHIn||(sp.wood?1.5:isAlu?1:7);const pocket=Math.min(2.5,_rhIn*.6);const bot=_kickIn>.05?vinylPocket?_kickIn+_rhIn-pocket:_kickIn:vinylPocket?bodyBotIn(sp)+_rhIn-pocket:bodyBotIn(sp);const headroom=sp.wood||isAlu||sp.pkThrough?0:1+_rhIn-pocket;const bodyTop=top0-headroom;const boards=[];let n,pitch,gap,rip=0;const phase=overPost?0:.5;const _c8=/*gfsV3151VinylPk*/Array.isArray(sp.cadPk8)&&!sp.wood&&!sp.horiz&&Math.abs(bw-sp.cadPk8[1])<.01&&Math.abs(wantGap-sp.cadPk8[2])<.01?sp.cadPk8:null;const fixedPickets=window._bpxWellingtonPicketLayout(sp,inner,bw,wantGap);if(fixedPickets){n=fixedPickets.n;pitch=fixedPickets.pitch;gap=fixedPickets.gap;for(let i=0;i<n;i++)boards.push({i,w:fixedPickets.width,cx:x0+fixedPickets.start+fixedPickets.width/2+i*pitch})}else if(sp.wood&&sp.mode==="shadowbox"&&!sp.horiz){
// Shadowbox gap is the gap on either face, not between alternating faces.
// Keep two staggered rows and trim only at the reviewed section boundaries.
const rowGap=Math.max(0,wantGap),width=Math.min(bw,inner);
if(overPost){
 let intervals=Math.max(1,Math.round(inner/(width+rowGap)));
 while(intervals>1&&inner/intervals<width)intervals--;
 n=intervals*2;pitch=inner/n;gap=2*pitch-width;
 for(let i=0;i<n;i++)boards.push({i,w:width,cx:x0+i*pitch});
}else{
 const span=Math.max(0,inner-width);
 if(span<width){
  n=2;pitch=0;gap=0;
  boards.push({i:0,w:width,cx:x0+inner/2},{i:1,w:width,cx:x0+inner/2});
 }else{
  let intervals=Math.max(1,Math.round(span/(width+rowGap)));
  while(intervals>1&&span/intervals<width)intervals--;
  n=intervals*2+1;pitch=span/(n-1);gap=2*pitch-width;
  for(let i=0;i<n;i++)boards.push({i,w:width,cx:x0+width/2+i*pitch});
 }
}
}else if(isBob){pitch=Math.max(bw*.45,bw+wantGap);n=Math.max(2,Math.round(inner/pitch));pitch=inner/n;gap=pitch-bw;for(let i=0;i<n;i++)boards.push({i,w:bw,cx:x0+pitch*(i+phase)})}else if(wantGap>.02&&_c8&&_c8.length===5&&+sp.altBoardIn>0&&Math.abs(+sp.altBoardIn-_c8[4])<.01){const aw=_c8[4];let k=Math.max(1,Math.round(inner*_c8[0]/90.5));while(k>1&&k*bw+(k+1)*aw+2*k*wantGap>inner)k--;gap=wantGap;pitch=bw+aw+2*gap;n=2*k+1;let x=x0+Math.max(0,(inner-k*bw-(k+1)*aw-2*k*gap)/2);for(let j=0;j<n;j++){const w=j%2?bw:aw;boards.push({i:j,w,cx:x+w/2,alt:j%2===0});x+=w+gap}}else if(wantGap>.02&&_c8&&_c8.length===3){n=Math.max(1,Math.min(Math.floor((inner+wantGap)/(bw+wantGap)+1e-6),Math.round(inner*_c8[0]/90.5)));gap=wantGap;pitch=bw+gap;const _s=x0+Math.max(0,(inner-n*bw-(n-1)*gap)/2);for(let i=0;i<n;i++)boards.push({i,w:bw,cx:_s+bw/2+i*pitch,u:n>1?i/(n-1):.5})}else if(wantGap>.02&&+sp.altBoardIn>0){const aw=+sp.altBoardIn;const pat=bw+aw+2*wantGap;let k=Math.max(1,Math.round(inner/pat));while(k>1&&inner/k<bw+aw+.5)k--;const g=(inner/k-bw-aw)/2;gap=g;pitch=inner/k;n=k*2;let x=x0+(overPost?-bw/2:0);for(let i=0;i<k;i++){const base=x0+i*pitch;boards.push({i:i*2,w:bw,cx:base+bw/2});boards.push({i:i*2+1,w:aw,cx:base+bw+g+aw/2,alt:true})}}else if(wantGap>.02){n=Math.max(2,Math.round(inner/(bw+wantGap)));while(n>2&&inner/n<bw)n--;pitch=inner/n;gap=pitch-bw;for(let i=0;i<n;i++)boards.push({i,w:bw,cx:x0+pitch*(i+phase)})}else{n=Math.max(1,Math.floor(inner/bw+1e-6));let rem=inner-n*bw;gap=0;pitch=bw;if(rem>=1.5){rip=rem}else if(rem>.01&&n>0){gap=rem/n;pitch=bw+gap;rem=0}let x=x0-(overPost?bw/2:0);const _sv=rip>=1.5&&rip<bw/2&&n>1?(bw+rip)/2:0;for(let i=0;i<n-(_sv?1:0);i++){boards.push({i,w:bw,cx:x+bw/2});x+=pitch}if(_sv){boards.push({i:n-1,w:_sv,cx:x+_sv/2,rip:true});x+=_sv;boards.push({i:n,w:_sv,cx:x+_sv/2,rip:true});n++}else if(rip>=1.5){boards.push({i:n,w:rip,cx:x+rip/2,rip:true});n++}}boards.forEach(b=>{b.u=b.u!=null?b.u:inner>0?Math.max(0,Math.min(1,(b.cx-x0)/inner)):.5;b.top=bodyTop-topDropIn(sp,b.u);b.bot=bot;b.len=Math.max(1,Math.round((b.top-b.bot)*8)/8);b.back=(sp.mode==="shadowbox"||isBob)&&b.i%2===1});const rails=(()=>{let r=[];try{r=window.GFS&&window.GFS.bpxRailsIn?window.GFS.bpxRailsIn(sp,H)||[]:[]}catch(_){r=[]}if(!r.length)r=[H*12-7,H*6,7.8];const railH=+sp.railHIn||(isAlu?1:sp.wood?1.5:7);const ceil=sp.wood?bodyTop-3.6:sp.pkThrough?top0-8:top0-1-railH/2;return r.slice().sort((a,b)=>a-b).map((y,i)=>({i,y:Math.min(y,ceil),h:railH}))})();return{secFt,bayIn:L,bayFt:L/12,postIn,postTop:withPostTop?postTopIn(sp,H):undefined,overPost,clear,inner,x0,bw,gap,pitch,n,rip,boards,rails,phase,fixedPicketSpacing:!!fixedPickets,bodyTop,bodyTopFull:top0,bot,headroom,kick:+sp.kickIn||0,tip:sp.tip||(sp.wood||sp.dogEar?"dog":sp.mode==="picket"?"point":"flat")}}
function fitWoodShadowboxBoards(drawList, layout, spec) {
  const width = layout.bw;
  return [false, true].flatMap(back => {
    const row = drawList.filter(board => !!board.back === back).sort((a, b) => a.cx - b.cx);
    if (!row.length) return [];
    const left = row[0].cx - row[0].w / 2;
    const right = row.at(-1).cx + row.at(-1).w / 2;
    const count = Math.min(row.length, Math.floor((right - left + 1e-6) / width));
    // Leave a bay narrower than the stock clear. A ripped board would change the shadowbox pattern.
    if (!count) return [];
    let start = left;
    return Array.from({length: count}, (_, i) => {
      const sourceIndex = count === 1 ? 0 : Math.round(i * (row.length - 1) / (count - 1));
      const board = row[sourceIndex];
      const remaining = count - i - 1;
      const preferred = i === 0 ? left + width / 2 : i === count - 1 ? right - width / 2 : board.cx;
      const cx = Math.max(start + width / 2, Math.min(right - (remaining + .5) * width, preferred));
      start = cx + width / 2;
      const u = Math.max(0, Math.min(1, cx / layout.bayIn));
      const top = layout.bodyTop - topDropIn(spec, u);
      return {...board, cx, u, top, len: Math.max(1, Math.round((top - board.bot) * 8) / 8),
        w: width, rip: false, endRip: false};
    });
  });
}

function woodTongueAndGroove(width, height, depth, tongue) {
  const left = -width / 2, right = width / 2;
  const shoulder = right - tongue, grooved = left + tongue;
  const outer = depth / 2, inner = depth / 6;
  const bevel = Math.min(tongue, depth) / 12;
  const section = [
    [left + bevel, -outer], [shoulder - bevel, -outer],
    [shoulder, -outer + bevel], [shoulder, -inner], [right, -inner],
    [right, inner], [shoulder, inner], [shoulder, outer - bevel],
    [shoulder - bevel, outer], [left + bevel, outer],
    [left, outer - bevel], [left, inner], [grooved, inner],
    [grooved, -inner], [left, -inner], [left, -outer + bevel],
  ];
  const outline = new THREE.Shape(section.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ExtrudeGeometry(outline, {depth: height, bevelEnabled: false});
  geo.rotateX(Math.PI / 2);
  geo.translate(0, height / 2, 0);
  const {position, normal, uv} = geo.attributes;
  for (let i = 0; i < uv.count; i++) {
    const face = position.getX(i) / width + .5;
    const edge = position.getZ(i) / depth + .5;
    const long = position.getY(i) / height + .5;
    uv.setXY(i, Math.abs(normal.getX(i)) > .5 ? edge : face,
      Math.abs(normal.getY(i)) > .5 ? edge : long);
  }
  return geo;
}

function horizontalWoodCourses(available, width, gap) {
  if (available <= 0) return [];
  if (available <= width) return [available];
  const count = Math.ceil((available + gap) / (width + gap) - 1e-9);
  const end = (available - (count - 1) * gap - (count - 2) * width) / 2;
  return Array.from({length: count}, (_, i) => i === 0 || i === count - 1 ? end : width);
}

function horizontalWoodLayout(sp, layout) {
  const bottom = Math.max(sp.noDig ? 2.5 : 1, layout.kick) * IN;
  const capThickness = sp.topper === "none" ? 0 : (+sp.capTIn || 1.5) * IN;
  const top = layout.bodyTopFull * IN - capThickness;
  const width = layout.bw * IN;
  const joint = Math.min(Math.max(+sp.gapIn || 0, .15) * IN, Math.max(0, top - bottom - width));
  return {bottom, top, joint, capThickness, courses: horizontalWoodCourses(top - bottom, width, joint)};
}

function sharedEndBoard(LAY,sp){if(!LAY||LAY.fixedPicketSpacing||!LAY.overPost||!LAY.boards||!LAY.boards.length)return null;const b0=LAY.boards[0];const etop=LAY.bodyTop-topDropIn(sp||{},1);return Object.assign({},b0,{i:LAY.n,u:1,w:LAY.bw,rip:false,shared:true,cx:LAY.x0+LAY.inner,top:etop,len:Math.max(1,Math.round((etop-LAY.bot)*8)/8),back:sp&&(sp.mode==="shadowbox"||sp.mode==="bob")&&LAY.n%2===1})}
// Takeoff and preview use the same gate opening and leaf infill geometry.
function modelGateOpenings(gates,segs,total,_gfsGP) {
  return ((hs)=>{hs.sort((p,q)=>p.a-q.a);for(let i=1;i<hs.length;i++){const P=hs[i-1],Q=hs[i];if(Q.a<P.b-.02&&Q.oa>=P.ob-.02){const d=P.b-Q.a;Q.a+=d;Q.b+=d}}return hs})((gates||[]).map((g,sourceGateIndex)=>{const c=g.at!=null?g.at:total*(g.t!=null?g.t:.5);const w=Math.max(2,window.gvGateFt?window.gvGateFt(g):g.ft||4);const gp=_gfsGP(w,!!g.double);const oa=Math.max(0,c-w/2),ob=Math.min(total,c+w/2);let a=c-w/2-gp/2,b=c+w/2+gp/2;if(a<0&&c-w/2>=-1e-6){b-=a;a=0}if(b>total&&c+w/2<=total+1e-6){a-=b-total;b=total}/*gfsV3160GateCorner*/let _cf=w+gp;const _sg=segs.find(s=>oa>=s.s0-.05&&ob<=s.s0+s.L+.05);if(_sg&&(a<_sg.s0-1e-6||b>_sg.s0+_sg.L+1e-6)){a=Math.max(a,_sg.s0+.01);b=Math.min(b,_sg.s0+_sg.L-.01);_cf=b-a}return{a:Math.max(0,a),b:Math.min(total,b),oa,ob,ft:_cf,clear:w,gp,double:!!g.double,hingeRight:g.hingeRight,swing:g.swing,latch:g.latch,reviewIndex:sourceGateIndex}}));
}
function modelPostStations(sp, total, segments, holes, sectionFt, inHole) {
  const openings = holes.map(hole => ({at: (hole.a + hole.b) / 2, ft: hole.b - hole.a}));
  const fixed = segments.map(segment => segment.s0).concat(total);
  const planned = window.gvBayPlan?.(total, openings, sectionFt, {fixed, maxMult: sp.bayMaxMult});
  const count = Math.max(1, Math.ceil(total / sectionFt - 1e-6));
  const stations = planned?.stations.length ? planned.stations.slice() :
    Array.from({length: count + 1}, (_, index) => total * index / count);
  return stations.sort((a, b) => a - b).filter(station => !inHole(station) ||
    holes.some(hole => Math.abs(station - hole.a) < .03 || Math.abs(station - hole.b) < .03));
}

// Orders use the same centers even when a gate takes up one or both free ends.
// The drawing itself still describes gates by their clear, inside-face marks.
function takeoffShadowboxPlan(sp, height, total, openings) {
  const defaults = window._bpxDefaults(sp, height);
  const postIn = defaults.postIn || 3.5;
  const gatePostIn = +sp.gPostIn > 0 ? +sp.gPostIn : 5.5;
  const segments = [{s0: 0, L: total}];
  const gates = openings.map(gate => ({...gate, at: (gate.a + gate.b) / 2}));
  const holes = modelGateOpenings(gates, segments, total, () => gatePostIn * IN);
  const inHole = station => holes.some(hole => station > hole.a + .02 && station < hole.b - .02);
  const stations = modelPostStations(sp, total, segments, holes, defaults.secFt || 8, inHole);
  const fields = Array.from({length: holes.length + 1}, () => []);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i], mid = (a + b) / 2;
    if (b - a < .4 || inHole(mid)) continue;
    const field = holes.filter(hole => hole.b <= mid).length;
    const postWidth = station => holes.some(hole => Math.abs(station - hole.a) < .03 || Math.abs(station - hole.b) < .03)
      ? gatePostIn : postIn;
    fields[field].push({a, b, leftPostIn: postWidth(a), rightPostIn: postWidth(b)});
  }
  // The wood gate uses half its post depth and the same clear gap at each side.
  const gap = (+sp.gGapIn > 0 ? +sp.gGapIn : 1) * IN;
  const leaves = holes.map(hole => ({frameFt: modelGateLeafWidth(hole, hole.gp / 2 + gap, gap)}));
  return {fields, leaves};
}

function modelGatePanel(sp,H,rw,fitPrivacy = true) {
  const LAY=panelLayout({...sp,pkOverPost:"between",postIn:1},H,rw);if(fitPrivacy)fitPrivacyGateBoards(LAY,sp,rw);if(sp.wood&&sp.mode==="solid"&&+sp.gapIn<-.02)LAY.boards.forEach(b=>{b.w+=Math.min(1,-sp.gapIn)});const gateRise=sp.gRiseIn!=null&&Number.isFinite(+sp.gRiseIn)?+sp.gRiseIn:0;if(gateRise){const low=LAY.rails.length?Math.min(...LAY.rails.map(r=>r.y)):LAY.bot,high=LAY.rails.length?Math.max(...LAY.rails.map(r=>r.y)):LAY.bodyTop;LAY.bodyTop+=gateRise;LAY.bodyTopFull+=gateRise;LAY.boards.forEach(b=>{b.top+=gateRise;b.len=Math.max(1,b.len+gateRise)});LAY.rails.forEach(r=>{r.y+=high>low?gateRise*(r.y-low)/(high-low):gateRise})}
  return LAY;
}
function takeoffGateLeaf(sp,height,spanFt,gate) {
  const width = Number(gate.ft), at = Number(gate.at), double = !!gate.double;
  if (![width,at,spanFt].every(Number.isFinite) || width < 2 ||
      at - width / 2 < -1e-6 || at + width / 2 > spanFt + 1e-6) return null;
  const defaults = window._bpxDefaults(sp,height);
  const split = sp.mode === "split" && sp.wood ? window.gvSplitPlan(sp.railsN || 3,sp) : null;
  const explicitPost = Number(sp.gPostIn);
  const post = (explicitPost > 0 ? explicitPost : split ? split.gateIn : sp.wood ? 5.5 : defaults.postIn) / 12;
  const hole = modelGateOpenings([{ft:width,at,double}],[{s0:0,L:spanFt}],spanFt,() => post)[0];
  const gap = (+sp.gGapIn > 0 ? +sp.gGapIn : 1) / 12;
  const leaves = double ? 2 : 1, inset = hole.gp / 2 + gap;
  const frameFt = gate.frameFt ?? modelGateLeafWidth(hole,inset,gap);
  if (split) {
    const brace = sp.gBrace || (split.kind === "round" ? "built" : "auto");
    return {leaves, frameFt, rails: (split.kind === "round" ? split.railsIn.length : 2) * leaves,
      verticals: leaves * 2, braces: (brace === "none" ? 0 : brace === "cross" || brace === "built" && split.kind === "round" ? 2 : 1) * leaves};
  }
  if (gate.fitWood !== true) return {leaves, frameFt, panel: modelGatePanel(sp, height, frameFt, false)};
  if (sp.wood && sp.mode === 'ranch') {
    const ranch = ranchModelGeometry(sp, height);
    const face = ranch?.faceIn ?? 3.5, depth = ranch?.depthIn ?? 1.5;
    const top = ranch ? Math.max(...ranch.railsIn) + face / 2 : height * 12 * .96 + 1;
    const side = top - 3, rail = frameFt * 12 - 2 * face;
    const brace = sp.gBrace || 'cross';
    const cuts = frameFt + 1e-8 >= Math.max(.5, 2 * face / 12)
      ? {top: rail, middle: null, side, brace: Math.hypot(rail, side - 2 * face),
        braces: brace === 'none' ? 0 : brace === 'cross' ? 2 : 1, horizontals: 2}
      : null;
    return {leaves, frameFt, frame: cuts && {...cuts, face, depth}};
  }
  const panel = modelGatePanel(sp, height, frameFt);
  if (!gfsV3276BoardedWood(sp)) return {leaves, frameFt, panel};
  if (sp.gStyle === 'steel') {
    const tube = +sp.gFrameIn > 0 ? +sp.gFrameIn : 1.5;
    if (frameFt * 12 <= 2 * tube) return null;
    return {leaves, frameFt, panel, frame: {steel: true}};
  }
  const railT = +sp.railTIn > 0 ? +sp.railTIn : 3.5;
  const railH = +sp.railHIn > 0 ? +sp.railHIn : 1.5;
  const face = +sp.gFrameIn > 0 ? +sp.gFrameIn : sp.railFlat ? railH : Math.max(railH, railT);
  const depth = +sp.gFrameTIn > 0 ? +sp.gFrameTIn : sp.railFlat ? railT : Math.min(railT, railH);
  const widthIn = frameFt * 12;
  const centers = panel.rails.map(rail => rail.y);
  if (widthIn <= 2 * face || !centers.length) return null;
  const side = Math.max(...centers) - Math.min(...centers) - face;
  const middle = widthIn - 2 * face;
  const brace = sp.gBrace || 'auto';
  const frame = {face, depth, top: widthIn, middle, side: side > face ? side : 0,
    brace: Math.hypot(middle, side), braces: side <= 0 || brace === 'none' ? 0 : brace === 'cross' ? 2 : 1,
    horizontals: centers.length};
  const courses = sp.horiz ? horizontalWoodLayout(sp,panel) : null;
  return {leaves, frameFt, panel, frame, courses};
}
function modelGateLeafWidth(hole,inset,gap) {
  return Math.max(.5,hole.double ? hole.ft / 2 - inset - gap / 2 : hole.ft - inset * 2);
}
window.GFS={bpxDefaults:window._bpxDefaults,bpxRailsIn:window._bpxRailsIn};return {takeoffGateLeaf,takeoffShadowboxPlan,parse(name) {
  const spec = window._specParse(name);
  if (usesVinylGateHardware(spec) || woodHingesPerLeaf(spec) !== undefined) delete spec.gHinges;
  return spec;
},defaults:window._bpxDefaults,rails:window._bpxRailsIn,MatLib,FenceBuilder,buildRun,panelLayout,horizontalWoodLayout,splitPlan:window.gvSplitPlan,wireRule:window.gvWireRule};}
