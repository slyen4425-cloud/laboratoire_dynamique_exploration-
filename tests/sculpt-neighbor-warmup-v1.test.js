import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptNeighborWarmupV1} from '../src/play/sculpt-neighbor-warmup-v1.js';
test('neighbor warmup is bounded, idle, deduplicated and exact-revision scoped',async()=>{
 const a=Object.freeze({id:'a'}),b=Object.freeze({id:'b'}),c=Object.freeze({id:'c'}),d=Object.freeze({id:'d'});
 const world=Object.freeze({areas:[a,b,c,d],portals:[{enabled:true,sourceAreaId:'a',targetAreaId:'b'},{enabled:true,sourceAreaId:'a',targetAreaId:'b'},{enabled:true,sourceAreaId:'a',targetAreaId:'c'},{enabled:true,sourceAreaId:'a',targetAreaId:'d'}]});
 const context={world,sourceId:'a',catalog:{},materialRegistry:{}};
 let current=true;const queue=[],prepared=[],loaded=[];
 const w=createSculptNeighborWarmupV1({schedule:f=>queue.push(f),isCurrent:()=>current,maxAssets:2,
  prepare(area){prepared.push(area.id);return {scene:Object.freeze({id:area.id}),assets:[{key:'shared'},{key:area.id}]};},
  async load(task){loaded.push(task.key);}});
 const tick=async(deadline=10)=>{w.pump(context);assert.equal(queue.length,1);await queue.shift()({timeRemaining:()=>deadline});};
 await tick(1);assert.equal(prepared.length,0);
 await tick();await tick();assert.deepEqual(prepared,['b','c']);
 assert.equal(w.get(b,context).id,'b');assert.equal(w.get(d,context),null);
 assert.equal(w.get(b,{...context,catalog:{}}),null);
 assert.equal(w.get(b,{...context,world:{...world}}),null);
 await tick();await tick();assert.deepEqual(loaded,['shared','b']);
 assert.equal(w.stats().attempted,2);
 w.pump(context);if(queue.length)await queue.shift()({timeRemaining:()=>10});
 current=false;w.pump(context);assert.equal(queue.length,0);
 assert.equal(w.stats().scenes,2);
});
test('a pending idle callback cannot prepare a stale area after transition',async()=>{
 let valid=true;const queued=[];
 const b=Object.freeze({id:'b'}),world=Object.freeze({areas:[b],portals:[{enabled:true,sourceAreaId:'a',targetAreaId:'b'}]});
 const w=createSculptNeighborWarmupV1({schedule:f=>queued.push(f),isCurrent:()=>valid,prepare(){throw Error('must not run');},load(){}});
 w.pump({world,sourceId:'a'});valid=false;await queued.shift()({timeRemaining:()=>10});
 assert.equal(w.stats().prepared,0);assert.equal(w.stats().failed,0);
});
