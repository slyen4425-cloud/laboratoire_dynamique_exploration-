// Read-only painter correction using the same oriented contact geometry as
// Collision World. Never changes an actor's position, radius or navigation.
import {circleIntersectsWorldObjectObstacleV1} from '../core/world-object-contact-mask-v1.js';
import {worldObjectDrawDepthV1} from './world-object-depth-v1.js';
import {orientedWorldPoint} from '../core/geometry.js';

const EPS=1e-7;
const polygonsByRect=new WeakMap();
function contactPolygons(rect){
  let polygons=polygonsByRect.get(rect);
  if(polygons)return polygons;
  polygons=[];
  const add=(x0,y0,x1,y1)=>{
    const points=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>orientedWorldPoint(x,y,rect));
    polygons.push({points,minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x))});
  };
  const mask=rect.contactMask;
  if(mask){
    const cw=rect.length/mask.width,ch=rect.width/mask.height;
    const flip=rect.contactMaskFlipX?-1:1;
    for(let row=0;row<mask.height;row++){
      for(const [start,end] of mask.runs[row]){
        const a=flip*(start*cw-rect.length/2),b=flip*(end*cw-rect.length/2);
        add(Math.min(a,b),row*ch-rect.width/2,Math.max(a,b),(row+1)*ch-rect.width/2);
      }
    }
  }else add(-rect.length/2,-rect.width/2,rect.length/2,rect.width/2);
  polygonsByRect.set(rect,polygons);
  return polygons;
}

// Front (south) boundary of actual solid contact at this lateral coordinate.
// For an actor just outside the side, use the closest solid edge, not the
// empty bounding box corner. Rotation and mirror match the collision mask.
export function solidContactFrontAtXV1(rect,x,maxLateral=0){
  if(!rect||!(rect.length>0&&rect.width>0)||!Number.isFinite(x))return null;
  let nearest=Infinity,front=-Infinity;
  for(const {points,minX,maxX} of contactPolygons(rect)){
    const px=Math.max(minX,Math.min(maxX,x)),distance=Math.abs(px-x);
    if(distance>maxLateral+EPS||distance>nearest+EPS)continue;
    let y=-Infinity;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if(px<Math.min(a.x,b.x)-EPS||px>Math.max(a.x,b.x)+EPS)continue;
      if(Math.abs(b.x-a.x)<=EPS)y=Math.max(y,a.y,b.y);
      else {
        const t=Math.max(0,Math.min(1,(px-a.x)/(b.x-a.x)));
        y=Math.max(y,a.y+t*(b.y-a.y));
      }
    }
    if(!Number.isFinite(y))continue;
    if(distance<nearest-EPS){nearest=distance;front=y;}
    else front=Math.max(front,y);
  }
  return Number.isFinite(front)?front:null;
}

// Only move a previously foreground solid decor behind the local hero when
// the complete physical actor is clear and its feet are south of the actual
// contact edge. Explicit positive Z and authored masks retain authority.
export function solidDecorBehindHeroV1(object,rect,hero,{lateral=hero?.radius??0}={}){
  if(!object||!rect||!hero||!Number.isFinite(hero.x)||!Number.isFinite(hero.y)||
    !Number.isFinite(hero.radius)||hero.radius<=0||object.navigationOnly||object.occlusionMask||
    ['bridge','stairs','ramp'].includes(object.kind)||object.objectDefinitionId?.startsWith('objectdef.relief.')||
    (object.transform?.z??0)>0||worldObjectDrawDepthV1(object)<=hero.y)return false;
  const reach=Math.hypot(rect.length,rect.width)/2;
  if(Math.abs(hero.x-rect.x)>reach+lateral||hero.y<rect.y-reach)return false;
  const front=solidContactFrontAtXV1(rect,hero.x,lateral);
  return front!==null&&hero.y>=front-EPS&&
    !circleIntersectsWorldObjectObstacleV1(hero.x,hero.y,hero.radius,rect);
}
