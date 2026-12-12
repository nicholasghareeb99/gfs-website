import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import {viewerAlias, viewerTarget} from '../tools/e2e-site/viewer-rules.mjs';
import {expandViewerRedirects} from '../scripts/viewer-redirects.mjs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const rules = expandViewerRedirects(read('_redirects')).trim().split('\n').map(line => line.split(/\s+/));
const allowed = [
  'fence3d.html', 'studio/custom-parts.mjs',
  ...['cedar_rail', 'cedar_side', 'cedar_top', 'treated_rail', 'treated_side']
    .flatMap(name => ['.jpg', '_n.jpg'].map(suffix => 'gfs/split-rail-textures/' + name + suffix)),
  ...'aluminum-gate-hardware ar-model ar-workspace audited-model-corrections fence-engine fence-layers fence-studio-scene interactive-map-projection job-viewer-controls job-viewer-map-position job-viewer-site model-review pool-code portal-camera-controls portal-viewer-mode ranch-model-contract real-surfaces studio-rendering viewer-workspace website-scene wood-gate-hardware wood-hinge-count'.split(' ').map(name => 'gfs/' + name + '.mjs'),
  ...'ar-workspace.css chain-link-controls.js gate-review.js icon.svg job-viewer.css viewer-model-contract.js viewer-workspace.css vendor/TextureUtils.js vendor/USDZExporter.js vendor/fflate.module.js vendor/three.module.js'.split(' ').map(name => 'gfs/' + name),
].sort();

test('exact rewrites expose only reviewed imports and target a versioned customer document', () => {
  assert.deepEqual(JSON.parse(read('shared-viewer-routes.json')), {version:1,site:'website',files:allowed});
  const app = 'https://gfence.netlify.app/app/';
  const endpoint = 'fence3d-customer-v1.html';
  assert.deepEqual(rules.filter(([, , status]) => status === '200!'),
    allowed.map(file => ['/x3d/' + file, app + (file === 'fence3d.html' ? endpoint : file), '200!']));
  const aliases = rules.filter(([, , status]) => status === '302!');
  assert.equal(aliases.length, 6531);
  assert.equal(new Set(aliases.map(([from]) => from)).size, aliases.length);
  for (const [path, destination] of aliases) {
    assert.match(path, /^\/x3d(?:\/(?:index|fence3d)(?:\.html)?)?$/i);
    assert.equal(destination, '/x3d/fence3d.html');
    assert.notEqual(path, destination);
  }
  assert.deepEqual(rules.slice(-4), ['/x3d', '/x3D', '/X3d', '/X3D'].map(path =>
    [path + '/*', '/viewer-unavailable.html', '404!']));
  for (const file of allowed) {
    assert.equal(viewerTarget(rules, '/x3d/' + file), app + (file === 'fence3d.html' ? endpoint : file));
  }
  for (const file of ['gfs/app-sheets.mjs', 'studio/app.mjs', 'studio/in-viewer.mjs', 'gfs/executive-login.mjs',
    'gfs/split-rail-textures/treated_top.jpg', 'gfs/split-rail-textures/cedar_side.js',
    'gfs/new/module.mjs', 'studio/new-part.mjs', endpoint, 'sw.js', 'settings', 'sign-in', '.netlify/functions/customer-api']) {
    assert.equal(viewerTarget(rules, '/x3d/' + file), null);
  }
  for (const dir of ['public', 'dist']) {
    const base = new URL('../' + dir + '/', import.meta.url);
    if (!existsSync(base)) continue;
    assert.equal(existsSync(new URL('x3d', base)), false);
    if (dir === 'dist') assert.equal(readFileSync(new URL('_redirects', base), 'utf8'), expandViewerRedirects(read('_redirects')));
    const local = new Set(readdirSync(new URL('gfs', base), {recursive:true}).map(p => 'gfs/' + p.toLowerCase()));
    for (const file of allowed) assert.equal(local.has(file.toLowerCase()), false, 'local viewer copy: ' + file);
  }
});

test('all live legacy viewer entry URL shapes resolve to the same customer document', () => {
  const origin = 'https://public.example';
  const suffix = '?embed=1&width=36&encoded=a%2Bb#design%2B%2F%3D';
  const shapes = [
    '/x3d', '/x3d/index', '/x3d/index.html', '/x3d/fence3d', '/x3d/fence3d.html',
    '/x3d/', '/x3d/index/', '/x3d/index.html/', '/x3d/fence3d/', '/x3d/fence3d.html/',
    '/X3D/', '/x3d/INDEX.HTML', '/x3d/Fence3D.html', '/x3d//', '/x3d//fence3d.html',
    '/x%33d/', '/x3d/%69ndex.html', '/x3d/fence3d%2ehtml',
    '/X3d/iNdEx.hTmL', '/x3D/FeNcE3d.HTmL', '/X3D/fence3d',
  ];
  for (const path of shapes) {
    const link = new URL(path + suffix, origin);
    const target = viewerAlias(rules, link.pathname) ?? link.pathname;
    assert.equal(target, '/x3d/fence3d.html', path);
    assert.equal(viewerTarget(rules, target), 'https://gfence.netlify.app/app/fence3d-customer-v1.html', path);
    const redirected = new URL(target + link.search, origin);
    // With an empty fragment in Location, browsers retain the original.
    redirected.hash = link.hash;
    assert.equal(redirected.pathname + redirected.search + redirected.hash, '/x3d/fence3d.html' + suffix, path);
  }
  for (const path of ['/x3d/index.js', '/x3D/sign-in', '/X3d/studio/in-viewer.mjs', '/X3D/STUDIO/APP.MJS']) {
    assert.equal(viewerAlias(rules, path), null, path);
    assert.equal(viewerTarget(rules, path), null, path);
  }
});

test('a design link keeps the customer origin, full query and exact fragment; an unavailable viewer offers retry', async () => {
  const script = read('fence3d.html').match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash = '#design+/%3D=';
  for (const [query, forwarded, status] of [
    ['?embed=1&website=1&value=a%2Bb', '?embed=1&website=1&value=a%2Bb', 200],
    ['?embed=1&website=1&value=a%2Bb', '?embed=1&website=1&value=a%2Bb', 503],
    ['?value=a%2Bb&website=1&studio=1&space=x%20y', '?value=a%2Bb&studio=1&space=x%20y', 200],
  ]) {
    const notice = {}, retry = {};
    let destination;
    const context = {
      document: {getElementById: () => notice, querySelector: () => retry},
      location: {search: query, hash, replace: url => { destination = url; }},
      fetch: async (url, options) => {
        assert.equal(url, '/x3d/fence3d.html' + forwarded);
        assert.equal(options.redirect, 'error');
        return new Response(null, {status, headers: {'content-type': 'text/html'}});
      }, URLSearchParams, AbortController, setTimeout, clearTimeout,
    };
    await vm.runInNewContext(script, context);
    if (status === 200) assert.equal(destination, '/x3d/fence3d.html' + forwarded + hash);
    else {
      assert.equal(destination, undefined);
      assert.equal(retry.hidden, false);
      assert.match(notice.textContent, /3D view isn't available right now/);
    }
  }
});

test('Showroom uses document navigation and the worker does not reinterpret viewer HTML', async () => {
  assert.doesNotMatch(read('showroom/viewer-frame.html'), /document\.(?:write|open)|srcdoc/);
  const events = new Map(), cached = new Map();
  let offline = false;
  const origin = 'https://public.example';
  const safety = {'content-security-policy':"frame-ancestors 'self'; object-src 'none'; base-uri 'none'", 'x-frame-options':'SAMEORIGIN', 'content-type':'text/html'};
  vm.runInNewContext(read('showroom/sw.js'), {
    self:{addEventListener:(type,fn)=>events.set(type,fn)}, location:{origin}, URL, Response, setTimeout, clearTimeout,
    caches:{open:async()=>({match:key=>cached.get(key)?.clone(),put:(key,value)=>cached.set(key,value)})},
    fetch:async (url, init)=>{
      assert.equal(url.href, origin + '/x3d/fence3d.html?website=1');
      assert.equal(init.credentials, 'omit');
      if (offline) throw Error('offline');
      return new Response('customer viewer', {headers:safety});
    },
  });
  const navigate = async () => {
    let result;
    events.get('fetch')({
      request:{url:origin + '/showroom/x3d/fence3d.html?website=1',method:'GET'},
      respondWith:promise=>{result=promise;}, waitUntil:()=>{},
    });
    const res = await result;
    assert.equal(await res.text(), 'customer viewer');
    for (const [name,value] of Object.entries(safety)) assert.equal(res.headers.get(name), value);
  };
  await navigate();
  offline = true;
  await navigate();
});
