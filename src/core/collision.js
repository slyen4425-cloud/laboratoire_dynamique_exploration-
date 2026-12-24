import {circleIntersectsWorldObjectObstacleV1,sweptCircleIntersectsWorldObjectObstacleV1} from './world-object-contact-mask-v1.js';
import {interiorWallBlocksCircle} from '../world/interior-wall-model.js';
import {
  bridgeTraversalRect,
  worldObjectObstacleRect
} from '../world/world-object-model.js?rev=collision-boundary-worldobject-obstacles-v1-r2&bridge-axis-v55-deck-v70-rails-v71-contact-mask-20261202';
import {
  resolveWorldObjectPlacements
} from '../world/world-object-placement-model.js?rev=collision-boundary-worldobject-obstacles-v1-r2&bridge-axis-v55-deck-v70-rails-v71-contact-library-20261202';
import {
  clamp,
  circleFitsOrientedRect,
  circleIntersectsOrientedRect,
  circleIntersectsRect,
  circleIntersectsStroke,
  orientedLocalPoint,
  orientedWorldPoint,
  pointInOrientedRect
} from './geometry.js?rev=surface-traversal-replay-v1';
import {
  boxFitsWorldAreaBoundary,
  circleFitsWorldAreaBoundary
} from '../world/world-area-geometry.js?rev=collision-boundary-worldobject-obstacles-v1-r2';
import {
  defaultTraversalRuleRegistry,
  resolveBaseSurfaceFeature,
  resolveSurfaceTraversal
} from './surface-traversal.js?rev=surface-traversal-replay-v1&speed=terrain-family-speed-editor-v1';

import {isSculptNavigationBlocked,sculptNavigationNextBridgeId,sculptNavigationNextLayers} from './sculpt-navigation-collision.js?rev=sculpt-stairs-dynamic-height-v78-ramp-v77-hero-occlusion-20261202';
export {sculptNavigationNextBridgeId,sculptNavigationNextLayers};

const COLLISION_EPSILON = 1e-6;

export {
  circleFitsOrientedRect,
  circleIntersectsOrientedRect,
  circleIntersectsRect,
  circleIntersectsStroke,
  pointInOrientedRect
};

// Derived collision geometry for immutable Sculpt placements. The caller owns
// the cache lifetime and supplies the exact placement array + catalog identity.
// Mutable/legacy callers retain the original resolver path. Never persist this.
export function createWorldObjectCollisionCacheV1(){
  let source=null,catalog=null,rects=[],cells=new Map(),large=[];
  const size=128;
  function prepare(placements,definitions){
    if(source===placements&&catalog===definitions)return;
    const next=resolveWorldObjectPlacements(placements,definitions)
      .map(worldObjectObstacleRect).filter(Boolean);
    const grid=new Map(),overflow=[];
    for(const rect of next){
      const c=Math.abs(Math.cos(rect.rotation)),s=Math.abs(Math.sin(rect.rotation));
      const dx=(c*rect.length+s*rect.width)/2,dy=(s*rect.length+c*rect.width)/2;
      const x0=Math.floor((rect.x-dx-COLLISION_EPSILON)/size),x1=Math.floor((rect.x+dx+COLLISION_EPSILON)/size);
      const y0=Math.floor((rect.y-dy-COLLISION_EPSILON)/size),y1=Math.floor((rect.y+dy+COLLISION_EPSILON)/size);
      if(![x0,x1,y0,y1].every(Number.isSafeInteger)||(x1-x0+1)*(y1-y0+1)>64){overflow.push(rect);continue;}
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const key=x+':'+y;let bucket=grid.get(key);
        if(!bucket){bucket=[];grid.set(key,bucket);}bucket.push(rect);
      }
    }
    source=placements;catalog=definitions;rects=next;cells=grid;large=overflow;
  }
  return Object.freeze({
    intersects(placements,definitions,x,y,radius,origin=null){
      const swept=origin&&Number.isFinite(origin.x)&&Number.isFinite(origin.y);
      const hit=r=>swept?sweptCircleIntersectsWorldObjectObstacleV1(origin.x,origin.y,x,y,radius,r):circleIntersectsWorldObjectObstacleV1(x,y,radius,r);
      // No stale geometry for mutable callers. Official Sculpt placement arrays
      // and entries are frozen by normalizeWorldObjectPlacements.
      if(!Array.isArray(placements)||!Object.isFrozen(placements))
        return resolveWorldObjectPlacements(placements,definitions).some(o=>{
          const r=worldObjectObstacleRect(o);return r&&hit(r);
        });
      prepare(placements,definitions);
      const radiusAbs=Math.abs(radius);
      const fromX=swept?origin.x:x,fromY=swept?origin.y:y;
      const x0=Math.floor((Math.min(fromX,x)-radiusAbs-COLLISION_EPSILON)/size),x1=Math.floor((Math.max(fromX,x)+radiusAbs+COLLISION_EPSILON)/size);
      const y0=Math.floor((Math.min(fromY,y)-radiusAbs-COLLISION_EPSILON)/size),y1=Math.floor((Math.max(fromY,y)+radiusAbs+COLLISION_EPSILON)/size);
      if(![x0,x1,y0,y1].every(Number.isSafeInteger)||(x1-x0+1)*(y1-y0+1)>64)return rects.some(hit);
      if(large.some(hit))return true;
      for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
        const bucket=cells.get(cx+':'+cy);
        if(bucket?.some(hit))return true;
      }
      return false;
    },
    invalidate(){source=null;catalog=null;rects=[];cells=new Map();large=[];}
  });
}

export function isBlocked(
  world,
  entity,
  x,
  y,
  traversalRegistry = defaultTraversalRuleRegistry,
  collisionContext = {}
) {
  const boundaryFootprint =
    entity?.boundaryFootprint;
  const boundaryFits =
    boundaryFootprint &&
    typeof boundaryFootprint === 'object'
      ? boxFitsWorldAreaBoundary(
          world,
          x,
          y,
          boundaryFootprint
        )
      : circleFitsWorldAreaBoundary(
          world,
          x,
          y,
          entity.radius
        );

  if (!boundaryFits) {
    return true;
  }

  // Experimental relief is read only when its explicit lab context is supplied.
  // This leaves all existing 2D movement/collision paths unchanged.
  if (collisionContext?.sculptNavigation &&
      isSculptNavigationBlocked(collisionContext.sculptNavigation,entity,x,y))return true;

  // WorldArea wall segments are solid through this ONE Collision World path.
  // Renderer and editor cannot create independent hitboxes.
  if(interiorWallBlocksCircle(world?.walls,x,y,entity.radius))return true;

  for (const obstacle of Array.isArray(world.obstacles) ? world.obstacles : []) {
    if (circleIntersectsRect(x, y, entity.radius, obstacle)) {
      return true;
    }
  }

  const placements=world?.objects??[];
  const catalog=collisionContext?.objectCatalog??undefined;
  const cache=collisionContext?.objectCollisionCache;
  // Only actual Sculpt movement requests sweep from the current actor.
  // Static occupancy probes and all legacy 2D calls keep their semantics.
  const origin=collisionContext?.sweepDecorContact===true&&collisionContext?.sculptNavigation?entity:null;
  if(cache){
    if(cache.intersects(placements,catalog,x,y,entity.radius,origin))return true;
  }else{
    for(const object of resolveWorldObjectPlacements(placements,catalog)){
      const obstacle=worldObjectObstacleRect(object);
      if(obstacle&&(origin?sweptCircleIntersectsWorldObjectObstacleV1(origin.x,origin.y,x,y,entity.radius,obstacle):circleIntersectsWorldObjectObstacleV1(x,y,entity.radius,obstacle)))return true;
    }
  }

  // Models of the 3D view are wider than the native contacts: a WALKING actor
  // also stops at them. Never a static probe, so a position reached in 3D stays
  // valid in 2.5D, in a save or after a combat. An actor already inside a model
  // (the view has just changed) walks out freely.
  if(origin&&collisionContext.modelFootprints)for(const foot of collisionContext.modelFootprints){
    const reach=(foot.length+foot.width)/2+entity.radius+Math.abs(x-origin.x)+Math.abs(y-origin.y);
    if(Math.abs(x-foot.x)>reach||Math.abs(y-foot.y)>reach)continue;
    if(!circleIntersectsWorldObjectObstacleV1(origin.x,origin.y,entity.radius,foot)&&
      sweptCircleIntersectsWorldObjectObstacleV1(origin.x,origin.y,x,y,entity.radius,foot))return true;
  }

  const traversal = resolveSurfaceTraversal(
    world,
    entity,
    x,
    y,
    traversalRegistry,
    { padding: entity.radius }
  );

  return traversal.passable !== true;
}

export function resolveBridgeGuidedPosition(
  world,
  entity,
  targetX,
  targetY,
  traversalRegistry = defaultTraversalRuleRegistry,
  collisionContext = {}
) {
  const targetFeature = resolveBaseSurfaceFeature(
    world,
    targetX,
    targetY,
    entity.radius
  );

  if (!targetFeature || targetFeature.kind === 'base') {
    return null;
  }

  for (const object of resolveWorldObjectPlacements(
    world?.objects ?? [],
    collisionContext?.objectCatalog ??
      undefined
  )) {
    if (
      object.kind !== 'bridge' ||
      object.traversal?.enabled !== true ||
      !(object.traversal.overridesSurfaceFeatureIds ?? []).includes(
        targetFeature.id
      )
    ) {
      continue;
    }

    const passage = bridgeTraversalRect(object);
    if (!passage) continue;

    const local = orientedLocalPoint(
      targetX,
      targetY,
      passage
    );
    const halfLength = passage.length / 2;
    const halfWidth = passage.width / 2;
    const assistMargin =
      passage.width * object.traversal.edgeAssistRatio;

    if (
      Math.abs(local.x) > halfLength + COLLISION_EPSILON ||
      Math.abs(local.y) >
        halfWidth + assistMargin + COLLISION_EPSILON
    ) {
      continue;
    }

    const guided = orientedWorldPoint(
      local.x,
      clamp(local.y, -halfWidth, halfWidth),
      passage
    );

    if (
      !isBlocked(
        world,
        entity,
        guided.x,
        guided.y,
        traversalRegistry,
        collisionContext
      )
    ) {
      return guided;
    }
  }

  return null;
}
