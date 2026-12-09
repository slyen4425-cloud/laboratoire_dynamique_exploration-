import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft,addWorldObject,validateWorldBuilderDraft,serializeWorldBuilderDraft,importWorldBuilderDocument} from '../src/builder/world-builder-draft.js';
import {linkSculptWorldBuildingInteriorV1,placeSculptWorldPortal,growSculptWorldInteriorV1,sculptWorldAreaScene} from '../src/builder/sculpt-world-area-link.js';
import {buildingDoorCounterpart,resolvePortalWaypoint,applyPortalTransition} from '../src/world/portal-model.js';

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
 assert.equal(validateWorldBuilderDraft(second.document).valid,true);
});
