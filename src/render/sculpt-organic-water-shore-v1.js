// One visual contour for the authored water plane, static fill, animated
// fill and shore strokes. Never changes the water grid or Collision World.
import {contourAt,chamferLoop,splitEdge,organicPoint,normalizeReliefSettings} from './sculpt-organic-relief-v1.js';
import {sculptWaterMaterialCells} from '../world/sculpt-water-materials-v1.js';

const cache=new WeakMap();
const pathOf=write=>{
  if(typeof Path2D!=='function')return null;
  const p=new Path2D();write(p);return p;
};
const writeLoops=(ctx,loops)=>{
  for(const loop of loops){
    if(!loop.length)continue;
    ctx.moveTo(...loop[0]);for(const p of loop.slice(1))ctx.lineTo(...p);ctx.closePath();
  }
};
const writeRuns=(ctx,runs)=>{
  for(const run of runs){
    ctx.moveTo(...run.points[0]);for(const p of run.points.slice(1))ctx.lineTo(...p);
    if(run.closed)ctx.closePath();
  }
};
const writeRects=(ctx,rects)=>{for(const r of rects)ctx.rect(r.x,r.y,r.w,r.h);};
const distanceRect=(x,y,l,t,r,b)=>Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b));
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const EPS=1e-7;
function nearOtherPlane(terrain,level,x,y,w,h,pad=EPS){
  const c=Math.floor(x/w),r=Math.floor(y/h);
  for(let j=r-1;j<=r+1;j++)for(let i=c-1;i<=c+1;i++){
    if(i<0||j<0||i>=terrain.width||j>=terrain.height)continue;
    const k=j*terrain.width+i,z=terrain.waterLevels[k];
    if(z>terrain.levels[k]&&z!==level&&distanceRect(x,y,i*w,j*h,(i+1)*w,(j+1)*h)<=pad)return true;
  }
  return false;
}
function nearestBoundary(terrain,level,x,y,w,h){
  const c=Math.floor(x/w),r=Math.floor(y/h);
  let best=null;
  for(let row=Math.max(0,r-1);row<=Math.min(terrain.height-1,r+1);row++)
    for(let col=Math.max(0,c-1);col<=Math.min(terrain.width-1,c+1);col++){
      const i=row*terrain.width+col;
      if(terrain.waterLevels[i]!==level||level<=terrain.levels[i])continue;
      for(let side=0;side<4;side++){
        const [dx,dy]=dirs[side],nx=col+dx,ny=row+dy;
        const inside=nx>=0&&ny>=0&&nx<terrain.width&&ny<terrain.height;
        const ni=ny*terrain.width+nx,nz=inside?terrain.waterLevels[ni]:-1;
        const wet=inside&&nz>terrain.levels[ni];
        if(wet&&nz===level)continue;
        const l=col*w,t=row*h,r=l+w,b=t+h;
        const edge=side===0?[l,t,r,t]:side===1?[r,t,r,b]:side===2?[l,b,r,b]:[l,t,l,b];
        const dist=distanceRect(x,y,...edge),shore=inside&&!wet;
        // At a tie keep an actual wet-to-wet or off-map seam foam-free.
        if(!best||dist<best.dist-EPS||(Math.abs(dist-best.dist)<=EPS&&best.shore&&!shore))best={i,dist,shore};
      }
    }
  return best;
}
function appendRun(runs,id,a,b){
  const last=runs.at(-1);
  if(last&&last.id===id&&last.points.at(-1)===a)last.points.push(b);
  else runs.push({id,points:[a,b]});
}
function freezeRuns(runs){
  return runs.map(run=>Object.freeze({...run,points:Object.freeze(run.points),closed:run.points[0]===run.points.at(-1)}));
}
function createPlane(terrain,level,indices,ids,{width:w,height:h,rise},settings){
  const {amount,organic}=settings,cols=terrain.width,rows=terrain.height;
  const wet=new Set(indices);
  // Pin real map edges and wet-to-wet changes in elevation. The organic
  // silhouette must not soften away a waterfall or merge separate planes.
  const pinned=([x,y],pad=EPS)=>x<=pad||y<=pad||x>=cols*w-pad||y>=rows*h-pad||
    nearOtherPlane(terrain,level,x,y,w,h,pad);
  const raw=contourAt({width:cols,height:rows,levels:terrain.levels.map((_,i)=>wet.has(i)?1:0)},1);
  const loops=[],runs=[];
  for(const loop of raw){
    const chamfer=chamferLoop(loop,{width:w,height:h,amount,pinVertex:p=>pinned(p)});
    const source=chamfer.flatMap((p,i)=>splitEdge(p,chamfer[(i+1)%chamfer.length]).slice(0,-1));
    const projected=source.map(p=>{const q=pinned(p,3)?p:organicPoint(p,organic);return Object.freeze([q[0],q[1]-level*rise]);});
    loops.push(Object.freeze(projected));
    // Label each actual shore segment by its nearest canonical dry contact,
    // not by the paint material edge or a clipped foreground object.
    const loopRuns=[];
    for(let i=0;i<source.length;i++){
      const a=source[i],b=source[(i+1)%source.length],edge=nearestBoundary(terrain,level,(a[0]+b[0])/2,(a[1]+b[1])/2,w,h);
      appendRun(loopRuns,edge?.shore?ids[edge.i]:null,projected[i],projected[(i+1)%source.length]);
    }
    if(loopRuns.length>1&&loopRuns[0].id===loopRuns.at(-1).id){
      const last=loopRuns.pop();loopRuns[0].points=[...last.points.slice(0,-1),...loopRuns[0].points];
    }
    runs.push(...freezeRuns(loopRuns.filter(r=>r.id!==null)));
  }
  const cells=new Map(),nativeExtras=new Map(),materials=new Map();
  const rect=(col,row,x=0,y=0,rw=w,rh=h)=>Object.freeze({x:col*w+x,y:row*h+y-level*rise,w:rw,h:rh,row});
  for(const i of indices){
    const col=i%cols,row=Math.floor(i/cols);
    let boundary=false;
    for(let y=row-1;y<=row+1;y++)for(let x=col-1;x<=col+1;x++)
      if(x<0||y<0||x>=cols||y>=rows||!wet.has(y*cols+x))boundary=true;
    cells.set(i,{i,col,row,material:ids[i],depth:level-terrain.levels[i],boundary,rects:[rect(col,row)]});
  }
  // The chamfer fills concave corners as well as cutting convex corners.
  // Give each adjacent dry quarter a deterministic source wet cell; the
  // continuous contour clips the extension. Never repaint another wet cell
  // or change its material. Ownership partitions have no internal overlap.
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const i=row*cols+col;if(terrain.waterLevels[i]>terrain.levels[i])continue;
    const candidates=[];
    for(let y=Math.max(0,row-1);y<=Math.min(rows-1,row+1);y++)
      for(let x=Math.max(0,col-1);x<=Math.min(cols-1,col+1);x++){
        const owner=cells.get(y*cols+x);if(owner)candidates.push(owner);
      }
    if(!candidates.length)continue;
    for(let qy=0;qy<2;qy++)for(let qx=0;qx<2;qx++){
      const x=(col+(qx+.5)*.5)*w,y=(row+(qy+.5)*.5)*h;
      let best=null,d=Infinity;
      for(const c of candidates){
        const dist=distanceRect(x,y,c.col*w,c.row*h,(c.col+1)*w,(c.row+1)*h);
        if(dist<d-EPS||(Math.abs(dist-d)<=EPS&&c.i<best.i)){best=c;d=dist;}
      }
      const r=rect(col,row,qx*w*.5,qy*h*.5,w*.5,h*.5);
      best.rects.push(r);
      // Native painter: a following dry low/equal row may overwrite a
      // concave corner. Restore only that row's owned extension after its
      // own terrain pass. Higher dry land remains a native occluder.
      if(row>best.row&&terrain.levels[i]<=level){
        if(!nativeExtras.has(row))nativeExtras.set(row,[]);
        nativeExtras.get(row).push({cell:best,rect:r});
      }
    }
  }
  for(const c of cells.values()){
    c.rects=Object.freeze(c.rects);
    c.nativeRects=Object.freeze(c.rects.filter(r=>r.row<=c.row&&
      terrain.levels[r.row*cols+Math.floor(r.x/w)]<=level));
    // Higher dry land is clipped by the native painter, not a later repaint.
    if(!materials.has(c.material))materials.set(c.material,{id:c.material,cells:[],depths:new Map(),rects:[],runs:[]});
    const m=materials.get(c.material);m.cells.push(c);m.rects.push(...c.rects);
    if(!m.depths.has(c.depth))m.depths.set(c.depth,[]);
    m.depths.get(c.depth).push(...c.rects);
  }
  for(const run of runs)materials.get(run.id)?.runs.push(run);
  for(const m of materials.values()){
    m.path=pathOf(p=>writeRects(p,m.rects));m.shorePath=pathOf(p=>writeRuns(p,m.runs));
    m.depthRegions=[...m.depths].map(([depth,rects])=>({depth,rects,path:pathOf(p=>writeRects(p,rects))}));
    m.bounds=m.rects.reduce((b,r)=>({minX:Math.min(b.minX,r.x),minY:Math.min(b.minY,r.y),maxX:Math.max(b.maxX,r.x+r.w),maxY:Math.max(b.maxY,r.y+r.h)}),{minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity});
  }
  return {level,loops,runs,cells,materials,nativeExtras,path:pathOf(p=>writeLoops(p,loops))};
}
export function sculptOrganicWaterShorePlan(terrain,tile,options){
  if(!options||!terrain?.waterLevels)return null;
  const settings=normalizeReliefSettings(options);
  if(!settings.amount)return null;
  const key=[tile.width,tile.height,tile.rise,settings.amount,settings.organic].join(':');
  const prior=cache.get(terrain);if(prior?.key===key)return prior.plan;
  const ids=sculptWaterMaterialCells(terrain),indices=new Map();
  for(let i=0;i<terrain.levels.length;i++){
    const z=terrain.waterLevels[i];if(z<=terrain.levels[i])continue;
    if(!indices.has(z))indices.set(z,[]);indices.get(z).push(i);
  }
  const planes=new Map([...indices].sort((a,b)=>a[0]-b[0]).map(([level,cells])=>[level,createPlane(terrain,level,cells,ids,tile,settings)]));
  const plan={planes,key};cache.set(terrain,{key,plan});return plan;
}
export function clipOrganicWaterShore(ctx,plane){
  if(plane.path)ctx.clip(plane.path,'evenodd');
  else{ctx.beginPath();writeLoops(ctx,plane.loops);ctx.clip('evenodd');}
}
export function clipOrganicWaterRects(ctx,rects){
  ctx.beginPath();writeRects(ctx,rects);ctx.clip();
}
export function fillOrganicWaterRegion(ctx,region){
  if(region.path)ctx.fill(region.path);
  else{ctx.beginPath();writeRects(ctx,region.rects);ctx.fill();}
}
export function drawOrganicWaterShore(ctx,material,{timeSeconds=0,foamPct=60,rim='#f1fff9',isLava=material?.id==='water.lava'}={}){
  if(!material?.runs.length)return;
  const stroke=()=>{if(material.shorePath)ctx.stroke(material.shorePath);else{ctx.beginPath();writeRuns(ctx,material.runs);ctx.stroke();}};
  const lava=isLava;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.strokeStyle=lava?'#ff8b24':'#4fd1c5';
  for(const [width,alpha] of [[18,.13],[12,.22],[6,.35]]){ctx.globalAlpha=alpha;ctx.lineWidth=width;stroke();}
  if(!lava&&foamPct>0){
    const pulse=Math.sin(timeSeconds*2.8),gain=foamPct/60;
    ctx.strokeStyle=rim;ctx.globalAlpha=Math.min(1,(.30+.07*pulse)*gain);ctx.lineWidth=5.6+.7*pulse;stroke();
    ctx.globalAlpha=Math.min(1,(.70+.15*pulse)*gain);ctx.lineWidth=2.5+.45*pulse;stroke();
    // The thin traveling fragments follow the same contour, not tile edges.
    if(ctx.setLineDash){ctx.setLineDash([3,15,6,12]);ctx.lineDashOffset=-timeSeconds*9;
      ctx.globalAlpha=Math.min(1,.62*gain);ctx.lineWidth=1.2;stroke();}
  }
  ctx.restore();
}
