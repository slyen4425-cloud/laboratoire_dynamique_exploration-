// Optional sculpt laboratory collision adapter. The Collision World remains the
// authority: it calls this pure geometry check through collisionContext only.
// Never persist this preview adapter in WorldDocument or a gameplay save.
import {SCULPT_TERRAIN_MAX_LEVEL,sculptHeightAt,sculptWaterAt,sculptSphereAt,
  sculptSphereDisplacementAt,sculptWalkableHillV1} from '../world/sculpt-height-model.js?rev=sphere-frustum-v76-r9';
import {bridgeTraversalRect} from '../world/world-object-model.js?rev=sculpt-bridge-crossing-v55-deck-v70-rails-v71';
import {sculptPassageMaskBlocksV1,sculptBridgeSupportFitsV2,sculptBridgeHasPhysicalSectionsV2} from './sculpt-object-passage-mask-v1.js';
import {orientedLocalPoint} from './geometry.js';
import {sculptStairCorridor,sculptStairLocal,sculptStairAt,sculptStairSupportGeometry} from './sculpt-stair-traversal.js?rev=natural-ramp-v77';

// V75: a heightfield cell boundary is a sheer CLIFF unless a later explicit
// world-owned ramp/stair authoring contract permits it. Never guess a walkable
// slope from camera projection or the softened cliff sprite. Bridges retain
// their existing separate carried-deck rule; flying still bypasses cliffs.
export const SCULPT_NAVIGATION_PROBE_DEFAULTS=Object.freeze({
  cellWidth:28,cellHeight:21,projectionRise:18,maxStepUp:0,maxStepDown:0
});
const finitePositive=(n,f)=>Number.isFinite(n)&&n>0?n:f;
// Read-only index over SculptTerrain's optional authored navigation mask.
// The SAME swept Collision World route remains the sole movement authority.
const manualBlockIndex=new WeakMap();
const manualAllowIndex=new WeakMap();
export function sculptNavigationCellAllowed(terrain,col,row){
  if(!terrain?.navigationAllowedCells?.length||col<0||row<0||col>=terrain.width||row>=terrain.height)return false;
  let cells=manualAllowIndex.get(terrain);
  if(!cells){cells=new Set(terrain.navigationAllowedCells);manualAllowIndex.set(terrain,cells);}
  return cells.has(row*terrain.width+col);
}
function navigationBlockAt(terrain,x,y,radius,cellWidth,cellHeight){
  const ids=terrain?.navigationBlockedCells;
  if(!ids?.length)return null;
  let cells=manualBlockIndex.get(terrain);
  if(!cells){cells=new Set(ids);manualBlockIndex.set(terrain,cells);}
  const w=finitePositive(cellWidth,28),h=finitePositive(cellHeight,21),r=Math.max(0,radius);
  const left=Math.max(0,Math.floor((x-r)/w));
  const right=Math.min(terrain.width-1,Math.floor((x+r)/w));
  const top=Math.max(0,Math.floor((y-r)/h));
  const bottom=Math.min(terrain.height-1,Math.floor((y+r)/h));
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
    if(!cells.has(row*terrain.width+col))continue;
    const dx=Math.max(col*w-x,0,x-(col+1)*w);
    const dy=Math.max(row*h-y,0,y-(row+1)*h);
    if(dx*dx+dy*dy>r*r+1e-8)continue;
    return {col,row,distance:Math.hypot(x-(col+.5)*w,y-(row+.5)*h)};
  }
  return null;
}

export function sculptNavigationSample(terrain,x,y,{
  cellWidth=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellWidth,
  cellHeight=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellHeight
}={}){
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const w=finitePositive(cellWidth,28),h=finitePositive(cellHeight,21);
  const col=Math.floor(x/w),row=Math.floor(y/h);
  if(col<0||row<0||col>=terrain.width||row>=terrain.height)return null;
  return Object.freeze({col,row,level:sculptHeightAt(terrain,col,row),
    waterDepth:sculptWaterAt(terrain,col,row)});
}

// R2 (Pixel): the raised north-facing terrain CAP is drawn at
// y = row * cellHeight - height * projectionRise. On a lower approach, the
// actor's foot is drawn at y - lowerHeight * projectionRise. Checking only
// floor(row) lets a walker advance *under the cap* for several ground cells,
// appearing to descend onto a cliff even while the old boundary test is GREEN.
// This is a read-only, world-height-derived cliff footprint owned by Collision
// World, not an alpha test, duplicate mesh or camera-specific rule.
export function sculptNorthCliffProjectionBlock(terrain,x,y,{
  cellWidth=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellWidth,
  cellHeight=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellHeight,
  projectionRise=SCULPT_NAVIGATION_PROBE_DEFAULTS.projectionRise,
  radius=0
}={}){
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const w=finitePositive(cellWidth,28),h=finitePositive(cellHeight,21);
  const rise=Number.isFinite(projectionRise)&&projectionRise>0?projectionRise:0;
  if(rise===0)return null;
  const here=sculptNavigationSample(terrain,x,y,{cellWidth:w,cellHeight:h});
  if(!here)return null;
  const rad=Math.max(0,Number(radius)||0);
  // Levels may reach 16; a seven-level lookahead missed tall Pixel walls.
  const reach=SCULPT_TERRAIN_MAX_LEVEL*rise+rad;
  const lastRow=Math.min(terrain.height-1,Math.floor((y+reach)/h)+1);
  const fromCol=Math.max(0,Math.floor((x-rad)/w));
  const toCol=Math.min(terrain.width-1,Math.floor((x+rad)/w));
  for(let row=here.row+1;row<=lastRow;row++){
    const bankY=row*h;
    if(bankY>y+reach+1e-6)break;
    for(let col=fromCol;col<=toCol;col++){
      const upper=sculptHeightAt(terrain,col,row);
      if(upper<=here.level||upper<=sculptHeightAt(terrain,col,row-1))
        continue; // only an actually exposed northern cliff face
      const visibleStart=bankY-(upper-here.level)*rise;
      // An actor on the LOWER floor cannot enter the space visibly occupied
      // by a higher cap. A high-floor actor remains free on its own plateau.
      if(y+rad>=visibleStart-1e-6 && y-rad<bankY)
        return Object.freeze({kind:'cliff-projection',col,row,
          from:here.level,to:upper,delta:upper-here.level,limit:0});
    }
  }
  return null;
}

// Physical cliff edges are solid for the hero's entire CIRCLE, not only its
// centre. The continuous world-X/Y footprint comes from canonical height cells
// and the existing Collision World; there is no sprite-alpha collision or
// secondary hitbox in the renderer. Used only outside approved bridge/stair
// corridors and never for flying locomotion.
export function sculptCliffEdgeFootprintBlock(terrain,x,y,{
  cellWidth=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellWidth,
  cellHeight=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellHeight,
  radius=0,maxStepUp=SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepUp,
  maxStepDown=SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepDown
}={}){
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const w=finitePositive(cellWidth,28),h=finitePositive(cellHeight,21);
  const rad=Math.max(0,Number(radius)||0);
  if(rad<=0)return null;
  const here=sculptNavigationSample(terrain,x,y,{cellWidth:w,cellHeight:h});
  if(!here)return null;
  const up=Math.max(0,Number(maxStepUp)||0),down=Math.max(0,Number(maxStepDown)||0);
  const fromCol=Math.max(0,Math.floor((x-rad)/w));
  const toCol=Math.min(terrain.width-1,Math.floor((x+rad)/w));
  const fromRow=Math.max(0,Math.floor((y-rad)/h));
  const toRow=Math.min(terrain.height-1,Math.floor((y+rad)/h));
  let result=null;
  for(let row=fromRow;row<=toRow;row++)for(let col=fromCol;col<=toCol;col++){
    if(col===here.col&&row===here.row)continue;
    const level=sculptHeightAt(terrain,col,row),delta=level-here.level;
    if((delta>=0&&delta<=up)||(delta<=0&&-delta<=down))continue;
    const left=col*w,right=(col+1)*w,top=row*h,bottom=(row+1)*h;
    const dx=Math.max(left-x,0,x-right),dy=Math.max(top-y,0,y-bottom);
    const penetration=rad-Math.hypot(dx,dy);
    if(penetration<=1e-6)continue; // tangency is walkable
    if(!result||penetration>result.penetration)
      result=Object.freeze({kind:'cliff-edge',col,row,from:here.level,to:level,
        delta:Math.abs(delta),penetration,limit:delta>0?up:down});
  }
  return result;
}

// East-facing canonical cliff strips are only about three drawn pixels wide
// but can extend many rows upscreen when the plateau reaches level 16. A
// low-floor actor approaching from the right must not enter that visible rock
// at its lateral endpoint. Test the projected FOOT against the actual
// high/low height cells, bounded to nearby columns and the maximum 16-level
// rise. This never modifies the world heightmap or saved positions.
export function sculptEastCliffProjectionBlock(terrain,x,y,{
  cellWidth=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellWidth,
  cellHeight=SCULPT_NAVIGATION_PROBE_DEFAULTS.cellHeight,
  projectionRise=SCULPT_NAVIGATION_PROBE_DEFAULTS.projectionRise,
  radius=0,maxStepUp=SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepUp,
  maxStepDown=SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepDown
}={}){
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const w=finitePositive(cellWidth,28),h=finitePositive(cellHeight,21);
  const rise=Number.isFinite(projectionRise)&&projectionRise>0?projectionRise:0;
  const rad=Math.max(0,Number(radius)||0);
  if(!rise||!rad)return null;
  const here=sculptNavigationSample(terrain,x,y,{cellWidth:w,cellHeight:h});
  if(!here)return null;
  const footY=y-here.level*rise;
  const fromCol=Math.max(0,Math.floor((x-rad)/w)-1);
  const toCol=Math.min(terrain.width-2,Math.floor((x+rad)/w));
  const fromRow=Math.max(0,here.row-1);
  const toRow=Math.min(terrain.height-1,
    here.row+Math.ceil(SCULPT_TERRAIN_MAX_LEVEL*rise/h)+1);
  const threshold=Math.max(0,Number(maxStepUp)||0,Number(maxStepDown)||0);
  for(let col=fromCol;col<=toCol;col++){
    const borderX=(col+1)*w;
    if(x<borderX||x-rad>=borderX)continue;
    for(let row=fromRow;row<=toRow;row++){
      const upper=sculptHeightAt(terrain,col,row),lower=sculptHeightAt(terrain,col+1,row);
      if(upper-lower<=threshold||here.level>lower)continue;
      const top=(row+1)*h-upper*rise,bottom=(row+1)*h-lower*rise;
      if(footY+rad<top||footY-rad>=bottom)continue;
      const verticalDepth=Math.min(footY+rad-top,bottom-footY+rad);
      return Object.freeze({kind:'cliff-projection',orientation:'east',col,row,
        from:here.level,to:upper,delta:upper-lower,limit:0,
        borderX,footY,top,bottom,verticalDepth});
    }
  }
  return null;
}

// V76 R9: ground characters must not visually walk INSIDE the lifted top
// of a hill when their actual coordinates remain behind its circular foot.
// This is a read-only, height-model-derived OCCLUSION footprint, analogous to
// the validated V75 projected north cliff gate above. It is not pixel alpha,
// and it never creates a second geometry, movement or collision authority.
export function sculptSphereProjectionBlock(terrain,x,y,{
  cellWidth=28,cellHeight=21,projectionRise=18,radius=0
}={}){
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y)||
     !(projectionRise>0))return null;
  const ground=sculptNavigationSample(terrain,x,y,{cellWidth,cellHeight});
  if(!ground)return null;
  const bodyRadius=Math.max(0,Number(radius)||0);
  for(const hill of terrain.spheres??[]){
    if(hill.kind!=='hill'||hill.height<=0||ground.level!==hill.baseLevel||sculptWalkableHillV1(hill))continue;
    const dx=x-hill.x,absX=Math.abs(dx);
    if(absX>hill.radius+bodyRadius)continue;
    // R12: at the eastern/western hairline the sphere projects less than
    // the actor's own radius; that is NOT an occluding northern face.
    // Physical circular collision remains authoritative at that boundary.
    if(absX>=hill.radius-Math.max(1,bodyRadius))continue;
    const insideX=hill.x+Math.sign(dx||1)*Math.min(absX,hill.radius-1e-5);
    const width=Math.sqrt(Math.max(0,hill.radius*hill.radius-
      (insideX-hill.x)*(insideX-hill.x)));
    const northEdge=hill.y-width;
    // The character is physically on LOW GROUND north of the circular foot.
    // Physically entering the foot is already blocked by sculptSphereAt.
    if(y-bodyRadius>=northEdge+1e-6)continue;
    const base=hill.baseLevel*projectionRise;
    const projectedFoot=y-ground.level*projectionRise;
    let upper=Infinity;
    // The shape is smooth and capped at seven levels. These inexpensive
    // deterministic probes sample the CANONICAL elevation profile, not art.
    for(let i=0;i<=18;i++){
      const worldY=northEdge+(2*width*i/18);
      const level=sculptSphereDisplacementAt(terrain,insideX,worldY);
      upper=Math.min(upper,worldY-base-level*projectionRise);
    }
    // Also sample the exact rear lip of the flat plateau/frustum.
    const summit=hill.summitRatio??0;
    if(summit>0&&summit<1){
      const capR=hill.radius*summit;
      if(Math.abs(insideX-hill.x)<capR){
        const lipY=hill.y-Math.sqrt(capR*capR-
          (insideX-hill.x)*(insideX-hill.x));
        upper=Math.min(upper,lipY-base-hill.height*projectionRise);
      }
    }
    const depth=projectedFoot-upper;
    // R11: the actor is wider on screen than a mathematical foot point.
    // A small clearance around the raised silhouette prevents the remaining
    // apparent overlap without growing its canonical physical circle.
    // Bounded by 4 world pixels, so no large invisible obstacle is added.
    const spriteClearance=Math.min(4,bodyRadius*.6);
    if(depth>=-bodyRadius-spriteClearance&&projectedFoot<
      northEdge-base+bodyRadius+spriteClearance+1e-6)
      return Object.freeze({kind:'sphere-projection',id:hill.id,
        variant:hill.kind,depth,centerX:hill.x,limit:0});
  }
  return null;
}

// V76 R12: a player already ON the safely flat inner summit can walk
// across that plateau. Its access is still impossible from ground without an
// authored ramp/bridge; round domes and sloping frustum sides remain blocked.
export function sculptSphereSupportedSummit(terrain,x,y,radius=0){
  if(!terrain||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const actorRadius=Math.max(0,Number(radius)||0);
  return (terrain.spheres??[]).find(h=>
    h.kind==='hill'&&(h.summitRatio??0)>0&&
    Math.hypot(x-h.x,y-h.y)<=h.radius*h.summitRatio-actorRadius-1e-6)??null;
}

// Canonical Bridge corridor is the only authority for allowing walking above
// authored sculpt water. It is supplied from resolved WorldObject definitions;
// neither image alpha nor rounded hill pixels decide traversal.
export function sculptBridgeDeckAt(bridges=[],x,y,radius=0){
  for(const bridge of bridges){
    const corridor=bridgeTraversalRect(bridge);
    if(corridor&&sculptBridgeSupportFitsV2(bridge,corridor,x,y,radius))return corridor;
  }
  return null;
}
// Two actual dry bridgeheads are required before a bridge may override a
// large depth step. The old V55 water-only gate still blocks dry ravines.
// Using the WorldObject corridor prevents pixels from granting locomotion.
export function sculptBridgeBankHeights(terrain,corridor,{cellWidth=28,cellHeight=21}={}){
  if(!terrain||!corridor)return null;
  const heights=[];
  for(const direction of [-1,1]){
    let land=null;
    for(const fraction of [.50,.56,.62,.68]){
      const px=corridor.x+direction*Math.cos(corridor.rotation)*corridor.length*fraction;
      const py=corridor.y+direction*Math.sin(corridor.rotation)*corridor.length*fraction;
      const sample=sculptNavigationSample(terrain,px,py,{cellWidth,cellHeight});
      if(sample&&sample.waterDepth===0){land=sample.level;break;}
    }
    if(land===null)return null;
    heights.push(land);
  }
  return Object.freeze(heights);
}
export function sculptBridgeDeckHeight(terrain,bridges=[],x,y,options={}){
  const corridor=sculptBridgeDeckAt(bridges,x,y,0);
  if(!corridor)return null;
  const heights=sculptBridgeBankHeights(terrain,corridor,options);
  return heights?Math.max(...heights):null;
}
// A bridge has TWO physical layers at the same X/Y: ground below and a
// supported deck above. Only the Exploration movement owner persists the deck
// identifier, after Collision World has accepted the whole swept movement.
// Merely standing below the sprite never mounts the deck.
function bridgeCarrier(bridges,id){
  if(!id)return null;
  const bridge=bridges.find(candidate=>candidate.id===id);
  const corridor=bridge&&bridgeTraversalRect(bridge);
  return corridor?{bridge,corridor}:null;
}
function bridgeCarrierAt(bridges,x,y,radius){
  for(const bridge of bridges){
    const corridor=bridgeTraversalRect(bridge);
    if(corridor&&sculptBridgeSupportFitsV2(bridge,corridor,x,y,radius))
      return {bridge,corridor};
  }
  return null;
}
function bridgeEndGate(corridor,x,y,radius,cellWidth,cellHeight){
  const local=orientedLocalPoint(x,y,corridor);
  const margin=Math.max(radius+2,Math.min(cellWidth,cellHeight));
  return Math.abs(local.x)>=corridor.length/2-margin &&
    Math.abs(local.y)<=corridor.width/2-radius+1e-6;
}
function bridgeLongitudinal(corridor,dx,dy){
  const along=Math.abs(dx*Math.cos(corridor.rotation)+dy*Math.sin(corridor.rotation));
  const side=Math.abs(dy*Math.cos(corridor.rotation)-dx*Math.sin(corridor.rotation));
  return along>1e-8&&along>=side*.85;
}
// Native 2.5D rail geometry is tied to the SAME traversal rectangle, not
// Z sorting or sprite paint. It also guards approaches before boarding.
// A genuinely lower floor remains a separate walkable layer.
function nativeBridgeRails(terrain,bridges,options){
  return bridges.filter(b=>!b.navigationOnly&&!b.passageProfile&&
    (b.visual?.bridgeDeckAnchor===true||b.visual?.assetId?.includes('_2p5d.'))&&
    b.traversal?.widthRatio>0&&b.traversal.widthRatio<.8).map(bridge=>{
      const corridor=bridgeTraversalRect(bridge);
      if(!corridor)return null;
      const banks=sculptBridgeBankHeights(terrain,corridor,options);
      if(!banks)return null;
      const half=corridor.width/2;
      const thickness=Math.min(corridor.width*.5,(corridor.width/bridge.traversal.widthRatio-corridor.width)/2);
      // End access belongs to the land, not to the rectangular rail strip.
      // Keep rail guards in the central span; do not extend the collision
      // radius beyond the physical approach gates.
      const railHalfLength=Math.max(0,corridor.length/2-Math.max(options.cellHeight,corridor.width*.5));
      return {bridge,corridor,banks,half,thickness,railHalfLength};
    }).filter(Boolean);
}
function bridgeRailPenetration(p,rail,radius){
  if(Math.abs(p.x)>rail.railHalfLength+radius)return 0;
  const side=Math.abs(p.y),lo=rail.half-radius,hi=rail.half+rail.thickness+radius;
  return side>lo+1e-6&&side<hi-1e-6?Math.min(side-lo,hi-side,rail.railHalfLength+radius-Math.abs(p.x)):0;
}
function nativeBridgeRailBlocked(rail,from,to,previous,sample,radius,maxStepUp){
  const a=orientedLocalPoint(from.x,from.y,rail.corridor);
  const b=orientedLocalPoint(to.x,to.y,rail.corridor);
  const bank=rail.banks[b.x<0?0:1];
  if(Math.max(previous.level,sample.level)<bank-maxStepUp)return false;
  if(rail.railHalfLength<=0)return false;
  const prior=bridgeRailPenetration(a,rail,radius),next=bridgeRailPenetration(b,rail,radius);
  // An old save that starts intersecting a rail can retreat, but cannot
  // cross it from one side to the other.
  if(prior>0&&next<prior-1e-6&&Math.sign(a.y)===Math.sign(b.y)){
    const middle=rail.half+rail.thickness/2;
    if((Math.abs(a.y)-middle)*(Math.abs(b.y)-middle)>=0)return false;
  }
  if(next>0)return true;
  // Sweep against each radius-expanded rail strip; catches fast crossing
  // even when both sampled endpoints lie outside it.
  for(const sign of [-1,1]){
    let lo=0,hi=1;
    const minSide=sign>0?rail.half-radius:-rail.half-rail.thickness-radius;
    const maxSide=sign>0?rail.half+rail.thickness+radius:-rail.half+radius;
    const halfLength=rail.railHalfLength+radius;
    for(const [k,min,max] of [['x',-halfLength,halfLength],['y',minSide,maxSide]]){
      const d=b[k]-a[k];
      if(Math.abs(d)<1e-8){if(a[k]<=min+1e-6||a[k]>=max-1e-6){lo=1;hi=0;break;}continue;}
      const t0=(min-a[k])/d,t1=(max-a[k])/d;
      lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
    }
    if(hi-lo>1e-6)return true;
  }
  return false;
}
function bridgeHeightReason(previous,sample,limit=0){
  return Object.freeze({kind:'height-up',col:sample.col,row:sample.row,
    from:previous.level,to:sample.level,delta:Math.max(0,sample.level-previous.level),limit});
}
// Return BOTH the collision decision and the proposed elevation layer.
// Renderer/input must never write the layer. isBlocked reads only "reason";
// stepMovement commits "bridgeId" along with accepted X/Y.
export function sculptNavigationRoute({
  terrain,cellWidth=28,cellHeight=21,
  maxStepUp=SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepUp,
  maxStepDown=SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepDown,
  shoreEntryFraction=0,bridges=[],stairs=[],projectionRise=0,
  heroOcclusionActor=null,heroOcclusionOrganic=false,heroOcclusionFrustums=false
}={},entity,targetX,targetY){
  if(!terrain||!entity)return Object.freeze({reason:null,bridgeId:entity?.sculptBridgeId??null,stairId:entity?.sculptStairId??null});
  const options={cellWidth,cellHeight};
  const localHero=entity===heroOcclusionActor;
  const radius=Math.max(0,Number(entity.radius)||0);
  const flying=entity.locomotion?.modes?.includes('fly')===true;
  const swimming=entity.locomotion?.modes?.includes('swim')===true;
  const origin=sculptNavigationSample(terrain,entity.x,entity.y,options);
  const target=sculptNavigationSample(terrain,targetX,targetY,options);
  const reject=reason=>Object.freeze({reason,bridgeId:entity.sculptBridgeId??null,stairId:entity.sculptStairId??null});
  if(!origin||!target)return reject(Object.freeze({kind:'bounds'}));
  const shorePermitted=(x,y,sample)=>{
    const fraction=Math.max(0,Math.min(.22,Number(shoreEntryFraction)||0));
    if(fraction<=0||!sample||sample.waterDepth<=0)return false;
    const cx=sample.col,cy=sample.row;
    const localX=x-cx*cellWidth,localY=y-cy*cellHeight;
    const dry=(col,row)=>col>=0&&col<terrain.width&&row>=0&&row<terrain.height&&
      sculptWaterAt(terrain,col,row)<=0;
    return (dry(cx-1,cy)&&localX<=cellWidth*fraction)||
      (dry(cx+1,cy)&&localX>=cellWidth*(1-fraction))||
      (dry(cx,cy-1)&&localY<=cellHeight*fraction)||
      (dry(cx,cy+1)&&localY>=cellHeight*(1-fraction));
  };
  const nativeRails=flying?[]:nativeBridgeRails(terrain,bridges,options);
  let previous=origin,previousX=entity.x,previousY=entity.y;
  let previousCarrier=bridgeCarrierAt(bridges,previousX,previousY,radius);
  // Authoring metadata and the canonical height grid define the only stair
  // corridors; no collision or elevation is ever guessed from the image.
  const stairCorridors=flying?[]:stairs.map(stair=>sculptStairCorridor(terrain,stair,options)).filter(Boolean);
  let stairId=flying?null:(entity.sculptStairId??null);
  // Explicit red restrictions must not disappear when a ground actor has
  // not mounted the native support. Keep the existing support/height
  // authority: a lower floor under an elevated bridge stays traversable.
  const hasRed=o=>o?.passageProfile?.rows.some(row=>/[26]/.test(row));
  const redBridges=flying?[]:bridges.filter(hasRed).map(object=>{
   const corridor=bridgeTraversalRect(object);if(!corridor)return null;
   const banks=sculptBridgeBankHeights(terrain,corridor,options);
   const level=banks?Math.max(...banks):sculptNavigationSample(terrain,corridor.x,corridor.y,options)?.level;
   return {object,corridor,level};
  }).filter(Boolean);
  const redStairs=flying?[]:stairs.filter(hasRed).map(object=>{
   const corridor=stairCorridors.find(c=>c.id===object.id)??sculptStairSupportGeometry(object,options);
   if(!corridor)return null;
   const level=corridor.bottomLevel??sculptNavigationSample(terrain,corridor.foot.x,corridor.foot.y,options)?.level;
   return {object,corridor,level};
  }).filter(Boolean);
  const redOpts={redOnly:true};
  // A hero may start on an actual dry bridgehead already *inside* a wide
  // corridor (V60). Bootstrap ONLY from a supported endpoint at bank height.
  let bridgeId=null;
  if(!flying){
    const stored=bridgeCarrier(bridges,entity.sculptBridgeId);
    if(stored&&sculptBridgeSupportFitsV2(stored.bridge,stored.corridor,previousX,previousY,radius))
      bridgeId=stored.bridge.id;
    else if(previousCarrier&&origin.waterDepth===0){
      const corridor=previousCarrier.corridor;
      const banks=sculptBridgeBankHeights(terrain,corridor,options);
      const local=orientedLocalPoint(previousX,previousY,corridor);
      const bank=banks?.[local.x<0?0:1];
      // Wide bridge art can cover a large part of its real HIGH approach
      // bank, not merely its last 21px. Starting there is on the deck;
      // starting on the LOW floor below it is never on the deck.
      if(bank!==undefined&&origin.level>=bank-maxStepUp&&
        origin.level<=bank+maxStepDown)
        bridgeId=previousCarrier.bridge.id;
    }
  }
  const dx=targetX-entity.x,dy=targetY-entity.y;
  const stride=Math.max(1,Math.ceil(Math.hypot(dx,dy)/
    (Math.min(finitePositive(cellWidth,28),finitePositive(cellHeight,21))*.4)));
  // Preserve the historical height-up/down diagnosis when the requested
  // route eventually crosses a real step; the radius gate still blocks
  // entirely same-level movements that graze a wall or corner.
  let pendingCliffReason=null;
  for(let step=1;step<=stride;step++){
    const t=step/stride,x=entity.x+dx*t,y=entity.y+dy*t;
    const sample=sculptNavigationSample(terrain,x,y,options);
    if(!sample)return reject(Object.freeze({kind:'bounds'}));
    // Authored forbidden cells stop ground and swimming actors before even
    // considering stairs/bridges/water. Flying retains its native exception.
    // A stranded legacy actor may move OUT of its existing single blocked
    // cell but cannot enter another; no spawn/save position gets rewritten.
    if(!flying){
      const blocked=navigationBlockAt(terrain,x,y,radius,cellWidth,cellHeight);
      if(blocked){
        const originBlock=navigationBlockAt(terrain,previousX,previousY,radius,cellWidth,cellHeight);
        const retreating=originBlock&&originBlock.col===blocked.col&&
          originBlock.row===blocked.row&&blocked.distance>originBlock.distance+1e-6;
        if(!retreating)return reject(Object.freeze({kind:'navigation-block',
          col:blocked.col,row:blocked.row}));
      }
    }
    // On the same support plane, red cells are barriers even for a
    // lateral approach or a flat/invalid stair (which never grants ascent).
    // Only the already existing native traversal can grant a deck or height.
    if(!flying){
     for(const {object,corridor,level} of redBridges){
      if(bridgeId!==object.id&&(bridgeId||stairId||sample.waterDepth>0||level==null||sample.level<level))continue;
      if(sculptPassageMaskBlocksV1(object,corridor,x,y,radius,previousX,previousY,redOpts))
       return reject(Object.freeze({kind:'object-passage-mask',id:object.id}));
     }
     for(const {object,corridor,level} of redStairs){
      if(stairId!==object.id&&(bridgeId||stairId||sample.waterDepth>0||level==null||sample.level<level))continue;
      if(sculptPassageMaskBlocksV1(object,corridor,x,y,radius,previousX,previousY,redOpts))
       return reject(Object.freeze({kind:'object-passage-mask',id:object.id}));
     }
    }
    // Prevent walking through railings on the banks before a bridge has
    // claimed the actor. A carried actor continues to use its native deck gate.
    if(!flying&&!bridgeId&&!stairId)for(const rail of nativeRails){
      if(nativeBridgeRailBlocked(rail,{x:previousX,y:previousY},{x,y},previous,sample,radius,maxStepUp))
        return reject(Object.freeze({kind:'bridge-edge',id:rail.bridge.id}));
    }
    const allowed=sculptNavigationCellAllowed(terrain,sample.col,sample.row);
    const candidate=bridgeCarrierAt(bridges,x,y,radius);
    const stepX=x-previousX,stepY=y-previousY;
    let stairStep=false,stairExit=false;
    if(!flying&&!bridgeId&&stairCorridors.length){
      const inside=sculptStairAt(stairCorridors,x,y,radius);
      const active=stairId?stairCorridors.find(stair=>stair.id===stairId):null;
      if(active){
        if(sculptPassageMaskBlocksV1(stairs.find(o=>o.id===stairId),active,x,y,radius,previousX,previousY))
          return reject(Object.freeze({kind:'object-passage-mask',id:stairId}));
        if(inside?.id===stairId){
          stairStep=true;
        }else{
          const from=sculptStairLocal(active,previousX,previousY);
          const to=sculptStairLocal(active,x,y);
          const along=to.along-from.along;
          const aligned=Math.abs(to.sideways)<=active.width/2-radius+1e-6;
          const atHead=along>1e-7&&to.along>=active.length-radius-1e-6&&
            sample.level===active.topLevel;
          const atFoot=along< -1e-7&&to.along<=radius+1e-6&&
            sample.level===active.bottomLevel;
          if(!aligned||(!atHead&&!atFoot))
            return reject(Object.freeze({kind:'stair-edge',id:stairId}));
          stairId=null;stairExit=true;
        }
      }else if(inside){
        const from=sculptStairLocal(inside,previousX,previousY);
        const to=sculptStairLocal(inside,x,y);
        const motion=to.along-from.along;
        const fromFoot=motion>1e-7&&from.along>=-cellHeight*.65&&
          from.along<=radius+cellHeight*.65&&previous.level===inside.bottomLevel;
        const fromHead=motion< -1e-7&&from.along<=inside.length+cellHeight*.65&&
          from.along>=inside.length-radius-cellHeight*.65&&
          previous.level===inside.topLevel;
        if(!fromFoot&&!fromHead)
          return reject(Object.freeze({kind:'stair-edge',id:inside.id}));
        if(sculptPassageMaskBlocksV1(stairs.find(o=>o.id===inside.id),inside,x,y,radius,previousX,previousY))
          return reject(Object.freeze({kind:'object-passage-mask',id:inside.id}));
        stairId=inside.id;stairStep=true;
      }
    }
    if(!flying){
      let dismounting=false;
      if(bridgeId&&candidate?.bridge.id!==bridgeId){
        const active=bridgeCarrier(bridges,bridgeId);
        const corridor=active?.corridor;
        if(active&&sculptPassageMaskBlocksV1(active.bridge,corridor,x,y,radius,previousX,previousY))
          return reject(Object.freeze({kind:'object-passage-mask',id:bridgeId}));
        // No step off the side rail, no leap down from the deck and no
        // transition to a second bridge without touching real dry land.
        const exitLocal=corridor?orientedLocalPoint(x,y,corridor):null;
        const customEnd=!sculptBridgeHasPhysicalSectionsV2(active?.bridge)||
          (exitLocal&&Math.abs(exitLocal.x)>=corridor.length/2-radius-1e-6&&
            exitLocal.x*(stepX*Math.cos(corridor.rotation)+stepY*Math.sin(corridor.rotation))>0);
        const properExit=customEnd&&corridor&&bridgeEndGate(corridor,x,y,radius,
          cellWidth,cellHeight)&&bridgeLongitudinal(corridor,stepX,stepY);
        const banks=corridor?sculptBridgeBankHeights(terrain,corridor,options):null;
        // Boarding already uses the local bank. Dismount must use that
        // same endpoint, not the opposite (possibly higher) bank.
        const end=corridor?orientedLocalPoint(x,y,corridor):null;
        const height=end&&banks?banks[end.x<0?0:1]:null;
        const safeBank=height!==null&&sample.waterDepth===0&&
          sample.level>=height-maxStepDown&&sample.level<=height+maxStepUp;
        if(!properExit||!safeBank)
          return reject(Object.freeze({kind:'bridge-edge'}));
        bridgeId=null;
        dismounting=true; // real deck->bank exit supersedes canyon floor sample
      }
      if(!bridgeId&&candidate&&previousCarrier?.bridge.id!==candidate.bridge.id){
        const crossingDeck=candidate.corridor;
        const banks=sculptBridgeBankHeights(terrain,crossingDeck,options);
        const oldLocal=orientedLocalPoint(previousX,previousY,crossingDeck);
        const bank=banks?.[oldLocal.x<0?0:1];
        // Boarding is an END transition from a supported dry bank at matching
        // height. Lateral entrance and under-bridge traversal stay on ground.
        const endEntry=bridgeEndGate(crossingDeck,x,y,radius,cellWidth,cellHeight);
        const walkingAlongDeck=bridgeLongitudinal(crossingDeck,stepX,stepY);
        if(bank!==undefined&&endEntry&&walkingAlongDeck&&previous.waterDepth===0&&
          previous.level>=bank-maxStepUp&&previous.level<=bank+maxStepDown)
          bridgeId=candidate.bridge.id;
      }
      const supportedBridgeStep=!!bridgeId&&candidate?.bridge.id===bridgeId;
      if(supportedBridgeStep&&sculptPassageMaskBlocksV1(candidate.bridge,candidate.corridor,x,y,radius,previousX,previousY))
        return reject(Object.freeze({kind:'object-passage-mask',id:bridgeId}));
      if((stairStep||stairExit)&&!supportedBridgeStep){
        // Allow exactly this validated corridor to cross an abrupt height
        // boundary. Adjacent cliffs, water and spherical walls stay solid.
        if(sample.waterDepth>0&&!swimming)
          return reject(Object.freeze({kind:'water',col:sample.col,row:sample.row,
            waterDepth:sample.waterDepth}));
        const blockedSphere=sculptSphereAt(terrain,x,y,radius);
        if(blockedSphere)
          return reject(Object.freeze({kind:'sphere-wall',id:blockedSphere.id,
            variant:blockedSphere.kind,limit:0}));
      }else if(supportedBridgeStep){
        const crossingDeck=candidate.corridor;
        const banks=sculptBridgeBankHeights(terrain,crossingDeck,options);
        // Peaks higher than the deck remain real solid cliffs (V60 spike).
        if(banks&&sample.level>Math.max(...banks))
          return reject(bridgeHeightReason(previous,sample,maxStepUp));
      }else{
        // V76: the precise circle/radius in the sculpt data is the only
        // spherical collision footprint. No painted pixels or extra obstacles.
        // Spheres remain inaccessible on foot until authored V77 ramps; a
        // stranded actor already inside may retreat radially OUT, never enter.
        const candidateSphere=sculptSphereAt(terrain,x,y,radius);
        const sphere=sculptWalkableHillV1(candidateSphere)?null:candidateSphere;
        const priorSphere=sculptSphereAt(terrain,previousX,previousY,radius);
        const supportedTop=sphere&&sculptSphereSupportedSummit(terrain,x,y,radius);
        const previousTop=supportedTop&&sculptSphereSupportedSummit(
          terrain,previousX,previousY,radius);
        const walkingSameTop=!!supportedTop&&previousTop?.id===supportedTop.id;
        if(!dismounting&&sphere&&!walkingSameTop&&
          (!priorSphere||priorSphere.id!==sphere.id||
          Math.hypot(x-sphere.x,y-sphere.y)<
            Math.hypot(previousX-sphere.x,previousY-sphere.y)-1e-6))
          return reject(Object.freeze({kind:'sphere-wall',id:sphere.id,
            variant:sphere.kind,limit:0}));
        // Radius-aware cliff edge and projected east wall use this very
        // same swept Collision World route. Existing saves that already start
        // inside the footprint may move away, never deeper into the cliff.
        const edgeConfig={cellWidth,cellHeight,radius,maxStepUp,maxStepDown};
        const edgeBlock=sculptCliffEdgeFootprintBlock(terrain,x,y,edgeConfig);
        if(!allowed&&!dismounting&&edgeBlock){
          const priorEdge=sculptCliffEdgeFootprintBlock(
            terrain,previousX,previousY,edgeConfig);
          const retreating=priorEdge?.col===edgeBlock.col&&
            priorEdge?.row===edgeBlock.row&&
            edgeBlock.penetration<=priorEdge.penetration+1e-6;
          if(!retreating)pendingCliffReason??=edgeBlock;
        }
        const sideConfig={...edgeConfig,projectionRise};
        const eastBlock=projectionRise>0&&!candidate&&!previousCarrier&&
          sculptEastCliffProjectionBlock(terrain,x,y,sideConfig);
        if(!allowed&&!dismounting&&eastBlock){
          const previousEast=sculptEastCliffProjectionBlock(
            terrain,previousX,previousY,sideConfig);
          const retreating=previousEast?.col===eastBlock.col&&
            previousEast?.row===eastBlock.row&&
            (x>previousX+1e-6||
              eastBlock.verticalDepth<previousEast.verticalDepth-1e-6);
          if(!retreating)pendingCliffReason??=eastBlock;
        }
        const projectedSphere=projectionRise>0&&!candidate&&!previousCarrier&&
          sculptSphereProjectionBlock(terrain,x,y,
            {cellWidth,cellHeight,projectionRise,radius});
        // Existing actors already standing on the flat cap are above this
        // projection; the north-facing visual blocker applies to LOW ground.
        const maskedFrustum=localHero&&heroOcclusionFrustums&&projectedSphere&&
          terrain.spheres?.some(h=>h.id===projectedSphere.id&&h.kind==='hill'&&h.summitRatio>0);
        if(projectedSphere&&!maskedFrustum&&!dismounting&&!walkingSameTop){
          const priorProjection=sculptSphereProjectionBlock(terrain,
            previousX,previousY,{cellWidth,cellHeight,projectionRise,radius});
          // A stranded player may retreat NORTH or sideways OUT of the
          // visible hill. Movement deeper beneath the upper grass stays locked.
          const retreating=priorProjection?.id===projectedSphere.id&&(
            projectedSphere.depth<priorProjection.depth-1e-6||
            Math.abs(x-projectedSphere.centerX)>
              Math.abs(previousX-projectedSphere.centerX)+1e-6);
          if(!retreating)return reject(projectedSphere);
        }
        // The user must stop at the *visible* northern wall, not several
        // cells later at its unprojected footprint. The carried bridge deck
        // and flying locomotion are explicit exceptions, preserved above.
        // Allow retreat north from a previously stranded position.
        const projectionConfig={cellWidth,cellHeight,projectionRise,radius};
        const visualBlock=projectionRise>0&&!candidate&&!previousCarrier&&
          sculptNorthCliffProjectionBlock(terrain,x,y,projectionConfig);
        const priorVisualBlock=visualBlock&&sculptNorthCliffProjectionBlock(
          terrain,previousX,previousY,projectionConfig);
        if(!allowed&&!dismounting&&visualBlock&&!(localHero&&heroOcclusionOrganic)&&
           (stepY>=-1e-7||!priorVisualBlock))
          return reject(visualBlock);
        if(!allowed&&sample.waterDepth>0&&!swimming&&!shorePermitted(x,y,sample))
          return reject(Object.freeze({kind:'water',col:sample.col,row:sample.row,
            waterDepth:sample.waterDepth}));
        const rise=sample.level-previous.level;
        if(!allowed&&!dismounting&&(rise>Math.max(0,maxStepUp)||-rise>Math.max(0,maxStepDown)))
          return reject(Object.freeze({kind:rise>0?'height-up':'height-down',
            col:sample.col,row:sample.row,from:previous.level,to:sample.level,
            delta:Math.abs(rise),limit:rise>0?Math.max(0,maxStepUp):Math.max(0,maxStepDown)}));
      }
    }
    previous=sample;previousX=x;previousY=y;previousCarrier=candidate;
  }
  if(pendingCliffReason)return reject(pendingCliffReason);
  return Object.freeze({reason:null,bridgeId:flying?null:bridgeId,stairId:flying?null:stairId});
}
export function sculptNavigationBlockDetail(config,entity,targetX,targetY){
  return sculptNavigationRoute(config,entity,targetX,targetY).reason;
}
export function sculptNavigationNextLayers(config,entity,targetX,targetY){
  const route=sculptNavigationRoute(config,entity,targetX,targetY);
  return Object.freeze({
    bridgeId:route.reason?entity?.sculptBridgeId??null:route.bridgeId,
    stairId:route.reason?entity?.sculptStairId??null:route.stairId
  });
}
export function sculptNavigationNextStairId(config,entity,targetX,targetY){
  return sculptNavigationNextLayers(config,entity,targetX,targetY).stairId;
}
export function sculptNavigationNextBridgeId(config,entity,targetX,targetY){
  const result=sculptNavigationRoute(config,entity,targetX,targetY);
  return result.reason?entity?.sculptBridgeId??null:result.bridgeId;
}

// Boolean Collision World adapter and user-facing diagnostics read the exact
// SAME canonical swept-cell check. No visual rounding becomes gameplay physics.
export function isSculptNavigationBlocked(config,entity,targetX,targetY){
  return sculptNavigationBlockDetail(config,entity,targetX,targetY)!==null;
}

