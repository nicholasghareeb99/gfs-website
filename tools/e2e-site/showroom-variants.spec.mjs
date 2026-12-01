import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { press } from './actions.mjs';
import { mockSite } from './mocks.mjs';

const {models} = JSON.parse(readFileSync(new URL('../../public/showroom/data.json', import.meta.url)));
const catalogURL = 'https://firestore.googleapis.com/**/settings/public?*';
const response = spec => ({
  fields: {
    styleNames: {arrayValue: {values: models.map(stringValue => ({stringValue}))}},
    styleSpecs: {mapValue: {fields: spec}},
  },
});

async function openModel(page, context, model, styleId, onFirstModel) {
  await mockSite(context);
  // Exercise the Showroom controls and their iframe contract without requiring a GPU.
  await page.route('**/x3d/fence3d.html?*', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><title>Fixture viewer</title><script>window.__f3d={fenceGroup:{}};parent.postMessage({type:"GFS_F3D_READY"},location.origin)</script>',
  }));
  // This test covers the AR model selection, while device export is independent.
  await page.route('**/showroom/ar-export.mjs', route => route.fulfill({
    contentType: 'text/javascript',
    body: 'export const gateLeaves = () => []; export const exportFenceAR = async () => ({blob: new Blob()});',
  }));
  await page.addInitScript(({model, styleId}) => {
    localStorage.setItem('gfs-showroom-help-ar', '1');
    localStorage.setItem('gfs-showroom-ar', JSON.stringify({model, styleId}));
  }, {model, styleId});
  await page.goto('/showroom/#ar', {waitUntil: 'commit'});
  if (onFirstModel) await onFirstModel();
  await expect(page.locator('#v-ar')).toHaveClass(/on/);
  await page.locator('#splash').evaluate(element => element.click());
  await expect(page.locator('#splash')).toBeHidden();
}

const chip = (page, name) => page.locator('#arVariants').getByRole('button', {name, exact: true});
const frameSpec = page => page.locator('.ar-stage iframe[src*="#"]').evaluate(frame => {
  const hash = frame.src && new URL(frame.src).hash.slice(1);
  return hash ? JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash), c => c.charCodeAt(0)))) : null;
});

test('a height tap keeps Traditional and the exact choice is loaded in the 3D frame', async ({page, context}) => {
  const before = 'Cascade Traditional - White 4ft';
  await openModel(page, context, before, 'vinyl-cascade');
  await press(chip(page, '5 ft'));
  await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Cascade Traditional - White 5ft', h: 5});
  await expect(chip(page, '5 ft')).toHaveAttribute('aria-pressed', 'true');
  await press(chip(page, 'Tan'));
  await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Cascade Traditional - Tan 5ft', h: 5});
});

test('the current model adopts a delayed catalog profile and retains the same topper on a color tap', async ({page, context}) => {
  const model = 'Kingston-Hartford Top - White 6ft';
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route(catalogURL, async route => {
    await held;
    await route.fulfill({json: response({
      [model]: {mapValue: {fields: {cPost: {integerValue: 16052972}, secFt: {integerValue: 7}}}},
    })});
  });
  try {
    // Release the delayed catalog as soon as the fallback design is attached.
    // Waiting for splash animation and taps can exceed the real request timeout.
    await openModel(page, context, model, 'vinyl-toppers', async () => {
      const initialFrame = await frameSpec(page);
      release();
      expect(initialFrame).toMatchObject({style: model, h: 6});
      expect(initialFrame.ov[model]?.secFt).not.toBe(7);
    });
    await expect.poll(async () => (await frameSpec(page)).ov[model]?.secFt).toBe(7);
    await press(chip(page, 'Tan'));
    await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Kingston-Hartford Top - Tan 6ft', h: 6});
  } finally {
    release();
  }
});

test('the named wood spaced picket builds its preview at the chosen four-foot height', async ({page, context}) => {
  const name = "3'/4' wood spaced picket";
  await openModel(page, context, name, 'wood');
  const actual = await page.evaluate(async name => {
    const {buildPreviewSpec} = await import('/gfs/website-model.mjs');
    return buildPreviewSpec({name, height: 4}).h;
  }, name);
  expect(actual).toBe(4);
});
