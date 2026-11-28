// Diagnostic only: real Tester, same native scene and input path, four visual configurations.
// No runtime instrumentation, no source replacement, no threshold tied to CI hardware.
export async function checkSculptMotionPerf({send,run,sleep,url}){
 const results=[];
 for(const [water,border] of [[false,false],[false,true],[true,false],[true,true]]){
  await send('Emulation.setDeviceMetricsOverride',{width:873,height:393,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  // The preceding integration suite may leave a deliberate interrupted Combat
  // receipt. Only this disposable CI browser's session fixture is isolated.
  await run("sessionStorage.removeItem('gensrpg.capture.combat-handoff.v1');true");
  await send('Page.navigate',{url});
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
   const width=64,height=40,wet=${water},border=${border};
   const levels=Array(width*height).fill(2),waterLevels=levels.map((_,i)=>wet&&Math.floor(i/width)>=5&&Math.floor(i/width)<26&&i%width>=2&&i%width<62?4:-1);
   const terrain=createSculptTerrain({width,height,levels,waterLevels,waterFoamPct:60});
   const style={assetId:'road-border.bordure_pierre_taillee',width:16,scale:1,offset:0,spacing:2,opacity:1};
   const surface=appendSculptSurfaceStroke(createSculptSurface(),{materialId:'road.dirt',points:[{x:28,y:73.5},{x:1700,y:73.5}],width:42,...(border?{border:{enabled:true,left:style,right:style}}:{})});
   q('json').value=serializeSculptPreviewScene(terrain,[],surface,[],{exteriorEncounters:{randomEnabled:false}});
   q('import').click();
   if(__sculptLabProbe().width!==width||__sculptSurfaceProbe().routes!==1)throw Error('Motion audit scene import failed');
   q('show-water').checked=true;q('show-water').dispatchEvent(new Event('change',{bubbles:true}));
   const e=q('sculpt-encounter-area-enabled');if(e){e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));}
   if(__sculptEncounterEditorProbe().allowedInArea)throw Error('Motion audit random encounters still enabled');
   return true;
  })()`);
  let loaded=false;
  for(let i=0;i<150&&!loaded;i++){
   await sleep(100);
   loaded=await run(`(()=>{const ids=__sculptSurfaceProbe().texturesLoaded;return ids.includes('road.dirt')&&(!${border}||ids.includes('road-border.bordure_pierre_taillee'))})()`);
  }
  if(!loaded)throw Error('Motion audit: native road assets not loaded');
  if(water)await run(`(async()=>!!(await (await import('./src/render/animated-surface-sprites-v1.js')).loadAnimatedSurfaceAtlas('water.clear_blue')))()`);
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
  let sample;
  try{
   // Require real native movement before collecting a performance sample.
   const started=await run(`(async()=>{
    let p=__sculptNavProbe();const x=p.player.x;
    for(let i=0;i<90;i++){await new Promise(ok=>requestAnimationFrame(ok));p=__sculptNavProbe();if(p.actorMotion==='walk'&&p.player.x>x+8&&!p.blocked)break;}
    return {nav:p,advanced:p.player.x-x,encounter:__sculptEncounterProbe(),focus:document.activeElement?.id,focused:document.hasFocus(),status:document.querySelector('#navigation-status').textContent};
   })()`);
   if(started.advanced<8||started.nav.actorMotion!=='walk'||started.encounter.pending)throw Error('Motion audit walking prerequisite: '+JSON.stringify(started));
   await sleep(1700); // warm up raster and move past the initial camera clamp
   sample=await run(`(async()=>{
    const before=__sculptNavProbe(),builds=__sculptObjectsProbe().terrainRasterBuilds;
    const intervals=[];let last=null,start=null;
    await new Promise(resolve=>{function frame(t){if(start===null)start=t;if(last!==null)intervals.push(t-last);last=t;if(t-start>=2200)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
    const after=__sculptNavProbe(),ordered=intervals.slice().sort((a,b)=>a-b),percentile=p=>ordered[Math.min(ordered.length-1,Math.floor(p*(ordered.length-1)))];
    return {beforePlayer:before.player,afterPlayer:after.player,blocked:after.blocked,encounter:__sculptEncounterProbe(),frames:intervals.length,medianMs:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:ordered.at(-1),over25ms:intervals.filter(x=>x>25).length,over50ms:intervals.filter(x=>x>50).length,renderFps:after.renderFps,tickFps:after.fps,terrainRebuilds:__sculptObjectsProbe().terrainRasterBuilds-builds,distance:after.player.x-before.player.x,cameraMoved:Math.abs((after.player.x-before.player.x)*after.zoom-(after.actorScreen.x-before.actorScreen.x))>5,waterCells:__sculptLabProbe().waterCells,routeCells:__sculptLabProbe().paintedCells};
   })()`);
  }finally{await send('Input.dispatchKeyEvent',{type:'keyUp',...key});}
  if(!sample||sample.distance<30||!sample.cameraMoved||sample.frames<2||sample.routeCells<1||(water&&sample.waterCells<1))throw Error('Motion audit: invalid native walking sample '+JSON.stringify({water,border,sample}));
  const result={water,border,...sample};results.push(result);
  console.log('MOTION_PERF_CASE '+JSON.stringify(result));
 }
 console.log('MOTION_PERF_COMPARISON '+JSON.stringify(results));
 return results;
}
