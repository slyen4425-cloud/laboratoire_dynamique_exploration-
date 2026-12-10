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
  return Object.freeze({interiorId, guardianId, protectionMinutes});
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

// Read-only view of the existing author-owned NPC.
export function buildingGuardianInformation(world,areaId,buildingId,choice,resolveDefinition){
 if(!choice||!buildingGuardianChoices(world,areaId,buildingId,resolveDefinition).some(c=>c.interiorId===choice.interiorId&&c.guardianId===choice.guardianId))return null;
 const area=world.areas.find(a=>a.id===choice.interiorId);
 const actor=resolvePlacedNpcDefinitionsV1(area.actors??[],resolveDefinition).find(a=>a.id===choice.guardianId);
 if(!actor?.npc)return null;
 const npc=actor.npc;
 return {name:npc.name||actor.id,interiorName:area.name||area.id,team:npc.trainerRoster??[],reward:npc.trainerReward??{currency:0,items:[]}};
}
