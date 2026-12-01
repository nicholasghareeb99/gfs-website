import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const rules = read('_redirects').trim().split('\n').map(line => line.split(/\s+/));
const allowed = [
  'fence3d.html', 'studio/custom-parts.mjs', 'studio/hardware-kit.mjs', 'studio/in-viewer.mjs', 'studio/realism.mjs', 'studio/site-kit.mjs',
  ...'aluminum-gate-hardware ar-model ar-workspace audited-model-corrections fence-engine fence-layers fence-studio-scene interactive-map-projection job-viewer-controls job-viewer-map-position job-viewer-site model-review pool-code portal-camera-controls portal-viewer-mode ranch-model-contract real-surfaces studio-rendering viewer-workspace website-scene wood-gate-hardware wood-hinge-count'.split(' ').map(name => 'gfs/' + name + '.mjs'),
  ...'ar-workspace.css chain-link-controls.js gate-review.js icon.svg job-viewer.css viewer-model-contract.js viewer-workspace.css vendor/TextureUtils.js vendor/USDZExporter.js vendor/fflate.module.js vendor/three.module.js'.split(' ').map(name => 'gfs/' + name),
].sort();

test('only the exact viewer and Lab files proxy to the identical published app paths', () => {
  assert.deepEqual(rules.slice(0, -1), allowed.map(file => ['/x3d/' + file, 'https://gfence.netlify.app/app/' + file, '200!']));
  assert.deepEqual(rules.at(-1), ['/x3d/*', '/viewer-unavailable.html', '404!']);
  for (const file of ['index.html', 'sw.js', 'studio/app.mjs', 'settings', 'sign-in', '.netlify/functions/customer-api']) {
    const [,, status] = rules.find(([from]) => from === '/x3d/' + file || from === '/x3d/*');
    assert.equal(status, '404!');
  }
  for (const dir of ['public', 'dist']) {
    const base = new URL('../' + dir + '/', import.meta.url);
    if (!existsSync(base)) continue;
    assert.equal(existsSync(new URL('x3d', base)), false);
    const local = new Set(readdirSync(new URL('gfs', base), {recursive:true}).map(p => 'gfs/' + p.toLowerCase()));
    for (const file of allowed) assert.equal(local.has(file.toLowerCase()), false, 'local viewer copy: ' + file);
  }
});

test('a design link keeps the customer origin, full query and exact fragment; an unavailable viewer offers retry', async () => {
  const script = read('fence3d.html').match(/<script>([\s\S]*?)<\/script>/)[1];
  const query = '?embed=1&website=1&value=a%2Bb', hash = '#design+/%3D=';
  for (const status of [200, 503]) {
    const notice = {}, retry = {};
    let destination;
    const context = {
      document: {getElementById: () => notice, querySelector: () => retry},
      location: {search: query, hash, replace: url => { destination = url; }},
      fetch: async (url, options) => {
        assert.equal(url, '/x3d/fence3d.html' + query);
        assert.equal(options.redirect, 'error');
        return new Response(null, {status, headers: {'content-type': 'text/html'}});
      }, AbortController, setTimeout, clearTimeout,
    };
    await vm.runInNewContext(script, context);
    if (status === 200) assert.equal(destination, '/x3d/fence3d.html' + query + hash);
    else {
      assert.equal(destination, undefined);
      assert.equal(retry.hidden, false);
      assert.match(notice.textContent, /3D view isn't available right now/);
    }
  }
});
