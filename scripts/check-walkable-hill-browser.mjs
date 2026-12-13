// Real native Tester traversal on a disposable gentle hill. No production
// hooks, no fake actor positioning, no changes to the collision authority.
import {mkdir,writeFile} from 'node:fs/promises';
export async function checkWalkableHillBrowser({send,run,sleep,url}){
 await send('Emulation.setDeviceMetricsOverride',{width:873,height:393,deviceScaleFactor:1,mobile:true});
 await send('Emulation.setCPUThrottlingRate',{rate:1});
 await send('Emulation.setTouchEmulationEnabled',{enabled:false});
 // Match the existing motion audit's isolation from interrupted Combat receipts.
 await run("sessionStorage.removeItem('gensrpg.capture.combat-handoff.v1');true");
 await send('Page.navigate',{url});
 let ready=false;
 for(let i=0;i<120&&!ready;i++){
  await sleep(120);
  try{ready=await run("typeof __sculptLabProbe==='function' && !!document.querySelector('#navigation-toggle')");}catch{}
 }
 if(!ready)throw Error('Walkable hill: native editor not ready');
 await run(`(async()=>{
  const {createSculptTerrain,appendSculptSphere}=await import('./src/world/sculpt-height-model.js');
  const {createSculptSurface}=await import('./src/world/sculpt-surface-paint.js');
  const {serializeSculptPreviewScene}=await import('./src/world/sculpt-scene-preview.js');
  const q=id=>document.getElementById(id);
  const {sculptCameraGameView,sculptCameraWorldInput}=await import('./src/render/sculpt-camera-projection.js');
  const direction=sculptCameraWorldInput(sculptCameraGameView(35),1,0);
  const hill=appendSculptSphere(createSculptTerrain({width:36,height:24}),{x:210,y:73.5+(210-98)*direction.y/direction.x,radius:56,height:1,walkable:true});
  if(hill.spheres.length!==1)throw Error('Invalid hill fixture');
  q('json').value=serializeSculptPreviewScene(hill,[],createSculptSurface(),[],{exteriorEncounters:{randomEnabled:false}});
  q('import').click();
  if(__sculptLabProbe().sphereCount!==1)throw Error('Native hill import failed');
  const e=q('sculpt-encounter-area-enabled');if(e){e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));}
  if(__sculptEncounterEditorProbe().allowedInArea)throw Error('Hill fixture random encounters still enabled');
  q('navigation-speed').value='180';q('navigation-toggle').click();
  const c=q('sculpt-canvas');c.tabIndex=0;c.focus({preventScroll:true});
  return true;
 })()`);
 await sleep(500);
 await send('Page.bringToFront');
 const start=await run("window.focus();document.activeElement?.blur();document.querySelector('#sculpt-canvas').focus({preventScroll:true});__sculptNavProbe()");
 const encounter=await run('__sculptEncounterProbe()');
 if(encounter.pending||encounter.combatActive)throw Error('Hill fixture paused by combat: '+JSON.stringify(encounter));
 await run("window.__hillAuditKeys=[];window.addEventListener('keydown',e=>window.__hillAuditKeys.push({key:e.key,accepted:e.defaultPrevented,trusted:e.isTrusted,focus:document.activeElement?.id}));true");
 if(!start.enabled||!start.player||Math.abs(start.player.y-73.5)>1||start.player.x>=154)
  throw Error('Hill fixture spawn mismatch: '+JSON.stringify(start));
 const key={key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39,nativeVirtualKeyCode:39};
 const samples=[];
 const canvasPng="document.querySelector('#sculpt-canvas').toDataURL('image/png').split(',')[1]";
 const startPng=await run(canvasPng);
 await run('window.__hillAuditPeakPng=null;true');
 await send('Input.dispatchKeyEvent',{type:'keyDown',...key});
 try{
  for(let i=0;i<160;i++){
   await sleep(40);
   const p=await run("(()=>{const n=__sculptNavProbe();if(n.player?.level>=2.9&&!window.__hillAuditPeakPng)window.__hillAuditPeakPng=document.querySelector('#sculpt-canvas').toDataURL('image/png').split(',')[1];return {x:n.player?.x,y:n.player?.y,height:n.player?.level,visual:n.actorVisualLevel,blocked:n.blocked,reason:n.blockReason,inputMs:n.inputElapsedMs,frames:n.activeFrames,motion:n.actorMotion,encounter:__sculptEncounterProbe().pending}})()");
   samples.push(p);
   if(p.x>280)break;
  }
 }finally{await send('Input.dispatchKeyEvent',{type:'keyUp',...key});}
 const keys=await run('window.__hillAuditKeys');
 const on=samples.filter(p=>p.x>155&&p.x<265);
 const peak=Math.max(...samples.map(p=>p.height));
 const end=samples.at(-1);
 const maxVisualError=Math.max(...on.map(p=>Math.abs(p.height-p.visual)));
 if(!on.length||end.x<=280||peak<2.8||Math.abs(end.height-2)>.01||maxVisualError>.03||on.some(p=>p.blocked))
  throw Error('Native hill traversal failed: '+JSON.stringify({start:start.player,peak,end,maxVisualError,keys,encounter:await run('__sculptEncounterProbe()'),samples:samples.filter((_,i)=>i%10===0)}));
 console.log('WALKABLE_HILL_BROWSER '+JSON.stringify({start:start.player,peak,end,maxVisualError,frames:on.length}));
 await sleep(100);
 const peakPng=await run('window.__hillAuditPeakPng');
 const endPng=await run(canvasPng);
 await mkdir('artifacts',{recursive:true});
 for(const [name,png] of [['start',startPng],['summit',peakPng],['end',endPng]]){
  if(png)await writeFile('artifacts/engine-hill-'+name+'.png',Buffer.from(png,'base64'));
 }
 await writeFile('artifacts/engine-hill-traversal.json',JSON.stringify({start:start.player,peak,end,maxVisualError,samples,peakCapture:!!peakPng},null,2));
 await run("document.querySelector('#navigation-toggle').click();true");
}
