import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {packageKey, stockModel, layoutLabel} from '../public/showroom/ar-stock.mjs';

test('AR labels use the nominal fence and actual layout, not post height or rounded mesh depth', () => {
  assert.equal(layoutLabel({h:6, lines:[{ft:40}]}), '40 ft run · 6 ft tall');
  assert.equal(layoutLabel({h:4, lines:[{ft:22}]}), '22 ft run · 4 ft tall');
  assert.equal(layoutLabel({h:4, lines:[{ft:24,x1:-12,x2:12,z1:0,z2:0},{ft:16,x1:12,x2:12,z1:0,z2:-16}]}),
    '24 × 16 ft corner · 4 ft tall');
});

test('AR stock requires the exact model, gate, and engine revision, with integrity checking', async t => {
  const revision = 'test-1', encodedSpec = 'synthetic', gate = 'tap';
  const key = await packageKey(revision, encodedSpec, gate);
  const bytes = new Uint8Array(128).fill(120);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const opts = {revision, encodedSpec, gate, signal:new AbortController().signal};
  const manifest = {[key]: {bytes:128, sha256, gates:1, seconds:5}};
  let served = bytes;
  const paths = [];
  t.mock.method(globalThis, 'fetch', async url => {
    paths.push(url.pathname.split('/').pop());
    return url.pathname.endsWith('.json') ? Response.json(manifest) : new Response(served);
  });
  const res = await stockModel(opts);
  assert.equal(res.blob.type,'model/vnd.usdz+zip');
  assert.equal(res.gates,1);
  assert.deepEqual(new Uint8Array(await res.blob.arrayBuffer()), bytes);
  assert.equal(await stockModel({...opts, encodedSpec:'changed finish'}),undefined);
  assert.equal(await stockModel({...opts, gate:'swing'}),undefined);
  assert.equal(await stockModel({...opts, gate:'closed'}),undefined);
  assert.equal(await stockModel({...opts, revision:'test-2'}),undefined);
  assert.deepEqual(paths,['test-1.json', key+'.usdz','test-2.json']);
  served = new Uint8Array(128);
  assert.equal(await stockModel(opts), undefined, 'a different file of the same size is unsafe');
  served = '<html>Sign in</html>';
  assert.equal(await stockModel(opts), undefined);
});

test('a superseded model cancels the download, and an offline request permits local export', async t => {
  const controller = new AbortController();
  const opts = {revision:'cancel', encodedSpec:'synthetic', gate:'tap', signal:controller.signal};
  const download = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', async (_url, {signal}) => {
    download.resolve();
    return new Promise((_,reject) => signal.addEventListener('abort',()=>reject(new Error('abort'))));
  });
  const pending = stockModel(opts);
  await download.promise;
  controller.abort();
  assert.equal(await pending,undefined);
  assert.equal(await stockModel(opts),undefined);
  fetch.mock.mockImplementation(async () => {throw Error('offline');});
  assert.equal(await stockModel({...opts, signal:new AbortController().signal}),undefined);
});
