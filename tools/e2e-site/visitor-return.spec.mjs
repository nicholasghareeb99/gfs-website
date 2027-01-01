import {test, expect} from '@playwright/test';
import {join} from 'node:path';
import {mockSite} from './mocks.mjs';
import {press} from './actions.mjs';

async function picture(page, name) {
  if (process.env.GFS_FINAL_SHOTS) await page.screenshot({
    path: join(process.env.GFS_FINAL_SHOTS, name + '-' + test.info().project.name + '.png'), scale: 'css',
  });
}

test('Back returns to the filtered photo', async ({page, context}) => {
  await mockSite(context);
  await page.goto('/gallery/');
  const chain = page.locator('[data-gfilter="chainlink"]');
  await press(chain);
  await press(page.locator('[data-gallery-more]'));
  const card = page.locator('.gallery-item:visible').nth(19);
  const source = await card.getAttribute('data-photo-source');
  const link = card.locator('.photo-price');
  await link.evaluate(e => e.scrollIntoView({block:'center',behavior:'instant'}));
  await link.click();
  await page.waitForURL('**/quote/ballpark/?material=chainlink');
  await page.goBack();
  await page.waitForLoadState();
  await page.evaluate(() => document.fonts.ready);
  await picture(page,'back');
  await expect(chain).toHaveAttribute('aria-pressed','true',{timeout:1800});
  await expect(card).toHaveAttribute('data-photo-source',source);
  await expect(link).toBeInViewport();
  await expect(page.locator('#field-notes .fn-toggle')).toContainText('Chain link',{timeout:2500});
});

test('Clear search restores gallery photos', async ({page, context}) => {
  await mockSite(context);
  await page.goto('/gallery/');
  await press(page.locator('[data-gfilter="wood"]'));
  const search = page.locator('[data-gallery-controls] input');
  await search.fill('porcelain');
  await expect(page.locator('.gallery-item:visible')).toHaveCount(0);
  await search.evaluate(e => e.scrollIntoView({block:'center',behavior:'instant'}));
  await picture(page,'clear');
  const clear = page.getByRole('button',{name:'Clear search',exact:true});
  await expect(clear).toBeVisible({timeout:1500});
  await press(clear);
  await expect(search).toHaveValue('');
  await expect(page.locator('.gallery-item:visible').first()).toHaveAttribute('data-type','wood');
  await expect(search).toBeFocused();
});

test.describe('no script', () => {
  test.use({javaScriptEnabled:false});
  test('Menu jumps to working links', async ({page, context}) => {
    await mockSite(context);
    await page.goto('/');
    await picture(page,'menu');
    const link = page.getByRole('link',{name:'Menu',exact:true});
    await expect(link).toHaveCount(1,{timeout:1200});
    if (await link.isVisible()) {
      await link.click();
      await expect(page.locator('#site-links')).toBeInViewport();
      await page.locator('#site-links a[href$="/gallery/"]').first().click();
      await expect(page).toHaveURL(/\/gallery\/$/);
    } else await expect(page.locator('.nav-links')).toBeVisible();
  });
});
