// A universe may field several fighters per side in Adventure (Combat setting).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Adventure passes the universe fighters-on-screen setting to Combat',()=>{
 const bridge=read('integration/combat-bridge/exploration-encounter.js');
 const source=read('integration/combat-bridge/exploration-native-source-v1.js');
 assert.match(bridge,/activeSlots:authorBundle\.combatActiveSlots\?\?1/);
 assert.match(source,/activeSlots = 1\n\}\) \{/);
 assert.match(source,/\.\.\.\(activeSlots>1\?\{activeSlots\}:\{\}\)/);
 // The bench is counted over every local slot, not only « local-1 ».
 assert.match(source,/sideSize\('local-team'\)!==expected/);
 assert.match(source,/trainer&&sideSize\('enemy-team'\)!==rivals\.length/);
});

test('Combat creates the extra slots before they are labelled, and every slot reports its members',()=>{
 const bridge=read('integration/combat-bridge/exploration-encounter.js');
 const ensure=bridge.indexOf('ensureCombatCrowdSlotsV1({root');
 const label=bridge.indexOf("root.querySelectorAll('[data-preview-actor-ui]')");
 assert.ok(ensure>0&&ensure<label);
 assert.match(bridge,/teams\['local-team'\]\n\s*\.flatMap\(actorId=>roster\?\.\[actorId\]\?\.members\?\?\[\]\)/);
});
