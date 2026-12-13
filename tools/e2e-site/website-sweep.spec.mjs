import {test, expect} from '@playwright/test';

test.use({hasTouch: true});

test.beforeEach(async ({page, baseURL}) => {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('gfs-showroom-help-styles', '1');
    localStorage.setItem('gfs-showroom-offline-auto', String(Date.now()));
  });
});

async function open(page, path, width, height) {
  await page.setViewportSize({width, height});
  await page.goto(path, {waitUntil: 'domcontentloaded'});
  const consent = page.getByRole('button', {name: 'Only necessary'});
  if (await consent.isVisible()) await consent.click();
  await page.evaluate(() => document.fonts.ready);
}

test('Fence Guides works from a missing nested page', async ({page}) => {
  const html = await (await page.request.get('/404.html')).body();
  await page.route('**/fences/old-style/', route => route.fulfill({status: 404, contentType: 'text/html', body: html}));
  await open(page, '/fences/old-style/', 390, 844);
  await page.getByText('Fence Guides', {exact: true}).last().tap();
  await expect(page).toHaveURL(/\/guides\/$/);
  await expect(page.locator('h1').first()).toContainText(/Fence guides/i);
});

test('first-screen actions and headings clear the Duo hinge in both orientations', async ({page}) => {
  for (const [path, axis, selector] of [
    ['/fences/chainlink/', 'y', '.sell-hero .sell-actions a'],
    ['/fences/split-rail/', 'y', '.sell-hero .sell-actions a'],
    ['/fence-studio/', 'y', '.studio-catalog-details summary'],
    ['/fences/cedar/', 'x', '.sell-hero h1, .sell-hero .sell-actions a, .sell-hero .ad-entry-note a'],
  ]) {
    const tall = axis === 'y';
    await open(page, path, tall ? 626 : 890, tall ? 890 : 626);
    const controls = await page.locator(selector).all();
    expect(controls.length).toBe(path === '/fence-studio/' ? 1 : tall ? 2 : 4);
    for (const control of controls) {
      await expect(control).toBeInViewport({ratio: 0.99});
      const box = await control.boundingBox();
      const end = box[axis] + (tall ? box.height : box.width);
      expect(end <= 437 || box[axis] >= 453, path + ' ' + await control.innerText()).toBe(true);
    }
  }
});

test('phone bar leaves the project links tappable and returns below the hero', async ({page}) => {
  for (const [path, width, height, text] of [
    ['/fences/pet-fencing/', 390, 844, 'Explore our work'],
    ['/fences/cedar/', 466, 678, 'See our project photos'],
  ]) {
    await open(page, path, width, height);
    const link = page.locator('.sell-hero a').filter({hasText: text});
    const bar = page.locator('.mobile-cta');
    await expect(bar).toBeHidden();
    await expect(link).toBeInViewport({ratio: 0.99});
    await expect.poll(() => link.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    })).toBe(true);
    await page.evaluate(() => scrollTo({top: document.body.scrollHeight, behavior: 'instant'}));
    await expect(bar).toBeVisible();
  }
});

async function kingston(page, width, height) {
  await open(page, '/showroom/#styles', width, height);
  await page.locator('#splash').evaluate(el => el.click());
  await page.locator('.mat[data-f=vinyl]').tap();
  const tile = page.locator('.tile[data-id="vinyl-kingston"]');
  await expect(tile).toBeInViewport();
  const heights = tile.locator('.specrow div:nth-child(2) b');
  await expect(heights).toHaveText('4 · 5 · 6 ft');
  expect(await heights.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
  return tile;
}

for (const [name, selector, destination] of [
  ['title', 'h2', '.detail.on'],
  ['3D', '[data-act="3d"]', '.dock [data-mode="ar"][aria-current="page"]'],
  ['Blueprint', '[data-act="bp"]', '.bp'],
]) {
  test('folded phone can tap Kingston ' + name + ' at the snapped position', async ({page}) => {
    const tile = await kingston(page, 466, 678);
    // A locator tap waits for an unobstructed hit and does not force through the rail.
    await tile.locator(selector).tap();
    await expect(page.locator(destination)).toBeVisible();
  });
}

test('Back stays above the yard button as the style details scroll', async ({page}) => {
  const tile = await kingston(page, 390, 844);
  await tile.locator('h2').tap();
  const back = page.getByRole('button', {name: 'Back to styles'});
  const yard = page.locator('.detail [data-act=ar]');
  await page.locator('.detail dt').filter({hasText: /^Brand$/}).evaluate(el =>
    el.nextElementSibling.scrollIntoView({block: 'center', behavior: 'instant'}));
  await expect(yard).toBeInViewport();
  const header = await back.boundingBox();
  expect((await yard.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height);
  await yard.tap({position: {x: 20, y: 16}, trial: true});
  await back.tap();
  await expect(page.locator('.detail')).toHaveCount(0);
});
