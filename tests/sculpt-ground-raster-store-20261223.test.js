import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {createSculptGroundStoreV1,sculptGroundContentKeyV1,sculptGroundDrawingVersionV1,SCULPT_GROUND_DRAWING_FILES} from '../src/storage/sculpt-ground-raster-store-v1.js';

const options={version:'v1',subtle:webcrypto.subtle};
const image=(src,size=64)=>({src,naturalWidth:size,naturalHeight:size});
const input=()=>({terrain:{width:4,height:3,cells:[0,1,2]},surface:{paint:new Map([['1,1','snow']])},
  texture:image('https://example.test/grass.webp')});

test('the ground key is stable and follows every change of the map, art or publication',async()=>{
  const key=await sculptGroundContentKeyV1(input(),options);
  assert.match(key,/^[0-9a-f]{64}$/);
  assert.equal(await sculptGroundContentKeyV1(input(),options),key);
  const edited=input();edited.terrain.cells[1]=3;
  const painted=input();painted.surface.paint.set('2,2','snow');
  const art=input();art.texture=image('https://example.test/grass.webp',128);
  for(const other of [edited,painted,art])
    assert.notEqual(await sculptGroundContentKeyV1(other,options),key);
  assert.notEqual(await sculptGroundContentKeyV1(input(),{...options,version:'v2'}),key);
});

test('blob images are compared by content, not by their per-session address',async()=>{
  const key=(url,bytes)=>sculptGroundContentKeyV1({texture:image(url)},
    {...options,readBytes:async()=>new TextEncoder().encode(bytes)});
  assert.equal(await key('blob:a','same'),await key('blob:b','same'));
  assert.notEqual(await key('blob:a','same'),await key('blob:a','other'));
});

test('without IndexedDB or a describable input, nothing is remembered and nothing throws',async()=>{
  const store=createSculptGroundStoreV1({indexedDBFactory:null});
  assert.equal(await store.has('a'),false);
  assert.equal(await store.load('a','k'),null);
  assert.equal(await store.save('a','k',{image:{size:1}}),false);
  const circular={};circular.self=circular;
  assert.equal(await sculptGroundContentKeyV1(circular,options),null);
});

test('the drawing version covers the whole ground renderer and follows its code',async()=>{
  const seen=new Set();
  const walk=file=>{
    if(seen.has(file))return;
    seen.add(file);
    const code=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
    for(const match of code.matchAll(/(?:^|\n)\s*(?:(?:import|export)[^'";]*?from\s*|import\s*)['"](\.[^'"]+)['"]/g))
      walk(path.posix.join(path.posix.dirname(file),match[1].split('?')[0]));
  };
  walk('render/sculpt-height-renderer.js');
  seen.add('sculpt-lab-main.js');
  assert.deepEqual([...SCULPT_GROUND_DRAWING_FILES].sort(),[...seen].sort());
  const version=code=>sculptGroundDrawingVersionV1({subtle:webcrypto.subtle,
    fetchFile:async url=>({ok:true,text:async()=>url.pathname.endsWith('height-renderer.js')?code:'same'})});
  assert.equal(await version('a'),await version('a'));
  assert.notEqual(await version('a'),await version('b'));
  assert.equal(await sculptGroundDrawingVersionV1({subtle:webcrypto.subtle,fetchFile:async()=>({ok:false})}),null);
});
