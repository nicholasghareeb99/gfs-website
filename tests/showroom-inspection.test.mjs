import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectionLink} from '../public/showroom/inspect.mjs';
test('stock inspection preserves the gate and omits custom layouts', () => {
  const name = "4' P/T Split Rail";
  const drive = new URL(inspectionLink(name, 4, 'run24', 'drive'));
  assert.equal(drive.search, '?f=936d51369e7f');
  assert.match(inspectionLink(name, 4, 'run24', 'walk'), /67e58c3b2085$/);
  for (const layout of ['yard', 'panel', 'run16']) assert.equal(inspectionLink(name, 4, layout, 'drive'), '');
  assert.equal(inspectionLink('unknown', 4, 'run24', 'walk'), '');
});
