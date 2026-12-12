import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {styleLabels, displayStyle} from '../public/showroom/style-labels.mjs';
import {catalogNames} from '../public/gfs/studio-catalog.mjs';
import {readStudioStyle,withStudioStyle} from '../public/assets/js/studio-quote-context.mjs';

// Same sorted [key, approved label] digest as Executive, pinned from
// gfence-app #575, 6fc87e53, with the three pairs kept as requested.
const approved='4981b65e2d90ff0a1b2fdead5936f837c891f87fd291cdfe0800e58c83a78c78';

test('all 254 style labels preserve unique model names and round-trip the original Studio links', async t=>{
  const keys=Object.keys(styleLabels).sort();
  const rows=keys.map(key=>[key,displayStyle(key)]);
  assert.equal(keys.length,254);
  assert.equal(rows.filter(([key,label])=>key===label).length,13);
  assert.equal(new Set(rows.map(([,label])=>label)).size,254);
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),approved);
  assert.deepEqual(catalogNames.filter(name=>!keys.includes(name)),[]);
  assert.equal(displayStyle('constructor'),'constructor');
  assert.equal(displayStyle('Custom style'),'Custom style');
  const saved=globalThis.matchMedia;
  globalThis.matchMedia=()=>({matches:false});
  t.after(()=>{if(saved)globalThis.matchMedia=saved;else delete globalThis.matchMedia;});
  const {niceModel}=await import('../public/showroom/ui.mjs');
  for(const [key,label] of rows){
    assert.equal(niceModel(key),label);
    const link=withStudioStyle('/quote/form/','https://example.test/fence-studio/',key);
    assert.equal(readStudioStyle(new URL(link).search),key);
  }
});

import {decodePublicCatalog} from '../public/assets/js/studio-public-catalog.mjs';
import {useStyleDisplayNames} from '../public/showroom/style-labels.mjs';

test('catalog and Showroom accept only listed, explicit labels and clear stale edits', async t => {
  globalThis.matchMedia=()=>({matches:false});
  t.after(()=>{delete globalThis.matchMedia;});
  const {niceModel}=await import('../public/showroom/ui.mjs');
  const key = 'Wellington - White 6ft', label = 'Sample vinyl 6ft';
  const {names,styleDisplayNames} = decodePublicCatalog({fields:{
    styleNames:{arrayValue:{values:[{stringValue:key},{stringValue:'Test'}]}},
    styleDisplayNames:{mapValue:{fields:{[key]:{stringValue:label},Test:{stringValue:'<bad>'},other:{stringValue:'Unlisted'}}}},
  }});
  assert.deepEqual(styleDisplayNames,{[key]:label});
  useStyleDisplayNames(names,styleDisplayNames);
  assert.equal(niceModel(key),label);
  assert.equal(displayStyle(key,{}),styleLabels[key]);
  useStyleDisplayNames(names);
  assert.equal(niceModel(key),styleLabels[key]);
});
