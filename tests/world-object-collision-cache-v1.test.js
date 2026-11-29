import test from 'node:test';
import assert from 'node:assert/strict';
import {isBlocked,createWorldObjectCollisionCacheV1} from '../src/core/collision.js';
import {normalizeWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {sculptPreviewCollisionCatalog as catalog} from '../src/core/sculpt-preview-object-collisions.js';
const placements=raw=>normalizeWorldObjectPlacements(raw,catalog);
const tree=(id,x,y,rotationDeg=0,flipX=false,scale=1)=>({id,objectDefinitionId:'objectdef.tree.snow.spruce_dense_01',transform:{x,y,rotationDeg,flipX,scaleX:scale,scaleY:scale}});
const entity={radius:5,locomotion:{modes:['ground']}};
test('static broad phase retains exact native collision on rotations, mirror, cell boundaries and replacements',()=>{
 const objects=placements(Array.from({length:480},(_,i)=>tree('tree-'+i,50+i%24*36,50+Math.floor(i/24)*42,(i*37)%360,i%2===0,i%4+1)));
 assert.equal(objects.length,480);
 const world={width:1200,height:1100,objects,obstacles:[]};
 const cache=createWorldObjectCollisionCacheV1();
 const plain={objectCatalog:catalog},cached={...plain,objectCollisionCache:cache};
 let yes=0,no=0;
 for(let y=5;y<1000;y+=13)for(let x=5;x<1100;x+=17){
  const a=isBlocked(world,entity,x,y,undefined,plain),b=isBlocked(world,entity,x,y,undefined,cached);
  assert.equal(b,a,'at '+x+','+y);if(a)yes++;else no++;
 }
 assert.ok(yes>0&&no>0);
 const empty={...world,objects:placements([])};
 assert.equal(isBlocked(empty,entity,50,50,undefined,cached),false);
 const mutable=[...objects];const changed={...world,objects:mutable};
 assert.equal(isBlocked(changed,entity,50,50,undefined,cached),isBlocked(changed,entity,50,50,undefined,plain));
 mutable.length=0;assert.equal(isBlocked(changed,entity,50,50,undefined,cached),false);
 cache.invalidate();
 assert.equal(isBlocked(world,entity,50,50,undefined,cached),isBlocked(world,entity,50,50,undefined,plain));
});
