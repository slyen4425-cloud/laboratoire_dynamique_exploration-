import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveEncounterCombatArenaIdsV1} from '../src/encounters/encounter-combat-arena-v1.js';
import {normalizeWorldSurface} from '../src/world/surface-model.js';

const world={defaultCombatArenaId:'default',terrainCombatArenaPools:[
  {kind:'material',targetId:'grass.forest',arenaIds:['a','b','c','d']},
  {kind:'material',targetId:'ground.snow',arenaIds:['snow']},
  {kind:'material',targetId:'road.dirt',arenaIds:['road']},
  {kind:'family',targetId:'forest',arenaIds:['fallback']}
]};
const area={id:'map',kind:'exterior',encounters:{},surface:normalizeWorldSurface({
  baseTerrainFamilyId:'forest',baseMaterialId:'grass.forest',
  zones:[{id:'snow-zone',terrainFamilyId:'snow',materialId:'ground.snow',width:20,points:[{x:100,y:100},{x:200,y:100}]}],
  routes:[{id:'road',terrainFamilyId:'road',materialId:'road.dirt',width:10,points:[{x:100,y:100},{x:200,y:100}]}]
})};
const availableIds=new Set(['a','b','c','d','snow','road','fallback','default','forced','host','outside']);
const select=(a=area,host,options={})=>resolveEncounterCombatArenaIdsV1(world,a,host,{x:10,y:10,availableIds,random:()=>.75,...options});
test('exact terrain under the player, with existing painted route and zone priority',()=>{
  assert.deepEqual(select(),['d','default']);
  assert.deepEqual(select(area,undefined,{x:150,y:108}),['snow','default']);
  assert.deepEqual(select(area,undefined,{x:150,y:100}),['road','default']);
});
test('explicit overrides win without using arena randomness',()=>{
  const inner={...area,kind:'interior',encounters:{combatArenaId:'forced'}};
  const host={building:{overrides:{combatArenaId:'host'}},exteriorArea:{encounters:{combatArenaId:'outside'}}};
  const random=()=>{throw Error('must not roll')};
  assert.deepEqual(select(inner,host,{random}),['forced','host','outside','default']);
  assert.deepEqual(select({...inner,encounters:{}},host,{random}),['host','outside','default']);
  assert.deepEqual(select({...inner,encounters:{}},{exteriorArea:host.exteriorArea},{random}),['outside','default']);
});
test('missing catalog preserves legacy; invalid explicit IDs do not crowd out texture and world default',()=>{
  const inner={...area,kind:'interior',encounters:{combatArenaId:'missing1'}};
  const host={building:{overrides:{combatArenaId:'missing2'}},exteriorArea:{encounters:{combatArenaId:'missing3'}}};
  assert.deepEqual(select(inner,host,{availableIds:null}),['missing1','missing2','missing3','default']);
  assert.deepEqual(select(inner,host),['d','default']);
  assert.deepEqual(select(area,undefined,{availableIds:new Set(['fallback','default'])}),['fallback','default']);
  assert.deepEqual(select(area,undefined,{availableIds:new Set(['default'])}),['default']);
});

test('automatic defaults use only official catalog IDs and respect explicit world choice',()=>{
 const ids=new Set(['forest','forest-02','forest-03','snow','snow-02','champion-feu-01','user-arena:'+'a'.repeat(64)]);
 const resolve=(w,a=area,host,options={})=>resolveEncounterCombatArenaIdsV1(w,a,host,{x:10,y:10,availableIds:ids,random:()=>.99,...options});
 assert.deepEqual(resolve({}),['forest-03']);
 assert.deepEqual(resolve({},area,undefined,{x:150,y:108}),['snow-02']);
 assert.deepEqual(resolve({defaultCombatArenaId:'snow'}),['snow']);
 assert.deepEqual(resolve({},area,undefined,{availableIds:new Set(['champion-feu-01'])}),[]);
 assert.deepEqual(resolve({}, {...area,kind:'interior'}),[]);
});
test('elemental temple comes from the actual linked building and explicit decor still wins',()=>{
 const building={id:'temple',objectDefinitionId:'objectdef.building.arena.element.feu.01',overrides:{}};
 const hall={...area,id:'hall',kind:'interior'};
 const w={areas:[{id:'outside',kind:'exterior',objects:[building]},hall],portals:[{enabled:true,sourceAreaId:'outside',targetAreaId:'hall',trigger:{kind:'object-anchor',objectId:'temple'}}]};
 const ids=new Set(['champion-feu-01','forest']);
 const resolve=(world,a,host)=>resolveEncounterCombatArenaIdsV1(world,a,host,{x:10,y:10,availableIds:ids,random:()=>{throw Error('must not roll');}});
 assert.deepEqual(resolve(w,hall),['champion-feu-01']);
 assert.deepEqual(resolve(w,hall,{building}),['champion-feu-01']);
 assert.deepEqual(resolve(w,{...hall,encounters:{combatArenaId:'forest'}}),['forest']);
 assert.deepEqual(resolve({...w,portals:[]},hall),[]);
});

test('explicit local modes never use competing inherited or terrain choices',()=>{
 const host={building:{overrides:{combatArenaId:'host'}},exteriorArea:{encounters:{combatArenaId:'outside'}}};
 const inner={...area,kind:'interior'};
 assert.deepEqual(select({...inner,encounters:{combatArenaMode:'fixed',combatArenaId:'forced'}},host,{random:()=>{throw Error('must not roll')}}),['forced']);
 assert.deepEqual(select({...inner,encounters:{combatArenaMode:'material'}},host),['d']);
 assert.deepEqual(select({...inner,encounters:{combatArenaMode:'family'}},host),['fallback']);
 assert.deepEqual(select({...inner,encounters:{combatArenaMode:'material'}},host,{availableIds:new Set(['fallback','host','default'])}),[]);
 assert.deepEqual(select({...inner,encounters:{combatArenaMode:'inherit'}},host),['host','outside','default']);
});
