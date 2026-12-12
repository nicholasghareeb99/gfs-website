import { test, expect } from '@playwright/test';
import { mockSite } from './mocks.mjs';

test.use({ hasTouch: true, viewport: { width: 890, height: 626 } });

test.beforeEach(async ({ page, context }) => {
  await mockSite(context);
  await page.route('**/x3d/**', route => route.abort());
  await page.addInitScript(() => {
    for (const mode of ['brochure', 'styles', 'lab', 'permits'])
      localStorage.setItem('gfs-showroom-help-' + mode, '1');
  });
});

async function open(page, hash = '') {
  await page.goto('/showroom/' + hash);
  await page.locator('#splash').evaluate(el => el.click());
  await expect(page.locator('#splash')).toBeHidden();
}

for (const available of [false, true]) {
  test(`book offers yard placement only with Quick Look (supported: ${available})`, async ({ page }) => {
    await page.addInitScript(supported => {
      const native = DOMTokenList.prototype.supports;
      DOMTokenList.prototype.supports = function(token) {
        return token === 'ar' ? supported : native.call(this, token);
      };
    }, available);
    await open(page);
    await expect(page.locator('.book-photo')).toBeVisible();
    await expect(page.locator('[data-action="ar"]')).toHaveCount(available ? 1 : 0);
    if (!available) {
      const permits = await page.locator('[data-action="permits"]').boundingBox();
      const quote = await page.locator('[data-action="quote"]').boundingBox();
      expect(permits.width).toBe(quote.width);
    }
    await page.locator('[data-action="contents"]').click();
    await page.locator('[data-style="alu-pet"]').click();
    await expect(page.locator('[data-action="ar"]')).toHaveCount(0);
  });
}

test('keyboard resize and field changes keep the quote open until dismissed', async ({ page }) => {
  await open(page);
  await page.locator('[data-action="quote"]').click();
  const field = page.locator('.recap input[name=name]');
  await field.fill('Test');
  await page.setViewportSize({ width: 890, height: 390 });
  await page.locator('.recap input[name=phone]').focus();
  await page.locator('.recap input[name=phone]').blur();
  await expect(field).toHaveValue('Test');
  await expect(page.locator('body')).toHaveClass(/open-book/);
  await page.locator('.recap [data-x]').click();
  await expect(page.locator('#v-styles.on')).toBeVisible();
});

test('retrying setup binds only one page turn', async ({ page }) => {
  await open(page);
  await page.evaluate(async () => {
    const book = await import('/showroom/book.mjs');
    book.init(window.GFSShowroom, document.querySelector('#v-ar'));
  });
  await expect(page.locator('.book-photo')).toHaveCount(1);
  await page.locator('[data-action=next]').click();
  await expect(page.locator('.book-turn')).toContainText('Page 2 of');
});

test('saved Brochure, explicit links and a dock selection survive book-sized resizes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gfs-showroom-mode', 'brochure'));
  await open(page);
  await expect(page.locator('#v-brochure.on')).toBeVisible();
  await open(page, '#styles');
  await page.locator('[data-action=lab]').click();
  await page.locator('.dock [data-mode=brochure]').click();
  await page.setViewportSize({ width: 900, height: 620 });
  await expect(page.locator('#v-brochure.on')).toBeVisible();
  await page.setViewportSize({ width: 466, height: 678 });
  await page.setViewportSize({ width: 890, height: 626 });
  await expect(page.locator('#v-brochure.on')).toBeVisible();
});

test('Permits keeps its split layout while the address input has focus', async ({ page }) => {
  await open(page);
  await page.locator('[data-action=permits]').click();
  const search = page.locator('.p-search input');
  await search.click();
  await expect(search).toBeFocused();
  await page.setViewportSize({ width: 890, height: 390 });
  await expect(search).toBeFocused();
  await expect(page.locator('body')).toHaveClass(/open-book/);
  await search.blur();
  await expect(page.locator('body')).not.toHaveClass(/open-book/);
  await expect(page.locator('#v-permits.on')).toBeVisible();
});

test('book tools keep their main panels on opposite sides of the fold', async ({ page }) => {
  await open(page);
  for (const [action, left, right, close] of [
    ['quote', '.recap-styles', '.recap .lead', '.recap [data-x]'],
    ['bp', '.bp-stage', '.bp-models', '.bp [data-x]'],
    ['lab', '.lab-tile:first-child', '.lab-tile:nth-child(2)', '#backPill'],
    ['permits', '.p-search', '#pmap', '#backPill'],
  ]) {
    await page.locator(`[data-action="${action}"]`).click();
    const l = page.locator(left).first(), r = page.locator(right).first();
    await expect(l).toBeVisible();
    await expect(r).toBeVisible();
    const a = await l.boundingBox(), b = await r.boundingBox();
    expect(a.x + a.width).toBeLessThanOrEqual(445 - 12);
    expect(b.x).toBeGreaterThanOrEqual(445 + 12);
    await page.locator(close).click();
    await expect(page.locator('.book-photo')).toBeVisible();
  }
});

test('book uses only catalog photos and keeps the style usable when a photo is missing', async ({ page }) => {
  await open(page);
  const empty = page.getByText('No photo available', { exact: true });
  const image = page.locator('.book-image');
  await expect(empty).toBeVisible();
  await expect(image).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('.book-copy h1')).toHaveText('Dog-Ear Privacy');
  await expect(page.locator('.book-copy b')).toHaveText('Wood & Cedar');

  const photo = 'https://firebasestorage.googleapis.com/v0/b/test/o/stylePhotos%2Fsample';
  await page.route(photo, route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"/>'
  }));
  await page.evaluate(url => {
    const app = window.GFSShowroom;
    app.live.photos = { [app.data.styles[0].models[0]]: [url] };
    dispatchEvent(new Event('showroom:catalog'));
  }, photo);
  await expect(image).toHaveAttribute('src', photo);
  await expect(image).toBeVisible();
  await expect(empty).toBeHidden();
  await page.locator('[data-action=next]').click();
  await expect(page.locator('.book-copy h1')).toHaveText('Board-on-Board');
  await expect(empty).toBeVisible();
  await expect(image).not.toHaveAttribute('src', /.+/);
  await page.locator('[data-action=prev]').click();
  await expect(image).toBeVisible();
});

test('book follows both edges of a moving hinge and clears stale coordinates', async ({ page }) => {
  await page.addInitScript(() => {
    const viewport = new EventTarget();
    viewport.segments = [{ left: 424, right: 890 }, { left: 0, right: 400 }];
    Object.defineProperty(window, 'viewport', { configurable: true, value: viewport });
  });
  await open(page);
  await page.locator('[data-action=bp]').click();
  const stage = page.locator('.bp-stage'), models = page.locator('.bp-models');
  await expect(stage).toBeVisible();
  await expect(models).toBeVisible();
  async function check(left, right) {
    const a = await stage.boundingBox(), b = await models.boundingBox();
    expect(a.x + a.width).toBe(left - 16);
    expect(b.x).toBe(right + 16);
  }
  await check(400, 424);
  await page.evaluate(() => {
    window.viewport.segments = [{ x: 0, width: 460 }, { x: 480, width: 410 }];
    window.viewport.dispatchEvent(new Event('segmentschange'));
  });
  await check(460, 480);
  await page.evaluate(() => {
    window.viewport.segments = [];
    window.dispatchEvent(new Event('resize'));
  });
  expect(await page.locator('body').evaluate(el => [
    el.style.getPropertyValue('--fold-left'), el.style.getPropertyValue('--fold-right')
  ])).toEqual(['', '']);
  const a = await stage.boundingBox(), b = await models.boundingBox();
  expect(a.x + a.width).toBeLessThanOrEqual(445 - 12);
  expect(b.x).toBeGreaterThanOrEqual(445 + 12);
});
