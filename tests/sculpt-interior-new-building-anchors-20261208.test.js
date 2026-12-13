import {worldInteriorHouseDoors,changeWorldInteriorDoor} from '../src/builder/sculpt-world-interior-floors-v1.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft,addWorldObject,validateWorldBuilderDraft,serializeWorldBuilderDraft,importWorldBuilderDocument} from '../src/builder/world-builder-draft.js';
import {linkSculptWorldBuildingInteriorV1,placeSculptWorldPortal,growSculptWorldInteriorV1,sculptWorldAreaScene} from '../src/builder/sculpt-world-area-link.js';
import {sculptCameraInteriorView,sculptCameraProject,sculptInteriorBillboardKindV1} from '../src/render/sculpt-camera-projection.js';
import {findSculptVisualObjectAtPoint,sculptObjectVisualRect} from '../src/render/sculpt-object-picking.js';
import {resolveWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {buildingDoorCounterpart,resolvePortalWaypoint,applyPortalTransition,findTriggeredPortal} from '../src/world/portal-model.js';

const definitions=['objectdef.building.windmill.01',...['nature','feu','eau','air','terre','foudre','glace','lumiere','tenebres','arcane'].map(e=>'objectdef.building.arena.element.'+e+'.01')];
for(const objectDefinitionId of definitions){
 test('existing '+objectDefinitionId+' supports one persistent interior and a movable shared entrance',()=>{
  let draft=createBlankWorldBuilderDraft({id:'interior-anchor-test',width:2240,height:1260});
  const sourceAreaId=draft.areas[0].id,buildingId='building-test';
  draft=addWorldObject(draft,sourceAreaId,{id:buildingId,objectDefinitionId,transform:{x:980,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
  assert.equal(draft.portals.length,0);
  const link=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId,buildingId});
  assert.equal(link.created,true);
  assert.equal(link.document.areas.length,draft.areas.length+1);
  assert.equal(link.document.portals.length,2);
  assert.equal(validateWorldBuilderDraft(link.document).valid,true);
  const again=linkSculptWorldBuildingInteriorV1(link.document,{sourceAreaId,buildingId});
  assert.equal(again.created,false);
  assert.equal(again.targetAreaId,link.targetAreaId);
  assert.equal(again.document.portals.length,2);
  const moved=placeSculptWorldPortal(again.document,link.portalId,{x:1030,y:690});
  const saved=importWorldBuilderDocument(serializeWorldBuilderDraft(moved));
  const entry=saved.portals.find(p=>p.id===link.portalId);
  assert.equal(entry.trigger.objectId,buildingId);
  assert.equal(entry.trigger.anchorId,'main-door');
  const exit=buildingDoorCounterpart(saved,entry);
  assert.ok(exit);
  const point=resolvePortalWaypoint(saved,entry);
  assert.equal(point.x,1030);assert.equal(point.y,690);
  const returned=applyPortalTransition(saved,{currentAreaId:exit.sourceAreaId},exit);
  assert.equal(returned.currentAreaId,sourceAreaId);
  assert.equal(returned.x,1030);assert.equal(returned.y,690);
 });
}

test('large interior creates a real WorldArea; linked map and portals survive growth and roundtrip',()=>{
 let draft=createBlankWorldBuilderDraft({id:'interior-large-test',width:2240,height:1260});
 const sourceAreaId=draft.areas[0].id;
 draft=addWorldObject(draft,sourceAreaId,{id:'building-test',objectDefinitionId:definitions[0],transform:{x:980,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
 const link=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId,buildingId:'building-test',width:60,height:48});
 const area=link.document.areas.find(a=>a.id===link.targetAreaId);
 assert.equal(area.width,60*28);assert.equal(area.height,48*21);
 assert.equal(sculptWorldAreaScene(area).terrain.width,60);
 const portals=JSON.stringify(link.document.portals);
 const grown=growSculptWorldInteriorV1(link.document,area.id,{width:80,height:64});
 const expanded=grown.areas.find(a=>a.id===area.id);
 assert.equal(expanded.width,80*28);assert.equal(expanded.height,64*21);
 assert.equal(JSON.stringify(grown.portals),portals);
 assert.deepEqual(expanded.spawns,area.spawns);
 assert.throws(()=>growSculptWorldInteriorV1(grown,area.id,{width:18,height:14}),/Agrandissement/);
 const saved=importWorldBuilderDocument(serializeWorldBuilderDraft(grown));
 assert.equal(saved.areas.find(a=>a.id===area.id).sculptTerrain.width,80);
 const reopened=linkSculptWorldBuildingInteriorV1(saved,{sourceAreaId,buildingId:'building-test',width:18,height:14});
 assert.equal(reopened.targetAreaId,area.id);
 assert.equal(reopened.document.areas.length,saved.areas.length);
 assert.equal(reopened.document.portals.length,saved.portals.length);
});
test('existing interior can be the destination of a second building without copying its area',()=>{
 let draft=createBlankWorldBuilderDraft({id:'interior-existing-test',width:2240,height:1260});
 const sourceAreaId=draft.areas[0].id;
 for(const [id,x] of [['first',500],['second',1200]])draft=addWorldObject(draft,sourceAreaId,{id,objectDefinitionId:definitions[0],transform:{x,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
 const first=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId,buildingId:'first',width:40,height:30});
 const second=linkSculptWorldBuildingInteriorV1(first.document,{sourceAreaId,buildingId:'second',targetAreaId:first.targetAreaId});
 assert.equal(second.targetAreaId,first.targetAreaId);
 assert.equal(second.document.areas.length,first.document.areas.length);
 assert.equal(second.document.portals.length,4);
 const doors=worldInteriorHouseDoors(second.document,second.targetAreaId);
 assert.equal(doors.length,2);
 const edited=changeWorldInteriorDoor(second.document,second.targetAreaId,{exitId:doors[1].exit.id,x:90,y:100});
 const saved=importWorldBuilderDocument(serializeWorldBuilderDraft(edited));
 const [a,b]=worldInteriorHouseDoors(saved,second.targetAreaId);
 assert.deepEqual(a.exit.trigger,doors[0].exit.trigger);
 assert.equal(b.entry.trigger.objectId,'second');
 assert.deepEqual([b.exit.trigger.x,b.exit.trigger.y],[90,100]);
 for(const pair of [a,b]){
   const inside=applyPortalTransition(saved,{currentAreaId:sourceAreaId},pair.entry);
   assert.equal(findTriggeredPortal(saved,inside.currentAreaId,inside).id,pair.exit.id);
   const outside=applyPortalTransition(saved,inside,pair.exit);
   assert.equal(findTriggeredPortal(saved,sourceAreaId,outside).id,pair.entry.id);
 }
 assert.equal(validateWorldBuilderDraft(second.document).valid,true);
});

test('standing artwork keeps its full hit area at 35 and 90 degrees without moving its foot',()=>{
 let draft=createBlankWorldBuilderDraft({id:'interior-visual-test',width:2240,height:1260});
 const sourceAreaId=draft.areas[0].id;
 draft=addWorldObject(draft,sourceAreaId,{id:'visual-test',objectDefinitionId:definitions[0],transform:{x:980,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
 const area=draft.areas[0],terrain=sculptWorldAreaScene(area).terrain;
 const object=resolveWorldObjectPlacements(area.objects)[0],rect=sculptObjectVisualRect(object,terrain);
 assert.equal(sculptCameraInteriorView().angle,35);
 assert.equal(sculptInteriorBillboardKindV1(object.kind),true);
 assert.equal(sculptInteriorBillboardKindV1('stairs'),false);
 for(const angle of [35,90]){
  const view=sculptCameraInteriorView(angle);
  const point={x:rect.x,y:rect.y-rect.height*.8/view.pitch};
  assert.ok(Math.abs(sculptCameraProject(view,point.x-rect.x,point.y-rect.y).y+rect.height*.8)<1e-8);
  assert.equal(findSculptVisualObjectAtPoint(area.objects,terrain,point,{interiorView:view})?.id,object.id);
 }
});

test('relocated house exit survives roundtrip and both directions use its one real portal point',()=>{
 let draft=createBlankWorldBuilderDraft({id:'moved-room-exit-test',width:2240,height:1260});
 const sourceAreaId=draft.areas[0].id;
 draft=addWorldObject(draft,sourceAreaId,{id:'building-test',objectDefinitionId:definitions[0],transform:{x:980,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
 const link=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId,buildingId:'building-test',width:20,height:20});
 const before=link.document.portals.find(p=>p.sourceAreaId===link.targetAreaId);
 const moved=changeWorldInteriorDoor(link.document,link.targetAreaId,{x:32,y:120});
 const saved=importWorldBuilderDocument(serializeWorldBuilderDraft(moved));
 const exit=saved.portals.find(p=>p.id===before.id);
 assert.equal(exit.sharedDoorPoint,true);
 assert.equal(exit.trigger.x,32);assert.equal(exit.trigger.y,120);
 const entry=buildingDoorCounterpart(saved,exit);
 assert.ok(entry);
 assert.equal(resolvePortalWaypoint(saved,exit).x,32);
 assert.equal(resolvePortalWaypoint(saved,exit).y,120);
 assert.equal(findTriggeredPortal(saved,link.targetAreaId,{x:32,y:120})?.id,exit.id);
 assert.equal(findTriggeredPortal(saved,link.targetAreaId,{x:32,y:120},{automaticOnly:true}),null);
 const entered=applyPortalTransition(saved,{currentAreaId:sourceAreaId},entry);
 assert.deepEqual([entered.x,entered.y],[32,120]);
 assert.equal(applyPortalTransition(saved,{currentAreaId:link.targetAreaId},exit).currentAreaId,sourceAreaId);
 assert.equal(saved.portals.length,link.document.portals.length);
});


test('near-wall doors use an interior clearance and preserve their single portal through reload',()=>{
 let draft=createBlankWorldBuilderDraft({id:'edge-door-test',width:2240,height:1260});
 const sourceAreaId=draft.areas[0].id;
 draft=addWorldObject(draft,sourceAreaId,{id:'building-test',objectDefinitionId:definitions[0],transform:{x:980,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
 const link=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId,buildingId:'building-test',width:20,height:20});
 for(const [x,y,ex,ey] of [[0,0,12,12],[560,0,548,12],[280,0,280,12],[0,210,12,210],[560,210,548,210],[280,420,280,408]]){
   const moved=changeWorldInteriorDoor(link.document,link.targetAreaId,{x,y});
   const saved=importWorldBuilderDocument(serializeWorldBuilderDraft(moved));
   const exit=saved.portals.find(p=>p.sourceAreaId===link.targetAreaId);
   const entry=buildingDoorCounterpart(saved,exit);
   assert.deepEqual([exit.trigger.x,exit.trigger.y],[ex,ey]);
   const inside=applyPortalTransition(saved,{currentAreaId:sourceAreaId},entry);
   assert.deepEqual([inside.x,inside.y],[ex,ey]);
   assert.equal(findTriggeredPortal(saved,link.targetAreaId,inside)?.id,exit.id);
   assert.equal(applyPortalTransition(saved,inside,exit).currentAreaId,sourceAreaId);
   assert.equal(saved.portals.length,link.document.portals.length);
 }
});

test('south artwork offset persists without shifting the linked threshold and resets on ordinary movement',()=>{
 let draft=createBlankWorldBuilderDraft({id:'door-offset-test',width:2240,height:1260});
 const sourceAreaId=draft.areas[0].id;
 draft=addWorldObject(draft,sourceAreaId,{id:'building-test',objectDefinitionId:definitions[0],transform:{x:980,y:500,rotationDeg:0,scaleX:1,scaleY:1}});
 const link=linkSculptWorldBuildingInteriorV1(draft,{sourceAreaId,buildingId:'building-test',width:20,height:20});
 const moved=changeWorldInteriorDoor(link.document,link.targetAreaId,{x:280,y:408,doorArtOffsetY:54});
 const saved=importWorldBuilderDocument(serializeWorldBuilderDraft(moved));
 const exit=saved.portals.find(p=>p.sourceAreaId===link.targetAreaId);
 assert.equal(exit.visual.doorArtOffsetY,54);
 assert.deepEqual([exit.trigger.x,exit.trigger.y],[280,408]);
 const entry=buildingDoorCounterpart(saved,exit);
 const inside=applyPortalTransition(saved,{currentAreaId:sourceAreaId},entry);
 assert.deepEqual([inside.x,inside.y],[280,408]);
 assert.equal(findTriggeredPortal(saved,link.targetAreaId,inside)?.id,exit.id);
 assert.equal(applyPortalTransition(saved,inside,exit).currentAreaId,sourceAreaId);
 const reset=changeWorldInteriorDoor(saved,link.targetAreaId,{x:200,y:200});
 assert.equal(reset.portals.find(p=>p.id===exit.id).visual.doorArtOffsetY,undefined);
});
