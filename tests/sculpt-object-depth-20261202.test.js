import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankSculptPreviewScene,appendSculptPreviewObject,updateSculptPreviewObject,
  listSculptPlaceableDefinitions,serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {normalizeWorldObjectPlacement,resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';
import {worldObjectDrawDepthV1} from '../src/render/world-object-depth-v1.js';
import {createSculptPlayObjectDrawCacheV1} from '../src/render/sculpt-play-object-draw-cache-v1.js';
import {planSculptDecorPortionsV1} from '../src/render/sculpt-decor-portion-cache-v1.js';
import {findSculptVisualObjectAtPoint,sculptObjectVisualRect} from '../src/render/sculpt-object-picking.js';

const definitionId=listSculptPlaceableDefinitions().find(d=>d.kind==='tree').id;
const {terrain}=createBlankSculptPreviewScene();
const placed=appendSculptPreviewObject([], {definitionId,x:160,y:160});
const id=placed[0].id;

test('depth is optional, persisted and clamped without moving the physical footprint',()=>{
  const edited=updateSculptPreviewObject(placed,id,{z:80});
  assert.equal(edited[0].transform.z,80);
  const old=resolveWorldObjectPlacement(placed[0]), next=resolveWorldObjectPlacement(edited[0]);
  assert.deepEqual(worldObjectObstacleRect(old),worldObjectObstacleRect(next));
  assert.deepEqual(sculptObjectVisualRect(old,terrain),sculptObjectVisualRect(next,terrain));
  const restored=importSculptPreviewScene(serializeSculptPreviewScene(terrain,edited));
  assert.equal(restored.objects[0].transform.z,80);
  assert.equal(normalizeWorldObjectPlacement({...edited[0],transform:{...edited[0].transform,z:999}}).transform.z,224);
  assert.deepEqual(updateSculptPreviewObject(edited,id,{z:0}),placed);
  assert.equal(normalizeWorldObjectPlacement({...placed[0],transform:{...placed[0].transform,z:'80'}}).transform.z,undefined);
});

test('native draw order, cached depth cuts and visual picking use the same offset',()=>{
  const two=appendSculptPreviewObject(placed,{definitionId,x:160,y:160});
  const edited=updateSculptPreviewObject(two,id,{z:40});
  const cache=createSculptPlayObjectDrawCacheV1(items=>items.map(o=>resolveWorldObjectPlacement(o)));
  for(const playing of [false,true]){
    const sorted=cache.get(edited,{playing});
    assert.deepEqual(sorted.map(o=>o.id),[two[1].id,id]);
    assert.deepEqual(sorted.map(worldObjectDrawDepthV1),[160,200]);
    const groups=planSculptDecorPortionsV1(sorted,()=>null);
    assert.deepEqual(groups.map(g=>[g.minY,g.maxY]),[[160,160],[200,200]]);
  }
  const rect=sculptObjectVisualRect(resolveWorldObjectPlacement(edited[0]),terrain);
  assert.equal(findSculptVisualObjectAtPoint(edited,terrain,{x:rect.x,y:rect.y}).id,id);
});

test('building default -30 is visual only, explicit zero and custom depth survive save/import',()=>{
 const definitionId=listSculptPlaceableDefinitions().find(d=>d.kind==='building').id;
 const items=appendSculptPreviewObject([], {definitionId,x:160,y:160});
 const id=items[0].id;
 assert.equal(items[0].transform.z,undefined,'old documents keep absent Z; no persisted migration');
 const auto=resolveWorldObjectPlacement(items[0]);
 assert.equal(worldObjectDrawDepthV1(auto),130);
 const zero=updateSculptPreviewObject(items,id,{z:0});
 assert.equal(zero[0].transform.z,0);
 const explicit=resolveWorldObjectPlacement(zero[0]);
 assert.equal(worldObjectDrawDepthV1(explicit),160);
 assert.deepEqual(worldObjectObstacleRect(auto),worldObjectObstacleRect(explicit));
 assert.deepEqual(sculptObjectVisualRect(auto,terrain),sculptObjectVisualRect(explicit,terrain));
 const restored=importSculptPreviewScene(serializeSculptPreviewScene(terrain,zero));
 assert.equal(restored.objects[0].transform.z,0);
 assert.equal(worldObjectDrawDepthV1(resolveWorldObjectPlacement(restored.objects[0])),160);
 const custom=updateSculptPreviewObject(zero,id,{z:-22});
 assert.equal(worldObjectDrawDepthV1(resolveWorldObjectPlacement(custom[0])),138);
 const explicitPositive=updateSculptPreviewObject(custom,id,{z:30});
 const positiveRestored=importSculptPreviewScene(serializeSculptPreviewScene(terrain,explicitPositive));
 assert.equal(positiveRestored.objects[0].transform.z,30,'explicit old +30 remains authored');
 assert.equal(worldObjectDrawDepthV1(resolveWorldObjectPlacement(positiveRestored.objects[0])),190);
 const reset=updateSculptPreviewObject(custom,id,{z:-30});
 assert.equal(worldObjectDrawDepthV1(resolveWorldObjectPlacement(reset[0])),130);
 const implicitRestored=importSculptPreviewScene(serializeSculptPreviewScene(terrain,items));
 assert.equal(implicitRestored.objects[0].transform.z,undefined);
 assert.equal(worldObjectDrawDepthV1(resolveWorldObjectPlacement(implicitRestored.objects[0])),130);
});

import {updateSculptPreviewObjectDepthGroupV1} from '../src/world/sculpt-scene-preview.js';
test('one depth batch supports same model and category, preserving positions and unrelated assets',()=>{
 const defs=listSculptPlaceableDefinitions(),tree=defs.find(d=>d.kind==='tree'),otherTree=defs.find(d=>d.kind==='tree'&&d.id!==tree.id),house=defs.find(d=>d.kind==='building');
 let objects=[];
 for(const [i,def] of [tree,tree,otherTree,house].entries())objects=appendSculptPreviewObject(objects,{definitionId:def.id,x:160+i*28,y:160});
 const first=objects[0].id;
 const model=updateSculptPreviewObjectDepthGroupV1(objects,first,{scope:'model',z:-40});
 assert.deepEqual(model.map(o=>o.transform.z),[-40,-40,undefined,undefined]);
 const category=updateSculptPreviewObjectDepthGroupV1(model,first,{scope:'category',z:30});
 assert.deepEqual(category.map(o=>o.transform.z),[30,30,30,undefined]);
 assert.deepEqual(category.map(o=>o.transform.x),objects.map(o=>o.transform.x));
 const reset=updateSculptPreviewObjectDepthGroupV1(category,first,{scope:'category',reset:true});
 assert.deepEqual(reset,objects);
});
