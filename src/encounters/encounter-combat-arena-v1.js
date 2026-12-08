import {resolveTerrainFamilyAtPoint} from './terrain-family-resolver.js';
import {terrainEncounterMaterialAt} from './area-encounter-local-rules.js';
import {worldCombatArenaIdsV1,normalizeCombatArenaIdsV1} from '../world/world-combat-arena-v1.js';
import {selectTerrainCombatArenaV1} from '../world/terrain-combat-arena-pools-v1.js';

// Only Combat's real catalog can declare an arena available. Without it, or
// without authored pools, retain the original handoff byte-for-byte.
export function resolveEncounterCombatArenaIdsV1(world,area,host,{
  x,y,availableIds,random=Math.random
}={}){
  const legacy=worldCombatArenaIdsV1(world,area,host);
  if(!world?.terrainCombatArenaPools?.length || !(availableIds instanceof Set) ||
      !availableIds.size || !area?.surface || !Number.isFinite(x)||!Number.isFinite(y))return legacy;
  const explicit=worldCombatArenaIdsV1({...world,defaultCombatArenaId:null},area,host);
  // A valid explicit interior/building/map wins; no roll even when pools exist.
  if(explicit.some(id=>availableIds.has(id)))return legacy;
  const family=resolveTerrainFamilyAtPoint(area.surface,x,y);
  const selected=selectTerrainCombatArenaV1(world.terrainCombatArenaPools,{
    materialId:terrainEncounterMaterialAt(area.surface,family),
    terrainFamilyId:family.terrainFamilyId,
    isAvailable:id=>availableIds.has(id),random
  });
  if(!selected)return legacy;
  // All earlier explicit IDs are absent from this same canonical catalog.
  // Removing those stale candidates preserves the four-ID v1 handoff limit
  // without dropping the authored world default or changing Combat's contract.
  return normalizeCombatArenaIdsV1([selected,world.defaultCombatArenaId]);
}
