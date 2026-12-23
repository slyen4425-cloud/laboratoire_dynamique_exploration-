import {normalizeQuestProgressionV1,worldPickupAvailableV1,readQuestProgressionStateV1,questDestroyedTargetsV1,destructibleGateV1,questCaughtActorsV1} from './quest-progression-v1.js';
import {normalizeWorldObjectInteractionV1} from './world-object-interaction-v1.js';

// WorldDocument owns placements. Scenario pickup entries are a pure projection,
// never a second authored list, inventory catalog, or persisted copy.
export function compileWorldQuestProgressionV1(world){
 if(!world||!Array.isArray(world.areas))throw new Error('WorldDocument required');
 const scenario=world.questProgression??{};
 if(Object.hasOwn(scenario,'pickups'))throw new Error('Pickup settings belong to object placements');
 const pickups=[],destructibles=[];
 for(const area of world.areas){
  for(const placement of area.objects??[]){
   const interaction=normalizeWorldObjectInteractionV1(placement.overrides?.interaction);
   if(interaction?.action==='destroy')destructibles.push(destructibleGate(area.id,placement.id,interaction));
   if(interaction?.action!=='pickup')continue;
   pickups.push({areaId:area.id,placementId:placement.id,
    objectDefinitionId:placement.objectDefinitionId,quantity:interaction.quantity,
    respawn:interaction.respawn,delaySeconds:interaction.delaySeconds});
  }
 }
 const assetLabels=normalizeQuestAssetLabelsV1(scenario.assetLabels);
 const quests=[...(scenario.quests??[]),...dialogueGiftQuests(world)];
 const definition={...normalizeQuestProgressionV1({...scenario,quests,gates:[...(scenario.gates??[]),...destructibles],pickups}),...(assetLabels.length?{assetLabels}:{})};
 validateWorldQuestReferencesV1(world,definition);
 return definition;
}

// A dialogue gift is a one-step quest of its NPC: the Adventure owner that
// already grants quest rewards grants it, once per game. Never authored twice.
export const DIALOGUE_GIFT_PREFIX_V1='gift.';
export function dialogueGiftQuestIdV1(areaId,actorId,giftId){
 let hash=0x811c9dc5;
 for(const c of worldProgressionPlacementRefV1('actor',areaId,actorId))hash=Math.imul(hash^c.charCodeAt(0),0x01000193)>>>0;
 return DIALOGUE_GIFT_PREFIX_V1+hash.toString(16)+'.'+String(giftId).slice(0,100);
}
function dialogueGiftQuests(world){
 const quests=new Map();
 for(const area of world.areas)for(const actor of area.actors??[]){
  const walk=choices=>{for(const choice of choices??[]){
   const action=choice.action;
   if(action?.kind==='gift'){
    const id=dialogueGiftQuestIdV1(area.id,actor.id,action.giftId);
    const ref=worldProgressionPlacementRefV1('actor',area.id,actor.id);
    quests.set(id,{id,name:'Cadeau',giverId:ref,
     objectives:[{id:'talk',label:'Recevoir le cadeau',kind:'talk',targetId:ref}],
     reward:{items:action.items,currency:action.currency}});
   }
   walk(choice.choices);
  }};
  walk(actor.npc?.choices);
 }
 return [...quests.values()];
}

// A destructible placement is its own lock: never a second authored list.
function destructibleGate(areaId,placementId,i){
 const id=worldProgressionPlacementRefV1('object',areaId,placementId),need=i.requirement;
 return {id,targetKind:'object',targetId:id,trigger:'interaction',
  requires:need.kind==='skill'?{kind:'hasSkill',targetId:need.id}:{kind:'hasItem',targetId:need.id,quantity:1},
  consume:i.consume?[{itemId:need.id,quantity:1}]:[],
  blockedMessage:i.blockedMessage??('Il te faut « '+need.name+' » pour détruire cet obstacle.')};
}

// The authored world stores only scenario rules; pickups remain on placements.
// Keep the field absent on legacy worlds so their normalized fingerprint stays stable.
export function normalizeWorldQuestDefinitionsV1(raw){
 if(raw==null)return null;
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Invalid quest definitions');
 if(Object.hasOwn(raw,'pickups'))throw new Error('Pickup settings belong to object placements');
 const {schema,quests,gates}=normalizeQuestProgressionV1(raw);
 const assetLabels=normalizeQuestAssetLabelsV1(raw.assetLabels);
 return Object.freeze({schema,quests:Object.freeze(quests),gates:Object.freeze(gates),...(assetLabels.length?{assetLabels}:{})});
}

// Existing placement IDs are local to each area. Derive a collision-free
// reference, including kind and length prefix, without minting another ID.
const LOCAL_ID=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,129}$/;
// Optional display-only aliases scoped to the authored world. Legacy documents
// omit the field; the canonical asset and placement references never change.
export function normalizeQuestAssetLabelsV1(raw=[]){
 if(!Array.isArray(raw))throw Error('Invalid quest asset labels');
 const seen=new Set();
 return Object.freeze(raw.map(entry=>{
  const id=entry?.definitionId,name=entry?.label;
  if(typeof id!=='string'||!LOCAL_ID.test(id)||seen.has(id)||
   typeof name!=='string'||!name.trim()||name.trim().length>80)throw Error('Invalid quest asset label');
  seen.add(id);return Object.freeze({definitionId:id,label:name.trim()});
 }));
}
export function worldProgressionPlacementRefV1(kind,areaId,placementId){
 if(!['object','actor'].includes(kind)||typeof areaId!=='string'||typeof placementId!=='string'||
    !LOCAL_ID.test(areaId)||!LOCAL_ID.test(placementId))throw new Error('Invalid world placement reference');
 return 'placed:'+kind+':'+areaId.length+':'+areaId+':'+placementId;
}
function worldReferenceIndex(world){
 const objects=new Set(),actors=new Set(),areas=new Set(),portals=new Set();
 const anchoredObjects=new Set();
 for(const area of world.areas){
  areas.add(area.id);
  for(const p of area.objects??[])objects.add(worldProgressionPlacementRefV1('object',area.id,p.id));
  for(const p of area.actors??[])actors.add(worldProgressionPlacementRefV1('actor',area.id,p.id));
  for(const spawn of area.spawns??[])if(spawn.anchor?.objectId)
   anchoredObjects.add(worldProgressionPlacementRefV1('object',area.id,spawn.anchor.objectId));
 }
 for(const p of world.portals??[]){
  portals.add(p.id);
  if(p.trigger?.objectId)anchoredObjects.add(worldProgressionPlacementRefV1('object',p.sourceAreaId,p.trigger.objectId));
 }
 return {objects,actors,areas,portals,anchoredObjects};
}
export function validateWorldQuestReferencesV1(world,definition){
 // Legacy worlds with no authored scenario must remain unaffected.
 if(!definition.quests.length&&!definition.gates.length&&!definition.pickups.length)return;
 const index=worldReferenceIndex(world);
 function requireTarget(kind,id){
  const valid=kind==='area'?index.areas.has(id):kind==='object'?index.objects.has(id):kind==='actor'?index.actors.has(id):index.portals.has(id);
  if(!valid)throw new Error('Unknown '+kind+' progression target: '+id);
 }
 function checkEvent(kind,id){
  if(kind==='talk'||kind==='victory'||kind==='catch'||kind==='escort')requireTarget('actor',id);
  else if(kind==='destroy')requireTarget('object',id);
  else if(kind==='visit'&&!index.areas.has(id))throw new Error('Unknown visit area: '+id);
  else if(kind==='interact'&&!index.objects.has(id)&&!index.actors.has(id))
   throw new Error('Unknown interaction target: '+id);
  // Capture species and inventory references are validated by their owner.
 }
 function checkCondition(c){
  if(!c)return;
  if(c.conditions)c.conditions.forEach(checkCondition);
  else if(c.kind==='eventOccurred')checkEvent(c.eventKind,c.targetId);
 }
 const pickupRefs=new Set(definition.pickups.map(p=>worldProgressionPlacementRefV1('object',p.areaId,p.placementId)));
 for(const p of definition.pickups){
  if(index.anchoredObjects.has(worldProgressionPlacementRefV1('object',p.areaId,p.placementId)))
   throw new Error('An anchored building cannot be picked up: '+p.placementId);
 }
 const destroyed=new Set();
 for(const q of definition.quests)for(const o of q.objectives){
  if(o.kind!=='destroy')continue;
  if(destroyed.has(o.targetId))throw new Error('An obstacle can only be destroyed by one quest step');
  if(index.anchoredObjects.has(o.targetId)||pickupRefs.has(o.targetId)||
    definition.gates.some(g=>g.targetKind==='object'&&g.targetId===o.targetId&&!destructibleGateV1(g)))
   throw new Error('This obstacle cannot be destroyed by a quest: '+o.targetId);
  destroyed.add(o.targetId);
 }
 for(const q of definition.quests){
  requireTarget('actor',q.giverId);
  if(q.turnInId)requireTarget('actor',q.turnInId);
  for(const o of q.objectives){
   checkEvent(o.kind,o.targetId);
   for(const id of o.targets??[]){
    requireTarget('actor',id);
    if(id===q.giverId||id===q.turnInId)throw new Error('The quest giver cannot be caught');
   }
   if(o.kind==='escort'){
    if(o.targetId===q.giverId||o.targetId===q.turnInId)throw new Error('The quest giver cannot be escorted');
    if(!index.areas.has(o.destination)&&!index.actors.has(o.destination))throw new Error('Unknown escort destination: '+o.destination);
   }
   if(o.pickup){const p=definition.pickups.find(p=>p.areaId===o.pickup.areaId&&p.placementId===o.pickup.placementId);
    if(!p||p.itemId!==o.targetId||o.quantity>p.quantity)throw Error('Unknown or invalid quest pickup placement');}
   for(const selected of o.pickupGroup??[]){const p=definition.pickups.find(p=>p.areaId===selected.areaId&&p.placementId===selected.placementId);
    if(!p||p.itemId!==o.targetId)throw Error('Unknown or mismatched quest pickup group placement');}
  }
  checkCondition(q.requires);
 }
 for(const g of definition.gates){
  requireTarget(g.targetKind,g.targetId);
  // Removing a building that owns a portal/spawn would invalidate canonical
  // navigation geometry. Author a portal gate for doors instead.
  if(g.targetKind==='object'&&pickupRefs.has(g.targetId))
   throw new Error('A removable gate cannot also be a pickup: '+g.targetId);
  if(g.targetKind==='object'&&index.anchoredObjects.has(g.targetId))
   throw new Error('Use a portal gate for an anchored building: '+g.targetId);
  checkCondition(g.requires);
 }
}
export const QUEST_ARRIVAL_RANGE_V1=120;
// True when the player stands at an escort destination: the map itself, or near
// the named character (with the slack of its own authored movement).
export function questEscortArrivedV1(world,destination,areaId,x,y){
 if(destination===areaId)return true;
 const area=world.areas.find(a=>a.id===areaId);
 const actor=area?.actors?.find(a=>worldProgressionPlacementRefV1('actor',areaId,a.id)===destination);
 if(!actor)return false;
 const movement=actor.npc?.movement;
 const slack=movement?.mode==='wander'?movement.radius??90:
  Math.max(0,...(movement?.points??[]).map(p=>Math.hypot(p.x-actor.x,p.y-actor.y)));
 return Math.hypot(actor.x-x,actor.y-y)<=QUEST_ARRIVAL_RANGE_V1+slack;
}
// Projection of committed state only. The caller passes the SAME projected
// lists to the existing renderer and collision builder; never save this view.
export function projectWorldQuestAreaV1(world,definition,committedState,areaId,now){
 const area=world.areas.find(a=>a.id===areaId);
 if(!area)throw new Error('Unknown progression area');
 if(!Number.isSafeInteger(now)||now<0)throw new Error('Invalid trusted timestamp');
 const state=readQuestProgressionStateV1(definition,committedState);
 const collectedIds=new Set(state.collectedPickups.filter(p=>p.areaId===areaId).map(p=>p.placementId));
 const opened= new Set(state.openedGateIds);
 const removedObjects=new Set([...definition.gates.filter(g=>g.targetKind==='object'&&opened.has(g.id)).map(g=>g.targetId),
  ...questDestroyedTargetsV1(definition,state)]);
 const removedActors=new Set(definition.gates.filter(g=>g.targetKind==='actor'&&opened.has(g.id)).map(g=>g.targetId));
 const objects=(area.objects??[]).filter(p=>
  (!removedObjects.size||!removedObjects.has(worldProgressionPlacementRefV1('object',areaId,p.id)))&&
  (!collectedIds.has(p.id)||worldPickupAvailableV1(definition,state,areaId,p.id,now)));
 for(const id of questCaughtActorsV1(definition,state))removedActors.add(id);
 const actors=(area.actors??[]).filter(p=>!removedActors.size||!removedActors.has(worldProgressionPlacementRefV1('actor',areaId,p.id)));
 return Object.freeze({...area,objects:Object.freeze(objects),actors:Object.freeze(actors)});
}
// Keep the canonical portal graph intact (including reverse doors and spawns).
// The actual Portal owner checks this before accepting a transition.
export function worldQuestPortalAllowedV1(world,definition,committedState,portalId){
 const portal=world.portals?.find(p=>p.id===portalId);
 if(!portal||portal.enabled!==true)return false;
 const state=readQuestProgressionStateV1(definition,committedState);
 return questPortalGatesV1(world,definition,portalId).every(g=>state.openedGateIds.includes(g.id));
}
// A passage is closed by its own lock or by a lock on the map it leads to.
export function questPortalGatesV1(world,definition,portalId){
 const areaId=world.portals?.find(p=>p.id===portalId)?.targetAreaId;
 return definition.gates.filter(g=>g.targetKind==='portal'&&g.targetId===portalId||
  g.targetKind==='area'&&g.targetId===areaId);
}
