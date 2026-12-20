// Personal creator images (Combat device library) reach the REAL adventure combat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../integration/combat-bridge/exploration-encounter.html',import.meta.url),'utf8');
test('real encounter restores Combat personal images only when the universe references one',()=>{
  assert.match(source,/JSON\.stringify\(authorBundle\)\.includes\('"user-visual:'\)/);
  assert.match(source,/import\('\.\.\/\.\.\/src\/assets\/personal-creature-visual-library-v1\.js'\)/);
  assert.match(source,/import\('\.\.\/\.\.\/src\/assets\/creator-visual-asset-session-v1\.js'\)/);
  assert.match(source,/assetCatalog\.assets=\[\.\.\.assetCatalog\.assets,\.\.\.restored\]/);
  assert.match(source,/personalVisualSession\?\.asset\(id\)/);
  assert.match(source,/personalVisualSession\?\.dispose\(\); personalVisualSession=null;/);
  // No second library or storage: Exploration never opens IndexedDB itself.
  assert.doesNotMatch(source,/indexedDB/);
  assert.match(html,/exploration-encounter\.js\?rev=(personal-visuals|atb-side|combat-resource)-v1/);
});
