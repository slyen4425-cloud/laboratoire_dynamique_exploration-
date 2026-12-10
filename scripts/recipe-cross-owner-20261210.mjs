// Isolated cross-owner recipe. Never a production runtime dependency.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createCaptureEncounterSnapshot} from '../src/encounters/capture-encounter-contract.js';
import {normalizeMapActorNpcSettingsV1} from '../src/actors/map-actor-npc-settings-v1.js';
import {createCombatHandoffEnvelope,attachCombatResult,saveCombatHandoff,readCombatHandoff,consumeCombatResult} from '../src/encounters/combat-handoff-store.js';
import {createCaptureCombatResult} from '../src/encounters/capture-combat-result-contract.js';
import {applyNativeArenaPresentationAnchorsV1} from '../src/encounters/combat-arena-presentation-bridge-v1.js';
import {demoPresentationAssets} from '../recipe-combat/examples/dom-demo/demo-assets.js';
import {OFFICIAL_ARENA_PACK_20261208} from '../recipe-combat/src/assets/official-arena-pack-20261208.js';
import {ARENA_GROUND_ANCHOR_VARS_V1} from '../recipe-combat/src/assets/arena-ground-anchors-v1.js';
import {createAdventureSessionV1,createAdventureStoreV1,DEFAULT_ADVENTURE_RULES_V1,useAdventureXpStoneV1} from '../recipe-adventure/assets/gensrpg/capture-v2/adventure-contract-v1.mjs';
import {commitAdventureCombatResultV1} from '../recipe-adventure/assets/gensrpg/capture-v2/adventure-combat-commit-v1.mjs';
const pins={'recipe-combat':'4d15d1e2f14467c82e7a59d7c09c0dffd99392e7','recipe-adventure':'ba690b7bc6ca06cc08e32c00fb7c633266bc037f'};
for(const [cwd,sha] of Object.entries(pins))assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim(),sha);
const core=(file,name)=>{const context={};runInNewContext(readFileSync(new URL('../recipe-adventure/assets/gensrpg/core/'+file,import.meta.url),'utf8'),context);return context[name];};
const coreStorage=core('storage-v1.js','GensStorageV1'),progressionCore=core('progression-v1.js','GensProgressionV1');
const cards=[{id:'real-player',name:'Héros',level:1,skills:[{state:'ready'}]},{id:'real-wild',name:'Sauvage',level:2,skills:[{state:'ready'}]}];
const now='2026-12-10T17:36:00.000Z';
for(const outcome of ['victory','defeat','fled']){
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 const store=createAdventureStoreV1({storage,coreStorage});
 const sessionId=randomUUID(),instanceId=randomUUID(),encounterId=randomUUID(),returnToken=randomUUID();
 const fresh=createAdventureSessionV1({bestiaryCards:cards,starterId:'real-player',rules:DEFAULT_ADVENTURE_RULES_V1,ids:{sessionId,instanceId},now});
 store.create({...fresh,status:'playing',world:{mapRef:'real-world',position:null}});
 const npc=normalizeMapActorNpcSettingsV1({kind:'trainer',trainerRoster:[{creatureId:'real-wild',level:2}],trainerReward:{currency:0,items:[],xpStones:{quantity:3,xp:250}}});
 const snapshot=createCaptureEncounterSnapshot({encounterId,returnToken,source:'npc-trainer',playerPartyRef:'adventure-party:'+sessionId,trainerActorId:'xp-guard',opponents:npc.trainerRoster,trainerReward:npc.trainerReward,rulesetId:'capture.standard.1v1',areaId:'real-area',terrainFamilyId:'forest',elementId:'nature',combatArenaIds:['champion-feu-01']});
 const pending=createCombatHandoffEnvelope({snapshot,returnState:{areaId:'real-area',x:20,y:40,returnUrl:'https://example.test/return'}});
 saveCombatHandoff(storage,pending,{sessionId});
 const result=createCaptureCombatResult({encounterId,returnToken,outcome,partyState:{activeCreatureId:'real-player',hp:81}});
 saveCombatHandoff(storage,attachCombatResult(readCombatHandoff(storage,{sessionId}),result),{sessionId});
 const envelope=readCombatHandoff(storage,{sessionId});
 assert.deepEqual(envelope.snapshot.context.trainerReward.xpStones,{quantity:3,xp:250});
 assert.deepEqual(envelope.snapshot.context.combatArenaIds,['champion-feu-01']);
 assert.equal(consumeCombatResult(storage,{sessionId}),null);
 const commit=()=>commitAdventureCombatResultV1({store,envelope,bestiaryCards:cards,progressionCore,random:()=>0.42,now});
 const receipt=commit();assert.equal(receipt.persisted,true);assert.equal(receipt.applied,true);
 const stones=store.load().inventory.xpStones??[];
 assert.equal(stones.length,outcome==='victory'?3:0);
 assert.equal(commit().applied,false);
 assert.deepEqual(store.load().inventory.xpStones??[],stones);
 assert.ok(consumeCombatResult(storage,{sessionId,receipt}));assert.equal(readCombatHandoff(storage,{sessionId}),null);
 if(outcome==='victory'){
  assert.equal(new Set(stones.map(s=>s.sourceInstanceId)).size,3);
  assert.ok(stones.every(s=>s.sourceTrainerId==='xp-guard'&&s.xp===250));
  const before=store.load(),actionId=randomUUID();
  const used=useAdventureXpStoneV1({session:before,sourceInstanceId:stones[0].sourceInstanceId,instanceId,actionId,now,progressionCore});
  assert.equal(used.applied,true);assert.equal(used.session.party.active.xp,before.party.active.xp+250);assert.equal(used.session.inventory.xpStones.length,2);
  store.save(used.session);assert.equal(store.load().inventory.xpStones.length,2);
  assert.equal(useAdventureXpStoneV1({session:store.load(),sourceInstanceId:stones[0].sourceInstanceId,instanceId,actionId,now,progressionCore}).applied,false);
 }
 console.log('Cross-owner NPC reward + handoff + Adventure commit:',outcome);
}
const values=new Map(),arena={style:{setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)}};
const loadCombat=()=>import('../recipe-combat/src/assets/arena-ground-anchors-v1.js');
assert.equal(OFFICIAL_ARENA_PACK_20261208.length,25);
for(const entry of OFFICIAL_ARENA_PACK_20261208){
 const presentation=demoPresentationAssets.presentationForArena(entry.id);
 assert.equal(await applyNativeArenaPresentationAnchorsV1(arena,presentation,loadCombat),true);
 for(const [key,property] of Object.entries(ARENA_GROUND_ANCHOR_VARS_V1))assert.equal(values.get(property),entry.groundAnchors[key]+'%');
}
assert.equal(await applyNativeArenaPresentationAnchorsV1({style:arena.style},demoPresentationAssets.presentationForArena('forest'),()=>{throw Error('legacy pin must not import');}),false);
console.log('25 authored arena projections passed across the actual Exploration and Combat modules; legacy pin compatible.');
