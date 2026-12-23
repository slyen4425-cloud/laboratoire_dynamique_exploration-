// Tester only: an in-memory progression so the author meets the same locks as
// in a real game. Never saved, never sent to the Adventure owner; reset each
// time the author starts a new Tester session.
import {compileWorldQuestProgressionV1,questPortalGatesV1,worldProgressionPlacementRefV1} from '../world/world-quest-progression-v1.js';
import {newQuestProgressionStateV1,applyQuestProgressionV1} from '../world/quest-progression-v1.js';

function definitionOf(world){
 try{return world?.questProgression?compileWorldQuestProgressionV1(world):null;}catch{return null;}
}
// Short author hint: what opens this lock.
export function testerGateHintV1(world,gate){
 const c=gate?.requires;
 if(!c)return '';
 const actorName=id=>{
  for(const area of world?.areas??[])for(const actor of area.actors??[])
   if(worldProgressionPlacementRefV1('actor',area.id,actor.id)===id)return actor.npc?.name||'le gardien';
  return 'le gardien';
 };
 const quest=id=>world?.questProgression?.quests?.find(q=>q.id===id)?.name??'une quête';
 if(c.kind==='eventOccurred'&&c.eventKind==='victory')return 'Bats '+actorName(c.targetId)+' pour l’ouvrir.';
 if(c.kind==='questCompleted')return 'S’ouvre quand la quête « '+quest(c.targetId)+' » est terminée.';
 if(c.kind==='objectiveReached')return 'S’ouvre à une étape de la quête « '+quest(c.targetId)+' ».';
 if(c.kind==='hasSkill')return 'S’ouvre avec une compétence de l’équipe.';
 if(c.kind==='hasItem')return 'S’ouvre avec un objet dans l’inventaire.';
 return '';
}
export function createTesterQuestLocksV1(){
 let state=newQuestProgressionStateV1(),serial=0;
 function record(world,command){
  const definition=definitionOf(world);
  if(!definition)return false;
  try{
   const result=applyQuestProgressionV1(definition,state,{...command,id:'tester:'+(++serial)},undefined);
   if(result.accepted)state=result.state;
   return result.accepted;
  }catch{return false;}
 }
 return Object.freeze({
  reset(){state=newQuestProgressionStateV1();serial=0;},
  // First still-closed lock on this passage (its own lock or its map's lock).
  closedPortalGate(world,portalId){
   const definition=definitionOf(world);
   if(!definition)return null;
   return questPortalGatesV1(world,definition,portalId).find(g=>!state.openedGateIds.includes(g.id))??null;
  },
  victory(world,areaId,actorId){
   return record(world,{kind:'victory',targetId:worldProgressionPlacementRefV1('actor',areaId,actorId),quantity:1});
  },
  areaChanged(world,fromAreaId,toAreaId){
   return fromAreaId!==toAreaId&&record(world,{kind:'areaChanged',fromAreaId,toAreaId});
  },
  openedGateIds:()=>[...state.openedGateIds]
 });
}
