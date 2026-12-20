// Reserved Netlify event filename: Netlify runs this when a form is submitted and refuses outside callers.
// Netlify verifies event signatures before invoking this event-only function.
// No admin credentials. Existing Firestore create rules still apply.
//
// The default export MUST be a function. Netlify reaches this file in one of two ways:
//  - a Netlify build registers the formSubmitted handler and passes event.data;
//  - a CLI or API deploy has no such registration, so Netlify falls back to the reserved file name and
//    calls the default export with a Request whose JSON body is {payload:{data:{...}}}.
// 16-18 Nov 2026: the default export was an object ({formSubmitted}), the site was deployed through the
// API, and every submission failed with "e.default is not a function": leads stayed in Netlify Forms and
// never reached the office. The function below, with formSubmitted attached, works both ways.
import { careersRecord } from '../lib/careers-intake.mjs';
import { contract as careersContract } from '../../public/assets/js/careers-contract.mjs';
import { estimateForIntake, readPricingProject } from './ballpark-price.mjs';
import { formatRange, parseRange } from '../../public/assets/js/ballpark-pricing-rules.mjs';

const text=(v,n)=>String(v??'').trim().slice(0,n);
const number=(v,max=100000)=>{const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=max?n:0;};
export function intakeRecord(data,now=new Date()){
 if(data&&(data.gfs_contract===careersContract||data.intake_kind==='careers'))return careersRecord(data,now);
 if(!data||String(data['bot-field']??'').trim())return null;
 if(data.gfs_contract!=='gfs-intake-v1')return null;
 if(data.source==='careers')throw Error('Invalid intake source');
 if(!['estimate','ballpark','booking'].includes(data.intake_kind))throw Error('Invalid intake type');
 if(!/^[a-zA-Z0-9_-]{16,80}$/.test(data.submission_id||''))throw Error('Invalid intake reference');
 // Do not turn a truncated click, ad or parent-receipt ID into a different ID.
 // Failed event delivery retains the complete original in Netlify Forms.
 const rawMeta=String(data.meta??'').split(' | ').filter(part=>!/^(?:pricing_project|price_range_shown|estimate_email_opt_in|estimate_email_site_notes)=/.test(part)).join(' | ');
 if(rawMeta.length>30000)throw Error('Intake metadata too large; original submission remains in Netlify Forms for recovery.');
 const record={name:text(data.name,200),phone:text(data.phone,51),email:String(data.email??'').trim().toLowerCase(),address:text(data.address,500),notes:text(data.notes,2000),source:text(data.source,100),createdAt:now.toISOString(),createdAtMs:now.getTime()};
 const phone=record.phone.replace(/[^\d+]/g,'');
 if(record.name.length<2||record.phone.length>50||!/^\+?[\d().\s-]+$/.test(record.phone)||!/^(?:\d{10}|\+?1\d{10}|\+[2-9]\d{9,14})$/.test(phone))throw Error('Invalid contact fields');
 const reach=String(data.best_way_to_reach??'');
 if(reach&&!['Call','Text','Email'].includes(reach))throw Error('Invalid contact preference');
 if((reach==='Email'&&!record.email)||(record.email&&(record.email.length>200||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email))))throw Error('Invalid email');
 const booking=data.intake_kind==='booking';
 if(booking){
  record.meta=rawMeta;
  record.date=text(data.date,30);record.time=String(data.time??'').trim();
  const requestedDate=/^\d{4}-\d{2}-\d{2}$/.test(record.date)?new Date(record.date+'T12:00:00Z'):null;
  if(!requestedDate||!Number.isFinite(requestedDate.getTime())||requestedDate.toISOString().slice(0,10)!==record.date||!record.time||record.time.length>100||!record.address)throw Error('Invalid requested appointment');
 }else{
  Object.assign(record,{status:'new',fenceType:text(data.fenceType,200),fenceStyle:text(data.fenceStyle,200),linearFeet:number(data.linearFeet)||null,height:text(data.height,30),singleGates:number(data.singleGates,100),doubleGates:number(data.doubleGates,100),timeline:text(data.timeline,200),geometry:'',meta:rawMeta});
  if(data.geometry){if(String(data.geometry).length>45000)throw Error('Drawing too large');const g=JSON.parse(data.geometry);const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180;if(!g||!Array.isArray(g.lines)||g.lines.length>100||g.lines.some(line=>!Array.isArray(line)||line.length<2||!line.every(valid))||g.lines.flat().length>3000||(g.gates!==undefined&&(!Array.isArray(g.gates)||g.gates.length>200||g.gates.some(gate=>!valid(gate)||(gate.type!==undefined&&!['walk','drive'].includes(gate.type))))))throw Error('Invalid drawing');record.geometry=JSON.stringify(g);}
  if(data.photo){const receipt=data.photo;const photo=typeof receipt==='string'?receipt:receipt&&typeof receipt==='object'&&typeof receipt.url==='string'?receipt.url:null;if(!photo||photo.length>4000)throw Error('Invalid uploaded photo receipt');let url;try{url=new URL(photo);}catch{throw Error('Invalid uploaded photo receipt');}if(url.protocol!=='https:'||url.username||url.password)throw Error('Invalid uploaded photo receipt');record.photo=url.href;}
 }
 const id='web_'+data.submission_id;
 if (data.intake_kind==='ballpark') {
  const range=parseRange(data.price_range_shown);
  if (range) {
   const rawProject=String(data.pricing_project??'');
   const optedIn=data.source==='ballpark-email-estimate'&&data.estimate_email_opt_in==='yes'
    &&rawProject.length<=8192&&readPricingProject(rawProject,id);
   if (optedIn) {
    const siteNotes=encodeURIComponent(text(data.site_notes,800));
    record.meta=['estimate_email_opt_in=yes','estimate_email_site_notes='+siteNotes,record.meta].filter(Boolean).join(' | ');
   }
   saveEstimate(record,formatRange(range.low,range.high),optedIn?rawProject:'');
  }
 }
 return{id,collection:booking?'bookings':'websiteLeads',record};
}
export function firestoreFields(record){return Object.fromEntries(Object.entries(record).map(([k,v])=>[k,v===null?{nullValue:null}:typeof v==='number'?{doubleValue:v}:{stringValue:String(v)}]));}
// Keep the price in the existing Executive App fields and before long customer
// notes. The encoded metadata carries the exact range for the pricing endpoint.
function saveEstimate(record, range, project='') {
 const fields=[project && 'pricing_project='+encodeURIComponent(project), range && 'price_range_shown='+encodeURIComponent(range)].filter(Boolean);
 if (!fields.length) return;
 const meta=[...fields, record.meta].filter(Boolean).join(' | ');
 if (meta.length > 30000) throw Error('Intake metadata too large; original submission remains in Netlify Forms for recovery.');
 record.meta=meta;
 if (range) record.notes=('Ballpark planning range: '+range+'\n'+record.notes).slice(0,2000);
}

// Time budget (BE-AUDIT M1, Dec 20). Netlify stops this function after about 10 seconds. It used
// to give pricing up to 4.5 s and then try the save three times at up to 5 s each, about 20.5 s in
// the worst case: a slow price lookup or a slow database could get it stopped before the lead was
// saved, and the lead then sat only in Netlify Forms. Now the whole run fits in 8.5 s:
//  - pricing gets at most 2.5 s; if it is slower the lead is saved without a range for office
//    pricing (as it already was when pricing failed);
//  - the save gets what is left: up to 3 s a try, a second try only if it still fits.
// A try that timed out but did reach the database is safe to repeat: the record id comes from the
// submission, so the repeat answers 409 and counts as saved. Nothing extra is sent to anyone.
export const INTAKE_BUDGET_MS=8500, PRICING_BUDGET_MS=2500, SAVE_TRY_MS=3000, MIN_SAVE_TRY_MS=1000;
class TimeUp extends Error{constructor(){super('time budget used');this.name='TimeoutError';}}
// Gives up on a promise after ms even if the network call ignores its abort signal.
function within(promise,ms){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new TimeUp()),Math.max(0,ms));})]).finally(()=>clearTimeout(timer));}

export async function deliverIntake(data,{fetcher=fetch,env=process.env,project=env.GFS_FIREBASE_PROJECT_ID,now=new Date(),pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),clock=Date.now,budgetMs=INTAKE_BUDGET_MS}={}){
 const started=clock(),left=()=>started+budgetMs-clock();
 const intake=intakeRecord(data,now);if(!intake)return{ignored:true};
 if(!project||!/^[a-z][a-z0-9-]{4,62}$/.test(project))throw Error('Set GFS_FIREBASE_PROJECT_ID for this deployment');

 // Server-priced intake uses the same calculator and settings as the price
 // function. Store even an unpriceable lead so the office can follow up.
 const rawProject=String(data.pricing_project??'');
 const pricingRequest=data.intake_kind==='ballpark'&&data.source==='ballpark-quote-tool'&&rawProject.length<=8192&&!data.price_range_shown
  ? readPricingProject(rawProject,intake.id) : null;
 if (pricingRequest) {
  let range='';
  const pricingMs=Math.min(PRICING_BUDGET_MS,Math.max(0,left()-SAVE_TRY_MS));
  try {
   const deadline=AbortSignal.timeout(Math.max(1,pricingMs));
   const pricingFetch=(url,options={})=>fetcher(url,{...options,signal:options.signal?AbortSignal.any([deadline,options.signal]):deadline});
   range=await within(estimateForIntake(pricingRequest,{fetcher:pricingFetch,env,now:Math.floor(now.getTime()/1000)}),pricingMs);
  } catch {
   console.warn('GFS intake '+intake.id+' could not calculate a range in time; saving for office pricing.');
  }
  saveEstimate(intake.record,range,rawProject);
 }

 const url='https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/'+intake.collection+'?documentId='+encodeURIComponent(intake.id);
 const body=JSON.stringify({fields:firestoreFields(intake.record)});
 const delays=[0,250,750];
 let failure='';
 for (const delay of delays) {
  // A retry runs only when it can still finish inside the budget.
  if (delay) {
   if (left()-delay<MIN_SAVE_TRY_MS) { failure+=', no time left to retry'; break; }
   await pause(delay);
  }
  const tryMs=Math.max(1,Math.min(SAVE_TRY_MS,left()));
  let response;
  try {
   response=await within(fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(tryMs),redirect:'error'}),tryMs);
  } catch {
   failure='network error or timeout';
   continue;
  }
  if(response.status===409)return{id:intake.id,duplicate:true};
  if(response.ok)return{id:intake.id,duplicate:false};
  failure='HTTP '+response.status;
  if(response.status<500&&response.status!==408&&response.status!==429)break;
 }
 if(intake.record.source==='careers')throw Error('Careers application could not sync to Firestore. It remains in Netlify Forms for recovery.');
 throw Error('Intake '+intake.id+' could not sync to Firestore ('+failure+'). It remains in Netlify Forms for recovery.');
}
const report=result=>{if(!result.ignored)console.info('GFS intake synced',result.id,result.duplicate?'already present':'created');};
// File-name call (CLI or API deploy): the submission is the JSON body's payload.data.
async function handler(request){
 let body;try{body=await request.json();}catch{return new Response('Bad request',{status:400});}
 const payload=body&&typeof body.payload==='object'&&body.payload?body.payload:null;
 const data=payload?(payload.data&&typeof payload.data==='object'?payload.data:payload.gfs_contract?payload:null):body&&body.data;
 if(!data||typeof data!=='object'){console.warn('GFS intake: unexpected request shape');return new Response('Bad request',{status:400});}
 const result=await deliverIntake(data);
 if(data.gfs_contract!==careersContract)report(result);
 return new Response(null,{status:204});
}
// Registered-handler call (Netlify build): the submission is event.data.
handler.formSubmitted=async event=>{
 const result=await deliverIntake(event.data);
 if(event.data?.gfs_contract!==careersContract)report(result);
};
export default handler;
