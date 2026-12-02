// Optional, portable authoring metadata. Coordinates are normalized to the
// source sprite; physical elevation and movement stay with native corridors.
export const PASSAGE_GRID_V1=32;
export const PASSAGE_BITS_V1=Object.freeze({walk:1,block:2,occlusion:4});
const canonical=new WeakSet();
const point=p=>p&&typeof p.x==='number'&&typeof p.y==='number'&&
 Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1
 ?Object.freeze({x:p.x,y:p.y}):null;
// V2: ordered transverse sections, each with a negative/positive lateral
// endpoint. t is a fraction of the existing physical support length.
// The projected strip may bend/taper, but must be a non-folding simple polygon.
const sectionCross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const sectionEPS=1e-7;
function sectionEdgesIntersect(a,b,c,d){
 const u=sectionCross(a,b,c),v=sectionCross(a,b,d),w=sectionCross(c,d,a),z=sectionCross(c,d,b);
 const on=(p,q,r,k)=>Math.abs(k)<=sectionEPS&&r.x>=Math.min(p.x,q.x)-sectionEPS&&r.x<=Math.max(p.x,q.x)+sectionEPS&&r.y>=Math.min(p.y,q.y)-sectionEPS&&r.y<=Math.max(p.y,q.y)+sectionEPS;
 return (u*v<0&&w*z<0)||on(a,b,c,u)||on(a,b,d,v)||on(c,d,a,w)||on(c,d,b,z);
}
export function normalizeObjectPassageSectionsV2(raw){
 if(!Array.isArray(raw)||raw.length<2||raw.length>12)return null;
 const sections=[];
 for(const entry of raw){
  const left=point(entry?.left),right=point(entry?.right),t=entry?.t;
  if(!left||!right||!Number.isFinite(t)||t<0||t>1||Math.hypot(left.x-right.x,left.y-right.y)<.02||
     (sections.length&&t-sections.at(-1).t<.015))return null;
  const physical=entry.support;
  if(physical!==undefined&&(!physical||typeof physical!=='object'||
   !Number.isFinite(physical.left)||!Number.isFinite(physical.right)||
   physical.left< -1.5||physical.left>-.05||physical.right<.05||physical.right>1.5||
   physical.right-physical.left<.2))return null;
  sections.push(Object.freeze({t,left,right,...(physical?{support:Object.freeze({left:physical.left,right:physical.right})}:{})}));
 }
 if(sections[0].t!==0||sections.at(-1).t!==1)return null;
 const physical=sections.some(s=>s.support);
 if(physical&&(!sections.every(s=>s.support)||
   [sections[0],sections.at(-1)].some(s=>s.support.left!==-.5||s.support.right!==.5)))return null;
 // Each quad must preserve the same orientation as the V1 local axes.
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],q=[a.left,b.left,b.right,a.right];
  if(q.some((p,k)=>sectionCross(p,q[(k+1)%4],q[(k+2)%4])<=sectionEPS))return null;
 }
 const boundary=[...sections.map(s=>s.left),...sections.slice().reverse().map(s=>s.right)];
 for(let i=0;i<boundary.length;i++)for(let j=i+2;j<boundary.length;j++){
  if(i===0&&j===boundary.length-1)continue;
  if(sectionEdgesIntersect(boundary[i],boundary[(i+1)%boundary.length],boundary[j],boundary[(j+1)%boundary.length]))return null;
 }
 return Object.freeze(sections);
}
export function normalizeObjectPassageProfileV1(raw){
 if(raw&&canonical.has(raw))return raw;
 if(!raw||![1,2].includes(raw.version)||typeof raw.assetId!=='string'||!raw.assetId.trim()||raw.assetId.length>240)return null;
 const n=PASSAGE_GRID_V1,rows=raw.rows;
 if(!Array.isArray(rows)||rows.length!==n||rows.some(r=>typeof r!=='string'||r.length!==n||!/^[012456]+$/.test(r)))return null;
 const sections=raw.version===2?normalizeObjectPassageSectionsV2(raw.sections):null;
 if(raw.version===2&&!sections)return null;
 const midpoint=s=>Object.freeze({x:(s.left.x+s.right.x)/2,y:(s.left.y+s.right.y)/2});
 const a=sections?midpoint(sections[0]):point(raw.a),b=sections?midpoint(sections.at(-1)):point(raw.b),width=raw.width;
 if(!a||!b||Math.hypot(b.x-a.x,b.y-a.y)<.1||typeof width!=='number'||!Number.isFinite(width)||width<.05||width>1)return null;
 const occlusionMode=raw.occlusionMode??(rows.some(row=>/[456]/.test(row))?'painted':'auto');
 if(!['auto','painted'].includes(occlusionMode))return null;
 const profile=Object.freeze({version:raw.version,assetId:raw.assetId,a,b,width,occlusionMode,rows:Object.freeze([...rows]),...(sections?{sections}:{})});
 canonical.add(profile);return profile;
}
export function normalizeObjectPassageProfilesV1(raw){
 if(raw===undefined||raw===null)return Object.freeze([]);
 if(!Array.isArray(raw)||raw.length>16)throw Error('Profils de passage invalides (16 variantes maximum).');
 const out=[],seen=new Set();
 for(const entry of raw){
  const p=normalizeObjectPassageProfileV1(entry);
  if(!p||seen.has(p.assetId))throw Error('Profil de passage invalide ou dupliqué : sauvegarde conservée.');
  seen.add(p.assetId);out.push(p);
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
 const out=Object.freeze({grid,hasWalk,hasBlock,paintedOcclusion:profile.occlusionMode==='painted',occlusion:Object.freeze(occlusion)});
 if(Object.isFrozen(profile))compiled.set(profile,out);
 return out;
}
