import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers.mjs';
import { examples, tours, notes } from '../public/assets/js/fence-tours.mjs';
import { catalogNames } from '../public/gfs/studio-catalog.mjs';

test('each fence tour starts with the matching static preview and defers 3D', () => {
  for (const [page, [title, ...ids]] of Object.entries(tours)) {
    const html = read('public/fences/' + (page === 'fences' ? '' : page + '/') + 'index.html');
    const section = html.match(/<section class="fence-tour"[^]*?<\/section>/)?.[0];
    assert.ok(section?.includes('data-fence-tour="' + page + '"'), page);
    assert.ok(section.includes(title), page);
    assert.ok(section.includes('/assets/img/fence-tours/' + ids[0] + '.webp'), page);
    assert.ok(section.includes(examples[ids[0]][3]), page + ' initial caption');
    if (notes[page]) assert.ok(section.includes(notes[page]), page + ' installation note');
    assert.doesNotMatch(section, /<iframe/);
    assert.ok(ids.length >= 2 && ids.every(id => examples[id]), page);
  }
});

test('tour models exist in both the studio and Showroom AR', () => {
  const { models } = JSON.parse(read('public/showroom/data.json'));
  for (const [id, [name]] of Object.entries(examples)) {
    assert.ok(catalogNames.includes(name), name);
    assert.ok(models.includes(name), name);
    assert.equal(read('public/assets/img/fence-tours/' + id + '.webp').slice(0,4), 'RIFF', id);
  }
});
