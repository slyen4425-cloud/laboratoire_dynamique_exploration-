// Host-facing adapter, not an inventory or save owner. The supplied navigation
// position, terrain sampler, timestamp and committed state are authoritative.
import {applyQuestProgressionV1,readQuestProgressionStateV1,worldPickupAvailableV1,progressionTargetBlockedV1,questObjectStepV1,questCatchStepV1,questFollowersV1} from '../world/quest-progression-v1.js';
import {projectWorldQuestAreaV1,worldProgressionPlacementRefV1,worldQuestPortalAllowedV1,questEscortArrivedV1} from '../world/world-quest-progression-v1.js';
import {nearestSculptObjectInteractionV1} from './sculpt-object-interaction-runtime-v1.js';
import {nearestDialogNpcV1} from '../actors/map-actor-npc-settings-v1.js';
import {applyPortalTransition} from '../world/portal-model.js';

export function proposeWorldPickupV1({world,definition,committedState,navigation,placementId,eventId,now,sampleLevel,inventory}){
 const state=readQuestProgressionStateV1(definition,committedState);
 const reject=reason=>({state,effects:[],accepted:false,reason});
 if(state.eventIds.includes(eventId))return reject('duplicate');
 const areaId=navigation?.currentAreaId;
 if(!world.areas.some(a=>a.id===areaId)||typeof sampleLevel!=='function')return reject('position-unavailable');
 const area=projectWorldQuestAreaV1(world,definition,state,areaId,now);
 const object=area.objects.find(p=>p.id===placementId);
 if(!object||object.overrides?.interaction?.action!=='pickup')return reject('unavailable');
 if(progressionTargetBlockedV1(definition,state,'object',worldProgressionPlacementRefV1('object',areaId,placementId)))return reject('blocked');
 const eligible=nearestSculptObjectInteractionV1([object],navigation,{
  sampleLevel,areaId,canPickup:()=>worldPickupAvailableV1(definition,state,areaId,placementId,now)
 });
 if(!eligible)return reject('too-far');
 return applyQuestProgressionV1(definition,state,{kind:'pickup',id:eventId,areaId,placementId,now},inventory);
}
// Call only after the existing navigation controller selects an actual portal
// (movement edge or manual door). Do not reconstruct its target or coordinates.
export function resolveWorldQuestPortalIntentV1({world,definition,committedState,navigation,portalId}){
 if(!worldQuestPortalAllowedV1(world,definition,committedState,portalId))return null;
 const portal=world.portals.find(p=>p.id===portalId);
 return applyPortalTransition(world,navigation,portal);
}

export const QUEST_CATCH_RANGE_V1=60;
function questCatchReachV1(actor){
 const movement=actor.npc?.movement;
 // A catalogue character carries its movement outside the placement.
 if(!movement)return QUEST_CATCH_RANGE_V1+(actor.npc?0:600);
 if(movement.mode==='static')return QUEST_CATCH_RANGE_V1;
 if(movement.mode==='wander')return QUEST_CATCH_RANGE_V1+(movement.radius??90);
 return QUEST_CATCH_RANGE_V1+Math.max(0,...(movement.points??[]).map(p=>Math.hypot(p.x-actor.x,p.y-actor.y)));
}
// Adapter for the narrow player command protocol. The host supplies trusted
// navigation and actorViews from the actual mounted runtime (including wander),
// never coordinates or a victory claimed by the iframe command.
export function proposeWorldQuestCommandV1({world,definition,committedState,navigation,areaId,eventId,command,now,sampleLevel,actorViews,inventory}){
 const state=readQuestProgressionStateV1(definition,committedState);
 const reject=reason=>({state,effects:[],accepted:false,reason});
 if(state.eventIds.includes(eventId))return reject('duplicate');
 if(areaId!==navigation?.currentAreaId||!world.areas.some(a=>a.id===areaId)||
  !Number.isFinite(navigation?.x)||!Number.isFinite(navigation?.y))return reject('position-unavailable');
 const area=projectWorldQuestAreaV1(world,definition,state,areaId,now);
 if(command?.kind==='openGate'){
  if(command.targetKind!=='object'||command.areaId!==areaId||typeof sampleLevel!=='function')return reject('invalid-target');
  const object=area.objects.find(o=>o.id===command.objectId);
  if(!object)return reject('unavailable');
  const targetId=worldProgressionPlacementRefV1('object',areaId,object.id);
  const gate=definition.gates.find(g=>g.id===command.gateId&&g.targetId===targetId&&g.targetKind==='object'&&g.trigger==='interaction');
  if(!gate||state.openedGateIds.includes(gate.id))return reject('unavailable');
  if(!nearestSculptObjectInteractionV1([object],navigation,{areaId,sampleLevel,
   gateFor:()=>({id:gate.id,label:'Examiner l’obstacle',blockedMessage:gate.blockedMessage})}))return reject('too-far');
  return applyQuestProgressionV1(definition,state,{id:eventId,kind:'openGate',targetKind:'object',targetId,gateId:gate.id},inventory);
 }
 if(command?.kind==='destroy'||command?.kind==='interact'){
  if(command.areaId!==areaId||typeof sampleLevel!=='function')return reject('invalid-target');
  const object=area.objects.find(o=>o.id===command.objectId);
  if(!object)return reject('unavailable');
  const targetId=worldProgressionPlacementRefV1('object',areaId,object.id);
  if(questObjectStepV1(definition,state,targetId)?.kind!==command.kind)return reject('unavailable');
  if(!nearestSculptObjectInteractionV1([object],navigation,{areaId,sampleLevel,
   gateFor:()=>({action:command.kind,id:targetId,label:command.kind,blockedMessage:''})}))return reject('too-far');
  return applyQuestProgressionV1(definition,state,{id:eventId,kind:command.kind,targetId,quantity:1},inventory);
 }
 if(command?.kind==='catch'){
  const actor=area.actors.find(a=>a.id===command.actorId);
  if(!actor)return reject('unavailable');
  const targetId=worldProgressionPlacementRefV1('actor',areaId,actor.id);
  if(!questCatchStepV1(definition,state,targetId))return reject('unavailable');
  // The character may be wandering: allow as far as its authored movement goes.
  if(!(Math.hypot(actor.x-navigation.x,actor.y-navigation.y)<=questCatchReachV1(actor)))return reject('too-far');
  return applyQuestProgressionV1(definition,state,{id:eventId,kind:'catch',targetId,quantity:1},inventory);
 }
 if(command?.kind==='follow'){
  const actor=area.actors.find(a=>a.id===command.actorId);
  if(!actor)return reject('unavailable');
  if(!(Math.hypot(actor.x-navigation.x,actor.y-navigation.y)<=questCatchReachV1(actor)))return reject('too-far');
  return applyQuestProgressionV1(definition,state,{id:eventId,kind:'follow',targetId:worldProgressionPlacementRefV1('actor',areaId,actor.id)},inventory);
 }
 if(command?.kind==='escort'){
  const row=questFollowersV1(definition,state).find(f=>f.targetId===command.targetId);
  if(!row)return reject('unavailable');
  if(!questEscortArrivedV1(world,row.destination,areaId,navigation.x,navigation.y))return reject('too-far');
  return applyQuestProgressionV1(definition,state,{id:eventId,kind:'escort',targetId:row.targetId,quantity:1},inventory);
 }
 if(!['accept','turnIn','talk'].includes(command?.kind))return reject('invalid-command');
 const actor=area.actors.find(a=>a.id===command.actorId);
 const live=actor&&Array.isArray(actorViews)?actorViews.find(a=>a.id===actor.id):null;
 if(!live?.npc||live.npc.kind==='wild')return reject('unavailable');
 if(!nearestDialogNpcV1([live],navigation,undefined,undefined,undefined,()=>true))return reject('too-far');
 const actorId=worldProgressionPlacementRefV1('actor',areaId,actor.id);
 const canonical=command.kind==='talk'?{id:eventId,kind:'talk',targetId:actorId,quantity:1}:
  {id:eventId,kind:command.kind,questId:command.questId,actorId};
 return applyQuestProgressionV1(definition,state,canonical,inventory);
}
