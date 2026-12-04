// Visual-only, sparse normalized sprite mask. No geometry, depth, navigation
// or collision ownership. Per-variant snapshots survive world save/export.
export const OBJECT_OCCLUSION_GRID=256;
const N=OBJECT_OCCLUSION_GRID;
const canonical=new WeakSet(),compiled=new WeakMap();
const assetValid=v=>typeof v==='string'&&v.length>0&&v.length<=240&&v.trim()===v;
export function normalizeObjectOcclusionMaskV1(raw){
 if(raw&&canonical.has(raw))return raw;
 if(!raw||raw.version!==1||!assetValid(raw.assetId)||!Array.isArray(raw.rows)||raw.rows.length>N)
  throw Error('Masque d’occlusion invalide.');
 let lastY=-1;const rows=[];
 for(const rawRow of raw.rows){
  if(!Array.isArray(rawRow)||rawRow.length<3||rawRow.length>N+1||rawRow.length%2!==1)
   throw Error('Ligne d’occlusion invalide.');
  const [y,...spans]=rawRow;
  if(!Number.isInteger(y)||y<=lastY||y>=N)throw Error('Lignes d’occlusion non ordonnées.');
  let last=-1;
  for(let i=0;i<spans.length;i+=2){
   const a=spans[i],b=spans[i+1];
   if(!Number.isInteger(a)||!Number.isInteger(b)||a<=last||a<0||b<=a||b>N)
    throw Error('Segments d’occlusion invalides.');
   last=b;
  }
  rows.push(Object.freeze([...rawRow]));lastY=y;
 }
 const result=Object.freeze({version:1,assetId:raw.assetId,rows:Object.freeze(rows)});
 canonical.add(result);return result;
}
export function normalizeObjectOcclusionMasksV1(raw){
 if(raw==null)return Object.freeze([]);
 if(!Array.isArray(raw)||raw.length>16)throw Error('16 variantes d’occlusion maximum.');
 const seen=new Set(),masks=[];
 for(const entry of raw){
  const mask=normalizeObjectOcclusionMaskV1(entry);
  if(seen.has(mask.assetId))throw Error('Masque d’occlusion dupliqué.');
  seen.add(mask.assetId);masks.push(mask);
 }
 return Object.freeze(masks);
}
export function objectOcclusionMaskGridV1(mask){
 const grid=new Uint8Array(N*N);
 if(mask)for(const [y,...spans] of normalizeObjectOcclusionMaskV1(mask).rows)
  for(let i=0;i<spans.length;i+=2)grid.fill(1,y*N+spans[i],y*N+spans[i+1]);
 return grid;
}
export function objectOcclusionMaskFromGridV1(assetId,grid){
 if(!(grid instanceof Uint8Array)||grid.length!==N*N)throw Error('Grille d’occlusion invalide.');
 const rows=[];
 for(let y=0;y<N;y++){
  const row=[y];let x=0;
  while(x<N){if(!grid[y*N+x]){x++;continue;}const start=x;while(x<N&&grid[y*N+x])x++;row.push(start,x);}
  if(row.length>1)rows.push(row);
 }
 return normalizeObjectOcclusionMaskV1({version:1,assetId,rows});
}
// Circular brush sampled along a continuous segment (no skipped cells on
// fast mouse or touch strokes). All coordinates are normalized grid pixels.
export function paintObjectOcclusionStrokeV1(grid,from,to,radius,erase=false){
 if(!(grid instanceof Uint8Array)||grid.length!==N*N||![from?.x,from?.y,to?.x,to?.y,radius].every(Number.isFinite))return;
 const r=Math.max(.5,Math.min(N/2,radius)),distance=Math.hypot(to.x-from.x,to.y-from.y);
 const steps=Math.max(1,Math.ceil(distance/Math.max(.5,r*.5)));
 for(let i=0;i<=steps;i++){
  const cx=from.x+(to.x-from.x)*i/steps,cy=from.y+(to.y-from.y)*i/steps;
  for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(N,Math.ceil(cy+r));y++)
   for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(N,Math.ceil(cx+r));x++)
    if((x+.5-cx)**2+(y+.5-cy)**2<=r*r)grid[y*N+x]=erase?0:1;
 }
}
// Merge identical runs vertically once; renderer clips the original image
// with these rectangles in the SAME transform as its normal sprite draw.
export function objectOcclusionMaskRegionsV1(mask,rect,artShift=0){
 if(!mask)return null;
 let regions=compiled.get(mask);
 if(!regions){
  const canonicalMask=normalizeObjectOcclusionMaskV1(mask),out=[],active=new Map();
  let prev=-2;
  for(const [y,...spans] of canonicalMask.rows){
   if(y!==prev+1)active.clear();
   const next=new Map();
   for(let i=0;i<spans.length;i+=2){
    const a=spans[i],b=spans[i+1],key=a+':'+b;
    const run=active.get(key)??{x:a,y,w:b-a,h:0};
    if(!run.h)out.push(run);run.h++;next.set(key,run);
   }
   active.clear();for(const [key,run] of next)active.set(key,run);prev=y;
  }
  regions=Object.freeze(out.map(Object.freeze));compiled.set(mask,regions);
 }
 const w=rect.width,h=rect.height;
 return regions.map(r=>({x:-w/2+r.x*w/N,y:-h+artShift+r.y*h/N,width:r.w*w/N,height:r.h*h/N}));
}
export function replaceObjectOcclusionMaskV1(masks,assetId,mask){
 const old=normalizeObjectOcclusionMasksV1(masks),next=old.filter(m=>m.assetId!==assetId);
 if(mask){const normalized=normalizeObjectOcclusionMaskV1(mask);if(normalized.assetId!==assetId)throw Error('Variante d’occlusion incompatible.');next.push(normalized);}
 return normalizeObjectOcclusionMasksV1(next);
}
