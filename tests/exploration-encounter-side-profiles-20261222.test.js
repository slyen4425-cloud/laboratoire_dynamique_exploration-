import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('adventure side view forwards the mirror and the universe left-profile choice to Combat', async () => {
  const js=await readFile(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
  assert.match(js,/slot\.dataset\.demoSide='local'/);
  assert.match(js,/combatStyle==='atb-side'\?\{sideSpriteMirror:true,\s*sideViewSeparateCreatureIds:authorBundle\.sideViewSeparateCreatureIds\?\?\[\]\}:\{\}/);
});
