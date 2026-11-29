import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {createNewExplorationPlay,saveExplorationPlayPosition,readExplorationPlay,playWorldFingerprint,explorationPlayNavigationKey} from '../src/play/exploration-play-session.js';
import {resolveScopedPlayWorldV1} from '../src/play/exploration-play-world-resolution-v1.js';
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
function archive(){
 const rows=new Map();
 return {read:async scope=>rows.get(JSON.stringify(scope))??null,bind:async(scope,doc,{expectedFingerprint}={})=>{
  const fingerprint=playWorldFingerprint(doc);
  assert.ok(!expectedFingerprint||expectedFingerprint===fingerprint);
  const key=JSON.stringify(scope);
  assert.equal(rows.has(key),false);
  const row={document:structuredClone(doc),worldId:doc.id,fingerprint};
  rows.set(key,row);return row;
 }};
}
const world=()=>createBlankWorldBuilderDraft({id:'Monde_alpha',width:36*28,height:24*21});
const edit=doc=>({...doc,areas:doc.areas.map(a=>({...a,label:'Version modifiée'}))});
test('new game binds then resume ignores changed author library and preserves exact coordinates',async()=>{
 const a=archive(),s=storage(),v1=world(),v2=edit(v1);
 const options={sessionId:'adventure-a'};
 const base={storage:s,archive:a,...options,worldId:v1.id};
 const first=await resolveScopedPlayWorldV1({...base,mode:'new',loadCandidates:async()=>[v1]});
 createNewExplorationPlay(s,first,options);
 saveExplorationPlayPosition(s,first,{currentAreaId:first.initialAreaId,x:200,y:180},options);
 const before=s.getItem(explorationPlayNavigationKey(options.sessionId));
 const resumed=await resolveScopedPlayWorldV1({...base,loadCandidates:async()=>{throw Error('author library must not be read');}});
 assert.equal(playWorldFingerprint(resumed),playWorldFingerprint(v1));
 assert.notEqual(playWorldFingerprint(resumed),playWorldFingerprint(v2));
 assert.equal(readExplorationPlay(s,resumed,options).x,200);
 assert.equal(s.getItem(explorationPlayNavigationKey(options.sessionId)),before);
 const fresh=await resolveScopedPlayWorldV1({...base,sessionId:'adventure-b',mode:'new',loadCandidates:async()=>[v2]});
 assert.equal(playWorldFingerprint(fresh),playWorldFingerprint(v2));
});
test('legacy adoption accepts only exact fingerprint and valid saved position; never rewrites checkpoint',async()=>{
 const a=archive(),s=storage(),v1=world(),v2=edit(v1),options={sessionId:'legacy-a'};
 createNewExplorationPlay(s,v1,options);
 const key=explorationPlayNavigationKey(options.sessionId),before=s.getItem(key);
 const base={storage:s,archive:a,...options};
 await assert.rejects(resolveScopedPlayWorldV1({...base,loadCandidates:async()=>[v2]}),/historique/);
 assert.equal(s.getItem(key),before);
 assert.equal(await a.read({universeId:null,...options}),null);
 const doc=await resolveScopedPlayWorldV1({...base,loadCandidates:async()=>[v2,v1]});
 assert.equal(playWorldFingerprint(doc),playWorldFingerprint(v1));
 assert.equal(s.getItem(key),before);
});
test('wrong world, missing checkpoint and bad session are rejected before binding',async()=>{
 const a=archive(),s=storage(),v1=world(),options={sessionId:'legacy-a'};
 const base={storage:s,archive:a,...options,loadCandidates:async()=>[v1]};
 await assert.rejects(resolveScopedPlayWorldV1(base),/introuvable/);
 createNewExplorationPlay(s,v1,options);
 await assert.rejects(resolveScopedPlayWorldV1({...base,worldId:'foreign'}),/incompatible/);
 const key=explorationPlayNavigationKey(options.sessionId);
 const before=JSON.parse(s.getItem(key));
 s.setItem(key,JSON.stringify({...before,sessionId:'another'}));
 await assert.rejects(resolveScopedPlayWorldV1(base),/incompatible/);
 assert.equal(await a.read({universeId:null,...options}),null);
});

test('legacy unscoped navigation is adopted only after exact revision validation',async()=>{
 const a=archive(),s=storage(),legacy=storage(),v1=world(),v2=edit(v1),options={sessionId:'legacy-universe'};
 createNewExplorationPlay(legacy,v1,options);
 saveExplorationPlayPosition(legacy,v1,{currentAreaId:v1.initialAreaId,x:200,y:180},options);
 const key=explorationPlayNavigationKey(options.sessionId),before=legacy.getItem(key);
 const base={storage:s,legacyStorage:legacy,archive:a,universeId:'unv_test1234',...options};
 await assert.rejects(resolveScopedPlayWorldV1({...base,loadCandidates:async()=>[v2]}),/historique/);
 assert.equal(s.getItem(key),null);
 const recovered=await resolveScopedPlayWorldV1({...base,loadCandidates:async()=>[v2,v1]});
 assert.equal(readExplorationPlay(s,recovered,options).x,200);
 assert.equal(legacy.getItem(key),before);
 assert.equal(s.getItem(key),before);
});
