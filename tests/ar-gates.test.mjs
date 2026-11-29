import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const exp = fs.readFileSync('public/showroom/ar-export.mjs', 'utf8');
const ui = fs.readFileSync('public/showroom/ar.mjs', 'utf8');

test('AR file: the customer taps the gate to open and close it, and a tile to flip the swing', () => {
  // Apple's preliminary behaviours: tap triggers, show/hide and hinge moves, and the start state
  for (const re of [/Preliminary_Behavior/, /info:id = "TapGesture"/, /info:id = "SceneTransition"/, /info:id = "Visibility"/, /info:id = "Transform"/, /token type = "absolute"/, /def Scope "Behaviors"/])
    assert.match(exp, re);
  assert.match(exp, /TAP TO FLIP/);
  assert.match(exp, /TAP TO MOVE/);
  // every gate gets a state per hinge post (single gates: two), swing (two) and open/shut (two)
  assert.match(exp, /for \(const k of K\) for \(const d of \[0, 1\]\) \{\n\s*if \(k !== start\[0\][^]*?for \(const o of \[0, 1\]\)/);
  assert.match(exp, /const single = gs\.length === 1 && gs\[0\]\.single, K = single \? \[0, 1\] : \[0\]/);
  // hardware goes to the face the gate swings to; a gate on the other post is mirrored, and USDZ
  // can't mirror with a transform, so mirrored parts use a mirrored copy of their shape
  assert.match(exp, /leafHw: leaf\.children\.filter\(isHardware\)/);
  assert.match(exp, /postHw: o\.children\.filter\(isHardware\)/);
  assert.match(exp, /function mirroredGeometry/);
  assert.match(exp, /m\.determinant\(\) < 0 \? \{ block: pt\.twin/);
  assert.match(exp, /Gate\$\{u\}_Posts\$\{key\}/);
  // a double gate's two leaves work together
  assert.match(exp, /open, close and flip together, as one gate/);
  // the old looping swing is gone
  assert.doesNotMatch(exp, /timeSamples/);
});

test('Showroom 3D: gate shut or open, flip the swing, move the hinges; no auto-swing loop', () => {
  assert.match(ui, /\['shut', 'Gate shut'\], \['open', 'Gate open'\]/);
  assert.match(ui, /data-f>⇄ Flip swing</);
  assert.match(ui, /data-h>⇆ Hinge side</);
  assert.match(ui, /side: state\.side, isCurrent/);
  assert.doesNotMatch(ui, /Gate swinging/);
  assert.match(ui, /exportFenceAR\(fence, \{ open: state\.swing === 'open', flip: state\.flip/);
  assert.match(ui, /<b>Tap the gate<\/b> to open it/);
  assert.match(ui, /<b>Tap the blue tile<\/b>/);
});
