// BE-AUDIT M1 (Dec 20): lead intake must finish inside Netlify's ~10 s limit. Pricing gets at most
// 2.5 s, the save gets what is left, and the whole run fits in 8.5 s, so a slow price lookup or a
// slow database cannot get the function stopped before the lead is saved. Synthetic data, fake network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { resetCaches } from '../netlify/functions/ballpark-price.mjs';
import { deliverIntake, INTAKE_BUDGET_MS, PRICING_BUDGET_MS } from '../netlify/functions/submission-created.mjs';
import { declaredForms, fakeGoogle, loadLeads, priceFunctionEnv } from './helpers.mjs';
import { styles, factors, pricing } from './money-matrix-fixtures.mjs';

const env = priceFunctionEnv({ GFS_PRICING_LIMIT: 'off' });
const now = new Date('2026-12-20T16:00:00Z');
const customer = { name: 'Test Customer', phone: '4195550142', email: 'test@example.test', contactMethod: 'Text' };
const declared = new Set(declaredForms()['gfs-ballpark']);

async function serverPricedLead() {
  const { leads, sent } = loadLeads({ pathname: '/quote/ballpark/' });
  const [style, height] = styles[0];
  const parts = [{ style, height, feet: 120, singleGates: 1, doubleGates: 0 }], removal = { on: false };
  const lead = await leads.submit({ ...customer, ...parts[0], fenceStyle: style, linearFeet: 120, source: 'ballpark-quote-tool', pricingProject: JSON.stringify({ parts, removal }) });
  assert.ok(lead.ok);
  const data = Object.fromEntries(Object.entries(sent.pop().fields).filter(([key]) => declared.has(key)));
  assert.ok(data.pricing_project && !data.price_range_shown, 'a lead the server prices');
  return data;
}
const isSave = url => new URL(url).searchParams.has('documentId');
const hang = signal => new Promise((_, reject) => signal?.addEventListener('abort', () => reject(signal.reason), { once: true }));
const neverAnswers = () => new Promise(() => {});

test('slow pricing: the lead is saved without a range, well inside the time limit', async () => {
  resetCaches();
  const data = await serverPricedLead();
  const saves = [];
  const started = Date.now();
  const result = await deliverIntake(data, { env, now, async fetcher(url, options = {}) {
    if (isSave(url)) { saves.push(JSON.parse(options.body).fields); return new Response(null, { status: 200 }); }
    return neverAnswers(); // the price lookup ignores its abort signal and never answers
  } });
  const took = Date.now() - started;
  assert.equal(result.duplicate, false);
  assert.equal(saves.length, 1, 'saved once');
  assert.ok(took >= PRICING_BUDGET_MS - 50 && took < PRICING_BUDGET_MS + 1000, 'pricing was given up after its 2.5 s, took ' + took);
  assert.ok(!/Ballpark planning range/.test(saves[0].notes.stringValue), 'no range: the office prices it');
  assert.match(saves[0].meta.stringValue, /pricing_project=/, 'the drawing is kept for office pricing');
});

test('fast pricing still puts the range on the lead', async () => {
  resetCaches();
  const data = await serverPricedLead();
  const google = fakeGoogle({ pricing, factors });
  const saves = [];
  await deliverIntake(data, { env, now, async fetcher(url, options = {}) {
    if (isSave(url)) { saves.push(JSON.parse(options.body).fields); return new Response(null, { status: 200 }); }
    return google.fetcher(url, options);
  } });
  assert.match(saves[0].notes.stringValue, /^Ballpark planning range: \$[\d,]+ – \$[\d,]+/);
});

test('slow database and slow pricing: the run ends inside 8.5 s and says the lead is still in Netlify Forms', async () => {
  resetCaches();
  const data = await serverPricedLead();
  let saveTries = 0;
  const started = Date.now();
  await assert.rejects(deliverIntake(data, { env, now, async fetcher(url, options = {}) {
    if (isSave(url)) { saveTries++; return hang(options.signal); }
    return neverAnswers();
  } }), /could not sync to Firestore \(network error or timeout, no time left to retry\)\. It remains in Netlify Forms/);
  const took = Date.now() - started;
  assert.ok(took <= INTAKE_BUDGET_MS + 300, 'stopped at the budget, took ' + took);
  assert.ok(took < 10000, 'inside Netlify\'s limit');
  assert.equal(saveTries, 2, 'one retry fits, a third does not');
});

test('a save that times out but did land is not lost: the retry finds it (409) and counts it as saved', async () => {
  resetCaches();
  const data = await serverPricedLead();
  const google = fakeGoogle({ pricing, factors });
  let saveTries = 0;
  const result = await deliverIntake(data, { env, now, async fetcher(url, options = {}) {
    if (!isSave(url)) return google.fetcher(url, options);
    saveTries++;
    if (saveTries === 1) return neverAnswers(); // written, but the answer never comes back
    return new Response(null, { status: 409 });
  } });
  assert.equal(result.duplicate, true);
  assert.equal(saveTries, 2);
});
