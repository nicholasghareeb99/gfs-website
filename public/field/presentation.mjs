// Clip just the rendered layer. Keeping one camera and one scene prevents
// parallax or timing differences between halves of a live before/after.
export function presentation(el,scene,{choose,picture}){
  const range=el('split'),world=el('world'),reveal=el('reveal');
  let active=false;
  function update(){
    const pct=range.valueAsNumber;
    world.style.clipPath=reveal.hidden?'':('inset(0 0 0 '+pct+'%)');
    el('divider').style.left=pct+'%';
    el('before').hidden=pct<22;
    el('after').hidden=pct>78;
    range.setAttribute('aria-valuetext',pct+'% original yard');
  }
  function compare(on){
    reveal.hidden=!on;
    el('compare').setAttribute('aria-pressed',String(on));
    if(on)range.value=50;
    update();
  }
  range.oninput=update;
  function slide(e){
    const r=reveal.getBoundingClientRect();
    range.value=100*(e.clientX-r.left)/r.width;
    update();
  }
  range.onpointerdown=e=>{
    if(!e.isPrimary)return;
    e.preventDefault();range.setPointerCapture(e.pointerId);slide(e);
  };
  range.onpointermove=e=>{if(range.hasPointerCapture(e.pointerId))slide(e);};
  el('compare').onclick=()=>compare(reveal.hidden);
  el('demoStyle').onclick=choose;
  el('shot').onclick=picture;
  return {
    show(value,canCompare){
      active=value;
      el('field').classList.toggle('present',value);
      el('back').hidden=el('demoBar').hidden=!value;
      el('compare').hidden=!canCompare;
      compare(false);scene.present(value);
    },
    get split(){return active&&!reveal.hidden?range.valueAsNumber/100:0;}
  };
}
