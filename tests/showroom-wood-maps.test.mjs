import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

test('every showroom wood finish has a distinct full-length grain and aligned relief maps', async () => {
  const unique = new Set();
  let total = 0;
  for (const kind of ['cedar','white','pt','sawn','alta']) {
    for (const key of ['map','normalMap','roughnessMap']) {
      const file = new URL('../public/showroom/wood-v1/' + kind + '-' + key + '.png', import.meta.url);
      const bytes = await readFile(file);
      total += bytes.length;
      assert.equal(bytes.readUInt32BE(0), 0x89504e47);
      assert.equal(bytes.toString('ascii', -8 + bytes.length, bytes.length-4), 'IEND');
      const scale = key === 'map' ? .5 : .25;
      assert.equal(bytes.readUInt32BE(16), (kind === 'white' ? 1536 : 1024) * scale);
      assert.equal(bytes.readUInt32BE(20), 4096 * scale);
      unique.add(createHash('sha256').update(bytes).digest('hex'));
    }
  }
  assert.equal(unique.size, 15);
  assert.ok(total < 10 * 1024 * 1024, `Wood maps use ${total} bytes`);
});
