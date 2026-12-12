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

  const mapVisual=(placement.visualView==='back'
    ?definition.mapVisualByView?.back:null)??definition.mapVisual;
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
    ...(Number.isFinite(placement.directionX)&&Number.isFinite(placement.directionY)?{directionX:placement.directionX,directionY:placement.directionY}:{}),
    moving: placement.moving===true,
    visualScale: Number.isFinite(placement.visualScale)?placement.visualScale:1,
    mapVisual: placement.visualShadow?Object.freeze({...mapVisual,shadow:placement.visualShadow}):mapVisual
  });
}
