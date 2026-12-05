import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldObjectInteractionV1 as normalize} from '../src/world/world-object-interaction-v1.js';
import {normalizeWorldObjectPlacement,resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
import {updateSculptPreviewObject,serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {objectDefinitionCatalogV1} from '../src/objects/object-definition-catalog.js';
const message={enabled:true,action:'message',label:'Fouiller',message:'La caisse est vide.',radius:64,once:false};
const reward={...message,action:'reward',once:true,currency:10,items:[{itemId:'test-item-reference',quantity:2}]};
test('legacy unchanged and only selected placement carries authored interaction',()=>{
 const catalog={get:id=>id==='fixture'?{id,kind:'decor',schemaVersion:1,baseSize:{width:32,height:32}}:null};
 const a=normalizeWorldObjectPlacement({id:'fixture-a',objectDefinitionId:'fixture',transform:{x:40,y:50}},0,catalog);
 const b=normalizeWorldObjectPlacement({...a,id:'fixture-b'},1,catalog);
 assert.equal(Object.hasOwn(a.overrides,'interaction'),false);
 const edited=updateSculptPreviewObject([a,b],a.id,{interaction:reward},catalog);
 assert.deepEqual(edited[0].overrides.interaction,normalize(reward));
 assert.deepEqual(edited[1],b);
 assert.deepEqual(resolveWorldObjectPlacement(edited[0],catalog).interaction,normalize(reward));
 const moved=updateSculptPreviewObject(edited,a.id,{x:55,flipX:true},catalog);
 assert.deepEqual(moved[0].overrides.interaction,normalize(reward));
 const disabled=updateSculptPreviewObject(moved,a.id,{interaction:null},catalog);
 assert.equal(Object.hasOwn(disabled[0].overrides,'interaction'),false);
});
test('reward contracts reject repeated grant, duplicate IDs, invalid quantity, and missing action',()=>{
 for(const bad of [{...reward,once:false},{...reward,items:[...reward.items,...reward.items]},{...reward,items:[{itemId:'x',quantity:0}]},{...reward,items:[],currency:0},{...reward,action:'script'},{...message,radius:0}]){
  assert.throws(()=>normalize(bad));
 }
 assert.equal(normalize(null),null);
 assert.deepEqual(normalize(message),message);
});

import {nearestSculptObjectInteractionV1,objectInteractionPreviewV1,objectInteractionKeyV1} from '../src/play/sculpt-object-interaction-runtime-v1.js';
test('nearest interaction respects radius, actual altitude and separate placement identities',()=>{
 const player={x:50,y:50};
 const object=(id,x,y,interaction=reward)=>({id,transform:{x,y},overrides:{interaction}});
 const a=object('a',60,50),b=object('b',70,50),above=object('above',51,50),far=object('far',150,50);
 const consumed=new Set(),opts={areaId:'zone-a',consumed,sampleLevel:x=>x===51?5:2};
 assert.equal(nearestSculptObjectInteractionV1([far,b,above,a],player,opts),a);
 const result=objectInteractionPreviewV1(a,opts);
 assert.deepEqual(result,{message:reward.message,currency:10,items:reward.items});
 assert.equal(objectInteractionPreviewV1(a,opts),null);
 assert.equal(nearestSculptObjectInteractionV1([a,b],player,opts),b);
 assert.equal(nearestSculptObjectInteractionV1([a],player,{...opts,areaId:'zone-b'}),a);
 assert.notEqual(objectInteractionKeyV1('a:b','c'),objectInteractionKeyV1('a','b:c'));
 assert.equal(objectInteractionPreviewV1(object('note',60,50,message),opts).message,message.message);
 assert.equal(objectInteractionPreviewV1(object('note',60,50,message),opts).message,message.message);
});

import {createObjectInteractionStateQueryV1} from '../src/play/sculpt-object-interaction-runtime-v1.js';
test('state recovery is bounded, rejects late acknowledgements, and stops on confirmed owner reply',()=>{
 const sends=[],timers=new Map();let counter=0,unavailable=0;
 const query=createObjectInteractionStateQueryV1({
  createId:()=>String(++counter),send:data=>sends.push(data),
  schedule:fn=>{const id=Symbol();timers.set(id,fn);return id;},
  cancel:id=>timers.delete(id),onUnavailable:()=>unavailable++
 });
 const expire=()=>{assert.equal(timers.size,1);[...timers.values()][0]();};
 query.start('session-a');
 assert.deepEqual(sends,[{sessionId:'session-a',requestId:'1'}]);
 expire();
 assert.equal(query.accept('1'),false);
 assert.equal(query.accept('2'),true);
 assert.equal(timers.size,0);
 assert.equal(unavailable,0);
 query.start('session-a');expire();expire();expire();
 assert.equal(sends.length,5);
 assert.equal(unavailable,1);
 assert.equal(timers.size,0);
 assert.equal(query.accept('5'),false);
 query.start('session-a');
 query.start('session-b');
 assert.equal(query.accept('6'),false);
 assert.deepEqual(sends.at(-1),{sessionId:'session-b',requestId:'7'});
 query.stop();
 assert.equal(query.accept('7'),false);
 assert.equal(timers.size,0);
});

test('rest is repeatable and contains no reward, even with authored extra currency',()=>{
 const rest=normalize({...message,action:'rest',once:true,currency:999,items:reward.items});
 assert.equal(rest.once,false);assert.equal(rest.currency,undefined);assert.equal(rest.items,undefined);
 const object={id:'bed',transform:{x:50,y:50},overrides:{interaction:rest}};
 const consumed=new Set(),opts={areaId:'room',consumed,sampleLevel:()=>0};
 assert.ok(nearestSculptObjectInteractionV1([object],{x:50,y:50},opts));
 assert.deepEqual(objectInteractionPreviewV1(object,opts),{message:rest.message,currency:0,items:[]});
 assert.ok(objectInteractionPreviewV1(object,opts));assert.equal(consumed.size,0);
});
