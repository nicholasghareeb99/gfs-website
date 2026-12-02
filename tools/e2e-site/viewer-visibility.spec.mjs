import {test, expect} from '@playwright/test';
import {press} from './actions.mjs';
import {mockSite} from './mocks.mjs';
import {expectVisibleCanvas} from './visible-canvas.mjs';

test.beforeEach(async ({page, context}, info) => {
  if (info.project.name === 'ipad') await page.setViewportSize({width:820, height:1180});
  await mockSite(context);
  await page.addInitScript(() => {
    for (const name of ['styles', 'ar', 'lab']) localStorage.setItem('gfs-showroom-help-' + name, '1');
  });
});

async function open(page, path) {
  await page.goto(path, {waitUntil:'domcontentloaded'});
  const consent = page.getByRole('button', {name:'Only necessary'});
  if (await consent.isVisible()) await press(consent);
  if (path.startsWith('/showroom/')) {
    await page.locator('#splash').evaluate(element => element.click());
    await expect(page.locator('#splash')).toHaveClass(/\bdone\b/);
  }
}

test('Styles opens a visible 3D model and a rendered blueprint', async ({page}) => {
  test.setTimeout(100_000);
  await open(page, '/showroom/#styles');
  const style = page.locator('#v-styles .tile[data-id="wood-dogear"]');
  await press(style.getByRole('button', {name:'Blueprint'}));
  const blueprint = page.getByRole('img', {name:/^Blueprint of /});
  await expect(blueprint).toBeVisible({timeout:50_000});
  expect(await blueprint.evaluate(img => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(0);
  await press(page.locator('.bp').getByRole('button', {name:'Close', exact:true}));
  await press(style.getByRole('button', {name:'3D', exact:true}));
  const frame = page.locator('.ar-stage iframe');
  await expect(frame).toHaveClass(/ready/, {timeout:40_000});
  await frame.evaluate(element => element.scrollIntoView({block:'center', behavior:'instant'}));
  await expectVisibleCanvas(frame, {viewer:true});
});

for (const tool of ['dig', 'build', 'frost', 'grade', 'gate', 'life', 'vinyl', 'wind']) {
  test('Fence Lab ' + tool + ' shows a visible 3D canvas', async ({page}) => {
    await open(page, '/showroom/#lab-' + tool);
    const canvas = page.locator('#v-lab .l3d-host canvas.l3d-cv').first();
    await expect(canvas).toBeAttached({timeout:40_000});
    await canvas.evaluate(element => element.scrollIntoView({block:'center', behavior:'instant'}));
    await expectVisibleCanvas(canvas);
  });
}

test('Fence Studio launches a visible design and its full-page 3D link', async ({page}) => {
  test.setTimeout(90_000);
  await open(page, '/fence-studio/');
  await press(page.locator('#studio-launch'));
  const frame = page.locator('#studio-frame iframe');
  await expect(frame).toBeVisible();
  await frame.evaluate(element => element.scrollIntoView({block:'center', behavior:'instant'}));
  await expectVisibleCanvas(frame, {viewer:true});
  const link = await page.locator('#studio-full').getAttribute('href');
  expect(link).toMatch(/^\/fence3d\.html\?/);
  await page.goto(link);
  await expect(page).toHaveURL(/\/x3d\/fence3d\.html\?/);
  await expect.poll(() => page.evaluate(() => window.__f3d?.fenceGroup?.children.length || 0)).toBeGreaterThan(0);
  await expectVisibleCanvas(page.locator('#c'));
});
