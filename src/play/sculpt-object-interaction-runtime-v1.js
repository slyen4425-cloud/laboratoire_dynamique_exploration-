// Read-only proximity query over the current placed objects. The area and
// placement identities are canonical, never manually authored or generated.
export function objectInteractionKeyV1(areaId,objectId){return JSON.stringify([areaId,objectId]);}
// A scenario lock is a transient interaction descriptor, never a new placement.
export function objectInteractionDescriptorV1(object,gate){
 const authored=object?.overrides?.interaction;
 if(gate)return {enabled:true,action:gate.action??'openGate',gateId:gate.id,label:gate.label,
  message:gate.blockedMessage,radius:authored?.enabled?authored.radius:120,once:false};
 return authored??null;
}
export function nearestSculptObjectInteractionV1(objects,player,{sampleLevel,areaId,consumed=new Set(),canPickup,gateFor}={}){
 if(!player||!Number.isFinite(player.x)||!Number.isFinite(player.y)||!areaId)return null;
 const level=sampleLevel?.(player.x,player.y);if(!Number.isFinite(level))return null;
 let best=null,distance=Infinity;
 for(const object of objects??[]){
  const i=objectInteractionDescriptorV1(object,gateFor?.(object)),t=object.transform;
  if(!i?.enabled||!t)continue;
  if(i.action==='pickup'){
   if(canPickup?.(object)!==true)continue;
  }else if(i.once&&consumed.has(objectInteractionKeyV1(areaId,object.id)))continue;
  const d=Math.hypot(t.x-player.x,t.y-player.y);
  if(d>i.radius||d>=distance||sampleLevel(t.x,t.y)!==level)continue;
  best=object;distance=d;
 }
 return best;
}
export function objectInteractionPreviewV1(object,{areaId,consumed}){
 const i=object?.overrides?.interaction;
 // Pickup requires the authoritative progression transaction adapter; the legacy
 // reward/preview handler must not acknowledge or consume it.
 if(!i?.enabled||i.action==='pickup'||!areaId)return null;
 const key=objectInteractionKeyV1(areaId,object.id);
 if(i.once&&consumed.has(key))return null;
 if(i.once)consumed.add(key);
 return Object.freeze({message:i.message,currency:i.currency??0,items:i.items??Object.freeze([])});
}
// Future quest receiver can use the stable existing placement identity,
// not a new authored ID. Emit only after the actual transaction owner commits.
export const EXPLORATION_OBJECT_INTERACTION_COMMITTED_V1='gensrpg.exploration.object-interaction.committed.v1';

// Bounded, request-scoped recovery of the owner's consumed-placement snapshot.
// A missing acknowledgement never makes stale consumption authoritative.
export function createObjectInteractionStateQueryV1({
 createId,send,schedule,cancel,onUnavailable=()=>{},timeoutMs=2000,maxAttempts=3
}){
 let pending=null,timer=null,sessionId=null,attempts=0;
 function clear(){
  if(timer!==null)cancel(timer);
  timer=null;pending=null;
 }
 function dispatch(){
  const requestId=createId();
  pending=requestId;attempts++;
  timer=schedule(()=>{
   if(pending!==requestId)return;
   clear();
   if(attempts<maxAttempts)dispatch();
   else onUnavailable();
  },timeoutMs);
  send({sessionId,requestId});
 }
 return Object.freeze({
  start(id){clear();sessionId=id;attempts=0;if(id)dispatch();},
  accept(id){if(!id||id!==pending)return false;clear();return true;},
  stop(){clear();sessionId=null;},
 });
}
