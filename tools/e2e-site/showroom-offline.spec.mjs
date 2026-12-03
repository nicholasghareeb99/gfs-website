import {test, expect} from '@playwright/test';
import {startServer} from './server.mjs';
import {expectVisibleCanvas} from './visible-canvas.mjs';

test.use({serviceWorkers:'allow'});

test('Showroom reopens its 3D frame and builds Fence Lab geometry with no signal', async ({page}) => {
  test.setTimeout(120000);
  // The browser suite serves a local static build on a trustworthy loopback origin.
  const server = await startServer(0);
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    await page.goto(origin + '/showroom/viewer-files.mjs');
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/showroom/sw.js', {scope:'/showroom/'});
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, {once:true}));
      }
    });
    await page.evaluate(async () => {
      const {saveViewerFiles} = await import('/showroom/viewer-files.mjs');
      await saveViewerFiles();
      await import('/showroom/lab3d.mjs');
    });
    // Shut down this test's origin. Cached requests still traverse the browser's
    // real service worker on Chromium and WebKit, with no test interception.
    server.close();
    server.closeAllConnections();
    const model = 'Standard Privacy 6ft (PT)';
    const spec = {style:model, h:6, lines:[{x1:-8,z1:0,x2:8,z2:0,ft:16}], gates:[]};
    const hash = '#' + Buffer.from(JSON.stringify(spec)).toString('base64');
    await page.evaluate(async hash => {
      const {showroomViewerPath} = await import('/showroom/viewer-files.mjs');
      const frame = document.createElement('iframe');
      frame.src = showroomViewerPath() + '?embed=1&website=1&modelLoad=offline' + hash;
      document.body.append(frame);
    }, hash);
    await expect.poll(() => page.evaluate(() =>
      document.querySelector('iframe')?.contentWindow?.__f3d?.fenceGroup?.children.length || 0), {timeout:60000}).toBeGreaterThan(0);
    const design = await page.evaluate(() => {
      const viewer = document.querySelector('iframe').contentWindow;
      return [viewer.location.pathname, viewer.location.search, viewer.location.hash];
    });
    expect(design).toEqual(['/showroom/x3d/fence3d.html', '?embed=1&website=1&modelLoad=offline', hash]);
    // Use a new Showroom document offline so the Lab must load modules again.
    await page.goto(origin + '/showroom/viewer-files.mjs?offline=1');
    const meshes = await page.evaluate(async model => {
      const {fence} = await import('/showroom/lab3d.mjs');
      let meshes = 0;
      fence(model, -8, 8).group.traverse(part => { if (part.isMesh) meshes++; });
      return meshes;
    }, model);
    expect(meshes).toBeGreaterThan(0);
  } finally {
    if (server.listening) server.close();
    server.closeAllConnections();
  }
});


test('the website viewer draws in its customer iframe and a blocking policy keeps it there without a render', async ({page}) => {
  test.setTimeout(90000);
  const server = await startServer(0);
  const origin = 'http://127.0.0.1:' + server.address().port;
  const parent = origin + '/__viewer-embedding-check';
  const spec = {style:'Standard Privacy 6ft (PT)', h:6, lines:[{x1:-8,z1:0,x2:8,z2:0,ft:16}], gates:[]};
  const link = origin + '/x3d/fence3d.html?embed=1&website=1#' + Buffer.from(JSON.stringify(spec)).toString('base64');
  let deny = false;
  try {
    await page.route(parent, route => route.fulfill({contentType:'text/html', body:'<iframe title="Customer 3D" src="' + link.replaceAll('&','&amp;') + '"></iframe>'}));
    await page.route(origin + '/x3d/fence3d.html?*', async route => {
      if (!deny) return route.continue();
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      await route.fulfill({response, headers:{...response.headers(), 'x-frame-options':'DENY'}});
    });
    await page.goto(parent);
    const draws = () => page.evaluate(() => {
      try {
        const viewer = document.querySelector('iframe')?.contentWindow;
        return !!(viewer?.document.querySelector('canvas')?.width && viewer.__f3d?.fenceGroup?.children.length);
      } catch { return false; }
    });
    await expect.poll(draws, {timeout:60000}).toBe(true);
    deny = true;
    await page.goto(parent);
    await expect.poll(() => page.evaluate(() => {
      try { return !document.querySelector('iframe').contentDocument; } catch { return true; }
    })).toBe(true);
    expect(await draws()).toBe(false);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});


test.describe('online Showroom', () => {
  test.use({serviceWorkers:'block'});

  test('the served Showroom launch page frames 3D only when its own policy allows it', async ({page}) => {
    test.setTimeout(120000);
    if (test.info().project.name === 'ipad') await page.setViewportSize({width:820, height:1180});
    const server = await startServer(0);
    const origin = 'http://127.0.0.1:' + server.address().port;
    const parent = origin + '/showroom/';
    let deny = false;
    try {
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.fallback() : route.abort());
      await page.route(url => url.origin === origin && url.pathname === '/showroom/', async route => {
        if (!deny) return route.continue();
        const response = await route.fetch();
        expect(response.status()).toBe(200);
        await route.fulfill({response, headers:{...response.headers(), 'content-security-policy':"frame-src 'none'"}});
      });
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', event => {
          if (event.effectiveDirective === 'frame-src') window.viewerFrameWasBlocked = true;
        });
        localStorage.setItem('gfs-showroom-help-ar', '1');
        localStorage.setItem('gfs-showroom-ar', JSON.stringify({model:'Standard Privacy 6ft (PT)', styleId:'wood-privacy'}));
      });
      const openShowroom = async () => {
        await page.goto(parent + (deny ? '?framePolicy=deny' : '?framePolicy=allow') + '#ar', {waitUntil:'domcontentloaded'});
        const splash = page.locator('#splash');
        await splash.evaluate(element => element.click());
      };
      const frame = page.locator('.ar-stage iframe');
      const draws = () => page.evaluate(() => {
        try {
          const viewer = document.querySelector('.ar-stage iframe')?.contentWindow;
          return !!(viewer?.document.querySelector('canvas')?.width && viewer.__f3d?.fenceGroup?.children.length);
        } catch { return false; }
      });
      await openShowroom();
      await expect.poll(draws, {timeout:75000}).toBe(true);
      await expectVisibleCanvas(frame, {viewer:true});
      const viewer = frame.contentFrame();
      await expect(viewer.locator('.job-viewer-shell')).toBeVisible();
      await expect(viewer.locator('.job-viewer-shell > header')).toBeHidden();
      await expect(viewer.locator('#rail')).toBeHidden();
      await expect(page.getByRole('button', {name:'All models'})).toBeVisible();
      deny = true;
      await openShowroom();
      await expect(frame).toHaveAttribute('src', /\/x3d\/fence3d\.html/);
      await expect.poll(() => page.evaluate(() => window.viewerFrameWasBlocked)).toBe(true);
      expect(await draws()).toBe(false);
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });

  test('the real Showroom cannot start 3D if its launcher is missing or CSP blocks its imports', async ({page}) => {
    const server = await startServer(0);
    const origin = 'http://127.0.0.1:' + server.address().port;
    const launcher = '/showroom/app.js';
    const module = '/showroom/viewer-files.mjs';
    let missing = true;
    try {
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', event => {
          if (event.blockedURI.startsWith(location.origin + '/showroom/')) {
            window.blockedShowroomImports ??= [];
            window.blockedShowroomImports.push(new URL(event.blockedURI).pathname);
          }
        });
      });
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.fallback() : route.abort());
      await page.route(url => url.origin === origin && url.pathname === launcher, route =>
        missing ? route.fulfill({status:404, contentType:'text/javascript', body:''}) : route.continue());
      await page.route(url => url.origin === origin && url.pathname === '/showroom/', async route => {
        if (missing) return route.continue();
        const response = await route.fetch();
        await route.fulfill({response, headers:{...response.headers(), 'content-security-policy':'script-src ' + origin + launcher}});
      });
      for (const [caseName, status] of [['missing',404], ['imports',200]]) {
        missing = status === 404;
        const ready = page.waitForResponse(response => new URL(response.url()).pathname === launcher);
        await page.goto(origin + '/showroom/?launcherCheck=' + caseName + '#ar', {waitUntil:'domcontentloaded'});
        const response = await ready;
        expect(response.status()).toBe(status);
        expect(response.headers()['content-type']).toMatch(/^text\/javascript/);
        if (!missing) {
          await expect.poll(() => page.evaluate(() => window.blockedShowroomImports || [])).toContain(module);
        }
        await expect(page.locator('.ar-stage iframe')).toHaveCount(0);
      }
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });
});
