import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTerrainCombatArenaPoolsV1,selectTerrainCombatArenaV1} from '../src/world/terrain-combat-arena-pools-v1.js';
import {createBlankWorldBuilderDraft,setWorldTerrainCombatArenaPool,serializeWorldBuilderDraft,importWorldBuilderDocument} from '../src/builder/world-builder-draft.js';

const grass={kind:'material',targetId:'grass.forest',arenaIds:['a','b','c','d']};
const forest={kind:'family',targetId:'forest',arenaIds:['forest']};
test('four equally selectable arenas for the exact texture, one roll only',()=>{
  let count=0;
  for(const [roll,id] of [[0,'a'],[.25,'b'],[.5,'c'],[.75,'d'],[1,'d']]){
    assert.equal(selectTerrainCombatArenaV1([grass,forest],{
      materialId:'grass.forest',terrainFamilyId:'forest',random:()=>{count++;return roll;}
    }),id);
  }
  assert.equal(count,5);
});
test('unknown assets do not prevent family fallback; absence returns null',()=>{
  assert.equal(selectTerrainCombatArenaV1([grass,forest],{
    materialId:'grass.forest',terrainFamilyId:'forest',isAvailable:id=>id==='forest'
  }),'forest');
  assert.equal(selectTerrainCombatArenaV1([grass],{materialId:'other'}),null);
  assert.equal(selectTerrainCombatArenaV1([grass],{
    materialId:'grass.forest',isAvailable:()=>false
  }),null);
});
test('normalization deduplicates references, supports shared arenas and more than four',()=>{
  const pools=normalizeTerrainCombatArenaPoolsV1([
    grass,{...grass,arenaIds:['a','e',null,'']},
    {kind:'material',targetId:'grass.plain',arenaIds:['a']},forest,
    {kind:'bad',targetId:'bad',arenaIds:['z']}
  ]);
  assert.deepEqual(pools[0].arenaIds,['a','b','c','d','e']);
  assert.deepEqual(pools[1].arenaIds,['a']);
  assert.equal(pools.length,3);
  assert.ok(Object.isFrozen(pools[0].arenaIds));
});
test('world export/import keeps associations; removal preserves legacy shape and other fields',()=>{
  const original=createBlankWorldBuilderDraft();
  assert.equal(Object.hasOwn(original,'terrainCombatArenaPools'),false);
  let draft=setWorldTerrainCombatArenaPool(original,grass);
  draft=setWorldTerrainCombatArenaPool(draft,forest);
  const restored=importWorldBuilderDocument(serializeWorldBuilderDraft(draft));
  assert.deepEqual(restored.terrainCombatArenaPools,[grass,forest]);
  assert.deepEqual(restored.areas,original.areas);
  draft=setWorldTerrainCombatArenaPool(restored,{...grass,arenaIds:[]});
  assert.deepEqual(draft.terrainCombatArenaPools,[forest]);
  draft=setWorldTerrainCombatArenaPool(draft,{...forest,arenaIds:[]});
  assert.equal(Object.hasOwn(draft,'terrainCombatArenaPools'),false);
});
