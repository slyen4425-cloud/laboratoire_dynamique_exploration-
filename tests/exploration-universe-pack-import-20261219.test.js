import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationUniverseWorldProjectsV1}
 from '../src/builder/exploration-universe-world-projects-v1.js';
import {createExplorationUniverseHeroProjectsV1}
 from '../src/storage/exploration-universe-hero-projects-v1.js';
import {createUserHeroDefinitionV1} from '../src/actors/user-hero-definition-v1.js';
const store=()=>{const m=new Map();
 return {get length(){return m.size},key:i=>[...m.keys()][i]??null,
  getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
test('universe pack worlds always receive new identities in a new project',()=>{
 const s=store();let i=0;
 const p=createExplorationUniverseWorldProjectsV1({storage:s,makeId:()=>String(++i).padStart(8,'0')});
 const source=p.createBlank('unv_a1234567');
 const second=p.addBlank('unv_a1234567');
 assert.throws(()=>p.createFromPortable('unv_b1234567',[source]),/confirmation/);
 const imported=p.createFromPortable('unv_b1234567',[source,second],{confirmed:true});
 assert.equal(imported.length,2);
 assert.ok(imported.every(w=>![source.id,second.id].includes(w.id)),'never aliases the exporter worlds');
 assert.equal(p.list('unv_b1234567').length,2);
 assert.equal(p.list('unv_a1234567').length,2,'source untouched');
 // The same pack imported a second time is a third, independent universe.
 const again=p.createFromPortable('unv_c1234567',[source],{confirmed:true});
 assert.notEqual(again[0].id,imported[0].id);
 assert.throws(()=>p.createFromPortable('unv_c1234567',[source],{confirmed:true}),/déjà initialisé/);
 assert.throws(()=>p.createFromPortable('unv_d1234567',[],{confirmed:true}),/entre 1 et 50/);
});
test('a hero read from a pack becomes a new native hero of the target universe',async()=>{
 const record=createUserHeroDefinitionV1({id:'hero.user.12345678-1234-1234-1234-123456789abc',
  name:'Aiko',now:'2026-12-19T10:00:00.000Z',
  base:{blob:new Blob(['PNG'],{type:'image/png'}),mimeType:'image/png',width:16,height:16}});
 const saved=new Map();
 const native={get:async id=>saved.get(id)??null,list:async()=>[...saved.values()],
  put:async value=>(saved.set(value.id,value),value.id)};
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};
 const lib=createExplorationUniverseHeroProjectsV1({storage,heroStore:native});
 lib.createEmpty('unv_00000009');
 await assert.rejects(()=>lib.importRecord({record,toProjectId:'unv_00000009'}),/confirmation/);
 await assert.rejects(()=>lib.importRecord({record:{},toProjectId:'unv_00000009',confirmed:true,
  makeId:()=>'x',now:'2026-12-19T10:01:00.000Z'}),/invalide/);
 const hero=await lib.importRecord({record,toProjectId:'unv_00000009',confirmed:true,
  makeId:()=>'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',now:'2026-12-19T10:01:00.000Z'});
 assert.notEqual(hero.id,record.id);
 assert.equal(hero.name,'Aiko');
 assert.equal((await lib.list('unv_00000009'))[0].id,hero.id);
});
