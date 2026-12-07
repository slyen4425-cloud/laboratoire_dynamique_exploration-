// Quest scenario rules only. No DOM, storage, inventory or collision authority.
// The Adventure host must commit returned state and item effects atomically.
export const QUEST_PROGRESSION_SCHEMA_V1='gensrpg.quest-progression.v1';
const ID=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,129}$/;
const eventKinds=['talk','collect','deliver','victory','capture','visit','interact','destroy'];
const targetKinds=['object','actor','portal'];
function ref(value){
  if(typeof value!=='string'||!ID.test(value))throw new TypeError('Invalid reference');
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
  if(raw.kind==='eventOccurred'){
    if(!eventKinds.includes(raw.eventKind))throw new Error('Unknown condition event');
    return {kind:raw.kind,eventKind:raw.eventKind,targetId:ref(raw.targetId)};
  }
  if(raw.kind==='hasItem')return {kind:raw.kind,targetId:ref(raw.targetId),quantity:count(raw.quantity)};
  throw new Error('Unknown condition');
}
function items(raw){
  const result=list(raw).map(i=>({itemId:ref(i.itemId),quantity:count(i.quantity)}));
  distinct(result.map(i=>i.itemId));return result;
}
function currency(value=0){
  if(!Number.isSafeInteger(value)||value<0||value>100000000)throw new RangeError('Invalid reward currency');
  return value;
}
function objective(raw){
  if(!eventKinds.includes(raw.kind))throw new Error('Unknown objective');
  return {id:ref(raw.id),label:label(raw.label),kind:raw.kind,targetId:ref(raw.targetId),quantity:count(raw.quantity)};
}
function quest(raw){
  const objectives=list(raw.objectives).map(objective);
  if(!objectives.length)throw new Error('Quest needs objectives');
  distinct(objectives.map(o=>o.id));
  return {id:ref(raw.id),name:label(raw.name),giverId:ref(raw.giverId),
    turnInId:raw.turnInId==null?null:ref(raw.turnInId),objectives,
    requires:raw.requires==null?null:condition(raw.requires),
    reward:{currency:currency(raw.reward?.currency),items:items(raw.reward?.items)}};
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
}
export function normalizeQuestProgressionV1(raw={}){
  if(raw.schema!=null&&raw.schema!==QUEST_PROGRESSION_SCHEMA_V1)throw new Error('Unknown progression schema');
  const quests=list(raw.quests).map(quest),gates=list(raw.gates).map(gate);
  distinct([...quests,...gates].map(x=>x.id));
  distinct(gates.map(g=>g.targetKind+':'+g.targetId));
  const q=new Set(quests.map(x=>x.id)),g=new Set(gates.map(x=>x.id));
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
      else if(['questCompleted','gateOpened'].includes(c.kind))visit(c.targetId);
    }
    walk(nodes.get(id).requires);visiting.delete(id);done.add(id);
  }
  nodes.forEach((_,id)=>visit(id));
  return {schema:QUEST_PROGRESSION_SCHEMA_V1,quests,gates};
}
export function newQuestProgressionStateV1(){
  return {schema:QUEST_PROGRESSION_SCHEMA_V1,quests:[],openedGateIds:[],eventIds:[],facts:[]};
}
// Strict validation avoids silently losing progress if a world is incompatible.
export function readQuestProgressionStateV1(def,state){
  if(state?.schema!==QUEST_PROGRESSION_SCHEMA_V1||![state.quests,state.openedGateIds,state.eventIds,state.facts].every(Array.isArray))throw new Error('Invalid progression save');
  const quests=list(state.quests).map(entry=>{
    const q=def.quests.find(x=>x.id===entry.id);
    if(!q||!['active','ready','completed'].includes(entry.status))throw new Error('Unknown quest state');
    const progress=list(entry.progress);
    if(progress.length!==q.objectives.length||progress.some((n,i)=>!Number.isSafeInteger(n)||n<0||n>q.objectives[i].quantity))throw new Error('Invalid quest progress');
    const firstIncomplete=progress.findIndex((n,i)=>n<q.objectives[i].quantity);
    if(firstIncomplete>=0&&progress.slice(firstIncomplete+1).some(n=>n!==0))throw new Error('Invalid objective order');
    if((entry.status==='active')!==(firstIncomplete>=0))throw new Error('Invalid quest status');
    if(entry.status==='ready'&&!q.turnInId)throw new Error('Unexpected turn-in');
    return {id:q.id,status:entry.status,progress:[...progress]};
  });
  const openedGateIds=list(state.openedGateIds).map(ref),eventIds=list(state.eventIds).map(ref);
  distinct(quests.map(x=>x.id));distinct(openedGateIds);distinct(eventIds);
  if(openedGateIds.some(id=>!def.gates.some(g=>g.id===id)))throw new Error('Unknown opened gate');
  const facts=list(state.facts).map(f=>{
    if(!eventKinds.includes(f.kind)||!tracksEvent(def,f.kind,ref(f.targetId)))throw new Error('Unknown progression fact');
    return {kind:f.kind,targetId:f.targetId};
  });
  distinct(facts.map(f=>f.kind+':'+f.targetId));
  return {schema:QUEST_PROGRESSION_SCHEMA_V1,quests,openedGateIds,eventIds,facts};
}
function tracksEvent(def,kind,targetId){
  function matches(c){return Boolean(c&&(c.conditions?c.conditions.some(matches):c.kind==='eventOccurred'&&c.eventKind===kind&&c.targetId===targetId));}
  return [...def.quests,...def.gates].some(x=>matches(x.requires));
}
function enough(inventory,id,quantity){
  const n=inventory?.quantityOf?.(id);
  return Number.isSafeInteger(n)&&n>=quantity;
}
export function progressionConditionMetV1(c,state,inventory){
  if(!c)return true;
  switch(c.kind){
    case 'all':return c.conditions.every(x=>progressionConditionMetV1(x,state,inventory));
    case 'any':return c.conditions.some(x=>progressionConditionMetV1(x,state,inventory));
    case 'questCompleted':return state.quests.some(x=>x.id===c.targetId&&x.status==='completed');
    case 'gateOpened':return state.openedGateIds.includes(c.targetId);
    case 'eventOccurred':return state.facts.some(f=>f.kind===c.eventKind&&f.targetId===c.targetId);
    case 'hasItem':return enough(inventory,c.targetId,c.quantity);
    default:throw new Error('Unknown condition');
  }
}
export function questStatusV1(def,state,id,inventory){
  const q=def.quests.find(x=>x.id===id);
  if(!q)return 'unknown';
  return state.quests.find(x=>x.id===id)?.status??
    (progressionConditionMetV1(q.requires,state,inventory)?'available':'locked');
}
export function progressionTargetBlockedV1(def,state,targetKind,targetId){
  const g=def.gates.find(x=>x.targetKind===targetKind&&x.targetId===targetId);
  return Boolean(g&&!state.openedGateIds.includes(g.id));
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
    if(q.reward.currency||q.reward.items.length)effects.push({kind:'reward',questId:q.id,...q.reward});
  };
  if(command.kind==='accept'){
    const q=def.quests.find(x=>x.id===command.questId);
    if(!q||q.giverId!==command.actorId||questStatusV1(def,state,q.id,inventory)!=='available')return reject('unavailable');
    state.quests.push({id:q.id,status:'active',progress:q.objectives.map(()=>0)});
  }else if(command.kind==='turnIn'){
    const q=def.quests.find(x=>x.id===command.questId),entry=state.quests.find(x=>x.id===command.questId);
    if(!q||!entry||entry.status!=='ready'||q.turnInId!==command.actorId)return reject('not-ready');
    complete(q,entry);
  }else if(command.kind==='openGate'){
    const g=def.gates.find(x=>x.id===command.gateId);
    if(!g||g.trigger!=='interaction'||g.targetId!==command.targetId||g.targetKind!==command.targetKind||state.openedGateIds.includes(g.id))return reject('unavailable');
    if(!progressionConditionMetV1(g.requires,state,inventory)||!g.consume.every(i=>enough(inventory,i.itemId,i.quantity)))return reject('blocked');
    if(g.consume.length)effects.push({kind:'consume',gateId:g.id,items:g.consume});
    state.openedGateIds.push(g.id);
  }else if(eventKinds.includes(command.kind)){
    const targetId=ref(command.targetId),quantity=count(command.quantity);
    if(tracksEvent(def,command.kind,targetId)&&!state.facts.some(f=>f.kind===command.kind&&f.targetId===targetId))state.facts.push({kind:command.kind,targetId});
    for(const entry of state.quests){
      if(entry.status!=='active')continue;
      const q=def.quests.find(x=>x.id===entry.id);
      const index=q.objectives.findIndex((o,i)=>entry.progress[i]<o.quantity);
      const o=q.objectives[index];
      if(o.kind!==command.kind||o.targetId!==targetId)continue;
      entry.progress[index]=Math.min(o.quantity,entry.progress[index]+quantity);
      if(entry.progress.every((n,i)=>n===q.objectives[i].quantity)){
        if(q.turnInId)entry.status='ready';else complete(q,entry);
      }
    }
  }else if(command.kind!=='refresh')return reject('unknown-command');
  // Evaluate automatic unlocks against the projected transaction balance.
  // The host must commit all returned effects and state together or discard both.
  const projected={quantityOf(itemId){
    const base=inventory?.quantityOf?.(itemId);
    if(!Number.isSafeInteger(base)||base<0)return undefined;
    return effects.reduce((n,e)=>n+(e.items.find(i=>i.itemId===itemId)?.quantity??0)*(e.kind==='consume'?-1:1),base);
  }};
  let changed;
  do{
    changed=false;
    for(const g of def.gates){
      if(g.trigger==='automatic'&&!state.openedGateIds.includes(g.id)&&progressionConditionMetV1(g.requires,state,projected)){
        state.openedGateIds.push(g.id);changed=true;
      }
    }
  }while(changed);
  state.eventIds.push(id);
  return {state,effects,accepted:true};
}
