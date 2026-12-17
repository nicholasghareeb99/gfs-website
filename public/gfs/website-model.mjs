import {projectDrawing} from './yard-projection.mjs';
import {catalogSpecs} from './studio-catalog.mjs';
import {resolveModelProfile} from './model-profiles.mjs';
import {applyOwnerModelCorrection,ownerModelHeight} from './owner-model-corrections.mjs';

const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export function modelOverrides(name,live){
 const source=live&&typeof live==='object'?live[name]||{}:catalogSpecs[name]||{};
 const result={};
 for(const [key,value] of Object.entries(source)){
  if(!/^[a-zA-Z][a-zA-Z0-9_]{0,60}$/.test(key)||['constructor','prototype','__proto__'].includes(key))continue;
  const primitive=v=>v===null||typeof v==='boolean'||typeof v==='string'&&v.length<160||typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=16777215;
  if(primitive(value)||Array.isArray(value)&&value.length<=32&&value.every(primitive))result[key]=value;
 }
 return {[name]:applyOwnerModelCorrection(name,result)};
}
export function buildPreviewSpec({name,height=6,length=24,geometry,singleGates=0,doubleGates=0,overrides,detail=false}){
 if(typeof name!=='string'||!name.trim())throw Error('Choose a fence style first.');
 height=ownerModelHeight(name)??height;
 if(!Number.isFinite(+height)||+height<2||+height>12)throw Error('Choose a supported fence height.');
 const ov=modelOverrides(name,overrides),section=resolveModelProfile(name,+height,ov).defaults.secFt;
 const spec={job:detail?'Panel detail':'Your fence layout',style:name,h:+height,ov,alts:[],lines:[],gates:[]};
 let drawing=typeof geometry==='string'?JSON.parse(geometry||'null'):geometry;
 if(!detail&&drawing?.lines?.length){
  Object.assign(spec,projectDrawing(drawing));
 }else{
  const ft=detail?section:Number(length);if(!Number.isFinite(ft)||ft<1||ft>10000)throw Error('Enter the fence length before opening 3D.');
  spec.lines=[{x1:-ft/2,z1:0,x2:ft/2,z2:0,ft}];
  if(!detail){
   const widths=[...Array(Math.max(0,Math.min(100,Math.floor(Number(singleGates)||0)))).fill(4),...Array(Math.max(0,Math.min(100,Math.floor(Number(doubleGates)||0)))).fill(10)];
   const openings=widths.reduce((a,b)=>a+b,0);if(openings>ft)throw Error('The gate openings are wider than the fence length.');
   let at=-ft/2;const gap=(ft-openings)/(widths.length+1);
   for(const width of widths){at+=gap;spec.gates.push({x:at,z:0,rot:0,ft:width,d:width===10});at+=width;}
  }
 }
 if(!spec.lines.length)throw Error('Draw a fence line before opening 3D.');
 return spec;
}
export const encodePreview=spec=>btoa(unescape(encodeURIComponent(JSON.stringify(spec))));
