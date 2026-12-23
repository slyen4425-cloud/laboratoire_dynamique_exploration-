// Quest scenario rules only. No DOM, storage, inventory or collision authority.
// The Adventure host must commit returned state and item effects atomically.
export const QUEST_PROGRESSION_SCHEMA_V1='gensrpg.quest-progression.v1';
const ID=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,129}$/;
const QUALIFIED=/^placed:(object|actor):[0-9]{1,3}:[A-Za-z0-9_.:-]{3,261}$/;
const eventKinds=['talk','collect','deliver','victory','capture','visit','interact','destroy','catch','escort'];
const targetKinds=['object','actor','portal','area'];
function ref(value){
  if(typeof value!=='string'||!(ID.test(value)||QUALIFIED.test(value)))throw new TypeError('Invalid reference');
  return value;
}
function label(value){
  if(typeof value!=='string'||!value.trim()||value.length>240)throw new TypeError('Invalid label');
  return value.trim();
}
function count(value=1){
  if(!Number.isSafeInteger(value)||value<1||value>999999)throw new RangeError('Invalid quantity');
  return value;
}
function list(value=[]){
  if(!Array.isArray(value))throw new TypeError('Expected list');
  return value;
}
function distinct(values){
  if(new Set(values).size!==values.length)throw new Error('Duplicate reference');
}
export function mintProgressionIdV1(cryptoApi=globalThis.crypto){
  if(typeof cryptoApi?.randomUUID!=='function')throw new Error('Secure UUID required');
  return 'progression.'+cryptoApi.randomUUID();
}
function condition(raw,depth=0){
  if(depth>8||!raw||typeof raw!=='object')throw new TypeError('Invalid condition');
  if(['all','any'].includes(raw.kind)){
    const conditions=list(raw.conditions).map(c=>condition(c,depth+1));
    if(!conditions.length)throw new Error('Empty condition group');
    return {kind:raw.kind,conditions};
  }
  if(raw.kind==='questCompleted'||raw.kind==='gateOpened')
    return {kind:raw.kind,targetId:ref(raw.targetId)};
  if(raw.kind==='objectiveReached')
    return {kind:raw.kind,targetId:ref(raw.targetId),objectiveId:ref(raw.objectiveId)};
  if(raw.kind==='eventOccurred'){
    if(!eventKinds.includes(raw.eventKind))throw new Error('Unknown condition event');
    return {kind:raw.kind,eventKind:raw.eventKind,targetId:ref(raw.targetId)};
  }
  if(raw.kind==='hasItem')return {kind:raw.kind,targetId:ref(raw.targetId),quantity:count(raw.quantity)};
  if(raw.kind==='hasSkill')return {kind:raw.kind,targetId:ref(raw.targetId)};
  throw new Error('Unknown condition');
}
// label is an optional display name chosen at authoring time; identity stays itemId.
function items(raw){
  const result=list(raw).map(i=>({itemId:ref(i.itemId),quantity:count(i.quantity),
    ...(i.label==null?{}:{label:label(i.label)})}));
  distinct(result.map(i=>i.itemId));return result;
}
function currency(value=0){
  if(!Number.isSafeInteger(value)||value<0||value>100000000)throw new RangeError('Invalid reward currency');
  return value;
}
function xpStoneReward(raw){
  if(raw==null)return null;
  if(!Number.isSafeInteger(raw.quantity)||raw.quantity<1||raw.quantity>99||
    !Number.isSafeInteger(raw.xp)||raw.xp<1||raw.xp>100000000)throw new RangeError('Invalid XP stone reward');
  return {quantity:raw.quantity,xp:raw.xp};
}
function objective(raw){
  if(!eventKinds.includes(raw.kind))throw new Error('Unknown objective');
  if(raw.pickup!=null&&raw.kind!=='collect')throw Error('Pickup filter requires a collect objective');
  const pickup=raw.pickup==null?null:{areaId:ref(raw.pickup.areaId),placementId:ref(raw.pickup.placementId)};
  const quantity=count(raw.quantity);
  const pickupGroup=raw.pickupGroup==null?null:list(raw.pickupGroup).map(p=>({areaId:ref(p.areaId),placementId:ref(p.placementId)}));
  if(pickupGroup){
    if(raw.kind!=='collect'||pickup||pickupGroup.length<2||pickupGroup.length!==quantity)throw Error('Invalid pickup group');
    distinct(pickupGroup.map(pickupKey));
  }
  // Catch: any `quantity` of these placed characters, in any order.
  let actors=null;
  if(raw.kind==='catch'){
    actors=list(raw.targets).map(ref);distinct(actors);
    if(!actors.length||actors.length>999||quantity>actors.length||actors[0]!==raw.targetId)throw Error('Invalid catch targets');
  }else if(raw.targets!=null)throw Error('Targets require a catch objective');
  // Escort: one character (targetId) follows the player to a map or to a character.
  let destination=null;
  if(raw.kind==='escort'){
    destination=ref(raw.destination);
    if(quantity!==1||destination===raw.targetId)throw Error('Invalid escort objective');
  }else if(raw.destination!=null)throw Error('A destination requires an escort objective');
  // Optional bestiary sheet: the escorted character then fights beside the player.
  if(raw.fighter!=null&&raw.kind!=='escort')throw Error('A fighter sheet requires an escort objective');
  const fighter=raw.fighter==null?null:ref(raw.fighter);
  return {id:ref(raw.id),label:label(raw.label),kind:raw.kind,targetId:ref(raw.targetId),quantity,...(pickup?{pickup}:{}),...(pickupGroup?{pickupGroup}:{}),
    ...(actors?{targets:actors,respawn:raw.respawn!==false}:{}),
    ...(destination?{destination,...(fighter?{fighter}:{}),respawn:raw.respawn!==false,...(raw.failOnDefeat===false?{failOnDefeat:false}:{})}:{})};
}
function quest(raw){
  const objectives=list(raw.objectives).map(objective);
  if(!objectives.length)throw new Error('Quest needs objectives');
  distinct(objectives.map(o=>o.id));
  const xpStones=xpStoneReward(raw.reward?.xpStones);
  return {id:ref(raw.id),name:label(raw.name),giverId:ref(raw.giverId),
    turnInId:raw.turnInId==null?null:ref(raw.turnInId),objectives,
    requires:raw.requires==null?null:condition(raw.requires),
    turnInItems:items(raw.turnInItems),
    reward:{currency:currency(raw.reward?.currency),items:items(raw.reward?.items),...(xpStones?{xpStones}:{})}};
}
// Inventory identity is derived from the canonical object definition, not the placement.
// Aventure resolves this namespaced reference to the original catalog visual.
export function assetQuestItemIdV1(objectDefinitionId){return ref('asset:'+ref(objectDefinitionId));}
function pickupKey(p){return JSON.stringify([p.areaId,p.placementId]);}
function pickup(raw){
  const respawn=raw.respawn??'never';
  if(!['never','delay','areaChange'].includes(respawn))throw new Error('Invalid pickup respawn');
  const objectDefinitionId=ref(raw.objectDefinitionId);
  return {areaId:ref(raw.areaId),placementId:ref(raw.placementId),objectDefinitionId,
    itemId:assetQuestItemIdV1(objectDefinitionId),quantity:count(raw.quantity),respawn,
    ...(respawn==='delay'?{delaySeconds:count(raw.delaySeconds)}:{})};
}
function timestamp(n){
  if(!Number.isSafeInteger(n)||n<0)throw new Error('Invalid trusted timestamp');
  return n;
}
function gate(raw){
  if(!targetKinds.includes(raw.targetKind))throw new Error('Unknown gate target');
  if(!['interaction','automatic'].includes(raw.trigger))throw new Error('Unknown gate trigger');
  const consume=items(raw.consume);
  if(raw.trigger==='automatic'&&consume.length)throw new Error('Automatic gates cannot consume items');
  return {id:ref(raw.id),targetKind:raw.targetKind,targetId:ref(raw.targetId),
    trigger:raw.trigger,requires:condition(raw.requires),consume,
    blockedMessage:raw.blockedMessage==null?'Passage bloqué.':label(raw.blockedMessage)};
}
function checkConditionRefs(c,quests,gates){
  if(!c)return;
  if(c.conditions){c.conditions.forEach(x=>checkConditionRefs(x,quests,gates));return;}
  if(c.kind==='questCompleted'&&!quests.has(c.targetId))throw new Error('Unknown quest condition');
  if(c.kind==='gateOpened'&&!gates.has(c.targetId))throw new Error('Unknown gate condition');
  if(c.kind==='objectiveReached'&&!quests.get(c.targetId)?.objectives.some(o=>o.id===c.objectiveId))throw new Error('Unknown objective condition');
}
export function normalizeQuestProgressionV1(raw={}){
  if(raw.schema!=null&&raw.schema!==QUEST_PROGRESSION_SCHEMA_V1)throw new Error('Unknown progression schema');
  const quests=list(raw.quests).map(quest),gates=list(raw.gates).map(gate);
  const pickups=list(raw.pickups).map(pickup);
  distinct(pickups.map(pickupKey));
  if(quests.some(q=>q.turnInItems.length&&!q.turnInId))throw new Error('Item delivery needs a turn-in NPC');
  distinct([...quests,...gates].map(x=>x.id));
  distinct(gates.map(g=>g.targetKind+':'+g.targetId));
  const q=new Map(quests.map(x=>[x.id,x])),g=new Set(gates.map(x=>x.id));
  [...quests,...gates].forEach(x=>checkConditionRefs(x.requires,q,g));
  // Reject dependency cycles, including mixed quest/gate prerequisites.
  const nodes=new Map([...quests,...gates].map(x=>[x.id,x]));
  const done=new Set(),visiting=new Set();
  function visit(id){
    if(done.has(id))return;
    if(visiting.has(id))throw new Error('Cyclic progression prerequisites');
    visiting.add(id);
    function walk(c){
      if(!c)return;
      if(c.conditions)c.conditions.forEach(walk);
      else if(['questCompleted','gateOpened','objectiveReached'].includes(c.kind))visit(c.targetId);
    }
    walk(nodes.get(id).requires);visiting.delete(id);done.add(id);
  }
  nodes.forEach((_,id)=>visit(id));
  return {schema:QUEST_PROGRESSION_SCHEMA_V1,quests,gates,pickups};
}
export function newQuestProgressionStateV1(){
  return {schema:QUEST_PROGRESSION_SCHEMA_V1,quests:[],openedGateIds:[],eventIds:[],facts:[],collectedPickups:[]};
}
// Strict validation avoids silently losing progress if a world is incompatible.
export function readQuestProgressionStateV1(def,state){
  if(state?.schema!==QUEST_PROGRESSION_SCHEMA_V1||![state.quests,state.openedGateIds,state.eventIds,state.facts,state.collectedPickups].every(Array.isArray))throw new Error('Invalid progression save');
  const quests=list(state.quests).map(entry=>{
    const q=def.quests.find(x=>x.id===entry.id);
    if(!q||!['active','ready','completed'].includes(entry.status))throw new Error('Unknown quest state');
    const progress=list(entry.progress);
    if(progress.length!==q.objectives.length||progress.some((n,i)=>!Number.isSafeInteger(n)||n<0||n>q.objectives[i].quantity))throw new Error('Invalid quest progress');
    const firstIncomplete=progress.findIndex((n,i)=>n<q.objectives[i].quantity);
    if(firstIncomplete>=0&&progress.slice(firstIncomplete+1).some(n=>n!==0))throw new Error('Invalid objective order');
    if((entry.status==='active')!==(firstIncomplete>=0))throw new Error('Invalid quest status');
    if(entry.status==='ready'&&!q.turnInId)throw new Error('Unexpected turn-in');
    const pickupProgress=list(entry.pickupProgress).map(row=>{
      const index=q.objectives.findIndex(o=>o.id===row.objectiveId&&o.pickupGroup);
      if(index<0)throw Error('Unknown pickup group progress');
      const picked=list(row.picked).map(p=>({areaId:ref(p.areaId),placementId:ref(p.placementId)}));
      distinct(picked.map(pickupKey));
      if(picked.length!==progress[index]||picked.some(p=>!q.objectives[index].pickupGroup.some(x=>pickupKey(x)===pickupKey(p))))throw Error('Invalid pickup group progress');
      return {objectiveId:row.objectiveId,picked};
    });
    distinct(pickupProgress.map(row=>row.objectiveId));
    if(q.objectives.some((o,i)=>o.pickupGroup&&progress[i]>0&&!pickupProgress.some(row=>row.objectiveId===o.id)))throw Error('Missing pickup group progress');
    const catchProgress=list(entry.catchProgress).map(row=>{
      const index=q.objectives.findIndex(o=>o.id===row.objectiveId&&o.kind==='catch');
      if(index<0)throw Error('Unknown catch progress');
      const caught=list(row.caught).map(ref);
      distinct(caught);
      if(caught.length!==progress[index]||caught.some(id=>!q.objectives[index].targets.includes(id)))throw Error('Invalid catch progress');
      return {objectiveId:row.objectiveId,caught};
    });
    distinct(catchProgress.map(row=>row.objectiveId));
    if(q.objectives.some((o,i)=>o.kind==='catch'&&progress[i]>0&&!catchProgress.some(row=>row.objectiveId===o.id)))throw Error('Missing catch progress');
    let following=null;
    if(entry.following!=null){
      const o=q.objectives[firstIncomplete];
      if(entry.status!=='active'||o?.kind!=='escort'||o.id!==entry.following)throw Error('Invalid escort state');
      following=o.id;
    }
    // Sent home by a lost fight; remembered so the journal can say so.
    let escortLost=null;
    if(entry.escortLost!=null){
      const o=q.objectives[firstIncomplete];
      if(following||entry.status!=='active'||o?.kind!=='escort'||o.id!==entry.escortLost)throw Error('Invalid escort state');
      escortLost=o.id;
    }
    return {id:q.id,status:entry.status,progress:[...progress],...(following?{following}:{}),...(escortLost?{escortLost}:{}),...(pickupProgress.length?{pickupProgress}:{}),...(catchProgress.length?{catchProgress}:{})};
  });
  const openedGateIds=list(state.openedGateIds).map(ref),eventIds=list(state.eventIds).map(ref);
  distinct(quests.map(x=>x.id));distinct(openedGateIds);distinct(eventIds);
  if(openedGateIds.some(id=>!def.gates.some(g=>g.id===id)))throw new Error('Unknown opened gate');
  const facts=list(state.facts).map(f=>{
    if(!eventKinds.includes(f.kind)||!tracksEvent(def,f.kind,ref(f.targetId)))throw new Error('Unknown progression fact');
    return {kind:f.kind,targetId:f.targetId};
  });
  distinct(facts.map(f=>f.kind+':'+f.targetId));
  const collectedPickups=state.collectedPickups.map(p=>{
    const definition=def.pickups.find(x=>pickupKey(x)===pickupKey(p));
    if(!definition)throw new Error('Unknown collected placement');
    return {areaId:definition.areaId,placementId:definition.placementId,pickedAt:timestamp(p.pickedAt)};
  });
  distinct(collectedPickups.map(pickupKey));
  return {schema:QUEST_PROGRESSION_SCHEMA_V1,quests,openedGateIds,eventIds,facts,collectedPickups};
}
// A saved game moving to a newer revision of the SAME world keeps everything
// that still exists in it; anything removed by the author is dropped and
// counted. extraFacts are trusted owner receipts (e.g. guardians already beaten).
export function carryQuestProgressionStateV1(def,previous,extraFacts=[]){
  const empty=newQuestProgressionStateV1();
  const raw=previous?.schema===QUEST_PROGRESSION_SCHEMA_V1?previous:empty;
  const arr=v=>Array.isArray(v)?v:[];
  const dropped={quests:0,gates:0,facts:0,pickups:0};
  const quests=[];
  for(const entry of arr(raw.quests)){
    try{quests.push(readQuestProgressionStateV1(def,{...empty,quests:[...quests,entry]}).quests.at(-1));}
    catch{dropped.quests++;}
  }
  const openedGateIds=[...new Set(arr(raw.openedGateIds).filter(id=>{
    const ok=def.gates.some(g=>g.id===id);if(!ok)dropped.gates++;return ok;}))];
  const facts=[];
  for(const f of [...arr(raw.facts),...arr(extraFacts)]){
    if(!f||!eventKinds.includes(f.kind)||typeof f.targetId!=='string'||!tracksEvent(def,f.kind,f.targetId)){
      if(arr(raw.facts).includes(f))dropped.facts++;continue;}
    if(!facts.some(x=>x.kind===f.kind&&x.targetId===f.targetId))facts.push({kind:f.kind,targetId:f.targetId});
  }
  const collectedPickups=arr(raw.collectedPickups).filter(p=>{
    const ok=def.pickups.some(x=>pickupKey(x)===pickupKey(p));if(!ok)dropped.pickups++;return ok;});
  const eventIds=[...new Set(arr(raw.eventIds).filter(id=>typeof id==='string'&&id))];
  const state=readQuestProgressionStateV1(def,{schema:QUEST_PROGRESSION_SCHEMA_V1,quests,openedGateIds,eventIds,facts,collectedPickups});
  return {state,dropped};
}
// Obstacles destroyed by a reached quest step. Derived from quest progress, so
// no second list is saved.
export function questDestroyedTargetsV1(def,state){
  const targets=new Set();
  for(const entry of state.quests){
    def.quests.find(q=>q.id===entry.id)?.objectives.forEach((o,i)=>{
      if(o.kind==='destroy'&&entry.progress[i]>=o.quantity)targets.add(o.targetId);
    });
  }
  return targets;
}
// Characters the player is currently carrying, or who stay gone once delivered.
export function questCaughtActorsV1(def,state){
  const caught=new Set();
  for(const entry of state.quests){
    const q=def.quests.find(q=>q.id===entry.id);
    for(const row of entry.catchProgress??[]){
      if(entry.status==='completed'&&q?.objectives.find(o=>o.id===row.objectiveId)?.respawn!==false)continue;
      row.caught.forEach(id=>caught.add(id));
    }
    // An escorted character has left its place: walking, or already delivered.
    q?.objectives.forEach((o,i)=>{
      if(o.kind!=='escort')return;
      if(entry.following===o.id||entry.progress[i]>=1&&!(entry.status==='completed'&&o.respawn!==false))caught.add(o.targetId);
    });
  }
  return caught;
}
// The unfinished catch step of an accepted quest that wants this character.
export function questCatchStepV1(def,state,actorRef){
  if(questCaughtActorsV1(def,state).has(actorRef))return null;
  for(const entry of state.quests){
    if(entry.status!=='active')continue;
    const o=def.quests.find(q=>q.id===entry.id)?.objectives.find((x,i)=>entry.progress[i]<x.quantity);
    if(o?.kind==='catch'&&o.targets.includes(actorRef))return o;
  }
  return null;
}
// The escort step of an accepted quest still waiting for this character to set off.
export function questEscortStepV1(def,state,actorRef){
  if(questCaughtActorsV1(def,state).has(actorRef))return null;
  for(const entry of state.quests){
    if(entry.status!=='active')continue;
    const o=def.quests.find(q=>q.id===entry.id)?.objectives.find((x,i)=>entry.progress[i]<x.quantity);
    if(o?.kind==='escort'&&o.targetId===actorRef)return o;
  }
  return null;
}
// Characters currently walking behind the player.
export function questFollowersV1(def,state){
  return state.quests.flatMap(entry=>{
    if(!entry.following)return [];
    const o=def.quests.find(q=>q.id===entry.id)?.objectives.find(x=>x.id===entry.following);
    return o?[{questId:entry.id,targetId:o.targetId,destination:o.destination,...(o.fighter?{fighter:o.fighter}:{})}]:[];
  });
}
// The unfinished step of an accepted quest that acts on this placed object.
export function questObjectStepV1(def,state,targetId){
  for(const entry of state.quests){
    if(entry.status!=='active')continue;
    const o=def.quests.find(q=>q.id===entry.id)?.objectives.find((x,i)=>entry.progress[i]<x.quantity);
    if(o&&['destroy','interact'].includes(o.kind)&&o.targetId===targetId)return o;
  }
  return null;
}
// Pure read projection: no timer, and never mutate the world authoring data.
export function worldPickupAvailableV1(def,state,areaId,placementId,now){
  const p=def.pickups.find(x=>x.areaId===areaId&&x.placementId===placementId);
  if(!p)return false;
  const collected=state.collectedPickups.find(x=>pickupKey(x)===pickupKey(p));
  if(!collected)return true;
  return p.respawn==='delay'&&timestamp(now)-collected.pickedAt>=p.delaySeconds*1000;
}
function tracksEvent(def,kind,targetId){
  function matches(c){return Boolean(c&&(c.conditions?c.conditions.some(matches):c.kind==='eventOccurred'&&c.eventKind===kind&&c.targetId===targetId));}
  return [...def.quests,...def.gates].some(x=>matches(x.requires));
}
function enough(inventory,id,quantity){
  const n=inventory?.quantityOf?.(id);
  return Number.isSafeInteger(n)&&n>=quantity;
}
// An objective stays reached once the quest moves past it, turned in or not.
function objectiveReached(def,state,c){
  const entry=state.quests.find(x=>x.id===c.targetId);
  const index=def?.quests.find(x=>x.id===c.targetId)?.objectives.findIndex(o=>o.id===c.objectiveId)??-1;
  return Boolean(entry&&index>=0&&entry.progress[index]>=def.quests.find(x=>x.id===c.targetId).objectives[index].quantity);
}
export function progressionConditionMetV1(c,state,inventory,def){
  if(!c)return true;
  switch(c.kind){
    case 'all':return c.conditions.every(x=>progressionConditionMetV1(x,state,inventory,def));
    case 'any':return c.conditions.some(x=>progressionConditionMetV1(x,state,inventory,def));
    case 'questCompleted':return state.quests.some(x=>x.id===c.targetId&&x.status==='completed');
    case 'objectiveReached':return objectiveReached(def,state,c);
    case 'gateOpened':return state.openedGateIds.includes(c.targetId);
    case 'eventOccurred':return state.facts.some(f=>f.kind===c.eventKind&&f.targetId===c.targetId);
    case 'hasItem':return enough(inventory,c.targetId,c.quantity);
    case 'hasSkill':return inventory?.knowsSkill?.(c.targetId)===true;
    default:throw new Error('Unknown condition');
  }
}
export function questStatusV1(def,state,id,inventory){
  const q=def.quests.find(x=>x.id===id);
  if(!q)return 'unknown';
  return state.quests.find(x=>x.id===id)?.status??
    (progressionConditionMetV1(q.requires,state,inventory,def)?'available':'locked');
}
// The lock projected from a destructible placement is named after its target.
export function destructibleGateV1(g){return g.targetKind==='object'&&g.id===g.targetId;}
export function progressionTargetBlockedV1(def,state,targetKind,targetId){
  const g=def.gates.find(x=>x.targetKind===targetKind&&x.targetId===targetId);
  return Boolean(g&&!state.openedGateIds.includes(g.id));
}
// Credits a collect step with the stock already in the inventory. A step that
// names placements only counts the ones this game has really picked up.
// Progress never goes down here.
function countOwned(state,entry,index,o,inventory){
  const owned=inventory.quantityOf(o.targetId);
  if(!Number.isSafeInteger(owned)||owned<=entry.progress[index])return;
  const collected=new Set(state.collectedPickups.map(pickupKey));
  if(o.pickup&&!collected.has(pickupKey(o.pickup)))return;
  if(!o.pickupGroup){entry.progress[index]=Math.min(o.quantity,owned);return;}
  const known=entry.pickupProgress?.find(x=>x.objectiveId===o.id);
  const picked=[...(known?.picked??[])],seen=new Set(picked.map(pickupKey));
  for(const p of o.pickupGroup){
    if(picked.length>=owned)break;
    if(collected.has(pickupKey(p))&&!seen.has(pickupKey(p)))picked.push({areaId:p.areaId,placementId:p.placementId});
  }
  if(picked.length===entry.progress[index])return;
  if(known)known.picked=picked;
  else(entry.pickupProgress??=[]).push({objectiveId:o.id,picked});
  entry.progress[index]=picked.length;
}
// Only trusted host events may be supplied. A victory event is emitted ONLY
// after the canonical Combat result confirms victory; quantity is a committed
// collection/delivery delta, never a UI claim. Event IDs are stable on replay.
// Output is a proposal, not a save. Commit inventory effects + state together.
export function applyQuestProgressionV1(def,previous,command,inventory){
  const state=readQuestProgressionStateV1(def,previous),effects=[];
  const id=ref(command.id);
  if(state.eventIds.includes(id))return {state,effects,accepted:false,reason:'duplicate'};
  const reject=reason=>({state:readQuestProgressionStateV1(def,previous),effects:[],accepted:false,reason});
  const complete=(q,entry)=>{
    entry.status='completed';
    if(q.reward.currency||q.reward.items.length||q.reward.xpStones)effects.push({kind:'reward',questId:q.id,...q.reward});
  };
  const advanceEvent=(kind,targetId,quantity,pickup=null)=>{
    if(tracksEvent(def,kind,targetId)&&!state.facts.some(f=>f.kind===kind&&f.targetId===targetId))state.facts.push({kind,targetId});
    for(const entry of state.quests){
      if(entry.status!=='active')continue;
      const q=def.quests.find(x=>x.id===entry.id);
      const index=q.objectives.findIndex((o,i)=>entry.progress[i]<o.quantity);
      const o=q.objectives[index];
      if(o.kind!==kind||!(kind==='catch'?o.targets.includes(targetId):o.targetId===targetId))continue;
      if(o.pickup&&(!pickup||o.pickup.areaId!==pickup.areaId||o.pickup.placementId!==pickup.placementId))continue;
      if(o.pickupGroup){
        if(!pickup||!o.pickupGroup.some(p=>pickupKey(p)===pickupKey(pickup)))continue;
        entry.pickupProgress??=[];
        let row=entry.pickupProgress.find(x=>x.objectiveId===o.id);
        if(!row){row={objectiveId:o.id,picked:[]};entry.pickupProgress.push(row);}
        if(row.picked.some(p=>pickupKey(p)===pickupKey(pickup)))continue;
        row.picked.push({areaId:pickup.areaId,placementId:pickup.placementId});
        entry.progress[index]=row.picked.length;
      }else if(kind==='catch'){
        entry.catchProgress??=[];
        let row=entry.catchProgress.find(x=>x.objectiveId===o.id);
        if(!row){row={objectiveId:o.id,caught:[]};entry.catchProgress.push(row);}
        if(row.caught.includes(targetId))continue;
        row.caught.push(targetId);
        entry.progress[index]=row.caught.length;
      }else if(kind==='escort'){
        if(entry.following!==o.id)continue;
        delete entry.following;
        entry.progress[index]=1;
      }else entry.progress[index]=Math.min(o.quantity,entry.progress[index]+quantity);
      if(entry.progress.every((n,i)=>n===q.objectives[i].quantity)){
        if(q.turnInId)entry.status='ready';else complete(q,entry);
      }
    }
  };
  if(command.kind==='accept'){
    const q=def.quests.find(x=>x.id===command.questId);
    if(!q||q.giverId!==command.actorId||questStatusV1(def,state,q.id,inventory)!=='available')return reject('unavailable');
    state.quests.push({id:q.id,status:'active',progress:q.objectives.map(()=>0)});
  }else if(command.kind==='turnIn'){
    const q=def.quests.find(x=>x.id===command.questId),entry=state.quests.find(x=>x.id===command.questId);
    if(!q||!entry||entry.status!=='ready'||q.turnInId!==command.actorId)return reject('not-ready');
    if(!q.turnInItems.every(i=>enough(inventory,i.itemId,i.quantity)))return reject('missing-items');
    if(q.turnInItems.length)effects.push({kind:'consume',questId:q.id,items:q.turnInItems});
    complete(q,entry);
  }else if(command.kind==='follow'){
    const targetId=ref(command.targetId),o=questEscortStepV1(def,state,targetId);
    if(!o)return reject('unavailable');
    state.quests.find(e=>e.status==='active'&&def.quests.find(q=>q.id===e.id)?.objectives.some(x=>x.id===o.id)).following=o.id;
    for(const entry of state.quests)if(entry.following===o.id)delete entry.escortLost;
  }else if(command.kind==='defeat'){
    // Trusted Combat owner only: the player lost a fight.
    let lost=0;
    for(const entry of state.quests){
      if(!entry.following)continue;
      const o=def.quests.find(q=>q.id===entry.id).objectives.find(x=>x.id===entry.following);
      if(o.failOnDefeat===false)continue;
      entry.escortLost=entry.following;delete entry.following;lost++;
    }
    if(!lost)return reject('no-escort');
  }else if(command.kind==='openGate'){
    const g=def.gates.find(x=>x.id===command.gateId);
    if(!g||g.trigger!=='interaction'||g.targetId!==command.targetId||g.targetKind!==command.targetKind||state.openedGateIds.includes(g.id))return reject('unavailable');
    if(!progressionConditionMetV1(g.requires,state,inventory,def)||!g.consume.every(i=>enough(inventory,i.itemId,i.quantity)))return reject('blocked');
    if(g.consume.length)effects.push({kind:'consume',gateId:g.id,items:g.consume});
    state.openedGateIds.push(g.id);
    // Breaking a destructible obstacle is also the quest event « destroy ».
    if(destructibleGateV1(g))advanceEvent('destroy',g.targetId,1);
  }else if(command.kind==='areaChanged'){
    const from=ref(command.fromAreaId),to=ref(command.toAreaId);
    if(from===to)return reject('same-area');
    state.collectedPickups=state.collectedPickups.filter(p=>p.areaId!==from||
      def.pickups.find(x=>pickupKey(x)===pickupKey(p)).respawn!=='areaChange');
    // One confirmed arrival also advances visit objectives, without a second event ID.
    advanceEvent('visit',to,1);
  }else if(eventKinds.includes(command.kind)||command.kind==='pickup'){
    if(command.kind==='destroy'&&def.gates.some(g=>destructibleGateV1(g)&&g.targetId===command.targetId&&!state.openedGateIds.includes(g.id)))return reject('blocked');
    let kind=command.kind,targetId,quantity,pickup=null;
    if(kind==='pickup'){
      const p=def.pickups.find(x=>x.areaId===command.areaId&&x.placementId===command.placementId);
      if(!p||!worldPickupAvailableV1(def,state,p.areaId,p.placementId,command.now))return reject('unavailable');
      const pickedAt=timestamp(command.now);
      state.collectedPickups=state.collectedPickups.filter(x=>pickupKey(x)!==pickupKey(p));
      state.collectedPickups.push({areaId:p.areaId,placementId:p.placementId,pickedAt});
      effects.push({kind:'grantPickup',areaId:p.areaId,placementId:p.placementId,items:[{itemId:p.itemId,quantity:p.quantity}]});
      kind='collect';targetId=p.itemId;quantity=p.quantity;pickup=p;
    }else{
      targetId=ref(command.targetId);quantity=count(command.quantity);
    }
    advanceEvent(kind,targetId,quantity,pickup);
  }else if(command.kind!=='refresh')return reject('unknown-command');
  // The balance this command leaves behind. The host must commit all returned
  // effects and state together or discard both.
  const projected={knowsSkill:skillId=>inventory?.knowsSkill?.(skillId)===true,quantityOf(itemId){
    const base=inventory?.quantityOf?.(itemId);
    if(!Number.isSafeInteger(base)||base<0)return undefined;
    return effects.reduce((n,e)=>n+(e.items?.find(i=>i.itemId===itemId)?.quantity??0)*(e.kind==='consume'?-1:1),base);
  }};
  // A step may ask for something the player already has: an obstacle already
  // broken, or objects picked up before the quest was accepted.
  const broken=new Set(def.gates.filter(g=>destructibleGateV1(g)&&state.openedGateIds.includes(g.id)).map(g=>g.targetId));
  for(const entry of state.quests){
    if(entry.status!=='active')continue;
    const q=def.quests.find(x=>x.id===entry.id);
    for(;;){
      const i=q.objectives.findIndex((o,n)=>entry.progress[n]<o.quantity),o=q.objectives[i];
      if(o?.kind==='destroy'&&broken.has(o.targetId))entry.progress[i]=o.quantity;
      else if(o?.kind==='collect')countOwned(state,entry,i,o,projected);
      else break;
      if(entry.progress[i]<o.quantity)break;
      if(entry.progress.every((n,k)=>n===q.objectives[k].quantity)){
        if(q.turnInId)entry.status='ready';else complete(q,entry);
        break;
      }
    }
  }
  // Evaluate automatic unlocks against the same balance.
  let changed;
  do{
    changed=false;
    for(const g of def.gates){
      if(g.trigger==='automatic'&&!state.openedGateIds.includes(g.id)&&progressionConditionMetV1(g.requires,state,projected,def)){
        state.openedGateIds.push(g.id);changed=true;
      }
    }
  }while(changed);
  state.eventIds.push(id);
  return {state,effects,accepted:true};
}
