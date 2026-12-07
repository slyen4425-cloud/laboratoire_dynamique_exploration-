// Real Chromium gate for PNJ authoring, dialogue, both trainer triggers and frozen V80.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';

const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json',
 '.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  const bytes=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream',
   'Cache-Control':'no-store'}).end(bytes);
 }catch{res.writeHead(404).end('missing');}
});
const chromePath=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
  .find(exe=>exe&&spawnSync('which',[exe]).status===0);
if(!chromePath)throw Error('Chromium is required for PNJ browser gate');
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const url='http://127.0.0.1:'+server.address().port+'/sculpt-lab.html';
const profile=await mkdtemp(resolve(tmpdir(),'sculpt-npc-v1-'));
let browser,socket,seq=0;
const pending=new Map(),errors=[];
function command(method,params={}){
 return new Promise((ok,fail)=>{
  const id=++seq;
  const watchdog=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout: '+method));},25000);
  pending.set(id,r=>{
   clearTimeout(watchdog);
   r.error?fail(Error('CDP '+JSON.stringify(r.error))):ok(r);
  });
  socket.send(JSON.stringify({id,method,params}));
 });
}
async function run(expression){
 const r=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
 if(r.result?.exceptionDetails)throw Error('Browser exception '+JSON.stringify(r.result.exceptionDetails).slice(0,1500));
 return r.result?.result?.value;
}
async function until(expression,label){
 for(let i=0;i<115;i++){
  let state;
  try{state=await run(expression);}catch{}
  if(state)return state;
  await sleep(120);
 }
 throw Error('Timed out waiting for '+label+'; page errors '+JSON.stringify(errors.slice(-3)));
}
try{
 browser=spawn(chromePath,['--headless=new','--no-sandbox','--disable-gpu',
  '--disable-dev-shm-usage','--disable-extensions','--no-first-run',
  '--remote-debugging-port=0','--window-size=932,430',
  '--user-data-dir='+profile,url],{stdio:['ignore','ignore','pipe']});
 const port=await new Promise((ok,fail)=>{
  let err='';
  const watchdog=setTimeout(()=>fail(Error('Browser startup '+err.slice(-600))),45000);
  browser.stderr.on('data',chunk=>{
   err+=chunk.toString();const match=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(err);
   if(match){clearTimeout(watchdog);ok(Number(match[1]));}
  });
  browser.once('error',fail);
  browser.once('exit',code=>fail(Error('Browser exited '+code)));
 });
 let target;
 for(let i=0;i<45;i++){
  const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  target=tabs.find(t=>t.type==='page'&&t.url.includes('/sculpt-lab.html'));
  if(target)break;
  await sleep(130);
 }
 if(!target)throw Error('No Sculpt editor browser tab');
 socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{
  socket.addEventListener('open',ok,{once:true});
  socket.addEventListener('error',fail,{once:true});
 });
 socket.addEventListener('message',e=>{
  const r=JSON.parse(e.data);
  if(r.method==='Runtime.exceptionThrown'){
   const issue=r.params?.exceptionDetails;
   errors.push({text:issue?.text,description:issue?.exception?.description,
     url:issue?.url,line:issue?.lineNumber,
     source:issue?.stackTrace?.callFrames?.[0]?.url});
  }
  const cb=pending.get(r.id);
  if(cb){pending.delete(r.id);cb(r);}
 });
 await command('Runtime.enable');
 await command('Page.enable');
 await until("typeof window.__sculptActorsProbe==='function' && window.__sculptActorsProbe().catalogReady",'native Actor catalog');
 const setup=await run(`(()=>{
  document.querySelector('#flat').click();
  document.querySelector('#mode-objects').click();
  document.querySelector('#actor-open').click();
  const definition=document.querySelector('#actor-definition');
  definition.value='exploration:npc:generic-v1';
  definition.dispatchEvent(new Event('change',{bubbles:true}));
  document.querySelector('#actor-npc-kind').value='trainer';
  document.querySelector('#actor-npc-name').value='Gardienne de la clairière';
  document.querySelector('#actor-npc-dialogue').value='Bonjour voyageur !\\nTrouve la clé.';
  document.querySelector('#actor-npc-movement').value='static';
  document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
  return {selection:definition.value,probe:window.__sculptActorsProbe()};
 })()`);
 if(setup.selection!=='exploration:npc:generic-v1'||!setup.probe.active)
  throw Error('NPC palette not available '+JSON.stringify(setup));
 // Place one tile east of the actual standalone navigation Spawn (3,3), not on the spawn collision footprint.
 const point=await run(`(()=>{
  const p=window.__sculptLabProbe(),rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
  const x=rect.left+p.cameraPan.x+4.5*28*p.zoom;
  // The flat terrain has canonical height 2, not zero: project its top face.
  const y=rect.top+p.cameraPan.y+(3.5*21-2*18)*p.zoom;
  return {x,y,hit:document.elementFromPoint(x,y)?.id,cell:window.__sculptLabProbe({x,y}).probedCell,probe:p};
 })()`);
 if(point.hit!=='sculpt-canvas'||point.cell?.x!==4||point.cell?.y!==3)throw Error('Native map click unavailable '+JSON.stringify(point));
 for(const type of ['mouseMoved','mousePressed','mouseReleased']){
  await command('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',clickCount:1});
 }
 await sleep(150);
 const placed=await run(`(()=>{
  document.querySelector('#scene-export').click();
  const actor=JSON.parse(document.querySelector('#json').value).actors?.[0];
  return {count:window.__sculptActorsProbe().count,actor};
 })()`);
 if(placed.count!==1||placed.actor?.npc?.kind!=='trainer'||
     !placed.actor?.npc?.dialogue.includes('Bonjour voyageur !')||
     !placed.actor?.npc?.dialogue.includes('Trouve la clé.')||
     !placed.actor?.npc?.dialogue.includes(String.fromCharCode(10)))
  throw Error('NPC placement not persisted in canonical scene '+JSON.stringify(placed));
 const modalAtCreation=await run(`({
  open:document.querySelector('#npc-authoring-dialog')?.open,
  uniqueForm:document.querySelectorAll('#actor-npc-settings').length,
  selected:window.__sculptActorsProbe().selectedId
 })`);
 if(!modalAtCreation.open||modalAtCreation.uniqueForm!==1||
    modalAtCreation.selected!==placed.actor?.id)
  throw Error('Native PNJ authoring window not opened after placement '+JSON.stringify(modalAtCreation));
 await run("document.querySelector('#npc-authoring-close').click()");
 if(await run("document.querySelector('#npc-authoring-dialog').open"))
  throw Error('Native PNJ authoring window failed to close');
 // The next tap on the same placed actor must select its details automatically
 // without requiring a mode switch or creating a duplicate Actor placement.
 for(const type of ['mouseMoved','mousePressed','mouseReleased'])
  await command('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',clickCount:1});
 await until("document.querySelector('#npc-team-creature')?.options.length>1",'official Combat creature choices');
 if(!await run("document.querySelector('#npc-authoring-dialog').open"))
  throw Error('Selecting an existing PNJ did not reopen its original settings');
 const configured=await run(`(()=>{
   const selector=document.querySelector('#npc-team-creature');
   selector.value=selector.options[1].value;
   document.querySelector('#npc-team-level').value='12';
   document.querySelector('#npc-team-add').click();
   selector.value=selector.options[2].value;
   document.querySelector('#npc-team-level').value='7';
   document.querySelector('#npc-team-add').click();
   const reward=document.querySelector('#npc-reward-currency');
   reward.value='35';
   reward.dispatchEvent(new Event('change',{bubbles:true}));
   const engagement=document.querySelector('#npc-trainer-engagement');
   const defaultEngagement=engagement.value;
   engagement.value='aggressive';
   engagement.dispatchEvent(new Event('change',{bubbles:true}));
   document.querySelector('#scene-export').click();
   const actor=JSON.parse(document.querySelector('#json').value).actors[0];
   engagement.value='offer';
   engagement.dispatchEvent(new Event('change',{bubbles:true}));
   document.querySelector('#scene-export').click();
   return {actor,offerScene:document.querySelector('#json').value,
    rows:document.querySelectorAll('.npc-team-row').length,defaultEngagement};
 })()`);
 const roster=configured.actor?.npc?.trainerRoster;
 if(!roster?.[0]?.creatureId||roster[0].level!==12||!roster[1]?.creatureId||roster[1].level!==7||
    configured.rows!==2||configured.defaultEngagement!=='offer'||
    configured.actor.npc.trainerEngagement!=='aggressive'||
    configured.actor.npc.trainerReward?.currency!==35)
  throw Error('Visual trainer team editor failed '+JSON.stringify(configured.actor));
 console.log('Native visual trainer roster:',JSON.stringify(roster));
 const updated=await run(`(()=>{
  const selected=window.__sculptActorsProbe().selectedId;
  document.querySelector('#actor-npc-kind').value='dialogue';
  const name=document.querySelector('#actor-npc-name');
  name.value='Gardienne';name.dispatchEvent(new Event('change',{bubbles:true}));
  const role=document.querySelector('#actor-npc-kind');
  role.dispatchEvent(new Event('change',{bubbles:true}));
  document.querySelector('#scene-export').click();
  return {selected,mode:document.querySelector('#actor-action').value,
    count:window.__sculptActorsProbe().count,
    actor:JSON.parse(document.querySelector('#json').value).actors?.[0]};
 })()`);
 if(!updated.selected||updated.mode!=='select'||updated.count!==1||
    updated.actor?.npc?.name!=='Gardienne'||
    updated.actor?.npc?.kind!=='dialogue'||
    updated.actor?.npc?.trainerRoster?.[0]?.level!==12)
  throw Error('NPC select/edit failed '+JSON.stringify(updated));
 await run("document.querySelector('#npc-authoring-close').click()");
 await run("document.querySelector('#npc-authoring-open').click()");
 if(!await run("document.querySelector('#npc-authoring-dialog').open"))
  throw Error('Reopening the selected PNJ from its toolbar failed');
 await run("document.querySelector('#npc-authoring-close').click()");
 // Real pointer movement must retain the same actor ID and its role without opening a modal.
 const beforeDrag=await run('window.__sculptActorsProbe()');
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y});
 await command('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',buttons:1,clickCount:1});
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x+24,y:point.y,button:'left',buttons:1});
 await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x+24,y:point.y,button:'left',buttons:0,clickCount:1});
 const afterDrag=await run(`({probe:window.__sculptActorsProbe(),modal:document.querySelector('#npc-authoring-dialog').open})`);
 if(afterDrag.modal||afterDrag.probe.count!==1||afterDrag.probe.actors[0].id!==beforeDrag.actors[0].id||afterDrag.probe.actors[0].x<=beforeDrag.actors[0].x||afterDrag.probe.undoCount!==beforeDrag.undoCount+1)
  throw Error('Native actor drag did not commit exactly one move '+JSON.stringify({beforeDrag,afterDrag}));
 await run("document.querySelector('#actor-undo').click()");
 const restored=await run('window.__sculptActorsProbe()');
 if(restored.actors[0].x!==beforeDrag.actors[0].x||restored.actors[0].y!==beforeDrag.actors[0].y)throw Error('Undo did not restore actor position');
 const removed=await run(`(()=>{
  const picker=document.querySelector('#actor-map-list');
  const grouped=Array.from(picker.querySelectorAll('optgroup')).some(group=>group.label==='Dialogue');
  picker.value=window.__sculptActorsProbe().actors[0].id;
  picker.dispatchEvent(new Event('change',{bubbles:true}));
  document.querySelector('#actor-map-remove').click();
  return {grouped,count:window.__sculptActorsProbe().count};
 })()`);
 if(!removed.grouped||removed.count!==0)throw Error('Map-local actor list/delete failed '+JSON.stringify(removed));
 await run("document.querySelector('#actor-undo').click()");
 if(await run('window.__sculptActorsProbe().actors[0].id')!==beforeDrag.actors[0].id)throw Error('Undo did not restore removed actor');
 // Tester must show the SAME authored dialogue near the navigation Spawn.
 await run("document.querySelector('#navigation-toggle').click()");
 const proximity=await run(`(()=>{
  const player=window.__sculptNavProbe().player,actor=window.__sculptActorsProbe().actors[0];
  return {player,actor,distance:player&&actor?Math.hypot(player.x-actor.x,player.y-actor.y):null};
 })()`);
 console.log('Native PNJ proximity fixture:',JSON.stringify(proximity));
 if(proximity.distance===null||proximity.distance>36)throw Error('Fixture outside close interaction range '+JSON.stringify(proximity));
 await until("document.querySelector('#npc-talk')?.hidden===false",'nearby PNJ talk button');
 const spoken=await run(`(()=>{
   document.querySelector('#npc-talk').click();
   const overlay=document.querySelector('#npc-dialogue-overlay');
   const first=document.querySelector('#npc-dialogue-text').textContent;
   document.querySelector('#npc-dialogue-next').click();
   const second=document.querySelector('#npc-dialogue-text').textContent;
   document.querySelector('#npc-dialogue-close').click();
   return {first,second,closed:overlay.hidden};
 })()`);
 if(spoken.first!=='Bonjour voyageur !'||spoken.second!=='Trouve la clé.'||!spoken.closed)
  throw Error('NPC dialogue buttons failed '+JSON.stringify(spoken));
 console.log('PNJ genuine Chromium placement/select/export/dialogue:',JSON.stringify({
  id:placed.actor.id,kind:updated.actor.npc.kind,selected:updated.selected,...spoken
 }));

 // Restore the scene authored above and use the Builder's real Tester button.
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#json').value=${JSON.stringify(configured.offerScene)};
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);
 await until("document.querySelector('#npc-talk')?.hidden===false",'nearby trainer in Tester');
 const offer=await run(`(()=>{
  document.querySelector('#npc-talk').click();
  document.querySelector('#npc-dialogue-next').click();
  return {accept:document.querySelector('#npc-dialogue-next').textContent,
    refuse:document.querySelector('#npc-dialogue-close').textContent};
 })()`);
 if(offer.accept!=='Accepter le duel'||offer.refuse!=='Refuser')
  throw Error('Tester drops the authored trainer challenge: '+JSON.stringify(offer));
 await run("document.querySelector('#npc-dialogue-close').click()");
 if(await run("Boolean(document.querySelector('.combat-overlay__frame'))"))throw Error('Refusal launched a battle');
 await run(`(()=>{
  document.querySelector('#npc-talk').click();
  document.querySelector('#npc-dialogue-next').click();
  document.querySelector('#npc-dialogue-next').click();
 })()`);
 const combatDoc="document.querySelector('.combat-overlay__frame')?.contentDocument";
 async function waitForNativeDuel(label){
  try{
   await until("Boolean("+combatDoc+"?.querySelector('[data-bridge-status][data-ready=true]'))",label);
  }catch(error){
   const status=await run(combatDoc+"?.querySelector('[data-bridge-status]')?.textContent");
   throw new Error(error.message+'; combat status '+status,{cause:error});
  }
 }
 await waitForNativeDuel('native Tester trainer fight');
 if(await run(combatDoc+".querySelectorAll('[data-enemy-reserve-member-id]:not([hidden])').length")!==1)
  throw Error('The authored second creature is missing from the Tester fight');
 const journal=await run(`(async()=>{
  const {readCombatHandoff}=await import('./src/encounters/combat-handoff-store.js');
  const snapshot=readCombatHandoff(sessionStorage)?.snapshot;
  return {source:snapshot?.source,partyRef:snapshot?.player.partyRef,
   opponents:snapshot?.opponents,reward:snapshot?.context?.trainerReward,
   storedLocally:Boolean(readCombatHandoff(localStorage))};
 })()`);
 if(journal.source!=='npc-trainer'||journal.partyRef!=='capture-party-player-v1'||journal.storedLocally||
    journal.reward?.currency!==35||journal.reward?.items?.length!==0||
    journal.opponents?.length!==roster.length||
    journal.opponents?.some((slot,index)=>slot.creatureId!==roster[index]?.creatureId||slot.level!==roster[index]?.level))
  throw Error('Tester must use the original preview party and authored trainer levels '+JSON.stringify(journal));
 await run(combatDoc+".querySelector('[data-encounter-flee]').click()");
 await until("!document.querySelector('.combat-overlay__frame')",'Tester exploration after flee');

 // Placed wild encounter through the real scene import, proximity button,
 // controller, immutable handoff and native battle. Then restore the trainer.
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#scene-export').click();
  const scene=JSON.parse(document.querySelector('#json').value);
  scene.actors[0].npc={kind:'wild',name:'Sauvage de carte',movement:{mode:'static',radius:90},
   wildCreature:{creatureId:'crea_mossback',level:20,npcInstance:{
    schema:'capture-npc-opponent-instance-v1',displayName:'Sauvage de carte',statAllocations:{health:7}}}};
  document.querySelector('#json').value=JSON.stringify(scene);
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);
 await until("!document.querySelector('#npc-talk').hidden && document.querySelector('#npc-talk').textContent.includes('Sauvage de carte')",'placed wild proximity action');
 await run("document.querySelector('#npc-talk').click()");
 await waitForNativeDuel('native placed wild Tester fight');
 const wildJournal=await run(`(async()=>{
  const {readCombatHandoff}=await import('./src/encounters/combat-handoff-store.js');
  return readCombatHandoff(sessionStorage)?.snapshot;
 })()`);
 if(wildJournal?.source!=='npc-wild'||wildJournal.context.trainerActorId||
    wildJournal.opponents.length!==1||wildJournal.opponents[0].level!==20||
    wildJournal.opponents[0].npcInstance?.statAllocations?.health!==7||
    !wildJournal.context.wildActorId)
  throw Error('Placed wild encounter lost its native contract '+JSON.stringify(wildJournal));
 await run(combatDoc+".querySelector('[data-encounter-flee]').click()");
 await until("!document.querySelector('.combat-overlay__frame')",'Tester exploration after wild flee');
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#json').value=${JSON.stringify(configured.offerScene)};
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);

 // Aggressive wild uses native contact and cannot immediately relaunch after flee.
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#scene-export').click();
  const scene=JSON.parse(document.querySelector('#json').value);
  scene.actors[0].npc={kind:'wild',name:'Sauvage agressif',movement:{mode:'static',radius:90},
   wildCreature:{creatureId:'crea_mossback',level:20},
   wildBehavior:{mode:'aggressive',detectionRadius:100,disengageRadius:180,returnHome:true,cooldownSeconds:5}};
  document.querySelector('#json').value=JSON.stringify(scene);
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);
 await waitForNativeDuel('aggressive placed wild detects player without click');
 await run(combatDoc+".querySelector('[data-encounter-flee]').click()");
 await until("!document.querySelector('.combat-overlay__frame')",'return from aggressive wild');
 const cooldown=await run("window.__sculptNpcWanderProbe().runtime[0]");
 if(!(cooldown.cooldown>0))throw Error('Wild cooldown not retained on return');
 await new Promise(resolve=>setTimeout(resolve,800));
 if(await run("Boolean(document.querySelector('.combat-overlay__frame'))"))throw Error('Wild battle relaunched during cooldown');
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#json').value=${JSON.stringify(configured.offerScene)};
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);

 // Same placed actor and real Tester: the fearful creature moves away
 // rather than opening a combat, without changing its saved anchor.
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#scene-export').click();
  const scene=JSON.parse(document.querySelector('#json').value);
  scene.actors[0].npc={kind:'wild',name:'Sauvage craintif',movement:{mode:'static',radius:90},
   wildCreature:{creatureId:'crea_mossback',level:20},
   wildBehavior:{mode:'flee',detectionRadius:100,disengageRadius:180,returnHome:true,cooldownSeconds:5}};
  document.querySelector('#json').value=JSON.stringify(scene);
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);
 const escaping=await until(`(()=>{
  const a=window.__sculptNpcWanderProbe?.().runtime?.[0];
  return a?.fleeing&&Math.hypot(a.x-a.anchorX,a.y-a.anchorY)>3?a:null;
 })()`,'fearful wild retreats in the native Tester');
 if(Math.hypot(escaping.x-escaping.anchorX,escaping.y-escaping.anchorY)>180.001||
    await run("Boolean(document.querySelector('.combat-overlay__frame'))"))
  throw Error('Fearful wild escaped its territory or automatically attacked');
 await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#json').value=${JSON.stringify(configured.offerScene)};
  document.querySelector('#import').click();
  document.querySelector('#navigation-toggle').click();
 })()`);

 // Validate a WALKING NPC in the actual 2.5D editor/Tester. Never
 // persist its runtime x/y: returning to editor must restore the anchor.
 const roamingAuthored=await run(`(()=>{
  document.querySelector('#navigation-toggle').click();
  document.querySelector('#scene-export').click();
  const scene=JSON.parse(document.querySelector('#json').value);
  scene.actors[0].x=285;scene.actors[0].y=185;
  scene.actors[0].npc.movement={mode:'wander',radius:85};
  document.querySelector('#json').value=JSON.stringify(scene);
  document.querySelector('#import').click();
  document.querySelector('#scene-export').click();
  return JSON.parse(document.querySelector('#json').value).actors[0];
 })()`);
 if(roamingAuthored.x!==285||roamingAuthored.y!==185||
    roamingAuthored.npc.movement.mode!=='wander')
  throw Error('Wandering NPC authoring lost the canonical anchor');
 await run("document.querySelector('#navigation-toggle').click()");
 await until("window.__sculptNpcWanderProbe?.().active && window.__sculptNpcWanderProbe().count===1",
  'native NPC wandering runtime mounted in Tester');
 const walking=await until(`(()=>{
  const actor=window.__sculptNpcWanderProbe?.().runtime?.[0];
  if(!actor||Math.hypot(actor.x-285,actor.y-185)<3)return null;
  return actor;
 })()`,'NPC physically walking on the native collision map');
 if(Math.hypot(walking.x-285,walking.y-185)>85.01)
  throw Error('Walking NPC exceeded the authored radius '+JSON.stringify(walking));
 await run("document.querySelector('#navigation-toggle').click()");
 const unchanged=await run(`(()=>{
  document.querySelector('#scene-export').click();
  return {actor:JSON.parse(document.querySelector('#json').value).actors[0],
   running:window.__sculptNpcWanderProbe?.().count};
 })()`);
 if(unchanged.actor.x!==285||unchanged.actor.y!==185||
    unchanged.actor.npc.movement.radius!==85||unchanged.running!==0)
  throw Error('Tester wandering mutated the stored WorldArea '+JSON.stringify(unchanged));
 console.log('GREEN native Chromium PNJ errance Tester: collision, radius, immutable author anchor');

 // Play the same authored dresseur in a saved WorldDocument via World Builder → Jouer.
 await run(`(async()=>{
  const [{createBlankWorldBuilderDraft},{openWorldDocumentReleaseAccessV1}]=await Promise.all([
   import('./src/builder/world-builder-draft.js'),import('./src/storage/world-document-release-access-v1.js')
  ]);
  const world=createBlankWorldBuilderDraft({id:'world-test-dresseur',width:36*28,height:24*21});
  const area=world.areas.find(entry=>entry.id===world.initialAreaId);
  const spawn=area.spawns.find(entry=>entry.id===world.initialSpawnId);
  area.actors.push({...${JSON.stringify(configured.actor)},x:spawn.x+20,y:spawn.y});
  area.actors.push({...${JSON.stringify(configured.actor)},id:'wild-play-smoke',x:spawn.x+30,y:spawn.y,
   npc:{kind:'wild',name:'Sauvage Jouer',movement:{mode:'static',radius:90},
    wildCreature:{creatureId:'crea_mossback',level:20,npcInstance:{schema:'capture-npc-opponent-instance-v1',displayName:'Sauvage Jouer',statAllocations:{health:7}}}}});
  const access=await openWorldDocumentReleaseAccessV1();await access.saveDraft(world,await access.readDraft());
 })()`);
 await command('Page.navigate',{url:new URL('/world-assembler.html',url).href});
 await until("location.pathname.endsWith('/world-assembler.html') && document.querySelector('#world-play-open')",'World Builder play entry');
 await run("document.querySelector('#world-play-open').click()");
 await until("location.pathname.endsWith('/play.html') && document.querySelector('#play-new')?.disabled===false",'World Builder new game');
 await run("document.querySelector('#play-new').click()");
 await until("window.__sculptPlayProbe?.().active",'saved world loaded for play');
 const right={key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39};
 await command('Input.dispatchKeyEvent',{type:'keyDown',...right});
 try{
  await waitForNativeDuel('aggressive trainer on first movement within range');
 }finally{await command('Input.dispatchKeyEvent',{type:'keyUp',...right});}
 if(await run("document.querySelector('#npc-dialogue-overlay').hidden")!==true)
  throw Error('Aggressive trainer opened dialogue before battle');
 await run(combatDoc+".querySelector('[data-encounter-flee]').click()");
 await until("!document.querySelector('.combat-overlay__frame') && window.__sculptPlayProbe().active",'saved world after native trainer fight');
 await until("!document.querySelector('#npc-talk').hidden && document.querySelector('#npc-talk').textContent.includes('Sauvage Jouer')",'placed wild in standalone Jouer');
 await run("document.querySelector('#npc-talk').click()");
 await waitForNativeDuel('native placed wild in standalone Jouer');
 await run(combatDoc+".querySelector('[data-encounter-flee]').click()");
 await until("!document.querySelector('.combat-overlay__frame') && window.__sculptPlayProbe().active",'saved world after native wild fight');
 console.log('Native dresseur and wild battles validated from Tester and World Builder play');

 await command('Page.navigate',{url:new URL('/sculpt-lab-v80.html',url).href});
 await until("typeof window.__sculptLabProbe==='function' && document.querySelector('#sculpt-canvas')?.width>0",'frozen V80 startup');
 const legacy=await run(`({
  dimensions:[window.__sculptLabProbe().width,window.__sculptLabProbe().height],
  unchangedMarkup:!document.querySelector('#actor-npc-kind')&&!document.querySelector('#npc-talk')
 })`);
 if(legacy.dimensions[0]!==36||legacy.dimensions[1]!==24||!legacy.unchangedMarkup)
  throw Error('Frozen V80 incompatibility '+JSON.stringify(legacy));
 if(errors.length)throw Error('Runtime browser errors '+JSON.stringify(errors.slice(-5)));
 console.log('Frozen V80 boots with shared actor engine unchanged:',JSON.stringify(legacy));
}finally{
 socket?.close();
 // Chromium can keep writing its profile for a moment after receiving
 // SIGTERM. Wait for real process exit before deleting the test directory;
 // a successful end-to-end browser test must never fail on an fs race.
 if(browser&&browser.exitCode===null&&browser.signalCode===null){
  const exited=once(browser,'exit').catch(()=>{});
  browser.kill('SIGKILL');
  await Promise.race([exited,sleep(4500)]);
 }
 await rm(profile,{recursive:true,force:true,maxRetries:8,retryDelay:150});
 await new Promise(ok=>server.close(ok));
}
