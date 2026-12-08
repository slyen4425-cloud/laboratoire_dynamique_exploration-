import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft,addWorldObject,validateWorldBuilderDraft,serializeWorldBuilderDraft,importWorldBuilderDocument} from '../src/builder/world-builder-draft.js';
import {linkSculptWorldBuildingInteriorV1,placeSculptWorldPortal} from '../src/builder/sculpt-world-area-link.js';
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
