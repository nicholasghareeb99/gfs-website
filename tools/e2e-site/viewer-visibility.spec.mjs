import {test, expect} from '@playwright/test';
import {press} from './actions.mjs';
import {expectVisibleCanvas} from './visible-canvas.mjs';

test.beforeEach(async ({page, baseURL}, info) => {
  if (info.project.name === 'ipad') await page.setViewportSize({width:820, height:1180});
  page.setDefaultTimeout(30_000);
  // Exercise the shipped catalogue without a background catalogue update changing the model.
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.addInitScript(desktop => {
    for (const name of ['styles', 'ar', 'lab']) localStorage.setItem('gfs-showroom-help-' + name, '1');
    // Use Lab's existing base-resolution fallback on the headless desktop renderer.
    if (desktop) sessionStorage.setItem('gfs-lab-fine', 'off');
  }, info.project.name === 'desktop');
});

async function open(page, path) {
  await page.goto(path, {waitUntil:'domcontentloaded'});
  const consent = page.getByRole('button', {name:'Only necessary'});
  if (await consent.isVisible()) await press(consent);
  if (path.startsWith('/showroom/')) {
    await expect(page.locator('#splash')).toBeHidden({timeout:30_000});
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
    test.setTimeout(110_000);
    await open(page, '/showroom/#lab-' + tool);
    const canvas = page.locator('#v-lab .l3d-host canvas.l3d-cv').first();
    await expect(canvas).toBeAttached({timeout:65_000});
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
  await expect.poll(() => page.evaluate(() => window.__f3d?.fenceGroup?.children.length || 0), {timeout:40_000}).toBeGreaterThan(0);
  await expectVisibleCanvas(page.locator('#c'));
});

test('old full-page Fence Studio links still draw the saved design', async ({page}) => {
  test.setTimeout(150_000);
  const spec = {
    style:'Wellington - White 6ft', h:6,
    lines:[{x1:-4, z1:0, x2:4, z2:0, ft:8}], gates:[],
  };
  const design = '#' + Buffer.from(JSON.stringify(spec)).toString('base64');
  const legacy = [
    ['/fence3d.html', '?website=1&studio=1', '?studio=1'],
    ['/fence3d.html', '?keep=a%2Bb&studio=1&website=1&space=x%20y', '?keep=a%2Bb&studio=1&space=x%20y'],
  ];
  for (const [path, search, expected] of legacy) {
    await test.step(path + search, async () => {
      await page.goto(path + search + design);
      await expect(page).toHaveURL(/\/x3d\/fence3d\.html\?/);
      await expect.poll(() => page.evaluate(() => {
        const viewer = window.__f3d;
        if (viewer?.fenceGroup?.children.length) return [viewer.spec.style, viewer.spec.lines[0]?.ft];
      }), {timeout:30_000}).toEqual([spec.style, spec.lines[0].ft]);
      await expectVisibleCanvas(page.locator('#c'));
      const current = new URL(page.url());
      expect([current.pathname, current.search, current.hash]).toEqual(['/x3d/fence3d.html', expected, design]);
    });
  }
});
