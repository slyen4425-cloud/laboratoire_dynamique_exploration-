// Native support corridor is still the authority for entry, exit and altitude.
// This affine calibration maps an authored image A/B and width onto that
// corridor. It restricts its walkable surface; it never grants flight, water
// permission, a second position or an unvalidated height transition.
import {compileObjectPassageProfileV1,PASSAGE_GRID_V1 as N} from '../world/world-object-passage-profile-v1.js';
import {orientedLocalPoint,pointToSegmentDistance} from './geometry.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function sculptPassageMaskBlocksV1(object,corridor,x,y,radius){
 const p=object?.passageProfile,c=compileObjectPassageProfileV1(p);
 if(!c||(!c.hasWalk&&!c.hasBlock)||!corridor?.length||!corridor?.width)return false;
 const stair=!!corridor.foot;
 const local=stair?{x:(x-corridor.foot.x)*corridor.ux+(y-corridor.foot.y)*corridor.uy,
  y:(x-corridor.foot.x)*-corridor.uy+(y-corridor.foot.y)*corridor.ux}:orientedLocalPoint(x,y,corridor);
 let along=local.x+(stair?0:corridor.length/2),side=local.y;
 const dx=p.b.x-p.a.x,dy=p.b.y-p.a.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
 // Mirror the art while retaining the native bridge's undirected corridor.
 if(!stair&&object.transform?.flipX===true){
  if(Math.abs(dx)>=Math.abs(dy))along=corridor.length-along;
  else side=-side;
 }
 const sourceX=p.a.x+dx*along/corridor.length-uy*p.width*side/corridor.width;
 const sourceY=p.a.y+dy*along/corridor.length+ux*p.width*side/corridor.width;
 const r=Math.max(0,Number(radius)||0);
 const rx=r*(Math.abs(dx)/corridor.length+Math.abs(uy)*p.width/corridor.width);
 const ry=r*(Math.abs(dy)/corridor.length+Math.abs(ux)*p.width/corridor.width);
 const toLocal=(u,v)=>{const a=u-p.a.x,b=v-p.a.y;
  return {x:(a*ux+b*uy)/len*corridor.length,y:(-a*uy+b*ux)/p.width*corridor.width};};
 const actor={x:along,y:side};
 const blocked=(col,row)=>{if(col<0||row<0||col>=N||row>=N)return c.hasWalk;
  const bits=c.grid[row*N+col];return !!(bits&2)||(c.hasWalk&&!(bits&1));};
 for(let row=clamp(Math.floor((sourceY-ry)*N),-1,N);row<=clamp(Math.floor((sourceY+ry)*N),-1,N);row++)
 for(let col=clamp(Math.floor((sourceX-rx)*N),-1,N);col<=clamp(Math.floor((sourceX+rx)*N),-1,N);col++){
  if(!blocked(col,row))continue;
  if(sourceX>=col/N&&sourceX<=(col+1)/N&&sourceY>=row/N&&sourceY<=(row+1)/N)return true;
  if(!r)continue;
  const corners=[toLocal(col/N,row/N),toLocal((col+1)/N,row/N),toLocal((col+1)/N,(row+1)/N),toLocal(col/N,(row+1)/N)];
  if(corners.some((a,i)=>pointToSegmentDistance(actor,a,corners[(i+1)%4])<r-1e-8))return true;
 }
 return false;
}
