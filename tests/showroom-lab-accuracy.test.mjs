import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia ||= () => ({ matches: false });
const { linePostEstimate, lifeEstimate } = await import('../public/showroom/lab.mjs');

test('Lab uses the crew count per post even when the last bay is short', () => {
  for (const [length, posts] of [[40, 6], [41, 7], [150, 20], [400, 51]]) {
    const run = linePostEstimate(length);
    assert.equal(run.posts, posts);
    assert.equal(run.bags, 2 * posts);
    assert.equal(run.concLb, 120 * posts);
    assert.equal(run.hole.toFixed(2), '1.64');
  }
});

test('Lab keeps a range, an upper estimate, a planning figure and an open end distinct', () => {
  for (const [material, label] of [
    [{ range: [15, 30], wood: true }, '15–30'],
    [{ range: [0, 15], upTo: true, wood: true }, 'Up to 15'],
    [{ range: [25, 25] }, '25'],
    [{ range: [30, 30], plus: true }, '30+'],
  ]) {
    for (const flags of [[], ['seal', 'steel'], ['damp', 'sprink']]) {
      assert.equal(lifeEstimate(material, new Set(flags)).label, label);
    }
  }
});
