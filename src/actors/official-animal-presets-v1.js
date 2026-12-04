// Read-only catalog of animated decorative animals, using the existing NPC editor.
import {MAP_ACTOR_COMPASS_DIRECTIONS_V1,NPC_DIRECTIONAL_FRAME_COUNTS_V1} from './map-actor-visual-model.js';
const ROOT='assets/exploration/actors/animals/';
export const OFFICIAL_ANIMAL_CATALOG_URL_V1=ROOT+'catalog.json';
export function normalizeOfficialAnimalCatalogV1(raw){
 if(raw?.schema!=='exploration-official-animal-catalog-v1'||raw.version!==1||
    !Array.isArray(raw.animals)||!raw.animals.length)throw new TypeError('Catalogue Animaux officiel invalide');
 const seen=new Set();
 const animals=raw.animals.map(animal=>{
  if(!animal||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(animal.slug??'')||seen.has(animal.slug)||
     typeof animal.name!=='string'||!animal.name.trim()||typeof animal.category!=='string'||!animal.category.trim()||
     !Number.isFinite(animal.fps)||animal.fps<1||animal.fps>30||
     !Number.isFinite(animal.targetHeight)||animal.targetHeight<24||animal.targetHeight>240||
     JSON.stringify(animal.frameSize)!=='[512,512]'||Object.keys(animal.directions??{}).length!==8)
   throw new TypeError('Modèle animal officiel invalide');
  seen.add(animal.slug);
  const directions=Object.fromEntries(MAP_ACTOR_COMPASS_DIRECTIONS_V1.map(d=>{
   const frames=animal.directions[d];
   if(!Array.isArray(frames)||!NPC_DIRECTIONAL_FRAME_COUNTS_V1.includes(frames.length)||
      frames.some((path,i)=>path!==ROOT+animal.slug+'/'+d+'/'+String(i+1).padStart(2,'0')+'.png'))
    throw new TypeError('Séquence Animaux invalide : '+d);
   return [d,Object.freeze([...frames])];
  }));
  return Object.freeze({...animal,directions:Object.freeze(directions)});
 });
 return Object.freeze({...raw,animals:Object.freeze(animals)});
}
export async function loadOfficialAnimalCatalogV1({fetchImpl=fetch,baseUrl=document.baseURI}={}){
 const response=await fetchImpl(new URL(OFFICIAL_ANIMAL_CATALOG_URL_V1,baseUrl).href,{cache:'no-store'});
 if(!response?.ok)throw new Error('Catalogue Animaux indisponible');
 return normalizeOfficialAnimalCatalogV1(await response.json());
}
export async function loadOfficialAnimalFramesV1(animal,{fetchImpl=fetch,resolveUrl}={}){
 const entry=normalizeOfficialAnimalCatalogV1({schema:'exploration-official-animal-catalog-v1',version:1,animals:[animal]}).animals[0];
 if(typeof resolveUrl!=='function')throw new Error('Résolveur officiel requis');
 const queue=MAP_ACTOR_COMPASS_DIRECTIONS_V1.flatMap(d=>entry.directions[d].map((path,i)=>({d,i,path})));
 const frames=Object.fromEntries(MAP_ACTOR_COMPASS_DIRECTIONS_V1.map(d=>[d,[]]));
 let cursor=0;
 async function worker(){
  for(;;){
   const item=queue[cursor++];if(!item)return;
   const response=await fetchImpl(resolveUrl(item.path),{cache:'no-cache'});
   if(!response?.ok)throw new Error('Sprite animal officiel manquant : '+item.path);
   const blob=await response.blob();
   if(blob.size<24||blob.size>8*1024*1024)throw new Error('Sprite animal invalide');
   const head=new Uint8Array(await blob.slice(0,24).arrayBuffer());
   const magic=[137,80,78,71,13,10,26,10];
   if(!magic.every((b,i)=>head[i]===b))throw new Error('PNG animal invalide');
   const v=new DataView(head.buffer);
   if(v.getUint32(16)!==512||v.getUint32(20)!==512)throw new Error('Dimensions sprite animal invalides');
   frames[item.d][item.i]=new File([blob],item.path.split('/').pop(),{type:'image/png'});
  }
 }
 await Promise.all(Array.from({length:4},()=>worker()));
 return Object.freeze(frames);
}
