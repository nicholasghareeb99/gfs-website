import {ownerModelHeight} from '../gfs/owner-model-corrections.mjs';
import {RAFAB_VINYL, WOOD_TINT, rafabFinishName} from './style-finishes.mjs';

const VINYL = /^(?:HW )?(?:Kingston|Rockport|Wellington|Whitney|Windsor|Hartford|Bedford|Cascade|Midland|Montgomery|Dover|Shadowbox\s+-)|\bvinyl\b/i;
const HEIGHT = /(\d+(?:\.\d+)?)\s*(?:ft\b|['’])/gi;
const TWO_HEIGHTS = /^\s*(\d+(?:\.\d+)?)\s*['’]\s*\/\s*(\d+(?:\.\d+)?)\s*['’]/;
const DESIGN_FINISH = /\b(?:white\s+(?:posts?\s*\/\s*rails?)\s+(?:tan|adobe)\s+pickets?|white\s*(?:\/|&|and)\s*(?:tan|adobe)|mocha walnut|aspen latte|chai gr[ae]y|dark gr[ae]y|green teak|white|tan|adobe)\b/gi;

export function heightOptions(name, profile) {
  const owner = ownerModelHeight(name);
  if (owner) return [owner];
  // The unnamed legacy listing is a two-rail, three-foot fence.
  if (/^split rail$/i.test(name.trim())) return [3];
  const two = name.match(TWO_HEIGHTS);
  if (two) return [+two[1], +two[2]];
  const [first] = name.matchAll(HEIGHT);
  return [+first?.[1] || Number(profile?.editH) || 6];
}

// The shared viewer otherwise reads the FIRST size from the catalog name
// when a line has no height. Carry the actual choice on every run.
export function withSelectedHeight(spec) {
  if (!TWO_HEIGHTS.test(spec.style)) return spec;
  return {...spec, lines:spec.lines.map(line => ({...line, h:spec.h}))};
}

export function colorOf(name) {
  if (VINYL.test(name)) return rafabFinishName(name);
  if (/\b(?:black|blk)\b/i.test(name)) return 'black';
  if (/\bbronze\b/i.test(name)) return 'bronze';
  if (/\bgalv(?:anized)?\b/i.test(name)) return 'galvanized';
  if (/\bcedar[\s-]?tone\b/i.test(name)) return 'cedar-tone';
  if (/\bcedar\b/i.test(name)) return 'cedar';
  if (/\bp\/?t\b|pressure[ -]treated/i.test(name)) return 'pressure-treated';
  return '';
}

export const colorLabel = color => color.replace(/(^|[\s/])([a-z])/g, (_, prefix, letter) => prefix + letter.toUpperCase());
const hexCSS = hex => '#' + hex.toString(16).padStart(6, '0');

export function finishSwatch(label) {
  const color = label.toLowerCase();
  if (color.startsWith('white/')) {
    const second = RAFAB_VINYL[color.slice(6)];
    if (second != null) return `linear-gradient(90deg,${hexCSS(RAFAB_VINYL.white)} 50%,${hexCSS(second)} 50%)`;
  }
  const hex = RAFAB_VINYL[color] ?? {
    black: 0x1b1e24, bronze: 0x3a2e26, galvanized: 0xb9c2cb,
    cedar: WOOD_TINT.westernRed, 'cedar-tone': WOOD_TINT.cedarTone,
    'pressure-treated': WOOD_TINT.treated,
  }[color];
  return hex == null ? '' : hexCSS(hex);
}

function designOf(name) {
  let design = name.replace(TWO_HEIGHTS, '').replace(HEIGHT, '');
  if (VINYL.test(name)) design = design.replace(DESIGN_FINISH, '');
  if (/\bchain\b/i.test(name)) design = design.replace(/\b(?:black|blk|galv(?:anized)?)\b/gi, '');
  const key = design.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return key === 'rockport privacy' ? 'rockport' : key;
}

/** Each chip carries an available catalog name and its real height. There is no closest match. */
export function modelVariants(names, model, height, specs = {}) {
  const design = designOf(model), color = colorOf(model);
  const variants = [model, ...names.filter(name => name !== model)]
    .filter(name => designOf(name) === design)
    .flatMap(name => heightOptions(name, specs[name]).map(height => ({name, height, color: colorOf(name)})));
  const colors = new Map();
  const heights = new Map();
  for (const variant of variants) {
    if (variant.height === height && variant.color && !colors.has(variant.color)) colors.set(variant.color, variant);
    if (variant.color === color && !heights.has(variant.height)) heights.set(variant.height, variant);
  }
  return {colors: [...colors.values()], heights: [...heights.values()].sort((a, b) => a.height - b.height)};
}
