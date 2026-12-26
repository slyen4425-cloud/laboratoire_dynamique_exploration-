import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {importWorldBuilderDocument,serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';

const bytes=readFileSync(new URL('../assets/worlds/Monde_alpha.world.json',import.meta.url));
// Author export of 26/12, plus the characters, quests and flower pickups added at the author's request.
test('Monde Alpha is the pinned reference world and round-trips through the native WorldDocument owner',()=>{
 const raw=JSON.parse(bytes.toString('utf8'));
 const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(gitBlob,'35fe85cf62d5ce09db10e4e2e9b01fcfa3ddb17e');
 assert.equal(raw.id,'Monde_alpha');
 assert.equal(raw.areas.length,9);
 assert.equal(raw.areas.reduce((n,a)=>n+a.objects.length,0),1196);
 assert.equal(raw.portals.length,14);
 const doc=importWorldBuilderDocument(bytes.toString('utf8'));
 const restored=importWorldBuilderDocument(serializeWorldBuilderDraft(doc));
 assert.equal(restored.id,doc.id);
 assert.equal(restored.initialAreaId,'foret-01');
 assert.equal(restored.initialSpawnId,'arrivee');
 assert.equal(restored.areas.length,9);
 assert.equal(restored.areas.reduce((n,a)=>n+a.objects.length,0),1196);
 assert.equal(restored.portals.length,14);
 assert.deepEqual(restored,doc);
});
