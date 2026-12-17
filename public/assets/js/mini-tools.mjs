import {examples} from './fence-tours.mjs';

export function footage(width,depth,sides) {
  return sides.reduce((feet,side)=>feet+(['back','front'].includes(side)?width:depth),0);
}

// Looking across two rows of staggered boards, one gap slides past the other.
// The effective opening repeats every pitch. Illustration only, not a product spec.
export function sightline(angle) {
  const pitch=90, gap=39, shift=36*Math.tan(Math.max(0,Math.min(60,angle))*Math.PI/180);
  const distance=Math.abs(pitch/2 - shift%pitch);
  return {shift, opening:Math.max(0,gap-distance)};
}

function frame(root,tag,title,intro,stage,actions) {
  root.innerHTML=`<div class="mini-inner"><div class="mini-heading"><span>${tag}</span><h2 id="mini-title">${title}</h2><p>${intro}</p></div>
    <div class="mini-stage">${stage}</div><div class="mini-actions">${actions}</div></div>`;
  root.setAttribute('aria-labelledby','mini-title');
  return selector=>root.querySelector(selector);
}

function range(id,label,value,min,max,unit) {
  return `<label class="mini-range">${label}<output for="${id}">${value}${unit}</output>
    <input id="${id}" type="range" value="${value}" min="${min}" max="${max}"></label>`;
}

function size(root) {
  const names=['left','back','right','front'];
  const find=frame(root,'Quick measure','How much fence do you need?',
    'Set the size of a rectangular area. Tap the outline or the buttons to choose which sides to fence.',
    `<svg viewBox="0 0 480 340" role="img" aria-label="Overhead layout with selected fence runs in dark blue">
      <defs><pattern id="m-lawn" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="24" height="24" fill="#d2deb8"/><rect width="12" height="24" fill="#cad8ad"/></pattern></defs>
      <rect width="480" height="340" fill="#f1ede2"/>
      <g class="mini-drawing"></g>
      <g fill="#2c6258">${[[37,54,24],[59,97,17],[439,251,23],[412,290,14],[32,298,25]].map(([x,y,r])=>`<circle cx="${x+4}" cy="${y+8}" r="${r}" fill="#0001"/><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x-5}" cy="${y-5}" r="${r*.76}" fill="#588169"/>`).join('')}</g>
    </svg>`,
    range('mini-width','Width',60,10,250,' ft')+range('mini-depth','Depth',40,10,250,' ft')+
    `<div class="mini-pills" role="group" aria-label="Sides to fence">${names.map(n=>`<button type="button" aria-pressed="${n!=='front'}" data-side="${n}">${n[0].toUpperCase()+n.slice(1)}</button>`).join('')}</div>
    <p class="mini-result" aria-live="polite"></p><a class="mini-next">Use length in Ballpark →</a><p class="mini-small">Includes gate openings. Only the total length carries over. For corners or an irregular lot, draw on the map.</p>`);
  find('.mini-drawing').onclick=event=>{
    const name=event.target.dataset.edge;
    if (name) find('[data-side="'+name+'"]').click();
  };
  const buttons=[...root.querySelectorAll('button')];
  function update(){
    const w=+find('#mini-width').value, d=+find('#mini-depth').value;
    const active=buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.side);
    const total=footage(w,d,active), scale=Math.min(306/w,210/d);
    const l=240-w*scale/2, r=480-l, t=154-d*scale/2, b=308-t;
    const corners=[[l,b],[l,t],[r,t],[r,b]];
    find('.mini-drawing').innerHTML=`<rect x="${l}" y="${t}" width="${r-l}" height="${b-t}" fill="url(#m-lawn)"/>
      ${names.map((n,i)=>{
        const [x,y]=corners[i],[u,v]=corners[(i+1)%4];
        return `<path d="M${x} ${y} L${u} ${v}" fill="none" ${active.includes(n)?'stroke="#11314b" stroke-width="7"':'stroke="#778578" stroke-width="2" stroke-dasharray="5 5"'}/>`;
      }).join('')}
      ${corners.map(([x,y])=>`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="#cf7039" stroke="white"/>`).join('')}
      <g text-anchor="middle" font-size="17" font-weight="700" fill="#173449">
      <text x="240" y="${t-15}">${w} ft</text><text transform="translate(${r+24} 154) rotate(90)">${d} ft</text>
      <path d="M189 340v-33l51-28 51 28v33" fill="#b76c44"/><path d="M180 311l60-33 60 33" stroke="#12304a" stroke-width="6" fill="none"/>
      <text x="240" y="327" fill="white">Home</text></g>
      ${names.map((n,i)=>{
        const [x,y]=corners[i],[u,v]=corners[(i+1)%4];
        return `<path data-edge="${n}" d="M${x} ${y} L${u} ${v}" stroke="transparent" stroke-width="${Math.min(46,(i%2?b-t:r-l)*.88)}" style="cursor:pointer"/>`;
      }).join('')}`;
    find('.mini-result').textContent=total?`${total} linear ft · ${active.length} ${active.length===1?'side':'sides'}`:'Choose a side to get started.';
    find('.mini-next').hidden=!total;
    find('.mini-next').href='/quote/ballpark/?feet='+total+'#plan';
  }
  for(const button of buttons) button.onclick=()=>{
    button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
    update();
  };
  bindRanges(root,update,' ft');
}

function bindRanges(root,update,unit) {
  for(const slider of root.querySelectorAll('input[type=range]')) {
    slider.oninput=()=>{
      slider.previousElementSibling.textContent=slider.value+unit;
      slider.setAttribute('aria-valuetext',slider.value+unit);
      update();
    };
    slider.oninput();
  }
}

function privacy(root) {
  const find=frame(root,'Privacy at an angle','What can you see through shadowbox?',
    'Move from a straight view to a side view. Watch how the gaps in two staggered rows line up.',
    `<svg role="img" aria-label="Illustration of a landscape behind two rows of offset pickets" viewBox="0 0 480 320">
      <defs><linearGradient id="m-wood"><stop stop-color="#cb8958"/><stop offset=".5" stop-color="#e6b17d"/><stop offset="1" stop-color="#d29764"/></linearGradient></defs>
      <rect width="480" height="320" fill="#bdddee"/><circle cx="390" cy="52" r="32" fill="#ffebad"/>
      <path d="M0 130Q130 28 248 117T480 90V320H0" fill="#689484"/>
      <rect y="196" width="480" height="124" fill="#b2c681"/>
      <g fill="#205c50">${[14,64,147,284,397,460].map((x,i)=>`<path d="M${x} ${22+i%3*21}l-49 190h98Z"/>`).join('')}</g>
      <path d="M176 209V99l58-41 58 41v110" fill="#fff8eb"/><path d="M161 107l73-54 74 54" fill="none" stroke="#933e2d" stroke-width="16"/>
      <rect x="218" y="140" width="32" height="70" fill="#25435b"/>
      <g class="mini-back"></g><g class="mini-front"></g>
    </svg>`,
    range('mini-angle','Viewing angle',24,0,60,'°')+
    `<p class="mini-result" aria-live="polite"></p><a class="mini-next" href="/fences/wood/#explore-3d">Compare wood gates in 3D →</a>
    <p class="mini-small">Illustration only. Actual visibility depends on spacing, board width and your position.</p>`);
  function boards(offset,fill) {
    return Array.from({length:16},(_,i)=>`<g transform="translate(${i*90-360+offset} 0)">
      <path d="M0 303V95l6-6h39l6 6v208Z" fill="${fill}"/>
      <path d="M5 99V296M24 297Q12 175 23 118M40 96Q33 160 41 220T43 292" stroke="#65381f" opacity=".19" fill="none"/>
      <circle cx="26" cy="125" r="2" fill="#694a35"/><circle cx="26" cy="266" r="2" fill="#694a35"/></g>`).join('');
  }
  find('.mini-back').innerHTML=boards(45,'#985933');
  find('.mini-front').innerHTML=boards(0,'url(#m-wood)');
  bindRanges(root,()=>{
    const angle=+find('input').value, {shift,opening}=sightline(angle);
    const transform='translate(240 0) scale('+Math.cos(angle*Math.PI/180)+' 1) translate(-240 0)';
    find('.mini-front').setAttribute('transform',transform);
    find('.mini-back').setAttribute('transform',transform+' translate('+shift+' 0)');
    find('.mini-result').textContent=opening>0?'The gaps line up. You can see between the boards.':'The rear boards cover the gaps from here.';
  },'°');
}

const captions={
  cedar:['cedar','Natural color variation and visible grain. Unfinished cedar weathers toward gray.'],
  vinyl:['vinyl','Solid panels give a uniform finish without periodic staining.'],
  privacy:['wood','Side-by-side pickets can develop narrow gaps as the boards dry.'],
  shadow:['wood','Alternating pickets let air through and leave angled sightlines.'],
  overlap:['wood','The second layer of boards overlaps gaps for more screening.'],
  three:['aluminum','The upper pair of rails frames the open pickets.'],
  black:['chainlink','Dark mesh can blend into a tree line or hedge.'],
  split:['split-rail','Rounded cedar rails and diagonal gate braces give a rustic look.'],
  zinc:['chainlink','A galvanized finish leaves the silver mesh visible.'],
  square:['split-rail','Square-cut rails pair with a wood-framed gate.'],
  picket:['vinyl','Spaces between the pickets let you see into the yard.']
};
export const tourPath=id=>'/fences/'+captions[id][0]+'/?example='+id+'#explore-3d';
export const pairs={
  materials:['cedar','vinyl','privacy','shadow','overlap'],
  open:['three','black','split','zinc','square','picket']
};
function compare(root,type) {
  const ids=pairs[type];
  const options=ids.map(id=>`<option value="${id}">${examples[id][2]}</option>`).join('');
  const find=frame(root,'Compare finishes','Two fences, one view',
    'Pick two styles and drag the divider to compare the boards, rails and gate.',
    `<div class="mini-split">
       <img loading="lazy" alt=""><img loading="lazy" alt="">
       <span aria-hidden="true">↔</span>
       <input type="range" aria-label="Share of the view showing the left design" value="50" min="0" max="100">
     </div>`,
    ['Left','Right'].map(side=>`<div class="mini-choice"><label>${side} design<select>${options}</select></label><p></p><a></a><a class="mini-tour">See in 3D ↗</a></div>`).join(''));
  const selects=[...root.querySelectorAll('select')], images=[...root.querySelectorAll('img')];
  const slider=find('input');
  slider.oninput=()=>{
    find('.mini-split').style.setProperty('--cut',slider.value+'%');
    slider.setAttribute('aria-valuetext',slider.value+'% '+examples[selects[0].value][2]+', '+(100-slider.value)+'% '+examples[selects[1].value][2]);
  };
  selects[1].value=ids[1];
  function render() {
    selects.forEach((s,i)=>{
      const id=s.value, [name,height,label]=examples[id];
      const choice=s.closest('.mini-choice');
      for(const option of s.options) option.disabled=option.value===selects[1-i].value;
      images[i].src='/assets/img/fence-tours/'+id+'.webp';
      images[i].alt=label+' gate, 3D rendering';
      choice.querySelector('p').textContent=height+' ft · '+captions[id][1];
      const tour=choice.querySelector('.mini-tour');
      tour.href=tourPath(id);
      tour.setAttribute('aria-label','See '+label+' in 3D');
      const link=choice.querySelector('a');
      link.href='/quote/ballpark/?style='+encodeURIComponent(name)+'#plan';
      link.textContent='Plan with this style →';
      link.setAttribute('aria-label','Plan with this style, '+label);
    });
    slider.oninput();
  }
  for(const s of selects) s.onchange=()=>{slider.value='50';render();};
  render();
}

const lists={
  bid:['Quote review','What does each bid include?','Check a line once both proposals spell it out. Copy the open questions to ask each contractor.',
    ['Do the lengths, heights and fence styles match?','Which posts and installation method are included?','What are the gate openings, hinges and latches?','Is removal and disposal included?','Who handles approvals, grading and cleanup?','What do the material and labor warranties cover?']],
  install:['Before the crew arrives','Is your yard ready?','Check off each item as you prepare. Copy what’s left to your notes.',
    ['Confirm the layout and gate swings with the crew.','Resolve any property line questions.','Check permit and HOA responsibilities.','Flag private irrigation, wiring and pet lines.','Clear access for equipment and materials.','Make a plan for pets and children on build day.']],
  boundary:['Before you draw','Where should the fence go?','Work through these questions before marking your route. County lines on a map are approximate.',
    ['Can I identify the boundary from a survey or verified markers?','Have I checked easements and local setbacks?','Which way should the finished side face?','Have I checked height limits and corner visibility?','Have I discussed shared access with neighbors?']],
  care:['Seasonal check','Walk your fence line','Inspect one section at a time. Copy unfinished tasks to your notes.',
    ['Look for leaning posts and loose rails.','Check for split wood, cracks or damaged coatings.','Test that each gate swings freely and latches.','Look for new gaps underneath the fence.','Clear debris and vegetation from the base.','Check manufacturer guidance for cleaning and finishes.']]
};

function checklist(root,type) {
  const [tag,title,intro,items]=lists[type];
  const find=frame(root,tag,title,intro,
    `<div class="mini-list">${items.map(t=>`<label><input type="checkbox">${t}</label>`).join('')}</div>`,
    `<div class="mini-meter" aria-hidden="true"><span></span></div><p class="mini-result" aria-live="polite"></p>
    <div class="mini-pills"><button type="button" class="mini-copy">Copy remaining</button><button type="button" class="mini-reset">Reset</button></div>
    <small role="status"></small><textarea aria-label="Remaining items to copy" readonly hidden></textarea>
    <p class="mini-small">Checks last until you leave this page.</p>
    <a class="mini-next" href="${type==='boundary'?'/quote/ballpark/#plan':type==='care'?'/contact/':'/quote/book/'}">${type==='boundary'?'Draw on the map':type==='care'?'Ask about fence care':'Request a site visit'} →</a>`);
  const checks=[...root.querySelectorAll('input')], copy=find('.mini-copy'), field=find('textarea'), status=find('[role=status]');
  const remaining=()=>items.filter((_,i)=>!checks[i].checked);
  function update(){
    const n=remaining().length;
    find('.mini-result').textContent=n?(items.length-n)+' of '+items.length+' checked':'All '+items.length+' checked';
    find('.mini-meter span').style.width=(items.length-n)*100/items.length+'%';
    copy.disabled=!n;
    status.textContent=''; field.hidden=true;
  }
  for(const check of checks) check.onchange=update;
  find('.mini-reset').onclick=()=>{for(const c of checks)c.checked=false;update();};
  copy.onclick=async()=>{
    const value=remaining().map(text=>'• '+text).join('\n');
    try {await navigator.clipboard.writeText(value);status.textContent='Remaining items copied.';}
    catch {field.value=value;field.hidden=false;field.focus();field.select();status.textContent='Select Copy to save these items.';}
  };
  update();
}

if (typeof document!=='undefined') {
  const root=document.querySelector('[data-mini-tool]');
  if (root) {
    const type=root.dataset.miniTool;
    if(type==='size') size(root);
    else if(type==='privacy') privacy(root);
    else if(Object.hasOwn(pairs,type)) compare(root,type);
    else if(Object.hasOwn(lists,type)) checklist(root,type);
    root.hidden=false;
  }
}
