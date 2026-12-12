import {normalizeReliefSettings} from '../world/world-organic-relief-v1.js';
export {RELIEF_PRESETS,normalizeReliefSettings} from '../world/world-organic-relief-v1.js';
// Opt-in organic relief preview. Purely visual; no collision or save writes.
const key=(x,y)=>x+','+y;
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
const turnRank=[1,0,3,2];
export function contourAt(terrain,level){
  const {width:w,height:h,levels}=terrain;
  const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&levels[y*w+x]>=level;
  const edges=[],heads=new Map();
  function edge(x,y,dir){const a=[x,y],d=dirs[dir],b=[x+d[0],y+d[1]],i=edges.length;
    edges.push({a,b,dir});const k=key(...a);if(!heads.has(k))heads.set(k,[]);heads.get(k).push(i);}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inside(x,y)){
    if(!inside(x,y-1))edge(x,y,0);
    if(!inside(x+1,y))edge(x+1,y,1);
    if(!inside(x,y+1))edge(x+1,y+1,2);
    if(!inside(x-1,y))edge(x,y+1,3);
  }
  const used=new Set(),loops=[];
  for(let start=0;start<edges.length;start++){
    if(used.has(start))continue;
    let i=start;const loop=[];
    do{const e=edges[i];used.add(i);loop.push(e);
      if(key(...e.b)===key(...edges[start].a))break;
      const next=(heads.get(key(...e.b))??[]).filter(n=>!used.has(n));
      next.sort((a,b)=>turnRank.indexOf((edges[a].dir-e.dir+4)%4)-turnRank.indexOf((edges[b].dir-e.dir+4)%4));
      i=next[0];
      if(i===undefined)throw Error('Open terrain contour');
    }while(!used.has(i));
    const corners=loop.filter((e,n)=>e.dir!==loop[(n+loop.length-1)%loop.length].dir).map(e=>e.a);
    if(corners.length>=4)loops.push(corners);
  }
  return loops;
}
// Chamfer in CELL units, not projected pixels. Half a cell on a one-cell
// staircase joins successive diagonals exactly, including concave turns.
// This keeps each move inside the adjacent half-cell and never warps a texture.
export function chamferLoop(loop,{width=28,height=21,amount=.5,pinNorth=false,pinVertex=null}={}){
  const a=Math.max(0,Math.min(.5,Number(amount)||0));
  const p=loop.map(([x,y])=>[x*width,y*height]);
  if(!a)return p;
  const out=p.flatMap((v,i)=>{
    // Keep exact attachment at the north seam; interior corners stay organic.
    if((pinNorth&&v[1]===0)||pinVertex?.(v))return [v];
    const prev=p[(i+p.length-1)%p.length],next=p[(i+1)%p.length];
    const cut=q=>{const dx=q[0]-v[0],dy=q[1]-v[1];
      const len=Math.hypot(dx/width,dy/height),n=Math.min(len*.5,a);
      return [v[0]+dx/len*n,v[1]+dy/len*n];};
    return [cut(prev),cut(next)];
  });
  const same=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])<1e-8;
  const unique=out.filter((v,i)=>!same(v,out[(i+out.length-1)%out.length]));
  // Collapse consecutive collinear segments, but never reverse an edge.
  return unique.filter((v,i)=>{
    const p=unique[(i+unique.length-1)%unique.length],q=unique[(i+1)%unique.length];
    const ax=v[0]-p[0],ay=v[1]-p[1],bx=q[0]-v[0],by=q[1]-v[1];
    return Math.abs(ax*by-ay*bx)>1e-8||ax*bx+ay*by<0;
  });
}
export function reliefPlan(terrain,{width=28,height=21,rise=18,amount=.5,pinNorth=false}={}){
  const base=Math.min(...terrain.levels),levels=[...new Set(terrain.levels)].sort((a,b)=>a-b);
  return {base,width,height,rise,terraces:levels.slice(1).map((level,i)=>({
    level,lower:levels[i],loops:contourAt(terrain,level).map(l=>chamferLoop(l,{width,height,amount,pinNorth}))
  }))};
}

// Split collinear contours at shared WORLD coordinates, so a long edge at a
// lower threshold matches shorter pieces on a higher threshold. No ghost
// terrace bands caused by unrelated elevations elsewhere in the map.
export function splitEdge(a,b){
  const axis=Math.abs(b[0]-a[0])>1e-8?0:1;
  const lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]),step=7;
  const ts=[0,1];
  for(let v=Math.floor(lo/step)*step+step;v<hi-1e-8;v+=step)
    if(v>lo+1e-8)ts.push((v-a[axis])/(b[axis]-a[axis]));
  ts.sort((a,b)=>a-b);
  return ts.map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
}
const pointKey=p=>p.map(n=>Math.round(n*1e5)).join(',');
const edgeKey=(a,b)=>pointKey(a)+'>'+pointKey(b);
export function reliefWallPlan(terrain,options={}){
  const plan=reliefPlan(terrain,options),byEdge=new Map();
  for(const terrace of plan.terraces){
    for(const loop of terrace.loops)for(let i=0;i<loop.length;i++){
      const pts=splitEdge(loop[i],loop[(i+1)%loop.length]);
      for(let j=0;j<pts.length-1;j++){
        const a=pts[j],b=pts[j+1],key=edgeKey(a,b);
        let bands=byEdge.get(key);if(!bands)byEdge.set(key,bands=[]);
        const last=bands.at(-1);
        if(last&&last.upper===terrace.lower)last.upper=terrace.level;
        else bands.push({a,b,lower:terrace.lower,upper:terrace.level});
      }
    }
  }
  return {...plan,edges:[...byEdge.values()].flat()};
}
// Deterministic smooth world-space perturbation. Identical points at any
// elevation move identically, so cliff and cap never part company.
// Less than 3 native pixels; texture sampling stays unchanged.
export function organicPoint([x,y],strength=.7){
  const s=Math.max(0,Math.min(1,Number(strength)||0));
  return [x+s*(1.8*Math.sin(y*.085+x*.042)+.9*Math.sin(x*.23-y*.09)),
    y+s*(2.1*Math.sin(x*.072-y*.037)+.7*Math.sin(y*.21+x*.11))];
}
function projectedOrganicPoint(point,strength,pinNorth){
  return pinNorth&&point[1]===0?point:organicPoint(point,strength);
}
function projectedOrganicLoop(loop,strength,pinNorth=false){
  const points=[];
  for(let i=0;i<loop.length;i++)for(const point of splitEdge(loop[i],loop[(i+1)%loop.length]).slice(0,-1))
    points.push(projectedOrganicPoint(point,strength,pinNorth));
  return points;
}
function pathLoop(ctx,loop,z,strength,pinNorth=false){
  const points=projectedOrganicLoop(loop,strength,pinNorth);
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i];
    if(i===0)ctx.moveTo(x,y-z);else ctx.lineTo(x,y-z);
  }
  ctx.closePath();
}
// Derived geometry from the actual full organic painter plan. Captured once
// with its existing raster, never used to author terrain or collision.
export function organicHeroOcclusionGeometryV1(plan,options={}){
  const {amount,organic}=normalizeReliefSettings(options);
  const strength=amount>0?organic:0,pinNorth=options.pinNorth===true;
  const bounds=points=>points.reduce((b,[x,y])=>({
    minX:Math.min(b.minX,x),maxX:Math.max(b.maxX,x),
    minY:Math.min(b.minY,y),maxY:Math.max(b.maxY,y)
  }),{minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity});
  const terraces=plan.terraces.map(t=>({level:t.level,loops:t.loops.map(loop=>{
    const points=projectedOrganicLoop(loop,strength,pinNorth);
    return {points,bounds:bounds(points)};
  })}));
  const walls=plan.edges.filter(e=>e.b[0]<e.a[0]-1e-8).map(e=>{
    const a=projectedOrganicPoint(e.a,strength,pinNorth),b=projectedOrganicPoint(e.b,strength,pinNorth);
    return {a,b,upper:e.upper,lower:e.lower,bounds:bounds([a,b])};
  });
  return {terraces,walls,rise:plan.rise,crestUnderlap:organicWallCrestUnderlap(amount)};
}
// A shared cap/wall edge is antialiased twice by Canvas. Two complementary
// fractional coverages can leak the background between otherwise touching
// opaque shapes. Give the existing wall a small top underlap behind its cap.
// Keep the wall foot, contour stations and all logical geometry unchanged.
// Use the same underlap for the animated-water mask and plane exclusion.
const ORGANIC_WALL_CREST_UNDERLAP=1.5;
export function organicWallCrestUnderlap(amount){return amount>0?ORGANIC_WALL_CREST_UNDERLAP:0;}
function quad(ctx,a,b,top,bottom){ctx.moveTo(a[0],a[1]-top);ctx.lineTo(b[0],b[1]-top);
  ctx.lineTo(b[0],b[1]-bottom);ctx.lineTo(a[0],a[1]-bottom);ctx.closePath();}
// Presentation-only settings: no terrain mutation or saved schema changes.
export function drawOrganicPilot(ctx,terrain,{surface,surfaceColor=null,rock,paintTop=null,faceAt=null,pinNorth=false,paintBaseWater=null,occlusionMask=null,...options}={}){
  const {amount,ambient,lip,organic,shadowWidth,contrast,rearWidth,rearOpacity,frontWidth,frontOpacity}=normalizeReliefSettings(options);
  const p=reliefWallPlan(terrain,{amount,pinNorth});const {width:w,height:h,rise}=p;
  // The canonical material may intentionally have no bitmap. Use its own
  // baseColor for the exact same organic geometry, never a borrowed texture.
  const ground=surface?ctx.createPattern(surface,'repeat'):surfaceColor,wall=ctx.createPattern(rock,'repeat');
  if(!ground||!wall)throw Error('Canonical textures unavailable');
  if(ground.setTransform&&typeof DOMMatrix!=='undefined')ground.setTransform(new DOMMatrix().scale(.55));
  const strength=amount>0?organic:0;
  const crestUnderlap=organicWallCrestUnderlap(amount);
  const shade=Math.max(0,Math.min(1,ambient));
  const extent=[-4,-16*rise-4,terrain.width*w+8,terrain.height*h+16*rise+8];
  const edges=p.edges.map(e=>({...e,front:e.b[0]<e.a[0]-1e-8,
    a:projectedOrganicPoint(e.a,strength,pinNorth),b:projectedOrganicPoint(e.b,strength,pinNorth)}));
  ctx.save();ctx.fillStyle=ground;ctx.fillRect(0,-p.base*rise,terrain.width*w,terrain.height*h+p.base*rise);
  // Reuse the native WorldSurface painter at the projected altitude; the
  // continuous top shape, not a square cell or second texture model, clips it.
  if(paintTop){ctx.save();ctx.beginPath();ctx.rect(0,-p.base*rise,terrain.width*w,terrain.height*h);ctx.clip();paintTop(p.base);ctx.restore();}
  if(paintBaseWater)paintBaseWater();
  if(occlusionMask){occlusionMask.save();occlusionMask.globalCompositeOperation='destination-out';occlusionMask.globalAlpha=1;occlusionMask.fillStyle='#fff';}
  for(const t of p.terraces){
    const top=t.level*rise,active=edges.filter(e=>e.upper===t.level);
    const front=active.filter(e=>e.front);
    // Contact shadow follows the ACTUAL local wall foot. No intermediate
    // border or shadow when one wall spans several elevation thresholds.
    for(const [factor,opacity] of [[1,.16],[.68,.24],[.34,.37]]){
      if(shadowWidth<=0||shade<=0)continue;
      const width=shadowWidth*factor;
      ctx.save();ctx.globalAlpha=shade*opacity;
      ctx.strokeStyle='#192125';ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
      for(const e of front){const z=e.lower*rise;ctx.moveTo(e.a[0],e.a[1]-z+2);ctx.lineTo(e.b[0],e.b[1]-z+2);}
      ctx.stroke();ctx.restore();
    }
    // One opaque texture pass for the whole visible face union: no internal
    // rock texture borders, no semi-transparent seams between segments.
    ctx.beginPath();for(const e of front)quad(ctx,e.a,e.b,top+crestUnderlap,e.lower*rise);
    ctx.fillStyle=wall;ctx.fill();
    if(faceAt)for(const e of front){
      const texture=faceAt((e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2,e.upper);
      if(texture){ctx.beginPath();quad(ctx,e.a,e.b,top+crestUnderlap,e.lower*rise);ctx.fillStyle=texture;ctx.fill();}
    }
    // Remove animated water exactly where the same opaque organic wall hides it.
    if(occlusionMask){occlusionMask.beginPath();for(const e of front)quad(occlusionMask,e.a,e.b,top+crestUnderlap,e.lower*rise);occlusionMask.fill();}
    // Shade by normalized height within the full local cliff, not by
    // global Y or intermediate terrace. The gradient follows the edge.
    for(const e of front){
      const a=e.a,b=e.b,d=(e.upper-e.lower)*rise;
      if(d<=0)continue;
      const dx=b[0]-a[0],dy=b[1]-a[1];
      if(Math.abs(dx)<1e-5)continue;
      const slope=dy/dx,den=1+slope*slope;
      const ax=(a[0]+b[0])/2,ay=(a[1]+b[1])/2-top;
      const g=ctx.createLinearGradient(ax,ay,ax-slope*d/den,ay+d/den);
      g.addColorStop(0,'rgba(226,232,226,'+(.32*contrast)+')');
      g.addColorStop(.25,'rgba(226,232,226,'+(.10*contrast)+')');
      g.addColorStop(.60,'rgba(26,32,35,'+(.17*contrast)+')');
      g.addColorStop(1,'rgba(20,26,30,'+(.62*contrast)+')');
      ctx.beginPath();quad(ctx,a,b,top,e.lower*rise);ctx.fillStyle=g;ctx.fill();
    }
    // Same silhouette and same unwarped surface pattern as the wall.
    ctx.beginPath();for(const loop of t.loops)pathLoop(ctx,loop,top,strength,pinNorth);
    ctx.fillStyle=ground;ctx.fill('evenodd');
    if(occlusionMask){occlusionMask.beginPath();for(const loop of t.loops)pathLoop(occlusionMask,loop,top,strength,pinNorth);occlusionMask.fill('evenodd');}
    // Altitude cue is subtle and continuous, not a per-tile tint.
    ctx.save();ctx.clip('evenodd');
    if(paintTop)paintTop(t.level);
    ctx.fillStyle='rgba(255,255,255,'+Math.min(.13,(t.level-p.base)*.015)+')';
    ctx.fillRect(...extent);
    // A restrained neutral rear-edge shadow restores the plateau silhouette.
    // It stays INSIDE the upper surface; never paint a brown stripe on rock.
    ctx.beginPath();for(const e of active.filter(e=>!e.front)){
      ctx.moveTo(e.a[0],e.a[1]-top);ctx.lineTo(e.b[0],e.b[1]-top);
    }
    if(rearWidth>0&&rearOpacity>0){
      // The path is clipped to the plateau, so a 2x stroke exposes exactly
      // the requested width inward and never paints a stripe on the wall.
      ctx.lineWidth=rearWidth*2;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.strokeStyle='rgba(20,28,34,'+rearOpacity+')';ctx.stroke();
    }
    ctx.restore();
    // Optional native-material lip, separate from the front crest shading.
    if(lip>0&&!paintTop){ctx.save();ctx.strokeStyle=ground;ctx.lineWidth=Math.min(4,lip);
      ctx.lineCap='round';ctx.beginPath();for(const e of front){ctx.moveTo(e.a[0],e.a[1]-top);ctx.lineTo(e.b[0],e.b[1]-top);}ctx.stroke();ctx.restore();}
    // Optional neutral front crest, clipped to the top surface, independent
    // of rear outline and material lip. Never paint a brown band on the rock.
    if(frontWidth>0&&frontOpacity>0){
      ctx.save();ctx.beginPath();for(const loop of t.loops)pathLoop(ctx,loop,top,strength,pinNorth);
      ctx.clip('evenodd');ctx.beginPath();for(const e of front){ctx.moveTo(e.a[0],e.a[1]-top);ctx.lineTo(e.b[0],e.b[1]-top);}
      ctx.lineWidth=frontWidth*2;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.strokeStyle='rgba(20,28,34,'+frontOpacity+')';ctx.stroke();ctx.restore();
    }
  }
  occlusionMask?.restore();
  ctx.restore();return p;
}

// Restrict first native-editor preview to the geometry validated in C1.
// Return an explicit reason rather than silently replacing unsupported art.
export function organicReliefPreviewBlockReason(terrain,{paintSurface,overlays,texture,surfaceColor=null,rock,paintZonesReady=false,paintRoutesReady=false,allowInvisibleCorridors=false,cliffMoss=false,drawOuterSouthRim=false,separatedWater=false,foregroundWater=false,depthOrderedWater=false,planeWater=false,pinNorth=false,allowMapEdges=false,tile={width:28,height:21,rise:18}}={}){
  if(!terrain||!Array.isArray(terrain.levels)||!terrain.levels.length)return 'Terrain indisponible';
  if(drawOuterSouthRim||tile.width!==28||tile.height!==21||tile.rise!==18)return 'Projection non compatible';
  if(!separatedWater&&!foregroundWater&&!depthOrderedWater&&!planeWater&&terrain.waterLevels?.some((v,i)=>v>terrain.levels[i]))return 'Contact eau/lave : rendu natif intégré';
  if(terrain.spheres?.length||terrain.ramps?.some(r=>!allowInvisibleCorridors||r.navigationOnly!==true||r.support))return 'Pentes ou reliefs sphériques : rendu natif conservé';
  if((paintSurface?.zones?.length&&!paintZonesReady)||(paintSurface?.routes?.length&&!paintRoutesReady)||paintSurface?.rivers?.length)return 'Textures peintes ou routes : rendu natif conservé';
  if(overlays?.road?.visible)return 'Route exemple : désactive-la pour tester le filtre';
  if(cliffMoss)return 'Mousse de falaise : désactive-la pour tester le filtre';
  if((!(texture&&(texture.naturalWidth??texture.width))&&!(!texture&&typeof surfaceColor==='string'&&surfaceColor.length>0))||!rock)return 'Textures en cours de chargement';
  const low=Math.min(...terrain.levels),{width:w,height:h}=terrain;
  if(!allowMapEdges)for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    if((x===0||(!pinNorth&&y===0)||x===w-1||y===h-1)&&terrain.levels[y*w+x]!==low)
      return 'Relief au bord de la carte : rendu natif conservé';
  return '';
}

// Conservative screen-space bounds for the native continuous geometry.
// Ramps extend from their authored FOOT to their HEAD (not a huge square
// centered on the foot). Keep every legal altitude and a safety margin.
export function organicComplexProtectionBounds(terrain,tile={width:28,height:21,rise:18}){
  const bounds=[],margin=32,up=16*tile.rise;
  for(const f of terrain.spheres??[]){
    if(![f.x,f.y,f.radius].every(Number.isFinite)||f.radius<0)return null;
    const reach=f.radius+margin;
    bounds.push({x:f.x-reach,r:f.x+reach,y:f.y-reach-up,b:f.y+reach});
  }
  for(const f of terrain.ramps??[]){
    if(![f.x,f.y,f.length,f.width,f.rotationDeg].every(Number.isFinite)||f.length<0||f.width<0)return null;
    const a=f.rotationDeg*Math.PI/180,ux=Math.sin(a),uy=-Math.cos(a);
    const ex=f.x+ux*f.length,ey=f.y+uy*f.length;
    // Native ramp projection uses this same half-width perpendicular
    // to its axis; retain additional padding for seams/footbridge rails.
    const rx=Math.abs(uy)*f.width*.5+margin,ry=Math.abs(ux)*f.width*.5+margin;
    bounds.push({x:Math.min(f.x,ex)-rx,r:Math.max(f.x,ex)+rx,
      y:Math.min(f.y,ey)-ry-up,b:Math.max(f.y,ey)+ry});
  }
  return bounds;
}
export function organicReliefAtMapBorder(terrain){
  if(!terrain?.levels?.length)return false;
  const {width:w,height:h,levels}=terrain,low=Math.min(...levels);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    if((x===0||y===0||x===w-1||y===h-1)&&levels[y*w+x]!==low)return true;
  return false;
}
export function organicProjectedCellProtected(bounds,x,y,w,h){
  return !bounds||bounds.some(b=>x<b.r&&b.x<x+w&&y<b.b&&b.y<y+h);
}

// Mixed-map trial: independent raised components above the dominant plane.
// Protect projected feature pixels conservatively; never erase authored paint
// or animate water through an organic overlay. No second height authority.
export function organicReliefSafePatches(terrain,{paintSurface,overlays,paintZonesReady=false,paintRoutesReady=false,shadowWidth=18,rearWidth=4,frontWidth=2}={}){
  const {width:w,height:h,levels}=terrain;
  const counts=new Map();for(const z of levels)counts.set(z,(counts.get(z)||0)+1);
  const base=[...counts].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0];
  if(!Number.isFinite(base))return [];
  const tw=28,th=21,rise=18,margin=Math.ceil(Math.max(shadowWidth/2,rearWidth,frontWidth,4)+5);
  const intersects=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b;
  const components=[],seen=new Set();
  for(let i=0;i<levels.length;i++){
    if(levels[i]<=base||seen.has(i))continue;
    const cells=[],queue=[i];seen.add(i);
    for(let q=0;q<queue.length;q++){
      const n=queue[q],x=n%w,y=Math.floor(n/w);cells.push(n);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy,j=yy*w+xx;
        if(xx>=0&&xx<w&&yy>=0&&yy<h&&levels[j]>base&&!seen.has(j)){seen.add(j);queue.push(j);}
      }
    }
    const xs=cells.map(i=>i%w),ys=cells.map(i=>Math.floor(i/w));
    const box={x:Math.min(...xs)*tw-margin,r:(Math.max(...xs)+1)*tw+margin,
      y:Math.min(...cells.map(i=>Math.floor(i/w)*th-levels[i]*rise))-margin,
      b:(Math.max(...ys)+1)*th-base*rise+margin};
    if(Math.min(...xs)===0||Math.max(...xs)===w-1||Math.min(...ys)===0||Math.max(...ys)===h-1)continue;
    if(box.x<0||box.r>w*tw||box.y< -base*rise||box.b>h*th-base*rise)continue;
    components.push({cells,box});
  }
  const blocked=[];
  const protect=(x,y,r,b)=>blocked.push({x,y,r,b});
  // Unready paints and routes retain exact native raster ownership.
  for(const f of [...(paintZonesReady?[]:(paintSurface?.zones??[])),...(paintRoutesReady?[]:(paintSurface?.routes??[])),...(paintSurface?.rivers??[])]){
    const pts=f.points??[];if(!pts.length)return [];
    const reach=(Number(f.width)||0)/2+32;
    const x=Math.min(...pts.map(p=>p.x))-reach,r=Math.max(...pts.map(p=>p.x))+reach;
    const y=Math.min(...pts.map(p=>p.y))-reach,b=Math.max(...pts.map(p=>p.y))+reach;
    for(let row=Math.max(0,Math.floor(y/th));row<=Math.min(h-1,Math.floor(b/th));row++)
      for(let col=Math.max(0,Math.floor(x/tw));col<=Math.min(w-1,Math.floor(r/tw));col++){
        const z=levels[row*w+col]*rise;
        protect(col*tw-4,row*th-z-4,(col+1)*tw+4,(row+1)*th-z+4);
      }
  }
  if(overlays?.road?.visible)return [];
  // Wet land and its volume, including the native animated shore mask.
  for(let i=0;i<levels.length;i++){
    const z=levels[i],water=terrain.waterLevels?.[i]??-1;
    if(water<=z&&z>=base)continue;
    const x=i%w*tw,y=Math.floor(i/w)*th;
    protect(x-tw,y-Math.max(base,z,water)*rise-th,x+2*tw,y+2*th-Math.min(base,z)*rise);
  }
  // Spheres/ramps remain native. Until their complete projected silhouette
  // is exposed to this filter, protect their horizontal reach at ALL heights.
  const complex=organicComplexProtectionBounds(terrain);
  if(!complex)return [];
  blocked.push(...complex);
  return components.filter(c=>{
    if(blocked.some(b=>intersects(c.box,b)))return false;
    const own=new Set(c.cells);
    // Don't repaint another projected plateau, including border components.
    for(let i=0;i<levels.length;i++)if(levels[i]>base&&!own.has(i)){
      const x=i%w*tw,y=Math.floor(i/w)*th;
      if(intersects(c.box,{x:x-3,r:x+tw+3,y:y-levels[i]*rise-3,b:y+th-base*rise+3}))return false;
    }
    return true;
  }).map(c=>{const own=new Set(c.cells);return {box:c.box,terrain:{...terrain,levels:levels.map((z,i)=>own.has(i)?z:base)}};});
}

// A dry cap above an actual adjacent water/lava surface has a visible
// crest. Do not invent a rim on submerged or same-height ground.
// Presentation only: the native water volume and shoreline remain owners.
export function organicWetContactEdges(terrain,col,row){
  const {width:w,height:h,levels,waterLevels}=terrain;
  if(!waterLevels||col<0||row<0||col>=w||row>=h)return [];
  const i=row*w+col,level=levels[i];
  if(waterLevels[i]>level)return [];
  const edges=[];
  for(const [side,dx,dy] of [['north',0,-1],['east',1,0],['south',0,1],['west',-1,0]]){
    const x=col+dx,y=row+dy;if(x<0||y<0||x>=w||y>=h)continue;
    const n=y*w+x,water=waterLevels[n];
    if(water>levels[n]&&level>water)edges.push({side,water,level,exposed:level-water});
  }
  return edges;
}
// Only a narrow band inside the native dry top. No terrain silhouette,
// material sampling, mask, or water animation edits.
// A conservative in-cap bevel at an exposed convex front corner. The
// outer rock/water footprint remains native: never create new land or cut a
// hole in the water mask. Only the upper material boundary is chamfered.
export function organicWetCornerPlan(terrain,col,row,{amount=.5}={}){
  const {width:w,height:h,levels,waterLevels}=terrain;
  const cut=Math.max(0,Math.min(.5,Number(amount)||0));
  if(!cut||!organicWetContactEdges(terrain,col,row).some(e=>e.side==='south'))return [];
  const level=levels[row*w+col],out=[];
  for(const [side,dx] of [['west',-1],['east',1]]){
    const x=col+dx;
    if(x<0||x>=w||row+1>=h)continue;
    const adjacent=row*w+x,diagonal=(row+1)*w+x;
    if(levels[adjacent]>=level||levels[diagonal]>=level||
       waterLevels?.[adjacent]>=level||waterLevels?.[diagonal]>=level)continue;
    out.push({side,amount:cut});
  }
  return out;
}
// A conservative authored-road protection only, not a new road renderer.
// Include square stroke reach, border widths, offsets and sprite footprint.
export function organicWetCornerRoadProtected(paintSurface,col,row,w,h){
  const x=col*w,y=row*h;
  for(const route of paintSurface?.routes??[]){
    const pts=route.points??[];if(!pts.length)return true;
    const styles=route.border?.enabled?[route.border.left,route.border.right]:[];
    const reach=Math.max(6,...styles.filter(Boolean).map(s=>Math.abs(Number(s.offset)||0)+Math.abs(Number(s.width)||0)*Math.abs(Number(s.scale)||1)*2+12))+
      (Number(route.width)||0)*.5*(route.brushShape==='square'?Math.SQRT2:1);
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[Math.min(i+1,pts.length-1)];
      if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(b.x)||!Number.isFinite(b.y))return true;
      if(x<=Math.max(a.x,b.x)+reach&&x+w>=Math.min(a.x,b.x)-reach&&
         y<=Math.max(a.y,b.y)+reach&&y+h>=Math.min(a.y,b.y)-reach)return true;
    }
  }
  return false;
}
export function drawOrganicWetCrest(ctx,{edges,corners=[],rock=null,x,y,w,h,settings}){
  if(!edges.length)return;
  ctx.save();
  const left=rock?(corners.find(c=>c.side==='west')?.amount??0):0;
  const right=rock?(corners.find(c=>c.side==='east')?.amount??0):0;
  const l=w*left,r=w*right,lh=h*left,rh=h*right;
  if(left||right){
    // Rock uses the same canonical unwarped texture as the dry organic
    // renderer. The triangles occupy ONLY the existing native dry cap.
    const pattern=ctx.createPattern(rock,'repeat');
    if(pattern){
      ctx.save();ctx.beginPath();
      if(left){ctx.moveTo(x,y+h-lh);ctx.lineTo(x,y+h);ctx.lineTo(x+l,y+h);ctx.closePath();}
      if(right){ctx.moveTo(x+w,y+h-rh);ctx.lineTo(x+w,y+h);ctx.lineTo(x+w-r,y+h);ctx.closePath();}
      ctx.clip();ctx.fillStyle=pattern;ctx.fillRect(x,y,w,h);
      const g=ctx.createLinearGradient(0,y+h-Math.max(lh,rh),0,y+h);
      g.addColorStop(0,'rgba(226,232,226,'+(.16*settings.contrast)+')');
      g.addColorStop(1,'rgba(20,26,30,'+(.34*settings.contrast)+')');
      ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.restore();
    }
  }
  // The crease is clipped INSIDE the remaining upper material. At a
  // chamfer the south crest follows the diagonal instead of the old square.
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-rh);
  ctx.lineTo(x+w-r,y+h);ctx.lineTo(x+l,y+h);ctx.lineTo(x,y+h-lh);ctx.closePath();ctx.clip();
  for(const {side} of edges){
    const front=side==='south',width=front?settings.frontWidth:settings.rearWidth,
      opacity=front?settings.frontOpacity:settings.rearOpacity;
    if(width<=0||opacity<=0)continue;
    const band=Math.min(width,side==='north'||side==='south'?h:w);
    if(front&&(left||right)){
      ctx.beginPath();ctx.moveTo(x,y+h-lh);ctx.lineTo(x+l,y+h);
      ctx.lineTo(x+w-r,y+h);ctx.lineTo(x+w,y+h-rh);
      ctx.lineWidth=band*2;ctx.lineJoin='round';ctx.strokeStyle='rgba(20,28,34,'+opacity+')';ctx.stroke();
    }else{
      const horizontal=side==='north'||side==='south';
      const xx=side==='east'?x+w-band:x,yy=side==='south'?y+h-band:y;
      ctx.fillStyle='rgba(20,28,34,'+opacity+')';
      ctx.fillRect(xx,yy,horizontal?w:band,horizontal?band:h);
    }
  }
  ctx.restore();
}
// Shade only exposed rock ABOVE the actual water surface. The original
// south-wall rectangle is preserved so the existing water mask stays exact.
export function drawOrganicWetWall(ctx,{x,y,width,height,settings}){
  if(height<=0||width<=0)return;
  ctx.save();
  const gradient=ctx.createLinearGradient(0,y,0,y+height);
  gradient.addColorStop(0,'rgba(226,232,226,'+(.32*settings.contrast)+')');
  gradient.addColorStop(.45,'rgba(26,32,35,'+(.12*settings.contrast)+')');
  gradient.addColorStop(1,'rgba(20,26,30,'+Math.min(.85,.45*settings.contrast+.30*settings.ambient)+')');
  ctx.fillStyle=gradient;ctx.fillRect(x,y,width,height);
  ctx.restore();
}

// C2: a connected hill is not a unit of protection. Use the actual
// contour edges and their projected local wall/crest/shadow footprint.
// A protected crossing rejects only the adjoining short segment.
// The same organic raster renderer is used, never a second relief model.
export function organicReliefSegmentWindows(terrain,{paintSurface,paintZonesReady=false,overlays,settings={},tile={width:28,height:21,rise:18}}={}){
  if(overlays?.road?.visible||!terrain?.levels?.length)return [];
  const {width:w,height:h,rise}=tile,{width:cols,height:rows,levels,waterLevels}=terrain;
  const values=normalizeReliefSettings(settings);
  const bounds=organicComplexProtectionBounds(terrain,tile);if(!bounds)return [];
  const protectedBoxes=[...bounds];
  const protect=(x,y,r,b)=>protectedBoxes.push({x,y,r,b});
  const lower=Math.min(...levels);
  const hasRoads=!!paintSurface?.routes?.length;
  // Preserve the full native road and its border footprint on every
  // authored height, including where it crosses a cliff or stairs.
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const i=row*cols+col,z=levels[i],water=waterLevels?.[i]??-1;
    const x=col*w,y=row*h;
    if(water>z)protect(x-w,y-Math.max(water,z)*rise-h,x+2*w,y+2*h-lower*rise);
    if(hasRoads&&organicWetCornerRoadProtected(paintSurface,col,row,w,h))
      protect(x-5,y-z*rise-5,x+w+5,y+h-z*rise+5);
  }
  // Missing textures must never be replaced by the base material.
  for(const f of [...(paintZonesReady?[]:(paintSurface?.zones??[])),...(paintSurface?.rivers??[])]){
    const pts=f.points??[];if(!pts.length||pts.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return [];
    const pad=(Number(f.width)||0)*.5*Math.SQRT2+12;
    for(let row=Math.max(0,Math.floor((Math.min(...pts.map(p=>p.y))-pad)/h));row<=Math.min(rows-1,Math.floor((Math.max(...pts.map(p=>p.y))+pad)/h));row++)
      for(let col=Math.max(0,Math.floor((Math.min(...pts.map(p=>p.x))-pad)/w));col<=Math.min(cols-1,Math.floor((Math.max(...pts.map(p=>p.x))+pad)/w));col++){
        const z=levels[row*cols+col]*rise;protect(col*w-5,row*h-z-5,(col+1)*w+5,(row+1)*h-z+5);
      }
  }
  // A 7px segment is long enough to follow a continuous terrace while
  // allowing the next stretch to remain organic after a local protection.
  const plan=reliefWallPlan(terrain,{width:w,height:h,rise,amount:0});
  const pad=Math.ceil(Math.max(w*.5+4,h*.5+4,values.shadowWidth*.5+4,values.frontWidth+4,values.rearWidth+4));
  const windows=[],seen=new Set();
  const overlaps=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b;
  for(const e of plan.edges){
    const [ax,ay]=e.a,[bx,by]=e.b;
    // No new outside-world cliff. Interior edges of a border-connected
    // plateau remain eligible, even when the component itself is enormous.
    if((ax===bx&&(ax===0||ax===cols*w))||(ay===by&&(ay===0||ay===rows*h)))continue;
    const front=bx<ax,east=ax===bx&&by>ay;
    const top=e.upper*rise,bottom=(front||east?e.lower:e.upper)*rise;
    const box={x:Math.max(0,Math.min(ax,bx)-pad),r:Math.min(cols*w,Math.max(ax,bx)+pad),
      y:Math.max(-lower*rise,Math.min(ay,by)-top-pad),
      b:Math.min(rows*h,Math.max(ay,by)-bottom+pad)};
    if(box.r<=box.x||box.b<=box.y||protectedBoxes.some(p=>overlaps(box,p)))continue;
    const k=[box.x,box.y,box.r,box.b].join(':');
    if(!seen.has(k)){seen.add(k);windows.push(box);}
  }
  return windows;
}

// C3: a dry chamfer requires a REAL convex front height drop. Never paint
// a diagonal where equal-height or submerged neighbours meet. The bevel
// changes only the material boundary inside the existing top silhouette.
export function organicDryCornerPlan(terrain,col,row,settings={}){
  const {width:w,height:h,levels,waterLevels}=terrain;
  const {amount,organic}=normalizeReliefSettings(settings);
  if(!amount||col<0||row<0||col>=w||row+1>=h)return [];
  const i=row*w+col,z=levels[i],dryLower=(x,y)=>{
    if(x<0||y<0||x>=w||y>=h)return false;
    const n=y*w+x;
    return levels[n]<z&&(waterLevels?.[n]??-1)<=levels[n];
  };
  if((waterLevels?.[i]??-1)>z||!dryLower(col,row+1))return [];
  const out=[];
  for(const [side,dx] of [['west',-1],['east',1]]){
    if(!dryLower(col+dx,row)||!dryLower(col+dx,row+1))continue;
    const variation=1-organic*.18*(.5+.5*Math.sin(col*17.7+row*9.3+dx));
    out.push({side,amount:amount*variation});
  }
  return out;
}

// C3-c: a lake on the lowest plane, away from projected cliffs, needs no
// terrain fallback. Include the full possible chamfer/shadow reach and
// water wall footprint, not just adjacency in the logical grid.
// Return false for ANY uncertain case; mixed/contact maps use native order.
export function organicWaterSeparated(terrain,tile={width:28,height:21,rise:18}){
  const {width:cols,height:rows,levels,waterLevels}=terrain;
  if(!levels?.length||!waterLevels)return false;
  const {width:w,height:h,rise}=tile,base=Math.min(...levels),pad=Math.max(w,h)+20;
  const raised=[],wet=[];
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const i=row*cols+col,z=levels[i],v=waterLevels[i],x=col*w,y=row*h;
    if(z>base)raised.push({x:x-pad,r:x+w+pad,y:y-z*rise-pad,b:y+h-base*rise+pad});
    if(v>z){
      if(z!==base)return false;
      wet.push({x:x-3,r:x+w+3,y:y-v*rise-3,b:y+h-base*rise+8});
    }
  }
  if(!wet.length||!raised.length)return false;
  return !wet.some(a=>raised.some(b=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b));
}

// C4: foreground low-plane water may overlap a cliff's projected foot.
// It is drawn AFTER the same continuous organic cap/wall raster. Reject
// any wet footprint that could instead be occluded by foreground land.
// Deliberately conservative for rear/side water and raised wet floors.
export function organicWaterForegroundCompatible(terrain,tile={width:28,height:21,rise:18}){
  const {width:cols,height:rows,levels,waterLevels}=terrain;
  if(!levels?.length||!waterLevels)return false;
  const {width:w,height:h,rise}=tile,base=Math.min(...levels),pad=Math.max(w,h)+20;
  const raised=[],wet=[];
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const i=row*cols+col,z=levels[i],v=waterLevels[i],x=col*w,y=row*h;
    if(z>base)raised.push({row,x:x-pad,r:x+w+pad,y:y-z*rise-pad,b:y+h-base*rise+pad});
    if(v>z){
      if(z!==base)return false;
      wet.push({row,x:x-3,r:x+w+3,y:y-v*rise-3,b:y+h-base*rise+8});
    }
  }
  if(!wet.length||!raised.length)return false;
  const overlaps=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b;
  return wet.some(a=>raised.some(b=>overlaps(a,b)))&&
    !wet.some(a=>raised.some(b=>b.row>=a.row&&overlaps(a,b)));
}

// C6: partition low-plane water by relative depth, without changing the
// terrain. Ambiguous projected overlap with both front and rear land remains
// native until the general depth compositor is available.
export function organicWaterDepthGroups(terrain,tile={width:28,height:21,rise:18}){
  const {width:cols,height:rows,levels,waterLevels}=terrain;
  if(!levels?.length||!waterLevels)return null;
  const {width:w,height:h,rise}=tile,base=Math.min(...levels),pad=Math.max(w,h)+20;
  const raised=[],wet=[];
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const i=row*cols+col,z=levels[i],v=waterLevels[i],x=col*w,y=row*h;
    if(z>base)raised.push({row,x:x-pad,r:x+w+pad,y:y-z*rise-pad,b:y+h-base*rise+pad});
    if(v>z){
      if(z!==base)return null;
      wet.push({i,row,x:x-3,r:x+w+3,y:y-v*rise-3,b:y+h-base*rise+8});
    }
  }
  const overlaps=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b;
  const behind=new Set(),front=new Set();
  for(const a of wet){
    let earlier=false,later=false;
    for(const b of raised)if(overlaps(a,b)){
      if(b.row<a.row)earlier=true;else later=true;
      if(earlier&&later)return null;
    }
    (later?behind:front).add(a.i);
  }
  if(!behind.size)return null;
  // Preserve the native wet-to-wet painter order for any projected overlap.
  // Do not reorder coplanar shore cells in the same row.
  for(const a of wet)if(front.has(a.i))
    for(const b of wet)if(behind.has(b.i)&&a.row<=b.row&&overlaps(a,b))return null;
  return {behind,front};
}

// C7: a horizontal water surface has an exact depth comparison with the
// projected land: at the same screen point, a higher Z is further forward.
// Only uniform wet elevations use this first plane compositor. Preserve
// native handling of water-to-water vertical drops.
export function organicWaterPlaneLevel(terrain){
  let plane=null;
  for(let i=0;i<(terrain.waterLevels?.length??0);i++){
    const z=terrain.waterLevels[i];
    if(z<=terrain.levels[i])continue;
    if(plane!==null&&plane!==z)return null;
    plane=z;
  }
  return plane;
}

// Intersect the drawable water with the complement of each opaque organic
// cap and visible rock segment above its plane. Same paths, perturbation and
// altitude as drawOrganicPilot; no rectangular replacement of land or second
// terrain raster. Caller saves/restores the context, including animation mask.
export function clipOrganicWaterPlane(ctx,terrain,plan,level,{pinNorth=false,includeCells=null,wetBounds=null,...options}={}){
  const {amount,organic}=normalizeReliefSettings(options);
  const strength=amount>0?organic:0,{width:w,height:h,rise}=plan;
  const crestUnderlap=organicWallCrestUnderlap(amount);
  const plane=level*rise;
  const extent=[-16,-16*rise-32,terrain.width*w+32,terrain.height*h+16*rise+64];
  // Limit costly individual wall clips to the actual projected wet area.
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let i=0;i<terrain.levels.length;i++)if((!includeCells||includeCells.has(i))&&terrain.waterLevels[i]>terrain.levels[i]){
    const x=i%terrain.width*w,y=Math.floor(i/terrain.width)*h-plane;
    minX=Math.min(minX,x-8);minY=Math.min(minY,y-8);
    maxX=Math.max(maxX,x+w+8);maxY=Math.max(maxY,y+h+12);
  }
  if(wetBounds){[minX,minY,maxX,maxY]=wetBounds;}
  for(const t of plan.terraces)if(t.level>level){
    ctx.beginPath();ctx.rect(...extent);
    for(const loop of t.loops)pathLoop(ctx,loop,t.level*rise,strength,pinNorth);
    ctx.clip('evenodd');
  }
  for(const e of plan.edges){
    if(e.upper<=level||e.b[0]>=e.a[0]-1e-8)continue;
    const a=projectedOrganicPoint(e.a,strength,pinNorth),b=projectedOrganicPoint(e.b,strength,pinNorth);
    const top=e.upper*rise,bottom=Math.max(e.lower,level)*rise;
    if(Math.max(a[0],b[0])<minX||Math.min(a[0],b[0])>maxX||
       Math.max(a[1],b[1])-bottom<minY||Math.min(a[1],b[1])-top-crestUnderlap>maxY)continue;
    ctx.beginPath();ctx.rect(...extent);quad(ctx,a,b,top+crestUnderlap,bottom);ctx.clip('evenodd');
  }
}

// C8: keep the canonical wet cells grouped by authored elevation. No
// terrain copy, no mutation and no water material reassignment.
export function organicWaterPlanes(terrain){
  const groups=new Map();
  for(let i=0;i<(terrain.waterLevels?.length??0);i++){
    const z=terrain.waterLevels[i];
    if(z<=terrain.levels[i])continue;
    if(!groups.has(z))groups.set(z,new Set());
    groups.get(z).add(i);
  }
  return new Map([...groups].sort((a,b)=>a[0]-b[0]));
}
