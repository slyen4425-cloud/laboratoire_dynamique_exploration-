import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AQUATIC_PACK,aquaticObjectIdentity,aquaticObjectPath} from '../src/assets/aquatic-object-pack-v1.js';
import {resolveWorldObjectAsset} from '../src/assets/world-object-asset-adapter.js';
import {objectDefinitionCatalogV1} from '../src/objects/object-definition-catalog.js';
import {resolveObjectLibraryFolder,objectLibraryDisplayPath} from '../src/objects/object-library-taxonomy.js';

test('50 approved aquatic objects resolve to distinct native PNGs with original dimensions',()=>{
  assert.equal(AQUATIC_PACK.files.length,50);
  assert.equal(new Set(AQUATIC_PACK.files.map(aquaticObjectIdentity)).size,50);
  assert.equal(new Set(AQUATIC_PACK.files.map(aquaticObjectPath)).size,50);
  for(const entry of AQUATIC_PACK.files){
    const id=aquaticObjectIdentity(entry),path=aquaticObjectPath(entry);
    const asset=resolveWorldObjectAsset(id),def=objectDefinitionCatalogV1.require(id.replace(/^object\./,'objectdef.'));
    assert.equal(asset.path,'./'+path);
    assert.equal(def.visual.assetId,id);
    assert.equal(def.kind,entry.kind);
    assert.ok(resolveObjectLibraryFolder(def.library.folderId));
    assert.ok(objectLibraryDisplayPath(def).length>1);
    assert.notEqual(def.kind,'bridge'); // decorative piers do not grant passage.
    const bytes=readFileSync(new URL('../'+path,import.meta.url));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),entry.w);
    assert.equal(bytes.readUInt32BE(20),entry.h);
    assert.equal(bytes[25],6);
    assert.ok(Math.abs(def.baseSize.width/def.baseSize.height-entry.w/entry.h)<.06);
    if(entry.category==='vegetation')assert.notEqual(def.collision?.role,'obstacle');
  }
});
