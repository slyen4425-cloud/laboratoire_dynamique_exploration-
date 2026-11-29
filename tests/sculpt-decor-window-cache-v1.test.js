import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptDecorWindowCacheV1} from '../src/render/sculpt-decor-window-cache-v1.js';
const o=(id,x,y)=>({id,transform:{x,y}});
const describe=object=>object.id==='bridge'?null:{point:object.transform,args:{id:object.id},bounds:{minX:object.transform.x-10,maxX:object.transform.x+10,minY:object.transform.y-20,maxY:object.transform.y+5}};
const createCanvas=()=>({getContext:()=>({setTransform(){},save(){},restore(){},translate(){}})});
const view={minX:0,maxX:100,minY:0,maxY:100};
test('rolling window amortizes the native painter and reuses at unchanged physical scale',()=>{
 const painted=[],native=[],drawn=[];
 const cache=createSculptDecorWindowCacheV1({createCanvas,paintBudget:3,paint:(_,a)=>painted.push(a.id)});
 const objects=Array.from({length:12},(_,i)=>o('o'+i,10+i*8,60));
 const groups=cache.plan(objects,[1],describe);
 const ctx={drawImage(canvas,x,y,w,h){drawn.push([canvas,x,y,w,h]);}};
 const opts={scale:4,viewport:view,native:o=>native.push(o.id),resolveImage:()=>({})};
 for(let f=0;f<3;f++){cache.beginFrame();cache.draw(ctx,groups,opts);assert.equal(cache.stats().pending,1);assert.equal(cache.stats().objectsPainted,3);assert.equal(drawn.length,0);}
 cache.beginFrame();cache.draw(ctx,groups,opts);assert.equal(cache.stats().builds,1);
 assert.equal(painted.length,12);assert.equal(drawn.length,1);
 cache.beginFrame();cache.draw(ctx,groups,{...opts,viewport:{...view,minX:10,maxX:110}});
 assert.equal(cache.stats().hits,1);assert.equal(cache.stats().objectsPainted,0);
 assert.equal(drawn[1][0],drawn[0][0]);assert.equal(drawn[1][3]*4,drawn[1][0].width);
 assert.ok(cache.stats().bytes<=48*1024*1024);
});
test('depth cut and special object order are preserved; stale slice is never shown',()=>{
 const events=[];const cache=createSculptDecorWindowCacheV1({createCanvas,paint:(_,a)=>events.push(a.id)});
 const objects=[...Array.from({length:6},(_,i)=>o('a'+i,30,10+i)),o('bridge',40,20),...Array.from({length:6},(_,i)=>o('b'+i,60,30+i))];
 const groups=cache.plan(objects,[1],describe);
 const ctx={drawImage(){events.push('cached');}};
 const opts={scale:2,viewport:view,native:o=>events.push(o.id),resolveImage:()=>({})};
 cache.beginFrame();cache.draw(ctx,groups,{...opts,maxY:20});events.push('hero');cache.draw(ctx,groups,{...opts,minY:20});
 assert.deepEqual(events,['a0','a1','a2','a3','a4','a5','cached','bridge','hero','b0','b1','b2','b3','b4','b5']);
 events.length=0;cache.beginFrame();cache.draw(ctx,groups,{...opts,maxY:12});events.push('hero');cache.draw(ctx,groups,{...opts,minY:12});
 assert.deepEqual(events.slice(0,8),['a0','a1','a2','hero','a3','a4','a5','bridge']);
 assert.equal(cache.stats().objectsComposited,6);
});
test('budget, unavailable art and invalidation keep native fallback',()=>{
 const cache=createSculptDecorWindowCacheV1({createCanvas,maxBytes:256,maxEntryBytes:256,paint:()=>assert.fail('oversize')});
 const objects=Array.from({length:8},(_,i)=>o('o'+i,20+i,30));
 const groups=cache.plan(objects,[1],describe);const native=[];
 cache.beginFrame();cache.draw({drawImage(){assert.fail('unready');}},groups,{scale:4,viewport:view,native:o=>native.push(o.id),resolveImage:()=>null});
 assert.equal(native.length,8);assert.equal(cache.stats().bytes,0);
 cache.plan(objects,[2],describe);assert.equal(cache.stats().entries,0);
});
