import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('the adventure combat shows the universe skill resource name (e.g. Mana)',()=>{
 const js=fs.readFileSync(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
 assert.match(js,/\.\.\.\(authorBundle\.combatResource===undefined\?\{\}:\{combatResource:authorBundle\.combatResource\}\)/);
 const html=fs.readFileSync(new URL('../integration/combat-bridge/exploration-encounter.html',import.meta.url),'utf8');
 assert.match(html,/exploration-encounter\.js\?rev=combat-resource-v1/);
});
