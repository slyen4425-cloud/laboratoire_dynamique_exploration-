import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldArea} from '../src/world/world-area-model.js';
import {createEncounterController} from '../src/encounters/encounter-controller.js';
import {createSculptEncounterArea,sculptPreviewEncounterConfig} from '../src/encounters/sculpt-encounter-area-adapter.js';
import {serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {createSculptSurface} from '../src/world/sculpt-surface-paint.js';
const catalog={listCreatures:()=>[{id:'fire',elements:['fire'],rarity:'rare'},{id:'nature',elements:['nature'],rarity:'rare'}]};
const profile=(n,elementIds)=>({encounterChancePercent:n,elementIds});
const local=(map,textures=[],zones=[])=>({version:1,map,textures,zones});
const area=(id,rules,extra={})=>normalizeWorldArea({id,width:1008,height:504,surface:createSculptSurface(),encounters:{randomEnabled:true,localRules:rules,...extra}});
function roll(a,x=120,y=50){
 const controller=createEncounterController({checkDistance:50});
 const args={area:a,encounterConfig:sculptPreviewEncounterConfig,captureCatalog:catalog,random:()=>0};
 controller.step({...args,player:{currentAreaId:a.id,x:x-100,y}});
 return controller.step({...args,player:{currentAreaId:a.id,x,y}})?.opponentCreatureId??null;
}
test('local map rules are isolated even with identical textures',()=>{
 assert.equal(roll(area('a',local(profile(100,['fire'])))),'fire');
 assert.equal(roll(area('b',local(profile(100,['nature'])))),'nature');
 assert.equal(roll(area('c',local(profile(0,['nature'])))),null);
});
test('painted zone overrides material and map; inherited fields and explicit zero survive',()=>{
 const tex=[{materialId:'grass.forest',profile:{encounterChancePercent:0}}];
 const zones=[{width:20,points:[{x:100,y:50},{x:140,y:50}],profile:{encounterChancePercent:100}}];
 const a=area('a',local(profile(100,['fire']),tex,zones));
 assert.equal(roll(a),'fire');
 assert.equal(roll(a,220,50),null);
 assert.equal(roll(area('b',a.encounters.localRules,{randomEnabled:false})),null);
});
test('scene and live linked-area preview retain exact local authoring before save',()=>{
 const a=area('a',local(profile(100,['fire'])));
 const edited={...a.encounters,localRules:local(profile(100,['nature']))};
 const json=serializeSculptPreviewScene(createSculptTerrain({width:36,height:24}),[],a.surface,[],{exteriorEncounters:edited});
 const imported=importSculptPreviewScene(json);
 const projected=createSculptEncounterArea({areaId:'a',existingArea:a,surface:a.surface,width:1008,height:504,exteriorEncounters:imported.exteriorEncounters});
 assert.equal(roll(a),'fire');assert.equal(roll(projected),'nature');
 assert.deepEqual(projected.encounters.localRules,normalizeWorldArea({...a,encounters:edited}).encounters.localRules);
});
test('invalid local probability rejects instead of silently resetting',()=>{
 assert.throws(()=>area('a',local(profile(101,['fire']))),/encounter/i);
});
