// Dedicated real Chromium gate for immutable revisions and native resume.
// Kept separate from the performance team's Portal benchmark.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';

const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript',
 '.json':'application/json','.png':'image/png','.webp':'image/webp',
 '.svg':'image/svg+xml','.css':'text/css','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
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
  observed=await evaluate("(()=>({href:location.href,ready:document.readyState,bodyClass:document.body.className,play:window.__sculptPlayProbe?.(),relief:(()=>{const p=window.__sculptLabProbe?.();return p?{active:p.organicReliefActive,mode:p.organicReliefMode,blocked:p.organicReliefBlocked,reason:p.organicReliefFallbackReason}:null})(),world:window.__sculptWorldProbe?.(),feedback:document.getElementById('world-portal-feedback')?.textContent,worldStatus:document.getElementById('world-area-portal-status')?.textContent,playError:document.getElementById('play-start-error-message')?.textContent,playSave:document.getElementById('play-save-status')?.textContent}))()");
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

 // Run the exact IndexedDB archive and resume contract on the browser's real
 // storage, then reload the same origin before checking the retained revision.
 const revisionFixture=await evaluate(`(async()=>{
  const {createBlankWorldBuilderDraft}=await import('/src/builder/world-builder-draft.js');
  const {createPlayWorldRevisionArchiveV1,PLAY_WORLD_REVISION_DB_V1}=await import('/src/storage/play-world-revision-archive-v1.js');
  const {resolveScopedPlayWorldV1}=await import('/src/play/exploration-play-world-resolution-v1.js');
  const {createNewExplorationPlay,saveExplorationPlayPosition,playWorldFingerprint}=await import('/src/play/exploration-play-session.js');
  const archive=createPlayWorldRevisionArchiveV1();
  const v1=createBlankWorldBuilderDraft({id:'revision-browser',width:36*28,height:24*21});
  const v2={...v1,areas:v1.areas.map(a=>({...a,label:'V2'}))};
  const sessionId='revision-'+crypto.randomUUID(),sessionB=sessionId+'-b',sessionC=sessionId+'-c';
  const base={storage:localStorage,archive,worldId:v1.id,mode:'new'};
  const first=await resolveScopedPlayWorldV1({...base,sessionId,loadCandidates:async()=>[v1]});
  createNewExplorationPlay(localStorage,first,{sessionId});
  saveExplorationPlayPosition(localStorage,first,{currentAreaId:first.initialAreaId,x:200,y:180},{sessionId});
  const [same,other]=await Promise.all([archive.bind({sessionId:sessionB},v1),archive.bind({sessionId:sessionC},v2)]);
  const bound=await archive.read({sessionId});
  if(same.digest!==bound.digest||other.digest===bound.digest)throw Error('Revision deduplication failed');
  let conflict=false;try{await archive.bind({sessionId},v2);}catch(e){conflict=/autre révision/.test(e.message);}
  if(!conflict)throw Error('Immutable binding overwritten');
  const scoped=await archive.bind({universeId:'unv_abcdefgh',sessionId},v2);
  if(scoped.digest!==other.digest)throw Error('Universe isolation failed');
  const counts=await new Promise((ok,fail)=>{
   const req=indexedDB.open(PLAY_WORLD_REVISION_DB_V1,1);
   req.onerror=()=>fail(req.error);
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction(['revisions','bindings'],'readonly');
    const rev=tx.objectStore('revisions').count(),bindings=tx.objectStore('bindings').count();
    tx.oncomplete=()=>{const result=[rev.result,bindings.result];db.close();ok(result);};
    tx.onabort=()=>{db.close();fail(tx.error);};
   };
  });
  if(counts[0]!==2||counts[1]!==4)throw Error('Unexpected physical revision or binding count '+counts);
  return {sessionId,worldId:v1.id,digest:bound.digest,fingerprint:playWorldFingerprint(first),counts};
 })()`);
 await send('Page.navigate',{url:origin+'/sculpt-lab.html?revision-reload=1'});
 await waitFor("location.search==='?revision-reload=1'&&document.readyState==='complete'",'revision same-origin reload');
 const recovered=await evaluate(`(async()=>{
  const data=${JSON.stringify(revisionFixture)};
  const {resolveScopedPlayWorldV1}=await import('/src/play/exploration-play-world-resolution-v1.js');
  const {readExplorationPlay,playWorldFingerprint}=await import('/src/play/exploration-play-session.js');
  const world=await resolveScopedPlayWorldV1({storage:localStorage,sessionId:data.sessionId,worldId:data.worldId,
   loadCandidates:async()=>{throw Error('Authoring storage must not be read on resume');}});
  const position=readExplorationPlay(localStorage,world,{sessionId:data.sessionId});
  return {fingerprint:playWorldFingerprint(world),x:position.x,y:position.y};
 })()`);
 if(recovered.fingerprint!==revisionFixture.fingerprint||recovered.x!==200||recovered.y!==180)
  throw Error('Immutable browser revision did not preserve exact checkpoint '+JSON.stringify(recovered));
 console.log('GREEN Chromium IndexedDB immutable revision, deduplication, universe isolation and reload',JSON.stringify({counts:revisionFixture.counts,recovered}));

 const fixture=await evaluate("(async()=>{\n const {createBlankWorldBuilderDraft,addWorldArea,connectWorldAreas,updateSpawn}\n  =await import('/src/builder/world-builder-draft.js');\n const {openWorldDocumentReleaseAccessV1}=await import('/src/storage/world-document-release-access-v1.js');\n const {createNewExplorationPlay}=await import('/src/play/exploration-play-session.js');\n let world=createBlankWorldBuilderDraft({id:'native-linked-play',width:36*28,height:24*21});\n world=addWorldArea(world,{name:'Deuxième zone',kind:'exterior',width:36*28,height:24*21});\n const from=world.initialAreaId,to=world.areas[1].id;\n world=connectWorldAreas(world,{sourceAreaId:from,targetAreaId:to,returnPortal:true});\n const {createSculptTerrain}=await import('/src/world/sculpt-height-model.js');\n const {createWorldBuilderDraft}=await import('/src/builder/world-builder-draft.js');\n const levels=Array(36*24).fill(2);for(let y=3;y<=7;y++)for(let x=4;x<=9;x++)levels[y*36+x]=5;\n world=createWorldBuilderDraft({...world,areas:world.areas.map(a=>({...a,sculptTerrain:createSculptTerrain({width:36,height:24,levels}),organicRelief:{version:1,enabled:a.id===from,settings:{}}}))});\n const forward=world.portals.find(p=>p.sourceAreaId===from);\n const reverse=world.portals.find(p=>p.sourceAreaId===to);\n world=updateSpawn(world,from,world.initialSpawnId,{x:forward.trigger.x-forward.trigger.radius-25,y:forward.trigger.y});\n world=updateSpawn(world,to,forward.targetSpawnId,{x:reverse.trigger.x-reverse.trigger.radius-25,y:reverse.trigger.y});\n const access=await openWorldDocumentReleaseAccessV1();await access.saveDraft(world,await access.readDraft());\n const sessionId='native-portal-'+crypto.randomUUID();\n const initial=createNewExplorationPlay(localStorage,world,{sessionId});\n return {sessionId,from,to,initial,portals:world.portals.length};\n})()");
 if(fixture.portals!==2||fixture.initial.currentAreaId!==fixture.from)
  throw Error('Invalid official linked WorldDocument '+JSON.stringify(fixture));
 await send('Page.navigate',{url:origin+'/sculpt-lab.html?play=1&adventureSession='+fixture.sessionId});
 const ready=await waitFor("(()=>{const p=window.__sculptPlayProbe?.();return p?.active&&p?.playing?p:document.body.classList.contains('sculpt-play-unavailable')?{error:document.getElementById('play-start-error-message')?.textContent}:null})()", 'scoped native Jouer');
 if(ready.error||ready.areaId!==fixture.from||!ready.decorPortionsEnabled)throw Error('Play start or default decor cache invalid '+JSON.stringify(ready));
 // The hero starts OUTSIDE both Portal hitboxes. Walk across the actual
 // Collision World via Chromium key events: no synthetic click on an Enter UI.
 const coverReady=()=> "(()=>{const cover=document.querySelector('#play-area-loading');return !cover||cover.hidden})()";
 await waitFor(coverReady(),'native Portal loading cover cleared');
 const organicReady="(()=>{const p=window.__sculptLabProbe?.();return p?.organicReliefActive&&p.organicReliefMode==='full'?{mode:p.organicReliefMode}:null})()";
 await waitFor(organicReady,'native Jouer organic relief on mounted WorldArea');
 const arrived=areaId=>"(()=>{const p=window.__sculptPlayProbe?.();const saved=JSON.parse(localStorage.getItem('gensrpg.exploration.play.navigation.v1:'+"
  +JSON.stringify(fixture.sessionId)+")||'null');return p?.areaId==="+JSON.stringify(areaId)+"&&saved?.currentAreaId===p.areaId?{probe:p,saved}:null})()";
 async function walkTo(areaId){
  await evaluate("document.activeElement?.blur()");
  const key={key:'d',code:'KeyD',windowsVirtualKeyCode:68,nativeVirtualKeyCode:68};
  await send('Input.dispatchKeyEvent',{...key,type:'keyDown'});
  try{
   return await waitFor(arrived(areaId),'automatic Portal crossing and real persisted Spawn');
  }finally{
   await send('Input.dispatchKeyEvent',{...key,type:'keyUp'});
  }
 }
 const crossed=await walkTo(fixture.to);
 await waitFor(coverReady(),'native return Portal scene ready');
 await waitFor("(()=>{const p=window.__sculptLabProbe?.();return p&&!p.organicReliefActive?true:null})()",'native Jouer respects disabled relief in destination');
 const back=await walkTo(fixture.from);
 await waitFor(coverReady(),'native return cover cleared');
 await waitFor(organicReady,'native Jouer restores organic relief after return Portal');
 if(back.saved.worldId!==fixture.initial.worldId||back.saved.sessionId!==fixture.sessionId)
  throw Error('Portal traveled outside the official player session');
 // Update the actual authoring IndexedDB draft without modifying the saved
 // checkpoint, then load the real Jouer entry again, not a demo scene.
 const edited=await evaluate(`(async()=>{
  const data=${JSON.stringify(fixture)};
  const {openWorldDocumentReleaseAccessV1}=await import('/src/storage/world-document-release-access-v1.js');
  const {playWorldFingerprint,explorationPlayNavigationKey}=await import('/src/play/exploration-play-session.js');
  const access=await openWorldDocumentReleaseAccessV1();
  const current=await access.readDraft();
  const changed={...current,areas:current.areas.map(a=>({...a,label:'Edited after save '+a.label}))};
  await access.saveDraft(changed,current);
  const draft=await access.readDraft(),saved=JSON.parse(localStorage.getItem(explorationPlayNavigationKey(data.sessionId)));
  if(playWorldFingerprint(draft)===saved.worldFingerprint)throw Error('Author change did not change fingerprint');
  return {saved,editedFingerprint:playWorldFingerprint(draft)};
 })()`);
 await send('Page.navigate',{url:origin+'/sculpt-lab.html?play=1&adventureSession='+fixture.sessionId+'&revision-reload=2'});
 await waitFor("location.search.includes('revision-reload=2')&&document.readyState==='complete'",'native revised-world reload');
 const resumed=await waitFor("(()=>{const p=window.__sculptPlayProbe?.();return p?.active&&p?.playing?p:document.body.classList.contains('sculpt-play-unavailable')?{error:document.getElementById('play-start-error-message')?.textContent}:null})()", 'native resume on old revision');
 if(resumed.error||resumed.areaId!==edited.saved.currentAreaId||!resumed.actor||
    Math.abs(resumed.actor.x-edited.saved.x)>.01||Math.abs(resumed.actor.y-edited.saved.y)>.01)
  throw Error('Native resume did not preserve saved position '+JSON.stringify({resumed,edited}));
 await waitFor(organicReady,'native resumed immutable WorldArea retains organic relief');
 const after=await evaluate(`(async()=>{
  const {openWorldDocumentReleaseAccessV1}=await import('/src/storage/world-document-release-access-v1.js');
  const {playWorldFingerprint,explorationPlayNavigationKey}=await import('/src/play/exploration-play-session.js');
  const access=await openWorldDocumentReleaseAccessV1();
  return {draft:playWorldFingerprint(await access.readDraft()),
   saved:JSON.parse(localStorage.getItem(explorationPlayNavigationKey(${JSON.stringify(fixture.sessionId)})))};
 })()`);
 if(after.draft!==edited.editedFingerprint||after.saved.worldFingerprint!==edited.saved.worldFingerprint)
  throw Error('Native resume overwrote author draft or changed checkpoint revision');
 console.log('GREEN native Jouer resumes after author world edit',JSON.stringify({area:resumed.areaId,position:resumed.actor}));
 // Legacy game created before immutable revisions were available. Preserve
 // its old checkpoint using only a verified previous native archive row.
 const legacy=await evaluate(`(async()=>{
  const {createBlankWorldBuilderDraft}=await import('/src/builder/world-builder-draft.js');
  const {openWorldDocumentReleaseAccessV1}=await import('/src/storage/world-document-release-access-v1.js');
  const {createNewExplorationPlay,saveExplorationPlayPosition,explorationPlayNavigationKey}=await import('/src/play/exploration-play-session.js');
  const access=await openWorldDocumentReleaseAccessV1();
  const old=createBlankWorldBuilderDraft({id:'legacy-revision-browser',width:36*28,height:24*21});
  await access.archive(old);
  const sessionId='legacy-revision-'+crypto.randomUUID();
  createNewExplorationPlay(localStorage,old,{sessionId});
  saveExplorationPlayPosition(localStorage,old,{currentAreaId:old.initialAreaId,x:300,y:200},{sessionId});
  const changed={...old,areas:old.areas.map(a=>({...a,label:'Archive changed'}))};
  await access.archive(changed,{replace:true});
  await access.saveDraft(changed,await access.readDraft());
  return {sessionId,saved:JSON.parse(localStorage.getItem(explorationPlayNavigationKey(sessionId)))};
 })()`);
 await send('Page.navigate',{url:origin+'/sculpt-lab.html?play=1&adventureSession='+legacy.sessionId+'&revision-reload=3'});
 await waitFor("location.search.includes('revision-reload=3')&&document.readyState==='complete'",'native legacy revision reload');
 const oldResume=await waitFor("(()=>{const p=window.__sculptPlayProbe?.();return p?.active&&p?.playing?p:document.body.classList.contains('sculpt-play-unavailable')?{error:document.getElementById('play-start-error-message')?.textContent}:null})()", 'native legacy archive resume');
 if(oldResume.error||oldResume.areaId!==legacy.saved.currentAreaId||!oldResume.actor||
   Math.abs(oldResume.actor.x-legacy.saved.x)>.01||Math.abs(oldResume.actor.y-legacy.saved.y)>.01)
  throw Error('Legacy revision did not restore exact position '+JSON.stringify({oldResume,legacy}));
 console.log('GREEN native legacy checkpoint recovered from previous archive row',JSON.stringify(oldResume.actor));
 // Corrupt only this disposable test profile's AUTHOR draft. The bound
 // session must still mount from its independent, validated revision.
 await evaluate(`(async()=>{
  const {WORLD_DOCUMENT_DB_NAME,WORLD_DOCUMENT_STORE_NAME}=await import('/src/storage/world-document-indexeddb-store-v1.js');
  const {WORLD_ASSEMBLER_DRAFT_KEY}=await import('/src/builder/world-assembler-handoff.js');
  await new Promise((ok,fail)=>{
   const req=indexedDB.open(WORLD_DOCUMENT_DB_NAME,1);
   req.onerror=()=>fail(req.error);
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction(WORLD_DOCUMENT_STORE_NAME,'readwrite');
    const store=tx.objectStore(WORLD_DOCUMENT_STORE_NAME),get=store.get(WORLD_ASSEMBLER_DRAFT_KEY);
    get.onsuccess=()=>{if(!get.result){tx.abort();return;}store.put({...get.result,serialized:'invalid test bytes'});};
    tx.oncomplete=()=>{db.close();ok();};tx.onabort=()=>{db.close();fail(tx.error??Error('test draft missing'));};
   };
  });
 })()`);
 await send('Page.navigate',{url:origin+'/sculpt-lab.html?play=1&adventureSession='+legacy.sessionId+'&revision-reload=4'});
 await waitFor("location.search.includes('revision-reload=4')&&document.readyState==='complete'",'bound play with corrupt author draft');
 const isolated=await waitFor("(()=>{const p=window.__sculptPlayProbe?.();return p?.active&&p?.playing?p:document.body.classList.contains('sculpt-play-unavailable')?{error:document.getElementById('play-start-error-message')?.textContent}:null})()", 'bound play independent from author draft');
 if(isolated.error||isolated.areaId!==legacy.saved.currentAreaId||
    Math.abs(isolated.actor.x-legacy.saved.x)>.01||Math.abs(isolated.actor.y-legacy.saved.y)>.01)
  throw Error('Corrupt author draft affected bound play '+JSON.stringify(isolated));
 console.log('GREEN native bound play independent from unreadable author draft',JSON.stringify(isolated.actor));
 if(exceptions.some(x=>/ReferenceError|TypeError|is not defined/.test(x)))
  throw Error('Browser runtime exception '+JSON.stringify(exceptions));
 console.log('GREEN Chromium scoped Jouer two-way Portal traversal',JSON.stringify({from:fixture.from,to:crossed.probe.areaId,back:back.probe.areaId}));
}finally{
 socket?.close();
 if(chrome&&chrome.exitCode===null&&chrome.signalCode===null){
  const gone=once(chrome,'exit');chrome.kill('SIGKILL');await gone;
 }
 server.close();
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
