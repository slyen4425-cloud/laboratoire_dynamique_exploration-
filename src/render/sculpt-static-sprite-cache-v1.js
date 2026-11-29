// Bounded display-only cache. No new asset, position, shadow or save owner.
// The same native shadow painter and source image are composited once at
// the CURRENT physical display scale, with their exact projected bounds.
import {drawWorldObjectContactShadowV1} from './world-object-renderer.js';
export function paintSculptStaticObjectV1(ctx,args){
 const {image,width,height,angle,flipX,footOffset}=args;
 ctx.save();
 ctx.rotate(angle);ctx.scale(flipX?-1:1,1);
 drawWorldObjectContactShadowV1(ctx,{...args,objectAngle:angle});
 ctx.drawImage(image,-width/2,-height+footOffset,width,height);
 ctx.restore();
}
export function createSculptStaticSpriteCacheV1({
 maxBytes=24*1024*1024,maxEntryBytes=3*1024*1024,maxEntries=96,
 createCanvas=()=>document.createElement('canvas'),paint=paintSculptStaticObjectV1
}={}){
 const entries=new Map(),imageIds=new WeakMap();let nextId=0,bytes=0,buildBudget=0;
 let stats={hits:0,misses:0,built:0,evicted:0,rejectedSize:0,rejectedInput:0,buildErrors:0,largestRequestedBytes:0};
 function evict(key){
  const item=entries.get(key);if(!item)return;
  entries.delete(key);bytes-=item.bytes;stats.evicted++;
 }
 function imageId(image){
  if(!imageIds.has(image))imageIds.set(image,++nextId);
  return imageIds.get(image);
 }
 return Object.freeze({
  beginFrame(){buildBudget=1;stats={hits:0,misses:0,built:0,evicted:0,rejectedSize:0,rejectedInput:0,buildErrors:0,largestRequestedBytes:0};},
  get(args,bounds,scale){
   if(!bounds||!args.image||args.asset?.animation||!Number.isFinite(scale)||scale<=0){stats.rejectedInput++;return null;}
   // Pixel size is never lowered to fit the cache; direct native rendering
   // remains the fallback for a large object or an unsupported scale.
   const left=Math.floor(bounds.minX*scale)-2,top=Math.floor(bounds.minY*scale)-2;
   const right=Math.ceil(bounds.maxX*scale)+2,bottom=Math.ceil(bounds.maxY*scale)+2;
   const w=right-left,h=bottom-top,cost=w*h*4;
   stats.largestRequestedBytes=Math.max(stats.largestRequestedBytes,Number.isFinite(cost)?cost:0);
   if(!Number.isSafeInteger(cost)||cost<=0||cost>maxEntryBytes||cost>maxBytes||maxEntries<=0){stats.rejectedSize++;return null;}
   const key=JSON.stringify([imageId(args.image),args.kind,args.width,args.height,args.angle,args.flipX,
    args.footOffset,args.pitch,args.shadow,args.lighting,scale,left,top,w,h]);
   const prior=entries.get(key);
   if(prior){entries.delete(key);entries.set(key,prior);stats.hits++;return prior;}
   stats.misses++;
   if(buildBudget<=0)return null;
   // At most one synchronous build per displayed frame; cold cache never
   // launches an unbounded batch of canvas allocations.
   buildBudget--;
   let canvas;
   try{
    canvas=createCanvas();canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:true});if(!ctx){stats.buildErrors++;return null;}
    ctx.setTransform(scale,0,0,scale,-left,-top);
    paint(ctx,args);
   }catch{stats.buildErrors++;return null;}
   while(entries.size&&(bytes+cost>maxBytes||entries.size>=maxEntries))evict(entries.keys().next().value);
   const item=Object.freeze({canvas,x:left/scale,y:top/scale,width:w/scale,height:h/scale,bytes:cost});
   entries.set(key,item);bytes+=cost;stats.built++;return item;
  },
  stats(){return {...stats,bytes,entries:entries.size};},
  clear(){entries.clear();bytes=0;}
 });
}
