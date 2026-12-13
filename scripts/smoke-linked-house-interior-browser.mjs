// Real browser gate for the exact bug: click a linked house, see and use the
// existing wall/floor/exit inspector, save, return, and reload. No synthetic UI.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createBlankWorldBuilderDraft,addWorldObject,serializeWorldBuilderDraft}
 from '../src/builder/world-builder-draft.js';
import {linkSculptWorldBuildingInteriorV1}
 from '../src/builder/sculpt-world-area-link.js';

const contentRoot=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript',
 '.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png',
 '.svg':'image/svg+xml','.gif':'image/gif','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/__legacy_world_fixture__'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end('<!doctype html><title>Historical world seed</title>');return;}
  const path=resolve(contentRoot,'.'+decodeURIComponent(pathname));
  if(!path.startsWith(contentRoot+sep)){res.writeHead(403).end();return;}
  const bytes=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream',
   'Cache-Control':'no-store'}).end(bytes);
 }catch{res.writeHead(404).end('missing');}
});
const binary=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
 .find(v=>v&&spawnSync('which',[v]).status===0);
if(!binary)throw Error('A real Chromium binary is required');
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
let world=createBlankWorldBuilderDraft({width:36*28,height:24*21});
const outside=world.areas.find(a=>a.kind==='exterior')??world.areas[0];
world=addWorldObject(world,outside.id,{
 id:'browser-real-house',objectDefinitionId:'objectdef.building.house.blue_cottage.01',
 transform:{x:510,y:305,rotationDeg:0,scaleX:1,scaleY:1}
});
const linked=linkSculptWorldBuildingInteriorV1(world,{
 sourceAreaId:outside.id,buildingId:'browser-real-house'});
world=structuredClone(addWorldObject(linked.document,linked.targetAreaId,{
 id:'browser-window',objectDefinitionId:'objectdef.decor.genesis.shop_window.01',
 transform:{x:260,y:105,rotationDeg:0,scaleX:1,scaleY:1}
}));
world.areas.find(area=>area.id===linked.targetAreaId).actors.push({
 id:'arena-guardian',actorDefinitionId:'exploration:npc:generic-v1',
 x:80,y:80,facingX:1,npc:{kind:'trainer',name:'Léa',trainerEngagement:'offer',
 trainerRoster:[{creatureId:'veldra',level:5}]}
});
const ground=linked.targetAreaId,exterior=outside.id;
const serialized=serializeWorldBuilderDraft(world);
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const port=server.address().port;
const profile=await mkdtemp(resolve(tmpdir(),'linked-world-house-'));
let chrome,socket;
try{
 chrome=spawn(binary,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
  '--no-first-run','--disable-extensions','--window-size=1400,900',
  '--remote-debugging-port=0','--user-data-dir='+profile,
  'http://127.0.0.1:'+port+'/__legacy_world_fixture__'],{stdio:['ignore','ignore','pipe']});
 const chromePort=await new Promise((ok,fail)=>{
  let stderr='';const timeout=setTimeout(()=>fail(Error('DevTools timeout '+stderr.slice(-500))),45000);
  chrome.stderr.on('data',chunk=>{stderr+=String(chunk);
   const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr);
   if(m){clearTimeout(timeout);ok(Number(m[1]));}
  });
  chrome.once('error',fail);chrome.once('exit',code=>fail(Error('Chrome exited '+code)));
 });
 let target;
 for(let i=0;i<100;i++){
  const targets=await(await fetch('http://127.0.0.1:'+chromePort+'/json')).json();
  target=targets.find(t=>t.type==='page'&&t.url.includes('__legacy_world_fixture__'));
  if(target)break;await sleep(150);
 }
 if(!target)throw Error('Chromium tab missing');
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{
  socket.addEventListener('open',ok,{once:true});
  socket.addEventListener('error',fail,{once:true});
 });
 let seq=0;const pending=new Map();
 socket.addEventListener('message',event=>{
  const message=JSON.parse(event.data),callback=pending.get(message.id);
  if(callback){pending.delete(message.id);callback(message);}
 });
 const call=(method,params={})=>new Promise((ok,fail)=>{
  const id=++seq,timeout=setTimeout(()=>{pending.delete(id);
    fail(Error('CDP timeout '+method));},30000);
  pending.set(id,response=>{clearTimeout(timeout);
   if(response.error)fail(Error(JSON.stringify(response.error)));
   else ok(response);
  });
  socket.send(JSON.stringify({id,method,params}));
 });
 const run=async expression=>{
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.result?.exceptionDetails)
    throw Error('Chromium evaluation '+JSON.stringify(result.result.exceptionDetails));
  return result.result?.result?.value;
 };
 const until=async(expression,label)=>{
  for(let i=0;i<140;i++){
   let value;try{value=await run(expression);}catch{}
   if(value)return value;
   await sleep(140);
  }
  throw Error('Timeout '+label);
 };
 // A blank initial Chrome document can be "complete" while localStorage is
 // forbidden. Require the actual HTTP world editor origin before seeding.
 await until('location.href.startsWith("http://127.0.0.1:'+port+
   '/__legacy_world_fixture__") && document.readyState==="complete"',
   'initial HTTP world editor navigation');
 await run(`(()=>{
  localStorage.setItem('gensrpg.world-assembler.document.v1',${JSON.stringify(serialized)});
  // No legacy handoff is manufactured: the actual release migrates the draft.
  // The requested area is carried by the native URL.
 })()`);
 await call('Page.navigate',{url:'http://127.0.0.1:'+port+
   '/sculpt-lab.html?worldAssembler=1&areaId='+encodeURIComponent(ground)});
 const opened=await until(`(()=>{
  const probe=window.__sculptWorldProbe?.();
  if(!probe?.editable||probe.areaId!==${JSON.stringify(ground)})return null;
  const bar=document.querySelector('#interior-area-bar');
  const tools=document.querySelector('#interior-controls-details');
  return {barVisible:!bar.hidden,collapsed:!tools.open,
   floorAdd:!document.querySelector('#interior-level-add').disabled,
   wallsEnabled:!document.querySelector('#interior-wall-toggle').disabled,
   returnButton:!document.querySelector('#interior-area-return').hidden,
   hasUniqueInspector:document.querySelectorAll('#interior-area-bar').length===1};
 })()`,'linked house inspector');
 const migrated=await run(`(async()=>{
  const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
  const value=await access.readDraft();
  return access.durable&&value?.id===${JSON.stringify(world.id)}&&localStorage.getItem('gensrpg.world-assembler.document.v1')===${JSON.stringify(serialized)};
 })()`);
 if(!migrated)throw Error('Actual release failed historical document migration / source preservation');
 if(!Object.values(opened).every(Boolean))
   throw Error('Linked house still loses editor controls '+JSON.stringify(opened));
 // Exercise the real lower-edge placement and the wall transfer UI, not
 // just a direct mutation of a Portal or a WorldArea fixture.
 const south=await run(`(async()=>{
  document.querySelector('#fit').click();
  document.querySelector('#interior-controls-details').open=true;
  document.querySelector('#interior-door-move').click();
  const p=window.__sculptLabProbe(),r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
  const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
  const area=(await access.readDraft()).areas.find(a=>a.id===${JSON.stringify(ground)});
  const {sculptWorldAreaScene}=await import('./src/builder/sculpt-world-area-link.js');
  const terrain=sculptWorldAreaScene(area).terrain,x=area.width*.68;
  const level=terrain.levels[(terrain.height-1)*terrain.width+Math.floor(x/28)];
  const artY=area.height-level*18;
  return {x:r.left+p.cameraPan.x+x*p.zoom,
   y:r.top+p.cameraPan.y+artY*p.liveCameraPitch*p.zoom,
   expected:area.height-12,artY,pixelWorld:p.liveCameraPitch*p.zoom,inside:artY*p.liveCameraPitch*p.zoom+p.cameraPan.y<r.height};
 })()`);
 if(!south.inside)throw Error('Fit must show lower border '+JSON.stringify(south));
 await call('Input.dispatchMouseEvent',{type:'mousePressed',x:south.x,y:south.y,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:south.x,y:south.y,button:'left',clickCount:1});
 await until(`window.__sculptWorldProbe?.()?.outgoing.some(p=>p.targetAreaId===${JSON.stringify(exterior)}&&p.trigger.y===${south.expected})`,'actual south edge door click');
 const artwork=await run('window.__sculptLabProbe().interiorDoorArtwork');
 if(Math.abs(artwork.artY-south.artY)>1.1)throw Error('Door artwork not at the actual lower edge '+JSON.stringify(artwork));
 // The door is NOT clamped visually at the southern edge anymore.
 const lower={x:south.x,y:south.y+21*south.pixelWorld};
 await call('Input.dispatchMouseEvent',{type:'mousePressed',x:south.x,y:south.y,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseMoved',...lower,button:'left',buttons:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...lower,button:'left',clickCount:1});
 await until(`Math.abs(window.__sculptLabProbe?.()?.interiorDoorArtwork?.artY-${south.artY+21})<1.6`,'actual door drag below the room');
 const afterLower=await run('window.__sculptWorldProbe().outgoing');
 if(!afterLower.some(p=>p.targetAreaId===exterior&&p.trigger.y===south.expected))throw Error('Door drag moved the threshold outside');
 await run(`(()=>{
  document.querySelector('#interior-door-move').click();
  document.querySelector('#interior-controls-details').open=true;
  document.querySelector('#interior-door-south').click();
  document.querySelector('#mode-objects').click();
  const action=document.querySelector('#object-action');action.value='select';action.dispatchEvent(new Event('change'));
 })()`);
 const windowPoint=await run(`(async()=>{
  const canvas=document.querySelector('#sculpt-canvas'),bounds=canvas.getBoundingClientRect();
  const {sculptWorldAreaScene}=await import('./src/builder/sculpt-world-area-link.js');
  const {sculptObjectVisualRect}=await import('./src/render/sculpt-object-picking.js');
  const {resolveWorldObjectPlacement}=await import('./src/world/world-object-placement-model.js');
  const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
  const area=(await access.readDraft()).areas.find(a=>a.id===${JSON.stringify(ground)});
  const rect=sculptObjectVisualRect(resolveWorldObjectPlacement(area.objects.find(o=>o.id==='browser-window')),sculptWorldAreaScene(area).terrain);
  const p=window.__sculptLabProbe();
  return {x:bounds.left+p.cameraPan.x+rect.x*p.zoom,
    y:bounds.top+p.cameraPan.y+(rect.y*p.liveCameraPitch-rect.height*.5)*p.zoom};
 })()`);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...windowPoint,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...windowPoint,button:'left',clickCount:1});
 await until("window.__sculptObjectsProbe?.().selectedId==='browser-window'&&!document.querySelector('#object-mount-wall').hidden",'select actual window for wall mounting');
 await run("document.querySelector('#object-mount-wall').click()");
 await until("window.__sculptLabProbe?.()?.interiorWallDecorations.some(d=>d.assetId==='object.decor.genesis.shop_window.01'&&d.elevation===.55)",'window mounted directly in object mode');
 await until("!document.querySelector('#object-palette').hidden&&document.querySelector('#object-action').value==='select'&&!document.querySelector('#object-wall-size-wrap').hidden&&!document.querySelector('#room-art')",'no redundant interior decoration inspector');
 const wallArt=await until(`(()=>{
  const p=window.__sculptLabProbe(),g=p.interiorWallArtScreen[0],item=p.interiorWallDecorations[0];
  if(!g||g.travelY<5||g.travelX<5)return null;
  const r=document.querySelector('#sculpt-canvas').getBoundingClientRect(),step=item.position>.8?-.1:.1;
  return {x:r.left+g.x,y:r.top+g.y,dx:g.travelX*step,dy:-g.travelY*.50,position:item.position+step};
 })()`,'mounted window actual projected artwork');
 const wallEnd={x:wallArt.x+wallArt.dx,y:wallArt.y+wallArt.dy};
 await call('Input.dispatchMouseEvent',{type:'mousePressed',x:wallArt.x,y:wallArt.y,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseMoved',...wallEnd,button:'left',buttons:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...wallEnd,button:'left',clickCount:1});
 await until(`window.__sculptLabProbe().interiorWallDecorations[0].elevation===1&&Math.abs(window.__sculptLabProbe().interiorWallDecorations[0].position-${wallArt.position})<.04`,'native wall window drag to top');
 await run(`(()=>{const input=document.querySelector('#object-wall-size');input.value='48';input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await until("window.__sculptLabProbe().interiorWallDecorations[0].size===48",'contextual wall decoration size');
 await run(`(()=>{
  if(document.querySelector('#object-palette').hidden)document.querySelector('#mode-objects').click();
  document.querySelector('#actor-open').click();
  const actor=document.querySelector('#actor-map-list');actor.value='arena-guardian';actor.dispatchEvent(new Event('change',{bubbles:true}));
  const y=document.querySelector('#actor-shadow-y');y.value='-20';y.dispatchEvent(new Event('change',{bubbles:true}));
  const width=document.querySelector('#actor-shadow-width');width.value='80';width.dispatchEvent(new Event('change',{bubbles:true}));
  document.querySelector('#actor-back').click();
 })()`);
 const enabled=await run(`(()=>{
  document.querySelector('#interior-controls-details').open=true;
  const wall=document.querySelector('#interior-wall-toggle');
  wall.click();
  const details=document.querySelector('#interior-controls-details');
  return {mode:wall.getAttribute('aria-pressed'),autoCollapsed:!details.open};
 })()`);
 if(enabled.mode!=='true'||!enabled.autoCollapsed)
  throw Error('Native wall authoring did not free the canvas '+JSON.stringify(enabled));
 let drawn=false;
 for(const [ax,ay,bx,by] of [[.43,.54,.57,.54],[.42,.46,.58,.48],[.4,.56,.6,.56]]){
  const rect=await run(`(()=>{
   const c=document.querySelector('#sculpt-canvas'),r=c.getBoundingClientRect();
   return {left:r.left,top:r.top,width:r.width,height:r.height};
  })()`);
  const x1=rect.left+rect.width*ax,y1=rect.top+rect.height*ay;
  const x2=rect.left+rect.width*bx,y2=rect.top+rect.height*by;
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:x1,y:y1});
  await call('Input.dispatchMouseEvent',{type:'mousePressed',x:x1,y:y1,button:'left',clickCount:1});
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:x2,y:y2,button:'left',buttons:1});
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:x2,y:y2,button:'left',clickCount:1});
  await sleep(160);
  drawn=await run('window.__sculptLabProbe?.()?.interiorWallCount>0');
  if(drawn)break;
 }
 if(!drawn){
  const diagnostic=await run(`(()=>{
   const canvas=document.querySelector('#sculpt-canvas');
   const r=canvas.getBoundingClientRect();
   const element=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5);
   return {wallCount:window.__sculptLabProbe?.()?.interiorWallCount,
     status:document.querySelector('#notice')?.textContent,
     wallInfo:document.querySelector('#interior-wall-info')?.textContent,
     wallMode:document.querySelector('#interior-wall-toggle')?.getAttribute('aria-pressed'),
     centerElement:element?.id||element?.className,
     canvas:{left:r.left,top:r.top,width:r.width,height:r.height}};
  })()`);
  throw Error('Real canvas gesture never built a wall on linked house '+JSON.stringify(diagnostic));
 }
 const changed=await run(`(()=>{
  document.querySelector('#interior-controls-details').open=true;
  const material=document.querySelector('#interior-wall-material');
  material.value='stone';material.dispatchEvent(new Event('change',{bubbles:true}));
  document.querySelector('#interior-wall-toggle').click();
  const before=window.__sculptWorldProbe?.();
  document.querySelector('#interior-level-add').click();
  return {before,detailOpen:document.querySelector('#interior-controls-details').open};
 })()`);
 const first=await until(`(()=>{
  const p=window.__sculptWorldProbe?.();
  return p?.areaId!==${JSON.stringify(ground)}&&p?.areaKind==='interior'?p:null;
 })()`,'upper floor');
 if(!first.areaId)throw Error('Upper floor missing');
 const floorOne=first.areaId;
 const houseState=await run(`(async()=>{
  const doc=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
  const base=doc?.areas.find(a=>a.id===${JSON.stringify(ground)});
  const upper=doc?.areas.find(a=>a.id===${JSON.stringify(floorOne)});
  const floorPortals=doc?.portals.filter(p=>
   [${JSON.stringify(ground)},${JSON.stringify(floorOne)}].includes(p.sourceAreaId)&&
   [${JSON.stringify(ground)},${JSON.stringify(floorOne)}].includes(p.targetAreaId));
  return {wallCount:base?.walls.length,wallMaterialId:base?.wallMaterialId,
   wallDecorations:base?.wallDecorations,groundWindow:base?.objects.some(o=>o.id==='browser-window'),
   npcShadow:base?.actors.find(a=>a.id==='arena-guardian')?.visualShadow,
   floorLevel:upper?.interiorFloor?.level,portals:floorPortals?.length,
   selectorCount:document.querySelector('#interior-level-select')?.options.length};
 })()`);
 if(houseState.groundWindow||!houseState.wallDecorations?.some(d=>d.assetId==='object.decor.genesis.shop_window.01'&&d.elevation===1)||
    houseState.npcShadow?.offsetYPct!==-20||houseState.npcShadow?.widthRatio!==.8)
  throw Error('Wall transfer or NPC shadow lost on actual world save '+JSON.stringify(houseState));
 if(houseState.wallCount<1||houseState.wallMaterialId!=='stone'||
    houseState.floorLevel!==1||houseState.portals!==2||houseState.selectorCount!==2)
  throw Error('Wall/floor save did not roundtrip through the official world '+JSON.stringify(houseState));
 await run(`(()=>{
  document.querySelector('#interior-area-return').click();
 })()`);
 await until(`window.__sculptWorldProbe?.()?.areaId===${JSON.stringify(exterior)}`,
  'return to exterior');
 const home=await run(`(async()=>{
  const doc=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
  return {interior:doc?.areas.find(a=>a.id===${JSON.stringify(ground)}),
   floor:doc?.areas.find(a=>a.id===${JSON.stringify(floorOne)}),
   hasHouse:doc?.areas.find(a=>a.id===${JSON.stringify(exterior)})?.objects
     .some(o=>o.id==='browser-real-house')};
 })()`);
 if(!home.hasHouse||home.interior?.walls.length<1||home.floor?.interiorFloor?.level!==1)
  throw Error('Return to house lost authored map '+JSON.stringify(home));
 await run(`(()=>{
  document.querySelector('#mode-objects').click();
  const action=document.querySelector('#object-action');
  action.value='select';action.dispatchEvent(new Event('change'));
 })()`);
 const point=await run(`(async()=>{
  const canvas=document.querySelector('#sculpt-canvas'),bounds=canvas.getBoundingClientRect();
  const projection=await import('./src/render/sculpt-camera-projection.js');
  const picking=await import('./src/render/sculpt-object-picking.js');
  const model=await import('./src/world/world-object-placement-model.js');
  const storage=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
  const area=(await storage.readDraft()).areas.find(a=>a.id===${JSON.stringify(exterior)});
  const house=area.objects.find(o=>o.id==='browser-real-house');
  const rect=picking.sculptObjectVisualRect(model.resolveWorldObjectPlacement(house),area.sculptTerrain);
  const pos=projection.sculptCameraProject(projection.sculptCameraView(document.querySelector('#camera-view').value),rect.x,rect.y-rect.height*.25);
  const {cameraPan,zoom}=window.__sculptLabProbe();
  return {x:bounds.left+cameraPan.x+pos.x*zoom,y:bounds.top+cameraPan.y+pos.y*zoom};
 })()`);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
 await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
 await until("window.__sculptObjectsProbe?.().selectedId==='browser-real-house'",'sélection du bâtiment');
 await run(`(()=>{
  const panel=document.querySelector('#champion-arena');
  if(panel.hidden)throw Error('Panneau arène absent');
  panel.open=true;
  const guardian=panel.querySelector('select');
  const option=[...guardian.options].find(o=>o.textContent.includes('Léa'));
  if(!option)throw Error('Gardien du bâtiment absent du sélecteur');
  guardian.value=option.value;
  document.querySelector('#champion-arena-minutes').value='90';
  document.querySelector('#champion-arena-save').click();
  if(!document.querySelector('#champion-arena-status').textContent.includes('enregistrée'))throw Error('Déclaration refusée');
  document.querySelector('#world-area-return').click();
 })()`);
 await until("location.pathname.endsWith('/world-assembler.html')",'enregistrement du monde');
 const persisted=await run(`(async()=>{
  const storage=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
  const area=(await storage.readDraft()).areas.find(a=>a.id===${JSON.stringify(exterior)});
  return area.objects.find(o=>o.id==='browser-real-house').overrides.championArena;
 })()`);
 if(persisted?.guardianId!=='arena-guardian'||persisted.interiorId!==ground||persisted.protectionMinutes!==90)
  throw Error('Déclaration perdue après sauvegarde '+JSON.stringify(persisted));
 console.log('GREEN Chromium: linked house inspector + actual wall drag + stone material + upper floor + return exterior + canonical reload-safe state');
 // Exercise the new player-facing identity on the same saved declaration.
 // Author a nearby initial Spawn and a real published trainer team in this
 // isolated fixture, not a second portal or a synthetic dialogue widget.
 const arenaFixture=await run(`(async()=>{
  const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
  const {createWorldBuilderDraft,updateSpawn}=await import('./src/builder/world-builder-draft.js');
  const {resolvePortalWaypoint,buildingDoorCounterpart}=await import('./src/world/portal-model.js');
  const {changeWorldInteriorDoor}=await import('./src/builder/sculpt-world-interior-floors-v1.js');
  const {loadCaptureShowcaseEncounterSourceV1}=await import('./src/capture/capture-showcase-encounter-source-v1.js');
  const access=await openWorldDocumentReleaseAccessV1();
  const previous=await access.readDraft();
  const entry=previous.portals.find(p=>p.sourceAreaId===${JSON.stringify(exterior)}&&p.targetAreaId===${JSON.stringify(ground)}&&p.trigger.objectId==='browser-real-house');
  const point=resolvePortalWaypoint(previous,entry);
  let draft=structuredClone(updateSpawn(previous,previous.initialAreaId,previous.initialSpawnId,{x:point.x,y:point.y}));
  draft=structuredClone(changeWorldInteriorDoor(draft,entry.targetAreaId,{x:80,y:100}));
  const hall=draft.areas.find(a=>a.id===entry.targetAreaId);
  const arrival=resolvePortalWaypoint(draft,buildingDoorCounterpart(draft,entry));
  const guard=hall.actors.find(a=>a.id==='arena-guardian');
  const published=await loadCaptureShowcaseEncounterSourceV1();
  guard.x=arrival.x;guard.y=arrival.y>45?arrival.y-24:arrival.y+24;
  guard.npc={...guard.npc,dialogue:'Bienvenue dans cette arène.',trainerRoster:[{creatureId:published.creatures[0].id,level:5}]};
  hall.label='Temple de la clairière';hall.name='Temple de la clairière';
  draft=createWorldBuilderDraft(draft);
  await access.saveDraft(draft,previous);
  return {point,arrival,guardian:{x:guard.x,y:guard.y}};
 })()`);
 // Register dialog and exception handling BEFORE navigating; the module may
 // initialize encounters asynchronously and the catalog loads real image assets.
 const arenaErrors=[];
 socket.addEventListener('message',event=>{
  const message=JSON.parse(event.data);
  if(message.method==='Page.javascriptDialogOpening')void call('Page.handleJavaScriptDialog',{accept:false}).catch(()=>{});
  if(message.method==='Runtime.exceptionThrown')arenaErrors.push(message.params?.exceptionDetails?.exception?.description??message.params?.exceptionDetails?.text);
 });
 await call('Page.enable');
 await call('Runtime.enable');
 await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/sculpt-lab.html?worldAssembler=1&encounterTest=1&areaId='+encodeURIComponent(exterior)});
 // Separate the two readiness gates to make a real failure diagnosable.
 try{
  await until(`window.__sculptWorldProbe?.()?.areaId===${JSON.stringify(exterior)}&&window.__sculptWorldProbe?.()?.editable`,'arena exterior mounted');
  await until("window.__sculptActorsProbe?.()?.catalogReady",'real NPC catalog');
 }catch(error){
  const diagnostic=await run(`({url:location.href,world:window.__sculptWorldProbe?.(),actors:window.__sculptActorsProbe?.(),catalog:document.querySelector('#actor-source-status')?.textContent,notice:document.querySelector('#notice')?.textContent})`).catch(e=>({evaluationError:e.message}));
  throw Error(error.message+' '+JSON.stringify({diagnostic,arenaErrors,arenaFixture}));
 }
 await run("document.querySelector('#navigation-toggle').click()");
 const approach=await until(`(()=>{
  const card=document.querySelector('#champion-arena-identity'),button=document.querySelector('#world-portal-traverse'),img=document.querySelector('#champion-arena-identity-portrait');
  return !card?.hidden&&!button?.hidden&&!button.disabled&&img?.complete&&img.naturalWidth>0?{title:card.querySelector('strong').textContent,name:card.querySelector('span').textContent,action:button.textContent}:null;
 })()`,'champion name and real portrait at arena door');
 if(!approach.name.includes('Léa')||!approach.title.includes('Arène')||!approach.action.includes('Entrer dans l’arène'))
  throw Error('Arena identity missing on approach '+JSON.stringify({approach,arenaFixture}));
 await run("document.querySelector('#world-portal-traverse').click()");
 await until(`window.__sculptWorldProbe?.()?.areaId===${JSON.stringify(ground)}&&document.querySelector('#champion-arena-identity')?.hidden===false`,'native arena entry with retained identity');
 await until("!document.querySelector('#world-portal-traverse').hidden&&!document.querySelector('#world-portal-traverse').disabled&&document.querySelector('#world-portal-traverse').textContent.includes('Sortir')",'moved door is actionable at the exact new point');
 await run("document.querySelector('#world-portal-traverse').click()");
 await until(`window.__sculptWorldProbe?.()?.areaId===${JSON.stringify(exterior)}`,'actual return via relocated door');
 await until("!document.querySelector('#world-portal-traverse').hidden&&!document.querySelector('#world-portal-traverse').disabled",'return arrives at exterior entry');
 await run("document.querySelector('#world-portal-traverse').click()");
 await until(`window.__sculptWorldProbe?.()?.areaId===${JSON.stringify(ground)}&&document.querySelector('#champion-arena-identity')?.hidden===false`,'second entrance after relocated door roundtrip');
 console.log('GREEN Chromium: relocated interior exit returns to exterior and re-enters without changing Portal IDs');
 const interiorIdentity=await run("document.querySelector('#champion-arena-identity').textContent");
 if(!interiorIdentity.includes('Léa')||!interiorIdentity.includes('Temple de la clairière'))
  throw Error('Arena entry title missing '+interiorIdentity);
 await until("!document.querySelector('#npc-talk').hidden&&document.querySelector('#npc-talk').textContent.includes('Défier')",'nearby champion action');
 await run("document.querySelector('#npc-talk').click()");
 const challenge=await run("({speaker:document.querySelector('#npc-dialogue-speaker').textContent,action:document.querySelector('#npc-dialogue-next').textContent,notice:document.querySelector('#npc-dialogue-duel-offer').textContent})");
 if(!challenge.speaker.includes('Champion')||challenge.action!=='Défier le champion'||!challenge.notice.includes('défi'))
  throw Error('Champion still uses generic trainer dialogue '+JSON.stringify(challenge));
 console.log('GREEN Chromium: native arena entrance, actual guardian portrait, interior title, champion challenge',JSON.stringify({approach,interiorIdentity,challenge}));

 // A real pointer event carries viewport x/y. Passing it to the transition
 // as a checkpoint was silently corrupting the source position in Jouer.
 const session=await run(`(async()=>{
   const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
   const {createNewExplorationPlay}=await import('./src/play/exploration-play-session.js');
   const access=await openWorldDocumentReleaseAccessV1(),draft=await access.readDraft();
   const sessionId=crypto.randomUUID();
   createNewExplorationPlay(localStorage,draft,{sessionId});
   return sessionId;
 })()`);
 await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/sculpt-lab.html?play=1&adventureSession='+session});
 const atArea=id=>`window.__sculptPlayProbe?.()?.playing&&window.__sculptPlayProbe?.()?.areaId===${JSON.stringify(id)}&&!document.documentElement.classList.contains('sculpt-play-booting')&&document.querySelector('#play-area-loading')?.hidden`;
 const clickDoor=async(from,to)=>{
   await until(atArea(from),'play area ready '+from);
   const point=await until(`(()=>{
     const b=document.querySelector('#world-portal-traverse'),r=b.getBoundingClientRect();
     if(!b.disabled&&r.width>0&&r.height>0)return {x:r.x+r.width/2,y:r.y+r.height/2};
   })()`,'real play door button');
   for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
   await until(atArea(to),'play transition '+from+' to '+to);
 };
 await clickDoor(exterior,ground);
 const beforeReload=await run('performance.timeOrigin');
 await call('Page.reload',{ignoreCache:true});
 await until('performance.timeOrigin!=='+beforeReload+'&&'+atArea(ground),'resume inside the relocated door');
 const resumed=await run('window.__sculptPlayProbe().actor');
 if(resumed.x!==arenaFixture.arrival.x||resumed.y!==arenaFixture.arrival.y)throw Error('Incorrect saved door position '+JSON.stringify(resumed));
 await clickDoor(ground,exterior);
 await clickDoor(exterior,ground);
 console.log('GREEN Chromium Jouer: pointer entry, exact resume after reload, return and re-entry',resumed);

 // Two distinct facades share the SAME authored room. Use native release
 // storage and the real door button; assert both endpoints, not just area ID.
 for(const buildingId of ['browser-real-house','browser-second-house']){
  const pair=await run(`(async()=>{
   const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
   const {addWorldObject,updateSpawn}=await import('./src/builder/world-builder-draft.js');
   const {linkSculptWorldBuildingInteriorV1}=await import('./src/builder/sculpt-world-area-link.js');
   const {worldInteriorHouseDoors,changeWorldInteriorDoor}=await import('./src/builder/sculpt-world-interior-floors-v1.js');
   const {resolvePortalWaypoint}=await import('./src/world/portal-model.js');
   const {createNewExplorationPlay}=await import('./src/play/exploration-play-session.js');
   const access=await openWorldDocumentReleaseAccessV1(),previous=await access.readDraft();
   let draft=previous;
   if(!draft.areas.find(a=>a.id===${JSON.stringify(exterior)}).objects.some(o=>o.id==='browser-second-house')){
    draft=addWorldObject(draft,${JSON.stringify(exterior)},{id:'browser-second-house',objectDefinitionId:'objectdef.building.house.blue_cottage.01',transform:{x:820,y:260,rotationDeg:0,scaleX:1,scaleY:1}});
    draft=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId:${JSON.stringify(exterior)},buildingId:'browser-second-house',targetAreaId:${JSON.stringify(ground)}}).document;
    const second=worldInteriorHouseDoors(draft,${JSON.stringify(ground)}).find(d=>d.entry.trigger.objectId==='browser-second-house');
    draft=changeWorldInteriorDoor(draft,${JSON.stringify(ground)},{exitId:second.exit.id,x:380,y:220});
   }
   const pairs=worldInteriorHouseDoors(draft,${JSON.stringify(ground)});
   if(pairs.length!==2)throw Error('Expected exactly two building door pairs');
   const selected=pairs.find(d=>d.entry.trigger.objectId===${JSON.stringify(buildingId)});
   const outsidePoint=resolvePortalWaypoint(draft,selected.entry);
   const insidePoint=resolvePortalWaypoint(draft,selected.exit);
   draft=updateSpawn(draft,draft.initialAreaId,draft.initialSpawnId,{x:outsidePoint.x,y:outsidePoint.y});
   await access.saveDraft(draft,previous);
   const saved=await access.readDraft();
   const sessionId=crypto.randomUUID();
   createNewExplorationPlay(localStorage,saved,{sessionId});
   return {sessionId,insidePoint,outsidePoint,portal:selected.exit.id};
  })()`);
  await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/sculpt-lab.html?play=1&adventureSession='+pair.sessionId});
  await clickDoor(exterior,ground);
  const inside=await run('window.__sculptPlayProbe().actor');
  if(inside.x!==pair.insidePoint.x||inside.y!==pair.insidePoint.y)throw Error('Wrong shared room entrance '+JSON.stringify({buildingId,inside,pair}));
  await clickDoor(ground,exterior);
  const outsideActor=await run('window.__sculptPlayProbe().actor');
  if(outsideActor.x!==pair.outsidePoint.x||outsideActor.y!==pair.outsidePoint.y)throw Error('Wrong shared room exit '+JSON.stringify({buildingId,outsideActor,pair}));
  console.log('GREEN Chromium Jouer: shared room returns to its own facade',JSON.stringify({buildingId,inside,outsideActor,portal:pair.portal}));
 }

}finally{
 try{socket?.close();}catch{}
 if(chrome&&chrome.exitCode===null&&chrome.signalCode===null){
  const exited=once(chrome,'exit');chrome.kill('SIGKILL');await exited;
 }
 await new Promise(ok=>server.close(ok));
 await rm(profile,{recursive:true,force:true,maxRetries:12,retryDelay:170});
}
