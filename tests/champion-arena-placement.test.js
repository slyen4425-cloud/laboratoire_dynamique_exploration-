import test from 'node:test';
import assert from 'node:assert/strict';
import {updateSculptPreviewObject} from '../src/world/sculpt-scene-preview.js';
import {normalizeWorldObjectPlacements} from '../src/world/world-object-placement-model.js';

import {buildingGuardianChoices,buildingGuardianInformation,championArenaIdentityV1} from '../src/world/champion-arena.js';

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

test('champion information comes from the linked live NPC, not a second saved roster',()=>{
 const trainer={kind:'trainer',name:'Léa',trainerRoster:[{creatureId:'veldra',level:5}],trainerReward:{currency:7,items:[],xpStones:{quantity:2,xp:300}}};
 const resolve=id=>id==='modele'?{schema:'gensrpg-exploration-user-npc-v1',npc:trainer}:null;
 const world={areas:[{id:'hall',kind:'interior',name:'Hall',actors:[{id:'gardien',actorDefinitionId:'modele'}]}],portals:[{enabled:true,sourceAreaId:'ville',targetAreaId:'hall',trigger:{kind:'object-anchor',objectId:'est'}}]};
 const choice=buildingGuardianChoices(world,'ville','est',resolve)[0];
 const info=buildingGuardianInformation(world,'ville','est',choice,resolve);
 assert.equal(info.name,'Léa');assert.equal(info.team[0].level,5);assert.deepEqual(info.reward.xpStones,{quantity:2,xp:300});
 assert.equal(buildingGuardianInformation(world,'ville','ouest',choice,resolve),null);
 assert.equal(buildingGuardianInformation(world,'ville','est',null,resolve),null);
});

test('arena identity uses the declared portal and resolved guardian, including portrait fallback, never unrelated trainers',()=>{
 const trainer={kind:'trainer',name:'Léa',trainerRoster:[{creatureId:'veldra',level:5}]};
 const def={id:'modele',schema:'gensrpg-exploration-user-npc-v1',npc:trainer,mapVisual:{assetId:'modele.base'}};
 const resolveDefinition=id=>id==='modele'?def:null;
 const portal={enabled:true,sourceAreaId:'ville',targetAreaId:'hall',trigger:{kind:'object-anchor',objectId:'est'}};
 const exterior={id:'ville',objects:[{id:'est',overrides:{championArena:{interiorId:'hall',guardianId:'gardien',protectionMinutes:90}}}]};
 const interior={id:'hall',kind:'interior',label:'Temple du feu',actors:[{id:'gardien',actorDefinitionId:'modele'},{id:'autre',actorDefinitionId:'modele'}]};
 const world={areas:[exterior,interior],portals:[portal]};
 const input={resolveDefinition,resolveAsset:id=>id==='modele.portrait'?{path:'blob:portrait'}:null};
 const inside=championArenaIdentityV1(world,{...input,areaId:'hall'});
 assert.deepEqual(inside,{title:'Arène — Temple du feu',name:'Léa',guardianId:'gardien',interiorId:'hall',buildingId:'est',buildingAreaId:'ville',portraitUrl:'blob:portrait'});
 assert.deepEqual(championArenaIdentityV1(world,{...input,areaId:'ville',portal}),inside);
 assert.equal(championArenaIdentityV1(world,{...input,areaId:'ville'}),null);
 assert.equal(championArenaIdentityV1(world,{...input,areaId:'ville',portal:{...portal,enabled:false}}),null);
 assert.equal(championArenaIdentityV1(world,{...input,areaId:'hall',resolveAsset:id=>id==='modele.base'?{path:'blob:base'}:null}).portraitUrl,'blob:base');
 assert.equal(championArenaIdentityV1({...world,portals:[]},{...input,areaId:'hall'}),null);
 assert.equal(championArenaIdentityV1({...world,areas:[{...exterior,objects:[{...exterior.objects[0],overrides:{championArena:{interiorId:'hall',guardianId:'absent',protectionMinutes:90}}}]},interior]},{...input,areaId:'hall'}),null);
});
