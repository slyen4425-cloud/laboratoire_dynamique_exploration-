// Native play-navigation checkpoint ONLY. WorldDocument remains authored by
// World Builder; combat, species, XP, inventory and full game saves belong to
// their existing Combat / GenSRPG Aventure owners, not to this module.
import {createInitialExplorationState} from '../world/world-document-model.js';
import {assertSculptAreaStructure} from '../builder/sculpt-world-area-link.js';
import {applyPortalTransition} from '../world/portal-model.js';

export const EXPLORATION_PLAY_NAV_KEY='gensrpg.exploration.play.navigation.v1';
export const EXPLORATION_PLAY_NAV_SCHEMA='gensrpg.exploration.play-navigation.v1';

// GenSRPG supplies only an opaque *identity* for its AdventureSession.
// Exploration alone owns area/X/Y; standalone Jouer keeps its original key.
// A scoped checkpoint never reads or rewrites the standalone checkpoint.
export function explorationPlayNavigationKey(sessionId){
  if(arguments.length===0)return EXPLORATION_PLAY_NAV_KEY;
  if(typeof sessionId!=='string'||
     !/^[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/.test(sessionId))
    throw new RangeError('Invalid GenSRPG adventure session identifier');
  return EXPLORATION_PLAY_NAV_KEY+':'+sessionId;
}
function playScope(options){
  if(options===undefined)return {key:EXPLORATION_PLAY_NAV_KEY,sessionId:null};
  if(!options||typeof options!=='object'||Array.isArray(options)||
     Object.keys(options).length!==1||
     !Object.hasOwn(options,'sessionId'))
    throw new TypeError('GenSRPG play session scope must contain only sessionId');
  const {sessionId}=options;
  return {key:explorationPlayNavigationKey(sessionId),sessionId};
}

function authoritativeWorld(world){
  if(!world||typeof world!=='object'||typeof world.id!=='string'||
    !world.id||!Array.isArray(world.areas)||!world.areas.length||
    typeof world.initialAreaId!=='string')
    throw new Error('WorldDocument du World Builder requis pour Jouer');
  return world;
}

export function playWorldFingerprint(raw){
  const world=authoritativeWorld(raw);
  // Revision token, not a cryptographic signature: detect edits to the
  // canonical graph before resuming a position into a different world.
  const serialized=JSON.stringify(world);
  let a=2166136261,b=0;
  for(let i=0;i<serialized.length;i++){
    const code=serialized.charCodeAt(i);
    a=Math.imul(a^code,16777619);
    b=Math.imul(b+code+1,2246822519);
  }
  return serialized.length+':'+(a>>>0).toString(36)+':'+(b>>>0).toString(36);
}

function requirePlayableState(world,state,validatedAreas=null){
  const area=world.areas.find(a=>a.id===state?.currentAreaId);
  if(!area)throw new Error('WorldArea de partie absente du WorldDocument');
  // The same adapter used by the genuine Sculpt engine checks 2.5D area
  // dimensions and authored objects. No demo terrain fallback.
  if(!validatedAreas?.has(area.id)){
    assertSculptAreaStructure(area);
    validatedAreas?.add(area.id);
  }
  if(!Number.isFinite(state.x)||!Number.isFinite(state.y)||
     state.x<0||state.y<0||state.x>area.width||state.y>area.height)
    throw new Error('Position de partie invalide ou hors carte');
  return {currentAreaId:area.id,x:state.x,y:state.y};
}

// Optional receipt belongs to the SAME native navigation checkpoint. It
// survives ordinary movement and reload until a subsequent confirmed travel
// replaces it. No inventory or quest balance is stored in this record.
export function normalizeQuestArrivalReceiptV1(world,raw,currentAreaId){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||
  Object.keys(raw).sort().join(',')!=='fromAreaId,portalId,requestId,toAreaId'||
  typeof raw.requestId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(raw.requestId)||
  raw.toAreaId!==currentAreaId||raw.fromAreaId===raw.toAreaId)
  throw Error('Reçu de passage invalide : checkpoint conservé');
 const portal=world.portals?.find(p=>p.id===raw.portalId&&p.enabled===true&&
  p.sourceAreaId===raw.fromAreaId&&p.targetAreaId===raw.toAreaId);
 if(!portal||!applyPortalTransition(world,{currentAreaId:raw.fromAreaId},portal))
  throw Error('Passage du reçu absent du monde canonique');
 return Object.freeze({requestId:raw.requestId,fromAreaId:raw.fromAreaId,toAreaId:raw.toAreaId,portalId:raw.portalId});
}
function arrivalForWrite(world,previous,position,valid,sessionId){
 if(position.questArrival!==undefined){
  if(!sessionId)throw Error('Reçu réservé à une partie Aventure');
  const receipt=normalizeQuestArrivalReceiptV1(world,position.questArrival,valid.currentAreaId);
  if(receipt.fromAreaId!==previous.currentAreaId)throw Error('Source du passage incohérente');
  const portal=world.portals.find(p=>p.id===receipt.portalId);
  const target=applyPortalTransition(world,previous,portal);
  if(!target||Math.hypot(target.x-valid.x,target.y-valid.y)>1)throw Error('Arrivée du passage incohérente');
  return receipt;
 }
 if(previous.questArrival){
  if(previous.currentAreaId!==valid.currentAreaId)throw Error('Nouveau passage sans reçu');
  return previous.questArrival;
 }
 return undefined;
}
function snapshot(world,state,sessionId=null){
  const position=requirePlayableState(world,state);
  return Object.freeze({
    schema:EXPLORATION_PLAY_NAV_SCHEMA,version:1,
    worldId:world.id,worldFingerprint:playWorldFingerprint(world),
    ...(sessionId===null?{}:{sessionId}),...position
  });
}

function storageRequired(storage){
  if(typeof storage?.setItem!=='function'||typeof storage?.getItem!=='function')
    throw new Error('Stockage du checkpoint de navigation indisponible');
  return storage;
}

export function createNewExplorationPlay(storage,rawWorld,options){
  const scope=playScope(options);
  const world=authoritativeWorld(rawWorld);
  const initial=createInitialExplorationState(world);
  if(!initial)throw new Error('Spawn initial manquant : configure le départ dans World Builder');
  const result=snapshot(world,initial,scope.sessionId);
  storageRequired(storage).setItem(scope.key,JSON.stringify(result));
  return result;
}

function readCheckpoint(storage,world,scope,fingerprint){
  const saved=storageRequired(storage).getItem(scope.key);
  if(saved===null)return null;
  let value;
  try{value=JSON.parse(saved);}
  catch{throw new Error('Checkpoint de partie illisible : sauvegarde conservée');}
  if(value?.schema!==EXPLORATION_PLAY_NAV_SCHEMA||value?.version!==1)
    throw new Error('Version du checkpoint de partie incompatible');
  if((value.sessionId??null)!==scope.sessionId)
    throw new Error('Checkpoint de navigation de session incompatible : sauvegarde conservée');
  if(value.worldId!==world.id||value.worldFingerprint!==fingerprint())
    throw new Error('Le monde a été modifié depuis la sauvegarde : partie conservée, reprise bloquée');
  const position=requirePlayableState(world,value);
  const questArrival=value.questArrival===undefined?undefined:normalizeQuestArrivalReceiptV1(world,value.questArrival,position.currentAreaId);
  if(questArrival&&!scope.sessionId)throw Error('Reçu de passage sans partie Aventure');
  return Object.freeze({...value,...position,...(questArrival?{questArrival}:{})});
}

export function readExplorationPlay(storage,rawWorld,options){
  const scope=playScope(options);
  const world=authoritativeWorld(rawWorld);
  return readCheckpoint(storage,world,scope,()=>playWorldFingerprint(world));
}

// For a play host that keeps one unchanged WorldDocument for its whole life:
// hashing a large world on every player action freezes the screen.
export function createExplorationPlayReader(storage,rawWorld,options){
  const scope=playScope(options);
  const world=authoritativeWorld(rawWorld);
  let hashed=null;
  const fingerprint=()=>hashed??=playWorldFingerprint(world);
  return ()=>readCheckpoint(storage,world,scope,fingerprint);
}

// A named universe can own a session created before checkpoints were scoped.
// Verify the original session and world before adopting its exact position.
export function adoptLegacyUniversePlayCheckpointV1(storage,legacyStorage,world,sessionId){
  const key=explorationPlayNavigationKey(sessionId);
  if(storage===legacyStorage||storage.getItem(key)!==null)return;
  const saved=readExplorationPlay(legacyStorage,world,{sessionId});
  if(saved)storage.setItem(key,JSON.stringify(saved));
}

// The play runtime uses one pre-validated document for its entire lifetime.
// Rehashing a large WorldDocument on each movement paint causes PC microstutter;
// this checkpoint writer validates the WorldDocument ONCE on creation, then
// serializes only actor position into the existing navigation save key.
export function createExplorationPlayProgressWriter(storage,rawWorld,options){
  const scope=playScope(options);
  const world=authoritativeWorld(rawWorld);
  let current=readExplorationPlay(storage,world,options);
  if(!current)throw new Error('Aucune partie à reprendre');
  const validatedAreas=new Set([current.currentAreaId]);
  return position=>{
    const valid=requirePlayableState(world,position,validatedAreas);
    const questArrival=arrivalForWrite(world,current,position,valid,scope.sessionId);
    const result=Object.freeze({...current,...valid,...(questArrival?{questArrival}:{})});
    storageRequired(storage).setItem(scope.key,JSON.stringify(result));
    current=result;
    return result;
  };
}

export function saveExplorationPlayPosition(storage,rawWorld,position,options){
  const scope=playScope(options);
  const world=authoritativeWorld(rawWorld);
  const previous=readExplorationPlay(storage,world,options);
  if(!previous)throw new Error('Aucune partie à sauvegarder : utilise Nouvelle partie');
  const base=snapshot(world,position,scope.sessionId);
  const questArrival=arrivalForWrite(world,previous,position,base,scope.sessionId);
  const updated=questArrival?Object.freeze({...base,questArrival}):base;
  storageRequired(storage).setItem(scope.key,JSON.stringify(updated));
  return updated;
}
