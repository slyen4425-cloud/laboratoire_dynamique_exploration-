// Exploration owns resolution of the immutable WorldDocument for scoped play.
// Does not activate, write, or consult the author draft on an existing binding.
import {explorationPlayNavigationKey,EXPLORATION_PLAY_NAV_SCHEMA,
 readExplorationPlay,playWorldFingerprint,adoptLegacyUniversePlayCheckpointV1} from './exploration-play-session.js';
import {createPlayWorldRevisionArchiveV1} from '../storage/play-world-revision-archive-v1.js';

function readReference(storage,sessionId){
 const raw=storage.getItem(explorationPlayNavigationKey(sessionId));
 if(raw===null)return null;
 let ref;
 try{ref=JSON.parse(raw);}catch{throw Error('Checkpoint de partie illisible : conservation');}
 if(ref?.schema!==EXPLORATION_PLAY_NAV_SCHEMA||ref.version!==1||
    ref.sessionId!==sessionId||typeof ref.worldId!=='string'||!ref.worldId||
    typeof ref.worldFingerprint!=='string'||!ref.worldFingerprint)
  throw Error('Checkpoint de partie incompatible : conservation');
 return ref;
}
// Called by the single native launch owner. New games bind before creating
// their checkpoint. Old games may adopt ONLY an exact, verified candidate.
// A caller must supply the current archived document for a new game; no
// implicit author draft fallback. Existing sessions ignore newer candidates.
export async function resolveScopedPlayWorldV1({
 storage,legacyStorage=null,universeId=null,sessionId,worldId=null,mode='resume',
 archive=createPlayWorldRevisionArchiveV1(),loadCandidates
}={}){
 explorationPlayNavigationKey(sessionId);
 if(!storage?.getItem||!archive?.read||!archive?.bind||
    !['new','resume'].includes(mode))
  throw TypeError('Résolution de monde de partie invalide');
 const scope={universeId,sessionId},options={sessionId};
 const scopedRef=readReference(storage,sessionId);
 const legacyRef=!scopedRef&&universeId!==null&&legacyStorage&&legacyStorage!==storage
  ?readReference(legacyStorage,sessionId):null;
 const ref=scopedRef??legacyRef;
 const checkpointStorage=legacyRef?legacyStorage:storage;
 if(mode==='resume'&&!ref)throw Error('Checkpoint de partie introuvable : conservation');
 if(ref&&worldId!==null&&ref.worldId!==worldId)
  throw Error('Monde de partie incompatible : conservation');
 const expectedId=ref?.worldId??worldId;
 const verify=record=>{
  if(!record?.document||(expectedId!==null&&record.worldId!==expectedId)||
     record.worldId!==record.document.id||
     record.fingerprint!==playWorldFingerprint(record.document))
   throw Error('Révision de partie incompatible : conservation');
  if(ref){
   const saved=readExplorationPlay(checkpointStorage,record.document,options);
   if(!saved)throw Error('Checkpoint disparu pendant la résolution : conservation');
   if(legacyRef){
    adoptLegacyUniversePlayCheckpointV1(storage,legacyStorage,record.document,sessionId);
    if(!readExplorationPlay(storage,record.document,options))
     throw Error('Checkpoint historique non confirmé : conservation');
   }
  }
  return record.document;
 };
 const bound=await archive.read(scope);
 if(bound)return verify(bound);
 if(typeof loadCandidates!=='function')
  throw Error('Révision de partie introuvable : conservation');
 const candidates=await loadCandidates(expectedId);
 if(!Array.isArray(candidates))throw TypeError('Versions du monde invalides');
 let candidate;
 if(ref){
  candidate=candidates.find(doc=>doc?.id===ref.worldId&&
   playWorldFingerprint(doc)===ref.worldFingerprint);
  if(!candidate)throw Error('Version historique du monde introuvable : partie conservée');
  // Validate the actual saved position before making an irreversible binding.
  if(!readExplorationPlay(checkpointStorage,candidate,options))
   throw Error('Checkpoint disparu pendant la résolution : conservation');
 }else{
  candidate=candidates[0];
  if(!candidate||expectedId!==candidate.id)
   throw Error('Monde de nouvelle partie introuvable : conservation');
 }
 const record=await archive.bind(scope,candidate,
  ref?{expectedFingerprint:ref.worldFingerprint}:{});
 return verify(record);
}

// Is a newer revision of this game's world available, and can the saved
// position move into it unchanged? Read-only: nothing is written here.
export async function inspectScopedPlayWorldUpgradeV1({
 storage,universeId=null,sessionId,candidate,archive=createPlayWorldRevisionArchiveV1()
}={}){
 const ref=readReference(storage,sessionId);
 if(!ref)return Object.freeze({available:false,reason:'Partie pas encore lancée dans Exploration.'});
 const bound=await archive.read({universeId,sessionId});
 if(!bound)return Object.freeze({available:false,reason:'Reprends la partie une fois avant de la mettre à jour.'});
 if(!candidate||candidate.id!==bound.worldId)return Object.freeze({available:false,reason:'Aucune autre version de ce monde.'});
 const fingerprint=playWorldFingerprint(candidate);
 if(fingerprint===bound.fingerprint)return Object.freeze({available:false,reason:'La partie utilise déjà la dernière version.'});
 const saved=readExplorationPlay(storage,bound.document,{sessionId});
 const next={...saved,worldFingerprint:fingerprint};
 const probe=new Map([[explorationPlayNavigationKey(sessionId),JSON.stringify(next)]]);
 try{
  readExplorationPlay({getItem:k=>probe.get(k)??null,setItem(){}},candidate,{sessionId});
 }catch(error){
  return Object.freeze({available:false,reason:'Ta position ne existe plus dans la nouvelle version ('+error.message+').'});
 }
 return Object.freeze({available:true,fromFingerprint:bound.fingerprint,toFingerprint:fingerprint,checkpoint:Object.freeze(next)});
}
// Move this game to the candidate revision: binding first (compare-and-swap),
// then the navigation checkpoint; on checkpoint failure the binding goes back.
export async function upgradeScopedPlayWorldV1({
 storage,universeId=null,sessionId,candidate,expectedFingerprint,archive=createPlayWorldRevisionArchiveV1()
}={}){
 const plan=await inspectScopedPlayWorldUpgradeV1({storage,universeId,sessionId,candidate,archive});
 if(!plan.available)throw Error(plan.reason);
 if(expectedFingerprint!==undefined&&expectedFingerprint!==plan.fromFingerprint)
  throw Error('La partie a changé entre-temps : mise à jour annulée');
 const scope={universeId,sessionId},before=await archive.read(scope);
 await archive.rebind(scope,candidate,{expectedFingerprint:plan.fromFingerprint});
 try{storage.setItem(explorationPlayNavigationKey(sessionId),JSON.stringify(plan.checkpoint));}
 catch(error){
  await archive.rebind(scope,before.document,{expectedFingerprint:plan.toFingerprint});
  throw error;
 }
 if(!readExplorationPlay(storage,candidate,{sessionId}))throw Error('Checkpoint mis à jour illisible');
 return Object.freeze({document:candidate,fromFingerprint:plan.fromFingerprint,toFingerprint:plan.toFingerprint});
}
