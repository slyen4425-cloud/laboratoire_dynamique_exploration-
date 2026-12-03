// Authoring defaults only. Runtime consumes the snapshot in each placement.
import {normalizeObjectPassageProfileV1} from '../world/world-object-passage-profile-v1.js';
export const PASSAGE_MODEL_FILE_KIND='gensrpg-object-passage-models-v1';
export const PASSAGE_MODEL_MAX_BYTES=8*1024*1024;
const key=(definitionId,assetId)=>JSON.stringify([definitionId,assetId]);
const safeId=v=>typeof v==='string'&&v.length<=240&&/^(?:user\.)?objectdef\.[a-zA-Z0-9._-]+$/.test(v);
export function normalizePassageModelLibrary(raw={version:1,entries:[]},catalog=null){
 if(!raw||raw.version!==1||!Array.isArray(raw.entries)||raw.entries.length>2048)throw Error('Bibliothèque de passages invalide.');
 const seen=new Set(),counts=new Map(),entries=[];
 for(const entry of raw.entries){
  const definitionId=entry?.definitionId,profile=normalizeObjectPassageProfileV1(entry?.profile);
  if(!safeId(definitionId)||!profile)throw Error('Calibrage de modèle invalide.');
  const id=key(definitionId,profile.assetId);
  if(seen.has(id))throw Error('Calibrage de modèle dupliqué : '+definitionId);
  seen.add(id);counts.set(definitionId,(counts.get(definitionId)??0)+1);
  if(counts.get(definitionId)>16)throw Error('Trop de variantes de passage : '+definitionId);
  if(catalog){
   const def=catalog.get(definitionId);
   if(!def||!['bridge','stairs'].includes(def.kind))throw Error('Modèle de passage indisponible : '+definitionId);
   const assetIds=[def.visual?.assetId,...(def.visual?.variants??[]).map(v=>v.assetId)];
   if(!assetIds.includes(profile.assetId))throw Error('Variante incompatible : '+profile.assetId);
   if(def.kind!=='bridge'&&profile.sections?.some(s=>s.support))throw Error('Tablier physique réservé aux ponts.');
  }
  entries.push(Object.freeze({definitionId,profile}));
 }
 entries.sort((a,b)=>a.definitionId.localeCompare(b.definitionId)||a.profile.assetId.localeCompare(b.profile.assetId));
 return Object.freeze({version:1,entries:Object.freeze(entries)});
}
export function passageModelsForDefinition(library,definitionId){
 return Object.freeze((library?.entries??[]).filter(e=>e.definitionId===definitionId).map(e=>e.profile));
}
export function setPassageModel(library,definitionId,profile,catalog){
 const old=normalizePassageModelLibrary(library),p=normalizeObjectPassageProfileV1(profile);
 if(!p)throw Error('Calibrage invalide.');
 const incoming=normalizePassageModelLibrary({version:1,entries:[{definitionId,profile:p}]},catalog);
 return mergePassageModelLibraries(old,incoming,catalog,{replace:true});
}
export function mergePassageModelLibraries(local,incoming,catalog,{replace=false}={}){
 const before=normalizePassageModelLibrary(local),next=normalizePassageModelLibrary(incoming,catalog);
 const merged=new Map(before.entries.map(e=>[key(e.definitionId,e.profile.assetId),e]));
 for(const e of next.entries){
  const id=key(e.definitionId,e.profile.assetId),existing=merged.get(id);
  if(existing&&JSON.stringify(existing.profile)!==JSON.stringify(e.profile)&&!replace)throw Error('Un réglage différent existe déjà pour '+e.definitionId+' / '+e.profile.assetId+'. Active le remplacement explicite si souhaité.');
  merged.set(id,e);
 }
 return normalizePassageModelLibrary({version:1,entries:[...merged.values()]});
}
export function exportPassageModelLibrary(library){
 return {kind:PASSAGE_MODEL_FILE_KIND,...normalizePassageModelLibrary(library)};
}
export function importPassageModelLibrary(raw,catalog){
 if(typeof raw==='string'){if(raw.length>PASSAGE_MODEL_MAX_BYTES)throw Error('Fichier de calibrages trop volumineux.');raw=JSON.parse(raw);}
 if(raw?.kind!==PASSAGE_MODEL_FILE_KIND)throw Error('Format de calibrages inconnu.');
 return normalizePassageModelLibrary(raw,catalog);
}
export function applyPassageModelsToPlacement(placement,library,{replace=false}={}){
 const defaults=passageModelsForDefinition(library,placement.objectDefinitionId);
 if(!defaults.length)return placement;
 const previous=placement.overrides?.passageProfiles??[],merged=new Map(previous.map(p=>[p.assetId,p]));
 for(const p of defaults)if(replace||!merged.has(p.assetId))merged.set(p.assetId,p);
 if(merged.size>16)throw Error('Trop de variantes de passage pour '+placement.objectDefinitionId);
 const next=[...merged.values()];
 if(JSON.stringify(previous)===JSON.stringify(next))return placement;
 return {...placement,overrides:{...placement.overrides,passageProfiles:next}};
}
