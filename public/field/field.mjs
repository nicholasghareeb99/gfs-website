import {presentation} from './presentation.mjs';
import {stage} from './stage.mjs';
import {names,label,heights,exportARModel} from './models.mjs';
import {append,orient,placeAt,squareReturn,atGate,dist,total,validate,lerp} from './layout.mjs';

const $=id=>document.getElementById(id);
const bridge=window.webkit?.messageHandlers?.field;
const paths={
 tap:'M9 12V6a2 2 0 0 1 4 0v6m0-2c2-1 3 0 3 2 2-1 4 0 4 2v3l-2 5H9l-5-7q0-3 3-1l2 2v-4M5 9a6 6 0 1 1 12 0',
 draw:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4M6 15l3 3',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M19 9l3 3-3 3M5 9l-3 3 3 3M9 19l3 3 3-3',
 gate:'M3 4v16M21 4v16M3 7h18v11H3zm1 11L20 7M16 12v2',
 undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',
 ar:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M6 9l6-3 6 3v6l-6 3-6-3zm0 0 6 3 6-3m-6 3v6',
 close:'M5 5l14 14M5 19L19 5', more:'M5 12h.2m6.8 0h.2m6.8 0h.2',
 eye:'M2 12Q12 -2 22 12 12 26 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 tune:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 fit:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5M8 12h8m-4-4v8',
 swing:'M3 3v18m0-15 11-3v12L3 18M21 4v16M8 21q10-1 10-11m-3 3 3-3 2 3',
 camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 plan:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16',
 photo:'M3 4h18v16H3zm0 13 6-6 4 4 3-3 5 5M16 8h.5'
};
function icon(key){
 return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(key==='more'?3.6:1.85)+'"><path d="'+paths[key]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const sample=()=>({style:'Full Cedar Privacy 6ft',height:6,pts:[{x:-5.5,z:-22},{x:4,z:-19},{x:4,z:-27}],gates:[{i:0,t:.48,ft:4}]});
const empty=()=>({...plan,pts:[],gates:[]});
let plan=bridge?{...sample(),pts:[],gates:[]}:sample();
let source=bridge?'native':'sample',mode=bridge?'tap':'move',gateWidth=4,tracking=false,anchored=false;
let placing=null,square=false,keepPhoto=false;
let aligning=false,posed=false,firstStroke=null;
let past=[],future=[],gesture=null,locked=false,stream,photoURL,arURL,notice,swingTicket=0,opened=false;
const setup={height:5,fov:62,horizon:.355,ratio:4/3,light:.98,sun:-55};
const sheet=$('sheet'),content=$('content'),pen=$('pen'),yard=$('yard'),feed=$('feed');
function alertText(msg){
 if(sheet.open){note(msg);return;}
 clearTimeout(notice);$('alert').textContent=msg;$('alert').hidden=false;
 notice=setTimeout(()=>$('alert').hidden=true,3600);
}
function action(title,fn,cls='secondary',detail='',glyph=''){
 const b=document.createElement('button');b.className=cls;
 if(glyph)b.innerHTML=icon(glyph);
 const text=document.createElement('span');text.textContent=title;b.append(text);
 if(detail){const sub=document.createElement('small');sub.textContent=detail;text.append(sub);}
 b.onclick=()=>Promise.resolve().then(fn).catch(e=>alertText(e.message));content.append(b);return b;
}
const note=text=>{const p=document.createElement('p');p.textContent=text;content.append(p);return p;};
function menu(title){
 sheet.querySelector('h2').textContent=title;content.replaceChildren();
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
}
const close=()=>sheet.close();
$('close').onclick=close;
sheet.onclick=e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)close();};
sheet.onclose=()=>{if(arURL){URL.revokeObjectURL(arURL);arURL=null;}};
function failure(msg){
 $('tip').textContent=msg;
 $('more').onclick=()=>location.reload();
}
let scene;
try{scene=stage($('world'),pen);}catch(e){failure('3D needs WebGL. Open in Safari or Chrome and reload.');throw e;}
const types=['Cedar','Treated','Split rail','Vinyl','Aluminum','Chain link'];
const picks=['Full Cedar Privacy 6ft','Standard Privacy 6ft (PT)','4’ cedar split rail','Kingston - White 6ft','Aluminum 3-Rail 4ft','BLK Chain Link 4ft'];
function family(s){
 if(/split.?rail|ranch|horse fence/i.test(s))return 2;
 if(/chain link|galv|\bcl\b/i.test(s))return 5;
 if(/alum|elite|eff-|life.?gard/i.test(s))return 4;
 if(/cedar(?!tone|.tone)/i.test(s)&&!/vinyl|kingston|rockport/i.test(s))return 0;
 return /p\/?t\b|wood|cedartone|pine|lattice top shadowbox|dog ear|treated|board on board|slip.?fence/i.test(s)?1:3;
}
const choiceNames=['Cedar privacy','Treated privacy','Cedar split rail','White vinyl','Three-rail aluminum','Black chain link'];
function title(s){const k=picks.indexOf(s);return k>=0?choiceNames[k]:label(s);}
function swatch(el,s){
 const wood='repeating-linear-gradient(90deg,#fff1 0 1px,transparent 1px 5px,#3211 5px 6px,transparent 6px 10px),linear-gradient(115deg,';
 el.style.background=[wood+'#ddb88a,#a76a3c)',wood+'#d2c497,#9d8e68)',wood+'#efc694,#b47b4b)','linear-gradient(135deg,#f5f3e9,#cbcec6)','repeating-linear-gradient(90deg,#1f2829 0 4px,#647467 4px 11px)','repeating-linear-gradient(45deg,transparent 0 7px,#151d1b 7px 9px),repeating-linear-gradient(-45deg,#758674 0 7px,#151d1b 7px 9px)'][family(s)];
}
const demoControls=presentation($,scene,{choose:styles,picture});
function refresh(){
 const n=plan.pts.length;
 $('source').textContent=({plan:'Plan view',sample:'Sample yard',live:'Camera overlay',photo:'Yard photo',native:'Live AR'})[source];
 $('name').textContent=title(plan.style);
 $('type').textContent=plan.height+' ft high · '+(plan.gates.length?plan.gates.length+' gate'+(plan.gates.length>1?'s':''):'No gates');
 swatch($('swatch'),plan.style);
 swatch($('demoTile'),plan.style);
 $('demoTitle').textContent=title(plan.style);
 $('demoStyle').setAttribute('aria-label','Change style, currently '+title(plan.style));
 $('feet').textContent=(+total(plan.pts).toFixed(1))+' ft';
 $('counter').textContent='Est. length';
 $('undo').disabled=!past.length;
 $('swing').hidden=!plan.gates.length;
 $('swing').setAttribute('aria-pressed',String(opened));
 $('fit').hidden=source!=='plan';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
 $('choices').replaceChildren();
 if(mode==='tap'&&n>=2&&!aligning){
   const b=document.createElement('button');
   b.id='square';b.textContent='90° snap '+(square?'on':'off');
   b.setAttribute('aria-pressed',String(square));b.onclick=()=>{square=!square;refresh();};
   $('choices').append(b);
 }
 if(mode==='gate')for(const ft of [4,10]){
   const b=document.createElement('button');b.textContent=ft===4?'4 ft walk':'10 ft double';
   b.setAttribute('aria-pressed',String(gateWidth===ft));b.onclick=()=>{gateWidth=ft;refresh();};$('choices').append(b);
 }
 let tip={tap:n?'Tap the ground for the next post':'Tap the ground for the first post',draw:'Trace the fence line on the ground',move:'Drag a post base to adjust the line',gate:'Tap the line to add or remove a gate'}[mode];
 const hidden=source==='native'&&(!tracking||!anchored||!posed);
 $('world').style.opacity=pen.style.opacity=hidden?'0':'1';
 if(source==='native'&&!tracking)tip='Move slowly and scan a patch of ground';
 else if(source==='native'&&!anchored)tip=mode==='draw'&&!n?'Start drawing on a flat patch of ground':'Tap the ground to anchor the first post';
 else if(source==='native'&&aligning)tip='Tap along the direction of the first run';
 else if(!n&&mode==='move')tip='Use Tap or Draw to start a fence';
 else if(source==='live')tip='Fixed view · Freeze the camera before moving';
 else if(source==='plan'&&mode==='move')tip='Drag a point or move the plan';
 if(placing)tip=placing.origin?'Tap along the first run to turn the fence':'Tap the ground for the first post';
 $('tip').textContent=tip;
}
function commit(next,{reset=false,history=true}={}){
 try{
  validate(next);scene.set(next);
 }catch(e){alertText(e.message);return false;}
 if(reset){past=[];future=[];}
 else if(history){past.push(plan);past=past.slice(-40);future=[];}
 plan=next;
 if(!next.gates.length){opened=false;swingTicket++;scene.gates(0);}
 refresh();return true;
}
function travel(from,to){
 if(!from.length)return;
 const old=plan;
 if(commit(from.at(-1),{history:false})){from.pop();to.push(old);refresh();}
}
$('undo').onclick=()=>travel(past,future);
$('fit').onclick=()=>scene.fit(plan.pts);
$('swing').onclick=()=>{
 opened=!opened;refresh();const ticket=++swingTicket,start=performance.now();
 const frame=now=>{
  if(ticket!==swingTicket)return;
  let u=Math.min(1,(now-start)/850);u=u*u*(3-2*u);
  scene.gates(opened?u:1-u);
  if(u<1)requestAnimationFrame(frame);
 };
 requestAnimationFrame(frame);
};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
 mode=b.dataset.mode;refresh();
});
function present(value){
 if(value&&source==='native'&&(!tracking||!posed||aligning))return alertText('Finish placing the fence first.');
 if(value&&plan.pts.length<2)return alertText('Add two posts to present a fence.');
 demoControls.show(value,source!=='plan');
}
$('show').onclick=()=>present(true);
$('back').onclick=()=>present(false);
function clearLine(){
 if(commit(empty())){aligning=false;mode='tap';refresh();}close();
}
function beginPlacement(){
 if(plan.pts.length<2)return;
 cancel();placing={origin:null};
 $('field').classList.add('placing');$('cancelPlace').hidden=false;
 scene.placing(true);close();refresh();
}
function finishPlacement(){
 placing=null;cancel();scene.placing(false);
 $('field').classList.remove('placing');$('cancelPlace').hidden=true;
 mode='move';refresh();
}
$('cancelPlace').onclick=()=>{finishPlacement();use('plan');};
const here=e=>scene.point(e.clientX,e.clientY);
function tapPoint(p){
 return square&&mode==='tap'?squareReturn(plan.pts,p):p;
}
function nearest(e){
 let best=30,index=-1;
 plan.pts.forEach((p,i)=>{
   const q=scene.pixel(p);if(!q)return;
   const n=Math.hypot(q.x-e.clientX,q.y-e.clientY);if(n<best){best=n;index=i;}
 });return index;
}
pen.onpointerdown=async e=>{
 e.preventDefault();
 if(!e.isPrimary||locked||firstStroke||!$('back').hidden)return;
 if(source==='native'){
  if(!tracking)return alertText('Scan the ground until tracking is ready.');
  if(!anchored){
    if(mode==='draw'&&!plan.pts.length){
      pen.setPointerCapture(e.pointerId);
      firstStroke={id:e.pointerId,samples:[],ended:false};
    }
    locked=true;
    try{
      const ok=await bridge.postMessage({op:'anchor',x:e.clientX/innerWidth,y:e.clientY/innerHeight});
      if(!ok)return alertText('No horizontal surface here. Try textured ground closer to you.');
      if(background!=='native')return;
      anchored=true;posed=false;aligning=plan.pts.length>1;
      const pts=aligning?orient(plan.pts):[{x:0,z:0}];
      commit({...plan,pts},{reset:true});
      if(!aligning&&mode!=='draw')mode='tap';
      refresh();
    }catch(error){alertText('Try the ground again.');}finally{locked=false;if(!anchored)firstStroke=null;}
    return;
  }
 }
 if(source==='native'&&!posed)return;
 const p=here(e);
 if(!p)return alertText('Aim lower, toward nearby ground.');
 if(placing){
   if(!placing.origin){placing.origin=p;scene.preview([p]);refresh();return;}
   pen.setPointerCapture(e.pointerId);
   gesture={id:e.pointerId};return;
 }
 if(source==='native'&&aligning){
   if(Math.hypot(p.x,p.z)<1.5)return alertText('Pick a direction farther from the first post.');
   aligning=false;mode='move';
   commit({...plan,pts:orient(plan.pts,p)},{reset:true});return;
 }
 const i=nearest(e);
 if(mode==='move'&&i<0&&source!=='plan')return alertText('Drag a white dot at the foot of a post.');
 pen.setPointerCapture(e.pointerId);
 gesture={id:e.pointerId,points:[p],i,last:p,x:e.clientX,y:e.clientY};
 if(mode==='tap'&&plan.pts.length)scene.preview([plan.pts.at(-1),tapPoint(p)]);
 if(mode==='draw')scene.preview(plan.pts.length?[plan.pts.at(-1),p]:[p]);
};
// A native raycast returns asynchronously. Buffer the start of a finger
// stroke until the camera matrix is relative to that new ground anchor.
function beginStroke(){
 if(!firstStroke)return;
 const {id,samples,ended}=firstStroke;
 firstStroke=null;
 const origin={x:0,z:0};
 gesture={id,points:[origin],i:0,last:origin};
 for(const e of samples)pen.onpointermove(e);
 if(ended&&samples.length)pen.onpointerup(samples.at(-1));
}
pen.onpointermove=e=>{
 if(firstStroke?.id===e.pointerId){
   if(firstStroke.samples.length<600)firstStroke.samples.push(e);
   return;
 }
 if(!gesture||e.pointerId!==gesture.id)return;
 const p=here(e);if(!p)return;
 const a=gesture;
 if(placing){
   if(dist(placing.origin,p)>=1.5)scene.preview(placeAt(plan.pts,placing.origin,p));
   return;
 }
 if(mode==='draw'&&dist(a.points.at(-1),p)>.2&&a.points.length<600){
   a.points.push(p);scene.preview(plan.pts.length?[plan.pts.at(-1),...a.points]:a.points);
 }else if(mode==='move'){
   if(a.i<0){scene.pan(a.last.x-p.x,a.last.z-p.z);return;}
   const copy=plan.pts.slice();copy[a.i]=p;scene.preview(copy);
 }else if(mode==='tap'&&plan.pts.length)scene.preview([plan.pts.at(-1),tapPoint(p)]);
 a.last=p;
};
function cancel(){firstStroke=null;gesture=null;scene.preview([]);}
pen.onpointercancel=()=>{cancel();if(placing?.origin)scene.preview([placing.origin]);};
pen.onpointerup=e=>{
 if(firstStroke?.id===e.pointerId){
   firstStroke.samples.push(e);firstStroke.ended=true;return;
 }
 const a=gesture;if(!a||a.id!==e.pointerId)return;
 cancel();
 const p=here(e);
 if(placing){
   try{
    if(!p)throw Error('Aim lower, toward nearby ground.');
    const pts=placeAt(plan.pts,placing.origin,p);
    if(commit({...plan,pts}))finishPlacement();
   }catch(err){scene.preview([placing.origin]);alertText(err.message);}
   return;
 }
 if(!p)return;
 if(source==='native'&&!tracking)return alertText('Tracking paused. Scan the ground again.');
 if(mode==='move'){
   if(a.i<0)return;
   const pts=plan.pts.slice();pts[a.i]=p;commit({...plan,pts});
 }else if(mode==='gate'){
   try{commit({...plan,gates:atGate(plan.pts,plan.gates,p,gateWidth)});}catch(err){alertText(err.message);}
 }else{
   if(mode==='tap'&&!plan.pts.length&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>14)return;
   const pts=append(plan.pts,mode==='draw'?[...a.points,p]:[tapPoint(p)]);
   if(pts.length===plan.pts.length)return alertText('Move a little farther from the last post.');
   commit({...plan,pts});
 }
};
pen.onwheel=e=>{if(source==='plan'){e.preventDefault();scene.zoom(e.deltaY>0?1.12:.89);}};
function styles(){
 menu('Fence styles');
 content.innerHTML='<input id="search" type="search" placeholder="Search all '+names.length+' styles" aria-label="Find a style"><div id="quick"></div><div id="results"></div>';
 let selected=-1;
 const quick=$('quick'),results=$('results');
 const ordered=[...new Set([...picks,...names])];
 function list(){
  results.replaceChildren();
  [...quick.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(selected===i-1)));
  const words=$('search').value.trim().toLowerCase().split(/\s+/);
  for(const s of ordered){
    if(selected>=0&&family(s)!==selected)continue;
    if(!words.every(x=>(label(s)+' '+title(s)+' '+s).toLowerCase().includes(x)))continue;
    const b=document.createElement('button');b.className='list';
    const tile=document.createElement('span');tile.className='tile';swatch(tile,s);
    const text=document.createElement('span');text.textContent=label(s);
    b.setAttribute('aria-pressed',String(s===plan.style));
    b.append(tile,text);
    b.onclick=()=>{if(commit({...plan,style:s,height:heights(s)[0]}))close();};
    results.append(b);
  }
  if(!results.childElementCount)results.textContent='No matches. Try another finish or choose All.';
  results.scrollTop=0;
 }
 ['All',...types].forEach((t,i)=>{const btn=document.createElement('button');btn.textContent=t;btn.onclick=()=>{selected=i-1;list();};quick.append(btn);});
 $('search').oninput=list;list();
 const options=heights(plan.style);
 if(options.length>1)for(const h of options)action(h+' ft high',()=>{if(commit({...plan,height:h}))close();},'list');
}
$('material').onclick=styles;
function stopCamera(){
 stream?.getTracks().forEach(t=>t.stop());stream=null;feed.srcObject=null;
}
const demo=yard.src;
let background=source;
function use(next){
 cancel();source=next;
 if(next!=='plan')background=next;
 feed.hidden=next!=='live';yard.hidden=!['sample','photo'].includes(next);
 scene.use(source,setup);
 if(next==='plan')scene.fit(plan.pts);
 refresh();
}
function resetScene(next,layout){
 aligning=false;posed=false;
 if(bridge&&background==='native'&&next!=='native')bridge.postMessage({op:'pause'});
 if(next!=='live')stopCamera();
 if(photoURL&&next!=='photo'){URL.revokeObjectURL(photoURL);photoURL=null;}
 mode=layout.pts.length?'move':'tap';
 opened=false;swingTicket++;scene.gates(0);
 commit(layout,{reset:true});
 use(next);close();
}
async function startScan(layout){
 try{
   await bridge.postMessage({op:'start'});
   anchored=false;tracking=false;
   resetScene('native',layout);
 }catch{
   menu('Ground tracking unavailable');
   note('Use an ARKit-capable iPhone and allow camera access in Settings. You can also draw in plan view.');
   action('Open plan view',()=>{background='sample';resetScene('plan',layout);},'primary');
 }
}
async function live(keep=false){
 if(bridge){
   await startScan(empty());return;
 }
 try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error();
   stopCamera();
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false});
   feed.srcObject=stream;await feed.play();
   setup.ratio=feed.videoWidth/feed.videoHeight;setup.horizon=.4;
   resetScene('live',keep?plan:empty());
   if(keep)beginPlacement();
 }catch{
   stopCamera();
   menu('Camera unavailable');
   note('Allow camera access in Safari or Chrome, or pick a yard photo instead.');
   action('Choose a photo',()=>choosePhoto(keep),'primary');
 }
}
function freeze(){
 const c=document.createElement('canvas');
 c.width=feed.videoWidth;c.height=feed.videoHeight;
 c.getContext('2d').drawImage(feed,0,0);
 c.toBlob(b=>{if(b&&stream)loadPhoto(b,true,true);},'image/jpeg',.95);
}
function choosePhoto(keep){
 keepPhoto=keep;$('photoFile').click();
}
async function loadPhoto(file,keep=false,freezeView=false){
 const url=URL.createObjectURL(file);
 const test=new Image();test.src=url;
 try{await test.decode();}catch{URL.revokeObjectURL(url);alertText('Choose a JPEG or PNG photo.');return;}
 if(photoURL)URL.revokeObjectURL(photoURL);
 photoURL=url;yard.src=url;setup.ratio=test.naturalWidth/test.naturalHeight;
 if(!freezeView)setup.horizon=.4;
 const reorient=keep&&(!freezeView||!!placing);
 if(placing)finishPlacement();
 resetScene('photo',keep?plan:empty());
 if(reorient)beginPlacement();
}
$('photoFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadPhoto(f,keepPhoto);};
function sources(){
 menu('View');
 if(source==='live')action('Freeze this view',freeze,'primary');
 if(source!=='plan')action('Plan view',()=>{use('plan');close();},'list','Edit this layout from above.','plan');
 else action('Return to '+({sample:'sample yard',photo:'yard photo',live:'camera',native:'live AR'})[background],()=>{use(background);close();},'list',null,'eye');
 if(plan.pts.length>1){
   if(background!=='native')action('Reposition in this view',()=>{use(background);beginPlacement();},'list','Tap the first post, then the direction. Lengths and gates stay fixed.','move');
   action('Place on a yard photo',()=>choosePhoto(true),'list','Keep this fence and choose a picture.','photo');
   if(!bridge&&background!=='live')action('Place on camera',()=>live(true),'list','Keep the phone still. Freeze once placed.','camera');
 }
 note('Start fresh below. Save your current line first if you want to keep it.');
 action(bridge?'Scan a new yard':'Camera overlay',live,'list',bridge?'Find the ground and walk around the fence.':'Keep the phone still or freeze the view. No walking tracking in Safari.','camera');
 action('Yard photo',()=>choosePhoto(false),'list','Use a photo from this device.','photo');
 action('Sample yard',()=>{
  Object.assign(setup,{ratio:4/3,horizon:.355,height:5,fov:62,light:.98,sun:-55});yard.src=demo;
  resetScene('sample',sample());
 },'list','Try a cedar corner and a walk gate.','gate');
}
$('source').onclick=sources;
function tune(){
 menu(source==='plan'?'Plan scale':'View settings');
 if(source==='plan'){
   action('Zoom in',()=>scene.zoom(.75),'list');action('Zoom out',()=>scene.zoom(1.33),'list');
   action('Fit the fence',()=>scene.fit(plan.pts),'list');
   note('With Move selected, drag the background to pan.');return;
 }
 if(source!=='native'){
  note('Estimates assume level ground. Set the camera height and align the horizon for this view.');
  const horizon=document.createElement('div');horizon.style.cssText='position:fixed;left:0;right:0;z-index:2;border-top:2px dashed white;pointer-events:none;filter:drop-shadow(0 1px 1px black)';
  $('field').append(horizon);sheet.addEventListener('close',()=>horizon.remove(),{once:true});
  horizon.style.top=setup.horizon*100+'%';
  range('Horizon','horizon',.05,.8,.005,v=>Math.round(v*100)+'%',()=>horizon.style.top=setup.horizon*100+'%');
  range('Camera height','height',2,8,.1,v=>v.toFixed(1)+' ft');
  range('Vertical field of view','fov',28,105,1,v=>v+'°');
 }
 range('Sun direction','sun',-180,180,5,v=>v+'°');
 range('Exposure','light',.6,1.65,.05,v=>Math.round(v*100)+'%');
 action('Done',close,'primary');
}
function range(text,key,min,max,step,format,onchange){
 const l=document.createElement('label');l.textContent=text;
 const o=document.createElement('output');o.textContent=format(setup[key]);
 const input=document.createElement('input');Object.assign(input,{type:'range',min,max,step,value:setup[key]});
 input.oninput=()=>{setup[key]=+input.value;o.textContent=format(setup[key]);scene.use(source,setup);onchange?.();};
 l.append(o,input);content.append(l);
}
$('tune').onclick=tune;
$('length').onclick=()=>{
 menu('Run lengths');
 if(plan.pts.length<2){note('Set two posts to make the first run.');return;}
 note('Edit a length in feet to move that end and all following points. Verify dimensions on site.');
 const form=document.createElement('form');content.append(form);
 const inputs=plan.pts.slice(1).map((p,i)=>{
   const l=document.createElement('label');l.textContent='Run '+(i+1)+' · ft';
   const el=document.createElement('input');
   Object.assign(el,{type:'number',min:1.5,max:400,step:'any',required:true,value:dist(p,plan.pts[i]).toFixed(2)});
   l.append(el);form.append(l);return el;
 });
 const submit=document.createElement('button');submit.textContent='Apply lengths';submit.className='primary';form.append(submit);

 form.onsubmit=e=>{
   e.preventDefault();const pts=[plan.pts[0]];
   for(const [i,input] of inputs.entries()){
     const a=plan.pts[i],b=plan.pts[i+1],q=lerp(a,b,+input.value/dist(a,b));
     pts.push({x:pts[i].x+q.x-a.x,z:pts[i].z+q.z-a.z});
   }
   if(commit({...plan,pts})){if(source==='plan')scene.fit(pts);close();}
 };
};
const storage='ghareeb.field.layout.v1';
function save(){
 try{localStorage.setItem(storage,JSON.stringify(plan));close();alertText('Layout saved on this device.');}
 catch{note('Device storage is unavailable.');}
}
function more(){
 menu('Project');
 action('New fence line',clearLine,'list','Clear the layout. Undo restores it.','draw');
 action('Save layout',save,'list','Replaces the last saved layout. No photo or location is stored.','plan');
 try{
   const stored=JSON.parse(localStorage.getItem(storage));
   if(stored&&names.includes(stored.style)&&heights(stored.style).includes(stored.height)){
     validate(stored);
     action('Open saved plan',()=>{
       if(bridge)return openSaved(stored);
       if(commit(stored)){mode='move';use('plan');close();}
     },'list',title(stored.style)+' · '+total(stored.pts).toFixed(1)+' ft');
   }
 }catch{}
 if(future.length)action('Redo',()=>{travel(future,past);close();},'list');
 action('Presentation view',()=>{close();present(true);},'list','Hide dimensions and controls.','eye');
 action('Save a picture',picture,'list','A clean view without editing tools.','camera');
 if(source==='live')action('Freeze this view',freeze,'list');
 if(!bridge)note('On iPhone, use Safari’s Share menu to add Field AR to your Home Screen.');
}
function openSaved(stored){
 // A prior session has no valid physical origin. Never reuse its position as a tracked anchor.
 menu('Saved plan');
 note('The earlier ground position is no longer tracked. This opens the plan for editing and AR placement as a single model.');
 action('Open in plan view',()=>{
   if(bridge)bridge.postMessage({op:'pause'});
   background='sample';yard.src=demo;setup.ratio=4/3;
   mode='move';commit(stored,{reset:true});use('plan');close();
 },'primary');
}
let capturing=false;
async function picture(){
 if(capturing)return;
 capturing=true;
 const split=demoControls.split;
 try{
   let image=source==='plan'?null:source==='live'?feed:yard;
   if(source==='native'){
     if(!posed||!tracking||aligning)throw Error('Place the fence before taking a picture.');
     const still=await bridge.postMessage({op:'capture'});
     image=new Image();image.src='data:image/jpeg;base64,'+still.jpeg;
     await image.decode();
     if(source!=='native'||!posed||!tracking||Math.abs(image.naturalWidth/image.naturalHeight-innerWidth/innerHeight)>.01)
       throw Error('Hold your phone steady and try again.');
     scene.pose(still);
   }
   const canvas=scene.capture(image,split);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
   if(!blob)throw Error('Picture unavailable. Try again.');
   menu('Presentation photo');
   const preview=document.createElement('img'),url=URL.createObjectURL(blob);
   preview.src=url;preview.alt='Fence presentation';preview.style.width='100%';preview.style.maxHeight='50dvh';preview.style.objectFit='contain';content.append(preview);
   const file=new File([blob],'Ghareeb-fence.jpg',{type:blob.type});
   if(bridge){
     action('Share picture',async()=>{
       const data=await new Promise((resolve,reject)=>{
         const reader=new FileReader();reader.onerror=()=>reject(Error('Image unavailable.'));
         reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);
       });
       return bridge.postMessage({op:'share',jpeg:data.split(',')[1]});
     },'primary');
   }else{
     if(navigator.canShare?.({files:[file]}))action('Share picture',async()=>{
       try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')throw e;}
     },'primary');
     const link=document.createElement('a');link.href=url;link.download=file.name;link.textContent='Download picture';link.className='button secondary';content.append(link);
   }
   sheet.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
 }catch(e){alertText(e.message||'Picture unavailable. Try again.');}
 finally{capturing=false;}
}
$('more').onclick=more;
$('ar').onclick=()=>{
 menu('Augmented reality');
 if(bridge){
   if(source==='native')action('Present in AR',()=>{close();present(true);},'primary');
   else if(background==='native')action('Return to tracked yard',()=>{use('native');close();},'primary');
   action('New ground scan',live,'list','Start with an empty yard. Tap a level surface to set the first post.','ar');
   if(plan.pts.length>1)
     action('Place this layout',()=>startScan(plan),'primary');
   return;
 }
 if(plan.pts.length>1){
   note('On iPhone, place this layout at actual size in Apple Quick Look. The first point and direction are set again in AR.');
   action('Prepare layout for AR',prepare,'primary');
   action('Place on a yard photo',()=>choosePhoto(true),'list','Preview this layout over a picture from your phone.','photo');
 }
 action('Camera overlay',live,'list','Starts a new line from a fixed camera position.','camera');
 action('Choose a yard photo',()=>choosePhoto(false),'list','Starts a new line on a still picture.','photo');
 note('Walk-around editing with ground tracking requires the native iPhone app.');
};
async function prepare(){
 const fence=scene.group;
 menu('Preparing AR');
 const status=note('Building a true-size model…');
 try{
  const result=await exportARModel(fence,{gate:plan.gates.length?'tap':'current',isCurrent:()=>sheet.open&&status.isConnected});
  if(!sheet.open||!status.isConnected)return;
  arURL=URL.createObjectURL(result.blob);
  status.textContent=title(plan.style)+' · '+total(plan.pts).toFixed(1)+' ft · '+(result.blob.size/1e6).toFixed(1)+' MB';
  const link=document.createElement('a');link.href=arURL+'#allowsContentScaling=0';link.rel='ar';link.className='button primary';
  const icon=new Image(24,24);icon.src='../showroom/icon-192.png';icon.alt='';link.append(icon,'View in Apple AR');
  if(link.relList.supports?.('ar'))content.append(link);
  const dl=document.createElement('a');dl.href=arURL;dl.download='Ghareeb-layout.usdz';dl.className='button secondary';dl.textContent='Download USDZ';content.append(dl);
 }catch(e){status.textContent='This layout could not be exported. Try a shorter fence. '+e.message;}
}
window.fieldPose=data=>{
 if(source!=='native')return;
 if(data.tracking!==tracking){
   tracking=data.tracking;
   if(!tracking){posed=false;if(!firstStroke)cancel();if(!$('back').hidden)present(false);}
   refresh();
 }
 if(anchored&&data.tracking&&data.viewMatrix){
   scene.pose(data);
   if(!posed){posed=true;refresh();beginStroke();}
 }
};
window.fieldReset=()=>{
 if(background==='native'){
   cancel();present(false);anchored=tracking=posed=aligning=false;refresh();
   alertText('Tracking restarted. Place your first post again.');
 }
};
window.addEventListener('pagehide',()=>{if(stream)stopCamera();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)freeze();});
scene.use(source,setup);commit(plan,{reset:true});use(source);
if(bridge)startScan(plan);
window.fieldFailed=()=>{
 if(background!=='native')return;
 window.fieldReset();
 background='sample';use('plan');
 menu('Ground tracking paused');
 note('Your layout is still here. Check camera access and use AR to place it again.');
 action('Continue in plan view',close,'primary');
};
