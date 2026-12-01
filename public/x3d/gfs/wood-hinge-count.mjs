// A wood leaf takes two hinges unless staff recorded a count on this run,
// job or style. Keep parsed geometry out of the override inputs: derived
// heights and build defaults must never become order quantities.
export function specifiedHingeCount(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return;
  const count = Number(value);
  if (count === 2 || count === 3 || count === 4) return count;
}

export function woodHingesPerLeaf(spec, jobCount) {
  if (!spec?.wood || spec.mode === 'chain' || spec.mode === 'alu' ||
    spec.mode === 'split' && spec.srGate === 'tube' || spec.horiz && spec.pkOverPost === 'between') return;
  return specifiedHingeCount(jobCount) ?? 2;
}
