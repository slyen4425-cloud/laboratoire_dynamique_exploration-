import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldLightingV1,normalizeWorldFogV1,resolveAreaLightingV1,normalizeWorldWeatherV1} from '../src/world/world-lighting-v1.js';
import {normalizeWorldDocument} from '../src/world/world-document-model.js';
import {createWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {createBlankSculptPreviewScene,serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {drawSculptAtmosphericFogV1,sculptFogDepthBandV1,drawSculptWarmLightV1,drawSculptWorldCloudShadowsV1} from '../src/render/sculpt-world-lighting-v1.js';
import {drawSculptWeatherV1} from '../src/render/sculpt-weather-v1.js';
import {worldObjectShadowProjectionV1} from '../src/render/world-object-renderer.js';
const fog=normalizeWorldFogV1({enabled:true,color:'#AABBCC',intensityPct:55,startTiles:3,rangeTiles:8});
test('fog is optional, independent and bounded; legacy lighting shape remains unchanged',()=>{
 assert.equal(normalizeWorldLightingV1({enabled:false}),null);
 assert.equal(Object.hasOwn(normalizeWorldLightingV1({enabled:true}),'fog'),false);
 assert.deepEqual(normalizeWorldLightingV1({enabled:false,fog}),{enabled:false,fog});
 assert.equal(normalizeWorldFogV1({enabled:false}),null);
 assert.deepEqual(normalizeWorldFogV1({enabled:true,color:'bad',intensityPct:500,startTiles:-1,rangeTiles:0}),
  {enabled:true,color:'#bccdd0',intensityPct:100,startTiles:2,rangeTiles:1});
 assert.deepEqual(worldObjectShadowProjectionV1({width:100,height:200,lighting:{enabled:false,fog}}),
  worldObjectShadowProjectionV1({width:100,height:200}));
 assert.equal(drawSculptWarmLightV1(null,{lighting:{enabled:false,fog}}),false);
 assert.equal(drawSculptWorldCloudShadowsV1(null,{lighting:{enabled:false,fog}}),0);
});
test('fog-only and lighting plus fog round-trip through canonical world and standalone scenes',()=>{
 const scene=createBlankSculptPreviewScene({width:36,height:24});
 for(const enabled of [false,true]){
  const lighting=normalizeWorldLightingV1({enabled,fog});
  const world=normalizeWorldDocument({lighting});
  assert.deepEqual(createWorldBuilderDraft(JSON.parse(JSON.stringify(world))).lighting,lighting);
  const serialized=serializeSculptPreviewScene(scene.terrain,scene.objects,scene.surface,scene.actors,null,[],lighting);
  assert.deepEqual(importSculptPreviewScene(serialized).lighting,lighting);
 }
});
test('depth band scales with the existing camera and starts away from the hero',()=>{
 for(const zoom of [.5,1,1.75,2.4])for(const pitch of [.57,.82,1]){
  const band=sculptFogDepthBandV1({fog,anchorY:250,zoom,pitch,tileHeight:21});
  assert.ok(Math.abs((250-band.near)/(zoom*pitch*21)-3)<1e-8);
  assert.ok(Math.abs((band.near-band.far)/(zoom*pitch*21)-8)<1e-8);
 }
});
test('single native gradient, no near-plane paint or canvas state leak',()=>{
 const args={fog,width:800,height:400,dpr:2,anchorY:250,zoom:1,pitch:1,tileHeight:21};
 assert.equal(drawSculptAtmosphericFogV1(null,{...args,interior:true}),false);
 assert.equal(drawSculptAtmosphericFogV1(null,{...args,fog:null}),false);
 assert.equal(drawSculptAtmosphericFogV1(null,{...args,fog:{...fog,intensityPct:0}}),false);
 assert.equal(drawSculptAtmosphericFogV1(null,{...args,anchorY:5}),false);
 const calls=[];
 const ctx={save(){calls.push('save')},restore(){calls.push('restore')},setTransform(...a){calls.push(a)},
  createLinearGradient(...a){calls.push(a);return {addColorStop(...v){calls.push(v)}}},
  fillRect(...a){calls.push(a)}};
 assert.equal(drawSculptAtmosphericFogV1(ctx,args),true);
 assert.deepEqual(calls,['save',[2,0,0,2,0,0],[0,19,0,187],[0,'rgba(170,187,204,0.55)'],[1,'rgba(170,187,204,0)'],[0,0,800,187],'restore']);
});
test('weather is optional and bounded, belongs to one map, and keeps the fog',()=>{
 assert.equal(normalizeWorldWeatherV1({precipitation:'none',windPct:20}),null,'the default leaves no trace');
 assert.deepEqual(normalizeWorldWeatherV1({precipitation:'hail',windPct:'0'}),{precipitation:'none',intensityPct:50,windPct:0});
 const weather=normalizeWorldWeatherV1({precipitation:'snow',intensityPct:500,windPct:20});
 assert.deepEqual(weather,{precipitation:'snow',intensityPct:100,windPct:20});
 assert.deepEqual(normalizeWorldLightingV1({enabled:false,fog,weather}),{enabled:false,fog,weather});
 const area={id:'a',width:280,height:210,spawns:[{id:'s',x:50,y:50}]};
 const world=createWorldBuilderDraft(normalizeWorldDocument({areas:[{...area,lighting:{enabled:false,weather}},{...area,id:'b'}]}));
 assert.deepEqual(resolveAreaLightingV1(world,world.areas[0]).weather,weather);
 assert.equal(resolveAreaLightingV1(world,world.areas[1]),null);
});
test('rain, snow and petals are only painted outdoors',()=>{
 let marks=0;const ctx={save(){},restore(){},setTransform(){},beginPath(){},moveTo(){},lineTo(){marks++;},arc(){marks++;},ellipse(){marks++;},stroke(){},fill(){}};
 const args={width:800,height:400,pan:{x:5,y:-9000},timeSeconds:1e5};
 for(const precipitation of ['rain','snow','petals']){
  assert.equal(normalizeWorldWeatherV1({precipitation}).precipitation,precipitation);
  const weather={precipitation,intensityPct:50,windPct:50};marks=0;
  assert.ok(drawSculptWeatherV1(ctx,{...args,weather})>50);assert.ok(marks>50);
  assert.equal(drawSculptWeatherV1(ctx,{...args,weather,interior:true}),0);
 }
 assert.equal(drawSculptWeatherV1(ctx,{...args,weather:null}),0);
});
