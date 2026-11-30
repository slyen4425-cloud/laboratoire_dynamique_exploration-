import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptDecorPortionCacheV1} from '../src/render/sculpt-decor-portion-cache-v1.js';

const objects=[0,1,100,101,200,201].map((x,i)=>({id:String(i),transform:{y:i},x}));
const describe=o=>({point:{x:o.x,y:0},args:{},bounds:{minX:o.x,minY:0,maxX:o.x+10,maxY:10}});
function fixture(maxBytes=100000){
 let paints=0;
 const fake={setTransform(){},save(){},translate(){},restore(){}};
 const cache=createSculptDecorPortionCacheV1({maxBytes,maxEntries:20,createCanvas:()=>({getContext:()=>fake}),paint:()=>paints++});
 // Force separated groups via non-adjacent depth/geometry in three runs.
 const objs=[...objects.slice(0,2),{id:'a',transform:{y:1.5}},...objects.slice(2,4),{id:'b',transform:{y:3.5}},...objects.slice(4)];
 const groups=cache.plan(objs,['stable'],o=>o.x===undefined?null:describe(o));
 return {cache,groups,paints:()=>paints};
}
const art=()=>({});
test('prewarm prepares all eligible native portions, reused by first paint',async()=>{
 const {cache,groups,paints}=fixture();
 let yields=0;
 const result=await cache.prewarm(groups,{scale:1,resolveImage:art,batchSize:1,yieldFrame:async()=>{yields++;}});
 assert.equal(result.built,3);assert.equal(result.complete,true);assert.equal(yields,3);assert.equal(paints(),6);
 cache.beginFrame();let composites=0,native=0;
 cache.draw({drawImage(){composites++;}},groups,{scale:1,resolveImage:art,native(){native++;}});
 assert.equal(composites,3);assert.equal(native,2);assert.equal(cache.stats().builds,0);assert.equal(paints(),6);
});
test('bounded warmup prioritizes arrival viewport without evicting earlier portions',async()=>{
 const {cache,groups}=fixture(1000);
 const result=await cache.prewarm(groups,{scale:1,viewport:{minX:190,maxX:220,minY:-10,maxY:20},resolveImage:art});
 assert.equal(result.built,1);assert.equal(result.skipped,2);assert.equal(result.complete,false);assert.ok(result.bytes<=1000);
 cache.beginFrame();let composites=0;
 cache.draw({drawImage(){composites++;}},groups,{scale:1,viewport:{minX:190,maxX:220,minY:-10,maxY:20},resolveImage:art,native(){}});
 assert.equal(composites,1);assert.equal(cache.stats().builds,0);
});
test('stale preparation stops on scene change, missing images fall back',async()=>{
 const {cache,groups}=fixture();
 const result=await cache.prewarm(groups,{scale:1,resolveImage:art,batchSize:1,yieldFrame:async()=>cache.clear()});
 assert.equal(result.visited,1);assert.equal(result.complete,false);assert.equal(cache.stats().entries,0);
 const next=fixture();
 const missing=await next.cache.prewarm(next.groups,{scale:1,resolveImage:()=>null});
 assert.equal(missing.skipped,3);assert.equal(missing.built,0);
});

test('diagnostic names exact changed signature keys and counts lost raster bytes',async()=>{
 const {cache}=fixture();
 const terrain={},catalog={},lighting=null,shadowProfiles=Object.freeze([]);
 const objs=objects.slice();
 const keys=[terrain,catalog,lighting,shadowProfiles,.8,.1,2.25];
 const groups=cache.plan(objs,keys,describe);
 await cache.prewarm(groups,{scale:2.25,resolveImage:art});
 const before=cache.stats();
 assert.ok(before.bytes>0);
 assert.equal(cache.plan(objs,[...keys],describe),groups);
 assert.equal(cache.stats().invalidations,before.invalidations);
 const next=cache.plan(objs,[terrain,catalog,lighting,shadowProfiles,.8,.1,2.5],describe);
 assert.notEqual(next,groups);
 const after=cache.stats();
 assert.equal(after.invalidations,before.invalidations+1);
 assert.equal(after.changedKeys.scale,(before.changedKeys.scale??0)+1);
 assert.equal(after.invalidatedBytes,before.invalidatedBytes+before.bytes);
 assert.equal(after.bytes,0);
});

test('saturated viewport never evicts visible surfaces across depth passes',async()=>{
 const {cache,groups,paints}=fixture(1000);
 const viewport={minX:-10,maxX:230,minY:-10,maxY:20};
 await cache.prewarm(groups,{scale:1,viewport,resolveImage:art});
 const before=cache.stats();
 assert.equal(before.entries,1);
 let composites=0,native=0;
 for(let i=0;i<20;i++){
  cache.beginFrame();
  const opts={scale:1,viewport,resolveImage:art,native(){native++;}};
  const ctx={drawImage(){composites++;}};
  cache.draw(ctx,groups,{...opts,maxY:3.5});
  cache.draw(ctx,groups,{...opts,minY:3.5});
 }
 const after=cache.stats();
 assert.equal(after.totalEvictions,before.totalEvictions);
 assert.equal(after.totalBuilds,before.totalBuilds);
 assert.equal(after.totalProtectedFallbacks-before.totalProtectedFallbacks,40);
 assert.equal(composites,20);
 assert.equal(native,120);
 assert.equal(paints(),2);
});
test('camera movement can replace an offscreen entry without losing visible entries',async()=>{
 const {cache,groups}=fixture(1000);
 await cache.prewarm(groups,{scale:1,viewport:{minX:-10,maxX:20,minY:-10,maxY:20},resolveImage:art});
 const before=cache.stats();
 cache.beginFrame();let composites=0;
 cache.draw({drawImage(){composites++;}},groups,{scale:1,viewport:{minX:190,maxX:220,minY:-10,maxY:20},resolveImage:art,native(){}});
 assert.equal(composites,1);
 assert.equal(cache.stats().totalEvictions-before.totalEvictions,1);
 assert.equal(cache.stats().totalBuilds-before.totalBuilds,1);
 assert.ok(cache.stats().bytes<=1000);
});

test('neighbor raster shares the global budget and is adopted only on exact scene signature',async()=>{
 const {cache,groups,paints}=fixture(10000);
 await cache.prewarm(groups,{scale:1,resolveImage:art});
 const before=cache.stats(),targetTerrain={},objs=objects.slice(0,2);
 const keys=[targetTerrain,{},null,[],.8,.1,1];
 const viewport={minX:-10,maxX:20,minY:-10,maxY:20};
 cache.prepareNeighbor(objs,keys,describe,{scale:1,viewport,resolveImage:art});
 const warm=cache.stats();
 assert.equal(warm.neighborBuilds,1);
 assert.ok(warm.standbyBytes>0&&warm.standbyBytes<=2500);
 assert.ok(warm.bytes<=10000);
 assert.equal(warm.totalEvictions,before.totalEvictions);
 const adopted=cache.plan(objs,keys,describe);
 assert.equal(cache.stats().neighborAdoptedEntries,1);
 assert.equal(cache.stats().standbyBytes,0);
 const n=paints();
 cache.beginFrame();let composites=0;
 cache.draw({drawImage(){composites++;}},adopted,{scale:1,viewport,resolveImage:art,native(){}});
 assert.equal(composites,1);assert.equal(paints(),n);
});
test('neighbor cannot consume active budget or adopt stale projection',async()=>{
 const {cache,groups}=fixture(10000);
 await cache.prewarm(groups,{scale:1,resolveImage:art});
 const target={},objs=objects.slice(0,2),keys=[target,{},null,[],.8,.1,1];
 const viewport={minX:-10,maxX:20,minY:-10,maxY:20};
 cache.prepareNeighbor(objs,keys,describe,{scale:1,viewport,resolveImage:art});
 assert.equal(cache.stats().neighborBuilds,1);
 cache.plan(objs,[...keys.slice(0,-1),2],describe);
 assert.equal(cache.stats().neighborAdoptedEntries,0);
 assert.equal(cache.stats().standbyBytes,0);
 const full=fixture(1000);await full.cache.prewarm(full.groups,{scale:1,resolveImage:art});
 const before=full.cache.stats();
 full.cache.prepareNeighbor(objs,keys,describe,{scale:1,viewport,resolveImage:art});
 assert.equal(full.cache.stats().bytes,before.bytes);
 assert.equal(full.cache.stats().totalEvictions,before.totalEvictions);
});

test('reversible portal retains exact departed raster and consumes it on return without repaint',async()=>{
 const {cache,paints}=fixture(10000);
 const a=objects.slice(0,2),b=objects.slice(2,4),ta={},tb={},catalog={},profiles=[];
 const key=t=>[t,catalog,null,profiles,.8,.1,1];
 const ga=cache.plan(a,key(ta),describe);
 await cache.prewarm(ga,{scale:1,resolveImage:art});
 cache.retainActiveForReturn(tb);
 const gb=cache.plan(b,key(tb),describe);
 assert.equal(cache.stats().retainedDepartures,1);
 assert.equal(cache.stats().retainedEntries,1);
 assert.ok(cache.stats().standbyBytes>0&&cache.stats().standbyBytes<=2500);
 await cache.prewarm(gb,{scale:1,resolveImage:art});
 const before=paints();
 cache.retainActiveForReturn(ta);
 assert.equal(cache.plan(a,key(ta),describe),ga);
 assert.equal(cache.stats().returnAdoptedEntries,1);
 cache.beginFrame();let composites=0;
 cache.draw({drawImage(){composites++;}},ga,{scale:1,resolveImage:art,native(){}});
 assert.equal(composites,1);assert.equal(paints(),before);
 assert.ok(cache.stats().bytes<=10000);
});
test('retention uses spare capacity, never blocks active loading, and rejects changed geometry',async()=>{
 const {cache}=fixture(4000);
 const a=objects.slice(0,2),b=objects.slice(2,4),ta={},tb={},catalog={},profiles=[];
 const key=(t,s=1)=>[t,catalog,null,profiles,.8,.1,s];
 const ga=cache.plan(a,key(ta),describe);
 await cache.prewarm(ga,{scale:1,resolveImage:art});
 cache.retainActiveForReturn(tb);
 const gb=cache.plan(b,key(tb),describe);
 assert.ok(cache.stats().standbyBytes<=1000);
 await cache.prewarm(gb,{scale:1,resolveImage:art});
 assert.equal(cache.stats().retainedDepartures,1);
 cache.retainActiveForReturn(ta);
 const stale=cache.plan(a,key(ta,2),describe);
 assert.notEqual(stale,ga);
 assert.equal(cache.stats().returnAdoptedEntries,0);
 assert.equal(cache.stats().standbyBytes,0);
 assert.ok(cache.stats().bytes<=4000);
});
