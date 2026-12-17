import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { read, ROOT } from './helpers.mjs';
import { projects } from '../public/assets/js/field-projects.mjs';
import { examples, fieldVisits, tours } from '../public/assets/js/fence-tours.mjs';

test('field notes connect every tour choice with an existing project and a valid 3D return route', () => {
  const ids = new Set(projects.map(p => p.id));
  assert.equal(ids.size,projects.length);
  for (const key of Object.keys(examples)) assert.ok(ids.has(fieldVisits[key]),key);
  for (const p of projects) {
    assert.ok(tours[p.tour].slice(1).includes(p.example), p.title);
    assert.ok(read('public/fences/'+p.tour+'/index.html').includes('id="explore-3d"'));
    assert.ok(p.alt && p.title);
    for (const size of [480,960]) {
      assert.ok(existsSync(join(ROOT,'public/assets/img/performance-v12/',p.photo+'-'+size+'.webp')), p.title);
    }
  }
  assert.ok(existsSync(join(ROOT,'public/assets/img/performance-v12/223c5d1eaf9bf9ba-960.webp')));
});

test('markers have distinct checklist keys, questions and room for a tap target on a small phone', () => {
  const keys = new Set(), questions = new Set();
  for (const p of projects) {
    for (const [i,[key,x,y,title,lesson,q]] of p.details.entries()) {
      assert.ok(!keys.has(p.id+'-'+key) && !questions.has(q));
      keys.add(p.id+'-'+key);
      questions.add(q);
      assert.ok(title && lesson && q.endsWith('?'));
      assert.ok(x >= 9 && x <= 91 && y >= 12 && y <= 88);
      for (const [,a,b] of p.details.slice(0,i)) {
        assert.ok(Math.hypot((x-a)*2.52,(y-b)*1.89) >= 32,p.title);
      }
    }
  }
});

test('home, gallery and why us enhance the existing page without replacing the gallery', () => {
  for (const path of ['','gallery/','why-us/']) {
    const html = read('public/'+path+'index.html');
    assert.ok(html.includes('hidden id="field-notes" data-field-notes'));
    assert.equal(html.split('/assets/js/field-notes.mjs').length,2);
    assert.ok(html.includes('/assets/css/field-notes.css'));
  }
  const gallery = read('public/gallery/index.html');
  assert.ok(gallery.includes('href="#browse-photos"') && gallery.includes('id="browse-photos"'));
});
