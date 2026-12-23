import {
  findWorldArea
} from './world-area-model.js?rev=world-event-contract-v1';
import {
  normalizeWorldTriggerGeometry,
  resolveWorldTriggerPoint
} from './world-trigger-geometry.js?rev=world-event-contract-v1';

export const WORLD_EVENT_SCHEMA_VERSION = 1;

const VALID_ACTIVATIONS = Object.freeze([
  'on-enter',
  'on-portal-enter',
  'on-interact'
]);

const VALID_REPEAT_POLICIES = Object.freeze([
  'once',
  'repeatable'
]);

// 'message' shows a text. 'wild-battle' and 'trainer-battle' start a specific
// Capture fight; their optional text announces it first.
function normalizeWorldEventAction(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const text =
    typeof raw.text === 'string'
      ? raw.text.trim()
      : '';

  if (raw.kind === 'message') {
    return text
      ? Object.freeze({ kind: 'message', text })
      : null;
  }

  const announce = text ? { text } : {};
  const optional =
    raw.optional === true ? { optional: true } : {};

  if (raw.kind === 'wild-battle') {
    const creatureId = normalizedString(raw.creatureId);
    const level = Number(raw.level);

    return creatureId &&
      Number.isSafeInteger(level) &&
      level >= 1 &&
      level <= 9999
      ? Object.freeze({
          kind: 'wild-battle',
          creatureId,
          level,
          ...announce,
          ...optional
        })
      : null;
  }

  if (raw.kind === 'trainer-battle') {
    const actorId = normalizedString(raw.actorId);

    return actorId
      ? Object.freeze({
          kind: 'trainer-battle',
          actorId,
          ...announce,
          ...optional
        })
      : null;
  }

  return null;
}

function normalizedString(value) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : null;
}

export function normalizeWorldEvent(
  raw,
  index = 0
) {
  if (!raw || typeof raw !== 'object') return null;

  const sourceAreaId =
    normalizedString(raw.sourceAreaId);
  const activation =
    VALID_ACTIVATIONS.includes(raw.activation)
      ? raw.activation
      : null;
  const portalId =
    normalizedString(raw.portalId);
  const trigger =
    activation === 'on-portal-enter'
      ? null
      : normalizeWorldTriggerGeometry(
          raw.trigger
        );
  const action =
    normalizeWorldEventAction(
      raw.action
    );

  if (
    !sourceAreaId ||
    !activation ||
    !action ||
    (
      activation === 'on-portal-enter'
        ? !portalId
        : !trigger
    )
  ) {
    return null;
  }

  const repeatPolicy =
    VALID_REPEAT_POLICIES.includes(
      raw.repeatPolicy
    )
      ? raw.repeatPolicy
      : 'once';

  const event = {
    schemaVersion: WORLD_EVENT_SCHEMA_VERSION,
    id:
      normalizedString(raw.id) ??
      `world-event-${index + 1}`,
    enabled: raw.enabled !== false,
    sourceAreaId,
    activation,
    action,
    repeatPolicy
  };
  const label = normalizedString(raw.label);
  if (label) event.label = label.slice(0, 80);

  if (activation === 'on-portal-enter') {
    event.portalId = portalId;
  } else {
    event.trigger = trigger;
  }

  return Object.freeze(event);
}

export function normalizeWorldEvents(
  rawEvents = []
) {
  if (!Array.isArray(rawEvents)) {
    return Object.freeze([]);
  }

  const events = [];
  const seen = new Set();

  rawEvents.forEach((raw, index) => {
    const event =
      normalizeWorldEvent(raw, index);

    if (!event || seen.has(event.id)) {
      return;
    }

    seen.add(event.id);
    events.push(event);
  });

  return Object.freeze(events);
}

export function worldEventReferencesAreValid(
  areas,
  event,
  portals = []
) {
  if (!event) return false;

  const area = findWorldArea(
    areas,
    event.sourceAreaId
  );

  if (!area) return false;

  if (
    event.activation ===
      'on-portal-enter'
  ) {
    return Boolean(
      portals.find(
        (portal) =>
          portal.id ===
            event.portalId &&
          portal.targetAreaId ===
            event.sourceAreaId
      )
    );
  }

  return Boolean(
    resolveWorldTriggerPoint(
      area,
      event.trigger
    )
  );
}
