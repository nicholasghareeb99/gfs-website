import test from 'node:test';
import assert from 'node:assert/strict';
import {budgetChoices} from '../public/assets/js/yard-options.mjs';
import {parcelPaths, projectDrawing} from '../public/gfs/yard-projection.mjs';

const pick = {id:'wood', name:'Cedar Privacy', family:'cedar', low:4000, high:4600};
const alt = {id:'pt', name:'Wood Privacy', family:'treated', low:3200, high:3700};
const mesh = {id:'mesh', name:'Chain Link', family:'chainlink', low:1500, high:1700};
const upgrade = {id:'vinyl', name:'Vinyl Privacy', family:'vinyl', low:4500, high:5200};
const rows = [pick,upgrade,mesh,alt];

test('savings retain a privacy option and surface a more expensive comparison', () => {
  const choices = budgetChoices(rows,pick);
  assert.deepEqual(choices.map(c=>c.row.id),['pt','mesh','vinyl']);
  assert.match(choices[0].label,/privacy/);
  assert.match(choices.at(-1).label,/upgrade/);
  assert.deepEqual(budgetChoices([],null),[]);
  assert.deepEqual(budgetChoices([pick,{...alt,high:NaN}],pick),[]);
});

test('target considers the high end, distinguishes partial fits and avoids duplicate choices', () => {
  const choices = budgetChoices(rows,pick,3700);
  assert.equal(choices[0].row,alt);
  assert.equal(choices[0].label,'Within budget');
  assert.equal(new Set(choices.map(c=>c.row)).size,choices.length);
  assert.equal(budgetChoices(rows,pick,1600)[0].label,'Budget overlaps range');
  assert.equal(budgetChoices(rows,pick,1200).some(c=>/budget/i.test(c.label)),false);
});

test('parcel, corners and gates share a local coordinate system without sending addresses to 3D', () => {
  const a = {lat:41,lng:-83}, b = {lat:41.0002,lng:-83}, c = {lat:41.0002,lng:-82.9998};
  const geometry = {lines:[[a,b,c]],gates:[{lat:41.0001,lng:-83,type:'walk'}]};
  const [path] = parcelPaths(geometry,[[a,b,c,a].map(p=>[p.lng,p.lat])]);
  const model = projectDrawing(geometry);
  assert.equal(model.lines.length,2);
  assert.deepEqual(path[1],{x:model.lines[0].x2,z:model.lines[0].z2});
  assert.equal(model.gates[0].ft,4);
  assert.equal(model.gates[0].x,path[0].x);
  assert.doesNotMatch(JSON.stringify(model),/"lat"|"lng"/);
  assert.deepEqual(parcelPaths(null,[[[1,1]]]),[]);
});

test('budget fits, savings and upgrades stay on the selected foundation', () => {
  const dug = {...pick, name:'Cedar Privacy 6 ft Dug'};
  const driven = {...alt, name:'Wood Privacy 6 ft Driven'};
  const noDig = {...mesh, name:"6'No-Dig P/t Dog Ear Privacy"};
  const otherDug = {...upgrade, name:'Vinyl Privacy 6 ft Dug'};
  const options = [dug, driven, noDig, otherDug];
  for (const [current, expected] of [[dug,otherDug], [otherDug,dug], [driven,noDig], [noDig,driven]]) {
    for (const limit of [undefined, driven.high, otherDug.high]) {
      assert.deepEqual(budgetChoices(options,current,limit).map(c=>c.row), [expected]);
    }
  }
  assert.deepEqual(budgetChoices([dug,driven,mesh],dug,driven.high), []);
});
