import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCombatArenaOptionsV1} from '../src/capture/combat-arena-options-v1.js';
const official={demoPresentationAssets:{arenaOptions:()=>[{id:'forest',label:'Forêt'}]}};
test('assembler and encounter read one official and personal catalog; no persistent URL',async()=>{
 let disposed=0;
 const options=await loadCombatArenaOptionsV1({loadOfficial:async()=>official,
  loadPersonal:async()=>({createPersonalArenaCatalogV1:()=>({
   refresh:async()=>true,arenaOptions:()=>[{id:'user-arena:'+'a'.repeat(64),label:'Herbe',category:'natural'}],
   dispose:()=>disposed++
  })})});
 assert.equal(options.length,2);assert.equal(options[0].id,'forest');
 assert.equal(options[1].label,'Herbe');assert.equal(disposed,1);
});
test('older Combat pin retains official options',async()=>{
 const options=await loadCombatArenaOptionsV1({loadOfficial:async()=>official,
  loadPersonal:async()=>{throw Error('old pin')}});
 assert.deepEqual(options,[{id:'forest',label:'Forêt'}]);
});
