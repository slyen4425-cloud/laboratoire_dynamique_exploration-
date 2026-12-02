import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileWorldObjectContactMaskV1,circleIntersectsWorldObjectObstacleV1} from '../src/core/world-object-contact-mask-v1.js';
import {SCULPT_NATIVE_CONTACT_LIBRARY_V1} from '../src/core/sculpt-native-contact-library-v1.js';
const profiles=SCULPT_NATIVE_CONTACT_LIBRARY_V1.profiles;
import {sculptPreviewCollisionCatalog} from '../src/core/sculpt-preview-object-collisions.js';
import {resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';
import {createWorldObjectCollisionCacheV1} from '../src/core/collision.js';

const sources=[
 ['rock.gray.round_boulder','rocks/rock_gray_round_boulder_01.webp','e03c019d372ca7f74d86f51ae7de6adad615ef6a'],
 ['tree.forest.spruce_tall','trees/tree_forest_spruce_tall_01.webp','a52dc4f74f112bf8f4f4f125535dcca10a186164']
];
test('published native contact profiles are pinned to their real source pixels and work through the actual collision catalog',()=>{
  for(const [name,path,sha] of sources){
    const bytes=readFileSync(new URL('../assets/exploration/objects/'+path,import.meta.url));
    assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha);
    const p=profiles['object.'+name+'.01'];
    assert.ok(compileWorldObjectContactMaskV1(p.contactMask));
    const placement=Object.freeze({id:'fixture-placement',objectDefinitionId:'objectdef.'+name+'.01',
      transform:Object.freeze({x:300,y:300,rotationDeg:0,scaleX:1,scaleY:1}),overrides:Object.freeze({})});
    const object=resolveWorldObjectPlacement(placement,sculptPreviewCollisionCatalog);
    assert.deepEqual(object.collision.contactMask,p.contactMask);
    const rect=worldObjectObstacleRect(object);
    assert.ok(rect.contactMask);
    const cache=createWorldObjectCollisionCacheV1(),objects=Object.freeze([placement]);
    const rows=p.contactMask.rows,cols=rows[0].length;
    let solid=0,clear=0;
    for(let i=0;i<rows.length;i++)for(let j=0;j<cols;j++){
      const x=rect.x+rect.length*((j+.5)/cols-.5),y=rect.y+rect.width*((i+.5)/rows.length-.5);
      const expected=rows[i][j]==='1';
      assert.equal(circleIntersectsWorldObjectObstacleV1(x,y,.05,rect),expected);
      assert.equal(cache.intersects(objects,sculptPreviewCollisionCatalog,x,y,.05),expected);
      if(expected)solid++;else clear++;
    }
    assert.ok(solid&&clear);
  }
});
