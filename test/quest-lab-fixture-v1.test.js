import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestLabFixtureV1} from '../src/play/quest-lab-fixture-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';
import {createQuestProgressionClientV1} from '../src/play/quest-progression-client-v1.js';
import {createNewExplorationPlay,createExplorationPlayProgressWriter,readExplorationPlay,playWorldFingerprint} from '../src/play/exploration-play-session.js';
import {serializeWorldBuilderDraft,importWorldBuilderDocument} from '../src/builder/world-builder-draft.js';
import {quickQuestChoicesV1} from '../src/builder/world-quick-quest-v1.js';
import {USER_NPC_SCHEMA_V1} from '../src/actors/user-npc-definition-v1.js';
import {applyPortalTransition} from '../src/world/portal-model.js';
test('disposable lab fixture roundtrips and completes flowers, gate, native arrival and replay',()=>{
 const original=createQuestLabFixtureV1({actorDefinitionId:'capture:creature:fixture'});
 const world=importWorldBuilderDocument(serializeWorldBuilderDraft(original));
 assert.equal(serializeWorldBuilderDraft(world),serializeWorldBuilderDraft(original));
 const fp=playWorldFingerprint(world),sessionId='quest-lab-test';
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:fp});
 const client=createQuestProgressionClientV1({world,sessionId,worldFingerprint:fp});
 const initial=world.areas.find(a=>a.id===world.initialAreaId),giver=initial.actors[0];
 const portal=world.portals.find(p=>p.sourceAreaId===initial.id),q=owner.definition.quests[0],follow=owner.definition.quests[1];
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 createNewExplorationPlay(storage,world,{sessionId});
 const write=createExplorationPlayProgressWriter(storage,world,{sessionId});
 let save={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId,status:'playing',world:{mapRef:world.id},inventory:{currency:0,items:{}},rules:{loot:{items:[]}}};
 const store={load:()=>structuredClone(save),save:s=>{save=structuredClone(s);}};
 let navigation=readExplorationPlay(storage,world,{sessionId});
 const now=1000;
 const command=(eventId,command)=>owner.transact({store,kind:'command',eventId,now,areaId:initial.id,navigation,actorViews:[giver],sampleLevel:()=>2,command});
 assert.equal(client.accept(owner.readConfirmed({store,now,eventId:'initial'})),true);
 assert.equal(client.portalAllowed(portal.id),false);
 assert.equal(command('accept',{kind:'accept',questId:q.id,actorId:giver.id}).ok,true);
 for(const placement of initial.objects.filter(p=>p.overrides?.interaction?.action==='pickup')){
  navigation=write({currentAreaId:initial.id,x:placement.transform.x,y:placement.transform.y});
  const result=owner.transact({store,kind:'pickup',eventId:'pickup:'+placement.id,now,navigation,areaId:initial.id,objectId:placement.id,sampleLevel:()=>2});
  assert.equal(result.ok,true);assert.equal(client.accept(result.progression),true);
 }
 assert.equal(save.questProgression.state.quests[0].status,'ready');
 assert.equal(client.projectArea(initial.id).objects.length,1);
 navigation=write({currentAreaId:initial.id,x:giver.x,y:giver.y});
 const turn=command('turn',{kind:'turnIn',questId:q.id,actorId:giver.id});
 assert.equal(turn.ok,true);assert.equal(client.accept(turn.progression),true);
 assert.deepEqual(save.inventory,{currency:15,items:{}});
 assert.equal(client.projectArea(initial.id).objects.length,0);assert.equal(client.portalAllowed(portal.id),true);
 assert.equal(command('next',{kind:'accept',questId:follow.id,actorId:giver.id}).ok,true);
 const target=applyPortalTransition(world,navigation,portal);
 const receipt={requestId:crypto.randomUUID(),fromAreaId:initial.id,toAreaId:target.currentAreaId,portalId:portal.id};
 navigation=write({...target,questArrival:receipt});
 // Ordinary movement and fresh native reader retain the exact receipt.
 navigation=write({currentAreaId:target.currentAreaId,x:target.x,y:target.y});
 assert.deepEqual(readExplorationPlay(storage,world,{sessionId}).questArrival,receipt);
 const arrival={store,kind:'confirmedArrival',eventId:receipt.requestId,now,navigation,arrival:{...receipt,confirmed:true,sessionId,worldFingerprint:fp}};
 const result=owner.transact(arrival);
 assert.equal(result.ok,true);assert.equal(client.accept(result.progression),true);assert.equal(client.journal().completed.length,2);
 assert.equal(owner.transact(arrival).ok,false);
 assert.equal(save.inventory.currency,15);
});
test('quest authoring resolves shared NPCs without persisting duplicate profile',()=>{
 const world=createQuestLabFixtureV1({actorDefinitionId:'npc.user.test'});
 const area=world.areas[0],actor=area.actors[0],{npc,...bare}=actor;
 const copy={...world,areas:world.areas.map(a=>a.id===area.id?{...a,actors:[bare]}:a)};
 assert.equal(quickQuestChoicesV1(copy).npcs.length,0);
 const choices=quickQuestChoicesV1(copy,null,id=>id===bare.actorDefinitionId?{schema:USER_NPC_SCHEMA_V1,npc}:null);
 assert.equal(choices.npcs.length,1);assert.match(choices.npcs[0].label,/Jardinier/);
 assert.equal(Object.hasOwn(copy.areas[0].actors[0],'npc'),false);
});

test('completed quest never returns as an offer and native conversation no longer repeats original request',()=>{
 const world=createQuestLabFixtureV1({actorDefinitionId:'capture:creature:fixture'});
 const fp=playWorldFingerprint(world),sessionId='quest-feedback-test';
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:fp});
 const client=createQuestProgressionClientV1({world,sessionId,worldFingerprint:fp});
 const area=world.areas[0],actor=area.actors[0],q=owner.definition.quests[0],next=owner.definition.quests[1];
 let save={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId,status:'playing',world:{mapRef:world.id},inventory:{currency:0,items:{}},rules:{loot:{items:[]}}};
 const store={load:()=>structuredClone(save),save:s=>{save=structuredClone(s);}};
 const base={store,now:1000,areaId:area.id,navigation:{currentAreaId:area.id,x:actor.x,y:actor.y},actorViews:[actor],sampleLevel:()=>2};
 assert.equal(client.accept(owner.readConfirmed({store,now:1000,eventId:'initial'})),true);
 assert.equal(client.actorDialogue(area.id,actor.id),null);
 const send=(eventId,command)=>{
  const reply=owner.transact({...base,kind:'command',eventId,command});
  assert.equal(client.accept(reply.progression),true);return reply;
 };
 assert.equal(send('accept',{kind:'accept',questId:q.id,actorId:actor.id}).ok,true);
 assert.match(client.actorDialogue(area.id,actor.id),/Mission en cours/);
 for(const p of area.objects.filter(x=>x.overrides?.interaction?.action==='pickup')){
  const result=owner.transact({...base,kind:'pickup',eventId:'pickup:'+p.id,objectId:p.id,navigation:{currentAreaId:area.id,x:p.transform.x,y:p.transform.y}});
  assert.equal(result.ok,true);assert.equal(client.accept(result.progression),true);
 }
 assert.match(client.actorDialogue(area.id,actor.id),/valider la mission/);
 assert.equal(send('turn',{kind:'turnIn',questId:q.id,actorId:actor.id}).ok,true);
 assert.equal(client.actorOffers(area.id,actor.id).some(o=>o.questId===q.id),false);
 assert.match(client.actorDialogue(area.id,actor.id),/nouvelle mission/);
 assert.equal(client.actorOffers(area.id,actor.id)[0].questId,next.id);
 assert.equal(send('again',{kind:'accept',questId:q.id,actorId:actor.id}).ok,false);
 assert.equal(send('turn-again',{kind:'turnIn',questId:q.id,actorId:actor.id}).ok,false);
 assert.equal(save.inventory.currency,15);
 const reloaded=createQuestProgressionClientV1({world,sessionId,worldFingerprint:fp});
 assert.equal(reloaded.accept(owner.readConfirmed({store,now:1000,eventId:'reload'})),true);
 assert.equal(reloaded.actorOffers(area.id,actor.id).some(o=>o.questId===q.id),false);
 assert.match(reloaded.actorDialogue(area.id,actor.id),/nouvelle mission/);
});
test('quest asset choices display canonical friendly labels and reward edits preserve quest identity',async()=>{
 const {editQuestRewardV1}=await import('../src/builder/world-quick-quest-v1.js');
 const world=createQuestLabFixtureV1({actorDefinitionId:'capture:creature:fixture'});
 const q=world.questProgression.quests[0],catalog={get:()=>({label:'Bleuet des champs'})};
 const choice=quickQuestChoicesV1(world,catalog).items[0];
 assert.equal(choice.label,'Bleuet des champs');assert.equal(choice.count,3);assert.equal(choice.location,'Le village');
 assert.equal(quickQuestChoicesV1(world).items[0].label.includes('asset:'),false);
 const edited=editQuestRewardV1(world,q.id,{currency:25,itemId:choice.id,quantity:2},{catalog});
 assert.deepEqual(edited.questProgression.quests[0].reward,{currency:25,items:[{itemId:choice.id,quantity:2}]});
 assert.equal(edited.questProgression.quests[0].id,q.id);
 assert.deepEqual(edited.questProgression.quests[0].objectives,q.objectives);
 assert.equal(q.reward.currency,15);
 const removed=editQuestRewardV1(edited,q.id,{currency:25,itemId:choice.id,quantity:0},{catalog});
 assert.deepEqual(removed.questProgression.quests[0].reward.items,[]);
 assert.throws(()=>editQuestRewardV1(world,q.id,{currency:25,itemId:'unknown',quantity:1},{catalog}),/disponible/);
});

test('quest XP stones are authored, roundtrip and awarded once, without direct creature XP',async()=>{
 const {editQuestRewardV1}=await import('../src/builder/world-quick-quest-v1.js');
 const original=createQuestLabFixtureV1({actorDefinitionId:'capture:creature:fixture'});
 const questId=original.questProgression.quests[0].id;
 assert.throws(()=>editQuestRewardV1(original,questId,{currency:0,xpStoneQuantity:2,xpStoneXp:0}),/pierre/);
 const authored=editQuestRewardV1(original,questId,{currency:0,xpStoneQuantity:2,xpStoneXp:500});
 const world=importWorldBuilderDocument(serializeWorldBuilderDraft(authored));
 assert.deepEqual(world.questProgression.quests[0].reward.xpStones,{quantity:2,xp:500});
 assert.deepEqual(editQuestRewardV1(world,questId,{currency:0,xpStoneQuantity:0}).questProgression.quests[0].reward,{currency:0,items:[]});
 const fp=playWorldFingerprint(world),sessionId='xp-stone-recipe',area=world.areas[0],actor=area.actors[0];
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:fp});
 let save={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId,status:'playing',world:{mapRef:world.id},inventory:{currency:0,items:{}},rules:{loot:{items:[]}},party:{active:{xp:20},reserve:[]}};
 const store={load:()=>structuredClone(save),save:s=>{save=structuredClone(s);}};
 const base={store,now:1000,areaId:area.id,navigation:{currentAreaId:area.id,x:actor.x,y:actor.y},actorViews:[actor],sampleLevel:()=>2};
 const send=(eventId,kind)=>owner.transact({...base,kind:'command',eventId,command:{kind,questId,actorId:actor.id}});
 assert.equal(send('accept','accept').ok,true);
 for(const placement of area.objects.filter(p=>p.overrides?.interaction?.action==='pickup')){
  assert.equal(owner.transact({...base,kind:'pickup',eventId:'pickup:'+placement.id,objectId:placement.id,navigation:{currentAreaId:area.id,x:placement.transform.x,y:placement.transform.y}}).ok,true);
 }
 assert.equal(send('turn','turnIn').ok,true);
 assert.equal(save.party.active.xp,20);
 assert.equal(save.inventory.xpStones.length,2);
 assert.equal(new Set(save.inventory.xpStones.map(s=>s.sourceInstanceId)).size,2);
 assert.ok(save.inventory.xpStones.every(s=>s.sourceQuestId===questId&&s.xp===500&&!Object.hasOwn(s,'sourceSpeciesId')));
 assert.equal(send('repeat','turnIn').ok,false);
 assert.equal(save.inventory.xpStones.length,2);
 owner.readConfirmed({store,now:1000,eventId:'reload'});
 assert.equal(save.inventory.xpStones.length,2);
});

test('quest asset alias roundtrips without changing placements or hand-written objective text',async()=>{
 const {editQuestAssetLabelV1,quickQuestChoicesV1}=await import('../src/builder/world-quick-quest-v1.js');
 const original=createQuestLabFixtureV1({actorDefinitionId:'capture:creature:fixture'});
 const asset=quickQuestChoicesV1(original).items[0],quest=original.questProgression.quests[0];
 const next=editQuestAssetLabelV1(original,asset.definitionId,'Fleur lunaire');
 const restored=importWorldBuilderDocument(serializeWorldBuilderDraft(next));
 assert.equal(quickQuestChoicesV1(restored).items[0].label,'Fleur lunaire');
 assert.equal(quickQuestChoicesV1(restored).items[0].id,asset.id);
 assert.deepEqual(restored.areas,original.areas);
 assert.deepEqual(restored.questProgression.quests[0].objectives,quest.objectives);
 assert.equal(quickQuestChoicesV1(editQuestAssetLabelV1(restored,asset.definitionId,'',{catalog:{get:()=>({label:'Bleuet'})}}),{get:()=>({label:'Bleuet'})}).items[0].label,'Bleuet');
});
test('quest fragments use official species selection and the same atomic reward transaction',async()=>{
 const {editQuestRewardV1}=await import('../src/builder/world-quick-quest-v1.js');
 const original=createQuestLabFixtureV1({actorDefinitionId:'capture:creature:fixture'});
 const questId=original.questProgression.quests[0].id;
 const creatures=[{id:'species.fixture',name:'Créature de test'}],itemId='fragment:'+creatures[0].id;
 assert.throws(()=>editQuestRewardV1(original,questId,{currency:15,itemId,quantity:3}),/disponible/);
 const world=editQuestRewardV1(original,questId,{currency:15,itemId,quantity:3},{creatures});
 const fp=playWorldFingerprint(world),area=world.areas[0],actor=area.actors[0];
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:fp,fragmentSpeciesIds:creatures.map(c=>c.id)});
 let save={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'fragment-test',status:'playing',world:{mapRef:world.id},inventory:{currency:0,items:{}},rules:{loot:{items:[]},fragmentRecruitment:{enabled:true}}};
 const store={load:()=>structuredClone(save),save:s=>{save=structuredClone(s);}};
 const base={store,now:1000,areaId:area.id,navigation:{currentAreaId:area.id,x:actor.x,y:actor.y},actorViews:[actor],sampleLevel:()=>2};
 const send=(engine,eventId,kind)=>engine.transact({...base,kind:'command',eventId,command:{kind,questId,actorId:actor.id}});
 assert.equal(send(owner,'accept','accept').ok,true);
 for(const placement of area.objects.filter(p=>p.overrides?.interaction?.action==='pickup')){
  assert.equal(owner.transact({...base,kind:'pickup',eventId:'pickup:'+placement.id,objectId:placement.id,navigation:{currentAreaId:area.id,x:placement.transform.x,y:placement.transform.y}}).ok,true);
 }
 const before=structuredClone(save);
 const unknown=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:fp});
 assert.throws(()=>send(unknown,'turn','turnIn'),/Fragment de quête indisponible/);
 assert.deepEqual(save,before);
 assert.equal(send(owner,'turn','turnIn').ok,true);
 assert.equal(save.inventory.items[itemId],3);
 assert.equal(send(owner,'repeat','turnIn').ok,false);
 assert.equal(save.inventory.items[itemId],3);
});
