// Use the original catalog name, before customer-facing labels are applied.
// An unmarked style cannot establish a match with an explicit installation.
function foundation(row) {
  if (/\b(?:driven|no[\s-]*dig)\b/i.test(row.name)) return 'driven';
  if (/\b(?:dug|dig)\b/i.test(row.name)) return 'dug';
  return 'unspecified';
}

export function sameFoundation(row, current) {
  return foundation(row) === foundation(current);
}

// Only consume the public project ranges supplied by the unlocked estimate.
export function budgetChoices(rows, current, limit) {
  const valid = r => Number.isFinite(r?.low) && Number.isFinite(r.high) && r.low > 0 && r.high >= r.low;
  if (!valid(current)) return [];
  const others = rows.filter(r => valid(r) && r.id !== current.id && sameFoundation(r, current));
  const choices = [];
  function add(label, row) {
    if (row && !choices.some(c => c.row.id === row.id)) choices.push({label, row});
  }
  if (Number.isFinite(limit) && limit > 0) {
    const under = others.filter(r => r.high <= limit);
    add('Within budget', under.sort((a,b) => b.high - a.high)[0]);
    if (!under.length) add('Budget overlaps range', others.filter(r => r.low <= limit).sort((a,b) => a.high - b.high)[0]);
  }
  const lower = others.filter(r => r.high < current.high && r.low < current.low).sort((a,b) => a.high - b.high);
  const privatePanel = /privacy|board on board/i;
  if (privatePanel.test(current.name)) add('Lower-cost privacy', lower.find(r => privatePanel.test(r.name)));
  add('Lowest range', lower[0]);
  add('Save within this material', lower.find(r => r.family === current.family));
  const higher = others.filter(r => r.low > current.low && r.high > current.high).sort((a,b) => a.low - b.low);
  add('Compare an upgrade', higher.find(r => r.family !== current.family) || higher[0]);
  add('Another finish or style', higher.find(r => r.family === current.family));
  return choices;
}

export function tradeoff(name) {
  if (/shadow\s*box/i.test(name)) return 'Staggered boards let air through. Check the view at an angle.';
  if (/board on board/i.test(name)) return 'Overlapping boards help screen gaps as wood dries.';
  if (/split rail|ranch rail/i.test(name)) return 'Open rails preserve the view. Check wire options for pets.';
  if (/chain[ -]?link|galv/i.test(name)) return 'Mesh encloses the yard but leaves clear sightlines.';
  if (/alum|life[ -]?gard/i.test(name)) return 'Open pickets keep the view and avoid wood staining.';
  if (/vinyl/i.test(name)) return 'Vinyl needs no staining. Compare the panel openings for privacy.';
  if (/horizontal/i.test(name)) return 'Horizontal boards give a continuous look. Consider climbability around pools.';
  if (/cedar/i.test(name)) return 'Natural grain and color variation. Unfinished cedar weathers toward gray.';
  if (/privacy|treated|\bPT\b/i.test(name)) return 'Check how the boards screen the yard and which side shows the rails.';
  return 'Compare the openings, finish and gate appearance in 3D.';
}
