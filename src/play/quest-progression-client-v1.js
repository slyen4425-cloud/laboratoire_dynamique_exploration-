// Read-only client of the Adventure save owner. No persistence or local grant.
import {compileWorldQuestProgressionV1,projectWorldQuestAreaV1,worldProgressionPlacementRefV1,questPortalGatesV1,questEscortArrivedV1} from '../world/world-quest-progression-v1.js';
import {readQuestProgressionStateV1,worldPickupAvailableV1,questObjectStepV1,questCatchStepV1,destructibleGateV1,questEscortStepV1,questFollowersV1} from '../world/quest-progression-v1.js';
import {questJournalV1,questActorOffersV1,normalizeQuestOfferAvailabilityV1,questActorDialogueV1,questRewardLinesV1} from '../world/quest-journal-v1.js';
import {questStepPlacesV1} from './quest-proximity-v1.js';
export const QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1='gensrpg.capture.v2.quest-progression.snapshot.v1';

export function createQuestProgressionClientV1({world,sessionId,worldFingerprint,resolveAssetName=()=>null}){
 const definition=compileWorldQuestProgressionV1(world);
 const enabled=definition.quests.length+definition.gates.length+definition.pickups.length>0;
 let snapshot=null,actorOffers=new Map(),talkTargets=new Set(),completions=[];
 const aliases=new Map((definition.assetLabels??[]).map(a=>[a.definitionId,a.label]));
 const assets=new Map(definition.pickups.map(p=>[p.itemId,p.objectDefinitionId]));
 const itemName=itemId=>{
  const definitionId=assets.get(itemId);
  return definitionId?aliases.get(definitionId)??resolveAssetName(definitionId):null;
 };
 const interactionGates=new Map(definition.gates.filter(g=>g.targetKind==='object'&&g.trigger==='interaction').map(g=>[g.targetId,g]));
 // Authored settings of each destructible obstacle, by placement reference.
 const destructibles=new Map();
 for(const area of world.areas??[])for(const p of area.objects??[]){
  const i=p.overrides?.interaction;
  if(i?.action==='destroy')destructibles.set(worldProgressionPlacementRefV1('object',area.id,p.id),i);
 }
 return Object.freeze({
  enabled,
  takeCompletions(){const done=completions;completions=[];return done;},
  ready:()=>snapshot!==null,
  accept(raw){
   if(!enabled||!sessionId||raw?.schema!==QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1||
    raw.sessionId!==sessionId||raw.worldId!==world.id||raw.worldFingerprint!==worldFingerprint||
    !Number.isSafeInteger(raw.revision)||raw.revision<0||
    !Number.isSafeInteger(raw.now)||raw.now<0||
    (snapshot&&(raw.revision<snapshot.revision||raw.now<snapshot.now)))return false;
   try{
    const state=readQuestProgressionStateV1(definition,raw.state);
    // Same revision cannot rewrite progression. Time may advance for respawns.
    if(snapshot&&raw.revision===snapshot.revision&&JSON.stringify(state)!==JSON.stringify(snapshot.state))return false;
    const availability=raw.availability===undefined?null:normalizeQuestOfferAvailabilityV1(definition,state,raw.availability);
    if(snapshot&&raw.revision===snapshot.revision&&snapshot.availability&&
      JSON.stringify(availability)!==JSON.stringify(snapshot.availability))return false;
    const offers=new Map(),talks=new Set();
    if(availability){
     for(const actorId of new Set(definition.quests.flatMap(q=>[q.giverId,q.turnInId]).filter(Boolean))){
      const rows=questActorOffersV1(definition,state,actorId,null,availability,itemName);
      if(rows.length)offers.set(actorId,rows);
     }
     for(const entry of state.quests){
      if(entry.status!=='active')continue;
      const q=definition.quests.find(q=>q.id===entry.id);
      const i=q.objectives.findIndex((o,index)=>entry.progress[index]<o.quantity);
      if(q.objectives[i]?.kind==='talk')talks.add(q.objectives[i].targetId);
     }
    }
    // Announce only what completed while this screen was watching.
    if(snapshot)for(const entry of state.quests){
     if(entry.status!=='completed'||snapshot.state.quests.some(e=>e.id===entry.id&&e.status==='completed'))continue;
     const q=definition.quests.find(q=>q.id===entry.id);
     completions.push(Object.freeze({questId:q.id,title:q.name,gift:q.id.startsWith('gift.'),rewards:questRewardLinesV1(q.reward,itemName)}));
    }
    const met=Array.isArray(raw.metGateIds)?new Set(raw.metGateIds):null;
    snapshot={revision:raw.revision,now:raw.now,state,availability,met};
    actorOffers=offers;talkTargets=talks;
    return true;
   }catch{return false;}
  },
  actorOffers(areaId,actorId){
   return actorOffers.get(worldProgressionPlacementRefV1('actor',areaId,actorId))??[];
  },
  actorDialogue(areaId,actorId){
   if(!snapshot?.availability)return null;
   const id=worldProgressionPlacementRefV1('actor',areaId,actorId);
   return questActorDialogueV1(definition,snapshot.state,id,actorOffers.get(id)??[]);
  },
  // 'available' | 'active' | 'completed' | null (not confirmed or locked).
  questStatus(questId){
   if(!snapshot?.availability)return null;
   return snapshot.state.quests.find(q=>q.id===questId)?.status??
    (snapshot.availability.availableQuestIds.includes(questId)?'available':null);
  },
  questTitle(questId){return definition.quests.find(q=>q.id===questId)?.name??null;},
  canCatch(areaId,actorId){return !!snapshot&&!!questCatchStepV1(definition,snapshot.state,worldProgressionPlacementRefV1('actor',areaId,actorId));},
  canFollow(areaId,actorId){return !!snapshot&&!!questEscortStepV1(definition,snapshot.state,worldProgressionPlacementRefV1('actor',areaId,actorId));},
  // Escorted characters with their authored placement, wherever their home map is.
  followers(){
   if(!snapshot)return [];
   return questFollowersV1(definition,snapshot.state).flatMap(row=>{
    for(const area of world.areas){
     const placement=(area.actors??[]).find(a=>worldProgressionPlacementRefV1('actor',area.id,a.id)===row.targetId);
     if(placement)return [{...row,homeAreaId:area.id,placement}];
    }
    return [];
   });
  },
  arrivedFollower(areaId,x,y){
   return this.followers().find(row=>questEscortArrivedV1(world,row.destination,areaId,x,y))??null;
  },
  needsTalk(areaId,actorId){return talkTargets.has(worldProgressionPlacementRefV1('actor',areaId,actorId));},
  objectGate(areaId,objectId){
   const targetId=worldProgressionPlacementRefV1('object',areaId,objectId),gate=interactionGates.get(targetId);
   const step=snapshot?questObjectStepV1(definition,snapshot.state,targetId):null;
   if(gate&&destructibleGateV1(gate)){
    if(snapshot?.state.openedGateIds.includes(gate.id))return null;
    const i=destructibles.get(targetId);
    // met stays null when the host does not report it: the host then decides.
    return {id:gate.id,targetId,label:i.label,blockedMessage:gate.blockedMessage,
     destructible:{name:i.requirement.name,kind:i.requirement.kind,success:i.message,met:snapshot?.met?snapshot.met.has(gate.id):null}};
   }
   if(step)return {id:step.id,targetId,action:step.kind,label:step.kind==='destroy'?'Détruire':'Actionner',blockedMessage:''};
   if(!gate||snapshot?.state.openedGateIds.includes(gate.id))return null;
   return {id:gate.id,targetId,label:'Examiner l’obstacle',blockedMessage:gate.blockedMessage};
  },
  hasEvent(eventId){return !!snapshot&&snapshot.state.eventIds.includes(eventId);},
  journal(){return snapshot?questJournalV1(definition,snapshot.state,itemName):null;},
  stepPlaces(questId){return snapshot?questStepPlacesV1(world,definition,snapshot.state,questId,snapshot.now):[];},
  projectArea(areaId){return snapshot?projectWorldQuestAreaV1(world,definition,snapshot.state,areaId,snapshot.now):null;},
  pickupAllowed(areaId,placementId){
   return !!snapshot&&worldPickupAvailableV1(definition,snapshot.state,areaId,placementId,snapshot.now);
  },
  portalAllowed(portalId){
   return questPortalGatesV1(world,definition,portalId).every(g=>!!snapshot&&snapshot.state.openedGateIds.includes(g.id));
  },
  // First still-closed lock on this passage (for the author hint), or null.
  blockedGate(portalId){
   if(!snapshot)return null;
   return questPortalGatesV1(world,definition,portalId).find(g=>!snapshot.state.openedGateIds.includes(g.id))??null;
  },
  blockedMessage(portalId){
   const gate=questPortalGatesV1(world,definition,portalId).find(g=>!snapshot?.state.openedGateIds.includes(g.id));
   return snapshot?gate?.blockedMessage??'Passage bloqué.':'Progression de la partie non confirmée.';
  },
  // Host time only; schedule a bounded requery at the next due respawn.
  nextPickupRefreshMs(areaId){
   if(!snapshot)return null;
   let next=Infinity;
   for(const p of definition.pickups){
    if(p.areaId!==areaId||p.respawn!=='delay')continue;
    const c=snapshot.state.collectedPickups.find(x=>x.areaId===areaId&&x.placementId===p.placementId);
    if(c){const remaining=c.pickedAt+p.delaySeconds*1000-snapshot.now;if(remaining>0)next=Math.min(next,remaining);}
   }
   return Number.isFinite(next)?next:null;
  }
 });
}
