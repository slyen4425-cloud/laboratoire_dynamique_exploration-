import test from 'node:test';
import assert from 'node:assert/strict';
import {blankObjectPassageProfileV1,normalizeObjectPassageProfileV1,normalizeObjectPassageProfilesV1,compileObjectPassageProfileV1} from '../src/world/world-object-passage-profile-v1.js';
import {appendSculptPreviewObject,updateSculptPreviewObject,serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
import {createSculptTerrain,serializeSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptNavigationRoute} from '../src/core/sculpt-navigation-collision.js';
import {sculptPassageMaskBlocksV1} from '../src/core/sculpt-object-passage-mask-v1.js';
import {sculptPassageForegroundRegionsV1} from '../src/render/sculpt-object-passage-foreground-v1.js';
import {bridgeTraversalRect} from '../src/world/world-object-model.js';
import {sculptStairCorridor,sculptStairHeightAt} from '../src/core/sculpt-stair-traversal.js';
import {createUserWorldObjectRecord,objectDefinitionFromUserRecord,isUserWorldObjectDefinitionId} from '../src/objects/user-object-library.js';
import {createSculptGraphicCatalog} from '../src/assets/sculpt-graphic-catalog-v1.js';
import {sculptObjectVisualRect} from '../src/render/sculpt-object-picking.js';
import {sculptBridgeUsesDeckArtAnchor} from '../src/render/sculpt-bridge-deck-layers.js';
const N=32;
const rows=fn=>Array.from({length:N},(_,y)=>Array.from({length:N},(_,x)=>String(fn(x,y))).join(''));
const profile=(assetId,fn,extra={})=>normalizeObjectPassageProfileV1({...blankObjectPassageProfileV1(assetId),rows:rows(fn),...extra});
const bridgeId='objectdef.bridge.wood_rustic_2p5d.01';

test('legacy profile is optional, strict, bounded, immutable and archived without runtime activation',()=>{
 const terrain=createSculptTerrain({width:20,height:12});
 const base=appendSculptPreviewObject([],{definitionId:bridgeId,x:182,y:90,scale:1,variantId:'horizontal'});
 const a=resolveWorldObjectPlacement(base[0]);
 assert.equal(a.passageProfile,undefined);
 const p=profile(a.visual.assetId,(x,y)=>x===16?2:y>=24?4:0,{occlusionMode:'painted'});
 assert.ok(Object.isFrozen(p.rows));assert.equal(normalizeObjectPassageProfileV1(p),p);
 assert.equal(compileObjectPassageProfileV1(p).hasBlock,true);
 const edited=updateSculptPreviewObject(base,base[0].id,{passageProfiles:[p]});
 const exported=serializeSculptPreviewScene(terrain,edited);
 assert.deepEqual(importSculptPreviewScene(exported).objects[0].overrides.passageProfiles,[p]);
 const vertical=updateSculptPreviewObject(edited,edited[0].id,{variantId:'vertical'});
 assert.equal(resolveWorldObjectPlacement(vertical[0]).passageProfile,undefined);
 const back=updateSculptPreviewObject(vertical,vertical[0].id,{variantId:'horizontal'});
 assert.equal(resolveWorldObjectPlacement(back[0]).passageProfile,undefined);
 assert.deepEqual(back[0].overrides.passageProfiles,[p]);
 const reset=updateSculptPreviewObject(back,back[0].id,{passageProfiles:[]});
 assert.equal(reset[0].overrides.passageProfiles,undefined);
 assert.throws(()=>normalizeObjectPassageProfilesV1([{...p,rows:['3']}]),/invalide/);
 assert.throws(()=>normalizeObjectPassageProfilesV1([p,p]),/dupliqué/);
 assert.equal(normalizeObjectPassageProfileV1({...p,b:p.a}),null);
});

test('one-cell red stripe blocks swept movement even if neither endpoint is red',()=>{
 const o={kind:'bridge',transform:{rotationDeg:0},passageProfile:profile('fixture',x=>x===16?2:0)};
 const c={x:100,y:100,rotation:0,length:100,width:40};
 assert.equal(sculptPassageMaskBlocksV1(o,c,125,100,2,75,100),true);
 assert.equal(sculptPassageMaskBlocksV1(o,c,75,100,2,65,100),false);
 const walk={...o,passageProfile:profile('fixture',(x,y)=>y>=13&&y<19?1:0)};
 assert.equal(sculptPassageMaskBlocksV1(walk,c,100,100,2),false);
 assert.equal(sculptPassageMaskBlocksV1(walk,c,100,115,5),true);
 const rotated={...c,rotation:Math.PI/2};
 assert.equal(sculptPassageMaskBlocksV1(o,rotated,100,125,2,100,75),true);
 const asymmetric={...o,passageProfile:profile('fixture',x=>x>=7&&x<=9?2:0)};
 assert.equal(sculptPassageMaskBlocksV1(asymmetric,c,70,100,2),true);
 assert.equal(sculptPassageMaskBlocksV1({...asymmetric,transform:{flipX:true}},c,70,100,2),false);
 assert.equal(sculptPassageMaskBlocksV1({...asymmetric,transform:{flipX:true}},c,130,100,2),true);
});

test('native bridge keeps safe bank transitions; painted mask changes only actual supported travel',()=>{
 const width=18,height=16,y=8.5*21;
 const terrain=createSculptTerrain({width,height,levels:Array.from({length:width*height},(_,i)=>i%width<5?2:i%width>=10?4:0),
  waterLevels:Array.from({length:width*height},(_,i)=>i%width>=5&&i%width<10?3:-1)});
 const bridge={id:'fixture',kind:'bridge',transform:{x:210,y,rotationDeg:0,scaleX:1,scaleY:1},baseSize:{length:196,width:54},traversal:{enabled:true,lengthRatio:1,widthRatio:1}};
 const actor={x:155,y,radius:5,sculptBridgeId:bridge.id,locomotion:{modes:['ground']}};
 const before=serializeSculptTerrain(terrain);
 const config={terrain,bridges:[bridge],stairs:[]};
 assert.equal(sculptNavigationRoute(config,actor,250,y).reason,null);
 const blocked={...bridge,passageProfile:profile('fixture',x=>x===16?2:0)};
 const result=sculptNavigationRoute({...config,bridges:[blocked]},actor,250,y);
 assert.equal(result.reason?.kind,'object-passage-mask');
 assert.equal(result.bridgeId,bridge.id);
 assert.equal(sculptNavigationRoute({...config,bridges:[blocked]},actor,155,y+40).reason?.kind,'bridge-edge');
 assert.equal(serializeSculptTerrain(terrain),before);
});

test('native stairs keep real endpoint levels; legacy sprite constraints no longer affect the climbing route',()=>{
 const width=18,height=22,terrain=createSculptTerrain({width,height,
  levels:Array.from({length:width*height},(_,i)=>Math.floor(i/width)<8?5:2)});
 const placed=appendSculptPreviewObject([],{definitionId:'objectdef.stairs.stone_rustic_2p5d.01',x:8.5*28,y:12.5*21,scaleX:.4,scaleY:1,variantId:'front'});
 const stair=resolveWorldObjectPlacement(placed[0]),c=sculptStairCorridor(terrain,stair);
 assert.ok(c);assert.equal(c.bottomLevel,2);assert.equal(c.topLevel,5);
 const actor={x:c.foot.x,y:c.foot.y-40,radius:5,sculptStairId:stair.id,locomotion:{modes:['ground']}};
 const config={terrain,bridges:[],stairs:[stair]};
 assert.equal(sculptNavigationRoute(config,actor,c.foot.x,c.foot.y-130).reason,null);
 const p=profile(stair.visual.assetId,(x,y)=>y===16?2:0,{a:{x:.5,y:.9},b:{x:.5,y:.1}});
 const custom=resolveWorldObjectPlacement(updateSculptPreviewObject(placed,placed[0].id,{passageProfiles:[p]})[0]);
 assert.deepEqual(sculptStairCorridor(terrain,custom),c);
 assert.equal(custom.passageProfile,undefined);
 assert.equal(sculptNavigationRoute({...config,stairs:[custom]},actor,c.foot.x,c.foot.y-130).reason,null);
 assert.equal(sculptStairHeightAt(terrain,[custom],custom.id,c.foot.x,c.foot.y-c.length/2),3.5);
});

test('foreground is independent from collision; automatic and explicit empty masking differ',()=>{
 const rect={width:320,height:160},shift=88;
 const onlyRed=profile('fixture',x=>x===16?2:0);
 assert.equal(sculptPassageForegroundRegionsV1(rect,shift,onlyRed),null);
 const empty=profile('fixture',()=>0,{occlusionMode:'painted'});
 assert.deepEqual(sculptPassageForegroundRegionsV1(rect,shift,empty),[]);
 const painted=profile('fixture',(x,y)=>y===24&&x>=8&&x<16?4:0,{occlusionMode:'painted'});
 assert.deepEqual(sculptPassageForegroundRegionsV1(rect,shift,painted),[{x:-80,y:48,width:80,height:5}]);
 assert.equal(compileObjectPassageProfileV1(painted).hasWalk,false);
 assert.equal(compileObjectPassageProfileV1(painted).hasBlock,false);
});

test('personal static bridge is a canonical bridge, including vertical image dimensions and local profile persistence',()=>{
 for(const [w,h,axis] of [[320,160,0],[160,320,90]]){
  const blob=new Blob(['fixture'],{type:'image/png'});
  const record=createUserWorldObjectRecord({idToken:'test-'+axis,kind:'bridge',label:'Pont personnel',categoryId:'bridges',folderId:'bridges/general',mimeType:blob.type,width:w,height:h,bytes:blob.size,blob});
  assert.equal(isUserWorldObjectDefinitionId(record.definitionId),true);
  const def=objectDefinitionFromUserRecord(record);
  assert.equal(def.traversal.enabled,true);assert.equal(def.collision.role,'passable');
  const graphics=createSculptGraphicCatalog({objectRecords:[record]});
  try{
   const terrain=createSculptTerrain({width:20,height:20});
   const placed=appendSculptPreviewObject([],{definitionId:record.definitionId,x:200,y:200,scaleX:1,scaleY:1},graphics.catalog);
   const bridge=resolveWorldObjectPlacement(placed[0],graphics.collisionCatalog);
   assert.equal(Math.round(bridgeTraversalRect(bridge).rotation*180/Math.PI),axis);
   assert.equal(sculptBridgeUsesDeckArtAnchor(bridge),true);
   const visual=sculptObjectVisualRect(bridge,terrain);
   assert.deepEqual([visual.width,visual.height],[record.baseSize.width,record.baseSize.height]);
   const p=profile(record.assetId,()=>4,{occlusionMode:'painted'});
   const edited=updateSculptPreviewObject(placed,placed[0].id,{passageProfiles:[p]},graphics.catalog);
   const resolved=resolveWorldObjectPlacement(edited[0],graphics.collisionCatalog);
   assert.equal(resolved.passageProfile,undefined);
   assert.deepEqual(edited[0].overrides.passageProfiles,[p]);
   assert.equal(resolved.transform.z,-15);
  }finally{graphics.dispose();}
 }
});
