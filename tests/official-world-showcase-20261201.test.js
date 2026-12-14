import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {loadOfficialWorldShowcaseV1} from '../src/storage/official-world-showcase-v1.js';
import {createExplorationWorldDocumentLibraryV1} from '../src/builder/exploration-world-document-library-v1.js';
import {readWorldAssemblerDraft,saveWorldAssemblerDraft} from '../src/builder/world-assembler-handoff.js';
import {serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
const dir=new URL('../assets/worlds/',import.meta.url);
const fetcher=async url=>{
 const file=new URL(url);file.search='';
 return new Response(await readFile(file));
};
function storage(){
 const m=new Map();
 return {get length(){return m.size;},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
test('official release validates exact author bytes, installs once, activates empty library',async()=>{
 const {document,revision}=await loadOfficialWorldShowcaseV1({fetcher,subtle:webcrypto.subtle});
 assert.equal(document.areas.length,9);
 assert.equal(document.portals.length,14);
 assert.equal(document.initialAreaId,'foret-01');
 assert.equal(revision,'23d47d8006e8e09c8b7157cc5ab16ff61625fc32626fda933d67a89818592234');
 const s=storage(),lib=createExplorationWorldDocumentLibraryV1({storage:s});
 const first=lib.installOfficialShowcase(document,{revision});
 assert.equal(first.id,document.id);
 assert.equal(readWorldAssemblerDraft(s).id,document.id);
 assert.deepEqual(lib.installOfficialShowcase(document,{revision}),first);
 assert.equal(lib.list().length,1);
});
test('existing same-ID draft and archive are never replaced; revision gets separate ID',async()=>{
 const {document,revision}=await loadOfficialWorldShowcaseV1({fetcher,subtle:webcrypto.subtle});
 const s=storage(),lib=createExplorationWorldDocumentLibraryV1({storage:s});
 const personal={...document,initialAreaId:document.areas.find(a=>a.id!==document.initialAreaId).id,initialSpawnId:null};
 // Use a different existing revision under the same ID while keeping valid spawns.
 const area=document.areas.find(a=>a.id!==document.initialAreaId&&a.spawnPoints?.length);
 const original=area?{...personal,initialAreaId:area.id,initialSpawnId:area.spawnPoints[0].id}:{...document,areas:[...document.areas].reverse()};
 lib.save(original);saveWorldAssemblerDraft(s,original);
 const before=serializeWorldBuilderDraft(lib.load(document.id));
 const draftBefore=serializeWorldBuilderDraft(readWorldAssemblerDraft(s));
 const next=lib.installOfficialShowcase(document,{revision});
 assert.notEqual(next.id,document.id);
 assert.equal(serializeWorldBuilderDraft(lib.load(document.id)),before);
 assert.equal(serializeWorldBuilderDraft(readWorldAssemblerDraft(s)),draftBefore);
 assert.deepEqual(lib.installOfficialShowcase(document,{revision}),next);
 assert.equal(lib.list().length,2);
});
test('corrupt official download is rejected before installation',async()=>{
 const bad=async url=>url.pathname.endsWith('.world.json')?new Response('{}'):fetcher(url);
 await assert.rejects(loadOfficialWorldShowcaseV1({fetcher:bad,subtle:webcrypto.subtle}),/Intégrité/);
});
