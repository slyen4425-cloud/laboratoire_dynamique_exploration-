import {normalizeMapActorNpcSettingsV1,normalizeNpcMovementV1} from './map-actor-npc-settings-v1.js';

import {normalizeMapActorVisual} from './map-actor-visual-model.js';

export const WORLD_ACTOR_PLACEMENT_SCHEMA_VERSION = 1;

function text(value) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : null;
}

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value))
    ? Number(value)
    : fallback;
}

export function normalizeWorldActorPlacement(
  raw,
  index = 0
) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const actorDefinitionId = text(
    raw.actorDefinitionId
  );

  if (!actorDefinitionId) {
    return null;
  }

  return Object.freeze({
    schemaVersion:
      WORLD_ACTOR_PLACEMENT_SCHEMA_VERSION,
    id:
      text(raw.id) ??
      `actor-${index + 1}`,
    actorDefinitionId,
    x: finite(raw.x, 0),
    y: finite(raw.y, 0),
    facingX:
      Number(raw.facingX) < 0
        ? -1
        : 1,
    // Optional, strictly visual placement overrides. Older actor placements
    // keep their exact serialized v1 shape; physics and actor definitions
    // never inherit these presentation settings.
    ...(Number.isFinite(raw.visualScale) && raw.visualScale >= 0.25 &&
       raw.visualScale <= 2
      ? { visualScale: raw.visualScale } : {}),
    ...(Number.isFinite(raw.visualDepthZ)&&raw.visualDepthZ!==0?{visualDepthZ:Math.max(-224,Math.min(224,raw.visualDepthZ))}:{}),
    ...(raw.visualShadow&&typeof raw.visualShadow==='object'&&!Array.isArray(raw.visualShadow)
      ?{visualShadow:normalizeMapActorVisual({role:'npc',shadow:raw.visualShadow}).shadow}:{}),
    ...(raw.visualView === 'front' || raw.visualView === 'back'
      ? { visualView: raw.visualView } : {}),
    // A shared NPC keeps its role and visuals in the reusable definition.
    // Only a movement override for THIS placement is stored with the map.
    ...(raw.npc==null&&raw.movementOverride!=null?
      {movementOverride:normalizeNpcMovementV1(raw.movementOverride)}:{}),
    // Instance-scoped interaction settings only. No Capture visual/stat copy.
    ...(raw.npc===undefined||raw.npc===null
      ? {} : {npc:normalizeMapActorNpcSettingsV1(raw.npc)})
  });
}

export function normalizeWorldActorPlacements(
  rawActors = []
) {
  if (!Array.isArray(rawActors)) {
    return Object.freeze([]);
  }

  const seen = new Set();
  const actors = [];

  rawActors.forEach((raw, index) => {
    const actor =
      normalizeWorldActorPlacement(
        raw,
        index
      );

    if (!actor || seen.has(actor.id)) {
      return;
    }

    seen.add(actor.id);
    actors.push(actor);
  });

  return Object.freeze(actors);
}
