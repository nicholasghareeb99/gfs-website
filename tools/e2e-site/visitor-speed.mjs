// Local, synthetic lab timing. Run after npm run build, without other browser workers.
import { chromium } from '@playwright/test';
import { mockSite } from './mocks.mjs';
import { BASE, startServer } from './server.mjs';

const sizes = [[390,844],[430,932],[466,678],[820,1180],[1440,900]];
const routes = {gallery:'/gallery/',book:'/quote/book/',chooser:'/quote/ballpark/'};
const median = values => [...values].sort((a,b)=>a-b)[1];

async function measure(browser, width, height, task) {
  const context = await browser.newContext({
    viewport:{width,height}, screen:{width,height}, isMobile:true, hasTouch:true,
    deviceScaleFactor:2, serviceWorkers:'block'
  });
  try {
    await mockSite(context);
    await context.addInitScript(() => {
      window.timing = {lcp:0,chooser:0};
      new PerformanceObserver(list => {
        for (const item of list.getEntries()) timing.lcp = item.startTime;
      }).observe({type:'largest-contentful-paint', buffered:true});
      new PerformanceObserver(list => {
        for (const item of list.getEntries()) {
          if (item.interactionId && item.target?.closest?.('#bp-style-browse')) {
            timing.chooser = Math.max(timing.chooser, item.duration);
          }
        }
      }).observe({type:'event', durationThreshold:16, buffered:true});
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{
      offline:false, latency:150, downloadThroughput:200000, uploadThroughput:93750, connectionType:'cellular4g'
    });
    await page.goto(BASE + routes[task], {waitUntil:'load', timeout:75000});
    await page.waitForTimeout(1600);
    if (task === 'chooser') {
      await page.tap('#bp-linear-feet');
      await page.keyboard.type('151',{delay:120});
      // Measure the tap on a visible button, separately from scrolling to step 2.
      const button = page.locator('#bp-style-browse');
      await button.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(600);
      await button.tap();
      await page.locator('#bp-style-dialog[open] .ballpark-photo-opt').first().waitFor();
      await page.waitForTimeout(600);
    }
    const timing = await page.evaluate(() => window.timing);
    const duration = task === 'chooser' ? timing.chooser : timing.lcp;
    if (!duration) throw Error('Missing timing for ' + task);
    return Math.round(duration);
  } finally {
    await context.close();
  }
}

const server = await startServer();
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  console.log('Chromium',browser.version());
  for (const [width,height] of sizes) {
    for (const task of Object.keys(routes)) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(task)) continue;
      const runs = [];
      for (let trial=0;trial<3;trial++) runs.push(await measure(browser,width,height,task));
      const ms = median(runs);
      console.log(width,height,task,ms,runs);
      if (ms >= (task === 'chooser' ? 200 : 2500)) process.exitCode = 1;
    }
  }
} finally {
  await browser?.close();
  server.close();
}
