import test from 'node:test';
import assert from 'node:assert/strict';
import { bookLayout } from '../public/showroom/book-layout.mjs';

test('open landscape uses two horizontal segments even with a fine pointer', () => {
  assert.equal(bookLayout(890, 626, true, false), true);
  assert.equal(bookLayout(761, 499, true, false), true);
  assert.equal(bookLayout(1100, 699, true, false), true);
  for (const [w, h] of [[760, 500], [1101, 500], [890, 700], [466, 678], [820, 1180]]) {
    assert.equal(bookLayout(w, h, true, true), false);
  }
});

test('unsegmented touch fallback excludes short phones, tablets and fine pointers', () => {
  for (const [w, h] of [[761, 500], [890, 626], [1100, 699]]) {
    assert.equal(bookLayout(w, h, false, true), true);
    assert.equal(bookLayout(w, h, false, false), false);
  }
  for (const [w, h] of [[844, 390], [932, 430], [890, 499], [890, 700], [390, 844], [820, 1180], [466, 678]]) {
    assert.equal(bookLayout(w, h, false, true), false);
  }
});
