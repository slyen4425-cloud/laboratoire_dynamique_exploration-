// Native support corridor is still the authority for entry, exit and altitude.
// This affine calibration maps an authored image A/B and width onto that
// corridor. It restricts its walkable surface; it never grants flight, water
// permission, a second position or an unvalidated height transition.
import {compileObjectPassageProfileV1,PASSAGE_GRID_V1 as N} from '../world/world-object-passage-profile-v1.js';
import {orientedLocalPoint,pointToSegmentDistance,circleFitsOrientedRect} from './geometry.js';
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
// The physical support is expressed in the existing bridge's longitudinal
// coordinates, not in projected sprite pixels. Entry/exit stay unchanged.
export function sculptBridgeHasPhysicalSectionsV2(bridge){
 return bridge?.kind==='bridge'&&bridge.passageProfile?.version===2&&!!bridge.passageProfile.sections?.[0]?.support;
}
function bridgePassageLocal(bridge,corridor,x,y){
 const p=bridge.passageProfile,at=orientedLocalPoint(x,y,corridor);
 let along=at.x+corridor.length/2,side=at.y;
 if(bridge.transform?.flipX===true){
  if(Math.abs(p.b.x-p.a.x)>=Math.abs(p.b.y-p.a.y))along=corridor.length-along;else side=-side;
 }
 return {x:along,y:side};
}
function physicalSideBounds(profile,corridor,x){
 const t=clamp(x/corridor.length,0,1),ss=profile.sections;
 let i=1;while(i<ss.length-1&&t>ss[i].t)i++;
 const a=ss[i-1],b=ss[i],f=(t-a.t)/(b.t-a.t);
 return {left:(a.support.left+(b.support.left-a.support.left)*f)*corridor.width,
  right:(a.support.right+(b.support.right-a.support.right)*f)*corridor.width};
}
function physicalSideClear(profile,corridor,a,b,r){
 for(const p of [a,b]){
  const limits=physicalSideBounds(profile,corridor,p.x);
  if(p.y<limits.left-EPS||p.y>limits.right+EPS)return false;
 }
 for(const side of ['left','right'])for(let i=1;i<profile.sections.length;i++){
  const p=profile.sections[i-1],q=profile.sections[i];
  const u={x:p.t*corridor.length,y:p.support[side]*corridor.width};
  const v={x:q.t*corridor.length,y:q.support[side]*corridor.width};
  if(segmentsTouch(a,b,u,v)&&r>EPS)return false;
  if(r>0&&Math.min(pointToSegmentDistance(a,u,v),pointToSegmentDistance(b,u,v),
      pointToSegmentDistance(u,a,b),pointToSegmentDistance(v,a,b))<r-EPS)return false;
  // Radius zero still must not cross a side and return inside between steps.
  if(r<=EPS&&cross(u,v,a)*cross(u,v,b)<-EPS&&segmentsTouch(a,b,u,v))return false;
 }
 return true;
}
export function sculptBridgeSupportFitsV2(bridge,corridor,x,y,radius=0){
 if(!sculptBridgeHasPhysicalSectionsV2(bridge))return circleFitsOrientedRect(x,y,radius,corridor);
 const r=Math.max(0,Number(radius)||0),p=bridgePassageLocal(bridge,corridor,x,y);
 return p.x>=r-EPS&&p.x<=corridor.length-r+EPS&&physicalSideClear(bridge.passageProfile,corridor,p,p,r);
}
// Clip an image-space triangle against a mask cell, then map its vertices
// back into normalized support coordinates. The cache owns derived geometry,
// not navigation state; the native corridor and radius remain authoritative.
const sectionGeometryCache=new WeakMap(),physicalSectionGeometryCache=new WeakMap(),redSectionGeometryCache=new WeakMap(),physicalRedSectionGeometryCache=new WeakMap();
function clipCell(poly,axis,bound,sign){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-bound),db=sign*(b[axis]-bound);
  if(da>=0)out.push(a);
  if((da<0)!==(db<0)){const t=da/(da-db);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}
 }
 return out;
}
function sectionMaskPolygons(profile,compiled,physical,redOnly=false){
 const cache=redOnly?(physical?physicalRedSectionGeometryCache:redSectionGeometryCache):(physical?physicalSectionGeometryCache:sectionGeometryCache);
 if(cache.has(profile))return cache.get(profile);
 const polygons=[];
 function triangle(image,local,domain=image){
  const [a,b,c]=image,det=cross(a,b,c);
  const inverse=p=>{
   const u=cross(a,p,c)/det,v=cross(a,b,p)/det;
   return {x:local[0].x+u*(local[1].x-local[0].x)+v*(local[2].x-local[0].x),
    y:local[0].y+u*(local[1].y-local[0].y)+v*(local[2].y-local[0].y)};
  };
  if(domain.length<3)return;
  const x0=clamp(Math.floor(Math.min(...domain.map(p=>p.x))*N),0,N-1),x1=clamp(Math.floor(Math.max(...domain.map(p=>p.x))*N),0,N-1);
  const y0=clamp(Math.floor(Math.min(...domain.map(p=>p.y))*N),0,N-1),y1=clamp(Math.floor(Math.max(...domain.map(p=>p.y))*N),0,N-1);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const bits=compiled.grid[y*N+x];
   if(!(bits&2)&&(redOnly||!compiled.hasWalk||(bits&1)))continue;
   let p=domain;
   for(const [axis,bound,sign] of [['x',x/N,1],['x',(x+1)/N,-1],['y',y/N,1],['y',(y+1)/N,-1]])p=clipCell(p,axis,bound,sign);
   if(p.length<3)continue;
   const q=p.map(inverse);
   let area=0;for(let i=0;i<q.length;i++)area+=q[i].x*q[(i+1)%q.length].y-q[(i+1)%q.length].x*q[i].y;
   if(Math.abs(area)<1e-12)continue;
   polygons.push({q,minX:Math.min(...q.map(p=>p.x)),maxX:Math.max(...q.map(p=>p.x)),minY:Math.min(...q.map(p=>p.y)),maxY:Math.max(...q.map(p=>p.y))});
  }
 }
 for(let i=1;i<profile.sections.length;i++){
  const a=profile.sections[i-1],b=profile.sections[i];
  const al={x:a.t,y:physical?a.support.left:-.5},ar={x:a.t,y:physical?a.support.right:.5},
   bl={x:b.t,y:physical?b.support.left:-.5},br={x:b.t,y:physical?b.support.right:.5};
  if(!redOnly){
   triangle([a.left,b.left,b.right],[al,bl,br]);
   triangle([a.left,b.right,a.right],[al,br,ar]);
  }else{
   // A red brush is a prohibition, not a permission to mount the deck.
   // Extend the *same* piecewise calibration across the adjacent image;
   // section boundaries and diagonal select the affine triangle, including
   // exterior pixels. No extra carrier, elevation, or visual collider.
   let domain=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
   const cut=(poly,u,v,reference)=>{
    const sign=cross(u,v,reference)>=0?1:-1,out=[];
    for(let k=0;k<poly.length;k++){
     const p=poly[k],q=poly[(k+1)%poly.length],dp=sign*cross(u,v,p),dq=sign*cross(u,v,q);
     if(dp>=-EPS)out.push(p);
     if((dp< -EPS)!==(dq< -EPS)){const f=dp/(dp-dq);out.push({x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f});}
    }return out;
   };
   if(i>1)domain=cut(domain,a.left,a.right,b.left);
   if(i<profile.sections.length-1)domain=cut(domain,b.left,b.right,a.left);
   triangle([a.left,b.left,b.right],[al,bl,br],cut(domain,a.left,b.right,b.left));
   triangle([a.left,b.right,a.right],[al,br,ar],cut(domain,a.left,b.right,a.right));
  }
 }
 if(Object.isFrozen(profile))cache.set(profile,polygons);
 return polygons;
}
function sectionMaskBlocks(profile,compiled,corridor,start,end,r,physical,redOnly=false){
 const length=corridor.length,width=corridor.width;
 const minX=(Math.min(start.x,end.x)-r)/length,maxX=(Math.max(start.x,end.x)+r)/length;
 const minY=(Math.min(start.y,end.y)-r)/width,maxY=(Math.max(start.y,end.y)+r)/width;
 for(const p of sectionMaskPolygons(profile,compiled,physical,redOnly)){
  if(p.maxX<minX-EPS||p.minX>maxX+EPS||p.maxY<minY-EPS||p.minY>maxY+EPS)continue;
  const q=p.q.map(v=>({x:v.x*length,y:v.y*width}));
  const inside=v=>q.every((a,i)=>cross(a,q[(i+1)%q.length],v)>=-EPS);
  if(inside(start)||inside(end))return true;
  for(let i=0;i<q.length;i++){
   const a=q[i],b=q[(i+1)%q.length];
   if(segmentsTouch(start,end,a,b))return true;
   if(r>0&&Math.min(pointToSegmentDistance(start,a,b),pointToSegmentDistance(end,a,b),
      pointToSegmentDistance(a,start,end),pointToSegmentDistance(b,start,end))<r-EPS)return true;
  }
 }
 return false;
}
export function sculptPassageMaskBlocksV1(object,corridor,x,y,radius,fromX=x,fromY=y,{redOnly=false}={}){
 const p=object?.passageProfile,c=compileObjectPassageProfileV1(p);
 const physical=sculptBridgeHasPhysicalSectionsV2(object)&&!corridor?.foot;
 if(!c||(redOnly?!c.hasBlock:!physical&&!c.hasWalk&&!c.hasBlock)||!(corridor?.length>0)||!(corridor?.width>0))return false;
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
 // For custom bridges clip only the longitudinal end gates. Infinity
 // is avoided: the other bound contains both actual sampled endpoints.
 const from=local(fromX,fromY),to=local(x,y);
 const clipWidth=physical?2*(Math.max(Math.abs(from.y),Math.abs(to.y),corridor.width*1.5)+r+1):corridor.width;
 const clipped=redOnly?[from,to]:clipCorridor(from,to,corridor.length,clipWidth,r);
 if(!clipped)return false;
 const [start,end]=clipped;
 if(!redOnly&&physical&&!physicalSideClear(p,corridor,start,end,r))return true;
 if(!c.hasWalk&&!c.hasBlock)return false;
 if(p.version===2)return sectionMaskBlocks(p,c,corridor,start,end,r,physical,redOnly);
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
 if(!redOnly&&c.hasWalk&&(minX< -EPS||minY< -EPS||maxX>1+EPS||maxY>1+EPS))return true;
 if(maxX<0||maxY<0||minX>1||minY>1)return false;
 const inCell=(a,col,row)=>a.x>=col/N-EPS&&a.x<=(col+1)/N+EPS&&a.y>=row/N-EPS&&a.y<=(row+1)/N+EPS;
 for(let row=clamp(Math.floor(minY*N),0,N-1);row<=clamp(Math.floor(maxY*N),0,N-1);row++)
 for(let col=clamp(Math.floor(minX*N),0,N-1);col<=clamp(Math.floor(maxX*N),0,N-1);col++){
  const bits=c.grid[row*N+col];
  if(!(bits&2)&&(redOnly||!c.hasWalk||(bits&1)))continue;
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
