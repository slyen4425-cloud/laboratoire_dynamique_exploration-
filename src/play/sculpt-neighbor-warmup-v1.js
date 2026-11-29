// Read-only speculative preparation of up to two adjacent WorldAreas.
// One idle task and one asset request in flight; no second map or image owner.
// The real portal remains the only authority for transitions and arrival.
export function createSculptNeighborWarmupV1({schedule,isCurrent,prepare,load,maxAreas=2,maxAssets=24}){
 let context=null,targets=[],tasks=[],pending=false,scenes=new Map(),attempted=new Set();
 let stats={prepared:0,loaded:0,failed:0};
 const same=(a,b)=>a&&b&&a.world===b.world&&a.sourceId===b.sourceId&&
  a.catalog===b.catalog&&a.materialRegistry===b.materialRegistry;
 function reset(next){
  if(context?.world!==next.world){attempted=new Set();stats={prepared:0,loaded:0,failed:0};}
  context=next;scenes=new Map();tasks=[];
  const ids=new Set();
  for(const portal of next.world.portals??[]){
   if(portal.enabled!==true||portal.sourceAreaId!==next.sourceId||portal.targetAreaId===next.sourceId)continue;
   ids.add(portal.targetAreaId);
   if(ids.size>=maxAreas)break;
  }
  targets=[...ids].map(id=>next.world.areas.find(area=>area.id===id)).filter(Boolean);
 }
 function pump(next){
  if(!next?.world||!next.sourceId||!isCurrent(next))return;
  if(!same(context,next))reset(next);
  if(pending||(!targets.length&&!tasks.length))return;
  const captured=context;pending=true;
  try{schedule(async deadline=>{
   try{
    if(context!==captured||!isCurrent(captured)||deadline?.timeRemaining?.()<4)return;
    if(targets.length){
     const area=targets.shift();
     try{
      const result=prepare(area,captured);
      if(Object.isFrozen(captured.world)&&Object.isFrozen(area)&&Object.isFrozen(result.scene))
       scenes.set(area,result.scene);
      stats.prepared++;
      for(const task of result.assets??[])if(!attempted.has(task.key)&&!tasks.some(t=>t.key===task.key)&&tasks.length<maxAssets)
       tasks.push(task);
     }catch{stats.failed++;}
     return;
    }
    if(attempted.size>=maxAssets){tasks=[];return;}
    const task=tasks.shift();if(!task||attempted.has(task.key))return;
    attempted.add(task.key);
    try{await load(task,captured);if(context===captured)stats.loaded++;}
    catch{if(context===captured)stats.failed++;}
   }finally{pending=false;}
  });}catch{pending=false;}
 }
 return Object.freeze({pump,
  get(area,next){return same(context,next)&&area?scenes.get(area)??null:null;},
  stats(){return {...stats,scenes:scenes.size,attempted:attempted.size,pending};}
 });
}
