// Derived ground raster only. Native terrain painter supplies the pixels.
// One speculative raster, bounded independently of the existing decor cache.
// Never mutate the scene, active raster, material registry or saved world.
export function createSculptNeighborGroundCacheV1({maxBytes=12*1024*1024,maxCells=1200}={}){
 let record=null,builds=0,hits=0,rejected=0,buildMs=0,lastMismatch=null;
 const keyNames=['terrain','surface','texture','settings','scale','fringe','registry','cliffAtlas','cliffHD','waterTexture','roadTexture','sphereGrass','sphereEarth'];
 const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 return Object.freeze({
  prepare(keys,{bytes,cells,build,now=()=>performance.now()}){
   if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>maxBytes||cells>maxCells){rejected++;return false;}
   if(record&&equal(record.keys,keys))return false;
   // Do not allocate while holding another speculative raster.
   record=null;
   const start=now();
   const snapshot=build();
   if(!snapshot)return false;
   record={keys:[...keys],snapshot,bytes};lastMismatch=null;builds++;buildMs+=now()-start;
   return true;
  },
  take(keys){
   if(!record)return null;
   if(!equal(record.keys,keys)){
    // Ignore normal draws of the departure area; diagnose only the actual
    // attempt to use the prepared destination. Never weaken the exact key.
    if(record.keys[0]===keys[0])lastMismatch=Array.from({length:Math.max(record.keys.length,keys.length)},(_,i)=>i).filter(i=>record.keys[i]!==keys[i]).map(i=>keyNames[i]??'paint:'+String(i-13));
    return null;
   }
   const snapshot=record.snapshot;record=null;lastMismatch=null;hits++;
   return snapshot;
  },
  prune(terrains){if(record&&!terrains.includes(record.keys[0]))record=null;},
  clear(){record=null;lastMismatch=null;},
  stats(){return {builds,hits,rejected,buildMs,bytes:record?.bytes??0,maxBytes,prepared:!!record,lastMismatch};}
 });
}
