import * as T from '../x3d/gfs/vendor/three.module.js';
import {createFenceEngine} from '../x3d/gfs/fence-engine.mjs';
import {prepareWoodMeshes,setTextureSize,setAnisotropy} from '../x3d/gfs/real-surfaces.mjs';
import {gateLeaves,OPEN_DEG,exportARModel} from '../x3d/gfs/ar-model.mjs';
import {catalogNames,catalogSpecs} from '../gfs/studio-catalog.mjs';
import {applyOwnerModelCorrection} from '../gfs/owner-model-corrections.mjs';
import {heightOptions} from '../showroom/model-variants.mjs';
import {withStyleFinishes} from '../showroom/style-finishes.mjs';
import {displayStyle} from '../showroom/style-labels.mjs';
import {validate} from './layout.mjs';
export {T,exportARModel};
export const names=catalogNames;
export const label=displayStyle;
export const heights=name=>heightOptions(name,catalogSpecs[name]);
let current;
function engine(name) {
  if(current?.name===name)return current;
  const E=createFenceEngine(T,{[name]:applyOwnerModelCorrection(name,{...catalogSpecs[name]})});
  const spec=withStyleFinishes(E.parse(name),name);
  current={name,E,spec};
  return current;
}
export function configure(aniso){
  setTextureSize(T,512);
  setAnisotropy(T,Math.min(aniso,8));
}
export function model(plan) {
  const gates=validate(plan);
  if(plan.pts.length<2)return new T.Group();
  const {style:name,height:h}=plan;
  const {E,spec}=engine(name);
  const run={pts:plan.pts.map(({x,z})=>({x,z,y:0})),styleName:name,spec:{...spec},h,i:0,racked:true,gateOpen:0,gates};
  if(/no[- ]dig/i.test(name)) run.spec.noDig=true;
  const lib=new E.MatLib(), builder=new E.FenceBuilder(lib);
  E.buildRun(builder,run,{gateOpen:0});
  const group=builder.flush();
  if(!group.children.length)throw Error('No panels available for this run.');
  prepareWoodMeshes(group,T);
  // Three r160 scales the environment per material. Keep white profiles
  // from clipping while retaining directional gloss on powder coat.
  const finishes=new Set();
  group.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.receiveShadow=true;
    for(const m of [o.material].flat())if(m?.isMeshStandardMaterial)finishes.add(m);
  });
  for(const m of finishes){
    m.userData.fieldEnv??=m.envMapIntensity;
    m.envMapIntensity=m.userData.fieldEnv*(m.metalness>.4?.9:.52);
  }
  group.updateMatrixWorld(true);
  return group;
}
export function release(group){
  const geometry=new Set(),materials=new Set();
  group.traverse(o=>{
    if(o.geometry)geometry.add(o.geometry);
    if(o.material)for(const m of [o.material].flat())materials.add(m);
    o.dispose?.();
  });
  geometry.forEach(g=>g.dispose());
  materials.forEach(m=>m.dispose());
}
export function swing(group,amount) {
  for(const {pivot,sign} of gateLeaves(group))pivot.rotation.y=sign*amount*OPEN_DEG*Math.PI/180;
}
