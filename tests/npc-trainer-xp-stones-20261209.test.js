import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeNpcTrainerRewardV1,normalizeMapActorNpcSettingsV1} from '../src/actors/map-actor-npc-settings-v1.js';
test('optional trainer XP stones preserve old rewards and survive NPC serialization',()=>{
 const old={currency:10,items:[{itemId:'potion',quantity:2}]};
 assert.deepEqual(normalizeNpcTrainerRewardV1(old),old);
 const reward={...old,xpStones:{quantity:3,xp:250}};
 const npc=normalizeMapActorNpcSettingsV1({kind:'trainer',trainerReward:reward});
 assert.deepEqual(normalizeMapActorNpcSettingsV1(JSON.parse(JSON.stringify(npc))).trainerReward,reward);
 for(const xpStones of [{quantity:0,xp:10},{quantity:100,xp:10},{quantity:1,xp:0},{quantity:1,xp:1.5},{quantity:1,xp:100000001},null])assert.throws(()=>normalizeNpcTrainerRewardV1({...old,xpStones}),/XP stone/);
});
