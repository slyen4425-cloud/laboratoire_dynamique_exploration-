// Monster InvoC (the unscoped library) never offers a world owned by another universe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldAuthoringAccessV1} from '../src/storage/world-document-authoring-access-v1.js';
import {createExplorationUniverseWorldProjectsV1}
 from '../src/builder/exploration-universe-world-projects-v1.js';
import {createExplorationWorldDocumentLibraryV1}
 from '../src/builder/exploration-world-document-library-v1.js';
const store=()=>{const m=new Map();
 return {get length(){return m.size},key:i=>[...m.keys()][i]??null,
  getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};

test('a universe pack world stays out of the Monster InvoC world list',async()=>{
 const storage=store(),sessionStorage=store();let i=0;
 const makeId=()=>String(++i).padStart(8,'0');
 const projects=createExplorationUniverseWorldProjectsV1({storage,makeId});
 const source=projects.createBlank('unv_a1234567');
 const library=createExplorationWorldDocumentLibraryV1({storage});
 const own={...source,id:'Monde_alpha'};
 library.save(own,{replace:false});
 projects.createFromPortable('unv_b1234567',[source],{confirmed:true});
 const legacy=createWorldAuthoringAccessV1({storage,sessionStorage,makeId});
 assert.deepEqual((await legacy.list()).map(w=>w.id),['Monde_alpha']);
 assert.equal(projects.ownedWorldIds().size,2);
 const scoped=createWorldAuthoringAccessV1({storage,sessionStorage,makeId,universeId:'unv_b1234567'});
 assert.equal((await scoped.list()).length,1,'the universe still lists its own world');
});
