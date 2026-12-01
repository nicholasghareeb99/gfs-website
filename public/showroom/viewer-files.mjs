// A worker controls requests from its own documents, including their imports.
// With no Showroom worker, keep the ordinary direct viewer navigation.
export function showroomViewerPath() {
  const worker = navigator.serviceWorker?.controller;
  return worker && new URL(worker.scriptURL).pathname === '/showroom/sw.js'
    ? '/showroom/viewer-frame.html' : '/x3d/fence3d.html';
}

// Follow the public viewer and Fence Lab engine from their entry points. The
// loader returns null for optional or staff imports denied on the customer site.
export async function visitViewerFiles(load) {
  const pending = new Set(['fence3d.html', 'gfs/fence-engine.mjs']);
  for (const file of pending) {
    const source = await load(file);
    if (source == null) {
      if (file === 'fence3d.html' || file === 'gfs/fence-engine.mjs') throw Error('Missing viewer entry ' + file);
      continue;
    }
    if (!/\.(?:m?js|css|html)$/.test(file)) continue;
    const relative = /(?:src=|href=|import\(|import\s*|from\s*|new URL\()\s*["'`](\.{1,2}\/[^"'`?#]+)/g;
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
    const cache = await caches.open('gfs-showroom-x3d-v1');
    await visitViewerFiles(async file => {
      const url = '/x3d/' + file;
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok || !await cache.match(url)) throw Error('Could not save ' + file);
      return res.text();
    });
  })().finally(() => { saving = undefined; });
  return saving;
}
