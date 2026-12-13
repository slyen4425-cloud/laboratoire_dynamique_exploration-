import {sculptObjectWaterImmersionV1} from '../world/world-object-immersion-v1.js';
import {worldObjectImmersionOffsetV1} from './world-object-immersion-renderer-v1.js';
import {worldObjectDrawDepthV1} from './world-object-depth-v1.js';
import {sculptCameraProject,sculptInteriorBillboardKindV1} from './sculpt-camera-projection.js';
// Visual-only hit testing for the SAME resolved WorldObject rectangles
// used by the sculpt renderer. Never creates a gameplay collision shape.
import {sculptHeightAt,sculptWalkableHillAtV1,sculptWalkableHillV1,sculptSphereDisplacementAt} from '../world/sculpt-height-model.js';
import {worldObjectBaseDimensions} from '../world/world-object-model.js?rev=sculpt-bridge-dimensions-v63-deck-v70-rails-v71';
import {sculptBridgeDeckHeight} from '../core/sculpt-navigation-collision.js?rev=sculpt-bridge-crossing-v60-deck-v70-rails-v71';
import {sculptStairCorridor,sculptStairArtFrame} from '../core/sculpt-stair-traversal.js?rev=natural-ramp-v77';
import {resolveWorldObjectPlacements} from '../world/world-object-placement-model.js?rev=deck-v70-rails-v71-ramp-v77';
import {objectDefinitionCatalogV1} from '../objects/object-definition-catalog.js?rev=deck-v70-rails-v71-ramp-v77';
import {sculptBridgeDeckArtShift,sculptBridgeUsesDeckArtAnchor} from './sculpt-bridge-deck-layers.js?rev=sculpt-bridge-deck-anchor-v67';

// The projected surface is shared by ordinary object authoring and sprite feet.
export function sculptObjectSurfaceLevel(terrain,col,row){
  if(!terrain||col<0||row<0||col>=terrain.width||row>=terrain.height)return 0;
  return Math.max(sculptHeightAt(terrain,col,row),terrain.waterLevels?.[row*terrain.width+col]??-1);
}
// The continuous hill profile is monotonic under the native projection
// because its maximum slope is < 1. Invert only opt-in hills; leave the
// existing cell/water/cliff picker untouched elsewhere.
export function sculptWalkableSurfaceHitV1(terrain,{x,y},{tileWidth=28,tileHeight=21,rise=18}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 for(const f of terrain?.spheres??[]){
  if(!sculptWalkableHillV1(f)||Math.abs(x-f.x)>=f.radius)continue;
  const half=Math.sqrt(f.radius*f.radius-(x-f.x)**2);
  let lo=f.y-half,hi=f.y+half;
  if(y<lo-f.baseLevel*rise||y>hi-f.baseLevel*rise)continue;
  for(let i=0;i<24;i++){
   const mid=(lo+hi)/2;
   const projected=mid-(f.baseLevel+sculptSphereDisplacementAt(terrain,x,mid))*rise;
   if(projected<y)lo=mid;else hi=mid;
  }
  const worldY=(lo+hi)/2;
  return {x:Math.floor(x/tileWidth),y:Math.floor(worldY/tileHeight),
   level:f.baseLevel+sculptSphereDisplacementAt(terrain,x,worldY),worldY};
 }
 return null;
}
export function sculptObjectSurfaceCellAtPoint(terrain,{x,y},{tileWidth=28,tileHeight=21,rise=18}={}){
  const hill=sculptWalkableSurfaceHitV1(terrain,{x,y},{tileWidth,tileHeight,rise});
  if(hill)return hill;
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const col=Math.floor(x/tileWidth);
  if(col<0||col>=terrain.width)return null;
  for(let row=terrain.height-1;row>=0;row--){
    const level=sculptObjectSurfaceLevel(terrain,col,row);
    const top=row*tileHeight-level*rise;
    if(y>=top&&y<top+tileHeight)return {x:col,y:row,level};
  }
  return null;
}
export function sculptObjectVisualRect(object,terrain,{tileWidth=28,tileHeight=21,rise=18}={}){
  const t=object.transform;
  // Shared canonical dimensions: Bridge baseSize.length is the long axis,
  // baseSize.width the short axis. An older UI shortcut used width TWICE,
  // creating a square sprite on top of a rectangular collision corridor.
  const base=worldObjectBaseDimensions(object);
  // A vertical 2.5D bridge is authored as a VERTICAL image, while the
  // canonical WorldObject bridge geometry has X=length and Y=width.
  // Transpose only the visual rectangle for this authored bitmap variant;
  // the physical deck keeps length scaleX, width scaleY, and its 90° axis.
  // Horizontal / diagonals / historic bridge artwork stays unchanged.
  const verticalBridgeArt=object.kind==='bridge'&&
    (object.visual?.bridgeArtOrientation==='vertical'||object.visual?.assetId?.includes('_2p5d.vertical.')===true);
  const col=Math.floor(t.x/tileWidth),row=Math.floor(t.y/tileHeight);
  const groundLevel=terrain&&col>=0&&row>=0&&col<terrain.width&&row<terrain.height
    ?sculptHeightAt(terrain,col,row):0;
  // The anchor for the 2.5D bridge image is its DECK, not the riverbed below.
  // Its true walkable support altitude already belongs to canonical WorldObject
  // navigation; reuse it read-only. Other object types retain exact V44 anchor.
  const bridgeDeck=terrain&&sculptBridgeUsesDeckArtAnchor(object)
    ?sculptBridgeDeckHeight(terrain,[object],t.x,t.y,
      {cellWidth:tileWidth,cellHeight:tileHeight}):null;
  const structural=['bridge','stairs','ramp'].includes(object.kind);
  const slopeLevel=!structural&&sculptWalkableHillAtV1(terrain,t.x,t.y)?sculptSphereDisplacementAt(terrain,t.x,t.y):0;
  const level=bridgeDeck??(structural?groundLevel:sculptObjectSurfaceLevel(terrain,col,row));
  // The stair picture must actually REACH the upper platform on screen.
  // Vertical world distance is the full footprint; rise adds only its
  // projected altitude, read from the same corridor as Collision World.
  const stair=terrain&&(object.kind==='stairs'||object.kind==='ramp')
    ?sculptStairCorridor(terrain,object,{cellWidth:tileWidth,cellHeight:tileHeight}):null;
  // The oblique staircase WEBP is already painted in 2.5D perspective.
  // Applying the terrain rise again to its image stretches it abruptly as
  // soon as its physical corridor becomes valid. Keep its authored proportions.
  // The V78 front/side presentation remains unchanged.
  const artFrame=sculptStairArtFrame(object);
  const stairLift=stair&&!artFrame?(stair.topLevel-stair.bottomLevel)*rise:0;
  const width=verticalBridgeArt?(base?.height??80)*t.scaleY:(base?.width??80)*t.scaleX;
  const height=(verticalBridgeArt?(base?.width??80)*t.scaleX:(base?.height??80)*t.scaleY)+stairLift;
  return Object.freeze({
    x:t.x,y:t.y-(level+slopeLevel)*rise,width,height,
    // Use the very same foot anchor as the canonical staircase corridor.
    // No independent visual or navigation axis is reconstructed here.
    ...(artFrame?{stairArtVariant:artFrame.variant,
      stairArtFootOffsetX:artFrame.footOffsetX,
      stairArtFootOffsetY:artFrame.footOffsetY}:{}),
    angle:(t.rotationDeg??0)*Math.PI/180
  });
}
export function findSculptVisualObjectAtPoint(placements,terrain,{x,y},{
  zoom=1,paddingPx=9,catalog=objectDefinitionCatalogV1,interiorView=null
}={}){
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const padding=Math.min(22,Math.max(5,paddingPx/Math.max(.2,zoom)));
  const objects=resolveWorldObjectPlacements(placements,catalog);
  // Painter's order: the last (largest Y) intersected sprite owns this pixel.
  let found=null,depth=-Infinity;
  for(const object of objects){
    const rect=sculptObjectVisualRect(object,terrain);
    const upright=!!interiorView&&sculptInteriorBillboardKindV1(object.kind);
    const delta=upright?sculptCameraProject(interiorView,x-rect.x,y-rect.y):{x:x-rect.x,y:y-rect.y};
    const dx=delta.x,dy=delta.y;
    const cos=Math.cos(rect.angle),sin=Math.sin(rect.angle);
    const localX=dx*cos+dy*sin,localY=-dx*sin+dy*cos;
    // V67: bridge artwork is intentionally deck-centered in its visual
    // adapter, not centered in the PNG bounds; selection must use exactly
    // that same visible anchor, without changing any WorldObject transform.
    const deckShift=sculptBridgeDeckArtShift(rect,object);
    const perspectiveStair=Number.isFinite(rect.stairArtFootOffsetX);
    const localCenterX=perspectiveStair?(object.transform.flipX===true?1:-1)*
      rect.stairArtFootOffsetX:0;
    const localCenterY=perspectiveStair?-rect.height*.5+rect.stairArtFootOffsetY:
      upright||deckShift>0?deckShift-rect.height*.5:0;
    const immersion=sculptObjectWaterImmersionV1(object,terrain);
    const offset=immersion?worldObjectImmersionOffsetV1(immersion.settings,rect.height,0,rect.angle,false):{x:0,y:0};
    const immersionCenterY=immersion?-rect.height/2:localCenterY;
    if(Math.abs(localX-localCenterX-offset.x)>rect.width/2+padding||
       Math.abs(localY-immersionCenterY-offset.y)>rect.height/2+padding)continue;
    if(worldObjectDrawDepthV1(object)>=depth){found=object;depth=worldObjectDrawDepthV1(object);}
  }
  return found;
}
