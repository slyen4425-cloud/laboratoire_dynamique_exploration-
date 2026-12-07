// Host-facing adapter, not an inventory or save owner. The supplied navigation
// position, terrain sampler, timestamp and committed state are authoritative.
import {applyQuestProgressionV1,readQuestProgressionStateV1,worldPickupAvailableV1,progressionTargetBlockedV1} from '../world/quest-progression-v1.js';
import {projectWorldQuestAreaV1,worldProgressionPlacementRefV1,worldQuestPortalAllowedV1} from '../world/world-quest-progression-v1.js';
import {nearestSculptObjectInteractionV1} from './sculpt-object-interaction-runtime-v1.js';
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
