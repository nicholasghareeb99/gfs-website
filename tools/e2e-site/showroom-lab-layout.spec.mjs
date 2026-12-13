import {test, expect} from '@playwright/test';

const screens = {
  iphone: [[390, 844], [844, 390]],
  ipad: [[820, 1180], [890, 626]],
  desktop: [[1440, 960], [466, 678]],
};

// The existing viewer-visibility suite renders all eight real scenes. Hold the
// scene requests here to test navigation and controls even on a slow connection.
for (const [index, layoutName] of ['primary', 'alternate'].entries()) {
  test(`Fence Lab keeps tools usable while 3D loads or fails (${layoutName} size)`, async ({page, baseURL}, info) => {
    const origin = new URL(baseURL).origin;
    await page.route(url => url.origin !== origin, route => route.abort());
    const pending = [];
    await page.route(/\/showroom\/[a-z]+3d\.mjs$/, route => { pending.push(route); });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const [width, height] = screens[info.project.name][index];
    await page.setViewportSize({width, height});
    const book = width === 890;
    await page.goto('/showroom/' + (book ? '#styles' : '#lab'), {waitUntil:'domcontentloaded'});
    await page.locator('#splash').evaluate(el => el.click());
    await expect(page.locator('#splash')).toBeHidden();
    if (book) await page.locator('[data-action=lab]').click();
    await page.locator('.lab-tile[data-tool=dig]').click();
    const panel = page.locator('.lab-panel');
    const tools = new Set();
    let start;
    for (let i = 0; i < 8; i++) {
      await expect(panel).toBeVisible();
      tools.add(new URL(page.url()).hash);
      const layout = await panel.evaluate(async (el, book) => {
        await document.fonts.ready;
        const lab = el.closest('.lab');
        const box = node => node.getBoundingClientRect();
        const top = box(document.querySelector('.top')), dock = box(document.querySelector('.dock'));
        const stage = box(lab.querySelector('.l3d-host')), controls = box(el);
        const end = dock.width > dock.height ? dock.top : innerHeight;
        const issues = [];
        if (stage.height < 100 || stage.top < top.bottom || controls.bottom > end || stage.bottom > end)
          issues.push('stage or controls behind a bar');
        if (stage.bottom > controls.top && stage.right > controls.left) issues.push('overlap');
        if (book && (stage.right > 433 || controls.left < 457)) issues.push('fold');
        if (el.scrollTop || el.scrollWidth > el.clientWidth) issues.push('panel scroll');
        for (const item of lab.querySelectorAll('button, input[type=range], .tog, summary')) {
          const r = box(item);
          if (r.width && (r.height < 44 || r.width < 44)) issues.push(item.outerHTML.slice(0, 70));
        }
        for (const item of lab.querySelectorAll('.lab-label, .lab-count, .lab-slider, .readouts small, .lab-math summary')) {
          if (item.offsetWidth && parseFloat(getComputedStyle(item).fontSize) < 13) issues.push(item.textContent);
        }
        return {issues, bounds:[stage.top, stage.height, controls.top, controls.width]};
      }, book);
      expect(layout.issues, page.url()).toEqual([]);
      start ||= layout.bounds;
      expect(layout.bounds).toEqual(start);
      if (i === 0) {
        const range = panel.locator('input[type=range]').first();
        await range.focus();
        await range.press('End');
        expect(await range.evaluate(input => input.value === input.max)).toBe(true);
        await panel.locator('.lab-how summary').click();
        await expect(panel.locator('.hs-list')).toBeVisible();
      }
      await panel.locator('.lab-math summary').click();
      await expect(panel.locator('.lab-math-b')).toBeVisible();
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(page.locator('.help-sheet')).toHaveCount(0);
      await page.locator('.lab-nav [data-nav="1"]').click();
    }
    expect(tools.size).toBe(8);
    await expect(page).toHaveURL(/#lab-dig$/);
    // A rejected scene must leave the fallback and navigation reachable.
    await Promise.all(pending.map(route => route.abort()));
    await expect(panel.getByRole('status').filter({hasText:"3D view isn't available"})).toBeVisible();
    await panel.locator('.lab-math summary').click();
    await expect(panel.locator('.lab-math-b')).toBeVisible();
    await page.locator('.lab-nav [data-nav="-1"]').click();
    await expect(page).toHaveURL(/#lab-wind$/);
    await page.locator('.lab-nav [data-nav=home]').click();
    await expect(page.locator('.lab-tile')).toHaveCount(8);
    expect(errors).toEqual([]);
  });
}

test('Fence Lab Grade keeps the full close-up reachable after a failed 3D import', async ({page}, info) => {
  const [width, height] = {iphone:[390, 844], ipad:[890, 626], desktop:[820, 1180]}[info.project.name];
  await page.setViewportSize({width, height});
  const book = width === 890;
  const failed = page.waitForEvent('requestfailed', request => request.url().includes('/x3d/'));
  await page.route('**/x3d/**', route => route.abort());
  await page.goto('/showroom/' + (book ? '#styles' : '#lab'));
  await page.locator('#splash').evaluate(el => el.click());
  await expect(page.locator('#splash')).toBeHidden();
  if (book) {
    await page.locator('[data-action=lab]').click();
    await expect(page.locator('body')).toHaveClass(/open-book/);
  }
  await page.locator('.lab-tile[data-tool=grade]').click();
  await failed;
  await expect(page.locator('.grade-3d')).toBeHidden();
  const zoom = page.locator('.gl-zcv');
  await expect(zoom).toBeVisible();
  // Scrolling the canvas itself can scroll an overflow-hidden stage and mask clipping.
  const stage = page.locator('.gl-stage');
  await expect.poll(() => stage.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await zoom.evaluate(canvas => {
    const panel = canvas.closest('.lab-panel');
    panel.scrollTop += canvas.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + 8;
  });
  const bounds = await zoom.evaluate(canvas => {
    const rect = canvas.getBoundingClientRect();
    const stage = canvas.closest('.gl-stage').getBoundingClientRect();
    const panel = canvas.closest('.lab-panel').getBoundingClientRect();
    return {height:rect.height, top:rect.top - Math.max(stage.top, panel.top),
      bottom:Math.min(stage.bottom, panel.bottom) - rect.bottom};
  });
  expect(bounds.height).toBeGreaterThan(0);
  expect(bounds.top).toBeGreaterThanOrEqual(0);
  expect(bounds.bottom).toBeGreaterThanOrEqual(0);
});
