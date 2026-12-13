import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia ||= () => ({ matches: false });
const { concreteMix, linePostEstimate, lifeEstimate } = await import('../public/showroom/lab.mjs');

test('Regular 60 lb Sakrete yields 0.45 cu ft per bag, with different counts at gates', () => {
  assert.deepEqual(concreteMix(1), { bags: 2, concLb: 120, mixFt3: .9 });
  assert.deepEqual(concreteMix(0, 1), { bags: 3, concLb: 180, mixFt3: 1.35 });
  assert.deepEqual(concreteMix(2, 2), { bags: 10, concLb: 600, mixFt3: 4.5 });
  assert.equal(linePostEstimate(150).mixFt3, 18);
});

test('Vinyl walls uses the Kingston drawing for the sleeved post and a thinner comparison', async () => {
  const { BOX_IN, POSTS } = await import('../public/showroom/vinyl-plan.mjs');
  assert.equal(BOX_IN, 5);
  assert.equal(POSTS.gfs.wall, .150);
  assert.equal(POSTS.big.wall, .135);
});

test('Lab uses the crew count per post even when the last bay is short', () => {
  for (const [length, posts] of [[40, 6], [41, 7], [150, 20], [400, 51]]) {
    const run = linePostEstimate(length);
    assert.equal(run.posts, posts);
    assert.equal(run.concFt3, .9);
    assert.equal(run.mixFt3, .45 * 2 * posts);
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
