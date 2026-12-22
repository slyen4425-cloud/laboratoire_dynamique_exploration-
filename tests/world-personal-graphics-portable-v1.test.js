import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createBlankWorldBuilderDraft,createWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {exportWorldWithArenasV1,importWorldWithArenasV1} from '../src/builder/world-arena-portable-export-v1.js';
import {createGraphicLibraryBackup} from '../src/assets/graphic-library-backup-v1.js';
import {createUserWorldObjectRecord} from '../src/objects/user-object-library.js';
import {playableSculptArea} from '../src/builder/sculpt-playable-zone-route.js';
import {createNewExplorationPlay} from '../src/play/exploration-play-session.js';

const blob=new Blob(['player-building'],{type:'image/png'});
const record=token=>createUserWorldObjectRecord({blob,mimeType:blob.type,bytes:blob.size,width:64,height:64,
  createdAt:'2026-12-22T00:00:00.000Z',idToken:token,kind:'building',label:'Auberge '+token,
  categoryId:'buildings',folderId:'buildings/houses'});
const used=record('used'),unused=record('unused');
function store(records=[]){
  const map=new Map(records.map(r=>[r.id,r]));
  return {map,list:async()=>[...map.values()],get:async id=>map.get(id),add:async r=>{map.set(r.id,r);}};
}
const library=objects=>async()=>createGraphicLibraryBackup({objectStore:objects,materialStore:store(),
  layoutStore:null,subtle:webcrypto.subtle,checkImage:async()=>{}});
function worldWithBuilding(){
  const world=structuredClone(createBlankWorldBuilderDraft({id:'share-test',width:1008,height:504}));
  world.areas[0].objects.push({schemaVersion:1,id:'b1',objectDefinitionId:used.definitionId,
    transform:{x:300,y:250,rotationDeg:0,scaleX:1,scaleY:1,z:0},overrides:{}});
  return createWorldBuilderDraft(world);
}

test('a shared world carries only the imported images it uses and restores them elsewhere',async()=>{
  const file=await exportWorldWithArenasV1(worldWithBuilding(),{getGraphics:library(store([used,unused]))});
  assert.deepEqual(JSON.parse(file).graphicMedia.assets.map(a=>a.meta.id),[used.id]);
  const other=store();
  const world=await importWorldWithArenasV1(file,{getGraphics:library(other)});
  assert.equal(world.areas[0].objects[0].objectDefinitionId,used.definitionId);
  assert.deepEqual([...other.map.keys()],[used.id]);
  assert.equal(await other.map.get(used.id).blob.text(),'player-building');
});

test('export refuses a world whose imported image is missing on this device',async()=>{
  await assert.rejects(exportWorldWithArenasV1(worldWithBuilding(),{getGraphics:library(store())}),/Image importée manquante/);
});

test('a map holding an imported building stays editable and playable without the library at hand',async()=>{
  const world=worldWithBuilding();
  assert.equal(playableSculptArea(world.areas[0]),true);
  const storage=new Map();
  const memory={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  assert.doesNotThrow(()=>createNewExplorationPlay(memory,world));
});
