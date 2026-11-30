import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptNeighborGroundCacheV1} from '../src/render/sculpt-neighbor-ground-cache-v1.js';
test('ground cache adopts exact native raster once, rejects different material or terrain',()=>{
 const c=createSculptNeighborGroundCacheV1({maxBytes:1000,maxCells:100});
 const t={},surface={},texture={},keys=[t,surface,texture,'organic',1.5],raster={image:{}};
 const opts={bytes:800,cells:20,build:()=>raster,now:()=>0};
 assert.equal(c.prepare(keys,opts),true);
 assert.equal(c.prepare([...keys],opts),false);
 assert.equal(c.take([t,surface,{},'organic',1.5]),null);
 assert.equal(c.take([t,surface,texture,'cubic',1.5]),null);
 assert.equal(c.take([...keys]),raster);
 assert.equal(c.take(keys),null);
 assert.equal(c.stats().hits,1);
 assert.equal(c.stats().bytes,0);
});
test('ground speculation is single-entry, bounded and pruned by current neighborhood',()=>{
 const c=createSculptNeighborGroundCacheV1({maxBytes:1000,maxCells:100});
 let calls=0;const a={},b={};
 const opts={bytes:800,cells:20,build:()=>{calls++;return {};},now:()=>0};
 assert.equal(c.prepare([a],{...opts,bytes:1001}),false);
 assert.equal(c.prepare([a],{...opts,cells:101}),false);
 assert.equal(calls,0);
 c.prepare([a],opts);c.prepare([b],opts);
 assert.equal(c.stats().bytes,800);assert.equal(c.take([a]),null);
 c.prune([a]);assert.equal(c.stats().bytes,0);assert.equal(c.take([b]),null);
 assert.equal(c.stats().rejected,2);
});

test('null bitmap is a legitimate exact ground key, unrelated source draws cannot consume it',()=>{
 const cache=createSculptNeighborGroundCacheV1();
 const destination={},source={},surface={},grass={},raster={image:{}};
 const keys=[destination,surface,null,'organic',1];
 cache.prepare(keys,{bytes:1000,cells:20,build:()=>raster,now:()=>0});
 assert.equal(cache.take([source,surface,grass,'organic',1]),null);
 assert.equal(cache.stats().lastMismatch,null);
 assert.equal(cache.take([destination,surface,grass,'organic',1]),null);
 assert.deepEqual(cache.stats().lastMismatch,['texture']);
 assert.equal(cache.take(keys),raster);
 assert.equal(cache.stats().lastMismatch,null);
 assert.equal(cache.stats().hits,1);
});
