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

async function openModel(page, context, model, styleId, {gatePreview=false,pool=false}={}) {
  await mockSite(context);
  // Exercise the Showroom controls and their iframe contract without requiring a GPU.
  await page.route('**/x3d/fence3d.html?*', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><title>Fixture viewer</title><body><script>
      const fenceGroup={direction:${pool?"'out'":"null"}};window.__f3d={fenceGroup};
      if (${gatePreview}) window.__f3dGatePreview={
        canChangeDirection:()=>!${pool},
        hasPoolGates:()=>${pool},
        setDirection(direction){
          if (${pool}) return;
          fenceGroup.direction=direction;
          window.dispatchEvent(new CustomEvent('gfs:gate-preview',{detail:'select'}));
        },
      };
      parent.postMessage({type:"GFS_F3D_READY"},location.origin)
    </script></body>`,
  }));
  // This test covers the AR model selection, while device export is independent.
  await page.route('**/showroom/ar-export.mjs', route => route.fulfill({
    contentType: 'text/javascript',
    body: `export const gateLeaves = () => ${gatePreview?'[{}]':'[]'};
      export const setGates = () => {};
      export async function exportFenceAR(fence,{gate}) {
        return { blob:new Blob(), gates:${gatePreview?1:0}, dimensionsFt:[16,6,1],
          seconds: gate==='tap' && fence.direction ? 5 : 0 };
      }`,
  }));
  await page.addInitScript(({model, styleId}) => {
    localStorage.setItem('gfs-showroom-help-ar', '1');
    localStorage.setItem('gfs-showroom-ar', JSON.stringify({model, styleId}));
  }, {model, styleId});
  await page.goto('/showroom/#ar', {waitUntil: 'domcontentloaded'});
  await expect(page.locator('#v-ar')).toHaveClass(/on/);
  await page.locator('#splash').evaluate(element => element.click());
  await expect(page.locator('#splash')).toBeHidden();
}

test('the Showroom applies the chosen swing to the shared viewer before preparing AR', async ({page, context}) => {
  await openModel(page,context,'Standard Privacy 6ft (PT)','wood-privacy',{gatePreview:true});
  const direction=page.getByRole('combobox',{name:'Gate swing for AR'});
  await expect(direction).toBeVisible();
  await direction.selectOption('out');
  await expect.poll(()=>page.locator('.ar-stage iframe').evaluate(frame=>frame.contentWindow.__f3d.fenceGroup.direction)).toBe('out');
  await expect(page.locator('#arStatus')).toHaveText(/tap the latch or pull to open the gate/);
});

test('the Showroom hides swing reversal for a LifeGard pool gate and explains the outward swing', async ({page, context}) => {
  await openModel(page,context,'Aluminum 2-Rail LifeGard Pool 4ft','aluminum',{gatePreview:true,pool:true});
  await expect(page.getByText('Pool gates must swing out.')).toBeVisible();
  const swing=page.locator('#arDirection select');
  await expect(swing).toBeHidden();
  await expect(swing).toBeDisabled();
  await swing.evaluate(select=>{
    select.value='in';
    select.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await expect.poll(()=>page.locator('.ar-stage iframe').evaluate(frame=>frame.contentWindow.__f3d.fenceGroup.direction)).toBe('out');
});

const chip = (page, name) => page.locator('#arVariants').getByRole('button', {name, exact: true});
const frameSpec = page => page.locator('.ar-stage iframe').evaluate(frame => {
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
    await openModel(page, context, model, 'vinyl-toppers');
    await expect.poll(() => frameSpec(page)).toMatchObject({style: model, h: 6});
    const initialFrame = await frameSpec(page);
    expect(initialFrame.ov[model]?.secFt).not.toBe(7);
    release();
    await expect.poll(async () => (await frameSpec(page)).ov[model]?.secFt).toBe(7);
    await press(chip(page, 'Tan'));
    await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Kingston-Hartford Top - Tan 6ft', h: 6});
  } finally {
    release();
  }
});
