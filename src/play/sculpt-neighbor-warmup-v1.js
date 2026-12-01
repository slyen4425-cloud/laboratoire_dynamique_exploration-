// Read-only rolling preparation of directly adjacent WorldAreas.
// One idle task and one asset request in flight; the existing native
// renderer remains the only art owner. No mutation of authored/saved worlds.
// Only call at the validated native play mount, never on author drafts.
// WorldDocument consists of JSON data; freeze in place, no second graph.
export function freezeSculptPlayWorldV1(world){
 const seen=new WeakSet();
 function freeze(value){
  if(!value||typeof value!=='object'||seen.has(value))return;
  seen.add(value);
  for(const child of Object.values(value))freeze(child);
  Object.freeze(value);
 }
 freeze(world);return world;
}
export function createSculptNeighborWarmupV1({schedule,isCurrent,prepare,load,prepareVisual=null,canPrepareVisual=()=>true,pruneVisual=null,maxAreas=2,maxAssets=24}){
 let context=null,targets=[],tasks=[],visuals=[],pending=false,scenes=new Map(),attempted=new Set(),loadedKeys=new Set();
 let stats={prepared:0,loaded:0,failed:0,reused:0,transitions:0,sceneHits:0};
 const sameRevision=(a,b)=>a&&b&&a.world===b.world&&a.catalog===b.catalog&&a.materialRegistry===b.materialRegistry;
 const same=(a,b)=>sameRevision(a,b)&&a.sourceId===b.sourceId;
 function enqueue(assets){
  for(const task of assets??[])if(!loadedKeys.has(task.key)&&!attempted.has(task.key)&&!tasks.some(t=>t.key===task.key)&&tasks.length<maxAssets)
   tasks.push(task);
 }
 function reset(next){
  const retain=sameRevision(context,next);
  if(!retain){scenes=new Map();loadedKeys=new Set();stats={prepared:0,loaded:0,failed:0,reused:0,transitions:0,sceneHits:0};}
  else stats.transitions++;
  // Work budget is per neighborhood, not per entire adventure. Old tasks
  // cannot starve the next neighborhood after a Portal crossing.
  context=next;attempted=new Set();tasks=[];visuals=[];
  const ids=new Set();
  for(const portal of next.world.portals??[]){
   if(portal.enabled!==true||portal.sourceAreaId!==next.sourceId||portal.targetAreaId===next.sourceId)continue;
   if(!next.world.areas.some(a=>a.id===portal.targetAreaId))continue;
   ids.add(portal.targetAreaId);
   if(ids.size>=maxAreas)break;
  }
  // Keep only the active area's prepared scene plus directly linked neighbors.
  // Derived scene retention is bounded to maxAreas+1, not the entire world.
  const areas=[...ids].map(id=>next.world.areas.find(area=>area.id===id));
  const activeArea=next.world.areas.find(a=>a.id===next.sourceId);
  // The mounted native scene is the same immutable projection that the
  // Portal must receive on return. Never synthesize a second identity.
  if(activeArea&&next.activeScene&&Object.isFrozen(next.world)&&Object.isFrozen(activeArea)&&Object.isFrozen(next.activeScene)){
   const prior=scenes.get(activeArea);
   if(prior?.scene!==next.activeScene)scenes.set(activeArea,{scene:next.activeScene,assets:[]});
  }
  const keep=new Set([activeArea,...areas]);
  for(const area of scenes.keys())if(!keep.has(area))scenes.delete(area);
  targets=[];
  for(const area of areas){
   const prior=scenes.get(area);
   if(prior){stats.reused++;enqueue(prior.assets);if(prepareVisual)visuals.push(area);}
   else targets.push(area);
  }
  pruneVisual?.([...keep].map(area=>scenes.get(area)?.scene).filter(Boolean));
 }
 function pump(next){
  if(!next?.world||!next.sourceId||!isCurrent(next))return;
  if(!same(context,next))reset(next);
  if(pending||(!targets.length&&!tasks.length&&(!visuals.length||!canPrepareVisual(next))))return;
  const captured=context;pending=true;
  try{schedule(async deadline=>{
   try{
    if(context!==captured||!isCurrent(captured)||deadline?.timeRemaining?.()<4)return;
    if(targets.length){
     const area=targets.shift();
     try{
      const result=prepare(area,captured);
      if(Object.isFrozen(captured.world)&&Object.isFrozen(area)&&Object.isFrozen(result.scene))
       scenes.set(area,{scene:result.scene,assets:result.assets??[]});
      stats.prepared++;enqueue(result.assets);
      if(prepareVisual&&scenes.has(area))visuals.push(area);
     }catch{stats.failed++;}
     return;
    }
    if(attempted.size>=maxAssets)tasks=[];
    if(!tasks.length&&visuals.length&&canPrepareVisual(captured)){
     const area=visuals[0],record=scenes.get(area);
     try{if(!record||prepareVisual(area,record.scene,captured))visuals.shift();}
     catch{visuals.shift();stats.failed++;}
     return;
    }
    const task=tasks.shift();if(!task||attempted.has(task.key)||loadedKeys.has(task.key))return;
    attempted.add(task.key);
    try{await load(task,captured);if(sameRevision(context,captured)){loadedKeys.add(task.key);stats.loaded++;}}
    catch{if(context===captured)stats.failed++;}
   }finally{pending=false;}
  });}catch{pending=false;}
 }
 return Object.freeze({pump,
  rememberActive(next){
   if(next?.world&&next.sourceId&&!same(context,next))reset(next);
  },
  get(area,next){
   if(!same(context,next)||!area)return null;
   const hit=scenes.get(area);
   if(hit)stats.sceneHits++;
   return hit?.scene??null;
  },
  stats(){return {...stats,scenes:scenes.size,attempted:attempted.size,loadedKeys:loadedKeys.size,sourceId:context?.sourceId??null,sceneIds:[...scenes.keys()].map(a=>a.id),visualPending:visuals.length,pending};}
 });
}
