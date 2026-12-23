// Le PNJ escorté peut combattre aux côtés du joueur : fiche choisie par l'auteur,
// transmise au combat comme invité, jamais comme membre de l'équipe sauvegardée.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestLabFixtureV1} from '../src/play/quest-lab-fixture-v1.js';
import {appendQuickQuestV1,quickQuestChoicesV1,quickQuestTargetsV1} from '../src/builder/world-quick-quest-v1.js';
import {compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';
import {createCaptureEncounterSnapshot} from '../src/encounters/capture-encounter-contract.js';

test('la fiche de combat est facultative et reste sur l’étape d’escorte',()=>{
 const {questProgression,...fixture}=structuredClone(createQuestLabFixtureV1({actorDefinitionId:'npc.user.test'}));
 fixture.areas[0].actors.push({id:'kid',actorDefinitionId:'npc.user.kid',x:300,y:300,npc:{kind:'dialogue',name:'Enfant',dialogue:'!'}});
 const choices=quickQuestChoicesV1(fixture);
 const kid=quickQuestTargetsV1(choices,'escort').find(t=>t.name==='Enfant');
 const giver=choices.npcs.find(n=>n.label.startsWith('Jardinier'));
 const input={name:'Escorte',giverId:giver.id,kind:'escort',targetId:kid.id,destinationId:giver.id,returnToGiver:true};
 const next=appendQuickQuestV1(fixture,{...input,fighterId:'loup'});
 assert.equal(next.questProgression.quests.at(-1).objectives[0].fighter,'loup');
 assert.equal(compileWorldQuestProgressionV1(next).quests.at(-1).objectives[0].fighter,'loup');
 const plain=appendQuickQuestV1(fixture,{...input,fighterId:''});
 assert.equal('fighter' in plain.questProgression.quests.at(-1).objectives[0],false);
});

test('la rencontre transporte au plus 3 invités',()=>{
 const base={encounterId:'e',playerPartyRef:'p',opponentCreatureId:'loup',areaId:'ferme',
  terrainFamilyId:'grass',elementId:'neutral',rulesetId:'r',returnToken:'t'};
 assert.equal('guests' in createCaptureEncounterSnapshot(base).context,false);
 assert.deepEqual(createCaptureEncounterSnapshot({...base,guests:[{creatureId:'loup',name:'Enfant'}]}).context.guests,
  [{creatureId:'loup',name:'Enfant'}]);
 assert.throws(()=>createCaptureEncounterSnapshot({...base,guests:Array(4).fill({creatureId:'loup'})}),RangeError);
});
