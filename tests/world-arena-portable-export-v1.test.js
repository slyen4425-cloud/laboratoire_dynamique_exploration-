import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft,setWorldTerrainCombatArenaPool,serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {exportWorldWithArenasV1,importWorldWithArenasV1,referencedPersonalArenasV1,WORLD_ARENA_EXPORT_KIND} from '../src/builder/world-arena-portable-export-v1.js';
const id='user-arena:'+'a'.repeat(64),other='user-arena:'+'b'.repeat(64);
test('legacy world remains byte identical and requires no Combat media module',async()=>{
 const world=createBlankWorldBuilderDraft(),getBackup=()=>{throw Error('not needed');};
 const json=await exportWorldWithArenasV1(world,{getBackup});
 assert.equal(json,serializeWorldBuilderDraft(world));
 assert.deepEqual(await importWorldWithArenasV1(json,{getBackup}),world);
});
test('all world, area, building and pool references collected once',()=>{
 assert.deepEqual(referencedPersonalArenasV1({defaultCombatArenaId:id,
 terrainCombatArenaPools:[{arenaIds:['forest',id,other]}],areas:[{encounters:{combatArenaId:other},objects:[{overrides:{combatArenaId:id}}]}]}),[id,other]);
});
test('portable world restores media before returning document, preserving associations',async()=>{
 const world=setWorldTerrainCombatArenaPool(createBlankWorldBuilderDraft(),{kind:'material',targetId:'grass.forest',arenaIds:[id,'forest']});
 let restored=false;
 const getBackup=async()=>({export:async ids=>{assert.deepEqual(ids,[id]);return {assets:[id]};},
 restore:async(media,{requiredIds})=>{assert.deepEqual(media.assets,[id]);assert.deepEqual(requiredIds,[id]);restored=true;}});
 const json=await exportWorldWithArenasV1(world,{getBackup});
 assert.equal(JSON.parse(json).kind,WORLD_ARENA_EXPORT_KIND);
 const imported=await importWorldWithArenasV1(json,{getBackup});
 assert.ok(restored);assert.deepEqual(imported.terrainCombatArenaPools,world.terrainCombatArenaPools);
 await assert.rejects(importWorldWithArenasV1(json,{getBackup:async()=>({restore:async()=>{throw Error('missing media');}})}),/missing media/);
});
