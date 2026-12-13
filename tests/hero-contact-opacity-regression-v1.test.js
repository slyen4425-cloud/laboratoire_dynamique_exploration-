import test from 'node:test';
import assert from 'node:assert/strict';
import {compileWorldObjectContactMaskV1,circleIntersectsWorldObjectObstacleV1,sweptCircleIntersectsWorldObjectObstacleV1} from '../src/core/world-object-contact-mask-v1.js';
import {createWorldObjectCollisionCacheV1,isBlocked} from '../src/core/collision.js';
import {stepMovement} from '../src/core/movement.js';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {normalizeWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {prepareMapActorPixels} from '../src/actors/map-actor-image-analysis.js';

test('moving circle cannot skip thin decor between two clear endpoints',()=>{
 const box={x:100,y:100,length:2,width:30,rotation:0};
 assert.equal(circleIntersectsWorldObjectObstacleV1(90,100,5,box),false);
 assert.equal(circleIntersectsWorldObjectObstacleV1(110,100,5,box),false);
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(90,100,110,100,5,box),true);
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(90,120,110,120,5,box),false,'exact tangent');
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(90,119,110,119,5,box),true);
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(100,100,90,100,5,box),false,'legacy overlapping actor may escape');
 const rotated={...box,rotation:Math.PI/2};
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(100,90,100,110,5,rotated),true);
});
test('sweep respects authored transparent passages and mirrored solid cells',()=>{
 const rect={x:100,y:100,length:40,width:20,rotation:0,contactMask:compileWorldObjectContactMaskV1({rows:['1000','1000']})};
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(85,80,85,120,2,rect),true);
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(115,80,115,120,2,rect),false);
 const mirror={...rect,contactMaskFlipX:true};
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(85,80,85,120,2,mirror),false);
 assert.equal(sweptCircleIntersectsWorldObjectObstacleV1(115,80,115,120,2,mirror),true);
});
test('Sculpt movement sweeps the same geometry with or without spatial cache',()=>{
 const definition={id:'fixture.contact',kind:'decor',baseSize:{width:2,height:30},
  collision:{role:'obstacle',shape:'box',widthRatio:1,heightRatio:1,offsetX:0,offsetY:0}};
 const catalog={get:id=>id===definition.id?definition:null};
 const objects=normalizeWorldObjectPlacements([{objectDefinitionId:definition.id,transform:{x:128,y:100,scaleX:1,scaleY:1}}],catalog);
 const terrain=createSculptTerrain({width:36,height:24});
 const world={width:1008,height:504,objects,obstacles:[]};
 for(const cache of [null,createWorldObjectCollisionCacheV1()]){
  const context={objectCatalog:catalog,objectCollisionCache:cache,sculptNavigation:{terrain}};
  const entity={x:118,y:100,radius:5,locomotion:{modes:['ground']}};
  assert.equal(isBlocked(world,entity,138,100,undefined,context),false,'static probe remains clear');
  stepMovement(world,entity,{x:1,y:0},.1,{maxSpeed:200},undefined,context);
  assert.equal(entity.x,118,'solid contact must stop the crossing');
  assert.equal(entity.y,100);
  stepMovement(world,entity,{x:-1,y:0},.1,{maxSpeed:200},undefined,context);
  assert.equal(entity.x,98,'free retreat remains possible');
 }
});
function rgbaFixture(){
 const width=9,height=9,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,inside=x>=2&&x<=6&&y>=2&&y<=6,highlight=x===4&&y===4;
  data.set(inside&&!highlight?[30,40,50,255]:[245,245,245,255],i);
 }
 return {width,height,data};
}
test('opaque hero highlight matching background remains opaque after auto-keying',()=>{
 const fixture=rgbaFixture(),result=prepareMapActorPixels(fixture);
 assert.equal(result.backgroundMode,'uniform-removed');
 assert.equal(result.pixels[3],0,'outer background removed');
 assert.equal(result.pixels[(4*9+4)*4+3],255,'enclosed light clothing retained');
 assert.deepEqual(result.bounds,{x:2,y:2,width:5,height:5});
 assert.equal(fixture.data[3],255,'source image unchanged');
});
test('existing authored alpha is not modified',()=>{
 const fixture=rgbaFixture();fixture.data[3]=0;fixture.data[(4*9+4)*4+3]=157;
 const result=prepareMapActorPixels(fixture);
 assert.equal(result.backgroundMode,'alpha');assert.deepEqual(result.pixels,fixture.data);
});
