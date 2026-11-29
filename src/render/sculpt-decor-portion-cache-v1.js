// Experimental display-only portions: contiguous runs of the native depth order.
// Never group across an intervening dynamic/special object or a hero depth cut.
import {paintSculptStaticObjectV1} from './sculpt-static-sprite-cache-v1.js';
const union=(a,b)=>a?{minX:Math.min(a.minX,b.minX),minY:Math.min(a.minY,b.minY),maxX:Math.max(a.maxX,b.maxX),maxY:Math.max(a.maxY,b.maxY)}:{...b};
export function planSculptDecorPortionsV1(objects,describe,{maxObjects=12,maxSpan=384}={}){
 const plan=[];let run=[],bounds=null;
 const flush=()=>{if(run.length){plan.push({items:run,bounds,minY:run[0].object.transform.y,maxY:run.at(-1).object.transform.y});run=[];bounds=null;}};
 for(const object of objects){
  const d=describe(object);
  if(!d){flush();plan.push({items:[{object}],bounds:null,minY:object.transform.y,maxY:object.transform.y});continue;}
  const next=union(bounds,d.bounds);
  if(run.length&&(run.length>=maxObjects||next.maxX-next.minX>maxSpan||next.maxY-next.minY>maxSpan))flush();
  bounds=union(bounds,d.bounds);run.push({...d,object});
 }
 flush();return plan;
}
export function createSculptDecorPortionCacheV1({maxBytes=48*1024*1024,maxEntryBytes=8*1024*1024,maxEntries=96,createCanvas=()=>document.createElement('canvas'),paint=paintSculptStaticObjectV1}={}){
 let plan=null,signature=[],bytes=0,budget=0,stats={};const entries=new Map();
 const clear=()=>{entries.clear();bytes=0;};
 // All visible portions remain resident, including those in later depth passes.
 // A new miss cannot evict a visible hit merely because it is earlier in painter order.
 const outside=(b,v,p)=>!!v&&(b.maxX+p<v.minX||b.minX-p>v.maxX||b.maxY+p<v.minY||b.minY-p>v.maxY);
 const reserve=(cost,viewport,padding)=>{
  let remaining=bytes,count=entries.size;const victims=[];
  if(remaining+cost<=maxBytes&&count<maxEntries)return victims;
  for(const [group,entry] of entries){
   if(!outside(group.bounds,viewport,padding))continue;
   victims.push(group);remaining-=entry.bytes;count--;
   if(remaining+cost<=maxBytes&&count<maxEntries)return victims;
  }
  return null;
 };
 const evict=key=>{bytes-=entries.get(key).bytes;entries.delete(key);stats.evictions++;};
 return Object.freeze({
  beginFrame(){budget=1;stats={hits:0,builds:0,misses:0,objectsComposited:0,culled:0,fallback:0,evictions:0,saturated:0};},
  plan(objects,keys,describe){
   const next=[objects,...keys];
   if(!plan||next.length!==signature.length||next.some((x,i)=>x!==signature[i])){
    clear();signature=next;plan=planSculptDecorPortionsV1(objects,describe);
   }
   return plan;
  },
  draw(ctx,groups,{minY=-Infinity,maxY=Infinity,skipIds=[],viewport,scale,padding=0,native,resolveImage}){
   for(const group of groups){
    if(group.maxY<=minY||group.minY>maxY)continue;
    const eligible=group.bounds&&group.items.length>=2&&group.minY>minY&&group.maxY<=maxY&&!group.items.some(i=>skipIds.includes(i.object.id));
    if(eligible){
     const b=group.bounds;
     if(outside(b,viewport,padding)){stats.culled+=group.items.length;continue;}
     let entry=entries.get(group);
     if(entry){entries.delete(group);entries.set(group,entry);stats.hits++;}
     else{
      stats.misses++;
      const left=Math.floor(b.minX*scale)-2,top=Math.floor(b.minY*scale)-2;
      const w=Math.ceil(b.maxX*scale)+2-left,h=Math.ceil(b.maxY*scale)+2-top,cost=w*h*4;
      if(budget>0&&Number.isSafeInteger(cost)&&cost>0&&cost<=maxEntryBytes&&cost<=maxBytes&&maxEntries>0){
       const victims=reserve(cost,viewport,padding);
       if(!victims)stats.saturated++;
       const arts=victims?group.items.map(i=>resolveImage(i)):null;
       if(arts?.every(Boolean)){
        budget--;
        try{
         const canvas=createCanvas();canvas.width=w;canvas.height=h;
         const c=canvas.getContext('2d',{alpha:true});if(!c)throw Error('canvas unavailable');
         c.setTransform(scale,0,0,scale,-left,-top);
         for(let i=0;i<group.items.length;i++){const item=group.items[i];c.save();c.translate(item.point.x,item.point.y);paint(c,{...item.args,image:arts[i]});c.restore();}
         for(const key of victims)evict(key);
         entry={canvas,x:left/scale,y:top/scale,width:w/scale,height:h/scale,bytes:cost};entries.set(group,entry);bytes+=cost;stats.builds++;
        }catch{/* Native fallback: allocation or source failure. */}
       }
      }
     }
     if(entry){ctx.drawImage(entry.canvas,entry.x,entry.y,entry.width,entry.height);stats.objectsComposited+=group.items.length;continue;}
    }
    for(const {object} of group.items)if(object.transform.y>minY&&object.transform.y<=maxY&&!skipIds.includes(object.id)){stats.fallback++;native(object);}
   }
  },
  stats(){return {...stats,entries:entries.size,bytes};},
  clear(){clear();plan=null;signature=[];}
 });
}

// Rendering preference only. Canonical world navigation defaults to the trial;
// the standalone laboratory remains opt-in and explicit URL overrides win.
export function sculptDecorPortionsActiveV1({navigation,worldMounted,playing,interior,editing,override}){
 return !!navigation&&!interior&&!editing&&(override==='on'||(override!=='off'&&(!!worldMounted||!!playing)));
}
