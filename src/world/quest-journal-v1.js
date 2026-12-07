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
export function questActorOffersV1(definition,committedState,actorId,inventory){
 const state=readQuestProgressionStateV1(definition,committedState);
 const result=[];
 for(const quest of definition.quests){
  const status=questStatusV1(definition,state,quest.id,inventory);
  if(quest.giverId===actorId&&status==='available'){
   result.push(Object.freeze({questId:quest.id,title:quest.name,action:'accept',
    objective:quest.objectives[0].label}));
  }else if(quest.turnInId===actorId&&status==='ready'){
   const canTurnIn=quest.turnInItems.every(i=>{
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
