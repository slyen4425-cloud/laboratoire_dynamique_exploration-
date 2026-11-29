import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {importWorldBuilderDocument,serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';

const bytes=readFileSync(new URL('../assets/worlds/Monde_alpha.world.json',import.meta.url));
test('Monde Alpha is the exact author export and round-trips through the native WorldDocument owner',()=>{
 const raw=JSON.parse(bytes.toString('utf8'));
 const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(gitBlob,'afa6ae3f1b82f3ee1d5be0901bf4d23f23d36b5b');
 assert.equal(raw.id,'Monde_alpha');
 assert.equal(raw.areas.length,6);
 assert.equal(raw.areas.reduce((n,a)=>n+a.objects.length,0),843);
 assert.equal(raw.portals.length,10);
 const doc=importWorldBuilderDocument(bytes.toString('utf8'));
 const restored=importWorldBuilderDocument(serializeWorldBuilderDraft(doc));
 assert.equal(restored.id,doc.id);
 assert.equal(restored.initialAreaId,'foret-01');
 assert.equal(restored.initialSpawnId,'arrivee');
 assert.equal(restored.areas.length,6);
 assert.equal(restored.areas.reduce((n,a)=>n+a.objects.length,0),843);
 assert.equal(restored.portals.length,10);
 assert.deepEqual(restored,doc);
});
