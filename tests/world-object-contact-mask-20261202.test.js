import test from 'node:test';
import assert from 'node:assert/strict';
import {compileWorldObjectContactMaskV1,circleIntersectsWorldObjectObstacleV1} from '../src/core/world-object-contact-mask-v1.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';
import {createWorldObjectCollisionCacheV1} from '../src/core/collision.js';
import {createObjectDefinitionCatalog} from '../src/objects/object-definition-catalog.js';

const mask={rows:['1001','1001','1001','1001']};
const base={x:100,y:100,length:40,width:40,rotation:0,contactMask:compileWorldObjectContactMaskV1(mask)};
test('solid cells block the circle but the transparent central corridor stays open',()=>{
  assert.equal(circleIntersectsWorldObjectObstacleV1(100,100,3,base),false);
  assert.equal(circleIntersectsWorldObjectObstacleV1(85,100,3,base),true);
  assert.equal(circleIntersectsWorldObjectObstacleV1(100,100,11,base),true);
  assert.equal(circleIntersectsWorldObjectObstacleV1(100,100,3,{...base,contactMask:null}),true);
});
test('rotation and horizontal mirror follow the canonical physical rectangle',()=>{
  const asymmetric=compileWorldObjectContactMaskV1({rows:['1000']});
  const rect={...base,contactMask:asymmetric};
  assert.equal(circleIntersectsWorldObjectObstacleV1(85,100,2,rect),true);
  assert.equal(circleIntersectsWorldObjectObstacleV1(115,100,2,{...rect,contactMaskFlipX:true}),true);
  assert.equal(circleIntersectsWorldObjectObstacleV1(85,100,2,{...rect,contactMaskFlipX:true}),false);
  assert.equal(circleIntersectsWorldObjectObstacleV1(100,85,2,{...rect,rotation:Math.PI/2}),true);
});
test('invalid or empty masks cannot silently disable legacy collision',()=>{
  for(const raw of [null,{rows:['0']},{rows:['1','11']},{rows:['x']},{rows:['1'.repeat(65)]}])
    assert.equal(compileWorldObjectContactMaskV1(raw),null);
});
test('native obstacle projection and spatial cache use the same authored shape',()=>{
  const def={id:'fixture.contact',kind:'rock',baseSize:{width:40,height:40},
    visual:{assetId:'fixture'},collision:{role:'obstacle',shape:'box',widthRatio:1,heightRatio:1,offsetX:0,offsetY:0,contactMask:mask}};
  const object={...def,transform:{x:100,y:100,rotationDeg:0,scaleX:1,scaleY:1}};
  const rect=worldObjectObstacleRect(object);
  assert.ok(rect.contactMask);
  assert.equal(circleIntersectsWorldObjectObstacleV1(100,100,3,rect),false);
  const catalog=createObjectDefinitionCatalog([def]);
  const placements=Object.freeze([Object.freeze({id:'fixture-placement',objectDefinitionId:def.id,transform:Object.freeze(object.transform),overrides:Object.freeze({})})]);
  const cache=createWorldObjectCollisionCacheV1();
  for(const objects of [placements,[...placements]]){
    assert.equal(cache.intersects(objects,catalog,100,100,3),false);
    assert.equal(cache.intersects(objects,catalog,85,100,3),true);
  }
});
