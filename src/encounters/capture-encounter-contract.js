import {normalizeWorldEncounterStatProfileV1} from './wild-stat-profile-contract-v1.js';
import {normalizeCombatArenaIdsV1} from '../world/world-combat-arena-v1.js';
import {normalizeCreatureSlot,normalizeNpcTrainerRosterV1,normalizeNpcTrainerRewardV1} from '../actors/map-actor-npc-settings-v1.js';
export const CAPTURE_ENCOUNTER_SNAPSHOT_SCHEMA =
  'capture-encounter-snapshot-v1';
export const CAPTURE_ENCOUNTER_SNAPSHOT_VERSION = 1;

function requiredText(value, name) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${name} is required`);
  }
  return value.trim();
}

export function createCaptureEncounterSnapshot(raw = {}) {
  const encounterId = requiredText(
    raw.encounterId,
    'encounterId'
  );
  const source = requiredText(
    raw.source ?? 'terrain-random',
    'source'
  );
  const playerPartyRef = requiredText(
    raw.playerPartyRef,
    'playerPartyRef'
  );
  const trainerActorId = source==='npc-trainer' ? requiredText(raw.trainerActorId,'trainerActorId') : null;
  const wildActorId=source==='npc-wild'?requiredText(raw.wildActorId,'wildActorId'):null;
  if(wildActorId&&(!Array.isArray(raw.opponents)||raw.opponents.length!==1))
    throw new RangeError('Placed wild encounter needs exactly one opponent');
  if(raw.fleeAllowed!==undefined&&(!trainerActorId||typeof raw.fleeAllowed!=='boolean'))
    throw new TypeError('Only a trainer may define boolean fleeAllowed');
  // Solo arena: the player challenges the title this game already holds.
  // Capture checks the title and the defense team before saving anything.
  if(raw.arenaChampionChallenge!==undefined&&(!trainerActorId||raw.arenaChampionChallenge!==true))
    throw new TypeError('Only a trainer challenge may set arenaChampionChallenge to true');
  const rulesetId = requiredText(
    raw.rulesetId,
    'rulesetId'
  );
  const areaId = requiredText(
    raw.areaId,
    'areaId'
  );
  const terrainFamilyId = requiredText(
    raw.terrainFamilyId,
    'terrainFamilyId'
  );
  const elementId = requiredText(
    raw.elementId,
    'elementId'
  );
  const returnToken = requiredText(
    raw.returnToken,
    'returnToken'
  );
  // Additive, optional v1 field: old snapshots and saved encounters retain
  // their exact shape. Only the WorldArea Encounter owner may select the level.
  if(raw.opponentLevel!==undefined&&
     (!Number.isSafeInteger(raw.opponentLevel)||
      raw.opponentLevel<1||raw.opponentLevel>9999))
    throw new RangeError('Encounter opponentLevel must be a positive integer');
  const opponents = trainerActorId ? normalizeNpcTrainerRosterV1(raw.opponents) : wildActorId
    ? Object.freeze([normalizeCreatureSlot(raw.opponents[0],'Wild creature')]) : Object.freeze([
    Object.freeze({
      creatureId:requiredText(raw.opponentCreatureId,'opponentCreatureId'),
      ...(raw.opponentLevel===undefined?{}:{level:raw.opponentLevel})
    })
  ]);
  if(!opponents.length)throw new RangeError('Trainer encounter needs at least one published opponent');
  const combatArenaIds = normalizeCombatArenaIdsV1(raw.combatArenaIds);
  // Characters fighting beside the player (escorted PNJ), never party members.
  if(raw.guests!==undefined&&(!Array.isArray(raw.guests)||raw.guests.length>3))
    throw new RangeError('Encounter guests: at most 3');
  const guests=(raw.guests??[]).map(guest=>Object.freeze({
    creatureId:requiredText(guest?.creatureId,'guest.creatureId'),
    ...(guest.name===undefined?{}:{name:requiredText(guest.name,'guest.name')})
  }));

  return Object.freeze({
    schema: CAPTURE_ENCOUNTER_SNAPSHOT_SCHEMA,
    version: CAPTURE_ENCOUNTER_SNAPSHOT_VERSION,
    encounterId,
    source,
    player: Object.freeze({
      partyRef: playerPartyRef
    }),
    opponents,
    rules: Object.freeze({
      rulesetId,
      ...(raw.wildStatProfile===undefined?{}:{wildStatProfile:normalizeWorldEncounterStatProfileV1(raw.wildStatProfile)})
    }),
    context: Object.freeze({
      areaId,
      terrainFamilyId,
      elementId,
      ...(trainerActorId ? {trainerActorId} : {}),
      ...(wildActorId ? {wildActorId} : {}),
      ...(trainerActorId&&raw.fleeAllowed!==undefined?{fleeAllowed:raw.fleeAllowed}:{}),
      ...(raw.arenaChampionChallenge===true?{arenaChampionChallenge:true}:{}),
      ...(trainerActorId&&raw.trainerReward!==undefined?
        {trainerReward:normalizeNpcTrainerRewardV1(raw.trainerReward)}:{}),
      ...(combatArenaIds.length ? {combatArenaIds:Object.freeze(combatArenaIds)} : {}),
      ...(guests.length ? {guests:Object.freeze(guests)} : {})
    }),
    returnToken
  });
}
