import test from 'node:test';
import assert from 'node:assert/strict';
import {blankObjectPassageProfileV1,normalizeObjectPassageProfileV1} from '../src/world/world-object-passage-profile-v1.js';
import {sculptBridgeSupportFitsV2,sculptPassageMaskBlocksV1} from '../src/core/sculpt-object-passage-mask-v1.js';
import {sculptNavigationRoute,sculptBridgeDeckAt} from '../src/core/sculpt-navigation-collision.js';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {bridgeTraversalRect} from '../src/world/world-object-model.js';
const p=(x,y)=>({x,y});
const section=(t,x,l=-.5,r=.5)=>({t,left:p(x,.25),right:p(x,.75),support:{left:l,right:r}});
const base=blankObjectPassageProfileV1('fixture');
const make=(middle=-1.2,rows=base.rows)=>normalizeObjectPassageProfileV1({...base,version:2,sections:[section(0,.1),section(.5,.5,middle),section(1,.9)],rows});
test('physical widened section allows extra deck footprint and still blocks side exit',()=>{
 const width=18,height=16,y=8.5*21;
 const terrain=createSculptTerrain({width,height,levels:Array.from({length:width*height},(_,i)=>i%width<5?2:i%width>=10?4:0),
  waterLevels:Array.from({length:width*height},(_,i)=>i%width>=5&&i%width<10?3:-1)});
 const bridge={id:'fixture',kind:'bridge',transform:{x:210,y,rotationDeg:0,scaleX:1,scaleY:1},baseSize:{length:196,width:54},traversal:{enabled:true,lengthRatio:1,widthRatio:1},passageProfile:make()};
 const c=bridgeTraversalRect(bridge),r=5,actor={x:210,y,radius:r,sculptBridgeId:bridge.id,locomotion:{modes:['ground']}};
 const targetY=y-c.width*.75;
 assert.ok(bridge.passageProfile);
 assert.equal(sculptBridgeSupportFitsV2(bridge,c,210,targetY,r),true);
 assert.equal(sculptBridgeSupportFitsV2({...bridge,passageProfile:base},c,210,targetY,r),false);
 assert.ok(sculptBridgeDeckAt([bridge],210,targetY,r));
 const route=sculptNavigationRoute({terrain,bridges:[bridge],stairs:[]},actor,210,targetY);
 assert.equal(route.reason,null);assert.equal(route.bridgeId,bridge.id);
 const exit=sculptNavigationRoute({terrain,bridges:[bridge],stairs:[]},{...actor,y:targetY},210,y-c.width*1.6);
 assert.ok(exit.reason);assert.equal(exit.bridgeId,bridge.id);
});
test('swept footprint cannot cross a narrow physical throat even when endpoints fit',()=>{
 const profile=make(-.12);
 const bridge={kind:'bridge',transform:{rotationDeg:0},passageProfile:profile};
 const c={x:100,y:100,rotation:0,length:100,width:40};
 assert.equal(sculptBridgeSupportFitsV2(bridge,c,60,90,2),true);
 assert.equal(sculptBridgeSupportFitsV2(bridge,c,140,90,2),true);
 assert.equal(sculptPassageMaskBlocksV1(bridge,c,140,90,2,60,90),true);
});
test('painted masks map onto the wider physical tablier',()=>{
 const rows=Array.from({length:32},(_,y)=>Array.from({length:32},(_,x)=>x===16&&y>=8&&y<=11?'2':'0').join(''));
 const bridge={kind:'bridge',transform:{rotationDeg:0},passageProfile:make(-1.2,rows)};
 const c={x:100,y:100,rotation:0,length:100,width:40};
 assert.equal(sculptPassageMaskBlocksV1(bridge,c,100,65,2,100,65),true);
 assert.equal(sculptPassageMaskBlocksV1(bridge,c,100,110,2,100,110),false);
});
