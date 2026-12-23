import {
  findWorldArea
} from './world-area-model.js?rev=world-event-message-v1';
import {
  resolveWorldTriggerPoint,
  worldTriggerContainsPoint
} from './world-trigger-geometry.js?rev=world-event-message-v1';

function freezeIntent(event) {
  return Object.freeze({
    eventId: event.id,
    action: event.action
  });
}

function eligible(event, consumedIds) {
  return (
    event?.enabled === true &&
    !(
      event.repeatPolicy === 'once' &&
      consumedIds.has(event.id)
    )
  );
}

export function createWorldEventController(
  worldDocument,
  {
    // A play session may own the memory of what already happened.
    consumedIds = new Set(),
    // A fight stays armed until the host confirms it was won.
    consumesOnTrigger = () => true
  } = {}
) {
  let insideOnEnter = new Set();
  let lastViaPortalId = null;

  function eventPoint(
    currentAreaId,
    event
  ) {
    if (
      !event ||
      event.sourceAreaId !== currentAreaId
    ) {
      return null;
    }

    const area =
      findWorldArea(
        worldDocument?.areas,
        currentAreaId
      );

    if (!area) return null;

    return resolveWorldTriggerPoint(
      area,
      event.trigger
    );
  }

  function consumeIfNeeded(event) {
    if (
      event.repeatPolicy === 'once' &&
      consumesOnTrigger(event)
    ) {
      consumedIds.add(event.id);
    }
  }

  function step({
    currentAreaId,
    viaPortalId = null,
    entity
  } = {}) {
    const nextInside =
      new Set();
    let intent = null;

    const portalEdge =
      viaPortalId &&
      viaPortalId !==
        lastViaPortalId
        ? viaPortalId
        : null;

    lastViaPortalId =
      viaPortalId ?? null;

    if (portalEdge) {
      for (
        const event of
        worldDocument?.events ?? []
      ) {
        if (
          event.activation !==
            'on-portal-enter' ||
          event.sourceAreaId !==
            currentAreaId ||
          event.portalId !==
            portalEdge ||
          !eligible(
            event,
            consumedIds
          )
        ) {
          continue;
        }

        consumeIfNeeded(event);
        return freezeIntent(event);
      }
    }

    for (
      const event of
      worldDocument?.events ?? []
    ) {
      if (
        event.activation !== 'on-enter' ||
        event.sourceAreaId !== currentAreaId
      ) {
        continue;
      }

      const point =
        eventPoint(
          currentAreaId,
          event
        );
      const inside =
        Boolean(
          point &&
          worldTriggerContainsPoint(
            entity,
            point
          )
        );

      if (inside) {
        nextInside.add(event.id);
      }

      if (
        !intent &&
        inside &&
        !insideOnEnter.has(event.id) &&
        eligible(
          event,
          consumedIds
        )
      ) {
        consumeIfNeeded(event);
        intent =
          freezeIntent(event);
      }
    }

    insideOnEnter =
      nextInside;

    return intent;
  }

  function peekInteractable({
    currentAreaId,
    entity
  } = {}) {
    for (
      const event of
      worldDocument?.events ?? []
    ) {
      if (
        event.activation !==
          'on-interact' ||
        event.sourceAreaId !==
          currentAreaId ||
        !eligible(
          event,
          consumedIds
        )
      ) {
        continue;
      }

      const point =
        eventPoint(
          currentAreaId,
          event
        );

      if (
        point &&
        worldTriggerContainsPoint(
          entity,
          point
        )
      ) {
        return freezeIntent(
          event
        );
      }
    }

    return null;
  }

  function interact(context = {}) {
    const intent =
      peekInteractable(context);

    if (!intent) return null;

    const event =
      (worldDocument?.events ?? [])
        .find(
          (entry) =>
            entry.id ===
            intent.eventId
        );

    if (!event) return null;

    consumeIfNeeded(event);
    return intent;
  }

  return Object.freeze({
    step,
    peekInteractable,
    interact,
    // After a fight the hero is still standing in the zone: not a new entry.
    markInside(eventId) {
      insideOnEnter.add(eventId);
    },
    isConsumed(eventId) {
      return consumedIds.has(
        eventId
      );
    }
  });
}
