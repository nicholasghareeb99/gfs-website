// Apply the first matching forced rule in the fixture server. Netlify's
// normalization is verified on actual preview responses by the release check.
export function viewerTarget(rules, pathname) {
  for (const [from, to, status] of rules) {
    if (pathname !== from && !(from.endsWith('*') && pathname.startsWith(from.slice(0, -1)))) continue;
    if (status === '404!') return null;
    const relative = pathname === '/x3d/fence3d.html' ? 'fence3d-customer-v1.html' : pathname.slice(5);
    if (status !== '200!' || from.includes('*') || to !== 'https://gfence.netlify.app/app/' + relative) {
      throw Error('Unexpected viewer rule for ' + pathname);
    }
    return to;
  }
  return null;
}

const documentPath = '/x3d/fence3d.html';

export function viewerAlias(rules, pathname) {
  if (pathname === documentPath) return null;
  const path = decodeURIComponent(pathname).replace(/\/+/g, '/').replace(/\/$/, '').toLowerCase();
  if (path === documentPath) return viewerTarget(rules, documentPath) ? documentPath : null;
  const rule = rules.find(([from]) => from === path);
  return rule?.[1] === documentPath && rule[2] === '302!' ? documentPath : null;
}
