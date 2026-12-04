// Real Chromium landscape gate: use two official WorldAreas and Portals in
// scoped native Jouer; assert actual UI traversal and persisted checkpoints.
// Reuse only Exploration's WorldDocument/Navigation authoring and save owners.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';

const root=process.cwd();
const preloadAudit=process.env.SCULPT_AREA_PRELOAD_AUDIT==='1';
const groundAudit=process.env.SCULPT_NEIGHBOR_GROUND_AUDIT==='1';
const maxGround=process.env.SCULPT_PLAY_GROUND_MAX==='1';
const musicAudit=!preloadAudit&&!groundAudit&&!maxGround;
let failGrassOnce=false,grassFailureCount=0;
const stress=preloadAudit&&process.env.SCULPT_AREA_PRELOAD_STRESS==='1';
const budgetMiB=preloadAudit?Number(process.env.SCULPT_AREA_PRELOAD_BUDGET||48):48;
const eviction=preloadAudit&&process.env.SCULPT_AREA_PRELOAD_EVICTION==='legacy'?'legacy':'protected';
if(![48,96,128,256].includes(budgetMiB))throw Error('Invalid audit budget');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript',
 '.json':'application/json','.png':'image/png','.webp':'image/webp',
 '.svg':'image/svg+xml','.css':'text/css','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  if(failGrassOnce&&path.endsWith('/grass_forest_base_01.webp')){
    failGrassOnce=false;grassFailureCount++;res.writeHead(503,{'Cache-Control':'no-store'}).end('injected transient texture error');return;
  }
  const body=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream',
    'Cache-Control':'no-store'}).end(body);
 }catch{res.writeHead(404).end('missing');}
});
const browser=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
 .find(p=>p&&spawnSync('which',[p]).status===0);
if(!browser)throw Error('Native Chromium required');
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const profile=await mkdtemp(resolve(tmpdir(),'portal-play-'));
const origin='http://127.0.0.1:'+server.address().port;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let chrome,socket,seq=0;
const pending=new Map(),exceptions=[];
const send=(method,params={})=>new Promise((resolve,reject)=>{
 const id=++seq;
 const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},30000);
 pending.set(id,p=>{clearTimeout(timer);
  if(p.error)reject(Error('CDP '+JSON.stringify(p.error)));
  else resolve(p);
 });
 socket.send(JSON.stringify({id,method,params}));
});
const evaluate=async expression=>{
 const p=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(p.result?.exceptionDetails)
  throw Error('Browser JS '+JSON.stringify(p.result.exceptionDetails).slice(0,1050));
 return p.result?.result?.value;
};
async function waitFor(expression,title,attempts=115){
 let value;
 for(let n=0;n<attempts;n++){
  value=await evaluate(expression);
  if(value)return value;
  await sleep(220);
 }
 let observed;
 try{
  observed=await evaluate("(()=>({href:location.href,ready:document.readyState,bodyClass:document.body.className,play:window.__sculptPlayProbe?.(),world:window.__sculptWorldProbe?.(),neighbor:window.__sculptObjectsProbe?.()?.neighborWarmup,ground:window.__sculptObjectsProbe?.()?.neighborGround,feedback:document.getElementById('world-portal-feedback')?.textContent,worldStatus:document.getElementById('world-area-portal-status')?.textContent,playError:document.getElementById('play-start-error-message')?.textContent,playSave:document.getElementById('play-save-status')?.textContent}))()");
 }catch(error){observed={probeError:error.message};}
 throw Error('No '+title+' (last '+JSON.stringify(value)+', page '+JSON.stringify(observed)+', exceptions '+JSON.stringify(exceptions.slice(-3))+')');
}
try{
 chrome=spawn(browser,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
  '--no-first-run','--disable-extensions','--remote-debugging-port=0',
  '--window-size=932,430','--user-data-dir='+profile,
  origin+'/sculpt-lab.html'],{stdio:['ignore','ignore','pipe']});
 const port=await new Promise((ok,fail)=>{
  let log='';
  const timer=setTimeout(()=>fail(Error('Chrome port timeout '+log.slice(-500))),45000);
  chrome.stderr.on('data',b=>{
   log+=b.toString();
   const match=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(log);
   if(match){clearTimeout(timer);ok(+match[1]);}
  });
  chrome.once('error',fail);
  chrome.once('exit',code=>fail(Error('Chrome exit '+code)));
 });
 let tab;
 for(let n=0;n<60;n++){
  const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  tab=tabs.find(x=>x.type==='page'&&x.url.includes('/sculpt-lab.html'));
  if(tab)break;
  await sleep(140);
 }
 if(!tab)throw Error('Hero Editor startup tab missing');
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});
  socket.addEventListener('error',fail,{once:true});});
 socket.addEventListener('message',e=>{
  const p=JSON.parse(e.data);
  if(p.method==='Runtime.exceptionThrown')
   exceptions.push(p.params?.exceptionDetails?.exception?.description||
    p.params?.exceptionDetails?.text||'unknown exception');
  const cb=pending.get(p.id);
  if(cb){pending.delete(p.id);cb(p);}
 });
 await send('Runtime.enable');
 await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',
  {width:932,height:430,deviceScaleFactor:2,mobile:true});
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 // The initial CDP execution context may still be about:blank. Only import
 // native site modules once the real same-origin page has loaded; retain
 // the unchanged Portal traversal and persistence assertions.
 await waitFor("(()=>location.pathname==='/sculpt-lab.html'&&document.readyState==='complete'&&document.baseURI.startsWith("+JSON.stringify(origin)+"))()",'same-origin native Explorer page');

 const fixture=await evaluate("(async()=>{\n const {createBlankWorldBuilderDraft,addWorldArea,connectWorldAreas,updateSpawn,addWorldObject,setAreaMusicV1}\n  =await import('/src/builder/world-builder-draft.js');\n const {openWorldDocumentReleaseAccessV1}=await import('/src/storage/world-document-release-access-v1.js');\n const {createNewExplorationPlay}=await import('/src/play/exploration-play-session.js');\n let world=createBlankWorldBuilderDraft({id:'native-linked-play',materialId:'grass.forest',width:"+(maxGround?80:stress?64:36)+"*28,height:"+(maxGround?64:stress?40:24)+"*21});\n world=addWorldArea(world,{name:'Deuxième zone',kind:'exterior',width:"+(maxGround?80:stress?64:36)+"*28,height:"+(maxGround?64:stress?40:24)+"*21});\n const from=world.initialAreaId,to=world.areas[1].id;\n world=connectWorldAreas(world,{sourceAreaId:from,targetAreaId:to,returnPortal:true});\n const forward=world.portals.find(p=>p.sourceAreaId===from);\n const reverse=world.portals.find(p=>p.sourceAreaId===to);\n world=updateSpawn(world,from,world.initialSpawnId,{x:forward.trigger.x-forward.trigger.radius-25,y:forward.trigger.y});\n world=updateSpawn(world,to,forward.targetSpawnId,{x:reverse.trigger.x-reverse.trigger.radius-25,y:reverse.trigger.y});\n "+(preloadAudit?"for(const area of world.areas){for(let i=0;i<"+(stress?1100:180)+";i++){const columns="+(stress?40:20)+",x=40+(i%columns)*"+(stress?42:46)+",y=35+Math.floor(i/columns)*"+(stress?28:48)+";if(world.portals.some(p=>p.sourceAreaId===area.id&&Math.abs(y-p.trigger.y)<100))continue;world=addWorldObject(world,area.id,{objectDefinitionId:'objectdef.tree.snow.spruce_dense_01',transform:{x,y,scaleX:.55,scaleY:.55}});}}":"for(const area of world.areas){const trigger=world.portals.find(p=>p.sourceAreaId===area.id).trigger;for(const dx of [-180,-140])world=addWorldObject(world,area.id,{objectDefinitionId:'objectdef.tree.snow.spruce_dense_01',transform:{x:trigger.x+dx,y:trigger.y+90,scaleX:.45,scaleY:.45}});}")+"\n "+(musicAudit?"world=setAreaMusicV1(world,from,{mode:'local',tracks:['gensrpg:music:exploration:05'],order:'sequence'});world=setAreaMusicV1(world,to,{mode:'local',tracks:['gensrpg:music:exploration:11'],order:'sequence'});":"")+"\n const access=await openWorldDocumentReleaseAccessV1();await access.saveDraft(world,await access.readDraft());\n world=await access.readDraft();\n if(!world)throw Error('Persisted audit WorldDocument unavailable');\n const sessionId='native-portal-'+crypto.randomUUID();\n const initial=createNewExplorationPlay(localStorage,world,{sessionId});\n const auditSessionId='native-portal-audit-'+crypto.randomUUID();\n createNewExplorationPlay(localStorage,world,{sessionId:auditSessionId});\n return {sessionId,auditSessionId,from,to,initial,portals:world.portals.length,objectCounts:world.areas.map(a=>a.objects.length)};\n})()");
 if(fixture.portals!==2||fixture.initial.currentAreaId!==fixture.from)
  throw Error('Invalid official linked WorldDocument '+JSON.stringify(fixture));
 const modes=groundAudit?['off','on']:preloadAudit?(stress?['on','off']:['off','on']):['on'];
 if(stress&&fixture.objectCounts.some(n=>n<700))throw Error('Stress fixture too sparse '+JSON.stringify(fixture.objectCounts));
 const metrics=[];
 async function audibleTrack(id){
  // Genuine Chromium activation; no autoplay policy override or Audio mock.
  const key={key:'x',code:'KeyX',windowsVirtualKeyCode:88,nativeVirtualKeyCode:88};
  await send('Input.dispatchKeyEvent',{...key,type:'keyDown'});
  await send('Input.dispatchKeyEvent',{...key,type:'keyUp'});
  return waitFor("(()=>{const a=window.__sculptExplorationSoundProbe?.();return a?.state==='playing'&&a.track==="+JSON.stringify(id)+"&&!a.transitioning&&a.mediaCurrentTime>.15&&a.volume>.4?a:null})()", 'native decoded music '+id);
 }
 if(maxGround)failGrassOnce=true;
 for(const mode of modes){
 const sessionId=(preloadAudit||groundAudit)&&mode==='on'?fixture.auditSessionId:fixture.sessionId;
 const start=Date.now();
 await send('Page.navigate',{url:origin+'/sculpt-lab.html?play=1&adventureSession='+sessionId+'&auditAreaPreload='+(groundAudit?'on':mode)+'&auditNeighborGround='+(groundAudit?mode:'on')+'&auditDecorBudget='+budgetMiB+'&auditDecorEviction='+eviction+(!preloadAudit&&!groundAudit&&!maxGround?'&cameraMaxDezoom=250':'')});
 const ready=await waitFor("(()=>{const p=window.__sculptPlayProbe?.();return p?.active&&p?.playing?p:document.body.classList.contains('sculpt-play-unavailable')?{error:document.getElementById('play-start-error-message')?.textContent}:null})()", 'scoped native Jouer');
 if(ready.error||ready.areaId!==fixture.from||!ready.decorPortionsEnabled)throw Error('Play start or default decor cache invalid '+JSON.stringify(ready));
 // The hero starts OUTSIDE both Portal hitboxes. Walk across the actual
 // Collision World via Chromium key events: no synthetic click on an Enter UI.
 const coverReady=()=> "(()=>{const cover=document.querySelector('#play-area-loading');return !cover||cover.hidden})()";
 await waitFor(coverReady(),'native Portal loading cover cleared');
 await waitFor("!document.documentElement.classList.contains('sculpt-play-booting')",'actual initial loading cover cleared');
 if(musicAudit)await audibleTrack('exploration-5');
 if(!preloadAudit&&!groundAudit&&!maxGround){
  const camera=await evaluate(`(()=>{const hud=document.getElementById('navigation-camera-zoom'),slider=document.getElementById('zoom'),canvas=document.getElementById('sculpt-canvas');const original=hud.value;
   const input=(element,value)=>{element.value=String(value);element.dispatchEvent(new Event('input',{bubbles:true}));};
   input(hud,40);const hudZoom=Number(slider.value);
   input(slider,32);const sliderZoom=Number(slider.value);
   input(hud,100);for(let i=0;i<30;i++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}));
   const wheelZoom=Number(slider.value);input(hud,original);
   return {hudMin:Number(hud.min),hudZoom,sliderZoom,wheelZoom,restored:Number(slider.value),original:Number(original)};})()`);
  if(camera.hudMin!==40||camera.hudZoom!==40||camera.sliderZoom!==40||camera.wheelZoom!==40||camera.restored!==camera.original)throw Error('Native adventure max dezoom not enforced '+JSON.stringify(camera));
  console.log('GREEN native adventure max dezoom 250 via HUD, slider and wheel',JSON.stringify(camera));
 }
 const initialMs=Date.now()-start;
 const initialGround=await evaluate('window.__sculptObjectsProbe().neighborGround');
 if(initialGround.activeMaterialId!=='grass.forest'||!initialGround.activeTexture||initialGround.resolvedMaterialId!=='grass.forest')
  throw Error('Textured initial area lost its authored base '+JSON.stringify(initialGround));
 if(maxGround&&grassFailureCount!==1)throw Error('Transient grass failure was not exercised');
 console.log('GREEN native textured source readiness',JSON.stringify({maxGround,grassFailureCount,initialMs,ground:initialGround}));
 const initialWarmup=await evaluate("window.__sculptPlayProbe().areaPreload");
 // Explicit textured source -> canonical solid-colour destination: the
 // destination must not inherit the preceding bitmap during native play.
 if(preloadAudit&&mode==='on'&&!(initialWarmup?.eligible>0&&initialWarmup.built+initialWarmup.reused>0))
  throw Error('P1 initial load did not prepare native decor '+JSON.stringify(initialWarmup));
 if(preloadAudit&&mode==='off'&&initialWarmup!=null)throw Error('P1 control unexpectedly prewarmed');
 const sample=()=>evaluate(`(async()=>{const dt=[],before=window.__sculptObjectsProbe().decorPortions,actorBefore=window.__sculptPlayProbe().actor;let previous=performance.now();
   for(let i=0;i<75;i++){await new Promise(requestAnimationFrame);const now=performance.now();dt.push(now-previous);previous=now;}
   dt.sort((a,b)=>a-b);return {frames:dt.length,meanMs:dt.reduce((a,b)=>a+b,0)/dt.length,p95Ms:dt[Math.ceil(dt.length*.95)-1],p99Ms:dt[Math.ceil(dt.length*.99)-1],cache:window.__sculptObjectsProbe().decorPortions,before,actorBefore,actorAfter:window.__sculptPlayProbe().actor};})()`);
 async function sampleMotion(){
  await evaluate("document.activeElement?.blur()");
  const key={key:'a',code:'KeyA',windowsVirtualKeyCode:65,nativeVirtualKeyCode:65};
  await send('Input.dispatchKeyEvent',{...key,type:'keyDown'});
  try{return await sample();}finally{await send('Input.dispatchKeyEvent',{...key,type:'keyUp'});}
 }
 const initialFrames=preloadAudit?await sampleMotion():null;
 if(!preloadAudit)await waitFor("window.__sculptObjectsProbe().decorPortions.neighborBuilds>0", 'idle neighbor raster built before traversal');
 if(!preloadAudit&&(!groundAudit||mode==='on'))await waitFor("window.__sculptObjectsProbe().neighborGround.builds>0", 'native dry neighboring ground prepared before travel');
 // Non-benchmark native smoke: prove speculative neighbor scenes are
 // actually consumed by the canonical portal, then rotate on arrival.
 if(!preloadAudit)await waitFor("(()=>{const n=window.__sculptObjectsProbe().neighborWarmup;return n.sourceId==="+JSON.stringify(fixture.from)+"&&n.sceneIds.includes("+JSON.stringify(fixture.to)+")})()", 'prepared directly linked destination');

 const arrived=(areaId,scope=sessionId)=>"(()=>{const p=window.__sculptPlayProbe?.();const saved=JSON.parse(localStorage.getItem('gensrpg.exploration.play.navigation.v1:'+"
  +JSON.stringify(scope)+")||'null');return p?.areaId==="+JSON.stringify(areaId)+"&&saved?.currentAreaId===p.areaId?{probe:p,saved}:null})()";
 async function walkTo(areaId,scope=sessionId){
  await evaluate("document.activeElement?.blur()");
  const key={key:'d',code:'KeyD',windowsVirtualKeyCode:68,nativeVirtualKeyCode:68};
  await send('Input.dispatchKeyEvent',{...key,type:'keyDown'});
  try{
   return await waitFor(arrived(areaId,scope),'automatic Portal crossing and real persisted Spawn');
  }finally{
   await send('Input.dispatchKeyEvent',{...key,type:'keyUp'});
  }
 }
 const groundBefore=await evaluate('window.__sculptObjectsProbe().neighborGround');
 const portalStart=Date.now();
 const crossed=await walkTo(fixture.to);
 await waitFor(coverReady(),'native return Portal scene ready');
 const portalMs=Date.now()-portalStart;
 if(musicAudit){const arrivedMusic=await audibleTrack('exploration-11');console.log('Native destination music after completed Portal',JSON.stringify(arrivedMusic));}
 const groundAfter=await evaluate('window.__sculptObjectsProbe().neighborGround');
 if(groundAfter.activeMaterialId!=='ground.dirt'||groundAfter.activeTexture)throw Error('Native solid ground inherited source texture '+JSON.stringify(groundAfter));
 if(!preloadAudit&&(!groundAudit||mode==='on')&&groundAfter.hits>0&&!groundAfter.activePrepared)throw Error('Prepared ground was discarded before arrival cover cleared '+JSON.stringify(groundAfter));
 if(groundAudit){if(mode==='off'&&(groundBefore.builds||groundAfter.hits))throw Error('Ground control unexpectedly preloaded');metrics.push({mode,initialMs,portalMs,groundBefore,groundAfter});}
 if(!preloadAudit)await waitFor("window.__sculptObjectsProbe().decorPortions.neighborAdoptedEntries>0", 'native draw adopted prebuilt neighboring raster');
 if(!preloadAudit&&(!groundAudit||mode==='on')){
  const ground=await waitFor("(()=>{const g=window.__sculptObjectsProbe().neighborGround;return g.hits>0?g:null})()", 'native arrival used exact prepared ground raster');
  console.log('GREEN Chromium neighboring ground adoption',JSON.stringify(ground));
 }
 if(!preloadAudit)await waitFor("(()=>{const n=window.__sculptObjectsProbe().neighborWarmup;return n.sourceId==="+JSON.stringify(fixture.to)+"&&n.sceneHits>=1&&n.sceneIds.includes("+JSON.stringify(fixture.from)+")})()", 'neighbor scene consumed and reverse destination prepared');

 const portalWarmup=await evaluate('window.__sculptPlayProbe().areaPreload');
 if(preloadAudit&&mode==='on'&&portalWarmup?.areaId!==fixture.to)throw Error('P1 portal did not prewarm arrival');
 const portalFrames=preloadAudit?await sampleMotion():null;
 const back=await walkTo(fixture.from);
 if(!preloadAudit){
  await waitFor(coverReady(),'return loading cover cleared');
  if(musicAudit)await audibleTrack('exploration-5');
  const returnGround=await evaluate('window.__sculptObjectsProbe().neighborGround');
  if(returnGround.activeMaterialId!=='grass.forest'||!returnGround.activeTexture||returnGround.resolvedMaterialId!=='grass.forest')
   throw Error('Returning textured area lost its authored ground '+JSON.stringify(returnGround));
  console.log('GREEN native return textured ground',JSON.stringify(returnGround));
  const retained=await waitFor("(()=>{const s=window.__sculptObjectsProbe().decorPortions;return s.returnAdoptedEntries>0?s:null})()", 'native return adopted retained departing raster');
  console.log('GREEN Chromium retained return raster',JSON.stringify({retainedDepartures:retained.retainedDepartures,retainedEntries:retained.retainedEntries,returnAdoptedEntries:retained.returnAdoptedEntries,bytes:retained.bytes}));
 }
 if(back.saved.worldId!==fixture.initial.worldId||back.saved.sessionId!==sessionId)
  throw Error('Portal traveled outside the official player session');
 if(exceptions.some(x=>/ReferenceError|TypeError|is not defined/.test(x)))
  throw Error('Browser runtime exception '+JSON.stringify(exceptions));
 console.log('GREEN Chromium scoped Jouer two-way Portal traversal',JSON.stringify({from:fixture.from,to:crossed.probe.areaId,back:back.probe.areaId}));
 // Inject a hung native image decode only in the destination, after the
 // ordinary two-way smoke and all cache metrics. No alternate portal owner.
 if(!preloadAudit&&!groundAudit&&!maxGround){
  // A return spawn is not necessarily the original approach to this portal.
  // Use the independently created, untouched session at its authored spawn.
  const faultSession=fixture.auditSessionId;
  const faultUrl=origin+'/sculpt-lab.html?play=1&adventureSession='+faultSession;
  await send('Page.navigate',{url:faultUrl});
  await waitFor("window.__sculptPlayProbe?.()?.playing&&!document.documentElement.classList.contains('sculpt-play-booting')",'fresh fault session ready');
  const sourceMusic=await audibleTrack('exploration-5');
  const keyName='gensrpg.exploration.play.navigation.v1:'+faultSession;
  await evaluate(`(()=>{const original=HTMLImageElement.prototype.decode;
   window.__restorePortalDecode=()=>{HTMLImageElement.prototype.decode=original;};
   window.__hungPortalDecodeCount=0;
   HTMLImageElement.prototype.decode=function(){
    if(window.__sculptPlayProbe()?.areaId===${JSON.stringify(fixture.to)}){
     window.__hungPortalDecodeCount++;return new Promise(()=>{});
    }
    return original.call(this);
   };return true;})()`);
  const key={key:'d',code:'KeyD',windowsVirtualKeyCode:68,nativeVirtualKeyCode:68};
  await evaluate("document.activeElement?.blur()");
  await send('Input.dispatchKeyEvent',{...key,type:'keyDown'});
  try{
   await waitFor(`(()=>{const p=window.__sculptPlayProbe?.();const saved=JSON.parse(localStorage.getItem(${JSON.stringify(keyName)}));
    return p?.areaId===${JSON.stringify(fixture.to)}&&window.__hungPortalDecodeCount>0&&saved?.currentAreaId===${JSON.stringify(fixture.from)};})()`,'uncommitted destination with stalled native image');
  }finally{await send('Input.dispatchKeyEvent',{...key,type:'keyUp'});}
  try{
   const quiet=await waitFor("(()=>{const a=window.__sculptExplorationSoundProbe?.();return a?.transitioning&&a.track==='exploration-5'&&a.state==='playing'&&a.volume>0&&a.volume<.14&&a.mediaCurrentTime>"+sourceMusic.mediaCurrentTime+"?a:null})()", 'source MP3 still advancing quietly during real blocked destination loading');
   console.log('Native loading retains low-volume source music',JSON.stringify(quiet));
   await waitFor(`(()=>{const p=window.__sculptPlayProbe?.(),saved=JSON.parse(localStorage.getItem(${JSON.stringify(keyName)})),feedback=document.getElementById('world-portal-feedback');
    return p?.areaId===${JSON.stringify(fixture.from)}&&p?.playing&&saved?.currentAreaId===p.areaId&&document.getElementById('play-area-loading').hidden&&feedback.dataset.error==='true'&&/délai dépassé/.test(feedback.textContent);})()`,'deadline rollback and intact source checkpoint',350);
  }finally{await evaluate("window.__restorePortalDecode?.();true");}
  const restoredMusic=await audibleTrack('exploration-5');
  if(restoredMusic.mediaCurrentTime<=sourceMusic.mediaCurrentTime)throw Error('Source track restarted on rollback');
  console.log('Native rollback restores source volume without restarting track',JSON.stringify(restoredMusic));
  await send('Page.reload',{ignoreCache:false});
  await waitFor("window.__sculptPlayProbe?.()?.playing&&!document.documentElement.classList.contains('sculpt-play-booting')",'resume after interrupted destination');
  const resumed=await evaluate(`(()=>{const p=window.__sculptPlayProbe(),s=JSON.parse(localStorage.getItem(${JSON.stringify(keyName)}));return {area:p.areaId,checkpoint:s.currentAreaId,session:s.sessionId};})()`);
  if(resumed.area!==fixture.from||resumed.checkpoint!==fixture.from||resumed.session!==faultSession)throw Error('Resume lost source checkpoint '+JSON.stringify(resumed));
  await walkTo(fixture.to,faultSession);
  await waitFor(coverReady(),'retry after interrupted destination');
  console.log('GREEN Chromium stalled destination rolls back and retry commits');
 }

 if(preloadAudit){
  for(const sample of [initialFrames,portalFrames]){
   if(sample.cache.invalidations!==sample.before.invalidations)throw Error('Decor cache invalidated during motion '+JSON.stringify(sample));
   if(sample.cache.maxBytes!==budgetMiB*1024*1024||sample.cache.protectVisible!==(eviction==='protected')||sample.cache.bytes<=0||sample.cache.bytes>budgetMiB*1024*1024)throw Error('Decor cache outside budget '+JSON.stringify(sample));
  }
  metrics.push({mode,stress,budgetMiB,eviction,objectCounts:fixture.objectCounts,initialMs,portalMs,initialWarmup,portalWarmup,initialFrames,portalFrames});
 }
 }
 if(preloadAudit)console.log('AREA_PRELOAD_AB '+JSON.stringify(metrics));
 if(groundAudit)console.log('NEIGHBOR_GROUND_AB '+JSON.stringify(metrics));
 if(!preloadAudit&&!groundAudit&&!maxGround){
  await send('Page.navigate',{url:origin+'/sculpt-lab.html?worldAssembler=1&areaId='+encodeURIComponent(fixture.to)});
  await waitFor(`window.__sculptWorldProbe?.().areaId===${JSON.stringify(fixture.to)}&&window.__sculptWorldProbe().editable`,
    'authoring the same new area with its default ground');
  await evaluate('(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return true;})()');
  const editorGround=await evaluate(`(()=>{
    const select=document.getElementById('material');
    const ground=window.__sculptObjectsProbe().neighborGround;
    return {selected:select.value,label:select.selectedOptions[0]?.textContent,
      shortcut:document.getElementById('base-ground-shortcut').textContent,
      activeMaterialId:ground.activeMaterialId,resolvedMaterialId:ground.resolvedMaterialId,texture:ground.activeTexture};
  })()`);
  if(editorGround.selected!=='ground.dirt'||editorGround.activeMaterialId!=='ground.dirt'||
     editorGround.resolvedMaterialId!=='ground.dirt'||editorGround.texture||
     !editorGround.label?.includes('couleur unie')||!editorGround.shortcut.includes(editorGround.label))
    throw Error('New Area default ground differs between editor and native Jouer '+JSON.stringify(editorGround));
  console.log('GREEN same new Area ground in editor and native Jouer',JSON.stringify(editorGround));
 }
}finally{
 socket?.close();
 if(chrome&&chrome.exitCode===null&&chrome.signalCode===null){
  const gone=once(chrome,'exit');chrome.kill('SIGKILL');await gone;
 }
 server.close();
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
