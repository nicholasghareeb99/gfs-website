import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import {STYLES} from '../scripts/showroom/content.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const data = JSON.parse(read('showroom/data.json'));
const work = '3-year workmanship warranty';
const elite = "Elite aluminum carries Elite's limited lifetime warranty.";
const elitePair = "Elite's limited lifetime warranty plus our " + work;
const vinylPair = "Homeland's limited lifetime warranty for homeowners (30 years for commercial properties) plus our " + work;

test('home and FAQ search answers agree with the installation and material coverage on screen', () => {
  for (const path of ['index.html', 'faq/index.html']) {
    const html = read(path);
    const question = path === 'index.html' ? 'Is there a warranty?' : 'Does every job include a workmanship warranty?';
    const answer = html.split(question + '</summary>')[1].split('</p>')[0]
      .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const schema = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map(m => JSON.parse(m[1])).flatMap(s => s['@graph'] || [s]).find(s => s['@type'] === 'FAQPage');
    const result = schema.mainEntity.find(q => q.name === question).acceptedAnswer.text;
    assert.ok(result.startsWith(answer), path);
    for (const term of [work, elite, 'high-quality vinyl', 'limited lifetime warranty for homeowners', '30 years for commercial properties']) {
      assert.ok(answer.includes(term), term);
    }
  }
});

// Homeland Fence & Rail Limited Warranty, C1141 RevE (2026).
test('the detailed Homeland terms distinguish a manufacturing defect from installation labor', () => {
  for (const path of ['faq/index.html', 'fences/vinyl/index.html', 'llms.txt']) {
    const text = read(path).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    for (const term of ['peeling, flaking, blistering, rotting and corroding', 'normal use with correct installation',
      'single-family home', 'life of the original purchaser', 'ends when the original purchaser sells the property',
      'Homeland chooses whether to repair, replace or refund', 'Labor is not covered', '30 years for commercial properties']) {
      assert.ok(text.includes(term), path + ' — ' + term);
    }
  }
  assert.ok(read('fences/aluminum/index.html').includes(elite));
});

test('all comparison cards and generated Showroom build specs use the same warranty text', () => {
  const expected = family => family === 'vinyl' ? vinylPair : family === 'aluminum' ? elitePair : work;
  const cards = [...read('fences/compare/index.html').matchAll(/<article class="cmp-card" id="cmp-([^"]+)">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 5);
  for (const [, family, card] of cards) {
    assert.equal(card.match(/<dt>Warranty<\/dt><dd>([^<]+)/)[1], expected(family));
  }
  assert.equal(data.styles.length, STYLES.length);
  for (const style of data.styles) {
    assert.deepEqual(style.specs, STYLES.find(s => s.id === style.id).specs);
    assert.equal(new Map(style.specs).get('Warranty'), expected(style.family), style.id);
  }
  for (const name of ['vinyl', 'aluminum', 'chainlink', 'cedar', 'wood', 'split-rail']) {
    assert.ok(read('fences/' + name + '/index.html').includes('<dt>Installation</dt><dd>' + work + '</dd>'), name);
  }
});

test('public pages and brochure search omit the former warranty claims and supplier names', () => {
  const paths = readdirSync(new URL('../public/', import.meta.url), {recursive:true}).filter(p => p.endsWith('.html'));
  for (const path of [...paths, 'llms.txt', 'showroom/data.json']) {
    const text = read(path).replace(/&#x27;|&rsquo;|’/g, "'").replace(/\s+/g, ' ');
    assert.equal(/\b(?:rafab|andon|menards)\b|commercial.grade vinyl|transferable|Elite(?:'s)? lifetime|covers peeling and cracking|(?<!limited )\blifetime warrant|3.year written workmanship|3.yr workmanship|three.year workmanship|3.year workmanship(?! warranty)|3.year warranty/i.test(text), false, path);
  }
  const page = n => data.pages.find(p => p.n === n).text;
  assert.ok(page(52).includes(elite));
  for (const n of [84, 88]) {
    assert.ok(page(n).includes(work) && page(n).includes(elite) && page(n).includes('30 years'));
  }
});

test('offline upgrades refresh previously saved brochure revisions without fetching untouched pages', async () => {
  const origin = 'https://example.org';
  const url = path => new URL(path, origin);
  const urls = [...read('brochure/read/index.html').matchAll(/src="(\/assets\/brochure\/pages\/p\d+\.webp\?[^"]+)"/g)].map(m => m[1]);
  assert.equal(urls.length, 9);
  const pages = urls.flatMap(path => [path, path.replace('/pages/', '/hires/')]);
  const saved = [...pages.map(path => url(path).pathname), '/assets/brochure/pages/p01.webp', '/images/example.webp'];
  let refreshed, install, ready;
  const media = {keys:async () => saved.map(path => ({url:url(path).href})), addAll:async paths => { refreshed = [...paths]; }};
  vm.runInNewContext(read('showroom/sw.js'), {
    self:{addEventListener:(event, fn) => { if (event === 'install') install = fn; }, skipWaiting:async () => {}},
    caches:{open:async k => k.includes('media') ? media : {addAll:async () => {}}}, URL, location:{origin}
  });
  install({waitUntil:promise => { ready = promise; }});
  await ready;
  assert.deepEqual(refreshed, pages);
  saved.push(...pages);
  refreshed = undefined;
  install({waitUntil:promise => { ready = promise; }});
  await ready;
  assert.equal(refreshed, undefined);
});

test('reader, search, FAQ schema and permit card agree on grading and permits', () => {
  const rule = 'We ask you to pull the permit. We can pull it for you.';
  const reader = read('brochure/read/index.html');
  const page = n => data.pages.find(p => p.n === n).text;
  for (const text of [reader, page(89)]) {
    assert.ok(text.includes('We rake post-hole dirt across the yard. No-dig posts leave no dirt. Grading costs extra. We only do it if you ask.'));
    assert.ok(text.includes('No mention of who pulls the permit'));
  }
  for (const text of [reader, ...data.pages.map(p => p.text)]) {
    assert.doesNotMatch(text, /full grading|grading and cleanup billed|permits pulled|we pull (?:and handle permits|the permits?)|permit is your responsibility/i);
  }
  for (const text of [page(82), page(89), page(91), read('showroom/permits.mjs')]) assert.ok(text.includes(rule));
  assert.ok(page(88).includes('we ask you to pull it. We can pull it for you.'));
  assert.ok(page(80).includes('Permit status'));
  const faq = read('faq/index.html');
  assert.ok(faq.split('<script type="application/ld+json">').some(part => part.split('</script>')[0].includes(rule) && part.includes('FAQPage')));
  assert.ok(faq.match(/data-editable="faq.a3"[^>]*>(.*?)<\/p>/)[1].includes(rule));
  for (const path of ['index.html', 'brochure/index.html', 'brochure/read/index.html']) {
    assert.ok(read(path).includes('Grading costs extra and is available only on request. ' + rule));
  }
});
