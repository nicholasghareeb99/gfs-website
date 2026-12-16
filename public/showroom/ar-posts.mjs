// Preview settings never modify the saved style or quote.
export function postOptions(profile, name) {
  const standardWood = profile.wood && !['split','ranch'].includes(profile.mode) &&
    !/slip\s*fence/i.test(name);
  return {
    installation: Boolean(standardWood),
    driven: Boolean(profile.noDig || profile.woodSupport === 'driven-box'),
    height: profile.mode !== 'chain' && !/slip\s*fence/i.test(name)
  };
}

export function withPostSettings(spec, options, installation, raised) {
  const result = {...spec};
  if (options.installation && ['dig','driven'].includes(installation)) {
    result.ndSet = 1;
    result.nd = installation === 'driven' ? 1 : 0;
  }
  if (options.height && raised) result.arRaisedPosts = true;
  return result;
}
