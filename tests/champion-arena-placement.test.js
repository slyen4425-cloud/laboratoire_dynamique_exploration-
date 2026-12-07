import test from 'node:test';
import assert from 'node:assert/strict';
import {updateSculptPreviewObject} from '../src/world/sculpt-scene-preview.js';
import {normalizeWorldObjectPlacements} from '../src/world/world-object-placement-model.js';

import {buildingGuardianChoices} from '../src/world/champion-arena.js';

const building = 'objectdef.building.arena.element.feu.01';
const arena = {interiorId:'hall', guardianId:'lea', protectionMinutes:90};
const placements = ['est','ouest'].map(id=>({id,objectDefinitionId:building}));
test('le bâtiment sélectionné garde son gardien et son délai après rechargement',()=>{
  const edited = updateSculptPreviewObject(placements,'est',{championArena:arena});
  const restored = normalizeWorldObjectPlacements(JSON.parse(JSON.stringify(edited)));
  assert.deepEqual(restored[0].overrides.championArena,arena);
  assert.equal(Object.hasOwn(restored[1].overrides,'championArena'),false);
  const moved = updateSculptPreviewObject(restored,'est',{x:42});
  assert.deepEqual(moved[0].overrides.championArena,arena);
  const cleared = updateSculptPreviewObject(moved,'est',{championArena:null});
  assert.equal(Object.hasOwn(cleared[0].overrides,'championArena'),false);
});
test('refuse une durée invalide et un gardien manquant',()=>{
  for(const partial of [{protectionMinutes:-1},{protectionMinutes:0.5},{guardianId:''},{interiorId:''}]){
    assert.throws(()=>updateSculptPreviewObject(placements,'est',{championArena:{...arena,...partial}}));
  }
});

test('le sélecteur résout aussi les fiches de dresseur réutilisables dans le bon intérieur',()=>{
  const trainer={kind:'trainer',name:'Léa',trainerEngagement:'offer',trainerRoster:[{creatureId:'veldra',level:5}]};
  const resolve=id=>id==='modele' ? {schema:'gensrpg-exploration-user-npc-v1',npc:trainer} : null;
  const hall={id:'hall',kind:'interior',name:'Hall',actors:[
    {id:'gardien',actorDefinitionId:'modele'},
    {id:'autre',actorDefinitionId:'modele',npc:{...trainer,trainerEngagement:'aggressive'}}
  ]};
  const world={areas:[hall,{...hall,id:'annexe'}],portals:[{
    enabled:true,sourceAreaId:'ville',targetAreaId:'hall',trigger:{kind:'object-anchor',objectId:'est'}
  }]};
  assert.deepEqual(buildingGuardianChoices(world,'ville','est',resolve),[
    {interiorId:'hall',guardianId:'gardien',label:'Hall · Léa'}
  ]);
  assert.deepEqual(buildingGuardianChoices(world,'ville','ouest',resolve),[]);
});

test('la cadence facultative reste propre à chaque bâtiment et indépendante de sa protection',()=>{
  const configured={...arena,rewardIntervalMinutes:15};
  const edited=updateSculptPreviewObject(placements,'est',{championArena:configured});
  const restored=normalizeWorldObjectPlacements(JSON.parse(JSON.stringify(edited)));
  assert.deepEqual(restored[0].overrides.championArena,configured);
  assert.equal(restored[1].overrides.championArena,undefined);
  for(const rewardIntervalMinutes of [-1,0.5,Number.MAX_SAFE_INTEGER]){
    assert.throws(()=>updateSculptPreviewObject(placements,'est',{championArena:{...arena,rewardIntervalMinutes}}));
  }
  const off=updateSculptPreviewObject(edited,'est',{championArena:{...configured,rewardIntervalMinutes:0}});
  assert.deepEqual(off[0].overrides.championArena,arena);
});
