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
 const parity=await read(`(async()=>{
   const {createSculptTerrain}=await import('/src/world/sculpt-height-model.js');
   const {drawSculptTerrain,patchSculptNativeDryRaster,SCULPT_TILE}=await import('/src/render/sculpt-height-renderer.js');
   const w=20,h=18,levels=Array(w*h).fill(2);
   for(let y=4;y<10;y++)for(let x=3;x<14;x++)levels[y*w+x]=8;
   for(let x=4;x<12;x++)levels[12*w+x]=5;
   let terrain=createSculptTerrain({width:w,height:h,levels});
   const texture=document.createElement('canvas');texture.width=17;texture.height=19;
   const g=texture.getContext('2d');g.fillStyle='#456b38';g.fillRect(0,0,17,19);g.fillStyle='#849653';g.fillRect(1,3,7,6);
   const load=async url=>{const img=new Image();img.src=url;await img.decode();return img;};
   const cliffHD=await load('/assets/sculpt/cliff-base-hd-v49.webp');
   const results=[];
   for(const scale of [1,1.5]){
     const canvas=()=>{const c=document.createElement('canvas');c.width=Math.ceil((w*28+36)*scale);c.height=Math.ceil((h*21+326)*scale);const ctx=c.getContext('2d',{willReadFrequently:true});ctx.scale(scale,scale);ctx.translate(18,306);return ctx;};
     const patch=canvas();let before=terrain;
     const options={texture,cliffHD,material:{render:{baseColor:'#677955'}},drawOuterSouthRim:false};
     drawSculptTerrain(patch,{...options,terrain:before});
     for(const changes of [[[6,4,2],[7,4,2]],[[10,9,16],[11,9,16]],[[8,12,0],[9,12,0]],[[0,0,16],[19,17,0]],[[6,4,8],[7,4,8]]]){
       const next=[...before.levels];for(const [x,y,z] of changes)next[y*w+x]=z;
       const after=createSculptTerrain({width:w,height:h,levels:next});
       const result=patchSculptNativeDryRaster(patch,before,{...options,terrain:after});
       const full=canvas(),expected=drawSculptTerrain(full,{...options,terrain:after});
       if(!result||result.faceRuns!==expected.faceRuns||result.faceCount!==expected.faceCount)throw Error('Dirty-band stats differ');
       const a=patch.getImageData(0,0,patch.canvas.width,patch.canvas.height).data,b=full.getImageData(0,0,full.canvas.width,full.canvas.height).data;
       let pixels=0,max=0,alpha=0,minX=Infinity,minY=Infinity,maxX=-1,maxY=-1;
       const byY={},examples=[];
       for(let i=0;i<a.length;i+=4){
         let diff=0;for(let k=0;k<4;k++)diff=Math.max(diff,Math.abs(a[i+k]-b[i+k]));
         if(diff){const x=(i/4)%patch.canvas.width,y=Math.floor(i/4/patch.canvas.width);
           pixels++;max=Math.max(max,diff);if(a[i+3]!==b[i+3])alpha++;
           minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
           const band=Math.floor(y/16)*16;byY[band]=(byY[band]??0)+1;
           if(examples.length<5)examples.push({x,y,actual:Array.from(a.slice(i,i+4)),expected:Array.from(b.slice(i,i+4))});
         }
       }
       results.push({scale,pixels,max,alpha,bounds:pixels?[minX,minY,maxX,maxY]:null,byY,examples,changes});
       if(pixels)throw Error('Dirty-band pixel mismatch '+JSON.stringify(results.at(-1)));
       before=after;
     }
   }
   return results;
 })()`);
 console.log('SCULPT_DRY_BAND_PIXEL_PARITY '+JSON.stringify(parity));
 const results=[];
 for(const [width,height] of [[36,24],[80,64]]){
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
     await sleep(500);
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
     const final=await read(`(()=>{const p=__sculptLabProbe();document.querySelector('#scene-export').click();const levels=JSON.parse(document.querySelector('#json').value).terrain.levels;return {highest:p.highestLevel,undo:p.undoCount,patches:p.nativeDryRasterPatches??0,wet:p.wetCells,organic:document.querySelector('#organic-relief-enabled').checked,levels};})()`);
     if(version===sha&&final.patches<1)throw Error('Candidate did not exercise native dry patch');
     if(!draws.length||final.highest<=fixture.highestLevel||final.undo!==1||final.wet||final.organic)throw Error('Real brush failed '+JSON.stringify({version,width,height,draws,final:{...final,levels:undefined}}));
     const result={version,width,height,latency:summary(latencies),draw:summary(draws),patches:final.patches,changed:final.levels.filter(v=>v!==fixture.highestLevel).length,highest:final.highest};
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
