import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');

test('wood FAQ and search result agree on who handles finishing', () => {
  const html = read('fences/wood/index.html');
  const faq = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(data => data['@type'] === 'FAQPage');
  const question = html.match(/data-editable="fence\.v2\.wood\.faq\.2\.q">([^<]+)/)[1];
  const answer = html.match(/data-editable="fence\.v2\.wood\.faq\.2\.a">([^<]+)/)[1];
  assert.match(answer, /we do not stain or seal/i);
  assert.equal(faq.mainEntity.find(q => q.name === question)?.acceptedAnswer.text, answer);
  assert.equal(/Can staining be included|The scope can name the finish/i.test(html), false);
});

test('missing pages link to the site root even under a nested address', () => {
  const paths = [...read('404.html').matchAll(/(?:href|src)="([^"]+)"/g)]
    .map(m => new URL(m[1], 'https://example.org/fences/old-style/').pathname);
  for (const path of ['/faq/', '/guides/', '/why-us/', '/privacy/', '/terms/', '/assets/js/motion.js']) {
    assert.ok(paths.includes(path), path);
    assert.ok(!paths.includes('/fences/old-style' + path), path);
  }
});

test('home, fence care and winter installation avoid unsupported guarantees', () => {
  for (const path of ['index.html', 'guides/fence-care/index.html', 'guides/winter-fence-installation/index.html']) {
    const html = read(path);
    assert.equal(/the fence doesn(?:.|&rsquo;)t heave|twenty minutes (?:per|a) season|make your fence last decades|temperature stops mattering/i.test(html), false, path);
  }
});
