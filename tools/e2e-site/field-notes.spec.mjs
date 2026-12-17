import { test, expect } from '@playwright/test';
import { mockSite } from './mocks.mjs';

test.beforeEach(async ({context}) => mockSite(context));

test('photos come first and material choices update the closed note', async ({page}) => {
  await page.goto('/gallery/');
  const note = page.locator('#field-notes');
  const toggle = note.locator('.fn-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(note.locator('.fn-job')).not.toHaveAttribute('src', /.+/);
  await page.locator('[data-gfilter="vinyl"]').click();
  await expect(toggle).toContainText('vinyl gate');
  const first = page.locator('#gallery-grid .gallery-item:visible').first();
  expect(await first.evaluate(card => card.getBoundingClientRect().bottom <=
    document.querySelector('#field-notes').getBoundingClientRect().top)).toBe(true);
  await toggle.click();
  await expect(note.locator('select')).toHaveValue('vinyl');
  await note.locator('.fn-pins button').nth(1).click();
  await expect(page).toHaveURL(/detail=vinyl&point=latch#field-notes/);
  await page.reload();
  await expect(note.locator('h3')).toHaveText('Will the mower fit?');
  await toggle.click();
  await expect(note.locator('#fn-body')).toBeHidden();
  await expect(page).toHaveURL(/\/gallery\/$/);
});

test('the photo opens the viewer and its estimate link opens Ballpark', async ({page}) => {
  await page.goto('/gallery/');
  await page.locator('[data-gfilter="chainlink"]').click();
  const card = page.locator('#gallery-grid .gallery-item:visible').first();
  await card.locator('a').first().click();
  await expect(page.locator('dialog.catalogue-viewer')).toBeVisible();
  await page.locator('.catalogue-viewer [data-close]').click();
  await card.locator('.photo-price').click();
  await expect(page).toHaveURL(/\/quote\/ballpark\/\?material=chainlink/);
});
