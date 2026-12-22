import {serializeWorldBuilderDraft,importWorldBuilderDocument} from './world-builder-draft.js';

import {createUserNpcStoreV1} from '../storage/user-npc-store-v1.js';
import {exportUserNpcBundleV1,decodeWorldNpcBundleV1} from '../actors/user-npc-definition-v1.js';

export const WORLD_DEPENDENCIES_EXPORT_KIND='gensrpg.world-with-dependencies.v1';
export function referencedWorldNpcsV1(world){
 return [...new Set((world.areas??[]).flatMap(area=>(area.actors??[])
  .map(actor=>actor.actorDefinitionId)
  .filter(id=>typeof id==='string'&&id.startsWith('npc.user.'))))].sort();
}
const loadNpcStore=()=>createUserNpcStoreV1();
async function npcPayload(record){
 const payload=JSON.parse(await exportUserNpcBundleV1(record));
 // Local archival status and modification dates do not change the NPC's gameplay identity.
 const {createdAt,updatedAt,archived,...definition}=payload.definition;
 const canonical=value=>Array.isArray(value)?value.map(canonical):
  value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort()
   .map(key=>[key,canonical(value[key])])):value;
 return JSON.stringify(canonical(definition));
}
async function prepareNpcRestore(raw,ids,store){
 if(!Array.isArray(raw)||raw.length!==ids.length)throw Error('Archive PNJ du monde incomplète.');
 const expected=new Set(ids),missing=[];
 for(const item of raw){
  const record=decodeWorldNpcBundleV1(item);
  if(!expected.delete(record.id))throw Error('PNJ étranger ou dupliqué : '+record.id);
  const local=await store.get(record.id);
  if(!local)missing.push(record);
  else if(await npcPayload(local)!==await npcPayload(record))
   throw Error('Conflit de fiche PNJ « '+record.name+' » : la version locale est différente. Aucun écrasement automatique.');
 }
 if(expected.size)throw Error('PNJ manquant dans le monde.');
 return missing;
}

// Images the player imported themselves (buildings, decor, textures) live only
// in their own library: the shared world has to carry the ones it uses.
const PERSONAL_GRAPHIC=/"(user\.(?:objectdef|material|texture)\.[a-z]+\.[A-Za-z0-9-]+)"/g;
export function referencedPersonalGraphicsV1(world){
 return [...new Set([...JSON.stringify(world).matchAll(PERSONAL_GRAPHIC)].map(match=>match[1]))].sort();
}
const graphicKeys=record=>[record.id,record.assetId,record.definitionId];
async function loadGraphics(){
 const {createGraphicLibraryBackup}=await import('../assets/graphic-library-backup-v1.js');
 return createGraphicLibraryBackup();
}
async function exportGraphics(wanted,getGraphics){
 const media=await (await getGraphics()).export({filter:record=>graphicKeys(record).some(key=>wanted.includes(key))});
 const found=new Set(media.assets.flatMap(asset=>graphicKeys(asset.meta)));
 const missing=wanted.filter(id=>!found.has(id));
 if(missing.length)throw Error('Image importée manquante sur cet appareil : '+missing.join(', ')+'. Export incomplet refusé.');
 return media;
}

const isPersonal=id=>typeof id==='string'&&/^user-arena:[a-f0-9]{64}$/.test(id);
export const WORLD_ARENA_EXPORT_KIND='gensrpg.world-with-arenas.v1';
export function referencedPersonalArenasV1(world){
 const ids=[world.defaultCombatArenaId];
 for(const pool of world.terrainCombatArenaPools??[])ids.push(...pool.arenaIds);
 for(const area of world.areas??[]){
  ids.push(area.encounters?.combatArenaId);
  for(const object of area.objects??[])ids.push(object.overrides?.combatArenaId);
 }
 return [...new Set(ids.filter(isPersonal))].sort();
}
async function loadBackup(){
 const {createPersonalArenaBackupV1}=await import('../../combat-preview/src/assets/personal-arena-backup-v1.js');
 return createPersonalArenaBackupV1();
}
export async function exportWorldWithArenasV1(draft,{getBackup=loadBackup,getNpcStore=loadNpcStore,getGraphics=loadGraphics}={}){
 const json=serializeWorldBuilderDraft(draft),world=JSON.parse(json);
 const ids=referencedPersonalArenasV1(world),npcIds=referencedWorldNpcsV1(world);
 const graphicIds=referencedPersonalGraphicsV1(world);
 if(!ids.length&&!npcIds.length&&!graphicIds.length)return json; // Historical format unchanged.
 let npcMedia;
 if(npcIds.length){
  const store=await getNpcStore();
  npcMedia=[];
  for(const id of npcIds){
   const record=await store.get(id);
   if(!record||record.id!==id)throw Error('Fiche PNJ manquante : '+id+'. Export incomplet refusé.');
   npcMedia.push(JSON.parse(await exportUserNpcBundleV1(record)));
  }
 }
 const arenaMedia=ids.length?await (await getBackup()).export(ids):null;
 if(!npcIds.length&&!graphicIds.length)return JSON.stringify({kind:WORLD_ARENA_EXPORT_KIND,version:1,world,arenaMedia});
 const graphicMedia=graphicIds.length?await exportGraphics(graphicIds,getGraphics):undefined;
 return JSON.stringify({kind:WORLD_DEPENDENCIES_EXPORT_KIND,version:1,world,npcMedia:npcMedia??[],arenaMedia,
  ...(graphicMedia?{graphicMedia}:{})});
}
export async function importWorldWithArenasV1(json,{getBackup=loadBackup,getNpcStore=loadNpcStore,getGraphics=loadGraphics}={}){
 const raw=JSON.parse(json);
 if(raw?.kind!==WORLD_ARENA_EXPORT_KIND&&raw?.kind!==WORLD_DEPENDENCIES_EXPORT_KIND)
  return importWorldBuilderDocument(json);
 if(raw.version!==1||!raw.world)throw Error('Export monde/dépendances invalide.');
 const world=importWorldBuilderDocument(JSON.stringify(raw.world));
 const ids=referencedPersonalArenasV1(world),npcIds=referencedWorldNpcsV1(world);
 let store,missing=[];
 if(raw.kind===WORLD_DEPENDENCIES_EXPORT_KIND){
  if(!Array.isArray(raw.npcMedia)||raw.npcMedia.length!==npcIds.length)
   throw Error('Archive PNJ du monde incomplète.');
  if(npcIds.length){
   store=await getNpcStore();
   missing=await prepareNpcRestore(raw.npcMedia,npcIds,store);
  }
  if(Boolean(raw.arenaMedia)!==Boolean(ids.length))throw Error('Archive arènes du monde incomplète.');
 }else if(!raw.arenaMedia)throw Error('Export monde/arènes invalide.');
 // Validate and restore dependencies before activating the imported world.
 // Both libraries are additive: no existing media or definitions are overwritten.
 if(raw.graphicMedia)await (await getGraphics()).restore(raw.graphicMedia);
 if(raw.arenaMedia)await (await getBackup()).restore(raw.arenaMedia,{requiredIds:ids});
 if(missing.length)await store.addMissing(missing);
 return world;
}
