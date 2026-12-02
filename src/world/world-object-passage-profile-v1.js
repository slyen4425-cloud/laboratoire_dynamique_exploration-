// Optional, portable authoring metadata. Coordinates are normalized to the
// source sprite; physical elevation and movement stay with native corridors.
export const PASSAGE_GRID_V1=32;
export const PASSAGE_BITS_V1=Object.freeze({walk:1,block:2,occlusion:4});
const point=p=>p&&typeof p.x==='number'&&typeof p.y==='number'&&
 Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1
 ?Object.freeze({x:p.x,y:p.y}):null;
export function normalizeObjectPassageProfileV1(raw){
 if(!raw||raw.version!==1||typeof raw.assetId!=='string'||!raw.assetId.trim()||raw.assetId.length>240)return null;
 const n=PASSAGE_GRID_V1,rows=raw.rows;
 if(!Array.isArray(rows)||rows.length!==n||rows.some(r=>typeof r!=='string'||r.length!==n||!/^[012456]+$/.test(r)))return null;
 const a=point(raw.a),b=point(raw.b),width=raw.width;
 if(!a||!b||Math.hypot(b.x-a.x,b.y-a.y)<.1||typeof width!=='number'||!Number.isFinite(width)||width<.05||width>1)return null;
 return Object.freeze({version:1,assetId:raw.assetId,a,b,width,rows:Object.freeze([...rows])});
}
export function normalizeObjectPassageProfilesV1(raw){
 if(!Array.isArray(raw))return Object.freeze([]);
 const out=[],seen=new Set();
 for(const entry of raw.slice(0,16)){
  const p=normalizeObjectPassageProfileV1(entry);
  if(p&&!seen.has(p.assetId)){seen.add(p.assetId);out.push(p);}
 }
 return Object.freeze(out);
}
export function blankObjectPassageProfileV1(assetId,{vertical=false,stairs=false}={}){
 const a=stairs?{x:.5,y:.9}:vertical?{x:.5,y:.1}:{x:.1,y:.5};
 const b=stairs?{x:.5,y:.1}:vertical?{x:.5,y:.9}:{x:.9,y:.5};
 return normalizeObjectPassageProfileV1({version:1,assetId,a,b,width:.35,rows:Array(PASSAGE_GRID_V1).fill('0'.repeat(PASSAGE_GRID_V1))});
}
const compiled=new WeakMap();
export function compileObjectPassageProfileV1(profile){
 if(!profile)return null;
 if(compiled.has(profile))return compiled.get(profile);
 const n=PASSAGE_GRID_V1,grid=Uint8Array.from(profile.rows.join(''),Number);
 const hasWalk=grid.some(v=>v&1),hasBlock=grid.some(v=>v&2),occlusion=[];
 for(let y=0;y<n;y++)for(let x=0;x<n;){
  if(!(grid[y*n+x]&4)){x++;continue;}
  const start=x;while(x<n&&(grid[y*n+x]&4))x++;
  occlusion.push(Object.freeze({x:start/n,y:y/n,width:(x-start)/n,height:1/n}));
 }
 const out=Object.freeze({grid,hasWalk,hasBlock,occlusion:Object.freeze(occlusion)});
 if(Object.isFrozen(profile))compiled.set(profile,out);
 return out;
}
