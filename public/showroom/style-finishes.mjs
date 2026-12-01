// Display tints from docs/FENCE-MODEL-SPECS.md and the wood finish swatch
// proof in pending/executive-ipad-pencil/notes/v3-283-shots/swatches.webp.
// These are approximate sRGB base colors before lighting and textures.
export const RAFAB_VINYL = Object.freeze({
  white: 0xf4f2ed,
  tan: 0xe4d6b8,
  adobe: 0xcdb696,
  'dark gray': 0xa49594,
  'aspen latte': 0xd2cccd,
  'chai gray': 0x8e8898,
  'mocha walnut': 0x836352,
  'green teak': 0x72604b,
});

export const WOOD_TINT = Object.freeze({
  treated: 0xb9ae81,
  cedarTone: 0xc08a4a,
  westernRed: 0xb88157,
  northernWhite: 0xdec69d,
});

const BLACK = 0x1b1e24;
const rafabFinishes = /\b(mocha walnut|aspen latte|chai gr[ae]y|dark gr[ae]y|green teak|white|tan|adobe)\b/i;
const twoTone = /\bwhite\s*(?:\/|&|and)\s*(tan|adobe)\b|\bwhite\s+post(?:s)?\s*\/\s*rail(?:s)?\s+(tan|adobe)\s+picket/i;

export function rafabFinishName(name) {
  const accents = name.match(twoTone);
  if (accents) return 'white/' + (accents[1] || accents[2]).toLowerCase();
  return name.match(rafabFinishes)?.[1].toLowerCase().replace('grey', 'gray') || '';
}

function stock(panel, frame = panel, trim = panel) {
  return {cPanel: panel, cPost: frame, cRail: frame, cAccent: trim};
}

/** Resolve catalog finishes on a copy used for drawing. Saved model profiles keep their original fields. */
export function withStyleFinishes(spec, name = '') {
  if (!name) return spec;
  let paint;
  if (spec.mode === 'chain') {
    if (/\b(?:black|blk)\b/i.test(name) && spec.clFrameFinish !== 'galvanized') {
      paint = {cPost: BLACK, clFrameFinish: 'coated'};
    }
  } else if (spec.mode === 'alu') {
    if (/\bbronze\b/i.test(name)) paint = stock(0x3a2e26);
    else if (!/\b(?:white|sandstone|khaki|tan|green|hunter)\b/i.test(name)) paint = stock(BLACK);
  } else if (spec.wood) {
    if (spec.srWood === 'grey' || spec.srWood === 'locust' || spec.woodWeathered) return spec;
    if (/^slip\s*fence\b/i.test(name)) {
      paint = {...stock(WOOD_TINT.treated), cPost: BLACK};
    } else if (spec.mode === 'split') {
      if (/\bcedar\b/i.test(name)) {
        paint = {...stock(WOOD_TINT.northernWhite), woodSpecies: 'northern-white'};
      }
    } else if (/\bcedar[\s-]?tone\b/i.test(name)) {
      paint = {...stock(WOOD_TINT.cedarTone), woodSpecies: 'treated'};
    } else if (/\bcedar\b/i.test(name)) {
      const mixed = /\bp\/?t\s*[/&+]\s*cedar\b/i.test(name);
      const northern = spec.woodSpecies === 'northern-white';
      const cedar = northern ? WOOD_TINT.northernWhite : WOOD_TINT.westernRed;
      paint = {...stock(cedar, mixed ? WOOD_TINT.treated : cedar),
        woodSpecies: northern ? 'northern-white' : 'western-red'};
    } else {
      paint = {...stock(WOOD_TINT.treated), woodSpecies: 'treated'};
    }
  } else {
    const finish = rafabFinishName(name);
    if (finish.startsWith('white/')) {
      const white = RAFAB_VINYL.white;
      paint = {...stock(RAFAB_VINYL[finish.slice(6)], white, white), woodgrain: false};
    } else if (Object.hasOwn(RAFAB_VINYL, finish)) {
      paint = {...stock(RAFAB_VINYL[finish]), woodgrain: !['white', 'tan', 'adobe'].includes(finish)};
    }
  }
  return paint && Object.entries(paint).some(([key, value]) => spec[key] !== value)
    ? {...spec, ...paint}
    : spec;
}
