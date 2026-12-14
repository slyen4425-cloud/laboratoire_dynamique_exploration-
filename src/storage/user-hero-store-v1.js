// One isolated IndexedDB authority for authored hero definitions and image
// Blobs. WorldBuilder stores only refs; GenSRPG Core never writes these bytes.
import {validateUserHeroDefinitionV1} from '../actors/user-hero-definition-v1.js';
import {prepareLegacyOfficialHeroRefreshV1} from '../actors/official-hero-presets-v1.js';

export const USER_HERO_DB_NAME='gensrpg-exploration-user-heroes-v1';
export const USER_HERO_STORE_NAME='heroes';
export const USER_HERO_DB_VERSION=1;

export function createUserHeroStoreV1({
 indexedDBFactory=typeof indexedDB==='undefined'?null:indexedDB,
 prepareOfficialRefresh=typeof document==='undefined'?null:prepareLegacyOfficialHeroRefreshV1
}={}){
 if(!indexedDBFactory?.open)throw new Error('IndexedDB required for persistent hero images');
 let dbPromise=null;
 function open(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   const request=indexedDBFactory.open(USER_HERO_DB_NAME,USER_HERO_DB_VERSION);
   request.onupgradeneeded=()=>{
    const db=request.result;
    if(!db.objectStoreNames.contains(USER_HERO_STORE_NAME))
     db.createObjectStore(USER_HERO_STORE_NAME,{keyPath:'id'});
   };
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error??new Error('Hero IndexedDB open failed'));
   request.onblocked=()=>reject(new Error('Hero IndexedDB blocked'));
  });
  return dbPromise;
 }
 async function transact(mode,createRequest){
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(USER_HERO_STORE_NAME,mode);
   let value;
   tx.oncomplete=()=>resolve(value);
   tx.onerror=()=>reject(tx.error??new Error('Hero media transaction failed'));
   tx.onabort=()=>reject(tx.error??new Error('Hero media transaction aborted'));
   try{
    const req=createRequest(tx.objectStore(USER_HERO_STORE_NAME));
    req.onsuccess=()=>{value=req.result};
    req.onerror=()=>reject(req.error??new Error('Hero media request failed'));
   }catch(e){tx.abort();reject(e)}
  });
 }
 // The storage revision is internal to the existing store, not a second
 // hero identity or a field exposed in the public HeroDefinition contract.
 const revisions=new WeakMap(),refreshing=new Map();
 function decode(raw){
  if(!raw)return null;
  const {_storageRevision,...record}=raw;
  const validated=validateUserHeroDefinitionV1(record);
  revisions.set(validated,_storageRevision??0);
  return validated;
 }
 // Compare-and-swap inside one IndexedDB write transaction. A concurrent
 // save/deletion from the current editor must never be overwritten by a
 // delayed download or a second tab's automatic visual update.
 async function writeRecord(record,expected=null){
  validateUserHeroDefinitionV1(record);
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(USER_HERO_STORE_NAME,'readwrite');
   const objectStore=tx.objectStore(USER_HERO_STORE_NAME);
   let wrote=false;
   tx.oncomplete=()=>resolve(wrote);
   tx.onerror=()=>reject(tx.error??new Error('Hero write failed'));
   tx.onabort=()=>reject(tx.error??new Error('Hero write aborted'));
   const request=objectStore.get(record.id);
   request.onsuccess=()=>{
    const current=request.result;
    if(expected&&(!current||!revisions.has(expected)||
     (current._storageRevision??0)!==revisions.get(expected)))return;
    if(expected&&(current.name!==expected.name||current.createdAt!==expected.createdAt||
      JSON.stringify(current.mapVisual)!==JSON.stringify(expected.mapVisual)||
      current.assets.length!==expected.assets.length||
      current.assets.some((a,i)=>a.id!==expected.assets[i].id||a.blob.size!==expected.assets[i].blob.size)))return;
    objectStore.put({...record,_storageRevision:(current?._storageRevision??0)+1});
    wrote=true;
   };
  });
 }
 const refreshDeadline=()=>typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'?AbortSignal.timeout(8000):undefined;
 async function refresh(raw,signal){
  const record=decode(raw);
  if(!record||!prepareOfficialRefresh||signal?.aborted||globalThis.navigator?.onLine===false)return record;
  if(refreshing.has(record.id))return refreshing.get(record.id);
  const task=(async()=>{
   try{
    const candidate=await prepareOfficialRefresh(record,{signal});
    if(!candidate)return record;
    if(candidate.id!==record.id)throw new Error('Hero visual migration changed identity');
    await writeRecord(candidate,record);
    return decode(await transact('readonly',store=>store.get(record.id)));
   }catch(error){
    // No network requirement for playing existing saved heroes; no retries
    // or partial writes. A later normal read can try a verified update again.
    console.warn('Actualisation visuelle officielle différée :',error);
    return decode(await transact('readonly',store=>store.get(record.id)));
   }
  })();
  refreshing.set(record.id,task);
  try{return await task;}finally{refreshing.delete(record.id);}
 }
 return Object.freeze({
  async list(){
   const rows=await transact('readonly',store=>store.getAll());
   const result=[],signal=refreshDeadline();
   for(const raw of rows??[]){
    const record=await refresh(raw,signal);
    if(record)result.push(record);
   }
   return Object.freeze(result.sort((a,b)=>a.name.localeCompare(b.name,'fr')));
  },
  async get(id){
   if(typeof id!=='string')throw new TypeError('Hero definition id required');
   return refresh(await transact('readonly',store=>store.get(id)),refreshDeadline());
  },
  async put(record){
   await writeRecord(record);
   return record.id;
  },
  async replaceVisuals(expected,record){
   if(!expected||expected.id!==record.id)throw new Error('Hero identity mismatch');
   return writeRecord(record,expected);
  },
  async delete(id){
   if(typeof id!=='string')throw new TypeError('Hero definition id required');
   const row=await transact('readonly',store=>store.get(id));
   if(row)await transact('readwrite',store=>store.delete(id));
   return Boolean(row);
  }
 });
}
