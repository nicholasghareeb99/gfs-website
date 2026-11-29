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
  // every gate gets a state per swing (two) and per open/shut (two), each with its own tile
  assert.match(exp, /for \(const d of \[0, 1\]\) for \(const o of \[0, 1\]\)/);
  // a double gate's two leaves work together
  assert.match(exp, /open, close and flip together, as one gate/);
  // the old looping swing is gone
  assert.doesNotMatch(exp, /timeSamples/);
});

test('Showroom 3D: gate shut or open, flip the swing; no auto-swing loop', () => {
  assert.match(ui, /\['shut', 'Gate shut'\], \['open', 'Gate open'\]/);
  assert.match(ui, /data-f>⇄ Flip swing</);
  assert.doesNotMatch(ui, /Gate swinging/);
  assert.match(ui, /exportFenceAR\(fence, \{ open: state\.swing === 'open', flip: state\.flip/);
  assert.match(ui, /<b>Tap the gate<\/b> to open it/);
  assert.match(ui, /<b>Tap the blue tile<\/b>/);
});
