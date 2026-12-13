import {pointInWorldAreaBoundary} from "../world/world-area-geometry.js";
import {sculptSphereSilhouette} from "./sculpt-sphere-mesh.js";
import {interiorWallMaterial} from '../world/interior-material-catalog.js';

// Native Canvas wall finish: reusable, small repeating procedural tiles.
// This is an appearance adapter only. The wall segment in WorldArea owns collision.
const tiles=new Map();
export function interiorWallTile(key){
  const m=interiorWallMaterial(key);
  if(typeof document==='undefined')return null;
  let tile=tiles.get(m.id);
  if(!tile){
    tile=document.createElement('canvas');tile.width=72;tile.height=72;
    const g=tile.getContext('2d');
    g.fillStyle=m.fill;g.fillRect(0,0,72,72);
    g.lineWidth=2;g.strokeStyle=m.stroke;g.globalAlpha=.62;
    if(m.id==='wood'){
      for(let x=0;x<72;x+=18){
        g.beginPath();g.moveTo(x,0);g.lineTo(x,72);g.stroke();
        g.beginPath();g.moveTo(x+6,6);g.lineTo(x+6,62);g.stroke();
        g.beginPath();g.moveTo(x,32);g.lineTo(x+18,32);g.stroke();
      }
    }else if(m.id==='brick'||m.id==='stone'||m.id==='dark-stone'){
      const hh=m.id==='brick'?12:18, ww=36;
      for(let row=0,y=0;y<=72;y+=hh,row++){
        g.beginPath();g.moveTo(0,y);g.lineTo(72,y);g.stroke();
        for(let x=-(row%2?ww/2:0);x<90;x+=ww){
          g.beginPath();g.moveTo(x,y);g.lineTo(x,y+hh);g.stroke();
        }
      }
    }else{
      g.fillStyle='#fff7df';g.globalAlpha=.18;
      for(let i=0;i<70;i++){const x=(i*37)%72,y=(i*23)%72;g.fillRect(x,y,1.4,1.4);}
    }
    tiles.set(m.id,tile);
  }
  return tile;
}
function finish(ctx,key){
  const tile=interiorWallTile(key);
  return (tile&&typeof ctx.createPattern==='function'?ctx.createPattern(tile,'repeat'):null)??interiorWallMaterial(key).fill;
}
// One projected art rectangle for painting, picking and direct wall drag.
export function interiorWallDecorationGeometry(edge,item,img,{wallLevels=6,rise=18,cameraPitch=1}={}){
  if(!edge||!img?.width||!img.height)return null;
  const {a,b}=edge,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(!length)return null;
  const lift=wallLevels*rise/Math.max(.5,cameraPitch);
  const width=Math.min(item.size,length,wallLevels*rise*img.width/img.height);
  const height=width*img.height/img.width/cameraPitch;
  const t=(width/2+(length-width)*item.position)/length;
  const side=Math.abs(dx)<1,sx=side?Math.min(1,14/width):dx/length,sy=side?0:dy/length;
  return {x:a.x+t*dx,y:a.y+t*dy-height/2-(lift-height)*item.elevation,
    width,height,lift,dx,dy,length,sx,sy};
}
export function interiorWallDecorationContains(g,point,padding=0){
  if(!g||!g.sx)return false;
  const x=(point.x-g.x)/g.sx,y=point.y-g.y-g.sy*x;
  return Math.abs(x)<=g.width/2+padding/Math.abs(g.sx)&&Math.abs(y)<=g.height/2+padding;
}
export function moveInteriorWallDecoration(item,g,delta){
  const clamp=n=>Math.max(0,Math.min(1,n));
  const span=g.length-g.width;
  const position=Math.abs(g.dx)>=1&&span>0?clamp(item.position+delta.x*g.length/(g.dx*span)):item.position;
  const dy=(position-item.position)*span*g.dy/g.length;
  const free=g.lift-g.height;
  const elevation=free>0?clamp(item.elevation+(dy-delta.y)/free):item.elevation;
  return {...item,position,elevation};
}
// Read-only V79 room envelope, authored in the SAME terrain/camera coordinate
// space as the existing Sculpt renderer. Collision remains in Collision World.
// Back and side walls are visible; the south/front wall is cut away so the
// hero and interior stay readable at camera 35–90°. No bitmap collision masks.
export function drawSculptInteriorWalls(ctx,terrain,{tileWidth=28,tileHeight=21,
  rise=18,wallLevels=6,doorway=null,doorScale=.58,walls=[],cameraPitch=1,
  stairPortals=[],boundaryPoints=null,wallMaterialId='plaster',doorImage=null,connectorImages=null,decorations=[],imageFor=null,clipPartition=null,partitionSlices=null,selectedDecoration=-1,pass='all'}={}){
  if(!terrain)return;
  const w=terrain.width*tileWidth,h=terrain.height*tileHeight;
  const lift=wallLevels*rise/Math.max(.5,cameraPitch);
  const wallFinish=finish(ctx,wallMaterialId);
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  if(pass!=='details'){
  // For shaped rooms draw the canonical polygon perimeter. 2.5D wall
  // faces remain presentation only: Collision World reads WorldArea.boundary.
  if(Array.isArray(boundaryPoints)&&boundaryPoints.length>=3){
    const points=boundaryPoints,edges=interiorEnvelopeEdges(points);
    // The projected thickness is a continuous strip through each shared
    // vertex. South-facing edges are open, including re-entrant cutouts.
    for(const {a,b} of edges){
      ctx.fillStyle=wallFinish;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
      ctx.lineTo(b.x,b.y-lift);ctx.lineTo(a.x,a.y-lift);ctx.closePath();ctx.fill();
      ctx.strokeStyle=wallFinish;ctx.lineWidth=14;ctx.stroke();
    }
    for(const {a,b} of edges){
      ctx.strokeStyle='#d0b399';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(a.x,a.y-lift);ctx.lineTo(b.x,b.y-lift);ctx.stroke();
    }
  }else{
  // Back wall — beyond the north edge, not covering the player.
  ctx.fillStyle=wallFinish;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,0);
  ctx.lineTo(w,-lift);ctx.lineTo(0,-lift);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#cbb69b';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(0,-lift);ctx.lineTo(w,-lift);ctx.stroke();
  // Side walls have the same upright height as the back; the front stays open.
  ctx.fillStyle=wallFinish;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,h);
  ctx.lineTo(-14,h-lift);ctx.lineTo(-14,-lift);ctx.lineTo(0,-lift);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#d0b399';ctx.beginPath();
  ctx.moveTo(0,-lift);ctx.lineTo(0,h-lift);ctx.stroke();
  // Right side face extends outside the floor, not over the actor.
  ctx.fillStyle=wallFinish;
  ctx.beginPath();ctx.moveTo(w,0);ctx.lineTo(w,h);
  ctx.lineTo(w+14,h-lift);ctx.lineTo(w+14,-lift);ctx.lineTo(w,-lift);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#d0b399';ctx.beginPath();ctx.moveTo(w+14,-lift);ctx.lineTo(w+14,h-lift);ctx.stroke();
  // Keep the front threshold open.
  ctx.strokeStyle='rgba(237,208,173,.78)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(w,0);ctx.lineTo(w,h);ctx.stroke();
  ctx.setLineDash([6,4]);ctx.strokeStyle='rgba(238,216,183,.45)';
  ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(w*.41,h);
  ctx.moveTo(w*.59,h);ctx.lineTo(w,h);ctx.stroke();
  }
  }
  if(pass!=='details'&&decorations.length&&imageFor){
    const points=boundaryPoints??[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
    const edges=interiorEnvelopeEdges(points);
    for(const [index,item] of decorations.entries()){
      const edge=edges.find(e=>e.index===item.edge),img=imageFor(item.assetId);
      const g=interiorWallDecorationGeometry(edge,item,img,{wallLevels,rise,cameraPitch});
      if(!g)continue;
      const {x,y,width,height,sx,sy}=g;
      ctx.save();ctx.translate(x,y);ctx.transform(sx,sy,0,1,0,0);
      ctx.drawImage(img,-width/2,-height/2,width,height);
      if(index===selectedDecoration){
        ctx.strokeStyle='#ffe89e';ctx.lineWidth=2;ctx.strokeRect(-width/2,-height/2,width,height);
      }
      ctx.restore();
    }
  }
  if(pass==='envelope'){ctx.restore();return;}
  // The same WorldArea wall segments are rendered here as read-only geometry;
  // Collision World tests their original coordinates, not these polygons.
  for(const wall of [...walls].sort((a,b)=>
    (a.a.y+a.b.y)-(b.a.y+b.b.y))){
    const z=wall.height/Math.max(.5,cameraPitch);
    for(const {a,b,level} of partitionSlices?.(terrain,wall,{width:tileWidth,height:tileHeight})??[{...wall,level:0}]){
    ctx.save();
    clipPartition?.({x:(a.x+b.x)/2,y:(a.y+b.y)/2},level,wall.height);
    ctx.translate(0,-level*rise);
    const width=wall.thickness;
    ctx.fillStyle=wallFinish;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    ctx.lineTo(b.x,b.y-z);ctx.lineTo(a.x,a.y-z);
    ctx.closePath();ctx.fill();
    ctx.strokeStyle='#dbc3a3';ctx.lineWidth=Math.max(2,width*.35);
    ctx.beginPath();ctx.moveTo(a.x,a.y-z);ctx.lineTo(b.x,b.y-z);ctx.stroke();
    ctx.strokeStyle='rgba(20,16,12,.36)';ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    ctx.restore();
    }
  }
  // Explicit perimeter: shaped rooms visibly remove the excluded corners.
  if(pass==="all"&&boundaryPoints?.length>=3){
    ctx.save();ctx.lineWidth=4;ctx.setLineDash([9,5]);ctx.strokeStyle='#f3cb82';
    ctx.beginPath();boundaryPoints.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
    ctx.closePath();ctx.stroke();ctx.restore();
  }
  // Native Portal markers only: the transition and target Spawn are NOT
  // derived from the artwork. No second collision or stair authority.
  for(const portal of stairPortals){
    if(portal.trigger?.kind!=='point')continue;
    const {x,y}=portal.trigger;
    ctx.save();ctx.setLineDash([]);ctx.textAlign='center';
    // Turn only the standing artwork about the exact Portal trigger. The
    // Source Portal and target Spawn keep their canonical world X/Y positions.
    const rotation=(Number(portal.visual?.rotationDeg)||0)*Math.PI/180;
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.translate(-x,-y);
    const img=connectorImages?.get(portal.visual?.assetId);
    if(img?.complete&&img.naturalWidth){ctx.drawImage(img,x-31,y-65,62,71);}
    else if(portal.visual?.assetId==='ladder.wood'){
      ctx.lineWidth=5;ctx.strokeStyle='#b78654';
      ctx.beginPath();ctx.moveTo(x-20,y-57);ctx.lineTo(x-20,y+8);
      ctx.moveTo(x+20,y-57);ctx.lineTo(x+20,y+8);ctx.stroke();
      ctx.lineWidth=3;ctx.strokeStyle='#ebc48b';
      for(let yy=y-45;yy<=y;yy+=12){ctx.beginPath();ctx.moveTo(x-18,yy);ctx.lineTo(x+18,yy);ctx.stroke();}
    }
    ctx.restore(); // artwork only; the Portal remains usable in play mode
    // No oversized ↑/↓ badges: they obscured the actual stairs and looked
    // like a physical prop. The button in the game HUD already describes
    // Monter / Descendre when the hero reaches this Portal.
    ctx.restore();
  }
  // Temporary asset-independent door, sized like an actual standing door.
  // This visible doorway is anchored to the SAME exitPortal.trigger.
  if(doorway?.kind==='point'&&Number.isFinite(doorway.x)&&
     Number.isFinite(doorway.y)){
    const x=doorway.artX??doorway.x; // presentation only; the Portal is unchanged
    const baseY=doorway.artY??doorway.y;
    const doorHeight=91/Math.max(.5,cameraPitch);
    const top=baseY-doorHeight;
    ctx.save();ctx.setLineDash([]);
    // Scale around the floor anchor. Door dimensions and gameplay Portal
    // collision are independent; a wall-mounted visual may touch the boundary.
    const size=Math.max(.35,Math.min(1.5,Number(doorScale)||.58));
    ctx.translate(x,baseY);ctx.scale(size,size);ctx.translate(-x,-baseY);
    ctx.fillStyle='rgba(0,0,0,.25)';
    ctx.beginPath();ctx.ellipse(x,baseY,42,12,0,0,Math.PI*2);ctx.fill();
    // Stone doorway, a wood panel and an arch with a clear top silhouette.
    if(doorImage?.complete&&doorImage.naturalWidth){
      ctx.drawImage(doorImage,x-37,top-9,74,doorHeight+9);
    }else{
    ctx.fillStyle='#65513f';ctx.fillRect(x-37,top-9,74,doorHeight+12);
    ctx.fillStyle='#ae906d';ctx.fillRect(x-35,top-7,70,doorHeight+9);
    ctx.fillStyle='#2b1b15';ctx.fillRect(x-30,top,60,doorHeight);
    ctx.fillStyle='#704329';ctx.fillRect(x-27,top+4,54,doorHeight-8);
    ctx.fillStyle='#93613c';ctx.fillRect(x-20,top+11,40,doorHeight*.36);
    ctx.fillRect(x-20,top+doorHeight*.57,40,doorHeight*.32);
    ctx.strokeStyle='#3d2419';ctx.lineWidth=3;
    ctx.strokeRect(x-20,top+11,40,doorHeight*.36);
    ctx.strokeRect(x-20,top+doorHeight*.57,40,doorHeight*.32);
    ctx.fillStyle='#e4c177';ctx.beginPath();
    ctx.arc(x+18,top+doorHeight*.61,4.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c0a17a';ctx.beginPath();
    ctx.arc(x,top-7,37,Math.PI,2*Math.PI);ctx.lineTo(x+37,top-6);
    ctx.lineTo(x-37,top-6);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#edcf9b';ctx.lineWidth=3;
    ctx.strokeRect(x-35,top-5,70,doorHeight+8);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function interiorEnvelopeEdges(points){
  const edges=points.map((a,index)=>({a,b:points[(index+1)%points.length],index}));
  const winding=Math.sign(edges.reduce((area,{a,b})=>area+a.x*b.y-b.x*a.y,0));
  return edges.filter(({a,b})=>winding*(b.x-a.x)>=0);
}

// Clip the projected land, not the finished room. Extend the footprint by
// the actual elevated cells and continuous meshes that cross its north edge.
const roomPaths=new WeakMap();
export function clipRoomSurface(ctx,area,terrain,polygon,tile){
  const cached=roomPaths.get(terrain);
  if(cached?.area===area){ctx.clip(cached.path);return;}
  const path=new Path2D(),base=Math.min(...terrain.levels);
  const add=loop=>{
    let signed=0;
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length];signed+=a.x*b.y-b.x*a.y;
    }
    if(signed<0)loop.reverse();
    path.moveTo(loop[0].x,loop[0].y);
    for(const p of loop.slice(1))path.lineTo(p.x,p.y);
    path.closePath();
  };
  add(polygon.map(p=>({x:p.x,y:p.y-base*tile.rise})));
  for(const [i,z] of terrain.levels.entries()){
    if(z<=base)continue;
    const x=(i%terrain.width)*tile.width,y=Math.floor(i/terrain.width)*tile.height;
    if(pointInWorldAreaBoundary(area,x+tile.width/2,y+tile.height/2))
      path.rect(x,y-z*tile.rise,tile.width,tile.height+(z-base)*tile.rise);
  }
  for(const s of terrain.spheres)
    if(s.kind==='hill'&&pointInWorldAreaBoundary(area,s.x,s.y))
      add(sculptSphereSilhouette(terrain,s,tile));
  roomPaths.set(terrain,{path,area});ctx.clip(path);
}
