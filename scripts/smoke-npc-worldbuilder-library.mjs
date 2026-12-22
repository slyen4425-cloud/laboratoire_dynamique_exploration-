// Native Chromium contract: true persistent authored NPC -> Sculpt visual
// library -> one WorldArea actorDefinitionId -> native NPC dialogue after reload.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';

const root=process.cwd(),mime={'.html':'text/html','.js':'text/javascript',
 '.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const full=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!full.startsWith(root+sep)){res.writeHead(403).end();return;}
  const bytes=await readFile(full);
  res.writeHead(200,{'Content-Type':mime[extname(full)]??'application/octet-stream',
   'Cache-Control':'no-store'}).end(bytes);
 }catch{res.writeHead(404).end('missing');}
});
const chrome=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
 .find(bin=>bin&&spawnSync('which',[bin]).status===0);
if(!chrome)throw Error('Chromium required for native NPC placement test');
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const profile=await mkdtemp(resolve(tmpdir(),'npc-worldbuilder-'));
let transferServer=null;
let browser=null,socket=null,seq=0;const pending=new Map(),errors=[];
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
function cmd(method,params={}){
 return new Promise((ok,fail)=>{
  const id=++seq,timer=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout '+method));},45000);
  pending.set(id,value=>{
   clearTimeout(timer);
   if(value.error)fail(Error('CDP '+JSON.stringify(value.error)));
   else ok(value);
  });
  socket.send(JSON.stringify({id,method,params}));
 });
}
async function evalJs(expression){
 const response=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
 if(response.result?.exceptionDetails)
  throw Error('Runtime '+JSON.stringify(response.result.exceptionDetails).slice(0,1500));
 return response.result?.result?.value;
}
async function until(expression,label){
 let last;
 for(let i=0;i<130;i++){
  try{last=await evalJs(expression);}catch(error){last={error:error.message};}
  if(last&&!last.error)return last;
  await delay(125);
 }
 throw Error('Timeout '+label+' : '+JSON.stringify(last)+' '+JSON.stringify(errors.slice(-4)));
}
try{
 const url='http://127.0.0.1:'+server.address().port+'/sculpt-lab.html';
 browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu',
  '--disable-dev-shm-usage','--no-first-run','--disable-extensions',
  '--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=932,430',url],
  {stdio:['ignore','ignore','pipe'],detached:true});
 const port=await new Promise((ok,fail)=>{
  let stderr='';
  const timer=setTimeout(()=>fail(Error('Chrome failed to start '+stderr.slice(-500))),45000);
  browser.stderr.on('data',part=>{
   stderr+=part.toString();
   const match=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr);
   if(match){clearTimeout(timer);ok(Number(match[1]));}
  });
  browser.once('error',fail);browser.once('exit',code=>fail(Error('Chrome exit '+code)));
 });
 let tab=null;
 for(let i=0;i<60;i++){
  const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  tab=tabs.find(t=>t.type==='page'&&t.url.includes('/sculpt-lab.html'));
  if(tab)break;await delay(150);
 }
 if(!tab)throw Error('Sculpt tab unavailable');
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',fail,{once:true});});
 socket.addEventListener('message',e=>{
  const obj=JSON.parse(e.data),cb=pending.get(obj.id);
  if(obj.method==='Runtime.exceptionThrown')
   errors.push(obj.params?.exceptionDetails?.exception?.description??obj.params?.exceptionDetails?.text);
  if(cb){pending.delete(obj.id);cb(obj);}
 });
 await cmd('Runtime.enable');
 await until("typeof window.__sculptActorsProbe==='function' && window.__sculptActorsProbe().catalogReady",'Sculpt actor catalog ready');
 const id='npc.user.00000000-0000-4000-8000-000000000072';
 const staged=await evalJs(`(async()=>{
  const {createUserNpcDefinitionV1}=await import('./src/actors/user-npc-definition-v1.js');
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ed4dce';ctx.fillRect(20,16,56,106);
  const file=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
  const image={blob:file,width:96,height:128,mimeType:'image/png'};
  const definition=createUserNpcDefinitionV1({
   id:'${id}',name:'Messager de la forêt',role:'villager',base:image,
   npc:{dialogue:'Bienvenue dans la clairière !',movement:{mode:'static',radius:90}}
  });
  const store=createUserNpcStoreV1();await store.put(definition);
  const saved=await store.get('${id}');
  if(saved?.assets?.[0]?.blob.size!==file.size)throw Error('Authoritative NPC Blob lost');
  document.querySelector('#flat').click();
  document.querySelector('#mode-objects').click();
  document.querySelector('#actor-open').click();
  window.dispatchEvent(new Event('focus'));
  return {id:saved.id,bytes:saved.assets[0].blob.size};
 })()`);
 if(staged.id!==id||staged.bytes<50)throw Error('NPC seed invalid '+JSON.stringify(staged));
 await until(`window.__sculptActorsProbe().definitions.includes('${id}')`,'NPC definition appears from IndexedDB');
 // The embedded workshop is the REAL editor in the same mounted WorldArea;
 // loading and closing it must not discard the Sculpt source map or database.
 await evalJs("document.querySelector('#actor-npc-workshop-open').click()");
 await until("document.querySelector('#actor-npc-workshop-frame')?.contentDocument?.querySelector('#npc-saved')?.options.length>1",'embedded native NPC editor loaded');
 const workshop=await evalJs(`({
  open:document.querySelector('#actor-npc-workshop').open,
  saved:[...document.querySelector('#actor-npc-workshop-frame').contentDocument.querySelector('#npc-saved').options].some(opt=>opt.textContent.includes('Messager de la forêt'))
 })`);
 if(!workshop.open||!workshop.saved)throw Error('Embedded workshop lost the shared NPC store '+JSON.stringify(workshop));
 await evalJs("document.querySelector('#actor-npc-workshop-close').click()");
 await until("!document.querySelector('#actor-npc-workshop').open",'workshop closed without losing the map');
 await until(`window.__sculptActorsProbe().definitions.includes('${id}')`,'catalog preserved after workshop close');
 const gallery=await evalJs(`(()=>{
  document.querySelector('#actor-npc-library-open').click();
  const buttons=[...document.querySelectorAll('#actor-npc-gallery button')];
  const button=buttons.find(b=>b.textContent.includes('Messager de la forêt'));
  if(!button)return {found:false,open:document.querySelector('#actor-npc-library').open};
  button.click();
  const probe=window.__sculptActorsProbe();
  return {found:true,selected:document.querySelector('#actor-definition').value,
   mode:document.querySelector('#actor-action').value,probe};
 })()`);
 if(!gallery.found||gallery.selected!==id||gallery.mode!=='place'||!gallery.probe.active)
  throw Error('Native PNJ visual picker failed '+JSON.stringify(gallery));
 // Use real hit testing, as the native Sculpt browser smoke does.
 const point=await evalJs(`(()=>{
  document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
  const p=window.__sculptLabProbe(),rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
  const x=rect.left+p.cameraPan.x+4.5*28*p.zoom;
  // The flat terrain has canonical height 2, not zero: project its top face.
  const y=rect.top+p.cameraPan.y+(3.5*21-2*18)*p.zoom;
  return {x,y,hit:document.elementFromPoint(x,y)?.id,cell:window.__sculptLabProbe({x,y}).probedCell};
 })()`);
 if(point.hit!=='sculpt-canvas'||point.cell?.x!==4||point.cell?.y!==3)throw Error('Canvas placement not reachable '+JSON.stringify(point));
 for(const type of ['mouseMoved','mousePressed','mouseReleased'])
  await cmd('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',clickCount:1});
 const placement=await evalJs(`(()=>{
  document.querySelector('#scene-export').click();
  const scene=JSON.parse(document.querySelector('#json').value),actor=scene.actors?.[0];
  return {scene:document.querySelector('#json').value,
   actor,selection:window.__sculptActorsProbe().selectedId,
   legacyModal:document.querySelector('#npc-authoring-dialog').open,
   linked:document.querySelector('#actor-npc-edit-definition').hidden===false};
 })()`);
 if(placement.actor?.actorDefinitionId!==id||placement.actor?.npc!==undefined||
   placement.legacyModal||!placement.linked||!placement.selection)
  throw Error('Placed PNJ duplicated definition in WorldArea '+JSON.stringify(placement.actor));
 let lastPatrolScene;
 // Touch drawing is proven on a tablet: phones (smaller side < 600 px) get the
 // map editor lock since 20 December 2026, proven right after this loop.
 for(const [width,height,touch] of [[1280,720,false],[1024,768,true]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:1});
  await evalJs(`(async()=>{
   const panel=document.querySelector('#actor-route-panel');if(panel.hidden)throw Error('Route unavailable');
   panel.open=true;const mode=document.querySelector('#actor-npc-movement');
   mode.value='pingpong';mode.dispatchEvent(new Event('change',{bubbles:true}));
   document.querySelector('#actor-route-draw').click();
   document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  })()`);
  const expected=[];
  for(let index=0;index<2;index++){
   const dest=await evalJs(`(()=>{
    const canvas=document.querySelector('#sculpt-canvas'),rect=canvas.getBoundingClientRect();
    const previous=${JSON.stringify(expected)},actor=${JSON.stringify(placement.actor)};
    for(let y=Math.max(12,rect.top+12);y<Math.min(innerHeight,rect.bottom)-12;y+=24){
     for(let x=Math.max(12,rect.left+12);x<Math.min(innerWidth,rect.right)-12;x+=32){
      if(document.elementFromPoint(x,y)!==canvas)continue;
      const cell=window.__sculptLabProbe({x,y}).probedCell;
      if(!cell)continue;
      const offset={x:(cell.x+.5)*28-actor.x,y:(cell.y+.5)*21-actor.y};
      if(Math.hypot(offset.x,offset.y)>32&&previous.every(p=>Math.hypot(p.x-offset.x,p.y-offset.y)>48))
       return {x,y,offset};
     }
    }
   })()`);
   if(!dest)throw Error('No distinct visible patrol cell at '+width+'×'+height);
   if(touch){await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:dest.x,y:dest.y}]});
    await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{
    await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:dest.x,y:dest.y});
    await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:dest.x,y:dest.y,button:'left',buttons:1,clickCount:1});
    await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:dest.x,y:dest.y,button:'left',buttons:0,clickCount:1});
   }
   expected.push(dest.offset);
   const count=await evalJs("document.querySelector('#actor-route-count').textContent");
   if(parseInt(count,10)!==expected.length)throw Error('Patrol input '+JSON.stringify({touch,dest,count,expected}));
  }
  lastPatrolScene=await evalJs(`(()=>{
   document.querySelector('#actor-route-save').click();document.querySelector('#scene-export').click();
   return document.querySelector('#json').value;
  })()`);
  const actor=JSON.parse(lastPatrolScene).actors[0];
  if(actor.npc||actor.movementOverride?.mode!=='pingpong'||
    JSON.stringify(actor.movementOverride.points)!==JSON.stringify(expected))
   throw Error('Placed patrol data '+JSON.stringify(actor));
  console.log('Patrouille dessinée',touch?'tactile paysage':'souris PC',actor.movementOverride);
  await evalJs("document.querySelector('#actor-route-inherit').click()");
 }
 await cmd('Emulation.setDeviceMetricsOverride',{width:932,height:430,deviceScaleFactor:1,mobile:true});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await until(`(()=>{const lock=document.querySelector('#sculpt-phone-editor-lock');
  return lock&&!lock.hidden&&lock.textContent.includes('réservé au PC')?true:null;})()`,'map editor phone lock at 932×430');
 console.log('Éditeur de carte bloqué sur téléphone 932×430');
 await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:false,maxTouchPoints:1});
 await until(`document.querySelector('#sculpt-phone-editor-lock')===null?true:null`,'map editor unlocked on PC');
 const reopened=await evalJs(`(()=>{
  document.querySelector('#json').value=${JSON.stringify(lastPatrolScene)};
  document.querySelector('#import').click();document.querySelector('#scene-export').click();
  return JSON.parse(document.querySelector('#json').value).actors[0];
 })()`);
 if(JSON.stringify(reopened)!==JSON.stringify(JSON.parse(lastPatrolScene).actors[0]))
  throw Error('La patrouille diffère après réouverture dans le World Builder');
 // Verify same serialized scene stays bare after importing the actual file contents.
 const scene=JSON.stringify(placement.scene);
 const restore=await evalJs(`(()=>{
  document.querySelector('#json').value=${scene};
  document.querySelector('#import').click();
  document.querySelector('#scene-export').click();
  const round=JSON.parse(document.querySelector('#json').value).actors?.[0];
  return {actor:round,count:window.__sculptActorsProbe().count};
 })()`);
 if(restore.count!==1||restore.actor?.actorDefinitionId!==id||
   restore.actor?.npc!==undefined)
  throw Error('Sculpt JSON roundtrip duplicates actor data '+JSON.stringify(restore));
 await evalJs("document.querySelector('#navigation-toggle').click()");
 const proximity=await evalJs(`(()=>{
  const player=window.__sculptNavProbe().player,actor=window.__sculptActorsProbe().actors[0];
  return {player,actor,distance:player&&actor?Math.hypot(player.x-actor.x,player.y-actor.y):null};
 })()`);
 console.log('Native PNJ proximity fixture:',JSON.stringify(proximity));
 if(proximity.distance===null||proximity.distance>36)throw Error('Fixture outside close interaction range '+JSON.stringify(proximity));
 await until("document.querySelector('#npc-talk')?.hidden===false",'talk button from linked NPC profile');
 const talk=await evalJs(`(()=>{
  const caption=document.querySelector('#npc-talk').textContent;
  document.querySelector('#npc-talk').click();
  const spoken=document.querySelector('#npc-dialogue-text').textContent;
  document.querySelector('#npc-dialogue-close').click();
  return {caption,spoken};
 })()`);
 if(!talk.caption.includes('Messager de la forêt')||
    talk.spoken!=='Bienvenue dans la clairière !')
  throw Error('Linked PNJ did not talk through canonical dialogue '+JSON.stringify(talk));
 // Change the same saved definition in the authoritative library, not the placement.
 await evalJs("document.querySelector('#navigation-toggle').click()");
 await evalJs(`(async()=>{
  const {createUserNpcDefinitionV1}=await import('./src/actors/user-npc-definition-v1.js');
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  const store=createUserNpcStoreV1(),previous=await store.get('${id}');
  const base=previous.assets.find(asset=>asset.id===previous.id+'.base');
  await store.put(createUserNpcDefinitionV1({id:previous.id,name:'Marchand sans boutique',
   role:'merchant',base,createdAt:previous.createdAt,npc:{merchantId:''}}));
  document.querySelector('#actor-npc-library-reload').click();
 })()`);
 await until(`Array.from(document.querySelector('#actor-definition').options).some(o=>o.value==='${id}'&&o.textContent.includes('Marchand sans boutique'))`,'updated merchant definition loaded');
 await evalJs("document.querySelector('#navigation-toggle').click()");
 await until("!document.querySelector('#npc-talk').hidden && document.querySelector('#npc-talk').textContent.includes('Marchand sans boutique')",'unlinked merchant visible through native proximity');
 const missing=await evalJs(`(()=>{
  document.querySelector('#npc-talk').click();
  const result={text:document.querySelector('#npc-dialogue-text').textContent,
   tradeHidden:document.querySelector('#npc-dialogue-trade').hidden};
  document.querySelector('#npc-dialogue-close').click();
  return result;
 })()`);
 if(!missing.text.includes('Aucune boutique associée')||!missing.tradeHidden)
  throw Error('Unlinked merchant did not show the native repair message '+JSON.stringify(missing));
 // Real native iframe receives the declared window skin from its same-origin
 // host. No fixture injects CSS directly into the dialogue document.
 await evalJs(`(async()=>{
  const frame=document.createElement('iframe');frame.id='native-theme-test';
  frame.style.cssText='position:fixed;left:0;top:0;width:400px;height:300px;visibility:hidden';
  frame.src=new URL('./sculpt-lab.html',location.href).href;
  document.body.append(frame);
  await new Promise((resolve,reject)=>{frame.addEventListener('load',resolve,{once:true});frame.addEventListener('error',reject,{once:true});});
  if(frame.contentDocument.documentElement.dataset.sculptGameWindowThemeReady!=='true')
   throw Error('Native presentation receiver not installed at iframe load');
  const image=document.createElement('canvas');image.width=image.height=2;
  const ctx=image.getContext('2d');ctx.fillStyle='#ff0000';ctx.fillRect(0,0,2,2);
  const blob=await new Promise(resolve=>image.toBlob(resolve,'image/png'));
  frame.contentWindow.postMessage({schema:'gensrpg.exploration.game-window-theme.v1',
   theme:{windowBg:'#123456',opacity:65,windowImage:blob}},location.origin);
 })()`);
 await until(`(()=>{
  const f=document.querySelector('#native-theme-test'),d=f.contentDocument;
  return d.documentElement.dataset.sculptGameWindowTheme==='true'&&
   f.contentWindow.getComputedStyle(d.querySelector('.npc-dialogue-panel')).backgroundImage.includes('blob:')&&
   d.documentElement.style.getPropertyValue('--sculpt-game-window-opacity')==='0.65';
 })()`,'native dialogue skin from parent');
 await evalJs("document.querySelector('#native-theme-test').remove()");
 // Screenshot is captured from the REAL Chromium page, never rendered by a mock.
 await mkdir('artifacts',{recursive:true});
 const shot=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
 await writeFile('artifacts/npc-worldbuilder-real-preview.png',Buffer.from(shot.result.data,'base64'));

 // Exercise the new lab page through the native iframe and the existing
 // IndexedDB NPC library. Do not write to the author draft or fake a quest.
 await cmd('Page.navigate',{url:new URL('./quest-lab.html',url).href});
 await until("location.pathname==='/quest-lab.html'&&[...document.querySelectorAll('#npc-choice option')].some(o=>o.value==='"+id+"')&&!document.querySelector('#sample').disabled",'quest lab loaded with existing NPC');
 await evalJs("document.querySelector('#npc-choice').value='"+id+"';document.querySelector('#sample').click()");
 const native=expression=>"(function(){const frame=document.querySelector('#native-play'),d=frame?.contentDocument,w=frame?.contentWindow;if(!d||!w)return false;return ("+expression+");})()";
 await until(native("w.__sculptPlayProbe?.()?.active&&d.querySelector('#quest-journal-button')?.hidden===false"),'native quest lab confirmed journal');
 await until(native("d.querySelector('#npc-talk')?.hidden===false"),'quest giver at native spawn');
 await evalJs(native("d.querySelector('#npc-talk').click()"));
 await until(native("[...d.querySelectorAll('#npc-quest-offers button')].some(b=>b.textContent==='Accepter la quête'&&!b.disabled)"),'quest offer from confirmed owner');
 await evalJs(native("[...d.querySelectorAll('#npc-quest-offers button')].find(b=>b.textContent==='Accepter la quête').click()"));
 await until(native("d.querySelector('#quest-journal-current')?.textContent.includes('Les bleuets du village')"),'quest accepted in native journal');
 await evalJs(native("d.querySelector('#npc-dialogue-close').click()"));
 await evalJs("document.querySelector('#reload').click()");
 await until(native("w.__sculptPlayProbe?.()?.active&&d.querySelector('#quest-journal-current')?.textContent.includes('Les bleuets du village')"),'native quest resumed after iframe reload');
 await evalJs("document.querySelector('#leave').click()");
 await until("!document.querySelector('#setup').hidden&&document.querySelector('#game').hidden",'isolated quest session closed');
 console.log('QUEST LAB GREEN: real native dialogue, accepted quest, journal and iframe resume');
 // Transfer the actual world file to a separate origin with an empty IndexedDB.
 // Two origins deliberately simulate devices without sharing the source library.
 const archive=await evalJs(`(async()=>{
  const {createUserNpcDefinitionV1}=await import('./src/actors/user-npc-definition-v1.js');
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  const {createBlankWorldBuilderDraft,addActorPlacement,addWorldObject,createBuildingInteriorLink}=await import('./src/builder/world-builder-draft.js');
  const {objectDefinitionCatalogV1}=await import('./src/objects/object-definition-catalog.js');
  const {exportWorldWithArenasV1}=await import('./src/builder/world-arena-portable-export-v1.js');
  const store=createUserNpcStoreV1(),prior=await store.get('${id}');
  const base=prior.assets.find(asset=>asset.id===prior.id+'.base');
  const champion=createUserNpcDefinitionV1({id:prior.id,name:'Champion portable',
   role:'trainer-friendly',base,portrait:base,mode:'frames',idle:[base],walk:[base],
   npc:{dialogue:'Défi portable !',trainerRoster:[{creatureId:'veldra',level:5}]}});
  await store.put(champion);
  let world=createBlankWorldBuilderDraft({id:'monde-transfert-pnj'});
  const areaId=world.initialAreaId,definition='objectdef.building.arena.element.feu.01';
  const anchorId=objectDefinitionCatalogV1.get(definition)?.doorAnchors?.[0]?.id;
  if(!anchorId)throw Error('Arène officielle sans ancrage');
  world=addWorldObject(world,areaId,{objectDefinitionId:definition});
  const buildingId=world.areas.find(a=>a.id===areaId).objects.at(-1).id;
  world=createBuildingInteriorLink(world,{sourceAreaId:areaId,buildingId,anchorId});
  const interiorId=world.portals.find(p=>p.sourceAreaId===areaId&&p.trigger?.objectId===buildingId)?.targetAreaId;
  if(!interiorId)throw Error('Intérieur arène non créé');
  world=addActorPlacement(world,interiorId,{actorDefinitionId:champion.id,x:100,y:100});
  const guardianId=world.areas.find(a=>a.id===interiorId).actors[0].id;
  const building=world.areas.find(a=>a.id===areaId).objects.find(o=>o.id===buildingId);
  building.overrides={...building.overrides,championArena:{interiorId,guardianId,protectionMinutes:90}};
  return {json:await exportWorldWithArenasV1(world),areaId,interiorId,guardianId,buildingId,bytes:base.blob.size};
 })()`);
 transferServer=createServer(server.listeners('request')[0]);
 await new Promise((ok,fail)=>{transferServer.once('error',fail);transferServer.listen(0,'127.0.0.1',ok);});
 const destination='http://127.0.0.1:'+transferServer.address().port+'/world-assembler.html';
 await cmd('Page.navigate',{url:destination});
 await until("location.pathname==='/world-assembler.html'&&typeof window.__worldAssemblerProbe==='function'",'fresh destination World Builder');
 // The world editor is locked on phones too (author decision, 20 December 2026).
 await cmd('Emulation.setDeviceMetricsOverride',{width:932,height:430,deviceScaleFactor:1,mobile:true});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await until(`(()=>{const lock=document.querySelector('#world-phone-editor-lock');
  return lock&&lock.textContent.includes('Éditeur de monde réservé au PC')?true:null;})()`,'world editor phone lock at 932×430');
 console.log('Éditeur de monde bloqué sur téléphone 932×430');
 await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:false,maxTouchPoints:1});
 await until(`document.querySelector('#world-phone-editor-lock')===null?true:null`,'world editor unlocked on PC');
 const empty=await evalJs(`(async()=>{
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  return (await createUserNpcStoreV1().list()).length===0;
 })()`);
 if(!empty)throw Error('Destination NPC library is not empty');
 await evalJs(`(()=>{
  const input=document.querySelector('#import-world'),files=new DataTransfer();
  files.items.add(new File([${JSON.stringify(archive.json)}],'transfert.world.json',{type:'application/json'}));
  input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 })()`);
 await until("window.__worldAssemblerProbe()?.worldId==='monde-transfert-pnj'&&document.querySelector('#status-toast')?.textContent.includes('Monde importé et validé')",'native world file import');
 const result=await evalJs(`(async()=>{
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
  const {championArenaIdentityV1,buildingGuardianInformation}=await import('./src/world/champion-arena.js');
  const {createUserNpcAssetResolverV1}=await import('./src/actors/user-npc-definition-v1.js');
  const store=createUserNpcStoreV1(),records=await store.list();
  const npc=records.find(r=>r.id==='${id}');
  const access=await openWorldDocumentReleaseAccessV1(),world=await access.readDraft();
  const resolver=createUserNpcAssetResolverV1(records);
  try{
   const identity=championArenaIdentityV1(world,{areaId:${JSON.stringify(archive.interiorId)},
    resolveDefinition:key=>records.find(r=>r.id===key),resolveAsset:key=>resolver.resolve(key)});
   const info=buildingGuardianInformation(world,${JSON.stringify(archive.areaId)},${JSON.stringify(archive.buildingId)},
    {interiorId:${JSON.stringify(archive.interiorId)},guardianId:${JSON.stringify(archive.guardianId)}},key=>records.find(r=>r.id===key));
   const portrait=identity?.portraitUrl?await(await fetch(identity.portraitUrl)).blob():null;
   return {count:records.length,id:npc?.id,name:identity?.name,guardianId:identity?.guardianId,
    team:info?.team,dialogue:npc?.npc.dialogue,assets:npc?.assets.length,portraitBytes:portrait?.size};
  }finally{resolver.dispose();}
 })()`);
 if(result.count!==1||result.id!==id||result.name!=='Champion portable'||
    result.guardianId!==archive.guardianId||result.team?.[0]?.creatureId!=='veldra'||
    result.dialogue!=='Défi portable !'||result.assets!==4||result.portraitBytes!==archive.bytes)
  throw Error('Cross-device champion transfer failed '+JSON.stringify(result));
 console.log('WORLD NPC PORTABILITY GREEN: fresh origin, native file import, original champion ID, team and real portrait');
 // The same file must also import through a scoped Capture universe, not
 // overwrite its current map or create a duplicate NPC on reimport.
 const projectId='unv_portable1234';
 const originalWorld=await evalJs(`(async()=>{
  const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
  const access=await openWorldDocumentReleaseAccessV1();
  return (await access.projects.createBlank('${projectId}',{width:560,height:420})).id;
 })()`);
 await cmd('Page.navigate',{url:destination+'?universe='+projectId});
 await until("location.search.includes('universe=')&&typeof window.__worldAssemblerProbe==='function'&&window.__worldAssemblerProbe().worldId==="+JSON.stringify(originalWorld),'scoped World Builder');
 await evalJs(`(()=>{
  // Simulate the author's explicit affirmative choice in this UI test.
  window.confirm=()=>true;
  const input=document.querySelector('#import-world'),files=new DataTransfer();
  files.items.add(new File([${JSON.stringify(archive.json)}],'transfert.world.json',{type:'application/json'}));
  input.files=files.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 })()`);
 await until("window.__worldAssemblerProbe()?.worldId!=="+JSON.stringify(originalWorld)+"&&document.querySelector('#status-toast')?.textContent.includes('Monde importé et validé dans cet univers')",'scoped native file import');
 const scoped=await evalJs(`(async()=>{
  const {openWorldDocumentReleaseAccessV1}=await import('./src/storage/world-document-release-access-v1.js');
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  const access=await openWorldDocumentReleaseAccessV1({universeId:'${projectId}'});
  const worlds=await access.list(),world=await access.readDraft();
  const npc=await createUserNpcStoreV1().get('${id}');
  return {worldId:world.id,worlds:worlds.map(w=>w.id),
   guardian:world.areas.find(a=>a.id===${JSON.stringify(archive.interiorId)})?.actors[0]?.actorDefinitionId,
   npcCount:(await createUserNpcStoreV1().list()).length,dialogue:npc?.npc.dialogue};
 })()`);
 if(!scoped.worldId.startsWith('world-')||scoped.worlds.length!==2||
    !scoped.worlds.includes(originalWorld)||scoped.guardian!==id||
    scoped.npcCount!==1||scoped.dialogue!=='Défi portable !')
  throw Error('Scoped portable world import failed '+JSON.stringify(scoped));
 console.log('SCOPED WORLD NPC PORTABILITY GREEN: preserved previous world and reused original NPC');
 process.stdout.write('NPC WORLDBUILDER GREEN '+JSON.stringify({id,bytes:staged.bytes,
  placement:restore.actor,dialogue:talk})+'\n');
}finally{
 socket?.close();
 if(browser?.pid)try{process.kill(-browser.pid,'SIGTERM');}catch{browser.kill('SIGTERM');}
 await Promise.race([browser?once(browser,'exit').catch(()=>{}):Promise.resolve(),delay(2500)]);
 if(transferServer){transferServer.closeAllConnections();await new Promise(ok=>transferServer.close(ok));}
 await new Promise(ok=>server.close(ok));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
