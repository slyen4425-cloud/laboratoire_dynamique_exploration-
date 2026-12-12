// Subtract native foreground silhouettes from the current sprite or partition.
import {sculptSphereSilhouette,sculptSphereFrustumContours} from './sculpt-sphere-mesh.js';

function southPart(points,cut){
  if(points.length<3)return [];
  const out=[];
  let a=points.at(-1),insideA=a[1]>=cut;
  for(const b of points){
    const insideB=b[1]>=cut;
    if(insideA!==insideB){
      const t=(cut-a[1])/(b[1]-a[1]);
      out.push([a[0]+(b[0]-a[0])*t,cut]);
    }
    if(insideB)out.push(b);
    a=b;insideA=insideB;
  }
  return out.length>=3?out:[];
}
function overlaps(b,range,top,bottom=top){
  return b.maxX>=range.minX&&b.minX<=range.maxX&&
    b.maxY-bottom>=range.minY&&b.minY-top<=range.maxY;
}
function wallSouth(a,b,cut){
  if(a[1]<cut&&b[1]<cut)return null;
  if(a[1]<cut||b[1]<cut){
    const t=(cut-a[1])/(b[1]-a[1]),p=[a[0]+(b[0]-a[0])*t,cut];
    if(a[1]<cut)a=p;else b=p;
  }
  return [a,b];
}
// Split at the actual tile boundaries so the visible wall and its silhouette
// rest on exactly the same support, even when an existing room is sculpted.
export function interiorWallSlices(terrain,{a,b},tile){
  const dx=b.x-a.x,dy=b.y-a.y,ts=new Set([0,1]);
  for(const [u,v,size] of [[a.x,b.x,tile.width],[a.y,b.y,tile.height]]){
    for(let n=(Math.floor(Math.min(u,v)/size)+1)*size;n<Math.max(u,v);n+=size)
      ts.add((n-u)/(v-u));
  }
  const at=t=>({x:a.x+dx*t,y:a.y+dy*t});
  const sorted=[...ts].sort((a,b)=>a-b);
  return sorted.slice(1).map((t,i)=>{
    const mid=at((sorted[i]+t)/2);
    const col=Math.max(0,Math.min(terrain.width-1,Math.floor(mid.x/tile.width)));
    const row=Math.max(0,Math.min(terrain.height-1,Math.floor(mid.y/tile.height)));
    return {a:at(sorted[i]),b:at(t),level:terrain.levels[row*terrain.width+col]};
  });
}
const zoneSets=new WeakMap();
function paintedZonePolygons(terrain,tile,range){
  const ids=terrain.occlusionCells;if(!ids?.length)return [];
  let set=zoneSets.get(ids);if(!set){set=new Set(ids);zoneSets.set(ids,set);}
  const groups=[];
  const minCol=Math.max(0,Math.floor(range.minX/tile.width));
  const maxCol=Math.min(terrain.width-1,Math.floor(range.maxX/tile.width));
  const minRow=Math.max(0,Math.floor(range.minY/tile.height)-1);
  const maxRow=Math.min(terrain.height-1,Math.floor((range.maxY+16*tile.rise)/tile.height)+1);
  for(let row=minRow;row<=maxRow;row++){
    let run=null;
    const flush=()=>{if(run){const {left,right,top}=run;groups.push([[[left,top],[right,top],[right,top+tile.height],[left,top+tile.height]]]);run=null;}};
    for(let col=minCol;col<=maxCol;col++){
      const id=row*terrain.width+col;
      if(!set.has(id)){flush();continue;}
      const top=row*tile.height-Math.max(terrain.levels[id]??0,terrain.waterLevels?.[id]??-1)*tile.rise;
      if(top>range.maxY||top+tile.height<range.minY){flush();continue;}
      if(run?.top===top)run.right=(col+1)*tile.width;
      else{flush();run={left:col*tile.width,right:(col+1)*tile.width,top};}
    }
    flush();
  }
  return groups;
}
export function sculptHeroOcclusionPolygonsV1({terrain,tile,organic,actor,level,room=null,pitch=1,reach=160}){
  if(!actor||!Number.isFinite(level))return [];
  const {x,y}=actor,footY=y-level*tile.rise;
  const range={minX:x-reach,maxX:x+reach,minY:footY-reach,maxY:footY+reach};
  const groups=paintedZonePolygons(terrain,tile,range);
  // Manual map occlusion also works on bridges and stairs; automatic relief
  // clipping retains its existing traversal exclusions.
  if(actor.sculptBridgeId||actor.sculptStairId)return groups;
  if(organic){
    for(const t of organic.terraces){
      if(t.level<=level)continue;
      const z=t.level*organic.rise;
      const loops=t.loops.filter(l=>l.bounds.maxY>=y&&overlaps(l.bounds,range,z))
        .map(l=>southPart(l.points,y)).filter(p=>p.length>=3)
        .map(p=>p.map(([px,py])=>[px,py-z]));
      if(loops.length)groups.push(loops); // even-odd preserves holes in caps
    }
    for(const e of organic.walls){
      if(e.upper<=level||e.bounds.maxY<y||
        !overlaps(e.bounds,range,e.upper*organic.rise,e.lower*organic.rise))continue;
      const part=wallSouth(e.a,e.b,y);if(!part)continue;
      const [a,b]=part,top=e.upper*organic.rise+organic.crestUnderlap,bottom=e.lower*organic.rise;
      groups.push([[[a[0],a[1]-top],[b[0],b[1]-top],[b[0],b[1]-bottom],[a[0],a[1]-bottom]]]);
    }
  }
  if(room){
    for(const wall of room.walls??[]){
      if(Math.max(wall.a.y,wall.b.y)<y)continue;
      for(const {a,b,level:support} of interiorWallSlices(terrain,wall,tile)){
      const segment=wallSouth([a.x,a.y],[b.x,b.y],y);
      if(!segment)continue;
      const [[ax,ya],[bx,yb]]=segment,top=wall.height/pitch;
      const ay=ya-support*tile.rise,by=yb-support*tile.rise;
      const half=Math.abs(bx-ax)<wall.thickness?wall.thickness/2:0;
      groups.push([[[ax-half,ay-top],[bx+half,by-top],[bx+half,by],[ax-half,ay]]]);
      }
    }
    // A front row only clips a lower sprite where its real elevated cap
    // or its south face covers it. Organic regions already supply their loops.
    if(!organic)for(let row=Math.max(0,Math.floor(y/tile.height));row<terrain.height;row++){
      const bottom=(row+1)*tile.height;
      if(bottom-16*tile.rise>range.maxY+tile.height)break;
      for(let col=Math.max(0,Math.floor(range.minX/tile.width));col<terrain.width&&col*tile.width<=range.maxX;col++){
        const i=row*terrain.width+col,z=terrain.levels[i];
        if(z<=level)continue;
        const top=Math.max(y,row*tile.height)-z*tile.rise;
        const end=bottom-Math.min(z,terrain.levels[i+terrain.width]??z)*tile.rise;
        const left=col*tile.width,right=left+tile.width;
        groups.push([[[left,top],[right,top],[right,end],[left,end]]]);
      }
    }
  }
  for(const s of terrain.spheres??[]){
    if(room&&s.kind==='hill'&&!s.summitRatio&&y<s.y&&level<s.baseLevel+s.height&&
      Math.hypot(x-s.x,y-s.y)>=s.radius&&Math.abs(x-s.x)<reach+s.radius)
      groups.push([sculptSphereSilhouette(terrain,s,tile).map(p=>[p.x,p.y])]);
    if(s.kind!=='hill'||!(s.summitRatio>0)||level>=s.baseLevel+s.height||
      y>=s.y||Math.abs(x-s.x)>s.radius+reach||
      Math.hypot(x-s.x,y-s.y)<s.radius-1e-6)continue;
    const c=sculptSphereFrustumContours(terrain,s,tile);
    if(!c)continue;
    const points=p=>p.map(v=>[v.x,v.y]);
    groups.push([points(c.cap)]);
    groups.push([points([...c.topFront,...c.baseFront.slice().reverse()])]);
  }
  return groups;
}
// The caller saves/restores the actor draw context. Each inverse clip
// subtracts one opaque native silhouette, so overlapping silhouettes never
// XOR each other and terrain holes stay holes.
export function clipSculptLocalHeroV1(ctx,{terrain,tile,organic,actor,level,view,visualHeight,room=null,projected=false}){
  const reach=Math.max(100,2*(Number(visualHeight)||80)/Math.max(.25,view.pitch));
  const groups=sculptHeroOcclusionPolygonsV1({terrain,tile,organic,actor,level,room,pitch:view.pitch,reach});
  if(!groups.length)return false;
  const matrix=ctx.getTransform();
  if(!projected)ctx.transform(1,view.shear,0,view.pitch,0,0);
  const pad=reach+tile.rise*16;
  for(const group of groups){
    ctx.beginPath();ctx.rect(-pad,-pad,terrain.width*tile.width+2*pad,terrain.height*tile.height+2*pad);
    for(const loop of group){
      ctx.moveTo(loop[0][0],loop[0][1]);
      for(let i=1;i<loop.length;i++)ctx.lineTo(loop[i][0],loop[i][1]);
      ctx.closePath();
    }
    ctx.clip('evenodd');
  }
  ctx.setTransform(matrix);return true;
}
