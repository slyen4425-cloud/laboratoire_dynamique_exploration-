// Single composition root shared by native editors, native play and Capture.
// Release owner selected in code, never a URL or storage preference.
// Capture must adopt this immutable release contract before PWA promotion.
import {createWorldAuthoringAccessV1} from './world-document-authoring-access-v1.js';
import {openMigratedWorldDocumentOwnerV1} from './world-document-transactional-owner-v1.js';
import {ensureOfficialWorldShowcaseV1} from './official-world-showcase-v1.js';
export const WORLD_DOCUMENT_RELEASE_OWNER_V1='indexeddb';
export async function openWorldDocumentReleaseAccessV1({
 storage=globalThis.localStorage,sessionStorage=globalThis.sessionStorage,
 universeId=null,makeId=()=>globalThis.crypto.randomUUID(),owner=null,store=null,officialShowcase=false
}={}){
 if(Boolean(owner)!==Boolean(store))throw Error('Composition WorldDocument incomplète');
 if(!owner&&WORLD_DOCUMENT_RELEASE_OWNER_V1==='indexeddb'){
  ({owner,store}=await openMigratedWorldDocumentOwnerV1({legacyStorage:storage,makeId}));
 }
 const access=createWorldAuthoringAccessV1({storage,sessionStorage,universeId,makeId,owner,store});
 if(!officialShowcase||universeId!==null)return access;
 try{
  return Object.freeze({...access,officialShowcase:await ensureOfficialWorldShowcaseV1(access)});
 }catch(error){
  // The local library remains available when the official release is offline.
  return Object.freeze({...access,officialShowcase:null,officialShowcaseError:String(error?.message??error)});
 }
}
