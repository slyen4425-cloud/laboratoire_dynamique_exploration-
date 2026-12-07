// Read-only player view; no quest mutation, inventory ownership or authored IDs
// are exposed to the UI. The host supplies the confirmed progression snapshot.
import {readQuestProgressionStateV1,questStatusV1} from './quest-progression-v1.js';

const objectiveView=(objective,amount)=>Object.freeze({
 text:objective.label,current:amount,total:objective.quantity,done:amount===objective.quantity
});
export function questJournalV1(definition,committedState){
 const state=readQuestProgressionStateV1(definition,committedState);
 const current=[],completed=[];
 for(const entry of state.quests){
  const q=definition.quests.find(quest=>quest.id===entry.id);
  const objectives=Object.freeze(q.objectives.map((objective,i)=>objectiveView(objective,entry.progress[i])));
  const card=Object.freeze({
   questId:q.id,title:q.name,status:entry.status,objectives,
   currentObjective:objectives.find(o=>!o.done)??null,
   turnInActorId:entry.status==='ready'?q.turnInId:null
  });
  (entry.status==='completed'?completed:current).push(card);
 }
 return Object.freeze({current:Object.freeze(current),completed:Object.freeze(completed)});
}
// Host computes availability from its actual inventory. The client receives
// only these decisions, not a second balance or a writable inventory.
export function questOfferAvailabilityV1(definition,committedState,inventory){
 const state=readQuestProgressionStateV1(definition,committedState);
 const availableQuestIds=[],turnInReadyQuestIds=[];
 for(const q of definition.quests){
  const status=questStatusV1(definition,state,q.id,inventory);
  if(status==='available')availableQuestIds.push(q.id);
  if(status==='ready'&&q.turnInItems.every(i=>{
   const n=inventory?.quantityOf?.(i.itemId);
   return Number.isSafeInteger(n)&&n>=i.quantity;
  }))turnInReadyQuestIds.push(q.id);
 }
 return Object.freeze({availableQuestIds:Object.freeze(availableQuestIds),turnInReadyQuestIds:Object.freeze(turnInReadyQuestIds)});
}
export function normalizeQuestOfferAvailabilityV1(definition,state,raw){
 if(!raw||!Array.isArray(raw.availableQuestIds)||!Array.isArray(raw.turnInReadyQuestIds))throw new Error('Invalid quest offer availability');
 const validate=(ids,valid)=>{
  if(new Set(ids).size!==ids.length||ids.some(id=>!definition.quests.some(q=>q.id===id)||!valid(id)))throw new Error('Invalid quest offer reference');
  return Object.freeze([...ids].sort());
 };
 return Object.freeze({
  availableQuestIds:validate(raw.availableQuestIds,id=>!state.quests.some(q=>q.id===id)),
  turnInReadyQuestIds:validate(raw.turnInReadyQuestIds,id=>state.quests.some(q=>q.id===id&&q.status==='ready'))
 });
}
export function questActorOffersV1(definition,committedState,actorId,inventory,confirmedAvailability=null){
 const state=readQuestProgressionStateV1(definition,committedState);
 const result=[];
 for(const quest of definition.quests){
  const status=confirmedAvailability?state.quests.find(q=>q.id===quest.id)?.status??
   (confirmedAvailability.availableQuestIds.includes(quest.id)?'available':'locked'):
   questStatusV1(definition,state,quest.id,inventory);
  if(quest.giverId===actorId&&status==='available'){
   result.push(Object.freeze({questId:quest.id,title:quest.name,action:'accept',
    objective:quest.objectives[0].label}));
  }else if(quest.turnInId===actorId&&status==='ready'){
   const canTurnIn=confirmedAvailability?confirmedAvailability.turnInReadyQuestIds.includes(quest.id):quest.turnInItems.every(i=>{
    const amount=inventory?.quantityOf?.(i.itemId);
    return Number.isSafeInteger(amount)&&amount>=i.quantity;
   });
   result.push(Object.freeze({questId:quest.id,title:quest.name,action:'turnIn',canTurnIn}));
  }else if(quest.giverId===actorId&&status==='active'){
   const entry=state.quests.find(e=>e.id===quest.id);
   const i=quest.objectives.findIndex((o,index)=>entry.progress[index]<o.quantity);
   result.push(Object.freeze({questId:quest.id,title:quest.name,action:'remind',
    objective:objectiveView(quest.objectives[i],entry.progress[i])}));
  }
 }
 return Object.freeze(result);
}
