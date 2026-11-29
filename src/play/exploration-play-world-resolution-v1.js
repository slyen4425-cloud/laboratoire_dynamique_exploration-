// Exploration owns resolution of the immutable WorldDocument for scoped play.
// Does not activate, write, or consult the author draft on an existing binding.
import {explorationPlayNavigationKey,EXPLORATION_PLAY_NAV_SCHEMA,
 readExplorationPlay,playWorldFingerprint} from './exploration-play-session.js';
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
 storage,universeId=null,sessionId,worldId=null,mode='resume',
 archive=createPlayWorldRevisionArchiveV1(),loadCandidates
}={}){
 explorationPlayNavigationKey(sessionId);
 if(!storage?.getItem||!archive?.read||!archive?.bind||
    !['new','resume'].includes(mode))
  throw TypeError('Résolution de monde de partie invalide');
 const scope={universeId,sessionId},options={sessionId};
 const ref=readReference(storage,sessionId);
 if(mode==='resume'&&!ref)throw Error('Checkpoint de partie introuvable : conservation');
 if(ref&&worldId!==null&&ref.worldId!==worldId)
  throw Error('Monde de partie incompatible : conservation');
 const expectedId=ref?.worldId??worldId;
 const verify=record=>{
  if(!record?.document||(expectedId!==null&&record.worldId!==expectedId)||
     record.worldId!==record.document.id||
     record.fingerprint!==playWorldFingerprint(record.document))
   throw Error('Révision de partie incompatible : conservation');
  if(ref)readExplorationPlay(storage,record.document,options);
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
  readExplorationPlay(storage,candidate,options);
 }else{
  candidate=candidates[0];
  if(!candidate||expectedId!==candidate.id)
   throw Error('Monde de nouvelle partie introuvable : conservation');
 }
 const record=await archive.bind(scope,candidate,
  ref?{expectedFingerprint:ref.worldFingerprint}:{});
 return verify(record);
}
