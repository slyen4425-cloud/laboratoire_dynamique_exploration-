// Optional immutable physical contact geometry, authored from the sprite's
// contact region offline. No image, Canvas or camera access in Collision World.
import {circleIntersectsOrientedRect,orientedLocalPoint,clamp} from './geometry.js';

const compiledMasks=new WeakMap();
export function compileWorldObjectContactMaskV1(raw){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.rows))return null;
  const reusable=Object.isFrozen(raw)&&Object.isFrozen(raw.rows);
  if(reusable&&compiledMasks.has(raw))return compiledMasks.get(raw);
  const rows=raw.rows,height=rows.length,width=typeof rows[0]==='string'?rows[0].length:0;
  if(width<1||width>64||height<1||height>64||
    rows.some(row=>typeof row!=='string'||row.length!==width||!/^[01]+$/.test(row)))return null;
  let solid=false;
  const runs=rows.map(row=>{
    const spans=[];
    for(let i=0;i<width;){
      if(row[i]==='0'){i++;continue;}
      const start=i;while(i<width&&row[i]==='1')i++;
      spans.push(Object.freeze([start,i]));solid=true;
    }
    return Object.freeze(spans);
  });
  const result=solid?Object.freeze({width,height,runs:Object.freeze(runs)}):null;
  if(reusable)compiledMasks.set(raw,result);
  return result;
}

// The existing oriented box is the broad phase. The exact solid cells of
// the authored contact mask are the narrow phase; transparent holes remain
// navigable whenever the actor's full circle fits.
export function circleIntersectsWorldObjectObstacleV1(x,y,radius,rect){
  if(!circleIntersectsOrientedRect(x,y,radius,rect))return false;
  const mask=rect.contactMask;
  if(!mask)return true;
  const local=orientedLocalPoint(x,y,rect),r=Math.abs(radius);
  const px=(rect.contactMaskFlipX?-local.x:local.x)+rect.length/2;
  const py=local.y+rect.width/2;
  const cw=rect.length/mask.width,ch=rect.width/mask.height;
  const first=Math.max(0,Math.floor((py-r)/ch));
  const last=Math.min(mask.height-1,Math.floor((py+r)/ch));
  for(let row=first;row<=last;row++){
    const dy=py-clamp(py,row*ch,(row+1)*ch);
    for(const [start,end] of mask.runs[row]){
      const dx=px-clamp(px,start*cw,end*cw);
      if(dx*dx+dy*dy<r*r)return true;
    }
  }
  return false;
}

// Exact distance from a movement segment to an axis-aligned solid rectangle.
// In local coordinates, the minimum is either an endpoint, a rectangle
// corner projected onto the segment, or a segment/rectangle intersection.
function sweptBox(ax,ay,bx,by,r,x0,y0,x1,y1){
 const dx=bx-ax,dy=by-ay,rr=r*r;
 const endpoint=(x,y)=>(x-clamp(x,x0,x1))**2+(y-clamp(y,y0,y1))**2<rr;
 if(endpoint(ax,ay)||endpoint(bx,by))return true;
 let enter=0,exit=1;
 for(const [a,d,lo,hi] of [[ax,dx,x0,x1],[ay,dy,y0,y1]]){
  if(Math.abs(d)<1e-12){if(a<lo||a>hi){enter=1;exit=0;break;}continue;}
  const t0=(lo-a)/d,t1=(hi-a)/d;
  enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
 }
 if(enter<=exit)return true;
 const length=dx*dx+dy*dy;
 if(!length)return false;
 for(const x of [x0,x1])for(const y of [y0,y1]){
  const t=clamp(((x-ax)*dx+(y-ay)*dy)/length,0,1);
  if((x-ax-t*dx)**2+(y-ay-t*dy)**2<rr)return true;
 }
 return false;
}
// Use precisely the same contact box / authored solid runs as the endpoint
// test. A previous overlapping save may retreat to a clear endpoint; never
// make another obstacle passable just because one old contact overlaps.
export function sweptCircleIntersectsWorldObjectObstacleV1(fromX,fromY,x,y,radius,rect){
 if(circleIntersectsWorldObjectObstacleV1(x,y,radius,rect))return true;
 const r=Math.abs(radius);
 if(!r||!Number.isFinite(fromX)||!Number.isFinite(fromY)||
    (fromX===x&&fromY===y)||circleIntersectsWorldObjectObstacleV1(fromX,fromY,r,rect))return false;
 if(!(rect.length>0&&rect.width>0))return false;
 const a=orientedLocalPoint(fromX,fromY,rect),b=orientedLocalPoint(x,y,rect);
 if(!sweptBox(a.x,a.y,b.x,b.y,r,-rect.length/2,-rect.width/2,rect.length/2,rect.width/2))return false;
 const mask=rect.contactMask;if(!mask)return true;
 const flip=rect.contactMaskFlipX?-1:1;
 const ax=a.x*flip+rect.length/2,bx=b.x*flip+rect.length/2;
 const ay=a.y+rect.width/2,by=b.y+rect.width/2;
 const cw=rect.length/mask.width,ch=rect.width/mask.height;
 const first=Math.max(0,Math.floor((Math.min(ay,by)-r)/ch));
 const last=Math.min(mask.height-1,Math.floor((Math.max(ay,by)+r)/ch));
 for(let row=first;row<=last;row++)for(const [start,end] of mask.runs[row]){
  if(sweptBox(ax,ay,bx,by,r,start*cw,row*ch,end*cw,(row+1)*ch))return true;
 }
 return false;
}
