// Immutable play revisions: native WorldDocument serialization, no gameplay state.
// Separate physical database avoids the author's getAll transactions and schema
// upgrade races with the currently deployed authoring owner. No localStorage fallback.
import {serializeWorldBuilderDraft,importWorldBuilderDocument} from '../builder/world-builder-draft.js';
import {playWorldFingerprint,explorationPlayNavigationKey} from '../play/exploration-play-session.js';

export const PLAY_WORLD_REVISION_DB_V1='gensrpg-exploration-play-world-revisions-v1';
const REVISIONS='revisions',BINDINGS='bindings';
const validDigest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
function scopeKey({universeId=null,sessionId}={}){
 explorationPlayNavigationKey(sessionId);
 if(universeId!==null&&(typeof universeId!=='string'||!/^unv_[a-z0-9-]{8,80}$/.test(universeId)))
  throw TypeError('Identifiant univers invalide');
 return JSON.stringify([universeId,sessionId]);
}
async function sha256(raw,subtle){
 if(!subtle?.digest)throw Error('Contexte sécurisé requis pour la révision de partie');
 return Array.from(new Uint8Array(await subtle.digest('SHA-256',new TextEncoder().encode(raw))),
  b=>b.toString(16).padStart(2,'0')).join('');
}
export async function preparePlayWorldRevisionV1(world,{subtle=globalThis.crypto?.subtle}={}){
 const serialized=serializeWorldBuilderDraft(world);
 const canonical=importWorldBuilderDocument(serialized);
 if(serializeWorldBuilderDraft(canonical)!==serialized)
  throw Error('WorldDocument non canonique');
 return Object.freeze({digest:await sha256(serialized,subtle),worldId:canonical.id,
  fingerprint:playWorldFingerprint(canonical),serialized});
}
function verifyBinding(row,key){
 if(!row||row.key!==key||!validDigest(row.digest)||typeof row.worldId!=='string'||!row.worldId||
    typeof row.fingerprint!=='string'||!row.fingerprint)
  throw Error('Liaison de partie illisible : conservation');
 return row;
}
function verifyRecord(row,binding){
 if(!row||row.digest!==binding.digest||row.worldId!==binding.worldId||
    row.fingerprint!==binding.fingerprint||typeof row.serialized!=='string')
  throw Error('Révision de partie absente ou illisible : conservation');
 return row;
}
export function createPlayWorldRevisionArchiveV1({indexedDBFactory=globalThis.indexedDB,subtle=globalThis.crypto?.subtle}={}){
 let opening;
 function open(){
  if(!indexedDBFactory?.open)return Promise.reject(Error('IndexedDB des révisions de partie indisponible'));
  if(opening)return opening;
  opening=new Promise((resolve,reject)=>{
   const request=indexedDBFactory.open(PLAY_WORLD_REVISION_DB_V1,1);
   let blocked=false;
   request.onupgradeneeded=()=>{
    const db=request.result;
    if(!db.objectStoreNames.contains(REVISIONS))db.createObjectStore(REVISIONS,{keyPath:'digest'});
    if(!db.objectStoreNames.contains(BINDINGS))db.createObjectStore(BINDINGS,{keyPath:'key'});
   };
   request.onblocked=()=>{blocked=true;reject(Error('IndexedDB des révisions bloqué'));};
   request.onerror=()=>reject(request.error??Error('Ouverture des révisions impossible'));
   request.onsuccess=()=>{
    const db=request.result;if(blocked){db.close();return;}
    db.onversionchange=()=>{db.close();opening=null;};resolve(db);
   };
  });
  opening.catch(()=>{opening=null;});
  return opening;
 }
 async function transaction(mode,run){
  const db=await open();
  return new Promise((resolve,reject)=>{
   let tx,value,failure;
   try{tx=db.transaction([REVISIONS,BINDINGS],mode);}catch(e){reject(e);return;}
   const fail=e=>{failure=e;try{tx.abort();}catch{reject(e);}};
   tx.oncomplete=()=>failure?reject(failure):resolve(value);
   tx.onabort=()=>reject(failure??tx.error??Error('Transaction de révision annulée'));
   tx.onerror=()=>{}; // Default IndexedDB abort; acknowledge only on complete.
   const guard=fn=>event=>{try{fn(event);}catch(e){fail(e);}};
   try{run(tx.objectStore(REVISIONS),tx.objectStore(BINDINGS),v=>{value=v;},guard);}
   catch(e){fail(e);}
  });
 }
 async function read(scope){
  const key=scopeKey(scope);
  const record=await transaction('readonly',(revisions,bindings,done,guard)=>{
   const req=bindings.get(key);
   req.onsuccess=guard(()=>{
    if(req.result===undefined){done(null);return;}
    const binding=verifyBinding(req.result,key);
    const get=revisions.get(binding.digest);
    get.onsuccess=guard(()=>done(verifyRecord(get.result,binding)));
   });
  });
  if(record===null)return null;
  const document=importWorldBuilderDocument(record.serialized);
  const check=await preparePlayWorldRevisionV1(document,{subtle});
  if(check.digest!==record.digest||check.fingerprint!==record.fingerprint||
     check.worldId!==record.worldId||check.serialized!==record.serialized)
   throw Error('Intégrité de la révision de partie invalide : conservation');
  return Object.freeze({digest:check.digest,worldId:check.worldId,fingerprint:check.fingerprint,document});
 }
 async function bind(scope,world,{expectedFingerprint}={}){
  const key=scopeKey(scope);
  const revision=await preparePlayWorldRevisionV1(world,{subtle});
  if(expectedFingerprint!==undefined&&expectedFingerprint!==revision.fingerprint)
   throw Error('Révision incompatible avec le checkpoint existant : conservation');
  const binding={key,digest:revision.digest,worldId:revision.worldId,fingerprint:revision.fingerprint};
  await transaction('readwrite',(revisions,bindings,done,guard)=>{
   const existing=bindings.get(key);
   existing.onsuccess=guard(()=>{
    if(existing.result!==undefined){
     const old=verifyBinding(existing.result,key);
     if(old.digest!==binding.digest||old.worldId!==binding.worldId||old.fingerprint!==binding.fingerprint)
      throw Error('Cette partie possède déjà une autre révision : conservation');
    }
    const get=revisions.get(revision.digest);
    get.onsuccess=guard(()=>{
     const finish=()=>{
      if(existing.result!==undefined){done(true);return;}
      const add=bindings.add(binding);add.onsuccess=guard(()=>done(true));
     };
     if(get.result!==undefined){
      const old=verifyRecord(get.result,binding);
      if(old.serialized!==revision.serialized)throw Error('Collision ou révision corrompue : conservation');
      finish();return;
     }
     if(existing.result!==undefined)throw Error('Révision liée manquante : conservation');
     const add=revisions.add({...revision});add.onsuccess=guard(finish);
    });
   });
  });
  const saved=await read(scope);
  if(!saved||saved.digest!==revision.digest)throw Error('Relecture de la révision incohérente');
  return saved;
 }
 // Explicit, author-confirmed move of ONE game to a newer revision of the same
 // world. Compare-and-swap on the current binding; old revisions are kept.
 async function rebind(scope,world,{expectedFingerprint}={}){
  const key=scopeKey(scope);
  if(typeof expectedFingerprint!=='string'||!expectedFingerprint)throw TypeError('Révision actuelle requise');
  const revision=await preparePlayWorldRevisionV1(world,{subtle});
  const binding={key,digest:revision.digest,worldId:revision.worldId,fingerprint:revision.fingerprint};
  await transaction('readwrite',(revisions,bindings,done,guard)=>{
   const existing=bindings.get(key);
   existing.onsuccess=guard(()=>{
    const old=verifyBinding(existing.result,key);
    if(old.fingerprint!==expectedFingerprint)throw Error('La partie a changé entre-temps : mise à jour annulée');
    if(old.worldId!==binding.worldId)throw Error('Monde différent : mise à jour refusée');
    const get=revisions.get(revision.digest);
    get.onsuccess=guard(()=>{
     const put=()=>{const write=bindings.put(binding);write.onsuccess=guard(()=>done(true));};
     if(get.result!==undefined){
      if(verifyRecord(get.result,binding).serialized!==revision.serialized)throw Error('Collision ou révision corrompue : conservation');
      put();return;
     }
     const add=revisions.add({...revision});add.onsuccess=guard(put);
    });
   });
  });
  const saved=await read(scope);
  if(!saved||saved.digest!==revision.digest)throw Error('Relecture de la révision incohérente');
  return saved;
 }
 return Object.freeze({bind,read,rebind});
}
