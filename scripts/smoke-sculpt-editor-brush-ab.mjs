// Verify that the EXACT checked-out SHA paints the real native Chromium 2.5D Canvas.
// The third-party raw.githack CDN can serve HTML while starving module loads;
// the official Pages workflow independently verifies live HTTPS after deployment.
import {spawn,spawnSync,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const sha=process.env.EXPLORATION_SHA;
const bases=['340ab8810ab7066a4f78eee984e36091c365b254','46b99f9f38af13993f0d19563a19125dc7a008f0'];
if(!/^[a-f0-9]{40}$/.test(sha||''))throw Error('Missing immutable source SHA');
const actualSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(actualSha!==sha)throw Error('Chromium source SHA mismatch: '+actualSha+' != '+sha);
const root=process.cwd();
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024});
const trees=new Map(bases.map(base=>[base,{changed:new Set(git('diff','--name-only',base,'HEAD').toString().trim().split('\n')),files:new Set(git('ls-tree','-r','--name-only',base).toString().trim().split('\n')),cache:new Map()}]));
// The checked-out source contains the approved ZIP, not generated atlases.
// Use the same deterministic build as the canonical terrain browser gate.
const {buildLivingWaterAtlases}=await import('./build-living-water-atlases.mjs');
buildLivingWaterAtlases(root);
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.json':'application/json','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const match=pathname.match(/^\/_baseline\/([a-f0-9]{40})\/(.*)$/);
    const relative=match?match[2]:pathname.slice(1),tree=match?trees.get(match[1]):null;
    if(match&&!tree){res.writeHead(404).end();return;}
    const path=resolve(root,relative);
    if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    let bytes;
    if(tree?.changed.has(relative)){
      if(!tree.files.has(relative)){res.writeHead(404).end();return;}
      if(!tree.cache.has(relative))tree.cache.set(relative,git('show',match[1]+':'+relative));
      bytes=tree.cache.get(relative);
    }else bytes=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream',
      'Cache-Control':'no-store'}).end(bytes);
  }catch{res.writeHead(404).end('missing');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const url='http://127.0.0.1:'+server.address().port+'/sculpt-lab.html';
const chromeBin=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser']
 .find(x=>x&&spawnSync('which',[x]).status===0);
if(!chromeBin)throw Error('Native Chromium unavailable');
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const profile=await mkdtemp(join(tmpdir(),'sculpt-remote-pixels-'));
let chrome,socket,seq=0;const pending=new Map(),issues=[];
const send=(method,params={})=>new Promise((resolve,reject)=>{
 const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},30000);
 pending.set(id,p=>{clearTimeout(timer);p.error?reject(Error(JSON.stringify(p.error))):resolve(p)});
 socket.send(JSON.stringify({id,method,params}));
});
const read=async expression=>{
 const p=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(p.result?.exceptionDetails)throw Error('Runtime exception: '+JSON.stringify(p.result.exceptionDetails).slice(0,900));
 return p.result?.result?.value;
};
try{
 chrome=spawn(chromeBin,['--headless=new','--no-sandbox','--disable-dev-shm-usage',
   '--no-first-run','--disable-extensions','--remote-debugging-port=0',
   '--window-size=1280,720','--user-data-dir='+profile,url],
   {stdio:['ignore','ignore','pipe']});
 const port=await new Promise((resolve,reject)=>{
   let log='';const timeout=setTimeout(()=>reject(Error('Chrome did not launch: '+log.slice(-500))),45000);
   chrome.stderr.on('data',bytes=>{log+=bytes.toString();const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(log);
      if(m){clearTimeout(timeout);resolve(+m[1]);}});
   chrome.once('error',reject);chrome.once('exit',code=>reject(Error('Chrome exited '+code)));
 });
 let page;
 for(let n=0;n<80;n++){
   const tabs=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
   page=tabs.find(t=>t.type==='page'&&t.url.includes('/sculpt-lab.html'));
   if(page)break;
   await sleep(180);
 }
 if(!page)throw Error('Native remote 2.5D page did not open');
 socket=new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});
   socket.addEventListener('error',reject,{once:true});});
 socket.addEventListener('message',event=>{
   const p=JSON.parse(event.data),cb=pending.get(p.id);
   if(cb){pending.delete(p.id);cb(p);}
   if(p.method==='Runtime.exceptionThrown')issues.push('exception '+(p.params?.exceptionDetails?.exception?.description||p.params?.exceptionDetails?.text));
   if(p.method==='Log.entryAdded'&&p.params?.entry?.level==='error')issues.push('log '+p.params.entry.text);
   if(p.method==='Network.loadingFailed'&&!p.params?.canceled)issues.push('network '+p.params?.errorText);
 });
 await Promise.all([send('Runtime.enable'),send('Log.enable'),send('Network.enable')]);
 await send('Page.enable');
 await sleep(1200);

 // Measure actual native draw callbacks in the real editor (no fake timing).
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.__brushAudit={active:false,draw:[]};
   window.requestAnimationFrame=fn=>raf(ts=>{
     if(!window.__brushAudit.active||fn.name!=='draw')return fn(ts);
     const start=performance.now();try{return fn(ts)}finally{window.__brushAudit.draw.push(performance.now()-start);}
   });
 })()`});
 const summary=values=>{
   const sorted=[...values].sort((a,b)=>a-b);
   return {n:sorted.length,median:Math.round(sorted[Math.floor(sorted.length/2)]*100)/100,
     p95:Math.round(sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*.95)-1)]*100)/100,max:Math.round(sorted.at(-1)*100)/100};
 };

 // The same native painter must replace opaque snow, not blend through
 // to different hidden base colors or repeatedly stamp prior snow strokes.
 const replacementProof=await read(`(async()=>{
   const {createSculptTerrain}=await import('/src/world/sculpt-height-model.js');
   const {appendSculptSurfaceStroke}=await import('/src/world/sculpt-surface-paint.js');
   const {drawSculptTerrain}=await import('/src/render/sculpt-height-renderer.js');
   const snow=new Image();snow.src='/assets/exploration/materials/forest/surfaces/snow_ground_stylized_01.webp';await snow.decode();
   const terrain=createSculptTerrain({width:20,height:14,levels:Array(280).fill(0)});
   const zone={materialId:'ground.snow',terrainFamilyId:'snow',points:[{x:100,y:100},{x:500,y:100}],width:140};
   const one=appendSculptSurfaceStroke({},zone),two=appendSculptSurfaceStroke(one,zone);
   const render=(baseColor,surface,scale)=>{
     const canvas=document.createElement('canvas');canvas.width=560*scale;canvas.height=294*scale;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.scale(scale,scale);
     drawSculptTerrain(ctx,{terrain,material:{render:{baseColor}},paintSurface:surface,
       paintImages:new Map([['ground.snow',snow]]),drawOuterSouthRim:false});
     return ctx;
   };
   const results=[];
   for(const scale of [1,1.5]){
     const a=render('#102010',one,scale),b=render('#ab551f',two,scale);
     const x=Math.round(170*scale),y=Math.round(65*scale),w=Math.round(250*scale),h=Math.round(65*scale);
     const aa=a.getImageData(x,y,w,h).data,bb=b.getImageData(x,y,w,h).data;
     let max=0,pixels=0;for(let i=0;i<aa.length;i+=4){let d=0;for(let k=0;k<4;k++)d=Math.max(d,Math.abs(aa[i+k]-bb[i+k]));if(d){pixels++;max=Math.max(max,d);}}
     const outsideA=[...a.getImageData(10,10,1,1).data],outsideB=[...b.getImageData(10,10,1,1).data];
     if(pixels||JSON.stringify(outsideA)===JSON.stringify(outsideB))throw Error('Opaque core must hide different lower layers, but not untouched ground '+JSON.stringify({scale,pixels,max,outsideA,outsideB}));
     results.push({scale,pixels,max,coreSamples:w*h,outsideA,outsideB});
   }
   return results;
 })()`);
 console.log('SCULPT_OPAQUE_SNOW_REPLACEMENT '+JSON.stringify(replacementProof));
 const results=[];
 for(const [width,height,scenario] of [[36,24,'grass'],[80,64,'grass'],[80,64,'snow-base'],[80,64,'snow-painted']]){
   for(const version of (width===36?[bases[0],bases[1],sha]:[sha,bases[1],bases[0]])){
     const target=version===sha?url:new URL('/_baseline/'+version+'/sculpt-lab.html',url).href;
     await send('Page.navigate',{url:target});
     let ready=false;for(let i=0;i<100;i++){
       await sleep(150);
       try{ready=await read(`location.href===${JSON.stringify(target)}&&typeof __sculptLabProbe==='function'&&!!document.querySelector('#new-map-create')`);}catch{}
       if(ready)break;
     }
     if(!ready)throw Error('Editor did not boot '+version);
     await sleep(500);
     const fixture=await read(`(()=>{
       const q=id=>document.getElementById(id);
       q('new-map-toggle').click();q('new-map-width').value='${width}';q('new-map-height').value='${height}';
       q('new-map-confirm').checked=true;q('new-map-confirm').dispatchEvent(new Event('change',{bubbles:true}));q('new-map-create').click();
       if(q('organic-relief-enabled').checked)q('organic-relief-enabled').click();
       q('precision-mode').checked=false;q('precision-mode').dispatchEvent(new Event('change',{bubbles:true}));
       q('quick-tool').value='raise';q('quick-tool').dispatchEvent(new Event('change',{bubbles:true}));
       q('radius').value='1';q('radius').dispatchEvent(new Event('input',{bubbles:true}));q('fit').click();
       return __sculptLabProbe();
     })()`);
     if(fixture.width!==width||fixture.height!==height||fixture.objects||fixture.authoredWaterCells||fixture.levelSpread!==1||fixture.undoCount)throw Error('Invalid blank fixture '+JSON.stringify(fixture));
     if(scenario==='snow-base'){
       if(version===sha){
         const shortcut=await read(`(()=>{const q=id=>document.getElementById(id);q('base-ground-shortcut').click();return {visible:!q('surface-palette').hidden,open:q('surface-base-settings').open,material:q('material').value};})()`);
         if(!shortcut.visible||!shortcut.open||!shortcut.material)throw Error('Base ground shortcut not accessible');
       }
       await read(`(()=>{const select=document.querySelector('#material');select.value='ground.snow';select.dispatchEvent(new Event('change',{bubbles:true}));return select.value;})()`);
       if(version===sha)await read("document.querySelector('#mode-surface').click()");
     }else if(scenario==='snow-painted'){
       await read(`(async()=>{
         const {appendSculptSurfaceStroke}=await import(new URL('./src/world/sculpt-surface-paint.js',location.href));
         const q=id=>document.getElementById(id);
         q('scene-export').click();const scene=JSON.parse(q('json').value);
         for(let row=0;row<8;row++){
           const points=[];
           for(let col=0;col<=56;col++){
             points.push({x:Math.min(col*40,2239),y:84+row*168+Math.sin(col*.17)*45});
           }
           scene.surface=appendSculptSurfaceStroke(scene.surface,{materialId:'ground.snow',terrainFamilyId:'snow',points,width:230,brushShape:row%2?'round':'square'});
         }
         q('json').value=JSON.stringify(scene);q('import').click();
         return __sculptSurfaceProbe().zones;
       })()`);
     }
     let materialsReady=false;
     for(let i=0;i<80;i++){
       await sleep(150);
       materialsReady=await read(`(()=>{const p=__sculptLabProbe(),s=__sculptSurfaceProbe();return ${JSON.stringify(scenario)}==='snow-painted'?s.zones===8&&s.texturesLoaded.includes('ground.snow'):${JSON.stringify(scenario)}==='snow-base'?p.materialId==='ground.snow'&&__sculptObjectsProbe().neighborGround.activeTexture&&p.cachedGround:true;})()`);
       if(materialsReady)break;
     }
     if(!materialsReady)throw Error('Snow fixture did not load '+scenario+' '+JSON.stringify(await read(`({probe:__sculptLabProbe(),surface:__sculptSurfaceProbe(),select:document.querySelector('#material').value,ground:__sculptObjectsProbe().neighborGround,notice:document.querySelector('#notice').textContent})`)));
     await sleep(500);
     const beforeBrush=await read('window.__sculptLabProbe()');
     const points=await read(`(()=>{
       const c=document.querySelector('#sculpt-canvas'),r=c.getBoundingClientRect();
       const byRow=new Map(),seen=new Set();
       for(let y=.3;y<=.75;y+=.035)for(let x=.13;x<=.87;x+=.02){
         const pt={x:r.x+r.width*x,y:r.y+r.height*y};
         if(document.elementFromPoint(pt.x,pt.y)!==c)continue;
         const cell=__sculptLabProbe(pt).probedCell;
         if(!cell||seen.has(cell.x+','+cell.y))continue;seen.add(cell.x+','+cell.y);
         if(!byRow.has(cell.y))byRow.set(cell.y,[]);byRow.get(cell.y).push({...pt,col:cell.x});
       }
       return [...byRow.values()].sort((a,b)=>b.length-a.length)[0]?.sort((a,b)=>a.col-b.col).slice(0,12)||[];
     })()`);
     if(points.length<6)throw Error('Insufficient native brush cells '+JSON.stringify({version,width,height,points}));
     const latencies=[];
     await read('window.__brushAudit.active=true;window.__brushAudit.draw=[];true');
     await send('Input.dispatchMouseEvent',{type:'mousePressed',x:points[0].x,y:points[0].y,button:'left',buttons:1,clickCount:1});
     for(const point of points.slice(1)){
       const t=performance.now();
       await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y,button:'left',buttons:1});
       await read('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
       latencies.push(performance.now()-t);
     }
     const draws=await read('window.__brushAudit.active=false;window.__brushAudit.draw');
     await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:points.at(-1).x,y:points.at(-1).y,button:'left',buttons:0,clickCount:1});
     await sleep(150);
     const final=await read(`(()=>{const p=__sculptLabProbe();document.querySelector('#scene-export').click();const levels=JSON.parse(document.querySelector('#json').value).terrain.levels;return {highest:p.highestLevel,undo:p.undoCount,wet:p.wetCells,organic:document.querySelector('#organic-relief-enabled').checked,levels};})()`);
     if(!draws.length||final.highest<=fixture.highestLevel||final.undo!==beforeBrush.undoCount+1||final.wet||final.organic)throw Error('Real brush failed '+JSON.stringify({version,width,height,scenario,draws,final:{...final,levels:undefined}}));
     const result={version,width,height,scenario,latency:summary(latencies),draw:summary(draws),changed:final.levels.filter(v=>v!==fixture.highestLevel).length,highest:final.highest};
     results.push(result);console.log('SCULPT_BRUSH_AB '+JSON.stringify(result));
   }
 }
 console.log('SCULPT_BRUSH_AB_COMPLETE '+JSON.stringify({sha,bases,results}));
 await mkdir(resolve(root,'artifacts'),{recursive:true});
 await writeFile(resolve(root,'artifacts','sculpt-brush-ab.json'),JSON.stringify({sha,bases,results},null,2));
}finally{
 try{socket?.close()}catch{}
 if(chrome){
  const exited=new Promise(ok=>{
    if(chrome.exitCode!==null||chrome.signalCode!==null)ok();else chrome.once('exit',ok);
  });
  try{chrome.kill('SIGTERM')}catch{}
  if(!await Promise.race([exited.then(()=>true),sleep(3500).then(()=>false)])){
    try{chrome.kill('SIGKILL')}catch{}
    await exited;
  }
 }
 await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200});
 await new Promise(ok=>server.close(ok));
}
