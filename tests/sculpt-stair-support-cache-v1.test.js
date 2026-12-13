import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptStairCorridor,sculptStairHeightAt} from '../src/core/sculpt-stair-traversal.js';
const terrainAt=top=>createSculptTerrain({width:36,height:24,
 levels:Array.from({length:36*24},(_,i)=>Math.floor(i/36)<=5?top:2)});
const terrain=terrainAt(3);
const stair=Object.freeze({id:'fixture-stair',kind:'stairs',
 transform:Object.freeze({x:280,y:210,scaleX:1,scaleY:1,rotationDeg:0}),
 baseSize:Object.freeze({width:70,height:84}),
 visual:Object.freeze({variantId:'front'})});
test('native corridor is reused for identical immutable terrain and stair',()=>{
 const first=sculptStairCorridor(terrain,stair);
 assert.ok(first);assert.equal(first.bottomLevel,2);assert.equal(first.topLevel,3);
 assert.equal(sculptStairCorridor(terrain,stair),first);
 assert.equal(sculptStairHeightAt(terrain,[stair],stair.id,280,168),2.5);
 const next=sculptStairCorridor(terrainAt(4),stair);
 assert.ok(next);assert.equal(next.topLevel,4);assert.notEqual(first,next);
 const moved=Object.freeze({...stair,transform:Object.freeze({...stair.transform,x:308})});
 assert.equal(sculptStairCorridor(terrain,moved).foot.x,308);
 assert.notEqual(sculptStairCorridor(terrain,stair,{cellWidth:28,cellHeight:20}),first);
});
test('mutable geometry is not cached, including a shallow frozen outer object',()=>{
 const mutable={...stair,transform:{...stair.transform}};
 const first=sculptStairCorridor(terrain,mutable);
 mutable.transform.x=308;
 assert.equal(sculptStairCorridor(terrain,mutable).foot.x,308);
 assert.equal(first.foot.x,280);
 const shallow=Object.freeze({...mutable});
 const a=sculptStairCorridor(terrain,shallow);
 mutable.transform.x=336;
 assert.equal(sculptStairCorridor(terrain,shallow).foot.x,336);
 assert.equal(a.foot.x,308);
 const mutableTerrain={...terrain,levels:[...terrain.levels]};
 assert.equal(sculptStairCorridor(mutableTerrain,stair).topLevel,3);
 mutableTerrain.levels.fill(4,0,36*6);
 assert.equal(sculptStairCorridor(mutableTerrain,stair).topLevel,4);
});
