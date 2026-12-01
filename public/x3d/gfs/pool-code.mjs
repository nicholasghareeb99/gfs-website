export {enclosureSwings} from './audited-model-corrections.mjs';

export const inspectorNote = 'This is a layout check. The town inspector makes the final call.';
export function poolCheckRows(checks) {
  const rows = [];
  const pass='Passes', change='Changed in 3D', decide='Needs a decision', mismatch="Quote doesn't match";
  for (const [i,run] of checks.entries()) {
    const title = 'Run '+(i+1);
    const row = (state,text) => rows.push({state,text:title+' · '+text});
    row(run.heightChanged ? change : pass, (run.sourceHeight < run.height ? 'Raised from '+run.sourceHeight*12+' to '+run.height*12+' in above outside grade.' : 'Fence height is at least 48 in above modeled outside grade.'));
    row(run.gradeReview ? decide : run.bottomChanged ? change : pass, run.gradeReview ?
      'Check the ground across this opening. Measure the gap through the full swing.' : 'Bottom clearance over grass is 2 in or less.');
    row(run.gapsChanged ? change : pass, 'Keep openings between pickets and rails under 4 in.');
    if (run.chain) row(run.meshChanged ? change : pass, 'Chain link mesh is 1¾ in or smaller.');
    if (run.quoteMismatch) row(mismatch,'Update the quoted fence to match the height, clearance and spacing shown.');
    for (const g of run.gates) {
      const gate='Gate '+(g.index+1)+' · ';
      const original=run.originalGates[g.index];
      row(!run.swings[g.index] ? decide : original?.swing === g.swing ? pass : change,
        gate+(run.swings[g.index] ? 'Swings away from the selected pool side.' : 'Open drawing. Confirm which side faces the pool and flip it if needed.'));
      if (g.latch) {
        row(g.ready ? pass : change,gate+g.latch+' with self-closing '+(g.type==='vinyl'?'Rafab BL-HINGE hinges.':'aluminum gate hinges.'));
        if (!g.ready) row(decide,gate+'Choose the pool latch on the drawing before ordering.');
        row(g.releaseIn >= 54-1e-6 ? pass : decide,gate+(g.releaseIn >= 54-1e-6 ?
          'Outside pull is '+Math.round(g.releaseIn*10)/10+' in above modeled grade. Measure it on site.' :
          'Verify the outside release reaches 54 in, or use an inside release at least 3 in below the gate top.'));
      } else {
        row(decide,gate+'Choose an approved self-closing hinge and self-latching pool latch for '+g.type+'.');
        row(decide,gate+'Place the release outside at 54 in or higher, or inside at least 3 in below the gate top.');
      }
      if (g.double) row(decide,gate+'Keep the fixed leaf secured with its drop rod. Test the latch on the active leaf.');
    }
    if (run.unplaced || run.gates.length < run.originalGates.length) row(decide,'A gate could not be fitted. Review its frame and opening.');
    if (run.originalGates.length) row(decide,'On site, test that each gate closes and latches by itself.');
  }
  if (!checks.length) rows.push({state:decide,text:'Open a fence drawing to check its layout.'});
  return rows;
}

// The caller owns the draft and its normal save path. Rebuilding the drawing
// (including a style or height change) can refresh the report independently.
export function mountPoolControl(host,{read,change,checks,save}) {
  const el = tag => host.ownerDocument.createElement(tag);
  const box=el('section'), label=el('label'), toggle=el('input'), flip=el('button');
  const report=el('div'), saveButton=el('button'), status=el('p');
  box.className='pool-code-check';
  label.style.cssText='display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer';
  toggle.type='checkbox'; toggle.style.cssText='width:20px;height:20px;min-height:0;margin:0';
  label.append(toggle,'Pool code');
  for (const b of [flip,saveButton]) { b.type='button'; b.style.minHeight='44px'; }
  status.setAttribute('role','status');
  saveButton.textContent='Save pool setting to job';
  let dirty=false, saving=false;
  function update() {
    const value=read() || {};
    toggle.checked=value.enabled===true;
    flip.hidden=report.hidden=!toggle.checked;
    flip.textContent=value.flipped ? 'Flip pool side back' : 'Flip pool side';
    flip.setAttribute('aria-pressed',String(value.flipped===true));
    saveButton.hidden=!dirty;
    report.replaceChildren();
    if (!toggle.checked) return;
    const list=el('ul'); list.style.cssText='list-style:none;padding:0;margin:8px 0';
    for (const {state,text} of poolCheckRows(checks() || [])) {
      const li=el('li'), name=el('strong');
      li.style.cssText='padding:5px 0;line-height:1.35';
      name.textContent=state; li.append(name,el('br'),text); list.append(li);
    }
    const note=el('p'); note.textContent=inspectorNote; report.append(list,note);
  }
  function edit(value) {
    dirty=true; status.textContent='';
    change(value); update();
  }
  toggle.onchange=()=>edit(toggle.checked ? {enabled:true} : {});
  flip.onclick=()=>edit(read()?.flipped ? {enabled:true} : {enabled:true,flipped:true});
  saveButton.onclick=async()=>{
    if (saving) return;
    saving=true; toggle.disabled=flip.disabled=saveButton.disabled=true;
    try {
      const result=await save(read() || {});
      dirty=false; status.textContent=result?.queued ? 'Pool setting queued on this device.' : 'Pool setting saved to this job.';
    } catch (e) { status.textContent=e.message || 'Save failed. Reopen the job and try again.'; }
    finally { saving=false; toggle.disabled=flip.disabled=saveButton.disabled=false; update(); }
  };
  box.append(label,flip);
  if (save) box.append(saveButton,status);
  box.append(report); host.append(box); update();
  return update;
}
