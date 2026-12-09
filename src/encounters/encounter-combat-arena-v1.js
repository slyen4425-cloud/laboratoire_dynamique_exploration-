import {resolveTerrainFamilyAtPoint} from './terrain-family-resolver.js';
import {terrainEncounterMaterialAt} from './area-encounter-local-rules.js';
import {worldCombatArenaIdsV1,normalizeCombatArenaIdsV1,resolveWorldCombatArenaHostV1} from '../world/world-combat-arena-v1.js';
import {selectTerrainCombatArenaV1,defaultTerrainCombatArenaIdsV1} from '../world/terrain-combat-arena-pools-v1.js';

// Only Combat's real catalog can declare an arena available. Without it,
// retain the original handoff byte-for-byte.
export function resolveEncounterCombatArenaIdsV1(world,area,host,{
  x,y,availableIds,random=Math.random
}={}){
  const mode=area?.encounters?.combatArenaMode;
  // Explicit local selection is exclusive. Old documents retain their chain.
  if(mode==='fixed')return normalizeCombatArenaIdsV1([area.encounters.combatArenaId]);
  if(mode==='material'||mode==='family'){
    if(!(availableIds instanceof Set)||!area.surface||!Number.isFinite(x)||!Number.isFinite(y))return [];
    const family=resolveTerrainFamilyAtPoint(area.surface,x,y);
    const materialId=terrainEncounterMaterialAt(area.surface,family);
    const selected=selectTerrainCombatArenaV1((world?.terrainCombatArenaPools??[]).filter(p=>p.kind===mode),{
      materialId,terrainFamilyId:family.terrainFamilyId,isAvailable:id=>availableIds.has(id),random
    });
    return selected?[selected]:[];
  }
  const legacy=worldCombatArenaIdsV1(world,area,host);
  if(!(availableIds instanceof Set) || !availableIds.size || !area)return legacy;
  const explicit=worldCombatArenaIdsV1({...world,defaultCombatArenaId:null},area,host);
  // A valid explicit interior/building/map wins; no roll even when pools exist.
  if(explicit.some(id=>availableIds.has(id)))return legacy;
  const {building}=resolveWorldCombatArenaHostV1(world,area,host);
  // Only an actual linked elemental building may supply the temple default.
  const element=area.kind==='interior'&&/^objectdef\.building\.arena\.element\.([a-z]+)\.01$/.exec(building?.objectDefinitionId??'');
  const temple=element?'champion-'+element[1]+'-01':null;
  if(temple&&availableIds.has(temple))return normalizeCombatArenaIdsV1([temple,world?.defaultCombatArenaId]);
  if(!area.surface||!Number.isFinite(x)||!Number.isFinite(y))return legacy;
  const family=resolveTerrainFamilyAtPoint(area.surface,x,y);
  const materialId=terrainEncounterMaterialAt(area.surface,family);
  const terrainFamilyId=family.terrainFamilyId;
  let selected=selectTerrainCombatArenaV1(world?.terrainCombatArenaPools,{
    materialId,terrainFamilyId,isAvailable:id=>availableIds.has(id),random
  });
  // An authored world default remains respected. Otherwise inherit the
  // official biome pool, only for exteriors and only from available IDs.
  if(!selected&&area.kind==='exterior'&&!availableIds.has(world?.defaultCombatArenaId)){
    const arenaIds=defaultTerrainCombatArenaIdsV1({materialId,terrainFamilyId,availableIds});
    selected=selectTerrainCombatArenaV1([{kind:'family',targetId:'automatic',arenaIds}],{
      terrainFamilyId:'automatic',isAvailable:id=>availableIds.has(id),random
    });
  }
  if(!selected)return legacy;
  // All earlier explicit IDs are absent from this same canonical catalog.
  // Removing those stale candidates preserves the four-ID v1 handoff limit
  // without dropping the authored world default or changing Combat's contract.
  return normalizeCombatArenaIdsV1([selected,world?.defaultCombatArenaId]);
}
