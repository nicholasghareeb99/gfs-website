// Use the same gate pivots and USDZ exporter as the embedded Executive viewer.
import {gateLeaves,OPEN_DEG,exportARModel} from '/x3d/gfs/ar-model.mjs';
export {gateLeaves};

export function setGates(leaves, fraction) {
  for (const {pivot,sign} of leaves) pivot.rotation.y=sign*fraction*OPEN_DEG*Math.PI/180;
}

export function exportFenceAR(fence,{gate='tap',isCurrent=()=>true}={}) {
  return exportARModel(fence,{gate,isCurrent});
}
