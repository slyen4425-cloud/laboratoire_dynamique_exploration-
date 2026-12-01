import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain,serializeSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptObjectCanOccupyCell,listSculptPlaceableDefinitions,appendSculptPreviewObject,updateSculptPreviewObject,serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {sculptObjectVisualRect,sculptObjectSurfaceCellAtPoint,findSculptVisualObjectAtPoint} from '../src/render/sculpt-object-picking.js';
import {resolveWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {objectDefinitionCatalogV1} from '../src/objects/object-definition-catalog.js';
import {isSculptNavigationBlocked} from '../src/core/sculpt-navigation-collision.js';
const W=18,H=16;
const pond=()=>createSculptTerrain({width:W,height:H,levels:Array(W*H).fill(2),waterLevels:Array.from({length:W*H},(_,i)=>i%W>=7&&i%W<=12?5:-1)});
test('ordinary objects and bridges may occupy wet cells; stairs retain dry supports and bounds stay strict',()=>{
 const terrain=pond();
 for(const d of listSculptPlaceableDefinitions()){
  assert.equal(sculptObjectCanOccupyCell(terrain,d.id,9,8),d.kind!=='stairs',d.id);
  assert.equal(sculptObjectCanOccupyCell(terrain,d.id,1,8),true,d.id);
  assert.equal(sculptObjectCanOccupyCell(terrain,d.id,-1,8),false,d.id);
 }
 const personal={...listSculptPlaceableDefinitions().find(d=>d.kind==='decor'),id:'user.objectdef.test-water'};
 const catalog={get:id=>id===personal.id?personal:objectDefinitionCatalogV1.get(id)};
 assert.equal(sculptObjectCanOccupyCell(terrain,personal.id,9,8,catalog),true);
 assert.equal(sculptObjectCanOccupyCell(terrain,'unknown',9,8,catalog),false);
});
test('waterfall foot, surface picking, moved object and serialization use the same surface, no water mutation',()=>{
 const t=pond(),before=serializeSculptTerrain(t);
 const id='objectdef.waterfall.front_wide.01';
 const from={x:9.5*28,y:8.5*21};
 const cell=sculptObjectSurfaceCellAtPoint(t,{x:from.x,y:from.y-5*18});
 assert.deepEqual(cell,{x:9,y:8,level:5});
 let list=appendSculptPreviewObject([],{definitionId:id,...from,scale:.5});
 assert.equal(list.length,1);
 const rect=sculptObjectVisualRect(resolveWorldObjectPlacements(list)[0],t);
 assert.equal(rect.y,from.y-5*18);
 assert.equal(findSculptVisualObjectAtPoint(list,t,{x:rect.x,y:rect.y})?.id,list[0].id);
 list=updateSculptPreviewObject(list,list[0].id,{x:10.5*28,y:9.5*21});
 assert.deepEqual(importSculptPreviewScene(serializeSculptPreviewScene(t,list)).objects,list);
 assert.equal(serializeSculptTerrain(t),before);
 const dry=sculptObjectVisualRect({...resolveWorldObjectPlacements(list)[0],transform:{...list[0].transform,x:3.5*28}},t);
 assert.equal(dry.y,list[0].transform.y-2*18);
 const entity={x:6.5*28,y:8.5*21,radius:2,locomotion:{modes:['ground']}};
 assert.equal(isSculptNavigationBlocked({terrain:t},entity,8.5*28,entity.y),true);
});
