import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withStudioStyle, readStudioStyle } from '../public/assets/js/studio-quote-context.mjs';

const base = 'https://ghareebfence.com/showroom/';

test('AR quote button: chooser link keeps from=ar and carries the style the quote pages read', () => {
  const href = withStudioStyle('/quote/?from=ar', base, 'Wood Privacy');
  const url = new URL(href);
  assert.equal(url.pathname, '/quote/');
  assert.equal(url.searchParams.get('from'), 'ar');
  assert.equal(readStudioStyle(url.search), 'Wood Privacy');
  // The chooser's detail-form link picks the style up from the same parameter.
  const detail = new URL(withStudioStyle('/quote/form/', href, readStudioStyle(url.search)));
  assert.equal(readStudioStyle(detail.search), 'Wood Privacy');
});

test('the old style= parameter is not what the quote pages read', () => {
  assert.equal(readStudioStyle('?from=ar&style=Wood%20Privacy'), null);
});

test('ar.mjs sends the quote button through the shared helper with the catalog style label', () => {
  const src = fs.readFileSync('public/showroom/ar.mjs', 'utf8');
  assert.match(src, /withStudioStyle\('\/quote\/\?from=ar'/);
  assert.doesNotMatch(src, /\/quote\/\?from=ar&style=/);
  assert.match(src, /const arLabel = \(\) => \(state\.styleId && D\.styleById\[state\.styleId\]\?\.name\) \|\| niceModel\(state\.model\)/);
  assert.match(src, /quoteLink\(arLabel\(\)\)/);
  // The showroom works offline, so its worker keeps the helper module.
  assert.match(fs.readFileSync('public/showroom/sw.js', 'utf8'), /'\/assets\/js\/studio-quote-context\.mjs'/);
});
