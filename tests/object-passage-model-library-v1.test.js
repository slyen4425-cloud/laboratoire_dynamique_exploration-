import test from 'node:test';
import assert from 'node:assert/strict';
import {blankObjectPassageProfileV1} from '../src/world/world-object-passage-profile-v1.js';
import {normalizePassageModelLibrary,setPassageModel,passageModelsForDefinition,exportPassageModelLibrary,importPassageModelLibrary,mergePassageModelLibraries,applyPassageModelsToPlacement} from '../src/objects/object-passage-model-library-v1.js';
import {objectDefinitionCatalogV1} from '../src/objects/object-definition-catalog.js';
import {appendSculptPreviewObject,updateSculptPreviewObject} from '../src/world/sculpt-scene-preview.js';
import {resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
const defId='objectdef.bridge.wood_rustic_2p5d.01',catalog=objectDefinitionCatalogV1;
const first=appendSculptPreviewObject([],{definitionId:defId,x:100,y:100})[0];
const resolved=resolveWorldObjectPlacement(first),assetId=resolved.visual.assetId;
const profile=blankObjectPassageProfileV1(assetId);
const empty=normalizePassageModelLibrary();
test('model library exports only validated V1/V2 calibrations for matching native definitions and variants',()=>{
 const library=setPassageModel(empty,defId,profile,catalog);
 const json=JSON.stringify(exportPassageModelLibrary(library));
 assert.deepEqual(importPassageModelLibrary(json,catalog),library);
 assert.equal(JSON.parse(json).entries.length,1);
 assert.throws(()=>setPassageModel(empty,defId,blankObjectPassageProfileV1('not-an-asset'),catalog),/Variante/);
 assert.throws(()=>importPassageModelLibrary({kind:'wrong',version:1,entries:[]},catalog),/Format/);
 assert.throws(()=>normalizePassageModelLibrary({version:1,entries:[...library.entries,...library.entries]}),/dupliqué/);
});
test('explicit replacement only for conflicting portable model imports',()=>{
 const local=setPassageModel(empty,defId,profile,catalog),changed=setPassageModel(empty,defId,{...profile,width:.61},catalog);
 assert.deepEqual(mergePassageModelLibraries(local,local,catalog),local);
 assert.throws(()=>mergePassageModelLibraries(local,changed,catalog),/différent/);
 assert.equal(mergePassageModelLibraries(local,changed,catalog,{replace:true}).entries[0].profile.width,.61);
});
test('new placement stores a snapshot and applying models preserves local overrides unless asked',()=>{
 const local=setPassageModel(empty,defId,profile,catalog),changed=setPassageModel(local,defId,{...profile,width:.61},catalog);
 const [placed]=appendSculptPreviewObject([],{definitionId:defId,x:100,y:100,passageProfiles:passageModelsForDefinition(local,defId)});
 assert.equal(resolveWorldObjectPlacement(placed).passageProfile.width,profile.width);
 assert.equal(resolveWorldObjectPlacement(first).passageProfile,undefined);
 assert.equal(applyPassageModelsToPlacement(placed,changed),placed);
 const updated=applyPassageModelsToPlacement(placed,changed,{replace:true});
 assert.equal(resolveWorldObjectPlacement(updated).passageProfile.width,.61);
 assert.equal(resolveWorldObjectPlacement(placed).passageProfile.width,profile.width);
 assert.equal(applyPassageModelsToPlacement({...placed,objectDefinitionId:'objectdef.other'},changed).objectDefinitionId,'objectdef.other');
 assert.equal(resolveWorldObjectPlacement(updateSculptPreviewObject([placed],placed.id,{passageProfiles:[]})[0]).passageProfile,undefined);
});
