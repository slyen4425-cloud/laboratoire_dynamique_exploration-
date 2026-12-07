// Read-only client of the Adventure save owner. No persistence or local grant.
import {compileWorldQuestProgressionV1,projectWorldQuestAreaV1} from '../world/world-quest-progression-v1.js';
import {readQuestProgressionStateV1,progressionTargetBlockedV1,worldPickupAvailableV1} from '../world/quest-progression-v1.js';
import {questJournalV1} from '../world/quest-journal-v1.js';
export const QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1='gensrpg.capture.v2.quest-progression.snapshot.v1';

export function createQuestProgressionClientV1({world,sessionId,worldFingerprint}){
 const definition=compileWorldQuestProgressionV1(world);
 const enabled=definition.quests.length+definition.gates.length+definition.pickups.length>0;
 let snapshot=null;
 return Object.freeze({
  enabled,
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
    snapshot={revision:raw.revision,now:raw.now,state};
    return true;
   }catch{return false;}
  },
  hasEvent(eventId){return !!snapshot&&snapshot.state.eventIds.includes(eventId);},
  journal(){return snapshot?questJournalV1(definition,snapshot.state):null;},
  projectArea(areaId){return snapshot?projectWorldQuestAreaV1(world,definition,snapshot.state,areaId,snapshot.now):null;},
  pickupAllowed(areaId,placementId){
   return !!snapshot&&worldPickupAvailableV1(definition,snapshot.state,areaId,placementId,snapshot.now);
  },
  portalAllowed(portalId){
   const gate=definition.gates.find(g=>g.targetKind==='portal'&&g.targetId===portalId);
   return !gate||!!snapshot&&!progressionTargetBlockedV1(definition,snapshot.state,'portal',portalId);
  },
  blockedMessage(portalId){
   const gate=definition.gates.find(g=>g.targetKind==='portal'&&g.targetId===portalId);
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
