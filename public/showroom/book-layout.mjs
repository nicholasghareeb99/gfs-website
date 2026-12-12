// Segment reporting takes precedence over the touch-only size heuristic.
export function bookLayout(width, height, segmented, touchOnly) {
  return width >= 761 && width <= 1100 && height < 700 && width > height &&
    (segmented || (height >= 500 && touchOnly));
}

export function landingMode(start, open, sharedVisit) {
  return start || (open && !sharedVisit ? 'styles' : 'brochure');
}

// The keyboard can change the viewport before focus moves to the next field.
// Keep the entire recap alive between fields, until its overlay is removed.
export function layoutWatcher(sync) {
  let observer;
  function check() {
    if (document.querySelector('.recap form.lead')) {
      observer ||= new MutationObserver(check);
      observer.observe(document.body, { childList: true });
      return;
    }
    observer?.disconnect();
    observer = null;
    if (document.activeElement?.matches('input, textarea, select, [contenteditable]')) {
      document.addEventListener('focusout', afterBlur, { once: true });
      return;
    }
    sync();
  }
  function afterBlur() { requestAnimationFrame(check); }
  return check;
}
