import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read } from './helpers.mjs';

function storage() {
  const map = new Map();
  return {getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,String(v)), removeItem: k => map.delete(k)};
}
const quote = {name:'Example Visitor', phone:'4195550142', address:'123 Example Road', source:'website', contactMethod:'Call', fenceType:'Wood'};

function tab({receiptDocs=new Map(), localStorage=storage(), sessionStorage=storage(), gpc=false, url='https://ghareebfence.com/quote/form/', owner=false, delayed=false, cached=false}={}) {
  const events = new EventTarget(), hits=[], tags=[], posts=[];
  if(owner) localStorage.setItem('gfs_owner','1');
  const document = Object.assign(new EventTarget(), {readyState:'loading',referrer:'',cookie:'',title:'Quote',
    querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null});
  const page = {document,localStorage,sessionStorage,location:new URL(url),navigator:{globalPrivacyControl:gpc,onLine:true},
    crypto:globalThis.crypto,URL,URLSearchParams,FormData,Blob,File,Response,TextEncoder,AbortSignal,atob,btoa,CustomEvent,console,
    addEventListener:events.addEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events),
    setTimeout:()=>1,clearTimeout(){},fetch:async (url,opts)=>{
      if(url==='/.netlify/functions/ballpark-price')return Response.json({received:'web_'+new URLSearchParams(posts.at(-1)).get('submission_id')});
      posts.push(opts.body);return new Response('');
    }};
  page.window=page;
  const context=vm.createContext(page);
  for(const file of ['tracking-policy','leads','analytics']){
    vm.runInContext(read('public/assets/js/'+file+'.js'),context,{filename:file+'.js'});
    if(cached && file==='tracking-policy'){
      // Simulate the public API of the policy shipped before this release.
      delete page.GFSTrackingPolicy.matchesReceipt;
      delete page.GFSTrackingPolicy.eventCampaign;
    }
  }
  function ready(){
    const write=async doc=>{hits.push(doc);};
    page.GFS_DB={collection:()=>({add:write,doc:id=>({set:async doc=>{
      // First-party hits use a create-only document named for the receipt.
      if(receiptDocs.has(id))throw Error('Already exists');
      receiptDocs.set(id,doc);
      await write(doc);
    }})})};
    page.GFS_ANALYTICS={logEvent:(name,data)=>tags.push({name,data})};
    page.GFSAdsTag={ready:()=>true,config:()=>({conversionId:'AW-123456',label:'example'})};
    page.gtag=(_,name,data)=>tags.push({name,data});
    page.dispatchEvent(new Event('gfs-tracking-ready'));
  }
  const choose=(analytics,advertising=analytics)=>assert.ok(page.GFSConsent.save({analytics,advertising}).ok);
  const counts=()=>['conversion','generate_lead'].map(name=>tags.filter(t=>t.name===name).length).concat(hits.filter(h=>h.t==='lead').length);
  const submit=async (input=quote)=>assert.ok((await page.GFSLeads.submit(input)).ok);
  if(!delayed)ready();
  return {page,ready,choose,counts,submit,hits,tags,posts};
}

for(const [name,options,choice,expected] of [
  ['never opened',{},null,[1,1,1]],['accepted',{},[true],[1,1,1]],['refused',{},[false],[0,0,0]],
  ['GPC',{gpc:true},null,[0,0,0]],['GPC explicit opt-in',{gpc:true},[true],[1,1,1]],
  ['analytics only',{},[true,false],[0,1,1]],['ads only',{},[false,true],[1,0,0]],
  ['owner',{owner:true},null,[0,0,0]],['test flag',{url:'https://ghareebfence.com/?gfs_test'},null,[0,0,0]],
  ['preview',{url:'https://preview.example/'},null,[0,0,0]],['private',{url:'https://ghareebfence.com/portal/'},null,[0,0,0]]
]) test(name+' — Ads, Analytics, siteHits',async()=>{
  const t=tab(options);
  if(choice)t.choose(...choice);
  await t.submit();
  t.ready();
  assert.equal(t.posts.length,1);
  assert.deepEqual(t.counts(),expected);
  assert.doesNotMatch(JSON.stringify([t.hits,t.tags]),/Example Visitor|4195550142|Example Road/);
});

for(const other of [false,true]) test('withdraw after sending before tags load'+(other?' in another tab':''),async()=>{
  const t=tab({delayed:true});
  await t.submit();
  const editor=other?tab({localStorage:t.page.localStorage}):t;
  editor.choose(false);
  if(other)t.page.dispatchEvent(new Event('storage'));
  editor.choose(true);
  t.ready();
  assert.deepEqual(t.counts(),[0,0,0]);
});

test('default can wait for tags across navigation without a fabricated choice',async()=>{
  const t=tab({delayed:true});
  await t.submit();
  assert.equal(t.page.GFSConsent.snapshot().choiceId,null);
  assert.doesNotMatch(String(t.posts[0]),/privacy_choice_id|privacy_analytics|privacy_ads_measurement/);
  const next=tab(t.page);
  next.ready();
  assert.deepEqual(next.counts(),[1,1,1]);
});

test('a change in another tab blocks delivery even before the storage event arrives',async()=>{
  const t=tab({delayed:true});
  await t.submit();
  tab({localStorage:t.page.localStorage}).choose(true);
  t.ready();
  assert.deepEqual(t.counts(),[0,0,0]);
});

test('system test requests are excluded',async()=>{
  const t=tab();
  await t.submit({...quote,name:'SYSTEM TEST Example'});
  assert.deepEqual(t.counts(),[0,0,0]);
});

function tap(t) {
  t.page.document.closest=()=>({getAttribute:()=>'tel:4195550142'});
  t.page.document.dispatchEvent(new Event('click'));
}
test('call taps before and after Firebase use only the call label',()=>{
  const t=tab({delayed:true});
  tap(t);
  t.ready();
  tap(t);
  t.ready();
  assert.deepEqual(t.hits.filter(h=>h.t==='cta').map(h=>h.label),['call','call']);
  assert.doesNotMatch(JSON.stringify(t.hits),/4195550142/);
});
test('early calls do not survive a privacy change',()=>{
  const t=tab({delayed:true});
  tap(t);
  t.choose(false);
  tap(t);
  t.choose(true);
  t.ready();
  assert.ok(!t.hits.some(h=>h.t==='cta'));
});
const booking={...quote,source:'website-booking',date:'2030-05-10',time:'Morning'};
test('accepted estimate, Ballpark and visit each have one fixed first-party label',async()=>{
  const t=tab();
  await t.submit();
  await t.submit({...quote,source:'ballpark-quote-tool'});
  assert.ok((await t.page.GFSLeads.submitBooking(booking)).ok);
  t.ready();
  assert.deepEqual(t.hits.filter(h=>h.t!=='pv').map(h=>[h.t,h.label]),[
    ['lead','website'],['lead','ballpark-quote-tool'],['booking','website-booking']]);
});
test('a linked visit is counted once without another Google conversion',async()=>{
  const t=tab({delayed:true});
  t.page.GFSRequestFlow={
    prepare:(record,kind)=>({record,kind,action:'appointment_request',track:false}),
    commit:(_,result)=>result
  };
  assert.ok((await t.page.GFSLeads.submitBooking(booking)).ok);
  t.ready();
  t.ready();
  assert.equal(t.hits.filter(h=>h.t==='booking').length,1);
  assert.deepEqual(t.tags,[]);
});

const addressUrl='https://ghareebfence.com/quote/form/?utm_campaign=123%20Example%20Road';
test('an address in the campaign stays out of page, tap and accepted request events',async()=>{
  const t=tab({url:addressUrl});
  tap(t);
  await t.submit();
  assert.deepEqual(t.counts(),[1,1,1]);
  assert.deepEqual(t.hits.map(h=>h.t),['pv','cta','lead']);
  assert.doesNotMatch(JSON.stringify([t.tags,t.hits,t.page.GFS_ACCEPTED_RECEIPTS,t.page.dataLayer]),/Example|Road/);
});

test('Back after another page delivered the same receipt invokes each Google tag once',async()=>{
  const a=tab({delayed:true});
  await a.submit();
  const b=tab(a.page);
  assert.deepEqual(b.counts(),[1,1,1]);
  a.ready();
  a.page.dispatchEvent(new Event('pageshow'));
  a.ready();
  assert.deepEqual(a.tags,[]);
  assert.equal(b.tags[0].data.transaction_id,b.tags[1].data.transaction_id);
});

test('cached policy supports explicit choices for accepted receipts and early calls',async()=>{
  const t=tab({cached:true,delayed:true});
  t.choose(true);
  tap(t);
  await t.submit();
  t.ready();
  assert.deepEqual(t.counts(),[1,1,1]);
  assert.equal(t.hits.filter(h=>h.label==='call').length,1);
  const untouched=tab({cached:true});
  await untouched.submit();
  assert.deepEqual(untouched.counts(),[0,0,0]);
});

test('reject unknown identifiers and personal text across all five campaign fields',async()=>{
  const t=tab({url:'https://ghareebfence.com/quote/form/?utm_source=123-Example-Road&utm_medium=Example_Visitor&utm_campaign=123%20Example%20Road&utm_term=Test%20Street&utm_content=Test%20Person'});
  await t.submit();
  t.page.GFSTrack('tool','bp:unlocked');
  assert.deepEqual(t.counts(),[1,1,1]);
  assert.doesNotMatch(JSON.stringify([t.tags,t.hits,t.page.GFS_ACCEPTED_RECEIPTS,t.page.dataLayer]),/Example|Street|Person|Visitor/);
  for(const bad of ['4195550142','419-555-0142','visitor@example.test','Main-St','123_example_road','vinyl'.repeat(12),'toledo--fence']){
    const values=Object.fromEntries(['source','medium','campaign','term','content'].map(k=>['utm_'+k,bad]));
    assert.deepEqual(Object.keys(t.page.GFSTrackingPolicy.eventCampaign(values)),[]);
  }
});

test('approved identifiers survive on Google and siteHits, term and content stay omitted',async()=>{
  const t=tab({url:'https://ghareebfence.com/quote/form/?utm_source=google&utm_medium=cpc&utm_campaign=Toledo_Fence-2026&utm_term=vinyl&utm_content=wood'});
  await t.submit();
  for(const h of t.hits)assert.deepEqual([h.src,h.med,h.camp],['google','cpc','Toledo_Fence-2026']);
  const ga=t.tags.find(tag=>tag.name==='generate_lead').data;
  assert.deepEqual([ga.utm_source,ga.utm_medium,ga.utm_campaign],['google','cpc','Toledo_Fence-2026']);
  assert.doesNotMatch(JSON.stringify([t.tags,t.hits,t.page.dataLayer]),/utm_term|utm_content/);
  const location=t.page.dataLayer.find(row=>row[0]==='set')[1].page_location;
  assert.equal(location,'https://ghareebfence.com/quote/form/?utm_source=google&utm_medium=cpc&utm_campaign=Toledo_Fence-2026');
});

test('old queued campaign text is filtered again before replay',async()=>{
  const a=tab({delayed:true});
  await a.submit();
  const key='gfs-conversion-invocations-v2';
  const rows=JSON.parse(a.page.sessionStorage.getItem(key));
  for(const fields of [rows[0].data,rows[0].event.attribution]){
    fields.utm_campaign='123 Example Road';
    fields.utm_term='Private text';
  }
  a.page.sessionStorage.setItem(key,JSON.stringify(rows));
  const b=tab(a.page);
  assert.deepEqual(b.counts(),[1,1,1]);
  assert.doesNotMatch(JSON.stringify([b.tags,b.hits,b.page.GFS_ACCEPTED_RECEIPTS]),/Example Road|Private text/);
});

test('Back delivers only the missing platform and keeps newer receipts',async()=>{
  const a=tab({delayed:true});
  await a.submit();
  const b=tab({...a.page,delayed:true});
  b.page.GFS_ANALYTICS={logEvent:(name,data)=>b.tags.push({name,data})};
  b.page.GFSLeads.retryConversionEvents();
  await b.submit();
  assert.equal(b.tags.length,2);
  a.ready();
  assert.deepEqual(a.tags.map(x=>x.name),['conversion','conversion']);
  assert.equal(new Set(a.tags.map(x=>x.data.transaction_id)).size,2);
  b.ready();
  assert.equal(b.tags.length,2);
});

function lastLocation(t){
  return t.page.dataLayer?.findLast(row=>row[0]==='set')?.[1].page_location;
}

// Synthetic, deterministic, case-sensitive tokens for the URL checks.
const clickId=n=>'Ca8qZ_1xR7NmK-3bYj0UgF9wL5eH2pSv'.repeat(9).slice(0,n);

test('short address and phone strings never reach the Google landing URL',()=>{
  for(const value of ['123ExampleRoad','1MainStToledoOH','Home_123_Example_Way','4195550142','Call_419_555_0142','Call419x555x0142','TeSter-123']){
    const t=tab({url:addressUrl+'&gclid='+value});
    assert.equal(t.page.GFSTrackingPolicy.validAttributionId('gclid',value),false,value);
    assert.ok(!lastLocation(t)?.includes('gclid='),value);
  }
});

test('Google click IDs keep case and require the right length, alphabet and character mix',()=>{
  const {validAttributionId}=tab().page.GFSTrackingPolicy;
  for(const key of ['gclid','gbraid','wbraid']){
    const [min,max]=key==='gclid'?[40,100]:[24,256];
    for(const n of [min,max,...(key==='gclid'?[55,91]:[33])]){
      const url='https://ghareebfence.com/?'+key+'='+clickId(n);
      assert.equal(lastLocation(tab({url})),url);
    }
    for(const bad of [clickId(min-1),clickId(max+1),clickId(min).toUpperCase(),clickId(min).toLowerCase(),
      clickId(min).replace(/\d/g,'x'),clickId(min).replace('_','.')]){
      assert.equal(validAttributionId(key,bad),false);
    }
  }
  const url='https://ghareebfence.com/?gclid='+clickId(40)+'0123456789aZ';
  assert.equal(lastLocation(tab({url})),url);
});

test('paid landing preserves click ID case but drops address, extras and fragment',()=>{
  const url=addressUrl+'&gclid='+clickId(55)+'&other=private#hidden';
  const t=tab({url});
  assert.equal(lastLocation(t),'https://ghareebfence.com/quote/form/?gclid='+clickId(55));
  assert.doesNotMatch(JSON.stringify(t.page.dataLayer),/Example|Road|private|hidden/);
  t.choose(true,false);
  assert.equal(lastLocation(t),'https://ghareebfence.com/quote/form/');
  const refused=tab({url,localStorage:t.page.localStorage});
  assert.equal(lastLocation(refused),'https://ghareebfence.com/quote/form/');
  assert.doesNotMatch(JSON.stringify(refused.page.dataLayer),/gclid|Ca8qZ|Road/);
  assert.equal(lastLocation(tab({url,gpc:true})),undefined);
});

test('only one valid value per Google click key can accompany an approved campaign',()=>{
  const base='https://ghareebfence.com/?utm_campaign=Toledo_Fence';
  const ids='&gclid='+clickId(91)+'&gbraid='+clickId(33)+'&wbraid='+clickId(48);
  const t=tab({url:base+ids+'&fbclid=TestOther123&gfs_campaign_id=1234'});
  assert.equal(lastLocation(t),base+ids);
  t.choose(false,false);
  assert.doesNotMatch(lastLocation(t)||'',/gclid|gbraid|wbraid/);
  for(const key of ['gclid','gbraid','wbraid']){
    const duplicate=tab({url:base+ids+'&'+key+'='+clickId(55)});
    const params=new URL(lastLocation(duplicate)).searchParams;
    assert.equal(params.has(key),false);
    assert.equal(params.size,3);
    for(const bad of ['','123 Example Road','123-Example-Road','419_555_0142','visitor@example.test','a'.repeat(300)]){
      assert.equal(t.page.GFSTrackingPolicy.validAttributionId(key,bad),false);
    }
  }
  assert.equal(lastLocation(tab({url:base+'&gclid=123%20Example%20Road'})),base);
});

test('campaign word list covers local ads, print, social and repair searches',()=>{
  const {eventCampaign}=tab().page.GFSTrackingPolicy;
  for(const name of ['Conquest_Superior-Competitor','remarketing_retargeting','video-reels','brochure_flyer',
    'yardsign_sign_truck','door-hanger_postcard','chatgpt_openai','tiktok_youtube','google_ads',
    'Monroe_Perrysburg_Maumee','Sylvania_Oregon','split_rail_gate','gates-repair-near-me']){
    assert.equal(eventCampaign({utm_campaign:name}).utm_campaign,name);
  }
});

// Drive just the receipt pauses with a virtual clock. The office creates at
// most one document per submission ID, just as the intake function does.
function delayedOffice(t, readyAt, interruptions = []) {
  let ms = 0;
  const ids = new Set(), rows = new Set(), checks = [];
  t.page.setTimeout = (callback, delay) => { ms += delay; queueMicrotask(callback); };
  t.page.fetch = async (url, {body}) => {
    if (url === '/_netlify-forms.html') {
      t.posts.push(body);
      ids.add('web_' + new URLSearchParams(body).get('submission_id'));
      return new Response('');
    }
    const {receipt} = JSON.parse(body);
    checks.push(ms);
    if (ms >= readyAt) for (const id of ids) rows.add(id);
    const problem = interruptions.shift();
    if (problem instanceof Error) throw problem;
    if (problem) return new Response('Busy', {status:problem});
    return rows.has(receipt) ? Response.json({received:receipt}) : Response.json({waiting:receipt},{status:409});
  };
  return {rows, checks, ids, advance: delay => { ms += delay; }};
}

for (const [name, readyAt, interruptions] of [
  ...[1,5,6,7,9,12].map(seconds => [seconds+' seconds',seconds*1000]),
  ['503 then available',0,[503]], ['429 then available',0,[429]], ['HTTP timeout',0,[408]],
  ['offline during lookup',1000,[null,new TypeError('offline')]],
  ['lookup timed out',0,[new DOMException('timeout','TimeoutError')]]
]) test('one submission and one count after '+name, async () => {
  const t=tab(), office=delayedOffice(t,readyAt,interruptions);
  await t.submit();
  t.ready();
  assert.equal(t.posts.length,1);
  assert.equal(office.rows.size,1);
  assert.deepEqual(t.counts(),[1,1,1]);
  if(readyAt===12000)assert.deepEqual(office.checks,[0,600,2100,5100,9100,14100]);
});

test('late confirmation after a note edit checks the original ID before another post', async () => {
  const t=tab(), office=delayedOffice(t,16000);
  const first=await t.page.GFSLeads.submit(quote);
  assert.equal(first.ok,false);
  assert.deepEqual(t.counts(),[0,0,0]);
  assert.match(first.errors[0],/sent.*could not confirm.*\(419\) 214-2107/i);
  assert.doesNotMatch(first.errors[0],/failed/i);
  office.advance(17000);
  const result=await t.page.GFSLeads.submit({...quote,notes:'Please use the side gate.'});
  assert.equal(result.ok,true);
  assert.equal(t.posts.length,1);
  assert.equal(office.rows.size,1);
  assert.equal(result.id,[...office.rows][0]);
  assert.deepEqual(t.counts(),[1,1,1]);
});

test('reload during a lookup confirms and counts once without sending the form again', async () => {
  const receiptDocs=new Map();
  function open(previous) {
    const t = tab({...previous?.page,receiptDocs});
    const {page} = t;
    vm.runInContext(read('public/assets/js/request-flow.js'),page,{filename:'request-flow.js'});
    const finished=Promise.withResolvers();
    const button = {
      textContent:'Send',
      set disabled(value) { this.busy=value; if(!value)finished.resolve(); },
      get disabled() { return this.busy; }
    };
    const message = {classList:{add(){}}};
    const form = {
      parentElement:{insertBefore(){}},
      querySelector: selector => selector === '[type="submit"]' ? button : message
    };
    page.document.createElement = () => ({
      style:{}, setAttribute(){}, appendChild(){}, addEventListener(){}, replaceChildren(){}, querySelectorAll:()=>[]
    });
    page.document.querySelector = selector => selector === '[data-lead-form], #bp-form' ? form : null;
    page.GFSRequestFlow.bindForm(form,'estimate');
    return {...t, form, button, message, finished:finished.promise};
  }
  const first=open();
  const lookup=Promise.withResolvers();
  const post=first.page.fetch;
  first.page.fetch=async (url,options)=>{
    if(url==='/_netlify-forms.html')return post(url,options);
    lookup.resolve(JSON.parse(options.body).receipt);
    return new Promise(()=>{}); // Navigation abandons this response.
  };
  void first.page.GFSLeads.submit(quote,first.page.GFSRequestFlow.optionsFor(first.form));
  const receipt=await lookup.promise;
  assert.equal(first.posts.length,1);
  assert.deepEqual(first.counts(),[0,0,0]);
  const next=open(first);
  const requests=[];
  next.page.fetch=async (url,{body})=>{
    requests.push([url,JSON.parse(body)]);
    return Response.json({received:receipt});
  };
  next.page.document.dispatchEvent(new Event('DOMContentLoaded'));
  assert.equal(next.button.disabled,true);
  await next.finished;
  assert.equal(next.button.disabled,false);
  assert.match(next.message.textContent,/received/);
  assert.deepEqual(requests,[['/.netlify/functions/ballpark-price',{confirm:'estimate',receipt}]]);
  assert.deepEqual(next.counts(),[1,1,1]);
  const last=open(next);
  last.page.document.dispatchEvent(new Event('DOMContentLoaded'));
  last.ready();
  assert.deepEqual(last.counts(),[0,0,0]);
  assert.equal(last.posts.length,0);
  assert.deepEqual([...receiptDocs.keys()],['receipt_'+receipt]);
});

test('an unavailable check before resending never authorizes another post',async()=>{
  const t=tab();
  const office=delayedOffice(t,0,[503,503,503,503,503,503,429]);
  const first=await t.page.GFSLeads.submit(quote);
  assert.equal(first.ok,false);
  assert.equal(office.rows.size,1);
  assert.equal(office.checks.length,6);
  assert.deepEqual(t.counts(),[0,0,0]);
  const edited={...quote,notes:'Please call after four.'};
  const second=await t.page.GFSLeads.submit(edited);
  assert.equal(second.ok,false);
  assert.equal(office.checks.length,7);
  assert.equal(t.posts.length,1);
  assert.deepEqual(t.counts(),[0,0,0]);
  await t.submit(edited);
  assert.equal(t.posts.length,1);
  assert.equal(office.rows.size,1);
  assert.deepEqual(t.counts(),[1,1,1]);
});
