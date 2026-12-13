import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { press } from './actions.mjs';
import { mockSite } from './mocks.mjs';

const {models} = JSON.parse(readFileSync(new URL('../../public/showroom/data.json', import.meta.url)));
const catalogURL = 'https://firestore.googleapis.com/**/settings/public?*';
const response = spec => ({
  fields: {
    styleNames: {arrayValue: {values: models.map(stringValue => ({stringValue}))}},
    styleSpecs: {mapValue: {fields: spec}},
  },
});

async function openShowroom(page, path) {
  await page.goto('/showroom/' + path, {waitUntil:'domcontentloaded'});
  await expect(page.locator('.view.on')).toHaveCount(1, {timeout:40_000});
  const splash = page.locator('#splash');
  await splash.evaluate(element => element.click());
  await expect(splash).toBeHidden({timeout:40_000});
}

async function openModel(page, context, model, styleId, {gatePreview=false,pool=false,slowExport=false}={}) {
  await mockSite(context);
  // Exercise the Showroom controls and their iframe contract without requiring a GPU.
  await page.route('**/x3d/fence3d.html?*', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><title>Fixture viewer</title><body><script>
      const fenceGroup={direction:${pool?"'out'":"null"},pool:${pool}};window.__f3d={fenceGroup};
      if (${gatePreview}) window.__f3dGatePreview={
        canChangeDirection:()=>!${pool},
        hasPoolGates:()=>fenceGroup.pool,
        setDirection(direction){
          if (${pool}) return;
          fenceGroup.direction=direction;
          window.dispatchEvent(new CustomEvent('gfs:gate-preview',{detail:'select'}));
        },
      };
      parent.postMessage({type:"GFS_F3D_READY"},location.origin)
    </script></body>`,
  }));
  // This test covers the AR model selection, while device export is independent.
  await page.route('**/showroom/ar-export.mjs', route => route.fulfill({
    contentType: 'text/javascript',
    body: `export const gateLeaves = () => ${gatePreview?'[{}]':'[]'};
      export const setGates = () => {};
      export async function exportFenceAR(fence,{gate}) {
        if (${slowExport}) {
          for (let frame = 0; frame < 4; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
        }
        if (fence.exportError) throw Error(fence.exportError);
        return { blob:new Blob(), gates:${gatePreview?1:0}, dimensionsFt:[16,6,1],
          seconds: gate==='tap' && fence.direction ? 5 : 0 };
      }`,
  }));
  await page.addInitScript(({model, styleId}) => {
    if (window !== window.top) return; // Viewer frames must not overwrite the saved finish.
    localStorage.setItem('gfs-showroom-help-ar', '1');
    localStorage.setItem('gfs-showroom-ar', JSON.stringify({model, styleId}));
  }, {model, styleId});
  await openShowroom(page, '#ar');
}

test('the Showroom applies the chosen swing to the shared viewer before preparing AR', async ({page, context}) => {
  await openModel(page,context,'Standard Privacy 6ft (PT)','wood-privacy',{gatePreview:true});
  const direction=page.getByRole('combobox',{name:'Gate swing for AR'});
  await expect(direction).toBeVisible();
  await direction.selectOption('out');
  await expect.poll(()=>page.locator('.ar-stage iframe').evaluate(frame=>frame.contentWindow.__f3d.fenceGroup.direction)).toBe('out');
  await expect(page.locator('#arStatus')).toHaveText(/tap the latch or pull to open the gate/);
});

test('the Showroom hides swing reversal for a LifeGard pool gate and explains the outward swing', async ({page, context}) => {
  await openModel(page,context,'Aluminum 2-Rail LifeGard Pool 4ft','aluminum',{gatePreview:true,pool:true});
  await expect(page.getByText('Pool gates must swing out.')).toBeVisible();
  const swing=page.locator('#arDirection select');
  await expect(swing).toBeHidden();
  await expect(swing).toBeDisabled();
  await swing.evaluate(select=>{
    select.value='in';
    select.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await expect.poll(()=>page.locator('.ar-stage iframe').evaluate(frame=>frame.contentWindow.__f3d.fenceGroup.direction)).toBe('out');
});

async function recordStatusFrames(page, info, name, {status, anchors}, action) {
  await page.evaluate(async ({status, anchors}) => {
    await document.fonts.ready;
    const samples = [];
    const time = performance.now();
    const read = () => {
      const rects = anchors.map(selector => {
        const {x, y, width, height} = document.querySelector(selector).getBoundingClientRect();
        return [x, y, width, height];
      });
      samples.push({ms:performance.now() - time, status:document.querySelector(status).textContent.trim(), rects});
      window.statusFrame = requestAnimationFrame(read);
    };
    window.statusSamples = samples;
    read();
  }, {status, anchors});
  let samples;
  try {
    await action();
  } finally {
    samples = await page.evaluate(async () => {
      for (let i = 0; i < 4; i++) await new Promise(resolve => requestAnimationFrame(resolve));
      cancelAnimationFrame(window.statusFrame);
      return window.statusSamples;
    });
    const path = info.outputPath(name);
    await writeFile(path, JSON.stringify({anchors, samples}, null, 2));
    await info.attach(name, {path, contentType:'application/json'});
  }
  expect(samples.length).toBeGreaterThan(3);
  expect(new Set(samples.map(frame => frame.status)).size, 'the status actually changes during the recording').toBeGreaterThan(1);
  const shifts = anchors.flatMap((selector, index) => {
    const maxPx = Math.max(...samples.flatMap(frame =>
      frame.rects[index].map((pos, axis) => Math.abs(pos - samples[0].rects[index][axis]))));
    return maxPx > 0 ? [{selector, maxPx}] : [];
  });
  expect(shifts, 'frame-by-frame movement when a status changes').toEqual([]);
  return samples;
}

const statusSizes = {
  iphone:[[390, 844], [430, 932]],
  ipad:[[820, 1180]],
  desktop:[[1366, 768]],
};

test('gate export statuses keep the 3D stage and swing controls steady on every frame', async ({page, context}, info) => {
  test.setTimeout(90_000);
  await openModel(page, context, 'Standard Privacy 6ft (PT)', 'wood-privacy', {gatePreview:true, slowExport:true});
  const direction = page.getByRole('combobox', {name:'Gate swing for AR'});
  const status = page.locator('#arStatus');
  const gateOpen = page.getByRole('button', {name:'Gate open', exact:true});
  const anchors = ['.ar-stage', '.ar-stage iframe', '#arSwing', '#arDirection', '.ar-go'];
  const setViewerState = values => page.locator('.ar-stage iframe').evaluate((frame, values) => {
    Object.assign(frame.contentWindow.__f3d.fenceGroup, values);
  }, values);
  for (const [width, height] of statusSizes[info.project.name]) {
    await test.step(width + '×' + height, async () => {
      await page.setViewportSize({width, height});
      await setViewerState({pool:false, exportError:''});
      await press(page.getByRole('button', {name:'Tap to open', exact:true}));
      await direction.selectOption('out');
      await expect(status).toContainText('tap the latch or pull to open the gate');
      const samples = await recordStatusFrames(page, info, `gate-open-${width}x${height}.json`, {status:'#arStatus', anchors}, async () => {
        await press(gateOpen);
        await expect(status).toHaveText(/^AR ready.+ft tall$/);
      });
      expect(samples.some(frame => frame.status.startsWith('Preparing posts'))).toBe(true);
      await setViewerState({pool:true, exportError:'The AR file could not be made. Try a shorter layout or use fewer gates and try again.'});
      await recordStatusFrames(page, info, `pool-notice-and-error-${width}x${height}.json`, {status:'#arStatus', anchors}, async () => {
        await press(page.getByRole('button', {name:'Gate swinging', exact:true}));
        await expect(page.getByText('Pool gates must swing out.')).toBeVisible();
        await expect(status).toContainText('The AR file could not be made');
      });
    });
  }
});

test('Showroom quote validation keeps the submit button in place', async ({page, context}, info) => {
  await mockSite(context);
  await page.addInitScript(() => localStorage.setItem('gfs-showroom-help-lab', '1'));
  await openShowroom(page, '#lab');
  await press(page.getByRole('button', {name:'Your picks', exact:true}));
  await expect(page.locator('.recap')).toHaveClass(/\bon\b/);
  const submit = page.getByRole('button', {name:'Send my picks', exact:true});
  await submit.evaluate(async button => {
    const animations = button.closest('.recap').getAnimations({subtree:true});
    await Promise.allSettled(animations.filter(a => Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished));
  });
  for (const [width, height] of statusSizes[info.project.name]) {
    await page.setViewportSize({width, height});
    await submit.evaluate(button => {
      button.form.reset();
      button.form.querySelector('.lead-msg').textContent = '';
      button.scrollIntoView({block:'center', behavior:'instant'});
    });
    await recordStatusFrames(page, info, `quote-validation-${width}x${height}.json`, {
      status:'.lead-msg', anchors:['.lead-msg', '.lead [type=submit]'],
    }, async () => {
      await submit.evaluate(button => button.form.requestSubmit());
      await expect(page.locator('.lead-msg')).toHaveText('Add your name. Add a 10-digit phone number. Pick call, text or email.');
    });
  }
});

test('the Styles compare hint and action leave the deck in place', async ({page, context}, info) => {
  await mockSite(context);
  await page.addInitScript(() => localStorage.setItem('gfs-showroom-help-styles', '1'));
  await openShowroom(page, '#styles');
  const toggle = page.locator('#cmpToggle');
  const tiles = page.locator('#v-styles .tile');
  for (const [width, height] of statusSizes[info.project.name]) {
    await page.setViewportSize({width, height});
    await press(toggle);
    await expect(page.locator('#cmpHint')).toBeVisible();
    await recordStatusFrames(page, info, `compare-hint-${width}x${height}.json`, {
      status:'#cmpGo', anchors:['.st-tools', '.mats', '#v-styles .deck'],
    }, async () => {
      await tiles.nth(0).evaluate(tile => tile.click());
      await tiles.nth(1).evaluate(tile => tile.click());
      await expect(page.locator('#cmpGo')).toBeVisible();
    });
    await press(toggle);
  }
});

const waitForLabFallback = async (page, tool) => {
  await page.route(`**/showroom/${tool}3d.mjs`, route => route.abort());
  await openShowroom(page, '#lab-' + tool);
  const stage = page.locator('.lab-body .l3d-host');
  await expect(stage).toBeAttached();
  await expect(stage).toBeHidden();
};

const setRange = (control, sequence) => control.evaluate(async (input, sequence) => {
  for (const value of sequence) {
    input.value = value;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    for (let frame = 0; frame < 2; frame++) await new Promise(resolve => requestAnimationFrame(resolve));
  }
}, sequence);

for (const [tool, ranges, extraAnchors] of [
  ['build', {yr:[0, 1, 1.7, 9.7, 10, 10.7, 20.8, 24.8, 30]}, ['.vs-card.pre', '.vs-card.gfs', '#vsPreS', '#vsGfsS']],
  ['dig', {p:[0, 9, 10, 25, 45, 70, 99, 100], len:[40, 150, 400]}, ['.vs-card.pre', '.vs-card.gfs', '#dgA', '#dgB', '#dgLen', '.dig-t']],
  ['frost', {m:[0, 1, 2, 3, 4, 5], w:[1, 2, 9, 10]}, ['.lab-vis', '#fWhy', '#fWhyS']],
  ['gate', {y:[0, 1, 5, 9, 10, 15], gw:[3, 3.5, 4, 5, 6]}, ['.lab-vis', '#gState', '#gStateS']],
  ['wind', {V:[10, 32, 57, 80, 98, 100, 120]}, ['.lab-vis', '#rP', '#rF', '#rM', '.wbar .wb-t']],
  ['vinyl', {V:[20, 35, 58, 72, 90]}, ['.lab-vis', '#vBig', '#vGfs', '#vLoad']],
]) {
  test(`Fence Lab ${tool} sliders keep fallback controls and readouts steady`, async ({page, context}, info) => {
    test.setTimeout(90_000);
    await mockSite(context);
    await page.addInitScript(() => localStorage.setItem('gfs-showroom-help-lab', '1'));
    await waitForLabFallback(page, tool);
    const controls = Object.keys(ranges).flatMap(name => [
      `label:has(input[name=${name}])`, `input[name=${name}]`, `[data-out=${name}]`,
    ]);
    const play = await page.locator('.lab-body .vs-years').count() ? ['.vs-years', '.vs-years > button'] : [];
    const anchors = ['.vs-ctl', ...play, ...controls, ...extraAnchors].map(selector => '.lab-body ' + selector);
    for (const [width, height] of statusSizes[info.project.name]) {
      await page.setViewportSize({width, height});
      for (const [name, values] of Object.entries(ranges)) {
        const control = page.locator(`.lab-body input[name=${name}]`);
        await setRange(control, values.slice(0, 1));
        await recordStatusFrames(page, info, `${tool}-${name}-${width}x${height}.json`, {
          status:`.lab-body [data-out=${name}]`, anchors,
        }, async () => {
          const max = Number(await control.getAttribute('max'));
          await setRange(control, values.slice(1));
          await expect(control).toHaveValue(String(Math.min(values.at(-1), max)));
        });
      }
      if (tool === 'build' || tool === 'dig') {
        const control = page.locator('.lab-body .vs-years input');
        const button = page.locator('.lab-body .vs-years button');
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.locator('.lab-body').evaluate(async body => {
          const animations = body.getAnimations({subtree:true}).filter(a => Number.isFinite(a.effect.getComputedTiming().endTime));
          await Promise.allSettled(animations.map(a => a.finished));
        });
        await setRange(control, [0]);
        await recordStatusFrames(page, info, `${tool}-playback-${width}x${height}.json`, {
          status:'.lab-body .vs-years button', anchors,
        }, async () => {
          await button.evaluate(element => element.click());
          await expect(button).toHaveText('Pause');
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          await setRange(control, [25]);
          await expect(button).toHaveText(/^Play /);
        });
        await page.emulateMedia({reducedMotion:'reduce'});
      }
    }
  });
}

for (const [tool, action, status, anchors] of [
  ['life', '[data-k=seal]', '#lY', ['.life-vis', '.life-big', '#lY', '.life-big span', '.life-axis', '#lFirst']],
  ['grade', '[data-a=gfs]', '#glSay', ['.gl-stage', '.gl-hud', '#glSay', '.gl-more', '.gl-read']],
]) {
  test(`Fence Lab ${tool} readouts keep nearby controls steady`, async ({page, context}, info) => {
    await mockSite(context);
    await page.addInitScript(() => localStorage.setItem('gfs-showroom-help-lab', '1'));
    await waitForLabFallback(page, tool);
    for (const [width, height] of statusSizes[info.project.name]) {
      await page.setViewportSize({width, height});
      if (tool === 'grade') await page.locator('.lab-body [data-pre=lumpy]').evaluate(button => button.click());
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await recordStatusFrames(page, info, `${tool}-readout-${width}x${height}.json`, {status, anchors}, async () => {
        await page.locator('.lab-body ' + action).evaluate(element => element.click());
        if (tool === 'grade') await expect(page.locator(status)).toHaveText(/^Then dirt raked in /);
      });
    }
  });
}

const chip = (page, name) => page.locator('#arVariants').getByRole('button', {name, exact: true});
const frameSpec = page => page.locator('.ar-stage iframe').evaluate(frame => {
  const hash = frame.src && new URL(frame.src).hash.slice(1);
  return hash ? JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash), c => c.charCodeAt(0)))) : null;
});

test('a height tap keeps Traditional and the exact choice is loaded in the 3D frame', async ({page, context}) => {
  const before = 'Cascade Traditional - White 4ft';
  await openModel(page, context, before, 'vinyl-cascade');
  await press(chip(page, '5 ft'));
  await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Cascade Traditional - White 5ft', h: 5});
  await expect(chip(page, '5 ft')).toHaveAttribute('aria-pressed', 'true');
  await press(chip(page, 'Tan'));
  await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Cascade Traditional - Tan 5ft', h: 5});
});

test('the current model adopts a delayed catalog profile and retains the same topper on a color tap', async ({page, context}) => {
  const model = 'Kingston-Hartford Top - White 6ft';
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route(catalogURL, async route => {
    await held;
    await route.fulfill({json: response({
      [model]: {mapValue: {fields: {cPost: {integerValue: 16052972}, secFt: {integerValue: 7}}}},
    })});
  });
  try {
    await openModel(page, context, model, 'vinyl-toppers');
    await expect.poll(() => frameSpec(page)).toMatchObject({style: model, h: 6});
    const initialFrame = await frameSpec(page);
    expect(initialFrame.ov[model]?.secFt).not.toBe(7);
    release();
    await expect.poll(async () => (await frameSpec(page)).ov[model]?.secFt).toBe(7);
    await press(chip(page, 'Tan'));
    await expect.poll(() => frameSpec(page)).toMatchObject({style: 'Kingston-Hartford Top - Tan 6ft', h: 6});
  } finally {
    release();
  }
});

for (const [start, id, initial, finish, expected, savedId] of [
  ['Galv Chain Link 4ft', 'chain-galv', 'Chain Link Option B Galvanized 4ft', 'Black', 'Chain Link 4ft Black', 'chain-black'],
  ['BLK Chain Link 4ft', 'chain-black', 'BLK Chain Link 4ft', 'Galvanized', 'Chain Link Option A Galvanized 4ft', 'chain-galv'],
]) test('Quick Look quote keeps the switched finish through the detailed form link for ' + finish, async ({page, context}) => {
  await page.addInitScript(() => {
    localStorage.setItem('gfs-ar-coach', '1');
    const supports = DOMTokenList.prototype.supports;
    DOMTokenList.prototype.supports = function(token) {
      return token === 'ar' || supports.call(this, token);
    };
    // Stop the native handoff and send Apple's quote message from the real AR link.
    document.addEventListener('click', event => {
      if (event.target.matches('a[rel="ar"]')) event.preventDefault();
    }, true);
  });
  await openModel(page, context, start, id);
  await expect(page.locator('#arName')).toHaveText(initial);
  const option = page.locator('#arVariants').getByRole('button', {name: finish, exact: true});
  const model = await option.getAttribute('data-m');
  await option.click();
  await expect(page.locator('#arName')).toHaveText(expected);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('gfs-showroom-ar'))))
    .toMatchObject({model, styleId: savedId});
  await expect(page.locator('#arStatus')).toHaveText(/^AR ready/);
  await page.locator('#arGo').click();
  const ar = page.locator('a[rel="ar"]');
  expect(await ar.evaluate(link => new URLSearchParams(link.hash.slice(1)).get('checkoutTitle'))).toBe(expected);
  await ar.evaluate(link => {
    link.dispatchEvent(new MessageEvent('message', {data: '_apple_ar_quicklook_button_tapped'}));
  });
  await page.waitForURL('**/quote/?*');
  expect.soft(new URL(page.url()).searchParams.get('studio-style')).toBe(model);
  await expect(page.locator('#studio-quote-context')).toContainText(expected);
  const detail = page.locator('a.quote-router-card[href*="/quote/form/"]');
  await expect.poll(() => detail.evaluate(link => new URL(link.href).searchParams.get('studio-style'))).toBe(model);
  await detail.click();
  await expect(page.locator('#studio-preferred-style')).toHaveValue(expected);
  await expect(page.locator('input[type=hidden][name=fenceStyle]')).toHaveValue(model);
});
