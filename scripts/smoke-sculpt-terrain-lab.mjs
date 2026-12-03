// Real Chromium gate for the isolated sculptable heightfield lab, without a separate engine.
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {checkSculptWaterPassage} from './check-sculpt-water-passage.mjs';
import {checkSculptWaterObjectPlacement} from './check-sculpt-water-object-placement.mjs';
import {checkSculptMotionPerf} from './check-sculpt-motion-perf.mjs';
import {checkLocalHeroReliefOcclusion} from './check-local-hero-relief-occlusion.mjs';
import {checkSculptContactImport} from './check-sculpt-contact-import.mjs';
import {checkOrganicRockCrestSeams} from './check-organic-rock-crest-seams.mjs';

import {buildLivingWaterAtlases} from './build-living-water-atlases.mjs';
// The organic shore intentionally changes boundary pixels. Preserve a strict
// opaque interior and dry exterior on both renderers; separately require a
// changed shoreline and exact equality across equivalent organic renderings.
function shoreMaskCore(a,b,x,y,dryX,dryY){
 const alpha=(canvas,px,py)=>canvas.getContext('2d').getImageData(px-2,py-2,5,5).data;
 const all=(data,value)=>data.every((v,i)=>i%4!==3||v===value);
 return all(alpha(a,x,y),255)&&all(alpha(b,x,y),255)&&
   all(alpha(a,dryX,dryY),0)&&all(alpha(b,dryX,dryY),0);
}
const root = process.cwd();
buildLivingWaterAtlases(root);
const roadAssets=spawnSync('python3',['scripts/import-road-borders-v1.py','--install'],{cwd:root,encoding:'utf8'});
if(roadAssets.status!==0)throw Error('Road border build: '+roadAssets.stderr);
console.log(roadAssets.stdout.trim());
const cityAssets=spawnSync('python3',['scripts/import-city-assets-20261130.py'],{cwd:root,encoding:'utf8'});
if(cityAssets.status!==0)throw Error('City assets build: '+cityAssets.stderr);
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const path=resolve(root,'.'+pathname);
    if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream',
      'Cache-Control':'no-store'}).end(bytes);
  }catch{res.writeHead(404).end('missing');}
});
const chromePath=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
  .find((bin)=>bin&&spawnSync('which',[bin]).status===0);
if(!chromePath)throw Error('Chromium unavailable');
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const profile=await mkdtemp(resolve(tmpdir(),'exploration-sculpt-smoke-'));
let chrome,socket;
let fatalCdpError=null;
const sleep=(ms)=>new Promise((ok,fail)=>setTimeout(()=>fatalCdpError?fail(fatalCdpError):ok(),ms));
try{
  const url='http://127.0.0.1:'+server.address().port+
    '/sculpt-lab.html?rev=sculpt-terrain-pilot-r1';
  chrome=spawn(chromePath,['--headless=new','--no-sandbox','--disable-gpu',
    '--disable-dev-shm-usage','--no-first-run','--disable-extensions',
    '--remote-debugging-port=0','--user-data-dir='+profile,url],{stdio:['ignore','ignore','pipe']});
  const port=await new Promise((done,fail)=>{
    let stderr='';const timer=setTimeout(()=>fail(Error('CDP timeout '+stderr.slice(-400))),45000);
    chrome.stderr.on('data',b=>{stderr+=b.toString();const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr);
      if(m){clearTimeout(timer);done(Number(m[1]));}});
    chrome.once('error',fail);chrome.once('exit',code=>fail(Error('Chromium exited '+code)));
  });
  let target;
  for(let i=0;i<50;i++){
    const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
    target=tabs.find(t=>t.type==='page'&&t.url.includes('/sculpt-lab.html'));
    if(target)break;await sleep(150);
  }
  if(!target)throw Error('Sculpt lab tab unavailable');
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',fail,{once:true});});
  let seq=0;const pending=new Map();
  socket.addEventListener('message',event=>{const packet=JSON.parse(event.data);const cb=pending.get(packet.id);
    if(cb){pending.delete(packet.id);cb(packet);}});
  // A stuck CDP response must fail this real-browser gate with its precise
  // expression, never occupy an Actions runner indefinitely or fake GREEN.
  const evaluate=(expression)=>new Promise((done,fail)=>{
    const id=++seq;
    const watchdog=setTimeout(()=>{
      pending.delete(id);
      fatalCdpError=Error('Chromium Runtime.evaluate did not return within 60s: '+String(expression).slice(0,300));
      console.error(fatalCdpError.message);fail(fatalCdpError);
    },60000);
    pending.set(id,packet=>{clearTimeout(watchdog);done(packet);});
    socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}));
  });
  const run=async js=>{const data=await evaluate(js);
    if(data.error||data.result?.exceptionDetails)throw Error('Chromium eval '+JSON.stringify(data).slice(0,1000));
    return data.result?.result?.value;};

  let boot=null;
  for(let i=0;i<120;i++){
    boot=await run("typeof window.__sculptLabProbe==='function' && document.querySelector('#sculpt-canvas')?.width>0 ? window.__sculptLabProbe():null");
    if(boot)break;await sleep(150);
  }
  if(!boot)throw Error('Sculpt lab did not boot: '+JSON.stringify(await run(`({title:document.title,resources:performance.getEntriesByType('resource').map(x=>x.name).slice(-10)})`)));
  if(boot.faceCount<20||boot.levelSpread<3||boot.width!==36||boot.height!==24)
    throw Error('Sculpt heightfield demo or generated cliffs absent: '+JSON.stringify(boot));
  // The heightfield model can become probe-ready before the first Canvas
  // requestAnimationFrame. Assert REAL painted pixels, not just a ready flag.
  // Re-check for at most 12 seconds; never lower the visual threshold.
  let pixelInfo=null;
  for(let frame=0;frame<80;frame++){
    pixelInfo=await run(`(()=>{const canvas=document.querySelector('#sculpt-canvas');
       const p=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height);
       let visible=0;for(let i=0;i<p.data.length;i+=12){if(p.data[i]>65&&p.data[i+1]>65)visible++;}
       const probe=window.__sculptLabProbe();
       return {visible,w:canvas.width,h:canvas.height,waterCells:probe.waterCells,roadCells:probe.roadCells};})()`);
    if(pixelInfo.visible>=100&&pixelInfo.waterCells>0&&pixelInfo.roadCells>0)break;
    await sleep(150);
  }
  if(pixelInfo.visible<100||pixelInfo.waterCells<1||pixelInfo.roadCells<1)
    throw Error('Sculpt renderer did not paint real terrain, water and road after draw-ready window: '+JSON.stringify(pixelInfo));
  // V12 real Chromium feature pixels, not just toggles or SVG flags.
  const overlayGate=await run(`(async()=>{
 await new Promise(ok=>setTimeout(ok,220));
 const pixels=()=>{const canvas=document.querySelector('#sculpt-canvas');
   return Uint8Array.from(canvas.getContext('2d',{willReadFrequently:true})
    .getImageData(0,0,canvas.width,canvas.height).data);};
 const redraw=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
 const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)
   if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
 const serialize=()=>{document.querySelector('#export').click();return document.querySelector('#json').value;};
 const saved=serialize(),initial=window.__sculptLabProbe(),on=pixels();
 const water=document.querySelector('#show-water'),road=document.querySelector('#show-road');
 water.checked=false;water.dispatchEvent(new Event('change',{bubbles:true}));
 await redraw();await redraw();const withoutWater=pixels();
 road.checked=false;road.dispatchEvent(new Event('change',{bubbles:true}));
 await redraw();await redraw();const withoutRoad=pixels();
 water.checked=true;water.dispatchEvent(new Event('change',{bubbles:true}));
 road.checked=true;road.dispatchEvent(new Event('change',{bubbles:true}));
 await redraw();await redraw();
 return {waterChanged:changed(on,withoutWater),roadChanged:changed(withoutWater,withoutRoad),
   unchanged:saved===serialize(),faceRuns:initial.faceRuns,faces:initial.faceCount,
   waterCells:initial.waterCells,roadCells:initial.roadCells};
})()`);
  if(overlayGate.waterChanged<25||overlayGate.roadChanged<25||
    overlayGate.waterCells<1||overlayGate.roadCells<1||
    overlayGate.faceRuns>=overlayGate.faces||!overlayGate.unchanged)
    throw Error('V12 water/road or continuous cliff foot: '+JSON.stringify(overlayGate));
  console.log('V12 water/road pixels:',JSON.stringify(overlayGate));
  await run("document.querySelector('#flat').click()");
  const flat=await run("window.__sculptLabProbe()");
  if(flat.faceCount!==0)throw Error('Flat map still has cliff faces: '+JSON.stringify(flat));
  await run("document.querySelector('[data-mode=raise]').click()");
  await run("document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'})");
  const center=await run(`(()=>{const c=document.querySelector('#sculpt-canvas'),r=c.getBoundingClientRect();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    return {x,y,inside:document.elementFromPoint(x,y)?.id,
      viewport:[innerWidth,innerHeight],rect:{x:r.x,y:r.y,width:r.width,height:r.height}};})()`);
  if(center.inside!=='sculpt-canvas')throw Error('Canvas center is not clickable in Chromium: '+JSON.stringify(center));
  const send=(method,params)=>new Promise((done,fail)=>{
    const id=++seq;
    const watchdog=setTimeout(()=>{
      pending.delete(id);
      fatalCdpError=Error('Chromium CDP '+method+' did not return within 60s');
      console.error(fatalCdpError.message);fail(fatalCdpError);
    },60000);
    pending.set(id,packet=>{clearTimeout(watchdog);done(packet);});
    socket.send(JSON.stringify({id,method,params}));
  });
  // In an old WorldDocument all encounter probabilities may still be 0 %.
  // The real Tester asks for explicit consent before initializing its
  // canonical EncounterConfig. Without handling that native confirmation,
  // awaited Runtime.evaluate remains blocked and the browser gate hangs.
  // This test intentionally keeps the initial movement-only WorldDocument
  // at 0% encounters. An automatic "accept" here enables random battles and
  // makes Android jank assertions fail when a legitimate encounter pauses Play.
  // The dedicated later encounter test explicitly opts in to preset chances.
  // No gameplay code or author's saved world is modified.
  let acceptEncounterPresetInitialization=false;
  let legacyEncounterConsentCount=0;
  let legacyEncounterConsentError=null;
  socket.addEventListener('message',event=>{
    const packet=JSON.parse(event.data);
    if(packet.method!=='Page.javascriptDialogOpening'||
       packet.params?.type!=='confirm'||
       !packet.params?.message?.startsWith('Ce monde ne peut déclencher aucune rencontre (0 % sur tous les terrains).'))
      return;
    legacyEncounterConsentCount++;
    void send('Page.handleJavaScriptDialog',{accept:acceptEncounterPresetInitialization})
      .then(reply=>{
        if(reply.error)legacyEncounterConsentError='CDP rejected legacy encounter choice: '+JSON.stringify(reply.error);
      })
      .catch(error=>{legacyEncounterConsentError='CDP legacy encounter consent: '+error.message;});
  });
  await send('Page.enable',{});
  await run("window.__sculptInputEvents=[];document.querySelector('#sculpt-canvas').addEventListener('pointerdown',e=>window.__sculptInputEvents.push({type:e.type,x:e.clientX,y:e.clientY,button:e.button}));document.querySelector('#sculpt-canvas').addEventListener('pointerup',e=>window.__sculptInputEvents.push({type:e.type,x:e.clientX,y:e.clientY,button:e.button}));");
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:center.x,y:center.y});
  await sleep(70);
  const brushPreview=await run("window.__sculptLabProbe()");
  if(brushPreview.previewCells<5)throw Error('V12 pointer preview absent: '+JSON.stringify(brushPreview));
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:center.x,y:center.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:center.x,y:center.y,button:'left',clickCount:1});
  await sleep(200);
  const raised=await run("window.__sculptLabProbe()");
  if(raised.faceCount<1||raised.levelSpread<2)throw Error('Real mouse stroke did not sculpt the map: '+JSON.stringify({raised,center,events:await run('window.__sculptInputEvents')}));
  await run(`(async()=>{const s=document.querySelector('#material');s.value='ground.snow';
   s.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#export').click();
   await new Promise(ok=>setTimeout(ok,120));return true;})()`);
  const after=await run(`(()=>({
    probe:window.__sculptLabProbe(),json:JSON.parse(document.querySelector('#json').value),
    scriptLoaded:performance.getEntriesByType('resource').some(x=>x.name.includes('sculpt-lab-main.js'))
  }))()`);
  if(after.probe.materialId!=='ground.snow'||after.json.levels.length!==36*24||!after.scriptLoaded)
    throw Error('Material Registry or JSON model export invalid: '+JSON.stringify(after).slice(0,600));
  await run("document.querySelector('#import').click()");
  const imported=await run("window.__sculptLabProbe()");
  if(imported.faceCount!==raised.faceCount)
    throw Error('Imported experimental heightmap did not preserve cliff geometry');

  // Real editor: enable the optional filter on the dry imported test map.
  // Same saved data and same native output after disabling.
  const organicGate=await run(`(async()=>{
    const tick=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const enabled=document.querySelector('#organic-relief-enabled'),canvas=document.querySelector('#sculpt-canvas');
    const road=document.querySelector('#show-road');road.checked=false;road.dispatchEvent(new Event('change',{bubbles:true}));
    await tick();document.querySelector('#export').click();const before=document.querySelector('#json').value;
    const original=canvas.toDataURL();enabled.checked=true;enabled.dispatchEvent(new Event('change',{bubbles:true}));await tick();
    const p=window.__sculptLabProbe(),different=original!==canvas.toDataURL();
    document.querySelector('#export').click();const during=document.querySelector('#json').value;
    const width=document.querySelector('#organic-relief-frontWidth');
    width.value='6';width.dispatchEvent(new Event('input',{bubbles:true}));await tick();
    document.querySelector('#scene-export').click();const saved=JSON.parse(document.querySelector('#json').value);
    const exported=saved.organicRelief?.enabled===true&&saved.organicRelief?.settings?.frontWidth===6;
    enabled.checked=false;enabled.dispatchEvent(new Event('change',{bubbles:true}));await tick();
    document.querySelector('#import').click();await tick();
    const restored=enabled.checked&&width.value==='6';
    enabled.checked=false;enabled.dispatchEvent(new Event('change',{bubbles:true}));await tick();
    document.querySelector('#export').click();return {active:p.organicReliefActive,blocked:p.organicReliefBlocked,
      different,exported,restored,unchanged:before===during&&during===document.querySelector('#json').value,disabled:!window.__sculptLabProbe().organicReliefActive};
  })()`);
  if(!organicGate.active||!organicGate.different||!organicGate.exported||!organicGate.restored||!organicGate.unchanged||!organicGate.disabled)
    throw Error('Organic relief editor preview: '+JSON.stringify(organicGate));
  console.log('Organic relief editor preview GREEN:',JSON.stringify(organicGate));
  await checkSculptContactImport({run});
  await checkOrganicRockCrestSeams({run});
  await checkLocalHeroReliefOcclusion({run});

  // A dry north-edge plateau must not square a previously organic hill.
  const northEdgeGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const g=ground.getContext('2d');g.fillStyle='#267b28';g.fillRect(0,0,32,32);
    const w=36,h=24,levels=Array(w*h).fill(2);
    for(let y=12;y<=15;y++)for(let x=18;x<=21;x++)levels[y*w+x]=6;
    const initial=createSculptTerrain({width:w,height:h,levels});
    const next=levels.slice();for(let y=0;y<=4;y++)for(let x=4;x<=8+Math.floor(y/2);x++)next[y*w+x]=6;
    const terrain=createSculptTerrain({width:w,height:h,levels:next}),before=JSON.stringify(terrain);
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21+288;const g=c.getContext('2d');g.translate(0,288);return {c,g};};
    const a=make(),b=make(),native=make();
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false};
    const first=drawSculptTerrain(a.g,{...args,terrain:initial,organicReliefPreview:{}});
    const second=drawSculptTerrain(b.g,{...args,terrain,organicReliefPreview:{}});
    drawSculptTerrain(native.g,{...args,terrain});
    const region=(v,x,y,w,h)=>Array.from(v.g.getImageData(x,y+288,w,h).data).join(',');
    const aPixels=a.g.getImageData(470,378,180,265).data,bPixels=b.g.getImageData(470,378,180,265).data;
    let changed=0,maxDelta=0,sum=0,minX=180,minY=265,maxX=-1,maxY=-1;const examples=[];
    for(let i=0;i<aPixels.length;i+=4){
      const d=Math.max(...[0,1,2,3].map(k=>Math.abs(aPixels[i+k]-bPixels[i+k])));
      if(!d)continue;
      const x=(i/4)%180,y=Math.floor(i/4/180);
      changed++;sum+=d;maxDelta=Math.max(maxDelta,d);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      if(examples.length<8)examples.push({x:x+470,y:y+90,a:Array.from(aPixels.slice(i,i+4)),b:Array.from(bPixels.slice(i,i+4))});
    }
    return {beforeMode:first.organicReliefMode,afterMode:second.organicReliefMode,reason:second.organicReliefFallbackReason,
      remoteExact:changed===0,remoteDiff:{changed,maxDelta,sum,bounds:[minX+470,minY+90,maxX+470,maxY+90],examples},
      northDifferent:region(b,90,-105,240,190)!==region(native,90,-105,240,190),unchanged:before===JSON.stringify(terrain)};
  })()`);
  // Canvas antialiasing can differ by one 8-bit channel unit at a few pixels
  // when an independent subpath is added to the same fill. Measured on the
  // unchanged remote hill: 23 / 47700 pixels, max delta 1. Reject any larger
  // channel change or changes in >0.1% of pixels; never accept a geometry shift.
  const remoteRasterStable=northEdgeGate.remoteExact||
    (northEdgeGate.remoteDiff.maxDelta<=1&&northEdgeGate.remoteDiff.changed<=Math.floor(180*265*.001));
  if(northEdgeGate.beforeMode!=='full'||northEdgeGate.afterMode!=='full'||!remoteRasterStable||!northEdgeGate.northDifferent||!northEdgeGate.unchanged)
    throw Error('Organic north edge parity: '+JSON.stringify(northEdgeGate));
  console.log('Organic north edge parity GREEN:',JSON.stringify(northEdgeGate));

  // C9: a raised attachment on each true map edge must not disable R5.
  const allEdgesGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const gg=ground.getContext('2d');gg.fillStyle='#267b28';gg.fillRect(0,0,32,32);
    const w=36,h=24,make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21+288;const g=c.getContext('2d');g.translate(0,288);return g;};
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,organicReliefPreview:{}};
    const results=[];
    for(const side of ['west','east','south','north']){
      const levels=Array(w*h).fill(2),waterLevels=Array(w*h).fill(-1);
      for(let y=10;y<=13;y++)for(let x=16;x<=19;x++)levels[y*w+x]=6;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(side==='west'&&x<=3&&y>=4&&y<=8||side==='east'&&x>=w-4&&y>=4&&y<=8||
           side==='south'&&y>=h-4&&x>=5&&x<=9||side==='north'&&y<=3&&x>=5&&x<=9)levels[y*w+x]=6;
      }
      for(let y=18;y<=20;y++)for(let x=25;x<=28;x++)waterLevels[y*w+x]=4;
      const terrain=createSculptTerrain({width:w,height:h,levels,waterLevels}),before=JSON.stringify(terrain);
      const filtered=make(),native=make(),mask=make();
      const overlays={water:{visible:true,material:{id:'water.clear_blue',render:{waterColor:'#39aee5'}}}};
      const rr=drawSculptTerrain(filtered,{...args,terrain,overlays,waterMask:mask});
      drawSculptTerrain(native,{...args,terrain,overlays,organicReliefPreview:null});
      const pixels=c=>c.getImageData(430,350,180,200).data;
      const a=pixels(filtered),b=pixels(native);
      results.push({side,mode:rr.organicReliefMode,water:rr.waterCells,
        organic:a.some((v,i)=>v!==b[i]),unchanged:before===JSON.stringify(terrain)});
    }return results;
  })()`);
  if(allEdgesGate.some(x=>x.mode!=='full'||x.water!==12||!x.organic||!x.unchanged))
    throw Error('Organic true map edges: '+JSON.stringify(allEdgesGate));
  console.log('Organic true map edges GREEN:',JSON.stringify(allEdgesGate));

  // Actual Canvas proof: a painted cap survives filtering, and native
  // road/water/geometry remain byte-identical outside an eligible component.
  const organicPaintGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const solid=color=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,32,32);return c;};
    const ground=solid('#267b28'),snow=solid('#eeeeff'),road=solid('#a56520');
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
    for(let y=16;y<=18;y++)for(let x=24;x<=27;x++)waterLevels[y*w+x]=2;
    const terrain=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const zones=[{materialId:'test.snow',points:[{x:150,y:200},{x:265,y:200}],width:110}];
    const routes=[{materialId:'road.dirt',points:[{x:650,y:130},{x:900,y:130}],width:20}];
    const paintImages=new Map([['test.snow',snow],['road.dirt',road]]);
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const native=make(),filtered=make(),reference=make(),maskA=make(),maskB=make(),maskRef=make(),before=JSON.stringify(terrain);
    const args={terrain,texture:ground,cliffHD:cliff,rockPalette:'granite',paintSurface:{zones,routes},paintImages,drawOuterSouthRim:false,overlays:{water:{visible:true}}};
    drawSculptTerrain(native.getContext('2d'),{...args,waterMask:maskA.getContext('2d')});
    const result=drawSculptTerrain(filtered.getContext('2d'),{...args,waterMask:maskB.getContext('2d'),organicReliefPreview:{}});
    drawSculptTerrain(reference.getContext('2d'),{...args,paintSurface:{zones,routes:[]},organicReliefPreview:{},waterMask:maskRef.getContext('2d')});
    const a=reference.getContext('2d'),b=filtered.getContext('2d');
    const cap=b.getImageData(200,128,1,1).data,roadPixel=b.getImageData(740,130,1,1).data;
    const region=(g,x,y,w,h)=>Array.from(g.getImageData(x,y,w,h).data).join(',');
    return {active:result.organicReliefActive,mode:result.organicReliefMode,
      painted:cap[0]>170&&cap[1]>170&&cap[2]>170,changed:native.toDataURL()!==filtered.toDataURL(),
      roadVisible:roadPixel[0]>roadPixel[1]+30&&roadPixel[0]>roadPixel[2]+40,
      remoteExact:region(a,80,75,250,200)===region(b,80,75,250,200),
      waterExact:region(a,620,260,200,150)===region(b,620,260,200,150),
      maskExact:maskA.toDataURL()!==maskB.toDataURL()&&maskRef.toDataURL()===maskB.toDataURL()&&(${shoreMaskCore.toString()})(maskA,maskB,728,330,820,330),unchanged:before===JSON.stringify(terrain)};
  })()`);
  if(!organicPaintGate.active||organicPaintGate.mode!=='full'||!organicPaintGate.painted||!organicPaintGate.changed||
     !organicPaintGate.roadVisible||!organicPaintGate.remoteExact||!organicPaintGate.waterExact||!organicPaintGate.maskExact||!organicPaintGate.unchanged)
    throw Error('Organic painted mixed map: '+JSON.stringify(organicPaintGate));
  console.log('Organic painted mixed map GREEN:',JSON.stringify(organicPaintGate));

  // Real Chromium: a route crossing a raised plateau keeps its native
  // material and native contour border, with no duplicate at base height.
  const organicRoadGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const load=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
    const cliff=await load('./assets/sculpt/cliff-base-hd-v49.webp');
    const borderImage=await load('./assets/exploration/materials/road-borders/bandes/bordure_naturelle.webp');
    const solid=color=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,32,32);return c;};
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=13;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
    for(let y=16;y<=18;y++)for(let x=24;x<=27;x++)waterLevels[y*w+x]=2;
    const terrain=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const style={assetId:'road-border.bordure_naturelle',width:12,scale:1,offset:0,spacing:0,opacity:1};
    const route={materialId:'road.dirt',points:[{x:120,y:200},{x:300,y:200}],width:24,border:{enabled:true,left:style,right:style}};
    const images=new Map([['road.dirt',solid('#cf7928')],['road-border.bordure_naturelle',[borderImage]]]);
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const args={terrain,texture:solid('#267b28'),cliffHD:cliff,rockPalette:'granite',paintImages:images,drawOuterSouthRim:false,overlays:{water:{visible:true}}};
    const native=make(),filtered=make(),noBorder=make(),notReady=make(),nativeNotReady=make(),reference=make(),maskA=make(),maskB=make(),maskRef=make(),before=JSON.stringify(terrain);
    drawSculptTerrain(native.getContext('2d'),{...args,paintSurface:{routes:[route]},waterMask:maskA.getContext('2d')});
    const result=drawSculptTerrain(filtered.getContext('2d'),{...args,paintSurface:{routes:[route]},waterMask:maskB.getContext('2d'),organicReliefPreview:{}});
    drawSculptTerrain(noBorder.getContext('2d'),{...args,paintSurface:{routes:[{...route,border:{enabled:false}}]},organicReliefPreview:{}});
    drawSculptTerrain(nativeNotReady.getContext('2d'),{...args,paintSurface:{routes:[route]},paintImages:new Map([['road.dirt',images.get('road.dirt')]])});
    const missing=drawSculptTerrain(notReady.getContext('2d'),{...args,paintSurface:{routes:[route]},paintImages:new Map([['road.dirt',images.get('road.dirt')]]),organicReliefPreview:{}});
    drawSculptTerrain(reference.getContext('2d'),{...args,paintSurface:{routes:[]},organicReliefPreview:{},waterMask:maskRef.getContext('2d')});
    const g=filtered.getContext('2d'),cap=g.getImageData(200,128,1,1).data;
    const region=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join(',');
    return {active:result.organicReliefActive,mode:result.organicReliefMode,road:cap[0]>cap[1]+35&&cap[0]>cap[2]+65,
      border:region(filtered,160,109,95,40)!==region(noBorder,160,109,95,40),
      changed:native.toDataURL()!==filtered.toDataURL(),waterExact:region(reference,620,260,200,150)===region(filtered,620,260,200,150),
      maskExact:maskA.toDataURL()!==maskB.toDataURL()&&maskRef.toDataURL()===maskB.toDataURL()&&(${shoreMaskCore.toString()})(maskA,maskB,728,330,820,330),missingProtected:region(nativeNotReady,160,109,95,40)===region(notReady,160,109,95,40),unchanged:before===JSON.stringify(terrain)};
  })()`);
  if(!organicRoadGate.active||organicRoadGate.mode!=='full'||!organicRoadGate.road||!organicRoadGate.border||!organicRoadGate.changed||
     !organicRoadGate.waterExact||!organicRoadGate.maskExact||!organicRoadGate.missingProtected||!organicRoadGate.unchanged)
    throw Error('Organic road mixed map: '+JSON.stringify(organicRoadGate));
  console.log('Organic road mixed map GREEN:',JSON.stringify(organicRoadGate));

  // C10 representative authored map: road crosses altitude change, a
  // navigation-only corridor remains in the real terrain, lake is visible.
  const organicCorridorGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain,appendSculptNavigationAllowedCorridor}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const solid=color=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,32,32);return c;};
    const w=80,h=60,levels=Array(w*h).fill(2),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=15;y++)for(let x=10;x<=17;x++)levels[y*w+x]=6;
    for(let y=25;y<=29;y++)for(let x=25;x<=30;x++)waterLevels[y*w+x]=4;
    const plain=createSculptTerrain({width:w,height:h,levels,waterLevels});
    // A four-level rise requires at least 4 × 28 world units in the native ramp builder.
    const terrain=appendSculptNavigationAllowedCorridor(plain,{x:350,y:400,endX:350,endY:270,width:28});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21+288;const g=c.getContext('2d');g.translate(0,288);return {c,g};};
    const a=make(),b=make(),ma=make(),mb=make(),before=JSON.stringify(terrain);
    const args={texture:solid('#267b28'),cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,organicReliefPreview:{},
      paintSurface:{routes:[{materialId:'road.dirt',width:24,points:[{x:200,y:240},{x:580,y:240}]}]},
      paintImages:new Map([['road.dirt',solid('#cf7928')]]),overlays:{water:{visible:true}}};
    drawSculptTerrain(a.g,{...args,terrain:plain,waterMask:ma.g});
    const result=drawSculptTerrain(b.g,{...args,terrain,waterMask:mb.g});
    const road=(x,y)=>{const p=b.g.getImageData(x,y+288,1,1).data;return p[0]>p[1]+30&&p[0]>p[2]+50;};
    return {mode:result.organicReliefMode,corridors:terrain.ramps.length,invisible:terrain.ramps.every(r=>r.navigationOnly===true),roadHigh:road(350,132),roadLow:road(220,204),water:result.waterCells,visualExact:a.c.toDataURL()===b.c.toDataURL(),maskExact:ma.c.toDataURL()===mb.c.toDataURL(),unchanged:before===JSON.stringify(terrain)};
  })()`);
  if(organicCorridorGate.mode!=='full'||organicCorridorGate.corridors!==1||!organicCorridorGate.invisible||!organicCorridorGate.roadHigh||!organicCorridorGate.roadLow||organicCorridorGate.water!==30||!organicCorridorGate.visualExact||!organicCorridorGate.maskExact||!organicCorridorGate.unchanged)
    throw Error('Organic C10 routes and invisible corridor: '+JSON.stringify(organicCorridorGate));
  console.log('Organic C10 routes and invisible corridor GREEN:',JSON.stringify(organicCorridorGate));

  // A remote lake must NOT turn the same mountain back into square
  // relief. Compare the identical R5 hill region before/after adding water.
  const organicIsolatedWaterGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const g=ground.getContext('2d');g.fillStyle='#267b28';g.fillRect(0,0,32,32);
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let row=8;row<=11;row++)for(let col=5;col<=9;col++)levels[row*w+col]=4;
    const dry=createSculptTerrain({width:w,height:h,levels,waterLevels});
    for(let row=16;row<=18;row++)for(let col=24;col<=27;col++)waterLevels[row*w+col]=2;
    const wet=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const a=make(),b=make(),native=make(),maskA=make(),maskB=make(),before=JSON.stringify(wet);
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,
      overlays:{water:{visible:true,material:{id:'water.clear_blue',render:{waterColor:'#39aee5'}}}}};
    const first=drawSculptTerrain(a.getContext('2d'),{...args,terrain:dry,organicReliefPreview:{}});
    const second=drawSculptTerrain(b.getContext('2d'),{...args,terrain:wet,organicReliefPreview:{},waterMask:maskA.getContext('2d')});
    drawSculptTerrain(native.getContext('2d'),{...args,terrain:wet,waterMask:maskB.getContext('2d')});
    const region=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join(',');
    return {dryMode:first.organicReliefMode,wetMode:second.organicReliefMode,separated:second.organicReliefSeparatedWater,
      hillExact:region(a,100,60,240,230)===region(b,100,60,240,230),
      waterVisible:second.waterCells===12&&region(a,672,300,112,70)!==region(b,672,300,112,70),
      maskExact:maskA.toDataURL()!==maskB.toDataURL()&&(${shoreMaskCore.toString()})(maskA,maskB,728,330,820,330),unchanged:before===JSON.stringify(wet)};
  })()`);
  if(organicIsolatedWaterGate.dryMode!=='full'||organicIsolatedWaterGate.wetMode!=='full'||!organicIsolatedWaterGate.separated||
     !organicIsolatedWaterGate.hillExact||!organicIsolatedWaterGate.waterVisible||!organicIsolatedWaterGate.maskExact||!organicIsolatedWaterGate.unchanged)
    throw Error('Organic isolated water: '+JSON.stringify(organicIsolatedWaterGate));
  console.log('Organic isolated water GREEN:',JSON.stringify(organicIsolatedWaterGate));

  // Native water-contact finish on a mixed map: no mask modification, no geometry edits,
  // and the same actual water pixels below the exposed cliff.
  const organicWetGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const solid=color=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,32,32);return c;};
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
    for(let y=12;y<=15;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
    const terrain=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const ground=solid('#267b28'),before=JSON.stringify(terrain),results=[];
    for(const id of ['water.clear_blue','water.lava']){
      const native=make(),filtered=make(),square=make(),maskA=make(),maskB=make(),maskC=make();
      const args={terrain,texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,
        paintSurface:{routes:[{materialId:'road.dirt',points:[{x:700,y:400},{x:900,y:400}],width:10}]},
        overlays:{water:{visible:true,material:{id,render:{waterColor:id==='water.lava'?'#ed5219':'#39aee5'}}}}};
      drawSculptTerrain(native.getContext('2d'),{...args,waterMask:maskA.getContext('2d')});
      const result=drawSculptTerrain(filtered.getContext('2d'),{...args,waterMask:maskB.getContext('2d'),
        organicReliefPreview:{frontWidth:6,frontOpacity:.9,contrast:1,ambient:1}});
      const squareResult=drawSculptTerrain(square.getContext('2d'),{...args,waterMask:maskC.getContext('2d'),organicReliefPreview:{amount:0,frontWidth:6,frontOpacity:.9,contrast:1,ambient:1}});
      const region=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join(',');
      results.push({id,active:result.organicReliefActive,contacts:result.organicReliefWetContactCount,
        patches:result.organicReliefPatchCount,corners:result.organicReliefWetCornerCount,squareCorners:squareResult.organicReliefWetCornerCount,
        bevel:region(square,140,171,14,9)!==region(filtered,140,171,14,9),
        crest:region(native,170,174,45,6)!==region(filtered,170,174,45,6),
        wall:region(native,170,185,45,20)!==region(filtered,170,185,45,20),
        waterExact:[native,filtered].every(c=>{const p=c.getContext('2d').getImageData(210,260,1,1).data;return id==='water.lava'?p[0]>p[2]:p[2]>p[0];}),
        maskExact:maskA.toDataURL()===maskC.toDataURL()&&maskA.toDataURL()!==maskB.toDataURL()&&(${shoreMaskCore.toString()})(maskA,maskB,210,260,320,260),unchanged:before===JSON.stringify(terrain)});
    }
    return results;
  })()`);
  if(organicWetGate.some(r=>!r.active||r.contacts!==5||r.patches!==0||r.corners!==2||r.squareCorners!==0||!r.bevel||!r.crest||!r.wall||!r.waterExact||!r.maskExact||!r.unchanged))
    throw Error('Organic wet contact: '+JSON.stringify(organicWetGate));
  console.log('Organic wet contact GREEN:',JSON.stringify(organicWetGate));

  // C6: actual rear and front water on one map; animated mask must stop
  // at the same organic grass/rock silhouette, not the old rectangular tiles.
  const depthWaterGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const gg=ground.getContext('2d');gg.fillStyle='#267b28';gg.fillRect(0,0,32,32);
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
    for(let y=8;y<=11;y++)for(let x=23;x<=27;x++)levels[y*w+x]=4;
    const dry=createSculptTerrain({width:w,height:h,levels,waterLevels});
    for(let y=4;y<=7;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
    for(let y=12;y<=15;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
    const wet=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c.getContext('2d');};
    const reference=make(),before=JSON.stringify(wet),results=[];
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,organicReliefPreview:{}};
    drawSculptTerrain(reference,{...args,terrain:dry});
    const pixel=(g,x,y)=>Array.from(g.getImageData(x,y,1,1).data);
    const region=(g,x,y,w,h)=>Array.from(g.getImageData(x,y,w,h).data).join(',');
    for(const id of ['water.clear_blue','water.lava']){
      const filtered=make(),mask=make();
      const result=drawSculptTerrain(filtered,{...args,terrain:wet,waterMask:mask,overlays:{water:{visible:true,material:{id,render:{waterColor:id==='water.lava'?'#ed5219':'#39aee5'}}}}});
      results.push({id,mode:result.organicReliefMode,depth:result.organicReliefDepthOrderedWater,count:result.waterCells,
        rearVisible:pixel(mask,200,65)[3]===255&&pixel(filtered,200,65).join()!==pixel(reference,200,65).join(),
        capHidden:pixel(mask,200,110)[3]===0&&pixel(filtered,200,110).join()===pixel(reference,200,110).join(),
        frontVisible:pixel(mask,200,260)[3]===255&&pixel(filtered,200,260).join()!==pixel(reference,200,260).join(),
        remoteExact:region(filtered,620,75,200,190)===region(reference,620,75,200,190),unchanged:before===JSON.stringify(wet)});
    }return results;
  })()`);
  if(depthWaterGate.some(x=>x.mode!=='full'||!x.depth||x.count!==40||!x.rearVisible||!x.capHidden||!x.frontVisible||!x.remoteExact||!x.unchanged))
    throw Error('Organic depth water: '+JSON.stringify(depthWaterGate));
  console.log('Organic depth water GREEN:',JSON.stringify(depthWaterGate));

  // C7: the same organic projection must occlude water above the low
  // plane, including a raised lake behind a higher crest and a side shore.
  const planeWaterGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const gg=ground.getContext('2d');gg.fillStyle='#267b28';gg.fillRect(0,0,32,32);
    const w=36,h=24,make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c.getContext('2d');};
    const pixel=(g,x,y)=>Array.from(g.getImageData(x,y,1,1).data);
    const region=(g,x,y,w,h)=>Array.from(g.getImageData(x,y,w,h).data).join(',');
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,organicReliefPreview:{}};
    const results=[];
    for(const raised of [false,true]){
      const levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
      for(let y=8;y<=11;y++)for(let x=23;x<=27;x++)levels[y*w+x]=4;
      if(raised){
        for(let y=8;y<=15;y++)for(let x=5;x<=13;x++)levels[y*w+x]=4;
        for(let y=10;y<=13;y++)for(let x=7;x<=11;x++)levels[y*w+x]=6;
        for(let y=8;y<=9;y++)for(let x=7;x<=11;x++)waterLevels[y*w+x]=5;
      }else{
        for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
        for(let y=4;y<=7;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
        for(let y=8;y<=11;y++)waterLevels[y*w+4]=2;
        for(let y=12;y<=15;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
      }
      const dry=createSculptTerrain({width:w,height:h,levels}),wet=createSculptTerrain({width:w,height:h,levels,waterLevels});
      const reference=make(),before=JSON.stringify(wet);
      drawSculptTerrain(reference,{...args,terrain:dry});
      for(const id of ['water.clear_blue','water.lava']){
        const filtered=make(),mask=make();
        const result=drawSculptTerrain(filtered,{...args,terrain:wet,waterMask:mask,overlays:{water:{visible:true,material:{id,render:{waterColor:id==='water.lava'?'#ed5219':'#39aee5'}}}}});
        const visible=raised?[250,87]:[126,142],hidden=raised?[250,112]:[200,110];
        results.push({id,raised,mode:result.organicReliefMode,plane:result.organicReliefPlaneWater,count:result.waterCells,
          visible:pixel(mask,...visible)[3]===255&&pixel(filtered,...visible).join()!==pixel(reference,...visible).join(),
          hidden:pixel(mask,...hidden)[3]===0&&pixel(filtered,...hidden).join()===pixel(reference,...hidden).join(),
          remoteExact:region(filtered,620,75,200,190)===region(reference,620,75,200,190),unchanged:before===JSON.stringify(wet)});
      }
    }return results;
  })()`);
  if(planeWaterGate.some(x=>x.mode!=='full'||!x.plane||x.count!==(x.raised?10:44)||!x.visible||!x.hidden||!x.remoteExact||!x.unchanged))
    throw Error('Organic plane water: '+JSON.stringify(planeWaterGate));
  console.log('Organic plane water GREEN:',JSON.stringify(planeWaterGate));

  // C8: two raised/low surfaces with a real south drop. Compare water
  // and lava at the upper/lower surfaces and an exposed cascade segment.
  const multiWaterGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const gg=ground.getContext('2d');gg.fillStyle='#267b28';gg.fillRect(0,0,32,32);
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
    for(let y=8;y<=11;y++)for(let x=23;x<=27;x++)levels[y*w+x]=4;
    for(let y=10;y<=11;y++)for(let x=6;x<=8;x++)waterLevels[y*w+x]=5;
    for(let y=12;y<=15;y++)for(let x=6;x<=8;x++)waterLevels[y*w+x]=2;
    const dry=createSculptTerrain({width:w,height:h,levels}),wet=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c.getContext('2d');};
    const pixel=(g,x,y)=>Array.from(g.getImageData(x,y,1,1).data);
    const region=(g,x,y,w,h)=>Array.from(g.getImageData(x,y,w,h).data).join(',');
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,organicReliefPreview:{}};
    const reference=make(),before=JSON.stringify(wet),results=[];
    drawSculptTerrain(reference,{...args,terrain:dry});
    for(const id of ['water.clear_blue','water.lava']){
      const filtered=make(),mask=make();
      const result=drawSculptTerrain(filtered,{...args,terrain:wet,waterMask:mask,overlays:{water:{visible:true,material:{id,render:{waterColor:id==='water.lava'?'#ed5219':'#39aee5'}}}}});
      const upper=[200,145],lower=[200,230],fall=[200,178];
      results.push({id,mode:result.organicReliefMode,multi:result.organicReliefMultiPlaneWater,count:result.waterCells,
        upper:pixel(mask,...upper)[3]===255&&pixel(filtered,...upper).join()!==pixel(reference,...upper).join(),
        lower:pixel(mask,...lower)[3]===255&&pixel(filtered,...lower).join()!==pixel(reference,...lower).join(),
        fall:pixel(mask,...fall)[3]===0&&pixel(filtered,...fall).join()!==pixel(reference,...fall).join(),
        remoteExact:region(filtered,620,75,200,190)===region(reference,620,75,200,190),unchanged:before===JSON.stringify(wet)});
    }return results;
  })()`);
  if(multiWaterGate.some(x=>x.mode!=='full'||!x.multi||x.count!==18||!x.upper||!x.lower||!x.fall||!x.remoteExact||!x.unchanged))
    throw Error('Organic multi water: '+JSON.stringify(multiWaterGate));
  console.log('Organic multi water GREEN:',JSON.stringify(multiWaterGate));

  // C4 author regression: a lake touching one hill must not globally
  // replace the organic geometry of other hills, even on a simple map.
  // Compare the same untouched hill's projected pixels, not status text.
  const organicWetNeighbourGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const g=ground.getContext('2d');g.fillStyle='#267b28';g.fillRect(0,0,32,32);
    const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
    for(let y=8;y<=11;y++)for(let x=23;x<=27;x++)levels[y*w+x]=4;
    const dry=createSculptTerrain({width:w,height:h,levels,waterLevels});
    for(let y=12;y<=15;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
    const wet=createSculptTerrain({width:w,height:h,levels,waterLevels});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const a=make(),before=JSON.stringify(wet),results=[];
    const args={texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,organicReliefPreview:{}};
    const first=drawSculptTerrain(a.getContext('2d'),{...args,terrain:dry});
    const region=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join(',');
    for(const id of ['water.clear_blue','water.lava']){
      const b=make(),mask=make(),native=make(),nativeMask=make(),square=make();
      const wetArgs={...args,terrain:wet,overlays:{water:{visible:true,material:{id,render:{waterColor:id==='water.lava'?'#ed5219':'#39aee5'}}}}};
      const second=drawSculptTerrain(b.getContext('2d'),{...wetArgs,waterMask:mask.getContext('2d')});
      drawSculptTerrain(native.getContext('2d'),{...wetArgs,organicReliefPreview:null,waterMask:nativeMask.getContext('2d')});
      drawSculptTerrain(square.getContext('2d'),{...wetArgs,organicReliefPreview:{amount:0}});
      results.push({id,dryMode:first.organicReliefMode,wetMode:second.organicReliefMode,foreground:second.organicReliefForegroundWater,
        untouchedHillExact:region(a,600,60,230,230)===region(b,600,60,230,230),
        upperContactExact:region(a,125,85,175,110)===region(b,125,85,175,110),
        diagonalRock:region(b,126,180,32,32)!==region(square,126,180,32,32),
        waterVisible:second.waterCells===20&&region(a,140,245,140,70)!==region(b,140,245,140,70),
        maskExact:mask.toDataURL()!==nativeMask.toDataURL()&&(${shoreMaskCore.toString()})(mask,nativeMask,210,260,320,260),unchanged:before===JSON.stringify(wet)});
    }
    return results;
  })()`);
  if(organicWetNeighbourGate.some(r=>r.dryMode!=='full'||r.wetMode!=='full'||!r.foreground||!r.untouchedHillExact||!r.upperContactExact||!r.diagonalRock||!r.waterVisible||!r.maskExact||!r.unchanged))
    throw Error('Organic contacting water must not square remote reliefs: '+JSON.stringify(organicWetNeighbourGate));
  console.log('Organic wet neighbour GREEN:',JSON.stringify(organicWetNeighbourGate));

  // Native complex map: raised boundary, actual continuous hill and ramp,
  // same mesh and water mask; only safe dry crests react to the filter.
  const organicComplexGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain,appendSculptSphere,appendSculptTerrainRamp}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const ground=document.createElement('canvas');ground.width=ground.height=32;
    const g=ground.getContext('2d');g.fillStyle='#267b28';g.fillRect(0,0,32,32);
    const w=36,h=24,levels=Array(w*h).fill(0);
    for(let y=8;y<=10;y++)for(let x=0;x<=3;x++)levels[y*w+x]=4;
    for(let y=8;y<=11;y++)for(let x=19;x<=23;x++)levels[y*w+x]=3;
    let terrain=createSculptTerrain({width:w,height:h,levels});
    terrain=appendSculptSphere(terrain,{x:850,y:355,radius:42,height:3});
    terrain=appendSculptTerrainRamp(terrain,{x:600,y:335,endX:600,endY:205,width:40});
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const native=make(),filtered=make(),maskA=make(),maskB=make(),before=JSON.stringify(terrain);
    const args={terrain,texture:ground,cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false};
    const a=drawSculptTerrain(native.getContext('2d'),{...args,waterMask:maskA.getContext('2d')});
    const z=drawSculptTerrain(filtered.getContext('2d'),{...args,waterMask:maskB.getContext('2d'),
      organicReliefPreview:{frontWidth:9,frontOpacity:.95,rearWidth:8,rearOpacity:.9}});
    const region=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join(',');
    return {active:z.organicReliefActive,nativeEdges:z.organicReliefNativeEdgeCount,patches:z.organicReliefPatchCount,
      sphere:a.sphereCount===1&&z.sphereCount===1,ramp:a.terrainRampCount===1&&z.terrainRampCount===1,
      crest:region(native,28,150,55,9)!==region(filtered,28,150,55,9),
      sphereExact:region(native,790,250,120,145)===region(filtered,790,250,120,145),
      rampExact:region(native,560,145,80,200)===region(filtered,560,145,80,200),
      maskExact:maskA.toDataURL()===maskB.toDataURL(),unchanged:before===JSON.stringify(terrain)};
  })()`);
  if(!organicComplexGate.active||!organicComplexGate.nativeEdges||!organicComplexGate.sphere||!organicComplexGate.ramp||
     !organicComplexGate.crest||!organicComplexGate.sphereExact||!organicComplexGate.rampExact||!organicComplexGate.maskExact||!organicComplexGate.unchanged)
    throw Error('Organic complex map: '+JSON.stringify(organicComplexGate));
  console.log('Organic complex map GREEN:',JSON.stringify(organicComplexGate));

  // Regression of the author's real-map symptom: a border-connected
  // stepped mountain with an incline and a road. No isolated components;
  // the native painter must affect true cliffs without composite seams.
  const organicSegmentGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain,appendSculptTerrainRamp}=await import('./src/world/sculpt-height-model.js');
    const cliff=new Image();cliff.src='./assets/sculpt/cliff-base-hd-v49.webp';await cliff.decode();
    const solid=color=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,32,32);return c;};
    const w=48,h=32,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
    for(let row=5;row<=17;row++)for(let col=0;col<=10+Math.floor(row/2);col++)levels[row*w+col]=4;
    for(let row=25;row<=27;row++)for(let col=13;col<=15;col++)levels[row*w+col]=3;
    for(let row=23;row<=25;row++)for(let col=35;col<=39;col++)waterLevels[row*w+col]=2;
    let terrain=createSculptTerrain({width:w,height:h,levels,waterLevels});
    terrain=appendSculptTerrainRamp(terrain,{x:260,y:490,endX:260,endY:320,width:40});
    const route={width:20,materialId:'road.dirt',points:[{x:245,y:330},{x:245,y:440}]};
    const make=()=>{const c=document.createElement('canvas');c.width=w*28;c.height=h*21;return c;};
    const native=make(),square=make(),organic=make(),maskA=make(),maskB=make(),maskC=make(),before=JSON.stringify(terrain);
    const args={terrain,texture:solid('#267b28'),cliffHD:cliff,rockPalette:'granite',drawOuterSouthRim:false,
      paintSurface:{routes:[route]},paintImages:new Map([['road.dirt',solid('#cf7928')]]),overlays:{water:{visible:true}}};
    const a=drawSculptTerrain(native.getContext('2d'),{...args,waterMask:maskA.getContext('2d')});
    const s=drawSculptTerrain(square.getContext('2d'),{...args,waterMask:maskB.getContext('2d'),organicReliefPreview:{amount:0,organic:0}});
    const z=drawSculptTerrain(organic.getContext('2d'),{...args,waterMask:maskC.getContext('2d'),organicReliefPreview:{amount:.5,organic:.7}});
    const region=(c,x,y,w,h)=>Array.from(c.getContext('2d').getImageData(x,y,w,h).data).join(',');
    return {active:z.organicReliefActive,corners:z.organicReliefDryCornerCount,edges:z.organicReliefNativeEdgeCount,patches:z.organicReliefPatchCount,segments:z.organicReliefSegmentCount,
      ramp:a.terrainRampCount===1&&z.terrainRampCount===1,changed:region(square,340,100,240,270)!==region(organic,340,100,240,270),
      flatExact:region(native,60,110,130,90)===region(organic,60,110,130,90),
      flatOutsideExact:region(native,700,80,200,200)===region(organic,700,80,200,200),
      roadExact:region(native,235,260,20,155)===region(organic,235,260,20,155),
      waterExact:[native,organic].every(c=>{const p=c.getContext('2d').getImageData(1050,478,1,1).data;return p[2]>p[0];}),
      maskExact:maskA.toDataURL()===maskB.toDataURL()&&maskB.toDataURL()!==maskC.toDataURL()&&(${shoreMaskCore.toString()})(maskA,maskC,1050,478,1150,478),unchanged:before===JSON.stringify(terrain)};
  })()`);
  if(!organicSegmentGate.active||organicSegmentGate.corners<2||organicSegmentGate.edges<20||organicSegmentGate.segments!==0||organicSegmentGate.patches!==0||!organicSegmentGate.ramp||
     !organicSegmentGate.changed||!organicSegmentGate.flatExact||!organicSegmentGate.flatOutsideExact||!organicSegmentGate.roadExact||!organicSegmentGate.waterExact||!organicSegmentGate.maskExact||!organicSegmentGate.unchanged)
    throw Error('Organic segment regression: '+JSON.stringify(organicSegmentGate));
  console.log('Organic segment regression GREEN:',JSON.stringify(organicSegmentGate));

  // Real V11 UI: exactly level 3 with a single hard-edged tap, then repeated
  // touches MUST NOT stack another elevation. Test real DOM/control + mouse.
  await run("document.querySelector('#flat').click();document.querySelector('[data-mode=plateau]').click();document.querySelector('#target').value='3';document.querySelector('#target').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#edge').value='0';document.querySelector('#edge').dispatchEvent(new Event('input',{bubbles:true}));");
  async function tapMouse(){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:center.x,y:center.y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:center.x,y:center.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:center.x,y:center.y,button:'left',clickCount:1});
    await sleep(70);
  }
  await tapMouse();
  const exact=await run("window.__sculptLabProbe()");
  if(exact.highestLevel!==3||exact.target!==3||exact.edge!==0)
    throw Error('V11 first tap did not set an exact plateau at height 3: '+JSON.stringify(exact));
  await tapMouse();
  const repeat=await run("window.__sculptLabProbe()");
  if(repeat.highestLevel!==3)throw Error('V11 tapping again stacked a plateau: '+JSON.stringify(repeat));
  await run("document.querySelector('#target').value='6';document.querySelector('#target').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#edge').value='80';document.querySelector('#edge').dispatchEvent(new Event('input',{bubbles:true}));");
  await tapMouse();
  const feather=await run("window.__sculptLabProbe()");
  if(feather.highestLevel!==6||feather.levelSpread<3)
    throw Error('V11 feathered brush not producing level 6 and intermediate heights: '+JSON.stringify(feather));

  // Author report: build with the filter enabled, not only toggle on
  // after construction. The actual editor must accept the maximum 16.
  await run("document.querySelector('#flat').click();document.querySelector('[data-mode=plateau]').click();document.querySelector('#organic-relief-enabled').checked=true;document.querySelector('#organic-relief-enabled').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#edge').value='0';document.querySelector('#edge').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#target').value='3';document.querySelector('#target').dispatchEvent(new Event('input',{bubbles:true}));");
  await tapMouse();
  const filteredThree=await run("window.__sculptLabProbe()");
  await run("document.querySelector('#target').value='16';document.querySelector('#target').dispatchEvent(new Event('input',{bubbles:true}));");
  await tapMouse();
  const filteredSixteen=await run("window.__sculptLabProbe()");
  if(filteredThree.highestLevel!==3||filteredSixteen.highestLevel!==16||filteredSixteen.target!==16||!filteredSixteen.organicReliefActive)
    throw Error('Organic live construction level 16: '+JSON.stringify({filteredThree,filteredSixteen}));
  console.log('Organic live construction GREEN:',JSON.stringify({first:filteredThree.highestLevel,max:filteredSixteen.highestLevel,target:filteredSixteen.target,mode:filteredSixteen.organicReliefMode}));
  // Restore the exact pre-existing V11 scenario for subsequent smoke tests.
  await run("document.querySelector('#organic-relief-enabled').checked=false;document.querySelector('#organic-relief-enabled').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#flat').click();document.querySelector('[data-mode=plateau]').click();document.querySelector('#target').value='6';document.querySelector('#target').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#edge').value='80';document.querySelector('#edge').dispatchEvent(new Event('input',{bubbles:true}));");
  await tapMouse();

  // R14 real Chromium gate: legacy rounded height data may still load,
  // but all four grass corners of the square hill render as square grass.
  const squareGate=await run(`(async()=>{
    const mod=await import('./src/render/sculpt-height-renderer.js');
    const m=await import('./src/world/sculpt-height-model.js');
    const W=14,H=14,levels=Array(W*H).fill(2);
    for(let y=6;y<=9;y++)for(let x=4;x<=7;x++)levels[y*W+x]=5;
    const original=m.createSculptTerrain({width:W,height:H,levels});
    const legacy=m.applySculptStroke(original,{mode:'cliff-round',rockRoundness:150,
      radius:.5,points:[{x:5.5,y:7.5}]});
    const paint=t=>{
      const canvas=document.createElement('canvas');
      canvas.width=W*28;canvas.height=H*21+7*18;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const result=mod.drawSculptTerrain(ctx,{terrain:t,
        material:{render:{baseColor:'#528d42'}},rockPalette:'warm'});
      return {ctx,result,data:ctx.getImageData(0,0,canvas.width,canvas.height).data};
    };
    const a=paint(original),b=paint(legacy);
    let different=0;
    for(let k=0;k<a.data.length;k+=4)
      if(a.data[k]!==b.data[k]||a.data[k+1]!==b.data[k+1]||a.data[k+2]!==b.data[k+2])different++;
    const greens=[[4,6,2,2],[7,6,26,2],[4,9,2,19],[7,9,26,19]].map(([x,y,dx,dy])=>{
      const p=b.ctx.getImageData(x*28+dx,y*21-5*18+dy,1,1).data;
      return p[1]>p[0]&&p[1]>p[2];
    });
    const modes=[...document.querySelectorAll('#ground-tools [data-mode]')].map(e=>e.dataset.mode);
    return {different,greens,modes,unchangedHeight:JSON.stringify(legacy.levels)===JSON.stringify(original.levels),
      legacySaved:legacy.roundness[7*W+5]===150,
      runCountEqual:a.result.faceRuns===b.result.faceRuns,
      sphereControl:modes.includes('sphere-hill'),waterSmooth:!!document.querySelector('[data-mode=water-smooth]')};
  })()`);
  if(squareGate.different!==0||squareGate.greens.includes(false)||
      squareGate.modes.includes('smooth')||squareGate.modes.includes('cliff-round')||
      !squareGate.unchangedHeight||!squareGate.legacySaved||!squareGate.runCountEqual||
      !squareGate.sphereControl||!squareGate.waterSmooth)
    throw Error('R14 square grass corners/browser controls regression: '+JSON.stringify(squareGate));
  console.log('R14 square corners and legacy JSON in real Chromium:',JSON.stringify(squareGate));

  // V13: a water brush must edit the water volume without touching land and
  // Undo/Redo must exactly restore BOTH data fields, never a visual-only rollback.
  const waterSetup=await run(`(async()=>{
 const probe=()=>window.__sculptLabProbe();
 document.querySelector('#flat').click();
 document.querySelector('[data-mode=water-fill]').click();
 const target=document.querySelector('#water-target');
 target.value='5';target.dispatchEvent(new Event('input',{bubbles:true}));
 document.querySelector('#radius').value='2';
 document.querySelector('#radius').dispatchEvent(new Event('input',{bubbles:true}));
 document.querySelector('#sculpt-canvas').scrollIntoView({block:'center'});
 return {before:probe(),modeActive:[...document.querySelectorAll('[data-mode].active')].map(x=>x.dataset.mode)};
})()`);
  if(waterSetup.before.wetCells!==0||!waterSetup.modeActive.includes('water-fill'))
    throw Error('V13 water tool failed to reset test: '+JSON.stringify(waterSetup));
  await sleep(180);
  const waterPoint=await run(`(()=>{const r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  const beforeWaterJSON=await run(`(()=>{document.querySelector('#export').click();
    return document.querySelector('#json').value;})()`);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:waterPoint.x,y:waterPoint.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:waterPoint.x,y:waterPoint.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:waterPoint.x,y:waterPoint.y,button:'left',clickCount:1});
  await sleep(180);
  const afterWater=await run(`(()=>{document.querySelector('#export').click();return {
    probe:window.__sculptLabProbe(),json:document.querySelector('#json').value};})()`);
  if(afterWater.probe.wetCells<1||afterWater.probe.undoCount<1||
     afterWater.json===beforeWaterJSON)
    throw Error('V13 real mouse water stroke failed: '+JSON.stringify(afterWater.probe));
  await run("document.querySelector('#undo').click()");
  const waterUndo=await run(`(()=>{document.querySelector('#export').click();return {
    probe:window.__sculptLabProbe(),json:document.querySelector('#json').value};})()`);
  if(waterUndo.json!==beforeWaterJSON||waterUndo.probe.redoCount<1)
    throw Error('V13 undo did not restore exact water+land snapshot: '+JSON.stringify(waterUndo.probe));
  await run("document.querySelector('#redo').click()");
  const waterRedo=await run(`(()=>{document.querySelector('#export').click();return {
    probe:window.__sculptLabProbe(),json:document.querySelector('#json').value};})()`);
  if(waterRedo.json!==afterWater.json||waterRedo.probe.redoCount!==0)
    throw Error('V13 redo did not reconstruct exact water stroke: '+JSON.stringify(waterRedo.probe));
  // Author asset gate: actual browser decoding, not just a foam pixel change.
  const authorAtlases=await run(`(async()=>{
    const m=await import('./src/render/animated-surface-sprites-v1.js');
    const ids=['water.clear_blue','water.turquoise','water.forest_stream','water.swamp','water.lava'];
    const result=[];
    for(const id of ids){
      const image=await m.loadAnimatedSurfaceAtlas(id);
      if(!image)throw Error('Missing authored surface atlas: '+id);
      const read=frame=>{const c=m.animatedSurfaceSprite(id,frame);return c.getContext('2d').getImageData(0,0,c.width,c.height).data;};
      const w=m.SURFACE_TILE.width,h=m.SURFACE_TILE.height;
      const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
      const first=read(0),motion=changed(first,read(4));
      let seam=0,minAdjacent=Infinity,previous=first;
      for(let frame=0;frame<m.SURFACE_FRAME_COUNT;frame++){
        const a=frame===0?first:read(frame);
        if(frame)minAdjacent=Math.min(minAdjacent,changed(previous,a));
        for(let y=0;y<h;y++)for(let c=0;c<3;c++)seam=Math.max(seam,Math.abs(a[(y*w)*4+c]-a[(y*w+w-1)*4+c]));
        for(let x=0;x<w;x++)for(let c=0;c<3;c++)seam=Math.max(seam,Math.abs(a[x*4+c]-a[((h-1)*w+x)*4+c]));
        previous=a;
      }
      minAdjacent=Math.min(minAdjacent,changed(previous,first));
      const wrapBlend=read(m.SURFACE_FRAME_COUNT-.5),blendChanges=Math.min(changed(previous,wrapBlend),changed(first,wrapBlend));
      result.push({id,w:image.naturalWidth,h:image.naturalHeight,frames:m.SURFACE_FRAME_COUNT,motion,seam,minAdjacent,blendChanges});
    }
    return result;
  })()`);
  if(authorAtlases.length!==5||authorAtlases.some(a=>a.w!==1008||a.h!==756||a.frames!==36||a.motion<100||a.seam>1||a.minAdjacent<100||a.blendChanges<100))
    throw Error('Authored water/lava sprite decode, motion or tile edge regression: '+JSON.stringify(authorAtlases));
  console.log('Real Chromium five approved water/lava atlases:',JSON.stringify(authorAtlases));
  // Reproduce the transparent checkerboard in the real water compositor.
  // Use the actual atlas, actual terrain mask and actual animated renderer.
  // In a homogeneous wet interior the result must match a single continuous
  // RGB pattern and one depth tint at both integer and fractional zoom.
  const seamlessWater=await run(`(async()=>{
    const m=await import('./src/render/animated-surface-sprites-v1.js');
    const r=await import('./src/render/sculpt-height-renderer.js');
    const model=await import('./src/world/sculpt-height-model.js');
    const w=28,h=21,rise=18,size=12,depth=2,timeSeconds=.5;
    const waterLevels=Array.from({length:size*size},(_,i)=>{
      const x=i%size,y=Math.floor(i/size);return x>=2&&x<10&&y>=2&&y<10?depth:-1;
    });
    const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
    const results=[];
    for(const id of ['water.turquoise','water.lava']){
      const runs=Array.from({length:8},(_,i)=>[(i+2)*size+2,8,id]);
      const terrain=model.createSculptTerrain({width:size,height:size,levels:Array(size*size).fill(0),waterLevels,waterMaterialRuns:runs});
      const mask=canvas(size*w,size*h),background=canvas(size*w,size*h);
      const maskCtx=mask.getContext('2d');
      r.drawSculptTerrain(background.getContext('2d'),{terrain,overlays:{water:{visible:true,living:true}},waterMask:maskCtx,drawOuterSouthRim:false});
      const maskPixels=maskCtx.getImageData(0,0,mask.width,mask.height).data;
      const alphaAt=(x,y)=>maskPixels[(y*mask.width+x)*4+3];
      let maskMin=255;
      for(let y=3*h-depth*rise+1;y<9*h-depth*rise-1;y++)for(let x=3*w+1;x<9*w-1;x++)maskMin=Math.min(maskMin,alphaAt(x,y));
      const dryAlpha=alphaAt(w+4,6*h-depth*rise+4);
      await m.loadAnimatedSurfaceAtlas(id);
      for(const zoom of [1,1.75,2.35]){
        const cw=Math.ceil(size*w*zoom),ch=Math.ceil(size*h*zoom);
        const actual=canvas(cw,ch),reference=canvas(cw,ch);
        const g=actual.getContext('2d'),ref=reference.getContext('2d');
        for(const c of [g,ref])c.setTransform(zoom,0,0,zoom,.25,.4);
        r.drawSculptLivingWaterLayer(g,{terrain,timeSeconds,fps:8,foamPct:0});
        g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);g.globalCompositeOperation='source-over';
        const sprite=m.animatedSurfaceSprite(id,m.surfaceMaterialFrame(id,timeSeconds,8));
        ref.fillStyle=ref.createPattern(sprite,'repeat');ref.fillRect(2*w,2*h-depth*rise,8*w,8*h);
        ref.globalAlpha=.035*depth;ref.fillStyle=id==='water.lava'?'#40110a':'#102a51';ref.fillRect(2*w,2*h-depth*rise,8*w,8*h);ref.globalAlpha=1;
        const a=g.getImageData(0,0,cw,ch).data,b=ref.getImageData(0,0,cw,ch).data;
        let maxDelta=0,bad=0,count=0;
        for(let y=Math.ceil((3*h-depth*rise+2)*zoom);y<Math.floor((9*h-depth*rise-2)*zoom);y++)
          for(let x=Math.ceil((3*w+2)*zoom);x<Math.floor((9*w-2)*zoom);x++){
            const i=(y*cw+x)*4,d=Math.max(...[0,1,2,3].map(c=>Math.abs(a[i+c]-b[i+c])));
            maxDelta=Math.max(maxDelta,d);if(d>2)bad++;count++;
          }
        results.push({id,zoom,maskMin,dryAlpha,maxDelta,bad,count});
      }
    }
    return results;
  })()`);
  if(seamlessWater.length!==6||seamlessWater.some(x=>x.maskMin!==255||x.dryAlpha!==0||x.bad!==0||x.count<1000))
    throw Error('Water/lava internal grid regression: '+JSON.stringify(seamlessWater));
  console.log('Seamless native water/lava pixels at integer and fractional zoom:',JSON.stringify(seamlessWater));
  // Painted ground: the exact same brush over the same native terrain must
  // match a continuous reference, including internal grid boundaries.
  // Real grass/dirt assets, opaque synthetic high-contrast control, fractional
  // and integer device scaling. The reference is not a second live painter.
  const paintedGrid=await run(`(async()=>{
    const r=await import('./src/render/sculpt-height-renderer.js');
    const model=await import('./src/world/sculpt-height-model.js');
    const brush=await import('./src/world/surface-brush-geometry.js');
    const load=async path=>{const img=new Image();img.src=path;await img.decode();return img;};
    const grass=await load('./assets/exploration/materials/forest/surfaces/grass_forest_base_01.webp');
    const dirt=await load('./assets/exploration/materials/forest/paths/road_dirt_base_01.webp');
    const solid=document.createElement('canvas');solid.width=128;solid.height=128;
    const sc=solid.getContext('2d');sc.fillStyle='#9e4024';sc.fillRect(0,0,128,128);
    const w=28,h=21,cols=12,rows=12,results=[];
    const terrain=model.createSculptTerrain({width:cols,height:rows,levels:Array(cols*rows).fill(0),waterLevels:Array(cols*rows).fill(-1)});
    const make=(zoom)=>{const c=document.createElement('canvas');c.width=Math.ceil(cols*w*zoom)+2;c.height=Math.ceil(rows*h*zoom)+2;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.setTransform(zoom,0,0,zoom,.27,.41);return {c,ctx};};
    for(const zoom of [1,1.5,2.06])for(const shape of ['round','square'])for(const [id,img] of [['road.dirt',dirt],['ground.sand',solid]]){
      const feature={id:'grid-test',materialId:id,width:100,points:[{x:36,y:126},{x:300,y:126}],brushShape:shape};
      const paintSurface={zones:id==='ground.sand'?[feature]:[],routes:id==='road.dirt'?[feature]:[]};
      const actual=make(zoom),reference=make(zoom),paintImages=new Map([[id,img]]);
      const options={terrain,texture:grass,drawOuterSouthRim:false};
      r.drawSculptTerrain(actual.ctx,{...options,paintSurface,paintImages});
      r.drawSculptTerrain(reference.ctx,options);
      const ref=reference.ctx,pattern=ref.createPattern(img,'repeat');pattern.setTransform(new DOMMatrix().scale(.55));
      ref.save();ref.fillStyle=pattern;ref.strokeStyle=pattern;
      for(const [width,alpha] of [[feature.width+6,.20],[feature.width,.95]]){
        ref.globalAlpha=alpha;
        if(shape==='square'){brush.drawSquareSurfaceStrokePath(ref,feature.points,width);ref.fill();}
        else{ref.beginPath();ref.moveTo(36,126);ref.lineTo(300,126);ref.lineWidth=width;ref.lineCap='round';ref.lineJoin='round';ref.stroke();}
      }
      ref.restore();
      const a=actual.ctx.getImageData(0,0,actual.c.width,actual.c.height).data,b=ref.getImageData(0,0,reference.c.width,reference.c.height).data;
      let maxDelta=0,bad=0,count=0;
      // Stay inside the stroke, but include all projected cell boundaries.
      for(let y=Math.ceil(86*zoom);y<Math.floor(166*zoom);y++)for(let x=Math.ceil(50*zoom);x<Math.floor(286*zoom);x++){
        const i=(y*actual.c.width+x)*4,d=Math.max(...[0,1,2,3].map(ch=>Math.abs(a[i+ch]-b[i+ch])));
        maxDelta=Math.max(maxDelta,d);if(d>2)bad++;count++;
      }
      results.push({zoom,shape,id,maxDelta,bad,count});
    }
    return results;
  })()`);
  if(paintedGrid.length!==12||paintedGrid.some(v=>v.bad!==0||v.count<1000))
    throw Error('Painted texture internal brown grid: '+JSON.stringify(paintedGrid));
  console.log('Painted ground seam-free real Chromium:',JSON.stringify(paintedGrid));
  // Living water: a real mouse stroke changes only the painted material.
  // Pixel motion is measured at a stationary camera and no pointer movement.
  const livingBefore=await run(`(async()=>{
    const $=id=>document.getElementById(id);
    const pick=$('water-material');pick.value='water.turquoise';pick.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('[data-mode=water-paint]').click();
    $('export').click();const json=$('json').value;
    const c=$('sculpt-canvas'),g=c.getContext('2d',{willReadFrequently:true});
    const snapshot=()=>Uint8Array.from(g.getImageData(0,0,c.width,c.height).data);
    await new Promise(ok=>setTimeout(ok,180));const a=snapshot();
    const builds=window.__sculptObjectsProbe().terrainRasterBuilds;
    await new Promise(ok=>setTimeout(ok,260));const b=snapshot();
    let changed=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed++;
    return {json,changed,builds,afterBuilds:window.__sculptObjectsProbe().terrainRasterBuilds};
  })()`);
  if(livingBefore.json!==afterWater.json||livingBefore.changed<10||livingBefore.afterBuilds!==livingBefore.builds)
    throw Error('Living water must animate without mutating map or rebuilding terrain: '+JSON.stringify({changed:livingBefore.changed,builds:livingBefore.builds,afterBuilds:livingBefore.afterBuilds}));
  const livingPoint=await run(`(()=>{const r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:livingPoint.x,y:livingPoint.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:livingPoint.x,y:livingPoint.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:livingPoint.x,y:livingPoint.y,button:'left',clickCount:1});
  await sleep(180);
  const paintedWater=await run(`(()=>{document.querySelector('#export').click();return JSON.parse(document.querySelector('#json').value);})()`);
  const oldWater=JSON.parse(afterWater.json);
  if(!paintedWater.waterMaterialRuns?.some(r=>r[2]==='water.turquoise')||
     JSON.stringify(paintedWater.waterLevels)!==JSON.stringify(oldWater.waterLevels)||
     JSON.stringify(paintedWater.levels)!==JSON.stringify(oldWater.levels))
    throw Error('Living water paint-only brush failed or changed water/land geometry');
  const restoredWater=await run(`(()=>{
    document.querySelector('#undo').click();
    const pick=document.querySelector('#water-material');pick.value='water.clear_blue';pick.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('[data-mode=water-fill]').click();
    document.querySelector('#export').click();return document.querySelector('#json').value;
  })()`);
  if(restoredWater!==afterWater.json)throw Error('Living water brush undo did not restore exact geometry and material');
  console.log('Living water native canvas animation, painted material and undo:',JSON.stringify({changedPixels:livingBefore.changed,terrainRasterBuilds:livingBefore.builds,materialRuns:paintedWater.waterMaterialRuns.length}));
  // Fresh stroke after undo removes redo branch, including when changing rock profiles.
  await run("document.querySelector('#undo').click();document.querySelector('[data-mode=plateau]').click()");
  // V14 switches to the shorter Terre-only toolbar. Recalculate visible pointer
  // coordinates after the actual layout transition, not the old Water canvas Y.
  await run("document.querySelector('#sculpt-canvas').scrollIntoView({block:'center'})");
  await sleep(160);
  const groundPoint=await run(`(()=>{const r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:groundPoint.x,y:groundPoint.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:groundPoint.x,y:groundPoint.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:groundPoint.x,y:groundPoint.y,button:'left',clickCount:1});
  await sleep(160);
  const divergent=await run('window.__sculptLabProbe()');
  if(divergent.redoCount!==0)throw Error('V13 new stroke failed to clear redo history');
  console.log('V13 water depth and exact undo/redo Chromium:',JSON.stringify({wet:afterWater.probe.wetCells,
    undoRestored:waterUndo.json===beforeWaterJSON,redoRestored:waterRedo.json===afterWater.json,
    redoCleared:divergent.redoCount===0}));

  // V14: changing editor material really hides unrelated controls, preserving
  // independent current tools and leaving the existing V13 water rendering alone.
  const switches=await run(`(()=>{
    const initial={groundHidden:document.querySelector('#ground-tools').hidden,
      waterHidden:document.querySelector('#water-tools').hidden};
    document.querySelector('#mode-water').click();
    const water={groundHidden:document.querySelector('#ground-tools').hidden,
      waterHidden:document.querySelector('#water-tools').hidden,
      selected:window.__sculptLabProbe().editorKind};
    document.querySelector('#mode-ground').click();
    const land={groundHidden:document.querySelector('#ground-tools').hidden,
      waterHidden:document.querySelector('#water-tools').hidden,
      selected:window.__sculptLabProbe().editorKind};
    return {initial,water,land};
  })()`);
  if(!switches.initial.waterHidden||switches.initial.groundHidden||
     !switches.water.groundHidden||switches.water.waterHidden||
     switches.water.selected!=='water'||switches.land.selected!=='ground'||
     switches.land.groundHidden||!switches.land.waterHidden)
     throw Error('V14 land/water editor switch does not isolate toolbars: '+JSON.stringify(switches));


  // V15 mobile: no scrolling is allowed to see the actual editing canvas.
  // Size shortcuts reflect a REAL 16-cell brush and switch cleanly with Water.
  await send('Emulation.setDeviceMetricsOverride',
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  const compact=await run(`(async()=>{
    window.scrollTo(0,0);
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const canvas=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const size=document.querySelector('#radius');
    size.value='15.5';size.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#radius-plus').click();
    const afterPlus=window.__sculptLabProbe().brushSize;
    document.querySelector('#radius-minus').click();
    const afterMinus=window.__sculptLabProbe().brushSize;
    document.querySelector('#quick-tool').value='plateau';
    document.querySelector('#quick-tool').dispatchEvent(new Event('change',{bubbles:true}));
    const tool=window.__sculptLabProbe().quickTool;
    document.querySelector('#mode-water').click();
    const waterOptions=[...document.querySelector('#quick-tool').options].map(o=>o.value);
    const waterTool=window.__sculptLabProbe().quickTool;
    document.querySelector('#mode-ground').click();
    const groundOptions=[...document.querySelector('#quick-tool').options].map(o=>o.value);
    const more=document.querySelector('#sculpt-settings');
    const hiddenByDefault=!more.open;
    return {width:innerWidth,height:innerHeight,canvasTop:canvas.top,canvasBottom:canvas.bottom,
      advancedClosed:hiddenByDefault,afterPlus,afterMinus,tool,waterTool,
      waterOptions,groundOptions,precisionActionsWithinCanvas:
        document.querySelector('.canvas-wrap').contains(document.querySelector('#precision-actions'))};
  })()`);
  if(compact.width!==390||compact.canvasTop<0||compact.canvasTop>compact.height*.73||
     compact.canvasBottom<compact.height*.58||!compact.advancedClosed||
     compact.afterPlus!==16||compact.afterMinus!==15.5||compact.tool!=='plateau'||
     !compact.waterOptions.every(x=>x.startsWith('water-'))||
     !compact.groundOptions.every(x=>!x.startsWith('water-'))||
     !compact.precisionActionsWithinCanvas)
    throw Error('V15 phone canvas-first ergonomics or brush-size shortcuts failed: '+JSON.stringify(compact));
  console.log('V15 mobile canvas visible without scroll, 16-cell brush and quick tool switch:',JSON.stringify(compact));
  // Phone viewport with ACTUAL CDP touch and deliberately staged painting:
  // precise radius 0.5 = one cell, finger release must NEVER edit before Apply.
  await send('Emulation.setDeviceMetricsOverride',
    {width:390,height:844,deviceScaleFactor:2,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await run(`(()=>{
    document.querySelector('#mode-ground').click();
    document.querySelector('#flat').click();
    document.querySelector('[data-mode=plateau]').click();
    document.querySelector('#target').value='3';
    const radius=document.querySelector('#radius');radius.value='0.5';
    radius.dispatchEvent(new Event('input',{bubbles:true}));
    const edge=document.querySelector('#edge');edge.value='0';
    edge.dispatchEvent(new Event('input',{bubbles:true}));
    const precise=document.querySelector('#precision-mode');
    if(!precise.checked)precise.click();
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center'});
  })()`);
  await sleep(230);
  const stagedBefore=await run(`(()=>{
    document.querySelector('#export').click();
    return {json:document.querySelector('#json').value,probe:window.__sculptLabProbe()};
  })()`);
  const thumb=await run(`(()=>{
    const b=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height/2};
  })()`);
  await send('Input.dispatchTouchEvent',{type:'touchStart',
    touchPoints:[{x:thumb.x,y:thumb.y,id:1,radiusX:5,radiusY:5,force:1}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(170);
  const stagedAim=await run(`(()=>{
    document.querySelector('#export').click();
    return {json:document.querySelector('#json').value,probe:window.__sculptLabProbe(),
      canApply:!document.querySelector('#apply-precision').disabled};
  })()`);
  if(stagedAim.json!==stagedBefore.json||!stagedAim.probe.precisionTarget||
     !stagedAim.canApply||stagedAim.probe.previewCells!==1)
    throw Error('V14 touch must aim exactly one cell without painting: '+JSON.stringify(stagedAim.probe));
  await run("document.querySelector('#nudge-right').click()");
  const nudged=await run(`(()=>{
    document.querySelector('#export').click();
    return {probe:window.__sculptLabProbe(),json:document.querySelector('#json').value};
  })()`);
  if(nudged.probe.precisionTarget.x!==Math.min(35,stagedAim.probe.precisionTarget.x+1)||
     nudged.json!==stagedBefore.json)
    throw Error('V14 nudge moved heights instead of just moving preview');
  await run("document.querySelector('#apply-precision').click()");
  const applied=await run(`(()=>{
    document.querySelector('#export').click();
    return {json:document.querySelector('#json').value,probe:window.__sculptLabProbe()};
  })()`);
  const initialLevels=JSON.parse(stagedBefore.json).levels;
  const finalLevels=JSON.parse(applied.json).levels;
  const changed=finalLevels.flatMap((n,i)=>n!==initialLevels[i]?[i]:[]);
  const cell=nudged.probe.precisionTarget;
  if(changed.length!==1||changed[0]!==cell.y*36+cell.x||
     finalLevels[changed[0]]!==3||applied.probe.undoCount<1)
    throw Error('V14 precise 0.5-cell stamp moved incorrect terrain: '+JSON.stringify({changed,cell}));
  await run("document.querySelector('#undo').click()");
  const exactUndo=await run(`(()=>{
    document.querySelector('#export').click();return document.querySelector('#json').value;
  })()`);
  await run("document.querySelector('#redo').click()");
  const exactRedo=await run(`(()=>{
    document.querySelector('#export').click();return document.querySelector('#json').value;
  })()`);
  if(exactUndo!==stagedBefore.json||exactRedo!==applied.json)
    throw Error('V14 precise edit must support exact water+ground undo/redo');

  console.log('V14 editor switch / phone precise aim+confirm Chromium:',JSON.stringify({
    tabs:switches,phoneWidth:390,aimNoMutation:stagedAim.json===stagedBefore.json,
    previewCells:stagedAim.probe.previewCells,nudge:cell,changedCellCount:changed.length,
    appliedLevel:finalLevels[changed[0]],undoOk:exactUndo===stagedBefore.json,redoOk:exactRedo===applied.json
  }));

  // V16: product path, not just pure model calls. Paint water, attempt to
  // raise adjacent land with an overlapping brush, then undo/redo snapshots.
  const layersV16=await run(`(async()=>{
    const el=id=>document.getElementById(id);
    const snapshot=()=>{el('export').click();return JSON.parse(el('json').value);};
    const change=(id,value)=>{el(id).value=String(value);
      el(id).dispatchEvent(new Event('input',{bubbles:true}));};
    el('flat').click();
    el('mode-water').click();
    el('quick-tool').value='water-fill';
    el('quick-tool').dispatchEvent(new Event('change',{bubbles:true}));
    change('radius',2);change('water-target',5);
    const before=snapshot();
    el('apply-precision').click();
    const water=snapshot();
    el('mode-ground').click();
    el('quick-tool').value='plateau';
    el('quick-tool').dispatchEvent(new Event('change',{bubbles:true}));
    change('radius',3);change('target',7);
    el('apply-precision').click();
    const withLand=snapshot();
    const touchedWater=water.levels.reduce((n,v,i)=>
      n+(water.waterLevels[i]>=0&&withLand.levels[i]!==v?1:0),0);
    const dryLandRaised=water.levels.reduce((n,v,i)=>
      n+(water.waterLevels[i]<0&&withLand.levels[i]>v?1:0),0);
    el('undo').click();const undone=snapshot();
    el('redo').click();const redone=snapshot();
    return {waterCells:water.waterLevels.filter(x=>x>=0).length,
      touchedWater,dryLandRaised,
      immutableWater:JSON.stringify(water.waterLevels)===JSON.stringify(withLand.waterLevels),
      groundUnchangedDuringWater:JSON.stringify(water.levels)===JSON.stringify(before.levels),
      undoExact:JSON.stringify(undone)===JSON.stringify(water),
      redoExact:JSON.stringify(redone)===JSON.stringify(withLand)};
  })()`);
  if(layersV16.waterCells<1||layersV16.touchedWater!==0||layersV16.dryLandRaised<1||
      !layersV16.immutableWater||!layersV16.groundUnchangedDuringWater||
      !layersV16.undoExact||!layersV16.redoExact)
    throw Error('V16 land/water overlapping brush leaked across layers: '+JSON.stringify(layersV16));
  const fullscreenV16=await run(`(async()=>{
    const el=id=>document.getElementById(id);
    const raf=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    el('fullscreen-toggle').click();await raf();await raf();
    const full=window.__sculptLabProbe();
    const visibleTools=getComputedStyle(document.querySelector('.sculpt-quickbar')).display!=='none';
    const p=el('palette-toggle');
    p.click();const collapsed=window.__sculptLabProbe().paletteCollapsed;
    p.click();const expanded=!window.__sculptLabProbe().paletteCollapsed;
    el('fullscreen-toggle').click();await raf();await raf();
    const restored=window.__sculptLabProbe();
    return {full:full.immersiveMode,canvasHeight:full.canvasHeight,viewportHeight:full.viewportHeight,
      tools:visibleTools,collapsed,expanded,restored:!restored.immersiveMode,
      precisionStillOn:restored.precisionMode};
  })()`);
  if(!fullscreenV16.full||fullscreenV16.canvasHeight<fullscreenV16.viewportHeight*.9||
      !fullscreenV16.tools||!fullscreenV16.collapsed||!fullscreenV16.expanded||
      !fullscreenV16.restored||!fullscreenV16.precisionStillOn)
    throw Error('V16 immersive canvas or compact palette failed in Chromium: '+JSON.stringify(fullscreenV16));
  console.log('V16 immersive phone and land/water separation Chromium:',
    JSON.stringify({layersV16,fullscreenV16}));

  // V17: genuine navigation input -> existing stepMovement -> Collision World
  // -> 2.5D rendered player, without mutating authored terrain.
  const navStart=await run(`(()=>{
    document.querySelector('#flat').click();
    document.querySelector('#export').click();
    const json=document.querySelector('#json').value;
    const encounterControl=document.querySelector('#sculpt-encounter-area-enabled');
    const restoreEncounters=window.__sculptEncounterEditorProbe().allowedInArea;
    encounterControl.checked=false;
    encounterControl.dispatchEvent(new Event('change',{bubbles:true}));
    if(window.__sculptEncounterEditorProbe().allowedInArea)throw Error('Movement fixture still allows random encounters');
    document.querySelector('#navigation-toggle').click();
    return {before:window.__sculptNavProbe(),json,restoreEncounters,
      hudVisible:!document.querySelector('#navigation-hud').hidden,
      stickVisible:!document.querySelector('#navigation-stick').hidden};
  })()`);
  if(!navStart.before.enabled||!navStart.before.joystickAttached||
     !navStart.hudVisible||!navStart.stickVisible||!navStart.before.player)
    throw Error('V17 navigation activation failed: '+JSON.stringify(navStart));
  if(navStart.before.speed!==220||navStart.before.zoom<1.7)
    throw Error('V19 default comfortable movement/viewport missing: '+JSON.stringify(navStart.before));
  // This is the real 2.5D page: Tester must select an authorized Explorer
  // media file in Chromium, not an invented audio activation button.
  // This legacy full-scene smoke invokes button.click() from JS. Synthetic
  // clicks are NOT trusted user activation, so Chromium can hold play() in
  // "starting". Assert playlist wiring only here. The separate native-CDP
  // gate dispatches a real pointer click and checks currentTime advancement.
  const explorationMusic=await run('window.__sculptExplorationSoundProbe()');
  if(!/^exploration-[1-4]$/.test(explorationMusic.track)||
     !['starting','playing','blocked'].includes(explorationMusic.state))
    throw Error('Tester did not select an approved music track: '+JSON.stringify(explorationMusic));
  const musicMedia=await run(`(async()=>{
    const response=await fetch(new URL('./assets/runtime/audio/exploration-v1/exploration-01.mp3',location.href));
    return {ok:response.ok,contentType:response.headers.get('content-type'),length:(await response.arrayBuffer()).byteLength};
  })()`);
  if(!musicMedia.ok||musicMedia.length!==2601992)
    throw Error('A real Exploration MP3 must be served to the browser: '+JSON.stringify(musicMedia));
  console.log('Exploration music wired to Tester with HTTP MP3:',JSON.stringify({explorationMusic,musicMedia}));
  const camera=await run(`(()=>{
    const slider=document.querySelector('#navigation-camera-zoom');
    slider.value='215';slider.dispatchEvent(new Event('input',{bubbles:true}));
    const close=window.__sculptNavProbe().zoom;
    slider.value='175';slider.dispatchEvent(new Event('input',{bubbles:true}));
    return {close,restored:window.__sculptNavProbe().zoom,
      label:document.querySelector('#navigation-camera-zoom-value').textContent};
  })()`);
  if(camera.close!==2.15||camera.restored!==1.75||camera.label!=='175 %')
    throw Error('V21 camera does not follow actual zoom config: '+JSON.stringify(camera));
  const slower=await run(`(()=>{
    const slider=document.querySelector('#navigation-speed');
    slider.value='120';slider.dispatchEvent(new Event('input',{bubbles:true}));
    return {speed:window.__sculptNavProbe().speed,
      label:document.querySelector('#navigation-speed-value').textContent};
  })()`);
  if(slower.speed!==120||slower.label!=='120')
    throw Error('V19 speed control cannot change real movement config: '+JSON.stringify(slower));
  const restored=await run(`(()=>{
    const slider=document.querySelector('#navigation-speed');
    slider.value='220';slider.dispatchEvent(new Event('input',{bubbles:true}));
    return window.__sculptNavProbe().speed;
  })()`);
  if(restored!==220)throw Error('V19 default speed not restored');
  await sleep(175);
  const v26Idle=await run('window.__sculptNavProbe()');
  if(v26Idle.actorMotion!=='idle'||!v26Idle.actorPrepared||v26Idle.actorMotionTime<=0)
    throw Error('V26 native actor idle motion not running: '+JSON.stringify(v26Idle));
  await send('Input.dispatchKeyEvent',
    {type:'keyDown',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
  await sleep(220);
  const v26Walking=await run('window.__sculptNavProbe()');
  if(v26Walking.actorMotion!=='walk')
    throw Error('V26 native walk motion never starts on real displacement: '+JSON.stringify(v26Walking));
  await sleep(200);
  await send('Input.dispatchKeyEvent',
    {type:'keyUp',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
  await sleep(140);
  const afterKeyboard=await run('window.__sculptNavProbe()');
  if(afterKeyboard.actorMotion!=='idle'||!afterKeyboard.actorPrepared)
    throw Error('V26 actor must return to idle after key release: '+JSON.stringify(afterKeyboard));
  if(afterKeyboard.player.x-navStart.before.player.x<35||!afterKeyboard.terrainCached)
    throw Error('V17 keyboard does not reach existing Exploration movement: '+JSON.stringify(afterKeyboard));
  // First prove that TOUCH itself, not a key still held after the jank,
  // drives the REAL official virtual stick. The rightward keyboard movement
  // just traversed a safe corridor; take the touch stick LEFT along it.
  const stickCenter=await run(`(()=>{
    const r=document.querySelector('#navigation-stick').getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  })()`);
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {id:17,x:stickCenter.x,y:stickCenter.y}]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[
    {id:17,x:stickCenter.x-23,y:stickCenter.y}]});
  // Knob transform is owned by the genuine native pointer handlers.
  // A latent held keyboard key must not make a failed touch gesture GREEN.
  const knobTransform=await run("document.querySelector('#navigation-knob')?.style.transform");
  if(typeof knobTransform!=='string'||!knobTransform.startsWith('translate(-'))
    throw Error('V17 real touch did not engage the native stick: '+JSON.stringify({stickCenter,knobTransform}));
  await sleep(350);
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  const afterStick=await run('window.__sculptNavProbe()');
  if(afterKeyboard.player.x-afterStick.player.x<20)
    throw Error('V17 actual touch stick failed on a proved walkable path: '+
      JSON.stringify({afterKeyboard,afterStick,knobTransform}));
  // Force a 190ms main-thread freeze (simulates overloaded Android).
  // Now return RIGHT along the same physically traversed corridor.
  // Going further right than the former x≈204 edge would correctly collide.
  await sleep(140); // let touch release and old pointer capture settle
  // A touch-emulated browser can momentarily drop keyboard focus. Require
  // actual WALK on the native actor before simulating a stalled main thread,
  // otherwise zero motion tests input focus rather than frame-time integration.
  await send('Page.bringToFront');
  // Touch emulation may leave a SELECT/INPUT focused. The native navigation
  // key handler deliberately ignores editable fields: focus the real Canvas,
  // not just window.focus(), before proving keyboard movement. This fixes
  // the actual event target, never relaxes travel distance or jank thresholds.
  const postTouchFocus=await run(`(()=>{
    window.focus();
    const before=document.activeElement?.tagName??null;
    document.activeElement?.blur?.();
    const canvas=document.querySelector('#sculpt-canvas');
    canvas.tabIndex=0;canvas.focus({preventScroll:true});
    return {before,active:document.activeElement?.id??null,focused:document.hasFocus()};
  })()`);
  if(!postTouchFocus.focused||postTouchFocus.active!=='sculpt-canvas')
    throw Error('Touch→keyboard focus was not restored to the native canvas: '+JSON.stringify(postTouchFocus));
  await send('Input.dispatchKeyEvent',
    {type:'keyDown',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
  // Actual gameplay is frame-budgeted: mobile Chromium can draw many RAFs
  // while the simulation intentionally advances only 1 or 2 movement ticks.
  // A 12-RAF limit produced 3.6 units on a correctly focused and unblocked
  // actor (main CI run 45258881083, twice). Wait up to 48 RAFs for the SAME
  // required 8+ physical units, without changing game clocks or relaxing the
  // post-freeze 35-unit distance check. The test still fails if the actor is
  // stalled, blocked or not moving.
  const preJank=await run(`(async()=>{
    let actual=window.__sculptNavProbe();
    for(let frame=0;frame<48;frame++){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      actual=window.__sculptNavProbe();
      if(actual.actorMotion==='walk'&&actual.player.x>=${afterStick.player.x}+8&&
         !actual.blocked)return actual;
    }
    return actual;
  })()`);
  if(preJank.actorMotion!=='walk'||preJank.player.x<afterStick.player.x+8||
     preJank.blocked)
    throw Error('V21 jank prerequisite: native keyboard walk must move 8+ units after touch emulation: '+
      JSON.stringify({afterStick,preJank,encounter:await run('window.__sculptEncounterProbe()'),focus:await run('document.activeElement?.id')}));
  await run(`(()=>{const end=performance.now()+190;while(performance.now()<end){}
    return true;})()`);
  // Keep the same real key held for more than one RAF after the freeze;
  // a 190 ms freeze must not be mistaken for a key-up on a slow mobile CPU.
  await sleep(180);
  await send('Input.dispatchKeyEvent',
    {type:'keyUp',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
  const postJank=await run('window.__sculptNavProbe()');
  if(postJank.player.x-preJank.player.x<35)
    throw Error('V21 main-thread 190ms stall caused unrealistic player crawl: '+
      JSON.stringify({distance:postJank.player.x-preJank.player.x,preJank,postJank}));
  console.log('V21 throttled Android-style jank movement:',JSON.stringify({
    moved:postJank.player.x-preJank.player.x,terrainCached:postJank.terrainCached,
    cameraZoom:postJank.zoom,fps:postJank.fps}));
  // The original keyboard + V21 jank + joystick route has now proved
  // genuine player movement. Measure the Canvas FPS from that same session
  // WITHOUT issuing extra movement: encounters may legitimately trigger and
  // pause the RAF metrics, as proven in CI run 41633039997 (encounter-1).
  // These counters were reset on this Tester entry and therefore cannot
  // belong to an earlier session or a disconnected rendering helper.
  const actualPaintMetrics=await run(`(()=>{
    const p=window.__sculptNavProbe();
    const app=window.__sculptLabProbe();
    const c=document.querySelector('#sculpt-canvas');
    return {renderFps:p.renderFps,tickFps:p.fps,moving:p.actorMotion,
      hud:document.querySelector('#navigation-metrics').textContent,
      canvasSize:[c.width,c.height],
      scene:[app.width,app.height],terrainCached:p.terrainCached,
      displayed:!document.querySelector('#navigation-hud').hidden};
  })()`);
  // Read the movement FPS measured on the real 36x24 scene; no new
  // distance, collision or random encounter roll is introduced here.
  const observedSpeed=Number(
    actualPaintMetrics.hud.match(/· ([0-9]+) unités\/s réelles/)?.[1]);
  if(!(observedSpeed>0)||
     !(actualPaintMetrics.renderFps>0)||
     !(actualPaintMetrics.tickFps>0)||
     !(actualPaintMetrics.canvasSize[0]>100&&actualPaintMetrics.canvasSize[1]>100)||
     !(actualPaintMetrics.scene[0]>0&&actualPaintMetrics.scene[1]>0)||
     !actualPaintMetrics.terrainCached||!actualPaintMetrics.displayed||
     !/Rendu [0-9]+ FPS · Calcul [0-9]+ FPS/.test(actualPaintMetrics.hud))
    throw Error('Official main real map and painted Canvas FPS not observable: '+
      JSON.stringify(actualPaintMetrics));
  console.log('GREEN real map and walking Canvas FPS on official Labo main:',
    JSON.stringify(actualPaintMetrics));
  const navStop=await run(`(()=>{
    const choice=document.querySelector('#navigation-locomotion');
    choice.value='swim';choice.dispatchEvent(new Event('change',{bubbles:true}));
    const swimmable=window.__sculptNavProbe().player.locomotion.includes('swim');
    choice.value='fly';choice.dispatchEvent(new Event('change',{bubbles:true}));
    const flying=window.__sculptNavProbe().player.locomotion.includes('fly');
    document.querySelector('#navigation-toggle').click();
    document.querySelector('#export').click();
    const encounterControl=document.querySelector('#sculpt-encounter-area-enabled');
    encounterControl.checked=${navStart.restoreEncounters};
    encounterControl.dispatchEvent(new Event('change',{bubbles:true}));
    return {swimmable,flying,
      json:document.querySelector('#json').value,
      after:window.__sculptNavProbe(),
      hudHidden:document.querySelector('#navigation-hud').hidden,
      stickHidden:document.querySelector('#navigation-stick').hidden};
  })()`);
  if(!navStop.swimmable||!navStop.flying||navStop.after.enabled||
      navStop.after.joystickAttached||!navStop.hudHidden||!navStop.stickHidden||
      navStop.json!==navStart.json)
    throw Error('V17 nav exit or immutable sculpture regression: '+JSON.stringify(navStop));
  console.log('V17 real keyboard and touch navigation / safe exit:',
    JSON.stringify({keyboardDistance:afterKeyboard.player.x-navStart.before.player.x,
      touchDistance:afterStick.player.x-afterKeyboard.player.x,
      mapUnchanged:navStop.json===navStart.json,hudHidden:navStop.hudHidden}));

  // V18: existing on-disk Material Registry visuals must change actual pixels
  // without writing a single authored height or water cell.
  const visualsV18=await run(`(async()=>{
    // Explicitly decode the FOUR official authored materials before measuring
    // their pixels. ResourceTiming is a network side effect, not proof that
    // an async image is ready (or present after a browser cache hit).
    // This gate still checks actual canvas differences + immutable map data.
    const officialMaterialNames=[
      'forest_floor_stylized_01.webp','mountain_rock_stylized_01.webp',
      'water_turquoise_stylized_01.webp','water_swamp_stylized_01.webp'
    ];
    const officialMaterialPaths=officialMaterialNames.map((name,index)=>
      './assets/exploration/materials/forest/'+
      (index<2?'surfaces/':'water/')+name);
    const decoded=await Promise.all(officialMaterialPaths.map(async path=>{
      const image=new Image();
      image.src=new URL(path,document.baseURI).href;
      try{await image.decode();}catch{return false;}
      return image.naturalWidth>0&&image.naturalHeight>0;
    }));
    document.querySelector('#reset').click();
    const wait=async()=>{await new Promise(ok=>setTimeout(ok,180));
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));};
    const snap=()=>{document.querySelector('#export').click();
      return document.querySelector('#json').value;};
    const pixels=()=>new Uint8Array(document.querySelector('#sculpt-canvas')
      .getContext('2d',{willReadFrequently:true}).getImageData(0,0,
        document.querySelector('#sculpt-canvas').width,
        document.querySelector('#sculpt-canvas').height).data);
    const diff=(a,b)=>{let n=0;
      for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||
        a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;
      return n;};
    await wait();const original=snap(),initial=pixels();
    const ground=document.querySelector('#material');
    ground.value='ground.forest_floor';
    ground.dispatchEvent(new Event('change',{bubbles:true}));
    await wait();const forest=pixels();
    ground.value='ground.mountain_rock';
    ground.dispatchEvent(new Event('change',{bubbles:true}));
    await wait();const mountain=pixels();
    const water=document.querySelector('#water-material');
    water.value='water.turquoise';
    water.dispatchEvent(new Event('change',{bubbles:true}));
    await wait();const turquoise=pixels();
    water.value='water.swamp';
    water.dispatchEvent(new Event('change',{bubbles:true}));
    await wait();const swamp=pixels();
    return {forestPixels:diff(initial,forest),mountainPixels:diff(forest,mountain),
      turquoisePixels:diff(mountain,turquoise),swampPixels:diff(turquoise,swamp),
      mapUnchanged:original===snap(),
      forestLoaded:decoded[0],mountainLoaded:decoded[1],
      turquoiseLoaded:decoded[2],swampLoaded:decoded[3],
      selected:window.__sculptLabProbe().waterMaterialId};
  })()`);
  if(visualsV18.forestPixels<30||visualsV18.mountainPixels<30||
      // Water selection is now a brush choice; real painted pixels and animation
      // are tested independently above. Do not infer a recolor from frame motion.
      !visualsV18.forestLoaded||!visualsV18.mountainLoaded||
      !visualsV18.turquoiseLoaded||!visualsV18.swampLoaded||
      !visualsV18.mapUnchanged||visualsV18.selected!=='water.swamp')
    throw Error('V18 real material image/pixel or data-isolation regression: '+JSON.stringify(visualsV18));
  console.log('V18 native visual palette real pixels:',JSON.stringify(visualsV18));
  await run("const pick=document.querySelector('#water-material');pick.value='water.clear_blue';pick.dispatchEvent(new Event('change',{bubbles:true}));");

  // Personal categories use the real IndexedDB metadata owner and the same
  // selection controls as native placements. Do not alter any scene IDs.
  const libraryLayout=await run(`(async()=>{
    document.querySelector('#mode-objects').click();
    const picker=document.querySelector('#object-library-picker');
    picker.open=true;
    const tree=document.querySelector('#object-library-tree');
    const manager=document.querySelector('#object-library-layout');
    manager.open=true;
    const q=id=>manager.querySelector('[data-library-layout="'+id+'"]');
    const until=async check=>{
      for(let i=0;i<100;i++){if(check())return;await new Promise(r=>setTimeout(r,30));}
      throw Error('Library control did not settle: '+q('status').textContent);
    };
    await until(()=>!q('add').disabled);
    const fixture='objectdef.building.house.blue_cottage.01';
    const native=tree.querySelector('[data-object-definition="'+fixture+'"]');
    if(!native)throw Error('Native fixture missing from tree');
    native.click();
    picker.open=true;
    q('category').value='';q('category').dispatchEvent(new Event('change'));
    q('name').value='Smoke village';q('add').click();
    await until(()=>!q('add').disabled&&q('category').value);
    const village=q('category').value;
    q('category').value='';q('category').dispatchEvent(new Event('change'));
    q('parent').value=village;q('name').value='Neige';q('add').click();
    await until(()=>!q('add').disabled&&q('category').value&&q('category').value!==village);
    const snow=q('category').value;
    q('target').value=snow;q('assign').click();
    await until(()=>!q('assign').disabled&&tree.querySelector('[data-personal-category="'+snow+'"] [data-object-definition="'+fixture+'"]'));
    const store=(await import('./src/storage/object-library-layout-store-v1.js')).createObjectLibraryLayoutStore();
    const saved=await store.load();
    const assigned=saved.layout.assignments[fixture]===snow;
    q('name').value='Hiver';q('rename').click();
    await until(()=>!q('rename').disabled&&tree.querySelector('[data-personal-category="'+snow+'"] summary').textContent.includes('Hiver'));
    const identity=document.querySelector('#object-definition').value===fixture;
    const count=tree.querySelectorAll('[data-object-definition="'+fixture+'"]').length;
    q('target').value='';q('assign').click();
    await until(()=>!q('assign').disabled&&!tree.querySelector('[data-personal-category="'+snow+'"] [data-object-definition="'+fixture+'"]'));
    q('remove').click();await until(()=>!q('add').disabled&&!tree.querySelector('[data-personal-category="'+snow+'"]'));
    q('category').value=village;q('category').dispatchEvent(new Event('change'));q('remove').click();
    await until(()=>!q('add').disabled&&!tree.querySelector('[data-personal-category="'+village+'"]'));
    manager.open=false;picker.open=false;
    if(window.__sculptObjectsProbe().active)document.querySelector('#mode-objects').click();
    return {assigned,identity,count,cleaned:(await store.load()).layout.categories.length===0};
  })()`);
  if(!libraryLayout.assigned||!libraryLayout.identity||libraryLayout.count!==1||!libraryLayout.cleaned)
    throw Error('Personal library layout regression: '+JSON.stringify(libraryLayout));
  console.log('Personal object library IndexedDB + native selection:',JSON.stringify(libraryLayout));

  // V20: REAL canvas pointer places a native catalog WorldObject, then undo,
  // redo, removal, scene export/import and native asset loading are exercised.
  const objectBegin=await run(`(()=>{
    document.querySelector('#flat').click();
    document.querySelector('#fit').click();
    document.querySelector('#mode-objects').click();
    const r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    // Explicit stable fixture: new native building families must not change which
    // previously-approved house visual this historical smoke proves.
    const select=document.querySelector('#object-definition');
    const fixture='objectdef.building.house.blue_cottage.01';
    if(![...select.options].some(option=>option.value===fixture))
      throw Error('V20 official house fixture missing');
    select.value=fixture;
    select.dispatchEvent(new Event('change',{bubbles:true}));
    return {position:{x:r.left+r.width*.5,y:r.top+r.height*.5},
      probe:window.__sculptObjectsProbe(),
      type:select.value,paletteVisible:!document.querySelector('#object-palette').hidden};
  })()`);
  if(!objectBegin.probe.active||!objectBegin.paletteVisible||
      !objectBegin.type.startsWith('objectdef.building.'))
    throw Error('V20 object catalog/palette missing: '+JSON.stringify(objectBegin));
  async function placeOrEraseObject(){
    const pt=objectBegin.position;
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:pt.x,y:pt.y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:pt.x,y:pt.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pt.x,y:pt.y,button:'left',clickCount:1});
    await sleep(180);
  }
  await placeOrEraseObject();
  const placed=await run(`(()=>{
    const probe=window.__sculptObjectsProbe();
    document.querySelector('#scene-export').click();
    window.__v20ExportedScene=document.querySelector('#json').value;
    return {probe,scene:JSON.parse(window.__v20ExportedScene),
      height:window.__sculptLabProbe()};
  })()`);
  if(placed.probe.count!==1||placed.scene.objects.length!==1||
      !placed.probe.exportsIncludeObjects)
    throw Error('V20 real canvas object placement or scene export failed: '+JSON.stringify(placed));
  await run("document.querySelector('#object-undo').click()");
  if((await run('window.__sculptObjectsProbe().count'))!==0)
    throw Error('V20 object undo failed');
  await run("document.querySelector('#object-redo').click()");
  if((await run('window.__sculptObjectsProbe().count'))!==1)
    throw Error('V20 object redo failed');
  await run("document.querySelector('#object-action').value='remove'");
  await placeOrEraseObject();
  if((await run('window.__sculptObjectsProbe().count'))!==0)
    throw Error('V20 object removal failed');

  const reimport=await run(`(()=>{
    document.querySelector('#json').value=window.__v20ExportedScene;
    document.querySelector('#import').click();
    return {probe:window.__sculptObjectsProbe(),
      terrain:window.__sculptLabProbe(),status:document.querySelector('#notice').textContent};
  })()`);
  if(reimport.probe.count!==1||!reimport.status.includes('Scène complète'))
    throw Error('V20 scene import lost object: '+JSON.stringify(reimport));
  // The native object probe reads the SAME cached Image consumed by the
  // real canvas painter. ResourceTiming is not reliable across cache hits.
  let nativeArt=false;
  for(let i=0;i<40;i++){
    nativeArt=await run("window.__sculptObjectsProbe().objects.some(o=>o.definition==='objectdef.building.house.blue_cottage.01'&&o.visualAssetReady)");
    if(nativeArt)break;
    await sleep(100);
  }
  if(!nativeArt)throw Error('V20 building visual not decoded by native object painter');
  const touchStart=await run(`(()=>{
    document.querySelector('#object-category').value='tree';
    document.querySelector('#object-category').dispatchEvent(new Event('change',{bubbles:true}));
    const select=document.querySelector('#object-definition');
    const snowy='objectdef.tree.snow.spruce_dense_01';
    const snowAvailable=[...select.options].some(option=>option.value===snowy);
    if(snowAvailable){
      select.value=snowy;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    document.querySelector('#object-action').value='place';
    return {...window.__sculptObjectsProbe(),snowAvailable,snowSelected:select.value===snowy};
  })()`);
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await send('Input.dispatchTouchEvent',{type:'touchStart',
    touchPoints:[{id:26,x:objectBegin.position.x,y:objectBegin.position.y}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(190);
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  const afterObjectTouch=await run('window.__sculptObjectsProbe()');
  if(afterObjectTouch.count!==2||!afterObjectTouch.objects.some(o=>o.definition.includes('tree')))
    throw Error('V20 actual touch planting a tree failed: '+JSON.stringify({touchStart,afterObjectTouch}));
  // Winter pack: verify the same native vegetation palette and renderer on real Chromium.
  if(!touchStart.snowAvailable||!touchStart.snowSelected||
     !afterObjectTouch.objects.some(o=>o.definition==='objectdef.tree.snow.spruce_dense_01'))
    throw Error('Snow tree is not selectable or placeable in real Chromium: '+JSON.stringify({touchStart,afterObjectTouch}));
  let snowResource=false;
  for(let i=0;i<40;i++){
    snowResource=await run("window.__sculptObjectsProbe().objects.some(o=>o.definition==='objectdef.tree.snow.spruce_dense_01'&&o.visualAssetReady)");
    if(snowResource)break;
    await sleep(100);
  }
  if(!snowResource)
    throw Error('Snow tree native WebP was not decoded by real 2.5D object painter');
  await run("document.querySelector('#navigation-toggle').click()");
  const walkingWithObjects=await run(`(()=>({
    walking:window.__sculptNavProbe().enabled,
    paletteHidden:document.querySelector('#object-palette').hidden,
    objects:window.__sculptObjectsProbe().count
  }))()`);
  if(!walkingWithObjects.walking||!walkingWithObjects.paletteHidden||walkingWithObjects.objects!==2)
    throw Error('V20 object palette overlaps live walking test: '+JSON.stringify(walkingWithObjects));
  await run("document.querySelector('#navigation-toggle').click()");
  await run("document.querySelector('#mode-ground').click()");
  if((await run('window.__sculptObjectsProbe().active'))!==false)
    throw Error('V20 returning to terrain brush did not close object palette');
  console.log('V20 native object placement/undo/export/import/asset Chromium:',
    JSON.stringify({objects:reimport.probe.count,assetLoaded:nativeArt,
      untouchedHeight:placed.scene.terrain.schemaVersion===1}));

  // V23 real mobile canvas: place 3-view house, select after placement,
  // rotate 137 degrees, switch front -> rear, export and import intact.
  const v23Config=await run(`(()=>{
    document.querySelector('#mode-objects').click();
    const cat=document.querySelector('#object-category');
    cat.value='building';cat.dispatchEvent(new Event('change',{bubbles:true}));
    const defs=document.querySelector('#object-definition');
    defs.value='objectdef.building.house.blue_cottage.01';
    defs.dispatchEvent(new Event('change',{bubbles:true}));
    const variant=document.querySelector('#object-variant');
    const views=[...variant.options].map(o=>o.value);
    variant.value='side';variant.dispatchEvent(new Event('change',{bubbles:true}));
    const mode=document.querySelector('#object-action');
    mode.value='place';mode.dispatchEvent(new Event('change',{bubbles:true}));
    return {views,visible:!document.querySelector('#object-variant-wrap').hidden};
  })()`);
  if(!v23Config.visible||v23Config.views.join(',')!=='front,side,back')
    throw Error('V23 existing house visual variants not exposed: '+JSON.stringify(v23Config));
  const sidePt={x:objectBegin.position.x-85,y:objectBegin.position.y};
  async function tapV23(){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:sidePt.x,y:sidePt.y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:sidePt.x,y:sidePt.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:sidePt.x,y:sidePt.y,button:'left',clickCount:1});
    await sleep(180);
  }
  await tapV23();
  const sidePlaced=await run('window.__sculptObjectsProbe()');
  if(sidePlaced.count!==3||!sidePlaced.objects.some(o=>o.visualVariantId==='side'))
    throw Error('V23 house placed in side perspective failed: '+JSON.stringify(sidePlaced));
  await run(`(()=>{
    const mode=document.querySelector('#object-action');
    mode.value='select';mode.dispatchEvent(new Event('change',{bubbles:true}));
    return true;
  })()`);
  await tapV23();
  const edited=await run(`(()=>{
    const variant=document.querySelector('#object-variant');
    variant.value='back';variant.dispatchEvent(new Event('change',{bubbles:true}));
    const angle=document.querySelector('#object-rotation');
    angle.value='137';angle.dispatchEvent(new Event('input',{bubbles:true}));
    angle.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#scene-export').click();
    window.__v23Scene=document.querySelector('#json').value;
    return {probe:window.__sculptObjectsProbe(),scene:JSON.parse(window.__v23Scene)};
  })()`);
  const updated=edited.probe.objects.find(o=>o.id===edited.probe.selectedId);
  if(!updated||updated.visualVariantId!=='back'||updated.rotationDeg!==137||
     edited.scene.objects.find(o=>o.id===updated.id)?.overrides.visualVariantId!=='back')
    throw Error('V23 house edit/rotation/export failed: '+JSON.stringify(edited));
  // Depth uses the actual selected placement, undo stack, and scene JSON,
  // not a test-only API or independently maintained editor value.
  const depthEdit=await run(`(()=>{
    const q=id=>document.querySelector('#'+id);
    const get=()=>window.__sculptObjectsProbe().objects.find(o=>o.id===window.__sculptObjectsProbe().selectedId);
    const before=get(),slider=q('object-depth-z'),visible=!q('object-depth-wrap').hidden;
    const autoValue=Number(slider.value),autoLabel=q('object-depth-reset').textContent;
    slider.value='80';slider.dispatchEvent(new Event('input',{bubbles:true}));
    slider.dispatchEvent(new Event('change',{bubbles:true}));
    const moved=get();q('scene-export').click();
    const exported=JSON.parse(q('json').value).objects.find(o=>o.id===before.id);
    q('object-undo').click();const undo=get()?.z;
    q('object-redo').click();const redo=get()?.z;
    slider.value='0';slider.dispatchEvent(new Event('input',{bubbles:true}));
    slider.dispatchEvent(new Event('change',{bubbles:true}));
    const zero=get()?.z;q('scene-export').click();
    const exportedZero=JSON.parse(q('json').value).objects.find(o=>o.id===before.id)?.transform.z;
    q('object-depth-reset').click();const reset=get()?.z;
    return {visible,before,moved,exported,undo,redo,zero,exportedZero,reset,autoValue,autoLabel};
  })()`);
  if(!depthEdit.visible||depthEdit.before.z!==-30||depthEdit.autoValue!==-30||!depthEdit.autoLabel.includes('(-30)')||depthEdit.moved.z!==80||
    depthEdit.exported.transform.z!==80||depthEdit.undo!==-30||depthEdit.redo!==80||
    depthEdit.zero!==0||depthEdit.exportedZero!==0||depthEdit.reset!==-30||
    depthEdit.moved.x!==depthEdit.before.x||depthEdit.moved.y!==depthEdit.before.y)
    throw Error('Native object Z control / export / undo failed: '+JSON.stringify(depthEdit));
  console.log('Native object depth control + export + undo/redo GREEN');
  let rearLoaded=false;
  for(let i=0;i<40;i++){
    rearLoaded=await run("window.__sculptObjectsProbe().objects.some(o=>o.id==="+JSON.stringify(updated.id)+"&&o.visualVariantId==='back'&&o.visualAssetReady)");
    if(rearLoaded)break;
    await sleep(100);
  }
  if(!rearLoaded)throw Error('V23 official rear house WebP was not decoded by native painter');
  await run(`(()=>{
    document.querySelector('#json').value=window.__v23Scene;
    document.querySelector('#import').click();
    return true;
  })()`);
  const afterV23Import=await run('window.__sculptObjectsProbe()');
  if(!afterV23Import.objects.some(o=>o.visualVariantId==='back'&&o.rotationDeg===137))
    throw Error('V23 house rear perspective lost after scene import: '+JSON.stringify(afterV23Import));
  // Windmill animation: choose the approved 3/4-left view, place on real
  // Canvas, and verify the official 12-frame WebP atlas is fetched.
  const windChosen=await run(`(()=>{
    const cat=document.querySelector('#object-category');
    cat.value='building';cat.dispatchEvent(new Event('change',{bubbles:true}));
    const def=document.querySelector('#object-definition');
    const wind='objectdef.building.windmill.01';
    const exists=[...def.options].some(o=>o.value===wind);
    if(exists){def.value=wind;def.dispatchEvent(new Event('change',{bubbles:true}));}
    const variant=document.querySelector('#object-variant');
    const views=[...variant.options].map(o=>o.value);
    if(views.includes('three_quarters_left')){
      variant.value='three_quarters_left';
      variant.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const mode=document.querySelector('#object-action');
    mode.value='place';mode.dispatchEvent(new Event('change',{bubbles:true}));
    return {exists,selected:def.value,views,view:variant.value};
  })()`);
  if(!windChosen.exists||windChosen.selected!=='objectdef.building.windmill.01'||
      windChosen.views.join(',')!=='front,three_quarters_left,three_quarters_right'||
      windChosen.view!=='three_quarters_left')
    throw Error('Windmill native animation variants unavailable: '+JSON.stringify(windChosen));
  const windPt={x:sidePt.x,y:sidePt.y};
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:windPt.x,y:windPt.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:windPt.x,y:windPt.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:windPt.x,y:windPt.y,button:'left',clickCount:1});
  // A cached atlas need not emit a new ResourceTiming row. Require
  // native Image readiness for the 3/4-left animated windmill instead.
  let windLive=null;
  for(let i=0;i<40;i++){
    windLive=await run("window.__sculptObjectsProbe()");
    if(windLive.objects.some(o=>o.definition==='objectdef.building.windmill.01'&&
       o.visualVariantId==='three_quarters_left'&&o.visualAssetReady))break;
    await sleep(100);
  }
  if(!windLive?.objects.some(o=>o.definition==='objectdef.building.windmill.01'&&
      o.visualVariantId==='three_quarters_left'&&o.visualAssetReady))
    throw Error('Windmill native atlas not ready in real Canvas: '+JSON.stringify(windLive));
  await run(`(()=>{document.querySelector('#json').value=window.__v23Scene;
    document.querySelector('#import').click();return true;})()`);
  // Elemental arena: actual native building selection + place + image load.
  // Restore the previous V23 scene so later checks observe identical object state.
  const arenaSelect=await run(`(()=>{
    const cat=document.querySelector('#object-category');
    cat.value='building';cat.dispatchEvent(new Event('change',{bubbles:true}));
    const def=document.querySelector('#object-definition');
    const arena='objectdef.building.arena.element.glace.01';
    const exists=[...def.options].some(o=>o.value===arena);
    if(exists){def.value=arena;def.dispatchEvent(new Event('change',{bubbles:true}));}
    const mode=document.querySelector('#object-action');
    mode.value='place';mode.dispatchEvent(new Event('change',{bubbles:true}));
    return {exists,selected:def.value};
  })()`);
  if(!arenaSelect.exists||arenaSelect.selected!=='objectdef.building.arena.element.glace.01')
    throw Error('Arène élémentaire absente de la bibliothèque native: '+JSON.stringify(arenaSelect));
  const arenaPt={x:sidePt.x,y:sidePt.y};
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:arenaPt.x,y:arenaPt.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:arenaPt.x,y:arenaPt.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:arenaPt.x,y:arenaPt.y,button:'left',clickCount:1});
  let arenaPlacement=null;
  for(let i=0;i<40;i++){
    arenaPlacement=await run("window.__sculptObjectsProbe()");
    if(arenaPlacement.objects.some(o=>o.definition==='objectdef.building.arena.element.glace.01'&&o.visualAssetReady))break;
    await sleep(100);
  }
  if(!arenaPlacement?.objects.some(o=>o.definition==='objectdef.building.arena.element.glace.01'&&o.visualAssetReady))
    throw Error('Arène élémentaire native non décodée en vrai Canvas: '+JSON.stringify(arenaPlacement));
  await run(`(()=>{document.querySelector('#json').value=window.__v23Scene;
    document.querySelector('#import').click();return true;})()`);
  await run("document.querySelector('#mode-ground').click()");
  console.log('V23 house 3 views/rotate/selected edit roundtrip Chromium:',
    JSON.stringify({views:v23Config.views,rotation:137,backAssetLoaded:rearLoaded}));

  // Use the native Scene importer to clear the older V20/V23 sample objects
  // before placing the winter house. Never mistake occupancy for an asset fault.
  // The V51 smoke restores the saved legacy fixture independently below.
  const emptyForWinter=await run(`(()=>{
    const scene=JSON.parse(window.__v23Scene);
    scene.objects=[];
    document.querySelector('#json').value=JSON.stringify(scene);
    document.querySelector('#import').click();
    return window.__sculptObjectsProbe().count;
  })()`);
  if(emptyForWinter!==0)
    throw Error('Native Sculpt import did not clear prior building placements');
  // Winter 2,5D: exercise real World Builder palette, actual canvas placement,
  // 3 directional visual variants, export/import and WebP network loading.
  const snowPicker=await run(`(()=>{
    document.querySelector('#mode-objects').click();
    const cat=document.querySelector('#object-category');
    cat.value='building';cat.dispatchEvent(new Event('change',{bubbles:true}));
    const defs=document.querySelector('#object-definition');
    const winter='objectdef.building.house.snow_alpine_timber_2p5d.01';
    const available=[...defs.options].some(o=>o.value===winter);
    if(available){
      defs.value=winter;defs.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const variant=document.querySelector('#object-variant');
    const views=[...variant.options].map(o=>o.value);
    variant.value='front';variant.dispatchEvent(new Event('change',{bubbles:true}));
    const mode=document.querySelector('#object-action');
    mode.value='place';mode.dispatchEvent(new Event('change',{bubbles:true}));
    return {available,views,visible:!document.querySelector('#object-variant-wrap').hidden};
  })()`);
  if(!snowPicker.available||!snowPicker.visible||snowPicker.views.join(',')!=='front,side,back')
    throw Error('Winter 2,5D building missing from real World Builder palette: '+JSON.stringify(snowPicker));
  const snowPt={x:sidePt.x,y:sidePt.y}; // Same proven land cell as V23
  async function tapSnow(){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:snowPt.x,y:snowPt.y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:snowPt.x,y:snowPt.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:snowPt.x,y:snowPt.y,button:'left',clickCount:1});
    await sleep(180);
  }
  await tapSnow();
  const snowPlaced=await run('window.__sculptObjectsProbe()');
  const snowObject=snowPlaced.objects.find(o=>o.definition==='objectdef.building.house.snow_alpine_timber_2p5d.01');
  if(!snowObject||snowObject.visualVariantId!=='front')
    throw Error('Winter 2,5D building not placed by real canvas pointer: '+JSON.stringify(snowPlaced));
  const snowAssets=['front','side','back'];
  for(const view of snowAssets){
    if(view!=='front'){
      await run(`(()=>{const action=document.querySelector('#object-action');
        action.value='select';action.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
      await tapSnow();
      await run(`(()=>{const variant=document.querySelector('#object-variant');
        variant.value='${view}';variant.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
    }
    // Resource Timing can disappear for a preloaded/cached author WebP.
    // Inspect the Image COMPLETE+naturalWidth of the ONE memoized native
    // WorldObject renderer instead. Missing/failed images still fail CLOSED.
    const assetReady=async()=>await run(`(()=>{
      const object=window.__sculptObjectsProbe().objects
        .find(o=>o.definition==='objectdef.building.house.snow_alpine_timber_2p5d.01');
      return object?.visualVariantId==='${view}'&&object.visualAssetReady===true;
    })()`);
    let loaded=await assetReady();
    for(let attempt=0;!loaded&&attempt<40;attempt++){
      await sleep(150);
      loaded=await assetReady();
    }
    if(!loaded)throw Error('Winter building official native Image not decoded in Chromium: '+view);
  }
  const snowScene=await run(`(()=>{
    document.querySelector('#scene-export').click();
    return {probe:window.__sculptObjectsProbe(),scene:JSON.parse(document.querySelector('#json').value)};
  })()`);
  const savedSnow=snowScene.scene.objects.find(o=>o.objectDefinitionId==='objectdef.building.house.snow_alpine_timber_2p5d.01');
  if(!savedSnow||savedSnow.overrides.visualVariantId!=='back')
    throw Error('Winter building 2.5D view not persisted through real Scene export');
  await run(`(()=>{
    document.querySelector('#json').value=JSON.stringify(${JSON.stringify(snowScene.scene)});
    document.querySelector('#import').click();return true;
  })()`);
  const winterImported=await run('window.__sculptObjectsProbe()');
  if(!winterImported.objects.some(o=>o.definition==='objectdef.building.house.snow_alpine_timber_2p5d.01'&&o.visualVariantId==='back'))
    throw Error('Winter building 2.5D view lost after Scene import');
  await run("document.querySelector('#mode-ground').click()");
  console.log('GREEN: winter building 3-view real Chromium palette, scene and WebP',JSON.stringify(snowPicker));
  // V51: Full browser path: the 7 native bridge families are selectable, a
  // four-direction view is applied, and a bridge alone may be placed on water.
  const bridgePicker=await run(`(()=>{
    const saved=JSON.parse(window.__v23Scene);
    saved.terrain.waterLevels=saved.terrain.levels.map(()=>7);
    document.querySelector('#json').value=JSON.stringify(saved);
    document.querySelector('#import').click();
    document.querySelector('#mode-objects').click();
    const category=document.querySelector('#object-category');
    category.value='bridge';category.dispatchEvent(new Event('change',{bubbles:true}));
    const choices=[...document.querySelector('#object-definition').options].map(o=>o.value);
    const bridge='objectdef.bridge.wood_rustic_2p5d.01';
    const def=document.querySelector('#object-definition');
    def.value=bridge;def.dispatchEvent(new Event('change',{bubbles:true}));
    const views=[...document.querySelector('#object-variant').options].map(o=>o.value);
    const variant=document.querySelector('#object-variant');
    variant.value='diagonal_right';variant.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#object-action').value='place';
    const length=document.querySelector('#object-bridge-length');
    const width=document.querySelector('#object-bridge-width');
    // V72: the 250% legacy V51 fixture now uses explicit independent axes.
    length.value='250';length.dispatchEvent(new Event('input',{bubbles:true}));
    width.value='250';width.dispatchEvent(new Event('input',{bubbles:true}));
    return {choices,views,sceneObjects:saved.objects.length,scaleMax:length.max,
      lengthVisible:!document.querySelector('#object-bridge-length-wrap').hidden,
      widthVisible:!document.querySelector('#object-bridge-width-wrap').hidden,
      category:window.__sculptObjectsProbe().categories};
  })()`);
  if(!bridgePicker.category.includes('bridge')||bridgePicker.choices.filter(x=>
      x.includes('_2p5d.')).length!==7||
      bridgePicker.views.join(',')!=='horizontal,vertical,diagonal_left,diagonal_right'||
      bridgePicker.scaleMax!=='300'||!bridgePicker.lengthVisible||!bridgePicker.widthVisible)
    throw Error('V51 bridge categories or directional views missing in real Chromium: '+JSON.stringify(bridgePicker));
  await send('Input.dispatchMouseEvent',{type:'mousePressed',
    x:objectBegin.position.x,y:objectBegin.position.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',
    x:objectBegin.position.x,y:objectBegin.position.y,button:'left',clickCount:1});
  const bridgePlaced=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const exported=JSON.parse(document.querySelector('#json').value);
    const probe=window.__sculptObjectsProbe();
    return {probe,object:exported.objects.find(o=>o.objectDefinitionId===
      'objectdef.bridge.wood_rustic_2p5d.01')};
  })()`);
  if(bridgePlaced.probe.count!==bridgePicker.sceneObjects+1||
     bridgePlaced.object?.overrides.visualVariantId!=='diagonal_right'||
     bridgePlaced.object?.transform.scaleX!==2.5)
    throw Error('V51 bridge cannot be placed over water / variant lost: '+JSON.stringify(bridgePlaced));
  // V63 real Chromium: use the ACTUAL bridge placed at 250% by the Objects
  // palette (not a fabricated mock) and compare its displayed rectangle to
  // the canonical WorldObject corridor. Former renderer used 96x96 square.
  const v63RealScale=await run(`(async()=>{
    const placements=await import('./src/world/world-object-placement-model.js?rev=sculpt-bridge-crossing-v55');
    const worldObject=await import('./src/world/world-object-model.js?rev=sculpt-bridge-crossing-v55');
    const drawing=await import('./src/render/sculpt-object-picking.js?rev=sculpt-bridge-dimensions-v63');
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    const placed=scene.objects.find(o=>o.objectDefinitionId==='objectdef.bridge.wood_rustic_2p5d.01');
    const bridge=placements.resolveWorldObjectPlacements([placed])[0];
    const rect=drawing.sculptObjectVisualRect(bridge,scene.terrain);
    const crossing=worldObject.bridgeTraversalRect(bridge);
    return {width:rect.width,height:rect.height,length:crossing.length,
      across:crossing.width,scale:placed.transform.scaleX};
  })()`);
  if(v63RealScale.scale!==2.5||
     Math.abs(v63RealScale.width-425)>0.01||
     Math.abs(v63RealScale.height-240)>0.01||
     Math.abs(v63RealScale.length/v63RealScale.width-.92)>0.01||
     Math.abs(v63RealScale.across/v63RealScale.height-.35)>0.01)
    throw Error('V63 real visible bridge sprite dimensions diverge from crossing at 250%: '+
      JSON.stringify(v63RealScale));
  console.log('V63 browser bridge 250% visual/physical aspect agrees:',JSON.stringify(v63RealScale));
  // V64 real pointer/selection/DRAG on a fully wet scene. The old editor
  // refused every pointermove across water, although the same bridge could
  // be placed there. Exercise the user-facing workflow, no synthetic model.
  const v64BridgeDrag=await run(`(async()=>{
    const camera=await import('./src/render/sculpt-camera-projection.js');
    const picking=await import('./src/render/sculpt-object-picking.js?rev=sculpt-bridge-dimensions-v63');
    const world=await import('./src/world/world-object-placement-model.js?rev=sculpt-bridge-crossing-v55');
    const model=await import('./src/world/sculpt-height-model.js');
    const editor=document.querySelector('#camera-view');
    editor.value='classic';editor.dispatchEvent(new Event('change',{bubbles:true}));
    const select=document.querySelector('#object-action');select.value='select';
    select.dispatchEvent(new Event('change',{bubbles:true}));
    const canvas=document.querySelector('#sculpt-canvas');
    canvas.scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    // The phone's Objects palette overlays the right of the Canvas.
    // Move only the test fixture bridge to an actually tappable left-side
    // position through the public scene Import action, not any editor API.
    const placement=scene.objects.find(o=>o.objectDefinitionId==='objectdef.bridge.wood_rustic_2p5d.01');
    placement.transform.x=Math.max(80,placement.transform.x-300);
    document.querySelector('#json').value=JSON.stringify(scene);
    document.querySelector('#import').click();
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const o=world.resolveWorldObjectPlacements([placement])[0];
    const visual=picking.sculptObjectVisualRect(o,model.importSculptTerrain(scene.terrain));
    const p=window.__sculptLabProbe(),bounds=canvas.getBoundingClientRect();
    const candidates=[0,-.12,-.23,.12].map(f=>{
      const v=camera.sculptCameraProject(camera.sculptCameraView('classic'),
        visual.x,visual.y+visual.height*f);
      const at={x:bounds.left+p.cameraPan.x+v.x*p.zoom,
        y:bounds.top+p.cameraPan.y+v.y*p.zoom};
      return {...at,hit:document.elementFromPoint(at.x,at.y)?.id};
    });
    return {at:candidates.find(c=>c.hit==='sculpt-canvas'),candidates,
      originalX:placement.transform.x,originalY:placement.transform.y,
      originalScale:placement.transform.scaleX,id:placement.id};
  })()`);
  if(!v64BridgeDrag.at)throw Error('V64 bridge drag target hidden: '+JSON.stringify(v64BridgeDrag));
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:v64BridgeDrag.at.x,y:v64BridgeDrag.at.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:v64BridgeDrag.at.x,y:v64BridgeDrag.at.y,button:'left',clickCount:1});
  const v64DragEnd={x:v64BridgeDrag.at.x+24,y:v64BridgeDrag.at.y};
  for(let k=1;k<=8;k++)await send('Input.dispatchMouseEvent',{
    type:'mouseMoved',x:v64BridgeDrag.at.x+24*k/8,y:v64BridgeDrag.at.y,
    button:'left',buttons:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:v64DragEnd.x,y:v64DragEnd.y,button:'left',clickCount:1});
  const v64Moved=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    const placement=scene.objects.find(o=>o.id===${JSON.stringify(v64BridgeDrag.id)});
    const probe=window.__sculptObjectsProbe();
    return {x:placement?.transform.x,y:placement?.transform.y,
      scale:placement?.transform.scaleX,selected:probe.selectedId};
  })()`);
  if(!(v64Moved.x>v64BridgeDrag.originalX+2)||
     v64Moved.scale!==v64BridgeDrag.originalScale)
    throw Error('V64 real wet bridge drag did not edit WorldObject center or lost scale: '+
      JSON.stringify({v64BridgeDrag,v64Moved}));
  console.log('V64 Chromium real 250% water bridge selected and dragged:',JSON.stringify(v64Moved));
  // Author a profile through the actual selected-object inspector and mouse
  // events on its sprite canvas, then verify the single native undo stack.
  const passageOpen=await run(`(async()=>{
    const root=document.querySelector('#object-passage-profile');
    if(!root||root.hidden)throw Error('Missing selected bridge passage inspector');
    root.open=true;root.querySelector('[data-passage="open"]').click();
    const save=root.querySelector('[data-passage="save"]');
    for(let i=0;i<60&&save.disabled;i++)await new Promise(ok=>setTimeout(ok,50));
    if(save.disabled)throw Error('Passage editor image unavailable');
    root.querySelector('[data-passage="tool"]').value='block';
    const canvas=root.querySelector('[data-passage="canvas"]');
    canvas.scrollIntoView({block:'center',inline:'nearest'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const b=canvas.getBoundingClientRect();
    const x=b.x+b.width/2,y=b.y+b.height/2;
    return {x,y,hit:document.elementFromPoint(x,y)===canvas,
      selected:window.__sculptObjectsProbe().selectedId};
  })()`);
  if(!passageOpen.hit||!passageOpen.selected)throw Error('Passage editor canvas is not reachable: '+JSON.stringify(passageOpen));
  // Retain the actual authoring canvas from the existing Chromium gate.
  // These artifacts are CI-only; never copied into the published site.
  const capturePassageCanvas=async name=>{
    const png=await run(`document.querySelector('[data-passage="canvas"]').toDataURL('image/png').split(',')[1]`);
    if(typeof png!=='string'||png.length<100)throw Error('Missing real passage canvas PNG');
    await mkdir('artifacts',{recursive:true});
    await writeFile('artifacts/'+name,Buffer.from(png,'base64'));
  };
  await capturePassageCanvas('object-passage-before.png');
  for(const tool of ['block','occlusion']){
    await run(`document.querySelector('[data-passage="tool"]').value='${tool}';true`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:passageOpen.x,y:passageOpen.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:passageOpen.x,y:passageOpen.y,button:'left',clickCount:1});
  }
  // Calibrate the real diagonal artwork using touch, not synthetic DOM clicks.
  const touchAnchors=await run(`(()=>{
    const canvas=document.querySelector('[data-passage="canvas"]'),b=canvas.getBoundingClientRect();
    const points=[{x:b.x+b.width*.38,y:b.y+b.height*.38},{x:b.x+b.width*.62,y:b.y+b.height*.62}];
    if(!points.every(p=>document.elementFromPoint(p.x,p.y)===canvas))throw Error('Passage anchors not reachable');
    return points;
  })()`);
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  for(const [i,tool] of ['a','b'].entries()){
    await run(`document.querySelector('[data-passage="tool"]').value='${tool}';true`);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...touchAnchors[i],id:1}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await capturePassageCanvas('object-passage-painted.png');
  const passageSaved=await run(`(()=>{
    const root=document.querySelector('#object-passage-profile');
    root.querySelector('[data-passage="save"]').click();
    const read=()=>{document.querySelector('#scene-export').click();return JSON.parse(document.querySelector('#json').value).objects.find(o=>o.id===${JSON.stringify(passageOpen.selected)})?.overrides?.passageProfiles;};
    const saved=read();document.querySelector('#object-undo').click();const undo=read();
    document.querySelector('#object-redo').click();const redo=read();
    document.querySelector('#object-undo').click();root.open=false;
    return {saved,undo:undo??null,redo};
  })()`);
  if(passageSaved.saved?.length!==1||!passageSaved.saved[0].rows.some(row=>row.includes('6'))||
    passageSaved.saved[0].occlusionMode!=='painted'||passageSaved.undo!==null||
    !(passageSaved.saved[0].a.x<.5&&passageSaved.saved[0].a.y<.5&&
      passageSaved.saved[0].b.x>.5&&passageSaved.saved[0].b.y>.5)||
    JSON.stringify(passageSaved.redo)!==JSON.stringify(passageSaved.saved))
    throw Error('Native passage painting/export/undo failed: '+JSON.stringify(passageSaved));
  console.log('Native object passage painting / export / undo GREEN');
  const contourTouch=await run(`(async()=>{
    const root=document.querySelector('#object-passage-profile');
    const q=id=>root.querySelector('[data-passage="'+id+'"]');
    root.open=true;q('open').click();
    for(let i=0;i<60&&q('save').disabled;i++)await new Promise(ok=>setTimeout(ok,50));
    if(q('save').disabled)throw Error('Multipoint image unavailable');
    if(q('tool').value!=='walk'||!q('point-tools').hidden)throw Error('Original paint-first opening changed');
    q('mode').value='sections';q('mode').dispatchEvent(new Event('change',{bubbles:true}));
    if(!q('section-controls').hidden||q('tool').value!=='points')throw Error('Multipoint interface must start simple');
    const model=await import('./src/world/world-object-placement-model.js');
    const assets=await import('./src/assets/world-object-asset-adapter.js');
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    const o=model.resolveWorldObjectPlacements([scene.objects.find(o=>o.id===${JSON.stringify(passageOpen.selected)})])[0];
    const asset=assets.resolveWorldObjectAsset(o.visual.assetId),img=new Image();
    img.src=asset.path;await img.decode();
    const canvas=q('canvas');
    canvas.scrollIntoView({block:'center',inline:'nearest'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const box=canvas.getBoundingClientRect(),scale=Math.min(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    const vertical=o.visual.bridgeArtOrientation==='vertical'||o.visual.assetId.includes('.vertical.');
    const at=(x,y)=>({x:box.x+(canvas.width/2+(x-.5)*w)*box.width/canvas.width,y:box.y+(canvas.height/2+(y-.5)*h)*box.height/canvas.height});
    const plus=vertical?at(.675,.5):at(.5,.325);
    const moved=vertical?at(.70,.5):at(.5,.30);
    if(document.elementFromPoint(plus.x,plus.y)!==canvas||document.elementFromPoint(moved.x,moved.y)!==canvas)throw Error('Direct contour handles not reachable');
    return {plus,moved,vertical};
  })()`);
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...contourTouch.plus,id:1}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...contourTouch.plus,id:1}]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...contourTouch.moved,id:1}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  const multipoint=await run(`(async()=>{
    const root=document.querySelector('#object-passage-profile'),q=id=>root.querySelector('[data-passage="'+id+'"]');
    if(q('point-count').textContent!=='6 points')throw Error('Touch on + did not add two points');
    q('undo').click();
    if(q('point-count').textContent!=='6 points')throw Error('Undo of drag removed a section');
    q('undo').click();
    if(q('point-count').textContent!=='4 points')throw Error('Undo of touch insertion failed');
    // There are two separate history entries: insertion and handle drag.
    // Redo insertion restores the third section; redo drag keeps it.
    q('redo').click();
    if(q('point-count').textContent!=='6 points')throw Error('Redo of touch insertion failed');
    q('redo').click();
    if(q('point-count').textContent!=='6 points')throw Error('Redo of touch drag removed a section');
    q('point-edit').click();
    if(q('tool').value!=='walk'||!q('section-controls').hidden)throw Error('Return to paint-first interface failed');
    q('point-edit').click();
    if(q('tool').value!=='points')throw Error('Return to contour failed');
    q('expert-toggle').click();
    if(q('section-index').options.length!==3)throw Error('Third section missing');
    q('section-index').value='1';q('section-index').dispatchEvent(new Event('change',{bubbles:true}));
    q('section-position').value='45';q('section-position').dispatchEvent(new Event('change',{bubbles:true}));
    q('physical-enable').click();
    if(q('physical-settings').hidden)throw Error('Physical controls hidden');
    q('physical-left').value='-100';q('physical-left').dispatchEvent(new Event('change',{bubbles:true}));
    q('physical-right').value='80';q('physical-right').dispatchEvent(new Event('change',{bubbles:true}));
    const physicalPng=q('physical-preview').toDataURL('image/png').split(',')[1];
    const png=q('canvas').toDataURL('image/png').split(',')[1];
    q('save').click();
    const read=()=>{document.querySelector('#scene-export').click();return JSON.parse(document.querySelector('#json').value).objects.find(o=>o.id===${JSON.stringify(passageOpen.selected)})?.overrides?.passageProfiles;};
    const saved=read();document.querySelector('#object-undo').click();const undo=read()??null;root.open=false;
    return {saved,undo,png,physicalPng};
  })()`);
  if(multipoint.saved?.[0]?.version!==2||multipoint.saved[0].sections.length!==3||multipoint.undo!==null||
    multipoint.saved[0].sections[1].t!==.45||multipoint.saved[0].sections[1].support?.left!==-1||
    multipoint.saved[0].sections[1].support?.right!==.8||
    !(contourTouch.vertical?multipoint.saved[0].sections[1].left.x>.685:multipoint.saved[0].sections[1].left.y<.315))
    throw Error('Native multipoint export / undo failed: '+JSON.stringify({...multipoint,png:undefined,physicalPng:undefined}));
  await writeFile('artifacts/object-passage-multipoint.png',Buffer.from(multipoint.png,'base64'));
  await writeFile('artifacts/object-passage-physical.png',Buffer.from(multipoint.physicalPng,'base64'));
  console.log('Native multipoint section insertion / undo / redo / export and physical width GREEN');
  // Persist the actual calibrated profile as a reusable model via the same
  // authoring controls, then reload the committed IDB record and apply to map.
  const modelSaved=await run(`(async()=>{
    const root=document.querySelector('#object-passage-profile'),q=id=>root.querySelector('[data-passage="'+id+'"]');
    const library=document.querySelector('#object-passage-model-library'),l=id=>library.querySelector('[data-passage-model="'+id+'"]');
    const until=async(fn,label)=>{for(let i=0;i<100&&!fn();i++)await new Promise(r=>setTimeout(r,50));if(!fn())throw Error(label);};
    const store=(await import('./src/storage/object-library-layout-store-v1.js')).createObjectLibraryLayoutStore();
    const contract=await import('./src/objects/object-passage-model-library-v1.js');
    const catalog=(await import('./src/objects/object-definition-catalog.js')).objectDefinitionCatalogV1;
    const read=()=>{document.querySelector('#scene-export').click();return JSON.parse(document.querySelector('#json').value).objects.find(o=>o.id===${JSON.stringify(passageOpen.selected)});};
    const before=read();
    if(before.overrides?.passageProfiles?.length)throw Error('Fixture must start without model snapshots');
    root.open=true;q('open').click();await until(()=>!q('save').disabled,'Passage sprite unavailable');
    q('width').value='41';q('width').dispatchEvent(new Event('change',{bubbles:true}));
    q('model-save').click();await until(()=>q('status').textContent.includes('Modèle enregistré'),'Model save failed');
    const saved=await store.loadPassageModels();
    const entry=saved.models.entries.find(e=>e.definitionId===before.objectDefinitionId);
    if(entry?.profile.width!==.41)throw Error('Persisted profile missing');
    q('cancel').click();
    if(JSON.stringify(read())!==JSON.stringify(before))throw Error('Saving a model changed an existing placement');
    library.open=true;l('reload').click();await until(()=>!l('apply').disabled,'Model reload failed');
    const exported=contract.exportPassageModelLibrary(saved.models);
    const roundtrip=contract.importPassageModelLibrary(JSON.stringify(exported),catalog);
    if(JSON.stringify(roundtrip)!==JSON.stringify(saved.models))throw Error('Model export roundtrip failed');
    const transferred=new DataTransfer();
    transferred.items.add(new File([JSON.stringify(exported)],'calibrages.json',{type:'application/json'}));
    l('import').files=transferred.files;l('import').dispatchEvent(new Event('change',{bubbles:true}));
    await until(()=>l('status').textContent.includes('importés')&&!l('apply').disabled,'Model import failed');
    l('apply').click();await until(()=>l('status').textContent.includes('mis à jour')&&!l('apply').disabled,'Model application failed');
    const applied=read();
    document.querySelector('#object-undo').click();
    const undone=read();library.open=false;root.open=false;
    // Keep this fixture isolated from subsequent placement tests; restore
    // previous metadata with the existing optimistic revision transaction.
    const committed=await store.loadPassageModels();
    const next={version:1,entries:committed.models.entries.filter(e=>e.definitionId!==before.objectDefinitionId)};
    await store.savePassageModels(next,committed.revision);
    l('reload').click();await until(()=>!l('apply').disabled,'Model fixture cleanup failed');
    return {applied:applied.overrides?.passageProfiles?.find(p=>p.assetId===entry.profile.assetId)?.width,undone:JSON.stringify(undone)===JSON.stringify(before)};
  })()`);
  if(modelSaved.applied!==.41||!modelSaved.undone)throw Error('Native passage model library route failed: '+JSON.stringify(modelSaved));
  console.log('Native passage model save / IndexedDB reload / JSON import / explicit map application / undo GREEN');
  // Any placement, even a bridge, owns its own interaction. Exercise the
  // actual inspector and export, then undo to preserve this regression fixture.
  const interaction=await run(`(()=>{
    const get=k=>document.querySelector('#object-interaction-'+k);
    const selected=window.__sculptObjectsProbe().selectedId;
    if(!selected||get('details').hidden)throw Error('No selected-object interaction inspector');
    get('details').open=true;get('enabled').checked=true;
    get('enabled').dispatchEvent(new Event('change',{bubbles:true}));
    get('action').value='reward';get('action').dispatchEvent(new Event('change',{bubbles:true}));
    get('label').value='Fouiller';get('message').value='Une récompense cachée.';
    get('currency').value='15';get('radius').value='75';get('save').click();
    document.querySelector('#scene-export').click();
    const objects=JSON.parse(document.querySelector('#json').value).objects;
    const saved=objects.find(o=>o.id===selected)?.overrides?.interaction;
    const others=objects.filter(o=>o.id!==selected&&o.overrides?.interaction).length;
    document.querySelector('#object-undo').click();
    document.querySelector('#scene-export').click();
    const undone=!JSON.parse(document.querySelector('#json').value).objects.find(o=>o.id===selected)?.overrides?.interaction;
    get('details').open=false;
    return {saved,others,undone};
  })()`);
  if(interaction.saved?.currency!==15||interaction.saved?.action!=='reward'||interaction.saved?.once!==true||interaction.others||!interaction.undone)
    throw Error('Selected placement interaction authoring/export/undo invalid: '+JSON.stringify(interaction));
  console.log('GREEN native selected object interaction inspector, export and undo',JSON.stringify(interaction));

  // V72 browser gate: use the REAL selected bridge after drag, operate each
  // visible slider and change the visual orientation before scene export.
  const v72Dimensions=await run(`(async()=>{
    const length=document.querySelector('#object-bridge-length');
    const width=document.querySelector('#object-bridge-width');
    const variant=document.querySelector('#object-variant');
    const probe=window.__sculptObjectsProbe();
    if(!probe.bridgeDimensionsVisible||!probe.selectedId)
      return {error:'selected bridge controls hidden',probe};
    length.value='200';length.dispatchEvent(new Event('input',{bubbles:true}));
    length.dispatchEvent(new Event('change',{bubbles:true}));
    width.value='70';width.dispatchEvent(new Event('input',{bubbles:true}));
    width.dispatchEvent(new Event('change',{bubbles:true}));
    variant.value='vertical';variant.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    const placement=scene.objects.find(o=>o.id===window.__sculptObjectsProbe().selectedId);
    const placements=await import('./src/world/world-object-placement-model.js');
    const model=await import('./src/world/world-object-model.js');
    const drawing=await import('./src/render/sculpt-object-picking.js');
    const h=await import('./src/world/sculpt-height-model.js');
    const bridge=placements.resolveWorldObjectPlacements([placement])[0];
    const sprite=drawing.sculptObjectVisualRect(bridge,h.importSculptTerrain(scene.terrain));
    const deck=model.bridgeTraversalRect(bridge);
    // V73: real selected vertical bridge in Chromium must repaint ONLY the
    // left/right rail strips, not a full-width plank band over the hero.
    const masker=await import('./src/render/sculpt-bridge-deck-layers.js?rev=sculpt-bridge-deck-anchor-v67-mask-v68-vertical-v73');
    const lift=masker.sculptBridgeDeckArtShift(sprite,bridge);
    const strips=masker.sculptBridgeForegroundRegions(sprite,lift,bridge);
    const covers=(r,x,y)=>x>=r.x&&x<=r.x+r.width&&y>=r.y&&y<=r.y+r.height;
    return {selected:window.__sculptObjectsProbe().selectedId,
      x:placement.transform.scaleX,y:placement.transform.scaleY,
      variant:bridge.visual.variantId,
      sprite:{width:sprite.width,height:sprite.height},
      deck:{length:deck.length,width:deck.width},
      verticalRailPass:{count:strips.length,
        leftRail:strips.some(r=>covers(r,-sprite.width*.45,sprite.height*.2)),
        rightRail:strips.some(r=>covers(r,sprite.width*.45,sprite.height*.2)),
        centerBoardsRepainted:strips.some(r=>covers(r,0,sprite.height*.2))}};
  })()`);
  if(v72Dimensions.selected!==v64BridgeDrag.id||
    v72Dimensions.x!==2||v72Dimensions.y!==.7||
    v72Dimensions.variant!=='vertical'||
    Math.abs(v72Dimensions.sprite.width-96*.7)>.01||
    Math.abs(v72Dimensions.sprite.height-170*2)>.01||
    Math.abs(v72Dimensions.deck.width-96*.7*.35)>.01||
    Math.abs(v72Dimensions.deck.length-170*2*.92)>.01||
    v72Dimensions.verticalRailPass.count!==2||
    !v72Dimensions.verticalRailPass.leftRail||
    !v72Dimensions.verticalRailPass.rightRail||
    v72Dimensions.verticalRailPass.centerBoardsRepainted)
    throw Error('V72 selected bridge dimensions or vertical geometry diverged: '+
      JSON.stringify(v72Dimensions));
  console.log('V72 Chromium independent length/width and vertical bitmap PASS:',JSON.stringify(v72Dimensions));
  await run(`(()=>{
    document.querySelector('#json').value=window.__v23Scene;
    document.querySelector('#import').click();
    document.querySelector('#mode-ground').click();
    return true;
  })()`);
  console.log('V51 canonical bridges selectable/4 views/placed over water Chromium:',
    JSON.stringify({bridgeFamilies:7,views:bridgePicker.views,variant:'diagonal_right'}));

  // V24: In Chromium with an existing nonempty V23 house/tree scene, simulate
  // authored water, then test flatten-in-place, cancel New Map and confirm New Map.
  const wetScene=await run(`(()=>{
    const scene=JSON.parse(window.__v23Scene);
    const col=7,row=5;
    scene.terrain.waterLevels[row*scene.terrain.width+col]=6;
    document.querySelector('#json').value=JSON.stringify(scene);
    document.querySelector('#import').click();
    const before=window.__sculptLabProbe();
    document.querySelector('#flat').click();
    const after=window.__sculptLabProbe();
    document.querySelector('#undo').click(); // dry reset remains undoable
    const restored=window.__sculptLabProbe();
    document.querySelector('#scene-export').click();
    window.__v24OldScene=document.querySelector('#json').value;
    return {before,after,restored,objects:JSON.parse(window.__v24OldScene).objects.length};
  })()`);
  if(wetScene.before.objects<2||wetScene.after.objects!==wetScene.before.objects||
     wetScene.after.wetCells!==0||wetScene.after.authoredWaterCells!==0||
     wetScene.restored.wetCells!==wetScene.before.wetCells||
     wetScene.after.width!==wetScene.before.width||
     wetScene.objects!==wetScene.before.objects)
    throw Error('V24 flat must clear water as before, keep objects/dimensions and remain undoable: '+JSON.stringify(wetScene));
  const beforeCancel=await run(`(()=>{
    document.querySelector('#new-map-toggle').click();
    return {open:!document.querySelector('#new-map-panel').hidden,
      expanded:document.querySelector('#new-map-toggle').getAttribute('aria-expanded'),
      createDisabled:document.querySelector('#new-map-create').disabled,
      proposedWidth:document.querySelector('#new-map-width').value};
  })()`);
  if(!beforeCancel.open||beforeCancel.expanded!=='true'||!beforeCancel.createDisabled||
     Number(beforeCancel.proposedWidth)!==wetScene.before.width)
    throw Error('V24 new map panel/confirmation not exposed: '+JSON.stringify(beforeCancel));
  const canceled=await run(`(()=>{
    document.querySelector('#new-map-width').value='18';
    document.querySelector('#new-map-height').value='12';
    document.querySelector('#new-map-cancel').click();
    document.querySelector('#scene-export').click();
    return {map:window.__sculptLabProbe(),
      scene:document.querySelector('#json').value,
      oldScene:window.__v24OldScene,
      closed:document.querySelector('#new-map-panel').hidden};
  })()`);
  if(!canceled.closed||canceled.scene!==canceled.oldScene||
     canceled.map.objects!==wetScene.before.objects)
    throw Error('V24 cancel mutated existing scene: '+JSON.stringify(canceled));
  const newMap=await run(`(()=>{
    document.querySelector('#new-map-toggle').click();
    document.querySelector('#new-map-width').value='18';
    document.querySelector('#new-map-height').value='12';
    const agreed=document.querySelector('#new-map-confirm');
    agreed.checked=true;agreed.dispatchEvent(new Event('change',{bubbles:true}));
    const ready=!document.querySelector('#new-map-create').disabled;
    document.querySelector('#new-map-create').click();
    const notice=document.querySelector('#notice').textContent;
    document.querySelector('#scene-export').click();
    return {ready,created:window.__sculptLabProbe(),
      scene:JSON.parse(document.querySelector('#json').value),
      oldJson:document.querySelector('#json').value,
      panelClosed:document.querySelector('#new-map-panel').hidden,
      notice};
  })()`);
  if(!newMap.ready||!newMap.panelClosed||newMap.created.width!==18||
     newMap.created.height!==12||newMap.created.objects!==0||
     newMap.created.wetCells!==0||newMap.created.authoredWaterCells!==0||
     newMap.created.undoCount!==0||newMap.created.redoCount!==0||
     newMap.created.faceCount!==0||newMap.scene.objects.length!==0||
     newMap.created.roadVisible||newMap.created.exampleRoadEnabled||
     newMap.scene.terrain.waterLevels.some(n=>n!==-1)||
     !newMap.notice.includes('Carte vierge créée'))
    throw Error('V24 new map did not reset scene and editor history: '+JSON.stringify(newMap));
  await run("document.querySelector('#navigation-toggle').click()");
  const navV24=await run('window.__sculptNavProbe()');
  if(!navV24.enabled||!navV24.player||!navV24.joystickAttached||navV24.speed!==220)
    throw Error('V24 new map lost validated navigation/camera: '+JSON.stringify(navV24));
  const v25Imported=await run(`(()=>{
    document.querySelector('#import').click();
    return window.__sculptLabProbe();
  })()`);
  if(v25Imported.roadVisible||v25Imported.exampleRoadEnabled)
    throw Error('V25 import restored phantom decorative road: '+JSON.stringify(v25Imported));
  await run("document.querySelector('#navigation-toggle').click()");
  console.log('V24 new blank map, confirmed reset and cancellation Chromium:',
    JSON.stringify({dimensions:'18x12',oldObjects:wetScene.before.objects,
      oldWaterCells:wetScene.before.wetCells,newObjects:newMap.created.objects,
      newWaterCells:newMap.created.wetCells,undoCount:newMap.created.undoCount,
      navigationAfterCreate:navV24.enabled}));

  // V27 REAL canvas painting, edit undo/redo, exported WorldSurface and new map cleanup.
  const v27Ready=await run(`(()=>{
    document.querySelector('#mode-surface').click();
    const r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const p=window.__sculptLabProbe(), w=p.width*28,h=p.height*21+7*18;
    const panX=(r.width-w*p.zoom)/2;
    const panY=(r.height-h*p.zoom)/2+7*18*p.zoom;
    const cell=(col,row)=>({x:r.left+panX+(col+.5)*28*p.zoom,
      y:r.top+panY+((row+.5)*21-2*18)*p.zoom});
    const material=document.querySelector('#surface-material');
    material.value='road.dirt';material.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#surface-family').value='road';
    const base=document.querySelector('#surface-base-family');
    base.value='mountain';base.dispatchEvent(new Event('change',{bubbles:true}));
    return {active:window.__sculptSurfaceProbe().active,
      start:cell(3,4),end:cell(9,4),zone:cell(8,8)};
  })()`);
  if(!v27Ready.active)throw Error('V27 texture palette not activated');
  async function paintSurface(from,to){
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:from.x,y:from.y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:from.x,y:from.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:to.x,y:to.y,button:'left',buttons:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:to.x,y:to.y,button:'left',clickCount:1});
    await sleep(260);
  }
  await paintSurface(v27Ready.start,v27Ready.end);
  const v27Road=await run('window.__sculptSurfaceProbe()');
  if(v27Road.routes!==1||v27Road.zones!==0||v27Road.features[0].materialId!=='road.dirt'||
     v27Road.features[0].terrainFamilyId!=='road'||v27Road.baseTerrainFamilyId!=='mountain')
    throw Error('V27 real mouse stroke did not author WorldSurface road: '+JSON.stringify(v27Road));
  await run("document.querySelector('#surface-undo').click()");
  if((await run('window.__sculptSurfaceProbe().routes'))!==0)
    throw Error('V27 undo did not remove surface route');
  await run("document.querySelector('#surface-redo').click()");
  if((await run('window.__sculptSurfaceProbe().routes'))!==1)
    throw Error('V27 redo did not restore surface route');
  await run(`(()=>{
    document.querySelector('#surface-material').value='ground.sand';
    document.querySelector('#surface-family').value='snow';
    return true;
  })()`);
  await paintSurface(v27Ready.zone,v27Ready.zone);
  const v27Zone=await run('window.__sculptSurfaceProbe()');
  if(v27Zone.zones!==1||v27Zone.features[1].materialId!=='ground.sand'||
     v27Zone.features[1].terrainFamilyId!=='snow')
    throw Error('V27 zoned sand material failed: '+JSON.stringify(v27Zone));
  await sleep(440);
  const v27Visual=await run(`(()=>{
    document.querySelector('#scene-export').click();
    window.__v27Scene=document.querySelector('#json').value;
    return {scene:JSON.parse(window.__v27Scene),
      probe:window.__sculptSurfaceProbe(),
      painted:window.__sculptLabProbe().paintedCells};
  })()`);
  if(v27Visual.scene.surface.version!==3||
      v27Visual.scene.surface.baseTerrainFamilyId!=='mountain'||
      v27Visual.scene.surface.zones[0].terrainFamilyId!=='snow'||
      v27Visual.scene.surface.routes.length!==1||v27Visual.scene.surface.zones.length!==1||
      !v27Visual.probe.texturesLoaded.includes('road.dirt')||
      !v27Visual.probe.texturesLoaded.includes('ground.sand')||
      v27Visual.painted<=0)
    throw Error('V27 native texture assets/terrain raster/export missing: '+JSON.stringify(v27Visual));
  const v27Reload=await run(`(()=>{
    document.querySelector('#json').value=window.__v27Scene;
    document.querySelector('#import').click();
    return window.__sculptSurfaceProbe();
  })()`);
  if(v27Reload.routes!==1||v27Reload.zones!==1||
     v27Reload.baseTerrainFamilyId!=='mountain'||
     v27Reload.features[1].terrainFamilyId!=='snow')
    throw Error('V27 imported WorldSurface routes/zones lost: '+JSON.stringify(v27Reload));
  // Author route border: existing route, optional sides, real pixels, reload and eraser.
  const roadConfig=await run(`(()=>{
    const material=document.querySelector('#surface-material');
    material.value='road.dirt';material.dispatchEvent(new Event('change',{bubbles:true}));
    const action=document.querySelector('#surface-action');action.value='edit';action.dispatchEvent(new Event('change',{bubbles:true}));
    return !document.querySelector('#road-style-controls').hidden;
  })()`);
  if(!roadConfig)throw Error('Road border controls not available');
  const undoVisible=await run(`(()=>{const b=document.querySelector('#surface-undo'),r=b.getBoundingClientRect(),p=document.querySelector('#surface-palette').getBoundingClientRect();return !b.closest('details')&&r.top>=p.top&&r.bottom<=p.bottom;})()`);
  if(!undoVisible)throw Error('Undo hidden from the surface panel');
  await paintSurface(v27Ready.start,v27Ready.start);
  const beforeBorder=await run(`(()=>{const c=document.querySelector('#sculpt-canvas');const ctx=c.getContext('2d');return Array.from(ctx.getImageData(0,0,c.width,c.height).data.filter((_,i)=>i%64===0));})()`);
  await run(`(()=>{
    const sides=document.querySelector('#road-border-sides');
    sides.value='both';sides.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#road-border-asset').value='road-border.bordure_bois';
    document.querySelector('#road-border-width').value='12';
    const apply=document.querySelector('#road-border-apply');if(apply.disabled)throw Error('No selected road');
    apply.click();
  })()`);
  for(let i=0;i<40;i++){if(await run("window.__sculptSurfaceProbe().texturesLoaded.includes('road-border.bordure_bois')"))break;await sleep(100);}
  const styled=await run('window.__sculptSurfaceProbe()');
  if(!styled.features[0].border?.enabled||!styled.texturesLoaded.includes('road-border.bordure_bois')||styled.features[0].border.left.width!==12||styled.features[0].border.right.width!==12||styled.features[0].border.left.assetId!==styled.features[0].border.right.assetId)throw Error('Road border assets/model missing: '+JSON.stringify(styled));
  await sleep(200);
  const afterBorder=await run(`(()=>{const c=document.querySelector('#sculpt-canvas');return Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data.filter((_,i)=>i%64===0));})()`);
  if(!afterBorder.some((v,i)=>v!==beforeBorder[i]))throw Error('Road border did not alter actual canvas pixels');
  await run("document.querySelector('#road-curve-convert').click()");
  const curved=await run('window.__sculptSurfaceProbe().features[0]');
  if(!curved.knots||curved.knots<2)throw Error('Road curve knots missing');
  await run(`(()=>{document.querySelector('#scene-export').click();const j=JSON.parse(document.querySelector('#json').value);
    if(!j.surface.routes[0].knots||!j.surface.routes[0].border)throw Error('Road curve/style absent on export');
    window.__roadBorderScene=document.querySelector('#json').value;
    document.querySelector('#import').click();
  })()`);
  const reloadedRoad=await run('window.__sculptSurfaceProbe().features[0]');
  if(!reloadedRoad.border?.enabled||!reloadedRoad.knots)throw Error('Road style/curve round trip failed');
  // Actual side toggles and cleaned concrete image, not just model options.
  await paintSurface(v27Ready.start,v27Ready.start);
  await run(`(()=>{const sides=document.querySelector('#road-border-sides');sides.value='left';sides.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#road-border-asset').value='road-border.bordure_beton';document.querySelector('#road-border-width').value='10';
    const apply=document.querySelector('#road-border-apply');if(apply.disabled)throw Error('Road selection missing after reload');apply.click();})()`);
  for(let i=0;i<40;i++){if(await run("window.__sculptSurfaceProbe().texturesLoaded.includes('road-border.bordure_beton')"))break;await sleep(100);}
  const oneSide=await run('window.__sculptSurfaceProbe()');
  if(!oneSide.features[0].border?.enabled||oneSide.features[0].border.right||oneSide.features[0].border.left.width!==10||
    !oneSide.texturesLoaded.includes('road-border.bordure_beton'))throw Error('One-side road border or cleaned asset unavailable');
  await run(`(()=>{const sides=document.querySelector('#road-border-sides');sides.value='none';sides.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#road-border-apply').click();})()`);
  if((await run('window.__sculptSurfaceProbe().features[0].border.enabled'))!==false)throw Error('Disable road borders failed');
  await run("document.querySelector('#surface-undo').click()");
  const restoredSide=await run('window.__sculptSurfaceProbe().features[0].border');
  if(!restoredSide?.enabled||restoredSide.right||restoredSide.left.width!==10)throw Error('Visible undo did not restore previous border style');
  // V3 reproduces the author's 206% view, wide wood and short irregular bends.
  // Read actual decoded WebP pixels through the same renderer, not a mock.
  const curveV3=await run(`(async()=>{
    const {roadBorderCellPainter,roadBorderField,roadBorderTextureAt,ROAD_BORDER_ASSETS}=await import('./src/render/road-border-renderer-v1.js');
    const asset=ROAD_BORDER_ASSETS.find(a=>a.id==='road-border.bordure_bois');
    const image=new Image();image.src=asset.path;await image.decode();
    const style={assetId:asset.id,width:28,scale:1.5,offset:-5,spacing:10,opacity:1};
    const route={id:'curve-v3',width:84,materialId:'road.dirt',points:[{x:55,y:115},{x:135,y:103},{x:170,y:105},{x:177,y:111},{x:180,y:119},{x:190,y:126},{x:209,y:140},{x:235,y:168},{x:270,y:220}],border:{enabled:true,left:style,right:style}};
    const routes=Object.freeze([route]),tile={width:28,height:21,rise:18},terrain={width:13,height:15};
    const w=terrain.width*tile.width,h=terrain.height*tile.height,scale=2;
    const layer=document.createElement('canvas');layer.width=w*scale;layer.height=h*scale;
    const ctx=layer.getContext('2d',{willReadFrequently:true});ctx.scale(scale,scale);
    const painter=roadBorderCellPainter(ctx,terrain,tile,routes,new Map([[asset.id,[image]]]));
    if(!painter)throw Error('V3 renderer unavailable');
    for(let row=0;row<terrain.height;row++)for(let col=0;col<terrain.width;col++){
      if(!painter.hasCell(col,row))continue;
      ctx.save();ctx.beginPath();ctx.rect(col*tile.width,row*tile.height,tile.width,tile.height);ctx.clip();painter(col,row,0);ctx.restore();
    }
    const rgba=ctx.getImageData(0,0,layer.width,layer.height).data;
    const d=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
    let visible=0,leak=0,core=0,corePainted=0,nearLeft=0,nearRight=0;
    const field=roadBorderField(routes);
    for(let y=0;y<layer.height;y++)for(let x=0;x<layer.width;x++){
      const p={x:(x+.5)/scale,y:(y+.5)/scale},alpha=rgba[(y*layer.width+x)*4+3];
      if(alpha>48){visible++;const dist=Math.min(...route.points.slice(1).map((b,i)=>d(p,route.points[i],b)));if(dist>route.width/2+9)leak++;}
      if(x%4||y%4)continue;
      const m=roadBorderTextureAt(field,p.x,p.y)[0];
      if(!m||Math.abs(m.v-m.profile.anchor)>.035)continue;
      core++;if(alpha>100){corePainted++;if(m.side===-1)nearLeft++;else nearRight++;}
    }
    // Compose the actual renderer output over the canonical road geometry;
    // the background is deliberately plain to expose isolated pixels.
    const preview=document.createElement('canvas');preview.width=layer.width;preview.height=layer.height;
    const pc=preview.getContext('2d');pc.scale(scale,scale);pc.fillStyle='#718e49';pc.fillRect(0,0,w,h);
    pc.strokeStyle='#96704a';pc.lineCap='round';pc.lineJoin='round';pc.lineWidth=route.width;
    pc.beginPath();route.points.forEach((p,i)=>i?pc.lineTo(p.x,p.y):pc.moveTo(p.x,p.y));pc.stroke();
    pc.setTransform(1,0,0,1,0,0);pc.drawImage(layer,0,0);
    return {visible,leak,core,corePainted,nearLeft,nearRight,png:preview.toDataURL('image/png').split(',')[1]};
  })()`);
  await mkdir('artifacts',{recursive:true});await writeFile('artifacts/road-border-v3-real-preview.png',Buffer.from(curveV3.png,'base64'));delete curveV3.png;
  if(curveV3.leak!==0||curveV3.visible<1000||curveV3.core<80||curveV3.corePainted/curveV3.core<.72||curveV3.nearLeft<20||curveV3.nearRight<20)
    throw Error('V3 real thick curved border pixels: '+JSON.stringify(curveV3));
  console.log('V3 real curved wood: '+JSON.stringify(curveV3));
  // Same validated V3 renderer, same bends, real city source. No alternative path.
  for(const [cityBorderId,artifactName] of [
    ['road-border.bordure_trottoir_pierre_beige','road-border-city-v3-real-preview.png'],
    ['road-border.bordure_ville_module_droit','road-border-city-module-v3-real-preview.png']
  ]){
  const cityCurveV3=await run(`(async()=>{
    const {roadBorderCellPainter,roadBorderField,roadBorderTextureAt,ROAD_BORDER_ASSETS}=await import('./src/render/road-border-renderer-v1.js');
    const asset=ROAD_BORDER_ASSETS.find(a=>a.id===${JSON.stringify(cityBorderId)});
    if(![...document.querySelector('#road-border-asset').options].some(o=>o.value===asset.id))throw Error('City border missing from real road controls '+asset.id);
    const image=new Image();image.src=asset.path;await image.decode();
    const style={assetId:asset.id,width:28,scale:1.5,offset:-5,spacing:10,opacity:1};
    const route={id:'curve-v3',width:84,materialId:'road.city.asphalte_standard',points:[{x:55,y:115},{x:135,y:103},{x:170,y:105},{x:177,y:111},{x:180,y:119},{x:190,y:126},{x:209,y:140},{x:235,y:168},{x:270,y:220}],border:{enabled:true,left:style,right:style}};
    const routes=Object.freeze([route]),tile={width:28,height:21,rise:18},terrain={width:13,height:15};
    const w=terrain.width*tile.width,h=terrain.height*tile.height,scale=2;
    const layer=document.createElement('canvas');layer.width=w*scale;layer.height=h*scale;
    const ctx=layer.getContext('2d',{willReadFrequently:true});ctx.scale(scale,scale);
    const painter=roadBorderCellPainter(ctx,terrain,tile,routes,new Map([[asset.id,[image]]]));
    if(!painter)throw Error('V3 renderer unavailable');
    for(let row=0;row<terrain.height;row++)for(let col=0;col<terrain.width;col++){
      if(!painter.hasCell(col,row))continue;
      ctx.save();ctx.beginPath();ctx.rect(col*tile.width,row*tile.height,tile.width,tile.height);ctx.clip();painter(col,row,0);ctx.restore();
    }
    const rgba=ctx.getImageData(0,0,layer.width,layer.height).data;
    const d=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
    let visible=0,leak=0,core=0,corePainted=0,nearLeft=0,nearRight=0;
    const field=roadBorderField(routes);
    for(let y=0;y<layer.height;y++)for(let x=0;x<layer.width;x++){
      const p={x:(x+.5)/scale,y:(y+.5)/scale},alpha=rgba[(y*layer.width+x)*4+3];
      if(alpha>48){visible++;const dist=Math.min(...route.points.slice(1).map((b,i)=>d(p,route.points[i],b)));if(dist>route.width/2+13)leak++;}
      if(x%4||y%4)continue;
      const m=roadBorderTextureAt(field,p.x,p.y)[0];
      if(!m||Math.abs(m.v-m.profile.anchor)>.035)continue;
      core++;if(alpha>100){corePainted++;if(m.side===-1)nearLeft++;else nearRight++;}
    }
    // Compose the actual renderer output over the canonical road geometry;
    // the background is deliberately plain to expose isolated pixels.
    const preview=document.createElement('canvas');preview.width=layer.width;preview.height=layer.height;
    const pc=preview.getContext('2d');pc.scale(scale,scale);pc.fillStyle='#718e49';pc.fillRect(0,0,w,h);
    pc.strokeStyle='#58585a';pc.lineCap='round';pc.lineJoin='round';pc.lineWidth=route.width;
    pc.beginPath();route.points.forEach((p,i)=>i?pc.lineTo(p.x,p.y):pc.moveTo(p.x,p.y));pc.stroke();
    pc.setTransform(1,0,0,1,0,0);pc.drawImage(layer,0,0);
    return {visible,leak,core,corePainted,nearLeft,nearRight,png:preview.toDataURL('image/png').split(',')[1]};
  })()`);
  await mkdir('artifacts',{recursive:true});await writeFile('artifacts/'+artifactName,Buffer.from(cityCurveV3.png,'base64'));delete cityCurveV3.png;
  if(cityCurveV3.leak!==0||cityCurveV3.visible<1000||cityCurveV3.core<80||cityCurveV3.corePainted/cityCurveV3.core<.90||cityCurveV3.nearLeft<20||cityCurveV3.nearRight<20)
    throw Error('V3 real city curved border pixels: '+JSON.stringify(cityCurveV3));
  console.log('V3 real curved city curb '+cityBorderId+': '+JSON.stringify(cityCurveV3));
  }

  // Render every actual city texture through the real sculpt paint path.
  // The contact sheet is taken from renderer pixels, not a tiled mockup.
  const cityMaterialGate=await run(`(async()=>{
    const {drawSculptTerrain}=await import('./src/render/sculpt-height-renderer.js');
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const {materialPackV1}=await import('./src/materials/material-pack-v1.js');
    const {resolveMaterialAsset}=await import('./src/assets/material-asset-adapter.js');
    const {ROAD_BORDER_ASSETS}=await import('./src/render/road-border-renderer-v1.js');
    const {appendSculptSurfaceStroke,createSculptSurface,normalizeSculptSurface}=await import('./src/world/sculpt-surface-paint.js');
    const load=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
    const grass=await load(resolveMaterialAsset('texture.grass.forest.base.01').path);
    const curb=ROAD_BORDER_ASSETS.find(a=>a.id==='road-border.bordure_trottoir_pierre_beige');
    const curbImage=await load(curb.path);
    const materials=materialPackV1.materials.filter(m=>m.editor?.group==='Ville');
    const w=14,h=10,W=w*28,H=h*21;
    const terrain=createSculptTerrain({width:w,height:h,levels:Array(w*h).fill(0),waterLevels:Array(w*h).fill(-1)});
    const make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
    const args={terrain,texture:grass,drawOuterSouthRim:false};
    const baseline=make();drawSculptTerrain(baseline.getContext('2d'),{...args,paintSurface:createSculptSurface(),paintImages:new Map()});
    const base=baseline.getContext('2d').getImageData(0,0,W,H).data;
    const sheet=document.createElement('canvas');sheet.width=W*3;sheet.height=(H+27)*Math.ceil(materials.length/3);
    const sc=sheet.getContext('2d');sc.fillStyle='#182328';sc.fillRect(0,0,sheet.width,sheet.height);sc.font='16px sans-serif';sc.fillStyle='#fff';
    const results=[];
    for(const [index,m] of materials.entries()){
      const asset=resolveMaterialAsset(m.assets.center??m.assets.base),img=await load(asset.path);
      if(img.naturalWidth!==128||img.naturalHeight!==128)throw Error('City tile dimensions '+m.id);
      const isRoute=m.kind==='path',style={assetId:curb.id,width:12,scale:1,offset:0,spacing:2,opacity:1};
      const surface=appendSculptSurfaceStroke(createSculptSurface(),{
        materialId:m.id,width:76,brushShape:isRoute?'round':'square',
        points:isRoute?[{x:40,y:142},{x:115,y:98},{x:190,y:105},{x:250,y:70},{x:345,y:100}]:[{x:50,y:100},{x:340,y:100}],
        ...(isRoute?{border:{enabled:true,left:style,right:style}}:{})
      });
      const restored=normalizeSculptSurface(JSON.parse(JSON.stringify(surface)));
      if(JSON.stringify(surface)!==JSON.stringify(restored))throw Error('City material save roundtrip '+m.id);
      const images=new Map([[m.id,img],[curb.id,[curbImage]]]);
      const canvas=make(),ctx=canvas.getContext('2d');
      drawSculptTerrain(ctx,{...args,paintSurface:restored,paintImages:images});
      const pix=ctx.getImageData(0,0,W,H).data;
      let changed=0;for(let i=0;i<pix.length;i+=4)if(Math.abs(pix[i]-base[i])+Math.abs(pix[i+1]-base[i+1])+Math.abs(pix[i+2]-base[i+2])>15)changed++;
      if(changed<1500)throw Error('City paint not visible '+m.id+' '+changed);
      const x=index%3*W,y=Math.floor(index/3)*(H+27);
      sc.fillText(m.label,x+10,y+19);sc.drawImage(canvas,x,y+27);
      results.push({id:m.id,changed});
    }
    return {results,png:sheet.toDataURL('image/png').split(',')[1]};
  })()`);
  if(cityMaterialGate.results.length!==13)throw Error('City material coverage');
  await writeFile('artifacts/city-materials-real-terrain-preview.png',Buffer.from(cityMaterialGate.png,'base64'));
  delete cityMaterialGate.png;
  console.log('City material real terrain paint and save:',JSON.stringify(cityMaterialGate.results));

  // Actual horizontal stone asset: verify both sides' screen-space relief
  // orientation via the production rasterizer and retain a visual preview.
  const facing=await run(`(async()=>{
    const {roadBorderCellPainter,ROAD_BORDER_ASSETS}=await import('./src/render/road-border-renderer-v1.js');
    const asset=ROAD_BORDER_ASSETS.find(a=>a.id==='road-border.bordure_pierre_taillee');
    const image=new Image();image.src=asset.path;await image.decode();
    const style={assetId:asset.id,width:16,scale:1,offset:0,spacing:2,opacity:1};
    const route={width:48,points:[{x:20,y:84},{x:260,y:84}],border:{enabled:true,left:style,right:style}};
    const tile={width:28,height:21,rise:18},terrain={width:10,height:8};
    const layer=document.createElement('canvas');layer.width=560;layer.height=336;
    const ctx=layer.getContext('2d',{willReadFrequently:true});ctx.scale(2,2);
    const paint=roadBorderCellPainter(ctx,terrain,tile,Object.freeze([route]),new Map([[asset.id,[image]]]));
    for(let y=0;y<8;y++)for(let x=0;x<10;x++)if(paint.hasCell(x,y))paint(x,y,0);
    // Both strips now have the same screen-space alpha profile, measured
    // about their inward-shifted anchors, away from ends and tile edges.
    const shift=16*.12,north=60+shift,south=108-shift;
    const mass=(anchor,dy)=>{
      const p=ctx.getImageData(100,Math.round((anchor+dy)*2),360,1).data;
      let a=0;for(let i=3;i<p.length;i+=4)a+=p[i];return a;
    };
    let error=0,total=0;
    for(let d=-7;d<=7;d++){const a=mass(north,d),b=mass(south,d);error+=Math.abs(a-b);total+=a+b;}
    const preview=document.createElement('canvas');preview.width=560;preview.height=336;
    const pc=preview.getContext('2d');pc.scale(2,2);pc.fillStyle='#718e49';pc.fillRect(0,0,280,168);
    pc.strokeStyle='#96704a';pc.lineWidth=48;pc.lineCap='round';pc.beginPath();pc.moveTo(20,84);pc.lineTo(260,84);pc.stroke();
    pc.setTransform(1,0,0,1,0,0);pc.drawImage(layer,0,0);
    return {error,total,png:preview.toDataURL('image/png').split(',')[1]};
  })()`);
  await writeFile('artifacts/road-border-facing-real-preview.png',Buffer.from(facing.png,'base64'));delete facing.png;
  if(facing.total<100000||facing.error/facing.total>.18)throw Error('Horizontal road facing mismatch: '+JSON.stringify(facing));
  console.log('Horizontal stone facing: '+JSON.stringify(facing));
  // Restore the precise original fixture for downstream historical tests.
  await run(`(()=>{document.querySelector('#json').value=window.__v27Scene;document.querySelector('#import').click();
    const action=document.querySelector('#surface-action');action.value='paint';action.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  console.log('Road borders: actual WebP decoding, canvas pixels, optional style and curve round trip');
  // #526 REAL Chromium: use the actual TEXTURE select and mouse pointer.
  // One square tap creates exactly one normal WorldSurface zone; never a copy
  // of the terrain painter, never a second encounter or collision authority.
  const textureShape=await run(`(()=>{
    const control=document.querySelector('#surface-brush-shape');
    if(!control)throw Error('Square texture brush control missing');
    control.value='square';control.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#surface-material').value='ground.snow';
    document.querySelector('#surface-family').value='snow';
    return {value:control.value,palette:!document.querySelector('#surface-palette').hidden};
  })()`);
  if(textureShape.value!=='square'||!textureShape.palette)
    throw Error('Square TEXTURE brush is not selectable: '+JSON.stringify(textureShape));
  await paintSurface(v27Ready.zone,v27Ready.zone);
  const squarePaint=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    const zone=scene.surface.zones.at(-1);
    return {zones:scene.surface.zones.length,shape:zone?.brushShape,
      material:zone?.materialId,points:zone?.points.length,
      painted:window.__sculptLabProbe().paintedCells};
  })()`);
  if(squarePaint.zones!==2||squarePaint.shape!=='square'||
     squarePaint.material!=='ground.snow'||squarePaint.points<2||squarePaint.painted<1)
    throw Error('Square TEXTURE real pointer / WorldSurface / visible material: '+JSON.stringify(squarePaint));
  await run("document.querySelector('#surface-undo').click()");
  if((await run('window.__sculptSurfaceProbe().zones'))!==1)
    throw Error('Square TEXTURE undo must remove only the last square zone');
  await run("document.querySelector('#surface-redo').click()");
  if((await run('window.__sculptSurfaceProbe().zones'))!==2)
    throw Error('Square TEXTURE redo must restore the authored zone');
  console.log('Square TEXTURE brush real Chromium paint/Undo/Redo:',JSON.stringify(squarePaint));
  // #530 REAL Chromium: mouse paint a no-go zone using the actual Canvas;
  // the result is serialized into the ONE SculptTerrain of the same scene.
  const navSetup=await run(`(()=>{
    document.querySelector('#mode-surface').click();
    const radius=document.querySelector('#radius');
    radius.value='0.5';radius.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#brush-shape').value='square';
    document.querySelector('#nav-zone-block').click();
    return {enabled:!document.querySelector('#nav-zone-stop').disabled,
      label:document.querySelector('#active-tool-label').textContent};
  })()`);
  if(!navSetup.enabled||!navSetup.label.includes('Navigation'))
    throw Error('No-go navigation painter unavailable: '+JSON.stringify(navSetup));
  await paintSurface(v27Ready.zone,v27Ready.zone);
  const navSaved=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const scene=JSON.parse(document.querySelector('#json').value);
    return {ids:scene.terrain.navigationBlockedCells??[],
      format:scene.terrain.schemaVersion,zones:scene.surface.zones.length};
  })()`);
  if(navSaved.ids.length<1||navSaved.format!==1||navSaved.zones!==2)
    throw Error('Real navigation mask touch did not persist in canonical terrain: '+JSON.stringify(navSaved));
  await run("document.querySelector('#nav-zone-undo').click()");
  const navUndo=await run(`(()=>{document.querySelector('#scene-export').click();
    return JSON.parse(document.querySelector('#json').value).terrain.navigationBlockedCells?.length??0})()`);
  if(navUndo!==0)throw Error('Navigation zone Undo did not restore source terrain');
  await run("document.querySelector('#nav-zone-redo').click()");
  const navRedo=await run(`(()=>{document.querySelector('#scene-export').click();
    return JSON.parse(document.querySelector('#json').value).terrain.navigationBlockedCells?.length??0})()`);
  if(navRedo!==navSaved.ids.length)throw Error('Navigation zone Redo failed');
  await run("document.querySelector('#nav-zone-allow').click()");
  await paintSurface(v27Ready.zone,v27Ready.zone);
  const navMasks=()=>run(`(()=>{document.querySelector('#scene-export').click();const t=JSON.parse(document.querySelector('#json').value).terrain;return {red:t.navigationBlockedCells??[],green:t.navigationAllowedCells??[]}})()`);
  const green=await navMasks();
  if(green.red.length||JSON.stringify(green.green)!==JSON.stringify(navSaved.ids))throw Error('Default green paint does not replace the same red cells: '+JSON.stringify(green));
  await run("document.querySelector('#nav-zone-undo').click()");
  const redAgain=await navMasks();
  if(redAgain.green.length||JSON.stringify(redAgain.red)!==JSON.stringify(navSaved.ids))throw Error('Local Undo must restore red from green');
  await run("document.querySelector('#nav-zone-redo').click()");
  const greenAgain=await navMasks();
  if(greenAgain.red.length||JSON.stringify(greenAgain.green)!==JSON.stringify(green.green))throw Error('Local Redo must restore green');
  await run("document.querySelector('#nav-zone-normal').click()");
  await paintSurface(v27Ready.zone,v27Ready.zone);
  const navClear=await run(`(()=>{document.querySelector('#scene-export').click();
    return JSON.parse(document.querySelector('#json').value).terrain.navigationBlockedCells?.length??0})()`);
  if(navClear!==0||(await navMasks()).green.length)throw Error('Normal action failed to restore original navigation');
  console.log('GREEN navigation brush red/green same footprint, local undo/redo and eraser');
  await run("document.querySelector('#nav-zone-stop').click()");
  console.log('Navigation no-go native canvas paint/Undo/Redo/clear:',JSON.stringify(navSaved));
  const v27Clean=await run(`(()=>{
    document.querySelector('#new-map-toggle').click();
    const c=document.querySelector('#new-map-confirm');
    c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#new-map-create').click();
    return {paint:window.__sculptSurfaceProbe(),lab:window.__sculptLabProbe()};
  })()`);
  if(v27Clean.paint.routes||v27Clean.paint.zones||
     v27Clean.paint.baseTerrainFamilyId!=='forest'||
      v27Clean.lab.paintedRoutes||v27Clean.lab.paintedZones)
    throw Error('V27 New Map retains stale painted features: '+JSON.stringify(v27Clean));
  console.log('V27 real WorldSurface road/zone painting and cleanup Chromium:',
    JSON.stringify({roads:v27Visual.scene.surface.routes.length,
      zones:v27Visual.scene.surface.zones.length,
      materialAssets:v27Visual.probe.texturesLoaded,painted:v27Visual.painted}));
  // V30: same floating object panel can switch to Actor references, while
  // the local isolated CI runner intentionally lacks the external Capture checkout.
  const v30Palette=await run(`(()=>{
    document.querySelector('#mode-objects').click();
    document.querySelector('#actor-open').click();
    const selected=window.__sculptActorsProbe();
    const actorPanelVisible=!document.querySelector('#actor-controls').hidden;
    document.querySelector('#actor-back').click();
    const backToObjects=!document.querySelector('#object-controls').hidden;
    return {selected,actorPanelVisible,backToObjects};
  })()`);
  if(!v30Palette.selected.active||!v30Palette.actorPanelVisible||
     !v30Palette.backToObjects)
    throw Error('V30 native Capture actor palette not reachable: '+JSON.stringify(v30Palette));
  const v30ActorRoundtrip=await run(`(()=>{
    document.querySelector('#mode-objects').click(); // close palette
    document.querySelector('#scene-export').click();
    const json=document.querySelector('#json');
    const scene=JSON.parse(json.value);
    scene.actors=[{schemaVersion:1,id:'actor-smoke-1',
      actorDefinitionId:'capture:creature:crea-loup',x:98,y:75,facingX:-1}];
    json.value=JSON.stringify(scene);
    document.querySelector('#import').click();
    document.querySelector('#scene-export').click();
    const saved=JSON.parse(json.value);
    const actor=window.__sculptActorsProbe();
    document.querySelector('#new-map-toggle').click();
    const c=document.querySelector('#new-map-confirm');
    c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#new-map-create').click();
    return {savedActor:saved.actors?.[0],before:actor,
      after:window.__sculptActorsProbe()};
  })()`);
  if(v30ActorRoundtrip.savedActor?.actorDefinitionId!=='capture:creature:crea-loup'||
     v30ActorRoundtrip.savedActor?.facingX!==-1||
     v30ActorRoundtrip.before.count!==1||v30ActorRoundtrip.after.count!==0)
    throw Error('V30 native ActorPlacement import-export and New Map cleanup failed: '+
      JSON.stringify(v30ActorRoundtrip));
  // V31: real Chromium controls visible and wired in editor + quickbar,
  // including returning to the legacy round default.
  const v31Shapes=await run(`(()=>{
    document.querySelector('#mode-ground').click();
    const control=document.querySelector('#brush-shape');
    const states=[];
    for(const shape of ['square','cross','circle']){
      control.value=shape;control.dispatchEvent(new Event('change',{bubbles:true}));
      states.push(window.__sculptLabProbe().brushShape);
    }
    return {states,visible:control.getBoundingClientRect().width>0,
      buttonCount:control.options.length};
  })()`);
  if(v31Shapes.states.join(',')!=='square,cross,circle'||
     !v31Shapes.visible||v31Shapes.buttonCount!==3)
    throw Error('V31 selectable mobile brush shapes failed: '+JSON.stringify(v31Shapes));
  // V33 REAL Chromium raster regression: square land, then square water
  // raised to a higher level. A wet/dry SOUTH bank must not generate
  // a giant dangling cyan rectangle across grass (V32 user screenshot).
  const v33WaterPixels=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const render=await import('./src/render/sculpt-height-renderer.js');
    const base=model.createSculptTerrain({width:8,height:8,
      levels:Array(64).fill(0)});
    const raised=model.applySculptStroke(base,{
      points:[{x:6.5,y:6.5}],radius:1,shape:'square',
      mode:'plateau',target:1});
    const wet=model.applySculptWaterStroke(raised,{
      points:[{x:3.5,y:2.5}],radius:2,shape:'square',
      mode:'water-fill',target:2});
    const moved=model.applySculptWaterStroke(wet,{
      points:[{x:3.5,y:2.5}],radius:2,shape:'square',
      mode:'water-rise',strength:1});
    const c=document.createElement('canvas');
    c.width=8*28;c.height=8*21+7*18;
    const cx=c.getContext('2d',{willReadFrequently:true});
    const stats=render.drawSculptTerrain(cx,{
      terrain:moved,material:{render:{baseColor:'#16782d'}},
      overlays:{water:{visible:true,material:{render:{
        waterColor:'#26b6ef',highlightColor:'#eefaff'}},texture:null}}});
    const sample=(x,y)=>Array.from(cx.getImageData(x,y,1,1).data).slice(0,3);
    return {bank:sample(3*28+14,75),water:sample(3*28+14,36),
      wet:stats.waterCells,physicalGround:moved.levels[5*8+3],
      waterAtBank:model.sculptWaterAt(moved,3,4),
      noWaterOnLand:model.sculptWaterAt(moved,3,5)};
  })()`);
  if(v33WaterPixels.wet<10||v33WaterPixels.water[2]<100||
     v33WaterPixels.bank[1]<=v33WaterPixels.bank[2]||
     v33WaterPixels.noWaterOnLand!==0||
     v33WaterPixels.waterAtBank<=0)
    throw Error('V33 wet/dry renderer still paints a floating cyan water wall: '+
      JSON.stringify(v33WaterPixels));
  console.log('V33 real Chromium water/land seam pixels:',JSON.stringify(v33WaterPixels));
  // V46: real water shoreline raster gets curved exposed wet corners
  // without making the dry neighboring tile or wet collision geometry blue.
  const v46Shore=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const renderer=await import('./src/render/sculpt-height-renderer.js');
    const width=8,height=8,waterLevels=Array(width*height).fill(-1);
    waterLevels[5*width+5]=4;
    const terrain=model.createSculptTerrain({width,height,
      levels:Array(width*height).fill(2),waterLevels});
    const flat=model.createSculptTerrain({width,height,
      levels:Array(width*height).fill(2)});
    const paint=(t)=>{
      const c=document.createElement('canvas');c.width=8*28;c.height=8*21+7*18;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      renderer.drawSculptTerrain(ctx,{terrain:t,material:{render:{baseColor:'#337d46'}},
        overlays:{water:{visible:true,material:{render:{waterColor:'#20b6ed',
          highlightColor:'#efffff'}},texture:null}}});
      return ctx;
    };
    const before=JSON.stringify(terrain),wet=paint(terrain),dry=paint(flat);
    const x=5*28,y=5*21-4*18;
    const rgb=(ctx,cx,cy)=>Array.from(ctx.getImageData(cx,cy,1,1).data).slice(0,3);
    const corner=rgb(wet,x,y),cornerDry=rgb(dry,x,y);
    const middle=rgb(wet,x+14,y+9);
    const topEdge=rgb(wet,x+14,y);
    const topEdgeDry=rgb(dry,x+14,y);
    // With a wet neighbor east, the common seam must remain full blue.
    const joinedLevels=[...waterLevels];joinedLevels[5*width+6]=4;
    const joinedTerrain=model.createSculptTerrain({width,height,
      levels:Array(width*height).fill(2),waterLevels:joinedLevels});
    const joined=paint(joinedTerrain);
    return {corner,cornerDry,middle,topEdge,topEdgeDry,
      seamLeft:rgb(joined,x+27,y+9),seamRight:rgb(joined,x+28,y+9),
      afterSame:before===JSON.stringify(terrain),
      centerWet:model.sculptWaterAt(terrain,5,5),
      outsideWet:model.sculptWaterAt(terrain,5,4)};
  })()`);
  const blueDominant=c=>c[2]>c[1]&&c[2]>c[0]+30;
  if(v46Shore.corner.join(',')!==v46Shore.cornerDry.join(',')||
     v46Shore.topEdge.join(',')!==v46Shore.topEdgeDry.join(',')||
     !blueDominant(v46Shore.middle)||
     !blueDominant(v46Shore.seamLeft)||!blueDominant(v46Shore.seamRight)||
     !v46Shore.afterSame||v46Shore.centerWet!==2||v46Shore.outsideWet!==0)
    throw Error('V46 curved shoreline pixels/canonical water regression: '+JSON.stringify(v46Shore));
  console.log('V46 Chromium water dry corner, smoothed shoreline and connected wet tiles:',JSON.stringify(v46Shore));
  // V34 real Chromium raster: a higher dry plateau produces a local shadow
  // on the adjacent lower LAND tile, without darkening flat remote tiles.
  const v34Relief=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const renderer=await import('./src/render/sculpt-height-renderer.js');
    const levels=Array(8*8).fill(2);
    const flat=model.createSculptTerrain({width:8,height:8,levels});
    levels[3*8+4]=4;
    const raised=model.createSculptTerrain({width:8,height:8,levels});
    const draw=t=>{
      const canvas=document.createElement('canvas');
      canvas.width=8*28;canvas.height=8*21+7*18;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      renderer.drawSculptTerrain(g,{terrain:t,material:{render:{baseColor:'#528d42'}}});
      return (x,y)=>Array.from(g.getImageData(x,y,1,1).data).slice(0,3);
    };
    const before=draw(flat),after=draw(raised);
    const contact=[3*28+26,3*21-2*18+10];
    const undisturbed=[1*28+14,5*21-2*18+10];
    const sum=c=>c.reduce((a,b)=>a+b,0);
    return {contactBefore:before(...contact),contactAfter:after(...contact),
      stillBefore:before(...undisturbed),stillAfter:after(...undisturbed),
      diff:sum(before(...contact))-sum(after(...contact))};
  })()`);
  if(v34Relief.diff<9||
     v34Relief.stillBefore.join(',')!==v34Relief.stillAfter.join(','))
    throw Error('V34 real canvas raised ground must cast localized gradient only: '+
      JSON.stringify(v34Relief));
  console.log('V34 Chromium land plateau contact shadow pixels:',JSON.stringify(v34Relief));
  // V35: real Canvas regression. A plateau lip is slightly darker than
  // its own grass top; a uniform dry plain has no artificial dark border.
  const v35Ledge=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const renderer=await import('./src/render/sculpt-height-renderer.js');
    const terrain=(raised)=>{
      const levels=Array(8*8).fill(2);
      if(raised)levels[5*8+3]=4;
      return model.createSculptTerrain({width:8,height:8,levels});
    };
    const paint=(t)=>{
      const canvas=document.createElement('canvas');
      canvas.width=8*28;canvas.height=8*21+7*18;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      renderer.drawSculptTerrain(ctx,{terrain:t,material:{render:{baseColor:'#528d42'}}});
      return (x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
    };
    const high=paint(terrain(true)),flat=paint(terrain(false));
    const sum=v=>v.reduce((a,b)=>a+b,0);
    const upperInner=high(3*28+14,5*21-4*18+9);
    const upperLip=high(3*28+14,5*21-4*18+20);
    const flatInner=flat(3*28+14,5*21-2*18+9);
    const flatEdge=flat(3*28+14,5*21-2*18+20);
    return {upperInner,upperLip,flatInner,flatEdge,
      lipDarkening:sum(upperInner)-sum(upperLip),
      fakePlainBorder:sum(flatInner)-sum(flatEdge)};
  })()`);
  if(v35Ledge.lipDarkening<18||Math.abs(v35Ledge.fakePlainBorder)>12)
    throw Error('V35 dry-cliff dark lip missing or artificial flat-terrain seam: '+
      JSON.stringify(v35Ledge));
  console.log('V35 real Chromium dark upper ledge:',JSON.stringify(v35Ledge));
  // V36: user screenshot requires a visibly stronger front lip, not just a
  // barely perceptible tint. Keep the V35 flat-ground seam rejection above.
  if(v35Ledge.lipDarkening<50)
    throw Error('V36 upper hill edge still insufficiently distinct from grass: '+
      JSON.stringify(v35Ledge));
  console.log('V36 Chromium stronger upper plateau rim:',JSON.stringify(v35Ledge));
  // V37: reproduce the user's actual missing case, the BACK of the raised
  // grassy plateau blending into flat grass behind it. V35/V36 only proved
  // the SOUTH/front rim, never the NORTH/rear or WEST/left.
  const v37RearRim=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const renderer=await import('./src/render/sculpt-height-renderer.js');
    const make=(raised,withWater=false,withEqual=false)=>{
      const levels=Array(8*8).fill(2),waterLevels=Array(8*8).fill(-1);
      if(raised)levels[5*8+3]=4;
      if(withEqual)levels[5*8+4]=4;
      if(withWater)waterLevels[4*8+3]=5;
      return model.createSculptTerrain({width:8,height:8,levels,waterLevels});
    };
    const paint=(terrain)=>{
      const canvas=document.createElement('canvas');
      canvas.width=8*28;canvas.height=8*21+7*18;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      renderer.drawSculptTerrain(ctx,{terrain,material:{render:{baseColor:'#528d42'}}});
      return (x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
    };
    const raised=make(true),high=paint(raised),flat=paint(make(false));
    const sum=v=>v.reduce((a,b)=>a+b,0);
    const topY=5*21-4*18,plainY=5*21-2*18,x=3*28;
    const inside=high(x+14,topY+9);
    const rear=high(x+14,topY+1),left=high(x+1,topY+9);
    const flatInside=flat(x+14,plainY+9);
    const flatRear=flat(x+14,plainY+1),flatLeft=flat(x+1,plainY+9);
    const withWater=make(true,true),equal=make(true,false,true);
    return {inside,rear,left,flatInside,flatRear,flatLeft,
      rearContrast:sum(inside)-sum(rear),
      westContrast:sum(inside)-sum(left),
      fakeRear:sum(flatInside)-sum(flatRear),
      fakeWest:sum(flatInside)-sum(flatLeft),
      northEdge:renderer.sculptGroundReliefLighting(raised,3,5).exposedEdges.includes('north'),
      westEdge:renderer.sculptGroundReliefLighting(raised,3,5).exposedEdges.includes('west'),
      noWetBorder:!renderer.sculptGroundReliefLighting(withWater,3,5).exposedEdges.includes('north'),
      noEqualBorder:!renderer.sculptGroundReliefLighting(equal,4,5).exposedEdges.includes('west')};
  })()`);
  if(v37RearRim.rearContrast<65||v37RearRim.westContrast<45||
    Math.abs(v37RearRim.fakeRear)>12||Math.abs(v37RearRim.fakeWest)>12||
    !v37RearRim.northEdge||!v37RearRim.westEdge||
    !v37RearRim.noWetBorder||!v37RearRim.noEqualBorder)
    throw Error('V37 user screenshot rear grassy plateau rim missing or false seam: '+
      JSON.stringify(v37RearRim));
  console.log('V37 real Chromium rear and west raised hill silhouettes:',JSON.stringify(v37RearRim));
  // V45 mineral-rock prototype: actual painted Canvas pixels must show
  // many natural color variations on a long cliff, without touching a flat
  // terrain's top or the V37 grassy plateau rims tested above.
  const v45Rock=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const renderer=await import('./src/render/sculpt-height-renderer.js');
    const levels=Array(9*9).fill(2);
    for(let x=2;x<=6;x++)levels[4*9+x]=5;
    const lifted=model.createSculptTerrain({width:9,height:9,levels});
    const flat=model.createSculptTerrain({width:9,height:9});
    const render=(terrain,rockPalette)=>{
      const canvas=document.createElement('canvas');
      canvas.width=9*28;canvas.height=9*21+7*18;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const stats=renderer.drawSculptTerrain(ctx,{terrain,rockPalette,
        material:{render:{baseColor:'#528d42'}}});
      return {ctx,stats};
    };
    const warm=render(lifted,'warm'),granite=render(lifted,'granite');
    const plain=render(flat,'warm'),plainOther=render(flat,'granite');
    const colors=new Set();let variantPixels=0;
    const rgb=(ctx,x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
    for(let y=23;y<=55;y+=2)for(let x=60;x<=188;x+=2){
      const a=rgb(warm.ctx,x,y),b=rgb(granite.ctx,x,y);
      colors.add(a.join(','));
      if(a.join(',')!==b.join(','))variantPixels++;
    }
    let unchangedPlain=true;
    for(const [x,y] of [[24,45],[80,62],[125,91],[167,140]]){
      if(rgb(plain.ctx,x,y).join(',')!==rgb(plainOther.ctx,x,y).join(','))
        unchangedPlain=false;
    }
    const selector=[...document.querySelector('#rock').options].map(o=>o.value);
    return {variants:colors.size,differentPalettePixels:variantPixels,
      unchangedPlain,faceRuns:warm.stats.faceRuns,choices:selector};
  })()`);
  if(v45Rock.variants<50||v45Rock.differentPalettePixels<120||
     !v45Rock.unchangedPlain||v45Rock.faceRuns<1||
     !['warm','slate','sandstone','dark','granite','ochre'].every(x=>v45Rock.choices.includes(x)))
    throw Error('V45 true Canvas mineral texture, palette or old flat top regression: '+JSON.stringify(v45Rock));
  console.log('V45 Chromium textured cliff mineral facets, six palettes, untouched plains:',JSON.stringify(v45Rock));
  // V47: exercise the REAL binary WebP committed into source, not just
  // palette/asset IDs. Missing binary must fail the browser gate, never pass
  // silently via the old V45 renderer fallback.
  const v47Cliff=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const renderer=await import('./src/render/sculpt-height-renderer.js');
    const atlas=await import('./src/render/sculpt-cliff-atlas.js');
    const image=new Image();
    image.src=atlas.resolveSculptCliffAtlasUrl();
    await image.decode();
    if(!atlas.sculptCliffAtlasHasLayers(image))throw Error('V47 atlas wrong dimensions');
    const levels=Array(9*9).fill(2);
    for(let x=2;x<=6;x++)levels[4*9+x]=5;
    const terrain=model.createSculptTerrain({width:9,height:9,levels});
    const flat=model.createSculptTerrain({width:9,height:9});
    const render=(t,rockPalette,img,moss=false)=>{
      const c=document.createElement('canvas');
      c.width=252;c.height=315;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      renderer.drawSculptTerrain(ctx,{terrain:t,rockPalette,cliffAtlas:img,
        cliffMoss:moss,material:{render:{baseColor:'#528d42'}}});
      return ctx;
    };
    const old=render(terrain,'warm',null);
    const newGray=render(terrain,'slate',image);
    const newOchre=render(terrain,'warm',image);
    const oldFlat=render(flat,'warm',null);
    const newFlat=render(flat,'warm',image);
    const get=(ctx,x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
    let changed=0,paletteChanged=0,flatChanged=0;
    for(let y=22;y<=67;y+=2)for(let x=60;x<=192;x+=2){
      const a=get(old,x,y).join(','),b=get(newGray,x,y).join(',');
      const c=get(newOchre,x,y).join(',');
      if(a!==b)changed++;
      if(b!==c)paletteChanged++;
    }
    // Top of a flat plateau must be pixel-identical; V52 intentionally textures
    // its outer SOUTH skirt below y=132, which is not part of the plain top.
    for(let y=18;y<128;y+=9)for(let x=18;x<224;x+=9)
      if(get(oldFlat,x,y).join(',')!==get(newFlat,x,y).join(','))flatChanged++;
    const palette=[...document.querySelector('#rock').options].map(x=>x.value);
    const mossControl=document.querySelector('#rock-moss');
    const hasActualPath=image.currentSrc.endsWith('/assets/sculpt/cliff-atlas-v47.webp');
    const atlasLoaded=await new Promise(ok=>setTimeout(
      ()=>ok(document.querySelector('#rock-moss')!==null),35));
    return {dimensions:[image.naturalWidth,image.naturalHeight],hasActualPath,
      changed,paletteChanged,flatChanged,
      paletteCount:palette.length,mossAvailable:!!mossControl,atlasLoaded};
  })()`);
  if(v47Cliff.dimensions[0]!==192||v47Cliff.dimensions[1]!==160||
     !v47Cliff.hasActualPath||v47Cliff.changed<100||
     v47Cliff.paletteChanged<100||v47Cliff.flatChanged!==0||
     v47Cliff.paletteCount<6||!v47Cliff.mossAvailable||!v47Cliff.atlasLoaded)
    throw Error('V47 browser actual WebP atlas/rock pixels/flat invariant: '+JSON.stringify(v47Cliff));
  console.log('V47 Chromium real binary WebP, cliff facings, palettes and ground:',
    JSON.stringify(v47Cliff));
  // V48 real WebP: gradient must shade the bottom of an exposed wall AFTER
  // applying the texture (V47 lost this in opaque paint). Painterly islands
  // vary by face seed while raster caching and V46 water continue unchanged.
  const v48CliffDepth=await run(`(async()=>{
    const atlas=await import('./src/render/sculpt-cliff-atlas.js?rev=cliff-depth-v48');
    const image=new Image();image.src=atlas.resolveSculptCliffAtlasUrl();
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=145;canvas.height=235;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const colors=['#bba58e','#947968','#65595b','#414452'];
    const draw=seed=>{
      ctx.clearRect(0,0,145,235);
      ctx.fillStyle='#8f8f8f';ctx.fillRect(0,0,145,235);
      if(!atlas.drawSculptCliffAtlas(ctx,{image,rockPalette:'slate',
        colors,x:7,y:4,width:130,height:230,seed,moss:false}))
        throw Error('V48 physical atlas failed to load');
      return ctx.getImageData(0,0,145,235).data.slice();
    };
    const a=draw(3),b=draw(67);
    const sample=(data,x,y)=>[0,1,2].map(n=>data[(y*145+x)*4+n]);
    const lum=rgb=>rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
    // Samples at 20 and 212 have identical 96px native texture phase.
    const points=[24,37,51,65,79,93,106,121];
    const top=points.reduce((sum,x)=>sum+lum(sample(a,x,20)),0)/points.length;
    const bottom=points.reduce((sum,x)=>sum+lum(sample(a,x,212)),0)/points.length;
    let variants=0;
    for(let y=40;y<193;y+=4)for(let x=20;x<127;x+=4){
      const i=(y*145+x)*4;
      if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])variants++;
    }
    return {top,bottom,depthDifference:top-bottom,variants,
      patchCount:atlas.sculptCliffVariationPlan({width:260,height:180,seed:18}).length,
      rockMossPresent:!!document.querySelector('#rock-moss')};
  })()`);
  if(v48CliffDepth.depthDifference<18||v48CliffDepth.variants<30||
     v48CliffDepth.patchCount<2||!v48CliffDepth.rockMossPresent)
    throw Error('V48 restored post-texture depth/variety not visible in Chromium: '+JSON.stringify(v48CliffDepth));
  console.log('V48 Chromium real shaded vertical wall and irregular facet offsets:',
    JSON.stringify(v48CliffDepth));
  // V49 actual binary replacement: two native 256px source textures from
  // the original 1254px artworks, NOT resampled from V47's 96px preview.
  // Preserve the V48 shadow gradients and all three V47 decal overlays.
  const v49HD=await run(`(async()=>{
    const atlas=await import('./src/render/sculpt-cliff-atlas.js');
    const hd=await import('./src/render/sculpt-cliff-hd.js');
    const image=new Image(),hi=new Image();
    image.src=atlas.resolveSculptCliffAtlasUrl();
    hi.src=hd.resolveSculptCliffHDUrl();
    await Promise.all([image.decode(),hi.decode()]);
    const canvas=document.createElement('canvas');canvas.width=146;canvas.height=236;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const colors=['#bba58e','#947968','#65595b','#414452'];
    const draw=(palette,withHD)=>{
      ctx.clearRect(0,0,146,236);ctx.fillStyle='#929292';
      ctx.fillRect(0,0,146,236);
      if(!atlas.drawSculptCliffAtlas(ctx,{image,hdImage:withHD?hi:null,
        rockPalette:palette,colors,x:7,y:4,width:130,height:230,seed:5,moss:true}))
        throw Error('V49 material layer failed to render');
      return ctx.getImageData(0,0,146,236).data.slice();
    };
    const legacy=draw('slate',false),high=draw('slate',true);
    const ochre=draw('ochre',true);
    const at=(d,x,y)=>Array.from(d.slice((y*146+x)*4,(y*146+x)*4+3));
    const lum=p=>p[0]*.2126+p[1]*.7152+p[2]*.0722;
    let changed=0,palette=0;
    for(let y=30;y<206;y+=3)for(let x=18;x<126;x+=3){
      const a=at(legacy,x,y),b=at(high,x,y),c=at(ochre,x,y);
      if(a.join(',')!==b.join(','))changed++;
      if(b.join(',')!==c.join(','))palette++;
    }
    const xs=[27,43,59,75,91,107,119];
    const top=xs.reduce((t,x)=>t+lum(at(high,x,20)),0)/xs.length;
    const bottom=xs.reduce((t,x)=>t+lum(at(high,x,212)),0)/xs.length;
    return {sourceWidth:hi.naturalWidth,sourceHeight:hi.naturalHeight,
      hasRealPath:hi.currentSrc.endsWith('/assets/sculpt/cliff-base-hd-v49.webp'),
      regions:Object.keys(hd.SCULPT_CLIFF_HD_V49.layers),changed,palette,
      shadow:top-bottom,legacyWidth:image.naturalWidth,
      artNative:hd.SCULPT_CLIFF_HD_V49.layers.gray.width,
      cacheFlag:/rev=sculpt-(?:actor-presentation-v42|continuous-cliff-v53|rounded-hills-v54|bridge-crossing-v55|bridge-polish-v56|bridge-deck-v57|bridge-foot-clean-v58|hill-shoulder-v59|bridge-crossing-v60|whole-hill-v61|bridge-bank-v62|high-platform-bridge-v63|bridge-tactile-v64|bridge-camera-v65|bridge-input-v66|bridge-deck-anchor-v67)/.test(document.querySelector('script[type=module]')?.src??'')};
  })()`);
  if(v49HD.sourceWidth!==512||v49HD.sourceHeight!==256||
     !v49HD.hasRealPath||v49HD.artNative!==256||
     v49HD.changed<200||v49HD.palette<200||v49HD.shadow<8||
     !v49HD.cacheFlag||v49HD.legacyWidth!==192)
    throw Error('V49 actual HD rock WebP, shadow and palette visual regression: '+JSON.stringify(v49HD));
  console.log('V49 real committed original-image HD rock and post-texture shadow:',JSON.stringify(v49HD));
  // V38 real published path: both camera modes must redraw different actual
  // pixels without touching serialized terrain, and the screen->world inverse
  // must land a REAL browser click on the intended raised tile.
  const v38Visual=await run(`(async()=>{
    document.querySelector('#flat').click();
    const select=document.querySelector('#camera-view');
    const redraw=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const pixels=()=>{const c=document.querySelector('#sculpt-canvas'),
       p=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
       let sum=0;for(let i=0;i<p.length;i+=4)
         sum=(sum+Math.imul(p[i]+p[i+1]*2+p[i+2]*3,(i>>>2)%127+1))>>>0;
       return sum;};
    const saved=()=>{document.querySelector('#export').click();
      return document.querySelector('#json').value;};
    const before=saved();
    select.value='classic';select.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();const classic=pixels();
    select.value='threeQuarter';select.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();const angled=pixels();
    select.value='classic';select.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();const returned=pixels();
    select.value='threeQuarter';select.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();
    // Earlier smokes can leave object/navigation tools active; explicitly
    // return to the existing ground editor before exercising pointer picking.
    if(document.body.classList.contains('navigation-testing'))
      document.querySelector('#navigation-toggle').click();
    if(window.__sculptLabProbe().objectEditing)
      document.querySelector('#mode-objects').click();
    document.querySelector('#mode-ground').click();
    const precision=document.querySelector('#precision-mode');
    precision.checked=true;precision.dispatchEvent(new Event('change',{bubbles:true}));
    const probe=window.__sculptLabProbe();
    const projection=await import('./src/render/sculpt-camera-projection.js');
    const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    // Choose an actually clickable projected tile, not one hidden behind
    // the floating "Appliquer" precision toolbar on narrow viewports.
    let client=null,target=null,hit=null;
    // Prior real integration smokes can import a 16x12 or 18x14 map. Never
    // assume the original 36x24 demo still exists at this point of the run.
    const cols=[Math.floor(probe.width/2),Math.floor(probe.width/2)-2,
      Math.floor(probe.width/2)+2,Math.floor(probe.width/2)-4];
    const rows=[Math.floor(probe.height/2),Math.floor(probe.height/2)-2,
      Math.floor(probe.height/2)+2,Math.floor(probe.height/2)-4];
    for(const row of rows)for(const col of cols){
      if(col<0||row<0||col>=probe.width||row>=probe.height)continue;
      const x=(col+.5)*28,y=(row+.5)*21-2*18;
      const p=projection.sculptCameraProject(projection.sculptCameraView('threeQuarter'),x,y);
      const at={x:rect.left+probe.cameraPan.x+p.x*probe.zoom,
        y:rect.top+probe.cameraPan.y+p.y*probe.zoom};
      const found=document.elementFromPoint(at.x,at.y)?.id;
      if(found==='sculpt-canvas'){
        client=at;target={x:col,y:row};hit=found;break;
      }
    }
    return {classic,angled,returned,sameSave:before===saved(),
      mode:probe.cameraView,client,target,hit,
      picked:client?window.__sculptLabProbe(client).probedCell:null,
      precisionChecked:precision.checked,
      editing:probe.objectEditing,
      navigating:document.body.classList.contains('navigation-testing'),
      within:!!client};
  })()`);
  if(v38Visual.classic===v38Visual.angled||
      v38Visual.classic!==v38Visual.returned||!v38Visual.sameSave||
      v38Visual.mode!=='threeQuarter'||!v38Visual.within)
    throw Error('V38 camera visual comparison or preserved terrain failed: '+JSON.stringify(v38Visual));
  await run(`window.__v38HitTarget=${JSON.stringify(v38Visual.target)};window.__v38PointerEvents=[];
    document.querySelector('#sculpt-canvas').addEventListener('pointerdown',e=>window.__v38PointerEvents.push({type:e.type,button:e.button,x:e.clientX,y:e.clientY}));window.__v38TestClient=${JSON.stringify(v38Visual.client)};`);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:v38Visual.client.x,y:v38Visual.client.y});
  await sleep(70);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:v38Visual.client.x,y:v38Visual.client.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:v38Visual.client.x,y:v38Visual.client.y,button:'left',clickCount:1});
  const v38Pick=await run(`(()=>{
    const probe=window.__sculptLabProbe(),target=probe.precisionTarget;
    document.querySelector('#target').value='5';
    document.querySelector('#target').dispatchEvent(new Event('input',{bubbles:true}));
    const ready=!document.querySelector('#apply-precision').disabled;
    if(ready)document.querySelector('#apply-precision').click();
    document.querySelector('#export').click();
    const exportTerrain=JSON.parse(document.querySelector('#json').value);
    const requested=window.__v38HitTarget;
    const got=requested?exportTerrain.levels[requested.y*exportTerrain.width+requested.x]:null;
    const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const hit=document.elementFromPoint(window.__v38TestClient.x,window.__v38TestClient.y)?.id;
    return {target,ready,got,view:probe.cameraView,hit,
      picked:window.__sculptLabProbe(window.__v38TestClient).probedCell,
      precisionChecked:document.querySelector('#precision-mode').checked,
      surfaceEditing:probe.surfaceEditing,
      notice:document.querySelector('#notice').textContent,
      events:window.__v38PointerEvents,viewport:[innerWidth,innerHeight],
      rect:{x:rect.left,y:rect.top,width:rect.width,height:rect.height},
      pan:probe.cameraPan,zoom:probe.zoom};
  })()`);
  if(v38Pick.target?.x!==v38Visual.target.x||v38Pick.target?.y!==v38Visual.target.y||
     !v38Pick.ready||v38Pick.got!==5)
    throw Error('V38 real Canvas click painted wrong cell after camera tilt: '+
      JSON.stringify({v38Visual,v38Pick}));
  console.log('V38 Chromium camera pitch, reversible pixels, JSON and real pointer:',JSON.stringify({v38Visual,v38Pick}));
  // V39 creator pivot: default editing must be classic/easy, while the
  // published V38 projection authority now provides a live angle in Tester.
  const v39GameAngle=await run(`(async()=>{
    const camera=await import('./src/render/sculpt-camera-projection.js');
    const a90=camera.sculptCameraGameView(90),a35=camera.sculptCameraGameView(35);
    const p=camera.sculptCameraProject(a35,90,140);
    const u=camera.sculptCameraUnproject(a35,p.x,p.y);
    const roundTrip=Math.abs(u.x-90)<.00001&&Math.abs(u.y-140)<.00001;
    const pick=document.querySelector('#camera-view'),button=document.querySelector('#navigation-toggle');
    const slider=document.querySelector('#navigation-camera-angle');
    const redraw=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const pixelHash=()=>{
      const c=document.querySelector('#sculpt-canvas');
      const data=c.getContext('2d',{willReadFrequently:true})
        .getImageData(0,0,c.width,c.height).data;
      let sum=0;
      for(let i=0;i<data.length;i+=4)
        sum=(sum+Math.imul(data[i]+2*data[i+1]+3*data[i+2],(i>>>2)%127+1))>>>0;
      return sum;
    };
    const scene=()=>{document.querySelector('#scene-export').click();
      return document.querySelector('#json').value;};
    pick.value='classic';pick.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();
    const before=window.__sculptLabProbe(),editorHash=pixelHash(),saved=scene();
    button.click();await redraw();await redraw();
    slider.value='90';slider.dispatchEvent(new Event('input',{bubbles:true}));
    await redraw();await redraw();
    const top=window.__sculptLabProbe(),topNav=window.__sculptNavProbe(),topHash=pixelHash();
    slider.value='35';slider.dispatchEvent(new Event('input',{bubbles:true}));
    await redraw();await redraw();
    const oblique=window.__sculptLabProbe(),lowNav=window.__sculptNavProbe(),obliqueHash=pixelHash();
    button.click();await redraw();await redraw();
    const after=window.__sculptLabProbe(),returnedHash=pixelHash();
    return {roundTrip,topScale:a90.pitch,lowScale:a35.pitch,topShear:a90.shear,
      topAngle:top.cameraAngle,lowAngle:oblique.cameraAngle,
      topPitch:top.liveCameraPitch,lowPitch:oblique.liveCameraPitch,
      bothTesting:top.navigationTesting&&oblique.navigationTesting,
      gamePixelsDifferent:topHash!==obliqueHash,
      gameHashes:[topHash,obliqueHash],
      actorStayedInWorld:topNav.player?.x===lowNav.player?.x&&
        topNav.player?.y===lowNav.player?.y,
      editorWasClassic:before.cameraView==='classic'&&Math.abs(before.liveCameraPitch-1)<.0001,
      editorRestored:after.cameraView==='classic'&&!after.navigationTesting&&
        after.faceCount===before.faceCount&&after.undoCount===before.undoCount&&
        after.zoom===before.zoom,
      editorPixelsUnchanged:returnedHash===editorHash,
      jsonUnchanged:saved===scene(),
      label:document.querySelector('#navigation-camera-angle-value').textContent};
  })()`);
  if(!v39GameAngle.roundTrip||Math.abs(v39GameAngle.topScale-1)>.0001||
    v39GameAngle.lowScale>=.7||Math.abs(v39GameAngle.topShear)>.0001||
    v39GameAngle.topAngle!==90||v39GameAngle.lowAngle!==35||
    Math.abs(v39GameAngle.topPitch-1)>.0001||v39GameAngle.lowPitch>=.7||
    !v39GameAngle.bothTesting||!v39GameAngle.gamePixelsDifferent||
    !v39GameAngle.actorStayedInWorld||!v39GameAngle.editorWasClassic||
    !v39GameAngle.editorRestored||!v39GameAngle.editorPixelsUnchanged||
    !v39GameAngle.jsonUnchanged||v39GameAngle.label!=='35°')
    throw Error('V39 game camera angle/editor separation or real Chromium pixels failed: '+
      JSON.stringify(v39GameAngle));
  console.log('V39 Chromium game-only camera pitch, stable actor and editor:',JSON.stringify(v39GameAngle));
  // V40: the ACTUAL Tester panel, live navigation context and editor
  // scene must agree. Earlier V17/V39 real keyboard/pointer/camera gates remain.
  const v40Passability=await run(`(async()=>{
    const button=document.querySelector('#navigation-toggle');
    const slider=document.querySelector('#navigation-max-step');
    const label=document.querySelector('#navigation-max-step-value');
    const scene=()=>{document.querySelector('#scene-export').click();
      return document.querySelector('#json').value;};
    const saved=scene(),before=window.__sculptLabProbe();
    if(before.navigationTesting)return {error:'already navigating'};
    button.click();
    const initial=window.__sculptNavProbe(),
      visible=!document.querySelector('#navigation-hud').hidden;
    slider.value='1';slider.dispatchEvent(new Event('input',{bubbles:true}));
    const strict=window.__sculptNavProbe(),strictLabel=label.textContent;
    slider.value='3';slider.dispatchEvent(new Event('input',{bubbles:true}));
    const permissive=window.__sculptNavProbe(),permissiveLabel=label.textContent;
    slider.value='2';slider.dispatchEvent(new Event('input',{bubbles:true}));
    const returned=window.__sculptNavProbe();
    button.click();
    const after=window.__sculptLabProbe();
    return {initial:initial.maxStep,strict:strict.maxStep,strictLabel,
      permissive:permissive.maxStep,permissiveLabel,returned:returned.maxStep,
      visible,sliderDisabled:slider.disabled,sliderMin:slider.min,sliderMax:slider.max,
      enabled:initial.enabled&&strict.enabled&&permissive.enabled,
      editorRestored:!after.navigationTesting&&after.cameraView===before.cameraView,
      terrainUnchanged:saved===scene()};
  })()`);
  // V75: attempts to set the obsolete height slider to 1 or 3 MUST NOT
  // grant free climbing. Its value is displayed as zero and it is disabled.
  if(v40Passability.error||v40Passability.initial!==0||
    v40Passability.strict!==0||v40Passability.permissive!==0||
    v40Passability.returned!==0||v40Passability.strictLabel!=='0'||
    v40Passability.permissiveLabel!=='0'||!v40Passability.sliderDisabled||
    v40Passability.sliderMin!=='0'||v40Passability.sliderMax!=='0'||
    !v40Passability.visible||!v40Passability.enabled||
    !v40Passability.editorRestored||!v40Passability.terrainUnchanged)
    throw Error('V75 real Tester must NOT enable free-cliff traversal: '+
      JSON.stringify(v40Passability));
  console.log('V75 Chromium fixed no-cliff height HUD, scene unchanged:',JSON.stringify(v40Passability));
  // V75 R2: reproduce the Pixel north-entry report in real Chromium, using
  // the same browser-loaded movement + Collision World contract as the Tester.
  const v75North=await run(`(async()=>{
    const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
    const {stepMovement}=await import('./src/core/movement.js?rev=bridge-grade-v69-deck-v70-rails-v71-north-r2');
    const {sculptNavigationRoute}=await import('./src/core/sculpt-navigation-collision.js?rev=sculpt-bridge-crossing-v60-grade-v69-deck-v70-rails-v71-cliff-lock-v75-north-r2');
    const w=12,h=12,levels=Array.from({length:w*h},(_,i)=>{
      const x=i%w,y=Math.floor(i/w);
      return x>=4&&x<=7&&y>=8&&y<=10?6:2;
    });
    const terrain=createSculptTerrain({width:w,height:h,levels});
    const cfg={terrain,cellWidth:28,cellHeight:21,projectionRise:18,
      maxStepUp:0,maxStepDown:0,bridges:[]};
    const world={width:w*28,height:h*21,objects:[],obstacles:[]};
    const y0=8*21-(6-2)*18-10,y1=y0+18;
    const actual=[];
    for(const angle of ['35','55','80','90']){
      const slider=document.querySelector('#navigation-camera-angle');
      slider.value=angle;slider.dispatchEvent(new Event('input',{bubbles:true}));
      const actor={x:154,y:y0,radius:5,locomotion:{modes:['ground']}};
      const denial=sculptNavigationRoute(cfg,actor,actor.x,y1).reason;
      stepMovement(world,actor,{x:0,y:1},1,{maxSpeed:18},undefined,{sculptNavigation:cfg});
      const fly={x:154,y:y0,radius:5,locomotion:{modes:['fly']}};
      stepMovement(world,fly,{x:0,y:1},1,{maxSpeed:18},undefined,{sculptNavigation:cfg});
      actual.push({angle,block:denial?.kind,stopped:actor.y===y0,fly:fly.y===y1});
    }
    return {actual,stillUsingCanonicalScene:window.__sculptLabProbe().schemaVersion!==0};
  })()`);
  if(v75North.actual.length!==4||v75North.actual.some(o=>
    o.block!=='cliff-projection'||!o.stopped||!o.fly))
    throw Error('V75 R2 real Chromium north-wall movement regression: '+JSON.stringify(v75North));
  console.log('V75 R2 Chromium north cliff 35/55/80/90 deg, pedestrian blocked, flight allowed:',JSON.stringify(v75North));
  // V41: real Canvas background, four time-of-day choices, optional cloud/fog,
  // stars at night only, and exact editor return with no authored data changes.
  const v41Sky=await run(`(async()=>{
    const button=document.querySelector('#navigation-toggle');
    const time=document.querySelector('#navigation-sky-time');
    const clouds=document.querySelector('#navigation-sky-clouds');
    const mist=document.querySelector('#navigation-sky-mist');
    const stars=document.querySelector('#navigation-sky-stars');
    const redraw=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const sample=()=>{
      const ctx=document.querySelector('#sculpt-canvas').getContext('2d',{willReadFrequently:true});
      return Array.from(ctx.getImageData(3,3,1,1).data).slice(0,3);
    };
    const scene=()=>{document.querySelector('#scene-export').click();
      return document.querySelector('#json').value;};
    const before=window.__sculptLabProbe(),saved=scene();
    await redraw();await redraw();const editorPixel=sample();
    if(before.navigationTesting)return {error:'unexpected Tester mode at start'};
    button.click();await redraw();await redraw();
    const palette={};
    for(const value of ['morning','midday','evening','night']){
      time.value=value;time.dispatchEvent(new Event('change',{bubbles:true}));
      await redraw();await redraw();
      palette[value]={pixel:sample(),sky:window.__sculptSkyProbe()};
    }
    const paintedStars=palette.night.sky.stats.starsDrawn;
    stars.checked=false;stars.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();const starsOff=window.__sculptSkyProbe().stats.starsDrawn;
    clouds.checked=false;clouds.dispatchEvent(new Event('change',{bubbles:true}));
    mist.checked=false;mist.dispatchEvent(new Event('change',{bubbles:true}));
    await redraw();await redraw();const noWeather=window.__sculptSkyProbe().stats;
    button.click();await redraw();await redraw();
    const after=window.__sculptLabProbe(),returnPixel=sample();
    const rgb=p=>p.join(',');
    return {dayPixels:Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,v.pixel])),
      uniqueColors:new Set(Object.values(palette).map(v=>rgb(v.pixel))).size,
      allOpaqueEditor:editorPixel.join(',')===returnPixel.join(','),
      editorRestored:!after.navigationTesting&&after.cameraView===before.cameraView,
      originalData:saved===scene(),
      nightStars:paintedStars,dayStars:Object.fromEntries(
        ['morning','midday','evening'].map(k=>[k,palette[k].sky.stats.starsDrawn])),
      starsOff,cloudsOff:noWeather.cloudsDrawn===0,
      mistOff:noWeather.mist===false};
  })()`);
  if(v41Sky.error||v41Sky.uniqueColors<4||v41Sky.nightStars!==72||
    Object.values(v41Sky.dayStars).some(n=>n!==0)||
    v41Sky.starsOff!==0||!v41Sky.cloudsOff||!v41Sky.mistOff||
    !v41Sky.editorRestored||!v41Sky.allOpaqueEditor||!v41Sky.originalData)
    throw Error('V41 real sky/time/night or editor separation failed: '+JSON.stringify(v41Sky));
  console.log('V41 Chromium four sky modes weather stars and editor unchanged:',JSON.stringify(v41Sky));
  // Decorative map extensions are a visual overlay ONLY. Exercise the actual
  // author-facing controls in Chromium; no synthetic state or game map mutation.
  const borderProbe=await run(`(async()=>{
    const el=id=>document.getElementById(id);
    if(!el('scenery-border-enabled')||!window.__sculptBorderPreviewProbe)
      return {error:'Habillage des bordures introuvable'};
    const scene=()=>{el('scene-export').click();return el('json').value;};
    const before=scene();
    el('navigation-toggle').click();
    const redraw=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    await redraw();
    if(!window.__sculptLabProbe().navigationTesting)
      return {error:'Test navigation indisponible'};
    const change=(id,value,event='change')=>{
      const input=el(id);input.value=value;
      input.dispatchEvent(new Event(event,{bubbles:true}));
    };
    change('scenery-border-biome','snow');
    change('scenery-border-side','front');
    change('scenery-border-style','cliffs');
    change('scenery-border-density','95','input');
    const first=window.__sculptBorderPreviewProbe();
    el('scenery-border-regenerate').click();
    const next=window.__sculptBorderPreviewProbe();
    change('scenery-border-side','right');
    change('scenery-border-style','forest');
    const other=window.__sculptBorderPreviewProbe();
    el('scenery-border-enabled').checked=false;
    el('scenery-border-enabled').dispatchEvent(new Event('change',{bubbles:true}));
    const off=window.__sculptBorderPreviewProbe();
    el('navigation-toggle').click();await redraw();
    const after=scene();
    return {
      frontCliff:first.config.sides.front.style==='cliffs'&&first.config.sides.front.density===95,
      biomeSnow:first.config.biome==='snow',
      regenerated:next.config.sides.front.revision===first.config.sides.front.revision+1,
      independent:other.config.sides.right.style==='forest'&&other.config.sides.front.style==='cliffs',
      disabled:off.config.enabled===false,
      noNewGameplayAuthority:off.visualOnly&&off.editorOnly,
      originalScene:before===after,
      returnedToEditor:!window.__sculptLabProbe().navigationTesting
    };
  })()`);
  if(Object.values(borderProbe).some(value=>value!==true))
    throw Error('V1 border authoring live Chromium validation failed: '+JSON.stringify(borderProbe));
  console.log('V1 Chromium visual-only biome and per-side settings GREEN:',JSON.stringify(borderProbe));

  // V42: real Chromium/touch-equivalent click path through existing
  // Objects -> Capture Actors palette. Never fake the app's selection API.
  const v42Setup=await run(`(async()=>{
    const projection=await import('./src/render/sculpt-camera-projection.js');
    const redraw=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const cv=document.querySelector('#camera-view');
    cv.value='classic';cv.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#flat').click();
    if(!window.__sculptLabProbe().objectEditing)document.querySelector('#mode-objects').click();
    if(!window.__sculptActorsProbe().active)document.querySelector('#actor-open').click();
    await redraw();await redraw();
    const palette=window.__sculptActorsProbe(),probe=window.__sculptLabProbe();
    if(!palette.catalogReady||!palette.definitions.length)return {error:'Capture Actor Catalog missing',palette};
    const definition=document.querySelector('#actor-definition');
    definition.value=palette.definitions[0];
    definition.dispatchEvent(new Event('change',{bubbles:true}));
    const back=[...document.querySelector('#actor-view').options].find(o=>o.value==='back');
    if(!back||back.disabled)return {error:'Capture back view not usable',palette};
    document.querySelector('#actor-action').value='place';
    document.querySelector('#actor-view').value='back';
    document.querySelector('#actor-facing').value='-1';
    const scale=document.querySelector('#actor-scale');
    scale.value='135';scale.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
    await redraw();await redraw();
    const p=window.__sculptLabProbe();
    const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    let target=null,client=null;
    const cols=[Math.floor(p.width/2),Math.floor(p.width/2)-2,Math.floor(p.width/2)+2];
    const rows=[Math.floor(p.height/2),Math.floor(p.height/2)-2,Math.floor(p.height/2)+2,Math.floor(p.height/2)-4];
    for(const row of rows){if(client)break;for(const col of cols){
      if(col<0||row<0||col>=p.width||row>=p.height)continue;
      const x=(col+.5)*28,y=(row+.5)*21-2*18;
      const point=projection.sculptCameraProject(projection.sculptCameraView('classic'),x,y);
      const at={x:rect.left+p.cameraPan.x+point.x*p.zoom,
        y:rect.top+p.cameraPan.y+point.y*p.zoom};
      if(document.elementFromPoint(at.x,at.y)?.id==='sculpt-canvas'){
        client=at;target={col,row};break;
      }
    }}
    window.__v42Target=target;window.__v42Client=client;
    return {definition:definition.value,client,target,catalogReady:palette.catalogReady,
      backEnabled:!back.disabled,initialCount:palette.count};
  })()`);
  if(v42Setup.error||!v42Setup.client||!v42Setup.backEnabled)
    throw Error('V42 Capture actor palette or drawable placement point unavailable: '+
      JSON.stringify(v42Setup));
  const clickV42=async()=>{
    const c=v42Setup.client;
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:c.x,y:c.y});
    await sleep(55);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:c.x,y:c.y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:c.x,y:c.y,button:'left',clickCount:1});
    await sleep(85);
  };
  await clickV42();
  const v42Placed=await run(`(()=>{
    const p=window.__sculptActorsProbe(),a=p.actors.at(-1);
    const scene=()=>{document.querySelector('#scene-export').click();
      return JSON.parse(document.querySelector('#json').value)};
    return {count:p.count,actor:a,exported:scene().actors?.at(-1)};
  })()`);
  if(v42Placed.count!==v42Setup.initialCount+1||v42Placed.actor?.visualScale!==1.35||
     v42Placed.actor?.visualView!=='back'||v42Placed.actor?.facingX!==-1||
     v42Placed.exported?.visualView!=='back')
    throw Error('V42 real Canvas placement lost Capture actor size/back: '+JSON.stringify(v42Placed));
  await run("document.querySelector('#actor-action').value='select';document.querySelector('#actor-action').dispatchEvent(new Event('change',{bubbles:true}));");
  await clickV42();
  const v42Edit=await run(`(()=>{
    const before=window.__sculptActorsProbe(),scale=document.querySelector('#actor-scale');
    scale.value='175';scale.dispatchEvent(new Event('input',{bubbles:true}));
    scale.dispatchEvent(new Event('change',{bubbles:true}));
    const view=document.querySelector('#actor-view');
    view.value='front';view.dispatchEvent(new Event('change',{bubbles:true}));
    const facing=document.querySelector('#actor-facing');
    facing.value='1';facing.dispatchEvent(new Event('change',{bubbles:true}));
    const after=window.__sculptActorsProbe(),actor=after.actors.find(a=>a.id===before.selectedId);
    const scene=()=>{document.querySelector('#scene-export').click();
      return document.querySelector('#json').value};
    const exported=JSON.parse(scene()).actors.find(a=>a.id===actor?.id);
    document.querySelector('#actor-undo').click();
    const undone=window.__sculptActorsProbe().actors.find(a=>a.id===actor?.id);
    document.querySelector('#actor-redo').click();
    const redone=window.__sculptActorsProbe().actors.find(a=>a.id===actor?.id);
    return {selectedId:before.selectedId,actor,exported,
      undoneScale:undone?.visualScale,redoneScale:redone?.visualScale,
      count:after.count,viewOptions:after.viewChoices,hasUndo:after.undoCount>0};
  })()`);
  if(v42Edit.selectedId!==v42Placed.actor.id||v42Edit.actor?.visualScale!==1.75||
    v42Edit.actor?.visualView!=='front'||v42Edit.actor?.facingX!==1||
    v42Edit.exported?.visualScale!==1.75||!v42Edit.hasUndo||
    v42Edit.redoneScale!==1.75)
    throw Error('V42 real actor select/edit/undo/export failed: '+JSON.stringify(v42Edit));
  await run("window.__v42ExportedActorId="+JSON.stringify(v42Edit.actor.id));
  const v42Imported=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const saved=document.querySelector('#json').value;
    document.querySelector('#import').click();
    const after=window.__sculptActorsProbe();
    document.querySelector('#scene-export').click();
    const sameScene=document.querySelector('#json').value===saved;
    const actor=after.actors.find(a=>a.id===window.__v42ExportedActorId);
    return {actor,afterCount:after.count,selectedId:after.selectedId,
      sameScene,undoCount:after.undoCount};
  })()`);
  if(!v42Imported.actor||v42Imported.actor.visualScale!==1.75||
    v42Imported.actor.visualView!=='front'||v42Imported.afterCount!==v42Edit.count||
    v42Imported.selectedId!==null||!v42Imported.sameScene||
    v42Imported.undoCount!==0)
    throw Error('V42 actual scene export/import or selection reset failed: '+JSON.stringify(v42Imported));
  console.log('V42 Chromium real actor placement, selection, scale and Capture views:',
    JSON.stringify({setup:v42Setup,placed:v42Placed.actor,edit:v42Edit,
      imported:v42Imported}));

  // V43: real wide landscape immersive toolbar; the old hard-coded 280px
  // squeezed Terre/Eau/Objets into illegible icons even on large phones.
  await send('Emulation.setDeviceMetricsOverride',{
    width:1100,height:620,deviceScaleFactor:1,mobile:false});
  const v43Toolbar=await run(`(()=>{ 
    if(!document.body.classList.contains('sculpt-immersive'))
      document.querySelector('#fullscreen-toggle').click();
    const bar=document.querySelector('.editor-switch');
    const br=bar.getBoundingClientRect();
    const keys=['mode-ground','mode-water','mode-objects','mode-surface',
      'navigation-toggle','new-map-toggle'];
    const nodes=keys.map(id=>document.querySelector('#'+id));
    return {immersive:document.body.classList.contains('sculpt-immersive'),
      barWidth:br.width,viewport:innerWidth,buttonWidths:nodes.map(n=>n.getBoundingClientRect().width),
      scrollWidth:bar.scrollWidth,clientWidth:bar.clientWidth};
  })()`);
  if(!v43Toolbar.immersive||v43Toolbar.barWidth<760||
     v43Toolbar.buttonWidths.some(width=>width<48))
    throw Error('V43 landscape toolbar still crammed: '+JSON.stringify(v43Toolbar));
  // Create a dry scene using the REAL public new-map form, then use mouse
  // and touch events through the native Canvas handlers, not a fake model call.
  const v43Ready=await run(`(async()=>{
    const cv=document.querySelector('#camera-view');
    cv.value='classic';cv.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#new-map-toggle').click();
    document.querySelector('#new-map-width').value='18';
    document.querySelector('#new-map-height').value='12';
    const confirm=document.querySelector('#new-map-confirm');
    confirm.checked=true;confirm.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#new-map-create').click();
    if(window.__sculptLabProbe().objectEditing)document.querySelector('#mode-objects').click();
    document.querySelector('#mode-objects').click();
    const category=document.querySelector('#object-category');
    category.value='building';category.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#object-action').value='place';
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const p=window.__sculptLabProbe(),r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    // The top painted surface is offset by two levels (18px each).
    const col=9,row=6,x=(col+.5)*28,y=(row+.5)*21-36;
    const client={x:r.left+p.cameraPan.x+x*p.zoom,
      y:r.top+p.cameraPan.y+y*p.zoom};
    return {client,p,hit:document.elementFromPoint(client.x,client.y)?.id};
  })()`);
  if(v43Ready.hit!=='sculpt-canvas')
    throw Error('V43 dry scene target hidden under UI: '+JSON.stringify(v43Ready));
  const v43Mouse=async(type,point,buttons=0)=>send('Input.dispatchMouseEvent',{
    type,x:point.x,y:point.y,button:buttons?'left':'none',buttons,
    ...(type==='mousePressed'||type==='mouseReleased'?{button:'left',clickCount:1}:{})});
  const originalPoint=v43Ready.client;
  await v43Mouse('mouseMoved',originalPoint);
  await v43Mouse('mousePressed',originalPoint,1);
  await v43Mouse('mouseReleased',originalPoint);
  const v43Placed=await run('window.__sculptObjectsProbe()');
  if(v43Placed.count!==1)throw Error('V43 placement failed: '+JSON.stringify(v43Placed));
  await run("document.querySelector('#object-action').value='select';"+
    "document.querySelector('#object-action').dispatchEvent(new Event('change',{bubbles:true}));");
  const dest={x:originalPoint.x+64,y:originalPoint.y+20};
  await v43Mouse('mouseMoved',originalPoint);
  await v43Mouse('mousePressed',originalPoint,1);
  for(const f of [.25,.5,.75,1]){
    await v43Mouse('mouseMoved',{x:originalPoint.x+(dest.x-originalPoint.x)*f,
      y:originalPoint.y+(dest.y-originalPoint.y)*f},1);
    await sleep(30);
  }
  await v43Mouse('mouseReleased',dest);
  const v43Moved=await run(`(()=>{const p=window.__sculptObjectsProbe();
    document.querySelector('#scene-export').click();
    return {...p,exported:JSON.parse(document.querySelector('#json').value).objects[0]};
  })()`);
  const oldPosition=v43Placed.objects[0],newPosition=v43Moved.objects[0];
  const expectedDx=64/v43Ready.p.zoom,expectedDy=20/v43Ready.p.zoom;
  if(v43Moved.selectedId!==oldPosition.id||
     v43Moved.count!==1||v43Moved.undoCount!==v43Placed.undoCount+1||
     Math.abs(newPosition.x-oldPosition.x-expectedDx)>.08||
     Math.abs(newPosition.y-oldPosition.y-expectedDy)>.08||
     Math.abs(v43Moved.exported.transform.x-newPosition.x)>.00001)
    throw Error('V43 real pointer drag/export/projection/undo failed: '+
      JSON.stringify({v43Ready,v43Placed,v43Moved,expectedDx,expectedDy}));
  const v43UndoRedo=await run(`(()=>{
    document.querySelector('#object-undo').click();
    const undo=window.__sculptObjectsProbe().objects[0];
    document.querySelector('#object-redo').click();
    return {undo,redo:window.__sculptObjectsProbe().objects[0]};
  })()`);
  if(Math.abs(v43UndoRedo.undo.x-oldPosition.x)>.0001||
     Math.abs(v43UndoRedo.undo.y-oldPosition.y)>.0001||
     Math.abs(v43UndoRedo.redo.x-newPosition.x)>.0001||
     Math.abs(v43UndoRedo.redo.y-newPosition.y)>.0001)
    throw Error('V43 one-action undo/redo for drag failed: '+JSON.stringify(v43UndoRedo));
  const unchangedBeforeCancel=await run('window.__sculptObjectsProbe()');
  const v43TouchStart={x:dest.x,y:dest.y};
  const v43TouchMove={x:dest.x+33,y:dest.y-12};
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...v43TouchStart,id:7}]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...v43TouchMove,id:7}]});
  await send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  const v43Cancelled=await run('window.__sculptObjectsProbe()');
  if(Math.abs(v43Cancelled.objects[0].x-newPosition.x)>.0001||
     Math.abs(v43Cancelled.objects[0].y-newPosition.y)>.0001||
     v43Cancelled.undoCount!==unchangedBeforeCancel.undoCount)
    throw Error('V43 pointercancel must restore object with no extra undo: '+
      JSON.stringify({v43Cancelled,unchangedBeforeCancel}));
  console.log('V43 Chromium landscape toolbar, real mouse drag, touch cancel and undo:',
    JSON.stringify({bar:v43Toolbar,oldPosition,newPosition,
      undoRedo:v43UndoRedo,cancelled:v43Cancelled.objects[0]}));
  // V44: the V43 drag got choppy on real phones because every pointer move
  // rebuilt the full sculpt map and hit-tests used invisible ground cells.
  // Import an elevated object, tap its visible rotated silhouette, then drag:
  // the native selection must work and cached ground must NOT re-render.
  const v44Setup=await run(`(async()=>{
    document.querySelector('#scene-export').click();
    const raw=JSON.parse(document.querySelector('#json').value);
    const o=raw.objects[0];
    const col=Math.floor(o.transform.x/28),row=Math.floor(o.transform.y/21);
    raw.terrain.levels[row*raw.terrain.width+col]=5;
    o.transform.rotationDeg=45;
    document.querySelector('#json').value=JSON.stringify(raw);
    document.querySelector('#import').click();
    const editor=document.querySelector('#camera-view');
    editor.value='classic';editor.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#object-action').value='select';
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const projection=await import('./src/render/sculpt-object-picking.js');
    const world=(await import('./src/world/world-object-placement-model.js'));
    const catalog=(await import('./src/objects/object-definition-catalog.js'));
    const model=(await import('./src/world/sculpt-height-model.js'));
    const r=world.resolveWorldObjectPlacements(raw.objects,catalog.objectDefinitionCatalogV1)[0];
    const terrain=model.importSculptTerrain(raw.terrain);
    const rect=projection.sculptObjectVisualRect(r,terrain);
    const p=window.__sculptLabProbe();
    const bounds=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const rad=Math.PI/4,localY=-rect.height*.23;
    const visual={x:rect.x-localY*Math.sin(rad),y:rect.y+localY*Math.cos(rad)};
    const at={x:bounds.left+p.cameraPan.x+visual.x*p.zoom,
      y:bounds.top+p.cameraPan.y+visual.y*p.zoom};
    return {at,visual,rect,hit:document.elementFromPoint(at.x,at.y)?.id,
      id:r.id,builds:window.__sculptObjectsProbe().terrainRasterBuilds,
      old:raw.objects[0].transform};
  })()`);
  if(v44Setup.hit!=='sculpt-canvas')
    throw Error('V44 raised rotated object visual selection target hidden: '+JSON.stringify(v44Setup));
  await v43Mouse('mouseMoved',v44Setup.at);
  await v43Mouse('mousePressed',v44Setup.at,1);
  await v43Mouse('mouseReleased',v44Setup.at);
  const v44Picked=await run('window.__sculptObjectsProbe()');
  if(v44Picked.selectedId!==v44Setup.id||v44Picked.count!==1)
    throw Error('V44 real visual hit missed raised rotated object: '+JSON.stringify({v44Setup,v44Picked}));
  const nextV44={x:v44Setup.at.x+35,y:v44Setup.at.y+15};
  await v43Mouse('mouseMoved',v44Setup.at);
  await v43Mouse('mousePressed',v44Setup.at,1);
  for(let i=1;i<=12;i++){
    await v43Mouse('mouseMoved',{
      x:v44Setup.at.x+(nextV44.x-v44Setup.at.x)*i/12,
      y:v44Setup.at.y+(nextV44.y-v44Setup.at.y)*i/12},1);
  }
  await v43Mouse('mouseReleased',nextV44);
  const v44Moved=await run(`(async()=>{
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const state=window.__sculptObjectsProbe();
    document.querySelector('#scene-export').click();
    return {...state,exported:JSON.parse(document.querySelector('#json').value).objects[0]};
  })()`);
  if(v44Moved.terrainRasterBuilds!==v44Picked.terrainRasterBuilds||
     v44Picked.terrainRasterBuilds!==v44Setup.builds||
     v44Moved.selectedId!==v44Setup.id||
     v44Moved.undoCount!==v44Picked.undoCount+1||
     Math.abs(v44Moved.objects[0].x-v44Setup.old.x-35/v43Ready.p.zoom)>.09||
     Math.abs(v44Moved.exported.transform.x-v44Moved.objects[0].x)>.0001)
    throw Error('V44 mobile fast drag hit/cache/export regression: '+
      JSON.stringify({v44Setup,v44Picked,v44Moved}));
  console.log('V44 Chromium raised rotated sprite touch and cached mobile drag:',
    JSON.stringify({spriteHit:v44Picked.selectedId,groundBuilds:v44Moved.terrainRasterBuilds,
      dragged:v44Moved.objects[0],picks:v44Picked.count}));
  // R14 removes V61 rounded-height UI; equivalent native Canvas gate now
  // checks import-compatible square grass and no brown corners above.
  // V66 REAL Chrome: the same UP key must move vertically on SCREEN at
  // either camera angle, at comparable *visible* speed. This deliberately
  // exercises a real key event -> nav loop -> stepMovement -> Collision World.
  const v66Start=await run(`(()=>{
    document.querySelector('#flat').click();
    const speed=document.querySelector('#navigation-speed');
    speed.value='90';speed.dispatchEvent(new Event('input',{bubbles:true}));
    if(!window.__sculptNavProbe().enabled)
      document.querySelector('#navigation-toggle').click();
    const diagnostic=document.querySelector('#navigation-show-bridge-corridor');
    diagnostic.checked=true;diagnostic.dispatchEvent(new Event('change',{bubbles:true}));
    return {enabled:window.__sculptNavProbe().enabled,
      overlay:window.__sculptNavProbe().bridgeCorridorVisible};
  })()`);
  if(!v66Start.enabled||!v66Start.overlay)
    throw Error('V66 real navigation screen-space diagnostic toggle failed: '+JSON.stringify(v66Start));
  const v66Results=[];
  for(const angle of [35,90]){
    const initial=await run(`(()=>{
      const a=document.querySelector('#navigation-camera-angle');
      a.value='${angle}';a.dispatchEvent(new Event('input',{bubbles:true}));
      document.querySelector('#navigation-reset').click();
      document.activeElement?.blur?.();
      return window.__sculptNavProbe().player;
    })()`);
    // Keep the press and release inside the browser so a slow CDP round trip
    // cannot send the hero into the map edge. Stop after >=80ms of actual
    // movement simulation; a single capped frame can overshoot by <=250ms.
    const {current,inputTimeBefore,inputTimeAfter}=await run(`(async()=>{
      const before=window.__sculptNavProbe().inputElapsedMs;
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));
      try{
        const deadline=performance.now()+5000;
        while(window.__sculptNavProbe().inputElapsedMs-before<80){
          if(performance.now()>deadline)throw Error('V66 movement simulation did not advance');
          await new Promise(ok=>requestAnimationFrame(ok));
        }
      }finally{
        window.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowUp',bubbles:true}));
      }
      const after=window.__sculptNavProbe();
      return {current:after.player,inputTimeBefore:before,inputTimeAfter:after.inputElapsedMs};
    })()`);
    const projection=await run(`(async()=>{
      const p=await import('./src/render/sculpt-camera-projection.js');
      const view=p.sculptCameraGameView(${angle});
      const a=p.sculptCameraProject(view,${initial.x},${initial.y});
      const b=p.sculptCameraProject(view,${current.x},${current.y});
      return {dx:b.x-a.x,dy:b.y-a.y};
    })()`);
    const consumedMs=inputTimeAfter-inputTimeBefore;
    const v={angle,initial,current,screenDelta:projection,
      consumedMovementMs:consumedMs,
      projectedSpeed:consumedMs>0?-projection.dy*1000/consumedMs:0};
    v66Results.push(v);
    if(consumedMs<30||projection.dy>-1||Math.abs(projection.dx)>Math.abs(projection.dy)*.1)
      throw Error('V66 actual key travel not screen-aligned or RAF input absent: '+JSON.stringify(v));
  }
  // Compare pixel speeds per *actual capped movement simulation time*.
  // Wall-clock sleep and discarded RAF time are not simulation clocks.
  // This keeps the original real keyboard->Collision World gate intact,
  // without relaxing the speed regression tolerance to conceal a failure.
  if(Math.abs(v66Results[0].projectedSpeed/v66Results[1].projectedSpeed-1)>.25)
    throw Error('V66 camera pitch changes actual visible movement speed: '+JSON.stringify(v66Results));
  await run(`document.querySelector('#navigation-toggle').click();true`);
  console.log('V66 real keydown->Movement->Collision World camera view 35°/90°:',JSON.stringify(v66Results));
  // V67 real bridge crossing, unlike the earlier synthetic corridor tests:
  // import a deep wet gorge + native bridge, then HOLD actual keyboard input
  // until the hero reaches the other bank. Repeat at both camera angles.
  const v67Setup=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js');
    const scene=await import('./src/world/sculpt-scene-preview.js');
    const width=20,height=12,levels=Array(width*height).fill(6),
      waterLevels=Array(width*height).fill(-1);
    for(let y=2;y<10;y++)for(const x of [5,6,7]){
      levels[y*width+x]=0;waterLevels[y*width+x]=8;
    }
    const terrain=model.createSculptTerrain({width,height,levels,waterLevels});
    const objects=scene.appendSculptPreviewObject([],
      {definitionId:'objectdef.bridge.wood_rustic_2p5d.01',
       x:6.5*28,y:3.5*21,scale:1.3,variantId:'horizontal'});
    document.querySelector('#json').value=scene.serializeSculptPreviewScene(terrain,objects);
    document.querySelector('#import').click();
    const speed=document.querySelector('#navigation-speed');
    speed.value='150';speed.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#navigation-show-bridge-corridor').checked=true;
    document.querySelector('#scene-export').click();
    window.__v67OriginalScene=document.querySelector('#json').value;
    const saved=JSON.parse(window.__v67OriginalScene).terrain;
    return {objects:window.__sculptObjectsProbe().count,
      wet:saved.waterLevels.filter((level,i)=>level>saved.levels[i]).length};
  })()`);
  if(v67Setup.objects!==1||v67Setup.wet<16)
    throw Error('V67 real bridge crossing fixture failed: '+JSON.stringify(v67Setup));
  const v67Crossings=[];
  for(const angle of [35,90]){
    const start=await run(`(()=>{
      const a=document.querySelector('#navigation-camera-angle');
      a.value='${angle}';a.dispatchEvent(new Event('input',{bubbles:true}));
      if(!window.__sculptNavProbe().enabled)
        document.querySelector('#navigation-toggle').click();
      document.querySelector('#navigation-reset').click();
      document.activeElement?.blur?.();
      return window.__sculptNavProbe();
    })()`);
    await run(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));true`);
    await sleep(780);
    const middle=await run(`window.__sculptNavProbe()`);
    await sleep(640);
    await run(`window.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight',bubbles:true}));true`);
    const end=await run(`window.__sculptNavProbe()`);
    const trial={angle,start:start.player,middle:middle.player,
      deckAtMiddle:middle.deckBridgeId,end:end.player,endReason:end.blockReason};
    v67Crossings.push(trial);
    if(!trial.start||!trial.middle||!trial.end||
       !trial.deckAtMiddle||trial.middle.x<=5*28||trial.end.x<=8*28)
      throw Error('V67 real bridge route fails across deep water: '+JSON.stringify(trial));
    await run(`document.querySelector('#navigation-toggle').click();true`);
  }
  const v67Persist=await run(`(()=>{
    document.querySelector('#scene-export').click();
    return document.querySelector('#json').value===window.__v67OriginalScene;
  })()`);
  if(!v67Persist)throw Error('V67 actual bridge travel mutated saved terrain/objects');
  console.log('V67 REAL Chromium hero crosses deep gorge bridge at 35° and 90°:',
    JSON.stringify(v67Crossings));
  // V76 real Chromium: one actual pointer gesture creates a continuous
  // spherical hill in the existing Sculpt editor; Undo/Redo and scene export
  // must retain EXACT same canonical geometry, without changing old tiles.
  const v76Setup=await run(`(async()=>{
    const m=await import('./src/world/sculpt-height-model.js');
    const sc=await import('./src/world/sculpt-scene-preview.js');
    document.querySelector('#navigation-toggle')?.getAttribute('aria-pressed')==='true'&&
      document.querySelector('#navigation-toggle').click();
    document.querySelector('#json').value=sc.serializeSculptPreviewScene(
      m.createSculptTerrain({width:40,height:40}),[]);
    document.querySelector('#import').click();
    document.querySelector('#mode-ground').click();
    document.querySelector('[data-mode="sphere-hill"]').click();
    const precise=document.querySelector('#precision-mode');
    if(precise.checked){precise.checked=false;precise.dispatchEvent(new Event('change',{bubbles:true}));}
    const radius=document.querySelector('#radius');
    radius.value='3';radius.dispatchEvent(new Event('input',{bubbles:true}));
    const level=document.querySelector('#target');
    level.value='4';level.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center'});
    return {count:window.__sculptLabProbe().sphereCount,selected:window.__sculptLabProbe().quickTool};
  })()`);
  if(v76Setup.count!==0||v76Setup.selected!=='sphere-hill')
    throw Error('V76 spherical brush was not armed in Chromium: '+JSON.stringify(v76Setup));
  await sleep(180);
  const v76Pointer=await run(`(()=>{
    const b=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const x=b.x+b.width*.5,y=b.y+b.height*.50;
    return {x,y,cell:window.__sculptLabProbe({x,y}).probedCell};
  })()`);
  if(!v76Pointer.cell||v76Pointer.cell.x<4||v76Pointer.cell.y<4||
      v76Pointer.cell.x>35||v76Pointer.cell.y>35)
    throw Error('V76 real canvas center did not land inside flat world: '+JSON.stringify(v76Pointer));
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:v76Pointer.x,y:v76Pointer.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:v76Pointer.x,y:v76Pointer.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:v76Pointer.x,y:v76Pointer.y,button:'left',clickCount:1});
  await sleep(140);
  const v76Drawn=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const t=JSON.parse(document.querySelector('#json').value).terrain;
    const f=t.spheres?.[0];
    const count=window.__sculptLabProbe().sphereCount;
    return {count,feature:f,levelsUntouched:t.levels.every(v=>v===2),
      wetUntouched:t.waterLevels.every(v=>v===-1)};
  })()`);
  if(v76Drawn.count!==1||v76Drawn.feature?.kind!=='hill'||
    v76Drawn.feature?.height!==4||v76Drawn.feature?.radius!==84||
    !v76Drawn.levelsUntouched||!v76Drawn.wetUntouched)
    throw Error('V76 real Chromium tap failed to create ONLY canonical spherical mesh: '+
      JSON.stringify({v76Pointer,v76Drawn}));
  const v76Undo=await run(`(()=>{
    document.querySelector('#undo').click();
    const undone=window.__sculptLabProbe().sphereCount;
    document.querySelector('#redo').click();
    const redone=window.__sculptLabProbe().sphereCount;
    document.querySelector('#scene-export').click();
    const saved=document.querySelector('#json').value;
    document.querySelector('#import').click();
    return {undone,redone,reimported:window.__sculptLabProbe().sphereCount,
      exact:document.querySelector('#json').value===saved};
  })()`);
  if(v76Undo.undone!==0||v76Undo.redone!==1||v76Undo.reimported!==1||!v76Undo.exact)
    throw Error('V76 real Chromium scene roundtrip or undo/redo failed: '+JSON.stringify(v76Undo));
  console.log('V76 real Chromium one-tap spherical relief / Undo / scene reimport:',
    JSON.stringify({pointer:v76Pointer,feature:v76Drawn.feature,roundtrip:v76Undo}));
  // V76 R2 actual Chromium Canvas: verify visible depth in REAL pixels,
  // not only the JSON shape or a mocked draw command in Node.
  const volumePixels=await run(`(async()=>{
    const m=await import('./src/world/sculpt-height-model.js');
    const mesh=await import('./src/render/sculpt-sphere-mesh.js?rev=real-spherical-v76-volume-r2');
    const results=[];
    for(const kind of ['hill','basin'])for(const height of [1,3,7]){
      const terrain=m.appendSculptSphere(m.createSculptTerrain({width:40,height:40}),
        {kind,x:560,y:420,radius:112,height});
      const sphere=terrain.spheres[0],tile={width:28,height:21,rise:18};
      const c=document.createElement('canvas');c.width=1120;c.height=840;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.fillStyle='#677955';ctx.fillRect(0,0,c.width,c.height);
      const count=mesh.drawSculptSphereMeshes(ctx,{terrain,tile,baseColor:'#677955',
        rockPaletteColors:['#bea28c','#947c70','#6c6064','#4b4a56']});
      const focus=mesh.sculptSphereProjectedPoint(terrain,sphere,0,0,tile);
      const pixels=ctx.getImageData(560,240,1,280).data;
      let distinct=0,dark=0;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i]!==103||pixels[i+1]!==121||pixels[i+2]!==85)distinct++;
        if(pixels[i]<70&&pixels[i+1]<90)dark++;
      }
      results.push({kind,height,count,distinct,dark,depth:focus.y-
        (sphere.y-sphere.baseLevel*tile.rise)});
    }
    return {results,hillLabel:document.querySelector('#height-label')?.textContent,
      active:document.querySelector('[data-mode="sphere-hill"]')?.textContent};
  })()`);
  if(volumePixels.results.length!==6||volumePixels.results.some(x=>x.count!==1||
     x.distinct<35||(x.kind==='basin'&&x.dark<10))||
     !(volumePixels.results.find(x=>x.kind==='hill'&&x.height===7).depth<
       volumePixels.results.find(x=>x.kind==='hill'&&x.height===1).depth)||
     !(volumePixels.results.find(x=>x.kind==='basin'&&x.height===7).depth>
       volumePixels.results.find(x=>x.kind==='basin'&&x.height===1).depth))
    throw Error('V76 R2 actual Canvas has no clearly drawn volume: '+JSON.stringify(volumePixels));
  console.log('V76 R2 REAL Chromium mineral hills / clipped crater depths 1/3/7:',
    JSON.stringify(volumePixels));
  // V76 R3 mobile authoring contract: actual pointer placement must persist
  // summit width and chosen flank texture, while the preview guide vanishes.
  const r3Setup=await run(`(async()=>{
    const m=await import('./src/world/sculpt-height-model.js');
    const sc=await import('./src/world/sculpt-scene-preview.js');
    document.querySelector('#json').value=sc.serializeSculptPreviewScene(
      m.createSculptTerrain({width:40,height:40}),[]);
    document.querySelector('#import').click();
    document.querySelector('[data-mode="sphere-hill"]').click();
    const precise=document.querySelector('#precision-mode');
    if(precise.checked){precise.checked=false;precise.dispatchEvent(new Event('change',{bubbles:true}));}
    const radius=document.querySelector('#radius');radius.value='3';radius.dispatchEvent(new Event('input',{bubbles:true}));
    const summit=document.querySelector('#sphere-summit-ratio');summit.value='75';
    summit.dispatchEvent(new Event('input',{bubbles:true}));
    const wall=document.querySelector('#sphere-wall-material');wall.value='earth';
    wall.dispatchEvent(new Event('change',{bubbles:true}));
    const height=document.querySelector('#target');height.value='5';
    height.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center'});
    const box=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {profileVisible:!document.querySelector('#sphere-profile-wrap').hidden,
      label:document.querySelector('#sphere-summit-ratio-value').textContent,
      pos:{x:box.x+box.width*.5,y:box.y+box.height*.5}};
  })()`);
  if(!r3Setup.profileVisible||r3Setup.label!=='75 %')
    throw Error('V76 R3 mobile controls did not expose flat summit: '+JSON.stringify(r3Setup));
  await sleep(120);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:r3Setup.pos.x,y:r3Setup.pos.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:r3Setup.pos.x,y:r3Setup.pos.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r3Setup.pos.x,y:r3Setup.pos.y,button:'left',clickCount:1});
  await sleep(90);
  const r3Painted=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const terrain=JSON.parse(document.querySelector('#json').value).terrain;
    const p=window.__sculptLabProbe();
    return {sphere:terrain.spheres[0],count:p.sphereCount,
      guideVisible:p.sphereGuideVisible,chosenMaterial:p.wallMaterial,
      chosenSummit:p.summitRatio};
  })()`);
  if(r3Painted.count!==1||r3Painted.sphere?.summitRatio!==.75||
     r3Painted.sphere?.wallMaterial!=='earth'||!r3Painted.guideVisible||
     r3Painted.chosenSummit!==.75||r3Painted.chosenMaterial!=='earth')
    throw Error('V76 R6 pointer failed summit/material or live brush visibility: '+
      JSON.stringify(r3Painted));
  console.log('V76 R3 real Chromium plateau + earth texture + temporary brush:',
    JSON.stringify(r3Painted));
  // V76 R4 — the SAME physical sliders must be available in the real
  // fullscreen floating quickbar, and precision aiming must show a guide
  // BEFORE committing, never a black permanent rim AFTER committing.
  const v76R4UI=await run(`(async()=>{
    const m=await import('./src/world/sculpt-height-model.js');
    const sc=await import('./src/world/sculpt-scene-preview.js');
    document.querySelector('#json').value=sc.serializeSculptPreviewScene(
      m.createSculptTerrain({width:40,height:40}),[]);
    document.querySelector('#import').click();
    document.querySelector('[data-mode="sphere-hill"]').click();
    const enteredImmersive=!document.body.classList.contains('sculpt-immersive');
    if(enteredImmersive)document.querySelector('#fullscreen-toggle').click();
    const panel=document.querySelector('.sculpt-quickbar');
    const profile=document.querySelector('#sphere-profile-wrap');
    const ratio=document.querySelector('#sphere-summit-ratio');
    const material=document.querySelector('#sphere-wall-material');
    const precision=document.querySelector('#precision-mode');
    precision.checked=true;precision.dispatchEvent(new Event('change',{bubbles:true}));
    const aim=window.__sculptLabProbe();
    const before={immersive:aim.immersiveMode,expanded:!aim.paletteCollapsed,
      inside:panel.contains(profile)&&profile.contains(ratio)&&profile.contains(material),
      profileVisible:!profile.hidden&&getComputedStyle(profile).display!=='none',
      guide:aim.sphereGuideVisible,target:aim.precisionTarget};
    document.querySelector('#palette-toggle').click();
    const closed=getComputedStyle(panel).display==='none';
    document.querySelector('#palette-toggle').click();
    const reopened=getComputedStyle(panel).display!=='none';
    const x=window.__sculptLabProbe().precisionTarget;
    document.querySelector('#apply-precision').click();
    const after=window.__sculptLabProbe();
    document.querySelector('#nudge-right').click();
    const reaim=window.__sculptLabProbe();
    if(enteredImmersive)document.querySelector('#fullscreen-toggle').click();
    return {before,closed,reopened,applied:after.sphereCount,
      afterGuide:after.sphereGuideVisible,newAimGuide:reaim.sphereGuideVisible,
      moved:reaim.precisionTarget?.x===x.x+1};
  })()`);
  if(!v76R4UI.before.immersive||!v76R4UI.before.expanded||!v76R4UI.before.inside||
     !v76R4UI.before.profileVisible||!v76R4UI.before.guide||
     !v76R4UI.before.target||!v76R4UI.closed||!v76R4UI.reopened||
     v76R4UI.applied!==1||!v76R4UI.afterGuide||
     !v76R4UI.newAimGuide||!v76R4UI.moved)
    throw Error('V76 R6 fullscreen / preview remains ready after placement: '+JSON.stringify(v76R4UI));
  console.log('V76 R6 Chromium fullscreen controls / aim stays visible for next placement:',JSON.stringify(v76R4UI));
  // V76 R5: actual image assets (HD cliff, forest grass and forest earth)
  // must be loaded before validating that pointer hovering cannot re-bake
  // all 36x24 ground cells and spherical meshes on each event.
  const v76R5Before=await run(`(()=>{
    document.querySelector('#precision-mode').checked=false;
    document.querySelector('#precision-mode').dispatchEvent(new Event('change',{bubbles:true}));
    const c=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {probe:window.__sculptLabProbe(),
      rect:{x:c.x,y:c.y,width:c.width,height:c.height}};
  })()`);
  await sleep(180);
  const v76R5Start=await run(`window.__sculptLabProbe()`);
  for(let i=0;i<24;i++){
    const rx=v76R5Before.rect.x+v76R5Before.rect.width*(.24+i%6*.09);
    const ry=v76R5Before.rect.y+v76R5Before.rect.height*(.24+Math.floor(i/6)*.12);
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:rx,y:ry});
  }
  await sleep(140);
  const v76R5End=await run(`window.__sculptLabProbe()`);
  const v76R5Stats={assets:v76R5End.sphereMaterialAssets,
    before:v76R5Start.terrainRasterBuilds,after:v76R5End.terrainRasterBuilds,
    cached:v76R5End.cachedGround,sphereCount:v76R5End.sphereCount};
  if(!v76R5Stats.assets?.rock||!v76R5Stats.assets?.grass||
     !v76R5Stats.assets?.earth||!v76R5Stats.cached||
     v76R5Stats.after-v76R5Stats.before>1)
    throw Error('V76 R5 assets/cache real Chromium regression: '+JSON.stringify(v76R5Stats));
  console.log('V76 R5 REAL Chromium canonical HD rock/grass/earth + cached pointer:',JSON.stringify(v76R5Stats));
  // V76 R9 — genuinely exercise the 100% UI and the browser's shared
  // canonical height + Collision World (not a mock Canvas-only test).
  const r9Check=await run(`(async()=>{
    const world=await import('./src/world/sculpt-height-model.js?rev=sphere-frustum-v76-r9');
    const nav=await import('./src/core/sculpt-navigation-collision.js?rev=sculpt-bridge-crossing-v60-grade-v69-deck-v70-rails-v71-cliff-lock-v75-north-r2-sphere-v76-frustum-r9');
    const slider=document.querySelector('#sphere-summit-ratio');
    const max=Number(slider.max);slider.value='100';
    slider.dispatchEvent(new Event('input',{bubbles:true}));
    const t=world.appendSculptSphere(world.createSculptTerrain({width:40,height:40}),
      {kind:'hill',x:560,y:420,radius:112,height:7,summitRatio:1,wallMaterial:'grass'});
    const serialized=world.serializeSculptTerrain(t);
    const imported=world.importSculptTerrain(serialized);
    const rendered=world.sculptSphereDisplacementAt(imported,560+111.8,420);
    const out=world.sculptSphereDisplacementAt(imported,560+112,420);
    const at=nav.sculptSphereProjectionBlock(imported,560,420-112-16,
      {cellWidth:28,cellHeight:21,projectionRise:18,radius:5});
    return {max,label:document.querySelector('#sphere-summit-ratio-value').textContent,
      jsonRatio:imported.spheres[0].summitRatio,heightAtEdge:rendered,
      heightOutside:out,collision:at?.kind};
  })()`);
  if(r9Check.max!==100||r9Check.label!=='100 %'||
     r9Check.jsonRatio!==1||r9Check.heightAtEdge!==7||
     r9Check.heightOutside!==0||r9Check.collision!=='sphere-projection')
    throw Error('V76 R9 real Chromium 100% mesa/JSON/ground-occlusion regression: '+JSON.stringify(r9Check));
  console.log('V76 R9 REAL Chromium 100% flat round plateau / canonical JSON / projected hill lock:',JSON.stringify(r9Check));
  // V76 R10: real Chromium 2D canvas checks the FRONT cone is a continuous
  // painted curtain at small/medium/full summit sizes, not individual spiky
  // triangles. The same already-registered renderer is exercised directly.
  const r10Check=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js?rev=sphere-frustum-v76-r9');
    const render=await import('./src/render/sculpt-sphere-mesh.js?rev=real-spherical-v76-volume-r2-frustum-r9');
    const tile={width:28,height:21,rise:18},samples=[];
    for(const ratio of [.05,.2,.5,.75,1]){
      const terrain=model.appendSculptSphere(model.createSculptTerrain({width:40,height:40}),
        {kind:'hill',x:560,y:420,radius:112,height:6,summitRatio:ratio});
      const cap=render.sculptSphereFrustumContours(terrain,terrain.spheres[0],tile);
      const test=document.createElement('canvas');test.width=1120;test.height=840;
      const context=test.getContext('2d',{willReadFrequently:true});
      render.drawSculptSphereMeshes(context,{terrain,tile,baseColor:'#72ab53'});
      const alpha=[];
      for(const sector of [3,7,9,11,15]){
        const a=cap.topFront[sector],b=cap.baseFront[sector];
        for(const amount of [.25,.5,.75]){
          const px=Math.round(a.x*(1-amount)+b.x*amount),
            py=Math.round(a.y*(1-amount)+b.y*amount);
          alpha.push(context.getImageData(px,py,1,1).data[3]);
        }
      }
      samples.push({ratio,continuous:alpha.every(v=>v>0),
        minAlpha:Math.min(...alpha),border:cap.seamRadius});
    }
    return samples;
  })()`);
  if(r10Check.some(s=>!s.continuous||s.minAlpha<1))
    throw Error('V76 R10 actual Chromium conical wall contains unpainted triangles: '+JSON.stringify(r10Check));
  console.log('V76 R10 REAL Chromium 5%–100% continuous painted front rock (no missing triangles):',JSON.stringify(r10Check));
  // V76 R11: a real browser canvas must visually distinguish high grass
  // from low grass. Test the composited pixels, not merely the CSS/ramp.
  const r11Light=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js?rev=sphere-frustum-v76-r9');
    const render=await import('./src/render/sculpt-sphere-mesh.js?rev=real-spherical-v76-volume-r2-frustum-r9-depth-r11');
    const tile={width:28,height:21,rise:18},samples=[];
    for(const height of [1,3,7]){
      const terrain=model.appendSculptSphere(model.createSculptTerrain({width:40,height:40}),
        {kind:'hill',x:560,y:420,radius:112,height,summitRatio:.75,wallMaterial:'rock'});
      const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=840;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      render.drawSculptSphereMeshes(ctx,{terrain,tile,baseColor:'#6b8952'});
      const yy=Math.round(420-(terrain.spheres[0].baseLevel+height)*tile.rise);
      const pixel=Array.from(ctx.getImageData(560,yy,1,1).data);
      samples.push({height,pixel});
    }
    return samples;
  })()`);
  const r11Lum=v=>v.pixel[0]+v.pixel[1]+v.pixel[2];
  if(r11Light.some(x=>x.pixel[3]===0)||!(r11Lum(r11Light[0])<
     r11Lum(r11Light[1])&&r11Lum(r11Light[1])<r11Lum(r11Light[2])))
    throw Error('V76 R11 grass lighting fails real Chromium low/middle/high pixel comparison: '+JSON.stringify(r11Light));
  console.log('V76 R11 REAL Chromium 1/3/7 level upper grass luminance:',JSON.stringify(r11Light));
  // R3 real DOM/pointer gate: mobile default precision is ON, but a slope
  // must be authored by two taps or a single drag directly on the canvas.
  const rampR3Setup=await run(`(async()=>{
    const model=await import('./src/world/sculpt-height-model.js?rev=terrain-sculpt-ramp-v77-r2');
    const width=18,height=22;
    const levels=Array.from({length:width*height},(_,i)=>Math.floor(i/width)<8?5:2);
    document.querySelector('#json').value=model.serializeSculptTerrain(
      model.createSculptTerrain({width,height,levels}));
    document.querySelector('#import').click();
    const view=document.querySelector('#camera-view');view.value='classic';
    view.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('[data-mode="terrain-ramp"]').click();
    const precision=document.querySelector('#precision-mode');
    precision.checked=true;precision.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const probe=window.__sculptLabProbe();
    const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const screen=(col,row,level)=>({x:rect.left+probe.cameraPan.x+(col+.5)*28*probe.zoom,
      y:rect.top+probe.cameraPan.y+((row+.5)*21-level*18)*probe.zoom});
    const foot=screen(8,13,2),head=screen(8,7,5);
    const dragFoot=screen(11,13,2),dragHead=screen(11,7,5);
    const allowFoot=screen(5,13,2),allowHead=screen(5,7,5);
    return {foot,head,dragFoot,dragHead,allowFoot,allowHead,probe,
      atFoot:document.elementFromPoint(foot.x,foot.y)?.id,
      atHead:document.elementFromPoint(head.x,head.y)?.id};
  })()`);
  if(!rampR3Setup.probe.precisionMode||!rampR3Setup.probe.rampGuideVisible||
    rampR3Setup.probe.terrainRampCount!==0||
    rampR3Setup.atFoot!=='sculpt-canvas'||rampR3Setup.atHead!=='sculpt-canvas')
    throw Error('R3 precision/canvas ramp setup: '+JSON.stringify(rampR3Setup));
  const r3Click=async p=>{
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,
      button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,
      button:'left',clickCount:1});
  };
  await r3Click(rampR3Setup.foot);
  const r3AfterFoot=await run('window.__sculptLabProbe()');
  if(!r3AfterFoot.rampStart||r3AfterFoot.terrainRampCount!==0||
    !r3AfterFoot.rampGuideText.startsWith('2.'))
    throw Error('R3 first tap must set pending foot, never create ramp: '+
      JSON.stringify(r3AfterFoot));
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',
    x:rampR3Setup.head.x,y:rampR3Setup.head.y});
  await sleep(70);
  const r3Preview=await run('window.__sculptLabProbe()');
  if(r3Preview.rampPreviewValid!==true)
    throw Error('R3 slope live two-bank preview invalid: '+JSON.stringify(r3Preview));
  await r3Click(rampR3Setup.head);
  const r3AfterHead=await run('window.__sculptLabProbe()');
  if(r3AfterHead.terrainRampCount!==1||r3AfterHead.rampStart)
    throw Error('R3 second tap did not commit exactly one terrain ramp: '+
      JSON.stringify(r3AfterHead));
  await run("document.querySelector('#undo').click()");
  const r3Undo=await run('window.__sculptLabProbe()');
  await run("document.querySelector('#redo').click()");
  const r3Redo=await run('window.__sculptLabProbe()');
  if(r3Undo.terrainRampCount!==0||r3Redo.terrainRampCount!==1)
    throw Error('R3 terrain Undo/Redo broken: '+
      JSON.stringify({r3Undo,r3Redo}));
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',
    x:rampR3Setup.dragFoot.x,y:rampR3Setup.dragFoot.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',
    x:rampR3Setup.dragFoot.x,y:rampR3Setup.dragFoot.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',
    x:rampR3Setup.dragHead.x,y:rampR3Setup.dragHead.y,button:'left',buttons:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',
    x:rampR3Setup.dragHead.x,y:rampR3Setup.dragHead.y,button:'left',clickCount:1});
  const r3Drag=await run('window.__sculptLabProbe()');
  if(r3Drag.terrainRampCount!==2||r3Drag.rampStart)
    throw Error('R3 single drag failed to add a terrain ramp: '+JSON.stringify(r3Drag));
  await r3Click(rampR3Setup.foot);
  const rampR3Pending=await run('window.__sculptLabProbe()');
  await run("document.querySelector('#ramp-cancel').click()");
  const rampR3Cancelled=await run('window.__sculptLabProbe()');
  if(!rampR3Pending.rampStart||rampR3Cancelled.rampStart||rampR3Cancelled.terrainRampCount!==2)
    throw Error('R3 Change foot must clear only pending point: '+
      JSON.stringify({pending:rampR3Pending,cancelled:rampR3Cancelled}));
  console.log('R3 GREEN real Chromium slope two-tap, drag, precision bypass, live preview, Undo/Redo, cancel');
  // #530 Authorize MUST be a third native gesture in the SAME Navigation panel,
  // not just a button redirect to terrain-ramp. The identical two-bank
  // renderer and Collision World terrain corridor are persisted by this gesture.
  const allowSetup=await run(`(()=>{
    const kind=document.querySelector('#nav-zone-support');kind.value='slope';kind.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#nav-zone-allow').click();
    return {selected:document.querySelector('#nav-zone-allow').classList.contains('active'),
      label:document.querySelector('#active-tool-label').textContent,
      count:window.__sculptLabProbe().terrainRampCount};
  })()`);
  if(!allowSetup.selected||!allowSetup.label.includes('autoriser')||allowSetup.count!==2)
    throw Error('Native navigation allow mode not active: '+JSON.stringify(allowSetup));
  await r3Click(rampR3Setup.allowFoot);
  const allowPending=await run("document.querySelector('#notice').textContent");
  if(!allowPending.includes('Pied du passage'))
    throw Error('Navigation allow first real mouse tap not recorded: '+allowPending);
  await r3Click(rampR3Setup.allowHead);
  const allowPainted=await run('window.__sculptLabProbe()');
  if(allowPainted.terrainRampCount!==3)
    throw Error('Navigation allow gesture did not create a physical terrain corridor: '+JSON.stringify(allowPainted));
  await run("document.querySelector('#undo').click()");
  const allowUndo=await run('window.__sculptLabProbe().terrainRampCount');
  await run("document.querySelector('#redo').click()");
  const allowRedo=await run('window.__sculptLabProbe().terrainRampCount');
  if(allowUndo!==2||allowRedo!==3)
    throw Error('Navigation allow native Undo/Redo failed: '+JSON.stringify({allowUndo,allowRedo}));
  await run("document.querySelector('#nav-zone-stop').click()");
  console.log('Navigation Autoriser GREEN real Chromium corridor two-tap, native storage, Undo/Redo.');
  // V79 real Chromium: import a house, select its existing WorldObject,
  // open an independent sculptable WorldArea, change camera, leave, export
  // and import. This catches UI/boot contracts that unit tests cannot.
  const v79House=await run(`(async()=>{
    const s=await import('./src/world/sculpt-scene-preview.js');
    const scene=s.createBlankSculptPreviewScene({width:36,height:24});
    const x=18*28,y=12*21;
    const objects=s.appendSculptPreviewObject([],{
      definitionId:'objectdef.building.house.fantasy_wood_stone.01',
      x,y,scale:.60
    });
    document.querySelector('#json').value=
      s.serializeSculptPreviewScene(scene.terrain,objects,scene.surface,[]);
    document.querySelector('#import').click();
    document.querySelector('#camera-view').value='classic';
    document.querySelector('#camera-view').dispatchEvent(new Event('change',{bubbles:true}));
    if(!window.__sculptObjectsProbe().active)
      document.querySelector('#mode-objects').click();
    document.querySelector('#object-action').value='select';
    document.querySelector('#object-action').dispatchEvent(new Event('change'));
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const probe=window.__sculptLabProbe();
    const positions=[.22,.35,.5,.65,.78].map(f=>({
      x:rect.x+probe.cameraPan.x+x*probe.zoom,
      y:rect.y+probe.cameraPan.y+(y-180*f)*probe.zoom
    }));
    return {positions,initial:probe};
  })()`);
  let v79Picked=null;
  for(const pt of v79House.positions){
    await r3Click(pt);
    v79Picked=await run('window.__sculptObjectsProbe()');
    if(v79Picked.selectedId)break;
  }
  if(!v79Picked?.selectedId||v79Picked.objects.length!==1||
    !v79House.initial.precisionMode)
    throw Error('V79 real Chromium house selection failed: '+
      JSON.stringify({v79House,v79Picked}));
  const v79Opened=await run(`(()=>{
    const button=document.querySelector('#object-open-interior');
    const visible=!button.hidden;
    button.click();
    const probe=window.__sculptLabProbe();
    return {visible,probe};
  })()`);
  if(!v79Opened.visible||!v79Opened.probe.activeAreaId.startsWith('sculpt-interior-')||
    v79Opened.probe.width!==18||v79Opened.probe.height!==14||
    !v79Opened.probe.interiorAreaBarVisible||v79Opened.probe.interiorCount!==1)
    throw Error('V79 browser interior did not open: '+JSON.stringify(v79Opened));
  const v79Angles=await run(`(()=>{
    const angle=document.querySelector('#interior-camera-angle');
    angle.value='35';angle.dispatchEvent(new Event('input',{bubbles:true}));
    const a=window.__sculptLabProbe().liveCameraPitch;
    angle.value='90';angle.dispatchEvent(new Event('input',{bubbles:true}));
    return {a,b:window.__sculptLabProbe().liveCameraPitch};
  })()`);
  if(!(v79Angles.a<.60&&v79Angles.b>.99))
    throw Error('V79 browser interior camera inclination not connected: '+
      JSON.stringify(v79Angles));
  const v79R2=await run(`(()=>{
    const roomBar=document.querySelector('#interior-area-bar');
    const quick=document.querySelector('.sculpt-quickbar');
    const interiorTab=document.querySelector('#interior-tools-toggle');
    const details=document.querySelector('#interior-controls-details');
    if(!details.open)interiorTab.click();
    const groups=[...roomBar.querySelectorAll('.interior-tool-group')];
    const initiallyClosed=groups.every(g=>!g.open);
    const walls=roomBar.querySelector('.interior-wall-tools').closest('details');
    const floorGroup=document.querySelector('#interior-floor-base').closest('details');
    walls.querySelector('summary').click();
    const wallsVisible=walls.open&&document.querySelector('#interior-wall-toggle').getClientRects().length>0;
    floorGroup.querySelector('summary').click();
    const exclusive=floorGroup.open&&!walls.open;
    const groupGate={count:groups.length,initiallyClosed,wallsVisible,exclusive};
    const floor=document.querySelector('#interior-floor-base');
    floor.value='floor.tile.light';floor.dispatchEvent(new Event('change',{bubbles:true}));
    const original=window.__sculptLabProbe().interiorFloorId;
    document.querySelector('#interior-template-name').value='Maison de village';
    document.querySelector('#interior-template-save').click();
    const itemId=document.querySelector('#interior-template-select').value;
    floor.value='floor.wood.dark';floor.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#interior-template-apply').click();
    const applied=window.__sculptLabProbe();
    // Previous gates may leave the editor immersive: enter explicitly,
    // rather than accidentally toggling an existing fullscreen OFF.
    if(!document.body.classList.contains('sculpt-immersive'))
      document.querySelector('#fullscreen-toggle').click();
    const floatingInfo={immersive:document.body.classList.contains('sculpt-immersive'),
      insideQuickbar:quick.contains(roomBar),position:getComputedStyle(roomBar).position,
      panelVisible:!roomBar.hidden&&getComputedStyle(roomBar).display!=='none',
      tabVisible:!interiorTab.hidden&&interiorTab.getClientRects().length>0,
      expanded:interiorTab.getAttribute('aria-expanded')==='true',
      quickDisplay:getComputedStyle(quick).display};
    const floating=floatingInfo.immersive&&!floatingInfo.insideQuickbar&&
      floatingInfo.position==='fixed'&&floatingInfo.panelVisible&&floatingInfo.tabVisible&&floatingInfo.expanded;
    if(document.body.classList.contains('sculpt-immersive'))
      document.querySelector('#fullscreen-toggle').click();
    document.querySelector('#scene-export').click();
    const exported=JSON.parse(document.querySelector('#json').value);
    return {original,itemId,appliedFloor:applied.interiorFloorId,
      templates:applied.interiorTemplateCount,exported:exported.interiorTemplates?.length,
      savedFloor:exported.interiors?.[0]?.surface?.baseMaterialId,
      floating,floatingInfo,groupGate};
  })()`);
  if(v79R2.original!=='floor.tile.light'||!v79R2.itemId||
     v79R2.appliedFloor!=='floor.tile.light'||v79R2.templates!==1||
     v79R2.exported!==1||v79R2.savedFloor!=='floor.tile.light'||
     !v79R2.floating||v79R2.groupGate.count!==6||!v79R2.groupGate.initiallyClosed||
     !v79R2.groupGate.wallsVisible||!v79R2.groupGate.exclusive)
    throw Error('V79 R2 real Chromium native floors / reusable templates / floating bar failed: '+
      JSON.stringify(v79R2));
  console.log('V79 R2 REAL Chromium native indoor floors, reusable room and floating return:',JSON.stringify(v79R2));

  // R3A mobile-equivalent Chromium: real pointer input to create a physical
  // WorldArea wall, Undo/Redo, and the Portal action ON THE PLAYFIELD.
  const v79WallSetup=await run(`(async()=>{
    document.querySelector('#interior-wall-toggle').click();
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const p=window.__sculptLabProbe();
    const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const at=(x,y)=>({x:rect.x+p.cameraPan.x+x*p.zoom,
      y:rect.y+p.cameraPan.y+y*p.zoom});
    return {from:at(100,82),to:at(235,82),mode:p.interiorWallMode};
  })()`);
  if(v79WallSetup.mode!=='place')
    throw Error('V79 R3A wall palette unavailable: '+JSON.stringify(v79WallSetup));
  await r3Click(v79WallSetup.from);
  const v79WallPending=await run('window.__sculptLabProbe()');
  await r3Click(v79WallSetup.to);
  const v79WallPlaced=await run('window.__sculptLabProbe()');
  if(!v79WallPending.interiorWallPending||v79WallPlaced.interiorWallCount!==1||
     v79WallPlaced.interiorWallPending)
    throw Error('V79 R3A two-touch wall failed: '+
      JSON.stringify({pending:v79WallPending,placed:v79WallPlaced}));
  await run("document.querySelector('#interior-wall-undo').click()");
  const v79WallUndone=await run('window.__sculptLabProbe()');
  await run("document.querySelector('#interior-wall-redo').click()");
  const v79WallRedone=await run('window.__sculptLabProbe()');
  if(v79WallUndone.interiorWallCount!==0||v79WallRedone.interiorWallCount!==1)
    throw Error('V79 R3A wall Undo/Redo failed: '+
      JSON.stringify({undo:v79WallUndone,redo:v79WallRedone}));
  const v79Playfield=await run(`(()=>{
    document.querySelector('#navigation-toggle').click();
    const p=window.__sculptLabProbe();
    const button=document.querySelector('#navigation-area-door');
    const rect=button.getBoundingClientRect();
    document.querySelector('#navigation-toggle').click();
    return {inPlayfield:p.gameDoorInPlayfield,visible:p.gameDoorVisible,
      width:rect.width,height:rect.height,mode:p.navigationTesting};
  })()`);
  if(!v79Playfield.inPlayfield||!v79Playfield.visible||
     !v79Playfield.mode||v79Playfield.width<100||v79Playfield.height<40)
    throw Error('V79 R3A game door action is not visible on the playfield: '+
      JSON.stringify(v79Playfield));
  const v79WallJson=await run(`(()=>{
    document.querySelector('#scene-export').click();
    return JSON.parse(document.querySelector('#json').value).interiors?.[0]?.area?.walls?.length;
  })()`);
  if(v79WallJson!==1)throw Error('V79 R3A walls missing from JSON: '+v79WallJson);
  console.log('V79 R3A REAL Chromium wall two-touch, Undo/Redo, Portal playfield action, JSON:',JSON.stringify({
    walls:v79WallJson,playfield:v79Playfield
  }));
  // R3A2 real-pointer UX: one drag creates a snapped wall, with no
  // accidental ghost or half-placed segment. Then resize/move the actual
  // Portal-backed door, and verify persisted Spawn after scene export.
  const v79WallDragStart=await run(`(()=>{
    // A gameplay test turns authoring off; reselect Wall mode for the drag.
    if(window.__sculptLabProbe().interiorWallMode!=='place')
      document.querySelector('#interior-wall-toggle').click();
    const p=window.__sculptLabProbe(),r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const at=(x,y)=>({x:r.x+p.cameraPan.x+x*p.zoom,
      y:r.y+p.cameraPan.y+y*p.zoom});
    return {a:at(145,178),b:at(310,178)};
  })()`);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',
    x:v79WallDragStart.a.x,y:v79WallDragStart.a.y});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',
    x:v79WallDragStart.a.x,y:v79WallDragStart.a.y,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',
    x:v79WallDragStart.b.x,y:v79WallDragStart.b.y,button:'left'});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',
    x:v79WallDragStart.b.x,y:v79WallDragStart.b.y,button:'left',clickCount:1});
  const v79AfterDrag=await run('window.__sculptLabProbe()');
  if(v79AfterDrag.interiorWallCount!==2||v79AfterDrag.interiorWallPending)
    throw Error('V79 R3A2 glisser-relâcher n’a pas créé un mur complet: '+JSON.stringify(v79AfterDrag));
  const doorSetup=await run(`(()=>{
    document.querySelector('#interior-door-scale').value='45';
    document.querySelector('#interior-door-scale').dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#interior-door-move').click();
    const p=window.__sculptLabProbe(),r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {x:r.x+p.cameraPan.x+350*p.zoom,
      y:r.y+p.cameraPan.y+200*p.zoom};
  })()`);
  await r3Click(doorSetup);
  const doorCheck=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const e=JSON.parse(document.querySelector('#json').value).interiors?.[0];
    return {x:e?.exitPortal?.trigger?.x,y:e?.exitPortal?.trigger?.y,
      scale:e?.exitPortal?.visual?.scale,spawn:e?.area?.spawns?.find(s=>s.id==='entrance'),
      actualWalls:e?.area?.walls?.length};
  })()`);
  if(!doorCheck||Math.abs(doorCheck.x-350)>2||
     Math.abs(doorCheck.y-200)>2||doorCheck.scale!==.45||
     doorCheck.spawn?.x!==doorCheck.x||
     !(doorCheck.spawn.y<doorCheck.y)||doorCheck.actualWalls!==2)
    throw Error('V79 R3A2 porte mobile/échelle/Portal/Spawn : '+JSON.stringify(doorCheck));
  await run("document.querySelector('#interior-door-move').click()");
  console.log('V79 R3A2 REAL Chromium mur glissé et porte Portal mobile/scale + Spawn:',
    JSON.stringify({walls:doorCheck.actualWalls,door:doorCheck}));

  // V79 R3B real Chromium: house-linked room is resizable and polygonal,
  // upper floor is a different WorldArea, both real Portals survive JSON.
  const v79R3B=await run(`(async()=>{
    const width=document.querySelector('#interior-width');
    const height=document.querySelector('#interior-height');
    const shape=document.querySelector('#interior-shape');
    width.value='24';height.value='18';shape.value='l';
    document.querySelector('#interior-layout-apply').click();
    const layout=window.__sculptLabProbe();
    document.querySelector('#interior-level-add').click();
    const upper=window.__sculptLabProbe();
    document.querySelector('#scene-export').click();
    const raw=JSON.parse(document.querySelector('#json').value);
    const lib=await import('./src/world/sculpt-interior-area-link.js');
    const entries=lib.importSculptInteriors(raw.interiors,raw.objects);
    const doc=lib.sculptInteriorPortalDocument(raw.objects,entries);
    const valid=doc.portals.length===4&&
      doc.areas.some(a=>a.boundary.kind==='polygon')&&
      entries.length===2&&
      entries[1].entryPortal.sourceAreaId===entries[0].area.id;
    const selector=document.querySelector('#interior-level-select');
    selector.value='0';selector.dispatchEvent(new Event('change',{bubbles:true}));
    return {layout:{w:layout.width,h:layout.height},
      above:upper.activeAreaId,back:window.__sculptLabProbe().activeAreaId,
      floors:entries.length,portals:doc.portals.length,valid};
  })()`);
  if(v79R3B.layout.w!==24||v79R3B.layout.h!==18||
     !v79R3B.above.endsWith('-floor-1')||v79R3B.floors!==2||
     !v79R3B.valid||v79R3B.back===v79R3B.above)
    throw Error('V79 R3B real Chromium shape resize/floor Portal failed: '+
      JSON.stringify(v79R3B));
  console.log('V79 R3B REAL Chromium custom WorldArea shape and two floors:',JSON.stringify(v79R3B));
  // R3C genuine browser path: shape switches instantly without hidden Apply,
  // finishes are saved, and placing a ladder moves the real source Portal.
  const v79R3CMaterials=await run(`(()=>{
    const shape=document.querySelector('#interior-shape');
    shape.value='rectangle';shape.dispatchEvent(new Event('change',{bubbles:true}));
    const rect=window.__sculptLabProbe().interiorShape;
    shape.value='l';shape.dispatchEvent(new Event('change',{bubbles:true}));
    const polygon=window.__sculptLabProbe().interiorShape;
    const wall=document.querySelector('#interior-wall-material');
    wall.value='brick';wall.dispatchEvent(new Event('change',{bubbles:true}));
    const door=document.querySelector('#interior-door-asset');
    door.value='object.door.fantasy.wood.01';
    door.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#scene-export').click();
    const entry=JSON.parse(document.querySelector('#json').value).interiors[0];
    return {rect,polygon,material:entry.area.wallMaterialId,door:entry.exitPortal.visual.assetId,
      shapeFeedback:document.querySelector('#interior-shape-hint').textContent};
  })()`);
  if(v79R3CMaterials.rect!=='rectangle'||v79R3CMaterials.polygon!=='polygon'||
     v79R3CMaterials.material!=='brick'||
     v79R3CMaterials.door!=='object.door.fantasy.wood.01')
    throw Error('V79 R3C browser shape immediate or texture selectors failed: '+
      JSON.stringify(v79R3CMaterials));
  const v79R3CPoint=await run(`(async()=>{
    const link=document.querySelector('#interior-connector-link');
    const asset=document.querySelector('#interior-connector-asset');
    const id=link.value;
    asset.value='ladder.wood';asset.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#interior-connector-place').click();
    document.querySelector('#sculpt-canvas').scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const p=window.__sculptLabProbe(),r=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    return {id,enabled:p.interiorConnectorMode,
      x:r.x+p.cameraPan.x+240*p.zoom,y:r.y+p.cameraPan.y+238*p.zoom};
  })()`);
  if(!v79R3CPoint.enabled||!v79R3CPoint.id)
    throw Error('R3C indoor stair-placement mode unavailable: '+JSON.stringify(v79R3CPoint));
  await r3Click(v79R3CPoint);
  const v79R3CSave=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const json=JSON.parse(document.querySelector('#json').value);
    const upper=json.interiors.find(e=>e.floorIndex===1);
    const lower=json.interiors.find(e=>e.floorIndex===0);
    const stairs=upper.entryPortal;
    return {asset:stairs.visual.assetId,x:stairs.trigger.x,y:stairs.trigger.y,
      arrival:upper.area.spawns.find(x=>x.id===stairs.targetSpawnId),
      exits:json.interiors.length,wall:lower.area.wallMaterialId,
      door:lower.exitPortal.visual.assetId};
  })()`);
  if(v79R3CSave.asset!=='ladder.wood'||Math.abs(v79R3CSave.x-240)>4||
    Math.abs(v79R3CSave.y-238)>4||v79R3CSave.arrival?.x!==v79R3CSave.x||
    v79R3CSave.wall!=='brick')
    throw Error('R3C REAL Chromium stair pointer, Portal or Spawn failed: '+
      JSON.stringify(v79R3CSave));
  await run("document.querySelector('#interior-connector-place').click()");
  // R3D actual Chromium controls: rotation stays in Portal JSON and the
  // actor MUST stay inside the phone canvas after pitch/zoom adjustments.
  const r3dRotation=await run(`(()=>{
    const input=document.querySelector('#interior-connector-rotation');
    input.value='135';input.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('#scene-export').click();
    const raw=JSON.parse(document.querySelector('#json').value);
    return {input:input.value,degree:raw.interiors.find(e=>e.floorIndex===1)
      .entryPortal.visual.rotationDeg};
  })()`);
  if(r3dRotation.degree!==135||r3dRotation.input!=='135')
    throw Error('R3D orientation escalier non persistée: '+JSON.stringify(r3dRotation));
  const r3dCamera=await run(`(async()=>{
    document.querySelector('#navigation-toggle').click();
    const results=[];
    for(const angle of ['35','55','90']){
      const input=document.querySelector('#navigation-camera-angle');
      input.value=angle;input.dispatchEvent(new Event('input',{bubbles:true}));
      for(const zoom of ['100','175','240']){
        const z=document.querySelector('#navigation-camera-zoom');
        z.value=zoom;z.dispatchEvent(new Event('input',{bubbles:true}));
        // Wait for the actual canvas paint. ActorScreen alone can look
        // centered while a leaked canvas pitch scales its DRAWN position.
        await new Promise(resolve=>requestAnimationFrame(()=>
          requestAnimationFrame(resolve)));
        const probe=window.__sculptNavProbe(),hero=probe.actorScreen;
        const matrix=probe.actorRenderTransform;
        const rect=document.querySelector('#sculpt-canvas').getBoundingClientRect();
        results.push({angle:Number(angle),zoom:Number(zoom),
          x:hero?.x,y:hero?.y,width:rect.width,height:rect.height,
          matrixA:matrix?.a,matrixD:matrix?.d,
          matrixB:matrix?.b,matrixC:matrix?.c,sky:window.__sculptSkyProbe()});
      }
    }
    document.querySelector('#navigation-toggle').click();
    return results;
  })()`);
  if(r3dCamera.length!==9||r3dCamera.some(q=>!Number.isFinite(q.x)||
    !Number.isFinite(q.y)||q.x<0||q.y<0||q.x>=q.width||q.y>=q.height))
    throw Error('R3D actor lost after zoom/pitch in Chromium: '+JSON.stringify(r3dCamera));
  if(r3dCamera.some(q=>!q.sky?.stats?.interior||q.sky.backgroundPixel?.join(',')!=='0,0,0,255'||
    q.sky.stats.starsDrawn||q.sky.stats.cloudsDrawn||q.sky.stats.mist))
    throw Error('Interior must have opaque black background for every pitch/zoom: '+JSON.stringify(r3dCamera));
  // R3E: assert ACTUAL sprite Canvas transform across 35°/55°/90° and zooms.
  // The old bug passed the actorScreen check because that metric was
  // theoretical, while the polygon mask prematurely popped ctx.save().
  if(r3dCamera.some(q=>!Number.isFinite(q.matrixA)||
    !Number.isFinite(q.matrixD)||Math.abs(q.matrixA-q.matrixD)>.0001||
    Math.abs(q.matrixB)>.0001||Math.abs(q.matrixC)>.0001))
    throw Error('R3E double projection polygonal actor, 35-90°: '+
      JSON.stringify(r3dCamera));
  console.log('R3D REAL Chromium portal rotation and actor following all pitch/zoom:',JSON.stringify({
    rotation:r3dRotation,screenChecks:r3dCamera
  }));
  console.log('V79 R3C REAL Chromium shape instant, wall textures, doors, placed ladder:',
    JSON.stringify({materials:v79R3CMaterials,stair:v79R3CSave}));
  const v79Back=await run(`(()=>{
    document.querySelector('#interior-area-return').click();
    return window.__sculptLabProbe();
  })()`);
  if(v79Back.activeAreaId!=='sculpt-exterior'||v79Back.objects!==1||
    v79Back.interiorCount!==2||v79Back.interiorAreaBarVisible)
    throw Error('V79 exterior view did not restore: '+JSON.stringify(v79Back));
  // Real exit then Tester: the exterior recovers the original sky options and
  // does not reuse the black interior cache even without decorative borders.
  const returnedSky=await run(`(async()=>{
    const toggle=document.querySelector('#navigation-toggle');
    const time=document.querySelector('#navigation-sky-time'),original=time.value;
    toggle.click();time.value='night';time.dispatchEvent(new Event('change',{bubbles:true}));
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const sky=window.__sculptSkyProbe();
    toggle.click();time.value=original;time.dispatchEvent(new Event('change',{bubbles:true}));
    return sky;
  })()`);
  if(returnedSky.stats?.interior||!returnedSky.stats?.night||returnedSky.backgroundPixel?.join(',')==='0,0,0,255')
    throw Error('Exterior sky did not restore after interior: '+JSON.stringify(returnedSky));
  console.log('GREEN interior black background in nine real camera configurations, exterior sky restored');

  // Author-facing fog controls and real native canvas: a saturated test colour
  // is deliberately used to distinguish the overlay from the normal sky.
  const fogBrowser=await run(`(async()=>{
    const el=id=>document.getElementById(id);
    const set=(id,value)=>{const input=el(id);if(input.type==='checkbox')input.checked=value;else input.value=value;
      input.dispatchEvent(new Event('change',{bubbles:true}));};
    const frame=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const canvas=el('sculpt-canvas'),ctx=canvas.getContext('2d');
    const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).join(',');
    const angle=el('navigation-camera-angle'),zoom=el('navigation-camera-zoom');
    const oldAngle=angle.value,oldZoom=zoom.value;
    const toggle=el('navigation-toggle');
    toggle.click();angle.value='90';angle.dispatchEvent(new Event('input',{bubbles:true}));
    zoom.value='100';zoom.dispatchEvent(new Event('input',{bubbles:true}));
    await frame();
    const beforeTop=pixel(0,0),beforeNear=pixel(0,canvas.height-1);
    set('world-fog-enabled',true);set('world-fog-color','#ff00ff');
    set('world-fog-intensityPct','100');set('world-fog-startTiles','2');set('world-fog-rangeTiles','1');
    await frame();
    const fogTop=pixel(0,0),fogNear=pixel(0,canvas.height-1);
    set('world-fog-enabled',false);await frame();
    const restored=pixel(0,0);
    toggle.click();
    angle.value=oldAngle;angle.dispatchEvent(new Event('input',{bubbles:true}));
    zoom.value=oldZoom;zoom.dispatchEvent(new Event('input',{bubbles:true}));
    return {beforeTop,beforeNear,fogTop,fogNear,restored,width:canvas.width,height:canvas.height};
  })()`);
  if(fogBrowser.beforeTop==='255,0,255,255'||fogBrowser.fogTop!=='255,0,255,255'||
     fogBrowser.beforeNear!==fogBrowser.fogNear||fogBrowser.restored!==fogBrowser.beforeTop)
    throw Error('Native atmospheric fog must affect far pixels, never near pixels, and restore on disable: '+JSON.stringify(fogBrowser));
  console.log('GREEN atmospheric fog actual browser pixels and independent toggle:',JSON.stringify(fogBrowser));

  const v79Saved=await run(`(()=>{
    document.querySelector('#scene-export').click();
    const data=JSON.parse(document.querySelector('#json').value);
    document.querySelector('#import').click();
    return {interiors:data.interiors?.length,objects:data.objects?.length,
      probe:window.__sculptLabProbe(),
      exportRoomLevels:data.interiors?.[0]?.terrain?.levels?.length};
  })()`);
  if(v79Saved.interiors!==2||v79Saved.objects!==1||
    v79Saved.exportRoomLevels!==24*18||v79Saved.probe.interiorCount!==2)
    throw Error('V79 browser complete scene roundtrip failed: '+JSON.stringify(v79Saved));
  console.log('V79 REAL Chromium house selection -> independent sculptable interior -> camera 35/90 -> exterior -> JSON roundtrip:',JSON.stringify({
    picked:v79Picked.selectedId,angle:v79Angles,room:v79Opened.probe.activeAreaId,
    interiorCount:v79Saved.interiors}));
  // Shared JavaScript must continue to boot the FROZEN V80 HTML, which
  // intentionally does not contain the new terrain-family palette controls.
  const legacyNavigate=await send('Page.navigate',{
    url:new URL('/sculpt-lab-v80.html',url).toString()
  });
  if(legacyNavigate.error)throw Error('V80 navigation failed: '+JSON.stringify(legacyNavigate.error));
  await sleep(400);
  let legacyBoot=null;
  for(let i=0;i<100;i++){
    try{
      legacyBoot=await run("typeof window.__sculptLabProbe==='function' && document.querySelector('#sculpt-canvas')?.width>0 ? window.__sculptLabProbe():null");
    }catch{/* navigation can briefly replace the JavaScript execution context */}
    if(legacyBoot)break;
    await sleep(140);
  }
  if(!legacyBoot||legacyBoot.width!==36||legacyBoot.height!==24)
    throw Error('Frozen V80 page no longer boots shared sculpt engine: '+JSON.stringify(legacyBoot));
  const legacyPaint=await run(`(()=>{
    if(document.querySelector('#surface-base-family')||
       document.querySelector('#surface-family'))
      throw Error('Frozen V80 markup unexpectedly rewritten');
    document.querySelector('#mode-surface').click();
    return window.__sculptSurfaceProbe();
  })()`);
  if(!legacyPaint.active||legacyPaint.baseTerrainFamilyId!=='forest')
    throw Error('Frozen V80 legacy palette incompatible with canonical painter: '+
      JSON.stringify(legacyPaint));
  console.log('V80 immutable HTML real Chromium compatibility:',JSON.stringify({
    faces:legacyBoot.faceCount,palette:legacyPaint.active,
    semanticBaseFamily:legacyPaint.baseTerrainFamilyId
  }));

  // REAL 2.5D keyboard movement -> canonical WorldSurface -> existing
  // Encounter Controller -> CaptureEncounterSnapshot -> packaged Combat iframe.
  // Real encounter/combat tests, unlike the movement/jank fixture above,
  // explicitly request the official preset defaults before entering Tester.
  acceptEncounterPresetInitialization=true;
  const encounterUrl=new URL('/sculpt-lab.html?encounterTest=1',url).href;
  const encounterNavigation=await send('Page.navigate',{url:encounterUrl});
  if(encounterNavigation.error)throw Error('Encounter scene navigation failed');
  await sleep(300);
  let encounterBoot=null;
  for(let i=0;i<110;i++){
    try{
      // A departing V80 document may still expose these probes before
      // Chromium commits Page.navigate. Confirm the *new* URL and native
      // Encounter editor, not just shared JS symbols from the old page.
      encounterBoot=await run("location.pathname.endsWith('/sculpt-lab.html') && new URLSearchParams(location.search).has('encounterTest') && !!document.querySelector('#sculpt-encounter-editor') && typeof window.__sculptEncounterProbe==='function' && window.__sculptEncounterProbe().supported && typeof window.__sculptNavProbe==='function'");
    }catch{/* transient navigation context */}
    if(encounterBoot)break;
    await sleep(110);
  }
  if(!encounterBoot)throw Error('Encounter scene did not boot');
  // Old Builder editing semantics in the real 2.5D palette: one WorldArea
  // enable flag, one normalized EncounterConfig v1 and Capture element picks.
  const editedEncounter=await run(`(()=>{
    document.querySelector('#new-map-toggle').click();
    const confirm=document.querySelector('#new-map-confirm');
    confirm.checked=true;confirm.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('#new-map-create').click();
    document.querySelector('#mode-encounters').click();
    const chance=document.querySelector('#sculpt-encounter-chance');
    const family=document.querySelector('#sculpt-encounter-family');
    family.value='forest';family.dispatchEvent(new Event('change',{bubbles:true}));
    chance.value='100';chance.dispatchEvent(new Event('input',{bubbles:true}));
    const elements=[...document.querySelectorAll('#sculpt-encounter-elements input')];
    for(const input of elements){
      const desired=input.dataset.elementId==='fire';
      if(input.checked!==desired){
        input.checked=desired;input.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    const enabled=document.querySelector('#sculpt-encounter-area-enabled');
    enabled.checked=false;enabled.dispatchEvent(new Event('change',{bubbles:true}));
    const before=window.__sculptEncounterEditorProbe();
    document.querySelector('#scene-export').click();
    const exported=JSON.parse(document.querySelector('#json').value);
    document.querySelector('#import').click();
    const restored=window.__sculptEncounterEditorProbe();
    const button=document.querySelector('#mode-encounters').getBoundingClientRect();
    const panel=document.querySelector('#sculpt-encounter-editor').getBoundingClientRect();
    const exportConfig=exported.encounterConfig?.families.find(x=>x.terrainFamilyId==='forest');
    enabled.checked=true;enabled.dispatchEvent(new Event('change',{bubbles:true}));
    const active=window.__sculptEncounterEditorProbe();
    return {before,restored,active,
      familyChance:exportConfig?.encounterChancePercent??null,
      selected:exportConfig?.elementChances.map(x=>x.elementId)??null,
      savedAreaAllowed:exported.exteriorEncounters?.randomEnabled,
      buttonVisible:button.right<=innerWidth&&button.left>=0,
      panelVisible:panel.right<=innerWidth&&panel.left>=0&&panel.height>0,
      panel:panel.toJSON(),viewportWidth:innerWidth};
  })()`);
  const authored=editedEncounter;
  if(!authored.before.available||!authored.before.open||
     authored.before.chance!==100||authored.before.allowedInArea!==false||
     authored.restored.chance!==100||authored.restored.allowedInArea!==false||
     authored.active.allowedInArea!==true||
     authored.familyChance!==100||authored.savedAreaAllowed!==false||
     JSON.stringify(authored.selected)!==JSON.stringify(['fire'])||
     JSON.stringify(authored.active.enabledElementIds)!==JSON.stringify(['fire'])||
     !authored.buttonVisible||!authored.panelVisible)
    throw Error('Builder Encounter editor did not persist one canonical authored config: '+
      JSON.stringify(authored));
  console.log('2.5D Encounter Builder authoring browser roundtrip:',JSON.stringify(authored));

  const startEncounter=await run(`(()=>{
    document.querySelector('#navigation-toggle').click();
    return {encounter:window.__sculptEncounterProbe(),nav:window.__sculptNavProbe()};
  })()`);
  if(!startEncounter.nav.enabled||startEncounter.encounter.pending)
    throw Error('Encounter navigation tester not initialized: '+JSON.stringify(startEncounter));
  const moveKey=async(type)=>await send('Input.dispatchKeyEvent',{
    type,key:'d',code:'KeyD',windowsVirtualKeyCode:68,nativeVirtualKeyCode:68
  });
  await moveKey('keyDown');
  let encountered=null;
  for(let i=0;i<40;i++){
    await sleep(120);
    encountered=await run('window.__sculptEncounterProbe()');
    if(encountered.pending)break;
  }
  await moveKey('keyUp');
  if(!encountered.pending||!encountered.creatureId||
     encountered.terrainFamilyId!=='forest'||encountered.elementId!=='fire'||
     !encountered.overlayVisible)
    throw Error('Real 2.5D movement did not launch Capture encounter: '+JSON.stringify(encountered));
  const pausedX=await run('window.__sculptNavProbe().player.x');
  await sleep(320);
  const stillX=await run('window.__sculptNavProbe().player.x');
  if(Math.abs(pausedX-stillX)>0.01)
    throw Error('Actor continues moving during encounter dialog: '+JSON.stringify({pausedX,stillX}));
  const continued=await run(`(()=>{
    document.querySelector('#sculpt-encounter-continue').click();
    return window.__sculptEncounterProbe();
  })()`);
  if(continued.pending||continued.overlayVisible)
    throw Error('Encounter controller did not release on continue: '+JSON.stringify(continued));
  await run("document.querySelector('#navigation-reset').click()");
  await moveKey('keyDown');
  let second=null;
  for(let i=0;i<40;i++){
    await sleep(120);
    second=await run('window.__sculptEncounterProbe()');
    if(second.pending)break;
  }
  await moveKey('keyUp');
  if(!second.pending||second.encounterId===encountered.encounterId)
    throw Error('2.5D encounter did not re-arm after continue/reset: '+JSON.stringify(second));
  // Regression: Android fullscreen may emit resize while Combat opens/closes.
  // Navigation's 240% remains the sole zoom authority, never editor fit().
  const cameraBeforeCombat=await run(`(()=>{
    const slider=document.querySelector('#navigation-camera-zoom');
    slider.value='240';slider.dispatchEvent(new Event('input',{bubbles:true}));
    window.dispatchEvent(new Event('resize'));
    return {configured:Number(slider.value),live:window.__sculptNavProbe().zoom,
      angle:window.__sculptNavProbe().cameraAngle};
  })()`);
  if(cameraBeforeCombat.configured!==240||Math.abs(cameraBeforeCombat.live-2.4)>1e-8)
    throw Error('Navigation zoom lost during responsive resize: '+JSON.stringify(cameraBeforeCombat));
  const combatLaunch=await run(`(()=>{
    document.querySelector('#sculpt-encounter-combat').click();
    const iframe=document.querySelector('.combat-overlay__frame');
    return {state:window.__sculptEncounterProbe(),iframeSrc:iframe?.src??null,
      packaged:!!iframe,storage:!!sessionStorage.getItem('gensrpg.capture.combat-handoff.v1')};
  })()`);
  if(!combatLaunch.packaged||!combatLaunch.storage||!combatLaunch.state.combatActive||
     !combatLaunch.state.pending||
     !combatLaunch.iframeSrc.includes('/combat-preview/examples/dom-demo/exploration-encounter.html'))
    throw Error('2.5D bridge did not open real same-origin Combat host: '+JSON.stringify(combatLaunch));
  let combatReady=null;
  for(let i=0;i<70;i++){
    await sleep(130);
    combatReady=await run(`(()=>{
      const doc=document.querySelector('.combat-overlay__frame')?.contentDocument;
      return doc?.documentElement ? {status:doc.querySelector('[data-bridge-status]')?.textContent??'',
        skills:doc.querySelectorAll('[data-combat-skill]').length,
        enemyHud:!!doc.querySelector('[data-combat-hp-value="opponent-1"]'),
        bootError:doc.documentElement.dataset.encounterBootstrapError??null}:null;
    })()`);
    if(combatReady?.status.includes('Combat réel') && combatReady.skills>0 &&
       combatReady.enemyHud)break;
  }
  if(!combatReady?.status.includes('Combat réel')||!combatReady.enemyHud||
     combatReady.skills<1||combatReady.bootError)
    throw Error('2.5D iframe has no real playable Capture combat: '+JSON.stringify(combatReady));
  const zoomDuringCombat=await run(`(()=>({zoom:window.__sculptNavProbe().zoom,
    setting:Number(document.querySelector('#navigation-camera-zoom').value),
    visible:Number(document.querySelector('#zoom').value)}))()`);
  if(Math.abs(zoomDuringCombat.zoom-2.4)>1e-8||zoomDuringCombat.setting!==240||zoomDuringCombat.visible!==240)
    throw Error('Combat fullscreen resized Navigation zoom unexpectedly: '+JSON.stringify(zoomDuringCombat));
  console.log('2.5D real movement -> single Encounter Controller -> Combat iframe Chromium:',
    JSON.stringify({first:encountered.creatureId,second:second.creatureId,
      stoppedAt:pausedX,previewReleased:true,combatPackaged:true,
      realCombatSkills:combatReady.skills}));

  // World Builder v1: a separate Dungeon-like UI backed by the SAME
  // WorldDocument v3, WorldArea and Portal Model, not a map/graph duplicate.
  const assemblerEntry=await run("!!document.querySelector('a[href=\"./world-assembler.html\"]')");
  if(!assemblerEntry)throw Error('Exploration lacks the separate World Builder entry');
  await send('Emulation.setDeviceMetricsOverride',{
    width:960,height:540,deviceScaleFactor:1,mobile:true,
    screenWidth:960,screenHeight:540
  });
  const assemblerUrl=new URL('/world-assembler.html',url).href;
  const assemblyNavigation=await send('Page.navigate',{url:assemblerUrl});
  if(assemblyNavigation.error)throw Error('World Builder page navigation failed');
  let assemblerBoot=null;
  for(let i=0;i<100;i++){
    try{assemblerBoot=await run("typeof window.__worldAssemblerProbe==='function' ? window.__worldAssemblerProbe():null");}
    catch{/* previous frame execution context can be replaced while navigating */}
    if(assemblerBoot)break;
    await sleep(120);
  }
  if(assemblerBoot?.source!=='WorldDocument'||assemblerBoot.areaIds.length!==1)
    throw Error('World Builder booted without canonical blank WorldDocument: '+
      JSON.stringify(assemblerBoot));
  const newWorldGraph=await run(`(()=>{
    const add=(name,kind)=>{
      document.querySelector('#area-name').value=name;
      document.querySelector('#area-kind').value=kind;
      document.querySelector('#area-add-form').requestSubmit();
    };
    add('Forêt du nord','exterior');
    add('Château secret','interior');
    const before=window.__worldAssemblerProbe();
    const source=before.initialAreaId;
    const instance=before.areaIds[2];
    document.querySelector('#link-from').value=source;
    document.querySelector('#link-to').value=instance;
    document.querySelector('#link-back').checked=true;
    document.querySelector('#connect-form').requestSubmit();
    const linked=window.__worldAssemblerProbe();
    document.querySelector('#start-area').click();
    const started=window.__worldAssemblerProbe();
    // Old permanent right inspector was intentionally removed.
    // Open the same actual native Area dialog and verify Pixel landscape geometry.
    document.querySelector('#open-selected-area').click();
    const dialog=document.querySelector('#area-details-dialog');
    const panel=dialog.getBoundingClientRect();
    const header=document.querySelector('.app-header').getBoundingClientRect();
    // Region-only World Builder intentionally has NO selected graph node when
    // its inspector is showing an interior/dungeon. Inspect the originating
    // exterior graph node, not an optional selected CSS marker.
    const nodes=[...document.querySelectorAll('.world-node')];
    const node=nodes.find(el=>el.dataset.areaId===source);
    const nodeRect=node?.getBoundingClientRect();
    return {before,linked,started,
      regionsOnly:nodes.length===2&&nodes.every(el=>el.dataset.kind==='exterior'),
      singleAreaEditor:dialog.open&&document.querySelectorAll('.inspector').length===1&&
        document.querySelectorAll('aside.inspector').length===0,
      panelInLandscape:dialog.open&&panel.left>=0&&panel.right<=innerWidth&&
        panel.top>=0&&panel.bottom<=innerHeight&&panel.width>120,
      headerInLandscape:header.top>=0&&header.bottom<100,
      selectedGraphNodeVisible:!!nodeRect&&nodeRect.width>150&&nodeRect.height>70,
      portalRows:document.querySelectorAll('.portal-row').length};
  })()`);
  if(newWorldGraph.before.areaIds.length!==3||
     newWorldGraph.linked.portalCount!==2||
     // An interior Portal is real data but never an edge on the regions-only board.
     newWorldGraph.linked.graphEdgeCount!==0||
     newWorldGraph.started.initialAreaId!==newWorldGraph.started.selectedAreaId||
     newWorldGraph.portalRows<2||!newWorldGraph.singleAreaEditor||
     !newWorldGraph.panelInLandscape||
     !newWorldGraph.headerInLandscape||!newWorldGraph.selectedGraphNodeVisible||
     !newWorldGraph.regionsOnly)
    throw Error('World Builder visual assembly or canonical links failed: '+
      JSON.stringify(newWorldGraph));
  // The canonical Map tab opens only the official 2.5D editor.
  await run("document.querySelector('#edit-area').click();true");
  let detailed=null;
  for(let i=0;i<100;i++){
    await sleep(110);
    try{detailed=await run(`(()=>{
      const probe=window.__sculptWorldProbe?.();
      return probe?.editable ? {probe,path:location.pathname,
        old2dVisible:!!document.querySelector('.world-entry-links a[href="./builder.html"]')} : null;
    })()`);}catch{}
    if(detailed)break;
  }
  if(!detailed?.path.endsWith('/sculpt-lab.html')||
     detailed.probe.areaId!==newWorldGraph.started.selectedAreaId||
     detailed.old2dVisible)
    throw Error('Official 2.5D Builder did not load the target WorldArea: '+JSON.stringify(detailed));
  await run("document.querySelector('#world-workspace-world').click();true");
  let returned=null;
  for(let i=0;i<100;i++){
    await sleep(120);
    try{returned=await run("typeof window.__worldAssemblerProbe==='function' ? window.__worldAssemblerProbe():null");}
    catch{}
    if(returned)break;
  }
  if(returned?.selectedWidth!==newWorldGraph.started.selectedWidth||
     returned.areaIds.length!==3||returned.portalCount!==2||!returned.saved)
    throw Error('2.5D Builder failed to preserve canonical WorldDocument on return: '+
      JSON.stringify(returned));
  await send('Page.reload',{ignoreCache:true});
  let recovered=null;
  for(let i=0;i<90;i++){
    await sleep(120);
    try{recovered=await run("typeof window.__worldAssemblerProbe==='function' ? window.__worldAssemblerProbe():null");}
    catch{}
    if(recovered)break;
  }
  if(recovered?.selectedWidth!==newWorldGraph.started.selectedWidth||recovered.portalCount!==2)
    throw Error('World Builder lost canonical local save after reload: '+JSON.stringify(recovered));
  console.log('World Builder graph -> 2.5D map -> graph + reload Chromium:',
    JSON.stringify({initial:assemblerBoot.areaIds.length,final:recovered.areaIds.length,
      portals:recovered.portalCount,editedArea:recovered.selectedAreaId,
      width:recovered.selectedWidth,mobileLandscape:true}));

  // 2.5D World Builder contract: an actual dungeon placed IN a host Area,
  // its entry placed on SculptTerrain, then real Portal -> WorldArea ->
  // Spawn traversal while Tester is running. Restore unchanged whole world.
  const authoredDungeon=await run(`(async()=>{
    document.querySelector('.world-node[data-area-id="area-principale"]').click();
    document.querySelector('#area-name').value='Grotte du nord';
    document.querySelector('#area-kind').value='dungeon';
    document.querySelector('#area-kind').dispatchEvent(new Event('change'));
    document.querySelector('#area-add-form').requestSubmit();
    const result=window.__worldAssemblerProbe();
    const dungeonId=result.areaIds.at(-1);
    for(let i=0;i<150&&!window.__worldAssemblerProbe?.().saved;i++)await new Promise(resolve=>setTimeout(resolve,100));
    if(!window.__worldAssemblerProbe?.().saved)throw Error('WorldDocument commit not acknowledged');
    const saved=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
    const dungeon=saved.areas.find(a=>a.id===dungeonId);
    return {...result,dungeonId,siteKind:dungeon?.siteKind,
      host: saved.portals.find(p=>p.targetAreaId===dungeonId)?.sourceAreaId,
      terrainWidth:dungeon.width/28,terrainHeight:dungeon.height/21};
  })()`);
  if(authoredDungeon.areaIds.length!==4||authoredDungeon.portalCount!==4||
     authoredDungeon.siteKind!=='dungeon'||authoredDungeon.host!=='area-principale'||
     authoredDungeon.terrainWidth!==18||authoredDungeon.terrainHeight!==14)
    throw Error('Dungeon not physically contained by host WorldArea Portal: '+
      JSON.stringify(authoredDungeon));
  await run(`(()=>{
    document.querySelector('.world-node[data-area-id="area-principale"]').click();
    document.querySelector('#edit-sculpt-area').click();
    return true;
  })()`);
  let worldSculpt=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{worldSculpt=await run("typeof window.__sculptWorldProbe==='function' ? window.__sculptWorldProbe():null");}
    catch{}
    if(worldSculpt)break;
  }
  if(worldSculpt?.areaId!=='area-principale'||worldSculpt.areaCount!==4||
     worldSculpt.portalCount!==4||worldSculpt.terrainWidth!==36)
    throw Error('Sculpt editor did not load canonical host Area: '+JSON.stringify(worldSculpt));

  // Author parity: actual World Builder -> WorldArea, not a standalone fixture.
  // Keep the existing world graph and restore the test stroke via native Undo.
  const scopedSetup=await run(`(async()=>{
    const el=id=>document.getElementById(id);
    const p=window.__sculptLabProbe();
    const precision=el('precision-mode'),previousPrecision=precision.checked;precision.checked=false;
    precision.dispatchEvent(new Event('change',{bubbles:true}));
    document.querySelector('[data-mode=plateau]').click();
    el('organic-relief-enabled').checked=true;
    el('organic-relief-enabled').dispatchEvent(new Event('change',{bubbles:true}));
    el('organic-relief-preset').value='natural';
    el('organic-relief-preset').dispatchEvent(new Event('change',{bubbles:true}));
    el('edge').value='0';el('edge').dispatchEvent(new Event('input',{bubbles:true}));
    el('target').value='6';el('target').dispatchEvent(new Event('input',{bubbles:true}));
    const previousScrollY=scrollY;
    const canvas=el('sculpt-canvas');
    canvas.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    // Wait for the actual editor layout and paint after toggling precision
    // and changing the tool; a freshly mounted WorldArea can still be resizing.
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const rect=canvas.getBoundingClientRect();
    const world=window.__sculptWorldProbe();
    // Choose an actual central logical cell via the real inverse camera.
    let point=null,best=Infinity,canvasHits=0;
    const left=Math.max(0,rect.left),top=Math.max(0,rect.top);
    const right=Math.min(innerWidth,rect.right),bottom=Math.min(innerHeight,rect.bottom);
    for(let y=top+5;y<bottom-5;y+=10)
      for(let x=left+5;x<right-5;x+=10){
        if(document.elementFromPoint(x,y)!==canvas)continue;
        canvasHits++;
        const cell=window.__sculptLabProbe({x,y}).probedCell;
        if(!cell)continue;
        const score=Math.abs(cell.x-world.terrainWidth/2)+Math.abs(cell.y-world.terrainHeight/2);
        if(score<best){best=score;point={x:Math.round(x),y:Math.round(y)};}
      }
    return {point,before:p.highestLevel,best,previousPrecision,previousScrollY,kind:world.areaKind,
      canvasHits,viewport:[innerWidth,innerHeight],rect:{left,top,right,bottom},
      centerHit:document.elementFromPoint((left+right)/2,(top+bottom)/2)?.id??null,
      camera:window.__sculptLabProbe().cameraPan};
  })()`);
  if(scopedSetup.kind!=='exterior'||!scopedSetup.point||scopedSetup.best>4)throw Error('Organic WorldArea center unavailable '+JSON.stringify(scopedSetup));
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',...scopedSetup.point});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',...scopedSetup.point,button:'left',clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',...scopedSetup.point,button:'left',clickCount:1});
  await run('window.scrollTo(0,'+scopedSetup.previousScrollY+')');
  await sleep(180);
  const scopedRelief=await run(`(()=>{
    const p=window.__sculptLabProbe();return {world:window.__sculptWorldProbe().editable,
      mode:p.organicReliefMode,active:p.organicReliefActive,
      reason:p.organicReliefFallbackReason,status:document.querySelector('#organic-relief-status').textContent,
      highest:p.highestLevel,lowest:p.lowestLevel,spheres:p.sphereCount,ramps:p.terrainRampCount,
      road:p.roadVisible,camera:p.cameraView};
  })()`);
  if(!scopedRelief.world||scopedRelief.highest!==6||scopedRelief.mode!=='full'||!scopedRelief.active)
    throw Error('Organic WorldArea author parity: '+JSON.stringify(scopedRelief));
  console.log('Organic WorldArea author parity GREEN:',JSON.stringify(scopedRelief));
  await run("document.querySelector('#undo').click();document.querySelector('#organic-relief-enabled').checked=false;document.querySelector('#organic-relief-enabled').dispatchEvent(new Event('change',{bubbles:true}));");
  await run(`(()=>{const el=document.querySelector("#precision-mode");el.checked=${scopedSetup.previousPrecision};el.dispatchEvent(new Event("change",{bubbles:true}));})()`);
  await sleep(100);

  // Real mobile viewport, not merely a CSS/text assertion: the collapsed
  // Portal palette must leave the playfield visible and fullscreen reachable.
  await send('Emulation.setDeviceMetricsOverride',{
    width:960,height:540,deviceScaleFactor:1,mobile:true,
    screenWidth:960,screenHeight:540
  });
  const uxInitial=await run(`(()=>{
    const panel=document.querySelector('#world-area-portal-panel');
    const full=document.querySelector('#fullscreen-toggle');
    const r=full.getBoundingClientRect(),p=panel.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {worldMode:document.body.classList.contains('world-area-editing'),
      open:panel.open,panelHeight:p.height,panelWidth:p.width,
      fullscreenRect:{x:r.left+r.width/2,y:r.top+r.height/2},
      fullscreenHit:hit===full||full.contains(hit),
      fullscreenVisible:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
      viewport:[innerWidth,innerHeight]};
  })()`);
  if(!uxInitial.worldMode||uxInitial.open||uxInitial.panelHeight>47||
     !uxInitial.fullscreenVisible||!uxInitial.fullscreenHit)
    throw Error('WorldArea Portal inspector blocks fullscreen or starts huge: '+
      JSON.stringify(uxInitial));
  const fullPoint=uxInitial.fullscreenRect;
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:fullPoint.x,y:fullPoint.y,id:31,radiusX:6,radiusY:6,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(180);
  const uxFullscreen=await run(`(()=>{
    const canvas=document.querySelector('#sculpt-canvas').getBoundingClientRect();
    const panel=document.querySelector('#world-area-portal-panel');
    return {immersive:document.body.classList.contains('sculpt-immersive'),
      fullscreenPressed:document.querySelector('#fullscreen-toggle').getAttribute('aria-pressed'),
      canvasWidth:canvas.width,canvasHeight:canvas.height,
      viewportWidth:innerWidth,viewportHeight:innerHeight,
      paletteHeight:panel.getBoundingClientRect().height};
  })()`);
  if(!uxFullscreen.immersive||uxFullscreen.fullscreenPressed!=='true'||
     uxFullscreen.canvasHeight<uxFullscreen.viewportHeight*.90||
     uxFullscreen.canvasWidth<uxFullscreen.viewportWidth*.90||
     uxFullscreen.paletteHeight>47)
    throw Error('WorldArea fullscreen cannot reveal whole 2.5D map: '+
      JSON.stringify(uxFullscreen));
  // The one Portal/Spawn inspector is MOVED into the independent Passages tab.
  // Verify its REAL touch access on a 960x540 landscape viewport, without clones.
  const passagesModePoint=await run(`(()=>{
    const button=document.querySelector('#mode-waypoints'),r=button.getBoundingClientRect();
    const x=r.left+r.width/2,y=r.top+r.height/2;
    const hit=document.elementFromPoint(x,y);
    return {x,y,hittable:hit===button||button.contains(hit)};
  })()`);
  if(!passagesModePoint.hittable)
    throw Error('Passages tab must be touchable in fullscreen: '+JSON.stringify(passagesModePoint));
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:passagesModePoint.x,y:passagesModePoint.y,id:32,radiusX:5,radiusY:5,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(120);
  const uxOpened=await run(`(()=>{
    const panel=document.querySelector('#object-waypoints-panel');
    const dedicated=document.querySelector('#waypoints-palette');
    const objects=document.querySelector('#object-palette');
    const select=document.querySelector('#object-waypoint-select');
    const rect=panel.getBoundingClientRect(),full=document.querySelector('#fullscreen-toggle');
    const f=full.getBoundingClientRect(),hit=document.elementFromPoint(f.left+f.width/2,f.top+f.height/2);
    const presets=document.querySelector('#sculpt-map-preset-panel');
    const inspector=document.querySelector('#world-area-portal-panel');
    return {open:panel.open,hidden:panel.hidden,
      width:rect.width,height:rect.height,
      count:select.options.length,
      moved:dedicated.contains(panel)&&!objects.contains(panel),
      oneInspector:document.querySelectorAll('#object-waypoints-panel').length===1,
      dedicatedVisible:getComputedStyle(dedicated).display!=='none',
      objectsHidden:getComputedStyle(objects).display==='none',
      inspectorHidden:getComputedStyle(inspector).display==='none',
      presetsKept:presets.parentElement.id==='object-controls',
      fullscreenStillHit:hit===full||full.contains(hit)};
  })()`);
  if(!uxOpened.open||uxOpened.hidden||uxOpened.width<=100||
     uxOpened.count===0||!uxOpened.moved||!uxOpened.oneInspector||
     !uxOpened.dedicatedVisible||!uxOpened.objectsHidden||!uxOpened.inspectorHidden||
     !uxOpened.presetsKept||!uxOpened.fullscreenStillHit)
    throw Error('Passages editor is not uniquely accessible or obscures fullscreen: '+
      JSON.stringify(uxOpened));
  const placePoint=await run(`(()=>{
    const gate=window.__sculptWorldProbe().outgoing.find(p=>p.trigger.kind==='point');
    if(!gate)return {error:'no free exit'};
    const list=document.querySelector('#object-waypoint-select');
    list.value='portal:'+gate.id;
    list.dispatchEvent(new Event('change'));
    const button=document.querySelector('#object-waypoint-place');
    button.scrollIntoView({block:'nearest'});
    const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const hit=document.elementFromPoint(x,y);
    return {x,y,hittable:hit===button||button.contains(hit),gateId:gate.id,
      forbiddenNumbers:document.querySelector('#object-waypoints-panel').querySelectorAll('input[type=number]').length};
  })()`);
  if(placePoint.error||!placePoint.hittable||placePoint.forbiddenNumbers)
    throw Error('Waypoint placement control inaccessible or still exposes X/Y: '+
      JSON.stringify(placePoint));
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:placePoint.x,y:placePoint.y,id:34,radiusX:5,radiusY:5,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const uxPlacement=await run("window.__sculptWorldProbe()");
  if(uxPlacement.placementMode!=='portal')
    throw Error('Passages waypoint touch did not enable canonical Portal placement: '+
      JSON.stringify(uxPlacement));
  // Same button cancels without creating any duplicate Portal/Spawn.
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:placePoint.x,y:placePoint.y,id:35,radiusX:5,radiusY:5,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const uxCanceled=await run("window.__sculptWorldProbe()");
  if(uxCanceled.placementMode!==null||
     uxCanceled.portalCount!==uxPlacement.portalCount)
    throw Error('Touch cancel must leave all existing world links unchanged');
  const closingPoint=await run(`(()=>{
    const full=document.querySelector('#fullscreen-toggle'),r=full.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  })()`);
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:closingPoint.x,y:closingPoint.y,id:33,radiusX:6,radiusY:6,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(150);
  if((await run("document.body.classList.contains('sculpt-immersive')"))!==false)
    throw Error('Original fullscreen action cannot return to normal WorldArea editing');
  console.log('WorldArea waypoint Objets/touch/fullscreen mobile Chromium:',
    JSON.stringify({open:uxOpened.open,available:uxOpened.count,
      fullCanvas:uxFullscreen.canvasHeight,
      touchFullscreen:true,cancelSafe:true,presetsKept:uxOpened.presetsKept}));

  // Exercise the visible Objets editor, not the retired X/Y authoring path.
  // Real canvas pointer coordinates derive from the same existing camera projection.
  const placePortalAtSpawnViaObjects=async(targetAreaId)=>{
    const prep=await run(`(()=>{
      const desired=${JSON.stringify(targetAreaId)};
      const probe=window.__sculptWorldProbe(),
        gate=probe.outgoing.find(p=>p.targetAreaId===desired);
      if(!gate||gate.trigger.kind!=='point')return {error:'free exit unavailable',desired,probe};
      // Transitioning into a dungeon keeps the actor in Tester. The editor
      // intentionally refuses touch editing while Tester is active. Return
      // through the public Éditer button before authoring the return Portal.
      if(window.__sculptNavProbe()?.enabled)
        document.querySelector('#navigation-toggle')?.click();
      if(window.__sculptNavProbe()?.enabled)
        return {error:'Cannot switch from Tester to Éditer',areaId:probe.areaId};
      const tab=document.querySelector('#mode-objects');
      if(!window.__sculptLabProbe().objectEditing)tab?.click();
      const select=document.querySelector('#object-waypoint-select'),
        button=document.querySelector('#object-waypoint-place'),
        spawn=probe.spawns[0],canvas=document.querySelector('#sculpt-canvas');
      if(!select||!button||!spawn||!canvas)return {error:'Objs controls not ready',
        controls:[!!select,!!button,!!spawn,!!canvas],url:location.href};
      select.value='portal:'+gate.id;
      select.dispatchEvent(new Event('change'));
      if(document.querySelector('#world-area-portal-select')?.value!==gate.id)
        return {error:'Objets did not select the correct canonical portal',gateId:gate.id};
      button.click();
      if(window.__sculptWorldProbe().placementMode!=='portal')
        return {error:'Objets placement mode not armed',gateId:gate.id};
      // Native mobile layout can place the canvas below the visible viewport
      // after the Objets palette opens. Scroll it into view before calculating
      // a REAL CDP touch; a point on a clipped canvas is not a valid tap.
      canvas.scrollIntoView({block:'center',inline:'nearest'});
      const cam=window.__sculptLabProbe(),rect=canvas.getBoundingClientRect();
      const pitch=cam.liveCameraPitch,
        shear=probe.areaKind==='interior'?0:cam.cameraView==='classic'?0:-.1;
      const x=spawn.x+12,y=spawn.y; // Existing real authoring tap, inside hitbox
      const screenX=rect.left+cam.cameraPan.x+x*cam.zoom;
      const col=Math.floor(x/28),row=Math.floor(y/21);
      let touch=null;
      for(let level=16;level>=0;level--){
        const screenY=rect.top+cam.cameraPan.y+
          (pitch*(y-level*18)+shear*x)*cam.zoom;
        const cell=window.__sculptLabProbe({x:screenX,y:screenY}).probedCell;
        const visible=screenX>=0&&screenY>=0&&
          screenX<innerWidth&&screenY<innerHeight;
        const hit=visible?document.elementFromPoint(screenX,screenY):null;
        if(cell?.x===col&&cell?.y===row&&screenX>=rect.left&&
          screenX<=rect.right&&screenY>=rect.top&&screenY<=rect.bottom&&
          visible&&(hit===canvas||canvas.contains(hit))){
          touch={x:screenX,y:screenY};break;
        }
      }
      return {gate,spawn,touch,areaId:probe.areaId,camera:cam.cameraView,
        pitch,zoom:cam.zoom,viewport:{width:innerWidth,height:innerHeight},
        canvas:{width:rect.width,height:rect.height,top:rect.top,bottom:rect.bottom}};
    })()`);
    if(prep.error||!prep.touch)
      throw Error('Objets waypoint must be tappable on an exposed terrain cell: '+JSON.stringify(prep));
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
      {x:prep.touch.x,y:prep.touch.y,id:58,radiusX:5,radiusY:5,force:1}
    ]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const placed=await run(`(()=>{
      const p=window.__sculptWorldProbe();
      return {probe:p,portal:p.outgoing.find(x=>x.id===${JSON.stringify(prep.gate.id)})};
    })()`);
    const distance=placed.portal?.trigger.kind==='point'?
      Math.hypot(placed.portal.trigger.x-prep.spawn.x,
        placed.portal.trigger.y-prep.spawn.y):Infinity;
    if(distance>Math.max(20,placed.portal?.trigger.radius??0)||
       placed.probe.placementMode!==null)
      throw Error('Actual Objets touch did not move the portal beside Spawn: '+
        JSON.stringify({prep,placed,distance}));
    return {gate:prep.gate,spawn:prep.spawn,portal:placed.portal};
  };
  // The native authoring tap places the exit beside the existing Spawn.
  // Walk AWAY from that exact Portal, then re-enter with actual key events:
  // no synthetic UI click and no mutation of the movement state.
  const walkThroughPortal=async (targetAreaId,description,portalId)=>{
    const state=()=>run("(()=>({world:window.__sculptWorldProbe?.(),nav:window.__sculptNavProbe?.()}))()");
    const point=await state();
    const gate=point.world?.outgoing?.find(p=>p.id===portalId)?.trigger;
    if(!gate||gate.kind!=='point')throw Error('Missing real Portal: '+portalId);
    const distance=nav=>Math.hypot(nav.player.x-gate.x,nav.player.y-gate.y);
    const keyEvent=async (key,type)=>send('Input.dispatchKeyEvent',{
      type,key,code:key==='a'?'KeyA':'KeyD',
      windowsVirtualKeyCode:key==='a'?65:68,
      nativeVirtualKeyCode:key==='a'?65:68
    });
    let leave=point;
    if(distance(point.nav)<gate.radius+9){
      await keyEvent('a','keyDown');
      try{
        for(let i=0;i<75;i++){
          await sleep(85);
          leave=await state();
          if(distance(leave.nav)>gate.radius+9)break;
        }
      }finally{await keyEvent('a','keyUp');}
    }
    if(distance(leave.nav)<=gate.radius+9)
      throw Error(description+' could not leave the real Portal trigger: '+JSON.stringify(leave));
    await keyEvent('d','keyDown');
    let reached=null,last=null;
    try{
      for(let i=0;i<125;i++){
        await sleep(90);
        last=await state();
        if(last?.world?.areaId===targetAreaId&&last?.nav?.enabled){
          reached=last;break;
        }
      }
    }finally{await keyEvent('d','keyUp');}
    if(!reached)throw Error(description+' did not auto-cross by native movement: '+
      JSON.stringify({gate,leave,last}));
    return reached;
  };
  const stagedWorldPortal=await placePortalAtSpawnViaObjects('grotte-du-nord');
  console.log('IndexedDB portal gate: host marker placed',stagedWorldPortal.portal.id);
  const placedWorldPortal=await run(`(()=>{
    document.querySelector('#navigation-toggle').click();
    return {sculpt:window.__sculptWorldProbe(),nav:window.__sculptNavProbe(),
      inspectorHidden:getComputedStyle(document.querySelector('#world-area-portal-panel')).display==='none'};
  })()`);
  if(!placedWorldPortal.inspectorHidden||!placedWorldPortal.nav.enabled||
      placedWorldPortal.sculpt.traverseVisible)
    throw Error('Automatic host Portal must not show an Enter action: '+
      JSON.stringify({stagedWorldPortal,placedWorldPortal}));
  const decorTrial=await run(`(()=>{
    const checkbox=document.querySelector('#navigation-decor-portions');
    const probe=()=>window.__sculptObjectsProbe().decorPortionsEnabled;
    const enabled=probe(),checked=checkbox.checked;
    checkbox.click();const disabled=probe();
    checkbox.click();return {enabled,checked,disabled,restored:probe()};
  })()`);
  if(!decorTrial.enabled||!decorTrial.checked||decorTrial.disabled||!decorTrial.restored)
    throw Error('Canonical World Builder Tester decor trial switch failed: '+JSON.stringify(decorTrial));
  console.log('GREEN real WorldArea Tester decor cache default and toggle',JSON.stringify(decorTrial));
  console.log('IndexedDB portal gate: Tester enabled, traversing host');
  const enteredDungeon=await walkThroughPortal('grotte-du-nord','Host to dungeon',stagedWorldPortal.portal.id);
  const savedHostGate=await run(`(async()=>{const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();return {durable:access.durable,trigger:(await access.readDraft()).portals.find(p=>p.id===${JSON.stringify(stagedWorldPortal.portal.id)})?.trigger};})()`);
  if(!savedHostGate.durable||JSON.stringify(savedHostGate.trigger)!==JSON.stringify(stagedWorldPortal.portal.trigger))
    throw Error('Host portal mounted before its canonical IndexedDB commit: '+JSON.stringify(savedHostGate));
  console.log('IndexedDB portal gate: entered dungeon after confirmed host save');
  if(enteredDungeon.world.siteKind!=='dungeon'||
     enteredDungeon.world.terrainWidth!==18||!enteredDungeon.nav.player)
    throw Error('Canonical automatic Portal did not mount dungeon: '+JSON.stringify(enteredDungeon));
  const stagedDungeonReturn=await placePortalAtSpawnViaObjects('area-principale');
  const placedDungeonReturn=await run(`(()=>{
    document.querySelector('#navigation-toggle').click();
    return {sculpt:window.__sculptWorldProbe(),nav:window.__sculptNavProbe()};
  })()`);
  if(!placedDungeonReturn.nav.enabled||placedDungeonReturn.sculpt.traverseVisible)
    throw Error('Dungeon return auto Portal should not need Enter: '+
      JSON.stringify({stagedDungeonReturn,placedDungeonReturn}));
  console.log('IndexedDB portal gate: dungeon return marker placed, traversing');
  const backOutside=await walkThroughPortal('area-principale','Dungeon to host',stagedDungeonReturn.portal.id);
  const savedReturnGate=await run(`(async()=>{const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();return {durable:access.durable,trigger:(await access.readDraft()).portals.find(p=>p.id===${JSON.stringify(stagedDungeonReturn.portal.id)})?.trigger};})()`);
  if(!savedReturnGate.durable||JSON.stringify(savedReturnGate.trigger)!==JSON.stringify(stagedDungeonReturn.portal.trigger))
    throw Error('Dungeon portal mounted before its canonical IndexedDB commit: '+JSON.stringify(savedReturnGate));
  console.log('IndexedDB portal gate: returned after confirmed dungeon save');
  if(backOutside.world.areaId!=='area-principale')
    throw Error('Dungeon -> host auto Portal failed: '+JSON.stringify(backOutside));
  await run("document.querySelector('#world-area-return').click();true");
  let returned2p5d=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{returned2p5d=await run(`(async()=>{
      const probe=window.__worldAssemblerProbe?.();
      if(!probe)return null;
      const doc=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
      return {...probe,dungeon:doc.areas.find(a=>a.id==='grotte-du-nord'),
        exterior:doc.areas.find(a=>a.id==='area-principale')};
    })()`);}catch{}
    if(returned2p5d)break;
  }
  if(returned2p5d?.areaIds.length!==4||returned2p5d.portalCount!==4||
     returned2p5d.dungeon?.sculptTerrain?.width!==18||
     returned2p5d.exterior?.sculptTerrain?.width!==36||
     !returned2p5d.exterior?.surface||!returned2p5d.saved)
    throw Error('Saved dungeon sculpt terrain or real portals lost on return: '+
      JSON.stringify(returned2p5d));
  // The SAME WorldDocument is edited from two user-facing panels.
  // Choose a non-default size in the world panel, open that WorldArea in
  // 2.5D using the top navigation, then switch back without losing anything.
  const unifiedSize=await run(`(()=>{
    const w=document.querySelector('#area-width'),h=document.querySelector('#area-height');
    w.value='40';h.value='31';
    w.dispatchEvent(new Event('input'));h.dispatchEvent(new Event('input'));
    document.querySelector('#area-name').value='Grande clairière';
    document.querySelector('#area-kind').value='exterior';
    document.querySelector('#area-add-form').requestSubmit();
    const last=window.__worldAssemblerProbe();
    const map=document.querySelector('#world-workspace-map');
    const rect=map.getBoundingClientRect();
    const point=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return {...last,tabVisible:rect.width>40&&rect.height>30,
      tabTouchable:point===map||map.contains(point)};
  })()`);
  if(unifiedSize.selectedWidth!==40*28||
     !unifiedSize.tabVisible||!unifiedSize.tabTouchable)
    throw Error('A new WorldArea size/panel tab is not functional on mobile: '+
      JSON.stringify(unifiedSize));
  await run("document.querySelector('#world-workspace-map').click();true");
  let unifiedMap=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{unifiedMap=await run(`(()=>{
      const p=window.__sculptWorldProbe?.();
      return p?{...p,hasWorldTab:!!document.querySelector('#world-workspace-world'),
        hasNewMapTab:!!document.querySelector('#world-area-create-another'),
        worldHeader:document.querySelector('header h1')?.textContent}:null;
    })()`);}catch{}
    if(unifiedMap)break;
  }
  if(unifiedMap?.terrainWidth!==40||unifiedMap.terrainHeight!==31||
    !unifiedMap.hasWorldTab||!unifiedMap.hasNewMapTab||
    !unifiedMap.worldHeader?.includes('World Builder'))
    throw Error('Sculpt Map panel is not the same selected WorldArea: '+
      JSON.stringify(unifiedMap));
  // The reporter's real failure: the header disappears in immersive mode,
  // so the ordinary Monde tab is not reachable. Reload first to prove that
  // handoff consumption does not strand the selected WorldArea either.
  // A new WorldArea gets its native terrain materialized on first mount.
  // Wait for that exact autosave acknowledgement before testing reload.
  // Never accept a beforeunload warning that could discard pending changes.
  let initialSave=null;
  for(let i=0;i<150;i++){
    initialSave=await run(`(async()=>{
      const probe=window.__sculptWorldProbe();
      const status=document.querySelector('#world-storage-status')?.textContent;
      const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
      const doc=await access.readDraft();
      const area=doc?.areas.find(a=>a.id===probe.areaId);
      return {status,durable:access.durable,pending:probe.storagePending,areaId:area?.id,width:area?.sculptTerrain?.width,height:area?.sculptTerrain?.height};
    })()`);
    if(initialSave.durable&&!initialSave.pending&&initialSave.status?.includes('Carte sauvegardée')&&initialSave.width===40&&initialSave.height===31)break;
    await sleep(100);
  }
  if(!initialSave?.durable||initialSave.pending||!initialSave.status?.includes('Carte sauvegardée')||initialSave.width!==40||initialSave.height!==31)
    throw Error('Initial mounted map not committed before reload: '+JSON.stringify(initialSave));
  console.log('IndexedDB reload gate: initial terrain committed',JSON.stringify(initialSave));
  let reloadWarning=null;
  const observeReloadWarning=event=>{
    const packet=JSON.parse(event.data);
    if(packet.method!=='Page.javascriptDialogOpening'||packet.params?.type!=='beforeunload')return;
    reloadWarning=packet.params.message||'beforeunload';
    // Reject the departure; a warning here is a regression, not consent.
    void send('Page.handleJavaScriptDialog',{accept:false}).catch(error=>{fatalCdpError=error;});
  };
  socket.addEventListener('message',observeReloadWarning);
  await send('Page.reload',{ignoreCache:true});
  let reloadedMap=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    // The editor probe is installed before the real boot mask is released.
    // A reload is not yet interactive while that intentional mask is up.
    try{reloadedMap=await run("document.documentElement.classList.contains('sculpt-world-editor-booting')?null:(window.__sculptWorldProbe?.()??null)");}catch{}
    if(reloadWarning)break;
    if(reloadedMap?.areaId)break;
  }
  socket.removeEventListener('message',observeReloadWarning);
  if(reloadWarning)throw Error('Committed map unexpectedly blocked reload: '+reloadWarning);
  if(reloadedMap?.areaId!==unifiedMap.areaId||reloadedMap.terrainWidth!==40)
    throw Error('Sculpt WorldArea lost after refresh; session handoff is one-shot: '+
      JSON.stringify(reloadedMap));
  const returnHit=await run(`(()=>{
    document.querySelector('#fullscreen-toggle').click();
    const button=document.querySelector('#world-workspace-return-float');
    const r=button.getBoundingClientRect();
    const element=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {hit:element?.id??element?.tagName,bootMask:document.documentElement.classList.contains('sculpt-world-editor-booting'),display:getComputedStyle(button).display,fullscreen:
      document.body.classList.contains('sculpt-immersive'),
      x:r.x+r.width/2,y:r.y+r.height/2,
      width:r.width,height:r.height,
      touchable:element===button||button.contains(element)};
  })()`);
  if(!returnHit.fullscreen||returnHit.display==='none'||
     returnHit.width<90||returnHit.height<40||!returnHit.touchable)
    throw Error('World return action hidden or covered in fullscreen: '+
      JSON.stringify(returnHit));
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:returnHit.x,y:returnHit.y,id:70,radiusX:6,radiusY:6,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  let unifiedBack=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{unifiedBack=await run(`(async()=>{
      const probe=window.__worldAssemblerProbe?.();if(!probe)return null;
      const doc=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
      return {...probe,created:doc.areas.find(a=>a.label==='Grande clairière')};
    })()`);}catch{}
    if(unifiedBack)break;
  }
  if(unifiedBack?.selectedWidth!==40*28||
    unifiedBack.created?.height!==31*21||!unifiedBack.saved)
    throw Error('World/Map panel switch lost the canonical WorldArea: '+
      JSON.stringify(unifiedBack));
  // User-reported Android regression: a historical 2400x1600 WorldArea was
  // incompatible with SculptTerrain and the Map page then TRAPPED the user.
  // Keep a real legacy document byte-compatible, reject accidental editing,
  // then enter the old URL to verify the tactile return after refresh.
  const legacyId=unifiedBack.selectedAreaId;
  const legacySaved=await run(`(async()=>{
    const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
    const previous=await access.readDraft(),draft=structuredClone(previous);
    const target=draft.areas.find(a=>a.id===${JSON.stringify(legacyId)});
    target.width=2400;target.height=1600;delete target.sculptTerrain;
    await access.saveDraft(draft,previous);
    return {id:target.id,width:target.width,height:target.height};
  })()`);
  if(legacySaved.width!==2400||legacySaved.height!==1600)
    throw Error('Cannot create the exact saved 2400x1600 user regression fixture');
  await send('Page.reload',{ignoreCache:true});
  let legacyWorldLoaded=null;
  for(let i=0;i<80;i++){
    await sleep(100);
    try{legacyWorldLoaded=await run('window.__worldAssemblerProbe?.()??null');}catch{}
    if(legacyWorldLoaded)break;
  }
  if(!legacyWorldLoaded)throw Error('World Builder failed to reload legacy fixture');
  // The selected 2400x1600 Area cannot be edited, but a real 2.5D Area
  // exists in this very WorldDocument. Test the actual map-tab click with a
  // native Chromium confirmation; never open the unrelated demo scene.
  await send('Page.enable',{});
  let compatibleDialogSeen=false;
  const observeMapDialog=event=>{
    const packet=JSON.parse(event.data);
    if(packet.method==='Page.javascriptDialogOpening'&&packet.params?.type==='confirm')
      compatibleDialogSeen=true;
  };
  socket.addEventListener('message',observeMapDialog);
  const openCompatible=run(`(()=>{
    const area=document.querySelector('#graph-nodes .world-node[data-area-id="${legacyId}"]');
    if(!area)throw Error('Legacy Area missing from graph');
    area.click();
    document.querySelector('#world-workspace-map').click();
    return true;
  })()`);
  for(let i=0;i<50&&!compatibleDialogSeen;i++)await sleep(30);
  if(!compatibleDialogSeen)
    throw Error('Legacy World/Map button did not offer a real compatible Area');
  const acceptedMap=await send('Page.handleJavaScriptDialog',{accept:true});
  if(acceptedMap.error)throw Error('Cannot accept compatible Map confirmation');
  try{await openCompatible;}catch{}
  socket.removeEventListener('message',observeMapDialog);
  let compatibleMap=null;
  for(let i=0;i<100;i++){
    await sleep(100);
    try{compatibleMap=await run(`(async()=>{
      const probe=window.__sculptWorldProbe?.();
      if(!probe)return null;
      const world=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
      const legacy=world.areas.find(a=>a.id===${JSON.stringify(legacyId)});
      return {probe,legacyWidth:legacy?.width,legacyHeight:legacy?.height,
        initialAreaId:world.initialAreaId,path:location.pathname};
    })()`);}catch{}
    if(compatibleMap?.probe?.areaId)break;
  }
  if(!compatibleMap?.probe?.editable||
     compatibleMap.probe.areaId===legacyId||
     compatibleMap.legacyWidth!==2400||
     compatibleMap.legacyHeight!==1600||
     !compatibleMap.path.endsWith('/sculpt-lab.html'))
    throw Error('World tab failed to open existing compatible Area without changing legacy: '+
      JSON.stringify(compatibleMap));
  console.log('GREEN legacy Map tab: real confirmation, playable handoff, untouched 2400x1600',
    JSON.stringify(compatibleMap));
  // Direct historical links still need to show their recovery overlay and
  // tactile return rather than silently opening some other Area.
  const legacyUrl=new URL('/sculpt-lab.html?worldAssembler=1&areaId='+
    encodeURIComponent(legacyId),url).href;
  // The compatible area was just mounted. Its initial native snapshot is
  // asynchronous, unlike the old localStorage implementation. Wait for the
  // same owner's actual acknowledgement before leaving through a direct URL.
  let compatibleSaved=null;
  for(let i=0;i<150;i++){
    compatibleSaved=await run(`(async()=>{
      const probe=window.__sculptWorldProbe();
      const status=document.querySelector('#world-storage-status')?.textContent;
      const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
      const doc=await access.readDraft();
      const area=doc?.areas.find(a=>a.id===probe.areaId);
      const legacy=doc?.areas.find(a=>a.id===${JSON.stringify(legacyId)});
      return {status,durable:access.durable,pending:probe.storagePending,id:area?.id,
        width:area?.sculptTerrain?.width,height:area?.sculptTerrain?.height,
        legacyWidth:legacy?.width,legacyHeight:legacy?.height};
    })()`);
    if(compatibleSaved.durable&&!compatibleSaved.pending&&compatibleSaved.status?.includes('Carte sauvegardée')&&
       compatibleSaved.width===compatibleMap.probe.terrainWidth&&compatibleSaved.height===compatibleMap.probe.terrainHeight)break;
    await sleep(100);
  }
  if(!compatibleSaved?.durable||compatibleSaved.pending||!compatibleSaved.status?.includes('Carte sauvegardée')||
     compatibleSaved.id!==compatibleMap.probe.areaId||compatibleSaved.width!==compatibleMap.probe.terrainWidth||
     compatibleSaved.height!==compatibleMap.probe.terrainHeight||compatibleSaved.legacyWidth!==2400||compatibleSaved.legacyHeight!==1600)
    throw Error('Compatible map not committed before direct historical navigation: '+JSON.stringify(compatibleSaved));
  console.log('IndexedDB legacy gate: compatible map saved before direct URL',JSON.stringify(compatibleSaved));
  reloadWarning=null;
  socket.addEventListener('message',observeReloadWarning);
  await send('Page.navigate',{url:legacyUrl});
  socket.removeEventListener('message',observeReloadWarning);
  if(reloadWarning)throw Error('Committed compatible map unexpectedly blocked navigation: '+reloadWarning);
  let legacyMap=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{legacyMap=await run(`(()=>{
      const probe=window.__sculptWorldProbe?.();if(!probe)return null;
      const overlay=document.querySelector('#world-area-unavailable');
      const button=document.querySelector('#world-area-unavailable-return');
      const rect=button.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      return {probe,hidden:overlay.hidden,
        visible:getComputedStyle(overlay).display!=='none',
        touchable:hit===button||button.contains(hit),
        x:rect.x+rect.width/2,y:rect.y+rect.height/2};
    })()`);}catch{}
    if(legacyMap)break;
  }
  if(!legacyMap||legacyMap.probe.editable||legacyMap.hidden||
      !legacyMap.visible||!legacyMap.touchable)
    throw Error('Legacy Area must show real clickable return, not a demo scene: '+
      JSON.stringify(legacyMap));
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:legacyMap.x,y:legacyMap.y,id:78,radiusX:7,radiusY:7,force:1}
  ]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  let legacyReturn=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{legacyReturn=await run(`(async()=>{
      const p=window.__worldAssemblerProbe?.();if(!p)return null;
      const draft=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
      const area=draft.areas.find(a=>a.id===${JSON.stringify(legacyId)});
      return {selected:p.selectedAreaId,area,portalCount:p.portalCount};
    })()`);}catch{}
    if(legacyReturn)break;
  }
  if(legacyReturn?.selected!==legacyId||
    legacyReturn.area?.width!==2400||legacyReturn.area?.height!==1600||
    legacyReturn.area?.sculptTerrain)
    throw Error('Legacy WorldArea lost or resized during tactile Map -> World return: '+
      JSON.stringify(legacyReturn));
  console.log('GREEN legacy 2400x1600 : World guard, no demo write and tactile return');
  // Explicit mobile repair: this is the precise user-visible route action.
  // Confirm through the real CDP javascriptDialogOpening event. Headless
  // Chrome dismisses native dialogs automatically unless Page is enabled.
  await send('Page.enable',{});
  let repairDialogSeen=false;
  const observeRepairDialog=event=>{
    const packet=JSON.parse(event.data);
    if(packet.method==='Page.javascriptDialogOpening'&&packet.params?.type==='confirm')
      repairDialogSeen=true;
  };
  socket.addEventListener('message',observeRepairDialog);
  const repairClick=run("document.querySelector('#world-playable-route').click();true");
  for(let i=0;i<40&&!repairDialogSeen;i++)await sleep(30);
  if(!repairDialogSeen)throw Error('Real mobile route action did not request confirmation');
  const accepted=await send('Page.handleJavaScriptDialog',{accept:true});
  if(accepted.error)throw Error('Playable route confirmation could not be accepted: '+
    JSON.stringify(accepted));
  await repairClick;
  socket.removeEventListener('message',observeRepairDialog);
  const repairedRoute=await run(`(async()=>{
    for(let i=0;i<150&&!window.__worldAssemblerProbe?.().saved;i++)await new Promise(resolve=>setTimeout(resolve,100));
    if(!window.__worldAssemblerProbe?.().saved)throw Error('WorldDocument commit not acknowledged');
    const doc=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
    const legacy=doc.areas.find(a=>a.id===${JSON.stringify(legacyId)});
    const first=doc.areas.find(a=>a.id===doc.initialAreaId);
    const outgoing=doc.portals.filter(p=>p.sourceAreaId===doc.initialAreaId);
    const other=outgoing.map(p=>doc.areas.find(a=>a.id===p.targetAreaId))
      .find(a=>a?.kind==='exterior'&&a.width<=80*28&&a.height<=64*21);
    const back=other&&doc.portals.find(p=>p.sourceAreaId===other.id&&
      p.targetAreaId===doc.initialAreaId);
    return {selected:window.__worldAssemblerProbe?.().selectedAreaId,
      start:doc.initialAreaId,sourceWidth:first?.width,other:other?.id,
      reciprocal:!!back,legacyWidth:legacy?.width,legacyHeight:legacy?.height};
  })()`);
  if(repairedRoute.legacyWidth!==2400||repairedRoute.legacyHeight!==1600||
     repairedRoute.sourceWidth>80*28||!repairedRoute.other||
     !repairedRoute.reciprocal)
    throw Error('Mobile playable WorldArea repair failed: '+JSON.stringify(repairedRoute));
  console.log('Legacy world playable destination repair REAL Chromium GREEN:',
    JSON.stringify(repairedRoute));
  // V82: test native prefab building interiors through the REAL World Builder
  // and its real Map panel in landscape Chromium, not just serialized data.
  const prefabHouse=await run(`(async()=>{
    const gallery=document.querySelector('#world-map-preset-gallery');
    const card=gallery?.querySelector('.map-preset-card[data-preset-id="map-preset-109"]');
    if(!card)return {error:'official preset gallery card missing'};
    document.querySelector('.world-preset-details').open=true;
    card.closest('.map-preset-shelf').open=true;card.click();
    document.querySelector('#world-map-preset-create').click();
    for(let i=0;i<150&&!window.__worldAssemblerProbe?.().saved;i++)await new Promise(resolve=>setTimeout(resolve,100));
    if(!window.__worldAssemblerProbe?.().saved)throw Error('WorldDocument commit not acknowledged');
    const doc=(await (await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1()).readDraft());
    const outside=doc?.areas.find(a=>a.label==='Forêt 1 · projet');
    const door=doc?.portals.find(p=>p.sourceAreaId===outside?.id&&
      p.trigger?.kind==='object-anchor');
    const room=doc?.areas.find(a=>a.id===door?.targetAreaId);
    if(!outside||!door||!room)return {error:'house interior or link absent',areas:doc?.areas.length};
    // The World Builder graph owns REGIONS only. Open a connected room
    // through its real host region's "Contenu de cette zone" instead.
    const host=document.querySelector('#graph-nodes [data-area-id="'+outside.id+'"]');
    if(!host)return {error:'prefab host region missing from the visible graph'};
    host.click();
    const rows=[...document.querySelectorAll('#selected-contents .area-content-entry')];
    const entry=rows.find(row=>['interior','dungeon'].includes(row.dataset.category)&&
      row.querySelector('.content-text strong')?.textContent.includes(room.label));
    const manage=entry?.querySelector('button');
    if(!manage)return {error:'linked prefab interior not listed in region contents',
      roomId:room.id,roomLabel:room.label,visible:rows.map(row=>row.textContent.slice(0,100))};
    manage.click();
    const selected=window.__worldAssemblerProbe().selectedAreaId;
    if(selected!==room.id)return {error:'contents opened wrong interior',selected,expected:room.id};
    document.querySelector('#close-area-editor').click();
    document.querySelector('#world-workspace-map').click();
    return {outsideId:outside.id,roomId:room.id,
      areas:doc.areas.length,roomWalls:room.walls.length,
      roomTiles:[room.width/28,room.height/21],
      outsideDoor:door.trigger.kind};
  })()`);
  if(prefabHouse.error||prefabHouse.roomWalls<2||
     prefabHouse.roomTiles.join('x')!=='18x14'||prefabHouse.outsideDoor!=='object-anchor')
    throw Error('Prefab House / WorldArea authoring invalid: '+JSON.stringify(prefabHouse));
  let prefabRoom=null;
  for(let i=0;i<90;i++){
    await sleep(110);
    try{prefabRoom=await run("window.__sculptWorldProbe?.()??null");}catch{}
    if(prefabRoom?.areaId)break;
  }
  if(prefabRoom?.areaId!==prefabHouse.roomId||
     prefabRoom?.terrainWidth!==18||prefabRoom?.terrainHeight!==14||
     prefabRoom?.areaKind!=='interior')
    throw Error('Prefab interior did not open in REAL Sculpt 2.5D editor: '+
      JSON.stringify({prefabHouse,prefabRoom}));
  const prefabWalk=await run(`(()=>{
    document.querySelector('#navigation-toggle').click();
    return {nav:window.__sculptNavProbe?.(),
      walls:!!document.querySelector('#sculpt-canvas')};
  })()`);
  if(!prefabWalk.nav?.enabled||!prefabWalk.nav?.player||
     !prefabWalk.walls)
    throw Error('Prefab house interior not walkable in actual Tester: '+
      JSON.stringify(prefabWalk));
  console.log('Native prefab house interior REAL Chromium GREEN:',
    JSON.stringify({roomId:prefabRoom.areaId,roomTiles:'18x14',
      walls:prefabHouse.roomWalls,walkable:true,realPortals:true}));
  console.log('Unified World/Map panels Chromium GREEN:',
    JSON.stringify({size:'40x31',areaId:unifiedBack.selectedAreaId,
      saved:unifiedBack.saved,oneWorldDocument:true}));
  console.log('World Builder -> physical 2.5D Portal -> dungeon -> host + save Chromium:',
    JSON.stringify({areas:returned2p5d.areaIds.length,
      portals:returned2p5d.portalCount,
      dungeonGrid:returned2p5d.dungeon.sculptTerrain.width+'x'+
        returned2p5d.dungeon.sculptTerrain.height,returned:true}));
  if(legacyEncounterConsentError)throw Error(legacyEncounterConsentError);
  console.log('Legacy encounter setup: native Chromium confirmations handled without random battles in movement fixture:',legacyEncounterConsentCount);
  // The prefab check ends inside an authored room in Tester. The next test
  // deliberately uses a disposable standalone map; first leave through the
  // real durable save-and-return action, never abandon the authored world.
  await run("document.querySelector('#world-area-return').click();true");
  let prefabReturned=null;
  for(let i=0;i<150;i++){
    await sleep(100);
    try{prefabReturned=await run(`(async()=>{
      const probe=window.__worldAssemblerProbe?.();if(!probe?.saved)return null;
      const access=await (await import('./src/storage/world-document-release-access-v1.js')).openWorldDocumentReleaseAccessV1();
      const doc=await access.readDraft();
      const room=doc?.areas.find(a=>a.id===${JSON.stringify(prefabRoom.areaId)});
      return {durable:access.durable,saved:probe.saved,roomId:room?.id,
        width:room?.sculptTerrain?.width,height:room?.sculptTerrain?.height,wallCount:room?.walls.length};
    })()`);}catch{}
    if(prefabReturned)break;
  }
  if(!prefabReturned?.durable||!prefabReturned.saved||prefabReturned.roomId!==prefabRoom.areaId||
     prefabReturned.width!==18||prefabReturned.height!==14||prefabReturned.wallCount<2)
    throw Error('Prefab room not durably saved before standalone water test: '+JSON.stringify(prefabReturned));
  console.log('IndexedDB prefab gate: saved and returned before disposable water passage test',JSON.stringify(prefabReturned));
  await checkSculptWaterPassage({send,run,sleep,url});
  await checkSculptWaterObjectPlacement({send,run,sleep,url});
  await checkSculptMotionPerf({send,run,sleep,url});
  console.log('GREEN: sculpt lab Chromium',JSON.stringify({
    initialFaces:boot.faceCount,initialLevels:boot.levelSpread,canvas:pixelInfo,
    flatFaces:flat.faceCount,afterRealMouseStroke:raised.faceCount,
    material:after.probe.materialId,roundtripFaces:imported.faceCount
  }));
}finally{
  socket?.close();
  if(chrome&&chrome.exitCode===null&&chrome.signalCode===null){
    const exited=once(chrome,'exit');chrome.kill('SIGKILL');await exited;
  }
  server.close();
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
