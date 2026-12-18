import test from 'node:test';
import assert from 'node:assert/strict';
import {footage, sightline, pairs, tourPath} from '../public/assets/js/mini-tools.mjs';
import {examples, tours} from '../public/assets/js/fence-tours.mjs';
import {read} from './helpers.mjs';

test('quick measure counts only selected sides including a one-side or empty plan',()=>{
  assert.equal(footage(60,40,['left','back','right']),140);
  assert.equal(footage(60,40,['front']),60);
  assert.equal(footage(60,40,[]),0);
  assert.equal(footage(250,250,['front','back','left','right']),1000);
});

test('the staggered board illustration opens a sightline as the viewing angle changes',()=>{
  assert.equal(sightline(0).opening,0);
  assert.ok(sightline(24).opening>0);
  assert.equal(Math.round(sightline(45).shift),36);
  assert.ok(sightline(60).opening>0);
});

test('all visual comparison options deep-link to the matching interactive model',()=>{
  for(const key of Object.values(pairs).flat()){
    const url=new URL(tourPath(key),'https://ghareebfence.com');
    const page=url.pathname.split('/')[2];
    assert.ok(tours[page].includes(key),key);
    assert.equal(url.searchParams.get('example'),key);
    assert.equal(url.hash,'#explore-3d');
    assert.ok(examples[key]);
    assert.ok(read('public'+url.pathname+'index.html').includes('id="explore-3d"'));
  }
});
