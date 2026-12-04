import {compileWorldObjectContactMaskV1} from '../core/world-object-contact-mask-v1.js';
import {
  WORLD_OBJECT_PLACEMENT_LIMITS,
  normalizeWorldObjectPlacements,
  resolveWorldObjectPlacements
} from './world-object-placement-model.js?rev=collision-boundary-worldobject-obstacles-v1&bridge-axis-v55-deck-v70-rails-v71-contact-library-20261202';

export const WORLD_OBJECT_SCHEMA_VERSION = 3;

export const WORLD_OBJECT_LIMITS =
  WORLD_OBJECT_PLACEMENT_LIMITS;

// Compatibility helper for runtime/tests: normalize placements, then resolve
// definitions. Persisted WorldDocument data remains placement-only.
export function normalizeWorldObjects(
  rawPlacements = []
) {
  return resolveWorldObjectPlacements(
    normalizeWorldObjectPlacements(
      rawPlacements
    )
  );
}

export function worldObjectRotationRadians(object) {
  const degrees =
    object?.transform?.rotationDeg;

  return Number.isFinite(degrees)
    ? degrees * Math.PI / 180
    : 0;
}


export function worldObjectBaseDimensions(object) {
  if (!object || !object.baseSize) {
    return null;
  }

  if (object.kind === 'bridge') {
    const width = Number(object.baseSize.length);
    const height = Number(object.baseSize.width);

    if (
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      return null;
    }

    return Object.freeze({
      width,
      height
    });
  }

  const width = Number(object.baseSize.width);
  const height = Number(object.baseSize.height);

  if (
    !Number.isFinite(width) ||
    width <= 0 ||
    !Number.isFinite(height) ||
    height <= 0
  ) {
    return null;
  }

  return Object.freeze({
    width,
    height
  });
}

export function worldObjectVisualRect(object) {
  const base =
    worldObjectBaseDimensions(object);

  if (
    !base ||
    !object?.transform
  ) {
    return null;
  }

  const scaleX =
    Number(object.transform.scaleX);
  const scaleY =
    Number(object.transform.scaleY);

  if (
    !Number.isFinite(scaleX) ||
    scaleX <= 0 ||
    !Number.isFinite(scaleY) ||
    scaleY <= 0
  ) {
    return null;
  }

  return Object.freeze({
    x: object.transform.x,
    y: object.transform.y,
    rotation:
      worldObjectRotationRadians(object),
    width:
      base.width * scaleX,
    height:
      base.height * scaleY
  });
}

function localPointToWorld(
  object,
  localX,
  localY
) {
  const rotation =
    worldObjectRotationRadians(object);
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  // Same placement mirrors asymmetric obstacle offsets and door anchors.
  const placedX = object.transform?.flipX === true ? -localX : localX;

  return Object.freeze({
    x:
      object.transform.x +
      placedX * cos -
      localY * sin,
    y:
      object.transform.y +
      placedX * sin +
      localY * cos
  });
}

export function bridgeVisualRect(bridge) {
  if (
    !bridge ||
    bridge.kind !== 'bridge'
  ) {
    return null;
  }

  const rect =
    worldObjectVisualRect(bridge);

  return rect
    ? Object.freeze({
        x: rect.x,
        y: rect.y,
        rotation: rect.rotation,
        length: rect.width,
        width: rect.height
      })
    : null;
}

export function bridgeTraversalRect(bridge) {
  if (
    !bridge ||
    bridge.kind !== 'bridge' ||
    bridge.traversal?.enabled !== true
  ) {
    return null;
  }

  const visual =
    bridgeVisualRect(bridge);

  return Object.freeze({
    x: visual.x,
    y: visual.y,
    rotation: visual.rotation +
      (Number(bridge.traversal.axisOffsetDeg) || 0) *
      (bridge.transform.flipX===true?-1:1) * Math.PI / 180,
    length:
      visual.length *
      bridge.traversal.lengthRatio,
    width:
      visual.width *
      bridge.traversal.widthRatio
  });
}

export function worldObjectObstacleRect(
  object
) {
  // Explicit ObjectDefinition collision takes precedence. Historical
  // footprint-only definitions remain compatible without a kind switch.
  const collision =
    object?.collision?.role === 'obstacle' &&
    object.collision?.shape === 'box'
      ? object.collision
      : !object?.collision &&
          object?.footprint?.enabled === true
        ? object.footprint
        : null;

  if (!collision) {
    return null;
  }

  const base =
    worldObjectBaseDimensions(object);
  if (!base) return null;

  const scaleX =
    Number(object.transform?.scaleX);
  const scaleY =
    Number(object.transform?.scaleY);

  if (
    !Number.isFinite(scaleX) ||
    scaleX <= 0 ||
    !Number.isFinite(scaleY) ||
    scaleY <= 0
  ) {
    return null;
  }

  const ratio = (value, fallback) =>
    Number.isFinite(value) && value > 0
      ? value
      : fallback;
  const offset = (value) =>
    Number.isFinite(value)
      ? value
      : 0;

  const contactMask=compileWorldObjectContactMaskV1(collision.contactMask);
  const visualWidth =
    base.width * scaleX;
  const visualHeight =
    base.height * scaleY;
  const center =
    localPointToWorld(
      object,
      visualWidth *
        offset(collision.offsetX),
      visualHeight *
        offset(collision.offsetY)
    );

  return Object.freeze({
    x: center.x,
    y: center.y,
    rotation:
      worldObjectRotationRadians(object),
    length:
      visualWidth *
      ratio(collision.widthRatio, 0.7),
    width:
      visualHeight *
      ratio(collision.heightRatio, 0.55),
    ...(contactMask?{contactMask,contactMaskFlipX:object.transform.flipX===true}:{})
  });
}


export function buildingVisualRect(building) {
  if (
    !building ||
    building.kind !== 'building'
  ) {
    return null;
  }

  return worldObjectVisualRect(building);
}

export function buildingFootprintRect(
  building
) {
  if (
    !building ||
    building.kind !== 'building' ||
    building.footprint?.enabled !== true
  ) {
    return null;
  }

  // Public compatibility helper; the generic resolver owns geometry.
  return worldObjectObstacleRect(building);
}

export function buildingDoorAnchorWorld(
  building,
  anchorId
) {
  if (
    !building ||
    building.kind !== 'building'
  ) {
    return null;
  }

  const anchor =
    building.doorAnchors.find(
      (item) => item.id === anchorId
    );

  if (!anchor) return null;

  const width =
    building.baseSize.width *
    building.transform.scaleX;
  const height =
    building.baseSize.height *
    building.transform.scaleY;

  const point =
    localPointToWorld(
      building,
      width * anchor.x,
      height * anchor.y
    );

  return Object.freeze({
    id: anchor.id,
    x: point.x,
    y: point.y
  });
}

export function buildingDoorArrivalWorld(
  building,
  anchorId,
  offset = 0
) {
  if (
    !building ||
    building.kind !== 'building'
  ) {
    return null;
  }

  const anchor =
    building.doorAnchors.find(
      (item) => item.id === anchorId
    );

  if (!anchor) return null;

  const width =
    building.baseSize.width *
    building.transform.scaleX;
  const height =
    building.baseSize.height *
    building.transform.scaleY;
  const localX = width * anchor.x;
  const localY = height * anchor.y;
  const distance = Math.max(
    0,
    Number.isFinite(offset)
      ? offset
      : 0
  );
  const magnitude =
    Math.hypot(localX, localY);

  const outwardX =
    magnitude > 1e-9
      ? localX / magnitude
      : 0;
  const outwardY =
    magnitude > 1e-9
      ? localY / magnitude
      : 1;

  const point =
    localPointToWorld(
      building,
      localX +
        outwardX * distance,
      localY +
        outwardY * distance
    );

  return Object.freeze({
    id: anchor.id,
    x: point.x,
    y: point.y
  });
}
