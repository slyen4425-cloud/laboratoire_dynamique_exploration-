import {serializeWorldBuilderDraft,importWorldBuilderDocument} from './world-builder-draft.js';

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
export async function exportWorldWithArenasV1(draft,{getBackup=loadBackup}={}){
 const json=serializeWorldBuilderDraft(draft),world=JSON.parse(json),ids=referencedPersonalArenasV1(world);
 if(!ids.length)return json; // Historical format unchanged.
 const backup=await getBackup(),arenaMedia=await backup.export(ids);
 return JSON.stringify({kind:WORLD_ARENA_EXPORT_KIND,version:1,world,arenaMedia});
}
export async function importWorldWithArenasV1(json,{getBackup=loadBackup}={}){
 const raw=JSON.parse(json);
 if(raw?.kind!==WORLD_ARENA_EXPORT_KIND)return importWorldBuilderDocument(json);
 if(raw.version!==1||!raw.world||!raw.arenaMedia)throw Error('Export monde/arènes invalide.');
 const world=importWorldBuilderDocument(JSON.stringify(raw.world));
 const ids=referencedPersonalArenasV1(world),backup=await getBackup();
 // Validate world and complete referenced media before applying the world.
 // Media are additive: a later world storage failure cannot erase old media.
 await backup.restore(raw.arenaMedia,{requiredIds:ids});
 return world;
}
