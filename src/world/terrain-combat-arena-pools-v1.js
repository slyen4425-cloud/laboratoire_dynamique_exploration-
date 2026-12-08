import {normalizeCombatArenaIdV1} from './world-combat-arena-v1.js';

const key = value => typeof value === 'string' && value.trim().length <= 256
  ? value.trim() || null : null;

// WorldDocument owns associations only, not the image bytes or Combat catalog.
// Use real material IDs for exact textures and terrain-family IDs as fallback.
export function normalizeTerrainCombatArenaPoolsV1(raw) {
  if (!Array.isArray(raw)) return Object.freeze([]);
  const pools = new Map();
  for (const entry of raw) {
    const kind = entry?.kind;
    const targetId = key(entry?.targetId);
    if (!['material', 'family'].includes(kind) || !targetId || !Array.isArray(entry.arenaIds)) continue;
    const mapKey = kind + ':' + targetId;
    const ids = pools.get(mapKey)?.arenaIds ?? new Set();
    for (const value of entry.arenaIds) {
      const id = normalizeCombatArenaIdV1(value);
      if (id) ids.add(id);
    }
    if (ids.size) pools.set(mapKey, {kind, targetId, arenaIds: ids});
  }
  return Object.freeze([...pools.values()].map(pool => Object.freeze({
    kind: pool.kind, targetId: pool.targetId,
    arenaIds: Object.freeze([...pool.arenaIds])
  })));
}

// A roll is made once when an encounter is created, never on a render/reload.
// Catalog validation is injected by the consumer; no shadow catalog here.
export function selectTerrainCombatArenaV1(pools, {materialId, terrainFamilyId,
  isAvailable = () => true, random = Math.random} = {}) {
  const normalized = normalizeTerrainCombatArenaPoolsV1(pools);
  for (const [kind, target] of [['material', materialId], ['family', terrainFamilyId]]) {
    const candidates = normalized.find(pool => pool.kind === kind && pool.targetId === key(target))
      ?.arenaIds.filter(isAvailable) ?? [];
    if (!candidates.length) continue;
    if (candidates.length === 1) return candidates[0];
    const raw = Number(random());
    const roll = Number.isFinite(raw) ? Math.min(1 - Number.EPSILON, Math.max(0, raw)) : 0;
    return candidates[Math.floor(roll * candidates.length)];
  }
  return null;
}

// Biome semantics belong to Exploration; asset availability and identity belong
// exclusively to Combat. No copied list of media, filenames or paths here.
// An unclassified terrain deliberately inherits the existing world fallback.
export function defaultTerrainCombatArenaIdsV1({materialId,terrainFamilyId,availableIds}={}){
  if(!(availableIds instanceof Set))return [];
  const exact=materialId==='water.lava'?'lava':materialId==='ground.sea'?'sea':null;
  const prefix=exact??({plain:'plain',forest:'forest',sea:'sea',mountain:'mountain',volcano:'lava',snow:'snow',sand:'desert',cave:'cave',city:'city'})[terrainFamilyId];
  if(typeof prefix!=='string')return [];
  return [...availableIds].filter(id=>id===prefix||
    (typeof id==='string'&&id.startsWith(prefix+'-')&&/^\d{2}$/.test(id.slice(prefix.length+1))));
}
