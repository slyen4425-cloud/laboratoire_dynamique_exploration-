import {
  pointToPathDistance
} from '../core/geometry.js?rev=surface-traversal-replay-v1';
import {squareSurfaceStrokeContainsPoint} from '../world/surface-brush-geometry.js';

export function terrainEncounterStrokeContainsPoint(feature, x, y) {
  if (
    !feature ||
    !Array.isArray(feature.points) ||
    feature.points.length < 2 ||
    !Number.isFinite(feature.width) ||
    feature.width <= 0
  ) {
    return false;
  }

  if(feature.brushShape === 'square')
    return squareSurfaceStrokeContainsPoint(feature.points,x,y,feature.width/2);
  return (
    pointToPathDistance(
      { x, y },
      feature.points
    ) <= feature.width / 2
  );
}

function result(featureKind, featureId, terrainFamilyId) {
  return Object.freeze({
    featureKind,
    featureId,
    terrainFamilyId
  });
}

export function resolveTerrainFamilyAtPoint(
  surface,
  x,
  y
) {
  if (
    !surface ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    return result(
      'base',
      'surface-base',
      null
    );
  }

  for (const route of surface.routes ?? []) {
    if (terrainEncounterStrokeContainsPoint(route, x, y)) {
      return result(
        'route',
        route.id,
        route.terrainFamilyId ?? null
      );
    }
  }

  for (const river of surface.rivers ?? []) {
    if (terrainEncounterStrokeContainsPoint(river, x, y)) {
      return result(
        'river',
        river.id,
        river.terrainFamilyId ?? null
      );
    }
  }

  const zones = Array.isArray(surface.zones)
    ? surface.zones
    : [];

  for (let index = zones.length - 1; index >= 0; index -= 1) {
    const zone = zones[index];
    if (terrainEncounterStrokeContainsPoint(zone, x, y)) {
      return result(
        'zone',
        zone.id,
        zone.terrainFamilyId ??
          surface.baseTerrainFamilyId ??
          null
      );
    }
  }

  return result(
    'base',
    'surface-base',
    surface.baseTerrainFamilyId ?? null
  );
}
