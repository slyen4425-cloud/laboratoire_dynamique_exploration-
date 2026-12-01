// Verify that the EXACT checked-out SHA paints the real native Chromium 2.5D Canvas.
// The third-party raw.githack CDN can serve HTML while starving module loads;
// the official Pages workflow independently verifies live HTTPS after deployment.
import {spawn,spawnSync,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createBlankWorldBuilderDraft,serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {WORLD_ASSEMBLER_DRAFT_KEY} from '../src/builder/world-assembler-handoff.js';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import pngjs from 'pngjs';
const {PNG}=pngjs;
const sha=process.env.EXPLORATION_SHA;
if(!/^[a-f0-9]{40}$/.test(sha||''))throw Error('Missing immutable source SHA');
const actualSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(actualSha!==sha)throw Error('Chromium source SHA mismatch: '+actualSha+' != '+sha);
const root=process.cwd();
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
    const path=resolve(root,'.'+pathname);
    if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(path);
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
   '--window-size=932,430','--user-data-dir='+profile,url],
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
 const expression=[
 "(()=>{const c=document.querySelector('#sculpt-canvas');",
 "if(!c)return {exists:false};",
 "const w=c.width,h=c.height,initialized=typeof window.__sculptLabProbe==='function';",
 "if(w<80||h<80)return {exists:true,w,h,initialized};",
 "try{const ctx=c.getContext('2d',{willReadFrequently:true});",
 "const colors=new Set();let visible=0;",
 "for(let y=1;y<=11;y++)for(let x=1;x<=11;x++){",
 "const d=ctx.getImageData(Math.min(w-1,Math.floor(w*x/12)),",
 "Math.min(h-1,Math.floor(h*y/12)),1,1).data;",
 "colors.add(d[0]+','+d[1]+','+d[2]);if(d[0]+d[1]+d[2]>80)visible++;}",
 "return {exists:true,w,h,initialized,colors:colors.size,visible,href:location.href};",
 "}catch(e){return {exists:true,w,h,initialized,error:String(e)}}})()"
 ].join('');
 let pixels;
 for(let n=0;n<100;n++){
   pixels=await read(expression);
   if(pixels?.initialized&&pixels.w>300&&pixels.h>150&&(
     pixels.colors>=4&&pixels.visible>=8 || String(pixels.error||'').includes('SecurityError')))break;
   await sleep(500);
 }
 // The browser legitimately taints a canvas after drawing third-party imagery.
 // CDP screenshots capture the actual *displayed* compositor, without changing
 // CORS flags, touching the original textures, or fabricating render pixels.
 let screenshotProof=null;
 if(pixels?.initialized&&pixels.w>300&&pixels.h>150){
   const rect=await read("(()=>{const c=document.querySelector('#sculpt-canvas');c.scrollIntoView({block:'center',behavior:'instant'});const r=c.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})()");
   await sleep(280);
   if(rect.x>=0&&rect.y>=0&&rect.width>300&&rect.height>150){
     const captured=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,
       clip:{x:rect.x,y:rect.y,width:rect.width,height:rect.height,scale:1}});
     const png=PNG.sync.read(Buffer.from(captured.result.data,'base64'));
     const colors=new Set();let lit=0;
     for(let y=1;y<=11;y++)for(let x=1;x<=11;x++){
       const px=Math.min(png.width-1,Math.floor(png.width*x/12));
       const py=Math.min(png.height-1,Math.floor(png.height*y/12));
       const i=(py*png.width+px)*4, r=png.data[i],g=png.data[i+1],b=png.data[i+2];
       colors.add(r+','+g+','+b);if(r+g+b>80)lit++;
     }
     screenshotProof={width:png.width,height:png.height,colors:colors.size,litSamples:lit};
   }
 }
 const fatal=issues.filter(x=>/framePending|ReferenceError|TypeError|Cannot access|Failed to fetch/i.test(x));
 const diagnostic=await read('(()=>({href:location.href,title:document.title,contentType:document.contentType,body:document.body?.innerText?.slice(0,800),head:document.documentElement?.outerHTML?.slice(0,700),readyState:document.readyState}))()');
 const worldEntry=await read(`(()=>{
   const link=document.querySelector('#world-assembler-shortcut-float');
   if(!link)return {exists:false};
   document.body.classList.add('sculpt-immersive');
   const standalone=getComputedStyle(link).display;
   document.body.classList.add('navigation-testing');
   const testing=getComputedStyle(link).display;
   document.body.classList.remove('navigation-testing');
   document.body.classList.add('world-area-editing');
   const worldArea=getComputedStyle(link).display;
   document.body.classList.remove('sculpt-immersive','world-area-editing');
   return {exists:true,href:link.getAttribute('href'),standalone,testing,worldArea};
 })()`);
 if(!(pixels?.initialized&&pixels.w>300&&pixels.h>150&&
   screenshotProof?.colors>=4&&screenshotProof.litSamples>=8)||fatal.length||
   !worldEntry?.exists||worldEntry.href!=='./world-assembler.html'||
   worldEntry.standalone==='none'||worldEntry.testing!=='none'||
   worldEntry.worldArea!=='none')
   throw Error('Native HTTPS 2.5D screenshot has no drawn terrain: '+
     JSON.stringify({sha,pixels,screenshotProof,worldEntry,document:diagnostic,errors:issues.slice(-18)}));
 // Real editor gesture on flat dry terrain, organic filter explicitly off.
 // Report latency separately from the gameplay water/foam pixel checks.
 await read(`(()=>{const q=id=>document.getElementById(id);
   q('flat').click();
   if(q('organic-relief-enabled').checked)q('organic-relief-enabled').click();
   q('precision-mode').checked=false;q('precision-mode').dispatchEvent(new Event('change',{bubbles:true}));
   q('quick-tool').value='raise';q('quick-tool').dispatchEvent(new Event('change',{bubbles:true}));
   q('radius').value='1';q('radius').dispatchEvent(new Event('input',{bubbles:true}));
   q('fit').click();})()`);
 await sleep(250);
 const brushFixture=await read(`(()=>{const c=document.querySelector('#sculpt-canvas'),r=c.getBoundingClientRect(),p=window.__sculptLabProbe();
   const candidates=[];for(let y=.35;y<=.65;y+=.1)for(let x=.2;x<=.8;x+=.05){
     const pt={x:r.x+r.width*x,y:r.y+r.height*y};
     if(window.__sculptLabProbe(pt).probedCell&&document.elementFromPoint(pt.x,pt.y)===c)candidates.push(pt);
   }
   return {points:candidates,p:{objects:p.objects,wet:p.wetCells,spread:p.levelSpread,highest:p.highestLevel,undo:p.undoCount,organic:document.querySelector('#organic-relief-enabled').checked}};})()`);
 if(brushFixture.p.wet||brushFixture.p.organic||brushFixture.p.spread!==1||brushFixture.points.length<5)
   throw Error('Invalid flat dry brush fixture: '+JSON.stringify(brushFixture));
 const pts=brushFixture.points.slice(0,8),latencies=[];
 await send('Input.dispatchMouseEvent',{type:'mousePressed',x:pts[0].x,y:pts[0].y,button:'left',buttons:1,clickCount:1});
 for(const pt of pts.slice(1)){
   const t=performance.now();
   await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:pt.x,y:pt.y,button:'left',buttons:1});
   await read('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
   latencies.push(Math.round(performance.now()-t));
 }
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pts.at(-1).x,y:pts.at(-1).y,button:'left',buttons:0,clickCount:1});
 await sleep(150);
 const brushResult=await read('(()=>{const p=window.__sculptLabProbe();return {highest:p.highestLevel,undo:p.undoCount,wet:p.wetCells,cached:p.cachedGround};})()');
 if(brushResult.highest<=brushFixture.p.highest||brushResult.undo!==brushFixture.p.undo+1||brushResult.wet||!brushResult.cached)
   throw Error('Flat dry editor brush regression: '+JSON.stringify({brushFixture,brushResult,latencies}));
 console.log('GREEN flat dry editor actual brush, organic OFF, single undo, cached release',JSON.stringify({brushResult,latencies}));
 // Also prove that Jouer really boots the SAME 2.5D Canvas and native
 // navigation owner, with no Builder controls and a resumable checkpoint.
 const gameWorld=serializeWorldBuilderDraft(
   createBlankWorldBuilderDraft({id:'ci-native-play',width:36*28,height:24*21})
 );
 const legacyBeforePlay=await read(`localStorage.getItem(${JSON.stringify(WORLD_ASSEMBLER_DRAFT_KEY)})`);
 const seededWorld=await read(`(async()=>{const [{openWorldDocumentReleaseAccessV1},{serializeWorldBuilderDraft}]=await Promise.all([import('/src/storage/world-document-release-access-v1.js'),import('/src/builder/world-builder-draft.js')]);const access=await openWorldDocumentReleaseAccessV1();if(!access.durable)throw Error('Jouer smoke requires the durable release owner');const document=JSON.parse(${JSON.stringify(gameWorld)});await access.saveDraft(document,await access.readDraft());return serializeWorldBuilderDraft(await access.readDraft());})()`);
 if(seededWorld!==gameWorld)throw Error('Canonical IndexedDB fixture did not persist exactly');
 await send('Page.navigate',{url:new URL('./play.html',url).href});
 let menu;
 for(let i=0;i<70;i++){
   menu=await read("(()=>({newGame:!document.querySelector('#play-new')?.disabled,continueDisabled:document.querySelector('#play-continue')?.disabled,href:location.pathname}))()");
   if(menu?.newGame&&menu.continueDisabled===true)break;
   await sleep(250);
 }
 if(!menu?.newGame||menu.continueDisabled!==true)
   throw Error('Native Jouer game menu did not load the canonical WorldDocument: '+JSON.stringify(menu));
 await read("document.querySelector('#play-new').click()");
 let play;
 for(let i=0;i<100;i++){
   play=await read("(()=>({play:window.__sculptPlayProbe?.(),nav:window.__sculptNavProbe?.(),canvas:(()=>{const c=document.querySelector('#sculpt-canvas');return c?[c.width,c.height]:null})(),path:location.pathname,error:document.querySelector('#play-start-error-message')?.textContent}))()");
   if(play?.play?.active&&play?.play?.playing&&play.play.editorHidden&&play.canvas?.[0]>300)break;
   await sleep(250);
 }
 if(!(play?.play?.active&&play.play.playing&&play.play.editorHidden&&
      play.play.menuVisible&&play.canvas?.[0]>300&&play.nav?.activeFrames))
   throw Error('Native Jouer did not load authored 2.5D map and gameplay input: '+JSON.stringify(play));
 const startX=play.nav.player.x;
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
 await sleep(280);
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
 const moved=await read("window.__sculptNavProbe().player.x");
 if(!(Math.abs(moved-startX)>2))
   throw Error('Native Jouer hero does not move through authoritative collision engine: '+JSON.stringify({startX,moved}));
 await read("document.querySelector('#play-menu-button').click()");
 let afterMenu;
 for(let i=0;i<50;i++){
   afterMenu=await read("(()=>({url:location.pathname,continueEnabled:!document.querySelector('#play-continue')?.disabled,checkpoint:localStorage.getItem('gensrpg.exploration.play.navigation.v1')}))()");
   if(afterMenu?.url.endsWith('/play.html')&&afterMenu.continueEnabled)break;
   await sleep(250);
 }
 if(!afterMenu?.continueEnabled)throw Error('Jouer menu did not save navigation checkpoint: '+JSON.stringify(afterMenu));
 const checkpoint=JSON.parse(afterMenu.checkpoint);
 if(Math.abs(checkpoint.x-moved)>2||checkpoint.currentAreaId!=='area-principale')
   throw Error('Jouer checkpoint does not match real hero and WorldArea: '+JSON.stringify(checkpoint));
 await read("document.querySelector('#play-continue').click()");
 let resumed;
 for(let i=0;i<70;i++){
   resumed=await read("(()=>({play:window.__sculptPlayProbe?.(),nav:window.__sculptNavProbe?.()}))()");
   if(resumed?.play?.active&&resumed.nav?.player)break;
   await sleep(250);
 }
 if(!resumed?.play?.active||Math.abs(resumed.nav.player.x-checkpoint.x)>1)
   throw Error('Jouer continue did not resume saved world position: '+JSON.stringify({checkpoint,resumed}));
 // GenSRPG's consumer owns New Game: create the scoped navigation only via
 // the public Exploration API, never by clicking Lab New Game.
 const legacyCheckpoint=await read("localStorage.getItem('gensrpg.exploration.play.navigation.v1')");
 const createdScoped=await read("(async()=>{const [{createNewExplorationPlay},{openWorldDocumentReleaseAccessV1}]=await Promise.all([import('/src/play/exploration-play-session.js'),import('/src/storage/world-document-release-access-v1.js')]);const world=await (await openWorldDocumentReleaseAccessV1()).readDraft();return createNewExplorationPlay(localStorage,world,{sessionId:'ci-adventure-a'}).sessionId;})()");
 if(createdScoped!=='ci-adventure-a')throw Error('Official Exploration scoped creation failed');
 await send('Page.navigate',{url:new URL('./play.html?adventureSession=ci-adventure-a',url).href});
 let scopedMenu;
 for(let i=0;i<55;i++){
   scopedMenu=await read("(()=>({newDisabled:document.querySelector('#play-new')?.disabled,newHidden:document.querySelector('#play-new')?.hidden,newRendered:(()=>{const b=document.querySelector('#play-new');return !!b?.getClientRects().length&&getComputedStyle(b).display!=='none'})(),continueEnabled:!document.querySelector('#play-continue')?.disabled,session:new URL(location.href).searchParams.get('adventureSession')}))()");
   if(scopedMenu?.newDisabled&&scopedMenu.newHidden&&scopedMenu.continueEnabled)break;
   await sleep(250);
 }
 if(!scopedMenu?.newDisabled||!scopedMenu.newHidden||scopedMenu.newRendered||!scopedMenu.continueEnabled||scopedMenu.session!=='ci-adventure-a')
   throw Error('Native GenSRPG scoped menu allowed a duplicate new game: '+JSON.stringify(scopedMenu));
 await read("document.querySelector('#play-continue').click()");
 let scopedPlay;
 for(let i=0;i<90;i++){
   scopedPlay=await read("(()=>({play:window.__sculptPlayProbe?.(),session:new URL(location.href).searchParams.get('adventureSession'),publishedCount:window.__sculptEncounterProbe?.().playPublishedCount}))()");
   if(scopedPlay?.play?.active&&scopedPlay.play.playing)break;
   await sleep(250);
 }
 if(!scopedPlay?.play?.active||scopedPlay.session!=='ci-adventure-a'||scopedPlay.publishedCount!==0)
   throw Error('GenSRPG-scoped game did not open the real native Canvas: '+JSON.stringify(scopedPlay));
 await read("document.querySelector('#play-menu-button').click()");
 let scopedAfter;
 for(let i=0;i<50;i++){
   scopedAfter=await read("(()=>({menu:location.pathname.endsWith('/play.html'),session:new URL(location.href).searchParams.get('adventureSession'),continueEnabled:!document.querySelector('#play-continue')?.disabled,checkpoint:localStorage.getItem('gensrpg.exploration.play.navigation.v1:ci-adventure-a')}))()");
   if(scopedAfter?.menu&&scopedAfter.continueEnabled)break;
   await sleep(250);
 }
 if(!scopedAfter?.continueEnabled||scopedAfter.session!=='ci-adventure-a'||
    JSON.parse(scopedAfter.checkpoint||'null')?.sessionId!=='ci-adventure-a')
   throw Error('Scoped native Jouer lost its session on Menu/Save: '+JSON.stringify(scopedAfter));
 if(await read("localStorage.getItem('gensrpg.exploration.play.navigation.v1')")!==legacyCheckpoint)
   throw Error('GenSRPG-scoped session overwrote the standalone native Jouer save');
 await send('Page.navigate',{url:new URL('./play.html?adventureSession=ci-adventure-b',url).href});
 let secondMenu;
 for(let i=0;i<55;i++){
   secondMenu=await read("(()=>({newDisabled:document.querySelector('#play-new')?.disabled,continueDisabled:document.querySelector('#play-continue')?.disabled}))()");
   if(secondMenu?.newDisabled&&secondMenu.continueDisabled)break;
   await sleep(250);
 }
 if(!secondMenu?.newDisabled||!secondMenu.continueDisabled)
   throw Error('Second GenSRPG AdventureSession inherited the first checkpoint: '+JSON.stringify(secondMenu));
 await send('Page.navigate',{url:new URL('./play.html?adventureSession=ci-adventure-a',url).href});
 let resumedMenu;
 for(let i=0;i<55;i++){
   resumedMenu=await read("(()=>({continueEnabled:!document.querySelector('#play-continue')?.disabled}))()");
   if(resumedMenu?.continueEnabled)break;
   await sleep(250);
 }
 if(!resumedMenu?.continueEnabled)throw Error('First scoped session cannot resume');
 await read("document.querySelector('#play-continue').click()");
 let resumedScoped;
 // On a busy CI runner the Play page can finish loading AFTER the scoped
 // menu has accepted Continue. Require the real active Sculpt engine rather
 // than a menu transition, and retain diagnostic evidence if it never boots.
 for(let i=0;i<160;i++){
   resumedScoped=await read("(()=>({play:window.__sculptPlayProbe?.(),session:new URL(location.href).searchParams.get('adventureSession'),path:location.pathname,error:document.querySelector('#play-start-error-message')?.textContent,ready:document.readyState}))()");
   if(resumedScoped?.play?.active&&resumedScoped.play.playing)break;
   if(resumedScoped?.error?.trim())break;
   await sleep(250);
 }
 if(!resumedScoped?.play?.active||!resumedScoped.play.playing||
    resumedScoped.session!=='ci-adventure-a')
   throw Error('Real Sculpt engine did not resume the correct GenSRPG session: '+JSON.stringify(resumedScoped));
 console.log('GREEN scoped GenSRPG AdventureSession: native Canvas, isolated checkpoints, menu and resume');
 const savedDocument=await read(`(async()=>{const [{openWorldDocumentReleaseAccessV1},{serializeWorldBuilderDraft}]=await Promise.all([import('/src/storage/world-document-release-access-v1.js'),import('/src/builder/world-builder-draft.js')]);const access=await openWorldDocumentReleaseAccessV1();if(!access.durable)throw Error('Jouer lost the durable release owner');return serializeWorldBuilderDraft(await access.readDraft());})()`);
 if(await read(`localStorage.getItem(${JSON.stringify(WORLD_ASSEMBLER_DRAFT_KEY)})`)!==legacyBeforePlay)throw Error('Gameplay mutated the retained legacy WorldDocument');
 if(savedDocument!==gameWorld)throw Error('Gameplay changed World Builder canonical document unexpectedly');
 console.log('GREEN native Jouer/Continuer: same 2.5D rendered map, collision, checkpoint, no editor');
 console.log('GREEN native 2.5D immutable checked-out source compositor and World Builder entry '+
   JSON.stringify({sha,...pixels,screenshotProof,errorCount:issues.length}));

 // Actual Canvas pixels from the SAME renderer and visibility mask used in
 // editor and Jouer, with both flat/native and full organic relief paths.
 const organicWaterProof=await read(`(async()=>{
   const {createSculptTerrain}=await import('/src/world/sculpt-height-model.js');
   const {drawSculptTerrain,drawSculptLivingWaterLayer,SCULPT_TILE}=await import('/src/render/sculpt-height-renderer.js');
   const {loadAnimatedSurfaceAtlas}=await import('/src/render/animated-surface-sprites-v1.js');
   const {resolveSculptCliffHDUrl}=await import('/src/render/sculpt-cliff-hd.js');
   if(!await loadAnimatedSurfaceAtlas('water.clear_blue',()=>new Image()))throw Error('Canonical water atlas failed to load');
   const rock=new Image();rock.src=resolveSculptCliffHDUrl();await rock.decode();
   const W=16,H=16,waterLevels=Array(W*H).fill(-1);
   for(const [x,y] of [[3,4],[4,4],[3,5]])waterLevels[y*W+x]=3;
   const settings={amount:.5,organic:0};
   const canvas=()=>{const c=document.createElement('canvas');c.width=512;c.height=512;return c;};
   const pixel=(c,x,y)=>Array.from(c.getContext('2d').getImageData(x,y,1,1).data);
   const make=(hill,organic)=>{
     const levels=Array(W*H).fill(2);
     if(hill)for(let y=11;y<14;y++)for(let x=11;x<14;x++)levels[y*W+x]=5;
     const terrain=createSculptTerrain({width:W,height:H,levels,waterLevels});
     const base=canvas(),mask=canvas();
     const result=drawSculptTerrain(base.getContext('2d'),{
       terrain,material:{assets:{base:null},render:{baseColor:'#557733'}},cliffHD:rock,
       overlays:{water:{visible:true,living:true,material:{id:'water.clear_blue',render:{waterColor:'#2288bb'}}}},
       waterMask:mask.getContext('2d'),drawOuterSouthRim:false,organicReliefPreview:organic?settings:null});
     const animate=foamPct=>{const c=canvas(),ctx=c.getContext('2d');drawSculptLivingWaterLayer(ctx,{terrain,foamPct,timeSeconds:0,organicReliefPreview:organic?settings:null});
       ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);return c;};
     return {result,base,mask,animate};
   };
   const x=4*28+3,y=5*21-3*18+2,fx=4*28+6,fy=5*21-3*18+5;
   const old=make(false,false),native=make(false,true),full=make(true,true);
   const check=o=>({mode:o.result.organicReliefMode,organic:o.result.organicWaterShore,
     corner:pixel(o.mask,x,y),convex:pixel(o.mask,3*28+3,4*21-3*18+2),
     dry:pixel(o.mask,4*28+24,5*21-3*18+17),
     static:pixel(o.base,x,y),animated:pixel(o.animate(0),x,y),
     noFoam:pixel(o.animate(0),fx,fy),foam:pixel(o.animate(100),fx,fy)});
   return {old:pixel(old.mask,x,y),native:check(native),full:check(full)};
 })()`);
 if(organicWaterProof.old[3]!==0||organicWaterProof.full.mode!=='full'||
    [organicWaterProof.native,organicWaterProof.full].some(p=>!p.organic||p.corner[3]<220||p.convex[3]>30||p.dry[3]>30||
      p.animated[3]<220||p.static[2]<=p.static[0]||p.foam[0]+p.foam[1]+p.foam[2]<=p.noFoam[0]+p.noFoam[1]+p.noFoam[2]))
   throw Error('Organic shoreline native pixel mismatch: '+JSON.stringify(organicWaterProof));
 console.log('GREEN organic water concave/convex mask + static/animated surface + diagonal foam, native and full',JSON.stringify(organicWaterProof));

 // Review artifact from the real compositor on an irregular lake and a
 // raised shore. No replacement art, no changes to the runtime or save data.
 const shorePreview=await read(`(async()=>{
   const {createSculptTerrain}=await import('/src/world/sculpt-height-model.js');
   const {drawSculptTerrain,drawSculptLivingWaterLayer}=await import('/src/render/sculpt-height-renderer.js');
   const {loadAnimatedSurfaceAtlas}=await import('/src/render/animated-surface-sprites-v1.js');
   const {resolveSculptCliffHDUrl}=await import('/src/render/sculpt-cliff-hd.js');
   if(!await loadAnimatedSurfaceAtlas('water.clear_blue'))throw Error('Water preview atlas missing');
   const load=async url=>{const img=new Image();img.src=url;await img.decode();return img;};
   const [rock,grass]=await Promise.all([load(resolveSculptCliffHDUrl()),load('/assets/exploration/materials/forest/surfaces/grass_forest_base_01.webp')]);
   const W=24,H=22,w=W*28,h=H*21+108,levels=Array(W*H).fill(2),waterLevels=Array(W*H).fill(-1);
   const spans=[[9,13],[7,14],[5,16],[5,17],[4,17],[4,18],[4,19],[5,19],[6,18],[6,16],[8,15],[9,13]];
   spans.forEach(([a,b],i)=>{for(let x=a;x<=b;x++)waterLevels[(i+5)*W+x]=3;});
   for(let y=2;y<=7;y++)for(let x=17;x<=21;x++)levels[y*W+x]=5;
   const terrain=createSculptTerrain({width:W,height:H,levels,waterLevels});
   const canvas=(cw=w,ch=h)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;return c;};
   const render=settings=>{
     const base=canvas(),mask=canvas(),animation=canvas();
     for(const c of [base,mask,animation])c.getContext('2d').translate(0,108);
     const args={terrain,texture:grass,material:{assets:{base:null},render:{baseColor:'#557733'}},cliffHD:rock,rockPalette:'granite',
       overlays:{water:{visible:true,living:true,material:{id:'water.clear_blue',render:{waterColor:'#2288bb'}}}},
       waterMask:mask.getContext('2d'),drawOuterSouthRim:false,organicReliefPreview:settings};
     drawSculptTerrain(base.getContext('2d'),args);
     const g=animation.getContext('2d');drawSculptLivingWaterLayer(g,{terrain,foamPct:60,timeSeconds:1.25,organicReliefPreview:settings});
     g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);
     const b=base.getContext('2d');b.setTransform(1,0,0,1,0,0);b.drawImage(animation,0,0);
     return base;
   };
   const old=render(null),organic=render({amount:.5,organic:.7});
   const out=canvas(w*2+36,h+60),g=out.getContext('2d');g.fillStyle='#19231d';g.fillRect(0,0,out.width,out.height);
   g.fillStyle='#ffffff';g.font='bold 20px sans-serif';g.fillText('AVANT — berges historiques',12,31);g.fillText('APRES — berges organiques',w+24,31);
   g.drawImage(old,12,48);g.drawImage(organic,w+24,48);
   return out.toDataURL('image/png');
 })()`);
 if(!shorePreview?.startsWith('data:image/png;base64,'))throw Error('Missing organic water preview PNG');
 await mkdir('artifacts',{recursive:true});
 await writeFile('artifacts/organic-water-shore-real-preview.png',Buffer.from(shorePreview.split(',')[1],'base64'));

 // Real native graphical import: file input, preview, storage, paint and reopen.
 await send('Page.navigate',{url:new URL('/sculpt-lab.html?rev=graphic-import-smoke',url).href});
 let graphicsReady=false;
 for(let i=0;i<100;i++){
   graphicsReady=await read("location.search.includes('graphic-import-smoke')&&typeof window.__sculptLabProbe==='function'&&!!document.querySelector('#graphic-library-import-form [data-graphic-import=mode]')");
   if(graphicsReady)break;
   await sleep(150);
 }
 if(!graphicsReady)throw Error('Native graphics import panel missing');
 const graphic=await read("(async()=>{\n const root=document.querySelector('#graphic-library-import-form');\n for(let p=root.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;\n const q=name=>root.querySelector('[data-graphic-import=\"'+name+'\"]');\n const pick=(el,value,event='change')=>{el.value=value;el.dispatchEvent(new Event(event,{bubbles:true}));};\n const until=async(predicate,label)=>{for(let i=0;i<120;i++){if(predicate())return;await new Promise(r=>setTimeout(r,50));}throw Error(label+': '+q('status').textContent);};\n const c=document.createElement('canvas');c.width=64;c.height=32;\n const ctx=c.getContext('2d');ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,32,32);ctx.fillStyle='#00ffff';ctx.fillRect(32,0,32,32);\n const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));\n const fixture=new File([blob],'ci-animated-ground.png',{type:'image/png'});\n pick(root.querySelector('[data-import-type]'),'material');\n pick(root.querySelector('[data-import-kind]'),'surface');\n root.querySelector('[data-import-label]').value='CI animation sol';\n async function upload(){\n  pick(q('mode'),'sheet');pick(q('columns'),'2','input');pick(q('rows'),'1','input');pick(q('fps'),'4','input');\n  const dt=new DataTransfer();dt.items.add(fixture);q('file').files=dt.files;q('file').dispatchEvent(new Event('change',{bubbles:true}));\n  q('preview').click();await until(()=>!q('commit').disabled,'Real atlas preview not ready');\n  const preview=q('canvas');const rgba=Array.from(preview.getContext('2d').getImageData(16,16,1,1).data);\n  if(preview.hidden||preview.width!==32||preview.height!==32||rgba[3]!==255||rgba[2]!==255)throw Error('Atlas preview did not decode real frame: '+JSON.stringify(rgba));\n  q('commit').click();await until(()=>/Ressource (enregistrée|déjà présente)/.test(q('status').textContent),'Native import commit failed');\n  return q('status').textContent;\n }\n const first=await upload(),second=await upload();\n const {createUserMaterialStore}=await import('/src/storage/user-material-store.js');\n const records=(await createUserMaterialStore().list()).filter(r=>r.label==='CI animation sol');\n if(records.length!==1)throw Error('Duplicate or missing native material: '+records.length);\n const r=records[0],select=document.querySelector('#material');\n await until(()=>[...select.options].some(o=>o.value===r.id),'Imported material missing from real palette');\n document.querySelector('#flat').click();pick(select,r.id);\n await until(()=>window.__sculptLabProbe().materialId===r.id,'Native ground selection failed');\n let magenta=0,cyan=0;\n for(let i=0;i<20;i++){\n  await new Promise(ok=>setTimeout(ok,90));\n  const cv=document.querySelector('#sculpt-canvas'),px=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;\n  let m=0,c=0;for(let k=0;k<px.length;k+=32){if(px[k]>100&&px[k+2]>100&&px[k+1]<px[k]*.55)m++;if(px[k+1]>100&&px[k+2]>100&&px[k]<px[k+1]*.55)c++;}\n  magenta=Math.max(magenta,m);cyan=Math.max(cyan,c);if(magenta>20&&cyan>20)break;\n }\n document.querySelector('#scene-export').click();const scene=document.querySelector('#json').value;\n return {id:r.id,first,second,frames:r.animation?.frames,fps:r.animation?.fps,pixels:{magenta,cyan},scene,base:JSON.parse(scene).surface?.baseMaterialId};\n})()");
 if(!graphic.first.includes('enregistrée')||!graphic.second.includes('déjà présente')||graphic.frames!==2||graphic.fps!==4||
    graphic.base!==graphic.id||graphic.pixels.magenta<=20||graphic.pixels.cyan<=20)
   throw Error('Imported animated material not painted/exported by native Sculpt: '+JSON.stringify({...graphic,scene:undefined}));
 await send('Page.navigate',{url:new URL('/sculpt-lab.html?rev=graphic-import-reopen',url).href});
 let graphicReload=false;
 for(let i=0;i<100;i++){
   graphicReload=await read("location.search.includes('graphic-import-reopen')&&[...document.querySelectorAll('#material option')].some(o=>o.value==="+JSON.stringify(graphic.id)+")");
   if(graphicReload)break;
   await sleep(150);
 }
 if(!graphicReload)throw Error('Imported graphics missing after reopening Chromium page');
 const restored=await read("(async(scene)=>{\n document.querySelector('#json').value=scene;document.querySelector('#import').click();\n await new Promise(ok=>setTimeout(ok,200));document.querySelector('#scene-export').click();\n const exported=JSON.parse(document.querySelector('#json').value);\n return {selected:window.__sculptLabProbe().materialId,base:exported.surface?.baseMaterialId};\n})("+JSON.stringify(graphic.scene)+")");
 if(restored.selected!==graphic.id||restored.base!==graphic.id)
   throw Error('Native graphic scene roundtrip lost stored material identity: '+JSON.stringify(restored));
 console.log('GREEN imported animated surface: browser file, atlas preview, IndexedDB deduplication, real pixels and scene reopen',JSON.stringify({id:graphic.id,frames:graphic.frames,pixels:graphic.pixels}));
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
