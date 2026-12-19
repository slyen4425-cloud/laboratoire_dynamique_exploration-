import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedArenaChampionProjectionV1,SHARED_ARENA_SNAPSHOT_SCHEMA_V1} from '../src/world/shared-arena-champion-projection-v1.js';

const scope={sessionId:'session',worldId:'world',worldFingerprint:'sha'};
const identity={buildingId:'arena',interiorId:'room',guardianId:'guardian'};
const world={id:'world',areas:[{id:'outside',objects:[{id:'arena',overrides:{championArena:{interiorId:'room',guardianId:'guardian'}}}]}],portals:[{enabled:true,sourceAreaId:'outside',targetAreaId:'room',trigger:{kind:'object-anchor',objectId:'arena'}}]};
const title={areaId:'outside',buildingId:'arena',champion:'Alyra',officialHeroId:'hero.official.02_heros_vert',revision:1};
const snapshot=(sequence,titles=[title],overrides={})=>({schema:SHARED_ARENA_SNAPSHOT_SCHEMA_V1,version:1,...scope,sequence,titles,...overrides});
test('shared title only overlays exact linked authored guardian; never changes world',()=>{
 const projection=createSharedArenaChampionProjectionV1(scope);
 const original=JSON.stringify(world);
 assert.equal(projection.resolve(world,identity),null);
 assert.ok(projection.apply(snapshot(0)));
 assert.deepEqual(projection.resolve(world,identity),{areaId:'outside',...identity,title:{champion:'Alyra',officialHeroId:title.officialHeroId,revision:1}});
 assert.equal(projection.resolve(world,{...identity,guardianId:'other'}),null);
 assert.equal(projection.resolve({...world,id:'foreign'},identity),null);
 assert.equal(projection.resolve({...world,portals:[]},identity),null);
 assert.equal(JSON.stringify(world),original);
});
test('rejects foreign, repeated and malformed snapshots atomically; accepts empty authoritative view',()=>{
 const p=createSharedArenaChampionProjectionV1(scope);
 assert.ok(p.apply(snapshot(2)));
 for(const invalid of [snapshot(1),snapshot(3,[title],{worldFingerprint:'foreign'}),snapshot(3,[title,title]),snapshot(3,[{...title,officialHeroId:'https://example.test/a.png'}]),snapshot(3,[{...title,champion:'bad\nname'}]),snapshot(3,[{...title,extra:'url'}])]){
  assert.equal(p.apply(invalid),false);
  assert.equal(p.resolve(world,identity).title.champion,'Alyra');
 }
 assert.ok(p.apply(snapshot(3,[])));
 assert.equal(p.resolve(world,identity).title,null);
 assert.equal(p.active(),true);
 p.dispose();assert.equal(p.resolve(world,identity),null);
});
test('ambiguous placement does not project a title onto another arena',()=>{
 const p=createSharedArenaChampionProjectionV1(scope);
 assert.ok(p.apply(snapshot(0)));
 const duplicate={...world,areas:[...world.areas,{...world.areas[0],id:'other'}],portals:[...world.portals,{...world.portals[0],sourceAreaId:'other'}]};
 assert.equal(p.resolve(duplicate,identity),null);
});
