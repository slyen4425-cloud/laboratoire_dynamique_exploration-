import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('the adventure combat applies the universe combat style (ATB side view)',()=>{
 const js=fs.readFileSync(new URL('../integration/combat-bridge/exploration-encounter.js',import.meta.url),'utf8');
 assert.match(js,/const combatStyle=authorBundle\.combatStyle\?\?'realtime'/);
 assert.match(js,/mountCoop2v2Test\(\{\s*root,visuals:mountedVisuals,nativeCombatSource,combatStyle,/);
 const views=js.indexOf("slot.dataset.demoView='opponent'"),mount=js.indexOf('mountedVisuals=await mountCombatDemo');
 assert.ok(views>0&&views<mount,'team art chosen before the visuals mount');
 const html=fs.readFileSync(new URL('../integration/combat-bridge/exploration-encounter.html',import.meta.url),'utf8');
 assert.match(html,/demo\.css\?v=(atb-side-20261219|team-right-20261220)/);
});
