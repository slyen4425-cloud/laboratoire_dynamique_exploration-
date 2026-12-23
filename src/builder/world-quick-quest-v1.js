// Quick authoring command for the active World Assembler. The existing
// WorldDocument and apply/persist path remain the only authoring owners.
import {mintProgressionIdV1,assetQuestItemIdV1} from '../world/quest-progression-v1.js';
import {worldProgressionPlacementRefV1,compileWorldQuestProgressionV1} from '../world/world-quest-progression-v1.js';
import {createWorldBuilderDraft} from './world-builder-draft.js';
import {resolvePlacedNpcDefinitionsV1} from '../actors/user-npc-definition-v1.js';
import {npcFragmentRewardChoicesV1} from '../actors/map-actor-npc-settings-v1.js';

export function quickQuestChoicesV1(world,catalog,resolveNpcDefinition=()=>null){
 const escortees=[],people=[],prey=new Map(),npcs=[],guardians=[],areas=[],obstacles=[],pickupPlacements=[],items=new Map(),assets=new Map();
 const aliases=new Map((world.questProgression?.assetLabels??[]).map(x=>[x.definitionId,x.label]));
 for(const area of world.areas){
  const areaName=area.label||area.id;
  areas.push({id:area.id,label:areaName});
  for(const actor of resolvePlacedNpcDefinitionsV1(area.actors??[],resolveNpcDefinition)){
   if(!actor.npc)continue;
   const person={id:worldProgressionPlacementRefV1('actor',area.id,actor.id),areaId:area.id,
     name:actor.npc.name||actor.actorDefinitionId,label:(actor.npc.name||actor.actorDefinitionId)+' · '+areaName};
    people.push(person);
    if(!['trainer','merchant'].includes(actor.npc.kind))escortees.push(person);
    if(!['trainer','merchant'].includes(actor.npc.kind)){
    const name=actor.npc.name||actor.actorDefinitionId,key=JSON.stringify([actor.actorDefinitionId,name]);
    if(!prey.has(key))prey.set(key,{name,targets:[]});
    prey.get(key).targets.push(worldProgressionPlacementRefV1('actor',area.id,actor.id));
   }
   const choice={id:worldProgressionPlacementRefV1('actor',area.id,actor.id),
    label:(actor.npc.name||actor.actorDefinitionId)+' · '+areaName};
   if(actor.npc.kind!=='wild')npcs.push(choice);
   if(['trainer','wild'].includes(actor.npc.kind))guardians.push(choice);
  }
  for(const [index,object] of (area.objects??[]).entries()){
   const label=aliases.get(object.objectDefinitionId)||catalog?.get?.(object.objectDefinitionId)?.label||'Objet sans nom · '+areaName+' nº '+(index+1);
   if(!assets.has(object.objectDefinitionId))assets.set(object.objectDefinitionId,{id:object.objectDefinitionId,definitionId:object.objectDefinitionId,label});

   if(object.overrides?.interaction?.action!=='pickup'){
    const anchored=(area.spawns??[]).some(s=>s.anchor?.objectId===object.id)||(world.portals??[]).some(p=>p.sourceAreaId===area.id&&p.trigger?.objectId===object.id);
    if(!anchored)obstacles.push({id:worldProgressionPlacementRefV1('object',area.id,object.id),label:label+' · '+areaName+' · nº '+(index+1),definitionId:object.objectDefinitionId,destructible:object.overrides?.interaction?.action==='destroy'});
    continue;
   }
   const id=assetQuestItemIdV1(object.objectDefinitionId);
   pickupPlacements.push({id:worldProgressionPlacementRefV1('object',area.id,object.id),itemId:id,
    definitionId:object.objectDefinitionId,areaId:area.id,placementId:object.id,
    label:label+' · '+areaName+' · placement nº '+(index+1)+' ('+Math.round(object.transform.x)+', '+Math.round(object.transform.y)+')',
    quantity:object.overrides.interaction.quantity??1,location:areaName});
   if(!items.has(id))items.set(id,{id,label,definitionId:object.objectDefinitionId,count:0,areas:[]});
   const row=items.get(id);row.count++;if(!row.areas.includes(areaName))row.areas.push(areaName);
  }
 }
 const catchables=[...prey.values()].map(row=>({id:row.targets[0],name:row.name,targets:row.targets,
  label:row.name+' ('+row.targets.length+' placé'+(row.targets.length>1?'s':'')+')'}));
 const destinations=[...areas.map(a=>({id:a.id,name:a.label,areaId:a.id,label:'Carte : '+a.label})),
  ...people.map(p=>({...p,label:'Près de : '+p.label}))];
 return {escortees,destinations,catchables,npcs,guardians,areas,obstacles,pickupPlacements,assets:[...assets.values()].sort((a,b)=>a.label.localeCompare(b.label,'fr')),portals:(world.portals??[]).map(p=>({id:p.id,label:(areas.find(a=>a.id===p.sourceAreaId)?.label??p.sourceAreaId)+' → '+(areas.find(a=>a.id===p.targetAreaId)?.label??p.targetAreaId)})),items:[...items.values()].map(({areas,...row})=>({...row,location:areas.join(', ')})).sort((a,b)=>a.label.localeCompare(b.label,'fr')),quests:(world.questProgression?.quests??[]).map(q=>({id:q.id,label:q.name})),
  steps:(world.questProgression?.quests??[]).flatMap(q=>q.objectives.map((o,i)=>({id:JSON.stringify([q.id,o.id]),questId:q.id,objectiveId:o.id,label:q.name+' — étape '+(i+1)+' : '+o.label}))),
  // Only a map with an entrance can be closed.
  lockableAreas:areas.filter(a=>(world.portals??[]).some(p=>p.targetAreaId===a.id))};
}
// Authoring projection only: all progression remains in the single WorldDocument.
export function quickQuestAreaChoicesV1(world,catalog,resolveNpcDefinition=()=>null,areaId){
 const area=world.areas.find(a=>a.id===areaId);
 if(!area)throw Error('Carte de quête introuvable.');
 const full=quickQuestChoicesV1(world,catalog,resolveNpcDefinition);
 const portals=(world.portals??[]).filter(p=>p.sourceAreaId===areaId);
 const local=quickQuestChoicesV1({...world,areas:[area],portals},catalog,resolveNpcDefinition);
 const giverIds=new Set(local.npcs.map(n=>n.id));
 const questIds=new Set((world.questProgression?.quests??[]).filter(q=>giverIds.has(q.giverId)).map(q=>q.id));
 return {...local,lockableAreas:full.lockableAreas,portals:full.portals.filter(p=>portals.some(x=>x.id===p.id)),
  quests:full.quests.filter(q=>questIds.has(q.id))};
}
export function quickQuestTargetsV1(choices,kind){
 return ({collect:[...choices.items,...(choices.pickupPlacements??[])],talk:choices.npcs,victory:choices.guardians,visit:choices.areas,
  destroy:choices.obstacles,interact:choices.obstacles,catch:choices.catchables??[],escort:choices.escortees??[]})[kind]??[];
}
const QUEST_ACTIONS_V1=Object.freeze({talk:'Parler à ',victory:'Vaincre ',visit:'Explorer ',destroy:'Détruire ',interact:'Actionner '});
function escortObjectiveV1(choices,target,input,excluded){
 if(excluded.includes(target.id))throw new Error('Le PNJ de la quête ne peut pas être escorté.');
 const place=choices.destinations.find(d=>d.id===input.destinationId);
 if(!place)throw new Error('Choisis le lieu d’arrivée de l’escorte.');
 if(place.id===target.id||place.id===target.areaId)throw new Error('Choisis un lieu d’arrivée différent de l’endroit où se trouve ce PNJ.');
 return {kind:'escort',targetId:target.id,destination:place.id,quantity:1,...(input.fighterId?{fighter:input.fighterId}:{}),respawn:input.respawn!==false,...(input.failOnDefeat===false?{failOnDefeat:false}:{}),
  label:('Escorter '+target.name+' jusqu’à '+place.name).slice(0,240)};
}
// Placements of the same character form one target: "3 × Poule".
function catchObjectiveV1(target,input,excluded){
 const targets=target.targets.filter(id=>!excluded.includes(id)),quantity=Number(input.quantity);
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>targets.length)
  throw new Error('Choisis entre 1 et '+targets.length+' à attraper (nombre placé sur la carte).');
 return {kind:'catch',targetId:targets[0],targets,quantity,respawn:input.respawn!==false,
  label:('Attraper '+quantity+' × '+target.name).slice(0,240)};
}
function selectedPickupGroupV1(choices,target,input){
 const extra=input.additionalPickupIds??[];
 if(!Array.isArray(extra))throw Error('Sélection de placements invalide.');
 if(!extra.length)return null;
 if(input.kind!=='collect'||!target.placementId||extra.length>998)throw Error('Sélectionne des placements récupérables.');
 const ids=[target.id,...extra];
 if(new Set(ids).size!==ids.length)throw Error('Chaque placement doit être distinct.');
 const rows=ids.map(id=>choices.pickupPlacements.find(p=>p.id===id));
 if(rows.some(row=>!row||row.itemId!==target.itemId))throw Error('Les placements doivent partager le même modèle.');
 return rows.map(({areaId,placementId})=>({areaId,placementId}));
}
export function appendQuickQuestV1(world,input,{catalog,resolveNpcDefinition,cryptoApi=globalThis.crypto}={}){
 const choices=quickQuestChoicesV1(world,catalog,resolveNpcDefinition);
 const giver=choices.npcs.find(n=>n.id===input.giverId);
 const target=quickQuestTargetsV1(choices,input.kind).find(t=>t.id===input.targetId);
 if(!giver||!target)throw new Error('Choisis un PNJ et un objectif existants.');
 const pickupGroup=selectedPickupGroupV1(choices,target,input);
 const quantity=pickupGroup?.length??(input.kind==='collect'?Number(input.quantity):1);
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>999)throw new Error('Quantité invalide.');
 if(!pickupGroup&&target.placementId&&quantity>target.quantity)throw Error('Quantité supérieure à celle du placement choisi.');
 const turnInId=input.returnToGiver?giver.id:null;
 if(input.consume&&(!turnInId||input.kind!=='collect'))throw new Error('La remise des objets nécessite un retour au PNJ.');
 if(input.previousQuestId&&!choices.quests.some(q=>q.id===input.previousQuestId))throw new Error('Quête précédente introuvable.');
 const name=String(input.name??'').trim();
 if(!name||name.length>120)throw new Error('Donne un nom à la quête.');
 const currency=Number(input.currency??0);
 if(!Number.isSafeInteger(currency)||currency<0||currency>999999)throw new Error('Récompense invalide.');
 const rewardItems=(input.rewardItems??[]).map(row=>{
  const n=Number(row.quantity),label=rewardLabelV1(row.itemId,row.label);
  if(!Number.isSafeInteger(n)||n<1||n>999)throw new Error('Quantité de récompense invalide.');
  return {itemId:row.itemId,quantity:n,...(label?{label}:{})};
 });
 const xpStones=xpStonesV1(input.xpStoneQuantity??0,input.xpStoneXp??100);
 const action={collect:'Ramasser '+quantity+' × ',...QUEST_ACTIONS_V1};
 const caught=input.kind==='catch'?catchObjectiveV1(target,input,[giver.id]):
  input.kind==='escort'?escortObjectiveV1(choices,target,input,[giver.id,turnInId]):null;
 const quest={
  id:mintProgressionIdV1(cryptoApi),name,giverId:giver.id,turnInId,
  objectives:[{id:mintProgressionIdV1(cryptoApi),kind:input.kind,targetId:target.itemId??target.id,...(pickupGroup?{pickupGroup}:target.placementId?{pickup:{areaId:target.areaId,placementId:target.placementId}}:{}),
    label:(pickupGroup?action.collect+(choices.items.find(i=>i.id===target.itemId)?.label??'objet')+' · placements désignés':action[input.kind]+target.label).slice(0,240),quantity,...caught}],
  turnInItems:input.consume?[{itemId:target.itemId??target.id,quantity}]:[],
  reward:{currency,items:rewardItems,...(xpStones?{xpStones}:{})},
  ...(input.previousQuestId?{requires:{kind:'questCompleted',targetId:input.previousQuestId}}:{})
 };
 const scenario=world.questProgression??{quests:[],gates:[]};
 const next=createWorldBuilderDraft({...world,questProgression:{...scenario,quests:[...scenario.quests,quest]}});
 compileWorldQuestProgressionV1(next);
 return next;
}

// Placed assets are named live from the world; other items keep the name the
// author saw, because the player screen has no other catalog for them.
function rewardLabelV1(itemId,label){
 return String(itemId).startsWith('asset:')?'':String(label??'').trim().slice(0,80);
}
function xpStonesV1(quantity,xpValue){
 const n=Number(quantity),xp=Number(xpValue);
 if(!Number.isSafeInteger(n)||n<0||n>99)throw new Error('Nombre de pierres d’XP invalide.');
 if(!n)return null;
 if(!Number.isSafeInteger(xp)||xp<1||xp>100000000)throw new Error('Valeur d’une pierre d’XP invalide.');
 return {quantity:n,xp};
}

function replaceScenario(world,scenario){
 const next=createWorldBuilderDraft({...world,questProgression:scenario});
 compileWorldQuestProgressionV1(next);
 return next;
}
export function editQuestV1(world,questId,{name},{catalog}={}){
 const scenario=world.questProgression;
 if(!scenario?.quests.some(q=>q.id===questId))throw new Error('Quête introuvable.');
 const title=String(name??'').trim();
 if(!title||title.length>120)throw new Error('Donne un nom à la quête.');
 return replaceScenario(world,{...scenario,quests:scenario.quests.map(q=>q.id===questId?{...q,name:title}:q)});
}
export function appendQuestObjectiveV1(world,questId,input,{catalog,resolveNpcDefinition,cryptoApi=globalThis.crypto}={}){
 const scenario=world.questProgression;
 const quest=scenario?.quests.find(q=>q.id===questId);
 if(!quest)throw new Error('Quête introuvable.');
 const choices=quickQuestChoicesV1(world,catalog,resolveNpcDefinition),target=quickQuestTargetsV1(choices,input.kind).find(t=>t.id===input.targetId);
 if(!target)throw new Error('Choisis un objectif existant.');
 const pickupGroup=selectedPickupGroupV1(choices,target,input);
 const quantity=pickupGroup?.length??(input.kind==='collect'?Number(input.quantity):1);
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>999)throw new Error('Quantité invalide.');
 if(!pickupGroup&&target.placementId&&quantity>target.quantity)throw Error('Quantité supérieure à celle du placement choisi.');
 if(input.consume&&(input.kind!=='collect'||!quest.turnInId))throw new Error('La remise nécessite une collecte et un PNJ de retour.');
 const action={collect:'Ramasser '+quantity+' × ',...QUEST_ACTIONS_V1};
 const caught=input.kind==='catch'?catchObjectiveV1(target,input,[quest.giverId,quest.turnInId]):
  input.kind==='escort'?escortObjectiveV1(choices,target,input,[quest.giverId,quest.turnInId]):null;
 const objective={id:mintProgressionIdV1(cryptoApi),kind:input.kind,targetId:target.itemId??target.id,...(pickupGroup?{pickupGroup}:target.placementId?{pickup:{areaId:target.areaId,placementId:target.placementId}}:{}),
  label:(pickupGroup?action.collect+(choices.items.find(i=>i.id===target.itemId)?.label??'objet')+' · placements désignés':action[input.kind]+target.label).slice(0,240),quantity,...caught};
 const items=[...quest.turnInItems];
 if(input.consume){
  const existing=items.findIndex(i=>i.itemId===(target.itemId??target.id));
  if(existing<0)items.push({itemId:target.itemId??target.id,quantity});
  else items[existing]={...items[existing],quantity:items[existing].quantity+quantity};
 }
 return replaceScenario(world,{...scenario,quests:scenario.quests.map(q=>q.id===questId?
  {...q,objectives:[...q.objectives,objective],turnInItems:items}:q)});
}
export function quickGateTargetsV1(choices,kind){
 return ({area:choices.lockableAreas,object:choices.obstacles.filter(o=>!o.destructible),actor:choices.guardians,portal:choices.portals})[kind]??[];
}
export function quickGateConditionsV1(choices,kind){
 return ({questCompleted:choices.quests,objectiveReached:choices.steps,hasItem:choices.items,victory:choices.guardians})[kind]??[];
}
// Passing input.gateId rewrites that lock in place and keeps its identity.
export function appendQuickGateV1(world,input,{catalog,resolveNpcDefinition,cryptoApi=globalThis.crypto}={}){
 const choices=quickQuestChoicesV1(world,catalog,resolveNpcDefinition);
 const target=quickGateTargetsV1(choices,input.targetKind).find(t=>t.id===input.targetId);
 const condition=quickGateConditionsV1(choices,input.conditionKind).find(t=>t.id===input.conditionTargetId);
 if(!target||!condition)throw new Error('Choisis ce qui est fermé et ce qui l’ouvre.');
 const scenario=world.questProgression??{quests:[],gates:[]};
 const previous=input.gateId?scenario.gates.find(g=>g.id===input.gateId):null;
 if(input.gateId&&!previous)throw new Error('Verrou introuvable.');
 if(scenario.gates.some(g=>g!==previous&&g.targetKind===input.targetKind&&g.targetId===target.id))throw new Error('Cet élément est déjà verrouillé : modifie ou supprime le verrou existant.');
 const hasItem=input.conditionKind==='hasItem';
 const trigger=hasItem&&input.targetKind==='object'?'interaction':'automatic';
 if(input.consume&&(!hasItem||trigger!=='interaction'))throw new Error('La consommation nécessite un objet activé manuellement.');
 const requires=input.conditionKind==='victory'?{kind:'eventOccurred',eventKind:'victory',targetId:condition.id}:
  input.conditionKind==='objectiveReached'?{kind:'objectiveReached',targetId:condition.questId,objectiveId:condition.objectiveId}:
  {kind:input.conditionKind,targetId:condition.id,...(hasItem?{quantity:1}:{})};
 if(input.targetKind==='area')refuseUnreachableKey(scenario,target.id,requires);
 const gate={id:previous?.id??mintProgressionIdV1(cryptoApi),targetKind:input.targetKind,targetId:target.id,trigger,requires,
  blockedMessage:String(input.blockedMessage??'').trim()||'Le passage est bloqué.',
  consume:input.consume?[{itemId:condition.id,quantity:1}]:[]};
 return replaceScenario(world,{...scenario,gates:previous?scenario.gates.map(g=>g===previous?gate:g):[...scenario.gates,gate]});
}
// The same lock, authored from the quest: "this quest opens this passage".
// step is an objective id, or null for the validated quest.
export function appendQuestOpensV1(world,questId,{targetKind,targetId,step=null},options={}){
 const quest=world.questProgression?.quests.find(q=>q.id===questId);
 if(!quest)throw new Error('Quête introuvable.');
 if(step!==null&&!quest.objectives.some(o=>o.id===step))throw new Error('Étape introuvable.');
 return appendQuickGateV1(world,{targetKind,targetId,
  conditionKind:step===null?'questCompleted':'objectiveReached',
  conditionTargetId:step===null?questId:JSON.stringify([questId,step]),
  blockedMessage:'Passage bloqué : termine « '+quest.name+' ».'},options);
}
// Refuse the obvious dead end: the way to open a map is inside that same map.
function refuseUnreachableKey(scenario,areaId,requires){
 const inside=kind=>'placed:'+kind+':'+areaId.length+':'+areaId+':';
 const inMap=id=>id.startsWith(inside('actor'))||id.startsWith(inside('object'));
 let needed=[];
 if(requires.kind==='eventOccurred')needed=[requires.targetId];
 else if(requires.kind==='questCompleted'||requires.kind==='objectiveReached'){
  const quest=scenario.quests.find(q=>q.id===requires.targetId);
  const last=requires.kind==='objectiveReached'?quest.objectives.findIndex(o=>o.id===requires.objectiveId):quest.objectives.length-1;
  needed=[quest.giverId,...(requires.kind==='questCompleted'&&quest.turnInId?[quest.turnInId]:[]),
   ...quest.objectives.slice(0,last+1).flatMap(o=>o.kind==='visit'?[o.targetId===areaId?inside('actor'):'']:
    o.kind==='escort'?[o.targetId,o.destination===areaId?inside('actor'):o.destination]:
    o.targets?[o.targets.filter(id=>!inMap(id)).length>=o.quantity?'':o.targetId]:
    o.pickup||o.pickupGroup?(o.pickupGroup??[o.pickup]).map(p=>p.areaId===areaId?inside('object'):''):[o.targetId])];
 }
 if(needed.some(inMap))throw new Error('Blocage impossible à lever : ce qui ouvre cette carte se trouve à l’intérieur.');
}
function conditionUses(c,kind,id){
 return Boolean(c&&(c.conditions?c.conditions.some(x=>conditionUses(x,kind,id)):c.kind===kind&&c.targetId===id));
}
export function removeGateV1(world,gateId){
 const scenario=world.questProgression;
 if(!scenario?.gates.some(g=>g.id===gateId))throw new Error('Verrou introuvable.');
 if([...scenario.gates,...scenario.quests].some(x=>conditionUses(x.requires,'gateOpened',gateId)))
  throw new Error('Un autre élément dépend de ce verrou : supprime-le d’abord.');
 return replaceScenario(world,{...scenario,gates:scenario.gates.filter(g=>g.id!==gateId)});
}
export function removeQuestV1(world,questId){
 const scenario=world.questProgression;
 if(!scenario?.quests.some(q=>q.id===questId))throw new Error('Quête introuvable.');
 const uses=x=>['questCompleted','objectiveReached'].some(kind=>conditionUses(x.requires,kind,questId));
 if(scenario.gates.some(uses))throw new Error('Un verrou dépend de cette quête : modifie-le ou supprime-le d’abord.');
 const next=scenario.quests.find(uses);
 if(next)throw new Error('La quête « '+next.name+' » suit celle-ci : supprime-la d’abord.');
 return replaceScenario(world,{...scenario,quests:scenario.quests.filter(q=>q.id!==questId)});
}

// Reward editing changes only scenario data; the existing Adventure owner
// still applies it atomically at completion. Existing official rewards are retained.
export function quickQuestRewardChoicesV1(choices,creatures=[],officialItems=[]){
 const rows=new Map(choices.items.map(x=>[x.id,x]));
 for(const item of [...npcFragmentRewardChoicesV1(creatures),...officialItems]){
  if(typeof item?.id==='string'&&/^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(item.id)&&
   typeof item.name==='string'&&item.name.trim()&&!rows.has(item.id))rows.set(item.id,{id:item.id,label:item.name});
 }
 return [...rows.values()].sort((a,b)=>a.label.localeCompare(b.label,'fr'));
}
export function editQuestAssetLabelV1(world,definitionId,name,{catalog,resolveNpcDefinition}={}){
 const choices=quickQuestChoicesV1(world,catalog,resolveNpcDefinition);
 const asset=choices.assets.find(x=>x.id===definitionId);
 if(!asset)throw Error('Choisis un asset placé dans ce monde.');
 const label=String(name??'').trim();
 if(label.length>80)throw Error('Nom trop long (80 caractères maximum).');
 const scenario=world.questProgression??{quests:[],gates:[]};
 const assetLabels=(scenario.assetLabels??[]).filter(x=>x.definitionId!==definitionId);
 if(label)assetLabels.push({definitionId,label});
 // Only automatically generated objective text is revised, never authored prose.
 const old=choices.items.find(x=>x.definitionId===definitionId);
 const nextLabel=label||catalog?.get?.(definitionId)?.label;
 const quests=scenario.quests.map(q=>({...q,objectives:q.objectives.map(o=>
  old&&nextLabel&&o.kind==='collect'&&o.targetId===old.id&&o.label===('Ramasser '+o.quantity+' × '+old.label).slice(0,240)?
   {...o,label:('Ramasser '+o.quantity+' × '+nextLabel).slice(0,240)}:o)}));
 return replaceScenario(world,{...scenario,assetLabels,quests});
}
export function editQuestRewardV1(world,questId,{currency,itemId=null,quantity=0,xpStoneQuantity,xpStoneXp},{catalog,resolveNpcDefinition,creatures=[],officialItems=[]}={}){
 const scenario=world.questProgression,quest=scenario?.quests.find(q=>q.id===questId);
 if(!quest)throw new Error('Quête introuvable.');
 const amount=Number(currency);
 if(!Number.isSafeInteger(amount)||amount<0||amount>999999)throw new Error('Récompense monétaire invalide.');
 let items=quest.reward.items;
 if(itemId){
  const n=Number(quantity);
  if(!Number.isSafeInteger(n)||n<0||n>999)throw new Error('Quantité de récompense invalide.');
  const known=quickQuestRewardChoicesV1(quickQuestChoicesV1(world,catalog,resolveNpcDefinition),creatures,officialItems).find(i=>i.id===itemId);
  const previous=items.find(i=>i.itemId===itemId);
  if(!previous&&!known)throw new Error('Choisis un objet disponible.');
  // Keep the display name so the player can read the reward before accepting.
  const label=rewardLabelV1(itemId,known?.label??previous?.label);
  items=items.filter(i=>i.itemId!==itemId);
  if(n)items=[...items,{itemId,quantity:n,...(label?{label}:{})}];
 }
 const reward={...quest.reward,currency:amount,items};
 if(xpStoneQuantity!==undefined){
  const stones=xpStonesV1(xpStoneQuantity,xpStoneXp);
  if(stones)reward.xpStones=stones;else delete reward.xpStones;
 }
 return replaceScenario(world,{...scenario,quests:scenario.quests.map(q=>q.id===questId?{...q,reward}:q)});
}
