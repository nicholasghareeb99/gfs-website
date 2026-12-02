import {expect} from '@playwright/test';

// WebGL can draw into a hidden canvas. Check its CSS box and hit targets.
export async function expectVisibleCanvas(locator, {viewer = false, timeout = viewer ? 40_000 : 15_000} = {}) {
  await expect.poll(() => locator.evaluate((element, viewer) => {
    const canvas = viewer ? element.contentDocument?.querySelector('#c') : element;
    if (!canvas || (viewer && !element.contentWindow.__f3d?.fenceGroup?.children.length)) return 'model is not ready';
    const viewerRoot = viewer ? canvas.ownerDocument.documentElement : null;
    for (let node = canvas; node; node = node === viewerRoot ? element : node.parentElement) {
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) === 0) {
        return 'hidden ' + node.tagName + (node.className ? '.' + node.className : '');
      }
    }
    const rect = canvas.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    if (!canvas.clientWidth || !canvas.clientHeight) return 'canvas has zero client size';
    const hit = canvas.ownerDocument.elementFromPoint(x, y);
    if (!hit) return 'canvas center is outside the viewport';
    if (hit !== canvas) return 'canvas center hits ' + hit.tagName + (hit.id ? '#' + hit.id : '');
    if (!viewer) return 'visible';

    const frame = element.getBoundingClientRect();
    const frameX = frame.left + x * frame.width / element.offsetWidth;
    const frameY = frame.top + y * frame.height / element.offsetHeight;
    return element.ownerDocument.elementFromPoint(frameX, frameY) === element ? 'visible' : 'canvas center misses the iframe';
  }, viewer), {message:'the drawn canvas has a visible CSS box and receives hits at its center', timeout}).toBe('visible');
}
