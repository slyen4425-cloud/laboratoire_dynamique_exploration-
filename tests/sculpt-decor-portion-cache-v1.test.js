import test from 'node:test';
import assert from 'node:assert/strict';
import {planSculptDecorPortionsV1,createSculptDecorPortionCacheV1,sculptDecorPortionsActiveV1} from '../src/render/sculpt-decor-portion-cache-v1.js';
const obj=(id,x,y)=>({id,transform:{x,y}});
const describe=o=>o.id==='bridge'?null:{point:o.transform,args:{id:o.id},bounds:{minX:o.transform.x-5,maxX:o.transform.x+5,minY:o.transform.y-10,maxY:o.transform.y}};
const setup=()=>{const painted=[],drawn=[],native=[];const cache=createSculptDecorPortionCacheV1({createCanvas:()=>({getContext:()=>({setTransform(){},save(){},restore(){},translate(){}})}),paint:(_,a)=>painted.push(a.id)});
 const ctx={drawImage(){drawn.push('portion')}};const options={scale:2,native:o=>native.push(o.id),resolveImage:()=>({})};return {cache,painted,drawn,native,ctx,options};};
test('contiguous portions preserve native depth order and split at dynamic objects',()=>{
 const objects=[obj('a',10,1),obj('b',20,2),obj('bridge',10,3),obj('c',20,4),obj('d',30,5)];
 assert.deepEqual(planSculptDecorPortionsV1(objects,describe).map(g=>g.items.map(i=>i.object.id)),[['a','b'],['bridge'],['c','d']]);
});
test('hero cut and skipped bridge preserve every native depth decision',()=>{
 const {cache,painted,native,ctx,options}=setup(),objects=[obj('a',10,1),obj('b',20,2),obj('bridge',10,3),obj('c',20,4),obj('d',30,5)];
 cache.beginFrame();const p=cache.plan(objects,[1],describe);
 cache.draw(ctx,p,{...options,maxY:1,skipIds:['bridge']});
 cache.draw(ctx,p,{...options,minY:1,skipIds:['bridge']});
 assert.deepEqual(native,['a','b']);assert.deepEqual(painted,['c','d']);assert.equal(cache.stats().objectsComposited,2);
});
test('one build per frame, hits, viewport culling and invalidation',()=>{
 const {cache,painted,ctx,options}=setup(),objects=[obj('a',10,1),obj('b',20,2),obj('bridge',10,3),obj('c',20,4),obj('d',30,5)];
 cache.beginFrame();let p=cache.plan(objects,[1],describe);cache.draw(ctx,p,options);
 assert.equal(cache.stats().builds,1);assert.equal(cache.stats().objectsComposited,2);
 cache.beginFrame();cache.draw(ctx,p,options);assert.equal(cache.stats().hits,1);assert.equal(cache.stats().builds,1);
 cache.beginFrame();cache.draw(ctx,p,{...options,viewport:{minX:100,maxX:150,minY:100,maxY:150}});assert.equal(cache.stats().culled,4);
 p=cache.plan(objects,[2],describe);assert.equal(cache.stats().bytes,0);
});
test('no image readiness means native fallback and no cached blank portion',()=>{
 const {cache,ctx,options,native}=setup(),objects=[obj('a',10,1),obj('b',20,2)];
 cache.beginFrame();const p=cache.plan(objects,[1],describe);cache.draw(ctx,p,{...options,resolveImage:()=>null});
 assert.deepEqual(native,['a','b']);assert.equal(cache.stats().entries,0);
});

test('real mounted Tester and Jouer use decor trial without editing the WorldDocument',()=>{
 const base={navigation:true,worldMounted:true,playing:false,interior:false,editing:false};
 assert.equal(sculptDecorPortionsActiveV1(base),true);
 assert.equal(sculptDecorPortionsActiveV1({...base,worldMounted:false,playing:true}),true);
 assert.equal(sculptDecorPortionsActiveV1({...base,worldMounted:false}),false);
 assert.equal(sculptDecorPortionsActiveV1({...base,worldMounted:false,override:'on'}),true);
 assert.equal(sculptDecorPortionsActiveV1({...base,override:'off'}),false);
 for(const options of [{navigation:false},{interior:true},{editing:true}])assert.equal(sculptDecorPortionsActiveV1({...base,...options,override:'on'}),false);
});

test('saturated viewport keeps visible portions across frames and depth passes',()=>{
 const paintIds=[],native=[],drawn=[];
 const cache=createSculptDecorPortionCacheV1({maxEntries:1,maxBytes:4096,createCanvas:()=>({getContext:()=>({setTransform(){},save(){},restore(){},translate(){}})}),paint:(_,a)=>paintIds.push(a.id)});
 const objects=[obj('a',10,1),obj('b',20,2),obj('bridge',0,3),obj('c',100,4),obj('d',110,5)];
 const ctx={drawImage(){drawn.push(1)}},options={scale:1,native:o=>native.push(o.id),resolveImage:()=>({}),viewport:{minX:0,maxX:130,minY:-20,maxY:20}};
 cache.beginFrame();const p=cache.plan(objects,[1],describe);
 cache.draw(ctx,p,{...options,maxY:2});
 cache.draw(ctx,p,{...options,minY:2});
 assert.equal(cache.stats().builds,1);
 for(let i=0;i<20;i++){
  cache.beginFrame();cache.draw(ctx,p,{...options,maxY:2});cache.draw(ctx,p,{...options,minY:2});
  assert.equal(cache.stats().hits,1);assert.equal(cache.stats().builds,0);assert.equal(cache.stats().evictions,0);assert.equal(cache.stats().saturated,1);
 }
 assert.deepEqual(paintIds,['a','b']);
 cache.beginFrame();cache.draw(ctx,p,{...options,viewport:{minX:80,maxX:130,minY:-20,maxY:20}});
 assert.equal(cache.stats().evictions,1);assert.equal(cache.stats().builds,1);
 assert.deepEqual(paintIds,['a','b','c','d']);assert.equal(cache.stats().entries,1);
 cache.beginFrame();cache.draw(ctx,p,{...options,viewport:{minX:80,maxX:130,minY:-20,maxY:20}});
 assert.equal(cache.stats().hits,1);assert.equal(cache.stats().builds,0);
});
