// Native support corridor is still the authority for entry, exit and altitude.
// This affine calibration maps an authored image A/B and width onto that
// corridor. It restricts its walkable surface; it never grants flight, water
// permission, a second position or an unvalidated height transition.
import {compileObjectPassageProfileV1,PASSAGE_GRID_V1 as N} from '../world/world-object-passage-profile-v1.js';
import {orientedLocalPoint,pointToSegmentDistance} from './geometry.js';
const EPS=1e-8,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function segmentsTouch(a,b,c,d){
 const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);
 if(((u>EPS&&v< -EPS)||(u< -EPS&&v>EPS))&&
    ((w>EPS&&z< -EPS)||(w< -EPS&&z>EPS)))return true;
 return pointToSegmentDistance(a,c,d)<=EPS||pointToSegmentDistance(b,c,d)<=EPS||
  pointToSegmentDistance(c,a,b)<=EPS||pointToSegmentDistance(d,a,b)<=EPS;
}
// The support owns a finite rectangle. Clip only the portion of the swept
// actor centre that is actually on its deck; native entry/exit stays intact.
function clipCorridor(a,b,length,width,r){
 let lo=0,hi=1;
 for(const [k,min,max] of [['x',r,length-r],['y',-width/2+r,width/2-r]]){
  if(max<min)return null;
  const delta=b[k]-a[k];
  if(Math.abs(delta)<EPS){if(a[k]<min-EPS||a[k]>max+EPS)return null;continue;}
  const t0=(min-a[k])/delta,t1=(max-a[k])/delta;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
  if(lo>hi+EPS)return null;
 }
 const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 return [at(clamp(lo,0,1)),at(clamp(hi,0,1))];
}
export function sculptPassageMaskBlocksV1(object,corridor,x,y,radius,fromX=x,fromY=y){
 const p=object?.passageProfile,c=compileObjectPassageProfileV1(p);
 if(!c||(!c.hasWalk&&!c.hasBlock)||!(corridor?.length>0)||!(corridor?.width>0))return false;
 const stair=!!corridor.foot,r=Math.max(0,Number(radius)||0);
 const dx=p.b.x-p.a.x,dy=p.b.y-p.a.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
 function local(x,y){
  const at=stair?{x:(x-corridor.foot.x)*corridor.ux+(y-corridor.foot.y)*corridor.uy,
   y:(x-corridor.foot.x)*-corridor.uy+(y-corridor.foot.y)*corridor.ux}:orientedLocalPoint(x,y,corridor);
  let along=at.x+(stair?0:corridor.length/2),side=at.y;
  // Mirrored bridge artwork reflects its longitudinal or transverse axis.
  // Stair landmarks already contain the native mirror transformation.
  if(!stair&&object.transform?.flipX===true){
   if(Math.abs(dx)>=Math.abs(dy))along=corridor.length-along;else side=-side;
  }
  return {x:along,y:side};
 }
 const clipped=clipCorridor(local(fromX,fromY),local(x,y),corridor.length,corridor.width,r);
 if(!clipped)return false;
 const [start,end]=clipped;
 const toImage=a=>({x:p.a.x+dx*a.x/corridor.length-uy*p.width*a.y/corridor.width,
  y:p.a.y+dy*a.x/corridor.length+ux*p.width*a.y/corridor.width});
 const toLocal=(u,v)=>{const a=u-p.a.x,b=v-p.a.y;
  return {x:(a*ux+b*uy)/len*corridor.length,y:(-a*uy+b*ux)/p.width*corridor.width};};
 const sa=toImage(start),sb=toImage(end);
 // Exact projected extents of the actor's circular footprint.
 const rx=r*Math.hypot(dx/corridor.length,uy*p.width/corridor.width);
 const ry=r*Math.hypot(dy/corridor.length,ux*p.width/corridor.width);
 const minX=Math.min(sa.x,sb.x)-rx,maxX=Math.max(sa.x,sb.x)+rx;
 const minY=Math.min(sa.y,sb.y)-ry,maxY=Math.max(sa.y,sb.y)+ry;
 if(c.hasWalk&&(minX< -EPS||minY< -EPS||maxX>1+EPS||maxY>1+EPS))return true;
 if(maxX<0||maxY<0||minX>1||minY>1)return false;
 const inCell=(a,col,row)=>a.x>=col/N-EPS&&a.x<=(col+1)/N+EPS&&a.y>=row/N-EPS&&a.y<=(row+1)/N+EPS;
 for(let row=clamp(Math.floor(minY*N),0,N-1);row<=clamp(Math.floor(maxY*N),0,N-1);row++)
 for(let col=clamp(Math.floor(minX*N),0,N-1);col<=clamp(Math.floor(maxX*N),0,N-1);col++){
  const bits=c.grid[row*N+col];
  if(!(bits&2)&&(!c.hasWalk||(bits&1)))continue;
  if(inCell(sa,col,row)||inCell(sb,col,row))return true;
  const corners=[toLocal(col/N,row/N),toLocal((col+1)/N,row/N),toLocal((col+1)/N,(row+1)/N),toLocal(col/N,(row+1)/N)];
  for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4];
   if(segmentsTouch(start,end,a,b))return true;
   if(r>0&&Math.min(pointToSegmentDistance(start,a,b),pointToSegmentDistance(end,a,b),
      pointToSegmentDistance(a,start,end),pointToSegmentDistance(b,start,end))<r-EPS)return true;
  }
 }
 return false;
}
