import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {createNewExplorationPlay,saveExplorationPlayPosition,readExplorationPlay,playWorldFingerprint,explorationPlayNavigationKey} from '../src/play/exploration-play-session.js';
import {resolveScopedPlayWorldV1} from '../src/play/exploration-play-world-resolution-v1.js';
import {readScopedAdventurePublishedEncountersV1,adventurePublishedEncounterStorageKeyV1} from '../src/encounters/adventure-published-encounters-v1.js';
import {readScopedAdventurePlayingPartyV1,adventurePlayingPartyStorageKeyV1} from '../src/encounters/adventure-playing-party-v1.js';
import {createExplorationUniverseWorkspaceStorageV1} from '../src/storage/exploration-universe-workspace-storage-v1.js';
import {readFileSync} from 'node:fs';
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

test('native combat bridge authorizes the bound play world even when the editor has another active world',async()=>{
 const code=readFileSync(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
 const body=code.slice(code.indexOf('async function readAdventureCombatParty('),code.indexOf('async function launch()'));
 const execute=new Function('window','encounterSessionId','loadModule',body.replace(/import\(/g,'loadModule(')+';return readAdventureCombatParty;');
 for(const universeId of [null,'unv_test1234']){
  const rows=new Map(),localStorage={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,String(v)),key:i=>[...rows.keys()][i]??null,get length(){return rows.size;}};
  const s=universeId===null?localStorage:createExplorationUniverseWorkspaceStorageV1(localStorage,universeId);
  const a=archive(),sessionStorage=storage(),v1=world(),foreign={...v1,id:'other-world'},sessionId='game-a',combatSha='a'.repeat(40);
  await resolveScopedPlayWorldV1({storage:s,archive:a,universeId,sessionId,worldId:v1.id,mode:'new',loadCandidates:async()=>[v1]});
  createNewExplorationPlay(s,v1,{sessionId});
  const checkpointBefore=s.getItem(explorationPlayNavigationKey(sessionId));
  const grant={schema:'gensrpg.capture.v2.published-encounters.v1',version:1,sessionId,worldId:v1.id,combatSha,allowedCreatureIds:['gorice','lumilo']};
  const party={schema:'gensrpg.capture.v2.active-party.v1',version:1,sessionId,worldId:v1.id,combatSha,partyRef:'adventure-party:'+sessionId,active:{instanceId:'member-a',speciesId:'lumilo',level:5,hp:null}};
  const grantKey=adventurePublishedEncounterStorageKeyV1(sessionId),partyKey=adventurePlayingPartyStorageKeyV1(sessionId);
  sessionStorage.setItem(grantKey,JSON.stringify(grant));sessionStorage.setItem(partyKey,JSON.stringify(party));
  const modules={
   'exploration-play-world-resolution-v1.js':{resolveScopedPlayWorldV1:options=>resolveScopedPlayWorldV1({...options,archive:a})},
   'exploration-universe-workspace-storage-v1.js':{createExplorationUniverseWorkspaceStorageV1},
   'adventure-published-encounters-v1.js':{readScopedAdventurePublishedEncountersV1},
   'adventure-playing-party-v1.js':{readScopedAdventurePlayingPartyV1},
   'world-document-release-access-v1.js':{openWorldDocumentReleaseAccessV1:async()=>({durable:true,readDraft:async()=>foreign})}
  };
  assert.throws(()=>readScopedAdventurePublishedEncountersV1({storage:sessionStorage,sessionId,worldId:foreign.id,authorSha:combatSha,engineSha:combatSha}),/world mismatch/);
  const loaded=[];
  const launch=execute({localStorage,sessionStorage},sessionId,async path=>{const key=path.split('/').at(-1);loaded.push(key);assert.ok(modules[key]);return modules[key];});
  const handoff={snapshot:{opponents:[{creatureId:'gorice'}],player:{partyRef:party.partyRef}}},bundle={authorSha:combatSha,engineSha:combatSha};
  const result=await launch(handoff,bundle,universeId);
  assert.equal(result.worldId,v1.id);assert.equal(result.active.hp,null);
  assert.ok(!loaded.includes('world-document-release-access-v1.js'));
  assert.equal(s.getItem(explorationPlayNavigationKey(sessionId)),checkpointBefore);
  assert.equal(sessionStorage.getItem(partyKey),JSON.stringify(party));
  sessionStorage.setItem(grantKey,JSON.stringify({...grant,worldId:foreign.id}));
  await assert.rejects(launch(handoff,bundle,universeId),/world mismatch/);
  sessionStorage.setItem(grantKey,JSON.stringify(grant));
  await assert.rejects(launch({...handoff,snapshot:{...handoff.snapshot,opponents:[{creatureId:'unpublished'}]}},bundle,universeId),/Bestiaire/);
  const missing=execute({localStorage,sessionStorage},'missing-game',async path=>modules[path.split('/').at(-1)]);
  await assert.rejects(missing(handoff,bundle,universeId),/Checkpoint/);
 }
});
