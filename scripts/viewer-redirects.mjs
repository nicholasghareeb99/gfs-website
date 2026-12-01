// Netlify's static rules are case-sensitive. Expand only approved entry
// names. Other case variants of the namespace still end in a forced 404.
const websiteAliases = ['/x3d', '/x3d/index', '/x3d/index.html', '/x3d/fence3d'];
const canonical = '/x3d/fence3d.html';

function pathCases(path) {
  return [...path].reduce((paths, letter) => /[a-z]/.test(letter)
    ? paths.flatMap(prefix => [prefix + letter, prefix + letter.toUpperCase()])
    : paths.map(prefix => prefix + letter), ['']);
}

function websiteRules(canonical) {
  const entries = [...websiteAliases, canonical].flatMap(pathCases).filter(path => path !== canonical);
  const redirects = entries.map(path => `${path} ${canonical} 302!`);
  return [...redirects, ...pathCases('/x3d').map(path => `${path}/* /viewer-unavailable.html 404!`)];
}

export function expandViewerRedirects(source) {
  const current = [
    ...websiteAliases.map(path => `${path} ${canonical} 302!`),
    '/x3d/* /viewer-unavailable.html 404!',
    '',
  ].join('\n');
  if (!source.endsWith(current)) throw Error('Unexpected website viewer redirect template.');
  return source.slice(0, -current.length) + [...websiteRules(canonical), ''].join('\n');
}
