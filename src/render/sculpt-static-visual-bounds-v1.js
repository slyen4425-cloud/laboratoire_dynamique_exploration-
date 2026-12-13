// Render-only conservative bounds for upright static WorldObjects. Reuse
// the actual native shadow projection, never a collision rectangle.
import {worldObjectContactShadowV1,worldObjectShadowProjectionV1,worldObjectAutoShadowV1,worldObjectShadowRotationV1} from './world-object-renderer.js';

const eligible=new Set(['tree','rock','decor','building']);
export function sculptStaticVisualBoundsV1({kind,width,height,angle=0,flipX=false,footOffset=0,pitch=1,shadow=null,lighting=null}){
 if(!eligible.has(kind)||![width,height,angle,footOffset,pitch].every(Number.isFinite)||width<=0||height<=0)return null;
 const cos=Math.cos(angle),sin=Math.sin(angle),flip=flipX?-1:1;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const point=(x,y,mirror=flip)=>{
  const px=cos*mirror*x-sin*y,py=sin*mirror*x+cos*y;
  minX=Math.min(minX,px);maxX=Math.max(maxX,px);
  minY=Math.min(minY,py);maxY=Math.max(maxY,py);
 };
 const corners=(x0,y0,x1,y1,map=point)=>{
  map(x0,y0);map(x0,y1);map(x1,y0);map(x1,y1);
 };
 // Exact bitmap destination before object rotation/mirror.
 corners(-width/2,-height+footOffset,width/2,footOffset);
 const auto=worldObjectAutoShadowV1(lighting);
 const args={kind,width,height,footOffset,pitch,shadow:auto?null:shadow,lighting,objectAngle:angle,flipX};
 const contact=worldObjectContactShadowV1(args),p=worldObjectShadowProjectionV1(args);
 if(contact&&p){
  const theta=worldObjectShadowRotationV1(lighting,angle,p);
  const c=Math.cos(theta),s=Math.sin(theta);
  const a=p.scaleX*c,b=p.scaleX*s,d=p.shear*c-p.flatten*s,e=p.shear*s+p.flatten*c;
  // Native alpha mask may trim the image, so bound the FULL untrimmed
  // silhouette, including every rotation, offset and flatten setting.
  if(auto){
   // The cached bounds may be evaluated before the bitmap is ready.
   // Enclose every possible alpha anchor, including padding and mirroring.
   for(const anchorX of [-width/2,width/2])for(const anchorY of [footOffset-height,footOffset]){
    corners(-width,-height,width,0,(x,y)=>point(anchorX+a*x+d*y,anchorY+1+b*x+e*y,1));
    const ax=Math.max(3,contact.radiusX*.72),ay=Math.max(2,contact.radiusY*.8);
    corners(anchorX-ax,anchorY+1-ay,anchorX+ax,anchorY+1+ay,(x,y)=>point(x,y,1));
   }
  }else corners(-width/2,-height,width/2,0,(x,y)=>point(p.x+a*x+d*y,p.footY+b*x+e*y,1));
  // Bound the actual rotated fallback ellipse, not an oversized square
  // with its horizontal radius on the vertical axis. Ambient is unrotated.
  const fallbackTheta=(p.rotationDeg??0)*Math.PI/180;
  const fc=Math.cos(fallbackTheta),fs=Math.sin(fallbackTheta);
  const rx=Math.hypot(contact.radiusX*fc,contact.radiusY*fs);
  const ry=Math.hypot(contact.radiusX*fs,contact.radiusY*fc);
  corners(contact.x-rx,contact.y-ry,contact.x+rx,contact.y+ry,(x,y)=>point(x,y,1));
  const ax=Math.max(3,contact.radiusX*.72),ay=Math.max(2,contact.radiusY*.8);
  corners(contact.x-ax,contact.y-ay,contact.x+ax,contact.y+ay,(x,y)=>point(x,y,1));
 }
 if(![minX,minY,maxX,maxY].every(Number.isFinite))return null;
 return Object.freeze({minX,minY,maxX,maxY});
}
export function createSculptStaticVisualBoundsCacheV1(){
 const entries=new WeakMap();
 return Object.freeze({
  get(rect,{kind,flipX,footOffset,pitch,shadow,lighting}){
   const prev=entries.get(rect);
   if(prev&&prev.kind===kind&&prev.flipX===flipX&&prev.footOffset===footOffset&&
      prev.pitch===pitch&&prev.shadow===shadow&&prev.lighting===lighting)return prev.bounds;
   const bounds=sculptStaticVisualBoundsV1({...rect,kind,flipX,footOffset,pitch,shadow,lighting});
   entries.set(rect,{kind,flipX,footOffset,pitch,shadow,lighting,bounds});return bounds;
  }
 });
}
export function sculptStaticVisualOutsideV1(bounds,point,viewport,padding=0){
 if(!bounds||!viewport||!point)return false;
 return point.x+bounds.maxX+padding<viewport.minX||point.x+bounds.minX-padding>viewport.maxX||
   point.y+bounds.maxY+padding<viewport.minY||point.y+bounds.minY-padding>viewport.maxY;
}
