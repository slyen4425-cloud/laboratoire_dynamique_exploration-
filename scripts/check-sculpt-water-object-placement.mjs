// Real pointer placement and reselection of a native waterfall on water.
export async function checkSculptWaterObjectPlacement({send,run,sleep,url}){
 for(const touch of [false,true]){
  await send('Emulation.setDeviceMetricsOverride',{width:touch?873:1366,height:touch?393:768,deviceScaleFactor:1,mobile:touch});
  await send('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:1});
  await send('Page.navigate',{url});
  let ready=false;
  for(let i=0;i<100&&!ready;i++){await sleep(100);try{ready=await run("typeof __sculptLabProbe==='function'&&typeof __sculptObjectsProbe==='function'");}catch{}}
  if(!ready)throw Error('Water object editor unavailable');
  const target=await run(`(async()=>{
   const q=id=>document.getElementById(id);
   q('flat').click();q('export').click();
   const grid=JSON.parse(q('json').value);
   grid.levels.fill(2);grid.waterLevels.fill(5);grid.spheres=[];grid.ramps=[];
   q('json').value=JSON.stringify(grid);q('import').click();
   q('camera-view').value='classic';q('camera-view').dispatchEvent(new Event('change',{bubbles:true}));
   q('fit').click();q('mode-objects').click();
   q('object-category').value='decor';q('object-category').dispatchEvent(new Event('change',{bubbles:true}));
   q('object-definition').value='objectdef.waterfall.front_wide.01';q('object-definition').dispatchEvent(new Event('change',{bubbles:true}));
   q('object-action').value='place';q('object-action').dispatchEvent(new Event('change',{bubbles:true}));
   const canvas=q('sculpt-canvas');canvas.scrollIntoView({block:'center'});
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   const camera=await import('./src/render/sculpt-camera-projection.js');
   const p=__sculptLabProbe(),b=canvas.getBoundingClientRect();
   for(let row=4;row<grid.height-4;row++)for(let col=4;col<grid.width-4;col++){
    const v=camera.sculptCameraProject(camera.sculptCameraView('classic'),(col+.5)*28,(row+.5)*21-5*18);
    const x=b.left+p.cameraPan.x+v.x*p.zoom,y=b.top+p.cameraPan.y+v.y*p.zoom;
    if(document.elementFromPoint(x,y)===canvas&&document.elementFromPoint(x+24,y)===canvas)return {x,y,col,row};
   }
   throw Error('No visible pond target');
  })()`);
  async function tap(x,y){
   if(touch){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}
  }
  await tap(target.x,target.y);
  const result=await run(`(()=>{document.querySelector('#scene-export').click();const s=JSON.parse(document.querySelector('#json').value);return {objects:s.objects,water:s.terrain.waterLevels};})()`);
  const o=result.objects.find(x=>x.objectDefinitionId==='objectdef.waterfall.front_wide.01');
  if(!o||Math.abs(o.transform.x-(target.col+.5)*28)>.01||Math.abs(o.transform.y-(target.row+.5)*21)>.01||!result.water.every(x=>x===5))
   throw Error('Waterfall pointer landed outside visible water surface: '+JSON.stringify({touch,target,o}));
  await run("document.querySelector('#object-action').value='select';document.querySelector('#object-action').dispatchEvent(new Event('change',{bubbles:true}));true");
  await tap(target.x,target.y);
  const selected=await run('window.__sculptObjectsProbe().selectedId');
  if(selected!==o.id)throw Error('Waterfall cannot be reselected on visible surface: '+JSON.stringify({touch,selected,id:o.id}));
  console.log('GREEN actual waterfall on water, exact surface cell and reselection',touch?'mobile landscape':'PC');
  // Use the real imported scene and the same pointer-selection path, then
  // exercise all persisted controls on PC and landscape touch.
  const rockTarget=await run(`(async()=>{
   const q=id=>document.getElementById(id);
   q('scene-export').click();const scene=JSON.parse(q('json').value);
   const models=await import('./src/world/sculpt-scene-preview.js');
   const rock=models.listSculptPlaceableDefinitions().find(d=>d.kind==='rock');
   scene.objects=models.appendSculptPreviewObject([],{definitionId:rock.id,x:${(target.col+.5)*28},y:${(target.row+.5)*21},scale:.8});
   q('json').value=JSON.stringify(scene);q('import').click();
   q('fit').click();q('object-action').value='select';q('object-action').dispatchEvent(new Event('change',{bubbles:true}));
   const canvas=q('sculpt-canvas');canvas.scrollIntoView({block:'center'});
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   const camera=await import('./src/render/sculpt-camera-projection.js');
   const p=__sculptLabProbe(),b=canvas.getBoundingClientRect();
   const v=camera.sculptCameraProject(camera.sculptCameraView('classic'),${(target.col+.5)*28},${(target.row+.5)*21-5*18});
   return {id:scene.objects[0].id,x:b.left+p.cameraPan.x+v.x*p.zoom,y:b.top+p.cameraPan.y+v.y*p.zoom};
  })()`);
  await tap(rockTarget.x,rockTarget.y);
  const immersion=await run(`(()=>{
   const q=id=>document.getElementById(id),panel=q('object-immersion-details');
   if(panel.hidden||__sculptObjectsProbe().selectedId!==${JSON.stringify(rockTarget.id)})throw Error('Immersion panel did not follow native rock selection');
   panel.open=true;
   const values={depthPct:35,visibilityPct:72,tintPct:55,ripplePct:40,foamPct:18,floatPct:10,shadowPct:30};
   for(const [k,v] of Object.entries(values)){
    const input=q('object-immersion-'+k);input.value=String(v);input.dispatchEvent(new Event('change',{bubbles:true}));
   }
   q('scene-export').click();const saved=JSON.parse(q('json').value);
   const actual=saved.objects[0].overrides.immersion;
   q('object-immersion-reset').click();q('scene-export').click();
   const reset=JSON.parse(q('json').value).objects[0].overrides.immersion===undefined;
   q('json').value=JSON.stringify(saved);q('import').click();q('scene-export').click();
   const restored=JSON.parse(q('json').value).objects[0].overrides.immersion;
   return {exact:Object.entries(values).every(([k,v])=>actual?.[k]===v&&restored?.[k]===v),reset,waterIntact:saved.terrain.waterLevels.every(x=>x===5)};
  })()`);
  if(!immersion.exact||!immersion.reset||!immersion.waterIntact)throw Error('Immersion native UI save/reset/reimport '+JSON.stringify({touch,immersion}));
  console.log('GREEN actual aquatic object controls save/reset/reimport',touch?'mobile landscape':'PC');
 }
}
