import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptStaticSpriteCacheV1} from '../src/render/sculpt-static-sprite-cache-v1.js';
const bounds={minX:-10,minY:-20,maxX:10,maxY:10};
const options=(image={})=>({image,kind:'tree',width:20,height:20,angle:0,flipX:false,footOffset:0,pitch:.7,shadow:null,lighting:null});
test('shared static bitmap cache uses native resolution, exact anchor, invalidation and bounded memory',()=>{
 let builds=0;
 const cache=createSculptStaticSpriteCacheV1({maxBytes:30000,maxEntryBytes:16000,maxEntries:2,
  createCanvas:()=>({getContext:()=>({setTransform(...args){assert.equal(args[0],args[3]);}})}),
  paint(){builds++;}});
 const a=options();cache.beginFrame();
 const first=cache.get(a,bounds,2);assert.ok(first);assert.equal(first.x,-11);assert.equal(first.y,-21);
 assert.equal(first.width,22);assert.equal(first.height,32);
 assert.strictEqual(cache.get({...a},bounds,2),first);assert.equal(builds,1);
 assert.equal(cache.get({...a,flipX:true},bounds,2),null,'one build per frame');
 cache.beginFrame();const second=cache.get({...a,flipX:true},bounds,2);assert.ok(second);assert.notStrictEqual(first,second);
 cache.beginFrame();const third=cache.get({...a,pitch:.8},bounds,2);assert.ok(third);
 assert.ok(cache.stats().bytes<=30000);assert.equal(cache.stats().entries,2);
 assert.ok(cache.stats().evicted>=1);
 assert.equal(cache.get({...a,asset:{animation:{}}},bounds,2),null);
 assert.equal(cache.get(a,bounds,40),null,'no lower-resolution substitution');
 cache.clear();assert.equal(cache.stats().bytes,0);
});
