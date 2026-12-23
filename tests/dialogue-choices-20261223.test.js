import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMapActorNpcSettingsV1,nearestDialogNpcV1,normalizeNpcChoicesV1} from '../src/actors/map-actor-npc-settings-v1.js';
import {compileWorldQuestProgressionV1,dialogueGiftQuestIdV1,worldProgressionPlacementRefV1} from '../src/world/world-quest-progression-v1.js';
import {questJournalV1,questActorDialogueV1} from '../src/world/quest-journal-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';

const gift={kind:'gift',giftId:'gabc',currency:5,items:[{itemId:'potion',quantity:2,label:'Potion'}]};
const choices=[{label:'Un cadeau ?',reply:'Tiens.',action:gift},
 {label:'Parle-moi du village',reply:'Il est calme.',choices:[{label:'Et la forêt ?',action:{kind:'battle',creatureId:'loup',level:4}}]},
 {label:'Une mission ?',action:{kind:'quest',questId:'q'}}];

test('answers are optional and legacy NPC settings are unchanged',()=>{
 const legacy=normalizeMapActorNpcSettingsV1({kind:'dialogue',name:'A',dialogue:'Bonjour'});
 assert.equal(Object.hasOwn(legacy,'choices'),false);
 assert.equal(Object.hasOwn(normalizeMapActorNpcSettingsV1({...legacy,choices:[]}),'choices'),false);
 const full=normalizeMapActorNpcSettingsV1({kind:'dialogue',choices});
 assert.deepEqual(normalizeMapActorNpcSettingsV1(full),full);
 // An NPC that only has answers can still be talked to.
 assert.ok(nearestDialogNpcV1([{id:'a',x:0,y:0,npc:full}],{x:0,y:0}));
});

test('invalid answers are refused',()=>{
 assert.throws(()=>normalizeNpcChoicesV1([{label:''}]),/vide/);
 assert.throws(()=>normalizeNpcChoicesV1(Array(5).fill({label:'x'})),/Au plus/);
 assert.throws(()=>normalizeNpcChoicesV1([{label:'x',action:{kind:'gift',giftId:'g',items:[],currency:0}}]),/Cadeau vide/);
 assert.throws(()=>normalizeNpcChoicesV1([{label:'x',action:{kind:'teleport'}}]),/inconnue/);
 let deep={label:'x'};for(let i=0;i<3;i++)deep={label:'x',choices:[deep]};
 assert.throws(()=>normalizeNpcChoicesV1([deep]),/Au plus/);
});

test('a dialogue gift is granted once by the Adventure owner and never shown as a quest',()=>{
 const npc=normalizeMapActorNpcSettingsV1({kind:'dialogue',name:'Mamie',choices});
 const actor={id:'mamie',x:100,y:100,npc};
 const world={id:'monde',portals:[],areas:[{id:'ferme',objects:[],actors:[actor,{...actor,id:'copie',x:900}]}]};
 const definition=compileWorldQuestProgressionV1(world);
 assert.equal(definition.quests.length,2,'a copied NPC keeps its own gift');
 const questId=dialogueGiftQuestIdV1('ferme','mamie','gabc');
 let session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'s',status:'playing',world:{mapRef:'monde'},
  inventory:{currency:0,items:{}},rules:{loot:{items:[{id:'potion'}]}}};
 const store={load:()=>structuredClone(session),save:next=>{session=structuredClone(next);}};
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'f'});
 let n=0;
 const run=command=>owner.transact({store,kind:'command',eventId:'e'+(++n),command,now:5+n,areaId:'ferme',
  navigation:{currentAreaId:'ferme',x:100,y:100},actorViews:[actor]});
 assert.equal(run({kind:'accept',questId,actorId:'mamie'}).ok,true);
 assert.equal(run({kind:'talk',actorId:'mamie'}).ok,true);
 assert.deepEqual(session.inventory,{currency:5,items:{potion:2}});
 assert.equal(run({kind:'accept',questId,actorId:'mamie'}).ok,false);
 assert.equal(session.inventory.currency,5);
 const state=session.questProgression.state;
 assert.deepEqual(questJournalV1(definition,state),{current:[],completed:[]});
 assert.equal(questActorDialogueV1(definition,state,worldProgressionPlacementRefV1('actor','ferme','mamie'),[]),null);
});
