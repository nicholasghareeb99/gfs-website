// A worker controls requests from its own documents, including their imports.
// With no Showroom worker, keep the ordinary direct viewer navigation.
export function showroomViewerPath() {
  const worker = navigator.serviceWorker?.controller;
  return worker && new URL(worker.scriptURL).pathname === '/showroom/sw.js'
    ? '/showroom/x3d/fence3d.html' : '/x3d/fence3d.html';
}

// Follow the public viewer and Fence Lab engine from their entry points. The
// offline save follows the same dependencies as the published viewer.
export async function visitViewerFiles(load) {
  const pending = new Set(['fence3d.html', 'gfs/fence-engine.mjs']);
  for (const file of pending) {
    const source = await load(file);
    if (source == null) {
      throw Error('Missing viewer dependency ' + file);
    }
    if (!/\.(?:m?js|css|html)$/.test(file)) continue;
    const relative = /(?:src=|href=|import\(|import\s*|from\s*|new URL\(|url\(|THREE_URL\s*=)\s*["'`](\.{1,2}\/[^"'`?#]+)/g;
    const base = 'https://viewer.invalid/' + file;
    for (const [, ref] of source.matchAll(relative)) {
      const path = new URL(ref, base).pathname.slice(1);
      if (/^(?:gfs|studio)\//.test(path)) pending.add(path);
    }
  }
}

// Both the background warm-up and Save for offline use the Showroom worker.
// Reuse an in-flight warm-up if the salesperson taps Save while it is running.
let saving;
export function saveViewerFiles() {
  saving ??= (async () => {
    const cache = await caches.open('gfs-showroom-x3d-v2');
    await visitViewerFiles(async file => {
      const url = '/x3d/' + file;
      const res = await fetch(url);
      if (!res.ok || !await cache.match(url)) throw Error('Could not save ' + file);
      return res.text();
    });
  })().finally(() => { saving = undefined; });
  return saving;
}
