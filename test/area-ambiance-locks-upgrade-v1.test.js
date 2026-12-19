import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldDocument} from '../src/world/world-document-model.js';
import {normalizeAreaLightingV1,resolveAreaLightingV1} from '../src/world/world-lighting-v1.js';
import {worldProgressionPlacementRefV1 as placed} from '../src/world/world-quest-progression-v1.js';
import {createTesterQuestLocksV1,testerGateHintV1} from '../src/play/tester-quest-locks-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';
import {carryQuestProgressionStateV1,newQuestProgressionStateV1} from '../src/world/quest-progression-v1.js';
import {createBlankWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {createNewExplorationPlay,saveExplorationPlayPosition,readExplorationPlay,playWorldFingerprint,explorationPlayNavigationKey} from '../src/play/exploration-play-session.js';
import {resolveScopedPlayWorldV1,inspectScopedPlayWorldUpgradeV1,upgradeScopedPlayWorldV1} from '../src/play/exploration-play-world-resolution-v1.js';

const area=(id,extra={})=>({id,width:1000,height:1000,spawns:[{id:'arrival',x:200,y:300}],...extra});
const guard=placed('actor','plain','guard');
const lockedWorld=(extra={})=>normalizeWorldDocument({id:'story',
 areas:[area('plain',{actors:[{id:'guard',actorDefinitionId:'npc.example',x:80,y:80,npc:{kind:'wild',name:'Gardien'}}]}),area('cave')],
 portals:[{id:'in',sourceAreaId:'plain',targetAreaId:'cave',targetSpawnId:'arrival',trigger:{kind:'point',x:500,y:500,radius:20}}],
 questProgression:{gates:[{id:'cavelock',targetKind:'area',targetId:'cave',trigger:'automatic',blockedMessage:'La grotte est gardée.',
  requires:{kind:'eventOccurred',eventKind:'victory',targetId:guard}}]},...extra});

test('a map keeps its own ambiance, others inherit the world settings',()=>{
 const world=normalizeWorldDocument({id:'w',lighting:{enabled:true,warmthPct:10},
  areas:[area('day'),area('night',{lighting:{enabled:true,warmthPct:0,shadowOpacityPct:60,fog:{enabled:true,intensityPct:80}}}),
   area('dark',{lighting:{enabled:false}})]});
 const [day,night,dark]=world.areas;
 assert.equal(Object.hasOwn(day,'lighting'),false);
 assert.equal(resolveAreaLightingV1(world,day).warmthPct,10);
 assert.equal(resolveAreaLightingV1(world,night).shadowOpacityPct,60);
 assert.equal(resolveAreaLightingV1(world,night).fog.intensityPct,80);
 // Explicit "everything off" on one map does not fall back to the world.
 assert.deepEqual(resolveAreaLightingV1(world,dark),{enabled:false});
 const again=normalizeWorldDocument(JSON.parse(JSON.stringify(world)));
 assert.deepEqual(again.areas.map(a=>a.lighting??null),world.areas.map(a=>a.lighting??null));
 assert.equal(normalizeAreaLightingV1(null),null);
});

test('Tester applies a map lock until the guardian is beaten',()=>{
 const world=lockedWorld(),locks=createTesterQuestLocksV1();
 const gate=locks.closedPortalGate(world,'in');
 assert.equal(gate.id,'cavelock');
 assert.match(testerGateHintV1(world,gate),/Bats Gardien/);
 assert.equal(locks.victory(world,'plain','someone-else'),true);
 assert.equal(locks.closedPortalGate(world,'in')?.id,'cavelock');
 assert.equal(locks.victory(world,'plain','guard'),true);
 assert.equal(locks.closedPortalGate(world,'in'),null);
 locks.reset();
 assert.equal(locks.closedPortalGate(world,'in')?.id,'cavelock');
 // Worlds without quests never block.
 assert.equal(locks.closedPortalGate(normalizeWorldDocument({id:'x',areas:[area('a')]}),'in'),null);
});

test('a saved game moving to a newer world keeps valid progress and counts guardians already beaten',()=>{
 const old={...newQuestProgressionStateV1(),openedGateIds:['removed'],eventIds:['e1'],facts:[{kind:'victory',targetId:'placed:gone'}],
  quests:[{id:'unknown',status:'active',progress:[0]}]};
 const world=lockedWorld(),owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'v2'});
 const {state,dropped}=carryQuestProgressionStateV1(owner.definition,old,[]);
 assert.deepEqual(dropped,{quests:1,gates:1,facts:1,pickups:0});
 assert.deepEqual(state.eventIds,['e1']);
 const session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'save-a',status:'playing',world:{mapRef:'story'},
  inventory:{currency:5,items:{}},rules:{loot:{items:[]}},wildVictories:[{areaId:'plain',actorId:'guard'}],
  questProgression:{worldFingerprint:'v1',revision:3,state:old,availability:null}};
 const moved=owner.adoptRevision({session,now:100});
 assert.equal(moved.session.questProgression.worldFingerprint,'v2');
 assert.ok(moved.session.questProgression.revision>3);
 // Guardian beaten before the lock existed: the lock opens at once.
 assert.deepEqual(moved.session.questProgression.state.openedGateIds,['cavelock']);
 const store={load:()=>structuredClone(moved.session),save(){}};
 assert.equal(owner.readConfirmed({store,now:101,eventId:'r'}).state.openedGateIds[0],'cavelock');
 const fresh=owner.adoptRevision({session:{...session,wildVictories:[]},now:100});
 assert.deepEqual(fresh.session.questProgression.state.openedGateIds,[]);
});

function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
function archive(){
 const rows=new Map();
 return {read:async scope=>rows.get(JSON.stringify(scope))??null,
  bind:async(scope,doc)=>{const row={document:structuredClone(doc),worldId:doc.id,fingerprint:playWorldFingerprint(doc)};rows.set(JSON.stringify(scope),row);return row;},
  rebind:async(scope,doc,{expectedFingerprint})=>{const key=JSON.stringify(scope);
   assert.equal(rows.get(key).fingerprint,expectedFingerprint);
   const row={document:structuredClone(doc),worldId:doc.id,fingerprint:playWorldFingerprint(doc)};rows.set(key,row);return row;}};
}
test('an existing game can move to the newer world revision only on request, keeping its exact position',async()=>{
 const a=archive(),s=storage(),options={sessionId:'adventure-a'};
 const v1=createBlankWorldBuilderDraft({id:'Monde_alpha',width:36*28,height:24*21});
 const v2={...v1,areas:v1.areas.map(x=>({...x,label:'Avec verrou'}))};
 const first=await resolveScopedPlayWorldV1({storage:s,archive:a,...options,worldId:v1.id,mode:'new',loadCandidates:async()=>[v1]});
 createNewExplorationPlay(s,first,options);
 saveExplorationPlayPosition(s,first,{currentAreaId:first.initialAreaId,x:200,y:180},options);
 const base={storage:s,archive:a,...options};
 assert.equal((await inspectScopedPlayWorldUpgradeV1({...base,candidate:v1})).available,false);
 const plan=await inspectScopedPlayWorldUpgradeV1({...base,candidate:v2});
 assert.equal(plan.available,true);
 // Inspecting writes nothing: resume still uses the original revision.
 assert.equal(playWorldFingerprint(await resolveScopedPlayWorldV1({...base,loadCandidates:async()=>[]})),playWorldFingerprint(v1));
 await assert.rejects(upgradeScopedPlayWorldV1({...base,candidate:v2,expectedFingerprint:'stale'}),/changé/);
 const done=await upgradeScopedPlayWorldV1({...base,candidate:v2,expectedFingerprint:plan.fromFingerprint});
 assert.equal(done.toFingerprint,playWorldFingerprint(v2));
 const resumed=await resolveScopedPlayWorldV1({...base,loadCandidates:async()=>[]});
 assert.equal(playWorldFingerprint(resumed),playWorldFingerprint(v2));
 const saved=readExplorationPlay(s,resumed,options);
 assert.equal(saved.x,200);assert.equal(saved.y,180);
 // A position that no longer exists is refused and nothing changes.
 const tiny=createBlankWorldBuilderDraft({id:'Monde_alpha',width:8*28,height:6*21});
 const refused=await inspectScopedPlayWorldUpgradeV1({...base,candidate:tiny});
 assert.equal(refused.available,false);
 assert.match(refused.reason,/position/);
 assert.equal(JSON.parse(s.getItem(explorationPlayNavigationKey('adventure-a'))).worldFingerprint,playWorldFingerprint(v2));
});

test('play client names the still-closed lock of a passage for the banner hint',async()=>{
 const {createQuestProgressionClientV1}=await import('../src/play/quest-progression-client-v1.js');
 const world=lockedWorld(),client=createQuestProgressionClientV1({world,sessionId:'s',worldFingerprint:'f'});
 assert.equal(client.blockedGate('in'),null); // No confirmed save yet: nothing to name.
 assert.equal(client.accept({schema:'gensrpg.capture.v2.quest-progression.snapshot.v1',sessionId:'s',worldId:'story',worldFingerprint:'f',
  revision:1,now:1,state:newQuestProgressionStateV1()}),true);
 assert.equal(client.blockedGate('in').id,'cavelock');
 assert.match(testerGateHintV1(world,client.blockedGate('in')),/Bats Gardien/);
});
