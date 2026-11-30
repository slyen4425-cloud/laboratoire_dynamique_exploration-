import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptPlayVisualRectCacheV1,createSculptFringeObjectDrawCacheV1} from '../src/render/sculpt-play-object-draw-cache-v1.js';
test('native geometry is reused only for immutable playing object and same terrain',()=>{
 let calls=0;
 const c=createSculptPlayVisualRectCacheV1((o,t)=>({x:o.x,y:t.level,call:++calls}));
 const o=Object.freeze({x:10}),a=Object.freeze({level:1}),b=Object.freeze({level:2});
 const first=c.get(o,a,{playing:true});
 assert.strictEqual(c.get(o,a,{playing:true}),first);assert.equal(calls,1);
 assert.equal(c.get(o,b,{playing:true}).y,2);assert.equal(calls,2);
 c.get(o,b);c.get(o,b);assert.equal(calls,4);
});
test('fringe reuses native depth order, coordinates and chunk identity in play, invalidates catalog and edit',()=>{
 let calls=0;
 const c=createSculptFringeObjectDrawCacheV1(objects=>{calls++;return objects;});
 const chunk=(col,row)=>({col,row,terrain:{}}),north=chunk(0,-8),south=chunk(0,8);
 const o=(id,x,y)=>({id,transform:{x,y,scaleX:1,scaleY:1}});
 const fringe={chunks:[north,south],objects:[o('B',42,-10),o('C',56,170),o('A',28,-40),o('skip',-4,-10),o('inside',28,42)]};
 const params={width:224,height:168,tileWidth:28,tileHeight:21,catalog:{},playing:true};
 const a=c.get(fringe,params);
 assert.deepEqual(a.back.map(e=>e.local.id),['A','B']);assert.equal(a.back[0].local.transform.y,128);
 assert.deepEqual(a.front.map(e=>e.local.id),['C']);assert.equal(a.front[0].local.transform.y,2);
 assert.strictEqual(a.front[0].chunk,south);
 assert.strictEqual(c.get(fringe,params),a);assert.equal(calls,1);
 c.get(fringe,{...params,catalog:{}});assert.equal(calls,2);
 c.get(fringe,{...params,playing:false});assert.equal(calls,3);
});
