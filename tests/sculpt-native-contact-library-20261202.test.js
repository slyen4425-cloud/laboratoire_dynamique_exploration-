import test from 'node:test';
import assert from 'node:assert/strict';
import {SCULPT_NATIVE_CONTACT_LIBRARY_V1 as manifest} from '../src/core/sculpt-native-contact-library-v1.js';
import {listNativeObjectDefinitions} from '../src/objects/object-definition-catalog.js';
import {sculptPreviewCollisionCatalog} from '../src/core/sculpt-preview-object-collisions.js';
import {resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';
import {normalizeContactProfileV1} from '../src/assets/contact-alpha-profile-v1.js';
import {compileWorldObjectContactMaskV1} from '../src/core/world-object-contact-mask-v1.js';

test('every solid native raster sprite and every selected view has its corresponding source-derived mask',()=>{
 const seen=new Set(),eligible=new Set(),fallback=new Set(manifest.fallback);
 for(const d of listNativeObjectDefinitions()){
  const structural=['bridge','stairs','ramp'].includes(d.kind)||d.id.startsWith('objectdef.relief.');
  const solid=['building','tree','rock'].includes(d.kind)||d.collision?.role==='obstacle'||d.footprint?.enabled===true;
  if(structural||!solid){
   assert.equal(sculptPreviewCollisionCatalog.get(d.id).collisionByAsset,undefined,d.id);
   continue;
  }
  const variants=d.visual?.variants?.length?d.visual.variants:[{id:null,assetId:d.visual?.assetId}];
  for(const id of new Set([d.visual?.assetId,...variants.map(v=>v.assetId)].filter(Boolean)))eligible.add(id);
  for(const v of variants){
   if(!v.assetId)continue;
   const obj=resolveWorldObjectPlacement({id:'fixture',objectDefinitionId:d.id,
    transform:{x:200,y:200,scaleX:1,scaleY:1,rotationDeg:0},overrides:v.id?{visualVariantId:v.id}:{}},sculptPreviewCollisionCatalog);
   assert.equal(obj.visual.assetId,v.assetId);
   if(fallback.has(v.assetId))continue;
   const profile=manifest.profiles[v.assetId];
   assert.ok(normalizeContactProfileV1(profile),v.assetId);
   assert.deepEqual(obj.collision.contactMask,profile.contactMask,v.assetId);
   assert.ok(compileWorldObjectContactMaskV1(profile.contactMask),v.assetId);
   assert.ok(worldObjectObstacleRect(obj).contactMask,v.assetId);
   seen.add(v.assetId);
  }
 }
 assert.equal(eligible.size,manifest.eligible);
 assert.equal(Object.keys(manifest.profiles).length+fallback.size,eligible.size);
 for(const id of eligible)assert.ok(manifest.profiles[id]||fallback.has(id),id);
 assert.ok(seen.size>=200);
});

test('urban furniture and trunks use the true mask; flowers, shrubs, curbs and waterfalls stay traversable',()=>{
 const resolve=id=>resolveWorldObjectPlacement({id:'fixture',objectDefinitionId:id,
  transform:{x:200,y:200,scaleX:1,scaleY:1,rotationDeg:0},overrides:{}},sculptPreviewCollisionCatalog);
 for(const id of ['lampadaire_courbe','lampadaire_cyan','lampadaire_droit','lampadaire_rond','banc','poubelle_bleue','fontaine','arbre_vert','jardiniere_fleurs','barriere_metal']){
  const obj=resolve('objectdef.decor.city.'+id+'.01');
  assert.equal(obj.collision.role,'obstacle',id);
  const rect=worldObjectObstacleRect(obj);
  assert.ok(rect?.contactMask,id);
 }
 for(const id of ['objectdef.decor.city.buisson_blanc.01','objectdef.decor.city.haie.01','objectdef.decor.city.bordure_droite_horizontale.01','objectdef.decor.genesis.flower_blue.01','objectdef.decor.genesis.bush_green.01','objectdef.waterfall.front_wide.01','objectdef.decor.genesis.hanging_plant.01']){
  assert.equal(worldObjectObstacleRect(resolve(id)),null,id);
 }
});
