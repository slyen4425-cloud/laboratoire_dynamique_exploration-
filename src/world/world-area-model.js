import {normalizeWorldOrganicReliefV1} from './world-organic-relief-v1.js';
import {normalizeInteriorWalls} from './interior-wall-model.js';
import {normalizeSculptDecorativeFringeV1} from './sculpt-decorative-fringe-v1.js';
import {importSculptTerrain} from './sculpt-height-model.js';
import {interiorWallMaterialId} from './interior-material-catalog.js';
import { normalizeWorldSurface } from './surface-model.js?rev=terrain-family-encounters-v1';
import {normalizeWorldEncounterStatProfileV1} from '../encounters/wild-stat-profile-contract-v1.js';
import {normalizeAreaMusicV1} from '../audio/exploration-soundtrack-v1.js';
import {normalizeAreaEncounterLocalRules} from '../encounters/area-encounter-local-rules.js';
import {normalizeAreaCombatArenaSelectionV1} from './world-combat-arena-v1.js';
import {normalizeAreaLightingV1} from './world-lighting-v1.js';
import {
  normalizeWorldAreaBoundary
} from './world-area-geometry.js?rev=interior-geometry-authoring-v1-r2';
import {
  buildingDoorArrivalWorld
} from './world-object-model.js?rev=object-catalog-placement-v1';
import {
  normalizeWorldObjectPlacements,
  resolveWorldObjectPlacements
} from './world-object-placement-model.js?rev=object-catalog-placement-v1';
import {
  normalizeWorldActorPlacements
} from '../actors/world-actor-placement-model.js';

export const WORLD_AREA_SCHEMA_VERSION = 6;

function finiteNumber(value, fallback, { min = -Infinity, max = Infinity } = {}) {
  return Number.isFinite(value) && value >= min && value <= max
    ? value
    : fallback;
}

function normalizeId(value, fallback) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : fallback;
}

function normalizeSpawnAnchor(raw) {
  if (!raw || typeof raw !== 'object') return null;

  if (raw.kind !== 'building-door') return null;

  const objectId =
    typeof raw.objectId === 'string' && raw.objectId.trim()
      ? raw.objectId.trim()
      : null;
  const anchorId =
    typeof raw.anchorId === 'string' && raw.anchorId.trim()
      ? raw.anchorId.trim()
      : null;

  if (!objectId || !anchorId) return null;

  return Object.freeze({
    kind: 'building-door',
    objectId,
    anchorId,
    offset: finiteNumber(raw.offset, 56, { min: 0, max: 1000 })
  });
}

function normalizeSpawn(raw, index) {
  if (!raw || typeof raw !== 'object') return null;

  const id = normalizeId(raw.id, `spawn-${index + 1}`);
  const anchor = normalizeSpawnAnchor(raw.anchor);

  if (anchor) {
    return Object.freeze({
      id,
      anchor
    });
  }

  return Object.freeze({
    id,
    x: finiteNumber(raw.x, 0),
    y: finiteNumber(raw.y, 0)
  });
}

export function normalizeWorldAreaEncounters(raw, kind) {
  const encounters =
    raw && typeof raw === 'object'
      ? raw
      : {};

  // The optional per-Area range preserves exact legacy WorldDocuments when
  // absent. Encounter selection owns the roll; Combat owns battle statistics.
  const hasMin=Object.hasOwn(encounters,'minLevel');
  const hasMax=Object.hasOwn(encounters,'maxLevel');
  if(hasMin!==hasMax)throw new RangeError('WorldArea encounter min/max levels must be defined together');
  if(hasMin&&(!Number.isSafeInteger(encounters.minLevel)||
     !Number.isSafeInteger(encounters.maxLevel)||
     encounters.minLevel<1||encounters.maxLevel<encounters.minLevel||
     encounters.maxLevel>9999))
    throw new RangeError('WorldArea encounter level range must be integers from 1 to 9999, min ≤ max');
  const arenaSelection=normalizeAreaCombatArenaSelectionV1(encounters);
  return Object.freeze({
    randomEnabled:
      typeof encounters.randomEnabled === 'boolean'
        ? encounters.randomEnabled
        : kind !== 'interior',
    ...(hasMin?{minLevel:encounters.minLevel,maxLevel:encounters.maxLevel}:{}),
    ...(Object.hasOwn(encounters,'localRules')?{localRules:normalizeAreaEncounterLocalRules(encounters.localRules)}:{}),
    ...arenaSelection,
    ...(Object.hasOwn(encounters,'wildStatProfile')
      ?{wildStatProfile:normalizeWorldEncounterStatProfileV1(encounters.wildStatProfile)}:{})
  });
}

function normalizeObstacle(raw, index) {
  if (!raw || typeof raw !== 'object') return null;

  return Object.freeze({
    id: normalizeId(raw.id, `obstacle-${index + 1}`),
    x: finiteNumber(raw.x, 0),
    y: finiteNumber(raw.y, 0),
    w: finiteNumber(raw.w, 1, { min: 1, max: 10000 }),
    h: finiteNumber(raw.h, 1, { min: 1, max: 10000 }),
    kind: normalizeId(raw.kind, 'obstacle')
  });
}

export function normalizeWorldArea(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;

  const id = normalizeId(raw.id, `area-${index + 1}`);
  const kind = raw.kind === 'interior' ? 'interior' : 'exterior';
  const worldAreaWidth=finiteNumber(raw.width,1200,{min:128,max:20000});
  const worldAreaHeight=finiteNumber(raw.height,800,{min:128,max:20000});
  // The Sculpt heightfield is owned by the same WorldArea as surface,
  // objects, actors, Portals and Spawns. It is optional for legacy 2D worlds.
  // A mismatch is invalid, never repaired by clamping or silently deleted.
  const sculptTerrain=raw.sculptTerrain===undefined?null:importSculptTerrain(raw.sculptTerrain);
  if(sculptTerrain&&
     (sculptTerrain.width*28!==worldAreaWidth||
      sculptTerrain.height*21!==worldAreaHeight))
    throw Error('WorldArea sculpt 2,5D : dimensions du terrain incompatibles');

  const spawns = Array.isArray(raw.spawns)
    ? raw.spawns
        .map((spawn, spawnIndex) => normalizeSpawn(spawn, spawnIndex))
        .filter(Boolean)
    : [];

  const seenSpawnIds = new Set();
  const uniqueSpawns = spawns.filter((spawn) => {
    if (seenSpawnIds.has(spawn.id)) return false;
    seenSpawnIds.add(spawn.id);
    return true;
  });

  const obstacles = Array.isArray(raw.obstacles)
    ? raw.obstacles
        .map((obstacle, obstacleIndex) =>
          normalizeObstacle(obstacle, obstacleIndex)
        )
        .filter(Boolean)
    : [];

  return Object.freeze({
    schemaVersion: WORLD_AREA_SCHEMA_VERSION,
    id,
    kind,
    ...(typeof raw.label==='string'&&raw.label.trim()
      ?{label:raw.label.trim().slice(0,80)}:{}),
    ...(kind==='interior'&&['dungeon','building','arena','instance'].includes(raw.siteKind)
      ?{siteKind:raw.siteKind}:{}),
    // Read-only floor grouping metadata for the existing WorldArea+Portal graph:
    // the root/level are NOT a second source of geometry or transitions.
    ...(kind==='interior'&&raw.interiorFloor&&
        typeof raw.interiorFloor.rootAreaId==='string'&&
        raw.interiorFloor.rootAreaId.trim()&&
        Number.isInteger(raw.interiorFloor.level)&&
        raw.interiorFloor.level>=1&&raw.interiorFloor.level<=3
      ?{interiorFloor:Object.freeze({rootAreaId:raw.interiorFloor.rootAreaId.trim(),
        level:raw.interiorFloor.level})}:{}),
    width: worldAreaWidth,
    height: worldAreaHeight,
    ...(sculptTerrain?{sculptTerrain}:{}),
    ...(normalizeWorldOrganicReliefV1(raw.organicRelief)?{organicRelief:normalizeWorldOrganicReliefV1(raw.organicRelief)}:{}),
    // Additive presentation authoring. Never enlarges movement, portals or spawns.
    ...(raw.decorativeFringe!==undefined?{
      decorativeFringe:normalizeSculptDecorativeFringeV1(raw.decorativeFringe,
        {width:worldAreaWidth,height:worldAreaHeight})
    }:{}),
    boundary: normalizeWorldAreaBoundary(raw.boundary),
    encounters: normalizeWorldAreaEncounters(
      raw.encounters,
      kind
    ),
    ...(normalizeAreaMusicV1(raw.music)?{music:normalizeAreaMusicV1(raw.music)}:{}),
    // Optional per-map ambiance (lights, clouds, fog). Absent = world settings.
    ...(normalizeAreaLightingV1(raw.lighting)?{lighting:normalizeAreaLightingV1(raw.lighting)}:{}),
    surface: normalizeWorldSurface(raw.surface),
    objects: normalizeWorldObjectPlacements(raw.objects),
    actors: normalizeWorldActorPlacements(raw.actors),
    obstacles: Object.freeze(obstacles),
    walls:kind==='interior'?normalizeInteriorWalls(raw.walls??[]):Object.freeze([]),
    ...(kind==='interior'?{wallMaterialId:interiorWallMaterialId(raw.wallMaterialId),
      ...(Number.isInteger(raw.wallLevels)?{wallLevels:Math.min(14,Math.max(3,raw.wallLevels))}:{}),
      ...(raw.wallDecorations?.length?{wallDecorations:normalizeWallDecorations(raw.wallDecorations)}:{})}:{}),
    spawns: Object.freeze(uniqueSpawns)
  });
}

export function normalizeWorldAreas(rawAreas = []) {
  if (!Array.isArray(rawAreas)) return Object.freeze([]);

  const seen = new Set();
  const areas = [];

  rawAreas.forEach((raw, index) => {
    const area = normalizeWorldArea(raw, index);
    if (!area || seen.has(area.id)) return;
    seen.add(area.id);
    areas.push(area);
  });

  return Object.freeze(areas);
}

export function findWorldArea(areas, areaId) {
  if (!Array.isArray(areas) || typeof areaId !== 'string') return null;
  return areas.find((area) => area.id === areaId) ?? null;
}

export function findWorldAreaSpawn(area, spawnId) {
  if (!area || typeof spawnId !== 'string') return null;
  return area.spawns.find((spawn) => spawn.id === spawnId) ?? null;
}

export function resolveWorldAreaObjects(area) {
  return resolveWorldObjectPlacements(
    area?.objects ?? []
  );
}

export function resolveWorldAreaSpawnPoint(area, spawnId) {
  const spawn = findWorldAreaSpawn(area, spawnId);
  if (!spawn) return null;

  if (spawn.anchor?.kind === 'building-door') {
    const building =
      resolveWorldAreaObjects(area).find(
        (object) =>
          object.kind === 'building' &&
          object.id === spawn.anchor.objectId
      );

    if (!building) return null;

    const point = buildingDoorArrivalWorld(
      building,
      spawn.anchor.anchorId,
      spawn.anchor.offset
    );

    if (!point) return null;

    return Object.freeze({
      id: spawn.id,
      x: point.x,
      y: point.y
    });
  }

  return Object.freeze({
    id: spawn.id,
    x: spawn.x,
    y: spawn.y
  });
}

// Art on the perimeter is cosmetic. It cannot add an obstacle or a portal.
function normalizeWallDecorations(items){
  if(!Array.isArray(items)||items.length>64)throw Error('Maximum de 64 décorations murales');
  return Object.freeze(items.map(({assetId,edge,position,elevation,size})=>{
    if(typeof assetId!=='string'||!assetId.startsWith('object.')||assetId.length>200||
      !Number.isInteger(edge)||edge<0||![position,elevation,size].every(Number.isFinite)||
      position<0||position>1||elevation<0||elevation>1||size<12||size>144)
      throw Error('Décoration murale invalide');
    return Object.freeze({assetId,edge,position,elevation,size});
  }));
}
