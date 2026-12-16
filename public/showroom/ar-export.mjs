// Use the same gate pivots and USDZ exporter as the embedded Executive viewer.
import * as engine from '/x3d/gfs/ar-model.mjs';
const {gateLeaves, OPEN_DEG, exportARModel} = engine;
// Older cached viewers still support on-device export.
export const stockRevision = engine.AR_STOCK_REVISION;
export {gateLeaves};

export function setGates(leaves, fraction) {
  for (const {pivot,sign} of leaves) pivot.rotation.y=sign*fraction*OPEN_DEG*Math.PI/180;
}

// Optional local texture sets. A failed or offline request keeps all three
// generated maps together so color and relief always agree.
async function woodTextures(kind) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const entries = await Promise.all(['map','normalMap','roughnessMap'].map(async key => {
      const url = new URL('./wood-v1/' + kind + '-' + key + '.png?v=3', import.meta.url);
      const response = await fetch(url, {signal:controller.signal});
      if (!response.ok) throw Error('Texture unavailable');
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length < 24 || new DataView(bytes.buffer).getUint32(0) !== 0x89504e47) throw Error('Invalid PNG');
      return [key,bytes];
    }));
    return Object.fromEntries(entries);
  } catch {
    controller.abort();
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function exportFenceAR(fence,{gate='tap',isCurrent=()=>true}={}) {
  return exportARModel(fence,{gate,isCurrent,woodTextures});
}
