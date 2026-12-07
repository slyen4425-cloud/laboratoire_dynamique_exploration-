// Quick authoring command for the active World Assembler. The existing
// WorldDocument and apply/persist path remain the only authoring owners.
import {mintProgressionIdV1,assetQuestItemIdV1} from '../world/quest-progression-v1.js';
import {worldProgressionPlacementRefV1,compileWorldQuestProgressionV1} from '../world/world-quest-progression-v1.js';
import {createWorldBuilderDraft} from './world-builder-draft.js';

export function quickQuestChoicesV1(world,catalog){
 const npcs=[],guardians=[],areas=[],items=new Map();
 for(const area of world.areas){
  const areaName=area.label||area.id;
  areas.push({id:area.id,label:areaName});
  for(const actor of area.actors??[]){
   if(!actor.npc)continue;
   const choice={id:worldProgressionPlacementRefV1('actor',area.id,actor.id),
    label:(actor.npc.name||actor.actorDefinitionId)+' · '+areaName};
   if(actor.npc.kind!=='wild')npcs.push(choice);
   if(['trainer','wild'].includes(actor.npc.kind))guardians.push(choice);
  }
  for(const object of area.objects??[]){
   if(object.overrides?.interaction?.action!=='pickup')continue;
   const id=assetQuestItemIdV1(object.objectDefinitionId);
   if(!items.has(id))items.set(id,{id,label:catalog?.get?.(object.objectDefinitionId)?.label||object.objectDefinitionId});
  }
 }
 return {npcs,guardians,areas,items:[...items.values()],quests:(world.questProgression?.quests??[]).map(q=>({id:q.id,label:q.name}))};
}
export function quickQuestTargetsV1(choices,kind){
 return ({collect:choices.items,talk:choices.npcs,victory:choices.guardians,visit:choices.areas})[kind]??[];
}
export function appendQuickQuestV1(world,input,{catalog,cryptoApi=globalThis.crypto}={}){
 const choices=quickQuestChoicesV1(world,catalog);
 const giver=choices.npcs.find(n=>n.id===input.giverId);
 const target=quickQuestTargetsV1(choices,input.kind).find(t=>t.id===input.targetId);
 if(!giver||!target)throw new Error('Choisis un PNJ et un objectif existants.');
 const quantity=input.kind==='collect'?Number(input.quantity):1;
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>999)throw new Error('Quantité invalide.');
 const turnInId=input.returnToGiver?giver.id:null;
 if(input.consume&&(!turnInId||input.kind!=='collect'))throw new Error('La remise des objets nécessite un retour au PNJ.');
 if(input.previousQuestId&&!choices.quests.some(q=>q.id===input.previousQuestId))throw new Error('Quête précédente introuvable.');
 const name=String(input.name??'').trim();
 if(!name||name.length>120)throw new Error('Donne un nom à la quête.');
 const currency=Number(input.currency??0);
 if(!Number.isSafeInteger(currency)||currency<0||currency>999999)throw new Error('Récompense invalide.');
 const action={collect:'Ramasser '+quantity+' × ',talk:'Parler à ',victory:'Vaincre ',visit:'Explorer '};
 const quest={
  id:mintProgressionIdV1(cryptoApi),name,giverId:giver.id,turnInId,
  objectives:[{id:mintProgressionIdV1(cryptoApi),kind:input.kind,targetId:target.id,
    label:(action[input.kind]+target.label).slice(0,240),quantity}],
  turnInItems:input.consume?[{itemId:target.id,quantity}]:[],
  reward:{currency,items:[]},
  ...(input.previousQuestId?{requires:{kind:'questCompleted',targetId:input.previousQuestId}}:{})
 };
 const scenario=world.questProgression??{quests:[],gates:[]};
 const next=createWorldBuilderDraft({...world,questProgression:{...scenario,quests:[...scenario.quests,quest]}});
 compileWorldQuestProgressionV1(next);
 return next;
}
