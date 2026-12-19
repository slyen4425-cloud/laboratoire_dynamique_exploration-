import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readScopedAdventurePlayingPartyV1,adventurePlayingPartyStorageKeyV1,ADVENTURE_PLAYING_PARTY_SCHEMA_V1} from '../src/encounters/adventure-playing-party-v1.js';
import {createCaptureEncounterSnapshot} from '../src/encounters/capture-encounter-contract.js';
import {createCombatHandoffEnvelope} from '../src/encounters/combat-handoff-store.js';

const sessionId='session-solo-arena',worldId='world-main',combatSha='b'.repeat(40);
function read(extra){
 const values=new Map(),storage={getItem:k=>values.get(k)??null};
 values.set(adventurePlayingPartyStorageKeyV1(sessionId),JSON.stringify({schema:ADVENTURE_PLAYING_PARTY_SCHEMA_V1,version:1,
  sessionId,worldId,combatSha,partyRef:'adventure-party:'+sessionId,
  active:{instanceId:'i1',speciesId:'crea_water',level:8,hp:null},...extra}));
 return readScopedAdventurePlayingPartyV1({storage,sessionId,worldId,authorSha:combatSha,engineSha:combatSha,allowedCreatureIds:['crea_water','crea_fire']});
}
const title={areaId:'ville',buildingId:'arene-feu',opponents:[{creatureId:'crea_fire',level:12},{creatureId:'crea_water',level:8}]};

test('the solo party transport carries the arena titles this game holds, with its defense team',()=>{
 const party=read({arenaChampions:[title]});
 assert.deepEqual(party.arenaChampions,[title]);
 assert.equal(Object.isFrozen(party.arenaChampions[0].opponents[0]),true);
 assert.equal(read({}).arenaChampions,undefined,'older games keep their exact shape');
 assert.throws(()=>read({arenaChampions:[{...title,opponents:[{creatureId:'crea_unknown',level:3}]}]}),/Bestiaire/);
 assert.throws(()=>read({arenaChampions:[title,title]}),/Duplicate/);
 assert.throws(()=>read({arenaChampions:[{...title,opponents:[]}]}),/1 to 6/);
 assert.throws(()=>read({arenaChampions:[{...title,extra:1}]}),/fields/);
});

test('a rematch against the own title is a trainer encounter flagged for Capture, kept through the handoff',()=>{
 const base={encounterId:'e1',returnToken:'r1',source:'npc-trainer',trainerActorId:'gardien',opponents:title.opponents,
  playerPartyRef:'adventure-party:'+sessionId,areaId:'hall',terrainFamilyId:'stone',elementId:'fire',rulesetId:'capture.standard.1v1'};
 const snapshot=createCaptureEncounterSnapshot({...base,arenaChampionChallenge:true});
 assert.equal(snapshot.context.arenaChampionChallenge,true);
 assert.equal(Object.hasOwn(createCaptureEncounterSnapshot(base).context,'arenaChampionChallenge'),false);
 assert.throws(()=>createCaptureEncounterSnapshot({...base,arenaChampionChallenge:false}),/arenaChampionChallenge/);
 assert.throws(()=>createCaptureEncounterSnapshot({...base,source:'npc-wild',wildActorId:'w',opponents:[title.opponents[0]],arenaChampionChallenge:true}),/arenaChampionChallenge/);
 const envelope=createCombatHandoffEnvelope({snapshot,returnState:{areaId:'hall',x:1,y:2,returnUrl:'https://example.test/play'}});
 assert.equal(envelope.snapshot.context.arenaChampionChallenge,true);
});

test('Exploration shows the own hero as guardian and fights the saved defense without the NPC reward',()=>{
 const main=fs.readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 assert.match(main,/title\.areaId===authored\.buildingAreaId/);
 assert.match(main,/const opponents=own\?own\.opponents:actor\.npc\.trainerRoster;/);
 assert.match(main,/\.\.\.\(own\?\{arenaChampionChallenge:true\}:\{\}\)/);
 assert.match(main,/\.\.\.\(!own&&actor\.npc\.trainerReward\?/);
 assert.match(main,/mapVisual:navigationActorVisual,moving:false/);
 assert.match(main,/'Champion \(toi\) : '/);
});
