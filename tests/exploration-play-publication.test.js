import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('Jouer has its own real menu rather than opening a Builder Tester',()=>{
 const page=read('play.html');
 const editor=read('world-assembler.html');
 const main=read('src/sculpt-lab-main.js');
 assert.match(page,/id="play-new"/);
 assert.match(page,/id="play-continue"/);
 assert.match(page,/src\/play\/exploration-play-entry\.js/);
 assert.match(editor,/id="world-play-open"[^>]+href="\.\/play\.html"/);
 assert.match(main,/function installSculptPlayMode\(/);
 assert.match(main,/const sculptPlayRequested=.*\.get\('play'\)==='1'/);
 assert.match(main,/sculptPlayActive\?sculptWorldDraft:commitCurrentSculptWorldArea\(\)/);
 assert.match(main,/if\(sculptPlayRequested&&\(!scopedEncounter\?\.armed\|\|scopedEncounter\.party\.active\.hp===0\)\)return null;[\s\S]{0,120}if\(!sculptEncounterController/);
 assert.match(read('sculpt-lab.html'),/body\.sculpt-play-mode \.editor-switch/);
});

test('Pages artifact stages the native Jouer menu directly at official main root',()=>{
 const flow=read('.github/workflows/publish-exploration-main.yml');
 assert.match(flow,/test -s site\/play\.html/);
 assert.match(flow,/test -s site\/src\/sculpt-lab-main\.js/);
 assert.match(flow,/name: Prove the exact main code, native play, Combat and legacy redirects over HTTPS/);
 assert.match(flow,/curl -fsSL "\$base\/play\.html\?sha=/);
 assert.match(flow,/id="play-new"/);
});

test('native Play menu and real Sculpt runtime retain GenSRPG scoped navigation across reload and return',()=>{
 const entry=read('src/play/exploration-play-entry.js');
 const sculpt=read('src/sculpt-lab-main.js');
 assert.match(entry,/searchParams\.get\('adventureSession'\)/);
 assert.match(entry,/\$\('play-new'\)\.disabled=Boolean\(playOptions\)/);
 assert.match(entry,/\$\('play-new'\)\.hidden=Boolean\(playOptions\)/);
 assert.match(entry,/createNewExplorationPlay\(playStorage,world,playOptions\)/);
 assert.match(entry,/readExplorationPlay\(playStorage,world,playOptions\)/);
 assert.match(entry,/playStorage=universeId===null\?window\.localStorage:createExplorationUniverseWorkspaceStorageV1\(window\.localStorage,universeId\)/);
 assert.match(entry,/await openWorldDocumentReleaseAccessV1\(\{storage:window\.localStorage,sessionStorage:window\.sessionStorage,universeId\}\)/);
 assert.match(sculpt,/searchParams\.get\('adventureSession'\)/);
 assert.match(sculpt,/readExplorationPlay\(worldStorage,world,playOptions\)/);
  assert.match(sculpt,/const worldStorage=sculptUniverseId===null\?window\.localStorage/);
 assert.match(sculpt,/createExplorationPlayProgressWriter\(worldStorage,world,playOptions\)/);
 assert.match(sculpt,/gensrpg\.exploration\.play\.return-title\.v1/);
 assert.match(sculpt,/persistPlayNavigationCheckpoint\(\)/);
});

test('native Jouer menu respects actual hidden CSS precedence for GenSRPG-owned New Game',()=>{
 const html=read('play.html');
 assert.match(html,/\[hidden\]\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/,
  'The Play menu button display:flex must never override the semantic hidden attribute');
 const entry=read('src/play/exploration-play-entry.js');
 assert.match(entry,/\$\('play-new'\)\.hidden=Boolean\(playOptions\)/);
});

test('only GenSRPG-scoped Jouer requests unique Encounter Controller correlation, never Tester',()=>{
 const runtime=read('src/sculpt-lab-main.js');
 assert.match(runtime,/createCorrelationIds:sculptPlayRequested&&adventureSessionId!==null/);
 assert.match(runtime,/encounterId:'encounter-'\+window\.crypto\.randomUUID\(\)/);
 assert.match(runtime,/returnToken:'return-'\+window\.crypto\.randomUUID\(\)/);
 assert.match(runtime,/if\(sculptPlayRequested&&\(!scopedEncounter\?\.armed\|\|scopedEncounter\.party\.active\.hp===0\)\)return null/,'scoped play needs its Core host and a fighter able to fight');
});

test('real native GenSRPG Jouer only enables encounters after scope and Core handshake',()=>{
 const main=read('src/sculpt-lab-main.js');
 assert.match(main,/readScopedAdventurePublishedEncountersV1\(\{/);
 assert.match(main,/storage:window\.sessionStorage/);
 assert.match(main,/sessionId:playOptions\.sessionId,worldId:world\.id/);
 assert.match(main,/authorSha:sculptEncounterSourceBundle\.authorSha/);
 assert.match(main,/engineSha:sculptEncounterSourceBundle\.engineSha/);
 assert.match(main,/allowedCreatureIds:ids\?\?\[\]/);
 assert.match(main,/await installScopedSculptEncounters\(world,ids\)/);
 assert.match(main,/requestAdventureCombatHostV1\(window\.frameElement,sculptCombatSessionId,'ready'\)/);
 assert.match(main,/if\(pending\)await recoverScopedSculptEncounter\(pending\);\s+if\(scopedEncounter\?\.terminal\)return;\s+if\(scopedEncounter\)scopedEncounter\.armed=true;/);
 assert.match(main,/if\(response\.gameOver===true\)\{\s+scopedEncounter\.armed=false;\s+scopedEncounter\.terminal=true;\s+return receipt;/);
 assert.doesNotMatch(main,/createNewEncounterEngine|catalogueLegacy|monstersSeptember/i);
});

test('frozen Tester previews never import the scoped Adventure readers during module startup',()=>{
 const bridge=read('integration/combat-bridge/exploration-encounter.js');
 const readers=['exploration-play-world-resolution-v1.js','exploration-universe-workspace-storage-v1.js','adventure-published-encounters-v1.js','adventure-playing-party-v1.js'];
 for(const reader of readers){
  const filename=reader.replaceAll('.','\\.');
  assert.doesNotMatch(bridge,new RegExp("from\\s*['\"][^'\"]*"+filename+"['\"]"));
  assert.match(bridge,new RegExp("import\\(['\"][^'\"]*"+filename+"['\"]\\)"));
 }
 assert.match(bridge,/encounterSessionId===undefined\?undefined:\s*await readAdventureCombatParty\(handoff,authorBundle,universeId\)/);
});

test('Adventure combat reads the same immutable session revision as native Jouer, never the active editor draft',()=>{
 const bridge=read('integration/combat-bridge/exploration-encounter.js');
 const party=bridge.slice(bridge.indexOf('async function readAdventureCombatParty'),bridge.indexOf('async function launch()'));
 assert.match(party,/const storage=universeId===null\?window\.localStorage:\s*createExplorationUniverseWorkspaceStorageV1\(window\.localStorage,universeId\)/);
 assert.match(party,/const world=await resolveScopedPlayWorldV1\(\{\s*storage,legacyStorage:window\.localStorage,universeId,sessionId:encounterSessionId\s*\}\)/);
 assert.doesNotMatch(party,/readDraft|readWorldAssemblerDraft|loadCandidates|openWorldDocumentReleaseAccessV1/);
 assert.match(party,/worldId:world\.id/);
 assert.match(party,/const allowedCreatureIds=readScopedAdventurePublishedEncountersV1\(context\)/);
 assert.match(party,/handoff\.snapshot\.opponents\.some\(member=>!allowedCreatureIds\.includes\(member\.creatureId\)\)/);
 assert.match(party,/party\.partyRef!==handoff\.snapshot\.player\.partyRef\|\|party\.active\.hp===0/);
});
