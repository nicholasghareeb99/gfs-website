import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {applyResponsiveMarkup} from '../scripts/responsive-markup.mjs';

const styles = ['aluminum','cedar','chainlink','no-dig','pet-fencing','pool-fencing','replacement','split-rail','vinyl'];
const paths = ['index.html','quote/index.html','quote/form/index.html','fences/index.html','fences/compare/index.html',
  ...styles.map(name => 'fences/' + name + '/index.html')];

test('small-screen photos match the original, preserve the fallback and never preload both sizes', () => {
  for (const path of paths) {
    const source = readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
    const built = applyResponsiveMarkup(path, source);
    const photos = [...built.matchAll(/<source type="image\/avif" media="\(max-width: 520px\)" srcset="([^"]+)">(<img [^>]+>)/g)];
    assert.equal(photos.length, path === 'fences/index.html' ? 3 : path === 'fences/compare/index.html' ? 2 : 1, path);
    assert.equal((built.match(/<img /g)||[]).length, (source.match(/<img /g)||[]).length);
    for (const [,url,original] of photos) {
      assert.ok(existsSync(new URL('../public' + url, import.meta.url)), url);
      assert.ok(original.includes(url.split('/').pop().split('-')[0]), original);
      assert.match(original, / alt="/);
      assert.match(original, / srcset="[^"]+\.webp/);
    }
    if (path === 'index.html' || path === 'fences/compare/index.html') continue;
    const hints = built.match(/<link rel="preload" as="image"[^>]+>/g);
    assert.equal(hints.filter(h => h.includes('media="(max-width: 520px)"') && h.includes(photos[0][1])).length, 1, path);
    assert.ok(hints.every(h => h.includes('media=')), path);
  }
});

for (const [page,key] of [['gallery','f84fae316e3c60bb'],['quote/book','7048233f435867bf']]) {
  test(page + ' keeps its phone hero and preloads the same wide AVIF it displays', () => {
    const path = page + '/index.html';
    const source = readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
    const built = applyResponsiveMarkup(path,source);
    const hints = built.match(/<link rel="preload" as="image"(?:[^">]|"[^"]*")*>/g);
    assert.equal(hints.length,2);
    const phone = hints.find(h => h.includes('media="(max-width: 800px)"'));
    const wide = hints.find(h => h.includes('media="(width > 800px)"'));
    assert.ok(phone && wide);
    assert.ok(source.includes(phone.replace(' media="(max-width: 800px)"','')));
    const hero = built.match(/<div class="ph__bg"[^>]*><picture>(<source (?:[^">]|"[^"]*")*>)(<img [^>]*>)<\/picture>/);
    assert.ok(hero && source.includes(hero[2]));
    const file = '/assets/img/responsive/' + key + '-1600.avif';
    assert.ok(wide.includes('href="' + file + '"'));
    assert.ok(existsSync(new URL('../public' + file, import.meta.url)));
    for (const tag of [hero[1],wide]) {
      assert.ok(tag.includes('type="image/avif"'));
      assert.ok(tag.includes('media="(width > 800px)"'));
      assert.ok(tag.includes('srcset="' + file + ' 1600w"'));
      assert.ok(tag.includes('sizes="100vw"'));
    }
  });
}
