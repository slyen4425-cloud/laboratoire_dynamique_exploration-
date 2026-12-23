import {
  createCaptureEncounterSnapshot
} from './capture-encounter-contract.js?rev=phase7-snapshot-v1';
import {
  createCaptureCombatResult
} from './capture-combat-result-contract.js?rev=phase7-combat-handoff-v1';

export const COMBAT_HANDOFF_STORAGE_KEY =
  'gensrpg.capture.combat-handoff.v1';
export const COMBAT_HANDOFF_VERSION = 1;

function finite(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new TypeError(`${field} must be finite`);
  }
  return number;
}

function requiredText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${field} is required`);
  }
  return value.trim();
}

function normalizeSnapshot(raw) {
  if (
    raw?.schema !== 'capture-encounter-snapshot-v1' ||
    raw?.version !== 1
  ) {
    throw new RangeError(
      'snapshot must be CaptureEncounterSnapshot v1'
    );
  }

  return createCaptureEncounterSnapshot({
    encounterId: raw.encounterId,
    source: raw.source,
    playerPartyRef: raw.player?.partyRef,
    opponentCreatureId:
      raw.opponents?.[0]?.creatureId,
    opponentLevel: raw.opponents?.[0]?.level,
    opponents: raw.opponents,
    trainerActorId: raw.context?.trainerActorId,
    wildActorId: raw.context?.wildActorId,
    ...(raw.context&&Object.hasOwn(raw.context,'fleeAllowed')?
      {fleeAllowed:raw.context.fleeAllowed}:{}),
    ...(raw.context&&Object.hasOwn(raw.context,'arenaChampionChallenge')?
      {arenaChampionChallenge:raw.context.arenaChampionChallenge}:{}),
    ...(raw.context&&Object.hasOwn(raw.context,'trainerReward')?
      {trainerReward:raw.context.trainerReward}:{}),
    wildStatProfile: raw.rules?.wildStatProfile,
    rulesetId: raw.rules?.rulesetId,
    areaId: raw.context?.areaId,
    terrainFamilyId:
      raw.context?.terrainFamilyId,
    elementId: raw.context?.elementId,
    combatArenaIds: raw.context?.combatArenaIds,
    guests: raw.context?.guests,
    returnToken: raw.returnToken
  });
}

function normalizeReturnState(raw = {}) {
  return Object.freeze({
    areaId: requiredText(raw.areaId, 'returnState.areaId'),
    x: finite(raw.x, 'returnState.x'),
    y: finite(raw.y, 'returnState.y'),
    returnUrl: requiredText(
      raw.returnUrl,
      'returnState.returnUrl'
    )
  });
}

export function createCombatHandoffEnvelope({
  snapshot,
  returnState,
  result = null
} = {}) {
  const normalizedSnapshot =
    normalizeSnapshot(snapshot);

  const normalizedResult =
    result === null
      ? null
      : createCaptureCombatResult(result);

  if (
    normalizedResult &&
    normalizedResult.encounterId !==
      normalizedSnapshot.encounterId
  ) {
    throw new RangeError(
      'result encounterId must match snapshot'
    );
  }

  if (
    normalizedResult &&
    normalizedResult.returnToken !==
      normalizedSnapshot.returnToken
  ) {
    throw new RangeError(
      'result returnToken must match snapshot'
    );
  }

  return Object.freeze({
    version: COMBAT_HANDOFF_VERSION,
    snapshot: normalizedSnapshot,
    returnState: normalizeReturnState(returnState),
    result: normalizedResult
  });
}

export function attachCombatResult(
  envelope,
  rawResult
) {
  const current = createCombatHandoffEnvelope(
    envelope
  );
  const result = createCaptureCombatResult(
    rawResult
  );

  if (
    result.encounterId !== current.snapshot.encounterId
  ) {
    throw new RangeError(
      'result encounterId must match snapshot'
    );
  }

  if (
    result.returnToken !== current.snapshot.returnToken
  ) {
    throw new RangeError(
      'result returnToken must match snapshot'
    );
  }

  return createCombatHandoffEnvelope({
    snapshot: current.snapshot,
    returnState: current.returnState,
    result
  });
}

const ADVENTURE_PARTY_PREFIX = 'adventure-party:';

function handoffKey(sessionId) {
  if (sessionId === undefined) return COMBAT_HANDOFF_STORAGE_KEY;
  if (typeof sessionId !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/.test(sessionId)) {
    throw new RangeError('Invalid Adventure session identifier for combat handoff');
  }
  return COMBAT_HANDOFF_STORAGE_KEY + ':' + sessionId;
}

function assertHandoffParty(envelope, sessionId) {
  if (sessionId !== undefined &&
      envelope.snapshot.player.partyRef !== ADVENTURE_PARTY_PREFIX + sessionId) {
    throw new RangeError('Combat handoff partyRef does not match Adventure session');
  }
}

function canConsumeResult(envelope, receipt) {
  const partyRef = envelope.snapshot.player.partyRef;
  if (!partyRef.startsWith(ADVENTURE_PARTY_PREFIX)) return true;
  const sessionId = partyRef.slice(ADVENTURE_PARTY_PREFIX.length);
  const key = envelope.snapshot.encounterId + ':' + envelope.snapshot.returnToken;
  return !!sessionId && receipt?.persisted === true &&
    receipt.session?.sessionId === sessionId &&
    Array.isArray(receipt.session.processedEncounterKeys) &&
    receipt.session.processedEncounterKeys.includes(key);
}

export function saveCombatHandoff(storage, envelope, { sessionId } = {}) {
  const key = handoffKey(sessionId);
  const value = createCombatHandoffEnvelope(envelope);
  assertHandoffParty(value, sessionId);
  // A second battle must not erase an unsettled encounter / return point.
  // Combat may attach the matching authoritative result exactly once.
  // A corrupted or newer stored record throws from readCombatHandoff and is
  // retained byte-for-byte; it is NEVER silently replaced.
  const pending = readCombatHandoff(storage, { sessionId });
  if (pending) {
    if (JSON.stringify(pending.snapshot) !== JSON.stringify(value.snapshot) ||
        JSON.stringify(pending.returnState) !== JSON.stringify(value.returnState)) {
      throw new Error('Combat handoff pending : previous encounter not acknowledged');
    }
    if (pending.result !== null &&
        JSON.stringify(pending.result) !== JSON.stringify(value.result)) {
      throw new Error('CombatResult pending : authoritative outcome cannot be overwritten');
    }
  }
  storage.setItem(key, JSON.stringify(value));
  return value;
}

export function readCombatHandoff(storage, { sessionId } = {}) {
  const text = storage.getItem(handoffKey(sessionId));
  // No handoff is normal only when the key is absent. An empty string,
  // malformed JSON or an unknown schema MUST NOT erase a pending battle result.
  if (text === null || text === undefined) return null;

  try {
    const raw = JSON.parse(text);
    if (raw?.version !== COMBAT_HANDOFF_VERSION) {
      throw new RangeError('Combat handoff version incompatible');
    }
    const envelope = createCombatHandoffEnvelope(raw);
    assertHandoffParty(envelope, sessionId);
    return envelope;
  } catch (cause) {
    // The existing storage bytes are the only recoverable evidence of
    // a CombatResult not yet committed by GenSRPG Aventure. Fail closed.
    // Give an explicit version error without serializing untrusted user data.
    const reason=cause?.message==='Combat handoff version incompatible'
      ? 'Combat handoff version incompatible'
      : 'Combat handoff invalide';
    throw new Error(reason+' : données conservées sans acquittement', {cause});
  }
}

export function consumeCombatResult(storage, { sessionId, receipt } = {}) {
  const envelope = readCombatHandoff(storage, { sessionId });
  if (!envelope?.result || !canConsumeResult(envelope, receipt)) return null;
  storage.removeItem(handoffKey(sessionId));
  return envelope;
}
