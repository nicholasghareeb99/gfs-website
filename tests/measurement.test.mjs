import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read } from './helpers.mjs';

function storage() {
  const map = new Map();
  return {getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,String(v)), removeItem: k => map.delete(k)};
}
const quote = {name:'Example Visitor', phone:'4195550142', address:'123 Example Road', source:'website', contactMethod:'Call', fenceType:'Wood'};

function tab({localStorage=storage(), sessionStorage=storage(), gpc=false, url='https://ghareebfence.com/quote/form/', owner=false, delayed=false}={}) {
  const events = new EventTarget(), hits=[], tags=[], posts=[];
  if(owner) localStorage.setItem('gfs_owner','1');
  const document = Object.assign(new EventTarget(), {readyState:'loading',referrer:'',cookie:'',title:'Example',
    querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null});
  const page = {document,localStorage,sessionStorage,location:new URL(url),navigator:{globalPrivacyControl:gpc,onLine:true},
    crypto:globalThis.crypto,URL,URLSearchParams,FormData,Blob,File,Response,TextEncoder,AbortSignal,atob,btoa,CustomEvent,console,
    addEventListener:events.addEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events),
    setTimeout:()=>1,clearTimeout(){},fetch:async (_,opts)=>{posts.push(opts.body);return new Response('');}};
  page.window=page;
  const context=vm.createContext(page);
  for(const file of ['tracking-policy','leads','analytics'])
    vm.runInContext(read('public/assets/js/'+file+'.js'),context,{filename:file+'.js'});
  function ready(){
    const write=async doc=>{hits.push(doc);};
    page.GFS_DB={collection:()=>({add:write,doc:()=>({set:write})})};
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
