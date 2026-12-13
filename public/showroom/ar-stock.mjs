// Only the selected catalog model is fetched. A yard drawing never leaves
// the browser, and a different height, finish or specification cannot match.
const stock = new URL('./stock/', import.meta.url);
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  byte => byte.toString(16).padStart(2, '0')).join('');
export const packageKey = (revision, encodedSpec, gate) =>
  digest(new TextEncoder().encode(JSON.stringify([revision, encodedSpec, gate])));

let cache;
export async function stockModel({revision, encodedSpec, gate, signal}) {
  if (!revision || !encodedSpec || !['tap', 'closed'].includes(gate) || !globalThis.crypto?.subtle) return;
  // A slow network, absent stock set or corrupt file falls back to local export.
  const request = new AbortController();
  const abort = () => request.abort();
  if (signal.aborted) return;
  signal.addEventListener('abort', abort, {once:true});
  let timer = setTimeout(abort, 1800);
  try {
    const id = await packageKey(revision, encodedSpec, gate);
    if (cache?.revision !== revision || cache.until < Date.now()) {
      const response = await fetch(new URL(revision + '.json', stock), {signal:request.signal});
      if (!response.ok) return;
      const files = await response.json();
      cache = {revision, files, until: Date.now() + 60000};
    }
    const file = cache.files[id];
    if (!file || !Number.isSafeInteger(file.bytes) || file.bytes < 64 || file.bytes > 80 * 1024 ** 2) return;
    clearTimeout(timer);
    timer = setTimeout(abort, 6000);
    const response = await fetch(new URL(id + '.usdz', stock), {signal:request.signal});
    if (!response.ok) return;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.bytes || await digest(bytes) !== file.sha256 || request.signal.aborted) return;
    return {blob:new Blob([bytes], {type:'model/vnd.usdz+zip'}), gates:file.gates, seconds:file.seconds};
  } catch {
    return;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

export function layoutLabel(spec) {
  const round = n => +n.toFixed(1);
  const run = spec.lines.length === 2 && spec.lines[0].z1 === spec.lines[0].z2 && spec.lines[1].x1 === spec.lines[1].x2
    ? spec.lines.map(l => round(l.ft)).join(' × ') + ' ft corner'
    : round(spec.lines.reduce((a, line) => a + line.ft, 0)) + ' ft run';
  return run + ' · ' + spec.h + ' ft tall';
}
