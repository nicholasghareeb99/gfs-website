import * as T from './vendor/three.module.js';
import {unzipSync,zipSync} from './vendor/fflate.module.js';
import {requireCompleteGateModel,captureGateModelReview} from './model-review.mjs';
import {withCompleteFence} from './fence-layers.mjs';
import {chainLinkExportGeometry} from './studio-rendering.mjs';
// Import recovery only: exporter modules are shared per document across model URLs.
const exporterKey=Symbol.for('gfs.ar-usdz-loader.v3');
const exporterState=typeof window==='undefined'?{module:null,pending:null,attempts:0}:(window[exporterKey]??=( {module:null,pending:null,attempts:0} ));
function assertExportCurrent(options){if(options.signal?.aborted||options.isCurrent&&!options.isCurrent())throw new DOMException('AR preparation canceled.','AbortError');}
function loadUSDZExporter(options){
  assertExportCurrent(options);
  if(exporterState.module)return Promise.resolve(exporterState.module);
  if(exporterState.pending)return exporterState.pending;
  if(exporterState.attempts>=3)return Promise.reject(Error('AR exporter tools could not load after three attempts. Reload the page to try again.'));
  const url=new URL('./vendor/USDZExporter.js',import.meta.url),attempt=exporterState.attempts++;
  if(attempt)url.searchParams.set('gfs-ar-retry',String(attempt));
  let timer,onAbort;
  const task=Promise.race([import(url.href),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('AR exporter tools loading timed out.')),15000);}),new Promise((_,reject)=>{onAbort=()=>{if(exporterState.pending===task)exporterState.pending=null;reject(new DOMException('AR preparation canceled.','AbortError'));};options.signal?.addEventListener('abort',onAbort,{once:true});})])
    .then(module=>{assertExportCurrent(options);if(exporterState.pending!==task)throw new DOMException('AR preparation canceled.','AbortError');if(typeof module.USDZExporter!=='function')throw Error('AR exporter tools did not initialize.');exporterState.module=module;return module;})
    .catch(error=>{if(error.name==='AbortError')throw error;console.warn('[AR model] Exporter tools unavailable.',error);throw Error(exporterState.attempts>=3?'AR exporter tools could not load after three attempts. Reload the page to try again.':'AR exporter tools could not load. Tap Prepare AR model to retry.');})
    .finally(()=>{clearTimeout(timer);options.signal?.removeEventListener('abort',onAbort);if(exporterState.pending===task)exporterState.pending=null;});
  exporterState.pending=task;return task;
}
export const METRES_PER_FOOT=.3048;
export const OPEN_DEG=85;
const angle=OPEN_DEG*Math.PI/180;
export function gateLeaves(fence) {
  const leaves=[];
  fence?.traverse(node=>{
    if(node.userData.gateMotion?.active)leaves.push({pivot:node,...node.userData.gateMotion});
  });
  return leaves;
}
// Export the rendered fence, expanding instance transforms so caps, rails and
// pickets all survive USDZ. Environment and editor handles are deliberately excluded.
export function prepareARModel(fence,{maxParts=12000,gate='current'}={}) {
  if(!fence)throw new Error('Choose a fence model first.');
  fence.updateWorldMatrix(true,true);
  const scene=new T.Scene(),materials=new Map(),ownedGeometry=[],doubleGeometry=new Map(),warnings=new Set(requireCompleteGateModel(fence));let count=0;
  // Bounds must use the same visible mesh/instance selection as the archive.
  // Hidden unrelated parts remain excluded, including their stale coordinates.
  const bounds=new T.Box3(),localBounds=new T.Box3(),worldBounds=new T.Box3(),partMatrix=new T.Matrix4(),instanceMatrix=new T.Matrix4();let boundsParts=0;
  fence.traverseVisible(part=>{
    if(!part.isMesh)return;
    if(!part.geometry?.attributes?.position)throw new Error('The fence has no valid geometry to export.');
    localBounds.setFromBufferAttribute(part.geometry.attributes.position);
    for(let i=0,n=part.isInstancedMesh?part.count:1;i<n;i++){
      if(++boundsParts>maxParts)throw new Error('This layout is too large for phone AR. Choose a single panel or shorter run.');
      partMatrix.copy(part.matrixWorld);
      if(part.isInstancedMesh){part.getMatrixAt(i,instanceMatrix);partMatrix.multiply(instanceMatrix);}
      if(!partMatrix.elements.every(Number.isFinite))throw new Error('A fence part has an invalid position. Rebuild the model and retry.');
      bounds.union(worldBounds.copy(localBounds).applyMatrix4(partMatrix));
    }
  });
  if(bounds.isEmpty()||![...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite))throw new Error('The fence has no valid geometry to export.');
  const center=bounds.getCenter(new T.Vector3());
  const normalise=new T.Matrix4().makeScale(METRES_PER_FOOT,METRES_PER_FOOT,METRES_PER_FOOT).multiply(new T.Matrix4().makeTranslation(-center.x,0,-center.z));
  function materialFor(original,mesh,index,wire){
    if(!original?.isMeshStandardMaterial&&!original?.isMeshBasicMaterial)throw new Error('This model contains a material that cannot be exported to AR yet.');
    const tint=new T.Color(1,1,1);
    if(mesh.isInstancedMesh&&mesh.instanceColor)mesh.getColorAt(index,tint);
    const color=mesh.geometry.attributes.color;
    if(original.vertexColors&&color){tint.multiply(new T.Color(color.getX(0),color.getY(0),color.getZ(0)));warnings.add('Vertex shading is simplified in AR.');}
    const key=original.uuid+':'+tint.toArray().join(',')+(wire?':wire':'');
    if(!materials.has(key)){
      const m=original.isMeshStandardMaterial?original.clone():new T.MeshStandardMaterial({color:original.color,map:original.map,alphaMap:original.alphaMap,opacity:original.opacity,transparent:original.transparent,alphaTest:original.alphaTest,roughness:1,metalness:0});
      if(wire){m.alphaMap=null;m.transparent=false;m.alphaTest=0;m.depthWrite=true;}
      m.color.multiply(tint);m.vertexColors=false;m.side=T.FrontSide;materials.set(key,m);
    }
    return materials.get(key);
  }
  function bothSides(geometry){
    if(doubleGeometry.has(geometry.uuid))return doubleGeometry.get(geometry.uuid);
    const flat=geometry.index?geometry.toNonIndexed():geometry,n=flat.attributes.position.count,out=new T.BufferGeometry();
    for(const [name,a]of Object.entries(flat.attributes)){
      const data=new a.array.constructor(n*2*a.itemSize);
      for(let v=0;v<n;v++)for(let k=0;k<a.itemSize;k++){
        const read=(index)=>a[['getX','getY','getZ','getW'][k]](index);
        data[v*a.itemSize+k]=read(v);
        const reverse=Math.floor(v/3)*3+2-v%3;
        data[(n+v)*a.itemSize+k]=read(reverse)*(name==='normal'?-1:1);
      }
      out.setAttribute(name,new T.BufferAttribute(data,a.itemSize,a.normalized));
    }
    if(flat!==geometry)flat.dispose();ownedGeometry.push(out);doubleGeometry.set(geometry.uuid,out);return out;
  }
  let remainingWireTriangles=400000;
  try {
    fence.traverseVisible(o=>{
      if(!o.isMesh)return;
      if(Array.isArray(o.material))throw new Error('Use a single style model for AR export.');
      const wire=chainLinkExportGeometry(T,o.geometry,remainingWireTriangles);
      if(wire){
        ownedGeometry.push(wire);
        remainingWireTriangles-=wire.index.count/3;
      }
      for(let i=0,n=o.isInstancedMesh?o.count:1;i<n;i++){
        if(++count>maxParts)throw new Error('This layout is too large for phone AR. Choose a single panel or shorter run.');
        const matrix=normalise.clone().multiply(o.matrixWorld);
        if(o.isInstancedMesh){const instance=new T.Matrix4();o.getMatrixAt(i,instance);matrix.multiply(instance);}
        if(!matrix.elements.every(Number.isFinite))throw new Error('A fence part has an invalid position. Rebuild the model and retry.');
        let geo=wire ?? (o.material.side===T.DoubleSide?bothSides(o.geometry):o.geometry);
        if(matrix.determinant()<0){
          geo=geo.clone();ownedGeometry.push(geo);geo.applyMatrix4(matrix);
          if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
          const ix=geo.index;for(let k=0;k<ix.count;k+=3){const a=ix.getX(k);ix.setX(k,ix.getX(k+2));ix.setX(k+2,a);}matrix.identity();
        }
        const mesh=new T.Mesh(geo,materialFor(o.material,o,i,wire));mesh.matrixAutoUpdate=false;mesh.matrix.copy(matrix);
        if (gate !== 'current') {
          let parent=o.parent;
          while(parent&&!parent.userData.gateMotion)parent=parent.parent;
          mesh.userData.motionPivot=parent?.userData.gateMotion.active?parent:null;
          const part=o.userData.parts?.[i] ?? o.userData.parts?.[0];
          if(part?.gate&&['ghandle','glatch'].includes(part.kind))mesh.userData.gateTap=part.run+':'+(part.gateIndex??0);
        }
        scene.add(mesh);
      }
    });
    if(!count)throw new Error('No visible fence parts are selected.');
    scene.updateMatrixWorld(true);
    const dimensions=new T.Box3().setFromObject(scene).getSize(new T.Vector3());
    return {scene,normalise,count,dimensionsFt:dimensions.clone().divideScalar(METRES_PER_FOOT).toArray(),warnings:[...warnings],dispose(){materials.forEach(m=>m.dispose());ownedGeometry.forEach(g=>g.dispose());scene.clear();}};
  }catch(e){materials.forEach(m=>m.dispose());ownedGeometry.forEach(g=>g.dispose());throw e;}
}
function atGateAngle(fence,leaves,fraction,read) {
  const original=leaves.map(({pivot})=>pivot.rotation.y);
  try{
    leaves.forEach(({pivot,sign})=>{pivot.rotation.y=sign*angle*fraction;});
    fence.updateWorldMatrix(true,true);
    return read();
  }finally{
    leaves.forEach(({pivot},i)=>{pivot.rotation.y=original[i];});
    fence.updateWorldMatrix(true,true);
  }
}

function zipUSDZ(files) {
  const entries={};let offset=0;
  for(const [name,data] of Object.entries(files)){
    const header=30+new TextEncoder().encode(name).length;
    let padding=(64-(offset+header)%64)%64;
    if(padding>0&&padding<4)padding+=64; // ZIP extra fields have a 4-byte header.
    entries[name]=padding?[data,{extra:{12345:new Uint8Array(padding-4)}}]:data;
    offset+=header+padding+data.length;
  }
  return zipSync(entries,{level:0});
}

function addGateAnimation(data,fence,model,leaves,tap) {
  const fps=24,end=120, inverse=model.normalise.clone().invert();
  const keys=[];
  for(let frame=0;frame<=end;frame+=3){
    const linear=Math.min(1,frame/36,(end-frame)/36);
    keys.push([frame,(1-Math.cos(linear*Math.PI))/2]);
  }
  const transformAt=fraction=>atGateAngle(fence,leaves,fraction,()=>leaves.map(({pivot})=>pivot.matrixWorld.clone()));
  const closed=transformAt(0).map(matrix=>matrix.invert());
  const deltas=new Map(leaves.map(({pivot},index)=>[pivot,keys.map(([frame,fraction])=>{
    // The parent may be mirrored. Compute the rotation in world space,
    // then convert it to the centered metre coordinates of this archive.
    const delta=new T.Matrix4().makeRotationY(pivot.userData.gateMotion.sign*angle*fraction);
    const world=closed[index].clone().invert().multiply(delta);
    return [frame,model.normalise.clone().multiply(world).multiply(closed[index]).multiply(inverse)];
  })]));
  const prim=mesh=>'<'+('/Root/Scenes/Scene/Object_'+mesh.id)+'>';
  const byId=new Map(model.scene.children.map(mesh=>[String(mesh.id),mesh]));
  const files=unzipSync(data);
  let source=new TextDecoder().decode(files['model.usda']);
  const matrixValue=matrix=>{
    const a=matrix.elements;
    return '(' + [0,4,8,12].map(i=>'('+a.slice(i,i+4).map(n=>Number(n.toFixed(8))).join(', ')+')').join(', ') + ')';
  };
  source=source.replace(/(def Xform "Object_(\d+)" \([\s\S]*?\n\{\n)\tmatrix4d xformOp:transform = [^\n]+/g,
    (entry,head,id)=>{
      const mesh=byId.get(id),frames=deltas.get(mesh?.userData.motionPivot);
      if(!frames)return entry;
      const samples=frames.map(([frame,delta])=>`\t\t${frame}: ${matrixValue(delta.clone().multiply(mesh.matrixWorld))},`).join('\n');
      return head+`\tmatrix4d xformOp:transform.timeSamples = {\n${samples}\n\t}`;
    });
  source=source.replace('\tupAxis = "Y"\n',`\tupAxis = "Y"\n\tstartTimeCode = 0\n\tendTimeCode = ${end}\n\ttimeCodesPerSecond = ${fps}\n${tap?'\tautoPlay = false\n':''}`);
  const behaviors=[];
  if(tap)leaves.forEach(({pivot,run,gate},index)=>{
    const targets=model.scene.children.filter(mesh=>mesh.userData.gateTap===run+':'+gate).map(prim);
    const movers=model.scene.children.filter(mesh=>mesh.userData.motionPivot===pivot).map(prim);
    if(!movers.length||!targets.length)return;
    behaviors.push(`
def Preliminary_Behavior "Gate_${index}"
{
    rel triggers = [<Tap>]
    rel actions = [<Swing>]
    def Preliminary_Trigger "Tap" ( inherits = </TapGestureTrigger> )
    {
        uniform token info:id = "TapGesture"
        rel affectedObjects = [${targets.join(', ')}]
    }
    def Preliminary_Action "Swing" ( inherits = </StartAnimationAction> )
    {
        uniform token info:id = "StartAnimation"
        rel affectedObjects = [${movers.join(', ')}]
    }
}
`);
  });
  // The exporter uses an Apple scene library. Keep the interaction in its
  // active scene so it travels with the fence when Quick Look loads that scene.
  if(behaviors.length)source=source.replace(/(token preliminary:planeAnchoring:alignment = "[^"]+"\n)/,
    (_,anchor)=>anchor+behaviors.join(''));
  files['model.usda']=new TextEncoder().encode(source);
  return {bytes:zipUSDZ(files),seconds:end/fps};
}
export async function exportARModel(fence,options={}) {
  const assertModelCurrent=captureGateModelReview(fence);
  const {USDZExporter}=await loadUSDZExporter(options);assertExportCurrent(options);assertModelCurrent();
  // Copy the complete fence synchronously, then immediately restore inspection
  // visibility before texture conversion and asynchronous archive encoding.
  const gate=options.gate ?? 'current',leaves=gateLeaves(fence);
  const model=withCompleteFence(fence,()=>gate==='current'?prepareARModel(fence,options):
    atGateAngle(fence,leaves,gate==='open'?1:0,()=>prepareARModel(fence,options)));
  const textures=new Map();
  try {
    // Normalize generated textures and canvases from embedded viewers into this
    // document. USDZExporter uses realm-specific canvas checks.
    for(const mesh of model.scene.children){
      const material=mesh.material;
      for(const key of ['map','alphaMap','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap']){
        const original=material[key];if(!original)continue;
        if(!textures.has(original.uuid)){
          const image=original.image;
          if(!image?.width||!image?.height)throw new Error('A fence texture has not loaded. Wait for the model and try again.');
          const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
          const ctx=canvas.getContext('2d');
          if(image.data){
            const pixels=ctx.createImageData(image.width,image.height),channels=image.data.length/(image.width*image.height);
            if(![1,3,4].includes(channels))throw new Error('This texture format needs conversion before AR export.');
            const value=v=>original.type===T.FloatType?Math.round(Math.max(0,Math.min(1,v))*255):v;
            for(let i=0;i<image.width*image.height;i++){for(let c=0;c<3;c++)pixels.data[i*4+c]=value(image.data[i*channels+(channels===1?0:c)]);pixels.data[i*4+3]=channels===4?value(image.data[i*channels+3]):255;}
            ctx.putImageData(pixels,0,0);
          }else ctx.drawImage(image,0,0);
          const texture=original.clone();texture.image=canvas;textures.set(original.uuid,texture);
        }
        material[key]=textures.get(original.uuid);
      }
    }
    assertExportCurrent(options);
    const data=await new USDZExporter().parse(model.scene,{quickLookCompatible:true});
    assertExportCurrent(options);assertModelCurrent();
    const {bytes,seconds}=leaves.length&&(gate==='tap'||gate==='swing')?
      addGateAnimation(data,fence,model,leaves,gate==='tap'):{bytes:data,seconds:0};
    if(bytes.byteLength>80*1024*1024)throw new Error('This model is too large for phone AR. Export a shorter run.');
    return {blob:new Blob([bytes],{type:'model/vnd.usdz+zip'}),count:model.count,dimensionsFt:model.dimensionsFt,warnings:model.warnings,seconds,gates:leaves.length};
  }finally{textures.forEach(t=>t.dispose());model.dispose();}
}
