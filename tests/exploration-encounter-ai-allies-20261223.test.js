import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the encounter forwards the universe AI allies to Combat',()=>{
  const js=readFileSync(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
  assert.match(js,/aiAllyCreatureIds:authorBundle\.aiAllyCreatureIds\?\?\[\]/);
});
