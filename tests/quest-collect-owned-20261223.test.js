import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeQuestProgressionV1,newQuestProgressionStateV1,applyQuestProgressionV1} from '../src/world/quest-progression-v1.js';
import {worldProgressionPlacementRefV1} from '../src/world/world-quest-progression-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';

const hay='asset:hay';
const bag=n=>({quantityOf:id=>id===hay?n:0});
const spot=id=>({areaId:'farm',placementId:id});
function definition(objective,quantity=1){
 return normalizeQuestProgressionV1({
  pickups:['a1','b1','c1'].map(id=>({...spot(id),objectDefinitionId:'hay',quantity:1})),
  quests:[{id:'quest.hay',name:'Foin',giverId:'farmer',turnInId:'farmer',
   objectives:[{id:'o1',label:'Foin',kind:'collect',targetId:hay,quantity,...objective}],
   turnInItems:[{itemId:hay,quantity}]}]});
}
const accept={id:'e.accept',kind:'accept',questId:'quest.hay',actorId:'farmer'};
const collected=(...ids)=>({...newQuestProgressionStateV1(),
 collectedPickups:ids.map(id=>({...spot(id),pickedAt:1}))});

for(const [name,objective,ids,quantity] of [
 ['any hay',{},['a1'],1],
 ['one named placement',{pickup:spot('a1')},['a1'],1],
 ['a group of placements',{pickupGroup:[spot('a1'),spot('b1')]},['a1','b1'],2]]){
 test('objects picked up before accepting count: '+name,()=>{
  const def=definition(objective,quantity);
  const r=applyQuestProgressionV1(def,collected(...ids),accept,bag(ids.length));
  assert.equal(r.state.quests[0].status,'ready');
  const done=applyQuestProgressionV1(def,r.state,{id:'e.turn',kind:'turnIn',questId:'quest.hay',actorId:'farmer'},bag(ids.length));
  assert.equal(done.state.quests[0].status,'completed');
  assert.equal(done.effects[0].kind,'consume');
 });
}
test('a save already stuck recovers on the next read',()=>{
 const def=definition({});
 const stuck=applyQuestProgressionV1(def,newQuestProgressionStateV1(),accept,bag(0)).state;
 assert.equal(stuck.quests[0].status,'active');
 const r=applyQuestProgressionV1(def,stuck,{id:'e.read',kind:'refresh'},bag(1));
 assert.equal(r.state.quests[0].status,'ready');
});
test('a named placement not picked up does not count, and a partial stock counts partly',()=>{
 const named=applyQuestProgressionV1(definition({pickup:spot('a1')}),collected('b1'),accept,bag(1));
 assert.deepEqual(named.state.quests[0].progress,[0]);
 const part=applyQuestProgressionV1(definition({},3),newQuestProgressionStateV1(),accept,bag(2));
 assert.deepEqual(part.state.quests[0].progress,[2]);
});

test('the Adventure owner saves a stuck collect quest on the next read, with its reward',()=>{
 const farmer=worldProgressionPlacementRefV1('actor','ferme','fermier');
 const world={id:'monde',portals:[],areas:[{id:'ferme',actors:[{id:'fermier',npc:{kind:'quest',name:'Fermier'},x:100,y:100}],
   objects:[{id:'h1',objectDefinitionId:'hay',overrides:{interaction:{enabled:true,action:'pickup',label:'Ramasser',message:'Ramassé',radius:80,once:true,quantity:1,respawn:'never'}}}]}],
  questProgression:{gates:[],quests:[{id:'q',name:'Foin',giverId:farmer,
   objectives:[{id:'o',label:'Foin',kind:'collect',targetId:hay,quantity:1}],reward:{currency:10,items:[]}}]}};
 let session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'s',status:'playing',world:{mapRef:'monde'},
  inventory:{currency:0,items:{}},rules:{loot:{items:[]}}};
 const store={load:()=>structuredClone(session),save:next=>{session=structuredClone(next);}};
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'f'});
 assert.equal(owner.transact({store,kind:'command',eventId:'e1',command:{kind:'accept',questId:'q',actorId:'fermier'},now:5,
  areaId:'ferme',navigation:{currentAreaId:'ferme',x:100,y:100},actorViews:world.areas[0].actors}).ok,true);
 assert.equal(session.questProgression.state.quests[0].status,'active');
 // Hay obtained without a pickup event, as in a save already stuck.
 session.inventory.items[hay]=1;
 owner.readConfirmed({store,now:6,eventId:'read1'});
 assert.equal(session.questProgression.state.quests[0].status,'completed');
 assert.equal(session.inventory.currency,10);
 owner.readConfirmed({store,now:7,eventId:'read2'});
 assert.equal(session.inventory.currency,10);
});
