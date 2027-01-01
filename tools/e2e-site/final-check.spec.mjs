import {test, expect} from '@playwright/test';
import {join} from 'node:path';
import {mockSite} from './mocks.mjs';

async function picture(page, name) {
  if (process.env.GFS_FINAL_SHOTS) await page.screenshot({
    path: join(process.env.GFS_FINAL_SHOTS, name + '-' + test.info().project.name + '.png'), scale: 'css',
  });
}

async function reviewApplication(page) {
  await page.goto('/careers/');
  const values = {name:'Jamie Example', phone:'4195550149', email:'jamie@example.test',
    street:'1 Example Road', city:'Toledo', state:'OH', zip:'43612', hours:'30', fenceYears:'0',
    startDate:'2030-01-24', heardFrom:'Job board', notes:'Original note'};
  const form = page.locator('#application');
  for (let i = 0; i < 12; i++) {
    const fields = await form.locator('input:visible, select:visible, textarea:visible')
      .evaluateAll(all => all.map(e => [e.name, e.type]));
    const seen = new Set();
    for (const [name, type] of fields) {
      if (seen.has(name) || name === 'bot-field') continue;
      seen.add(name);
      const input = form.locator('[name="' + name + '"]').first();
      if (type === 'radio' || type === 'checkbox') await input.check();
      else if (type === 'select-one') await input.selectOption(values[name] || {index:1});
      else if (values[name] || name.endsWith('amount')) await input.fill(values[name] || '19');
    }
    await page.locator('#next').click();
  }
  await expect(page.locator('#next')).toContainText('Send application');
}

test('Careers waits for an office receipt', async ({page, context}) => {
  const office = await mockSite(context);
  await page.route('**/_netlify-forms.html', r => r.fulfill({status:200, contentType:'text/html', body:'Unavailable'}));
  await reviewApplication(page);
  await page.locator('#next').click();
  await expect(page.locator('#confirmation:visible, #form-error:not(:empty)')).toBeVisible({timeout:24000});
  await picture(page, 'receipt');
  expect(office.documents.size).toBe(0);
  await expect(page.locator('#confirmation')).toBeHidden({timeout:500});
  await expect(page.locator('#form-error')).toContainText('confirm');
  await page.reload();
  await expect(page.locator('#form-error')).toContainText('confirm');
  await page.locator('#back').click();
  await expect(page.locator('[name=notes]')).toHaveValue('Original note');
});

test('Careers retries an edited application once', async ({page, context}) => {
  const office = await mockSite(context, {loseFirstReply:true});
  await reviewApplication(page);
  await page.locator('#next').click();
  await expect(page.locator('#form-error')).toContainText('answers are still here');
  expect(office.documents.size).toBe(1);
  await page.reload();
  await page.locator('#back').click();
  await page.locator('[name=notes]').fill('New note');
  await page.locator('#next').click();
  await page.locator('#next').click();
  await expect(page.locator('#confirmation')).toBeVisible();
  await picture(page, 'retry');
  expect(office.documents.size).toBe(1);
  expect(office.intakeAttempts).toHaveLength(1);
  await expect(page.locator('.receipt span')).toHaveText([...office.documents.keys()][0]);
  await expect(page.locator('[data-edits]')).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-edits]')).toBeVisible();
});

test('Careers roles fit double text', async ({page, context}) => {
  await mockSite(context);
  await page.goto('/careers/');
  await page.addStyleTag({content:'html{font-size:200%!important}'});
  const roles = page.locator('.role-grid');
  await roles.evaluate(e => e.scrollIntoView({block:'center',behavior:'instant'}));
  await picture(page, 'roles');
  expect(await roles.evaluate(el => [...el.children].every(e =>
    e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= visualViewport.width + 1))).toBe(true);
});

test('Careers supplies share details', async ({page, context}) => {
  await mockSite(context);
  const response = await page.goto('/careers/');
  const head = (await response.text()).split('</head>')[0];
  for (const tag of ['og:title','og:description','og:image','og:url','twitter:card','twitter:image']) {
    expect(head).toContain('="' + tag + '"');
    expect(await page.locator('meta[property="'+tag+'"],meta[name="'+tag+'"]').getAttribute('content')).toBeTruthy();
  }
});

test('Careers rechecks an old unverified receipt', async ({page,context}) => {
  await mockSite(context);
  await page.goto('/careers/');
  await page.evaluate(() => sessionStorage.setItem('gfs-careers-draft-v1', JSON.stringify({submitted:'web_'+crypto.randomUUID()})));
  await page.reload();
  await expect(page.locator('#confirmation')).toBeVisible();
  await expect(page.locator('#confirmation h2')).toContainText('couldn’t confirm',{timeout:1500});
  await expect(page.locator('.receipt strong')).toHaveText('Reference to check');
});
