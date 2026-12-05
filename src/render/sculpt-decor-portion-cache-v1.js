import {worldObjectDrawDepthV1} from './world-object-depth-v1.js';
// Experimental display-only portions: contiguous runs of the native depth order.
// Never group across an intervening dynamic/special object or a hero depth cut.
import {paintSculptStaticObjectV1} from './sculpt-static-sprite-cache-v1.js';
const union=(a,b)=>a?{minX:Math.min(a.minX,b.minX),minY:Math.min(a.minY,b.minY),maxX:Math.max(a.maxX,b.maxX),maxY:Math.max(a.maxY,b.maxY)}:{...b};
export function planSculptDecorPortionsV1(objects,describe,{maxObjects=12,maxSpan=384}={}){
 const plan=[];let run=[],bounds=null;
 const flush=()=>{if(run.length){plan.push({items:run,bounds,minY:worldObjectDrawDepthV1(run[0].object),maxY:worldObjectDrawDepthV1(run.at(-1).object)});run=[];bounds=null;}};
 for(const object of objects){
  const d=describe(object);
  if(!d){flush();plan.push({items:[{object}],bounds:null,minY:worldObjectDrawDepthV1(object),maxY:worldObjectDrawDepthV1(object)});continue;}
  const next=union(bounds,d.bounds);
  if(run.length&&(run.length>=maxObjects||next.maxX-next.minX>maxSpan||next.maxY-next.minY>maxSpan))flush();
  bounds=union(bounds,d.bounds);run.push({...d,object});
 }
 flush();return plan;
}
export function createSculptDecorPortionCacheV1({maxBytes=48*1024*1024,maxEntryBytes=8*1024*1024,maxEntries=96,protectVisible=true,createCanvas=()=>document.createElement('canvas'),paint=paintSculptStaticObjectV1}={}){
 let plan=null,signature=[],bytes=0,budget=0,stats={};const entries=new Map();
 const standby=new Map();let activeGroups=new Set(),neighborBuilds=0,neighborAdoptions=0,neighborAdoptedEntries=0,returnAdoptions=0,returnAdoptedEntries=0,retainedDepartures=0,retainedEntries=0,retentionTarget=null;
 const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const dropGroup=g=>{const entry=entries.get(g);if(entry){bytes-=entry.bytes;entries.delete(g);}};
 const dropStandby=key=>{const record=standby.get(key);if(record){for(const g of record.groups)dropGroup(g);standby.delete(key);}};
 const standbyBytes=()=>{let n=0;for(const [g,e] of entries)if(!activeGroups.has(g))n+=e.bytes;return n;};
 const clear=()=>{entries.clear();bytes=0;};
 const evict=key=>{bytes-=entries.get(key).bytes;entries.delete(key);totalEvictions++;};
 let lastWarmup=null,planBuilds=0,totalBuilds=0,totalEvictions=0,totalHits=0,invalidations=0,invalidatedBytes=0,totalProtectedFallbacks=0;
 const intersects=(g,v,p=0)=>g.bounds&&(!v||!(g.bounds.maxX+p<v.minX||g.bounds.minX-p>v.maxX||g.bounds.maxY+p<v.minY||g.bounds.minY-p>v.maxY));
 const changedKeys={};
 const keyNames=['objects','terrain','catalog','lighting','shadowProfiles','pitch','shear','scale'];
 function build(group,scale,resolveImage,allowEviction,viewport,padding=0,allowStandbyEviction=false){
  if(!group.bounds||group.items.length<2)return null;
  const b=group.bounds;
  const left=Math.floor(b.minX*scale)-2,top=Math.floor(b.minY*scale)-2;
  const w=Math.ceil(b.maxX*scale)+2-left,h=Math.ceil(b.maxY*scale)+2-top,cost=w*h*4;
  if(!Number.isSafeInteger(cost)||cost<=0||cost>maxEntryBytes||cost>maxBytes||maxEntries<=0)return null;
  // Reserve only offscreen victims before allocating. Both hero depth
  // passes share the full viewport, so neither may evict the other's art.
  const victims=[];let remainingBytes=bytes,remainingCount=entries.size;
  if(remainingBytes+cost>maxBytes||remainingCount>=maxEntries){
   if(!allowEviction&&!allowStandbyEviction)return null;
   // Active preparation/draw gets first claim on capacity. Standby never
   // forces visible active surfaces out, and is reclaimed before active LRU.
   const candidates=[...entries].sort(([a],[b])=>Number(activeGroups.has(a))-Number(activeGroups.has(b)));
   for(const [key,entry] of candidates){
    if(activeGroups.has(key)&&(!allowEviction||(protectVisible&&intersects(key,viewport,padding))))continue;
    victims.push(key);remainingBytes-=entry.bytes;remainingCount--;
    if(remainingBytes+cost<=maxBytes&&remainingCount<maxEntries)break;
   }
   if(remainingBytes+cost>maxBytes||remainingCount>=maxEntries){totalProtectedFallbacks++;return null;}
  }
  const arts=group.items.map(i=>resolveImage(i));
  if(!arts.every(Boolean))return null;
  try{
   const canvas=createCanvas();canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d',{alpha:true});if(!c)throw Error('canvas unavailable');
   c.setTransform(scale,0,0,scale,-left,-top);
   for(let i=0;i<group.items.length;i++){const item=group.items[i];c.save();c.translate(item.point.x,item.point.y);paint(c,{...item.args,image:arts[i]});c.restore();}
   for(const key of victims)evict(key);
   const entry={canvas,x:left/scale,y:top/scale,width:w/scale,height:h/scale,bytes:cost};
   entries.set(group,entry);bytes+=cost;totalBuilds++;return entry;
  }catch{return null;}
 }
 return Object.freeze({
  // Same derived raster entries as draw(), under the same memory budget.
  // Prioritize the arrival viewport, then prepare the rest of the map.
  // Do not evict already prepared surfaces during the loading cover.
  async prewarm(groups,{scale,viewport,resolveImage,yieldFrame=async()=>{},isCurrent=()=>true,batchSize=3}){
   const visible=g=>intersects(g,viewport);
   const eligible=groups.filter(g=>g.bounds&&g.items.length>=2);
   const ordered=[...eligible.filter(visible),...eligible.filter(g=>!visible(g))];
   let built=0,reused=0,skipped=0,visited=0,sinceYield=0;
   for(const group of ordered){
    if(plan!==groups||!isCurrent())break;
    if(entries.has(group))reused++;
    else if(build(group,scale,resolveImage,false,viewport,0,true)){built++;sinceYield++;}
    else skipped++;
    visited++;
    // A rejected allocation is cheap: do not wait a full frame for every
    // three groups which cannot fit. Yield after actual raster construction.
    if(sinceYield>=Math.max(1,batchSize)){sinceYield=0;await yieldFrame();}
   }
   lastWarmup={built,reused,skipped,eligible:eligible.length,visited,complete:visited===eligible.length&&skipped===0,bytes};
   return {...lastWarmup};
  },
  beginFrame(){budget=1;stats={hits:0,builds:0,misses:0,objectsComposited:0,culled:0,fallback:0};},
  plan(objects,keys,describe){
   const next=[objects,...keys];
   if(!plan||!equal(next,signature)){
    const previousPlan=plan,previousSignature=signature,previousGroups=activeGroups;
    const previousBytes=bytes-standbyBytes();
    if(plan){invalidations++;for(let i=0;i<Math.max(next.length,signature.length);i++)if(next[i]!==signature[i]){const k=keyNames[i]??String(i);changedKeys[k]=(changedKeys[k]??0)+1;}}
    const ready=standby.get(keys[0]);
    const match=ready&&equal(ready.signature,next)?ready:null;
    // Retain only on an explicitly authorized native exterior return link,
    // and only if catalog, lighting, projection and raster scale still match.
    const retain=previousPlan&&retentionTarget===keys[0]&&previousSignature[1]!==keys[0]&&equal(previousSignature.slice(2),next.slice(2));
    retentionTarget=null;
    if(ready&&!match)dropStandby(keys[0]);
    if(match){
     standby.delete(keys[0]);plan=match.groups;
     const adopted=plan.filter(g=>entries.has(g)).length;
     neighborAdoptions++;neighborAdoptedEntries+=adopted;
     if(match.departed){returnAdoptions++;returnAdoptedEntries+=adopted;}
    }else {plan=planSculptDecorPortionsV1(objects,describe);planBuilds++;}
    signature=next;activeGroups=new Set(plan);
    let retained=0;
    if(retain){
     const key=previousSignature[1];
     dropStandby(key);
     if(standby.size>=2)dropStandby(standby.keys().next().value);
     // Most-recently used surfaces are the likely return viewport. Retain
     // at most the unused portion of the shared 25% standby allowance.
     let available=maxBytes/4;
     for(const [g,e] of entries)if(!activeGroups.has(g)&&!previousGroups.has(g))available-=e.bytes;
     const keep=new Set();
     for(const [g,e] of [...entries].reverse())if(previousGroups.has(g)&&e.bytes<=available){keep.add(g);available-=e.bytes;retained+=e.bytes;}
     for(const g of previousGroups)if(!keep.has(g))dropGroup(g);
     if(keep.size){
      standby.set(key,{signature:previousSignature,groups:previousPlan,queue:[],cursor:0,departed:true});
      retainedDepartures++;retainedEntries+=keep.size;
     }
    }else for(const g of previousGroups)dropGroup(g);
    if(previousPlan)invalidatedBytes+=previousBytes-retained;
   }
   return plan;
  },
  retainActiveForReturn(targetTerrain){retentionTarget=targetTerrain??null;},
  // One raster at most per idle callback, using spare capacity only. Never
  // displace the active scene. All canvases count against the same hard cap.
  prepareNeighbor(objects,keys,describe,{scale,viewport,resolveImage}){
   const next=[objects,...keys],key=keys[0];
   if(equal(next,signature))return true;
   if(bytes>=maxBytes||standbyBytes()>=maxBytes/4||entries.size>=maxEntries)return true;
   let record=standby.get(key);
   if(record&&!equal(record.signature,next)){dropStandby(key);record=null;}
   if(!record){
    if(standby.size>=2)dropStandby(standby.keys().next().value);
    const groups=planSculptDecorPortionsV1(objects,describe);
    record={signature:next,groups,queue:groups.filter(g=>g.items.length>=2&&intersects(g,viewport)),cursor:0};
    standby.set(key,record);
   }
   while(record.cursor<record.queue.length){
    const g=record.queue[record.cursor++];if(entries.has(g))continue;
    const b=g.bounds,cost=(Math.ceil(b.maxX*scale)-Math.floor(b.minX*scale)+4)*(Math.ceil(b.maxY*scale)-Math.floor(b.minY*scale)+4)*4;
    if(standbyBytes()+cost>maxBytes/4)continue;
    if(build(g,scale,resolveImage,false)){neighborBuilds++;return record.cursor>=record.queue.length;}
   }
   return true;
  },
  pruneNeighbors(terrains){const keep=new Set(terrains);for(const key of standby.keys())if(!keep.has(key))dropStandby(key);},
  draw(ctx,groups,{minY=-Infinity,maxY=Infinity,skipIds=[],viewport,scale,padding=0,native,resolveImage}){
   let first=0,last=groups.length;
   while(first<last){const mid=(first+last)>>>1;if(groups[mid].maxY<=minY)first=mid+1;else last=mid;}
   for(let index=first;index<groups.length;index++){
    const group=groups[index];if(group.minY>maxY)break;
    const eligible=group.bounds&&group.items.length>=2&&group.minY>minY&&group.maxY<=maxY&&!group.items.some(i=>skipIds.includes(i.object.id));
    if(eligible){
     const b=group.bounds;
     if(viewport&&(b.maxX+padding<viewport.minX||b.minX-padding>viewport.maxX||b.maxY+padding<viewport.minY||b.minY-padding>viewport.maxY)){stats.culled+=group.items.length;continue;}
     let entry=entries.get(group);
     if(entry){entries.delete(group);entries.set(group,entry);stats.hits++;totalHits++;}
     else{
      stats.misses++;
      if(budget>0){
       entry=build(group,scale,resolveImage,true,viewport,padding);
       if(entry){budget--;stats.builds++;}
      }
     }
     if(entry){ctx.drawImage(entry.canvas,entry.x,entry.y,entry.width,entry.height);stats.objectsComposited+=group.items.length;continue;}
    }
    for(const {object} of group.items)if(worldObjectDrawDepthV1(object)>minY&&worldObjectDrawDepthV1(object)<=maxY&&!skipIds.includes(object.id)){stats.fallback++;native(object);}
   }
  },
  stats(){return {...stats,entries:entries.size,bytes,maxBytes,maxEntries,protectVisible,totalProtectedFallbacks,neighborBuilds,neighborAdoptions,neighborAdoptedEntries,returnAdoptions,returnAdoptedEntries,retainedDepartures,retainedEntries,standbyBytes:standbyBytes(),standbyScenes:standby.size,warmup:lastWarmup,planBuilds,totalBuilds,totalEvictions,totalHits,invalidations,invalidatedBytes,changedKeys:{...changedKeys}};},
  clear(){clear();standby.clear();activeGroups=new Set();retentionTarget=null;plan=null;signature=[];lastWarmup=null;}
 });
}

// Rendering preference only. Canonical world navigation defaults to the trial;
// the standalone laboratory remains opt-in and explicit URL overrides win.
export function sculptDecorPortionsActiveV1({navigation,worldMounted,playing,interior,editing,override}){
 return !!navigation&&!interior&&!editing&&(override==='on'||(override!=='off'&&(!!worldMounted||!!playing)));
}
