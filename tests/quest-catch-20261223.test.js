import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestLabFixtureV1} from '../src/play/quest-lab-fixture-v1.js';
import {quickQuestChoicesV1,appendQuickQuestV1,quickQuestTargetsV1} from '../src/builder/world-quick-quest-v1.js';
import {newQuestProgressionStateV1,questCatchStepV1} from '../src/world/quest-progression-v1.js';
import {worldProgressionPlacementRefV1,projectWorldQuestAreaV1,compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';

const ref=id=>worldProgressionPlacementRefV1('actor','ferme',id);
const hen=(id,x)=>({id,actorDefinitionId:'poule',x,y:100,npc:{kind:'wild',name:'Poule',movement:{mode:'wander',radius:90}}});
const makeWorld=respawn=>({id:'monde',portals:[],areas:[{id:'ferme',objects:[],actors:[
  {id:'fermier',npc:{kind:'quest',name:'Fermier'},x:100,y:100},hen('p1',150),hen('p2',800),hen('p3',900)]}],
 questProgression:{gates:[],quests:[{id:'q',name:'Les poules',giverId:ref('fermier'),turnInId:ref('fermier'),
  objectives:[{id:'o',label:'Attraper 2 × Poule',kind:'catch',targetId:ref('p1'),targets:[ref('p1'),ref('p2'),ref('p3')],quantity:2,respawn}],
  reward:{currency:10,items:[]}}]}});

function play(world){
 const definition=compileWorldQuestProgressionV1(world);
 let session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'s',status:'playing',world:{mapRef:'monde'},
  inventory:{currency:0,items:{}},rules:{loot:{items:[]}}};
 const store={load:()=>structuredClone(session),save:next=>{session=structuredClone(next);}};
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'f'});
 let n=0;
 const run=(command,x=100)=>owner.transact({store,kind:'command',eventId:'e'+(++n),command,now:5+n,areaId:'ferme',
  navigation:{currentAreaId:'ferme',x,y:100},actorViews:[world.areas[0].actors[0]]});
 const visible=()=>projectWorldQuestAreaV1(world,definition,session.questProgression.state,'ferme',99).actors.map(a=>a.id);
 return {definition,run,visible,session:()=>session};
}

test('catch two hens in any order, carry them back, and they return home',()=>{
 const {run,visible,session}=play(makeWorld(true));
 assert.equal(run({kind:'catch',actorId:'p1'}).ok,false);
 assert.equal(run({kind:'accept',questId:'q',actorId:'fermier'}).ok,true);
 assert.equal(run({kind:'catch',actorId:'p2'},100).reason,'too-far');
 assert.equal(run({kind:'catch',actorId:'p3'},800).ok,true);
 assert.deepEqual(visible(),['fermier','p1','p2']);
 assert.equal(run({kind:'catch',actorId:'p3'},800).ok,false);
 assert.equal(run({kind:'catch',actorId:'p1'},220).ok,true);
 assert.equal(session().questProgression.state.quests[0].status,'ready');
 assert.deepEqual(visible(),['fermier','p2']);
 assert.equal(run({kind:'turnIn',questId:'q',actorId:'fermier'}).ok,true);
 assert.equal(session().inventory.currency,10);
 assert.deepEqual(visible(),['fermier','p1','p2','p3']);
});

test('the author may keep delivered characters away; the giver is never prey',()=>{
 const {run,visible,definition}=play(makeWorld(false));
 run({kind:'accept',questId:'q',actorId:'fermier'});
 run({kind:'catch',actorId:'p1'},150);run({kind:'catch',actorId:'p2'},800);
 run({kind:'turnIn',questId:'q',actorId:'fermier'});
 assert.deepEqual(visible(),['fermier','p3']);
 assert.equal(questCatchStepV1(definition,newQuestProgressionStateV1(),ref('p3')),null);
 const bad=makeWorld(true);
 bad.questProgression.quests[0].objectives[0].targets=[ref('fermier'),ref('p1')];
 bad.questProgression.quests[0].objectives[0].targetId=ref('fermier');
 assert.throws(()=>compileWorldQuestProgressionV1(bad),/cannot be caught/);
});

test('the map editor groups placed hens and asks for the wanted number',()=>{
 const base=createQuestLabFixtureV1({actorDefinitionId:'npc.user.test'});
 const {questProgression,...world}=structuredClone(base);
 const area=world.areas[0];
 for(const [i,id] of ['h1','h2','h3'].entries())area.actors.push({id,actorDefinitionId:'npc.user.hen',x:300+i*40,y:300,npc:{kind:'dialogue',name:'Poule',dialogue:'Cot'}});
 const choices=quickQuestChoicesV1(world);
 const hens=quickQuestTargetsV1(choices,'catch').find(t=>t.name==='Poule');
 assert.equal(hens.label,'Poule (3 placés)');
 const input={name:'Poules',giverId:choices.npcs.find(n=>n.label.startsWith('Jardinier')).id,kind:'catch',targetId:hens.id,quantity:2,returnToGiver:true};
 const next=appendQuickQuestV1(world,input);
 const objective=next.questProgression.quests.at(-1).objectives[0];
 assert.equal(objective.quantity,2);assert.equal(objective.targets.length,3);assert.equal(objective.label,'Attraper 2 × Poule');
 assert.throws(()=>appendQuickQuestV1(world,{...input,quantity:4}),/entre 1 et 3/);
});
