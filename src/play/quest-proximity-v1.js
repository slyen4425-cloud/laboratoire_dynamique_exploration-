// Pure "warmer / colder" reading for the current quest step. It never exposes a
// direction: the player only learns how close the objective is.
import {worldProgressionPlacementRefV1} from '../world/world-quest-progression-v1.js';
import {questCaughtActorsV1,worldPickupAvailableV1} from '../world/quest-progression-v1.js';
import {resolvePortalTriggerPoint} from '../world/portal-model.js?rev=builder-dynamic-return-v1';

export const QUEST_PROXIMITY_NEAR_V1=90;

function placedPoint(world,ref){
 for(const area of world.areas)for(const [kind,list] of [['actor',area.actors],['object',area.objects]])
  for(const p of list??[])if(worldProgressionPlacementRefV1(kind,area.id,p.id)===ref)return {areaId:area.id,x:p.transform?.x??p.x,y:p.transform?.y??p.y};
 return null;
}
const areaPlace=(world,id)=>world.areas.some(a=>a.id===id)?{areaId:id}:null;

function pickupPlaces(world,definition,state,entry,objective,now){
 const picked=entry.pickupProgress?.find(r=>r.objectiveId===objective.id)?.picked??[];
 const same=(a,b)=>a.areaId===b.areaId&&a.placementId===b.placementId;
 const wanted=objective.pickup?[objective.pickup]:objective.pickupGroup??null;
 return definition.pickups.filter(p=>p.itemId===objective.targetId&&
   (!wanted||wanted.some(w=>same(w,p)))&&!picked.some(x=>same(x,p))&&
   worldPickupAvailableV1(definition,state,p.areaId,p.placementId,now))
  .map(p=>placedPoint(world,worldProgressionPlacementRefV1('object',p.areaId,p.placementId)));
}

// Where the current step of one accepted quest can be advanced. Empty when the
// world holds no location for it (for example "capture a species").
export function questStepPlacesV1(world,definition,state,questId,now){
 const entry=state.quests.find(q=>q.id===questId);
 const quest=definition.quests.find(q=>q.id===questId);
 if(!entry||!quest||entry.status==='completed')return [];
 if(entry.status==='ready')return [placedPoint(world,quest.turnInId)].filter(Boolean);
 const objective=quest.objectives.find((o,i)=>entry.progress[i]<o.quantity);
 if(!objective)return [];
 let places;
 if(objective.kind==='catch'){
  const caught=questCaughtActorsV1(definition,state);
  places=objective.targets.filter(t=>!caught.has(t)).map(t=>placedPoint(world,t));
 }else if(objective.kind==='escort'){
  places=[entry.following===objective.id
   ?areaPlace(world,objective.destination)??placedPoint(world,objective.destination)
   :placedPoint(world,objective.targetId)];
 }else if(objective.kind==='collect'){
  places=pickupPlaces(world,definition,state,entry,objective,now);
 }else if(objective.kind==='visit'){
  places=[areaPlace(world,objective.targetId)];
 }else{
  places=[placedPoint(world,objective.targetId)??
   (objective.kind==='deliver'&&quest.turnInId?placedPoint(world,quest.turnInId):null)];
 }
 return places.filter(Boolean);
}

// Map changes still needed, with the passage to take first from the current map.
function routes(world,fromAreaId){
 const found=new Map([[fromAreaId,{hops:0,portal:null}]]),queue=[fromAreaId];
 while(queue.length){
  const id=queue.shift(),via=found.get(id);
  for(const portal of world.portals??[]){
   if(portal.enabled!==true||portal.sourceAreaId!==id)continue;
   const known=found.get(portal.targetAreaId);
   const next={hops:via.hops+1,portal:via.portal??portal};
   if(!known){found.set(portal.targetAreaId,next);queue.push(portal.targetAreaId);}
   else if(known.hops===next.hops)(known.other??=[]).push(next.portal);
  }
 }
 return found;
}

// heat 0..1. The right map is always warmer (>= .45) than any other one, so
// entering it can only turn the bar greener.
export function questProximityHeatV1(world,places,areaId,x,y){
 const area=world.areas.find(a=>a.id===areaId);
 if(!area||!places.length)return null;
 const far=Math.max(600,Math.hypot(area.width,area.height)*.7);
 const closeness=d=>Math.max(0,Math.min(1,1-(d-QUEST_PROXIMITY_NEAR_V1)/(far-QUEST_PROXIMITY_NEAR_V1)));
 const reach=routes(world,areaId);
 let best=0;
 for(const place of places){
  if(place.areaId===areaId){
   best=Math.max(best,place.x===undefined?1:.45+.55*closeness(Math.hypot(place.x-x,place.y-y)));
   continue;
  }
  const route=reach.get(place.areaId);
  if(!route)continue;
  const door=Math.max(0,...[route.portal,...(route.other??[])].map(portal=>{
   const point=resolvePortalTriggerPoint(world.areas,portal);
   return point?closeness(Math.hypot(point.x-x,point.y-y)):0;
  }));
  best=Math.max(best,route.hops===1?.2+.22*door:Math.max(.02,.2-.06*(route.hops-1))+.04*door);
 }
 return best;
}
export function questProximityLabelV1(heat){
 return heat>=.92?'Tout près !':heat>=.75?'Chaud':heat>=.45?'Tiède':heat>=.2?'Frais':'Froid';
}
