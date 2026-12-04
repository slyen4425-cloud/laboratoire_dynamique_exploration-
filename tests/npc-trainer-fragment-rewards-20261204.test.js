import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {npcFragmentRewardChoicesV1,normalizeNpcTrainerRewardV1,normalizeMapActorNpcSettingsV1} from '../src/actors/map-actor-npc-settings-v1.js';

test('native trainer fragment authoring uses the official published species and existing reward transport',()=>{
 const choices=npcFragmentRewardChoicesV1([{id:'creature-a',name:'A'},{id:'creature-b',name:'B'},{id:'bad id',name:'Invalid'}]);
 assert.deepEqual(choices,[{id:'fragment:creature-a',name:'Fragment de A'},{id:'fragment:creature-b',name:'Fragment de B'}]);
 const reward=normalizeNpcTrainerRewardV1({currency:2,items:[{itemId:choices[0].id,quantity:5},{itemId:'item-potion',quantity:1}]});
 const record=normalizeMapActorNpcSettingsV1({kind:'trainer',trainerReward:reward});
 assert.deepEqual(JSON.parse(JSON.stringify(record.trainerReward)),reward);
 assert.throws(()=>normalizeNpcTrainerRewardV1({currency:0,items:[{itemId:choices[0].id,quantity:0}]}),/reward item/);
 assert.throws(()=>normalizeNpcTrainerRewardV1({currency:0,items:[{itemId:choices[0].id,quantity:1},{itemId:choices[0].id,quantity:2}]}),/duplicate/);
});
test('both native editors expose a dedicated fragment selector without changing object interaction catalog',()=>{
 for(const [html,js,picker] of [['npc-editor.html','src/actors/npc-editor-v1.js','npc-fragment-choice'],['sculpt-lab.html','src/sculpt-lab-main.js','npc-fragment-item']]){
  const h=readFileSync(new URL('../'+html,import.meta.url),'utf8'),j=readFileSync(new URL('../'+js,import.meta.url),'utf8');
  assert.match(h,new RegExp('id="'+picker+'"'));assert.match(h,/id="npc-fragment-add"/);
  assert.match(j,/npcFragmentRewardChoicesV1/);
  assert.match(j,/npc-fragment-add.*addEventListener/);
 }
});
