// Energy, pace, recall and dodge authored for a universe reach Adventure fights.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Adventure hands the universe combat override to the one Combat builder',()=>{
 const bridge=read('integration/combat-bridge/exploration-encounter.js');
 const source=read('integration/combat-bridge/exploration-native-source-v1.js');
 assert.match(bridge,/combatOverride:authorBundle\.combatOverride/);
 assert.match(source,/combatRules:\{\.\.\.combatRules,\.\.\.combatOverride\?\.fighter\}/);
 assert.match(source,/skillSpeedMultiplier:0\.5,\n\s*\.\.\.combatOverride\?\.options/);
});
