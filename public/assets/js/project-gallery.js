/* Searchable installation archive; all photo links remain usable without JS. */
(()=>{
 'use strict';
 const grid=document.querySelector('#gallery-grid');if(!grid)return;
 const cards=[...grid.querySelectorAll('.gallery-item')],chips=[...document.querySelectorAll('[data-gfilter]')];
 const controls=document.querySelector('[data-gallery-controls]'),more=document.querySelector('[data-gallery-more]');if(!controls||!more)return;
 controls.hidden=false;const search=controls.querySelector('input'),status=controls.querySelector('p');
 let material='all',limit=18,active=cards;
 const clear=document.createElement('button');
 clear.type='button';
 clear.className='btn btn-outline btn-sm';
 clear.textContent='Clear search';
 status.after(clear);
 clear.addEventListener('click',()=>{
  search.value='';
  limit=18;
  render();
  search.focus();
 });

 // Keep the search in this history entry, out of the URL and analytics.
 const saved=history.state?.gallery;
 if(saved && chips.some(chip=>chip.dataset.gfilter===saved.material)){
  material=saved.material;
  search.value=saved.search;
  limit=saved.limit;
 }
 function remember(link){
  const photo=link?.closest('.gallery-item');
  const place=photo?{index:cards.indexOf(photo),top:link.getBoundingClientRect().top}:null;
  try{
   history.replaceState({...history.state,gallery:{material,search:search.value,limit,place,scroll:scrollY}},'');
  }catch{ /* The browser can still restore its own scroll position. */ }
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if(link && link.target!=='_blank')remember(link);
 },true);
 window.addEventListener('pageshow',event=>{
  if(!saved || event.persisted || location.hash)return;
  requestAnimationFrame(()=>{
   const link=cards[saved.place?.index]?.querySelector('.photo-price');
   if(link){
    link.focus({preventScroll:true});
    window.scrollBy({top:link.getBoundingClientRect().top-saved.place.top,behavior:'instant'});
   }else window.scrollTo({top:saved.scroll,behavior:'instant'});
  });
 });
 // Each photo gets a "Price this style" link that opens the ballpark tool on that material.
 const priceMaterial={vinyl:'vinyl',cedar:'cedar',wood:'wood',aluminum:'aluminum',chainlink:'chainlink',splitrail:'split-rail'};
 const materialLabel={vinyl:'Vinyl',cedar:'Cedar',wood:'Wood',aluminum:'Aluminum',chainlink:'Chain link',splitrail:'Split rail'};
 cards.forEach(card=>{
  const key=card.dataset.type, material=priceMaterial[key];
  if(!material||card.querySelector('.photo-price'))return;
  const link=document.createElement('a');
  link.className='photo-price';
  link.href='/quote/ballpark/?material='+material;
  link.textContent='Estimate →';
  link.setAttribute('aria-label','Estimate '+(card.querySelector('img')?.alt||material));
  const footer=document.createElement('div');
  footer.className='project-meta';
  footer.append(materialLabel[key],link);
  card.append(footer);
 });
 const editing=()=>document.body.classList.contains('editing')||document.body.classList.contains('edit-mode')||document.documentElement.classList.contains('edit-mode');
 function render(){
  const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  active=cards.filter(card=>(material==='all'||card.dataset.type===material)&&terms.every(term=>((card.querySelector('.gallery-item-tag')?.textContent||'')+' '+(materialLabel[card.dataset.type]||'')+' '+card.querySelector('img')?.alt).toLowerCase().includes(term)));
  cards.forEach(card=>card.hidden=!editing()&&(!active.includes(card)||active.indexOf(card)>=limit));
  const shown=editing()?cards.length:Math.min(limit,active.length);
  status.textContent=active.length?`${shown} of ${editing()?cards.length:active.length} photos`:'No photos match.';
  clear.hidden=active.length>0 || !terms.length;
  const remaining=Math.min(18,active.length-shown);more.hidden=editing()||shown>=active.length;more.textContent=`Show ${remaining} more photo${remaining===1?'':'s'}`;
  chips.forEach(chip=>{const yes=chip.dataset.gfilter===material;chip.setAttribute('aria-pressed',String(yes));});
 }
 chips.forEach(chip=>chip.addEventListener('click',()=>{material=chip.dataset.gfilter;limit=18;render();}));
 search.addEventListener('input',()=>{limit=18;render();});
 more.addEventListener('click',()=>{const first=active[limit];limit+=18;render();first?.querySelector('a')?.focus({preventScroll:true});});
 new MutationObserver(render).observe(document.body,{attributes:true,attributeFilter:['class']});render();
 if(typeof HTMLDialogElement==='undefined')return;
 const dialog=document.createElement('dialog');dialog.className='catalogue-viewer';dialog.setAttribute('aria-label','Our installation photos');dialog.setAttribute('data-gfs-protected','');
 dialog.innerHTML='<div class="catalogue-viewer-bar"><span aria-live="polite"></span><button type="button" data-close autofocus>Close ×</button></div><figure><img alt=""><figcaption></figcaption></figure><div class="catalogue-viewer-nav"><button type="button" data-prev>← Previous</button><button type="button" data-next>Next →</button><a href="#" target="_blank" rel="noopener">Open full image</a></div>';
 document.body.append(dialog);let index=0,opener=null,overflow='';
 function show(){const card=active[index],img=card.querySelector('img'),link=card.querySelector('a');const src=img.getAttribute('src');const full=src===img.dataset.photoThumbnail&&img.dataset.photoOriginal?img.dataset.photoOriginal:src?.includes('-thumb.webp')&&link.href.includes(src.replace('-thumb.webp','.webp'))?link.href:(src||link.href);dialog.querySelector('img').src=full;dialog.querySelector('img').alt=img.alt;const caption=dialog.querySelector('figcaption');caption.textContent=card.querySelector('.gallery-item-tag')?.textContent.trim()||'';caption.hidden=!caption.textContent;dialog.querySelector('a').href=full;dialog.querySelector('span').textContent=`Photo ${index+1} of ${active.length}`;dialog.querySelectorAll('[data-prev],[data-next]').forEach(b=>b.disabled=active.length<2);}
 const step=d=>{index=(index+d+active.length)%active.length;show();};
 grid.addEventListener('click',event=>{const link=event.target.closest('.gallery-item a');if(!link||link.classList.contains('photo-price')||editing()||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const i=active.indexOf(link.closest('.gallery-item'));if(i<0)return;event.preventDefault();index=i;opener=link;overflow=document.body.style.overflow;show();document.body.style.overflow='hidden';dialog.showModal();});
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.querySelector('[data-prev]').onclick=()=>step(-1);dialog.querySelector('[data-next]').onclick=()=>step(1);
 dialog.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();step(event.key==='ArrowRight'?1:-1);}});
 dialog.addEventListener('close',()=>{document.body.style.overflow=overflow;opener?.focus({preventScroll:true});});
})();
