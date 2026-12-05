export function createPlacedMapActorView(
  placement,
  resolveActorDefinition
) {
  if (
    !placement ||
    typeof placement !== 'object' ||
    typeof resolveActorDefinition !==
      'function'
  ) {
    return null;
  }

  const definition =
    resolveActorDefinition(
      placement.actorDefinitionId
    );

  if (!definition?.mapVisual) {
    return null;
  }

  return Object.freeze({
    id: placement.id,
    actorDefinitionId:
      placement.actorDefinitionId,
    x: placement.x,
    y: placement.y,
    facingX:
      placement.facingX === -1
        ? -1
        : 1,
    directionX:Number.isFinite(placement.directionX)?placement.directionX:0,
    directionY:Number.isFinite(placement.directionY)?placement.directionY:1,
    moving: placement.moving===true,
    visualScale: Number.isFinite(placement.visualScale)?placement.visualScale:1,
    mapVisual: (placement.visualView==='back'
      ?definition.mapVisualByView?.back:null)??definition.mapVisual
  });
}
