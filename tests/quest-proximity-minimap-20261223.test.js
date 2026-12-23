import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestLabFixtureV1} from '../src/play/quest-lab-fixture-v1.js';
import {createWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';
import {newQuestProgressionStateV1} from '../src/world/quest-progression-v1.js';
import {questStepPlacesV1,questProximityHeatV1,questProximityLabelV1} from '../src/play/quest-proximity-v1.js';
import {minimapShowsObjectV1} from '../src/ui/sculpt-play-compass-v1.js';
import {explorationHudShowsV1} from '../src/world/exploration-hud-settings-v1.js';

const world=createQuestLabFixtureV1({actorDefinitionId:'npc.jardinier'});
const definition=compileWorldQuestProgressionV1(world);
const [flowers,visit]=definition.quests;
const [village,clearing]=world.areas.map(a=>a.id);
const state=(id,entry)=>({...newQuestProgressionStateV1(),quests:[{id,status:'active',progress:[0],...entry}]});
const places=(quest,entry)=>questStepPlacesV1(world,definition,state(quest.id,entry),quest.id,10);

test('the map never draws what the player has to find',()=>{
 const objects=world.areas[0].objects;
 assert.equal(objects.filter(minimapShowsObjectV1).length,1,'only the plain boulder, never the flowers to collect');
 assert.ok(minimapShowsObjectV1({kind:'building',overrides:{interaction:{action:'message'}}}));
});

test('collect follows the pickups still on the ground; ready follows the turn-in NPC',()=>{
 assert.deepEqual(places(flowers,{}).map(p=>p.x),[360,470,580]);
 assert.deepEqual(places(flowers,{status:'ready',progress:[3]}),[{areaId:village,x:220,y:252}]);
 assert.deepEqual(places(flowers,{status:'completed',progress:[3]}),[]);
 assert.deepEqual(places(visit,{}),[{areaId:clearing}]);
});

test('the bar warms up while approaching and the right map is always warmer',()=>{
 const target=[{areaId:village,x:580,y:252}];
 const heat=(x,list=target,area=village)=>questProximityHeatV1(world,list,area,x,252);
 assert.ok(heat(580)>heat(350)&&heat(350)>heat(40));
 assert.equal(heat(560),1);
 assert.ok(heat(580,target,clearing)<heat(900,target,village),'another map stays colder');
 const door=[{areaId:clearing}];
 assert.ok(heat(850,door)>heat(190,door),'warmer near the passage leading there');
 assert.equal(heat(100,door,clearing),1);
 assert.equal(questProximityHeatV1(world,[],village,0,0),null);
 assert.equal(questProximityLabelV1(1),'Tout près !');
 assert.equal(questProximityLabelV1(0),'Froid');
});

test('both landmarks are on by default and the author choice survives normalization',()=>{
 assert.equal('explorationHud' in world,false);
 assert.ok(explorationHudShowsV1(world,'minimap')&&explorationHudShowsV1(world,'proximity'));
 const off=createWorldBuilderDraft({...world,explorationHud:{minimap:false,proximity:true}});
 assert.deepEqual(off.explorationHud,{minimap:false});
 assert.equal(explorationHudShowsV1(createWorldBuilderDraft(off),'minimap'),false);
 assert.equal('explorationHud' in createWorldBuilderDraft({...off,explorationHud:{minimap:true}}),false);
});
