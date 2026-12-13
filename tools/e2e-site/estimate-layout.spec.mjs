import {test, expect} from '@playwright/test';
import {mockSite} from './mocks.mjs';

test('estimate links and the touch menu are ready on the first tap', async ({page, context}) => {
  await mockSite(context);
  await page.goto('/');
  const links = page.locator('#nav-quote, #mobileDrawer a[href="/quote/ballpark/"], .mobile-cta__price');
  await expect(links).toHaveText(['Start a fence estimate →', 'Start a fence estimate →', 'Start estimate →']);
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    const consent = page.getByRole('button', {name: 'Only necessary'});
    if (await consent.isVisible()) await consent.click();
    await page.locator('#navToggle').tap();
    expect(await page.locator('#mobileDrawer').evaluate(el => el.getBoundingClientRect().left)).toBe(0);
  }
});

test('the estimate steps exist before scripts run and stay in order', async ({page, context}) => {
  await mockSite(context);
  const response = await page.goto('/quote/ballpark/');
  const markup = await response.text();
  expect(markup.indexOf('id="bp-rail"')).toBeGreaterThan(0);
  expect(markup.indexOf('id="bp-rail"')).toBeLessThan(markup.indexOf('id="bp-step-1"'));
  await expect(page.locator('#bp-rail button')).toHaveText(['1Length', '2Style', '3Gates & details', '4Your price']);
});
