import test from 'node:test';
import assert from 'node:assert/strict';
import {projectAdventureCombatMembersV1,projectAdventureCombatEnergyV1} from '../src/encounters/capture-combat-result-contract.js';

const party={active:{instanceId:'i1',speciesId:'a'},reserve:[{instanceId:'i2',speciesId:'b'}]};
const members=[{id:'m1',creatureId:'a',hp:5,energy:2,maxEnergy:10},{id:'m2',creatureId:'b',hp:9,energy:10,maxEnergy:10}];
const instanceIds={m1:'i1',m2:'i2'};

test('the energy left is reported only for a universe that keeps it',()=>{
  assert.deepEqual(projectAdventureCombatMembersV1({party,members,instanceIds}).map(m=>'energy' in m),[false,false]);
  assert.deepEqual(projectAdventureCombatMembersV1({party,members,instanceIds,carryEnergy:true})
    .map(m=>[m.energy,m.energyMax]),[[2,10],[10,10]]);
  assert.throws(()=>projectAdventureCombatEnergyV1({maxEnergy:10}),RangeError);
});
