import {worldObjectDrawDepthV1} from './world-object-depth-v1.js';
// Derived presentation cache ONLY. The placedObjects array remains owned by
// the one WorldArea / Sculpt scene. Editor reads are always fresh; immutable
// playback placements can keep the same sorted projections between frames.
export function createSculptPlayObjectDrawCacheV1(resolve){
 if(typeof resolve!=='function')throw new TypeError('WorldObject resolver required');
 let lastSource=null,lastSorted=null,immutableSources=new WeakMap();
 const sorted=placements=>resolve(placements).slice().sort(
  (a,b)=>worldObjectDrawDepthV1(a)-worldObjectDrawDepthV1(b));
 return Object.freeze({
  get(placements,{playing=false}={}){
   if(!Array.isArray(placements))throw new TypeError('WorldObject placements required');
   if(!playing)return sorted(placements);
   if(Object.isFrozen(placements)){
    let prior=immutableSources.get(placements);
    if(!prior){prior=sorted(placements);immutableSources.set(placements,prior);}
    return prior;
   }
   if(lastSorted===null||lastSource!==placements){
    const next=sorted(placements);
    lastSource=placements;lastSorted=next;
   }
   return lastSorted;
  },
  invalidate(){lastSource=null;lastSorted=null;immutableSources=new WeakMap();}
 });
}

// Presentation-only geometry; same resolver and same terrain projection.
// Editor previews always remain live. A replaced terrain invalidates the
// rectangle even if a placement identity is retained.
export function createSculptPlayVisualRectCacheV1(project){
 const saved=new WeakMap();
 return Object.freeze({
  get(object,terrain,{playing=false}={}){
   if(!playing||!Object.isFrozen(object)||!Object.isFrozen(terrain))
    return project(object,terrain);
   const prior=saved.get(object);
   if(prior?.terrain===terrain)return prior.value;
   const value=project(object,terrain);
   saved.set(object,{terrain,value});return value;
  }
 });
}

// Decorative placements use the SAME native resolver and preserve the
// original north/south depth order and chunk-local coordinates.
export function createSculptFringeObjectDrawCacheV1(resolve){
 let source=null,dimensions=null,definitions=null,prior=null;
 function prepare(fringe,width,height,catalog,tileWidth,tileHeight){
  const chunks=new Map();
  for(const chunk of fringe.chunks){
   const key=chunk.col+':'+chunk.row;
   if(!chunks.has(key))chunks.set(key,chunk);
  }
  const back=[],front=[];
  for(const object of resolve(fringe.objects,catalog).slice().sort((a,b)=>worldObjectDrawDepthV1(a)-worldObjectDrawDepthV1(b))){
   const {x,y}=object.transform;
   if(x<0||x>=width||!(y<0||y>=height))continue;
   const col=Math.floor(x/tileWidth/8)*8,row=Math.floor(y/tileHeight/8)*8;
   const chunk=chunks.get(col+':'+row);if(!chunk)continue;
   const dx=col*tileWidth,dy=row*tileHeight;
   const local=Object.freeze({...object,transform:Object.freeze({...object.transform,x:x-dx,y:y-dy})});
   (y>=height?front:back).push(Object.freeze({local,chunk,x:dx,y:dy}));
  }
  return Object.freeze({back:Object.freeze(back),front:Object.freeze(front)});
 }
 return Object.freeze({
  get(fringe,{width,height,catalog,tileWidth,tileHeight,playing=false}){
   if(!playing)return prepare(fringe,width,height,catalog,tileWidth,tileHeight);
   const signature=[width,height,tileWidth,tileHeight].join(':');
   if(source!==fringe||definitions!==catalog||dimensions!==signature){
    prior=prepare(fringe,width,height,catalog,tileWidth,tileHeight);
    source=fringe;definitions=catalog;dimensions=signature;
   }
   return prior;
  }
 });
}
