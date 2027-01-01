import {test, expect} from '@playwright/test';
import {join} from 'node:path';
import {mockSite} from './mocks.mjs';
import {press} from './actions.mjs';

async function picture(page, name) {
  if (process.env.GFS_FINAL_SHOTS) await page.screenshot({
    path: join(process.env.GFS_FINAL_SHOTS, name + '-' + test.info().project.name + '.png'), scale: 'css',
  });
}

const officeHours = {settings:{availability:Object.fromEntries(['Mon','Tue','Wed','Thu','Fri'].map(day =>
  [day,{enabled:true, slots:['9:00 AM','11:00 AM']}]))}};

async function fillRequest(page, kind) {
  await page.goto('/quote/' + kind + '/');
  const form = page.locator(kind === 'ballpark' ? '#bp-form' : '[data-lead-form]');
  if (kind === 'book') {
    await page.locator('select#bk-date').selectOption({index:1});
    await page.locator('#bk-time').selectOption('9:00 AM');
  }
  if (kind === 'form') await form.locator('[name=projectType]').selectOption({index:1});
  if (kind === 'ballpark') {
    await press(page.locator('#bp-style-browse'));
    await press(page.locator('.bp-style-quick summary'));
    await page.locator('#bp-fence-select').selectOption({label:'Cedar Privacy 6 ft Dug'});
    await page.locator('#bp-linear-feet').fill('150');
  }
  const names = kind === 'form' ? {firstName:'Jamie',lastName:'Example'} : {name:'Jamie Example'};
  for (const [name,value] of Object.entries({...names, phone:'4195550149', address:'1 Example Road, Toledo OH'})) {
    await form.locator('[name="'+name+'"]').fill(value);
  }
  await press(form.locator('label').filter({hasText:'Call me'}));
  return form;
}

test('Booking labels the requested hour through refresh', async ({page, context}) => {
  const office = await mockSite(context,{schedule:officeHours});
  const form = await fillRequest(page,'book');
  const day = page.locator('#bk-date');
  const chosen = await day.inputValue();
  await press(form.locator('[type=submit]'));
  await expect(form.locator('.form-success')).toBeVisible();
  expect(office.documents.size).toBe(1);
  const note = page.locator('#bk-slot-note');
  const immediately = await note.innerText();
  await page.reload();
  await page.locator('select#bk-date').selectOption(chosen);
  await day.evaluate(e => e.scrollIntoView({block:'center',behavior:'instant'}));
  await picture(page,'booking');
  expect(immediately).toContain('9:00 AM');
  expect(immediately).toMatch(/requested/i);
  await expect(note).toContainText('9:00 AM');
  await expect(page.locator('#bk-time option[value="9:00 AM"]')).toBeDisabled();
  await page.locator('#bk-time').selectOption('11:00 AM');
});

for (const kind of ['form','ballpark','book']) {
  test(kind + ' rechecks the same reference after a phone edit', async ({page, context}) => {
    const office = await mockSite(context,{schedule:officeHours,loseFirstReply:true});
    const form = await fillRequest(page,kind);
    const send = form.locator('[type=submit]');
    await press(send);
    await expect(form.locator('.form-error, #bp-error').first()).toContainText('Waiting for confirmation');
    expect(office.documents.size).toBe(1);
    await form.locator('[name=phone]').fill('4195550177');
    await press(send);
    await page.waitForFunction(() => document.body.innerText.includes('received') || document.body.innerText.includes('price range is ready'));
    const message = page.locator('.form-success.show, #bp-error.show').filter({hasText:/received|price range is ready/i}).first();
    await message.evaluate(e => e.scrollIntoView({block:'center',behavior:'instant'}));
    await picture(page,kind);
    expect(office.documents.size).toBe(1);
    expect(office.intakeAttempts).toHaveLength(1);
    await expect(page.getByText(/changes were not sent/i).first()).toBeVisible();
  });
}
