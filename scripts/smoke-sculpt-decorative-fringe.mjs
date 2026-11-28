import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';

// Independent real-browser acceptance for the original 36x24 map plus
// an eight-cell decorative ring, not a second exploration engine.
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try{
    const file=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
  }catch{res.writeHead(404).end('missing');}
});
const chromeBin=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
  .find(x=>x&&spawnSync('which',[x]).status===0);
if(!chromeBin)throw Error('Chromium required');
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const url='http://127.0.0.1:'+server.address().port;
const profile=await mkdtemp(resolve(tmpdir(),'sculpt-fringe-smoke-'));
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
let chrome,socket,sequence=0,chromeClosed;
const pending=new Map();
try{
  chrome=spawn(chromeBin,['--headless=new','--no-sandbox','--disable-gpu',
    '--disable-dev-shm-usage','--no-first-run','--disable-extensions',
    '--remote-debugging-port=0','--window-size=1400,900',
    '--user-data-dir='+profile,url+'/sculpt-lab.html'],{stdio:['ignore','ignore','pipe'],detached:process.platform!=='win32'});
  chromeClosed=new Promise(resolve=>chrome.once('close',resolve));
  const port=await new Promise((ok,fail)=>{
    let log='';const timer=setTimeout(()=>fail(Error('Chrome startup: '+log.slice(-250))),45000);
    chrome.stderr.on('data',chunk=>{
      log+=chunk.toString();
      const found=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(log);
      if(found){clearTimeout(timer);ok(Number(found[1]));}
    });
    chrome.once('error',fail);
    chrome.once('exit',code=>fail(Error('Chrome exit '+code)));
  });
  let target=null;
  for(let i=0;i<50;i++){
    const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
    target=tabs.find(t=>t.type==='page'&&t.url.includes('sculpt-lab.html'));
    if(target)break;
    await sleep(130);
  }
  if(!target)throw Error('No browser tab');
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{
    socket.addEventListener('open',ok,{once:true});
    socket.addEventListener('error',fail,{once:true});
  });
  socket.addEventListener('message',e=>{
    const data=JSON.parse(e.data),complete=pending.get(data.id);
    if(complete){pending.delete(data.id);complete(data);}
  });
  const command=(method,params={})=>new Promise((ok,fail)=>{
    const id=++sequence;
    const timer=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout '+method));},45000);
    pending.set(id,r=>{
      clearTimeout(timer);
      if(r.error)fail(Error(JSON.stringify(r.error)));else ok(r);
    });
    socket.send(JSON.stringify({id,method,params}));
  });
  const run=async expression=>{
    const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.result?.exceptionDetails)throw Error('Browser JS: '+JSON.stringify(r.result.exceptionDetails).slice(0,850));
    return r.result?.result?.value;
  };
  const until=async (expression,label)=>{
    for(let i=0;i<120;i++){
      let result=null;try{result=await run(expression)}catch{}
      if(result)return result;
      await sleep(150);
    }
    throw Error('Browser not ready: '+label);
  };
  await command('Runtime.enable');
  await command('Page.enable');
  await until("typeof window.__sculptLabProbe==='function' && document.querySelector('#sculpt-canvas')?.width>0",'Sculpt lab');
  // A creator must see source-labeled card shelves without reading a dropdown.
  const gallery=await until("document.querySelectorAll('#sculpt-map-preset-gallery [data-source=official].map-preset-card').length===3 && ({official:document.querySelectorAll('#sculpt-map-preset-gallery [data-source=official].map-preset-card').length,personal:document.querySelectorAll('#sculpt-map-preset-gallery [data-source=personal].map-preset-card').length,folded:[...document.querySelectorAll('#sculpt-map-preset-gallery .map-preset-shelf')].every(s=>!s.open),single:!document.querySelector('#sculpt-map-preset-select')})",'source-owned map cards');
  if(gallery.official!==3||gallery.personal!==0||!gallery.folded||!gallery.single)
    throw Error('Unexpected bundled/personal map cards '+JSON.stringify(gallery));
  // UI-driven local template lifecycle: one delete, then purge all. Never
  // touch WorldArea documents or the bundled three source snapshots.
  const libraryUi=await run("(()=>{const name=document.querySelector('#sculpt-map-preset-name'),save=document.querySelector('#sculpt-map-preset-save'),gallery=document.querySelector('#sculpt-map-preset-gallery');window.confirm=()=>true;gallery.querySelector('.map-preset-shelf[data-source=personal] summary').click();const wasOpened=gallery.querySelector('.map-preset-shelf[data-source=personal]').open;name.value='Essai tactile 1';save.click();const card=gallery.querySelector('[data-source=personal].map-preset-card');if(!card)return {error:'No personal saved card'};card.click();if(gallery.dataset.selectedId!==card.dataset.presetId)return {error:'Card did not select'};const count1=gallery.querySelectorAll('[data-source=personal].map-preset-card').length;document.querySelector('#sculpt-map-preset-delete').click();const count2=gallery.querySelectorAll('[data-source=personal].map-preset-card').length;name.value='Essai tactile 2';save.click();name.value='Essai tactile 3';save.click();const count3=gallery.querySelectorAll('[data-source=personal].map-preset-card').length;document.querySelector('#sculpt-map-presets-clear').click();return {wasOpened,count1,count2,count3,final:gallery.querySelectorAll('[data-source=personal].map-preset-card').length,official:gallery.querySelectorAll('[data-source=official].map-preset-card').length,local:localStorage.getItem('gensrpg.exploration.map-presets.v1')};})()");
  if(libraryUi.error||!libraryUi.wasOpened||libraryUi.count1!==1||libraryUi.count2!==0||libraryUi.count3!==2||
    libraryUi.final!==0||libraryUi.official!==3||libraryUi.local!==null)
    throw Error('Local map library UI regression '+JSON.stringify(libraryUi));
  // Load an existing authored fringe, not a blank fixture that could hide
  // accidental deletion. The old JSON remains exactly the same on save.
  const seeded=await run(`(async()=>{
    const [{createBlankWorldBuilderDraft},{openWorldDocumentReleaseAccessV1},{sculptWorldAreaScene,saveSculptWorldArea},{createSculptDecorativeFringeV1,paintSculptDecorativeFringeV1}]=await Promise.all([import('./src/builder/world-builder-draft.js'),import('./src/storage/world-document-release-access-v1.js'),import('./src/builder/sculpt-world-area-link.js'),import('./src/world/sculpt-decorative-fringe-v1.js')]);
    let world=createBlankWorldBuilderDraft({id:'border-check',width:1008,height:504});
    const area=world.areas.find(a=>a.id===world.initialAreaId),scene=sculptWorldAreaScene(area);
    const archived=paintSculptDecorativeFringeV1(createSculptDecorativeFringeV1(area),area,{col:-2,row:6,mode:'raise',strength:3,radius:.5});
    world=saveSculptWorldArea(world,area.id,{...scene,decorativeFringe:archived});
    const access=await openWorldDocumentReleaseAccessV1();await access.saveDraft(world,await access.readDraft());
    return {id:area.id,archive:JSON.stringify(world.areas.find(a=>a.id===area.id).decorativeFringe)};
  })()`);
  await command('Page.navigate',{url:url+'/sculpt-lab.html?worldAssembler=1&areaId='+encodeURIComponent(seeded.id)});
  const mounted=await until("window.__sculptFringeProbe?.().mounted && window.__sculptFringeProbe()", 'mounted WorldArea with archived fringe');
  const retired=await run(`(()=>{
    const toggle=document.querySelector('#scenery-fringe-toggle'),panel=document.querySelector('#scenery-fringe-panel');
    const hidden=toggle.disabled&&panel.hidden&&panel.closest('details').getBoundingClientRect().width===0;
    toggle.checked=true;toggle.dispatchEvent(new Event('change'));
    return {hidden,checked:toggle.checked,probe:window.__sculptFringeProbe()};
  })()`);
  if(!mounted.active||mounted.chunks<8||mounted.initialWidth!==36||mounted.initialHeight!==24||mounted.available||mounted.visible||mounted.margin!==0||
     !retired.hidden||retired.checked||retired.probe.editing||retired.probe.levelSum!==mounted.levelSum)
    throw Error('Retired fringe still reachable or archive lost '+JSON.stringify({mounted,retired}));
  const bounds=await run(`(async()=>{
    const {sculptCameraBounds,sculptCameraView}=await import('./src/render/sculpt-camera-projection.js');
    return sculptCameraBounds(sculptCameraView(document.querySelector('#camera-view').value),1008,504,288);
  })()`);
  if(JSON.stringify(mounted.bounds)!==JSON.stringify(bounds))
    throw Error('Outside camera extension remains '+JSON.stringify({mounted,bounds}));
  // Save via the real editor return and check durable original archive.
  await run("document.querySelector('#world-area-return').click();true");
  await until("location.pathname.endsWith('world-assembler.html')",'return to world');
  const saved=await run(`(async()=>{
    const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
    const world=await access.readDraft(),area=world.areas.find(a=>a.id===${JSON.stringify(seeded.id)});
    return {archive:JSON.stringify(area.decorativeFringe),width:area.width,height:area.height};
  })()`);
  if(saved.archive!==seeded.archive||saved.width!==1008||saved.height!==504)
    throw Error('Archived fringe not preserved on actual editor save');
  console.log('GREEN Chromium retired decorative edge: hidden disabled UI, exact core camera and saved historical fringe preserved');
}finally{
  // Close Chromium gracefully: killing only its parent leaves renderer and
  // storage subprocesses writing Default/ while the profile is removed.
  // The detached process group belongs solely to this disposable test.
  if(chrome){
    if(chrome.exitCode===null&&chrome.signalCode===null){
      if(socket?.readyState===WebSocket.OPEN){
        socket.send(JSON.stringify({id:++sequence,method:'Browser.close'}));
      }else if(process.platform!=='win32'){
        try{process.kill(-chrome.pid,'SIGTERM')}catch(error){if(error.code!=='ESRCH')throw error}
      }else chrome.kill('SIGTERM');
    }
    const watchdog=setTimeout(()=>{
      if(process.platform!=='win32'){
        try{process.kill(-chrome.pid,'SIGKILL')}catch(error){if(error.code!=='ESRCH')console.error(error)}
      }else chrome.kill('SIGKILL');
    },5000);
    try{await chromeClosed;}finally{clearTimeout(watchdog);}
  }
  try{socket?.close()}catch{}
  await rm(profile,{recursive:true,force:true});
  await new Promise(ok=>server.close(ok));
}
