import {test, expect} from '@playwright/test';
import {startServer} from './server.mjs';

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
