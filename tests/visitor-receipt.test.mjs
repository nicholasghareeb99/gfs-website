import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { handle } from '../netlify/functions/ballpark-price.mjs';
import { loadLeads, priceFunctionEnv } from './helpers.mjs';

const env = priceFunctionEnv();
const receipt = 'web_' + randomUUID();
const request = body => new Request('https://example.test/.netlify/functions/ballpark-price', {
  method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
});

for (const [confirm,collection] of [['booking','bookings'],['estimate','websiteLeads']]) {
  test(confirm + ' confirmation checks only the expected office record and returns no contact fields', async () => {
    let pending = true;
    const fetcher = async url => {
      if (url.includes('oauth2')) return Response.json({access_token:'test',expires_in:3600});
      const {pathname,search} = new URL(url);
      assert.ok(pathname.endsWith('/documents/' + collection + '/' + receipt));
      assert.equal(search,'?mask.fieldPaths=createdAtMs');
      if (pending) return Response.json({}, {status:404});
      return Response.json({name:pathname, fields:{createdAtMs:{integerValue:String(Date.now())}, name:{stringValue:'Test'}}});
    };
    const check = () => handle(request({confirm,receipt}), {env,fetcher});
    const missing = await check();
    assert.equal(missing.status,409);
    assert.deepEqual(await missing.json(),{waiting:receipt});
    pending = false;
    const saved = await check();
    assert.equal(saved.status,200);
    assert.equal(saved.headers.get('cache-control'),'no-store');
    assert.deepEqual(await saved.json(),{received:receipt});
  });
}

test('a generic page, wrong reference or unavailable lookup never releases a pending form', async () => {
  const posts = [];
  let reply = () => new Response('<html>Unavailable</html>');
  const {leads} = loadLeads({fetcher:async (url,{body}) => {
    if (url === '/.netlify/functions/ballpark-price') return reply();
    posts.push('web_' + new URLSearchParams(body).get('submission_id'));
    return new Response('OK');
  }});
  const send = () => leads.submit({name:'Test Visitor', phone:'4195550142', contactMethod:'Call', source:'website'});
  assert.match((await send()).errors[0], /Waiting for confirmation/);
  reply = () => Response.json({received:receipt});
  assert.equal((await send()).ok,false);
  reply = () => Response.json({}, {status:503});
  assert.equal((await send()).ok,false);
  reply = () => Response.json({received:posts[0]});
  const result = await send();
  assert.equal(result.ok,true);
  assert.equal(result.id,posts[0]);
  assert.equal(posts.length,1);
});
