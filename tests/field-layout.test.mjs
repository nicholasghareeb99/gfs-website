import test from 'node:test';
import assert from 'node:assert/strict';
import {append,orient,placeAt,squareReturn,atGate,validate,total,openings} from '../public/field/layout.mjs';

const pts=[{x:-3,z:4},{x:9,z:4},{x:9,z:24}];
test('ground drawing filters finger jitter but keeps a corner and first tap',()=>{
  assert.deepEqual(append([pts[0]],[{x:-2.9,z:4}, {x:2,z:4.1},pts[1],pts[2]]),pts);
  assert.equal(total(pts),32);
});
test('placement starts at first post, preserves scale and rotates both runs and gates',()=>{
  const gates=atGate(pts,[],{x:9,z:14},10);
  const next=orient(pts,{x:0,z:-2});
  assert.deepEqual(orient(pts)[0],{x:0,z:0});
  assert.ok(Math.abs(next[1].x)<1e-8);
  assert.equal(next[1].z,-12);
  assert.equal(next[2].x,20);
  assert.equal(total(next),32);
  assert.deepEqual(openings(next,gates),[{at:22,ft:10,double:true}]);
  assert.deepEqual(atGate(next,gates,{x:10,z:-12},4),[]);
});
test('gate spacing survives edit, rejects bad changes before replacing a scene',()=>{
  const gates=atGate(pts,[],{x:9,z:14},10);
  assert.throws(()=>atGate(pts,gates,{x:9,z:20},4),/room/);
  assert.throws(()=>validate({pts:pts.slice(0,2),gates}),/inches/);
  assert.throws(()=>validate({pts:[pts[0],pts[0]],gates:[]}),/18 inches/);
  assert.throws(()=>validate({pts:[pts[0],{x:430,z:4}],gates:[]}),/400/);
  assert.throws(()=>validate({pts:[{x:0,z:NaN}],gates:[]}),/Invalid/);
});

test('photo placement uses the first post and bearing without rescaling gate distances',()=>{
  const origin={x:6,z:-20}, target={x:6,z:-23};
  const gates=atGate(pts,[],{x:9,z:14},10);
  const placed=placeAt(pts,origin,target);
  assert.deepEqual(placed[0],origin);
  assert.ok(Math.abs(placed[1].x-6)<1e-8);
  assert.equal(placed[1].z,-32);
  assert.equal(total(placed),total(pts));
  assert.deepEqual(openings(placed,gates),openings(pts,gates));
  assert.throws(()=>placeAt(pts,origin,origin),/farther/);
});
test('square returns work both ways and limit corrections by distance as well as angle',()=>{
  const leg=pts.slice(0,2);
  assert.deepEqual(squareReturn(leg,{x:9.4,z:-8}),{x:9,z:-8});
  assert.deepEqual(squareReturn(leg,{x:8.7,z:13}),{x:9,z:13});
  for(const p of [{x:10,z:50},{x:8.5,z:6},{x:9.01,z:5},{x:15,z:4}]){
    assert.equal(squareReturn(leg,p),p);
  }
});
