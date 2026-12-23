import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestLabFixtureV1} from '../src/play/quest-lab-fixture-v1.js';
import {quickQuestChoicesV1,appendQuickQuestV1,quickQuestTargetsV1} from '../src/builder/world-quick-quest-v1.js';
import {createQuestProgressionClientV1,QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1} from '../src/play/quest-progression-client-v1.js';
import {worldProgressionPlacementRefV1,projectWorldQuestAreaV1,compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';
import {questJournalV1} from '../src/world/quest-journal-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';

const ref=(area,id)=>worldProgressionPlacementRefV1('actor',area,id);
const npc=(id,x,name)=>({id,x,y:100,npc:{kind:'dialogue',name,dialogue:'…'}});
const makeWorld=(destination,respawn=true)=>({id:'monde',portals:[],areas:[
  {id:'ferme',objects:[],actors:[npc('fermier',100,'Fermier'),npc('enfant',400,'Enfant')]},
  {id:'village',objects:[],actors:[npc('maire',500,'Maire')]}],
 questProgression:{gates:[],quests:[{id:'q',name:'Ramener l’enfant',giverId:ref('ferme','fermier'),turnInId:ref('ferme','fermier'),
  objectives:[{id:'o',label:'Escorter',kind:'escort',targetId:ref('ferme','enfant'),destination,quantity:1,respawn}],
  reward:{currency:5,items:[]}}]}});

function play(world){
 const definition=compileWorldQuestProgressionV1(world);
 let session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'s',status:'playing',world:{mapRef:'monde'},
  inventory:{currency:0,items:{}},rules:{loot:{items:[]}}};
 const store={load:()=>structuredClone(session),save:next=>{session=structuredClone(next);}};
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'f'});
 let n=0;
 const run=(command,x=100,areaId='ferme')=>owner.transact({store,kind:'command',eventId:'e'+(++n),command,now:5+n,areaId,
  navigation:{currentAreaId:areaId,x,y:100},actorViews:[world.areas[0].actors[0]]});
 const visible=()=>projectWorldQuestAreaV1(world,definition,session.questProgression.state,'ferme',99).actors.map(a=>a.id);
 const client=()=>{
  const c=createQuestProgressionClientV1({world,sessionId:'s',worldFingerprint:'f'});
  assert.equal(c.accept({schema:QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1,sessionId:'s',worldId:'monde',worldFingerprint:'f',
   revision:n,now:99,state:session.questProgression.state}),true);
  return c;
 };
 const read=()=>session;read.set=v=>{session=v;};
 return {run,visible,client,owner,session:read};
}

test('the escorted character follows, arrives on the wanted map and comes home after the quest',()=>{
 const {run,visible,client,session}=play(makeWorld('village'));
 assert.equal(run({kind:'follow',actorId:'enfant'},400).ok,false);
 run({kind:'accept',questId:'q',actorId:'fermier'});
 assert.equal(run({kind:'follow',actorId:'enfant'},100).reason,'too-far');
 assert.equal(run({kind:'follow',actorId:'enfant'},400).ok,true);
 assert.deepEqual(visible(),['fermier']);
 assert.equal(client().followers()[0].placement.id,'enfant');
 assert.equal(run({kind:'escort',targetId:ref('ferme','enfant')},400).reason,'too-far');
 assert.equal(client().arrivedFollower('ferme',400,100),null);
 assert.ok(client().arrivedFollower('village',0,0));
 assert.equal(run({kind:'escort',targetId:ref('ferme','enfant')},0,'village').ok,true);
 assert.equal(session().questProgression.state.quests[0].status,'ready');
 assert.deepEqual(client().followers(),[]);
 assert.equal(run({kind:'turnIn',questId:'q',actorId:'fermier'}).ok,true);
 assert.equal(session().inventory.currency,5);
 assert.deepEqual(visible(),['fermier','enfant']);
});

test('a destination may be a character; the author may keep the escorted one away',()=>{
 const {run,visible}=play(makeWorld(ref('village','maire'),false));
 run({kind:'accept',questId:'q',actorId:'fermier'});
 run({kind:'follow',actorId:'enfant'},400);
 assert.equal(run({kind:'escort',targetId:ref('ferme','enfant')},100,'village').reason,'too-far');
 assert.equal(run({kind:'escort',targetId:ref('ferme','enfant')},450,'village').ok,true);
 run({kind:'turnIn',questId:'q',actorId:'fermier'});
 assert.deepEqual(visible(),['fermier']);
});

test('the map editor asks who to escort and where',()=>{
 const base=createQuestLabFixtureV1({actorDefinitionId:'npc.user.test'});
 const {questProgression,...world}=structuredClone(base);
 world.areas[0].actors.push({id:'kid',actorDefinitionId:'npc.user.kid',x:300,y:300,npc:{kind:'dialogue',name:'Enfant',dialogue:'!'}});
 const choices=quickQuestChoicesV1(world);
 const kid=quickQuestTargetsV1(choices,'escort').find(t=>t.name==='Enfant');
 const giver=choices.npcs.find(n=>n.label.startsWith('Jardinier'));
 const other=world.areas.find(a=>a.id!==world.areas[0].id);
 const input={name:'Escorte',giverId:giver.id,kind:'escort',targetId:kid.id,destinationId:giver.id,returnToGiver:true};
 const objective=appendQuickQuestV1(world,input).questProgression.quests.at(-1).objectives[0];
 assert.equal(objective.destination,giver.id);assert.match(objective.label,/^Escorter Enfant jusqu’à /);
 if(other)assert.equal(appendQuickQuestV1(world,{...input,destinationId:other.id}).questProgression.quests.at(-1).objectives[0].destination,other.id);
 assert.throws(()=>appendQuickQuestV1(world,{...input,destinationId:world.areas[0].id}),/différent/);
 assert.throws(()=>appendQuickQuestV1(world,{...input,destinationId:''}),/lieu d’arrivée/);
});

test('a lost fight sends the escorted character home, unless the author turned that off',()=>{
 for(const failOnDefeat of [true,false]){
  const world=makeWorld('village');
  world.areas[0].actors.push({id:'brute',x:700,y:100,npc:{kind:'trainer',name:'Brute'}});
  if(!failOnDefeat)world.questProgression.quests[0].objectives[0].failOnDefeat=false;
  const {run,visible,session,owner,client}=play(world);
  run({kind:'accept',questId:'q',actorId:'fermier'});
  run({kind:'follow',actorId:'enfant'},400);
  const previous=session(),after={...previous,processedEncounterKeys:['enc:tok']};
  const combat=outcome=>owner.composeCombat({previous,result:{applied:true,session:after},now:90,
   envelope:{snapshot:{encounterId:'enc',returnToken:'tok',source:'npc-trainer',context:{areaId:'ferme',trainerActorId:'brute'}},result:{outcome}}});
  assert.equal(combat('fled').session,after);
  const lost=combat('defeat').session;
  const entry=lost.questProgression.state.quests[0];
  assert.equal(!!entry.following,!failOnDefeat);
  assert.equal(!!entry.escortLost,failOnDefeat);
  if(!failOnDefeat)continue;
  const c=client();
  assert.equal(c.followers().length,1);
  const definition=compileWorldQuestProgressionV1(world);
  assert.match(questJournalV1(definition,lost.questProgression.state).current[0].currentObjective.text,/combat perdu/);
  assert.ok(projectWorldQuestAreaV1(world,definition,lost.questProgression.state,'ferme',99).actors.some(a=>a.id==='enfant'));
  session.set(lost);
  assert.equal(run({kind:'follow',actorId:'enfant'},400).ok,true);
  assert.equal(session().questProgression.state.quests[0].escortLost,undefined);
  assert.equal(visible().includes('enfant'),false);
 }
});
