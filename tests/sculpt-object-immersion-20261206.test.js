import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldObjectImmersionV1,sculptObjectWaterImmersionV1} from '../src/world/world-object-immersion-v1.js';
import {worldObjectImmersionOffsetV1,drawImmersedWorldObjectV1} from '../src/render/world-object-immersion-renderer-v1.js';
import {createSculptTerrain,serializeSculptTerrain} from '../src/world/sculpt-height-model.js';
import {appendSculptPreviewObject,updateSculptPreviewObject,serializeSculptPreviewScene,importSculptPreviewScene,listSculptPlaceableDefinitions} from '../src/world/sculpt-scene-preview.js';
import {resolveWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';
const terrain=createSculptTerrain({width:18,height:16,levels:Array(288).fill(2),waterLevels:Array.from({length:288},(_,i)=>i===19?5:-1)});
test('settings opt in, bound and independent of collision and terrain',()=>{
 assert.equal(normalizeWorldObjectImmersionV1({depthPct:0}),null);
 assert.equal(normalizeWorldObjectImmersionV1({depthPct:130,visibilityPct:-1,tintPct:Infinity}).depthPct,100);
 assert.equal(normalizeWorldObjectImmersionV1({depthPct:30,visibilityPct:-1}).visibilityPct,0);
 const def=listSculptPlaceableDefinitions().find(d=>d.kind==='rock');
 const before=appendSculptPreviewObject([],{definitionId:def.id,x:42,y:31.5});
 const id=before[0].id;
 const old=resolveWorldObjectPlacements(before)[0],saved=serializeSculptTerrain(terrain);
 const after=updateSculptPreviewObject(before,id,{immersion:{depthPct:35,ripplePct:40}});
 const object=resolveWorldObjectPlacements(after)[0];
 assert.equal(object.immersion.depthPct,35);
 assert.deepEqual(object.transform,old.transform);
 assert.deepEqual(worldObjectObstacleRect(object),worldObjectObstacleRect(old));
 assert.equal(sculptObjectWaterImmersionV1(object,terrain).materialId,'water.clear_blue');
 assert.equal(sculptObjectWaterImmersionV1({...object,transform:{...object.transform,x:70}},terrain),null);
 assert.equal(sculptObjectWaterImmersionV1({...object,kind:'bridge'},terrain),null);
 assert.equal(serializeSculptTerrain(terrain),saved);
 assert.deepEqual(importSculptPreviewScene(serializeSculptPreviewScene(terrain,after)).objects,after);
 assert.deepEqual(updateSculptPreviewObject(after,id,{immersion:null}),before);
});
test('offset is vertical under rotation and mirroring',()=>{
 const settings=normalizeWorldObjectImmersionV1({depthPct:30});
 for(const flip of [false,true]){
  const angle=Math.PI/3,p=worldObjectImmersionOffsetV1(settings,100,0,angle,flip),x=p.x*(flip?-1:1);
  assert.ok(Math.abs(x*Math.cos(angle)-p.y*Math.sin(angle))<1e-8);
  assert.ok(Math.abs(x*Math.sin(angle)+p.y*Math.cos(angle)-30)<1e-8);
 }
});
test('surface painter splits sprite into exposed and submerged clips',()=>{
 let depth=0,draws=0,clips=0;
 const curves=[];
 const ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},scale(){},rotate(){},beginPath(){},rect(){},moveTo(){},lineTo(){},bezierCurveTo(...points){curves.push(points);},closePath(){},clip(){clips++;},drawImage(){draws++;},ellipse(){},fill(){},stroke(){}};
 drawImmersedWorldObjectV1(ctx,{image:{},rect:{x:-20,y:-60,width:40,height:60},settings:normalizeWorldObjectImmersionV1({depthPct:30,tintPct:0}),material:{waterColor:'#39aee5',highlightColor:'#d7f8ff'}});
 assert.equal(depth,0);assert.equal(draws,2);assert.equal(clips,2);
 assert.equal(curves.length,4);
 assert.deepEqual(curves.slice(0,2),curves.slice(2));
 assert.ok(curves[0][5]>curves[0][1],'rounded center below the straight endpoints');
 assert.equal(curves[0][5],curves[1][1]);
});
