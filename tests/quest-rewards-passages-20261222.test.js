import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeQuestProgressionV1,newQuestProgressionStateV1,applyQuestProgressionV1,questDestroyedTargetsV1,questObjectStepV1} from '../src/world/quest-progression-v1.js';
import {questRewardLinesV1,questActorOffersV1,questJournalV1} from '../src/world/quest-journal-v1.js';
import {worldProgressionPlacementRefV1,projectWorldQuestAreaV1,compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';
import {proposeWorldQuestCommandV1} from '../src/play/world-quest-progression-runtime-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';
import {createQuestProgressionClientV1} from '../src/play/quest-progression-client-v1.js';

const dam=worldProgressionPlacementRefV1('object','village','barrage');
const giver=worldProgressionPlacementRefV1('actor','village','ancien');
const reward={currency:50,items:[{itemId:'potion',quantity:2,label:'Potion'},{itemId:'fragment:feralune',quantity:3}],xpStones:{quantity:1,xp:100}};
const world={id:'monde',areas:[{id:'village',
 objects:[{id:'barrage',objectDefinitionId:'rocher',transform:{x:100,y:100}}],
 actors:[{id:'ancien',npc:{kind:'villager',name:'Ancien'},x:100,y:100}]}],portals:[],
 questProgression:{quests:[{id:'q',name:'Le barrage',giverId:giver,turnInId:null,
  objectives:[{id:'o',label:'Détruire le barrage',kind:'destroy',targetId:dam,quantity:1}],reward}],gates:[]}};
const definition=compileWorldQuestProgressionV1(world);
const accept=state=>applyQuestProgressionV1(definition,state,{id:'a',kind:'accept',questId:'q',actorId:giver}).state;
const navigation={currentAreaId:'village',x:110,y:100};
const destroy=(state,extra={})=>proposeWorldQuestCommandV1({world,definition,committedState:state,navigation,areaId:'village',
 eventId:'d',command:{kind:'destroy',areaId:'village',objectId:'barrage'},now:1,sampleLevel:()=>0,...extra});

test('several reward objects keep their display names and read as player text',()=>{
 assert.deepEqual(definition.quests[0].reward.items,reward.items);
 assert.deepEqual(questRewardLinesV1(definition.quests[0].reward),
  ['50 pièces','2 × Potion','3 × Fragment de feralune','1 pierre d’XP (100 XP)']);
 const legacy=normalizeQuestProgressionV1({quests:[{...world.questProgression.quests[0],reward:{items:[{itemId:'potion',quantity:1}]}}]});
 assert.equal('label' in legacy.quests[0].reward.items[0],false);
});

test('the dam can only be destroyed during its accepted quest step and nearby',()=>{
 const fresh=newQuestProgressionStateV1();
 assert.equal(destroy(fresh).accepted,false);
 const active=accept(fresh);
 assert.equal(questObjectStepV1(definition,active,dam).kind,'destroy');
 assert.equal(destroy(active,{navigation:{...navigation,x:900}}).reason,'too-far');
 assert.equal(destroy(active,{command:{kind:'interact',areaId:'village',objectId:'barrage'}}).accepted,false);
 const done=destroy(active);
 assert.equal(done.accepted,true);
 assert.equal(done.state.quests[0].status,'completed');
 assert.ok(done.effects.some(e=>e.kind==='reward'&&e.items.length===2));
 assert.ok(questDestroyedTargetsV1(definition,done.state).has(dam));
 assert.equal(projectWorldQuestAreaV1(world,definition,done.state,'village',2).objects.length,0);
 assert.equal(projectWorldQuestAreaV1(world,definition,active,'village',2).objects.length,1);
 assert.equal(world.areas[0].objects.length,1);
});

test('one obstacle cannot be destroyed by two quests',()=>{
 const twice={...world,questProgression:{gates:[],quests:[world.questProgression.quests[0],
  {...world.questProgression.quests[0],id:'q2'}]}};
 assert.throws(()=>compileWorldQuestProgressionV1(twice),/only be destroyed/);
});

test('the player reads rewards before accepting and is told once on completion',()=>{
 const fresh=newQuestProgressionStateV1();
 const offer=questActorOffersV1(definition,fresh,giver,null)[0];
 assert.equal(offer.action,'accept');
 assert.ok(offer.rewards.includes('2 × Potion'));
 const client=createQuestProgressionClientV1({world,sessionId:'s',worldFingerprint:'f'});
 const snapshot=(revision,state)=>({schema:'gensrpg.capture.v2.quest-progression.snapshot.v1',sessionId:'s',worldId:'monde',worldFingerprint:'f',revision,now:revision,state});
 const active=accept(fresh),done=destroy(active).state;
 assert.equal(client.accept(snapshot(1,active)),true);
 assert.equal(client.objectGate('village','barrage').action,'destroy');
 assert.deepEqual(client.takeCompletions(),[]);
 assert.equal(client.accept(snapshot(2,done)),true);
 assert.equal(client.takeCompletions()[0].title,'Le barrage');
 assert.equal(client.accept(snapshot(3,done)),true);
 assert.deepEqual(client.takeCompletions(),[]);
 assert.equal(client.objectGate('village','barrage'),null);
 assert.equal(questJournalV1(definition,done).completed[0].rewards.length,4);
});

test('the Adventure owner accepts the destroy command through its existing command path',()=>{
 let session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'s',status:'playing',world:{mapRef:'monde'},
  inventory:{currency:0,items:{}},rules:{loot:{items:[{id:'potion'}]},fragmentRecruitment:{enabled:true}}};
 const store={load:()=>structuredClone(session),save:next=>{session=structuredClone(next);}};
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'f',fragmentSpeciesIds:['feralune']});
 const run=(eventId,command)=>owner.transact({store,kind:'command',eventId,command,now:5,areaId:'village',navigation,
  sampleLevel:()=>0,actorViews:world.areas[0].actors});
 const accepted=run('accept',{kind:'accept',questId:'q',actorId:'ancien'});
 assert.equal(accepted.ok,true,accepted.reason);
 const boom=run('boom',{kind:'destroy',areaId:'village',objectId:'barrage'});
 assert.equal(boom.ok,true,boom.reason);
 assert.equal(session.inventory.currency,50);
 assert.deepEqual(session.inventory.items,{potion:2,'fragment:feralune':3});
 assert.equal(session.inventory.xpStones.length,1);
});
