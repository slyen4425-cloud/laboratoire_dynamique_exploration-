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
