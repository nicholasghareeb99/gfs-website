import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Showroom gets fresh 3D online and uses its dedicated cache only on network failure', async () => {
  const origin = 'https://showroom.example', key = origin + '/x3d/fence3d.html';
  const callbacks = {}, saved = new Map(), requests = [];
  let answer = new Response('first version');
  const cache = {
    put: async (k, r) => saved.set(k, await r.text()),
    match: async k => saved.has(k) ? new Response(saved.get(k)) : undefined,
    delete: async k => saved.delete(k),
  };
  vm.runInNewContext(readFileSync(new URL('../public/showroom/sw.js', import.meta.url), 'utf8'), {
    self:{addEventListener:(name, fn) => { callbacks[name] = fn; }}, location:{origin}, URL, Response,
    caches:{open:async name => { assert.equal(name, 'gfs-showroom-x3d-v2'); return cache; }},
    fetch:async (req, options) => {
      requests.push(req.href);
      assert.equal(options.credentials, 'omit');
      assert.equal(options.cache, 'no-store');
      if (!answer) throw TypeError('offline');
      return answer.clone();
    },
  });
  function respond(query) {
    let result;
    callbacks.fetch({request:new Request(key + query), respondWith:promise => {result = promise;}});
    return result;
  }
  assert.equal(await (await respond('?modelLoad=1')).text(), 'first version');
  answer = new Response('updated bytes');
  assert.equal(await (await respond('?modelLoad=2')).text(), 'updated bytes');
  assert.equal(saved.get(key), 'updated bytes');
  answer = null;
  assert.equal(await (await respond('?modelLoad=3')).text(), 'updated bytes');
  answer = new Response('missing', {status:404});
  assert.equal((await respond('')).status, 404);
  assert.equal(saved.has(key), false);
  answer = null;
  assert.equal((await respond('')).type, 'error');
  assert.deepEqual(requests, [key+'?modelLoad=1',key+'?modelLoad=2',key+'?modelLoad=3',key,key]);
});
