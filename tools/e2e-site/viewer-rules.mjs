// Apply the first matching forced rule, just as the customer site does.
export function viewerTarget(rules, pathname) {
  for (const [from, to, status] of rules) {
    const prefix = from.endsWith('*') ? from.slice(0, -1) : null;
    if (prefix === null ? pathname !== from : !pathname.startsWith(prefix)) continue;
    if (status === '404!') return null;
    const target = prefix === null ? to : to.replace(':splat', () => pathname.slice(prefix.length));
    if (status !== '200!' || target !== 'https://gfence.netlify.app/app/' + pathname.slice(5)) {
      throw Error('Unexpected viewer rule for ' + pathname);
    }
    return target;
  }
  return null;
}
