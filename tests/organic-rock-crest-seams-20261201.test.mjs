import test from 'node:test';
import assert from 'node:assert/strict';
import {organicWallCrestUnderlap,reliefWallPlan} from '../src/render/sculpt-organic-relief-v1.js';
test('organic crest underlap is a fixed sub-tile rendering allowance, never applied to square mode',()=>{
 assert.equal(organicWallCrestUnderlap(0),0);
 assert.equal(organicWallCrestUnderlap(.35),1.5);
 assert.equal(organicWallCrestUnderlap(.5),1.5);
});
test('organic wall crest allowance does not rewrite the terrain or wall altitude plan',()=>{
 const terrain={width:4,height:4,levels:[0,0,0,0,0,4,4,0,0,4,0,0,0,0,0,0]};
 const before=JSON.stringify(terrain),plan=reliefWallPlan(terrain,{amount:.5});
 assert.ok(plan.edges.some(e=>e.upper===4&&e.lower===0&&e.b[0]<e.a[0]));
 assert.deepEqual(reliefWallPlan(terrain,{amount:.5}),plan);
 assert.equal(JSON.stringify(terrain),before);
});
