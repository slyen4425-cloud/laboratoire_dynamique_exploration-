import {resolvePlacedNpcDefinitionsV1} from '../actors/user-npc-definition-v1.js';

// Authored on a building placement. Runtime title and deadlines belong to Capture.
export function normalizeChampionArena(raw) {
  if (raw == null) return null;
  const {interiorId, guardianId, protectionMinutes} = raw;
  if (![interiorId, guardianId].every(id => typeof id === 'string' && id.trim() && id === id.trim())) {
    throw new TypeError('Choisis le gardien dans un intérieur lié au bâtiment.');
  }
  if (!Number.isSafeInteger(protectionMinutes) || protectionMinutes < 0 ||
      !Number.isSafeInteger(protectionMinutes * 60000)) {
    throw new RangeError('Indique un délai entier en minutes, positif ou nul.');
  }
  const rewardIntervalMinutes = raw.rewardIntervalMinutes ?? 0;
  if (!Number.isSafeInteger(rewardIntervalMinutes) || rewardIntervalMinutes < 0 ||
      !Number.isSafeInteger(rewardIntervalMinutes * 60000)) {
    throw new RangeError('Indique un intervalle de récompense entier en minutes, positif ou nul.');
  }
  return Object.freeze({interiorId, guardianId, protectionMinutes,
    ...(rewardIntervalMinutes ? {rewardIntervalMinutes} : {})});
}

export function buildingGuardianChoices(world, areaId, buildingId, resolveDefinition) {
  const linked = new Set((world?.portals ?? []).filter(portal =>
    portal.enabled && portal.sourceAreaId === areaId && portal.trigger?.kind === 'object-anchor' &&
    portal.trigger.objectId === buildingId).map(portal => portal.targetAreaId));
  const choices = [];
  for (const area of world?.areas ?? []) {
    if (area.kind !== 'interior' || !linked.has(area.id)) continue;
    for (const actor of resolvePlacedNpcDefinitionsV1(area.actors ?? [], resolveDefinition)) {
      if (actor.npc?.kind !== 'trainer' || actor.npc.trainerEngagement === 'aggressive' ||
          !actor.npc.trainerRoster?.length) continue;
      choices.push({interiorId:area.id, guardianId:actor.id, label:(area.name || area.id)+' · '+(actor.npc.name || actor.id)});
    }
  }
  return choices;
}
