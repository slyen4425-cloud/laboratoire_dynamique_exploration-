import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBlankSculptPreviewScene,appendSculptPreviewActor,updateSculptPreviewActor,serializeSculptPreviewScene,importSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
import {normalizeWorldArea} from '../src/world/world-area-model.js';
test('actor movement preserves canonical identity and authored role, team and reward',()=>{
 const scene=createBlankSculptPreviewScene({width:10,height:10});
 const actors=appendSculptPreviewActor(scene.actors,{definitionId:'exploration:npc:generic-v1',x:30,y:40,npc:{kind:'trainer',name:'Gardien',trainerRoster:[{creatureId:'creature-test',level:4}],trainerReward:{currency:2,items:[]}}});
 const previous=actors[0];
 const moved=updateSculptPreviewActor(actors,previous.id,{x:91.5,y:80});
 assert.deepEqual(moved[0],{...previous,x:91.5,y:80});
 assert.equal(actors[0].x,30);
 assert.throws(()=>updateSculptPreviewActor(actors,previous.id,{x:NaN}),/finite/);
 const restored=importSculptPreviewScene(serializeSculptPreviewScene(scene.terrain,scene.objects,scene.surface,moved));
 assert.deepEqual(normalizeWorldArea({id:'map',width:280,height:210,actors:restored.actors}).actors,moved);
});
test('actor list and gesture use native active-map placement and commit only on release',()=>{
 const html=readFileSync(new URL('../sculpt-lab.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 assert.equal((html.match(/id="actor-map-list"/g)??[]).length,1);
 assert.equal((html.match(/id="actor-map-remove"/g)??[]).length,1);
 assert.match(js,/drag\.preview=updateSculptPreviewActor\(drag\.before,drag\.id,\{x,y\}\)/);
 assert.match(js,/actorCommit\(drag\.preview\)/);
 assert.match(js,/if\(drag\.before!==placedActors\)/);
 assert.match(js,/actorCommit\(Object\.freeze\(placedActors\.filter\(actor=>actor\.id!==id\)\)\)/);
});
