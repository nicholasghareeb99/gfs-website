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
    // Offline downloads have their own suite. Keep the weekly brochure refresh out of render checks.
    localStorage.setItem('gfs-showroom-offline-auto', String(Date.now()));
    // Use Lab's existing base-resolution fallback on the headless desktop renderer.
    if (desktop) sessionStorage.setItem('gfs-lab-fine', 'off');
  }, info.project.name === 'desktop');
});

async function open(page, path) {
  await page.goto(path, {waitUntil:'domcontentloaded'});
  const consent = page.getByRole('button', {name:'Only necessary'});
  if (await consent.isVisible()) await press(consent);
}

async function openShowroom(page) {
  // Let the shell finish booting before starting a renderer with the customer's controls.
  await open(page, '/showroom/#lab');
  await expect(page.locator('.dock button[data-mode="lab"]')).toHaveAttribute('aria-current', 'page', {timeout:40_000});
  await expect(page.locator('#v-lab .lab-tile').first()).toBeVisible();
  await expect(page.locator('#splash')).toBeHidden({timeout:40_000});
}

test('Styles opens a visible 3D model and a rendered blueprint', async ({page}, info) => {
  test.setTimeout(140_000);
  await openShowroom(page);
  const styles = page.locator('.dock button[data-mode="styles"]');
  await press(styles);
  await expect(styles).toHaveAttribute('aria-current', 'page');
  const style = page.locator('#v-styles .tile[data-id="wood-dogear"]');
  await press(style.getByRole('button', {name:'Blueprint'}));
  const blueprint = page.getByRole('img', {name:/^Blueprint of /});
  await expect(blueprint).toBeVisible({timeout:50_000});
  expect(await blueprint.evaluate(img => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(0);
  const blueprintSheet = page.locator('.bp');
  await expect(blueprintSheet.getByRole('button', {name:'Share', exact:true})).toBeEnabled({timeout:40_000});
  await press(blueprintSheet.getByRole('button', {name:'Close', exact:true}));
  await expect(blueprintSheet).toHaveCount(0);
  const openModel = style.getByRole('button', {name:'3D', exact:true});
  if (info.project.name === 'desktop') await openModel.press('Enter');
  else await press(openModel);
  await expect(page.locator('.dock button[data-mode="ar"]')).toHaveAttribute('aria-current', 'page', {timeout:40_000});
  const frame = page.locator('.ar-stage iframe');
  await expect(frame).toHaveClass(/ready/, {timeout:40_000});
  await frame.evaluate(element => element.scrollIntoView({block:'center', behavior:'instant'}));
  await expectVisibleCanvas(frame, {viewer:true});
});

test('a direct Lab link waits for the Brochure tab before fetching the book and photo viewer', async ({page}) => {
  const fetched = new Set();
  page.on('request', request => {
    const file = new URL(request.url()).pathname.split('/').pop();
    if (file === 'brochure.mjs' || file === 'photos.mjs') fetched.add(file);
  });
  await openShowroom(page);
  expect(fetched.size).toBe(0);
  const tab = page.locator('.dock button[data-mode="brochure"]');
  await press(tab);
  await expect(tab).toHaveAttribute('aria-current', 'page');
  await expect.poll(() => fetched.size).toBe(2);
});

// Check the painted text, including wrapped pins. The pin anchor itself
// has no width, and the other view's pins remain in the DOM in solo mode.
async function vinylHeaderClear(body, sides) {
  await expect.poll(() => body.evaluate(root => {
    const visible = el => el.offsetWidth && getComputedStyle(el).opacity !== '0';
    const controls = [...root.querySelectorAll('.l3d-tag, .l3d-solo')].filter(visible);
    const bends = [...root.querySelectorAll('.l3d-pin > span')].filter(el =>
      /^Bends /.test(el.textContent) && visible(el) && getComputedStyle(el.parentElement).opacity === '1');
    const rowBottom = Math.max(...controls.map(el => el.getBoundingClientRect().bottom));
    return {
      count: bends.length,
      tags: controls.filter(el => el.matches('.l3d-tag')).length,
      clear: bends.every(el => el.getBoundingClientRect().top >= rowBottom + 3),
    };
  })).toEqual({count:sides, tags:sides, clear:true});
}

const supplier = /\b(?:Paslode|Homeland|Sakrete|Quikrete|Rafab|Kingston|Andon|Elite|Barrette|PostMaster|Master Halco|King Plus)\b/i;
async function checkLabWords(body) {
  const words = await body.evaluate(root => {
    // Include closed explanations, dynamically built parts lists, pins and accessible names.
    const lab = root.closest('.lab');
    const text = [...lab.querySelectorAll('*:not(style,script)')].flatMap(el =>
      [el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('alt'),
        ...[...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.data)]);
    return text.filter(Boolean).join(' ');
  });
  expect(words).not.toMatch(supplier);
}

for (const tool of ['dig', 'build', 'frost', 'grade', 'gate', 'life', 'vinyl', 'wind']) {
  test('Fence Lab ' + tool + ' shows a visible 3D canvas', async ({page}) => {
    test.setTimeout(150_000);
    await openShowroom(page);
    await press(page.locator(`#v-lab .lab-tile[data-tool="${tool}"]`));
    await expect(page).toHaveURL(new RegExp('#lab-' + tool + '$'));
    const canvas = page.locator('#v-lab .l3d-host canvas.l3d-cv').first();
    await expect(canvas).toBeAttached({timeout:65_000});
    await canvas.evaluate(element => element.scrollIntoView({block:'center', behavior:'instant'}));
    await expectVisibleCanvas(canvas, {timeout:45_000});
    const body = page.locator('#v-lab .lab-body');
    expect(await body.evaluate((el, tool) => el['__' + tool].check(), tool)).toEqual([]);
    if (tool === 'grade') {
      const label = body.locator('.l3d-view').last().locator('.l3d-tag');
      await expect(label).toBeVisible();
      await expect(label).toContainText(await body.locator('#glGap').innerText());
      await press(body.locator('[data-pre="dip"]'));
      await expect(label).toContainText(await body.locator('#glGap').innerText());
    }
    const comparison = page.locator('#v-lab .l3d-view').first();
    await checkLabWords(body);
    if (tool === 'vinyl') {
      await expect(comparison.locator('.l3d-tag')).toHaveText('Vinyl example');
      const speed = body.locator('input[name=V]');
      await expect(speed).toHaveValue('58');
      await vinylHeaderClear(body, 2);
      if (page.viewportSize().width === 390) {
        const buttons = body.locator('.l3d-solo');
        await expect(buttons.first()).toBeVisible();
        await expect(buttons.last()).toBeVisible();
        for (const i of [0, 1]) {
          await press(buttons.nth(i));
          await vinylHeaderClear(body, 1);
          await press(buttons.nth(i));
          await vinylHeaderClear(body, 2);
        }
      }
    }
    if (tool === 'build') {
      await expect(body.locator('#vsG [data-k=rails] small')).toHaveText(
        'We fasten the rails with 3 in galvanized ring-shank nails.');
      await expect(comparison.locator('.l3d-tag')).toHaveText('Prefab example');
      await expect(page.locator('.build-3d .l3d-pin').filter({hasText:'½ in pickets'})).toContainText('Example');
      await page.locator('.vs-years input').press('End');
      await expect(page.locator('[data-out=yr]')).toHaveText('100%');
      await expect(comparison.locator('.l3d-status')).toHaveText('In this example the posts rotted through at the soil line.');
      const tags = page.locator('#v-lab .l3d-view .l3d-tag');
      await expect(tags).toHaveText(['Prefab example', 'GFS wood']);
      await press(page.locator('#v-lab [data-name=mat] [data-v=vinyl]'));
      await expect(tags).toHaveText(['Vinyl example', 'GFS vinyl']);
      await checkLabWords(body);
      await press(page.locator('#v-lab [data-name=mat] [data-v=wood]'));
      await expect(tags).toHaveText(['Prefab example', 'GFS wood']);
    }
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

const savedDesign = {
  style:'Wellington - White 6ft', h:6,
  lines:[{x1:-4, z1:0, x2:4, z2:0, ft:8}], gates:[],
};
const designHash = '#' + Buffer.from(JSON.stringify(savedDesign)).toString('base64');

async function expectSavedDesign(page) {
  await expect.poll(() => page.evaluate(() => {
    const viewer = window.__f3d;
    if (viewer?.fenceGroup?.children.length) return [viewer.spec.style, viewer.spec.lines[0]?.ft];
  }), {timeout:40_000}).toEqual([savedDesign.style, savedDesign.lines[0].ft]);
  await expect(page.locator('#load')).toBeHidden();
}

test('old full-page Fence Studio links still draw the saved design', async ({page}) => {
  test.setTimeout(150_000);
  const legacy = [
    ['/fence3d.html', '?website=1&studio=1', '?studio=1'],
    ['/fence3d.html', '?keep=a%2Bb&studio=1&website=1&space=x%20y', '?keep=a%2Bb&studio=1&space=x%20y'],
  ];
  for (const [path, search, expected] of legacy) {
    await test.step(path + search, async () => {
      await page.goto(path + search + designHash);
      await expect(page).toHaveURL(/\/x3d\/fence3d\.html\?/);
      await expectSavedDesign(page);
      await expectVisibleCanvas(page.locator('#c'));
      const current = new URL(page.url());
      expect([current.pathname, current.search, current.hash]).toEqual(['/x3d/fence3d.html', expected, designHash]);
    });
  }
});

test('a direct Studio bookmark shows its saved design with a visible canvas', async ({page, baseURL}) => {
  test.setTimeout(90_000);
  const bookmark = new URL('/x3d/fence3d.html?website=1&studio=1' + designHash, baseURL);
  await page.goto(bookmark.href);
  await expectSavedDesign(page);
  // The legacy presentation can load after the model. Check the final customer layout.
  await expect(page.locator('html')).toHaveClass(/\bwebsite-model\b/);
  await expect(page).toHaveURL(bookmark.href);
  const canvas = page.locator('.job-viewer-stage #c');
  await expectVisibleCanvas(canvas);
  const clippedHeight = await canvas.evaluate(element => {
    const stage = element.closest('.job-viewer-stage');
    return element.getBoundingClientRect().height - stage.getBoundingClientRect().height;
  });
  expect(clippedHeight, 'the canvas height fits the Studio stage').toBeLessThanOrEqual(1);
});
