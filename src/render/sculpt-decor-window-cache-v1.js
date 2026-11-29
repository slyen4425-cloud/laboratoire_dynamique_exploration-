// Display-only rolling decor window. Same depth order, painter and physical
// pixel scale as the existing portion cache. No extra world/save authority.
import {planSculptDecorPortionsV1} from './sculpt-decor-portion-cache-v1.js';
import {paintSculptStaticObjectV1} from './sculpt-static-sprite-cache-v1.js';
const outside=(a,b)=>a.maxX<b.minX||a.minX>b.maxX||a.maxY<b.minY||a.minY>b.maxY;
const union=(a,b)=>a?{minX:Math.min(a.minX,b.minX),minY:Math.min(a.minY,b.minY),maxX:Math.max(a.maxX,b.maxX),maxY:Math.max(a.maxY,b.maxY)}:{...b};
const expand=(b,x,y=x)=>({minX:b.minX-x,maxX:b.maxX+x,minY:b.minY-y,maxY:b.maxY+y});
const intersection=(a,b)=>({minX:Math.max(a.minX,b.minX),maxX:Math.min(a.maxX,b.maxX),minY:Math.max(a.minY,b.minY),maxY:Math.min(a.maxY,b.maxY)});
const contains=(a,b)=>a.minX<=b.minX&&a.maxX>=b.maxX&&a.minY<=b.minY&&a.maxY>=b.maxY;
function upperBound(items,y){
 let lo=0,hi=items.length;
 while(lo<hi){const m=(lo+hi)>>>1;if(items[m].object.transform.y<=y)lo=m+1;else hi=m;}
 return lo;
}
export function createSculptDecorWindowCacheV1({maxBytes=48*1024*1024,maxEntryBytes=24*1024*1024,maxEntries=48,paintBudget=40,createCanvas=()=>document.createElement('canvas'),paint=paintSculptStaticObjectV1}={}){
 let plan=null,signature=[],slots=new WeakMap(),bytes=0,budget=0,allocationBudget=0,stats={};
 const entries=new Map();
 let totalPaints=0,totalBuilds=0,totalHits=0,totalEvictions=0;
 const remove=key=>{const old=entries.get(key);if(!old)return;bytes-=old.cost;entries.delete(key);stats.evictions++;totalEvictions++;};
 const clear=()=>{entries.clear();slots=new WeakMap();bytes=0;};
 const reserve=(cost,viewport)=>{
  let remain=bytes,count=entries.size;const victims=[];
  if(remain+cost<=maxBytes&&count<maxEntries)return victims;
  for(const [key,e] of entries){
   // A later painter pass can still need this visible window.
   if(!outside(e.group.bounds,viewport))continue;
   victims.push(key);remain-=e.cost;count--;
   if(remain+cost<=maxBytes&&count<maxEntries)return victims;
  }
  return null;
 };
 function boundsFor(group,start,end){
  let bounds=null;for(let i=start;i<end;i++)bounds=union(bounds,group.items[i].bounds);return bounds;
 }
 return Object.freeze({
  beginFrame(){budget=paintBudget;allocationBudget=1;stats={hits:0,builds:0,misses:0,objectsComposited:0,culled:0,fallback:0,evictions:0,saturated:0,objectsPainted:0,pending:0};},
  plan(objects,keys,describe){
   const next=[objects,...keys];
   if(!plan||next.length!==signature.length||next.some((x,i)=>x!==signature[i])){
    clear();signature=next;
    // Special/unknown objects are hard barriers; contiguous static runs may
    // span the whole map, but only a bounded camera window is rasterized.
    plan=planSculptDecorPortionsV1(objects,describe,{maxObjects:Infinity,maxSpan:Infinity});
   }
   return plan;
  },
  draw(ctx,groups,{minY=-Infinity,maxY=Infinity,skipIds=[],viewport,scale,padding=0,native,resolveImage}){
   const view=viewport&&expand(viewport,padding+2/scale);
   const validView=view&&Number.isFinite(scale)&&scale>0&&view.maxX>view.minX&&view.maxY>view.minY;
   for(const group of groups){
    if(group.maxY<=minY||group.minY>maxY)continue;
    const items=group.items,start=upperBound(items,minY),end=upperBound(items,maxY);
    if(end<=start)continue;
    const fallback=()=>{for(let i=start;i<end;i++){const o=items[i].object;if(!skipIds.includes(o.id)){native(o);stats.fallback++;}}};
    if(!validView||!group.bounds||end-start<4||items.slice(start,end).some(i=>skipIds.includes(i.object.id))){fallback();continue;}
    if(outside(group.bounds,view)){stats.culled+=end-start;continue;}
    const pass=minY===-Infinity?'back':maxY===Infinity?'front':'middle';
    let keys=slots.get(group);if(!keys){keys={back:{},front:{},middle:{}};slots.set(group,keys);}
    const key=keys[pass];let e=entries.get(key);
    if(e&&(e.start!==start||e.end!==end||e.scale!==scale)){remove(key);e=null;}
    const bounds=e?.bounds??boundsFor(group,start,end);
    if(outside(bounds,view)){stats.culled+=end-start;continue;}
    const needed=intersection(expand(bounds,2/scale),view);
    if(e&&!contains(e.window,needed)){remove(key);e=null;}
    if(e?.ready){entries.delete(key);entries.set(key,e);stats.hits++;totalHits++;
     ctx.drawImage(e.canvas,e.window.minX,e.window.minY,e.canvas.width/scale,e.canvas.height/scale);
     stats.objectsComposited+=e.items.length;continue;}
    stats.misses++;
    if(!e&&allocationBudget>0&&budget>0){
     // Guard bands permit scrolling without any rebuild. Shrink only the
     // window if needed, never pixel scale or source artwork resolution.
     const vw=viewport.maxX-viewport.minX,vh=viewport.maxY-viewport.minY;
     let spec=null;
     for(const margin of [.65,.35,0]){
      const desired=intersection(expand(bounds,2/scale),expand(view,vw*margin,vh*margin*.6));
      const left=Math.floor(desired.minX*scale)-2,top=Math.floor(desired.minY*scale)-2;
      const width=Math.ceil(desired.maxX*scale)+2-left,height=Math.ceil(desired.maxY*scale)+2-top;
      const cost=width*height*4;
      if(Number.isSafeInteger(cost)&&cost>0&&cost<=maxEntryBytes&&cost<=maxBytes){spec={left,top,width,height,cost};break;}
     }
     const victims=spec&&reserve(spec.cost,view);
     if(!victims)stats.saturated++;
     else{
      const {left,top,width,height,cost}=spec;
      const window={minX:left/scale,minY:top/scale,maxX:(left+width)/scale,maxY:(top+height)/scale};
      const visible=items.slice(start,end).filter(i=>!outside(i.bounds,window));
      if(visible.length>=4){
       const arts=visible.map(resolveImage);
       if(arts.every(Boolean)){
        allocationBudget--;
        try{
         // Free space before allocating so resident + pending rasters obey
         // the same 48 MiB cap even while building a replacement.
         for(const victim of victims)remove(victim);
         const canvas=createCanvas();canvas.width=width;canvas.height=height;
         const context=canvas.getContext('2d',{alpha:true});if(!context)throw Error('canvas unavailable');
         context.setTransform(scale,0,0,scale,-left,-top);
         e={canvas,context,window,bounds,group,start,end,scale,cost,items:visible,arts,cursor:0,ready:false};
         entries.set(key,e);bytes+=cost;
        }catch{e=null;}
       }
      }
     }
    }
    if(e&&!e.ready){
     try{
      while(budget>0&&e.cursor<e.items.length){
       const i=e.cursor++,item=e.items[i],c=e.context;budget--;
       c.save();try{c.translate(item.point.x,item.point.y);paint(c,{...item.args,image:e.arts[i]});}finally{c.restore();}
       stats.objectsPainted++;totalPaints++;
      }
      if(e.cursor===e.items.length){e.ready=true;e.arts=null;e.context=null;stats.builds++;totalBuilds++;}
     }catch{remove(key);e=null;}
    }
    if(e?.ready){ctx.drawImage(e.canvas,e.window.minX,e.window.minY,e.canvas.width/scale,e.canvas.height/scale);stats.objectsComposited+=e.items.length;}
    else{if(e)stats.pending++;fallback();}
   }
  },
  stats(){return {...stats,entries:entries.size,bytes,totalPaints,totalBuilds,totalHits,totalEvictions};},
  clear(){clear();plan=null;signature=[];}
 });
}
