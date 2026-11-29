// Diagnostic only: real Tester, same native scene and input path, four visual configurations.
// No runtime instrumentation, no source replacement, no threshold tied to CI hardware.
export async function checkSculptMotionPerf({send,run,sleep,url,cases=null,baseline=false,label='candidate',profileEnabled=true,collisionEnabled=true,chunkOn=false,windowOn=false}){
 const results=[];
 // R2 keeps the original controls and adds a matched high-DPR / CPU-throttled trio.
 for(const [water,border,objects=0,dpr=1,cpu=1,cacheOn=true] of (cases??[[false,false],[false,true],[true,false],[true,true],[false,true,0,2,2],[false,true,900,2,2,false],[false,true,900,2,2,true],[true,true,900,2,2,false],[true,true,900,2,2,true],[false,true,420,1,1,false],[false,true,420,1,1,true],[true,true,420,1,1,false],[true,true,420,1,1,true]])){
  try{
  await send('Emulation.setDeviceMetricsOverride',{width:873,height:393,deviceScaleFactor:dpr,mobile:true});
  await send('Emulation.setCPUThrottlingRate',{rate:1});
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  // The preceding integration suite may leave a deliberate interrupted Combat
  // receipt. Only this disposable CI browser's session fixture is isolated.
  await run("sessionStorage.removeItem('gensrpg.capture.combat-handoff.v1');true");
  const testUrl=new URL(url);testUrl.searchParams.set('auditStaticSpriteCache',cacheOn?'on':'off');testUrl.searchParams.set('auditDecorPortions',chunkOn?'on':'off');testUrl.searchParams.set('auditDecorWindow',windowOn?'on':'off');
  await send('Page.navigate',{url:testUrl.href});
  let ready=false;
  for(let i=0;i<120&&!ready;i++){
   await sleep(120);
   try{ready=await run("typeof __sculptLabProbe==='function' && !!document.querySelector('#navigation-toggle')");}catch{}
  }
  if(!ready)throw Error('Motion audit: native editor not ready');
  await run(`(async()=>{
   const q=id=>document.getElementById(id);
   const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
   const {createSculptSurface,appendSculptSurfaceStroke}=await import('./src/world/sculpt-surface-paint.js');
   const {serializeSculptPreviewScene}=await import('./src/world/sculpt-scene-preview.js');
   const width=64,height=40,wet=${water},border=${border},count=${objects};
   const placements=Array.from({length:count},(_,i)=>({id:'audit-tree-'+i,objectDefinitionId:'objectdef.tree.snow.spruce_dense_01',transform:{x:18+(i%48)*36,y:150+Math.floor(i/48)*36,scaleX:.7,scaleY:.7,rotationDeg:0}}));
   const levels=Array(width*height).fill(2),waterLevels=levels.map((_,i)=>wet&&Math.floor(i/width)>=5&&Math.floor(i/width)<26&&i%width>=2&&i%width<62?4:-1);
   const terrain=createSculptTerrain({width,height,levels,waterLevels,waterFoamPct:60});
   const style={assetId:'road-border.bordure_pierre_taillee',width:16,scale:1,offset:0,spacing:2,opacity:1};
   const surface=appendSculptSurfaceStroke(createSculptSurface(),{materialId:'road.dirt',points:[{x:28,y:73.5},{x:1700,y:73.5}],width:42,...(border?{border:{enabled:true,left:style,right:style}}:{})});
   q('json').value=serializeSculptPreviewScene(terrain,placements,surface,[],{exteriorEncounters:{randomEnabled:false}});
   q('import').click();
   if(__sculptLabProbe().width!==width||__sculptSurfaceProbe().routes!==1||__sculptObjectsProbe().count!==count)throw Error('Motion audit scene import failed');
   q('show-water').checked=true;q('show-water').dispatchEvent(new Event('change',{bubbles:true}));
   const e=q('sculpt-encounter-area-enabled');if(e){e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));}
   if(__sculptEncounterEditorProbe().allowedInArea)throw Error('Motion audit random encounters still enabled');
   return true;
  })()`);
  let loaded=false;
  for(let i=0;i<150&&!loaded;i++){
   await sleep(100);
   loaded=await run(`(()=>{const ids=__sculptSurfaceProbe().texturesLoaded;return ids.includes('road.dirt')&&(!${border}||ids.includes('road-border.bordure_pierre_taillee'))&&(!${objects}||__sculptObjectsProbe().objects.every(o=>o.visualAssetReady))})()`);
  }
  if(!loaded)throw Error('Motion audit: native road assets not loaded');
  if(water)await run(`(async()=>!!(await (await import('./src/render/animated-surface-sprites-v1.js')).loadAnimatedSurfaceAtlas('water.clear_blue')))()`);
  // Native renderer versus cached composition, using the actual authored
  // tree and native shadow painter. Report differences rather than declare
  // equivalence solely from an FPS measurement.
  if(objects&&cacheOn&&!water&&dpr===2){
   const parity=await run(`(async()=>{
    const {paintSculptStaticObjectV1,createSculptStaticSpriteCacheV1}=await import('./src/render/sculpt-static-sprite-cache-v1.js');
    const {sculptStaticVisualBoundsV1}=await import('./src/render/sculpt-static-visual-bounds-v1.js');
    const image=new Image();image.src='./assets/exploration/objects/trees/tree_snow_spruce_dense_01.webp';await image.decode();
    const cache=createSculptStaticSpriteCacheV1(),results=[];
    for(const lighting of [null,{directionDeg:45,flattenPct:40,shadowOpacityPct:35,ambientOcclusionPct:25,shadowColor:'#1a1b3a'}]){
     for(const [angle,flipX] of [[0,false],[.2,true]]){
      const args={image,kind:'tree',width:143.5,height:171.5,angle,flipX,pitch:Math.sin(55*Math.PI/180),footOffset:0,shadow:null,lighting};
      const bounds=sculptStaticVisualBoundsV1(args);cache.beginFrame();
      const sprite=cache.get(args,bounds,2);if(!sprite)throw Error('Parity sample cache unavailable');
      for(const shift of [0,.25,.5]){
       const make=()=>{const canvas=document.createElement('canvas');canvas.width=800;canvas.height=800;const c=canvas.getContext('2d',{willReadFrequently:true});c.fillStyle='#60764b';c.fillRect(0,0,800,800);c.setTransform(2,0,0,2,400+shift,500+shift);return c;};
       const native=make(),cached=make();paintSculptStaticObjectV1(native,args);
       cached.drawImage(sprite.canvas,sprite.x,sprite.y,sprite.width,sprite.height);
       const a=native.getImageData(0,0,800,800).data,b=cached.getImageData(0,0,800,800).data;
       let sum=0,peak=0,changed=0,strong=0;
       for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));sum+=d;peak=Math.max(peak,d);if(d>0)changed++;if(d>12)strong++;}
       results.push({lighting:!!lighting,angle,flipX,shift,meanMaxChannelDelta:sum/(800*800),peak,changed,strong});
      }
     }
    }
    return results;
   })()`);
   console.log('STATIC_SPRITE_PIXEL_PARITY '+JSON.stringify(parity));
  }
  // Real authored trees, shadows, overlapping pixels and a hero depth cut.
  // Compare native versus portions on the same opaque background at exact
  // physical scale, including fractional camera translations. Diagnostic
  // only: report differences; no claim of pixel equivalence until reviewed.
  if(chunkOn&&objects===420&&!water){
   const parity=await run(`(async()=>{
    const {createSculptDecorPortionCacheV1}=await import('./src/render/sculpt-decor-portion-cache-v1.js');
    const {paintSculptStaticObjectV1}=await import('./src/render/sculpt-static-sprite-cache-v1.js');
    const {sculptStaticVisualBoundsV1}=await import('./src/render/sculpt-static-visual-bounds-v1.js');
    const art=new Image();art.src='./assets/exploration/objects/trees/tree_snow_spruce_dense_01.webp';await art.decode();
    const objects=Array.from({length:8},(_,i)=>({id:'tree-'+i,transform:{x:100+(i%4)*38,y:160+Math.floor(i/4)*30}}));
    const scale=2,results=[];
    for(const lighting of [null,{directionDeg:45,flattenPct:40,shadowOpacityPct:35,ambientOcclusionPct:25,shadowColor:'#1a1b3a'}]){
     const describe=object=>{
      const point=object.transform,args={kind:'tree',image:art,width:143.5,height:171.5,angle:object.id==='tree-2'?.2:0,flipX:object.id==='tree-3',pitch:.82,footOffset:0,lighting,shadow:null};
      const b=sculptStaticVisualBoundsV1(args);return {point,args,bounds:{minX:point.x+b.minX,maxX:point.x+b.maxX,minY:point.y+b.minY,maxY:point.y+b.maxY}};
     };
     for(const shift of [0,.25,.5])for(const heroY of [150,170,210]){
      const make=()=>{const canvas=document.createElement('canvas');canvas.width=800;canvas.height=600;const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#60764b';ctx.fillRect(0,0,800,600);ctx.setTransform(scale,0,0,scale,80+shift,160+shift);return ctx;};
      const native=make();let cached=make();const cache=${windowOn}? (await import('./src/render/sculpt-decor-window-cache-v1.js')).createSculptDecorWindowCacheV1():createSculptDecorPortionCacheV1();
      const draw=(ctx,o)=>{const d=describe(o);ctx.save();ctx.translate(d.point.x,d.point.y);paintSculptStaticObjectV1(ctx,d.args);ctx.restore();};
      const hero=ctx=>{ctx.fillStyle='#d93b6d';ctx.fillRect(145,heroY-40,20,40);};
      for(const o of objects)if(o.transform.y<=heroY)draw(native,o);hero(native);for(const o of objects)if(o.transform.y>heroY)draw(native,o);
      const groups=cache.plan(objects,[lighting,scale],describe);
      const options={scale,viewport:{minX:-(80+shift)/scale,maxX:(800-80-shift)/scale,minY:-(160+shift)/scale,maxY:(600-160-shift)/scale},native:o=>draw(cached,o),resolveImage:()=>art};
      for(let frame=0;frame<(${windowOn}?4:1);frame++){cached=make();cache.beginFrame();cache.draw(cached,groups,{...options,maxY:heroY});hero(cached);cache.draw(cached,groups,{...options,minY:heroY});}
      const a=native.getImageData(0,0,800,600).data,b=cached.getImageData(0,0,800,600).data;
      let sum=0,peak=0,strong=0;
      for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));sum+=d;peak=Math.max(peak,d);if(d>12)strong++;}
      results.push({lighting:!!lighting,shift,heroY,meanMaxChannelDelta:sum/(800*600),peak,strong,stats:cache.stats()});
     }
    }
    return results;
   })()`);
   if(!parity.some(x=>x.stats.objectsComposited>=2))throw Error('Decor portion parity never exercised cache');
   console.log((windowOn?'DECOR_WINDOW_PIXEL_PARITY ':'DECOR_PORTION_PIXEL_PARITY ')+JSON.stringify(parity));
  }
  // Measure the existing collision owner with identical clear positions and an
  // immutable, native placement array; no replacement algorithm or mock.
  let collisionBenchmark=null;
  if(dpr===2&&!baseline&&collisionEnabled)collisionBenchmark=await run(`(async()=>{
   const {isBlocked,createWorldObjectCollisionCacheV1}=await import('./src/core/collision.js');
   const {normalizeWorldObjectPlacements}=await import('./src/world/world-object-placement-model.js');
   const {sculptPreviewCollisionCatalog}=await import('./src/core/sculpt-preview-object-collisions.js');
   const scene=JSON.parse(document.getElementById('json').value);
   const placements=normalizeWorldObjectPlacements(scene.objects,sculptPreviewCollisionCatalog);
   const entity={radius:5,locomotion:{modes:['ground']}};
   const world={width:1792,height:840,objects:placements,obstacles:[]};
   const context={objectCatalog:sculptPreviewCollisionCatalog};
   const measure=ctx=>{let blocked=0;const batches=[];
    for(let pass=0;pass<6;pass++){
     const begin=performance.now();for(let i=0;i<200;i++)blocked+=Number(isBlocked(world,entity,100+(i%100)*9,73.5,undefined,ctx));
     const elapsed=performance.now()-begin;if(pass)batches.push(elapsed/200);
    }
    if(blocked)throw Error('Collision benchmark corridor obstructed');return {msPerQuery:batches,medianMs:batches.slice().sort((a,b)=>a-b)[2]};};
   return {objects:placements.length,baseline:measure(context),cached:measure({...context,objectCollisionCache:createWorldObjectCollisionCacheV1()})};
  })()`);
  await send('Emulation.setCPUThrottlingRate',{rate:cpu});
  const activated=await run(`(()=>{
   const q=id=>document.getElementById(id);
   q('navigation-camera-zoom').value='200';q('navigation-speed').value='180';
   q('navigation-toggle').click();
   const canvas=q('sculpt-canvas');canvas.tabIndex=0;canvas.focus({preventScroll:true});
   return {nav:__sculptNavProbe(),encounter:__sculptEncounterProbe(),focus:document.activeElement?.id,status:q('navigation-status').textContent};
  })()`);
  if(!activated.nav.enabled||!activated.nav.player||activated.encounter.pending)throw Error('Motion audit Tester activation: '+JSON.stringify(activated));
  await sleep(500);
  await send('Page.bringToFront');
  await run("window.focus();document.querySelector('#sculpt-canvas').focus({preventScroll:true});true");
  const key={key:'d',code:'KeyD',windowsVirtualKeyCode:68,nativeVirtualKeyCode:68};
  await send('Input.dispatchKeyEvent',{type:'keyDown',...key});
  let sample,profile=null,profiling=false;
  try{
   // Require real native movement before collecting a performance sample.
   const started=await run(`(async()=>{
    let p=__sculptNavProbe();const x=p.player.x;
    for(let i=0;i<90;i++){await new Promise(ok=>requestAnimationFrame(ok));p=__sculptNavProbe();if(p.actorMotion==='walk'&&p.player.x>x+8&&!p.blocked)break;}
    return {nav:p,advanced:p.player.x-x,encounter:__sculptEncounterProbe(),focus:document.activeElement?.id,focused:document.hasFocus(),status:document.querySelector('#navigation-status').textContent};
   })()`);
   if(started.advanced<8||started.nav.actorMotion!=='walk'||started.encounter.pending)throw Error('Motion audit walking prerequisite: '+JSON.stringify(started));
   await sleep(1700); // warm up raster and move past the initial camera clamp
   if(dpr===2&&profileEnabled){await send('Profiler.enable');await send('Profiler.setSamplingInterval',{interval:1000});const p=await send('Profiler.start');profiling=!p.error;}
   sample=await run(`(async()=>{
    const before=__sculptNavProbe(),builds=__sculptObjectsProbe().terrainRasterBuilds;
    const intervals=[],longTasks=[];let observer=null,last=null,start=null;
    if(PerformanceObserver.supportedEntryTypes.includes('longtask')){observer=new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>e.duration)));observer.observe({entryTypes:['longtask']});}
    await new Promise(resolve=>{function frame(t){if(start===null)start=t;if(last!==null)intervals.push(t-last);last=t;if(t-start>=2200)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
    observer?.disconnect();
    const after=__sculptNavProbe(),objectProbe=__sculptObjectsProbe(),ordered=intervals.slice().sort((a,b)=>a-b),percentile=p=>ordered[Math.min(ordered.length-1,Math.floor(p*(ordered.length-1)))];
    return {beforePlayer:before.player,afterPlayer:after.player,blocked:after.blocked,encounter:__sculptEncounterProbe(),frames:intervals.length,medianMs:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:ordered.at(-1),over25ms:intervals.filter(x=>x>25).length,over50ms:intervals.filter(x=>x>50).length,longTasks,renderFps:after.renderFps,tickFps:after.fps,terrainRebuilds:objectProbe.terrainRasterBuilds-builds,paintCounts:objectProbe.paintCounts,staticSpriteCache:objectProbe.staticSpriteCache,decorPortions:objectProbe.decorPortions,distance:after.player.x-before.player.x,cameraMoved:Math.abs((after.player.x-before.player.x)*after.zoom-(after.actorScreen.x-before.actorScreen.x))>5,waterCells:__sculptLabProbe().waterCells,routeCells:__sculptLabProbe().paintedCells};
   })()`);
  }finally{
   if(profiling){const packet=await send('Profiler.stop');const p=packet.result?.profile;
    if(p){const byId=new Map(p.nodes.map(n=>[n.id,n])),times=new Map();for(let i=0;i<(p.samples?.length??0);i++){const node=byId.get(p.samples[i]);if(!node)continue;const f=node.callFrame,key=f.functionName+' '+f.url.split('/').at(-1).split('?')[0];times.set(key,(times.get(key)||0)+(p.timeDeltas?.[i]??1000));}profile=[...times].sort((a,b)=>b[1]-a[1]).slice(0,18).map(([name,us])=>({name,ms:Math.round(us/1000)}));}await send('Profiler.disable');}
   await send('Input.dispatchKeyEvent',{type:'keyUp',...key});
  }
  if(!sample||sample.distance<30||!sample.cameraMoved||sample.frames<2||sample.routeCells<1||(water&&sample.waterCells<1))throw Error('Motion audit: invalid native walking sample '+JSON.stringify({water,border,sample}));
  const result={label,water,border,objects,dpr,cpu,cacheOn,chunkOn,windowOn,collisionBenchmark,profile,...sample};
  if(objects&&cacheOn&&!sample.staticSpriteCache?.hits)throw Error('Static sprite cache never used '+JSON.stringify(result));results.push(result);
  console.log('MOTION_PERF_CASE '+JSON.stringify(result));
  }finally{await send('Emulation.setCPUThrottlingRate',{rate:1});}
 }
 console.log('MOTION_PERF_COMPARISON '+JSON.stringify(results));
 return results;
}
