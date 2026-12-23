// Integration contract for the Adventure owner. This module has NO storage key,
// persistence API, global listener or inventory authority. The caller must
// already hold Adventure's existing session lock and use its canonical store.
import {compileWorldQuestProgressionV1,worldProgressionPlacementRefV1,worldQuestPortalAllowedV1} from '../world/world-quest-progression-v1.js';
import {newQuestProgressionStateV1,readQuestProgressionStateV1,applyQuestProgressionV1,carryQuestProgressionStateV1,progressionConditionMetV1} from '../world/quest-progression-v1.js';
import {questOfferAvailabilityV1,normalizeQuestOfferAvailabilityV1} from '../world/quest-journal-v1.js';
import {proposeWorldPickupV1,proposeWorldQuestCommandV1} from './world-quest-progression-runtime-v1.js';
import {QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1} from './quest-progression-client-v1.js';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const integer=(n,label)=>{if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid '+label);return n;};
export function createAdventureQuestOwnerAdapterV1({world,worldFingerprint,fragmentSpeciesIds=[],memberSkillIds=()=>[]}){
 const speciesIds=new Set(fragmentSpeciesIds);
 // Items come from the save; skills from the current team, never the storage.
 const inventoryOf=session=>({quantityOf:id=>Object.hasOwn(session.inventory.items,id)?session.inventory.items[id]:0,
  knowsSkill:id=>[session.party?.active,...(session.party?.reserve??[])].some(m=>m&&memberSkillIds(m)?.includes(id)===true)});
 if(typeof worldFingerprint!=='string'||!worldFingerprint)throw Error('Immutable world fingerprint required');
 const definition=compileWorldQuestProgressionV1(world);
 const enabled=definition.quests.length+definition.gates.length+definition.pickups.length>0;
 const assetItems=new Set(definition.pickups.map(p=>p.itemId));
 function assertSession(session){
  if(session?.schema!=='gensrpg-capture-adventure-save-v1'||session.version!==1||
   session.world?.mapRef!==world.id||typeof session.sessionId!=='string'||!session.sessionId||
   !session.inventory?.items||!Array.isArray(session.rules?.loot?.items))throw Error('Incompatible AdventureSession');
  if(session.questProgression&&session.questProgression.worldFingerprint!==worldFingerprint)
   throw Error('Quest save belongs to another world revision');
 }
 function readRecord(session){
  assertSession(session);
  if(!session.questProgression)return {revision:0,state:newQuestProgressionStateV1(),availability:null};
  const r=session.questProgression;
  integer(r.revision,'progression revision');
  const state=readQuestProgressionStateV1(definition,r.state);
  const availability=normalizeQuestOfferAvailabilityV1(definition,state,r.availability);
  return {revision:r.revision,state,availability};
 }
 function withProgression(session,prior,state,now,inventory=session.inventory){
  const availability=normalizeQuestOfferAvailabilityV1(definition,state,
   questOfferAvailabilityV1(definition,state,inventoryOf({...session,inventory})));
  if(session.questProgression&&same(prior.state,state)&&same(prior.availability,availability)&&same(inventory,session.inventory))return session;
  const revision=integer(prior.revision+1,'progression revision');
  return {...session,updatedAt:new Date(now).toISOString(),inventory,
   questProgression:{worldFingerprint,revision,state,availability}};
 }
 function applyEffects(session,effects){
  const items={...session.inventory.items},known=new Set(session.rules.loot.items.map(i=>i.id));
  let currency=integer(session.inventory.currency,'currency');
  const xpStones=[...(session.inventory.xpStones??[])];
  for(const effect of effects){
   if(!['reward','consume','grantPickup'].includes(effect.kind))throw Error('Unknown quest effect');
   if(effect.kind==='reward')currency=integer(currency+integer(effect.currency??0,'reward currency'),'currency');
   if(effect.kind==='reward'&&effect.xpStones){
    const {quantity,xp}=effect.xpStones;
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99||
      !Number.isSafeInteger(xp)||xp<1||xp>100000000)throw Error('Invalid quest XP stones');
    if(typeof globalThis.crypto?.randomUUID!=='function')throw Error('Secure UUID required for reward');
    for(let i=0;i<quantity;i++)xpStones.push({sourceInstanceId:'quest-stone.'+globalThis.crypto.randomUUID(),sourceQuestId:effect.questId,xp});
   }
   for(const entry of effect.items??[]){
    const id=entry.itemId;
    if(typeof id!=='string'||!/^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(id)||
      (!known.has(id)&&!assetItems.has(id)&&!id.startsWith('fragment:')))throw Error('Unknown Adventure quest item: '+id);
    if(id.startsWith('fragment:')&&(!session.rules.fragmentRecruitment?.enabled||!speciesIds.has(id.slice('fragment:'.length))))
     throw Error('Fragment de quête indisponible : '+id);
    const count=integer(entry.quantity,'item quantity');
    if(count===0)throw Error('Empty quest effect');
    const before=Object.hasOwn(items,id)?integer(items[id],'item balance'):0;
    const after=integer(before+(effect.kind==='consume'?-count:count),'item balance');
    if(after===0)delete items[id];else Object.defineProperty(items,id,{value:after,enumerable:true,writable:true,configurable:true});
   }
  }
  return {...session.inventory,currency,items,...(xpStones.length?{xpStones}:{})};
 }
 function refresh(session,now,eventId){
  if(!enabled)return session;
  const prior=readRecord(session);
  const result=applyQuestProgressionV1(definition,prior.state,{kind:'refresh',id:eventId},inventoryOf(session));
  // An ordinary read is not a permanent event. It is persisted only when the
  // inventory moved the game on (auto-unlock, objects already owned), with
  // its effects; availability alone advances the revision without an action.
  const moved=result.accepted&&(!same(result.state.openedGateIds,prior.state.openedGateIds)||
   !same(result.state.quests,prior.state.quests));
  if(!moved)return withProgression(session,prior,prior.state,now);
  return withProgression(session,prior,result.state,now,
   result.effects.length?applyEffects(session,result.effects):session.inventory);
 }
 function resultSession(session,prior,proposal,now){
  if(!proposal.accepted)return {session,accepted:false,reason:proposal.reason};
  const inventory=applyEffects(session,proposal.effects);
  return {session:withProgression(session,prior,proposal.state,now,inventory),accepted:true,effects:proposal.effects};
 }
 function propose(session,input){
  assertSession(session);integer(input.now,'host timestamp');
  if(!enabled||session.status!=='playing')return {session,accepted:false,reason:'inactive'};
  const prior=readRecord(session),common={world,definition,committedState:prior.state,navigation:input.navigation,
   areaId:input.areaId,eventId:input.eventId,now:input.now,sampleLevel:input.sampleLevel,
   actorViews:input.actorViews,inventory:inventoryOf(session)};
  let proposal;
  if(input.kind==='pickup'){
   if(input.areaId!==input.navigation?.currentAreaId)return {session,accepted:false,reason:'wrong-area'};
   proposal=proposeWorldPickupV1({...common,placementId:input.objectId});
  }else if(input.kind==='command')proposal=proposeWorldQuestCommandV1({...common,command:input.command});
  else if(input.kind==='confirmedArrival'){
   // The owner supplies a verified native arrival receipt, not the iframe's
   // claimed from/to. Its durable checkpoint must match the canonical Portal.
   const receipt=input.arrival,portal=world.portals.find(p=>p.id===receipt?.portalId&&p.enabled===true);
   if(receipt?.confirmed!==true||receipt.sessionId!==session.sessionId||
    receipt.worldFingerprint!==worldFingerprint||!portal||
    portal.sourceAreaId!==receipt.fromAreaId||portal.targetAreaId!==receipt.toAreaId||
    input.navigation?.currentAreaId!==receipt.toAreaId||
    !worldQuestPortalAllowedV1(world,definition,prior.state,portal.id))
    return {session,accepted:false,reason:'unconfirmed-arrival'};
   proposal=applyQuestProgressionV1(definition,prior.state,{id:input.eventId,kind:'areaChanged',
    fromAreaId:receipt.fromAreaId,toAreaId:receipt.toAreaId},common.inventory);
  }else return {session,accepted:false,reason:'invalid-command'};
  return resultSession(session,prior,proposal,input.now);
 }
 function snapshot(session,now){
  integer(now,'host timestamp');
  if(!enabled)return null;
  const record=readRecord(session);
  if(!session.questProgression)throw Error('Progression has not been committed');
  return {schema:QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1,sessionId:session.sessionId,worldId:world.id,
   worldFingerprint,revision:record.revision,now,state:record.state,availability:record.availability,
   // What the player can open right now, so the game can say what is missing.
   metGateIds:definition.gates.filter(g=>g.trigger==='interaction'&&!record.state.openedGateIds.includes(g.id)&&
    progressionConditionMetV1(g.requires,record.state,inventoryOf(session),definition)).map(g=>g.id)};
 }
 function commit(store,session,next){
  if(next!==session)store.save(next);
  const stored=store.load();
  if(stored?.sessionId!==session.sessionId||!same(stored.inventory,next.inventory)||
   !same(stored.questProgression,next.questProgression))throw Error('Adventure progression write not confirmed');
  return stored;
 }
 return Object.freeze({enabled,definition,
  // These two entrypoints must execute INSIDE the original Adventure lock.
  readConfirmed({store,now,eventId}){
   const session=store.load();assertSession(session);integer(now,'host timestamp');
   if(session.status!=='playing')throw Error('Inactive AdventureSession');
   const next=refresh(session,now,eventId);
   return snapshot(commit(store,session,next),now);
  },
  transact({store,...input}){
   const session=store.load();assertSession(session);
   if(!enabled||session.status!=='playing')return {ok:false,reason:'inactive',effects:[],progression:null};
   integer(input.now,'host timestamp');
   const prepared=refresh(session,input.now,'refresh:'+input.eventId);
   const result=propose(prepared,input);
   const stored=commit(store,session,result.session);
   return {ok:result.accepted,reason:result.reason,effects:result.effects??[],progression:snapshot(stored,input.now)};
  },
  // The save moves to THIS (newer) revision of its world. Pure proposal: the
  // caller holds the Adventure lock, saves it, and moves the Exploration
  // checkpoint in the same step. Guardians already beaten count again.
  adoptRevision({session,now}){
   integer(now,'host timestamp');
   if(!session||typeof session!=='object')throw Error('Incompatible AdventureSession');
   const {questProgression:old,...base}=session;
   assertSession(base);
   if(!enabled)return {session:base,dropped:{quests:0,gates:0,facts:0,pickups:0}};
   const victories=[...(session.trainerVictories??[]),...(session.wildVictories??[])]
    .filter(e=>typeof e?.areaId==='string'&&typeof e?.actorId==='string'&&
     world.areas.some(a=>a.id===e.areaId&&a.actors?.some(x=>x.id===e.actorId)))
    .map(e=>({kind:'victory',targetId:worldProgressionPlacementRefV1('actor',e.areaId,e.actorId)}));
   const {state,dropped}=carryQuestProgressionStateV1(definition,old?.state,victories);
   const revision=Number.isSafeInteger(old?.revision)&&old.revision>=0?old.revision:0;
   const moved=withProgression(base,{revision,state:null,availability:null},state,now);
   return {session:refresh(moved,now,'adopt:'+now+':'+revision),dropped};
  },
  // Combat owner calls this on its validated *proposal* before the existing
  // store.save, so quest rewards and combat rewards cannot be split.
  composeCombat({previous,result,envelope,now}){
   if(!enabled||!result?.applied)return result;
   assertSession(previous);assertSession(result.session);integer(now,'host timestamp');
   const snap=envelope?.snapshot,combat=envelope?.result;
   const key=snap?.encounterId+':'+snap?.returnToken;
   if(previous.sessionId!==result.session.sessionId||previous.processedEncounterKeys?.includes(key)||
    !result.session.processedEncounterKeys?.includes(key))throw Error('Unconfirmed combat proposal');
   // A lost fight sends an escorted character home (unless the author says no).
   if(combat?.outcome==='defeat'){
    const prior=readRecord(result.session);
    const proposal=applyQuestProgressionV1(definition,prior.state,{id:'defeat:'+snap.encounterId,kind:'defeat'},inventoryOf(result.session));
    return proposal.accepted?{...result,session:resultSession(result.session,prior,proposal,now).session}:result;
   }
   // A rematch against the player's own solo arena title is not a quest event.
   if(combat?.outcome!=='victory'||snap?.context?.arenaChampionChallenge===true)return result;
   const actorId=snap.source==='npc-trainer'?snap.context?.trainerActorId:
    snap.source==='npc-wild'?snap.context?.wildActorId:null;
   const areaId=snap.context?.areaId;
   const actor=actorId&&world.areas.find(a=>a.id===areaId)?.actors.find(a=>a.id===actorId);
   const receipt=snap.source==='npc-trainer'?result.session.trainerVictories:result.session.wildVictories;
   if(!actor||!receipt?.some(e=>e.areaId===areaId&&e.actorId===actorId))return result;
   // The canonical Combat processed key already prevents replay. A bounded
   // stable event key is supplied by the existing snapshot encounter identity.
   const prior=readRecord(result.session);
   const eventId='victory:'+snap.encounterId;
   const proposal=applyQuestProgressionV1(definition,prior.state,{id:eventId,kind:'victory',
    targetId:worldProgressionPlacementRefV1('actor',areaId,actorId)},inventoryOf(result.session));
   const next=resultSession(result.session,prior,proposal,now);
   return {...result,session:next.session};
  }
 });
}
