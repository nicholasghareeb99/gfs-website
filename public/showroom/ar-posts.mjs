// Preview settings never modify the saved style or quote.
export function postOptions(profile, name) {
  const standardWood = profile.wood && !['split','ranch'].includes(profile.mode) &&
    !/slip\s*fence/i.test(name);
  return {
    installation: Boolean(standardWood),
    driven: Boolean(profile.noDig || profile.woodSupport === 'driven-box')
  };
}

export function withPostSettings(spec, options, installation) {
  const result = {...spec};
  if (options.installation && ['dig','driven'].includes(installation)) {
    result.ndSet = 1;
    result.nd = installation === 'driven' ? 1 : 0;
  }
  return result;
}
