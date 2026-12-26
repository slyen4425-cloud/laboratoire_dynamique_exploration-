import {buildExplorationArena3DV1,explorationArenaRecipe3DV1,explorationArenaPictures3DV1} from '../src/render3d/exploration-3d-arenas-v1.js';
import {buildExplorationRoadBorders3DV1,buildExplorationKerb3DV1,explorationKerb3DV1} from '../src/render3d/exploration-3d-road-borders-v1.js';
import {ROAD_BORDER_ASSETS} from '../src/materials/road-border-catalog-v1.js';
import {roadBorderField} from '../src/render/road-border-renderer-v1.js';
import {roadBorderLines} from '../src/render/road-border-contour-v3.js';
import {buildExplorationRoundHouse3DV1,explorationRoundHousePictures3DV1,EXPLORATION_ROUND_HOUSES_3D_V1} from '../src/render3d/exploration-3d-round-houses-v1.js';
import {EXPLORATION_SNOW_CONIFERS_3D_V1,buildExplorationSnowConifer3DV1} from '../src/render3d/exploration-3d-snow-conifers-v1.js';
import {createHash} from 'node:crypto';
import {resolveWorldObjectAsset} from '../src/assets/world-object-asset-adapter.js';
import {buildExplorationFlowerRock3DV1,explorationFlowerRockPictures3DV1} from '../src/render3d/exploration-3d-flower-rock-v1.js';
import {buildExplorationDriftwood3DV1,explorationDriftwoodPictures3DV1,EXPLORATION_DRIFTWOODS_3D_V1} from '../src/render3d/exploration-3d-driftwood-v1.js';
import {buildExplorationWaterWork3DV1,explorationWaterWorkPictures3DV1,explorationWaterWorkReady3DV1} from '../src/render3d/exploration-3d-water-works-v1.js';
import {buildExplorationWaterRock3DV1,explorationWaterRockPictures3DV1,EXPLORATION_WATER_ROCKS_3D_V1} from '../src/render3d/exploration-3d-water-rocks-v1.js';
import {buildExplorationWaterPlant3DV1,explorationWaterPlantPictures3DV1,EXPLORATION_WATER_PLANTS_3D_V1} from '../src/render3d/exploration-3d-water-plants-v1.js';
import {buildExplorationJapanHouse3DV1,explorationJapanHousePictures3DV1,EXPLORATION_JAPAN_HOUSES_3D_V1} from '../src/render3d/exploration-3d-japan-houses-v1.js';
import {buildExplorationJapanWork3DV1,explorationJapanWorkPictures3DV1,explorationJapanWork3DV1,EXPLORATION_JAPAN_WORKS_3D_V1} from '../src/render3d/exploration-3d-japan-works-v1.js';
import {buildExplorationJapanTown3DV1,explorationJapanTownPictures3DV1,EXPLORATION_JAPAN_TOWN_3D_V1} from '../src/render3d/exploration-3d-japan-town-v1.js';
import {buildExplorationJapanTree3DV1,EXPLORATION_JAPAN_TREES_3D_V1} from '../src/render3d/exploration-3d-japan-trees-v1.js';
import {buildExplorationSnowHouse3DV1,explorationSnowHousePictures3DV1,EXPLORATION_SNOW_HOUSES_3D_V1} from '../src/render3d/exploration-3d-snow-houses-v1.js';
import {buildExplorationWindmill3DV1,explorationWindmillPictures3DV1} from '../src/render3d/exploration-3d-windmill-v1.js';
import * as THREE from '../src/render3d/vendor/three.module.min.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {normalizeExplorationRenderV1,resolveExplorationRenderV1,readExplorationUniverseRenderV1,writeExplorationUniverseRenderV1} from '../src/world/exploration-render-settings-v1.js';
import {normalizeWorldDocument} from '../src/world/world-document-model.js';
import {createSculptTerrain,sculptDemo} from '../src/world/sculpt-height-model.js';
import {buildExplorationGround3DV1,buildExplorationSlopes3DV1,buildExplorationHills3DV1,explorationWater3DV1,explorationHeight3DV1} from '../src/render3d/exploration-3d-ground-v1.js';
import {buildExplorationSurroundings3DV1,buildExplorationRim3DV1} from '../src/render3d/exploration-3d-surroundings-v1.js';
import {createExploration3DControllerV1} from '../src/play/exploration-3d-controller-v1.js';
import {buildExplorationWater3DV1,explorationShore3DV1,explorationDryLand3DV1} from '../src/render3d/exploration-3d-water-v1.js';
import {isSculptNavigationBlocked} from '../src/core/sculpt-navigation-collision.js';
import {EXPLORATION_PLANTS_3D_V1,explorationPlant3DV1} from '../src/render3d/exploration-3d-plants-v1.js';
import {EXPLORATION_TREE_MODELS_3D_V1,explorationTreePictures3DV1} from '../src/render3d/exploration-3d-tree-models-v1.js';
import {explorationBridgePictures3DV1} from '../src/render3d/exploration-3d-bridges-v1.js';
import {buildExplorationStairs3DV1,explorationStairsPictures3DV1} from '../src/render3d/exploration-3d-stairs-v1.js';
import {buildExplorationDoor3DV1,explorationDoorPictures3DV1} from '../src/render3d/exploration-3d-doors-v1.js';
import {placeExplorationOutskirts3DV1} from '../src/render3d/exploration-3d-outskirts-v1.js';
import {explorationOutskirtsNeutralV1} from '../src/play/exploration-outskirts-neutral-v1.js';
import {EXPLORATION_ROCKS_3D_V1,buildExplorationRock3DV1,explorationRock3DV1} from '../src/render3d/exploration-3d-rocks-v1.js';
import {listNativeObjectDefinitions,objectDefinitionCatalogV1} from '../src/objects/object-definition-catalog.js';
import {explorationObjectModel3DV1} from '../src/render3d/exploration-3d-objects-v1.js';
import {explorationTreeStyle3DV1} from '../src/render3d/exploration-3d-trees-v1.js';
import {appendSculptPreviewObject,listSculptPlaceableDefinitions,normalizeSculptPreviewObjects,updateSculptPreviewObject,updateSculptPreviewObjectLift3DV1} from '../src/world/sculpt-scene-preview.js';
import {modelFootprint3DV1,placedFootprint3DV1,pictureFootprint3DV1} from '../src/render3d/exploration-3d-footprint-v1.js';
import {circleIntersectsWorldObjectObstacleV1} from '../src/core/world-object-contact-mask-v1.js';
import {stepMovement} from '../src/core/movement.js';
import {isBlocked} from '../src/core/collision.js';
import {resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';

test('2.5D stays native: only a 3D choice is stored in the world',()=>{
 assert.equal(normalizeExplorationRenderV1(undefined),null);
 assert.equal(normalizeExplorationRenderV1({engine:'2.5d',vegetation:'images'}),null);
 assert.equal(normalizeExplorationRenderV1({engine:'webgpu'}),null);
 const area={id:'a',width:280,height:210,spawns:[{id:'s',x:50,y:50}]};
 assert.equal('explorationRender' in normalizeWorldDocument({areas:[area]}),false);
 const world=normalizeWorldDocument({areas:[area],explorationRender:{engine:'3d',vegetation:'3d'}});
 assert.deepEqual(normalizeWorldDocument(JSON.parse(JSON.stringify(world))).explorationRender,{engine:'3d',vegetation:'3d'});
});
test('a device choice wins over the world, setting by setting',()=>{
 assert.deepEqual(resolveExplorationRenderV1(null,{}),{engine:'2.5d',vegetation:'images',outskirts:'normal',seeThrough:true});
 const world={explorationRender:{engine:'3d',vegetation:'3d'}};
 assert.deepEqual(resolveExplorationRenderV1(world,{engine:'2.5d'}),{engine:'2.5d',vegetation:'3d',outskirts:'normal',seeThrough:true});
 assert.deepEqual(resolveExplorationRenderV1(world,{engine:'other'}),{engine:'3d',vegetation:'3d',outskirts:'normal',seeThrough:true});
});
test('three.js is only loaded on demand',()=>{
 const main=readFileSync('src/sculpt-lab-main.js','utf8'),controller=readFileSync('src/play/exploration-3d-controller-v1.js','utf8');
 assert.doesNotMatch(main,/render3d/);
 assert.doesNotMatch(controller,/^import .*render3d/m);
 assert.match(controller,/import\('\.\.\/render3d\/vendor\/three\.module\.min\.js'\)/);
});
test('ground mesh is finite and stays within the authored levels',()=>{
 const terrain=sculptDemo(),pools=explorationWater3DV1(terrain);
 const built=buildExplorationGround3DV1({terrain:{width:terrain.width,height:terrain.height,levels:pools.levels}});
 assert.ok(built.tops.position.length>0&&built.walls.position.length>0);
 const heights=built.tops.position.filter((_,i)=>i%3===1),levels=pools.levels;
 assert.ok(built.tops.position.every(Number.isFinite)&&built.walls.position.every(Number.isFinite));
 const low=explorationHeight3DV1(Math.min(...levels)),high=explorationHeight3DV1(Math.max(...levels));
 assert.ok(heights.every(h=>h>=low-1e-6&&h<=high+1e-6));
});
test('a pond is dug below its banks and each water cell is listed once',()=>{
 const waterLevels=new Array(100).fill(-1);for(const i of [44,45,54,55])waterLevels[i]=3;
 const {levels,cells}=explorationWater3DV1(createSculptTerrain({width:10,height:10,waterLevels}));
 assert.equal(levels[44],1);assert.equal(levels[0],2);
 assert.ok(cells.every(c=>c.level===2));
 assert.equal(new Set(cells.map(c=>c.row*10+c.col)).size,cells.length);
});
test('a slope joins both levels',()=>{
 const corridor={foot:{x:100,y:150},ux:0,uy:-1,length:60,width:50,bottomLevel:2,topLevel:4};
 const {top}=buildExplorationSlopes3DV1({corridors:[corridor],width:280,height:210,levelAt:()=>2});
 const heights=top.position.filter((_,i)=>i%3===1);
 assert.ok(Math.abs(Math.min(...heights)-explorationHeight3DV1(2))<.05);
 assert.ok(Math.abs(Math.max(...heights)-explorationHeight3DV1(4))<.05);
});
test('a tree without a 3D model keeps its picture',()=>{
 assert.equal(explorationTreeStyle3DV1('exploration.tree.forest.broadleaf.01'),'broadleaf');
 assert.equal(explorationTreeStyle3DV1('exploration.tree.forest.pine.01'),'pine');
 assert.equal(explorationTreeStyle3DV1('exploration.tree.fantasy.blossom.01'),'blossom');
 for(const id of ['user.object.tree.1','exploration.tree.fantasy.unknown.01','',null])assert.equal(explorationTreeStyle3DV1(id),null);
});
test('every drawn 3D tree ships its pictures',()=>{
 const folder='assets/exploration/objects/trees/models-3d/';
 const keys=Object.keys(EXPLORATION_TREE_MODELS_3D_V1),snowy=keys.filter(key=>/^(snow|japan)\./.test(key)),plants=Object.keys(EXPLORATION_PLANTS_3D_V1);
 assert.deepEqual(keys.filter(key=>!snowy.includes(key)&&!plants.includes(key)),['pine_dense','spruce_tall','pine','blossom','ancient_blossom','ancient_twist']);
 for(const [key,{clumps}] of Object.entries(EXPLORATION_TREE_MODELS_3D_V1)){
  if(!snowy.includes(key)&&!plants.includes(key))assert.equal(explorationTreeStyle3DV1(`exploration.tree.${clumps?'fantasy':'forest'}.${key}.01`),key);
  for(const name of explorationTreePictures3DV1(key))assert.ok(existsSync(folder+name+'.webp'),name);
 }
 // Every snowy and Japanese tree of the catalogue.
 const catalogue=listNativeObjectDefinitions().map(d=>d.visual?.assetId).filter(id=>/tree\.(snow|japan)\./.test(id));
 assert.equal(snowy.length,27);assert.deepEqual(catalogue.filter(id=>!explorationTreeStyle3DV1(id)),[]);
});
test('a snowy conifer keeps one top, on the axis of its trunk',()=>{
 for(const [name,{axis,origin}] of Object.entries(EXPLORATION_SNOW_CONIFERS_3D_V1)){
  const {position,uv,tone}=buildExplorationSnowConifer3DV1(name);
  assert.ok(position.length&&[...position,...uv,...tone].every(Number.isFinite),name);
  if(!axis)continue;
  const peak=Math.max(...position.filter((_,i)=>i%3===1));
  for(let i=0;i<position.length;i+=3)if(position[i+1]>peak-.05)assert.ok(Math.hypot(position[i]-(axis-origin[0])/94,position[i+2])<.12,name);
 }
});
test('houses and props have their model, plants belong to the vegetation',()=>{
 const model=id=>explorationObjectModel3DV1(id)?.key??null;
 assert.equal(model('object.building.house.red_tile_2p5d.front.01'),'house:red_tile');
 assert.equal(model('object.building.inn.golden_thatch_2p5d.side.01'),'house:golden_thatch');
 // The older straight-on drawings of the same houses share these models.
 for(const [id,key] of [['house.red_tile','red_tile'],['house.blue_cottage','blue_cottage'],['inn.golden_thatch','golden_thatch']])
  for(const view of ['','.side','.back'])assert.equal(model(`object.building.${id}${view}.01`),'house:'+key);
 assert.equal(model('object.building.house.fantasy_wood_stone.01'),'house:fantasy_wood_stone');
 assert.equal(model('object.decor.genesis.barrel_wood.01'),'prop:barrel_wood');
 assert.equal(model('object.decor.genesis.bush_green.01'),null);
 for(const id of ['object.building.house.fantasy_wood_stone_2p5d.unknown.01','object.building.house.unknown_2p5d.front.01','object.decor.genesis.farm_vertical.01',
  'object.decor.genesis.flower_vase.01','object.decor.genesis.toString.01','user.object.1',null]){assert.equal(model(id),null,String(id));assert.equal(explorationPlant3DV1(id),null,String(id));}
});
test('every bush, flower and grass of the catalogue has its 3D plant and picture',()=>{
 const catalogue=listNativeObjectDefinitions().map(d=>d.visual?.assetId).filter(id=>/genesis\.(bush_|daisy_|flower_(?!vase)|grass_|ground_|meadow_|purple_)/.test(id));
 assert.equal(catalogue.length,28);assert.equal(Object.keys(EXPLORATION_PLANTS_3D_V1).length,28);
 for(const id of catalogue)assert.ok(explorationPlant3DV1(id),id);
 // Every flower stays inside the picture it is cut from.
 for(const [key,{sheet,flowers=[],white}] of Object.entries(EXPLORATION_PLANTS_3D_V1))for(const [u,v,w,h] of flowers)
  assert.ok(u+w<=sheet[0]&&v+h<=sheet[1]&&v>=white,key);
});
test('the snowy round houses have their model, turned as each drawing shows them',()=>{
 const picture={width:384,height:384},catalogue=listNativeObjectDefinitions();
 for(const name of EXPLORATION_ROUND_HOUSES_3D_V1){
  const {variants}=catalogue.find(d=>d.id===`objectdef.building.house.snow_${name}_2p5d.01`).visual;
  assert.deepEqual(variants.map(v=>explorationObjectModel3DV1(v.assetId)?.turn),[0,Math.PI/2,Math.PI]);
  for(const file of explorationRoundHousePictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
  for(const part of buildExplorationRoundHouse3DV1(name,[picture,picture,picture],image=>image))
   assert.ok(part.position.length&&[...part.position,...part.uv,...part.tone].every(Number.isFinite),name);
 }
});
test('the flowered rock has its model, and only its stones stop a walker',()=>{
 assert.equal(explorationObjectModel3DV1('object.rock.japan.flower_rock.01')?.key,'flower_rock');
 for(const file of explorationFlowerRockPictures3DV1())assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
 const parts=buildExplorationFlowerRock3DV1('',[{},{}]);
 for(const p of parts)assert.ok(p.position.length&&[...p.position,...p.uv,...p.tone].every(Number.isFinite));
 assert.deepEqual(parts.map(p=>!!p.soft),[false,false,true]);
});
test('the Japanese village is in the catalogue, with its models and drawings',()=>{
 const catalogue=listNativeObjectDefinitions(),manifest=JSON.parse(readFileSync('assets/exploration/objects/manifest.japan-village.v1.json','utf8'));
 for(const {assetId,path,sha256} of manifest.files){
  assert.equal(resolveWorldObjectAsset(assetId)?.path,'./'+path);
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),sha256,path);
 }
 for(const name of EXPLORATION_JAPAN_HOUSES_3D_V1){
  const {variants}=catalogue.find(d=>d.id===`objectdef.building.japan.${name}_2p5d.01`).visual;
  assert.equal(new Set(variants.map(v=>explorationObjectModel3DV1(v.assetId).turn)).size,3);
  for(const file of explorationJapanHousePictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
  for(const part of buildExplorationJapanHouse3DV1(name,[{}],null,THREE))
   assert.ok(part.position.length&&[part.position,part.uv,part.tone].every(list=>list.every(Number.isFinite)),name);
 }
 // Without snow on the wood; only the wisterias have hanging bunches.
 for(const [key,tree] of Object.entries(EXPLORATION_JAPAN_TREES_3D_V1)){
  const {snow,leaves,cards,...parts}=buildExplorationJapanTree3DV1(THREE,key);
  assert.ok(!snow?.position.length,key);assert.equal(!!cards?.length,!!tree.pads?.length,key);
  for(const part of [...Object.values(parts),...(leaves?[leaves]:[])])assert.ok(part.position.length&&part.position.every(Number.isFinite),key);
  for(const {cell:[u,v,w,h]} of cards??[])assert.ok(v>=0&&v+h<=1.001&&Math.min(u,u+w)>=0&&Math.max(u,u+w)<=1,key);
 }
});
test('the other snowy houses have their model and their own painting',()=>{
 const catalogue=listNativeObjectDefinitions();
 for(const name of EXPLORATION_SNOW_HOUSES_3D_V1){
  const {variants}=catalogue.find(d=>d.id===`objectdef.building.house.snow_${name}_2p5d.01`).visual;
  assert.ok(variants.every(v=>explorationObjectModel3DV1(v.assetId)?.key==='snow:'+name));
  assert.equal(new Set(variants.map(v=>explorationObjectModel3DV1(v.assetId).turn)).size,3);
  for(const file of explorationSnowHousePictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
  for(const part of buildExplorationSnowHouse3DV1(name,[{}],null,THREE))
   assert.ok(part.position.length&&[part.position,part.uv,part.tone].every(list=>list.every(Number.isFinite)),name);
 }
});
test('the windmill keeps its sails apart, so that they turn and block nobody',()=>{
 const {variants}=listNativeObjectDefinitions().find(d=>d.id==='objectdef.building.windmill.01').visual;
 assert.deepEqual(variants.map(v=>explorationObjectModel3DV1(v.assetId)?.turn),[0,.55,-.55]);
 assert.equal(explorationObjectModel3DV1('object.animation.wind_turbine.front.01'),null);
 for(const file of explorationWindmillPictures3DV1())assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
 const parts=buildExplorationWindmill3DV1('windmill',['wall','roof','details'],null,THREE);
 for(const part of parts){
  assert.ok(part.position.length&&[part.position,part.uv,part.tone].every(list=>list.every(Number.isFinite)));
  assert.equal(part.uv.length/2,part.position.length/3);assert.equal(part.tone.length,part.position.length);
 }
 assert.equal(parts.filter(part=>part.spin).length,1);
 const foot=modelFootprint3DV1(parts.filter(part=>!part.spin&&!part.soft).map(part=>part.position),.22);
 assert.ok(foot.length<2.7&&foot.width<3.2);
});
test('each 2.5D bridge has its model and ships both drawings it needs',()=>{
 for(const name of ['stone_arch','cobblestone','castle','elegant','wood_rustic','old_wood','earth_crossing']){
  for(const view of ['horizontal','vertical','diagonal_left','diagonal_right'])
   assert.equal(explorationObjectModel3DV1(`object.bridge.${name}_2p5d.${view}.01`).key,'bridge:'+name);
  for(const file of explorationBridgePictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
 }
 assert.equal(explorationObjectModel3DV1('object.bridge.wood.rope_bank.01'),null);
});
test('each 2.5D stair has its model and ships both drawings it needs',()=>{
 const picture={width:384,height:384};
 for(const name of ['stone_rustic','stone_cobble_town','stone_fortress_dark','stone_ruins_moss','stone_cliff_moss','stone_temple','marble_palace',
  'timber_stone_village','wood_rustic','earth_log_path']){
  assert.equal(explorationObjectModel3DV1(`object.stairs.${name}_2p5d.side.01`).key,'stairs:'+name);
  for(const file of explorationStairsPictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
  for(const part of buildExplorationStairs3DV1(name,[picture,picture],image=>image))
   assert.ok(part.position.length&&[...part.position,...part.uv].every(Number.isFinite),name);
 }
 assert.equal(explorationObjectModel3DV1('object.stairs.stone.simple.01'),null);
});
test('the three small houses with an entrance have their model and can be placed on a map',()=>{
 const placeable=new Set(listSculptPlaceableDefinitions().map(d=>d.id)),sheet=()=>({width:768,height:768});
 for(const name of ['wood','stone_redroof','tavern_golden']){
  assert.equal(explorationObjectModel3DV1(`object.door.fantasy.${name}.01`).key,'door:'+name);
  for(const file of explorationDoorPictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
  const [door]=buildExplorationDoor3DV1(name,[],null,sheet);
  assert.ok(door.position.length&&[...door.position,...door.uv].every(Number.isFinite),name);
  const id=`objectdef.door.fantasy.${name}.01`;
  assert.ok(placeable.has(id),id);assert.equal(objectDefinitionCatalogV1.get(id).footprint.enabled,true);
 }
});
test('the rounded cliff starts exactly on the plateau edge, without a gap',()=>{
 const built=buildExplorationGround3DV1({terrain:sculptDemo()}),key=(p,i)=>p.slice(i,i+3).map(v=>v.toFixed(4)).join();
 const edge=new Set();for(let i=0;i<built.tops.position.length;i+=3)edge.add(key(built.tops.position,i));
 assert.ok(built.lips.position.length>0);
 // Lip quads are written as corners 0,1,2,0,2,3: corners 0 and 1 are the edge.
 for(let i=0;i<built.lips.position.length;i+=18)for(const n of [0,3])assert.ok(edge.has(key(built.lips.position,i+n)));
});
test('the 3D height of an object is saved with the map, 0 leaves no trace',()=>{
 const start=appendSculptPreviewObject(appendSculptPreviewObject([],{definitionId:'objectdef.bridge.elegant_2p5d.01',x:300,y:300}),
  {definitionId:'objectdef.bridge.elegant_2p5d.01',x:600,y:300});
 const [a,b]=start,one=updateSculptPreviewObjectLift3DV1(start,a.id,{lift3d:-35});
 assert.equal(one[0].overrides.lift3d,-35);assert.ok(!('lift3d' in one[1].overrides));
 assert.equal(resolveWorldObjectPlacement(one[0]).lift3d,-35);
 assert.deepEqual(one[0].transform,a.transform);
 assert.equal(normalizeSculptPreviewObjects(JSON.parse(JSON.stringify(one)))[0].overrides.lift3d,-35);
 assert.equal(updateSculptPreviewObject(one,a.id,{x:310})[0].overrides.lift3d,-35,'another edit keeps the height');
 assert.deepEqual(updateSculptPreviewObjectLift3DV1(one,a.id,{lift3d:0}),start);
 assert.deepEqual(updateSculptPreviewObjectLift3DV1(start,b.id,{scope:'model',lift3d:999}).map(o=>o.overrides.lift3d),[200,200]);
});

// Four walls, 4 units wide and 2 deep, under a much wider roof.
const wall=(x0,z0,x1,z1,y0,y1)=>[x0,y0,z0,x1,y0,z1,x1,y1,z1,x0,y0,z0,x1,y1,z1,x0,y1,z0];
const HUT=[[...wall(-2,-1,2,-1,0,3),...wall(-2,1,2,1,0,3),...wall(-2,-1,-2,1,0,3),...wall(2,-1,2,1,0,3),...wall(-5,-5,5,5,3,4)]];
const toMap=Object.assign((x,z)=>({x:x*10+100,y:z*10+100}),{unit:10});
test('a model takes the ground of its walls, filled, without its roof',()=>{
 const foot=modelFootprint3DV1(HUT,.22);
 assert.ok(Math.abs(foot.length-4)<1e-6&&Math.abs(foot.width-2)<1e-6);
 const placed=placedFootprint3DV1(foot,{x:0,z:0,turn:Math.PI/2,scaleX:1,scaleZ:1},toMap);
 const hit=(x,y)=>circleIntersectsWorldObjectObstacleV1(x,y,1,placed);
 assert.ok(hit(100,118)&&hit(108,100),'turned a quarter: long from north to south');
 assert.ok(!hit(118,100)&&!hit(130,130));
});
test('a picture gets a rounded volume behind the front of its native contact',()=>{
 const foot=pictureFootprint3DV1({x:50,y:40,rotation:0,length:100,width:20});
 assert.equal(foot.y+foot.width/2,50);assert.equal(foot.length,100);
 const hit=(x,y)=>circleIntersectsWorldObjectObstacleV1(x,y,1,foot);
 assert.ok(hit(50,foot.y));assert.ok(!hit(3,48),'rounded corner');
});
test('models only stop a walking actor, who can always leave them',()=>{
 const terrain=createSculptTerrain({width:20,height:20}),world={width:560,height:420,objects:[],obstacles:[]};
 const foot=placedFootprint3DV1(modelFootprint3DV1(HUT,.22),{x:10,z:10,turn:0,scaleX:2,scaleZ:2},toMap);
 const context={sculptNavigation:{terrain,cellWidth:28,cellHeight:21,projectionRise:18},modelFootprints:Object.freeze([foot])};
 const walk=(x,y,input,ctx=context)=>{const a={x,y,radius:5,locomotion:{modes:['ground']}};for(let i=0;i<120;i++)stepMovement(world,a,input,1/60,{maxSpeed:80},undefined,ctx);return a;};
 assert.ok(walk(120,200,{x:1,y:0}).x<=155.5,'stops at the wall');
 assert.ok(walk(120,200,{x:1,y:0},{...context,modelFootprints:null}).x>270,'2.5D is unchanged');
 assert.ok(walk(200,200,{x:1,y:0}).x>250,'walks out when the view has just changed');
 assert.equal(isBlocked(world,{x:200,y:200,radius:5,locomotion:{modes:['ground']}},200,200,undefined,context),false,'a saved position stays valid');
});

test('the universe default sits between the player and the map',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 assert.equal(readExplorationUniverseRenderV1(storage,'u1'),null);
 writeExplorationUniverseRenderV1(storage,'u1',{engine:'3d',vegetation:'3d'});
 const universe=readExplorationUniverseRenderV1(storage,'u1');
 assert.deepEqual(resolveExplorationRenderV1(null,{},universe),{engine:'3d',vegetation:'3d',outskirts:'normal',seeThrough:true});
 assert.deepEqual(resolveExplorationRenderV1(null,{engine:'2.5d'},universe),{engine:'2.5d',vegetation:'3d',outskirts:'normal',seeThrough:true});
 assert.equal(readExplorationUniverseRenderV1(storage,null),null,'other universes keep their own');
 writeExplorationUniverseRenderV1(storage,'u1',{engine:'',seeThrough:false});
 assert.deepEqual(resolveExplorationRenderV1({explorationRender:{engine:'3d'}},{},readExplorationUniverseRenderV1(storage,'u1')),{engine:'3d',vegetation:'images',outskirts:'normal',seeThrough:false},'the map still decides the view');
 writeExplorationUniverseRenderV1(storage,'u1',{engine:'',seeThrough:true});assert.equal(data.size,0);
 assert.equal(resolveExplorationRenderV1({explorationRender:{engine:'3d'}},{},null).engine,'3d');
});

test('the six validated rocks have a volume painted with their own drawing, the others keep their picture',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js');
 const rocks=listNativeObjectDefinitions().filter(d=>d.kind==='rock').map(d=>d.visual.assetId);
 assert.equal(rocks.filter(explorationRock3DV1).length,EXPLORATION_ROCKS_3D_V1.length);assert.equal(EXPLORATION_ROCKS_3D_V1.length,6);
 assert.equal(explorationObjectModel3DV1('object.rock.gray.tall_spire.01').type,'rock');
 assert.equal(explorationObjectModel3DV1('object.rock.volcanic.dark_spire.01'),null);
 // A drawing whose stone fills the middle: the painted canvas has no hole left.
 const size=32,inside=(x,y)=>x>5&&x<26&&y>8&&y<28;let painted=null;
 const context={drawImage(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(data){painted=data.data;},
  getImageData(_x,_y,w,h){const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inside(x,y))data.set([90,80,70,255],(y*w+x)*4);return {data};}};
 const before=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  for(const name of EXPLORATION_ROCKS_3D_V1){
   const [stone,rim]=buildExplorationRock3DV1(THREE,name,{width:size,height:size});
   for(const part of [stone,rim]){
    assert.ok(part.position.length>900&&part.position.every(Number.isFinite),name);
    assert.equal(part.uv.length/2,part.position.length/3);
   }
   for(let i=0;i<painted.length;i+=4)assert.deepEqual([...painted.slice(i,i+4)],[90,80,70,255]);
   assert.deepEqual(buildExplorationRock3DV1(THREE,name,{width:size,height:size})[0].position,stone.position,'same rock at every visit');
  }
 }finally{globalThis.document=before;}
});
test('the country goes on around the map, whatever stands on its border',()=>{
 const W=12,H=10,at=(x,y)=>y*W+x,levels=new Array(W*H).fill(2),waterLevels=new Array(W*H).fill(-1);
 for(let y=0;y<H;y++)levels[at(W-1,y)]=12; // a high cliff closes the east
 for(let y=0;y<H;y++)waterLevels[at(4,y)]=3; // a river leaves by the north and the south
 const terrain=createSculptTerrain({width:W,height:H,levels,waterLevels}),pools=explorationWater3DV1(terrain);
 const size={tileWidth:28,tileHeight:21},around=buildExplorationSurroundings3DV1({terrain,levels:pools.levels,pools:pools.cells,...size});
 assert.ok(around.ground.position.every(Number.isFinite));
 const xs=around.ground.position.filter((_,i)=>i%3===0),far=Math.max(...xs);
 assert.ok(far>100&&Math.min(...xs)<-100);
 // It meets the border exactly, and the land far away is low.
 assert.equal(around.edge(W,5),explorationHeight3DV1(12));assert.equal(around.edge(2,0),explorationHeight3DV1(2));
 assert.ok(around.low<=2.5);
 // The river goes on outside, then stops against another bank.
 const north=around.cells.filter(c=>c.wet&&c.col===4&&c.row<0);
 assert.ok(north.length>=3&&north.length<9);assert.ok(around.cells.every(c=>c.from%W===4));
 const water=buildExplorationWater3DV1({terrain,cells:[...pools.cells,...around.cells],materials:new Array(W*H).fill('water.clear_blue'),pattern:{width:168,height:126},...size}).get('water.clear_blue');
 assert.equal(water.position.length/3,water.uv.length/2);assert.equal(water.over,false);
 const rim=buildExplorationRim3DV1({terrain,levels:pools.levels,edge:around.edge,...size});
 assert.ok(rim.position.every(Number.isFinite));
});
test('the country around the map has woods, a stream and its bridge, always the same',()=>{
 const W=40,H=30,size={tileWidth:28,tileHeight:21},levels=new Array(W*H).fill(2),width=W*28,height=H*21;
 const build=(waterLevels,exits=[])=>{
  const terrain=createSculptTerrain({width:W,height:H,levels,...(waterLevels?{waterLevels}:{})}),pools=explorationWater3DV1(terrain);
  return buildExplorationSurroundings3DV1({terrain,levels:pools.levels,pools:pools.cells,stream:true,exits,...size});
 };
 const exits=[{x:800,y:20}],around=build(null,exits),{stream}=around;
 assert.equal(stream.side,'north');assert.equal(stream.bridge.x,800,'the bridge carries on the path');
 assert.ok(around.cells.some(c=>c.wet)&&around.cells.every(c=>c.row<0));
 assert.ok(around.at(stream.bridge.x,stream.bridge.y)<stream.level,'the bed is dug');
 assert.equal(around.edge(20,0),explorationHeight3DV1(2),'the map border does not move');
 const image={width:8,height:8},tree={kind:'tree',assetId:'object.tree.forest.oak.01',image,width:190,height:190,angle:0,id:'t',contact:{}},
  neutral=explorationOutskirtsNeutralV1('grass.forest',id=>objectDefinitionCatalogV1.get(id)).map(n=>({...n,image,angle:0}));
 const place=options=>placeExplorationOutskirts3DV1({objects:[tree],neutral,exits,width,height,around,...options}),list=place();
 assert.deepEqual(place(),list);
 for(const o of list){
  assert.ok(o.x<0||o.y<0||o.x>width||o.y>height,'nothing is added on the map');
  assert.ok(Number.isFinite(o.level)&&!o.contact);
  if(o.kind!=='bridge')assert.ok(!around.wet(o.x,o.y));
 }
 for(const kind of ['tree','rock','decor'])assert.ok(list.some(o=>o.kind===kind),kind);
 assert.equal(list.filter(o=>o.kind==='bridge').length,1);
 assert.equal(place({amount:'none'}).length,0);
 assert.ok(place({amount:'few'}).length<list.length&&list.length<place({amount:'many'}).length);
 // Water already leaves by every side: no second stream.
 const cross=new Array(W*H).fill(-1);for(let x=0;x<W;x++)cross[15*W+x]=3;for(let y=0;y<H;y++)cross[y*W+20]=3;
 assert.equal(build(cross).stream,null);
 assert.deepEqual(normalizeExplorationRenderV1({outskirts:'few'}),{outskirts:'few'});
 assert.equal(normalizeExplorationRenderV1({outskirts:'normal'}),null);
});
test('bridges, walls, gates and lanterns of the Japanese village have their drawing and their model',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js'),catalogue=listNativeObjectDefinitions(),before=globalThis.document;
 const context=new Proxy({},{get:(own,key)=>key in own?own[key]:()=>({addColorStop(){}}),set:(own,key,value)=>{own[key]=value;return true;}});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  for(const name of EXPLORATION_JAPAN_WORKS_3D_V1){
   const definition=catalogue.find(d=>[`objectdef.decor.japan.${name}.01`,`objectdef.bridge.japan_${name}.01`].includes(d.id));
   assert.ok(definition,name);
   for(const id of definition.visual.variants?.map(v=>v.assetId)??[definition.visual.assetId]){
    assert.equal(explorationObjectModel3DV1(id)?.key,'work:'+name);assert.ok(existsSync(resolveWorldObjectAsset(id).path),id);
   }
   assert.equal(definition.kind==='bridge',!!explorationJapanWork3DV1(definition.visual.assetId).bridge);
   for(const file of explorationJapanWorkPictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
   for(const part of buildExplorationJapanWork3DV1(name,[{},{}],null,THREE)){
    assert.ok(part.position.length>30&&part.position.every(Number.isFinite)&&part.uv.every(Number.isFinite),name);
    assert.equal(part.uv.length/2,part.position.length/3);assert.equal(part.tone.length,part.position.length);
   }
  }
 }finally{globalThis.document=before;}
 const solid=id=>!!catalogue.find(d=>d.id===`objectdef.decor.japan.${id}.01`).collision;
 assert.deepEqual(['wall','gate','well','torii','gate_open'].map(solid),[true,true,true,false,false],'one walks through the open gates');
});
test('only the 2.5D picture closes the ground behind a cliff',()=>{
 const W=20,H=20,levels=new Array(W*H).fill(2);
 for(let y=12;y<H;y++)for(let x=0;x<W;x++)levels[y*W+x]=10;
 const terrain=createSculptTerrain({width:W,height:H,levels}),walker={x:280,y:100,radius:5,locomotion:{modes:['ground']}};
 const base={terrain,cellWidth:28,cellHeight:21,maxStepUp:0,maxStepDown:0};
 assert.equal(isSculptNavigationBlocked({...base,projectionRise:18},walker,280,200),true);
 assert.equal(isSculptNavigationBlocked({...base,projectionRise:0},walker,280,200),false);
 // The cliff itself still stops the hero, and he can walk back out in 2.5D.
 assert.equal(isSculptNavigationBlocked({...base,projectionRise:0},walker,280,262),true);
 assert.equal(isSculptNavigationBlocked({...base,projectionRise:18},{...walker,y:200},280,196),false);
 const main=readFileSync('src/sculpt-lab-main.js','utf8');
 assert.match(main,/projectionRise:restoring\|\|sculpt3D\.active\?0:SCULPT_TILE\.rise/);
});
test('a relief keeps the wall painted in the editor, a hill its flank',()=>{
 const levels=new Array(400).fill(2);for(let y=6;y<12;y++)for(let x=6;x<12;x++)levels[y*20+x]=5;
 const terrain=createSculptTerrain({width:20,height:20,levels});
 const plain=buildExplorationGround3DV1({terrain}),brick=buildExplorationGround3DV1({terrain,faceAt:()=>'brick'});
 assert.equal(plain.clad.size,0);assert.equal(brick.walls.position.length,0);
 assert.deepEqual(brick.clad.get('brick').position,plain.walls.position);
 assert.equal(plain.walls.tone.length,plain.walls.position.length);
 const hill=buildExplorationHills3DV1({hills:[{x:280,y:210,radius:80,inner:.5,baseLevel:2,wall:'rock'}],width:560,height:420,lift:(x,y)=>Math.max(0,3*Math.min(1,2*(1-Math.hypot(x-280,y-210)/80)))}).get('rock');
 assert.ok(hill.position.every(Number.isFinite)&&hill.uv.every(Number.isFinite));
 assert.ok(Math.max(...hill.position.filter((_,i)=>i%3===1))>1.4);
});
test('the foam follows the rounded shore, and unpainted water leaves no hole',()=>{
 const W=30,H=24,size={tileWidth:28,tileHeight:21},waterLevels=new Array(W*H).fill(-1),materials=new Array(W*H).fill('water.turquoise');
 for(let y=6;y<18;y++)for(let x=6;x<22;x++)waterLevels[y*W+x]=3;
 for(let y=10;y<13;y++)for(let x=10;x<13;x++)materials[y*W+x]='water.clear_blue';
 const terrain=createSculptTerrain({width:W,height:H,waterLevels}),{levels,cells}=explorationWater3DV1(terrain);
 const built=buildExplorationGround3DV1({terrain:{width:W,height:H,levels},...size});
 const shore=explorationShore3DV1({cells,...size,dry:explorationDryLand3DV1({...built,groundAt:()=>9})});
 const at=(x,y)=>shore.distance[Math.floor((y-shore.y)/7)*shore.columns+Math.floor((x-shore.x)/7)];
 assert.equal(at(5.2*28,12*21),0,'the bank is dry');assert.equal(at(14*28,12*21),32,'open water is far from it');
 const near=at(6*28+10,12*21);assert.ok(near>2&&near<24,String(near));
 const build=list=>buildExplorationWater3DV1({terrain,cells,materials:list,pattern:{width:168,height:126},...size});
 assert.deepEqual([...build(materials).keys()],['water.turquoise']);
 // A second water chosen by the author stays, softly laid over the first.
 const two=build(materials.map(id=>id==='water.clear_blue'?'water.swamp':id));
 assert.deepEqual([...two].map(([id,part])=>[id,part.over]),[['water.turquoise',false],['water.swamp',true]]);
});
test('changing map never goes through the other view',async()=>{
 const before=globalThis.document,made=[];
 const element=()=>({hidden:false,append(){},insertBefore(){},setAttribute(){},addEventListener(){},remove(){},blur(){}});
 globalThis.document={createElement:tag=>{const e=element();e.tag=tag;made.push(e);return e;}};
 try{
  let state={navigating:true,ready:true},complete=false,draws=0,engine='3d';
  const view={draw(){draws++;},get complete(){return complete;}};
  const control=createExploration3DControllerV1({host:element(),storage:null,getWorld:()=>({explorationRender:{engine}}),isShown:()=>state,
   requestDraw:()=>control.paint(()=>({})),notify(){},events:null,load:async()=>[{},{createExploration3DViewV1:()=>view}]});
  let frames=0;const frame=async()=>{if(++frames===5)complete=true;};
  await control.arrive({frame});
  assert.ok(control.active&&frames>=5,'waits for every model');
  const canvas=made.find(e=>e.tag==='canvas'),seen=draws;
  state={navigating:true,ready:false,held:true};
  assert.equal(control.paint(()=>({})),true);assert.equal(canvas.hidden,false);assert.equal(draws,seen,'the last picture stays');
  state={navigating:true,ready:false,held:false};
  assert.equal(control.paint(()=>({})),false);assert.equal(canvas.hidden,true);
  state={navigating:true,ready:true};engine='2.5d';frames=0;
  await control.arrive({frame});assert.equal(frames,0,'2.5D does not wait');
 }finally{globalThis.document=before;}
});
test('shop, inn, bell tower, forge, doors and screens have their drawing and a light model',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js'),catalogue=listNativeObjectDefinitions(),before=globalThis.document;
 const context=new Proxy({},{get:(own,key)=>key in own?own[key]:()=>({}),set:(own,key,value)=>{own[key]=value;return true;}});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  assert.equal(EXPLORATION_JAPAN_TOWN_3D_V1.length,12);
  for(const name of EXPLORATION_JAPAN_TOWN_3D_V1){
   const definition=catalogue.find(d=>[`objectdef.decor.japan.${name}.01`,`objectdef.building.japan.${name}_2p5d.01`].includes(d.id)),id=definition?.visual.assetId;
   assert.equal(explorationObjectModel3DV1(id)?.key,'town:'+name);assert.ok(existsSync(resolveWorldObjectAsset(id).path),id);
   assert.ok(definition.kind==='building'?definition.footprint.enabled:definition.collision,'one does not walk through '+name);
   for(const file of explorationJapanTownPictures3DV1(name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
   let triangles=0;
   for(const part of buildExplorationJapanTown3DV1(name,[{},{},{},{}],null,THREE)){
    assert.ok(part.position.every(Number.isFinite)&&part.uv.every(Number.isFinite),name);
    assert.equal(part.uv.length/2,part.position.length/3);assert.equal(part.tone.length,part.position.length);triangles+=part.position.length/9;
   }
   assert.ok(triangles<50000,name+' '+triangles);
  }
 }finally{globalThis.document=before;}
});
test('driftwood and roots, hollow trunk and stump included, have a light model',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js'),wood=n=>`object.decor.aquatic.03_bois_et_racines.bois_${n}`;
 const catalogue=listNativeObjectDefinitions().map(d=>d.visual?.assetId);
 assert.deepEqual([...EXPLORATION_DRIFTWOODS_3D_V1].sort(),['01','02','03','04','05','06','07','08']);
 for(const file of explorationDriftwoodPictures3DV1())assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
 for(const name of EXPLORATION_DRIFTWOODS_3D_V1){
  assert.ok(catalogue.includes(wood(name)),name);assert.equal(explorationObjectModel3DV1(wood(name)).key,'driftwood:'+name);
  const parts=buildExplorationDriftwood3DV1(name,[{},{},{}],null,THREE);let triangles=0;
  for(const p of parts){
   assert.ok([...p.position,...p.uv,...p.tone].every(Number.isFinite),name);
   assert.equal(p.uv.length/2,p.position.length/3);assert.equal(p.tone.length,p.position.length);triangles+=p.position.length/9;
  }
  assert.ok(triangles>1000&&triangles<25000,name+' '+triangles);assert.deepEqual(parts.map(p=>!!p.soft),[false,false,false,false,true]);
 }
});
test('water rocks take their sides from the drawing of the map, with outward normals',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js'),before=globalThis.document;
 const pixels=()=>({data:new Uint8ClampedArray(256*256*4)}),context=new Proxy({},{get:(_,k)=>k==='getImageData'?pixels:()=>({}),set:()=>true});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const drawn=listNativeObjectDefinitions().map(d=>d.visual?.assetId).filter(id=>/aquatic\.01_rochers/.test(id));
  assert.equal(drawn.length,6);assert.equal(EXPLORATION_WATER_ROCKS_3D_V1.length,6);
  for(const file of explorationWaterRockPictures3DV1())assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
  for(const id of drawn){
   const model=explorationObjectModel3DV1(id);assert.equal(model?.type,'water_rock',id);
   const parts=buildExplorationWaterRock3DV1(model.name,[{},{}],image=>image,THREE,{});let triangles=0;
   for(const p of parts){
    assert.ok([p.position,p.uv,p.tone,p.normal??[],p.grain??[]].every(list=>list.every(Number.isFinite)),id);
    assert.equal(p.uv.length/2,p.position.length/3);assert.equal(p.tone.length,p.position.length);triangles+=p.position.length/9;
   }
   const [stone]=parts;assert.equal(stone.stone.length,2);assert.equal(stone.normal.length,stone.position.length);assert.equal(stone.grain.length,stone.position.length);
   assert.ok(triangles>5000&&triangles<20000,id+' '+triangles);
  }
 }finally{globalThis.document=before;}
});
test('stilt houses, boats, piers, ruins and the statue fetch their builders on demand',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js'),before=globalThis.document;
 const context=new Proxy({},{get:()=>()=>({}),set:()=>true});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const drawn=listNativeObjectDefinitions().map(d=>d.visual?.assetId).filter(id=>/aquatic\.0[4-7]_/.test(id));
  assert.equal(drawn.length,22);
  const files=new Set();
  for(const id of drawn){
   const model=explorationObjectModel3DV1(id);assert.equal(model?.type,'water_work',id);
   if(!explorationWaterWorkReady3DV1(model.name))await new Promise(done=>{const wait=()=>explorationWaterWorkReady3DV1(model.name)?done():setTimeout(wait,5);wait();});
   const names=explorationWaterWorkPictures3DV1(model.name),pictures=names.map(file=>({file,width:100,height:100}));names.forEach(file=>files.add(file));
   const parts=buildExplorationWaterWork3DV1(model.name,pictures,null,THREE,{width:200,height:200});let triangles=0;
   for(const p of parts){
    assert.ok(p.picture,id+' misses a picture');
    assert.ok([p.position,p.uv,p.tone].every(list=>list.every(Number.isFinite)),id);
    assert.equal(p.uv.length/2,p.position.length/3);assert.equal(p.tone.length,p.position.length);triangles+=p.position.length/9;
   }
   // Every picture it waits for is used.
   for(const picture of pictures)if(!picture.file.endsWith('rpierre'))assert.ok(parts.some(p=>p.picture===picture||p.behind===picture),id+' '+picture.file);
   assert.ok(triangles>3000&&triangles<30000,id+' '+triangles);
  }
  for(const file of files)assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
 }finally{globalThis.document=before;}
});
test('every water plant of the editor has a light model that nobody bumps into',async()=>{
 const THREE=await import('../src/render3d/vendor/three.module.min.js'),before=globalThis.document;
 const context=new Proxy({},{get:()=>()=>({}),set:()=>true});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const drawn=listNativeObjectDefinitions().map(d=>d.visual?.assetId).filter(id=>/02_vegetation_aquatique/.test(id));
  assert.equal(drawn.length,14);assert.equal(EXPLORATION_WATER_PLANTS_3D_V1.length,14);
  for(const id of drawn){
   const model=explorationObjectModel3DV1(id);assert.equal(model?.type,'water_plant',id);
   for(const file of explorationWaterPlantPictures3DV1(model.name))assert.ok(existsSync(`assets/exploration/objects/${file}.webp`),file);
   const parts=buildExplorationWaterPlant3DV1(model.name,[],null,THREE,{});let triangles=0;
   for(const p of parts){
    assert.ok(p.soft&&[p.position,p.uv,p.tone].every(list=>list.every(Number.isFinite)),id);
    assert.equal(p.uv.length/2,p.position.length/3);assert.equal(p.tone.length,p.position.length);triangles+=p.position.length/9;
   }
   assert.ok(triangles>=2&&triangles<35000,id+' '+triangles);
  }
 }finally{globalThis.document=before;}
});

test('road borders stand along the road, stop at crossings, cliffs and the edge of the map',()=>{
  const style=id=>({assetId:'road-border.'+id,width:28,scale:1,offset:0,spacing:2,opacity:1});
  const road=(id,points,border)=>({id,width:60,brushShape:'round',points,...(border?{border:{enabled:true,left:style(border),right:style(border)}}:{})});
  const plain=[{x:100,y:200},{x:300,y:200},{x:500,y:200}],crossing=road('c',[{x:300,y:50},{x:300,y:350}]);
  const place=(x,y,h)=>[x,h,y];
  for(const asset of ROAD_BORDER_ASSETS){
    const lines=roadBorderLines(roadBorderField([road('r',plain,asset.id.replace('road-border.','')),crossing]));
    assert.equal(lines.length,4,asset.id);
    assert.ok(lines.every(l=>l.points.every(p=>Math.abs(p.x-300)>=28&&Math.abs(Math.abs(p.y-200)-30)<1&&Math.sign(p.ny)===Math.sign(p.y-200))));
    const part=buildExplorationRoadBorders3DV1({lines,place,groundAt:()=>0});
    assert.ok(part.position.length>300&&part.position.every(Number.isFinite)&&part.uv.every(Number.isFinite),asset.id);
    assert.equal(part.uv.length/2,part.position.length/3);assert.equal(part.tone.length,part.position.length);
    const high=part.position.filter((_,i)=>i%3===1);assert.ok(Math.max(...high)>1&&Math.max(...high)<20,asset.id);
  }
  const lines=roadBorderLines(roadBorderField([road('r',plain,'bordure_beton')]));
  const cut=buildExplorationRoadBorders3DV1({lines,place,groundAt:(x)=>x>450?null:x>250?40:0}).position;
  for(let i=0;i<cut.length;i+=9){const x=[cut[i],cut[i+3],cut[i+6]];assert.ok(Math.max(...x)<=451&&!(Math.min(...x)<=250&&Math.max(...x)>250.01));}
});
test('modular kerbs have a volume of the size of their drawing',()=>{
  const kerbs=listNativeObjectDefinitions().filter(d=>d.library?.folderId==='decor/city/curbs');
  assert.equal(kerbs.length,7);
  for(const {visual} of kerbs){
    const model=explorationKerb3DV1(visual.assetId);assert.ok(model,visual.assetId);
    assert.equal(explorationObjectModel3DV1(visual.assetId).type,'kerb');
    const at=buildExplorationKerb3DV1(model.name,[{}],null,null,{}).flatMap(p=>p.position);
    assert.ok(at.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=(i%3===0?model.drawn/2:i%3===1?20:model.tall/2)));
  }
});
test('the ten elemental arenas are living models with their pictures, light to draw',async()=>{
  const arenas=listNativeObjectDefinitions().filter(d=>d.library?.folderId==='buildings/arenas/elemental');
  assert.equal(arenas.length,10);
  const before=globalThis.document,pen=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true});
  globalThis.document={createElement:()=>({getContext:()=>pen})};
  try{
    for(const {visual} of arenas){
      const model=explorationObjectModel3DV1(visual.assetId);assert.equal(model?.type,'arena',visual.assetId);
      await new Promise(done=>{if(explorationArenaRecipe3DV1(model.name,done))done();});
      const pictures=explorationArenaPictures3DV1(model.name);assert.ok(pictures.length>=8);
      for(const name of pictures)assert.ok(existsSync(new URL(`../assets/exploration/objects/${name}.webp`,import.meta.url)),name);
      const arena=buildExplorationArena3DV1(THREE,model.name,pictures.map(()=>new THREE.Texture()));
      let draws=0;arena.group.traverse(o=>{if(o.geometry){draws++;assert.ok(!o.geometry.attributes.position.array.some(Number.isNaN));}});
      assert.ok(draws<45,model.name+' '+draws);
      const box=new THREE.Box3();for(const m of arena.still)box.expandByObject(m);
      const size=box.getSize(new THREE.Vector3());assert.ok(size.x>3&&size.x<5&&size.y>3&&size.y<5&&size.z<5,model.name);
      arena.update(0);arena.update(1.3);
    }
  }finally{if(before)globalThis.document=before;else delete globalThis.document;}
});
test('the water settings of an object sink it and make it bob in 3D, 0 % leaves it still',async()=>{
 const {explorationAfloat3DV1,explorationBob3DV1,explorationWaterline3DV1}=await import('../src/render3d/exploration-3d-floating-v1.js');
 const still=explorationAfloat3DV1({depthPct:40,floatPct:0},2);
 assert.equal(still.sink,.8);assert.equal(Math.abs(explorationBob3DV1(still,1,2,3).y),0);
 const afloat=explorationAfloat3DV1({depthPct:0,floatPct:100},2),heights=[0,.5,1,1.5,2,2.5].map(t=>explorationBob3DV1(afloat,1,2,t).y);
 assert.equal(afloat.sink,0);assert.ok(Math.max(...heights)-Math.min(...heights)>afloat.bob);
 assert.ok(heights.every(y=>Math.abs(y)<=afloat.bob&&afloat.bob<=.15));
 // A log lying at 45°: the ripples follow it.
 const log=[];for(let i=-20;i<=20;i++)for(const w of [-.2,.2])log.push(i/10-w,0,i/10+w);
 const line=explorationWaterline3DV1([log],1);
 assert.ok(Math.abs(line.angle-Math.PI/4)<.01&&line.a>2.4&&line.b<.35);
});
