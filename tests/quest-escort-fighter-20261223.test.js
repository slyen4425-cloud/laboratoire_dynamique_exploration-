// Le PNJ escorté peut combattre aux côtés du joueur : fiche choisie par l'auteur,
// transmise au combat comme invité, jamais comme membre de l'équipe sauvegardée.
import test from 'node:test';
import assert from 'node:assert/strict';
import {appendQuickQuestV1,quickQuestChoicesV1} from '../src/builder/world-quick-quest-v1.js';
import {compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';
import {createCaptureEncounterSnapshot} from '../src/encounters/capture-encounter-contract.js';

const npc=(id,x,name)=>({id,x,y:100,npc:{kind:'dialogue',name,dialogue:'…'}});
const world={id:'monde',portals:[],areas:[{id:'ferme',objects:[],
  actors:[npc('fermier',100,'Fermier'),npc('enfant',400,'Enfant'),npc('maire',600,'Maire')]}],
 questProgression:{gates:[],quests:[]}};

const choice=name=>quickQuestChoicesV1(world).npcs.find(n=>n.id.includes(name.toLowerCase())).id;

test('la fiche de combat est facultative et reste sur l’étape d’escorte',()=>{
 const probe=appendQuickQuestV1(world,{name:'Escorte',
  giverId:choice('Fermier'),kind:'escort',targetId:choice('Enfant'),destinationId:choice('Maire'),fighterId:'loup'});
 const objective=probe.questProgression.quests[0].objectives[0];
 assert.equal(objective.fighter,'loup');
 assert.equal(compileWorldQuestProgressionV1(probe).quests[0].objectives[0].fighter,'loup');
 const plain=appendQuickQuestV1(world,{name:'Escorte',giverId:choice('Fermier'),kind:'escort',
  targetId:choice('Enfant'),destinationId:choice('Maire'),fighterId:''});
 assert.equal('fighter' in plain.questProgression.quests[0].objectives[0],false);
});

test('la rencontre transporte au plus 3 invités',()=>{
 const base={encounterId:'e',playerPartyRef:'p',opponentCreatureId:'loup',areaId:'ferme',
  terrainFamilyId:'grass',elementId:'neutral',rulesetId:'r',returnToken:'t'};
 assert.equal('guests' in createCaptureEncounterSnapshot(base).context,false);
 assert.deepEqual(createCaptureEncounterSnapshot({...base,guests:[{creatureId:'loup',name:'Enfant'}]}).context.guests,
  [{creatureId:'loup',name:'Enfant'}]);
 assert.throws(()=>createCaptureEncounterSnapshot({...base,guests:Array(4).fill({creatureId:'loup'})}),RangeError);
});
