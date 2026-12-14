import test from 'node:test';
import assert from 'node:assert/strict';
import {compileWorldObjectContactMaskV1,circleIntersectsWorldObjectObstacleV1} from '../src/core/world-object-contact-mask-v1.js';
import {solidContactFrontAtXV1,solidDecorBehindHeroV1} from '../src/render/sculpt-solid-contact-depth-v1.js';
import {worldObjectDrawDepthV1} from '../src/render/world-object-depth-v1.js';
import {sculptPreviewCollisionCatalog} from '../src/core/sculpt-preview-object-collisions.js';
import {normalizeWorldObjectPlacements,resolveWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';

const rect={x:0,y:0,length:20,width:20,rotation:0,contactMask:compileWorldObjectContactMaskV1({rows:['11','10']})};
const object={kind:'rock',transform:{x:0,y:20,z:0}};
const hero={x:5,y:6,radius:2};
test('real solid corner, not empty bounding box: hero in front is not hidden',()=>{
  assert.equal(solidContactFrontAtXV1(rect,-5),10);
  assert.equal(solidContactFrontAtXV1(rect,5),0);
  assert.equal(solidContactFrontAtXV1(rect,10.5,1),0);
  assert.equal(solidContactFrontAtXV1(rect,12,1),null);
  assert.ok(worldObjectDrawDepthV1(object)>hero.y);
  assert.equal(circleIntersectsWorldObjectObstacleV1(hero.x,hero.y,hero.radius,rect),false);
  assert.equal(solidDecorBehindHeroV1(object,rect,hero),true);
  assert.equal(solidDecorBehindHeroV1(object,rect,{...hero,x:-5}),false);
  assert.equal(solidDecorBehindHeroV1(object,rect,{...hero,y:-14}),false);
});
test('rotation and mirror follow the canonical contact cells',()=>{
  const mirror={...rect,contactMaskFlipX:true};
  assert.equal(solidContactFrontAtXV1(mirror,5),10);
  assert.equal(solidContactFrontAtXV1(mirror,-5),0);
  const turned={...rect,rotation:Math.PI/2};
  assert.ok(Math.abs(solidContactFrontAtXV1(turned,5)-10)<1e-6);
  assert.ok(Math.abs(solidContactFrontAtXV1(turned,-5))<1e-6);
});
test('authored foreground, blue masks, structural passages and penetrations are not overridden',()=>{
  for(const candidate of [
    {...object,transform:{...object.transform,z:12}},
    {...object,occlusionMask:{rows:['1']}},
    {...object,kind:'bridge'},{...object,kind:'stairs'},{...object,kind:'ramp'},
    {...object,objectDefinitionId:'objectdef.relief.fixture'},
    {...object,navigationOnly:true}
  ])assert.equal(solidDecorBehindHeroV1(candidate,rect,hero),false);
  assert.equal(solidDecorBehindHeroV1(object,rect,{...hero,x:-5,y:9}),false);
  assert.equal(solidDecorBehindHeroV1(object,rect,{...hero,y:25}),false);
});
test('native tree, rock and building masks have clear positions that old placement depth hid',()=>{
  const catalog=sculptPreviewCollisionCatalog;
  for(const id of ['objectdef.tree.forest.spruce_tall.01','objectdef.rock.gray.round_boulder.01','objectdef.building.house.fantasy_wood_stone.01']){
    assert.ok(catalog.get(id),id);
    const placements=normalizeWorldObjectPlacements([{objectDefinitionId:id,transform:{x:400,y:400,scaleX:1,scaleY:1,z:0}}],catalog);
    const [resolved]=resolveWorldObjectPlacements(placements,catalog);
    assert.ok(resolved,id);
    const physical=worldObjectObstacleRect(resolved);
    assert.ok(physical?.contactMask,id+' must use native generated profile');
    let reproduced=false;
    for(let x=physical.x-physical.length/2;x<=physical.x+physical.length/2;x+=1){
      const front=solidContactFrontAtXV1(physical,x);
      if(front===null)continue;
      const actor={x,y:front+6,radius:5};
      if(actor.y>=worldObjectDrawDepthV1(resolved)||circleIntersectsWorldObjectObstacleV1(x,actor.y,actor.radius,physical))continue;
      assert.equal(solidDecorBehindHeroV1(resolved,physical,actor),true,id);
      assert.equal(solidDecorBehindHeroV1(resolved,physical,{...actor,y:physical.y-physical.width-20}),false,id);
      reproduced=true;break;
    }
    assert.ok(reproduced,id+' must reproduce a clear but wrongly ordered corner');
  }
});
