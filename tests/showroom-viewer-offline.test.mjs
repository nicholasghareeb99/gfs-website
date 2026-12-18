import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Showroom gets fresh 3D online and uses its dedicated cache only on network failure', async () => {
  const origin = 'https://showroom.example', key = origin + '/x3d/fence3d.html';
  const callbacks = {}, saved = new Map(), requests = [];
  let resolveReply, expire;
  let stalled = false;
  let answer = new Response('first version');
  const cache = {
    put: async (k, r) => saved.set(k, await r.text()),
    match: async k => saved.has(k) ? new Response(saved.get(k)) : undefined,
    delete: async k => saved.delete(k),
  };
  vm.runInNewContext(readFileSync(new URL('../public/showroom/sw.js', import.meta.url), 'utf8'), {
    self:{addEventListener:(name, fn) => { callbacks[name] = fn; }}, location:{origin}, URL, Response,
    setTimeout:(fn, ms) => { assert.equal(ms, 3500); expire = fn; return 1; },
    clearTimeout:() => {},
    caches:{open:async name => { assert.equal(name, 'gfs-showroom-x3d-v2'); return cache; }},
    fetch:async (req, options) => {
      requests.push(req.href);
      assert.equal(options.credentials, 'omit');
      assert.equal(options.cache, 'no-store');
      if (stalled) return new Promise(resolve => { resolveReply = resolve; });
      if (!answer) throw TypeError('offline');
      return answer.clone();
    },
  });
  for (const path of ['/showroom/stock/fence.usdz', '/showroom/wood-v1/cedar-map.png?v=4']) {
    callbacks.fetch({request:new Request(origin + path), respondWith:() => assert.fail('Optional asset intercepted')});
  }
  let pending;
  function respond(query) {
    let result;
    callbacks.fetch({request:new Request(key + query), waitUntil:promise => { pending = promise; }, respondWith:promise => {result = promise;}});
    return result;
  }
  assert.equal(await (await respond('?modelLoad=1')).text(), 'first version');
  answer = new Response('updated bytes');
  assert.equal(await (await respond('?modelLoad=2')).text(), 'updated bytes');
  assert.equal(saved.get(key), 'updated bytes');
  answer = null;
  assert.equal(await (await respond('?modelLoad=3')).text(), 'updated bytes');
  for (const status of [500, 502, 504, 599]) {
    answer = new Response('gateway', {status});
    assert.equal(await (await respond('?gateway=' + status)).text(), 'updated bytes');
    assert.equal(saved.get(key), 'updated bytes');
  }
  stalled = true;
  const slow = respond('?slow=1');
  expire();
  assert.equal(await (await slow).text(), 'updated bytes');
  const lateWrite = pending;
  resolveReply(new Response('retired', {status:410}));
  await lateWrite;
  assert.equal(saved.has(key), false);
  stalled = false;
  answer = new Response('offline copy');
  await respond('');
  assert.equal(saved.get(key), 'offline copy');
  stalled = true;
  const retired = respond('?older-refresh=1');
  expire();
  assert.equal(await (await retired).text(), 'offline copy');
  const olderWrite = pending;
  const olderReply = resolveReply;
  stalled = false;
  answer = new Response('retired', {status:410});
  assert.equal((await respond('?newer-removal=1')).status, 410);
  assert.equal(saved.has(key), false);
  olderReply(new Response('retired bytes from an older request'));
  await olderWrite;
  assert.equal(saved.has(key), false, 'an older response must not resurrect a removed viewer');
  answer = null;
  assert.equal((await respond('?offline-after-removal=1')).type, 'error');
  answer = new Response('missing', {status:404});
  assert.equal((await respond('')).status, 404);
  assert.equal(saved.has(key), false);
  answer = null;
  assert.equal((await respond('')).type, 'error');
  assert.deepEqual(requests.slice(0, 3), [key+'?modelLoad=1',key+'?modelLoad=2',key+'?modelLoad=3']);
  assert.ok(requests.includes(key+'?slow=1'));
});
