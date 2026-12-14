import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {finishSwatch, heightOptions, modelVariants, withSelectedHeight} from '../public/showroom/model-variants.mjs';

const catalog = JSON.parse(readFileSync(new URL('../public/showroom/data.json', import.meta.url)));
const names = catalog.models;
const lookup = (variants, key, value) => variants.find(row => row[key] === value)?.name;

test('Showroom height picks keep the exact design and finish across curated card boundaries', () => {
  const model = 'Cascade Traditional - White 4ft';
  const variants = modelVariants(names, model, 4);
  assert.equal(lookup(variants.heights, 'height', 5), 'Cascade Traditional - White 5ft');
  assert.equal(lookup(variants.colors, 'color', 'tan'), 'Cascade Traditional - Tan 4ft');
  assert.ok(variants.heights.every(row => row.name.startsWith('Cascade Traditional')));
});

test('Topper color switches require the same topper and height', () => {
  const model = 'Kingston-Hartford Top - White 6ft';
  const variants = modelVariants(names, model, 6);
  assert.equal(lookup(variants.colors, 'color', 'tan'), 'Kingston-Hartford Top - Tan 6ft');
  assert.equal(modelVariants([model, 'Kingston-Lattice Top - Tan 6ft'], model, 6).colors.length, 1);
});

test('Rockport tall Midrail and its two-tone privacy variant have distinct choices', () => {
  const model = 'Rockport - Tan 6ft';
  const ordinary = modelVariants(names, model, 6);
  assert.equal(lookup(ordinary.heights, 'height', 8), undefined);
  assert.equal(lookup(ordinary.colors, 'color', 'white/tan'), 'Rockport- white post/rail tan picket');
  const midrail = modelVariants(names, 'Rockport-Midrail - Tan 7ft', 7);
  assert.equal(lookup(midrail.heights, 'height', 8), 'Rockport-Midrail - Tan 8ft');
  assert.equal(lookup(midrail.colors, 'color', 'white'), 'Rockport-Midrail - White 7ft');
});

test('The named 3 and 4 foot wood picket can load at both supported heights', () => {
  const name = "3'/4' wood spaced picket";
  assert.deepEqual(heightOptions(name, {editH: 3}), [3, 4]);
  const {heights} = modelVariants(names, name, 3);
  assert.deepEqual(heights.map(({name, height}) => [name, height]), [[name, 3], [name, 4]]);
  assert.deepEqual(heightOptions('Pressure Treated Lattice Top shadowbox', {editH: 4}), [6]);
});

test('The Showroom chips use the stock values before 3D lighting', () => {
  assert.equal(finishSwatch('White/Tan'), 'linear-gradient(90deg,#f4f2ed 50%,#e4d6b8 50%)');
  assert.equal(finishSwatch('Aspen Latte'), '#d2cccd');
  assert.equal(finishSwatch('Chai Gray'), '#8e8898');
  assert.equal(finishSwatch('Dark Gray'), '#a49594');
  assert.equal(finishSwatch('Mocha Walnut'), '#836352');
});

test('AR encodes the selected dual-height picket on every line and labels legacy two-rail stock', () => {
  const spec = {style:"3'/4' wood spaced picket", h:4, lines:[{ft:24},{ft:16}]};
  assert.deepEqual(withSelectedHeight(spec).lines, [{ft:24,h:4},{ft:16,h:4}]);
  assert.equal(spec.lines[0].h, undefined);
  assert.deepEqual(heightOptions('split rail'), [3]);
  assert.deepEqual(heightOptions("4' P/T Split Rail"), [4]);
});
