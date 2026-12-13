// Native Chromium gate for the actual NPC editor: PNG -> IndexedDB ->
// same MapActorRenderer canvas -> reload and same stable actor definition ID.
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';

const root=process.cwd(),mime={'.html':'text/html','.js':'text/javascript',
 '.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  const bytes=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream',
   'Cache-Control':'no-store'}).end(bytes);
 }catch{res.writeHead(404).end('absent');}
});
const chromePath=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
 .find(binary=>binary&&spawnSync('which',[binary]).status===0);
if(!chromePath)throw new Error('Chromium requis pour le gate navigateur PNJ');
await new Promise((done,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',done);});
const profile=await mkdtemp(resolve(tmpdir(),'gensrpg-npc-editor-'));
const base='http://127.0.0.1:'+server.address().port;
let chrome=null,ws=null;
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
try{
 chrome=spawn(chromePath,['--headless=new','--no-sandbox','--disable-gpu',
   '--disable-dev-shm-usage','--no-first-run','--disable-extensions',
   '--remote-debugging-port=0','--user-data-dir='+profile,
   '--window-size=932,430',base+'/npc-editor.html'],{
     stdio:['ignore','ignore','pipe'],detached:true});
 let stderr='',port=null;
 await new Promise((done,fail)=>{
  const timer=setTimeout(()=>fail(Error('Chromium CDP timeout '+stderr.slice(-500))),35000);
  chrome.stderr.on('data',chunk=>{
   stderr+=chunk.toString();
   const match=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr);
   if(match){clearTimeout(timer);port=Number(match[1]);done();}
  });
  chrome.once('error',fail);
  chrome.once('exit',code=>fail(Error('Chromium terminé '+code)));
 });
 let tab=null;
 for(let i=0;i<60;i++){
  const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  tab=tabs.find(t=>t.type==='page'&&t.url.includes('/npc-editor.html'));
  if(tab)break;await sleep(150);
 }
 if(!tab)throw Error('Onglet PNJ inaccessible');
 ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((done,fail)=>{
  ws.addEventListener('open',done,{once:true});
  ws.addEventListener('error',fail,{once:true});
 });
 let seq=0;const pending=new Map();
 ws.addEventListener('message',event=>{
  const data=JSON.parse(event.data),cb=pending.get(data.id);
  if(cb){pending.delete(data.id);cb(data);}
 });
 const evaluate=expression=>new Promise((done,fail)=>{
  const id=++seq,timer=setTimeout(()=>{
   pending.delete(id);fail(Error('CDP timeout '+expression.slice(0,140)));
  },60000);
  pending.set(id,payload=>{
   clearTimeout(timer);
   if(payload.error||payload.result?.exceptionDetails)
    fail(Error('Browser error '+JSON.stringify(payload).slice(0,1400)));
   else done(payload.result?.result?.value);
  });
  ws.send(JSON.stringify({id,method:'Runtime.evaluate',
   params:{expression,returnByValue:true,awaitPromise:true}}));
 });
 let ready=false;
 for(let i=0;i<90;i++){
  ready=await evaluate("!!document.getElementById('npc-name') && !!document.getElementById('npc-canvas') && document.getElementById('npc-count')?.textContent!=='Lecture…' && document.getElementById('npc-status')?.textContent.startsWith('Crée un PNJ')");
  if(ready)break;await sleep(150);
 }
 if(!ready)throw Error('Éditeur PNJ DOM indisponible');
 const created=await evaluate(`(async()=>{
  const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
  const c=document.createElement('canvas');c.width=96;c.height=128;
  const g=c.getContext('2d');g.clearRect(0,0,96,128);
  g.fillStyle='#65c5bc';g.fillRect(28,12,38,64);
  g.fillStyle='#153e50';g.fillRect(25,76,44,46);
  const png=await new Promise(ok=>c.toBlob(ok,'image/png'));
  const file=new File([png],'test-npc.png',{type:'image/png'});
  const list=new DataTransfer();list.items.add(file);
  document.querySelector('#npc-image').files=list.files;
  document.querySelector('#npc-name').value='PNJ navigateur CI';
  document.querySelector('#npc-dialogue').value='Bonjour depuis Chromium';
  document.querySelector('#npc-role').value='villager';
  document.querySelector('#npc-save').click();
  let option=null;
  for(let i=0;i<90;i++){
   option=[...document.querySelector('#npc-saved').options]
    .find(opt=>opt.textContent.includes('PNJ navigateur CI'));
   if(option&&document.querySelector('#npc-status').textContent.includes('enregistré'))break;
   await delay(150);
  }
  if(!option)throw Error('Le PNJ n’a pas été enregistré dans IndexedDB : '+JSON.stringify({status:document.querySelector('#npc-status').textContent,count:document.querySelector('#npc-count').textContent,form:document.querySelector('#npc-name').value,files:document.querySelector('#npc-image').files.length,options:[...document.querySelector('#npc-saved').options].map(o=>o.textContent)}));
  for(let i=0;i<90;i++){
   const p=document.querySelector('#npc-canvas').getContext('2d',{willReadFrequently:true})
    .getImageData(0,0,440,220).data;
   let colored=0;
   for(let x=0;x<p.length;x+=4)if(p[x+1]>140&&p[x]>65)colored++;
   if(colored>200)return {id:option.value,colored,count:document.querySelector('#npc-saved').options.length};
   await delay(120);
  }
  throw Error('Aucun vrai pixel PNJ peint par le MapActorRenderer');
 })()`);
 if(!/^npc\.user\.[a-f0-9-]{36}$/.test(created?.id)||created.colored<200)
  throw Error('Création ou affichage PNJ invalide : '+JSON.stringify(created));
 // The old document already contains the saved ID/name. Do not mistake
 // that document for the restored editor while navigation is in flight.
 const oldDocument=await evaluate("window.__npcEditorReloadMarker=crypto.randomUUID()");
 const reloaded=await evaluate(`(async()=>{
   location.search='?edit='+encodeURIComponent(${JSON.stringify(created.id)});
   return true;
 })()`);
 if(!reloaded)throw Error('Impossible de recharger l’éditeur PNJ');
 let persisted=null;
 for(let i=0;i<90;i++){
  try{
   persisted=await evaluate(`({
    newDocument:window.__npcEditorReloadMarker!==${JSON.stringify(oldDocument)},
    correctUrl:new URLSearchParams(location.search).get('edit')===${JSON.stringify(created.id)},
    ready:document.readyState==='complete',
    loaded:document.querySelector('#npc-saved')?.value,
    name:document.querySelector('#npc-name')?.value,
    dialogue:document.querySelector('#npc-dialogue')?.value,
    preview:document.querySelector('#npc-status')?.textContent
   })`);
  }catch{}
  if(persisted?.newDocument&&persisted.correctUrl&&persisted.ready&&persisted.loaded===created.id&&persisted.name==='PNJ navigateur CI'&&persisted.dialogue==='Bonjour depuis Chromium')break;
  await sleep(180);
 }
 if(!persisted?.newDocument||!persisted.correctUrl||!persisted.ready||persisted.loaded!==created.id||persisted.name!=='PNJ navigateur CI'||persisted.dialogue!=='Bonjour depuis Chromium')
  throw Error('La fiche PNJ ne survit pas au rechargement : '+JSON.stringify(persisted));
 // Real visual gallery: saved PNG reused by a new PNJ, original unmodified.
 const reuse=await evaluate("(async()=>{\n  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));\n  const details=document.querySelector('#npc-visual-library');\n  if(!details)throw Error('Galerie de visuels introuvable');\n  details.open=true;\n  document.querySelector('[data-npc-visual-tab=\"npc\"]').click();\n  let choose=null;\n  for(let i=0;i<90;i++){\n   choose=[...document.querySelectorAll('#npc-visual-cards .npc-visual-card')]\n    .find(card=>card.querySelector('strong')?.textContent==='PNJ navigateur CI')\n    ?.querySelector('button');\n   if(choose)break;\n   await delay(120);\n  }\n  if(!choose)throw Error('Modèle PNJ absent de la bibliothèque : '+JSON.stringify({status:document.querySelector('#npc-visual-library-status').textContent,open:details.open,url:location.href,ready:document.readyState,tab:document.querySelector('[data-npc-visual-tab=\"npc\"]')?.getAttribute('aria-selected'),cards:[...document.querySelectorAll('#npc-visual-cards strong')].map(e=>e.textContent)}));\n  document.querySelector('#npc-new').click();\n  for(let i=0;i<50;i++){\n   if(!document.querySelector('#npc-name').value)break;\n   await delay(100);\n  }\n  choose.click();\n  let selected=false;\n  for(let i=0;i<50;i++){\n   if(document.querySelector('#npc-visual-library-status').textContent.includes('Visuel chargé')){\n    selected=true;break;\n   }\n   await delay(140);\n  }\n  if(!selected)throw Error('Sélection du visuel PNJ échouée : '+\n   document.querySelector('#npc-visual-library-status').textContent);\n  document.querySelector('#npc-name').value='Gardien personnalisé';\n  document.querySelector('#npc-save').click();\n  for(let i=0;i<90;i++){\n   const options=[...document.querySelector('#npc-saved').options];\n   if(options.some(o=>o.textContent.includes('Gardien personnalisé'))&&\n      document.querySelector('#npc-status').textContent.includes('enregistré'))\n     break;\n   await delay(120);\n  }\n  const options=[...document.querySelector('#npc-saved').options];\n  const original=options.find(o=>o.textContent.includes('PNJ navigateur CI'));\n  const copy=options.find(o=>o.textContent.includes('Gardien personnalisé'));\n  if(!original||!copy||original.value===copy.value)\n   throw Error('Le visuel réutilisé a modifié ou remplacé la fiche source');\n  return {original:original.value,copy:copy.value,count:options.length};\n})()");
 if(!reuse?.copy||reuse.original!==created.id)
  throw Error('Reprise et renommage d’un visuel existant invalides : '+JSON.stringify(reuse));
 if(process.env.NPC_WILD_AUTHORING==='1'){
  // The integration job stages the actual official Combat bundle. Exercise
  // the shared form through its public controls; no mock or seeded stats.
  const wild=await evaluate(`(async()=>{
   const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
   const $=s=>document.querySelector(s);
   const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));};
   change($('#npc-role'),'wild');
   $('#npc-wild-config').open=true;
   let selected=false;
   for(let attempt=0;attempt<90&&!selected;attempt++){
    for(const option of [...$('#npc-wild-choice').options].filter(o=>o.value)){
     change($('#npc-wild-choice'),option.value);
     if($('#npc-wild-instance .npc-combat-stats input')&&
        $('#npc-wild-instance .npc-combat-skills input')){selected=true;break;}
    }
    if(!selected)await delay(150);
   }
   if(!selected)throw Error('Le catalogue Combat réel ne fournit pas de formulaire sauvage');
   const species=$('#npc-wild-choice').value;
   $('#npc-wild-instance details').open=true;
   change($('#npc-wild-instance input[type=text]'),'Sauvage CI');
   const stat=$('#npc-wild-instance .npc-combat-stats input');
   change(stat,'7');
   const checks=[...document.querySelectorAll('#npc-wild-instance .npc-combat-skills input')];
   if(checks.length>1){checks.at(-1).checked=false;checks.at(-1).dispatchEvent(new Event('change',{bubbles:true}));}
   const wanted=[...document.querySelectorAll('#npc-wild-instance .npc-combat-skills input:checked')].map(el=>el.value);
   change($('#npc-wild-behavior select'),'aggressive');
   const behaviorInputs=[...document.querySelectorAll('#npc-wild-behavior input[type=number]')];
   change(behaviorInputs[0],'85');change(behaviorInputs[1],'150');change(behaviorInputs[2],'12');
   $('#npc-wild-behavior input[type=checkbox]').checked=false;
   $('#npc-wild-behavior input[type=checkbox]').dispatchEvent(new Event('change',{bubbles:true}));
   $('#npc-save').click();
   const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
   const store=createUserNpcStoreV1();
   let saved=null;
   for(let attempt=0;attempt<90;attempt++){
    saved=await store.get(${JSON.stringify(reuse.copy)});
    if(saved?.npc?.wildCreature?.npcInstance?.displayName==='Sauvage CI'&&!$('#npc-save').disabled)break;
    await delay(120);
   }
   const behavior=saved?.npc?.wildBehavior;
   if(behavior?.mode!=='aggressive'||behavior.detectionRadius!==85||behavior.disengageRadius!==150||behavior.cooldownSeconds!==12||behavior.returnHome!==false)
    throw Error('Comportement sauvage non enregistré : '+JSON.stringify(behavior));
   const slot=saved?.npc?.wildCreature;
   if(slot?.creatureId!==species||slot?.npcInstance?.displayName!=='Sauvage CI'||
      !Object.values(slot.npcInstance.statAllocations??{}).includes(7)||
      (checks.length>1&&JSON.stringify(slot.npcInstance.skillIds)!==JSON.stringify(wanted)))
    throw Error('Overrides sauvages non enregistrés : '+JSON.stringify(slot));
   return {species,statLabel:stat.getAttribute('aria-label')};
  })()`);
  await evaluate(`location.search='?edit='+encodeURIComponent(${JSON.stringify(reuse.copy)});true`);
  let restored=false;
  for(let attempt=0;attempt<90;attempt++){
   try{
    restored=await evaluate(`document.querySelector('#npc-wild-choice')?.value===${JSON.stringify(wild.species)}&&
      document.querySelector('#npc-wild-instance input[type=text]')?.value==='Sauvage CI'&&
      document.querySelector('#npc-wild-behavior select')?.value==='aggressive'&&
      [...document.querySelectorAll('#npc-wild-behavior input[type=number]')].map(el=>el.value).join(',')==='85,150,12'&&
      document.querySelector('#npc-wild-behavior input[type=checkbox]')?.checked===false&&
      [...document.querySelectorAll('#npc-wild-instance .npc-combat-stats input')].some(el=>el.getAttribute('aria-label')===${JSON.stringify(wild.statLabel)}&&el.value==='7')`);
   }catch{}
   if(restored)break;
   await sleep(150);
  }
  if(!restored)throw Error('Les réglages sauvages ne survivent pas à la réouverture du vrai éditeur');
 }

 if(process.env.NPC_ANIMAL_AUTHORING==='1'){
  const animal=await evaluate(`(async()=>{
   const $=s=>document.querySelector(s),delay=ms=>new Promise(ok=>setTimeout(ok,ms));
   $('#npc-new').click();
   for(let i=0;i<80&&$('#npc-name').value;i++)await delay(100);
   $('#npc-visual-library').open=true;
   $('[data-npc-visual-tab="animal"]').click();
   let button;
   for(let i=0;i<100;i++){
    button=[...document.querySelectorAll('#npc-visual-cards .npc-visual-card')].find(c=>c.querySelector('strong')?.textContent==='Poule')?.querySelector('button');
    if(button)break;await delay(100);
   }
   if(!button)throw Error('Poule absente du vrai catalogue Animaux');
   button.click();
   for(let i=0;i<160;i++){
    if($('#npc-visual-library-status').textContent.includes('Visuel chargé'))break;
    await delay(120);
   }
   if($('#npc-mode').value!=='directions'||$('#npc-fps').value!=='8'||
      !$('#npc-visual-library-status').textContent.includes('Visuel chargé'))
    throw Error('Les huit animations de la poule ne sont pas chargées : '+$('#npc-visual-library-status').textContent);
   $('#npc-name').value='Poule CI';
   $('#npc-movement').value='wander';
   $('#npc-save').click();
   const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
   const store=createUserNpcStoreV1();
   let record;
   for(let i=0;i<120;i++){
    record=(await store.list()).find(r=>r.name==='Poule CI');
    if(record&&!$('#npc-save').disabled&&$('#npc-status').textContent.includes('enregistré'))break;
    await delay(100);
   }
   const expected={N:6,NE:6,E:6,SE:5,S:6,SW:5,W:6,NW:6};
   if(!record||record.assets.length!==47||record.mapVisual.animation.framesPerSecond!==8||
     Object.entries(expected).some(([d,n])=>record.mapVisual.animation.directions[d].length!==n))
    throw Error('Enregistrement incomplet des 46 PNG');
   const catalog=(await(await fetch('assets/exploration/actors/animals/catalog.json')).json()).animals.find(x=>x.slug==='poule');
   const actual=new Map(record.assets.map(a=>[a.id,a]));
   for(const [d,refs] of Object.entries(record.mapVisual.animation.directions)){
    for(let i=0;i<refs.length;i++){
     const bytes=await actual.get(refs[i]).blob.arrayBuffer();
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
     if(hash!==catalog.hashes[catalog.directions[d][i]])throw Error('Sprite enregistré altéré '+d+'/'+i);
    }
   }
   // Exercise actual native movement, not only the manually selected preview direction.
   const {createNpcWanderRuntimeV1}=await import('./src/actors/npc-wander-runtime-v1.js');
   const {stepMovement}=await import('./src/core/movement.js');
   const {createPlacedMapActorView}=await import('./src/actors/placed-map-actor-view.js');
   const {createMapActorRenderer,mapActorCompassDirectionV1}=await import('./src/render/map-actor-renderer.js');
   const {normalizeMapActorNpcSettingsV1}=await import('./src/actors/map-actor-npc-settings-v1.js');
   const map={width:610,height:455,objects:[],obstacles:[],walls:[]};
   const cvs=document.createElement('canvas');cvs.width=160;cvs.height=160;
   const canvasCtx=cvs.getContext('2d');
   const rendered={};
   for(const [d,dx,dy] of [['N',0,-1],['NE',1,-1],['E',1,0],['SE',1,1],['S',0,1],['SW',-1,1],['W',-1,0],['NW',-1,-1]]){
    const refs=record.mapVisual.animation.directions[d];
    const bitmaps=new Map();
    for(const id of refs)bitmaps.set(id,await createImageBitmap(actual.get(id).blob));
    try{
     const actor={id:record.id,actorDefinitionId:record.id,x:300,y:220,facingX:1,
      npc:normalizeMapActorNpcSettingsV1({...record.npc,movement:{mode:'once',speed:40,waitSeconds:.2,points:[{x:dx*40,y:dy*40}]}})};
     const runtime=createNpcWanderRuntimeV1({move:stepMovement});runtime.reset([actor]);
     let selectedRef=null;
     const renderer=createMapActorRenderer({preparedVisuals:{get(id){
      selectedRef=id;const source=bitmaps.get(id);
      if(!source)throw Error('Mauvais sprite directionnel '+d+' : '+id);
      return {source,aspectRatio:source.width/source.height,anchor:{x:.5,y:.96}};
     }}});
     const seen=new Set();let stopped=false;
     for(let frame=0;frame<100;frame++){
      runtime.step({actors:[actor],world:map,elapsedSeconds:.1});
      const view=createPlacedMapActorView(runtime.project([actor])[0],()=>record);
      if(view.moving){
       if(mapActorCompassDirectionV1(view)!==d)throw Error('Direction réelle incorrecte '+d);
       canvasCtx.clearRect(0,0,160,160);
       renderer.draw(canvasCtx,{camera:{x:view.x-80,y:view.y-120},actors:[view],timeSeconds:frame*.1});
       if(!refs.includes(selectedRef))throw Error('Animation incorrecte '+d);
       seen.add(selectedRef);
      }else if(seen.size){
       if(mapActorCompassDirectionV1(view)!==d)throw Error('Orientation perdue au repos '+d);
       renderer.draw(canvasCtx,{camera:{x:view.x-80,y:view.y-120},actors:[view],timeSeconds:frame*.1});
       if(selectedRef!==refs[0])throw Error('Mauvais repos '+d);
       stopped=true;break;
      }
     }
     if(seen.size<2||!stopped)throw Error('Marche/repose non validée '+d+' '+seen.size);
     rendered[d]=seen.size;
    }finally{for(const image of bitmaps.values())image.close();}
   }
   return {id:record.id,expected,rendered};
  })()`);
  await evaluate(`location.search='?edit='+encodeURIComponent(${JSON.stringify(animal.id)});true`);
  let loaded=false;
  for(let i=0;i<120;i++){
   try{loaded=await evaluate(`document.querySelector('#npc-saved')?.value===${JSON.stringify(animal.id)}&&document.querySelector('#npc-name')?.value==='Poule CI'&&document.querySelector('#npc-mode')?.value==='directions'`);}catch{}
   if(loaded)break;await sleep(150);
  }
  if(!loaded)throw Error('La poule ne survit pas à la réouverture');
  const played=await evaluate(`(async()=>{
   const $=s=>document.querySelector(s);
   $('#npc-preview-direction').value='SE';
   $('#npc-preview-direction').dispatchEvent(new Event('change'));
   $('#npc-preview-walk').click();
   const seen=new Set(),c=$('#npc-canvas'),ctx=c.getContext('2d');
   for(let i=0;i<12;i++){
    await new Promise(ok=>setTimeout(ok,100));
    const a=ctx.getImageData(0,0,c.width,c.height).data;
    let h=2166136261;
    for(let k=0;k<a.length;k++)h=Math.imul(h^a[k],16777619);
    seen.add(h>>>0);
   }
   return seen.size;
  })()`);
  if(played<2)throw Error('Aucun changement de pixels pendant la marche SE');
  console.log('PNJ ANIMAL GREEN: 46 PNG authentiques, 8 directions en mouvement natif et repos, IndexedDB et vraie boucle SE',animal.rendered,played);
 }
 // Select a real official champion in a new form, without importing any file.
 const champion=await evaluate(`(async()=>{
  const $=s=>document.querySelector(s),delay=ms=>new Promise(ok=>setTimeout(ok,ms));
  $('#npc-new').click();
  for(let i=0;i<90&&$('#npc-name').value;i++)await delay(100);
  $('#npc-visual-library').open=true;
  $('[data-npc-visual-tab="champion"]').click();
  let button;
  for(let i=0;i<90;i++){
   button=[...document.querySelectorAll('#npc-visual-cards .npc-visual-card')].find(c=>c.querySelector('strong')?.textContent==='Champion · Glace')?.querySelector('button');
   if(button)break;await delay(120);
  }
  if(!button)throw Error('Champion officiel absent');
  button.click();
  for(let i=0;i<90&&!$('#npc-visual-library-status').textContent.includes('Visuel chargé');i++)await delay(120);
  if(!$('#npc-visual-library-status').textContent.includes('Visuel chargé')||$('#npc-mode').value!=='image'||$('#npc-portrait-preview').hidden)
   throw Error('Modèle ou portrait champion absent : '+$('#npc-visual-library-status').textContent);
  if($('#npc-image').files.length||$('#npc-portrait').files.length)throw Error('Import manuel inattendu');
  $('#npc-name').value='Champion Glace CI';
  $('#npc-dialogue').value='Défi de glace';
  $('#npc-height').value='80';
  $('#npc-save').click();
  const {createUserNpcStoreV1}=await import('./src/storage/user-npc-store-v1.js');
  const store=createUserNpcStoreV1();
  let record;
  for(let i=0;i<90;i++){
   record=(await store.list()).find(r=>r.name==='Champion Glace CI');
   if(record&&!$('#npc-save').disabled)break;
   await delay(120);
  }
  if(!record||record.assets.length!==2||record.mapVisual.animation.mode!=='image'||record.mapVisual.targetHeight!==80||record.npc.dialogue!=='Défi de glace')throw Error('Sauvegarde champion invalide : '+$('#npc-status').textContent);
  const bytes=await(await fetch('assets/exploration/actors/champions/champion_arene_glace.png')).arrayBuffer();
  const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).join(',');
  const expected=await hash(bytes);
  for(const a of record.assets)if(await hash(await a.blob.arrayBuffer())!==expected)throw Error('Image champion altérée '+a.id);
  return {id:record.id,role:record.role};
 })()`);
 await evaluate(`location.search='?edit='+encodeURIComponent(${JSON.stringify(champion.id)});true`);
 let championRestored=false;
 for(let i=0;i<90;i++){
  try{championRestored=await evaluate(`document.querySelector('#npc-saved')?.value===${JSON.stringify(champion.id)}&&document.querySelector('#npc-name')?.value==='Champion Glace CI'&&document.querySelector('#npc-mode')?.value==='image'&&!document.querySelector('#npc-portrait-preview')?.hidden&&document.querySelector('#npc-height')?.value==='80'`);}catch{}
  if(championRestored)break;await sleep(150);
 }
 if(!championRestored)throw Error('Champion non restauré après rechargement');
 console.log('PNJ CHAMPION GREEN: official PNG map + portrait, saved without manual import and reopened',champion);
 // Screenshot is captured from the REAL Chromium page, never rendered by a mock.
 await mkdir('artifacts',{recursive:true});
 const shot=await new Promise((done,fail)=>{
  const id=++seq,timer=setTimeout(()=>{pending.delete(id);fail(Error('Screenshot CDP timeout'));},20000);
  pending.set(id,result=>{
   clearTimeout(timer);
   if(result.error)fail(Error(JSON.stringify(result.error)));
   else done(result);
  });
  ws.send(JSON.stringify({id,method:'Page.captureScreenshot',
   params:{format:'png',captureBeyondViewport:false}}));
 });
 await writeFile('artifacts/npc-editor-real-preview.png',Buffer.from(shot.result.data,'base64'));
 process.stdout.write('PNJ BROWSER GREEN : '+JSON.stringify({created,persisted})+'\n');
}finally{
 ws?.close();
 if(chrome?.pid){try{process.kill(-chrome.pid,'SIGTERM');}catch{chrome.kill('SIGTERM');}}
 await Promise.race([chrome?once(chrome,'exit').catch(()=>{}):Promise.resolve(),sleep(2000)]);
 await new Promise(done=>server.close(done));
 await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150});
}
