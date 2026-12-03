import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createCaptureCombatResult,
  projectAdventureCombatMembersV1,
  CAPTURE_COMBAT_RESULT_SCHEMA
} from '../src/encounters/capture-combat-result-contract.js';

test('CaptureCombatResult v1 keeps only the public return contract', () => {
  const result = createCaptureCombatResult({
    encounterId: 'encounter-4',
    returnToken: 'return-4',
    outcome: 'victory',
    partyState: null,
    rewards: [],
    capture: null,
    worldEffects: [],
    position: { x: 999, y: 999 },
    worldDocument: { forbidden: true }
  });

  assert.deepEqual(result, {
    schema: CAPTURE_COMBAT_RESULT_SCHEMA,
    version: 1,
    encounterId: 'encounter-4',
    returnToken: 'return-4',
    outcome: 'victory',
    partyState: null,
    rewards: [],
    capture: null,
    worldEffects: []
  });
  assert.equal('position' in result, false);
  assert.equal('worldDocument' in result, false);
});

test('CaptureCombatResult v1 accepts only declared outcomes', () => {
  for (const outcome of ['victory','defeat','fled']) {
    assert.equal(
      createCaptureCombatResult({
        encounterId: 'e',
        returnToken: 'r',
        outcome
      }).outcome,
      outcome
    );
  }

  assert.throws(
    () => createCaptureCombatResult({
      encounterId: 'e',
      returnToken: 'r',
      outcome: 'teleport-player'
    }),
    /outcome/
  );
});

test('only the scoped hero roster can report Encourager uses even with one creature', () => {
  const active={instanceId:'owned-1',speciesId:'hero-creature'};
  const party={active,encourage:{reviveHpPercent:50,lossRiskPerUsePercent:10}};
  const members=[{id:'local-member-1',creatureId:active.speciesId,hp:0,encourageUses:2}];
  const instanceIds={'local-member-1':active.instanceId};
  assert.deepEqual(projectAdventureCombatMembersV1({party,members,instanceIds}),[
    {...active,hp:0,encourageUses:2}
  ]);
  assert.equal(projectAdventureCombatMembersV1({party:{active},members,instanceIds}),null);
  assert.throws(()=>projectAdventureCombatMembersV1({
    party,members:[{id:'wild-member-1',creatureId:'wild',hp:0,encourageUses:1}],instanceIds
  }),/snapshot does not match/);
  assert.throws(()=>projectAdventureCombatMembersV1({
    party,members:[{...members[0],encourageUses:1.5}],instanceIds
  }),/uses are invalid/);
});

test('native immediate mortality receipt survives the bridge without reroll or identity changes',()=>{
  const active={instanceId:'owned-1',speciesId:'hero-creature'};
  const reserve={instanceId:'owned-2',speciesId:'hero-creature'};
  const party={active,reserve:[reserve],encourage:{reviveHpPercent:50,lossRiskPerUsePercent:10}};
  const dead={id:'m1',creatureId:active.speciesId,hp:0,encourageUses:2,encourageRiskResolved:true,permanentLoss:{riskPercent:20}};
  const alive={id:'m2',creatureId:reserve.speciesId,hp:50,encourageRiskResolved:true};
  const instanceIds={m1:active.instanceId,m2:reserve.instanceId};
  const project=members=>projectAdventureCombatMembersV1({party,members,instanceIds});
  assert.deepEqual(project([dead,alive]),[
    {...active,hp:0,encourageUses:2,encourageRiskResolved:true,permanentLoss:{riskPercent:20}},
    {...reserve,hp:50,encourageRiskResolved:true}
  ]);
  assert.throws(()=>project([{...dead,hp:1},alive]),/permanent loss/);
  assert.throws(()=>project([{...dead,encourageUses:0},alive]),/permanent loss/);
  assert.throws(()=>project([dead,{...alive,encourageRiskResolved:false}]),/resolution mode/);
  assert.throws(()=>project([{...dead,permanentLoss:{riskPercent:101}},alive]),/permanent loss/);
});
