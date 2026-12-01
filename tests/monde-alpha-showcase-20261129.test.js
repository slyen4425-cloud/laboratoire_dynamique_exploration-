import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {importWorldBuilderDocument,serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';

const bytes=readFileSync(new URL('../assets/worlds/Monde_alpha.world.json',import.meta.url));
test('Monde Alpha is the exact author export and round-trips through the native WorldDocument owner',()=>{
 const raw=JSON.parse(bytes.toString('utf8'));
 const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(gitBlob,'4db6e26d05994764ad9b9ce8451ab32c29248df0');
 assert.equal(raw.id,'Monde_alpha');
 assert.equal(raw.areas.length,8);
 assert.equal(raw.areas.reduce((n,a)=>n+a.objects.length,0),1048);
 assert.equal(raw.portals.length,12);
 const doc=importWorldBuilderDocument(bytes.toString('utf8'));
 const restored=importWorldBuilderDocument(serializeWorldBuilderDraft(doc));
 assert.equal(restored.id,doc.id);
 assert.equal(restored.initialAreaId,'foret-01');
 assert.equal(restored.initialSpawnId,'arrivee');
 assert.equal(restored.areas.length,8);
 assert.equal(restored.areas.reduce((n,a)=>n+a.objects.length,0),1048);
 assert.equal(restored.portals.length,12);
 assert.deepEqual(restored,doc);
});
