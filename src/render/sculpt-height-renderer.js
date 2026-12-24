import {drawSculptSoftHillsV1} from './sculpt-soft-hills-v1.js';
import {roadBorderCellPainter,ROAD_BORDER_ASSETS} from './road-border-renderer-v1.js';
import {sculptWaterMaterialCells} from '../world/sculpt-water-materials-v1.js';
import {surfaceMaterialFrame,animatedSurfaceSprite} from './animated-surface-sprites-v1.js';
// Sculpt lab only. 2.5D projection of a canonical experimental height grid.
// Faces are emitted only where neighboring height levels differ; no placed rock assets.
import {sculptHeightAt,sculptFaces,sculptBrushFootprint,applySculptStroke,applySculptWaterStroke,sculptWaterAt} from '../world/sculpt-height-model.js?rev=sphere-frustum-v76-r9';
import {drawSquareSurfaceStrokePath} from '../world/surface-brush-geometry.js';
import {paintSculptRockDetails} from './sculpt-rock-detail.js';
import {drawSculptCliffAtlas,cliffAtlasTheme} from './sculpt-cliff-atlas.js?rev=cliff-depth-v48';
import {organicHeroOcclusionGeometryV1,drawOrganicPilot,organicReliefPreviewBlockReason,normalizeReliefSettings,organicWetContactEdges,organicWetCornerPlan,organicWetCornerRoadProtected,drawOrganicWetCrest,drawOrganicWetWall,organicComplexProtectionBounds,organicProjectedCellProtected,organicDryCornerPlan,organicWaterSeparated,organicWaterForegroundCompatible,organicWaterDepthGroups,organicWaterPlaneLevel,clipOrganicWaterPlane,organicWaterPlanes} from './sculpt-organic-relief-v1.js?rev=editor-r5-existing-maps-c10-20261128-hero-occlusion-20261202';
import {sculptOrganicWaterShorePlan,clipOrganicWaterShore,clipOrganicWaterRects,fillOrganicWaterRegion,drawOrganicWaterShore} from './sculpt-organic-water-shore-v1.js';
import {sculptCliffHDLayers} from './sculpt-cliff-hd.js';
import {sculptAltitudeVisualState} from './sculpt-altitude-visual.js?rev=hero-depth-v76-r13';
import {sculptRoundedHillRegions,sculptHillRegionOutline,sculptClipRoundedHill} from './sculpt-hill-region-contour.js?rev=sculpt-whole-hill-v61';
import {drawSculptSphereMeshes,worldPattern} from './sculpt-sphere-mesh.js?rev=real-spherical-v76-volume-r2-frustum-r9-depth-r11-altitude-r12';
import {bridgeTraversalRect} from "../world/world-object-model.js";
import {sculptNavigationWaterSupports,sculptTerrainRampProjections} from '../world/sculpt-height-model.js';
import {drawSculptRamp} from './sculpt-ramp-renderer.js?rev=terrain-native-v77-r2';
export const SCULPT_TILE=Object.freeze({width:28,height:21,rise:18});
export const SCULPT_ROCK_PALETTES=Object.freeze({
  warm:['#bea28c','#947c70','#6c6064','#4b4a56'],
  slate:['#abb4b5','#7d929a','#566a78','#3b4e5d'],
  sandstone:['#d6b68e','#b98e72','#966f61','#745861'],
  dark:['#89878c','#65616e','#494b58','#323843'],
  granite:['#c9c4b9','#a7a39f','#777c7b','#484f51'],
  ochre:['#e3c4a0','#c59673','#96694f','#5f514b']
});
function hash(x,y,z=0){
  let n=Math.imul(x+71,374761393)+Math.imul(y+19,668265263)+Math.imul(z+3,1442695041);
  n=Math.imul(n^(n>>>13),1274126177);return(n^(n>>>16))>>>0;
}
function color(colors,x,y,i){return colors[hash(x,y,i)%colors.length];}
// Pure visual fillet: one projected face curves at its corners but does not
// alter a single canonical cell height, neighbor, object or collision.
export function sculptFaceContour({width,height,smoothness=0}={}){
  const softness=Math.max(0,Math.min(1.5,Number(smoothness)||0));
  const corner=Math.min(width*.34,height*.35,13*softness);
  const undulation=Math.min(3.5*softness,height*.13);
  const foot=Math.min(24*softness,height*.40,Math.max(2,width*.17));
  const toe=Math.min(10*softness,height*.17,Math.max(1,width*.09));
  return Object.freeze({corner,undulation,foot,toe});
}
// Pure, read-only lighting cues calculated from canonical terrain elevations.
// The top texture, collision geometry and water model remain untouched.
export function sculptGroundReliefLighting(terrain,col,row){
  if(!terrain||sculptWaterAt(terrain,col,row)>0)
    return Object.freeze({tone:0,contactShadows:Object.freeze([]),exposedEdges:Object.freeze([])});
  const level=sculptHeightAt(terrain,col,row);
  // Shared elevation tint over entire plateaus (no outlines between equal cells).
  const tone=sculptAltitudeVisualState(level).tint;
  const contactShadows=[],exposedEdges=[];
  for(const [side,dx,dy] of [['north',0,-1],['east',1,0],['south',0,1],['west',-1,0]]){
    const x=col+dx,y=row+dy;
    if(x<0||y<0||x>=terrain.width||y>=terrain.height||
       sculptWaterAt(terrain,x,y)>0)continue;
    const delta=sculptHeightAt(terrain,x,y)-level;
    if(delta>0)contactShadows.push(Object.freeze({
      side,opacity:Math.min(.37,.19+Math.min(delta,3)*.055)
    }));
    else if(delta<0)exposedEdges.push(side);
  }
  return Object.freeze({tone,
    contactShadows:Object.freeze(contactShadows),
    exposedEdges:Object.freeze(exposedEdges)});
}
function drawSculptGroundReliefLighting(ctx,{terrain,col,row,x,y,w,h,ambientOcclusionPct=null,organicNativeSettings=null,organicNativeCorners=[],organicRock=null}){
  const info=sculptGroundReliefLighting(terrain,col,row);
  // The elevation tint is available as read-only metadata, but deliberately
  // NOT re-painted in 28x21 translucent rectangles on the final texture.
  // Even pixel-snapped rectangles make washed-out plateaus and visible tiles
  // when textured grass/roads cross hill edges at fractional DPR or zoom.
  // Keep authored WorldSurface material colors intact at EVERY elevation;
  // cliffs, actual ledge lips and contact shadows still communicate relief.
  for(const {side,opacity} of info.contactShadows){
    const horizontal=side==='west'||side==='east';
    const band=organicNativeSettings?Math.min(horizontal?w:h,organicNativeSettings.shadowWidth*.5):(horizontal?w*.30:h*.31);
    if(band<=0)continue;
    const start=side==='east'?(x+w-band):x;
    const top=side==='south'?(y+h-band):y;
    const grad=horizontal
      ?ctx.createLinearGradient(start,0,start+band,0)
      :ctx.createLinearGradient(0,top,0,top+band);
    const dark=organicNativeSettings?'rgba(16,31,34,'+(organicNativeSettings.ambient*opacity)+')':ambientOcclusionPct===null?'rgba(16,31,34,'+opacity+')':
      'rgba(0,0,0,'+(ambientOcclusionPct/100)+')';
    const clear=organicNativeSettings||ambientOcclusionPct===null?'rgba(16,31,34,0)':'rgba(0,0,0,0)';
    if(side==='north'||side==='west'){
      grad.addColorStop(0,dark);grad.addColorStop(1,clear);
    }else{
      grad.addColorStop(0,clear);grad.addColorStop(1,dark);
    }
    ctx.fillStyle=grad;
    if(horizontal)ctx.fillRect(start,y,band,h);
    else ctx.fillRect(x,top,w,band);
  }
  if(organicNativeSettings){
    // Reuse the same adjustable crest painter as wet contacts, without
    // replacing any cap pixels with rock or changing the native geometry.
    drawOrganicWetCrest(ctx,{edges:info.exposedEdges.map(side=>({side})),corners:organicNativeCorners,rock:organicRock,x,y,w,h,settings:organicNativeSettings});
    return info.exposedEdges.length;
  }
  // Dark top lip only along REAL dry height drops. The V36 front (south/east)
  // already worked, but the rear (north) and left (west) were entirely
  // absent. These two missing silhouettes are what blends high grass into
  // background grass when looking down at a hill in the sculpt editor.
  // Stay within each raised tile; never add collision or modify height data.
  if(info.exposedEdges.includes('north')){
    const band=Math.min(5.5,h*.28);
    const rim=ctx.createLinearGradient(0,y,0,y+band);
    rim.addColorStop(0,'rgba(17,30,28,.52)');
    rim.addColorStop(.42,'rgba(19,32,30,.28)');
    rim.addColorStop(1,'rgba(19,32,30,0)');
    ctx.fillStyle=rim;ctx.fillRect(x,y,w,band);
    ctx.fillStyle='rgba(16,28,27,.32)';
    ctx.fillRect(x,y,w,1.3);
  }
  if(info.exposedEdges.includes('west')){
    const band=Math.min(4.5,w*.17);
    const rim=ctx.createLinearGradient(x,0,x+band,0);
    rim.addColorStop(0,'rgba(17,30,28,.46)');
    rim.addColorStop(.45,'rgba(19,32,30,.23)');
    rim.addColorStop(1,'rgba(19,32,30,0)');
    ctx.fillStyle=rim;ctx.fillRect(x,y,band,h);
    ctx.fillStyle='rgba(16,28,27,.30)';
    ctx.fillRect(x,y,1.3,h);
  }
  // Existing front faces and their V36 inner fade stay unchanged.
  if(info.exposedEdges.includes('south')){
    const band=Math.min(4.4,h*.24);
    const rim=ctx.createLinearGradient(0,y+h-band,0,y+h);
    rim.addColorStop(0,'rgba(19,32,30,0)');
    rim.addColorStop(.55,'rgba(19,32,30,.13)');
    rim.addColorStop(1,'rgba(19,32,30,.43)');
    ctx.fillStyle=rim;ctx.fillRect(x,y+h-band,w,band);
    ctx.fillStyle='rgba(16,28,27,.34)';
    ctx.fillRect(x,y+h-1.2,w,1.2);
  }
  if(info.exposedEdges.includes('east')){
    const band=Math.min(3.8,w*.14);
    const rim=ctx.createLinearGradient(x+w-band,0,x+w,0);
    rim.addColorStop(0,'rgba(19,32,30,0)');
    rim.addColorStop(.55,'rgba(19,32,30,.10)');
    rim.addColorStop(1,'rgba(19,32,30,.35)');
    ctx.fillStyle=rim;ctx.fillRect(x+w-band,y,band,h);
    ctx.fillStyle='rgba(16,28,27,.30)';
    ctx.fillRect(x+w-1.2,y,1.2,h);
  }
}

// Exact east-facing cliff strip, without overlap onto the adjacent cell.
export function sculptEastSeamBounds(tile,col,row,upper,lower){
  const {width:w,height:h,rise}=tile;
  const thickness=Math.min(3,w*.11);
  return Object.freeze({x:(col+1)*w-thickness,
    // Keep the entire grass top visible; an east cliff starts BELOW it.
    y:row*h-upper*rise+h,
    width:thickness,height:(upper-lower)*rise});
}
function rockFace(ctx,{x,y,width,height,colors,seed=0,sun=1,smoothness=.72,
  facePattern=null,cliffAtlas=null,cliffHD=null,rockPalette='warm',cliffMoss=false}={}){
  if(height<=0)return;
  const {corner,undulation,foot,toe}=sculptFaceContour({width,height,smoothness});
  // V12: the foot now curves OUTWARD into a broad rock toe, rather than
  // a tiny rounded corner at each 28px voxel cell. Faces are rendered as
  // continuous horizontal runs (see drawSculptTerrain).
  ctx.save();
  // Face silhouette must not intrude on a visually walkable neighbor.
  ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
  ctx.beginPath();ctx.moveTo(x+corner,y);
  ctx.quadraticCurveTo(x+width*.50,y-undulation*.42,x+width-corner,y);
  ctx.quadraticCurveTo(x+width,y,x+width,y+corner);
  ctx.lineTo(x+width,y+height*.72);
  ctx.bezierCurveTo(x+width+toe*.10,y+height*.86,
    x+width+toe,y+height-foot*.43,x+width+toe,y+height-foot*.17);
  ctx.quadraticCurveTo(x+width+toe*.53,y+height+undulation*.48,
    x+width-foot*.72,y+height+undulation*.33);
  ctx.quadraticCurveTo(x+width*.5,y+height+undulation*.75,
    x+foot*.72,y+height+undulation*.25);
  ctx.quadraticCurveTo(x-toe*.52,y+height+undulation*.15,
    x-toe,y+height-foot*.2);
  ctx.bezierCurveTo(x-toe,y+height-foot*.55,
    x-toe*.08,y+height*.84,x,y+height*.72);
  ctx.lineTo(x,y+corner);
  ctx.quadraticCurveTo(x,y,x+corner,y);
  ctx.closePath();
  ctx.clip();
  if(facePattern){
    ctx.fillStyle=facePattern;ctx.fillRect(x,y,width,height);
    const shade=ctx.createLinearGradient(x,y,x,y+height);
    shade.addColorStop(0,'rgba(255,235,194,.08)');
    shade.addColorStop(1,sun===1?'rgba(26,23,29,.35)':'rgba(26,23,29,.5)');
    ctx.fillStyle=shade;ctx.fillRect(x,y,width,height);ctx.restore();return;
  }
  const gradient=ctx.createLinearGradient(x,y,x,y+height);
  gradient.addColorStop(0,colors[sun===1?0:1]);
  gradient.addColorStop(.20,colors[1]);
  gradient.addColorStop(.72,colors[2]);
  gradient.addColorStop(1,colors[3]);
  ctx.fillStyle=gradient;ctx.fillRect(x-toe-1,y-undulation-1,width+2*toe+2,height+2*undulation+2);
  // Broad mineral planes, softer than the old rectangular one-color extrusion.
  const shift=(hash(seed,91,2)%100)/100;
  const sideGradient=ctx.createLinearGradient(x,y,x+width,y+height*.35);
  sideGradient.addColorStop(0,'rgba(245,227,197,.12)');
  sideGradient.addColorStop(.38+shift*.18,'rgba(245,227,197,.035)');
  sideGradient.addColorStop(1,'rgba(19,30,46,.19)');
  ctx.fillStyle=sideGradient;ctx.fillRect(x,y,width,height);
  // V45: mineral grain and uneven natural facets, clipped to old geometry.
  if(!drawSculptCliffAtlas(ctx,{image:cliffAtlas,hdImage:cliffHD,rockPalette,colors,
    x,y,width,height,seed,moss:cliffMoss}))
    paintSculptRockDetails(ctx,{x,y,width,height,seed,colors});
  const layers=Math.min(5,Math.max(1,Math.floor(height/21)));
  for(let i=0;i<layers;i++){
    const offset=(hash(seed,i,17)%21-10)*.2;
    const lineY=y+height*(i+.42)/layers+offset;
    ctx.beginPath();
    const start=x+width*((hash(seed,i,29)%39)/100);
    const span=width*(.20+(hash(seed,i,31)%39)/100);
    const end=Math.min(x+width-1,start+span);
    ctx.moveTo(start,lineY+2);
    ctx.lineTo(start+span*.31,lineY-1+(hash(seed,i,45)%5));
    ctx.lineTo(start+span*.65,lineY+2-(hash(seed,i,46)%4));
    ctx.lineTo(end,lineY-1);
    ctx.lineWidth=.55+(hash(seed,i,44)%6)*.055;
    ctx.strokeStyle=i%3===0?'rgba(239,214,182,.20)':'rgba(28,36,51,.14)';
    ctx.stroke();
  }
  // Small recessed seams and shaded facets, deterministic per world cell.
  const split=.31+(hash(seed,3,1)%34)/100;
  ctx.beginPath();
  ctx.moveTo(x+width*split,y+6);
  ctx.bezierCurveTo(x+width*(split-.05),y+height*.37,
    x+width*(split+.08),y+height*.61,x+width*(split+.02),y+height*.84);
  ctx.lineWidth=1.1;ctx.strokeStyle='rgba(29,35,49,.22)';ctx.stroke();
  for(let i=0;i<4;i++){
    const p=hash(seed,i,54)%1000/1000;
    ctx.beginPath();
    ctx.arc(x+4+p*Math.max(1,width-8),
      y+height*(.23+((hash(seed,i,57)%60)/100)),.5+((hash(seed,i,58)%8)/12),0,Math.PI*2);
    ctx.fillStyle=i%2?'rgba(233,217,192,.19)':'rgba(42,43,55,.19)';
    ctx.fill();
  }
  ctx.restore();
}
// Optional demonstration ribbons. These are NOT WorldSurface rivers/routes:
// they only test material appearance on the independent heightfield raster.
export const SCULPT_PREVIEW_RIBBONS=Object.freeze({
  water:Object.freeze({materialId:'water.clear_blue',kind:'water',widthCells:2.8}),
  road:Object.freeze({materialId:'road.dirt',kind:'path',widthCells:1.65})
});
export function sculptRibbonY(kind,cellX){
  if(kind==='water')return 12.2+Math.sin(cellX*.32)*2.05+Math.sin(cellX*.81)*.18;
  if(kind==='road')return 3.6+cellX*.16+Math.sin(cellX*.22)*.9;
  return NaN;
}
function drawRibbonCell(ctx,{kind,col,row,x,y,w,h,overlay}){
  if(!overlay?.visible)return false;
  const feature=SCULPT_PREVIEW_RIBBONS[kind];
  const span=feature.widthCells*h;
  const leftY=sculptRibbonY(kind,col-1);
  const middleY=sculptRibbonY(kind,col+.5);
  const rightY=sculptRibbonY(kind,col+2);
  const minY=Math.min(leftY,middleY,rightY)-feature.widthCells*.5-1;
  const maxY=Math.max(leftY,middleY,rightY)+feature.widthCells*.5+1;
  if(row+.5<minY||row+.5>maxY)return false;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w+.6,h+.6);ctx.clip();
  const line=()=>{
    ctx.beginPath();
    for(let step=0;step<=12;step++){
      const sx=x-w+step*(w*3/12);
      const sy=y+(sculptRibbonY(kind,col-1+step*3/12)-row)*h;
      if(step===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);
    }
  };
  const style=overlay.material?.render??{};
  ctx.lineCap='round';ctx.lineJoin='round';
  line();ctx.lineWidth=span+3;ctx.strokeStyle=
    kind==='water'?(style.outerBankColor??'#507a7b'):(style.outerEdgeColor??'#544536');
  ctx.globalAlpha=.72;ctx.stroke();
  line();ctx.lineWidth=span;ctx.strokeStyle=
    kind==='water'?(style.waterColor??'#39aee5'):(style.centerColor??'#977750');
  ctx.globalAlpha=1;ctx.stroke();
  if(overlay.texture&&typeof ctx.createPattern==='function'){
    const pattern=ctx.createPattern(overlay.texture,'repeat');
    if(pattern?.setTransform&&typeof DOMMatrix!=='undefined')
      pattern.setTransform(new DOMMatrix().scale(.55));
    if(pattern){line();ctx.lineWidth=span*.91;ctx.globalAlpha=.85;ctx.strokeStyle=pattern;ctx.stroke();}
  }
  line();ctx.lineWidth=Math.max(.55,span*.045);ctx.globalAlpha=kind==='water'?.36:.21;
  ctx.strokeStyle=kind==='water'?(style.highlightColor??'#d7f8ff'):(style.highlightColor??'#e9c894');
  ctx.stroke();
  ctx.restore();return true;
}


// Contacts use only the sculpt heightfield's water volume, never pixels.
// No shore effect is drawn against another submerged cell or off-map.
export function sculptWetShoreEdges(terrain,col,row){
  if(sculptWaterAt(terrain,col,row)<=0)return Object.freeze([]);
  const edges=[];
  for(const [side,dx,dy] of [['north',0,-1],['east',1,0],['south',0,1],['west',-1,0]]){
    const x=col+dx,y=row+dy;
    if(x>=0&&y>=0&&x<terrain.width&&y<terrain.height&&
       sculptWaterAt(terrain,x,y)<=0)edges.push(side);
  }
  return Object.freeze(edges);
}
// V46 water smoothing is a MASK inside the author's wet cell, not a
// change to wet-cell geometry. No source of gameplay passability depends on it.
export function sculptWetShoreProfile(terrain,col,row,tile=SCULPT_TILE){
  const edges=sculptWetShoreEdges(terrain,col,row);
  const {width:w,height:h}=tile;
  const radius=Math.min(6.8,w*.245,h*.325);
  const inset=Math.min(1.6,Math.max(.75,h*.058));
  const bend=1.1+((hash(col,row,92)%100)/100)*1.3;
  return Object.freeze({edges,radius,inset,bend});
}
function sculptWetShorePath(ctx,x,y,w,h,profile){
  const edges=profile.edges;
  const n=edges.includes('north'),e=edges.includes('east'),
        s=edges.includes('south'),west=edges.includes('west');
  const {radius,inset,bend}=profile;
  const tl=n&&west?radius:0,tr=n&&e?radius:0,
        br=s&&e?radius:0,bl=s&&west?radius:0;
  const left=x+(west?inset:0),right=x+w-(e?inset:0),
        top=y+(n?inset:0),bottom=y+h-(s?inset:0);
  ctx.beginPath();
  // The four outward dry-facing sides are gently concave; adjacent wet
  // tiles meet exactly at their common edge, avoiding internal gaps.
  ctx.moveTo(x+tl,top);
  ctx.quadraticCurveTo(x+w*.5,top+(n?bend:0),x+w-tr,top);
  if(tr)ctx.quadraticCurveTo(right,top,right,y+tr);
  else ctx.lineTo(right,top);
  ctx.quadraticCurveTo(right-(e?bend:0),y+h*.5,right,y+h-br);
  if(br)ctx.quadraticCurveTo(right,bottom,x+w-br,bottom);
  else ctx.lineTo(right,bottom);
  ctx.quadraticCurveTo(x+w*.5,bottom-(s?bend:0),x+bl,bottom);
  if(bl)ctx.quadraticCurveTo(left,bottom,left,y+h-bl);
  else ctx.lineTo(left,bottom);
  ctx.quadraticCurveTo(left+(west?bend:0),y+h*.5,left,y+tl);
  if(tl)ctx.quadraticCurveTo(left,top,x+tl,top);
  else ctx.lineTo(x,top);
  ctx.closePath();
}
// A wet surface can fall into a LOWER wet surface, but cannot form a
// waterfall wall over dry land. At a dry neighbor the water's terminus is a
// shore; painting a vertical water slab there caused V32 blue rectangles.
export function sculptWaterSouthDrop(terrain,col,row){
  if(!terrain||row<0||col<0||col>=terrain.width||row>=terrain.height-1)return 0;
  if(sculptWaterAt(terrain,col,row)<=0 ||
     sculptWaterAt(terrain,col,row+1)<=0)return 0;
  const i=row*terrain.width+col;
  return Math.max(0,terrain.waterLevels[i]-terrain.waterLevels[i+terrain.width]);
}
// Draw the native full-width cliff-toe run only over DRY cells in front
// of the rock. A previously deferred toe rendered over a lake creates
// dark floating rock islands disconnected from the wall.
export function sculptRockToeSegments(terrain,row,from,to){
  const segments=[];let start=null;
  for(let c=from;c<=to;c++){
    const wet=c<to&&(sculptWaterAt(terrain,c,row)>0||
      (row+1<terrain.height&&sculptWaterAt(terrain,c,row+1)>0));
    if(c<to&&!wet&&start===null)start=c;
    if((wet||c===to)&&start!==null){
      segments.push(Object.freeze({from:start,to:c}));
      start=null;
    }
  }
  return Object.freeze(segments);
}
function drawSculptShoreFoam(ctx,{terrain,col,row,x,y,w,h,rim,timeSeconds=null,foamPct=60,profile=null}){
  const shore=profile??sculptWetShoreProfile(terrain,col,row,{width:w,height:h});
  const edges=shore.edges;
  if(!edges.length||foamPct===0)return;
  const gain=foamPct/60;
  const phase=(hash(col,row,83)%100)/100;
  const pulse=timeSeconds===null?0:Math.sin(timeSeconds*2.8+phase*Math.PI*2);
  const jitter=(hash(col,row,84)%5-2)*.18+pulse*.6;
  ctx.save();
  sculptWetShorePath(ctx,x,y,w,h,shore);
  ctx.clip();
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const edge of edges){
    // Overlay only within the water tile, softly break the straight edge
    // with a shallow shoreline wave; preserve the real cell geometry.
    let a,b,c,d;
    if(edge==='north'){a=[x-.8,y+1.8];b=[x+w/2,y+2.9+jitter];c=[x+w+.8,y+1.8];d=[0,1];}
    else if(edge==='south'){a=[x-.8,y+h-1.8];b=[x+w/2,y+h-2.9-jitter];c=[x+w+.8,y+h-1.8];d=[0,-1];}
    else if(edge==='west'){a=[x+1.8,y-.8];b=[x+2.9+jitter,y+h/2];c=[x+1.8,y+h+.8];d=[1,0];}
    else {a=[x+w-1.8,y-.8];b=[x+w-2.9-jitter,y+h/2];c=[x+w-1.8,y+h+.8];d=[-1,0];}
    ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(...b,...c);
    ctx.globalAlpha=Math.min(1,(.27+pulse*.06)*gain);ctx.strokeStyle=rim;ctx.lineWidth=4.2+pulse*.5;ctx.stroke();
    ctx.globalAlpha=Math.min(1,(.58+pulse*.15)*gain);ctx.lineWidth=1.4+pulse*.35;ctx.stroke();
    // A small second broken froth arc adds sparkle without a solid outline.
    ctx.beginPath();
    const dotT=.26+phase*.45;
    const px=a[0]+(c[0]-a[0])*dotT,py=a[1]+(c[1]-a[1])*dotT;
    ctx.moveTo(px,py);ctx.lineTo(px+d[0]*1.6,py+d[1]*1.6);
    ctx.globalAlpha=Math.min(1,(.45+pulse*.13)*gain);ctx.lineWidth=1;ctx.stroke();
    // More flecks only at an actual elevated dry bank / cliff, not on every tile.
    if(timeSeconds!==null){
      const dx=edge==='east'?1:edge==='west'?-1:0,dy=edge==='south'?1:edge==='north'?-1:0;
      const surface=terrain.waterLevels[row*terrain.width+col];
      if(sculptHeightAt(terrain,col+dx,row+dy)>surface){
        for(let i=0;i<2;i++){
          const t=.25+.25*i+.08*Math.sin(timeSeconds*1.8+phase*6+i);
          const fx=a[0]+(c[0]-a[0])*t+d[0]*(3.2+i),fy=a[1]+(c[1]-a[1])*t+d[1]*(3.2+i);
          ctx.fillStyle='#ffffff';ctx.globalAlpha=Math.min(1,(.25+.20*(.5+.5*Math.sin(timeSeconds*2.8+phase*6+i)))*gain);
          ctx.beginPath();ctx.arc(fx,fy,.55+.18*i,0,Math.PI*2);ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

// Render a volume of water per authored surface cell. Actual submerged depth
// is the difference between water surface elevation and land elevation.
// One cell can dry out after raising its ground without deleting water data.
function drawWaterVolume(ctx,{terrain,overlay,tile,rowStart=0,rowEnd=terrain.height,waterMask=null,waterPatterns=null,includeCells=null,part='all',wallBand=null,organicWater=null,nativeRowOrder=false}){
  if(!overlay?.visible||!terrain?.waterLevels)return 0;
  const {width:w,height:h,rise}=tile;
  const cells=overlay.living?sculptWaterMaterialCells(terrain):null;
  let count=0;
  const patterns=waterPatterns??new Map();
  const organicCell=(plane,cell,rects)=>{
    if(!rects?.length)return;
    const id=cell.material,entry=overlay.materials?.get(id)??overlay;
    const style=entry.material?.render??{},lava=id==='water.lava'||entry.material?.id==='water.lava';
    if(!patterns.has(entry)){
      const pattern=entry.texture&&ctx.createPattern?.(entry.texture,'repeat');
      if(pattern?.setTransform&&typeof DOMMatrix!=='undefined')pattern.setTransform(new DOMMatrix().scale(.55));
      patterns.set(entry,pattern);
    }
    const pattern=patterns.get(entry);
    ctx.save();if(cell.boundary)clipOrganicWaterShore(ctx,plane);clipOrganicWaterRects(ctx,rects);
    const bounds=plane.materials.get(id).bounds;
    const fill=()=>ctx.fillRect(bounds.minX,bounds.minY,bounds.maxX-bounds.minX,bounds.maxY-bounds.minY);
    ctx.globalAlpha=.94;ctx.fillStyle=style.waterColor??'#39aee5';fill();
    if(pattern){ctx.globalAlpha=.52;ctx.fillStyle=pattern;fill();}
    if(overlay.living){ctx.globalAlpha=Math.min(.42,.08+cell.depth*.055);ctx.fillStyle=lava?'#52140d':'#102a51';fill();}
    // Static authoring preview (while the ground raster is being rebuilt)
    // uses exactly the same shore paths as the cached animation pass.
    if(!waterMask&&cell.boundary)drawOrganicWaterShore(ctx,plane.materials.get(id),{foamPct:overlay.living?(terrain.waterFoamPct??60):60,rim:style.highlightColor??'#d7f8ff',isLava:lava});
    ctx.restore();
    if(waterMask){waterMask.save();if(cell.boundary)clipOrganicWaterShore(waterMask,plane);waterMask.fillStyle='#fff';waterMask.globalAlpha=1;fillOrganicWaterRegion(waterMask,{rects});waterMask.restore();}
  };
  for(let row=rowStart;row<rowEnd;row++)for(let col=0;col<terrain.width;col++){
    if(includeCells&&!includeCells.has(row*terrain.width+col))continue;
    const depth=sculptWaterAt(terrain,col,row);
    if(!depth)continue;
    count++;
    const id=cells?.[row*terrain.width+col];
    const entry=overlay.materials?.get(id)??overlay;
    const style=entry.material?.render??{};
    const lava=id==='water.lava'||entry.material?.id==='water.lava';
    const water=style.waterColor??'#39aee5',rim=style.highlightColor??'#d7f8ff';
    if(!patterns.has(entry)){
      const pattern=entry.texture&&ctx.createPattern?.(entry.texture,'repeat');
      if(pattern?.setTransform&&typeof DOMMatrix!=='undefined')pattern.setTransform(new DOMMatrix().scale(.55));
      patterns.set(entry,pattern);
    }
    const pattern=patterns.get(entry);
    const surface=terrain.waterLevels[row*terrain.width+col];
    const x=col*w,y=row*h-surface*rise;
    const eastDepth=sculptWaterAt(terrain,col+1,row);
    // Compare WATER surfaces only, never the elevation of a dry south cell.
    // A dry neighbor is an ordinary shore with foam, not a blue falling wall.
    const visibleWall=sculptWaterSouthDrop(terrain,col,row)*rise;
    // Water surface, optionally textured from the canonical Material Registry.
    if(part!=='walls'){
    const organicPlane=organicWater?.planes.get(surface),organic=organicPlane?.cells.get(row*terrain.width+col);
    if(organic)organicCell(organicPlane,organic,nativeRowOrder?organic.nativeRects:organic.rects);
    else{
    ctx.save();
    const shore=sculptWetShoreProfile(terrain,col,row,tile);
    if(shore.edges.length){
      sculptWetShorePath(ctx,x,y,w,h,shore);
      ctx.clip();
    }
    ctx.globalAlpha=.94;ctx.fillStyle=water;ctx.fillRect(x,y,w+.65,h+.65);
    if(pattern){ctx.globalAlpha=.52;ctx.fillStyle=pattern;ctx.fillRect(x,y,w+.65,h+.65);}
    if(overlay.living){
      ctx.globalAlpha=Math.min(.42,.08+depth*.055);ctx.fillStyle=lava?'#52140d':'#102a51';ctx.fillRect(x,y,w+.65,h+.65);
      ctx.globalAlpha=1;
      for(const edge of shore.edges){
        const horizontal=edge==='north'||edge==='south';
        const sign=edge==='north'||edge==='west'?1:-1;
        const gx=edge==='east'?x+w:x,gy=edge==='south'?y+h:y;
        const g=ctx.createLinearGradient(gx,gy,gx+(horizontal?0:sign*w*.40),gy+(horizontal?sign*h*.45:0));
        g.addColorStop(0,lava?'rgba(255,139,36,.78)':'rgba(79,209,197,.70)');
        g.addColorStop(1,lava?'rgba(255,139,36,0)':'rgba(79,209,197,0)');
        ctx.fillStyle=g;ctx.fillRect(x,y,w+.65,h+.65);
      }
    }else{
      ctx.globalAlpha=.28;ctx.strokeStyle=rim;ctx.lineWidth=.75;
      ctx.beginPath();ctx.moveTo(x+3,y+h*.45);ctx.bezierCurveTo(x+w*.38,y+h*.32,
        x+w*.61,y+h*.60,x+w-3,y+h*.41);ctx.stroke();
    }
    ctx.restore();
    if(!waterMask&&!lava)drawSculptShoreFoam(ctx,{terrain,col,row,x,y,w,h,rim,foamPct:overlay.living?(terrain.waterFoamPct??60):60});
    if(waterMask){
      waterMask.save();
      // Only clear the current footprint when the real shoreline cuts it.
      // Never partially erase an adjacent coplanar wet tile at its seam.
      if(shore.edges.length){
        waterMask.clearRect(x,y,w,h);
        sculptWetShorePath(waterMask,x,y,w,h,shore);waterMask.clip();
      }
      waterMask.fillStyle='#fff';waterMask.fillRect(x,y,w,h);waterMask.restore();
    }
    }
    }
    if(part==='surface')continue;
    // A cascade band shares the original full-height gradient; clip both
    // static and animated layers, never restart the gradient at each band.
    if(wallBand){ctx.save();waterMask?.save();
      const top=row*h+h-wallBand[1]*rise,bottom=row*h+h-wallBand[0]*rise;
      ctx.beginPath();ctx.rect(x-3,top,w+6,bottom-top);ctx.clip();
      if(waterMask){waterMask.beginPath();waterMask.rect(x-3,top,w+6,bottom-top);waterMask.clip();}
    }
    if(visibleWall>0){
      const grad=ctx.createLinearGradient(x,y+h,x,y+h+visibleWall);
      grad.addColorStop(0,lava?'rgba(255,176,41,.92)':'rgba(107,217,240,.83)');
      grad.addColorStop(.65,lava?'rgba(225,61,12,.90)':'rgba(39,142,185,.83)');
      grad.addColorStop(1,lava?'rgba(106,16,8,.85)':'rgba(19,83,130,.64)');
      ctx.fillStyle=grad;
      ctx.fillRect(x,y+h,w+.7,visibleWall);
      waterMask?.clearRect(x,y+h,w+.7,visibleWall);
      ctx.fillStyle=lava?'rgba(255,216,100,.55)':'rgba(226,252,250,.42)';
      ctx.fillRect(x,y+h,w,.85);
    }
    if(col<terrain.width-1 && surface>
      (eastDepth?terrain.waterLevels[row*terrain.width+col+1]:sculptHeightAt(terrain,col+1,row))){
      ctx.fillStyle=lava?'rgba(115,28,9,.55)':'rgba(24,91,139,.44)';
      ctx.fillRect(x+w-2,y+h,3,Math.max(2,Math.min(depth*rise,6)));
      waterMask?.clearRect(x+w-2,y+h,3,Math.max(2,Math.min(depth*rise,6)));
    }
    if(wallBand){waterMask?.restore();ctx.restore();}
  }
  if(nativeRowOrder&&organicWater&&part!=='walls')for(const plane of organicWater.planes.values())
    for(let row=rowStart;row<rowEnd;row++)for(const {cell,rect} of plane.nativeExtras.get(row)??[])
      if(!includeCells||includeCells.has(cell.i))organicCell(plane,cell,[rect]);
  return count;
}
// Preview uses the EXACT same footprint weights as applySculptStroke.
// Each tinted tile is a cell that a click here would really affect.
export function drawSculptBrushPreview(ctx,{terrain,points=[],radius=3,edgeSoftness=0,
  mode='dig',target=3,strength=1,shape='circle',rockRoundness=null,tile=SCULPT_TILE,zoom=1,waterMaterialId=null,candidateTerrain=null}={}){
  if(!ctx||!terrain||!points.length)return Object.freeze({cells:0,centerHeight:null});
  const marks=sculptBrushFootprint(terrain,{points,radius,edgeSoftness,mode,shape});
  const waterMode=mode.startsWith('water-');
  const candidate=candidateTerrain??(waterMode
    ?applySculptWaterStroke(terrain,{points,radius,edgeSoftness,mode,target,strength,shape,waterMaterialId})
    :applySculptStroke(terrain,{points,radius,edgeSoftness,mode,target,strength,shape,rockRoundness}));
  const w=tile.width,h=tile.height,rise=tile.rise;
  const beforeMaterials=mode==='water-paint'?sculptWaterMaterialCells(terrain):null;
  const afterMaterials=mode==='water-paint'?sculptWaterMaterialCells(candidate):null;
  const tint=mode.startsWith('water-')?'#6be9ff':mode==='dig'?'#ffc181':mode==='raise'?'#9ee2ff':
    mode==='plateau'?'#b2ffb0':mode==='cliff-round'?'#ffdbaa':'#f4e6ba';
  ctx.save();
  for(const m of marks){
    const level=sculptHeightAt(terrain,m.x,m.y);
    const profileMode=mode==='cliff-round',mi=m.y*terrain.width+m.x;
    const next=profileMode?candidate.roundness[mi]:waterMode?sculptWaterAt(candidate,m.x,m.y):sculptHeightAt(candidate,m.x,m.y);
    const before=profileMode?terrain.roundness[mi]:waterMode?sculptWaterAt(terrain,m.x,m.y):level;
    if(mode==='water-paint'&&!sculptWaterAt(terrain,m.x,m.y))continue;
    const x=m.x*w,y=m.y*h-(mode==='water-paint'?terrain.waterLevels[mi]:level)*rise;
    ctx.globalAlpha=.12+.29*m.weight;
    ctx.fillStyle=tint;ctx.fillRect(x+.7,y+.7,w-1.4,h-1.4);
    ctx.globalAlpha=.30+.50*m.weight;
    ctx.strokeStyle=next!==before||beforeMaterials?.[mi]!==afterMaterials?.[mi]?'#f5ffff':'#d1d9dd';
    ctx.lineWidth=Math.max(.65,1/Math.max(.32,zoom));
    ctx.strokeRect(x+.9,y+.9,w-1.8,h-1.8);
  }
  const head=points[points.length-1];
  const cx=Math.floor(head.x),cy=Math.floor(head.y);
  const centerLevel=sculptHeightAt(terrain,cx,cy);
  const after=mode==='cliff-round'&&cx>=0&&cy>=0&&cx<terrain.width&&cy<terrain.height
    ?candidate.roundness[cy*terrain.width+cx]:waterMode?sculptWaterAt(candidate,cx,cy):sculptHeightAt(candidate,cx,cy);
  if(cx>=0&&cy>=0&&cx<terrain.width&&cy<terrain.height){
    const px=(cx+.5)*w,py=(cy+.5)*h-centerLevel*rise;
    ctx.globalAlpha=1;ctx.strokeStyle='#fff';ctx.lineWidth=1.5/Math.max(.32,zoom);
    ctx.beginPath();ctx.moveTo(px-6,py);ctx.lineTo(px+6,py);
    ctx.moveTo(px,py-6);ctx.lineTo(px,py+6);ctx.stroke();
    const label=mode==='water-paint'?'Texture d’eau':mode==='cliff-round'?'Arrondi '+after+' %':waterMode?'Eau '+after+' blocs':
      mode==='plateau'?'Niveau '+after:centerLevel+' → '+after;
    ctx.font='bold 12px system-ui,sans-serif';
    const labelW=ctx.measureText(label).width+18;
    const lx=Math.max(2,Math.min(terrain.width*w-labelW-2,px+10));
    const ly=py-56/Math.max(.7,zoom);
    ctx.fillStyle='rgba(15,31,42,.93)';ctx.fillRect(lx,ly-17,labelW,23);
    ctx.fillStyle='#f6fff9';ctx.fillText(label,lx+9,ly-1);
  }
  ctx.restore();
  return Object.freeze({cells:marks.length,centerHeight:after});
}
// A painted cell owns ONLY its exact top raster area. The former +0.65 px
// clip overscan re-stamped semi-transparent road and zone strokes over
// neighboring cells, leaving trails at tile joins. Adjacent clips share one
// mathematical boundary even with camera zoom; height projection is unchanged.
// A single read-only pixel boundary for BOTH authored WorldSurface clipping
// and translucent raised-ground altitude lighting. It never changes geometry
// or applies the same opacity twice on neighboring cells.
export function sculptPaintCellBoundsV1(ctx,x,y,w,h,knownTransform=undefined){
  // At DPR=1.5, for example, a logical y=21 is between device pixels.
  // Rounding both neighboring edges once closes seams without any overscan.
  // Sheared editor views retain the historic logical-coordinate fallback.
  const transform=knownTransform===undefined?(typeof ctx.getTransform==='function'?ctx.getTransform():null):knownTransform;
  if(transform&&Number.isFinite(transform.a)&&Number.isFinite(transform.d)&&
     Number.isFinite(transform.e)&&Number.isFinite(transform.f)&&
     Math.abs(transform.b)<1e-9&&Math.abs(transform.c)<1e-9&&
     transform.a>0&&transform.d>0){
    const x0=Math.round(transform.a*x+transform.e);
    const x1=Math.round(transform.a*(x+w)+transform.e);
    const y0=Math.round(transform.d*y+transform.f);
    const y1=Math.round(transform.d*(y+h)+transform.f);
    return {x:(x0-transform.e)/transform.a,
      y:(y0-transform.f)/transform.d,
      width:(x1-x0)/transform.a,height:(y1-y0)/transform.d};
  }
  return {x,y,width:w,height:h};
}
export function sculptPaintCellClipV1(ctx,x,y,w,h){
  const bounds=sculptPaintCellBoundsV1(ctx,x,y,w,h);
  ctx.beginPath();
  ctx.rect(bounds.x,bounds.y,bounds.width,bounds.height);
  ctx.clip();
}
// WorldSurface strokes are immutable authored geometry. Cache only visual
// paths, never material pixels or gameplay. Bound per-feature altitude cache.
const sculptStrokePaths=new WeakMap();
function sculptPreparedStroke(feature,level,rise){
  if(typeof Path2D!=='function'||!Object.isFrozen(feature)||!Object.isFrozen(feature.points))return null;
  let entries=sculptStrokePaths.get(feature);
  if(!entries){entries=new Map();sculptStrokePaths.set(feature,entries);}
  const key=level+':'+rise;
  if(entries.has(key))return entries.get(key);
  const y=-level*rise;
  const path=new Path2D();
  let feather=null;
  if(feature.brushShape==='square'){
    feather=new Path2D();
    // Use exactly the same canonical swept-square geometry as the old painter.
    const writer=p=>({beginPath(){},moveTo:(...a)=>p.moveTo(...a),lineTo:(...a)=>p.lineTo(...a),closePath:()=>p.closePath()});
    drawSquareSurfaceStrokePath(writer(feather),feature.points,feature.width+6,0,y);
    drawSquareSurfaceStrokePath(writer(path),feature.points,feature.width,0,y);
  }else{
    path.moveTo(feature.points[0].x,feature.points[0].y+y);
    for(let i=1;i<feature.points.length;i++)path.lineTo(feature.points[i].x,feature.points[i].y+y);
  }
  const entry={path,feather};entries.set(key,entry);
  if(entries.size>6)entries.delete(entries.keys().next().value);
  return entry;
}
// Conservative per-segment bounding boxes instead of the bounding rectangle
// of the whole stroke. A long winding stroke is no longer sent to unrelated
// cells. The margin covers both the feather and fractional device snapping.
// Only a decoded, static, entirely opaque image may replace its underlay.
// Alpha-bearing and animated user textures keep their existing layered path.
const opaqueSculptImages=new WeakMap();
function sculptOpaqueStaticImage(img){
  if(typeof HTMLImageElement==='undefined'||!(img instanceof HTMLImageElement)||!img.complete)return false;
  if(opaqueSculptImages.has(img))return opaqueSculptImages.get(img);
  let opaque=false;
  try{
    const w=img.naturalWidth,h=img.naturalHeight;
    if(w&&h&&w*h<=4194304){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      g.drawImage(img,0,0);
      const data=g.getImageData(0,0,w,h).data;opaque=true;
      for(let i=3;i<data.length;i+=4)if(data[i]!==255){opaque=false;break;}
    }
  }catch{/* CORS or unreadable texture: preserve normal paint. */}
  opaqueSculptImages.set(img,opaque);return opaque;
}
function sculptSegmentCoversCell(a,b,col,row,w,h,radius){
  // The convex round capsule is contained in both brush shapes. Checking
  // all four expanded corners proves coverage without guessing at joins.
  if(radius<=0)return false;
  const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
  for(const x of [col*w-1,(col+1)*w+1])for(const y of [row*h-1,(row+1)*h+1]){
    const t=d?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/d)):0;
    if((x-a.x-t*dx)**2+(y-a.y-t*dy)**2>radius*radius)return false;
  }
  return true;
}
const sculptStrokeBuckets=new WeakMap();
function sculptStrokeCellIndices(feature,terrain,w,h){
  const immutable=Object.isFrozen(feature)&&Object.isFrozen(feature.points);
  const key=[terrain.width,terrain.height,w,h].join(':');
  const cached=immutable?sculptStrokeBuckets.get(feature):null;
  if(cached?.key===key)return cached;
  const reach=feature.width/2+6,indices=new Set(),covered=new Set();
  for(let i=1;i<feature.points.length;i++){
    const a=feature.points[i-1],b=feature.points[i];
    const minx=Math.max(0,Math.floor((Math.min(a.x,b.x)-reach)/w));
    const maxx=Math.min(terrain.width-1,Math.floor((Math.max(a.x,b.x)+reach)/w));
    const miny=Math.max(0,Math.floor((Math.min(a.y,b.y)-reach)/h));
    const maxy=Math.min(terrain.height-1,Math.floor((Math.max(a.y,b.y)+reach)/h));
    for(let row=miny;row<=maxy;row++)for(let col=minx;col<=maxx;col++){
      const i=row*terrain.width+col;indices.add(i);
      if(!covered.has(i)&&sculptSegmentCoversCell(a,b,col,row,w,h,feature.width/2-3))covered.add(i);
    }
  }
  const entry={key,indices,covered};
  if(immutable)sculptStrokeBuckets.set(feature,entry);
  return entry;
}
// Canonical WorldSurface strokes are rasterized on top of sculpt terrain.
function sculptPaintByCell(ctx,terrain,tile,surface,paintImages,{replaceOpaqueZones=false}={}){
  if(!surface||!paintImages)return ()=>0;
  const features=[...(surface.zones??[]),...(surface.routes??[])];
  if(!features.length)return ()=>0;
  const {width:w,height:h,rise}=tile;
  const buckets=new Array(terrain.width*terrain.height);
  const patterns=new Map(),replacements=new Map();
  const zoneSet=new Set(surface.zones??[]),opaqueZones=new Set();
  const drawBorders=roadBorderCellPainter(ctx,terrain,tile,surface.routes??[],paintImages);
  for(const feature of features){
    const img=paintImages.get(feature.materialId);
    if(!(img?.naturalWidth??img?.width))continue;
    if(!patterns.has(feature.materialId)){
      const pattern=ctx.createPattern(img,'repeat');
      if(pattern?.setTransform&&typeof DOMMatrix!=='undefined')
        pattern.setTransform(new DOMMatrix().scale(.55));
      patterns.set(feature.materialId,pattern);
    }
    if(!patterns.get(feature.materialId))continue;
    const {indices,covered}=sculptStrokeCellIndices(feature,terrain,w,h);
    const opaque=zoneSet.has(feature)&&sculptOpaqueStaticImage(img);
    if(opaque)opaqueZones.add(feature);
    for(const i of indices){
      if(!buckets[i])buckets[i]=[];
      if(replaceOpaqueZones&&opaque&&covered.has(i)){
        // Last fully covering opaque zone owns this cell's ground. Earlier
        // paint is invisible here; keep all later transitions and roads.
        replacements.set(i,{pattern:patterns.get(feature.materialId),skipped:buckets[i].length+1+(replacements.get(i)?.skipped??0)});
        buckets[i]=[];
      }else buckets[i].push(feature);
    }
  }
  const paint=(col,row,level,x,y)=>{
    const index=row*terrain.width+col,items=buckets[index]??[];
    const skipped=replacements.get(index)?.skipped??0;
    if(!items.length&&!drawBorders?.hasCell(col,row))return skipped;
    // Base and paint share exactly the same device-pixel ownership. The
    // former opaque underpaint on join strips caused a brown grid: 100%
    // material at every seam versus 95% in the authored stroke interior.
    // Draw each translucent feather/core once; no seam-specific opacity.
    ctx.save();sculptPaintCellClipV1(ctx,x,y,w,h);
    for(const feature of items){
      const pattern=patterns.get(feature.materialId);
      if(!pattern||feature.points.length<2)continue;
      const prepared=sculptPreparedStroke(feature,level,rise);
      // Opaque ground has an opaque core everywhere, not just cached cells.
      // Only its feather is translucent: otherwise a tile grid appears at
      // the border between cached full cells and partially covered cells.
      const opaqueCore=opaqueZones.has(feature);
      if(prepared){
        if(prepared.feather){
          ctx.fillStyle=pattern;
          ctx.globalAlpha=.20;ctx.fill(prepared.feather);
          ctx.globalAlpha=opaqueCore?1:.95;ctx.fill(prepared.path);
        }else{
          ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=pattern;
          ctx.lineWidth=feature.width+6;ctx.globalAlpha=.20;ctx.stroke(prepared.path);
          ctx.lineWidth=feature.width;ctx.globalAlpha=opaqueCore?1:.95;ctx.stroke(prepared.path);
        }
        continue;
      }
      if(feature.brushShape==='square'){
        ctx.fillStyle=pattern;
        if(drawSquareSurfaceStrokePath(ctx,feature.points,feature.width+6,0,-level*rise)){
          ctx.globalAlpha=.20;ctx.fill();
        }
        if(drawSquareSurfaceStrokePath(ctx,feature.points,feature.width,0,-level*rise)){
          ctx.globalAlpha=opaqueCore?1:.95;ctx.fill();
        }
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(feature.points[0].x,feature.points[0].y-level*rise);
      for(let i=1;i<feature.points.length;i++)
        ctx.lineTo(feature.points[i].x,feature.points[i].y-level*rise);
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=pattern;
      ctx.lineWidth=feature.width+6;ctx.globalAlpha=.20;ctx.stroke();
      ctx.lineWidth=feature.width;ctx.globalAlpha=opaqueCore?1:.95;ctx.stroke();
    }
    drawBorders?.(col,row,level);
    ctx.restore();return items.length+skipped;
  };
  paint.baseAt=(col,row)=>replacements.get(row*terrain.width+col)?.pattern??null;
  return paint;
}

// V54: same per-cell authored visual profile now also rounds the GRASS
// shoulder of a convex hill. The canonical height-grid and the unedited
// 95 % cells stay byte-for-byte/pixel-for-pixel on their old paint path.
export function sculptHillTopProfile(terrain,col,row,tile=SCULPT_TILE){
  if(!terrain||!Array.isArray(terrain.roundness)||col<0||row<0||
     col>=terrain.width||row>=terrain.height||sculptWaterAt(terrain,col,row)>0)
    return Object.freeze({radius:0,corners:Object.freeze([])});
  const i=row*terrain.width+col,amount=terrain.roundness[i];
  // Reversibility: 95 is the published V50 default and is not an opt-in.
  if(amount<=95)return Object.freeze({radius:0,corners:Object.freeze([])});
  const level=terrain.levels[i];
  const exposed=(dx,dy)=>{
    const x=col+dx,y=row+dy;
    return x>=0&&y>=0&&x<terrain.width&&y<terrain.height&&
      sculptWaterAt(terrain,x,y)===0&&sculptHeightAt(terrain,x,y)<level;
  };
  const n=exposed(0,-1),e=exposed(1,0),s=exposed(0,1),w=exposed(-1,0);
  const corners=Object.freeze([n&&w,n&&e,s&&e,s&&w]);
  if(!corners.some(Boolean))return Object.freeze({radius:0,corners});
  const amountNormalized=(amount-95)/55;
  const radius=Math.min(tile.width*.60,tile.height*.76)*amountNormalized;
  return Object.freeze({radius,corners});
}
function sculptHillTopPath(ctx,x,y,w,h,{radius,corners}){
  const radii=corners.map(active=>active?radius:0);
  // A larger V59 radius must not make opposing corner arcs overlap within
  // the same cell (e.g. a thin strip one tile wide).
  for(const [i,j,limit] of [[0,1,w],[1,2,h],[2,3,w],[3,0,h]]){
    if(radii[i]+radii[j]>limit){const factor=limit/(radii[i]+radii[j]);
      radii[i]*=factor;radii[j]*=factor;}
  }
  const [tl,tr,br,bl]=radii;
  ctx.beginPath();ctx.moveTo(x+tl,y);
  ctx.lineTo(x+w-tr,y);
  if(tr)ctx.quadraticCurveTo(x+w,y,x+w,y+tr);
  ctx.lineTo(x+w,y+h-br);
  if(br)ctx.quadraticCurveTo(x+w,y+h,x+w-br,y+h);
  ctx.lineTo(x+bl,y+h);
  if(bl)ctx.quadraticCurveTo(x,y+h,x,y+h-bl);
  ctx.lineTo(x,y+tl);
  if(tl)ctx.quadraticCurveTo(x,y,x+tl,y);
  ctx.closePath();
}
// V59: a textured grass shoulder reaches slightly onto a DRY cliff lip.
// No second heightmap, collision, or walkable ramp is ever created.
export function sculptHillGrassShoulderWidth(terrain,col,row,tile=SCULPT_TILE,orientation='south'){
  if(!terrain||!Array.isArray(terrain.roundness)||col<0||row<0||
     col>=terrain.width||row>=terrain.height)return 0;
  const dx=orientation==='east'?1:0,dy=orientation==='east'?0:1;
  if(col+dx>=terrain.width||row+dy>=terrain.height||
     sculptWaterAt(terrain,col,row)>0||sculptWaterAt(terrain,col+dx,row+dy)>0||
     sculptHeightAt(terrain,col,row)<=sculptHeightAt(terrain,col+dx,row+dy))return 0;
  const intensity=Math.max(0,Math.min(1,(terrain.roundness[row*terrain.width+col]-95)/55));
  return Math.min(tile.width*.36,tile.height*.56)*intensity;
}
function drawSculptGrassShoulder(ctx,{x,y,band,width,pattern,baseColor,vertical=false}){
  if(band<=0)return;
  // Use the SAME grass material pattern as the upper walkable top. Rounded
  // stroke caps soften the tile-step silhouette rather than painting rocks.
  const pad=Math.min(band*.35,width*.28);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  ctx.strokeStyle=pattern??baseColor;ctx.lineWidth=band;
  ctx.beginPath();
  if(vertical){ctx.moveTo(x,y+pad);ctx.lineTo(x,y+width-pad);}
  else{ctx.moveTo(x+pad,y);ctx.lineTo(x+width-pad,y);}
  ctx.stroke();ctx.restore();
}
// V76 R13: one WORLD-anchored mineral pattern for ALL grass cutouts on a
// sculpted plateau. Never slice or reseed the HD atlas for each 28x21 cell.
// The original HD material adapter owns the source image and its theme.
export function sculptRoundedHillRockPattern(ctx,cliffHD,rockPalette='warm'){
  const layers=sculptCliffHDLayers(cliffHD);
  const image=layers?.[cliffAtlasTheme(rockPalette)];
  return image&&typeof ctx?.createPattern==='function'
    ?ctx.createPattern(image,'repeat'):null;
}
// The whole-hill contour is the sole visual geometry for every convex arc.
// Reusing it once per region gives smooth GRASS pixels at each curved corner,
// with no rectangular shadow/tint boxes cutting across the clipped texture.
export function drawSculptRoundedHillGrassLip(ctx,regions,tile,pattern,baseColor){
  const unique=new Set(regions.values());
  for(const region of unique){
    ctx.save();
    sculptClipRoundedHill(ctx,region,tile);
    sculptHillRegionOutline(ctx,region,tile);
    ctx.lineJoin='round';
    ctx.lineWidth=3.2;
    ctx.strokeStyle='rgba(16,37,28,.26)';
    ctx.stroke();
    ctx.lineWidth=1.8;
    ctx.strokeStyle=pattern??baseColor;
    ctx.stroke();
    ctx.restore();
  }
  return unique.size;
}
// V52: visible outside SOUTH edge, derived only from the last canonical row.
// Rock facing never participates in geometry, collision, water or traversal.
// Adjacent equal elevations/profiles are one wall to avoid tiled box seams.
export function sculptOuterSouthCliffRuns(terrain){
  if(!terrain||!Number.isInteger(terrain.width)||!Number.isInteger(terrain.height)||
     terrain.width<1||terrain.height<1)return Object.freeze([]);
  const row=terrain.height-1,runs=[];
  for(let col=0;col<terrain.width;){
    const index=row*terrain.width+col;
    const level=terrain.levels[index];
    if(level<=0||sculptWaterAt(terrain,col,row)>0){col++;continue;}
    let end=col+1;
    while(end<terrain.width){
      const next=row*terrain.width+end;
      if(terrain.levels[next]!==level||
         sculptWaterAt(terrain,end,row)>0)break;
      end++;
    }
    runs.push(Object.freeze({start:col,end,level,smoothness:0}));
    col=end;
  }
  return Object.freeze(runs);
}

// V53: optical seam continuity is strictly opt-in. Native 95 % profiles
// continue through V50/V52's exact legacy rock-face painter.
export function sculptRoundedSouthColumns(terrain,row){
  if(!terrain||!Array.isArray(terrain.roundness)||row<0||row>=terrain.height-1)
    return Object.freeze([]);
  const width=terrain.width,selected=new Set();
  const dryFace=col=>col>=0&&col<width&&
    sculptHeightAt(terrain,col,row)>sculptHeightAt(terrain,col,row+1)&&
    sculptWaterAt(terrain,col,row)<=0&&sculptWaterAt(terrain,col,row+1)<=0;
  for(let col=0;col<width;col++){
    if(!dryFace(col)||terrain.roundness[row*width+col]===95)continue;
    // Include a single neighbouring dry cliff face: the edited endpoint
    // blends into its neighbour instead of ending in a second square wall.
    for(let n=col-1;n<=col+1;n++)if(dryFace(n))selected.add(n);
  }
  return Object.freeze([...selected].sort((a,b)=>a-b));
}
// Span is proportional to the step and to the actual authored roundness.
// The old rectangle formula saturated for a 28px tile already at 95 %.
export function sculptSouthCliffJointSpan({width=28,delta=0,left=95,right=95}={}){
  const soften=Math.max(0,Math.min(1.5,(Number(left)+Number(right))/200));
  return Math.min(Math.max(0,Number(width))*.46,
    Math.max(0,Math.abs(Number(delta)||0))*.65)*(soften/1.5);
}
// Pure visual mask, never reused for collisions or surface geometry. Both
// top and foot are joined with a cubic fillet between adjacent height spans.
function sculptSouthCliffContinuousPath(ctx,faces,profiles,tile,{capLeft=true,capRight=true}={}){
  const {width:w,height:h,rise}=tile;
  const top=face=>face.y*h-face.upper*rise+h;
  const bottom=face=>face.y*h-face.lower*rise+h;
  const first=faces[0],last=faces[faces.length-1];
  const start=first.x*w,end=(last.x+1)*w;
  const cornerL=capLeft?sculptFaceContour({width:w,height:bottom(first)-top(first),
    smoothness:profiles[0]/100}).corner:0;
  const cornerR=capRight?sculptFaceContour({width:w,height:bottom(last)-top(last),
    smoothness:profiles.at(-1)/100}).corner:0;
  ctx.beginPath();
  ctx.moveTo(start,top(first)+cornerL);
  if(cornerL)ctx.quadraticCurveTo(start,top(first),start+cornerL,top(first));
  else ctx.lineTo(start,top(first));
  for(let i=0;i<faces.length-1;i++){
    const a=faces[i],b=faces[i+1],border=(a.x+1)*w;
    const ay=top(a),by=top(b);
    const span=sculptSouthCliffJointSpan({width:w,delta:by-ay,
      left:profiles[i],right:profiles[i+1]});
    ctx.lineTo(border-span,ay);
    if(span>0)ctx.bezierCurveTo(border-span*.18,ay,
      border+span*.18,by,border+span,by);
    else ctx.lineTo(border,by);
  }
  ctx.lineTo(end-cornerR,top(last));
  if(cornerR)ctx.quadraticCurveTo(end,top(last),end,top(last)+cornerR);
  else ctx.lineTo(end,top(last));
  ctx.lineTo(end,bottom(last)-cornerR);
  if(cornerR)ctx.quadraticCurveTo(end,bottom(last),end-cornerR,bottom(last));
  else ctx.lineTo(end,bottom(last));
  for(let i=faces.length-2;i>=0;i--){
    const a=faces[i],b=faces[i+1],border=(a.x+1)*w;
    const ay=bottom(a),by=bottom(b);
    const span=sculptSouthCliffJointSpan({width:w,delta:ay-by,
      left:profiles[i],right:profiles[i+1]});
    ctx.lineTo(border+span,by);
    if(span>0)ctx.bezierCurveTo(border+span*.18,by,
      border-span*.18,ay,border-span,ay);
    else ctx.lineTo(border,ay);
  }
  ctx.lineTo(start+cornerL,bottom(first));
  if(cornerL)ctx.quadraticCurveTo(start,bottom(first),start,bottom(first)-cornerL);
  else ctx.lineTo(start,bottom(first));
  ctx.closePath();
}
// Geometry-only presentation mask: a low-lying sprite must not be painted
// through the visible native cliff face. The painter itself is not duplicated:
// callers sample the already-rendered terrain raster through these rectangles.
// No new heightfield, collision, WorldObject or persisted layer is created.
export function sculptCliffOcclusionRectsV1(terrain,tile=SCULPT_TILE,{
  includeOuterSouthRim=true
}={}){
  if(!terrain)return Object.freeze([]);
  const {width:w,height:h,rise}=tile;
  const rects=[];
  for(const face of sculptFaces(terrain)){
    const rect=face.orientation==='east'
      ?sculptEastSeamBounds(tile,face.x,face.y,face.upper,face.lower)
      :{x:face.x*w,y:face.y*h-face.upper*rise+h,
        width:w,height:(face.upper-face.lower)*rise};
    if(rect.width>0&&rect.height>0)rects.push(Object.freeze(rect));
  }
  if(includeOuterSouthRim)for(const run of sculptOuterSouthCliffRuns(terrain))
    rects.push(Object.freeze({x:run.start*w,
      y:terrain.height*h-run.level*rise,
      width:(run.end-run.start)*w,height:run.level*rise}));
  return Object.freeze(rects);
}
export function drawSculptWaterSupport(ctx,bridge,rise,outline=false){
  const deck=bridgeTraversalRect(bridge);
  if(!deck)return;
  ctx.save();
  ctx.translate(deck.x,deck.y-bridge.level*rise);
  ctx.rotate(deck.rotation);
  ctx.fillStyle=outline?'rgba(54,211,209,.33)':'#967546';
  ctx.strokeStyle=outline?'#a5ffef':'#4c3b2b';
  ctx.fillRect(-deck.length/2,-deck.width/2,deck.length,deck.width);
  ctx.strokeRect(-deck.length/2,-deck.width/2,deck.length,deck.width);
  if(!outline){
    ctx.beginPath();
    for(let x=-deck.length/2+12;x<deck.length/2;x+=12){
      ctx.moveTo(x,-deck.width/2);ctx.lineTo(x,deck.width/2);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSculptTerrain(ctx,options={}){
  const result=drawSculptFlatTerrain(ctx,options);
  const {terrain,tile=SCULPT_TILE}=options;
  if(ctx&&terrain?.softHills?.length){
    const {softHills,...flat}=terrain;
    drawSculptSoftHillsV1(ctx,{terrain,tile,paintFlat:picture=>drawSculptFlatTerrain(picture,
      {...options,terrain:flat,waterMask:null,captureHeroOcclusion:false})});
  }
  return result;
}
function drawSculptFlatTerrain(ctx,{terrain,material,texture=null,
  rockPalette='warm',cliffAtlas=null,cliffHD=null,cliffMoss=false,
  sphereWallImages=null,
  overlays={},paintSurface=null,paintImages=null,tile=SCULPT_TILE,
  drawOuterSouthRim=true,ambientOcclusionPct=null,waterMask=null,organicReliefPreview=null,captureHeroOcclusion=false}={}){
  if(!terrain||!ctx)return {faceCount:0};
  const {width:w,height:h,rise}=tile;
  const colors=SCULPT_ROCK_PALETTES[rockPalette]??SCULPT_ROCK_PALETTES.warm;
  const baseColor=material?.render?.baseColor??'#677955';
  // Only a material explicitly authored without a base asset can use colour
  // in the organic pass. Missing/unloaded bitmaps must still wait/fallback.
  const finishes=terrain.reliefMaterials;
  const mapped=new Map();
  function finish(id){
    if(!id)return null;
    if(!mapped.has(id))mapped.set(id,worldPattern(ctx,id==='rock'
      ?sculptCliffHDLayers(cliffHD)?.[cliffAtlasTheme(rockPalette)]:sphereWallImages?.[id]));
    return mapped.get(id);
  }
  const flank=i=>finishes?.[i]?.wallMaterial;
  const organicSurfaceColor=material?.assets?.base===null&&!texture?baseColor:null;
  const pattern=texture&&typeof ctx.createPattern==='function'
    ?ctx.createPattern(texture,'repeat'):null;
  if(pattern?.setTransform&&typeof DOMMatrix!=='undefined')
    pattern.setTransform(new DOMMatrix().scale(.55));
  const totalWidth=terrain.width*w,totalHeight=terrain.height*h;
  const organicWater=overlays.water?.visible?sculptOrganicWaterShorePlan(terrain,tile,organicReliefPreview):null;
  const organicWaterShore=!!organicWater?.planes.size;
  let organicReliefBlocked='',organicRock=null,organicPaintTop=null,organicPaintedCells=0;
  // Reuse the native surface and road-border painter, with every route
  // projected only on its true authored height. No duplicate border algorithm.
  const zones=paintSurface?.zones??[];
  const paintZonesReady=zones.length>0&&zones.every(f=>{const img=paintImages?.get(f.materialId);return !!(img?.naturalWidth??img?.width);});
  const routes=paintSurface?.routes??[];
  // Use the original route and border assets. Never silently drop a side.
  const paintRoutesReady=routes.length>0&&routes.every(f=>{
    const img=paintImages?.get(f.materialId);
    if(!(img?.naturalWidth??img?.width))return false;
    if(!f.border?.enabled)return true;
    return [f.border.left,f.border.right].every(side=>{
      if(!side?.assetId||side.enabled===false)return true;
      const asset=ROAD_BORDER_ASSETS.find(a=>a.id===side.assetId),imgs=paintImages?.get(side.assetId);
      return !!asset&&Array.isArray(imgs)&&imgs.length===(asset.paths?.length??1)&&imgs.every(im=>!!(im?.naturalWidth??im?.width));
    });
  });
  if(organicReliefPreview){
    const rock=sculptCliffHDLayers(cliffHD)?.[cliffAtlasTheme(rockPalette)];organicRock=rock;
    const separatedWater=organicWaterSeparated(terrain,tile);
    const foregroundWater=!separatedWater&&organicWaterForegroundCompatible(terrain,tile);
    const depthGroups=!separatedWater&&!foregroundWater?organicWaterDepthGroups(terrain,tile):null;
    const waterPlane=!separatedWater&&!foregroundWater&&!depthGroups?organicWaterPlaneLevel(terrain):null;
    const waterPlanes=!separatedWater&&!foregroundWater&&!depthGroups&&waterPlane===null?organicWaterPlanes(terrain):null;
    const multiPlane=!!waterPlanes&&waterPlanes.size>1;
    // Supported water uses the same pinned north seam as dry rendering.
    const pinNorth=!!(separatedWater||foregroundWater||depthGroups)||waterPlane!==null||multiPlane||!terrain.waterLevels?.some((v,i)=>v>terrain.levels[i]);
    organicReliefBlocked=organicReliefPreviewBlockReason(terrain,{paintSurface,overlays,texture,surfaceColor:organicSurfaceColor,rock,paintZonesReady,paintRoutesReady,allowInvisibleCorridors:true,cliffMoss,drawOuterSouthRim,tile,separatedWater,foregroundWater,depthOrderedWater:!!depthGroups,planeWater:waterPlane!==null||multiPlane,pinNorth,allowMapEdges:true});
    // The full R5 land raster can coexist with water on a separated low
    // plane; no second land pass or rectangular composite. Do not
    // generate any artificial plateau on an entirely level map.
    const hasHeightDrop=terrain.levels.some(z=>z!==terrain.levels[0]);
    if(!organicReliefBlocked&&hasHeightDrop){
      if(paintZonesReady||paintRoutesReady||finishes){
        const zonePaint=paintZonesReady?sculptPaintByCell(ctx,terrain,tile,{...paintSurface,zones,routes:[]},paintImages):null;
        const routePaint=paintRoutesReady?sculptPaintByCell(ctx,terrain,tile,{...paintSurface,zones:[],routes},paintImages):null;
        // Zones follow the continuous organic cap. Roads and their borders
        // remain on their authored cell altitude only, never on a duplicate
        // lower terrace or underneath a raised plateau.
        organicPaintTop=(level)=>{for(let row=0;row<terrain.height;row++)for(let col=0;col<terrain.width;col++){
          const x=col*w,y=row*h-level*rise;
          const idx=row*terrain.width+col,cap=finish(finishes?.[idx]?.topMaterial);
          if(cap&&terrain.levels[idx] === level){ctx.fillStyle=cap;ctx.fillRect(x,y,w+.2,h+.2);}
          if(zonePaint)organicPaintedCells+=zonePaint(col,row,level,x,y);
          if(routePaint&&terrain.levels[row*terrain.width+col]===level)organicPaintedCells+=routePaint(col,row,level,x,y);
        }};
      }
      waterMask?.clearRect(0,-16*rise,totalWidth,totalHeight+16*rise);
      let behindCount=0;
      const paintBaseWater=depthGroups?()=>{behindCount=drawWaterVolume(ctx,{terrain,overlay:overlays.water,tile,waterMask,organicWater,includeCells:depthGroups.behind});}:null;
      const organicPlan=drawOrganicPilot(ctx,terrain,{...organicReliefPreview,surface:texture,surfaceColor:organicSurfaceColor,rock,paintTop:organicPaintTop,pinNorth,
        faceAt:finishes?(x,y,level)=>{
          const c=Math.floor(x/w),r=Math.floor(y/h);
          for(const row of [r,r-1,r+1])for(const col of [c,c-1,c+1]){
            if(col<0||col>=terrain.width)continue;
            const i=row*terrain.width+col;
            if(terrain.levels[i]===level&&flank(i))return finish(flank(i));
          }
        }:null,
        paintBaseWater,occlusionMask:depthGroups?waterMask:null});
      // Same native water owner, before and after the single organic land pass.
      let planeCount=0;
      if(waterPlane!==null&&overlays.water?.visible){
        const clipOptions={...organicReliefPreview,pinNorth};
        ctx.save();waterMask?.save();
        try{
          clipOrganicWaterPlane(ctx,terrain,organicPlan,waterPlane,clipOptions);
          if(waterMask)clipOrganicWaterPlane(waterMask,terrain,organicPlan,waterPlane,clipOptions);
          planeCount=drawWaterVolume(ctx,{terrain,overlay:overlays.water,tile,waterMask,organicWater});
        }finally{waterMask?.restore();ctx.restore();}
      }
      if(multiPlane&&overlays.water?.visible){
        const clipOptions={...organicReliefPreview,pinNorth};
        const patterns=new Map(),groups=waterPlanes,wallGroups=new Map();
        // Index the actual south drops and native east shore lips. The
        // lowest band of each fall is rendered first, then its upper bands.
        for(const [level,ids] of groups)for(const i of ids){
          const col=i%terrain.width,row=Math.floor(i/terrain.width);
          const drop=sculptWaterSouthDrop(terrain,col,row);
          const east=col<terrain.width-1&&(level>(sculptWaterAt(terrain,col+1,row)?terrain.waterLevels[i+1]:sculptHeightAt(terrain,col+1,row)));
          const bands=Math.max(drop,east?1:0);
          for(let z=level-bands;z<level;z++){
            if(!wallGroups.has(z))wallGroups.set(z,new Set());
            wallGroups.get(z).add(i);
          }
        }
        const drawClipped=(level,ids,part,wallBand=null)=>{
          if(!ids?.size)return 0;
          let wetBounds=null;
          if(wallBand){
            let l=Infinity,t=Infinity,rr=-Infinity,b=-Infinity;
            for(const i of ids){const x=i%terrain.width*w,y=(Math.floor(i/terrain.width)+1)*h;
              l=Math.min(l,x-4);rr=Math.max(rr,x+w+4);t=Math.min(t,y-wallBand[1]*rise-2);b=Math.max(b,y-wallBand[0]*rise+2);}
            wetBounds=[l,t,rr,b];
          }
          ctx.save();waterMask?.save();
          try{
            const opts={...clipOptions,includeCells:ids,wetBounds};
            clipOrganicWaterPlane(ctx,terrain,organicPlan,level,opts);
            if(waterMask)clipOrganicWaterPlane(waterMask,terrain,organicPlan,level,opts);
            return drawWaterVolume(ctx,{terrain,overlay:overlays.water,tile,waterMask,organicWater,waterPatterns:patterns,includeCells:ids,part,wallBand});
          }finally{waterMask?.restore();ctx.restore();}
        };
        // For vertical drops use the conservative lower depth of the
        // 1-level band, preventing water from showing through higher rock.
        for(let level=0;level<=16;level++){
          planeCount+=drawClipped(level,groups.get(level),'surface');
          drawClipped(level,wallGroups.get(level),'walls',[level,level+1]);
        }
      }
      const isolatedWaterCells=planeCount+behindCount+((separatedWater||foregroundWater||depthGroups)?drawWaterVolume(ctx,{terrain,overlay:overlays.water,tile,waterMask,organicWater,includeCells:depthGroups?.front??null}):0);
      return {faceCount:sculptFaces(terrain).length,faceRuns:0,outerCliffRuns:0,
        waterCells:isolatedWaterCells,roadCells:0,paintedCells:organicPaintedCells,sphereCount:0,terrainRampCount:0,
        worldWidth:totalWidth,worldHeight:totalHeight,organicReliefActive:true,organicReliefMode:'full',organicReliefSeparatedWater:separatedWater,organicReliefForegroundWater:foregroundWater,organicReliefDepthOrderedWater:!!depthGroups,organicReliefPlaneWater:waterPlane!==null,organicReliefMultiPlaneWater:multiPlane,organicWaterShore,organicReliefBlocked:'',
        ...(captureHeroOcclusion?{heroOcclusion:organicHeroOcclusionGeometryV1(organicPlan,{...organicReliefPreview,pinNorth})}:{})};
    }
  }
  // The outer cliff is deliberately disabled in the canonical 2.5D editor
  // and its Tester, including the decorative south fringe. Raised last-row
  // tops end BEFORE the bottom of this backing rectangle; a solid baseColor
  // leaked through as the broad grey/green slanted strip on Android. Carry
  // the EXACT same Material Registry texture underneath the raised tops.
  // Keep the original backing for callers that explicitly draw a cliff rim.
  // This is visual-only: no new cells, heights, collisions or saved paint.
  ctx.fillStyle=!drawOuterSouthRim&&pattern?pattern:baseColor;
  ctx.fillRect(0,0,totalWidth,totalHeight);
  const faces=sculptFaces(terrain);
  const south=new Map(),east=new Map();
  for(const face of faces)(face.orientation==='south'?south:east).set(face.y*terrain.width+face.x,face);
  let waterCells=0,roadCells=0,faceRuns=0;
  const waterPatterns=new Map();
  // R14: square height tops do not use legacy roundness visual profiles.
  const drawPaint=sculptPaintByCell(ctx,terrain,tile,paintSurface,paintImages,{replaceOpaqueZones:!overlays.road?.visible});
  // The flat baseColor backing is visible BELOW raised tiles at the south
  // boundary. In a snow-painted WorldSurface that formerly exposed forest
  // green (#536247), even though every playable tile was covered in snow.
  // Project the SAME authored surface zones onto the unchanged backing
  // *before* raised tops and cliffs. Roads remain on their actual tops;
  // no terrain height, material, collision, or saved WorldSurface is changed.
  // This is the existing paint renderer, not a new surface/texture authority.
  if(paintSurface?.zones?.length&&paintImages){
    const paintBacking=sculptPaintByCell(ctx,terrain,tile,
      {...paintSurface,zones:paintSurface.zones,routes:[]},paintImages,{replaceOpaqueZones:true});
    for(let row=0;row<terrain.height;row++)
      for(let col=0;col<terrain.width;col++)
        if(terrain.levels[row*terrain.width+col]>0){
          const replacement=paintBacking.baseAt?.(col,row);
          if(replacement){const b=sculptPaintCellBoundsV1(ctx,col*w,row*h,w,h);ctx.fillStyle=replacement;ctx.fillRect(b.x,b.y,b.width,b.height);}
          paintBacking(col,row,0,col*w,row*h);
        }
  }
  let paintedCells=0,organicWetContacts=0,organicWetCorners=0,organicNativeEdges=0,organicDryCorners=0;
  const wetReliefSettings=organicReliefPreview?normalizeReliefSettings(organicReliefPreview):null;
  const wetReliefEnabled=!!(wetReliefSettings&&overlays.water?.visible&&!drawOuterSouthRim);
  // Mixed maps keep ONE painter. There are no rectangular composite windows
  // and no second terrain raster, hence no artificial join on a flat top.
  const nativeComplexEnabled=!!(wetReliefSettings&&!drawOuterSouthRim&&!overlays.road?.visible);
  const complexBounds=nativeComplexEnabled?organicComplexProtectionBounds(terrain,tile):null;
  const nativeSafe=(col,row,x,y,ww=w,hh=h)=>nativeComplexEnabled&&
    !organicProjectedCellProtected(complexBounds,x,y,ww,hh)&&
    !organicWetCornerRoadProtected(paintSurface,col,row,w,h);
  const safeDryBevel=(col,row,x,y)=>nativeSafe(col,row,x,y)&&organicRock&&!cliffMoss&&
    (!zones.length||paintZonesReady)?organicDryCornerPlan(terrain,col,row,wetReliefSettings):[];
  // The native row painter preserves the caller's transform. Read its
  // device matrix once rather than allocating one DOMMatrix per tile.
  const topTransform=typeof ctx.getTransform==='function'?ctx.getTransform():null;
  for(let row=0;row<terrain.height;row++){
    // Draw all top surfaces of a row first, then contiguous wall runs.
    // A 6-cell cliff has one curved foot, not six square block bottoms.
    for(let col=0;col<terrain.width;col++){
      const idx=row*terrain.width+col,level=terrain.levels[idx];
      const x=col*w,y=row*h-level*rise;
      // Exactly the same device-pixel boundary as the authored paint. A
      // fractional unsnapped or overscanned grass rectangle can otherwise
      // repaint a pixel already owned by the adjacent painted top.
      const topBounds=sculptPaintCellBoundsV1(ctx,x,y,w,h,topTransform);
      const replacement=finish(finishes?.[idx]?.topMaterial)??drawPaint.baseAt?.(col,row);
      if(replacement){ctx.fillStyle=replacement;
        ctx.fillRect(topBounds.x,topBounds.y,topBounds.width,topBounds.height);
      }else{
        ctx.fillStyle=pattern??baseColor;
        ctx.fillRect(topBounds.x,topBounds.y,topBounds.width,topBounds.height);
      }
      waterMask?.clearRect(x,y,w+.6,h+.6);
      // The replacement occupies the exact same layer as an opaque zone
      // core. Do not put the hidden base's colour speckles over that core.
      if(!replacement){
      ctx.fillStyle=color(['rgba(255,255,255,.035)','rgba(0,0,0,.025)',
        'rgba(0,0,0,.01)'],col,row,2);
      ctx.fillRect(topBounds.x,topBounds.y,topBounds.width,topBounds.height);
      if(level>0){
        const variation=hash(col,row,91)%5;
        ctx.fillStyle=variation===0?'rgba(255,245,216,.15)':'rgba(39,49,38,.08)';
        ctx.fillRect(x+((hash(col,row,7)%15)+1),y+4,Math.max(2,w*.24),1.5);
      }
      }
      if(drawRibbonCell(ctx,{kind:'road',col,row,x,y,w,h,overlay:overlays.road}))roadCells++;
      paintedCells+=drawPaint(col,row,level,x,y);
      const wetEdges=wetReliefEnabled?organicWetContactEdges(terrain,col,row):[];
      // Keep wet and dry bevels mutually exclusive so no double crest.
      const nativeSettings=nativeSafe(col,row,x,y)?wetReliefSettings:null;
      const dryCorners=nativeSettings&&!wetEdges.length?safeDryBevel(col,row,x,y):[];
      organicDryCorners+=dryCorners.length;
      organicNativeEdges+=drawSculptGroundReliefLighting(ctx,{terrain,col,row,x,y,w,h,ambientOcclusionPct,
        organicNativeSettings:nativeSettings,organicNativeCorners:dryCorners,organicRock})??0;
      if(wetReliefEnabled){
        const edges=wetEdges;
        if(edges.length){
          organicWetContacts+=edges.length;
          const corners=organicRock&&!cliffMoss&&nativeSafe(col,row,x,y)
            ?organicWetCornerPlan(terrain,col,row,wetReliefSettings):[];
          organicWetCorners+=corners.length;
          drawOrganicWetCrest(ctx,{edges,corners,rock:organicRock,x,y,w,h,settings:wetReliefSettings});
        }
      }
      const side=east.get(idx);
      if(side){
        const bounds=sculptEastSeamBounds(tile,col,row,side.upper,side.lower);
        waterMask?.clearRect(bounds.x,bounds.y,bounds.width,bounds.height);
        rockFace(ctx,{...bounds,facePattern:finish(flank(idx)),
          colors,seed:idx+54,sun:0,smoothness:0,
          rockPalette,cliffAtlas,cliffHD,cliffMoss});
      }
    }
    for(let col=0;col<terrain.width;){
      const idx=row*terrain.width+col,first=south.get(idx);
      if(!first){col++;continue;}
      let end=col+1;

      while(end<terrain.width){
        const adjacent=south.get(row*terrain.width+end);
        if(!adjacent||flank(row*terrain.width+end)!==flank(idx)||adjacent.upper!==first.upper||adjacent.lower!==first.lower)break;
        end++;
      }
      const x=col*w,y=row*h-first.upper*rise+h;
      const width=(end-col)*w,height=(first.upper-first.lower)*rise;
      waterMask?.clearRect(x-2,y,width+4,height+3);
      // One continuous HD rock wall beneath straight grass edges.
      rockFace(ctx,{x,y,width,height,colors,seed:idx,sun:1,smoothness:0,facePattern:finish(flank(idx)),
        rockPalette,cliffAtlas,cliffHD,cliffMoss});
      if(wetReliefSettings)for(let c=col;c<end;c++){
        const contact=wetReliefEnabled?organicWetContactEdges(terrain,c,row).find(e=>e.side==='south'):null;
        if(contact)drawOrganicWetWall(ctx,{x:c*w,y,width:w,height:Math.min(height,contact.exposed*rise),settings:wetReliefSettings});
        else if(nativeSafe(c,row,c*w,y,w,height)){
          const i=row*terrain.width+c,j=i+terrain.width;
          if(row+1<terrain.height&&(terrain.waterLevels?.[i]??-1)<=terrain.levels[i]&&
             (terrain.waterLevels?.[j]??-1)<=terrain.levels[j])
            drawOrganicWetWall(ctx,{x:c*w,y,width:w,height,settings:wetReliefSettings});
        }
      }
      faceRuns++;col=end;
    }
    // Painter order: water belongs to its own absolute-height layer. Paint it
    // before the next (foreground) land row, never over every finished cliff.
    waterCells+=drawWaterVolume(ctx,{terrain,overlay:overlays.water,tile,
      rowStart:row,rowEnd:row+1,waterMask,waterPatterns,organicWater,nativeRowOrder:true});
  }

  // Outside-world front rim is a V50 HD cliff, not untextured baseColor.
  // Derive it from the final canonical dry row; no phantom gameplay faces.
  const outerSouthRuns=drawOuterSouthRim?sculptOuterSouthCliffRuns(terrain):[];
  for(const run of outerSouthRuns){
    rockFace(ctx,{x:run.start*w,y:totalHeight-run.level*rise,
      width:(run.end-run.start)*w,height:run.level*rise,
      colors,seed:terrain.width*terrain.height+run.start,
      sun:1,smoothness:run.smoothness,rockPalette,cliffAtlas,cliffHD,cliffMoss});
  }
  // V76: render independent analytic relief after the legacy stepped land.
  // Geometry and collision both read terrain.spheres; no fake rounded tiles.
  if(waterMask){
    // Replay the same final relief renderer into the alpha mask, not a second height model.
    waterMask.save();waterMask.globalCompositeOperation='destination-out';
    drawSculptSphereMeshes(waterMask,{terrain,tile,texture:null,baseColor:'#fff',rockPaletteColors:colors,rockTexture:null,rockPalette,sphereWallImages:null});
    for(const bridge of sculptNavigationWaterSupports(terrain))if(bridge.visibleInPlay)drawSculptWaterSupport(waterMask,bridge,rise);
    for(const ramp of sculptTerrainRampProjections(terrain))if(!ramp.navigationOnly)drawSculptRamp(waterMask,ramp,terrain,{tileWidth:w,tileHeight:h,rise,texture:null,baseColor:'#fff'});
    waterMask.restore();
  }
  const sphereCount=drawSculptSphereMeshes(ctx,{terrain,tile,texture,baseColor,
    rockPaletteColors:colors,rockTexture:cliffHD,rockPalette,sphereWallImages});
  // Native ground relief: the same grassy surface material as the terrain,
  // now follows a continuous elevation mesh from the two real bank levels.
  // No object draw path, duplicated collision or billboard scale.
  for(const bridge of sculptNavigationWaterSupports(terrain)){
    if(bridge.visibleInPlay)drawSculptWaterSupport(ctx,bridge,rise);
  }
  let terrainRampCount=0;
  for(const ramp of sculptTerrainRampProjections(terrain)){
    // Navigation-only permission corridors are physical but invisible in play.
    // Their collision corridor is still provided by the SAME ramp projection.
    if(ramp.navigationOnly)continue;
    if(drawSculptRamp(ctx,ramp,terrain,{
      tileWidth:w,tileHeight:h,rise,texture,baseColor}))terrainRampCount++;
  }
  return {faceCount:faces.length,faceRuns,outerCliffRuns:outerSouthRuns.length,waterCells,roadCells,paintedCells,sphereCount,terrainRampCount,worldWidth:totalWidth,worldHeight:totalHeight,organicWaterShore,organicReliefActive:organicWetContacts>0||organicNativeEdges>0,organicReliefMode:'native',organicReliefFallbackReason:organicReliefPreview?(organicReliefBlocked||(!terrain.levels.some(z=>z!==terrain.levels[0])?'Terrain sans différence de hauteur':'')):'',organicReliefDryCornerCount:organicDryCorners,organicReliefNativeEdgeCount:organicNativeEdges,organicReliefPatchCount:0,organicReliefSegmentCount:0,organicReliefWetContactCount:organicWetContacts,organicReliefWetCornerCount:organicWetCorners,organicReliefBlocked:organicWetContacts||organicNativeEdges?'':organicReliefBlocked||'Aucun bord de relief à traiter'};
}

// Only the animated surface and real shore contacts; clipping is performed by
// the caller with the water visibility mask produced in native painter order.
const wetCellCache=new WeakMap();
function visibleWaterCells(terrain,tile){
 const signature=[tile.width,tile.height,tile.rise].join(':');
 const cached=wetCellCache.get(terrain);
 if(cached?.signature===signature)return cached.groups;
 const ids=sculptWaterMaterialCells(terrain),groups=new Map();
 for(let row=0;row<terrain.height;row++)for(let col=0;col<terrain.width;col++){
  if(!sculptWaterAt(terrain,col,row))continue;
  const i=row*terrain.width+col,id=ids[i];
  if(!groups.has(id))groups.set(id,[]);
  const profile=sculptWetShoreProfile(terrain,col,row,tile);
  groups.get(id).push({row,col,x:col*tile.width,y:row*tile.height-terrain.waterLevels[i]*tile.rise,
    depth:sculptWaterAt(terrain,col,row),shore:profile.edges.length>0,profile});
 }
 wetCellCache.set(terrain,{signature,groups});return groups;
}
// One exact, bounded, most-recent visible geometry per material group. A
// fractional camera shift that does not change cell membership cannot
// invalidate the plan. Neither time nor authored surface pixels live here.
const wetRegionPlanCache=new WeakMap();
function wetRegionPlan(cells,w,h,viewport){
 const inView=c=>!viewport||(c.x+w>=viewport.minX&&c.x<=viewport.maxX&&c.y+h>=viewport.minY&&c.y<=viewport.maxY);
 const prior=wetRegionPlanCache.get(cells);
 // Cell positions and extents are integral with the native tile. Use an
 // equivalent integer comparison key, never a padded/approximate viewport.
 const integral=Number.isInteger(w)&&Number.isInteger(h)&&cells.every(c=>Number.isInteger(c.x)&&Number.isInteger(c.y));
 const key=!viewport?'all':integral?[Math.ceil(viewport.minX-w),Math.floor(viewport.maxX),Math.ceil(viewport.minY-h),Math.floor(viewport.maxY)].join(':'):
  [viewport.minX,viewport.maxX,viewport.minY,viewport.maxY].join(':');
 if(prior?.key===key)return prior.plan;
 const selected=cells.filter(inView);
 // A camera may move within the same set of visible tiles even if the
 // integer bounds have changed. Reuse exactly the same compound paths.
 if(prior&&selected.length===prior.selected.length&&selected.every((c,i)=>c===prior.selected[i])){
  prior.key=key;return prior.plan;
 }
 const depths=new Map(),shores=new Map();
 for(const cell of selected){
  const {x,y,depth}=cell;
  if(!depths.has(depth))depths.set(depth,[]);
  depths.get(depth).push(cell);
  if(cell.shore)for(const edge of cell.profile.edges){
   const horizontal=edge==='north'||edge==='south';
   const line=horizontal?y+(edge==='south'?h:0):x+(edge==='east'?w:0);
   const key=edge+':'+line;
   if(!shores.has(key))shores.set(key,{edge,line,cells:[]});
   shores.get(key).cells.push(cell);
  }
 }
 const plan={visible:selected.length,region:prepareWetRegion(selected,w,h),
  depths:[...depths].map(([depth,region])=>({depth,region:prepareWetRegion(region,w,h)})),
  shores:[...shores.values()].map(({edge,line,cells})=>({edge,line,region:prepareWetRegion(cells,w,h)})),
  foam:selected.filter(c=>c.shore)};
 wetRegionPlanCache.set(cells,{key,selected,plan});return plan;
}
// Preserve the exact native rectangle union (including overlapping water
// elevations). Store one compound path, not a second painted surface.
function prepareWetRegion(cells,w,h){
 if(!cells.length)return null;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const seen=new Set();
 for(const {x,y} of cells){
  minX=Math.min(minX,x);minY=Math.min(minY,y);
  maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  seen.add(x+':'+y);
 }
 const nx=(maxX-minX)/w+1,ny=(maxY-minY)/h+1;
 if(Number.isInteger(nx)&&Number.isInteger(ny)&&seen.size===nx*ny&&
    cells.every(({x,y})=>Number.isInteger((x-minX)/w)&&Number.isInteger((y-minY)/h)))
  return {rect:[minX,minY,nx*w,ny*h]};
 const path=typeof Path2D==='function'?new Path2D():null;
 if(path)for(const {x,y} of cells)path.rect(x,y,w,h);
 return {path,cells,w,h};
}
function fillPreparedWetRegion(ctx,region){
 if(!region)return;
 if(region.rect){ctx.fillRect(...region.rect);return;}
 if(region.path){ctx.fill(region.path);return;}
 ctx.beginPath();
 for(const {x,y} of region.cells)ctx.rect(x,y,region.w,region.h);
 ctx.fill();
}
export function drawSculptLivingWaterLayer(ctx,{terrain,tile=SCULPT_TILE,timeSeconds=0,fps=8,viewport,foamPct=60,organicReliefPreview=null}){
 const organic=sculptOrganicWaterShorePlan(terrain,tile,organicReliefPreview);
 if(organic){
  let visible=0;
  for(const plane of organic.planes.values()){
   ctx.save();clipOrganicWaterShore(ctx,plane);
   for(const material of plane.materials.values()){
    const b=material.bounds;
    if(viewport&&(b.maxX<viewport.minX||b.minX>viewport.maxX||b.maxY<viewport.minY||b.minY>viewport.maxY))continue;
    const sprite=animatedSurfaceSprite(material.id,surfaceMaterialFrame(material.id,timeSeconds,fps));
    const pattern=sprite?ctx.createPattern(sprite,'repeat'):null;
    ctx.save();if(material.path)ctx.clip(material.path);else clipOrganicWaterRects(ctx,material.rects);
    if(pattern){
     ctx.fillStyle=pattern;ctx.globalAlpha=1;fillOrganicWaterRegion(ctx,material);
     ctx.fillStyle=material.id==='water.lava'?'#40110a':'#102a51';
     for(const region of material.depthRegions){ctx.globalAlpha=Math.min(.26,.035*region.depth);fillOrganicWaterRegion(ctx,region);}
     visible+=material.cells.filter(c=>!viewport||c.rects.some(r=>r.x+r.w>=viewport.minX&&r.x<=viewport.maxX&&r.y+r.h>=viewport.minY&&r.y<=viewport.maxY)).length;
    }
    drawOrganicWaterShore(ctx,material,{timeSeconds,foamPct});ctx.restore();
   }
   ctx.restore();
  }
  return visible;
 }
 const groups=visibleWaterCells(terrain,tile),{width:w,height:h}=tile;
 let visible=0;
 for(const [id,cells] of groups){
  const sprite=animatedSurfaceSprite(id,surfaceMaterialFrame(id,timeSeconds,fps));
  const pattern=sprite?ctx.createPattern(sprite,'repeat'):null;
  const plan=wetRegionPlan(cells,w,h,viewport);
  if(pattern){
   const lava=id==='water.lava';
   ctx.save();ctx.fillStyle=pattern;ctx.globalAlpha=1;
   visible+=plan.visible;
   fillPreparedWetRegion(ctx,plan.region);
   ctx.fillStyle=lava?'#40110a':'#102a51';
   for(const {depth,region} of plan.depths){
    ctx.globalAlpha=Math.min(.26,.035*depth);
    fillPreparedWetRegion(ctx,region);
   }
   // A continuous gradient per aligned real shore, never per tile seam.
   // Orthogonal gradients can still meet naturally at an outer corner.
   ctx.globalAlpha=.68;
   for(const {edge,line,region} of plan.shores){
    const horizontal=edge==='north'||edge==='south',sign=edge==='north'||edge==='west'?1:-1;
    const gx=horizontal?0:line,gy=horizontal?line:0;
    const gradient=ctx.createLinearGradient(gx,gy,gx+(horizontal?0:sign*w*.40),gy+(horizontal?sign*h*.45:0));
    gradient.addColorStop(0,lava?'rgba(255,139,36,.78)':'rgba(79,209,197,.70)');
    gradient.addColorStop(1,lava?'rgba(255,139,36,0)':'rgba(79,209,197,0)');
    ctx.fillStyle=gradient;fillPreparedWetRegion(ctx,region);
   }
   ctx.restore();
  }
  if(id!=='water.lava'&&foamPct>0)for(const cell of plan.foam){
   drawSculptShoreFoam(ctx,{terrain,col:cell.col,row:cell.row,x:cell.x,y:cell.y,w,h,rim:'#f1fff9',timeSeconds,foamPct,profile:cell.profile});
  }
 }
 return visible;
}
