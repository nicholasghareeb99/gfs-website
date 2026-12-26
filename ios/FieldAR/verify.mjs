// Exercise the local app bundle with simulated ARKit poses, without a camera.
import {webkit} from '../../tools/e2e-site/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
const browser=await webkit.launch();
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:/,route=>{errors.push(route.request().url());return route.abort();});
 p.setDefaultTimeout(8000);
 await p.addInitScript(()=>{
   window.ops=[];
   const field={postMessage:async data=>{
     window.ops.push(data.op);
     if(data.op==='capture'){
       const bg=document.createElement('canvas');bg.width=390;bg.height=844;
       return {...window.pose,jpeg:bg.toDataURL('image/jpeg').split(',')[1]};
     }
     if(data.op==='share')window.shared=data.jpeg?.startsWith('/9j/');
     return true;
   }};
   Object.defineProperty(window,'webkit',{value:{messageHandlers:{field}},configurable:true});
 });
 await p.goto(new URL('./Web/index.html',import.meta.url).href);
 const tip=p.locator('#tip');
 await p.waitForFunction(()=>window.ops.includes('start'));
 const pose=()=>p.evaluate(()=>window.fieldPose(window.pose={tracking:true,viewMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,-1.52,-4,1],projection:[3.5,0,0,0,0,1.62,0,0,0,0,-1,-1,0,0,-.04,0],light:900}));
 await pose();
 await p.touchscreen.tap(195,540);
 await p.waitForFunction(()=>window.ops.includes('anchor'));
 await pose();
 await p.touchscreen.tap(330,590);
 const feet=()=>p.locator('#feet').textContent();
 await p.waitForFunction(()=>parseFloat(document.querySelector("#feet").textContent)>0);
 const length=await feet();
 assert.ok(parseFloat(length)>5,length);
 await p.locator('#show').tap();await p.locator('#compare').tap();
 await p.locator('#shot').tap();
 await p.getByText('Share picture').tap();
 assert.ok(await p.evaluate(()=>window.shared));
 await p.locator('#close').tap();await p.locator('#back').tap();
 await p.locator('#ar').click();
 await p.getByText('Place this layout').click();
 assert.equal(await p.locator('#world').evaluate(el=>el.style.opacity),'0');
 await pose();await p.touchscreen.tap(195,540);await pose();
 assert.match(await tip.textContent(),/direction/);
 await p.touchscreen.tap(100,580);
 assert.equal(await feet(),length);
 await p.evaluate(()=>window.fieldPose({tracking:false}));
 assert.equal(await p.locator('#world').evaluate(el=>el.style.opacity),'0');
 await p.evaluate(()=>window.fieldReset());
 assert.equal(await feet(),length);
 await p.locator('#ar').click();
 await p.getByText('New ground scan').click();
 await pose();
 await p.locator('[data-mode=draw]').click();
 await p.mouse.move(195,680);await p.mouse.down();
 await p.mouse.move(310,585,{steps:6});await p.mouse.up();
 await pose();
 await p.waitForFunction(()=>parseFloat(document.querySelector('#feet').textContent)>4);
 assert.deepEqual(errors,[]);
 console.log('WebKit offline bundle passed with simulated poses, placement, tracking loss and restart.',length);
}finally{await browser.close();}
