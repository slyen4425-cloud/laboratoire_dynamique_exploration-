import {
  resolveTerrainFamilyAtPoint
} from './terrain-family-resolver.js?rev=terrain-family-encounters-v1';
import {
  resolveTerrainFamilyEncounter
} from './terrain-family-encounter-resolver.js?rev=encounter-selected-elements-v1';

import {resolveAreaEncounterProfile} from './area-encounter-local-rules.js';

function positiveDistance(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0
    ? number
    : fallback;
}

function validPosition(player) {
  return Boolean(
    player &&
    typeof player.currentAreaId === 'string' &&
    player.currentAreaId.trim() &&
    Number.isFinite(player.x) &&
    Number.isFinite(player.y)
  );
}

// One uniform integer roll within a single authored WorldArea. No second
// encounter probability: the existing terrain-family gate still decides if
// an encounter starts, and official Combat projects the rolled creature stats.
export function rollAreaEncounterOpponentLevel(area,random=Math.random){
 const min=area?.encounters?.minLevel,max=area?.encounters?.maxLevel;
 if(min===undefined&&max===undefined)return null; // Legacy worlds unchanged.
 if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||min<1||
    max<min||max>9999)
   throw new RangeError('Invalid authored WorldArea encounter level range');
 const raw=Number(random());
 const roll=Number.isFinite(raw)?Math.max(0,Math.min(0.999999999999,raw)):0;
 return min+Math.floor(roll*(max-min+1));
}

export function createEncounterController({
  checkDistance = 160,
  createCorrelationIds
} = {}) {
  if(createCorrelationIds!==undefined&&typeof createCorrelationIds!=='function')
    throw new TypeError('createCorrelationIds must be an explicit function');
  const threshold = positiveDistance(
    checkDistance,
    160
  );

  let lastPosition = null;
  let travelledSinceCheck = 0;
  let sequence = 0;
  let activeEncounterId = null;
  let resetAnchorOnNextStep = false;

  function step({
    area,
    player,
    encounterConfig,
    captureCatalog,
    playerPartyRef,
    rulesetId,
    random = Math.random
  } = {}) {
    if (!validPosition(player) || !area?.surface || area.id !== player.currentAreaId) {
      return null;
    }

    if (activeEncounterId) {
      return null;
    }

    const current = {
      areaId: player.currentAreaId,
      x: player.x,
      y: player.y
    };

    if (
      resetAnchorOnNextStep ||
      !lastPosition ||
      lastPosition.areaId !== current.areaId
    ) {
      lastPosition = current;
      travelledSinceCheck = 0;
      resetAnchorOnNextStep = false;
      return null;
    }

    if (area.encounters?.randomEnabled === false) {
      lastPosition = current;
      travelledSinceCheck = 0;
      return null;
    }

    const moved = Math.hypot(
      current.x - lastPosition.x,
      current.y - lastPosition.y
    );

    lastPosition = current;

    if (!Number.isFinite(moved) || moved <= 0) {
      return null;
    }

    travelledSinceCheck += moved;

    if (travelledSinceCheck < threshold) {
      return null;
    }

    travelledSinceCheck %= threshold;

    const family = resolveTerrainFamilyAtPoint(
      area.surface,
      current.x,
      current.y
    );

    // An invalid WorldSurface has no semantic encounter authority.
    // Do not guess a terrain family from its visual material.
    if (!family.terrainFamilyId) {
      travelledSinceCheck = 0;
      return null;
    }

    const resolved = resolveTerrainFamilyEncounter({
      terrainFamilyId: family.terrainFamilyId,
      config: encounterConfig,
      profileOverride: resolveAreaEncounterProfile(area,family,current.x,current.y,encounterConfig),
      captureCatalog,
      random
    });

    if (!resolved.triggered) {
      return null;
    }

    sequence += 1;

    // The standalone Tester remains deterministic; the scoped GenSRPG game
    // injects unique IDs so a page reload cannot reuse a previously awarded
    // encounterId:returnToken pair. Never fall back after a bad custom ID.
    const correlation = createCorrelationIds
      ?createCorrelationIds({sequence})
      :{encounterId:`encounter-${sequence}`,returnToken:`return-${sequence}`};
    const {encounterId,returnToken}=correlation??{};
    const safe=value=>typeof value==='string'&&
      /^[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/.test(value);
    if(!safe(encounterId)||!safe(returnToken)||encounterId===returnToken)
      throw new RangeError('Invalid Encounter correlation encounterId/returnToken');

    activeEncounterId = encounterId;

    return Object.freeze({
      version: 1,
      source: 'terrain-random',
      encounterId,
      returnToken,
      playerPartyRef,
      rulesetId,
      areaId: current.areaId,
      terrainFamilyId: resolved.terrainFamilyId,
      elementId: resolved.elementId,
      opponentCreatureId: resolved.creatureId,
      ...(area.encounters?.minLevel===undefined&&area.encounters?.maxLevel===undefined
        ?{}:{opponentLevel:rollAreaEncounterOpponentLevel(area,random)}),
       ...(area.encounters?.wildStatProfile
         ?{wildStatProfile:area.encounters.wildStatProfile}:{})
    });
  }

  function release(encounterId) {
    if (
      typeof encounterId !== 'string' ||
      encounterId !== activeEncounterId
    ) {
      return false;
    }

    activeEncounterId = null;
    travelledSinceCheck = 0;
    resetAnchorOnNextStep = true;
    return true;
  }

  // Discontinuous navigation (spawn, edit mode, teleport) is not distance
  // travelled. Only Encounter Controller may reset its own cadence anchor.
  function resetAnchor() {
    if (activeEncounterId) return false;
    lastPosition = null;
    travelledSinceCheck = 0;
    resetAnchorOnNextStep = false;
    return true;
  }

  return Object.freeze({
    step,
    release,
    restore(encounterId){
      if(activeEncounterId||typeof encounterId!=='string'||
         !/^[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/.test(encounterId))return false;
      activeEncounterId=encounterId;
      return true;
    },
    resetAnchor,
    get activeEncounterId() {
      return activeEncounterId;
    },
    get checkDistance() {
      return threshold;
    }
  });
}
