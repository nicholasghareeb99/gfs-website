// Build on a workstation against a LOCAL customer viewer and Showroom only.
// No service worker, sales app, analytics, job files or remote catalog reads.
import { chromium, devices } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { heightOptions } from '../../public/showroom/model-variants.mjs';
import { packageKey } from '../../public/showroom/ar-stock.mjs';

const [url, output, list] = process.argv.slice(2);
if (!url || !output) throw Error('Expected a local site URL, a new output directory and optionally a JSON array of model names');
const {origin, hostname} = new URL(url);
if (!['localhost','127.0.0.1','[::1]'].includes(hostname)) throw Error('Use a loopback site');
const names = list ? JSON.parse(await readFile(list,'utf8'))
  : JSON.parse(await readFile(new URL('../../public/showroom/data.json', import.meta.url),'utf8')).models;
const jobs = [];
for (const name of new Set(names)) {
  for (const height of heightOptions(name)) {
    const base = {name,height,length:24};
    jobs.push({...base,singleGates:1});
    if (/chain/i.test(name)) jobs.push({...base,singleGates:1,length:40}, {...base,corner:true});
    if (/chain|split rail/i.test(name)) jobs.push({...base,doubleGates:1});
  }
}
const folder = resolve(output);
await mkdir(folder);
const browser = await chromium.launch({executablePath:process.env.GFS_AUDIT_CHROMIUM || undefined,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const context = await browser.newContext({...devices['iPhone 14'],viewport:{width:390,height:844},
    deviceScaleFactor:1, serviceWorkers:'block'});
  await context.route('**/*', route => {
    const request = new URL(route.request().url());
    if (request.origin !== origin) return route.abort();
    if (request.pathname === '/ar-builder') return route.fulfill({contentType:'text/html',body:
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe width="365" height="390"></iframe>'});
    return route.continue();
  });
  for (const job of jobs) {
    const page = await context.newPage();
    try {
      await page.goto(origin + '/ar-builder');
      const {encoded, revision, gate} = await page.evaluate(async job => {
        const {buildPreviewSpec, encodePreview} = await import('/gfs/website-model.mjs');
        const {stockRevision} = await import('/showroom/ar-export.mjs');
        const spec = buildPreviewSpec(job);
        if (job.corner) spec.lines.push({x1:12,z1:0,x2:12,z2:-16,ft:16});
        const {withSelectedHeight} = await import('/showroom/model-variants.mjs');
        const encoded = encodePreview(withSelectedHeight(spec));
        const frame = document.querySelector('iframe');
        window.addEventListener('message',e=>{
          if (e.origin === location.origin && e.source === frame.contentWindow && e.data?.type === 'GFS_F3D_READY') window.ready = true;
        });
        frame.src = '/x3d/fence3d.html?embed=1&website=1&modelLoad=1#' + encoded;
        return {encoded, revision:stockRevision, gate:spec.gates.length ? 'tap' : 'closed'};
      },job);
      if (!revision) throw Error('The local viewer does not support stock packages');
      const id = await packageKey(revision,encoded,gate);
      await page.waitForFunction(()=>window.ready && window.frames[0].__f3d?.fenceGroup,null,{timeout:60000});
      const meta = await page.evaluate(async gate => {
        const {exportFenceAR,gateLeaves} = await import('/showroom/ar-export.mjs');
        const scene = window.frames[0].__f3d.fenceGroup;
        if (gate === 'tap' && !gateLeaves(scene).length) throw Error('Expected a gate');
        const {blob,dimensionsFt,gates,seconds} = await exportFenceAR(scene,{gate});
        window.archive = blob;
        return {dimensionsFt,gates,seconds};
      },gate);
      const download = page.waitForEvent('download');
      await page.evaluate(()=>{
        const link = document.createElement('a');
        link.download = 'fence.usdz';
        link.href = URL.createObjectURL(window.archive);
        document.body.append(link);
        link.click();
      });
      const file = await download;
      await file.saveAs(join(folder,id+'.usdz'));
      await file.delete();
      await writeFile(join(folder,id+'.json'),JSON.stringify({id,revision,job,gate,...meta}));
      console.log(job.name,job.height,job.corner ? 'corner' : job.length,gate);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
