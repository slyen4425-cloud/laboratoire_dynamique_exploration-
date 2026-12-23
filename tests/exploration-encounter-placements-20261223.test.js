import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('adventure combat receives the fighter positions authored for its arena',()=>{
  const js=readFileSync(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
  assert.match(js,/combatPlacements:authorBundle\.combatPlacements,\s*arenaId:nativeVisualSource\.arenaId/);
});
