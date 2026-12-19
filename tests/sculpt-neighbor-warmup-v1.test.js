import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptNeighborWarmupV1,freezeSculptPlayWorldV1} from '../src/play/sculpt-neighbor-warmup-v1.js';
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

test('A to B rotates neighbors and asset budget; previously prepared scenes stay bounded',async()=>{
 const [a,b,c,d]=['a','b','c','d'].map(id=>Object.freeze({id}));
 const world=Object.freeze({areas:[a,b,c,d],portals:[['a','b'],['a','c'],['b','c'],['b','d'],['d','a']].map(([sourceAreaId,targetAreaId])=>({enabled:true,sourceAreaId,targetAreaId}))});
 let current={world,sourceId:'a',catalog:{},materialRegistry:{}};
 const queue=[],prepared=[],loaded=[];
 const w=createSculptNeighborWarmupV1({schedule:f=>queue.push(f),isCurrent:x=>x.sourceId===current.sourceId,maxAssets:2,
  prepare(area){prepared.push(area.id);return {scene:Object.freeze({id:area.id}),assets:[{key:'shared'},{key:area.id}]};},
  async load(task){loaded.push(task.key);}});
 async function drain(){for(let i=0;i<12;i++){w.pump(current);if(!queue.length)return;await queue.shift()({timeRemaining:()=>10});}throw Error('Idle queue did not drain');}
 await drain();
 assert.deepEqual(prepared,['b','c']);assert.deepEqual(loaded,['shared','b']);
 const cScene=w.get(c,current);assert.ok(cScene);
 current={...current,sourceId:'b'};await drain();
 assert.equal(w.get(c,current),cScene);
 assert.equal(w.get(d,current).id,'d');
 assert.deepEqual(prepared,['b','c','d']);assert.deepEqual(loaded,['shared','b','c','d']);
 assert.equal(w.stats().scenes,3);
 current={...current,sourceId:'d'};await drain();
 assert.equal(w.get(c,current),null);assert.equal(w.get(a,current).id,'a');
 assert.equal(w.stats().scenes,2);
});

test('canonical play mount freezes a validated JSON world in place without copying or changing bytes',()=>{
 const world={id:'world',areas:[{id:'a',objects:[{transform:{x:20,y:30}}]}],portals:[]};
 const original=JSON.stringify(world),area=world.areas[0];
 assert.equal(freezeSculptPlayWorldV1(world),world);
 assert.equal(world.areas[0],area);
 assert.equal(JSON.stringify(world),original);
 assert.ok(Object.isFrozen(world));
 assert.ok(Object.isFrozen(world.areas));
 assert.ok(Object.isFrozen(area));
 assert.ok(Object.isFrozen(area.objects[0].transform));
 assert.throws(()=>{area.objects[0].transform.x=99;},TypeError);
});

test('initial mounted scene is retained and returned by canonical reverse portal',async()=>{
 const [a,b]=['a','b'].map(id=>Object.freeze({id}));
 const world=Object.freeze({areas:[a,b],portals:[{enabled:true,sourceAreaId:'a',targetAreaId:'b'},{enabled:true,sourceAreaId:'b',targetAreaId:'a'}]});
 const active=Object.freeze({id:'a',terrain:{}});
 let current={world,sourceId:'a',activeScene:active,catalog:{},materialRegistry:{}};
 const queue=[],pruned=[];
 const w=createSculptNeighborWarmupV1({schedule:f=>queue.push(f),isCurrent:c=>c.sourceId===current.sourceId,prepare(area){return {scene:Object.freeze({id:area.id}),assets:[]};},load(){},pruneVisual(scenes){pruned.push(scenes);}});
 w.rememberActive(current);
 w.pump(current);await queue.shift()({timeRemaining:()=>10});
 const bScene=w.get(b,current);assert.ok(bScene);
 current={...current,sourceId:'b',activeScene:bScene};
 w.rememberActive(current);
 assert.equal(w.get(a,current),active);
 assert.ok(pruned.at(-1).includes(bScene));assert.ok(pruned.at(-1).includes(active));
 assert.deepEqual(w.stats().sceneIds.sort(),['a','b']);
});

test('all direct exits are warmed, nearest Portal first, each with its own asset budget',async()=>{
 const [a,b,c,d,e]=['a','b','c','d','e'].map(id=>Object.freeze({id}));
 const portals=[['b',90],['c',10],['d',50],['e',null]].map(([targetAreaId,x])=>({enabled:true,sourceAreaId:'a',targetAreaId,x}));
 const world=Object.freeze({areas:[a,b,c,d,e],portals});
 const context={world,sourceId:'a',catalog:{},materialRegistry:{}};
 let hero=0;const queue=[],prepared=[],loaded=[];
 const w=createSculptNeighborWarmupV1({schedule:f=>queue.push(f),isCurrent:()=>true,maxAreas:6,maxAssets:24,maxAssetsPerArea:2,
  rank(portal){if(portal.x===null)throw Error('no waypoint');return Math.abs(portal.x-hero);},
  prepare(area){prepared.push(area.id);return {scene:Object.freeze({id:area.id}),assets:[{key:'shared'},{key:area.id+'1'},{key:area.id+'2'}]};},
  async load(task){loaded.push(task.key);}});
 // rememberActive happens before the hero is placed; ranking uses the position at first pump.
 w.rememberActive(context);hero=100;
 for(let i=0;i<30;i++){w.pump(context);if(!queue.length)break;await queue.shift()({timeRemaining:()=>10});}
 assert.deepEqual(prepared,['b','d','c','e']);
 assert.deepEqual(loaded,['shared','b1','d1','d2','c1','c2','e1','e2']);
 assert.equal(w.stats().scenes,4);
 for(const area of [b,c,d,e])assert.ok(w.get(area,context));
});
