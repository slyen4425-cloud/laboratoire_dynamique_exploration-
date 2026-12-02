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
