import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withSculptReadinessDeadlineV1} from '../src/play/sculpt-play-visual-readiness-v1.js';

test('unresolved image readiness releases the transition and aborts late work',async()=>{
 let signal;
 await assert.rejects(withSculptReadinessDeadlineV1(s=>{
  signal=s;return new Promise(()=>{});
 },{timeoutMs:10}),/délai dépassé/);
 assert.equal(signal.aborted,true);
 assert.throws(()=>signal.throwIfAborted(),/délai dépassé/);
});
test('default readiness deadline is 60 seconds, not 15',async t=>{
 const realSetTimeout=globalThis.setTimeout;
 const delays=[];
 t.mock.method(globalThis,'setTimeout',(fn,ms,...args)=>{
  delays.push(ms);return realSetTimeout(fn,ms,...args);
 });
 assert.equal(await withSculptReadinessDeadlineV1(()=>42),42);
 assert.deepEqual(delays,[60000]);
});
test('successful readiness returns the native result without aborting',async()=>{
 let signal;
 const result=await withSculptReadinessDeadlineV1(s=>{signal=s;return 42;});
 assert.equal(result,42);assert.equal(signal.aborted,false);
});
test('failed image readiness preserves the original error',async()=>{
 await assert.rejects(withSculptReadinessDeadlineV1(()=>Promise.reject(Error('HTTP 503'))),/HTTP 503/);
});
test('portal checkpoints are ordered and pagehide cannot persist an incomplete arrival',()=>{
 const main=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 const portal=main.slice(main.indexOf('async function traverseSculptWorldPortal('),main.indexOf('function persistPlayNavigationCheckpoint('));
 const source=portal.indexOf('persistPlayNavigationCheckpoint(source)');
 const ready=portal.indexOf('await withSculptReadinessDeadlineV1(awaitSculptPlayArtReady)');
 const arrival=portal.indexOf('persistPlayNavigationCheckpoint({areaId:');
 assert.ok(source>=0&&source<ready&&ready<arrival);
 assert.match(portal,/mountWorldSculptArea\(source.areaId,source.scene\)/);
 assert.match(portal,/navActor.x=source.x;navActor.y=source.y/);
 assert.match(main,/if\(sculptPortalLoading&&!explicit\)return false/);
 assert.match(portal,/finally\{[\s\S]*sculptPortalLoading=false/);
});
