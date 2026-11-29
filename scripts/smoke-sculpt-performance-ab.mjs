// Real Chromium gate for the isolated sculptable heightfield lab, without a separate engine.
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {checkSculptMotionPerf} from './check-sculpt-motion-perf.mjs';

import {buildLivingWaterAtlases} from './build-living-water-atlases.mjs';
const root = process.cwd();
const baselineSha='e0e0e7380dad378707e817b0eb56384b88a795bf';
const git=(args)=>{const r=spawnSync('git',args,{cwd:root,maxBuffer:64*1024*1024});if(r.status!==0)throw Error('git '+args.join(' ')+': '+r.stderr);return r.stdout;};
// Exact tree-to-tree diff works with shallow checkouts; no history or duplicate asset tree needed.
git(['cat-file','-e',baselineSha+'^{commit}']);
const changed=new Set(git(['diff','--name-only',baselineSha,'HEAD']).toString().trim().split('\n').filter(Boolean));
const basePaths=new Set(git(['ls-tree','-r','--name-only',baselineSha]).toString().trim().split('\n'));
const oldFiles=new Map();
const gpuMode=process.env.SCULPT_AUDIT_GPU==='normal'?'normal':'software';
buildLivingWaterAtlases(root);
const roadAssets=spawnSync('python3',['scripts/import-road-borders-v1.py','--install'],{cwd:root,encoding:'utf8'});
if(roadAssets.status!==0)throw Error('Road border build: '+roadAssets.stderr);
console.log(roadAssets.stdout.trim());
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const baseline=pathname.startsWith('/_audit_baseline/');
    const relative=(baseline?pathname.slice('/_audit_baseline/'.length):pathname.slice(1));
    const path=resolve(root,relative);
    if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    let bytes;
    if(baseline&&changed.has(relative)){
      if(!basePaths.has(relative)){res.writeHead(404).end();return;}
      if(!oldFiles.has(relative))oldFiles.set(relative,git(['show',baselineSha+':'+relative]));
      bytes=oldFiles.get(relative);
    }else bytes=await readFile(path);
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
  chrome=spawn(chromePath,['--headless=new','--no-sandbox',...(gpuMode==='software'?['--disable-gpu']:[]),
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

  // Page commands use the same CDP target as Runtime.evaluate.
  const send=(method,params={})=>new Promise((done,fail)=>{
    const id=++seq;const watchdog=setTimeout(()=>{pending.delete(id);fail(Error('CDP '+method+' timed out'));},60000);
    pending.set(id,packet=>{clearTimeout(watchdog);done(packet);});
    socket.send(JSON.stringify({id,method,params}));
  });
  // CDP can attach to the target before its first HTTP document commits.
  // Wait for the actual same-origin native editor, not just its tab URL,
  // before the shared audit clears the disposable session handoff.
  let boot=false;
  for(let i=0;i<120&&!boot;i++){
    await sleep(120);
    try{boot=await run(`location.origin===${JSON.stringify(new URL(url).origin)} && typeof __sculptLabProbe==='function' && !!document.querySelector('#navigation-toggle')`);}catch{}
  }
  if(!boot)throw Error('Performance audit initial native editor did not boot');
  const revision=git(['rev-parse','HEAD']).toString().trim();
  const version=await(await fetch('http://127.0.0.1:'+port+'/json/version')).json();
  // GPU status is reported, not inferred from the absence of --disable-gpu.
  const browserSocket=new WebSocket(version.webSocketDebuggerUrl);
  let gpu=null;
  try{
    await new Promise((ok,fail)=>{browserSocket.addEventListener('open',ok,{once:true});browserSocket.addEventListener('error',fail,{once:true});});
    gpu=await new Promise((ok,fail)=>{const timer=setTimeout(()=>fail(Error('GPU info timeout')),10000);
      browserSocket.addEventListener('message',event=>{const p=JSON.parse(event.data);if(p.id===1){clearTimeout(timer);ok(p.result?.gpu??null);}});
      browserSocket.send(JSON.stringify({id:1,method:'SystemInfo.getInfo'}));});
  }finally{browserSocket.close();}
  console.log('MOTION_AB_ENV '+JSON.stringify({baselineSha,revision,gpuMode,browser:version.Browser,gpu:{devices:gpu?.devices,featureStatus:gpu?.featureStatus}}));
  const baseUrl=new URL('/_audit_baseline/sculpt-lab.html',url).href;
  const results=[];
  // Same machine and Chromium process. Alternate order to reduce warming bias.
  // All scenarios preserve the existing image quality, zoom and native input.
  const cases=[[false,true,420,1,1,false],[true,true,420,1,1,false],[false,true,420,2,1,false],[true,true,420,2,1,false],[false,true,900,2,2,false],[true,true,900,2,2,false]];
  for(let i=0;i<cases.length;i++){
    const pair={case:cases[i]};
    for(const baseline of i%2?[false,true]:[true,false]){
      const label=baseline?'baseline':'candidate';
      const [result]=await checkSculptMotionPerf({send,run,sleep,url:baseline?baseUrl:url,cases:[cases[i]],baseline,label,profileEnabled:false,collisionEnabled:false,chunkOn:baseline});
      pair[label]=result;
    }
    const [portion]=await checkSculptMotionPerf({send,run,sleep,url,cases:[cases[i]],label:'window',profileEnabled:false,collisionEnabled:false,chunkOn:true,windowOn:true});
    pair.portions=portion;
    results.push(pair);
    console.log('MOTION_AB_PAIR '+JSON.stringify(pair));
  }
  console.log('MOTION_AB_COMPLETE '+JSON.stringify({baselineSha,revision,gpuMode,results}));
  await mkdir(resolve(root,'artifacts'),{recursive:true});
  await writeFile(resolve(root,'artifacts','motion-ab-'+gpuMode+'.json'),JSON.stringify({baselineSha,revision,gpuMode,gpu:{devices:gpu?.devices,featureStatus:gpu?.featureStatus},results},null,2));
}finally{
  socket?.close();
  if(chrome&&chrome.exitCode===null&&chrome.signalCode===null){
    const exited=once(chrome,'exit');chrome.kill('SIGKILL');await exited;
  }
  server.close();
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
