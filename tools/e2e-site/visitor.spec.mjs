import { test, expect } from '@playwright/test';
import { mockSite } from './mocks.mjs';
import { press } from './actions.mjs';

const calculator = '/quote/ballpark/';
const style = 'Cedar Privacy 6 ft Dug';

async function cedar(page) {
  await press(page.locator('#bp-style-browse'));
  await press(page.locator('.bp-style-quick summary'));
  await page.locator('#bp-fence-select').selectOption({label:style});
}

async function details(form, combined) {
  const names = combined ? {name:'Example Visitor'} : {firstName:'Example', lastName:'Visitor'};
  for (const [name,value] of Object.entries({...names, phone:'4195550142', address:'1 Sample St, Toledo, OH'})) {
    await form.locator('[name="'+name+'"]').fill(value);
  }
  await press(form.locator('label').filter({hasText:'Call me'}));
}

test('early length survives, Back restores the receipt and edits are unsent', async ({page,context}) => {
  const world = await mockSite(context);
  let release;
  const pause = new Promise(resolve => { release = resolve; });
  await page.route('**/ballpark.js*', async route => { await pause; await route.fallback(); });
  const loading = page.goto(calculator);
  const length = page.locator('#bp-linear-feet');
  await length.pressSequentially('151');
  release();
  await loading;
  await expect(page.locator('#bp-summary-length')).toHaveText('151 ft');
  await cedar(page);
  const form = page.locator('#bp-form');
  await details(form,true);
  await press(form.locator('[type=submit]'));
  const range = page.locator('#bp-price-range');
  await expect(range).toContainText('$');
  const shown = await range.innerText();
  await press(page.locator('a[href*="projectFlow"]').first());
  await page.waitForURL('**/quote/book/**');
  await page.goBack();
  await expect(form).toBeHidden();
  await press(page.getByRole('button',{name:'View range',exact:true}));
  await expect(range).toHaveText(shown);
  await press(page.getByRole('button',{name:'Edit project',exact:true}));
  await expect(form).toBeVisible();
  await expect(form.locator('[name=name]')).toHaveValue('Example Visitor');
  await length.fill('200');
  await expect(page.getByRole('heading',{name:'Changes not sent yet'})).toBeVisible();
  await expect(page.getByRole('button',{name:'View range',exact:true})).toBeHidden();
  await expect(page.locator('#bp-success')).toBeHidden();
  await expect(range).not.toContainText('$');
  expect(world.intakeAttempts).toHaveLength(1);
});

test('new length or material never silently replaces a saved project', async ({page,context}) => {
  await mockSite(context);
  const length = page.locator('#bp-linear-feet');
  await page.goto(calculator);
  await length.pressSequentially('255');
  await expect(page.locator('#bp-summary-length')).toHaveText('255 ft');
  await cedar(page);
  const draft = () => page.evaluate(() => sessionStorage.getItem('gfs_ballpark_draft'));
  const saved = await draft();
  expect(JSON.parse(saved).linearFeet).toBe(255);
  await page.goto(calculator+'?feet=143#plan');
  const resume = page.getByRole('button',{name:'Continue my saved project (255 ft, Cedar)'});
  await expect(resume).toBeVisible();
  expect(await draft()).toBe(saved);
  await press(resume);
  await expect(length).toHaveValue('255');
  await page.goto(calculator+'?material=vinyl');
  await press(page.getByRole('button',{name:'Use Vinyl'}));
  await press(page.locator('#bp-style-browse'));
  await expect(page.locator('#bp-style-results')).toContainText('Vinyl');
  await page.keyboard.press('Escape');
  await length.fill('255');
  await expect(page.locator('#bp-summary-length')).toHaveText('255 ft');
  await page.goto(calculator+'?feet=143');
  await press(page.getByRole('button',{name:'Use 143 ft'}));
  await expect(length).toHaveValue('143');
  expect(JSON.parse(await draft()).linearFeet).toBe(143);
});

test('unrelated reply stays pending, retry confirms once, distant addresses can ask', async ({page,context}) => {
  const world = await mockSite(context);
  await page.goto('/quote/form/');
  const form = page.locator('form[data-lead-form]');
  await details(form,false);
  const address = form.locator('[name=address]');
  const note = form.locator('[data-coverage-note]');
  for (const location of ['Seattle, WA 98101','Pittsburgh, Pennsylvania','Portland, OR']) {
    await address.fill(location);
    await expect(note).toContainText("We'll check your address");
  }
  for (const location of ['Toledo, Ohio 43612','Monroe, MI','Toledo, OH','Monroe, Michigan']) {
    await address.fill(location);
    await expect(note).toBeHidden();
  }
  await address.fill('Seattle, WA 98101');
  await form.locator('[name=projectType]').selectOption({index:1});
  let first;
  await page.route('**/_netlify-forms.html', route => {
    first = new URLSearchParams(route.request().postData()).get('submission_id');
    return route.fulfill({status:200,contentType:'text/html',body:'Unavailable'});
  }, {times:1});
  const send = form.locator('[type=submit]');
  await press(send);
  await expect(send).toBeDisabled();
  await expect(send).toContainText(/checking/i);
  // All six lookups, including the last one at 14.1 seconds, must finish.
  const error = form.locator('.form-error');
  await expect(error).toContainText('Waiting for confirmation', {timeout:25000});
  await expect(error).toContainText(/sent.*could not confirm.*\(419\) 214-2107/i);
  await expect(send).toBeEnabled();
  await expect(form.locator('.form-success')).toBeHidden();
  expect(world.documents.size).toBe(0);
  await form.locator('[name=notes]').fill('Use the side gate.');
  await press(send);
  await expect(form.locator('.form-success')).toBeVisible();
  await expect(form.locator('.form-success')).toContainText('Your new note was not sent');
  expect(world.intakeAttempts).toEqual([first]);
  expect(world.documents.size).toBe(1);
});

test('named dimensions and readable large text', async ({page,context}) => {
  await mockSite(context);
  await page.goto('/');
  for (const name of ['Width','Depth']) {
    const slider = page.getByRole('slider',{name});
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', / ft$/);
  }
  await page.evaluate(() => {
    const elements = [...document.querySelectorAll('body *')].filter(el => el.children.length===0 ||
      [...el.childNodes].some(n => n.nodeType===3 && n.textContent.trim()));
    const sizes = elements.map(el => parseFloat(getComputedStyle(el).fontSize));
    elements.forEach((el,i) => el.style.setProperty('font-size',2*sizes[i]+'px','important'));
  });
  for (const selector of ['#local-promise-title','.mobile-cta a']) {
    for (const element of await page.locator(selector).all()) {
      if (await element.isVisible()) expect(await element.evaluate(el => el.scrollWidth <= el.clientWidth+1 &&
        el.scrollHeight <= el.clientHeight+1 && el.getBoundingClientRect().right <= innerWidth+1)).toBe(true);
    }
  }
});

test('a drawing stays saved until the visitor chooses', async ({page,context}) => {
  await mockSite(context);
  await page.goto(calculator);
  await press(page.locator('#bp-open-map'));
  const map = page.locator('#bp-map');
  await expect(map).toHaveClass(/leaflet-container/);
  await press(page.locator('#bp-draw-toolbar [data-mode="fence"]'));
  const {width,height} = await map.boundingBox();
  for (const [x,y] of [[.25,.35],[.65,.35],[.65,.6]]) {
    await press(map,{x:Math.round(width*x),y:Math.round(height*y)});
  }
  await press(page.locator('#bp-draw-toolbar [data-mode="finish"]'));
  const drawing = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('gfs_ballpark_draft')).geometry);
  await expect.poll(drawing).toBeTruthy();
  const original = await drawing();
  await page.goto(calculator+'?feet=143');
  const resume = page.getByRole('button',{name:/Continue my saved project/});
  await expect(resume).toBeVisible();
  expect(await drawing()).toEqual(original);
  await press(resume);
  await expect(map).toHaveClass(/leaflet-container/);
  await expect.poll(drawing).toEqual(original);
});

test('lost reply and double Send reuse the office write', async ({page,context}) => {
  const world = await mockSite(context,{loseFirstReply:true});
  await page.goto('/quote/form/');
  const form = page.locator('form[data-lead-form]');
  await details(form,false);
  await form.locator('[name=projectType]').selectOption({index:1});
  const send = form.locator('[type=submit]');
  await send.evaluate(button => { button.click(); button.click(); });
  await expect(form.locator('.form-error')).toContainText('Waiting for confirmation');
  expect(world.documents.size).toBe(1);
  await press(send);
  await expect(form.locator('.form-success')).toBeVisible();
  expect(world.intakeAttempts).toHaveLength(1);
  expect(world.documents.size).toBe(1);
});

test('readable next steps on the home and estimate pages', async ({ page, context }) => {
  await mockSite(context);
  async function checkText(selector, count) {
    const labels = page.locator(selector);
    await expect(labels).toHaveCount(count);
    // These labels have solid, opaque backgrounds. Use the WCAG relative
    // luminance calculation on the actual colors after the theme is applied.
    const values = await labels.evaluateAll(nodes => {
      function luminance(rgb) {
        const [r,g,b] = rgb.match(/[\d.]+/g).map(n => Number(n)/255)
          .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
        return .2126*r + .7152*g + .0722*b;
      }
      return nodes.map(node => {
        const style = getComputedStyle(node);
        let box = node;
        while (box.parentElement && getComputedStyle(box).backgroundColor === 'rgba(0, 0, 0, 0)') box = box.parentElement;
        const a = luminance(style.color), b = luminance(getComputedStyle(box).backgroundColor);
        return {size:parseFloat(style.fontSize), ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      });
    });
    for (const {size, ratio} of values) {
      expect(size,selector).toBeGreaterThanOrEqual(12);
      expect(ratio,selector).toBeGreaterThanOrEqual(4.5);
    }
  }
  await page.goto('/');
  await checkText('.cta-banner .eyebrow', 1);
  await checkText('.sync-step', 3);
  await page.goto('/quote/form/');
  await checkText('aside span[style*="28px"]', 4);
});

test('reload during receipt checks resumes only the lookup and keeps Send off', async ({page,context}) => {
  const world = await mockSite(context);
  const checks = [];
  let ready = false;
  await page.route('**/.netlify/functions/ballpark-price', async route => {
    const {receipt} = route.request().postDataJSON();
    if (!receipt) return route.fallback();
    checks.push(receipt);
    if (ready) return route.fallback();
    return route.fulfill({status:409,json:{waiting:receipt}});
  });
  await page.goto('/quote/form/');
  const form = page.locator('form[data-lead-form]');
  await details(form,false);
  await form.locator('[name=projectType]').selectOption({index:1});
  const send = form.locator('[type=submit]');
  await press(send);
  await expect.poll(() => checks.length).toBeGreaterThan(0);
  await expect(send).toBeDisabled();
  const before = checks.length;
  await page.reload();
  await expect.poll(() => checks.length).toBeGreaterThan(before);
  await expect(send).toBeDisabled();
  await expect(send).toContainText(/checking/i);
  await expect(form.locator('.form-success')).toBeHidden();
  ready = true;
  await expect(form.locator('.form-success')).toBeVisible();
  await expect(send).toBeEnabled();
  expect(world.intakeAttempts).toHaveLength(1);
  expect(world.documents.size).toBe(1);
  expect([...new Set(checks)]).toEqual(['web_' + world.intakeAttempts[0]]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('gfs-intake-pending-v1')))).toEqual([]);
  await page.reload();
  await expect(page.locator('.gfs-request-context')).toContainText('has been received');
  expect(world.intakeAttempts).toHaveLength(1);
});

test('a stalled receipt check times out and recovers with Send still disabled', async ({page,context}) => {
  const world = await mockSite(context);
  let checks = 0;
  await page.route('**/.netlify/functions/ballpark-price', async route => {
    if (!route.request().postDataJSON().receipt) return route.fallback();
    // Leave the first response outstanding until the browser aborts it.
    if (++checks === 1) return;
    await route.fallback();
  });
  await page.goto('/quote/form/');
  const form = page.locator('form[data-lead-form]');
  await details(form,false);
  await form.locator('[name=projectType]').selectOption({index:1});
  const send = form.locator('[type=submit]');
  await press(send);
  await expect.poll(() => checks).toBe(1);
  await expect(send).toBeDisabled();
  await expect(send).toContainText(/checking/i);
  await expect(form.locator('.form-success')).toBeVisible({timeout:20000});
  await expect(form.locator('.form-error')).toBeHidden();
  expect(checks).toBe(2);
  expect(world.documents.size).toBe(1);
  expect(world.intakeAttempts).toHaveLength(1);
});

for (const pricing of ['public','private']) test(pricing + '-price Ballpark tells the visitor when a retry kept the original note', async ({page,context}) => {
  const world = await mockSite(context,{pricing,loseFirstReply:true});
  await page.goto(calculator);
  await cedar(page);
  await page.locator('#bp-linear-feet').fill('151');
  const form = page.locator('#bp-form');
  await details(form,true);
  await press(form.locator('.bp-more summary'));
  const note = form.locator('[name=notes]');
  const send = form.locator('[type=submit]');
  await note.fill('Use the side gate.');
  await press(send);
  await expect(form.locator('#bp-error')).toContainText('Waiting for confirmation');
  await note.fill('Use the back gate.');
  await press(send);
  await expect(page.locator('#bp-price-range')).toContainText('$');
  expect(world.intakeAttempts).toHaveLength(1);
  expect(world.documents.size).toBe(1);
  expect(world.deliveries[0].data.notes).toContain('Use the side gate.');
  await expect(page.locator('#bp-success')).toBeVisible();
  await expect(page.locator('#bp-success')).toHaveText('Your price range is ready. Your new note was not sent. Call (419) 214-2107 to add it.');
});
