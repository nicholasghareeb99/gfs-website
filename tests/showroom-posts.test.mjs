import test from 'node:test';
import assert from 'node:assert/strict';
import {postOptions, withPostSettings} from '../public/showroom/ar-posts.mjs';

test('default posts preserve the original stock key and explicit installation wins', () => {
  const spec = Object.freeze({style:'Privacy', h:6, lines:[{ft:24}], gates:[{ft:4}]});
  const choices = postOptions({wood:true,woodSupport:'driven-box'},spec.style);
  assert.equal(choices.driven,true);
  assert.equal(JSON.stringify(withPostSettings(spec,choices,null,false)),JSON.stringify(spec));
  assert.deepEqual(withPostSettings(spec,choices,'dig',true),{...spec,ndSet:1,nd:0,arRaisedPosts:true});
  assert.deepEqual(withPostSettings(spec,choices,'driven',false),{...spec,ndSet:1,nd:1});
});

test('switching styles cannot apply a wood installation to fixed support systems', () => {
  for (const mode of ['split','ranch','chain','vinyl','alu']) {
    const choices = postOptions({wood:['split','ranch'].includes(mode),mode},'Fence');
    const spec = withPostSettings({}, choices,'driven',true);
    assert.equal(spec.ndSet,undefined);
    assert.equal(!!spec.arRaisedPosts,mode!=='chain');
  }
  assert.deepEqual(withPostSettings({},postOptions({wood:true},'Slip Fence'),'driven',true),{});
});
