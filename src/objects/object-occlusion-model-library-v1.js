// Model defaults in the EXISTING library metadata store; runtime uses only
// the mask snapshot in each placed object, never this local library.
import {normalizeObjectOcclusionMaskV1,normalizeObjectOcclusionMasksV1} from '../world/world-object-occlusion-mask-v1.js';
export const OCCLUSION_MODEL_KIND='gensrpg-object-occlusion-models-v1';
export const OCCLUSION_MODEL_MAX_BYTES=8*1024*1024;
const key=(def,asset)=>JSON.stringify([def,asset]);
const validId=v=>typeof v==='string'&&v.length<=240&&/^(?:user\.)?objectdef\.[a-zA-Z0-9._-]+$/.test(v);
export function normalizeOcclusionModelLibrary(raw={version:1,entries:[]},catalog=null){
 if(!raw||raw.version!==1||!Array.isArray(raw.entries)||raw.entries.length>2048)throw Error('Bibliothèque d’occlusion invalide.');
 const seen=new Set(),counts=new Map(),entries=[];
 let cells=0;
 for(const entry of raw.entries){
  const definitionId=entry?.definitionId,mask=normalizeObjectOcclusionMaskV1(entry?.mask);
  if(!validId(definitionId))throw Error('Référence de modèle invalide.');
  const id=key(definitionId,mask.assetId);
  if(seen.has(id))throw Error('Masque de modèle dupliqué.');
  seen.add(id);counts.set(definitionId,(counts.get(definitionId)??0)+1);
  if(counts.get(definitionId)>16)throw Error('Trop de variantes d’occlusion.');
  cells+=mask.rows.reduce((sum,row)=>sum+row.length,0);
  if(cells>1000000)throw Error('Bibliothèque d’occlusion trop volumineuse.');
  if(catalog){
   const def=catalog.get(definitionId);
   if(!def||def.kind==='ramp'||![def.visual?.assetId,...(def.visual?.variants??[]).map(v=>v.assetId)].includes(mask.assetId))
    throw Error('Modèle ou variante incompatible : '+definitionId);
  }
  entries.push(Object.freeze({definitionId,mask}));
 }
 entries.sort((a,b)=>a.definitionId.localeCompare(b.definitionId)||a.mask.assetId.localeCompare(b.mask.assetId));
 return Object.freeze({version:1,entries:Object.freeze(entries)});
}
export function occlusionModelsForDefinition(library,definitionId){
 return normalizeObjectOcclusionMasksV1((library?.entries??[]).filter(e=>e.definitionId===definitionId).map(e=>e.mask));
}
export function mergeOcclusionModelLibraries(local,incoming,catalog,{replace=false}={}){
 const before=normalizeOcclusionModelLibrary(local),next=normalizeOcclusionModelLibrary(incoming,catalog);
 const merged=new Map(before.entries.map(e=>[key(e.definitionId,e.mask.assetId),e]));
 for(const e of next.entries){
  const id=key(e.definitionId,e.mask.assetId),existing=merged.get(id);
  if(existing&&!replace&&JSON.stringify(existing.mask)!==JSON.stringify(e.mask))throw Error('Un masque différent existe déjà pour ce modèle. Coche le remplacement explicite.');
  merged.set(id,e);
 }
 return normalizeOcclusionModelLibrary({version:1,entries:[...merged.values()]});
}
export function setOcclusionModel(library,definitionId,mask,catalog){
 return mergeOcclusionModelLibraries(library,{version:1,entries:[{definitionId,mask}]},catalog,{replace:true});
}
export function exportOcclusionModelLibrary(library){
 return {kind:OCCLUSION_MODEL_KIND,...normalizeOcclusionModelLibrary(library)};
}
export function importOcclusionModelLibrary(raw,catalog){
 if(typeof raw==='string'){if(raw.length>OCCLUSION_MODEL_MAX_BYTES)throw Error('Fichier trop volumineux.');raw=JSON.parse(raw);}
 if(raw?.kind!==OCCLUSION_MODEL_KIND)throw Error('Ce fichier ne contient pas une bibliothèque d’occlusion.');
 return normalizeOcclusionModelLibrary(raw,catalog);
}
